import type { AIQuotaScope } from '../types';

export type { AIQuotaScope };

const DEFAULT_DEPLOYED_BACKEND =
  'https://ais-pre-lw3jhzbonvjwwtlnfi27b3-679158920338.asia-east1.run.app';

const QUOTA_COOLDOWN_STORAGE_KEY = 'findly_ai_quota_cooldown_v1';

export type AIErrorCategory =
  | 'offline'
  | 'auth'
  | 'invalid_request'
  | 'quota'
  | 'server'
  | 'timeout'
  | 'empty_response'
  | 'disabled'
  | 'unknown';

export type AIConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'unavailable'
  | 'quota_exceeded';

export type AIConnectionLabel =
  | 'Connected'
  | 'Connecting'
  | 'AI Unavailable'
  | 'Quota Exceeded';

export interface AIConnectionSnapshot {
  status: AIConnectionStatus;
  label: AIConnectionLabel;
  lastCheckedAt?: string;
  lastSuccessAt?: string;
  latencyMs?: number;
  model?: string;
  detail?: string;
  hasVerifiedProbe: boolean;
  quotaScope?: AIQuotaScope;
  retryAvailableAt?: string;
  quotaMetric?: string;
  quotaId?: string;
}

export interface PersistedQuotaCooldown {
  quotaScope: AIQuotaScope;
  retryAvailableAt?: string;
  quotaMetric?: string;
  quotaId?: string;
  model?: string;
  detail: string;
  recordedAt: string;
}

export interface AIClientErrorOptions {
  quotaScope?: AIQuotaScope;
  retryAfterSeconds?: number;
  retryAvailableAt?: string;
  quotaMetric?: string;
  quotaId?: string;
  model?: string;
}

export class AIClientError extends Error {
  category: AIErrorCategory;
  retryable: boolean;
  status?: number;
  quotaScope?: AIQuotaScope;
  retryAfterSeconds?: number;
  retryAvailableAt?: string;
  quotaMetric?: string;
  quotaId?: string;
  model?: string;

  constructor(
    category: AIErrorCategory,
    message: string,
    retryable: boolean,
    status?: number,
    options?: AIClientErrorOptions
  ) {
    super(message);
    this.name = 'AIClientError';
    this.category = category;
    this.retryable = retryable;
    this.status = status;
    this.quotaScope = options?.quotaScope;
    this.retryAfterSeconds = options?.retryAfterSeconds;
    this.retryAvailableAt = options?.retryAvailableAt;
    this.quotaMetric = options?.quotaMetric;
    this.quotaId = options?.quotaId;
    this.model = options?.model;
  }
}

export function getRemainingCooldownSeconds(
  retryAvailableAt?: string,
  nowMs = Date.now()
): number {
  if (!retryAvailableAt) return 0;
  const targetMs = Date.parse(retryAvailableAt);
  if (!Number.isFinite(targetMs)) return 0;
  const diffMs = targetMs - nowMs;
  return diffMs > 0 ? Math.ceil(diffMs / 1000) : 0;
}

export function formatCooldownDuration(totalSeconds: number): string {
  const secs = Math.max(0, Math.ceil(totalSeconds));
  if (secs <= 0) return 'now';
  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  const remSecs = secs % 60;
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  if (minutes > 0) {
    return remSecs > 0 ? `${minutes}m ${remSecs}s` : `${minutes}m`;
  }
  return `${remSecs}s`;
}

export function isQuotaScopeRetryableAfterWait(scope?: AIQuotaScope): boolean {
  return scope === 'rate_limited' || scope === 'usage_limit';
}

export function canRetryAIClientError(
  err: Pick<AIClientError, 'category' | 'retryable' | 'quotaScope' | 'retryAvailableAt'>,
  nowMs = Date.now()
): boolean {
  if (err.category === 'quota') {
    if (err.quotaScope === 'plan_limit_zero') {
      return false;
    }
    const remaining = getRemainingCooldownSeconds(err.retryAvailableAt, nowMs);
    if (remaining > 0) {
      return false;
    }
    // For daily_exhausted, only allow a fresh check after the daily reset window expires;
    // for rate_limited/usage_limit, allow once cooldown expires (or immediately if no timer was provided).
    if (err.quotaScope === 'daily_exhausted') {
      return Boolean(err.retryAvailableAt);
    }
    return true;
  }
  return err.retryable;
}

function parseRetryAfterHeader(headerValue?: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;
  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    return Number.isFinite(secs) && secs >= 0 ? Math.ceil(secs) : undefined;
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const diff = Math.ceil((dateMs - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  }
  return undefined;
}

function readPersistedCooldownRaw(): PersistedQuotaCooldown | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(QUOTA_COOLDOWN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedQuotaCooldown;
    if (!parsed || typeof parsed !== 'object' || !parsed.quotaScope) {
      return null;
    }
    if (parsed.retryAvailableAt) {
      const remaining = getRemainingCooldownSeconds(parsed.retryAvailableAt);
      if (remaining <= 0) {
        window.localStorage.removeItem(QUOTA_COOLDOWN_STORAGE_KEY);
        return null;
      }
    } else if (parsed.recordedAt) {
      // Without an explicit Retry-After timestamp, expire cached cooldown after 90 seconds
      // (or 5 minutes for plan_limit_zero) so we don't freeze indefinitely.
      const ageMs = Date.now() - Date.parse(parsed.recordedAt);
      const maxAgeMs =
        parsed.quotaScope === 'plan_limit_zero' ? 5 * 60 * 1000 : 90 * 1000;
      if (!Number.isFinite(ageMs) || ageMs > maxAgeMs) {
        window.localStorage.removeItem(QUOTA_COOLDOWN_STORAGE_KEY);
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getActiveQuotaCooldown(): PersistedQuotaCooldown | null {
  return readPersistedCooldownRaw();
}

export function persistQuotaCooldown(entry: PersistedQuotaCooldown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUOTA_COOLDOWN_STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearPersistedQuotaCooldown(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(QUOTA_COOLDOWN_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
}

function buildQuotaErrorFromCooldown(cooldown: PersistedQuotaCooldown): AIClientError {
  const remaining = getRemainingCooldownSeconds(cooldown.retryAvailableAt);
  return new AIClientError(
    'quota',
    cooldown.detail,
    cooldown.quotaScope === 'rate_limited',
    429,
    {
      quotaScope: cooldown.quotaScope,
      retryAfterSeconds: remaining > 0 ? remaining : undefined,
      retryAvailableAt: cooldown.retryAvailableAt,
      quotaMetric: cooldown.quotaMetric,
      quotaId: cooldown.quotaId,
      model: cooldown.model,
    }
  );
}

function statusToLabel(status: AIConnectionStatus): AIConnectionLabel {
  switch (status) {
    case 'connected':
      return 'Connected';
    case 'connecting':
      return 'Connecting';
    case 'quota_exceeded':
      return 'Quota Exceeded';
    case 'unavailable':
    default:
      return 'AI Unavailable';
  }
}

function createInitialSnapshot(): AIConnectionSnapshot {
  const initialOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;
  if (initialOffline) {
    return {
      status: 'unavailable',
      label: 'AI Unavailable',
      detail: 'Device appears offline. Saved memories remain available.',
      hasVerifiedProbe: true,
    };
  }

  const activeCooldown = readPersistedCooldownRaw();
  if (activeCooldown) {
    return {
      status: 'quota_exceeded',
      label: 'Quota Exceeded',
      lastCheckedAt: activeCooldown.recordedAt,
      model: activeCooldown.model,
      detail: activeCooldown.detail,
      hasVerifiedProbe: true,
      quotaScope: activeCooldown.quotaScope,
      retryAvailableAt: activeCooldown.retryAvailableAt,
      quotaMetric: activeCooldown.quotaMetric,
      quotaId: activeCooldown.quotaId,
    };
  }

  return {
    status: 'connecting',
    label: 'Connecting',
    detail: 'Awaiting live AI check...',
    hasVerifiedProbe: false,
  };
}

let connectionSnapshot: AIConnectionSnapshot = createInitialSnapshot();

const statusListeners = new Set<(snap: AIConnectionSnapshot) => void>();

function emitConnectionSnapshot(next: AIConnectionSnapshot): void {
  connectionSnapshot = next;
  statusListeners.forEach((listener) => {
    try {
      listener(connectionSnapshot);
    } catch {
      // Ignore individual listener errors
    }
  });
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('offline', () => {
    emitConnectionSnapshot({
      ...connectionSnapshot,
      status: 'unavailable',
      label: 'AI Unavailable',
      lastCheckedAt: new Date().toISOString(),
      detail: 'Device is offline. Local memories and photos remain accessible.',
      hasVerifiedProbe: true,
      quotaScope: undefined,
      retryAvailableAt: undefined,
    });
  });

  window.addEventListener('online', () => {
    const activeCooldown = readPersistedCooldownRaw();
    if (activeCooldown) {
      emitConnectionSnapshot({
        status: 'quota_exceeded',
        label: 'Quota Exceeded',
        lastCheckedAt: activeCooldown.recordedAt,
        model: activeCooldown.model,
        detail: activeCooldown.detail,
        hasVerifiedProbe: true,
        quotaScope: activeCooldown.quotaScope,
        retryAvailableAt: activeCooldown.retryAvailableAt,
        quotaMetric: activeCooldown.quotaMetric,
        quotaId: activeCooldown.quotaId,
      });
      return;
    }

    // Do NOT assume Connected on network restore — transition to Connecting until a real request succeeds
    emitConnectionSnapshot({
      ...connectionSnapshot,
      status: 'connecting',
      label: 'Connecting',
      detail: 'Network restored. Waiting to verify live AI service.',
      hasVerifiedProbe: false,
      quotaScope: undefined,
      retryAvailableAt: undefined,
    });
  });
}

export function getAIConnectionSnapshot(): AIConnectionSnapshot {
  if (
    connectionSnapshot.status === 'quota_exceeded' &&
    connectionSnapshot.retryAvailableAt &&
    getRemainingCooldownSeconds(connectionSnapshot.retryAvailableAt) <= 0
  ) {
    clearPersistedQuotaCooldown();
  }
  return connectionSnapshot;
}

export function subscribeAIConnectionStatus(
  listener: (snap: AIConnectionSnapshot) => void
): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

export function markAIConnecting(detail = 'Contacting Findly AI service...'): void {
  emitConnectionSnapshot({
    ...connectionSnapshot,
    status: 'connecting',
    label: 'Connecting',
    detail,
  });
}

export function markAIConnected(meta?: {
  latencyMs?: number;
  model?: string;
  detail?: string;
}): void {
  clearPersistedQuotaCooldown();
  const now = new Date().toISOString();
  emitConnectionSnapshot({
    status: 'connected',
    label: 'Connected',
    lastCheckedAt: now,
    lastSuccessAt: now,
    latencyMs: meta?.latencyMs,
    model: meta?.model || connectionSnapshot.model,
    detail: meta?.detail || 'Live Gemini AI responded cleanly.',
    hasVerifiedProbe: true,
    quotaScope: undefined,
    retryAvailableAt: undefined,
    quotaMetric: undefined,
    quotaId: undefined,
  });
}

export function markAIFailed(err: AIClientError): void {
  const now = new Date().toISOString();
  if (err.category === 'invalid_request' && connectionSnapshot.status === 'connected') {
    return;
  }

  if (err.category === 'quota') {
    const scope: AIQuotaScope = err.quotaScope || 'usage_limit';
    const retryAvailableAt =
      err.retryAvailableAt ||
      (err.retryAfterSeconds && err.retryAfterSeconds > 0
        ? new Date(Date.now() + err.retryAfterSeconds * 1000).toISOString()
        : undefined);

    persistQuotaCooldown({
      quotaScope: scope,
      retryAvailableAt,
      quotaMetric: err.quotaMetric,
      quotaId: err.quotaId,
      model: err.model || connectionSnapshot.model,
      detail: err.message,
      recordedAt: now,
    });

    emitConnectionSnapshot({
      ...connectionSnapshot,
      status: 'quota_exceeded',
      label: 'Quota Exceeded',
      lastCheckedAt: now,
      model: err.model || connectionSnapshot.model,
      detail: err.message,
      hasVerifiedProbe: true,
      quotaScope: scope,
      retryAvailableAt,
      quotaMetric: err.quotaMetric,
      quotaId: err.quotaId,
    });
    return;
  }

  emitConnectionSnapshot({
    ...connectionSnapshot,
    status: 'unavailable',
    label: 'AI Unavailable',
    lastCheckedAt: now,
    model: err.model || connectionSnapshot.model,
    detail: err.message,
    hasVerifiedProbe: true,
    quotaScope: undefined,
    retryAvailableAt: undefined,
    quotaMetric: undefined,
    quotaId: undefined,
  });
}

export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (typeof window === 'undefined') {
    return normalizedPath;
  }

  const protocol = window.location?.protocol || '';
  if (protocol === 'http:' || protocol === 'https:') {
    return normalizedPath;
  }

  // Standalone Android WebView (`file://`, `app://`, `capacitor://`) needs an HTTPS origin
  const injectedBase = (window as any).__FINDLY_API_BASE__;
  let storedBase = '';
  try {
    storedBase = window.localStorage.getItem('findly_backend_url') || '';
  } catch {
    storedBase = '';
  }

  const envBase =
    (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE_URL) || '';

  const base = String(injectedBase || storedBase || envBase || DEFAULT_DEPLOYED_BACKEND)
    .trim()
    .replace(/\/+$/, '');

  return `${base}${normalizedPath}`;
}

export function assertNetworkAvailable(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new AIClientError(
      'offline',
      'Your device appears offline. Saved memories, belongings, and photos still work offline.',
      true
    );
  }
}

export interface AIErrorBodyShape {
  error?: string;
  code?: string;
  retryable?: boolean;
  quotaScope?: AIQuotaScope;
  retryAfterSeconds?: number;
  quotaMetric?: string;
  quotaId?: string;
  model?: string;
}

function inferQuotaScope(
  body: AIErrorBodyShape | null | undefined,
  retryAfterSeconds: number | undefined
): AIQuotaScope {
  if (
    body?.quotaScope === 'rate_limited' ||
    body?.quotaScope === 'daily_exhausted' ||
    body?.quotaScope === 'plan_limit_zero' ||
    body?.quotaScope === 'usage_limit'
  ) {
    return body.quotaScope;
  }
  const text = `${body?.error || ''} ${body?.quotaId || ''} ${body?.quotaMetric || ''}`.toLowerCase();
  if (text.includes('limit: 0') || text.includes('plan limit')) {
    return 'plan_limit_zero';
  }
  if (text.includes('perday') || text.includes('daily') || text.includes('rpd')) {
    return 'daily_exhausted';
  }
  if (text.includes('perminute') || text.includes('rate') || text.includes('rpm')) {
    return 'rate_limited';
  }
  if (retryAfterSeconds !== undefined && retryAfterSeconds > 0 && retryAfterSeconds <= 120) {
    return 'rate_limited';
  }
  if (retryAfterSeconds !== undefined && retryAfterSeconds > 120) {
    return 'daily_exhausted';
  }
  return 'usage_limit';
}

function buildQuotaUserMessage(
  scope: AIQuotaScope,
  serverMsg: string,
  retryAfterSeconds?: number
): string {
  if (serverMsg && !/temporarily busy/i.test(serverMsg)) {
    return serverMsg;
  }
  const waitHint =
    retryAfterSeconds && retryAfterSeconds > 0
      ? ` Retry window opens in ~${formatCooldownDuration(retryAfterSeconds)}.`
      : '';
  switch (scope) {
    case 'plan_limit_zero':
      return 'The Gemini API key or plan currently has a 0-request quota for this model. Update your Gemini billing/plan in Settings > Secrets.';
    case 'daily_exhausted':
      return `Findly AI has reached its daily Gemini usage limit. Your internet connection is working normally — wait for the daily quota reset${
        waitHint ? ` (~${formatCooldownDuration(retryAfterSeconds!)})` : ''
      } or upgrade your Gemini API plan.`;
    case 'rate_limited':
      return `Findly AI hit a short-term Gemini rate limit. Your internet connection is working — please wait briefly before retrying.${waitHint}`;
    default:
      return `Findly AI has temporarily reached its Gemini API usage limit. Your internet connection is fine.${waitHint}`;
  }
}

export function classifyHttpOrNetworkError(params: {
  error?: unknown;
  response?: Response;
  body?: AIErrorBodyShape | null;
}): AIClientError {
  const { error, response, body } = params;

  if (error instanceof AIClientError) {
    return error;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return new AIClientError(
      'offline',
      'Your device appears offline. Check your internet connection — saved memories remain accessible.',
      true
    );
  }

  if (error && (error as any).name === 'AbortError') {
    return new AIClientError(
      'timeout',
      'Findly AI took too long to respond. Please tap Retry.',
      true
    );
  }

  if (response && !response.ok) {
    const status = response.status;
    const code = String(body?.code || '').toUpperCase();
    const serverMsg = typeof body?.error === 'string' ? body.error.trim() : '';
    const model = typeof body?.model === 'string' ? body.model : undefined;

    if (status === 401 || status === 403 || code === 'AUTH_ERROR') {
      return new AIClientError(
        'auth',
        serverMsg || 'Gemini AI authentication needs attention in server configuration.',
        false,
        status,
        { model }
      );
    }

    if (status === 429 || code === 'QUOTA_EXCEEDED' || code === 'QUOTA_EXHAUSTED') {
      const headerRetryAfter = parseRetryAfterHeader(response.headers?.get('Retry-After'));
      const bodyRetryAfter =
        typeof body?.retryAfterSeconds === 'number' && Number.isFinite(body.retryAfterSeconds)
          ? Math.max(1, Math.ceil(body.retryAfterSeconds))
          : undefined;
      const retryAfterSeconds = bodyRetryAfter ?? headerRetryAfter;
      const quotaScope = inferQuotaScope(body, retryAfterSeconds);
      const effectiveSeconds =
        retryAfterSeconds ?? (quotaScope === 'rate_limited' ? 60 : undefined);
      const retryAvailableAt =
        effectiveSeconds && effectiveSeconds > 0
          ? new Date(Date.now() + effectiveSeconds * 1000).toISOString()
          : undefined;
      const retryable = quotaScope === 'rate_limited';

      return new AIClientError(
        'quota',
        buildQuotaUserMessage(quotaScope, serverMsg, effectiveSeconds),
        retryable,
        status,
        {
          quotaScope,
          retryAfterSeconds: effectiveSeconds,
          retryAvailableAt,
          quotaMetric: body?.quotaMetric,
          quotaId: body?.quotaId,
          model,
        }
      );
    }

    if (status === 400 || status === 422 || code === 'INVALID_REQUEST') {
      return new AIClientError(
        'invalid_request',
        serverMsg || 'Your message could not be processed. Please try rephrasing it.',
        false,
        status,
        { model }
      );
    }

    if (code === 'EMPTY_RESPONSE' || status === 502) {
      return new AIClientError(
        'empty_response',
        serverMsg || 'Findly AI returned an empty response. Please tap Retry.',
        true,
        status,
        { model }
      );
    }

    if (status >= 500 || code === 'SERVER_UNAVAILABLE') {
      return new AIClientError(
        'server',
        serverMsg || 'Findly AI server is temporarily unavailable. Please tap Retry shortly.',
        true,
        status,
        { model }
      );
    }

    return new AIClientError(
      'unknown',
      serverMsg || 'Findly AI could not complete your request.',
      true,
      status,
      { model }
    );
  }

  // Network-level failure (e.g. TypeError: Failed to fetch) while browser reports online
  if (error instanceof TypeError) {
    return new AIClientError(
      'server',
      'Unable to reach the Findly AI backend right now. Please tap Retry in a moment.',
      true
    );
  }

  const fallbackMessage =
    error instanceof Error && error.message.trim()
      ? error.message.trim()
      : 'Findly AI is temporarily unavailable.';

  return new AIClientError('unknown', fallbackMessage, true);
}

export function shouldAutoRetryAIError(err: AIClientError, attemptIndex: number): boolean {
  if (!err.retryable) return false;
  // Never automatically retry HTTP 429 quota, auth, invalid input, disabled, or confirmed offline
  if (
    err.category === 'quota' ||
    err.category === 'auth' ||
    err.category === 'invalid_request' ||
    err.category === 'disabled' ||
    err.category === 'offline'
  ) {
    return false;
  }
  // Allow at most 1 automatic retry for full request timeouts; up to maxRetries for transient network/5xx
  if (err.category === 'timeout') {
    return attemptIndex === 0;
  }
  return (
    err.category === 'server' ||
    err.category === 'empty_response' ||
    err.category === 'unknown'
  );
}

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      reject(abortErr);
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      cleanup();
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      reject(abortErr);
    };
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function postJsonWithIntelligentRetry<T>(params: {
  endpoint: string;
  body: unknown;
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  externalSignal?: AbortSignal;
  updateConnectionStatus?: boolean;
  bypassCooldown?: boolean;
}): Promise<{ data: T; latencyMs: number; attempts: number }> {
  const {
    endpoint,
    body,
    timeoutMs = 18000,
    maxRetries = 2,
    baseDelayMs = 900,
    externalSignal,
    updateConnectionStatus = true,
    bypassCooldown = false,
  } = params;

  // Respect active quota cooldowns unless user explicitly runs a manual connection test
  if (!bypassCooldown) {
    const activeCooldown = readPersistedCooldownRaw();
    if (activeCooldown) {
      const remaining = getRemainingCooldownSeconds(activeCooldown.retryAvailableAt);
      if (remaining > 0 || activeCooldown.quotaScope === 'daily_exhausted') {
        const cooldownErr = buildQuotaErrorFromCooldown(activeCooldown);
        if (updateConnectionStatus) {
          markAIFailed(cooldownErr);
        }
        throw cooldownErr;
      }
    }
  }

  const url = resolveApiUrl(endpoint);
  const overallStart = Date.now();
  let lastError: AIClientError | null = null;

  if (updateConnectionStatus) {
    markAIConnecting();
  }

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (externalSignal?.aborted) {
      const superseded = new AIClientError(
        'timeout',
        'Request was replaced by a newer query.',
        true
      );
      throw superseded;
    }

    try {
      assertNetworkAvailable();
    } catch (offlineErr) {
      const classified = classifyHttpOrNetworkError({ error: offlineErr });
      if (updateConnectionStatus) {
        markAIFailed(classified);
      }
      throw classified;
    }

    const attemptController = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      attemptController.abort();
    }, timeoutMs);

    const onExternalAbort = () => {
      attemptController.abort();
    };
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

    let response: Response | undefined;
    let parsedBody: any = null;

    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: attemptController.signal,
      });

      const rawText = await response.text();
      if (rawText && rawText.trim()) {
        try {
          parsedBody = JSON.parse(rawText);
        } catch {
          if (response.ok) {
            throw new AIClientError(
              'empty_response',
              'Findly AI returned an invalid response. Please tap Retry.',
              true,
              response.status
            );
          }
          parsedBody = null;
        }
      }

      if (!response.ok) {
        throw classifyHttpOrNetworkError({ response, body: parsedBody });
      }

      if (!parsedBody || typeof parsedBody !== 'object') {
        throw new AIClientError(
          'empty_response',
          'Findly AI returned an empty response. Please tap Retry.',
          true,
          response.status
        );
      }

      const latencyMs = Math.max(1, Date.now() - overallStart);
      if (updateConnectionStatus) {
        markAIConnected({
          latencyMs,
          model: typeof parsedBody?.model === 'string' ? parsedBody.model : undefined,
        });
      }

      return { data: parsedBody as T, latencyMs, attempts: attempt + 1 };
    } catch (err: any) {
      // Do not mark AI unavailable or retry if caller explicitly superseded/aborted this request
      if (externalSignal?.aborted && !timedOut) {
        throw err;
      }

      const classified = classifyHttpOrNetworkError({
        error: err,
        response,
        body: parsedBody,
      });
      lastError = classified;

      if (attempt < maxRetries && shouldAutoRetryAIError(classified, attempt)) {
        const delayMs = baseDelayMs * Math.pow(2, attempt);
        if (updateConnectionStatus) {
          markAIConnecting(
            `Temporary connection hiccup — retrying (${attempt + 1}/${maxRetries})...`
          );
        }
        try {
          await waitWithSignal(delayMs, externalSignal);
          continue;
        } catch {
          if (externalSignal?.aborted) {
            throw classified;
          }
        }
      }

      if (updateConnectionStatus) {
        markAIFailed(classified);
      }
      throw classified;
    } finally {
      window.clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  }

  const finalError =
    lastError ||
    new AIClientError('server', 'Findly AI is temporarily unavailable.', true);
  if (updateConnectionStatus) {
    markAIFailed(finalError);
  }
  throw finalError;
}
