import {
  ApprovedImprovementTip,
  FeedbackAIAnalysis,
  FeedbackCategory,
  FeedbackRecord,
  FeedbackSectionType,
  FeedbackStatus,
  ExperienceMood,
  RecommendedFixAction,
  SupportChatMessage,
} from '../types';
import { getStoredLanguage } from '../i18n/LanguageContext';
import { getSafeDeviceDiagnostics } from '../utils/accessibility';
import {
  AIClientError,
  assertNetworkAvailable,
  classifyHttpOrNetworkError,
  postJsonWithIntelligentRetry,
  resolveApiUrl,
} from './apiConfig';

const DEVICE_ID_KEY = 'findly_device_id';
const MY_FEEDBACK_KEY = 'findly_my_feedback';
const AI_CONSENT_KEY = 'findly_feedback_ai_consent';

export function getOrCreateClientId(): string {
  if (typeof window === 'undefined') return 'local-client';
  try {
    let id = window.localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `dev-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      window.localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return `temp-${Date.now()}`;
  }
}

export function getStoredAIConsent(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AI_CONSENT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveStoredAIConsent(granted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AI_CONSENT_KEY, granted ? 'true' : 'false');
  } catch {}
}

export function getMyFeedbackHistory(): FeedbackRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MY_FEEDBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveMyFeedbackHistory(records: FeedbackRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MY_FEEDBACK_KEY, JSON.stringify(records));
  } catch {}
}

export interface SubmitFeedbackInput {
  section: FeedbackSectionType;
  experienceMood: ExperienceMood;
  problemDescription: string;
  affectedArea?: string;
  whatTryingToDo?: string;
  whatHappenedInstead?: string;
  desiredChange?: string;
  aiConsentGranted: boolean;
}

export async function submitAndAnalyzeFeedback(
  input: SubmitFeedbackInput
): Promise<{
  record: FeedbackRecord;
  aiNotice?: string;
}> {
  const clientId = getOrCreateClientId();
  const now = new Date().toISOString();
  let aiStatus: FeedbackRecord['aiStatus'] = input.aiConsentGranted
    ? 'offline_queued'
    : 'declined_ai';
  let aiAnalysis: FeedbackAIAnalysis | undefined;
  let aiNotice: string | undefined;

  if (input.aiConsentGranted) {
    try {
      const { data } = await postJsonWithIntelligentRetry<FeedbackAIAnalysis>({
        endpoint: '/api/ai/analyze-feedback',
        body: {
          section: input.section,
          experienceMood: input.experienceMood,
          problemDescription: input.problemDescription,
          affectedArea: input.affectedArea,
          whatTryingToDo: input.whatTryingToDo,
          whatHappenedInstead: input.whatHappenedInstead,
          desiredChange: input.desiredChange,
          language: getStoredLanguage(),
          diagnostics: getSafeDeviceDiagnostics(),
        },
        timeoutMs: 18000,
        maxRetries: 0,
        updateConnectionStatus: true,
      });

      if (data?.category) {
        aiAnalysis = data;
        aiStatus = 'analyzed';
      } else {
        aiStatus = 'offline_queued';
        aiNotice =
          'Findly AI did not return a structured summary right now. Your feedback has been saved safely on your device.';
      }
    } catch (err) {
      const classified = classifyHttpOrNetworkError({ error: err });
      aiStatus = 'offline_queued';
      aiNotice = `${classified.message} Your feedback has been saved safely on your device.`;
    }
  } else {
    aiNotice =
      'Saved privately without sending to external AI, per your privacy choice.';
  }

  const record: FeedbackRecord = {
    id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    clientId,
    section: input.section,
    experienceMood: input.experienceMood,
    problemDescription: input.problemDescription.trim(),
    affectedArea: input.affectedArea?.trim() || undefined,
    whatTryingToDo: input.whatTryingToDo?.trim() || undefined,
    whatHappenedInstead: input.whatHappenedInstead?.trim() || undefined,
    desiredChange: input.desiredChange?.trim() || undefined,
    aiConsentGranted: input.aiConsentGranted,
    aiStatus,
    aiAnalysis,
    userResolvedConfirmed: null,
    status: aiAnalysis ? 'Analysing' : 'New',
    clusterTag: aiAnalysis?.clusterTag || 'queued-feedback',
    createdAt: now,
    updatedAt: now,
  };

  // Persist locally for "View Previous Feedback" (only this device's own records)
  const existing = getMyFeedbackHistory();
  saveMyFeedbackHistory([record, ...existing]);

  // Sync to backend queue if reachable
  try {
    await fetch(resolveApiUrl('/api/feedback/submit'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
  } catch {
    // Offline fallback already persisted locally
  }

  return { record, aiNotice };
}

export async function retryQueuedFeedbackAI(recordId: string): Promise<{
  record: FeedbackRecord | null;
  error?: string;
}> {
  const history = getMyFeedbackHistory();
  const target = history.find((r) => r.id === recordId);
  if (!target) return { record: null, error: 'Feedback entry not found.' };

  try {
    assertNetworkAvailable();
    const { data } = await postJsonWithIntelligentRetry<FeedbackAIAnalysis>({
      endpoint: '/api/ai/analyze-feedback',
      body: {
        section: target.section,
        experienceMood: target.experienceMood,
        problemDescription: target.problemDescription,
        affectedArea: target.affectedArea,
        whatTryingToDo: target.whatTryingToDo,
        whatHappenedInstead: target.whatHappenedInstead,
        desiredChange: target.desiredChange,
        language: getStoredLanguage(),
        diagnostics: getSafeDeviceDiagnostics(),
      },
      timeoutMs: 18000,
      maxRetries: 0,
      updateConnectionStatus: true,
    });

    if (!data?.category) {
      return {
        record: target,
        error: 'Findly AI did not return a complete analysis. Please try again shortly.',
      };
    }

    const updated: FeedbackRecord = {
      ...target,
      aiConsentGranted: true,
      aiStatus: 'analyzed',
      aiAnalysis: data,
      status: 'Analysing',
      clusterTag: data.clusterTag || target.clusterTag,
      updatedAt: new Date().toISOString(),
    };

    saveMyFeedbackHistory(history.map((r) => (r.id === recordId ? updated : r)));

    await fetch(resolveApiUrl('/api/feedback/submit'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    }).catch(() => {});

    return { record: updated };
  } catch (err) {
    const classified = classifyHttpOrNetworkError({ error: err });
    return {
      record: target,
      error: classified.message,
    };
  }
}

export async function deleteMyFeedbackRecord(id: string): Promise<FeedbackRecord[]> {
  const clientId = getOrCreateClientId();
  const next = getMyFeedbackHistory().filter((r) => r.id !== id);
  saveMyFeedbackHistory(next);

  try {
    await fetch(resolveApiUrl(`/api/feedback/${encodeURIComponent(id)}`), {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': clientId,
      },
      body: JSON.stringify({ clientId }),
    });
  } catch {
    // Local deletion succeeded even if offline
  }

  return next;
}

export async function confirmFeedbackResolution(
  id: string,
  resolved: boolean
): Promise<FeedbackRecord[]> {
  const clientId = getOrCreateClientId();
  const history = getMyFeedbackHistory();
  const next = history.map((r) =>
    r.id === id
      ? {
          ...r,
          userResolvedConfirmed: resolved,
          status: (resolved ? 'Resolved' : r.status) as FeedbackStatus,
          updatedAt: new Date().toISOString(),
        }
      : r
  );
  saveMyFeedbackHistory(next);

  try {
    await fetch(resolveApiUrl(`/api/feedback/${encodeURIComponent(id)}/resolve-check`), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': clientId,
      },
      body: JSON.stringify({ clientId, resolved }),
    });
  } catch {}

  return next;
}

export async function sendSupportChatMessage(
  history: SupportChatMessage[]
): Promise<{
  reply: string;
  followUpQuestion?: string;
  suggestedAction?: {
    actionType: RecommendedFixAction;
    confirmationPrompt: string;
    buttonLabel: string;
  };
}> {
  const { data } = await postJsonWithIntelligentRetry<{
    reply: string;
    followUpQuestion?: string;
    suggestedAction?: {
      actionType: RecommendedFixAction;
      confirmationPrompt: string;
      buttonLabel: string;
    };
  }>({
    endpoint: '/api/ai/support-chat',
    body: {
      history: history.map((m) => ({ role: m.role, text: m.text })),
      language: getStoredLanguage(),
      diagnostics: getSafeDeviceDiagnostics(),
    },
    timeoutMs: 18000,
    maxRetries: 2,
    baseDelayMs: 900,
    updateConnectionStatus: true,
  });

  if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new AIClientError(
      'empty_response',
      'Findly AI returned an empty response. Please tap Retry.',
      true
    );
  }

  return data;
}

export async function fetchApprovedImprovements(): Promise<ApprovedImprovementTip[]> {
  try {
    const res = await fetch(resolveApiUrl('/api/feedback/approved-improvements'));
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.improvements) ? data.improvements : [];
  } catch {
    return [];
  }
}

export interface AdminDashboardData {
  totalSubmissions: number;
  resolvedCount: number;
  unresolvedCount: number;
  categoryCounts: Record<FeedbackCategory, number>;
  frequentClusters: Array<{
    clusterTag: string;
    count: number;
    category: string;
    sampleSummary: string;
    latestStatus: FeedbackStatus;
    highSeverityCount: number;
  }>;
  commonSuggestions: Array<{
    id: string;
    title: string;
    benefit: string;
    count: number;
    status: FeedbackStatus;
  }>;
  reports: FeedbackRecord[];
  approvedImprovements: ApprovedImprovementTip[];
}

export async function fetchAdminDashboard(pin: string): Promise<AdminDashboardData> {
  const res = await fetch(resolveApiUrl('/api/admin/feedback'), {
    headers: { 'x-admin-pin': pin },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Could not unlock Administrator Dashboard.');
  }
  return data as AdminDashboardData;
}

export async function adminUpdateFeedbackStatus(
  pin: string,
  id: string,
  status: FeedbackStatus,
  devNotes?: string
): Promise<FeedbackRecord> {
  const res = await fetch(resolveApiUrl(`/api/admin/feedback/${encodeURIComponent(id)}/status`), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify({ status, devNotes }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to update status.');
  }
  return data.report as FeedbackRecord;
}

export async function adminPublishImprovement(
  pin: string,
  title: string,
  message: string,
  actionType?: RecommendedFixAction
): Promise<ApprovedImprovementTip> {
  const res = await fetch(resolveApiUrl('/api/admin/improvements'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify({ title, message, actionType }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to publish approved improvement.');
  }
  return data.improvement as ApprovedImprovementTip;
}
