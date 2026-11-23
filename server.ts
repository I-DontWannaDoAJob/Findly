import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  classifyGeminiError,
  generateLocationGuesses,
  understandConversationalVoice,
  analyzeUserFeedback,
  supportChatRespond,
  recognizeObjectFromImage,
  memoryChatRespond,
  semanticSmartSearch,
  autoOrganizeMemory,
  testGeminiConnection,
} from './server/gemini.ts';
import {
  addOrUpdateFeedbackReport,
  deleteFeedbackReportByOwner,
  updateUserResolutionCheck,
  updateAdminFeedbackStatus,
  getAdminDashboardSummary,
  getApprovedImprovements,
  addApprovedImprovement,
  type ServerFeedbackStatus,
} from './server/feedbackStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const parsedPort = Number.parseInt(String(process.env.PORT ?? '').trim(), 10);
  const PORT = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
  const ADMIN_PIN = process.env.FINDLY_ADMIN_PIN || '2026';

  app.use(express.json({ limit: '6mb' }));

  // Allow Android WebView (file:// / null origin) & browser origins to reach Findly API routes cleanly
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.header(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, x-client-id, x-admin-pin'
    );
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  const sendAIError = (res: express.Response, label: string, err: unknown) => {
    const classified = classifyGeminiError(err);
    console.error(
      `[${label}] HTTP ${classified.statusCode} ${classified.code}` +
        (classified.quotaScope ? ` scope=${classified.quotaScope}` : '') +
        (classified.model ? ` model=${classified.model}` : '') +
        (classified.retryAfterSeconds ? ` retryAfter=${classified.retryAfterSeconds}s` : '') +
        (classified.quotaMetric ? ` metric=${classified.quotaMetric}` : '') +
        (classified.quotaId ? ` quotaId=${classified.quotaId}` : '') +
        ` :: ${classified.diagnosticSummary || classified.message}`
    );

    if (classified.retryAfterSeconds && classified.retryAfterSeconds > 0) {
      res.setHeader('Retry-After', String(classified.retryAfterSeconds));
    }
    res.setHeader('Access-Control-Expose-Headers', 'Retry-After');

    res.status(classified.statusCode).json({
      error: classified.message,
      code: classified.code,
      retryable: classified.retryable,
      quotaScope: classified.quotaScope,
      retryAfterSeconds: classified.retryAfterSeconds,
      quotaMetric: classified.quotaMetric,
      quotaId: classified.quotaId,
      model: classified.model,
    });
  };

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.1-flash-lite',
    });
  });

  // Lightweight real AI connection verification endpoint (no fake responses)
  app.post('/api/ai/test-connection', async (_req, res) => {
    try {
      const result = await testGeminiConnection();
      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI test-connection', err);
    }
  });

  // AI Lost-Item Detective: uses Gemini reasoning over saved rooms, routines, belongings, memories, and clues
  app.post('/api/ai/guess-location', async (req, res) => {
    try {
      const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      if (!query) {
        res.status(400).json({ error: 'Please provide an item name or description to look for.' });
        return;
      }

      const result = await generateLocationGuesses({
        query,
        extraContext:
          typeof req.body?.extraContext === 'string' ? req.body.extraContext.trim() : undefined,
        localTime: typeof req.body?.localTime === 'string' ? req.body.localTime : undefined,
        language: typeof req.body?.language === 'string' ? req.body.language : undefined,
        belongings: Array.isArray(req.body?.belongings) ? req.body.belongings : [],
        memories: Array.isArray(req.body?.memories) ? req.body.memories : [],
        places: Array.isArray(req.body?.places) ? req.body.places : [],
        reminders: Array.isArray(req.body?.reminders) ? req.body.reminders : [],
      });

      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI guess-location', err);
    }
  });

  // AI Object Recognition from camera/gallery photo (privacy-gated on client)
  app.post('/api/ai/recognize-object', async (req, res) => {
    try {
      const imageDataUrl =
        typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl.trim() : '';
      if (!imageDataUrl) {
        res.status(400).json({ error: 'Please provide a photograph to identify.' });
        return;
      }

      const result = await recognizeObjectFromImage({
        imageDataUrl,
        mode: req.body?.mode === 'belonging' ? 'belonging' : 'memory',
        language: typeof req.body?.language === 'string' ? req.body.language : undefined,
      });

      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI recognize-object', err);
    }
  });

  // Grounded AI Memory Chat endpoint
  app.post('/api/ai/memory-chat', async (req, res) => {
    try {
      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      if (!question) {
        res.status(400).json({ error: 'Please ask a question about your memories or items.' });
        return;
      }

      const result = await memoryChatRespond({
        question,
        history: Array.isArray(req.body?.history) ? req.body.history : [],
        relevantMemories: Array.isArray(req.body?.relevantMemories) ? req.body.relevantMemories : [],
        relevantBelongings: Array.isArray(req.body?.relevantBelongings)
          ? req.body.relevantBelongings
          : [],
        upcomingReminders: Array.isArray(req.body?.upcomingReminders)
          ? req.body.upcomingReminders
          : [],
        language: typeof req.body?.language === 'string' ? req.body.language : undefined,
      });

      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI memory-chat', err);
    }
  });

  // Natural Language Smart Search semantic matching endpoint
  app.post('/api/ai/smart-search', async (req, res) => {
    try {
      const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      if (!query) {
        res.status(400).json({ error: 'Please enter a search question or keywords.' });
        return;
      }

      const result = await semanticSmartSearch({
        query,
        candidates: Array.isArray(req.body?.candidates) ? req.body.candidates : [],
        language: typeof req.body?.language === 'string' ? req.body.language : undefined,
      });

      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI smart-search', err);
    }
  });

  // Automatic Memory Organisation endpoint
  app.post('/api/ai/auto-organize', async (req, res) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      if (!title && !description) {
        res.status(400).json({ error: 'Please enter a title or story first so AI can suggest a category.' });
        return;
      }

      const result = await autoOrganizeMemory({
        title,
        description,
        existingTags: Array.isArray(req.body?.existingTags) ? req.body.existingTags : [],
        language: typeof req.body?.language === 'string' ? req.body.language : undefined,
      });

      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI auto-organize', err);
    }
  });

  // Conversational Voice NLU endpoint
  app.post('/api/ai/voice-understand', async (req, res) => {
    try {
      const transcript =
        typeof req.body?.transcript === 'string' ? req.body.transcript.trim() : '';
      if (!transcript) {
        res.status(400).json({ error: 'Transcript is required.' });
        return;
      }

      const result = await understandConversationalVoice({
        transcript,
        language: typeof req.body?.language === 'string' ? req.body.language : undefined,
        belongingNames: Array.isArray(req.body?.belongingNames)
          ? req.body.belongingNames
          : [],
        memoryTitles: Array.isArray(req.body?.memoryTitles) ? req.body.memoryTitles : [],
        placeNames: Array.isArray(req.body?.placeNames) ? req.body.placeNames : [],
      });

      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI voice-understand', err);
    }
  });

  // AI Feedback Analyser & 3-Category Problem Solver
  app.post('/api/ai/analyze-feedback', async (req, res) => {
    try {
      const problemDescription =
        typeof req.body?.problemDescription === 'string'
          ? req.body.problemDescription.trim()
          : '';
      if (!problemDescription) {
        res.status(400).json({ error: 'Please describe your feedback or issue first.' });
        return;
      }

      const result = await analyzeUserFeedback({
        section: req.body?.section || 'report_problem',
        experienceMood: String(req.body?.experienceMood || 'experiencing_problem'),
        problemDescription,
        affectedArea:
          typeof req.body?.affectedArea === 'string' ? req.body.affectedArea.trim() : undefined,
        whatTryingToDo:
          typeof req.body?.whatTryingToDo === 'string'
            ? req.body.whatTryingToDo.trim()
            : undefined,
        whatHappenedInstead:
          typeof req.body?.whatHappenedInstead === 'string'
            ? req.body.whatHappenedInstead.trim()
            : undefined,
        desiredChange:
          typeof req.body?.desiredChange === 'string' ? req.body.desiredChange.trim() : undefined,
        language: typeof req.body?.language === 'string' ? req.body.language : undefined,
        diagnostics:
          req.body?.diagnostics && typeof req.body.diagnostics === 'object'
            ? req.body.diagnostics
            : undefined,
      });

      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI analyze-feedback', err);
    }
  });

  // Patient Step-by-Step Support Chat
  app.post('/api/ai/support-chat', async (req, res) => {
    try {
      const history = Array.isArray(req.body?.history) ? req.body.history : [];
      if (history.length === 0) {
        res.status(400).json({ error: 'Conversation message is required.' });
        return;
      }

      const result = await supportChatRespond({
        history,
        language: typeof req.body?.language === 'string' ? req.body.language : undefined,
        diagnostics:
          req.body?.diagnostics && typeof req.body.diagnostics === 'object'
            ? req.body.diagnostics
            : undefined,
      });

      res.json(result);
    } catch (err: any) {
      sendAIError(res, 'AI support-chat', err);
    }
  });

  // Submit feedback report (write-only for ordinary users — never returns other users' data)
  app.post('/api/feedback/submit', (req, res) => {
    const body = req.body || {};
    if (!body.id || !body.clientId || !body.problemDescription) {
      res.status(400).json({ error: 'Missing required feedback fields.' });
      return;
    }

    const now = new Date().toISOString();
    const saved = addOrUpdateFeedbackReport({
      id: String(body.id),
      clientId: String(body.clientId),
      section: body.section || 'report_problem',
      experienceMood: String(body.experienceMood || 'experiencing_problem'),
      problemDescription: String(body.problemDescription).slice(0, 2000),
      affectedArea: body.affectedArea ? String(body.affectedArea).slice(0, 200) : undefined,
      whatTryingToDo: body.whatTryingToDo ? String(body.whatTryingToDo).slice(0, 500) : undefined,
      whatHappenedInstead: body.whatHappenedInstead
        ? String(body.whatHappenedInstead).slice(0, 500)
        : undefined,
      desiredChange: body.desiredChange ? String(body.desiredChange).slice(0, 500) : undefined,
      aiStatus: body.aiStatus || 'offline_queued',
      aiAnalysis: body.aiAnalysis,
      userResolvedConfirmed:
        typeof body.userResolvedConfirmed === 'boolean' ? body.userResolvedConfirmed : null,
      status: body.status || (body.aiAnalysis ? 'Analysing' : 'New'),
      clusterTag: body.aiAnalysis?.clusterTag || body.clusterTag || 'general-feedback',
      createdAt: body.createdAt || now,
      updatedAt: now,
    });

    res.json({ ok: true, id: saved.id, status: saved.status });
  });

  // Delete own feedback entry (requires matching clientId)
  app.delete('/api/feedback/:id', (req, res) => {
    const clientId = String(req.headers['x-client-id'] || req.body?.clientId || '').trim();
    if (!clientId) {
      res.status(400).json({ error: 'Client identifier required.' });
      return;
    }
    const outcome = deleteFeedbackReportByOwner(req.params.id, clientId);
    if (outcome === 'forbidden') {
      res.status(403).json({ error: 'You can only delete your own feedback.' });
      return;
    }
    if (outcome === 'not_found') {
      res.status(404).json({ error: 'Feedback entry not found.' });
      return;
    }
    res.json({ ok: true, deleted: true });
  });

  // Confirm whether AI-suggested solution resolved the user's issue
  app.patch('/api/feedback/:id/resolve-check', (req, res) => {
    const clientId = String(req.headers['x-client-id'] || req.body?.clientId || '').trim();
    const resolved = Boolean(req.body?.resolved);
    if (!clientId) {
      res.status(400).json({ error: 'Client identifier required.' });
      return;
    }
    const updated = updateUserResolutionCheck(req.params.id, clientId, resolved);
    res.json({ ok: true, status: updated?.status || (resolved ? 'Resolved' : 'Analysing') });
  });

  // Retrieve developer-approved safe improvements (read-only configuration tips)
  app.get('/api/feedback/approved-improvements', (_req, res) => {
    res.json({ improvements: getApprovedImprovements() });
  });

  // Administrator-only Feedback & Self-Improvement Dashboard (PIN protected)
  const verifyAdminPin = (req: express.Request, res: express.Response): boolean => {
    const providedPin = String(req.headers['x-admin-pin'] || '').trim();
    if (!providedPin || providedPin !== ADMIN_PIN) {
      res.status(401).json({ error: 'Invalid administrator PIN.' });
      return false;
    }
    return true;
  };

  app.get('/api/admin/feedback', (req, res) => {
    if (!verifyAdminPin(req, res)) return;
    res.json(getAdminDashboardSummary());
  });

  app.patch('/api/admin/feedback/:id/status', (req, res) => {
    if (!verifyAdminPin(req, res)) return;
    const validStatuses: ServerFeedbackStatus[] = [
      'New',
      'Analysing',
      'Fix proposed',
      'Testing',
      'Resolved',
    ];
    const nextStatus = req.body?.status as ServerFeedbackStatus;
    if (!validStatuses.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid feedback status.' });
      return;
    }
    const updated = updateAdminFeedbackStatus(
      req.params.id,
      nextStatus,
      typeof req.body?.devNotes === 'string' ? req.body.devNotes : undefined
    );
    if (!updated) {
      res.status(404).json({ error: 'Feedback report not found.' });
      return;
    }
    res.json({ ok: true, report: updated });
  });

  app.post('/api/admin/improvements', (req, res) => {
    if (!verifyAdminPin(req, res)) return;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!title || !message) {
      res.status(400).json({ error: 'Title and message are required.' });
      return;
    }
    const created = addApprovedImprovement(
      title,
      message,
      typeof req.body?.actionType === 'string' ? req.body.actionType : undefined
    );
    res.json({ ok: true, improvement: created });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const isRunningUnderTsx = process.execArgv.some((arg) => arg.includes('tsx'));
  const isExplicitDev = process.env.NODE_ENV === 'development';
  const hasDistBuild = fs.existsSync(distIndexPath);
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (!isExplicitDev && !isRunningUnderTsx && hasDistBuild);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (isProduction) {
    if (hasDistBuild) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(distIndexPath);
      });
    } else {
      console.error(
        `[Findly] Production build not found at ${distIndexPath}. Run "npm run build" before starting in production.`
      );
      app.get('*', (_req, res) => {
        res
          .status(503)
          .send('Findly production bundle is missing. Please run "npm run build" before starting the server.');
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Findly server listening on http://0.0.0.0:${PORT} (mode=${isProduction ? 'production' : 'development'})`
    );
  });

  httpServer.on('error', (err) => {
    console.error(`Failed to bind Findly server on 0.0.0.0:${PORT}:`, err);
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}; shutting down Findly server gracefully.`);
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start Findly server:', err);
  process.exit(1);
});
