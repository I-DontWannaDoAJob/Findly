import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type GeminiErrorCode =
  | 'AUTH_ERROR'
  | 'INVALID_REQUEST'
  | 'QUOTA_EXCEEDED'
  | 'SERVER_UNAVAILABLE'
  | 'EMPTY_RESPONSE';

export type GeminiQuotaScope =
  | 'rate_limited'
  | 'daily_exhausted'
  | 'plan_limit_zero'
  | 'usage_limit';

export class GeminiRouteError extends Error {
  statusCode: number;
  code: GeminiErrorCode;
  retryable: boolean;
  quotaScope?: GeminiQuotaScope;
  retryAfterSeconds?: number;
  quotaMetric?: string;
  quotaId?: string;
  model?: string;
  diagnosticSummary?: string;

  constructor(
    statusCode: number,
    code: GeminiErrorCode,
    message: string,
    retryable = false,
    meta?: {
      quotaScope?: GeminiQuotaScope;
      retryAfterSeconds?: number;
      quotaMetric?: string;
      quotaId?: string;
      model?: string;
      diagnosticSummary?: string;
    }
  ) {
    super(message);
    this.name = 'GeminiRouteError';
    this.statusCode = statusCode;
    this.code = code;
    this.retryable = retryable;
    this.quotaScope = meta?.quotaScope;
    this.retryAfterSeconds = meta?.retryAfterSeconds;
    this.quotaMetric = meta?.quotaMetric;
    this.quotaId = meta?.quotaId;
    this.model = meta?.model;
    this.diagnosticSummary = meta?.diagnosticSummary;
  }
}

function parseRetryDelaySeconds(rawDelay: unknown): number | undefined {
  if (typeof rawDelay === 'number' && Number.isFinite(rawDelay) && rawDelay > 0) {
    return Math.ceil(rawDelay);
  }
  if (typeof rawDelay !== 'string') return undefined;
  const trimmed = rawDelay.trim();
  const secMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*s$/i);
  if (secMatch) return Math.max(1, Math.ceil(parseFloat(secMatch[1])));
  const minMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*m$/i);
  if (minMatch) return Math.max(1, Math.ceil(parseFloat(minMatch[1]) * 60));
  const plainNum = Number(trimmed);
  if (Number.isFinite(plainNum) && plainNum > 0) return Math.ceil(plainNum);
  return undefined;
}

function sanitizeErrorSummary(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z\-_]{12,}/g, '[REDACTED_KEY]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 420);
}

interface ParsedGooglePayload {
  apiMessage?: string;
  apiStatus?: string;
  retryAfterSeconds?: number;
  quotaId?: string;
  quotaMetric?: string;
  quotaValue?: string;
  isLimitZero?: boolean;
  isDailyViolation?: boolean;
  isMinuteViolation?: boolean;
}

function parseGoogleErrorDetails(err: any, rawMsg: string): ParsedGooglePayload {
  const result: ParsedGooglePayload = {};

  // Try HTTP Retry-After header if exposed on SDK error
  const headerRetry =
    err?.headers?.get?.('retry-after') ??
    err?.headers?.['retry-after'] ??
    err?.response?.headers?.get?.('retry-after');
  const parsedHeaderDelay = parseRetryDelaySeconds(headerRetry);
  if (parsedHeaderDelay) {
    result.retryAfterSeconds = parsedHeaderDelay;
  }

  // Extract structured JSON payload embedded inside @google/genai ApiError message
  let jsonBody: any = null;
  const jsonStart = rawMsg.indexOf('{');
  if (jsonStart !== -1) {
    try {
      jsonBody = JSON.parse(rawMsg.slice(jsonStart));
    } catch {
      jsonBody = null;
    }
  }

  const errNode = jsonBody?.error && typeof jsonBody.error === 'object' ? jsonBody.error : jsonBody;
  if (errNode && typeof errNode === 'object') {
    if (typeof errNode.message === 'string') {
      result.apiMessage = errNode.message;
    }
    if (typeof errNode.status === 'string') {
      result.apiStatus = errNode.status;
    }
    const details = Array.isArray(errNode.details) ? errNode.details : [];
    for (const detail of details) {
      if (!detail || typeof detail !== 'object') continue;
      const typeStr = String(detail['@type'] || '');
      if (typeStr.includes('RetryInfo') && detail.retryDelay) {
        const delaySec = parseRetryDelaySeconds(detail.retryDelay);
        if (delaySec) {
          result.retryAfterSeconds = delaySec;
        }
      }
      if (typeStr.includes('QuotaFailure') && Array.isArray(detail.violations)) {
        for (const v of detail.violations) {
          if (!v || typeof v !== 'object') continue;
          const qId = String(v.quotaId || '');
          const qMetric = String(v.quotaMetric || '');
          const qVal = v.quotaValue !== undefined ? String(v.quotaValue) : '';
          if (qId && !result.quotaId) result.quotaId = qId;
          if (qMetric && !result.quotaMetric) result.quotaMetric = qMetric;
          if (qVal && !result.quotaValue) result.quotaValue = qVal;

          const combinedQuota = `${qId} ${qMetric}`.toUpperCase();
          if (
            combinedQuota.includes('PERDAY') ||
            combinedQuota.includes('PER_DAY') ||
            combinedQuota.includes('RPD') ||
            combinedQuota.includes('DAILY')
          ) {
            result.isDailyViolation = true;
          }
          if (
            combinedQuota.includes('PERMINUTE') ||
            combinedQuota.includes('PER_MINUTE') ||
            combinedQuota.includes('RPM') ||
            combinedQuota.includes('TPM')
          ) {
            result.isMinuteViolation = true;
          }
          if (qVal === '0') {
            result.isLimitZero = true;
          }
        }
      }
    }
  }

  // Fallback inspection on plain error text if structured details were omitted
  const fullUpper = `${rawMsg} ${result.apiMessage || ''}`.toUpperCase();
  if (!result.retryAfterSeconds) {
    const inlineRetryMatch = fullUpper.match(/RETRY(?:\s+IN|\s+AFTER)?\s+(\d+(?:\.\d+)?)\s*(S|SEC|SECONDS|M|MIN)/);
    if (inlineRetryMatch) {
      const val = parseFloat(inlineRetryMatch[1]);
      const unit = inlineRetryMatch[2];
      if (Number.isFinite(val) && val > 0) {
        result.retryAfterSeconds = Math.ceil(unit.startsWith('M') ? val * 60 : val);
      }
    }
  }
  if (fullUpper.includes('LIMIT: 0') || fullUpper.includes('LIMIT:0')) {
    result.isLimitZero = true;
  }
  if (
    fullUpper.includes('PERDAY') ||
    fullUpper.includes('PER DAY') ||
    fullUpper.includes('DAILY QUOTA') ||
    fullUpper.includes('DAILY LIMIT')
  ) {
    result.isDailyViolation = true;
  }
  if (
    fullUpper.includes('PERMINUTE') ||
    fullUpper.includes('PER MINUTE') ||
    fullUpper.includes('RATE LIMIT')
  ) {
    result.isMinuteViolation = true;
  }

  return result;
}

export function classifyGeminiError(err: any, usedModel?: string): GeminiRouteError {
  if (err instanceof GeminiRouteError) return err;

  const rawMsg = String(err?.message || err || '');
  const upper = rawMsg.toUpperCase();
  const status = Number(err?.status || err?.code || 0);
  const parsed = parseGoogleErrorDetails(err, rawMsg);
  const diagnosticSummary = sanitizeErrorSummary(
    `${status ? `HTTP ${status} ` : ''}${parsed.apiStatus || ''} ${parsed.quotaId || ''} ${parsed.apiMessage || rawMsg}`
  );

  if (
    rawMsg.includes('GEMINI_API_KEY') ||
    status === 401 ||
    status === 403 ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('UNAUTHENTICATED') ||
    upper.includes('API KEY NOT VALID')
  ) {
    return new GeminiRouteError(
      status === 403 ? 403 : 401,
      'AUTH_ERROR',
      'AI API key or permission configuration needs attention in Settings > Secrets.',
      false,
      { model: usedModel, diagnosticSummary }
    );
  }

  if (
    status === 429 ||
    parsed.apiStatus === 'RESOURCE_EXHAUSTED' ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('QUOTA') ||
    upper.includes('RATE LIMIT')
  ) {
    if (parsed.isLimitZero) {
      return new GeminiRouteError(
        429,
        'QUOTA_EXCEEDED',
        'This Gemini API key currently has zero active quota for this model. Check your Gemini API plan or billing in Settings > Secrets.',
        false,
        {
          quotaScope: 'plan_limit_zero',
          quotaMetric: parsed.quotaMetric,
          quotaId: parsed.quotaId,
          model: usedModel,
          diagnosticSummary,
        }
      );
    }

    if (parsed.isDailyViolation) {
      return new GeminiRouteError(
        429,
        'QUOTA_EXCEEDED',
        'Findly AI has reached its daily Gemini usage limit. Wait for the daily quota reset or switch to a higher-tier API plan.',
        false,
        {
          quotaScope: 'daily_exhausted',
          retryAfterSeconds: parsed.retryAfterSeconds,
          quotaMetric: parsed.quotaMetric,
          quotaId: parsed.quotaId,
          model: usedModel,
          diagnosticSummary,
        }
      );
    }

    if (parsed.isMinuteViolation || (parsed.retryAfterSeconds && parsed.retryAfterSeconds <= 120)) {
      const waitSec = parsed.retryAfterSeconds || 30;
      return new GeminiRouteError(
        429,
        'QUOTA_EXCEEDED',
        `Findly AI reached its temporary per-minute request limit. Please wait ${waitSec}s before retrying.`,
        true,
        {
          quotaScope: 'rate_limited',
          retryAfterSeconds: waitSec,
          quotaMetric: parsed.quotaMetric,
          quotaId: parsed.quotaId,
          model: usedModel,
          diagnosticSummary,
        }
      );
    }

    // Generic 429 without explicit PerDay vs PerMinute breakdown: allow manual retry only after cooldown
    const waitSec = parsed.retryAfterSeconds || 60;
    return new GeminiRouteError(
      429,
      'QUOTA_EXCEEDED',
      `Findly AI has temporarily reached its Gemini usage limit. Wait ${waitSec}s before retrying, reduce rapid requests, or check your API quota plan.`,
      true,
      {
        quotaScope: 'usage_limit',
        retryAfterSeconds: waitSec,
        quotaMetric: parsed.quotaMetric,
        quotaId: parsed.quotaId,
        model: usedModel,
        diagnosticSummary,
      }
    );
  }

  if (status === 400 || status === 422 || upper.includes('INVALID_ARGUMENT')) {
    return new GeminiRouteError(
      400,
      'INVALID_REQUEST',
      'The request could not be processed. Please rephrase and try again.',
      false,
      { model: usedModel, diagnosticSummary }
    );
  }

  return new GeminiRouteError(
    503,
    'SERVER_UNAVAILABLE',
    'The Gemini AI service is temporarily unavailable. Your internet may still be working—please tap Retry shortly.',
    true,
    { model: usedModel, diagnosticSummary }
  );
}

const PRIMARY_CHAT_MODEL = 'gemini-4-hydrogen';
const FALLBACK_FAST_MODEL = 'gemini-3.1-flash-lite';

async function withModelTimeout<T>(promise: Promise<T>, ms: number, modelName?: string): Promise<T> {
  return await Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(
        () =>
          reject(
            new GeminiRouteError(
              503,
              'SERVER_UNAVAILABLE',
              'The Gemini AI request timed out. Please tap Retry.',
              true,
              { model: modelName, diagnosticSummary: `Timeout after ${ms}ms on ${modelName || 'gemini'}` }
            )
          ),
        ms
      )
    ),
  ]);
}

async function callGeminiWithResilience(
  ai: GoogleGenAI,
  request: {
    contents: any;
    config?: Record<string, any>;
  }
) {
  const baseConfig = request.config ? { ...request.config } : {};

  try {
    return await withModelTimeout(
      ai.models.generateContent({
        model: PRIMARY_CHAT_MODEL,
        contents: request.contents,
        config: {
          ...baseConfig,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      12000,
      PRIMARY_CHAT_MODEL
    );
  } catch (primaryErr: any) {
    const classified = classifyGeminiError(primaryErr, PRIMARY_CHAT_MODEL);
    // CRITICAL: Never retry HTTP 429 quota/rate-limit, auth errors, or invalid requests
    if (
      classified.code === 'QUOTA_EXCEEDED' ||
      classified.code === 'AUTH_ERROR' ||
      classified.code === 'INVALID_REQUEST' ||
      !classified.retryable
    ) {
      throw classified;
    }

    // Transient 5xx / timeout on primary model only: try fast fallback once
    try {
      const { thinkingConfig: _ignored, ...fallbackConfig } = baseConfig;
      return await withModelTimeout(
        ai.models.generateContent({
          model: FALLBACK_FAST_MODEL,
          contents: request.contents,
          config: fallbackConfig,
        }),
        14000,
        FALLBACK_FAST_MODEL
      );
    } catch (fallbackErr: any) {
      throw classifyGeminiError(fallbackErr, FALLBACK_FAST_MODEL);
    }
  }
}

export interface AIConnectionTestResult {
  ok: boolean;
  model: string;
  latencyMs: number;
  replyPreview: string;
  testedAt: string;
}

export async function testGeminiConnection(): Promise<AIConnectionTestResult> {
  const ai = createClient();
  const startedAt = Date.now();
  let usedModel = PRIMARY_CHAT_MODEL;
  let response: any;

  try {
    response = await withModelTimeout(
      ai.models.generateContent({
        model: PRIMARY_CHAT_MODEL,
        contents: 'Connection verification check. Reply with OK.',
        config: {
          systemInstruction: 'Reply concisely with OK.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      10000,
      PRIMARY_CHAT_MODEL
    );
  } catch (primaryErr: any) {
    const classified = classifyGeminiError(primaryErr, PRIMARY_CHAT_MODEL);
    // Do NOT retry 429 quota or auth errors on test-connection either
    if (
      classified.code === 'QUOTA_EXCEEDED' ||
      classified.code === 'AUTH_ERROR' ||
      classified.code === 'INVALID_REQUEST' ||
      !classified.retryable
    ) {
      throw classified;
    }
    usedModel = FALLBACK_FAST_MODEL;
    try {
      response = await withModelTimeout(
        ai.models.generateContent({
          model: FALLBACK_FAST_MODEL,
          contents: 'Connection verification check. Reply with OK.',
          config: {
            systemInstruction: 'Reply concisely with OK.',
          },
        }),
        10000,
        FALLBACK_FAST_MODEL
      );
    } catch (fallbackErr: any) {
      throw classifyGeminiError(fallbackErr, FALLBACK_FAST_MODEL);
    }
  }

  const text = (response?.text ?? '').trim();
  if (!text) {
    throw new GeminiRouteError(
      502,
      'EMPTY_RESPONSE',
      'Findly AI returned an empty test response.',
      true,
      { model: usedModel }
    );
  }

  return {
    ok: true,
    model: usedModel,
    latencyMs: Math.max(1, Date.now() - startedAt),
    replyPreview: text.slice(0, 60),
    testedAt: new Date().toISOString(),
  };
}

export interface CompactBelongingInput {
  name: string;
  category?: string;
  lastKnownLocation?: string;
  description?: string;
  lastUpdated?: string;
  locationHistory?: Array<{ location: string; timestamp?: string; note?: string }>;
}

export interface CompactMemoryInput {
  title: string;
  locationName?: string;
  lastKnownLocation?: string;
  description?: string;
  date?: string;
}

export interface CompactPlaceInput {
  name: string;
  description?: string;
  directions?: string;
}

export interface CompactReminderInput {
  title: string;
  time?: string;
  category?: string;
  notes?: string;
  completed?: boolean;
}

export interface GuessLocationRequestBody {
  query: string;
  extraContext?: string;
  localTime?: string;
  language?: string;
  belongings?: CompactBelongingInput[];
  memories?: CompactMemoryInput[];
  places?: CompactPlaceInput[];
  reminders?: CompactReminderInput[];
}

export interface AIGuessItem {
  spot: string;
  confidence: 'High' | 'Medium' | 'Possible';
  why: string;
}

export interface AIGuessResponse {
  reasoningSummary: string;
  topGuesses: AIGuessItem[];
  nextStepTip: string;
  spokenReply: string;
}

export interface VoiceUnderstandRequestBody {
  transcript: string;
  language?: string;
  belongingNames?: string[];
  memoryTitles?: string[];
  placeNames?: string[];
}

export interface AIVoiceUnderstandResponse {
  action: 'FIND_ITEM' | 'NAVIGATE' | 'ADD_MEMORY' | 'ADD_BELONGING' | 'SAVE_LOCATION' | 'UNKNOWN';
  itemName?: string;
  clue?: string;
  location?: string;
  targetTab?: 'home' | 'items' | 'memories' | 'myday' | 'people' | 'places' | 'profile' | 'capture';
  spokenReply: string;
}

function createClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new GeminiRouteError(503, 'AUTH_ERROR', 'AI configuration needs attention.', false);
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function resolveLanguageName(code?: string): string {
  switch ((code || 'en').toLowerCase()) {
    case 'hi':
      return 'Hindi (हिन्दी)';
    case 'mr':
      return 'Marathi (मराठी)';
    case 'gu':
      return 'Gujarati (ગુજરાતી)';
    case 'es':
      return 'Spanish (Español)';
    case 'fr':
      return 'French (Français)';
    default:
      return 'English';
  }
}

export async function generateLocationGuesses(
  payload: GuessLocationRequestBody
): Promise<AIGuessResponse> {
  const ai = createClient();
  const responseLanguage = resolveLanguageName(payload.language);

  const contextSnapshot = {
    lostOrSearchedItem: payload.query,
    userRecentClue: payload.extraContext || null,
    localTime: payload.localTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    preferredLanguage: responseLanguage,
    savedBelongings: (payload.belongings || []).slice(0, 25),
    savedMemories: (payload.memories || []).slice(0, 15),
    homeRoomsAndPlaces: (payload.places || []).slice(0, 15),
    dailyRoutineReminders: (payload.reminders || []).slice(0, 12),
  };

  const languageRule =
    payload.language && payload.language !== 'en'
      ? `CRITICAL LANGUAGE REQUIREMENT: You MUST write every single text string in the JSON output (reasoningSummary, topGuesses[].spot, topGuesses[].why, nextStepTip, and spokenReply) exclusively in ${responseLanguage}, using its native script (do NOT reply in English). Only keep "confidence" as one of "High", "Medium", or "Possible". `
      : '';

  const response = await callGeminiWithResilience(ai, {
    contents: `Help find this item by reasoning carefully over the user's home layout, daily routines, saved belongings, recent clues, and natural human habits. Write all human-readable fields in ${responseLanguage}:\n\n${JSON.stringify(
      contextSnapshot,
      null,
      2
    )}`,
    config: {
      systemInstruction:
        'You are Findly AI, a calm, perceptive personal memory and lost-item detective helping an older adult or everyday user find a misplaced item. ' +
        'Use your own reasoning across the user’s real saved rooms (homeRoomsAndPlaces), daily routine habits (dailyRoutineReminders), time of day (localTime), other saved belongings/history (where related items like keys/wallet/glasses are kept together), any recent clue (userRecentClue), and common everyday behavior. ' +
        languageRule +
        'IMPORTANT HONESTY RULES: Never claim an unrecorded guess is a confirmed saved memory. Always present guesses as thoughtful deductions ("could be", "might have been set down"). Keep language warm, simple, clear, and concise (2-4 ranked guesses). Keep reasoningSummary to 1-2 short sentences, nextStepTip to 1 calm sentence, and spokenReply natural and easy to hear aloud in 1-2 sentences.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reasoningSummary: {
            type: Type.STRING,
            description: 'Warm 1-2 sentence explanation of how you reasoned about where the item might be.',
          },
          topGuesses: {
            type: Type.ARRAY,
            description: '3 to 4 ranked, concrete guesses inside the home or belongings.',
            items: {
              type: Type.OBJECT,
              properties: {
                spot: {
                  type: Type.STRING,
                  description: 'Specific spot or room to check.',
                },
                confidence: {
                  type: Type.STRING,
                  description: 'One of: High, Medium, Possible',
                },
                why: {
                  type: Type.STRING,
                  description: 'Clear, grounded 1-sentence reason connecting the clue, routine, room, or item habit.',
                },
              },
              required: ['spot', 'confidence', 'why'],
            },
          },
          nextStepTip: {
            type: Type.STRING,
            description: 'One calm, reassuring tip to help check without stress.',
          },
          spokenReply: {
            type: Type.STRING,
            description: 'A friendly 1-2 sentence spoken response naming the top 1-2 places to check.',
          },
        },
        required: ['reasoningSummary', 'topGuesses', 'nextStepTip', 'spokenReply'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Partial<AIGuessResponse>;

  const validGuesses: AIGuessItem[] = Array.isArray(parsed.topGuesses)
    ? parsed.topGuesses.slice(0, 4).map((g) => ({
        spot: String(g?.spot || '').trim() || 'Check the nearest table or entryway shelf',
        confidence:
          g?.confidence === 'High' || g?.confidence === 'Medium' || g?.confidence === 'Possible'
            ? g.confidence
            : 'Possible',
        why: String(g?.why || '').trim() || 'Common everyday spot for this type of item.',
      }))
    : [];

  return {
    reasoningSummary:
      parsed.reasoningSummary?.trim() ||
      `I reasoned over your rooms, routines, and everyday habits for "${payload.query}".`,
    topGuesses: validGuesses,
    nextStepTip:
      parsed.nextStepTip?.trim() ||
      'Take one calm look at the first spot above, then retrace where you last walked.',
    spokenReply:
      parsed.spokenReply?.trim() ||
      `Based on your rooms and habits, try checking ${validGuesses[0]?.spot || 'the nearest table or coat pocket'}.`,
  };
}

export async function understandConversationalVoice(
  payload: VoiceUnderstandRequestBody
): Promise<AIVoiceUnderstandResponse> {
  const ai = createClient();
  const responseLanguage = resolveLanguageName(payload.language);

  const response = await callGeminiWithResilience(ai, {
    contents: `Understand this spoken request from a Findly user (preferred response language: ${responseLanguage}):\n\nTranscript: "${payload.transcript}"\nKnown items: ${(payload.belongingNames || []).join(', ')}\nKnown rooms: ${(payload.placeNames || []).join(', ')}`,
    config: {
      systemInstruction:
        `You route natural spoken requests inside Findly (a memory & lost-item app). The user may speak in ${responseLanguage} or English. Classify into action: FIND_ITEM (looking for something lost/misplaced, also extract any clue like "I was on the veranda"), NAVIGATE (targetTab: home, items, memories, myday, people, places, guide, profile, capture), ADD_MEMORY, ADD_BELONGING, SAVE_LOCATION (extract itemName and location), or UNKNOWN. Keep spokenReply warm, in ${responseLanguage}, and under 18 words.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          action: { type: Type.STRING },
          itemName: { type: Type.STRING },
          clue: { type: Type.STRING },
          location: { type: Type.STRING },
          targetTab: { type: Type.STRING },
          spokenReply: { type: Type.STRING },
        },
        required: ['action', 'spokenReply'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Partial<AIVoiceUnderstandResponse>;
  const allowedActions = new Set([
    'FIND_ITEM',
    'NAVIGATE',
    'ADD_MEMORY',
    'ADD_BELONGING',
    'SAVE_LOCATION',
    'UNKNOWN',
  ]);

  return {
    action: (allowedActions.has(String(parsed.action))
      ? parsed.action
      : 'FIND_ITEM') as AIVoiceUnderstandResponse['action'],
    itemName: parsed.itemName?.trim() || undefined,
    clue: parsed.clue?.trim() || undefined,
    location: parsed.location?.trim() || undefined,
    targetTab: parsed.targetTab as AIVoiceUnderstandResponse['targetTab'],
    spokenReply: parsed.spokenReply?.trim() || 'Let me check that for you right away.',
  };
}

export interface AnalyzeFeedbackRequestBody {
  section: 'report_problem' | 'suggest_improvement' | 'share_experience';
  experienceMood: string;
  problemDescription: string;
  affectedArea?: string;
  whatTryingToDo?: string;
  whatHappenedInstead?: string;
  desiredChange?: string;
  language?: string;
  diagnostics?: Record<string, unknown>;
}

export interface AnalyzeFeedbackResult {
  category:
    | 'Photo and camera problems'
    | 'Saving problems'
    | 'Search problems'
    | 'Navigation problems'
    | 'Accessibility problems'
    | 'Performance problems'
    | 'Feature requests'
    | 'Other problems';
  problemType: string;
  affectedFeature: string;
  severity: 'Low' | 'Medium' | 'High';
  userGoal: string;
  possibleCauses: string[];
  solutionCategory: 'USER_SIDE_FIX' | 'APPLICATION_BUG' | 'FEATURE_IMPROVEMENT';
  friendlyExplanation: string;
  stepByStepFirstStep: string;
  clarifyingQuestion?: string;
  recommendedFix?: {
    actionType:
      | 'INCREASE_TEXT_SIZE'
      | 'ENABLE_HIGH_CONTRAST'
      | 'ENABLE_LARGE_BUTTONS'
      | 'ENABLE_SPOKEN_REPLIES'
      | 'OPEN_SEARCH'
      | 'OPEN_CAPTURE'
      | 'OPEN_GUIDE'
      | 'OPEN_ITEMS'
      | 'NONE';
    confirmationPrompt: string;
    buttonLabel: string;
  };
  technicalBugReport?: {
    title: string;
    possibleRootCause: string;
    suggestedCodeSolution: string;
  };
  featureRequestReport?: {
    title: string;
    userBenefit: string;
    suggestedDesignChange: string;
  };
  clusterTag: string;
}

const VALID_FEEDBACK_CATEGORIES = new Set([
  'Photo and camera problems',
  'Saving problems',
  'Search problems',
  'Navigation problems',
  'Accessibility problems',
  'Performance problems',
  'Feature requests',
  'Other problems',
]);

const VALID_FIX_ACTIONS = new Set([
  'INCREASE_TEXT_SIZE',
  'ENABLE_HIGH_CONTRAST',
  'ENABLE_LARGE_BUTTONS',
  'ENABLE_SPOKEN_REPLIES',
  'OPEN_SEARCH',
  'OPEN_CAPTURE',
  'OPEN_GUIDE',
  'OPEN_ITEMS',
  'NONE',
]);

export async function analyzeUserFeedback(
  payload: AnalyzeFeedbackRequestBody
): Promise<AnalyzeFeedbackResult> {
  const ai = createClient();
  const responseLanguage = resolveLanguageName(payload.language);
  const languageNote =
    payload.language && payload.language !== 'en'
      ? `Write friendlyExplanation, stepByStepFirstStep, clarifyingQuestion, confirmationPrompt, and buttonLabel in ${responseLanguage}. Keep category, solutionCategory, severity, actionType, and clusterTag in their exact English enum/slug formats.`
      : '';

  const safeInput = {
    section: payload.section,
    experienceMood: payload.experienceMood,
    userStatement: payload.problemDescription,
    affectedArea: payload.affectedArea || null,
    whatTryingToDo: payload.whatTryingToDo || null,
    whatHappenedInstead: payload.whatHappenedInstead || null,
    desiredChange: payload.desiredChange || null,
    deviceCapabilities: payload.diagnostics || {},
  };

  const response = await callGeminiWithResilience(ai, {
    contents: `Analyze this Findly user feedback and determine the best solution path:\n\n${JSON.stringify(
      safeInput,
      null,
      2
    )}`,
    config: {
      systemInstruction:
        'You are the Findly AI Feedback Analyser and Problem Solver for a personal memory & belongings app designed for older adults and everyday users. ' +
        'Your personality is patient, warm, respectful, and crystal clear: NEVER blame the user, avoid technical jargon when speaking to the user, and give ONE clear step at a time. ' +
        'Classify every report into one of 8 categories: "Photo and camera problems", "Saving problems", "Search problems", "Navigation problems", "Accessibility problems", "Performance problems", "Feature requests", or "Other problems". ' +
        'Classify solutionCategory into exactly one of: ' +
        '1) "USER_SIDE_FIX" (resolvable via existing settings like INCREASE_TEXT_SIZE, ENABLE_HIGH_CONTRAST, ENABLE_LARGE_BUTTONS, ENABLE_SPOKEN_REPLIES, or guiding them to OPEN_SEARCH, OPEN_CAPTURE, OPEN_GUIDE, OPEN_ITEMS), ' +
        '2) "APPLICATION_BUG" (likely app error/permission/browser issue; generate technicalBugReport with possibleRootCause and suggestedCodeSolution for developers—NEVER claim the bug is already fixed or patched!), or ' +
        '3) "FEATURE_IMPROVEMENT" (user suggestion like bigger buttons, simpler layout, new voice commands; generate featureRequestReport). ' +
        'Also create a short kebab-case clusterTag (e.g. "text-too-small", "photo-save-permission", "cant-find-search") so similar feedback groups together. ' +
        languageNote,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          problemType: { type: Type.STRING },
          affectedFeature: { type: Type.STRING },
          severity: { type: Type.STRING },
          userGoal: { type: Type.STRING },
          possibleCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
          solutionCategory: { type: Type.STRING },
          friendlyExplanation: { type: Type.STRING },
          stepByStepFirstStep: { type: Type.STRING },
          clarifyingQuestion: { type: Type.STRING },
          recommendedFix: {
            type: Type.OBJECT,
            properties: {
              actionType: { type: Type.STRING },
              confirmationPrompt: { type: Type.STRING },
              buttonLabel: { type: Type.STRING },
            },
            required: ['actionType', 'confirmationPrompt', 'buttonLabel'],
          },
          technicalBugReport: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              possibleRootCause: { type: Type.STRING },
              suggestedCodeSolution: { type: Type.STRING },
            },
            required: ['title', 'possibleRootCause', 'suggestedCodeSolution'],
          },
          featureRequestReport: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              userBenefit: { type: Type.STRING },
              suggestedDesignChange: { type: Type.STRING },
            },
            required: ['title', 'userBenefit', 'suggestedDesignChange'],
          },
          clusterTag: { type: Type.STRING },
        },
        required: [
          'category',
          'problemType',
          'affectedFeature',
          'severity',
          'userGoal',
          'possibleCauses',
          'solutionCategory',
          'friendlyExplanation',
          'stepByStepFirstStep',
          'clusterTag',
        ],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Partial<AnalyzeFeedbackResult>;

  const category = VALID_FEEDBACK_CATEGORIES.has(String(parsed.category))
    ? (parsed.category as AnalyzeFeedbackResult['category'])
    : 'Other problems';

  const severity: 'Low' | 'Medium' | 'High' =
    parsed.severity === 'High' || parsed.severity === 'Medium' || parsed.severity === 'Low'
      ? parsed.severity
      : 'Medium';

  const solutionCategory: AnalyzeFeedbackResult['solutionCategory'] =
    parsed.solutionCategory === 'USER_SIDE_FIX' ||
    parsed.solutionCategory === 'APPLICATION_BUG' ||
    parsed.solutionCategory === 'FEATURE_IMPROVEMENT'
      ? parsed.solutionCategory
      : payload.section === 'suggest_improvement'
      ? 'FEATURE_IMPROVEMENT'
      : 'USER_SIDE_FIX';

  const actionType =
    parsed.recommendedFix?.actionType && VALID_FIX_ACTIONS.has(parsed.recommendedFix.actionType)
      ? parsed.recommendedFix.actionType
      : 'NONE';

  return {
    category,
    problemType: parsed.problemType?.trim() || 'General usability question',
    affectedFeature: parsed.affectedFeature?.trim() || payload.affectedArea || 'Findly App',
    severity,
    userGoal: parsed.userGoal?.trim() || 'Use Findly smoothly and comfortably',
    possibleCauses: Array.isArray(parsed.possibleCauses)
      ? parsed.possibleCauses.slice(0, 3).map((c) => String(c))
      : ['Settings or screen guidance may need a quick adjustment.'],
    solutionCategory,
    friendlyExplanation:
      parsed.friendlyExplanation?.trim() ||
      'Thank you for sharing this with us. Let us look into this calmly together.',
    stepByStepFirstStep:
      parsed.stepByStepFirstStep?.trim() ||
      'Tell me if you would like to try the recommended step below, and we will go one step at a time.',
    clarifyingQuestion: parsed.clarifyingQuestion?.trim() || undefined,
    recommendedFix:
      actionType !== 'NONE' && parsed.recommendedFix
        ? {
            actionType,
            confirmationPrompt:
              parsed.recommendedFix.confirmationPrompt?.trim() ||
              'Would you like me to apply this helpful adjustment for you?',
            buttonLabel: parsed.recommendedFix.buttonLabel?.trim() || 'Yes, Apply Setting',
          }
        : undefined,
    technicalBugReport: parsed.technicalBugReport
      ? {
          title: parsed.technicalBugReport.title?.trim() || 'Reported App Issue',
          possibleRootCause:
            parsed.technicalBugReport.possibleRootCause?.trim() || 'Needs developer inspection.',
          suggestedCodeSolution:
            parsed.technicalBugReport.suggestedCodeSolution?.trim() ||
            'Review component state and device permission handling.',
        }
      : undefined,
    featureRequestReport: parsed.featureRequestReport
      ? {
          title: parsed.featureRequestReport.title?.trim() || 'User Improvement Idea',
          userBenefit:
            parsed.featureRequestReport.userBenefit?.trim() || 'Improves clarity and ease of use.',
          suggestedDesignChange:
            parsed.featureRequestReport.suggestedDesignChange?.trim() ||
            'Consider incorporating this improvement in the next release.',
        }
      : undefined,
    clusterTag:
      (parsed.clusterTag || 'general-feedback')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'general-feedback',
  };
}

export interface SupportChatRequestBody {
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  language?: string;
  diagnostics?: Record<string, unknown>;
}

export interface SupportChatResponse {
  reply: string;
  followUpQuestion?: string;
  suggestedAction?: {
    actionType:
      | 'INCREASE_TEXT_SIZE'
      | 'ENABLE_HIGH_CONTRAST'
      | 'ENABLE_LARGE_BUTTONS'
      | 'ENABLE_SPOKEN_REPLIES'
      | 'OPEN_SEARCH'
      | 'OPEN_CAPTURE'
      | 'OPEN_GUIDE'
      | 'OPEN_ITEMS'
      | 'NONE';
    confirmationPrompt: string;
    buttonLabel: string;
  };
}

export async function supportChatRespond(
  payload: SupportChatRequestBody
): Promise<SupportChatResponse> {
  const ai = createClient();
  const responseLanguage = resolveLanguageName(payload.language);
  const recentHistory = (payload.history || []).slice(-10);

  const response = await callGeminiWithResilience(ai, {
    contents: `Current troubleshooting conversation (ONLY use context from this conversation and safe device capabilities below; do NOT invent prior sessions):\n\nCapabilities: ${JSON.stringify(
      payload.diagnostics || {}
    )}\n\nMessages:\n${recentHistory
      .map((m) => `${m.role === 'user' ? 'User' : 'Findly AI'}: ${m.text}`)
      .join('\n')}`,
    config: {
      systemInstruction:
        'You are Findly AI Support, a calm, patient, encouraging helper assisting older adults and everyday users with Findly. ' +
        'RULES: Never blame the user. Use simple, friendly non-technical language. Give ONE small step or ONE gentle clarifying question at a time (like "Let\'s solve this together. Are you able to open the Capture section?"). ' +
        'Confirm whether the step worked before moving on. Never claim an app code bug has been fixed automatically. ' +
        'If a supported user-side fix helps (INCREASE_TEXT_SIZE, ENABLE_HIGH_CONTRAST, ENABLE_LARGE_BUTTONS, ENABLE_SPOKEN_REPLIES, OPEN_SEARCH, OPEN_CAPTURE, OPEN_GUIDE, OPEN_ITEMS), include suggestedAction with a polite confirmationPrompt so the user can choose Yes or No. Otherwise set actionType to "NONE". ' +
        `Reply naturally in ${responseLanguage} in 1-3 short, comforting sentences.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          followUpQuestion: { type: Type.STRING },
          suggestedAction: {
            type: Type.OBJECT,
            properties: {
              actionType: { type: Type.STRING },
              confirmationPrompt: { type: Type.STRING },
              buttonLabel: { type: Type.STRING },
            },
            required: ['actionType', 'confirmationPrompt', 'buttonLabel'],
          },
        },
        required: ['reply'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new GeminiRouteError(
      502,
      'EMPTY_RESPONSE',
      'Findly AI returned an empty response. Please try again.',
      true
    );
  }
  let parsed: Partial<SupportChatResponse>;
  try {
    parsed = JSON.parse(rawText) as Partial<SupportChatResponse>;
  } catch {
    throw new GeminiRouteError(
      502,
      'EMPTY_RESPONSE',
      'Findly AI returned an invalid response. Please try again.',
      true
    );
  }

  const replyText = parsed.reply?.trim();
  if (!replyText) {
    throw new GeminiRouteError(
      502,
      'EMPTY_RESPONSE',
      'Findly AI returned an empty response. Please try again.',
      true
    );
  }

  const actionType =
    parsed.suggestedAction?.actionType && VALID_FIX_ACTIONS.has(parsed.suggestedAction.actionType)
      ? parsed.suggestedAction.actionType
      : 'NONE';

  return {
    reply: replyText,
    followUpQuestion: parsed.followUpQuestion?.trim() || undefined,
    suggestedAction:
      actionType !== 'NONE' && parsed.suggestedAction
        ? {
            actionType,
            confirmationPrompt:
              parsed.suggestedAction.confirmationPrompt?.trim() ||
              'Would you like me to apply this setting for you?',
            buttonLabel: parsed.suggestedAction.buttonLabel?.trim() || 'Yes, Apply Now',
          }
        : undefined,
  };
}

// ============================================================================
// 4. AI OBJECT RECOGNITION (VISION)
// ============================================================================

export interface RecognizeObjectRequestBody {
  imageDataUrl: string;
  mode?: 'memory' | 'belonging';
  language?: string;
}

export interface RecognizeObjectResponse {
  isClear: boolean;
  confidenceNote: string;
  objectName: string;
  suggestedCategory:
    | 'Electronics'
    | 'Documents'
    | 'Accessories'
    | 'Clothing'
    | 'Household'
    | 'School'
    | 'Personal'
    | 'Travel'
    | 'Other';
  description: string;
  suggestedTags: string[];
  suggestedReminderIdea?: string;
}

const VALID_AI_CATEGORIES = new Set([
  'Electronics',
  'Documents',
  'Accessories',
  'Clothing',
  'Household',
  'School',
  'Personal',
  'Travel',
  'Other',
]);

export async function recognizeObjectFromImage(
  payload: RecognizeObjectRequestBody
): Promise<RecognizeObjectResponse> {
  const ai = createClient();
  const responseLanguage = resolveLanguageName(payload.language);
  const rawUrl = String(payload.imageDataUrl || '').trim();

  const match = rawUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Please choose a valid photo from your camera or gallery to analyse.');
  }

  const mimeType = match[1];
  const base64Data = match[2];
  if (!base64Data || base64Data.length < 64) {
    throw new Error('The image appears empty or unreadable. Please take another photo.');
  }

  const languageNote =
    payload.language && payload.language !== 'en'
      ? `Write objectName, description, confidenceNote, suggestedTags, and suggestedReminderIdea in ${responseLanguage}. Keep suggestedCategory strictly as one of the exact English enums.`
      : '';

  const response = await callGeminiWithResilience(ai, {
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        {
          text:
            `Identify the primary object or scene in this photograph for the user's personal memory vault (${payload.mode || 'memory'} mode). ` +
            'Follow strict honesty: if the photo is blurry, dark, cropped, or ambiguous, set isClear=false and clearly mention uncertainty in confidenceNote rather than guessing with false certainty. ' +
            languageNote,
        },
      ],
    },
    config: {
      systemInstruction:
        'You are Findly Vision, an accurate, honest personal memory organizer. ' +
        'Identify everyday objects (keys, glasses, electronics, chargers, documents, passports, school notebooks, clothing, travel items, household objects). ' +
        'Classify suggestedCategory into exactly one of: Electronics, Documents, Accessories, Clothing, Household, School, Personal, Travel, Other. ' +
        'Provide 3 to 5 concise tags and a 1-2 sentence helpful description. Never invent details not visible in the image. If unclear, set isClear=false.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isClear: { type: Type.BOOLEAN },
          confidenceNote: { type: Type.STRING },
          objectName: { type: Type.STRING },
          suggestedCategory: { type: Type.STRING },
          description: { type: Type.STRING },
          suggestedTags: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedReminderIdea: { type: Type.STRING },
        },
        required: [
          'isClear',
          'confidenceNote',
          'objectName',
          'suggestedCategory',
          'description',
          'suggestedTags',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<RecognizeObjectResponse>;
  const suggestedCategory = VALID_AI_CATEGORIES.has(String(parsed.suggestedCategory))
    ? (parsed.suggestedCategory as RecognizeObjectResponse['suggestedCategory'])
    : 'Other';

  return {
    isClear: typeof parsed.isClear === 'boolean' ? parsed.isClear : true,
    confidenceNote:
      parsed.confidenceNote?.trim() ||
      (parsed.isClear === false
        ? 'The photo appears somewhat unclear — please review or edit the details.'
        : 'Identified clearly from your photograph.'),
    objectName: parsed.objectName?.trim() || 'Personal Item',
    suggestedCategory,
    description:
      parsed.description?.trim() || 'Everyday item photographed for your Findly memory vault.',
    suggestedTags: Array.isArray(parsed.suggestedTags)
      ? parsed.suggestedTags.slice(0, 5).map((t) => String(t).trim()).filter(Boolean)
      : [suggestedCategory, 'SavedPhoto'],
    suggestedReminderIdea: parsed.suggestedReminderIdea?.trim() || undefined,
  };
}

// ============================================================================
// 5. GROUNDED AI MEMORY CHAT
// ============================================================================

export interface MemoryChatRequestBody {
  question: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  relevantMemories: Array<{
    id: string;
    title: string;
    description: string;
    date: string;
    category?: string;
    locationName?: string;
    tags?: string[];
  }>;
  relevantBelongings: Array<{
    id: string;
    name: string;
    category: string;
    lastKnownLocation: string;
    description: string;
    lastUpdated: string;
    tags?: string[];
  }>;
  upcomingReminders?: Array<{ title: string; time: string; repeat: string }>;
  language?: string;
}

export interface MemoryChatServerResponse {
  reply: string;
  referencedIds: Array<{ type: 'memory' | 'belonging'; id: string; title: string }>;
  suggestedFollowUp?: string;
}

export async function memoryChatRespond(
  payload: MemoryChatRequestBody
): Promise<MemoryChatServerResponse> {
  const ai = createClient();
  const responseLanguage = resolveLanguageName(payload.language);

  const memoryMap = new Map(
    (payload.relevantMemories || []).map((m) => [m.id, { type: 'memory' as const, id: m.id, title: m.title }])
  );
  const belongingMap = new Map(
    (payload.relevantBelongings || []).map((b) => [
      b.id,
      { type: 'belonging' as const, id: b.id, title: b.name },
    ])
  );

  const contextPayload = {
    question: payload.question,
    recentConversation: (payload.history || []).slice(-6),
    savedMemories: (payload.relevantMemories || []).slice(0, 18),
    savedBelongings: (payload.relevantBelongings || []).slice(0, 18),
    upcomingReminders: (payload.upcomingReminders || []).slice(0, 8),
  };

  const response = await callGeminiWithResilience(ai, {
    contents: `Respond warmly and naturally in ${responseLanguage} to the user's latest message, using recentConversation to understand follow-up questions (like "What about my wallet?") and grounding EVERY factual claim strictly in savedMemories, savedBelongings, and upcomingReminders:\n\n${JSON.stringify(
      contextPayload,
      null,
      2
    )}`,
    config: {
      systemInstruction:
        'You are Findly, a warm, calm, attentive personal memory assistant speaking directly with the user like a helpful, trustworthy friend. ' +
        'CONVERSATIONAL STYLE (IMPORTANT FOR VOICE & CHAT): ' +
        '1. Speak naturally using everyday conversational phrasing and natural contractions (such as "I\'m", "you\'ve", "it\'s", "didn\'t", "there\'s"). ' +
        '2. Keep answers concise and direct for simple questions (1 to 2 natural sentences), and give calm, well-paced details only when summarizing multiple items or detailed notes. ' +
        '3. Do not robotically repeat the user\'s question back to them. Vary transitions naturally ("Let\'s see...", "You saved...", "Sure thing—...") without sounding repetitive. ' +
        '4. Use recentConversation to understand follow-up questions seamlessly (e.g. if they ask "Where are my keys?" and then "What about my wallet?", look up the wallet right away). ' +
        '5. If the request is ambiguous or matches multiple saved items, give what is clear and ask one gentle clarifying question to narrow it down. ' +
        '6. Write reply in plain, natural spoken-friendly sentences ONLY—NEVER use markdown symbols (no **, *, #, _, `, bullet lists), raw JSON, or emoji clutter so the reply sounds effortless when read aloud. ' +
        'HONESTY & STRICT GROUNDING RULES: ' +
        'Never invent, guess, or assume objects, rooms, locations, dates, people, or events not explicitly present in savedMemories, savedBelongings, or upcomingReminders. ' +
        'Never claim personal feelings, human experiences, or memories of your own. ' +
        'If nothing in the saved records answers the question, kindly and honestly say you could not find that saved in Findly yet, and optionally offer one brief way they could save or check it. ' +
        'Include matching record IDs in matchedIds (using the exact "id" values from savedMemories or savedBelongings) only for records you directly referenced.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          matchedIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedFollowUp: { type: Type.STRING },
        },
        required: ['reply', 'matchedIds'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new GeminiRouteError(
      502,
      'EMPTY_RESPONSE',
      'Findly AI returned an empty response. Please try again.',
      true
    );
  }
  let parsed: {
    reply?: string;
    matchedIds?: string[];
    suggestedFollowUp?: string;
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new GeminiRouteError(
      502,
      'EMPTY_RESPONSE',
      'Findly AI returned an invalid response. Please try again.',
      true
    );
  }

  const replyText = parsed.reply?.trim();
  if (!replyText) {
    throw new GeminiRouteError(
      502,
      'EMPTY_RESPONSE',
      'Findly AI returned an empty response. Please try again.',
      true
    );
  }

  const referencedIds: Array<{ type: 'memory' | 'belonging'; id: string; title: string }> = [];
  for (const rawId of parsed.matchedIds || []) {
    const m = memoryMap.get(rawId);
    if (m) {
      referencedIds.push(m);
      continue;
    }
    const b = belongingMap.get(rawId);
    if (b) {
      referencedIds.push(b);
    }
  }

  return {
    reply: replyText,
    referencedIds: referencedIds.slice(0, 4),
    suggestedFollowUp: parsed.suggestedFollowUp?.trim() || undefined,
  };
}

// ============================================================================
// 6. NATURAL LANGUAGE SMART SEARCH RERANKING
// ============================================================================

export interface SemanticSearchRequestBody {
  query: string;
  candidates: Array<{
    id: string;
    kind: 'memory' | 'belonging';
    title: string;
    description: string;
    category?: string;
    tags?: string[];
    location?: string;
    date: string;
  }>;
  language?: string;
}

export interface SemanticSearchResponse {
  matchedIds: Array<{ id: string; reason: string; relevance: 'High' | 'Medium' }>;
  alternativeQueries: string[];
  summaryNote: string;
}

export async function semanticSmartSearch(
  payload: SemanticSearchRequestBody
): Promise<SemanticSearchResponse> {
  const ai = createClient();
  const responseLanguage = resolveLanguageName(payload.language);
  const validIds = new Set((payload.candidates || []).map((c) => c.id));

  const response = await callGeminiWithResilience(ai, {
    contents: `Today is ${new Date().toISOString().split('T')[0]}. Find matching saved records in ${responseLanguage} for the natural-language search query "${payload.query}":\n\n${JSON.stringify(
      (payload.candidates || []).slice(0, 35),
      null,
      2
    )}`,
    config: {
      systemInstruction:
        'You are Findly Smart Search. Interpret conversational queries (approximate descriptions, colors, date expressions like "last month", "yesterday", "recently", categories like "school" or "electronics") and match ONLY actual records provided in the candidate list. ' +
        'Never invent items or pretend an item exists if nothing matches. Always provide 2-3 helpful alternativeQueries when results are sparse.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          matchedIds: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                reason: { type: Type.STRING },
                relevance: { type: Type.STRING },
              },
              required: ['id', 'reason', 'relevance'],
            },
          },
          alternativeQueries: { type: Type.ARRAY, items: { type: Type.STRING } },
          summaryNote: { type: Type.STRING },
        },
        required: ['matchedIds', 'alternativeQueries', 'summaryNote'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<SemanticSearchResponse>;
  const filteredMatches = (parsed.matchedIds || [])
    .filter((item) => item && validIds.has(item.id))
    .slice(0, 12)
    .map((item) => ({
      id: item.id,
      reason: String(item.reason || 'Matched your description').trim(),
      relevance: (item.relevance === 'High' ? 'High' : 'Medium') as 'High' | 'Medium',
    }));

  return {
    matchedIds: filteredMatches,
    alternativeQueries: Array.isArray(parsed.alternativeQueries)
      ? parsed.alternativeQueries.slice(0, 3).map((q) => String(q))
      : ['keys', 'documents', 'electronics'],
    summaryNote:
      parsed.summaryNote?.trim() ||
      (filteredMatches.length > 0
        ? `Found ${filteredMatches.length} matching item${filteredMatches.length === 1 ? '' : 's'}.`
        : `No saved memories matched "${payload.query}".`),
  };
}

// ============================================================================
// 7. AUTOMATIC MEMORY ORGANISATION
// ============================================================================

export interface AutoOrganizeRequestBody {
  title: string;
  description: string;
  existingTags?: string[];
  language?: string;
}

export interface AutoOrganizeResponse {
  suggestedCategory: RecognizeObjectResponse['suggestedCategory'];
  suggestedTags: string[];
  reason: string;
}

export async function autoOrganizeMemory(
  payload: AutoOrganizeRequestBody
): Promise<AutoOrganizeResponse> {
  const ai = createClient();
  const responseLanguage = resolveLanguageName(payload.language);

  const response = await callGeminiWithResilience(ai, {
    contents: `Suggest a category and helpful tags in ${responseLanguage} for this saved memory:\nTitle: ${payload.title}\nDescription: ${payload.description}\nExisting Tags: ${(payload.existingTags || []).join(', ')}`,
    config: {
      systemInstruction:
        'Classify this memory into exactly one of: Electronics, Documents, Accessories, Clothing, Household, School, Personal, Travel, Other. ' +
        'Return 3-5 clean, useful tags and a 1-sentence reason.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestedCategory: { type: Type.STRING },
          suggestedTags: { type: Type.ARRAY, items: { type: Type.STRING } },
          reason: { type: Type.STRING },
        },
        required: ['suggestedCategory', 'suggestedTags', 'reason'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<AutoOrganizeResponse>;
  const suggestedCategory = VALID_AI_CATEGORIES.has(String(parsed.suggestedCategory))
    ? (parsed.suggestedCategory as RecognizeObjectResponse['suggestedCategory'])
    : 'Personal';

  return {
    suggestedCategory,
    suggestedTags: Array.isArray(parsed.suggestedTags)
      ? parsed.suggestedTags.slice(0, 5).map((t) => String(t).trim()).filter(Boolean)
      : [suggestedCategory],
    reason: parsed.reason?.trim() || `Organised under ${suggestedCategory}.`,
  };
}

