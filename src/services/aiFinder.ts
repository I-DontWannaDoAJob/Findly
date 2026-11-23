import {
  Belonging,
  Memory,
  FamiliarPlace,
  DailyReminder,
  MemoryAICategory,
} from '../types';
import { getStoredLanguage } from '../i18n/LanguageContext';
import {
  filterAccessibleMemories,
  getAISettings,
  recordAIActivity,
} from './aiAutomationService';
import {
  AIClientError,
  AIConnectionLabel,
  AIConnectionStatus,
  AIQuotaScope,
  assertNetworkAvailable,
  classifyHttpOrNetworkError,
  getActiveQuotaCooldown,
  getAIConnectionSnapshot,
  getRemainingCooldownSeconds,
  markAIFailed,
  postJsonWithIntelligentRetry,
  resolveApiUrl,
} from './apiConfig';

export interface AIGuessSpot {
  spot: string;
  confidence: 'High' | 'Medium' | 'Possible';
  why: string;
}

export interface AIGuessLocationResult {
  reasoningSummary: string;
  topGuesses: AIGuessSpot[];
  nextStepTip: string;
  spokenReply: string;
}

export interface AIVoiceIntentResult {
  action: 'FIND_ITEM' | 'NAVIGATE' | 'ADD_MEMORY' | 'ADD_BELONGING' | 'SAVE_LOCATION' | 'UNKNOWN';
  itemName?: string;
  clue?: string;
  location?: string;
  targetTab?: 'home' | 'items' | 'memories' | 'myday' | 'people' | 'places' | 'guide' | 'profile' | 'capture';
  spokenReply: string;
}

export interface AIRecognizeObjectResult {
  isClear: boolean;
  confidenceNote: string;
  objectName: string;
  suggestedCategory: MemoryAICategory;
  description: string;
  suggestedTags: string[];
  suggestedReminderIdea?: string;
}

export interface AIMemoryChatResult {
  reply: string;
  referencedIds: Array<{ type: 'memory' | 'belonging'; id: string; title: string }>;
  suggestedFollowUp?: string;
}

export interface AISemanticSearchResult {
  matchedIds: Array<{ id: string; reason: string; relevance: 'High' | 'Medium' }>;
  alternativeQueries: string[];
  summaryNote: string;
}

export interface AIAutoOrganizeResult {
  suggestedCategory: MemoryAICategory;
  suggestedTags: string[];
  reason: string;
}

const activeControllers = new Map<string, AbortController>();
const SESSION_PROBE_KEY = 'findly_ai_session_probe_v1';

async function postAIJson<T>(
  key: string,
  endpoint: string,
  body: unknown,
  timeoutMs = 18000,
  maxRetries = 2
): Promise<T> {
  assertNetworkAvailable();

  const prev = activeControllers.get(key);
  if (prev) {
    prev.abort();
  }
  const controller = new AbortController();
  activeControllers.set(key, controller);

  try {
    const { data } = await postJsonWithIntelligentRetry<T>({
      endpoint,
      body,
      timeoutMs,
      maxRetries,
      baseDelayMs: 900,
      externalSignal: controller.signal,
      updateConnectionStatus: true,
    });
    return data;
  } finally {
    if (activeControllers.get(key) === controller) {
      activeControllers.delete(key);
    }
  }
}

export interface ConnectionTestOutcome {
  ok: boolean;
  status: AIConnectionStatus;
  label: AIConnectionLabel;
  latencyMs?: number;
  model?: string;
  message: string;
  testedAt: string;
  quotaScope?: AIQuotaScope;
  retryAfterSeconds?: number;
  retryAvailableAt?: string;
  quotaMetric?: string;
  quotaId?: string;
}

let activeConnectionTest: Promise<ConnectionTestOutcome> | null = null;
let initialSessionProbeStarted = false;

export async function testAIConnection(opts?: {
  manualCheck?: boolean;
}): Promise<ConnectionTestOutcome> {
  if (activeConnectionTest) {
    return activeConnectionTest;
  }

  activeConnectionTest = (async () => {
    const settings = getAISettings();
    if (!settings.masterAiEnabled || !settings.aiAssistantEnabled) {
      const disabledErr = new AIClientError(
        'disabled',
        'AI Assistant is turned off in Chatbot Settings.',
        false
      );
      markAIFailed(disabledErr);
      return {
        ok: false,
        status: 'unavailable' as AIConnectionStatus,
        label: 'AI Unavailable' as AIConnectionLabel,
        message: disabledErr.message,
        testedAt: new Date().toISOString(),
      };
    }

    try {
      const { data, latencyMs } = await postJsonWithIntelligentRetry<{
        ok: boolean;
        model?: string;
        latencyMs?: number;
        replyPreview?: string;
        testedAt?: string;
      }>({
        endpoint: '/api/ai/test-connection',
        body: { check: 'ping' },
        timeoutMs: 14000,
        maxRetries: 0, // Single real lightweight test request — no retry storm on Test button
        updateConnectionStatus: true,
        // Manual "Test AI Connection" performs a real request even during cooldown to fetch fresh status
        bypassCooldown: Boolean(opts?.manualCheck),
      });

      const snap = getAIConnectionSnapshot();
      const usedLatency = data?.latencyMs ?? latencyMs;
      const testedAt = data?.testedAt || new Date().toISOString();

      try {
        window.sessionStorage.setItem(
          SESSION_PROBE_KEY,
          JSON.stringify({ ok: true, model: data?.model, latencyMs: usedLatency, testedAt })
        );
      } catch {}

      recordAIActivity(
        'ai_chat',
        'Test AI Connection',
        `Connected (${data?.model || 'Gemini'} · ${usedLatency}ms)`,
        'success'
      );

      return {
        ok: true,
        status: snap.status,
        label: snap.label,
        latencyMs: usedLatency,
        model: data?.model,
        message: `Connected cleanly via ${data?.model || 'Gemini'} (${usedLatency} ms).`,
        testedAt,
      };
    } catch (err: any) {
      const classified = classifyHttpOrNetworkError({ error: err });
      const snap = getAIConnectionSnapshot();
      recordAIActivity('error', 'Test AI Connection Failed', classified.message, 'error');
      return {
        ok: false,
        status: snap.status,
        label: snap.label,
        model: classified.model || snap.model,
        message: classified.message,
        testedAt: new Date().toISOString(),
        quotaScope: classified.quotaScope ?? snap.quotaScope,
        retryAfterSeconds: classified.retryAfterSeconds,
        retryAvailableAt: classified.retryAvailableAt ?? snap.retryAvailableAt,
        quotaMetric: classified.quotaMetric ?? snap.quotaMetric,
        quotaId: classified.quotaId ?? snap.quotaId,
      };
    } finally {
      activeConnectionTest = null;
    }
  })();

  return activeConnectionTest;
}

export async function ensureInitialAIConnectionCheck(): Promise<ConnectionTestOutcome | null> {
  // Never fire an automatic Gemini API ping if a quota cooldown is already active
  const activeCooldown = getActiveQuotaCooldown();
  if (
    activeCooldown &&
    (getRemainingCooldownSeconds(activeCooldown.retryAvailableAt) > 0 ||
      activeCooldown.quotaScope === 'daily_exhausted' ||
      activeCooldown.quotaScope === 'plan_limit_zero')
  ) {
    return null;
  }

  const snap = getAIConnectionSnapshot();
  if (snap.hasVerifiedProbe || initialSessionProbeStarted) {
    return null;
  }
  const settings = getAISettings();
  if (!settings.masterAiEnabled || !settings.aiAssistantEnabled) {
    markAIFailed(
      new AIClientError('disabled', 'AI Assistant is turned off in Chatbot Settings.', false)
    );
    return null;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    markAIFailed(
      new AIClientError(
        'offline',
        'Your device appears offline. Check your internet connection — saved memories remain accessible.',
        true
      )
    );
    return null;
  }

  initialSessionProbeStarted = true;

  // Check zero-cost backend health first to verify server & API key presence before consuming Gemini quota
  try {
    const healthRes = await fetch(resolveApiUrl('/api/health'));
    if (healthRes.ok) {
      const health = await healthRes.json().catch(() => null);
      if (health && health.aiConfigured === false) {
        markAIFailed(
          new AIClientError(
            'auth',
            'Gemini API key is not configured on the Findly backend server.',
            false,
            503,
            { model: health.primaryModel }
          )
        );
        return null;
      }
    }
  } catch {
    // Let testAIConnection surface the exact network/backend classification cleanly
  }

  return testAIConnection({ manualCheck: false });
}

export async function requestAILocationGuesses(params: {
  query: string;
  extraContext?: string;
  belongings: Belonging[];
  memories: Memory[];
  places: FamiliarPlace[];
  reminders: DailyReminder[];
}): Promise<AIGuessLocationResult> {
  const settings = getAISettings();
  if (!settings.masterAiEnabled) {
    throw new AIClientError(
      'disabled',
      'Findly AI features are currently turned off in AI Privacy & Settings.',
      false
    );
  }
  const allowedMemories = filterAccessibleMemories(params.memories, settings);

  const payload = {
    query: params.query,
    extraContext: params.extraContext?.trim() || undefined,
    localTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    language: getStoredLanguage(),
    belongings: params.belongings.slice(0, 25).map((b) => ({
      name: b.name,
      category: b.category,
      lastKnownLocation: b.lastKnownLocation,
      description: b.description,
      lastUpdated: b.lastUpdated,
      locationHistory: (b.locationHistory || []).slice(0, 5),
    })),
    memories: allowedMemories.slice(0, 15).map((m) => ({
      title: m.title,
      locationName: m.locationName,
      lastKnownLocation: m.lastKnownLocation,
      description: m.description,
      date: m.date,
    })),
    places: params.places.slice(0, 15).map((p) => ({
      name: p.name,
      description: p.description,
      directions: p.directions,
    })),
    reminders: params.reminders.slice(0, 12).map((r) => ({
      title: r.title,
      time: r.time,
      category: r.category,
      notes: r.notes,
      completed: r.completed,
    })),
  };

  try {
    const result = await postAIJson<AIGuessLocationResult>('guess', '/api/ai/guess-location', payload);
    recordAIActivity('smart_search', `Smart Finder: ${params.query}`, result.reasoningSummary, 'success');
    return result;
  } catch (err: any) {
    recordAIActivity('error', `Smart Finder: ${params.query}`, err?.message || 'Request failed', 'error');
    throw err;
  }
}

export async function requestAIVoiceUnderstand(params: {
  transcript: string;
  belongings: Belonging[];
  memories: Memory[];
  places: FamiliarPlace[];
}): Promise<AIVoiceIntentResult> {
  const settings = getAISettings();
  if (!settings.masterAiEnabled || !settings.voiceAssistantEnabled) {
    throw new AIClientError('disabled', 'Voice AI understanding is turned off in AI Settings.', false);
  }

  const result = await postAIJson<AIVoiceIntentResult>('voice', '/api/ai/voice-understand', {
    transcript: params.transcript,
    language: getStoredLanguage(),
    belongingNames: params.belongings.slice(0, 20).map((b) => b.name),
    memoryTitles: filterAccessibleMemories(params.memories, settings)
      .slice(0, 15)
      .map((m) => m.title),
    placeNames: params.places.slice(0, 12).map((p) => p.name),
  });
  recordAIActivity('voice_command', 'Voice Assistant', result.spokenReply, 'success');
  return result;
}

export async function requestObjectRecognition(params: {
  imageDataUrl: string;
  mode: 'memory' | 'belonging';
}): Promise<AIRecognizeObjectResult> {
  const settings = getAISettings();
  if (!settings.masterAiEnabled || !settings.objectRecognitionEnabled) {
    throw new Error('AI Object Recognition is disabled in AI Settings.');
  }
  if (!settings.sendImagesToAI) {
    throw new Error(
      'Sending images to Findly AI is turned off in Privacy Controls. Enable it to identify photos automatically, or fill the fields manually.'
    );
  }
  if (params.imageDataUrl.startsWith('data:image/svg+xml')) {
    throw new Error(
      'This is a starter illustration. Capture a camera photo or pick a real photo from Gallery to identify with AI.'
    );
  }

  try {
    const res = await postAIJson<AIRecognizeObjectResult>(
      'recognize',
      '/api/ai/recognize-object',
      {
        imageDataUrl: params.imageDataUrl,
        mode: params.mode,
        language: getStoredLanguage(),
      },
      26000
    );
    recordAIActivity(
      'image_analysis',
      `Photo Recognition (${params.mode})`,
      `Identified "${res.objectName}" (${res.suggestedCategory})`,
      'success'
    );
    return res;
  } catch (err: any) {
    recordAIActivity('error', 'Photo Recognition Failed', err?.message || 'Could not analyse image', 'error');
    throw err;
  }
}

export async function requestMemoryChat(params: {
  question: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  memories: Memory[];
  belongings: Belonging[];
  reminders: DailyReminder[];
}): Promise<AIMemoryChatResult> {
  const settings = getAISettings();
  if (!settings.masterAiEnabled || !settings.aiAssistantEnabled) {
    throw new AIClientError(
      'disabled',
      'AI Memory Assistant is currently paused in AI Privacy & Settings.',
      false
    );
  }

  const accessibleMemories = filterAccessibleMemories(params.memories, settings);
  const accessibleBelongings = settings.allowedMemoryAccess === 'none' ? [] : params.belongings;

  try {
    const res = await postAIJson<AIMemoryChatResult>('chat', '/api/ai/memory-chat', {
      question: params.question,
      history: params.history.slice(-6),
      relevantMemories: accessibleMemories.slice(0, 18).map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        date: m.date,
        category: m.category,
        locationName: m.lastKnownLocation || m.locationName,
        tags: m.tags,
      })),
      relevantBelongings: accessibleBelongings.slice(0, 18).map((b) => ({
        id: b.id,
        name: b.name,
        category: b.category,
        lastKnownLocation: b.lastKnownLocation,
        description: b.description,
        lastUpdated: b.lastUpdated,
        tags: b.tags,
      })),
      upcomingReminders: params.reminders
        .filter((r) => !r.completed)
        .slice(0, 8)
        .map((r) => ({ title: r.title, time: r.time, repeat: r.repeat })),
      language: getStoredLanguage(),
    });
    if (!res || typeof res.reply !== 'string' || !res.reply.trim()) {
      throw new AIClientError(
        'empty_response',
        'Findly AI returned an empty response. Please tap Retry.',
        true
      );
    }
    recordAIActivity('ai_chat', 'Memory Chat Question', params.question.slice(0, 80), 'success');
    return res;
  } catch (err: any) {
    const classified = classifyHttpOrNetworkError({ error: err });
    recordAIActivity('error', 'Memory Chat Error', classified.message, 'error');
    throw classified;
  }
}

export async function requestSemanticSmartSearch(params: {
  query: string;
  memories: Memory[];
  belongings: Belonging[];
}): Promise<AISemanticSearchResult> {
  const settings = getAISettings();
  if (!settings.masterAiEnabled || !settings.smartSearchEnabled) {
    throw new Error('Smart AI Search is disabled in AI Settings.');
  }

  const accessibleMemories = filterAccessibleMemories(params.memories, settings);
  const candidates = [
    ...accessibleMemories.map((m) => ({
      id: m.id,
      kind: 'memory' as const,
      title: m.title,
      description: m.description,
      category: m.category || m.mood,
      tags: m.tags,
      location: m.lastKnownLocation || m.locationName,
      date: m.date,
    })),
    ...(settings.allowedMemoryAccess === 'none'
      ? []
      : params.belongings.map((b) => ({
          id: b.id,
          kind: 'belonging' as const,
          title: b.name,
          description: b.description,
          category: b.category,
          tags: b.tags,
          location: b.lastKnownLocation,
          date: b.lastUpdated.split('T')[0],
        }))),
  ];

  const res = await postAIJson<AISemanticSearchResult>('smart-search', '/api/ai/smart-search', {
    query: params.query,
    candidates,
    language: getStoredLanguage(),
  });
  recordAIActivity('smart_search', `Smart Search: "${params.query}"`, res.summaryNote, 'success');
  return res;
}

export async function requestAutoOrganize(params: {
  title: string;
  description: string;
  existingTags: string[];
}): Promise<AIAutoOrganizeResult> {
  const settings = getAISettings();
  if (!settings.masterAiEnabled || !settings.autoCategoriesEnabled) {
    throw new Error('Automatic Memory Organisation is disabled in AI Settings.');
  }
  const res = await postAIJson<AIAutoOrganizeResult>('organize', '/api/ai/auto-organize', {
    title: params.title,
    description: params.description,
    existingTags: params.existingTags,
    language: getStoredLanguage(),
  });
  recordAIActivity(
    'auto_categorise',
    `Auto-Organise "${params.title || 'Memory'}"`,
    `Suggested ${res.suggestedCategory} · ${res.suggestedTags.join(', ')}`,
    'success'
  );
  return res;
}

