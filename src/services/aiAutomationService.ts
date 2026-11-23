import {
  AIActivityEntry,
  AIActivityType,
  AISettingsPrefs,
  AutomationExecutionRecord,
  AutomationRule,
  Belonging,
  DailyReminder,
  DuplicateMemoryCandidate,
  FamilyShareInvitation,
  Memory,
  MemoryAICategory,
  MemoryChatMessage,
  SmartContextSuggestion,
  SupportChatMessage,
} from '../types';

export const AI_SETTINGS_STORAGE_KEY = 'findly_ai_settings_v1';
export const AI_ACTIVITY_STORAGE_KEY = 'findly_ai_activity_v1';
export const AUTOMATION_RULES_STORAGE_KEY = 'findly_automation_rules_v1';
export const AUTOMATION_HISTORY_STORAGE_KEY = 'findly_automation_history_v1';
export const AI_CHAT_HISTORY_STORAGE_KEY = 'findly_ai_chat_history_v1';
export const SUPPORT_CHAT_HISTORY_STORAGE_KEY = 'findly_support_chat_history_v1';
export const DISMISSED_SUGGESTIONS_STORAGE_KEY = 'findly_smart_suggestions_v1';
export const CUSTOM_CATEGORIES_STORAGE_KEY = 'findly_custom_categories_v1';
export const FAMILY_SHARES_STORAGE_KEY = 'findly_family_shares_v1';
export const DAILY_SUMMARY_DISMISSED_KEY = 'findly_daily_summary_dismissed_date';

export const BUILTIN_MEMORY_CATEGORIES: MemoryAICategory[] = [
  'Electronics',
  'Documents',
  'Accessories',
  'Clothing',
  'Household',
  'School',
  'Personal',
  'Travel',
  'Other',
];

export const DEFAULT_AI_SETTINGS: AISettingsPrefs = {
  version: 1,
  masterAiEnabled: true,
  aiAssistantEnabled: true,
  smartSearchEnabled: true,
  objectRecognitionEnabled: true,
  sendImagesToAI: true,
  autoCategoriesEnabled: true,
  voiceAssistantEnabled: true,
  smartSuggestionsEnabled: true,
  dailySummaryEnabled: true,
  dailySummaryTime: '08:30',
  smartRemindersEnabled: true,
  forgottenAlertsEnabled: true,
  duplicateDetectionEnabled: true,
  familySharingEnabled: false,
  allowedMemoryAccess: 'all',
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
};

export const DEFAULT_AUTOMATION_RULES: AutomationRule[] = [
  {
    id: 'rule-important-reminder',
    name: 'Auto-Remind on Saved Documents',
    description:
      'When a memory mentioning Passport, ID Card, Receipt, or Prescription is saved, create a gentle check-in suggestion.',
    trigger: 'memory_saved',
    actionDescription: 'Suggest & optionally queue a safety reminder',
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'rule-daily-summary',
    name: 'Morning Memory Summary',
    description:
      'Summarise yesterday’s saved memories, pending reminders, and overlooked important items at your preferred time.',
    trigger: 'daily_summary',
    actionDescription: 'Prepare Daily Memory Summary card',
    enabled: true,
    scheduleTime: '08:30',
    isBuiltIn: true,
  },
  {
    id: 'rule-forgotten-item',
    name: 'Forgotten Item Check-In',
    description:
      'Highlight important or untagged essentials whose location hasn’t been reviewed in over 14 days.',
    trigger: 'reminder_approaching',
    actionDescription: 'Surface Forgotten Item review prompt',
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'rule-search-clue',
    name: 'Search Activity Memory Boost',
    description:
      'Log helpful search context locally so repeated searches are faster to revisit later.',
    trigger: 'item_searched',
    actionDescription: 'Record recent clue in AI Activity History',
    enabled: true,
    isBuiltIn: true,
  },
];

function safeReadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getAISettings(): AISettingsPrefs {
  const stored = safeReadJSON<Partial<AISettingsPrefs>>(AI_SETTINGS_STORAGE_KEY, {});
  return {
    ...DEFAULT_AI_SETTINGS,
    ...stored,
    version: 1,
  };
}

export function saveAISettings(next: Partial<AISettingsPrefs>): AISettingsPrefs {
  const updated: AISettingsPrefs = {
    ...getAISettings(),
    ...next,
    version: 1,
  };
  safeWriteJSON(AI_SETTINGS_STORAGE_KEY, updated);
  window.dispatchEvent(new CustomEvent('findly-ai-settings-updated', { detail: updated }));
  return updated;
}

export function filterAccessibleMemories(memories: Memory[], settings = getAISettings()): Memory[] {
  if (!settings.masterAiEnabled || settings.allowedMemoryAccess === 'none') {
    return [];
  }
  if (settings.allowedMemoryAccess === 'favorites_and_recent') {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return memories.filter((m) => {
      if (m.isFavorite || m.important) return true;
      const d = new Date(m.date || m.createdAt).getTime();
      return Number.isFinite(d) && d >= thirtyDaysAgo;
    });
  }
  return memories;
}

export function getCustomCategories(): string[] {
  const custom = safeReadJSON<string[]>(CUSTOM_CATEGORIES_STORAGE_KEY, []);
  return Array.isArray(custom) ? custom.filter((c) => typeof c === 'string' && c.trim()) : [];
}

export function getAllMemoryCategories(): string[] {
  const custom = getCustomCategories();
  const seen = new Set<string>(BUILTIN_MEMORY_CATEGORIES);
  for (const c of custom) {
    if (!seen.has(c)) seen.add(c);
  }
  return Array.from(seen);
}

export function addCustomCategory(name: string): string[] {
  const clean = name.trim();
  if (!clean) return getCustomCategories();
  const current = getCustomCategories();
  if (!current.some((c) => c.toLowerCase() === clean.toLowerCase())) {
    const next = [...current, clean];
    safeWriteJSON(CUSTOM_CATEGORIES_STORAGE_KEY, next);
    return next;
  }
  return current;
}

/**
 * AI Activity History (separate from findly_memories)
 */
export function getAIActivityLog(): AIActivityEntry[] {
  const list = safeReadJSON<AIActivityEntry[]>(AI_ACTIVITY_STORAGE_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function recordAIActivity(
  type: AIActivityType,
  title: string,
  result: string,
  status: 'success' | 'skipped' | 'error' = 'success'
): AIActivityEntry {
  const entry: AIActivityEntry = {
    id: `ai-act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    title,
    result,
    status,
    timestamp: new Date().toISOString(),
  };
  const current = getAIActivityLog();
  const next = [entry, ...current].slice(0, 60);
  safeWriteJSON(AI_ACTIVITY_STORAGE_KEY, next);
  window.dispatchEvent(new CustomEvent('findly-ai-activity-updated'));
  return entry;
}

export function clearAIActivityLog(): void {
  safeWriteJSON(AI_ACTIVITY_STORAGE_KEY, []);
  safeWriteJSON(AI_CHAT_HISTORY_STORAGE_KEY, []);
  safeWriteJSON(SUPPORT_CHAT_HISTORY_STORAGE_KEY, []);
  safeWriteJSON(AUTOMATION_HISTORY_STORAGE_KEY, []);
  window.dispatchEvent(new CustomEvent('findly-ai-activity-updated'));
}

function sanitizeMemoryChatMessages(rawList: unknown): MemoryChatMessage[] {
  if (!Array.isArray(rawList)) return [];
  const cleaned: MemoryChatMessage[] = [];
  for (const item of rawList.slice(-50)) {
    if (!item || typeof item !== 'object') continue;
    const msg = item as Partial<MemoryChatMessage>;
    const text = typeof msg.text === 'string' ? msg.text.slice(0, 4000) : '';
    const role = msg.role === 'user' || msg.role === 'assistant' ? msg.role : null;
    if (!role || !text.trim()) continue;
    cleaned.push({
      id: typeof msg.id === 'string' && msg.id ? msg.id : `chat-${Date.now()}-${cleaned.length}`,
      role,
      text,
      timestamp:
        typeof msg.timestamp === 'string' && msg.timestamp
          ? msg.timestamp
          : new Date().toISOString(),
      referencedIds: Array.isArray(msg.referencedIds)
        ? msg.referencedIds
            .filter(
              (r) =>
                r &&
                (r.type === 'memory' || r.type === 'belonging') &&
                typeof r.id === 'string' &&
                typeof r.title === 'string'
            )
            .slice(0, 6)
            .map((r) => ({ type: r.type, id: r.id, title: r.title.slice(0, 120) }))
        : undefined,
      error: msg.error === true ? true : undefined,
      retryable: typeof msg.retryable === 'boolean' ? msg.retryable : undefined,
      retryQuestion:
        typeof msg.retryQuestion === 'string' ? msg.retryQuestion.slice(0, 1000) : undefined,
      errorCategory:
        typeof msg.errorCategory === 'string' ? msg.errorCategory.slice(0, 40) : undefined,
      quotaScope:
        msg.quotaScope === 'rate_limited' ||
        msg.quotaScope === 'daily_exhausted' ||
        msg.quotaScope === 'plan_limit_zero' ||
        msg.quotaScope === 'usage_limit'
          ? msg.quotaScope
          : undefined,
      retryAvailableAt:
        typeof msg.retryAvailableAt === 'string' ? msg.retryAvailableAt.slice(0, 64) : undefined,
      quotaMetric:
        typeof msg.quotaMetric === 'string' ? msg.quotaMetric.slice(0, 180) : undefined,
      model: typeof msg.model === 'string' ? msg.model.slice(0, 80) : undefined,
    });
  }
  return cleaned;
}

/**
 * Memory Chat History (safely persisted across navigation & app restarts)
 */
export function getMemoryChatHistory(): MemoryChatMessage[] {
  const list = safeReadJSON<unknown>(AI_CHAT_HISTORY_STORAGE_KEY, []);
  return sanitizeMemoryChatMessages(list);
}

export function saveMemoryChatHistory(messages: MemoryChatMessage[]): void {
  safeWriteJSON(AI_CHAT_HISTORY_STORAGE_KEY, sanitizeMemoryChatMessages(messages));
}

export function clearMemoryChatHistory(): void {
  safeWriteJSON(AI_CHAT_HISTORY_STORAGE_KEY, []);
}

function sanitizeSupportChatMessages(rawList: unknown): SupportChatMessage[] {
  if (!Array.isArray(rawList)) return [];
  const cleaned: SupportChatMessage[] = [];
  for (const item of rawList.slice(-50)) {
    if (!item || typeof item !== 'object') continue;
    const msg = item as Partial<SupportChatMessage>;
    const text = typeof msg.text === 'string' ? msg.text.slice(0, 4000) : '';
    const role = msg.role === 'user' || msg.role === 'assistant' ? msg.role : null;
    if (!role || !text.trim()) continue;
    cleaned.push({
      id: typeof msg.id === 'string' && msg.id ? msg.id : `sup-${Date.now()}-${cleaned.length}`,
      role,
      text,
      timestamp:
        typeof msg.timestamp === 'string' && msg.timestamp
          ? msg.timestamp
          : new Date().toISOString(),
      followUpQuestion:
        typeof msg.followUpQuestion === 'string'
          ? msg.followUpQuestion.slice(0, 500)
          : undefined,
      suggestedAction:
        msg.suggestedAction && typeof msg.suggestedAction.actionType === 'string'
          ? {
              actionType: msg.suggestedAction.actionType,
              confirmationPrompt: String(msg.suggestedAction.confirmationPrompt || '').slice(0, 300),
              buttonLabel: String(msg.suggestedAction.buttonLabel || '').slice(0, 80),
              applied: Boolean(msg.suggestedAction.applied),
            }
          : undefined,
      error: msg.error === true ? true : undefined,
      retryable: typeof msg.retryable === 'boolean' ? msg.retryable : undefined,
      errorCategory:
        typeof msg.errorCategory === 'string' ? msg.errorCategory.slice(0, 40) : undefined,
      quotaScope:
        msg.quotaScope === 'rate_limited' ||
        msg.quotaScope === 'daily_exhausted' ||
        msg.quotaScope === 'plan_limit_zero' ||
        msg.quotaScope === 'usage_limit'
          ? msg.quotaScope
          : undefined,
      retryAvailableAt:
        typeof msg.retryAvailableAt === 'string' ? msg.retryAvailableAt.slice(0, 64) : undefined,
    });
  }
  return cleaned;
}

export const DEFAULT_SUPPORT_WELCOME: SupportChatMessage = {
  id: 'welcome-ai',
  role: 'assistant',
  text: "Hello! I am Findly's helper. You did nothing wrong if something feels confusing or isn't working. Tell me in your own words what you are trying to do, and we will take it one gentle step at a time.",
  timestamp: new Date().toISOString(),
};

export function getSupportChatHistory(): SupportChatMessage[] {
  const list = safeReadJSON<unknown>(SUPPORT_CHAT_HISTORY_STORAGE_KEY, []);
  const cleaned = sanitizeSupportChatMessages(list);
  return cleaned.length > 0 ? cleaned : [DEFAULT_SUPPORT_WELCOME];
}

export function saveSupportChatHistory(messages: SupportChatMessage[]): void {
  safeWriteJSON(SUPPORT_CHAT_HISTORY_STORAGE_KEY, sanitizeSupportChatMessages(messages));
}

export function clearSupportChatHistory(): SupportChatMessage[] {
  const fresh: SupportChatMessage[] = [
    {
      ...DEFAULT_SUPPORT_WELCOME,
      id: `welcome-${Date.now()}`,
      timestamp: new Date().toISOString(),
    },
  ];
  safeWriteJSON(SUPPORT_CHAT_HISTORY_STORAGE_KEY, fresh);
  return fresh;
}

/**
 * Automation Rules & Execution History
 */
export function getAutomationRules(): AutomationRule[] {
  const stored = safeReadJSON<AutomationRule[]>(AUTOMATION_RULES_STORAGE_KEY, []);
  if (!Array.isArray(stored) || stored.length === 0) {
    safeWriteJSON(AUTOMATION_RULES_STORAGE_KEY, DEFAULT_AUTOMATION_RULES);
    return DEFAULT_AUTOMATION_RULES;
  }
  return stored;
}

export function saveAutomationRule(rule: AutomationRule): AutomationRule[] {
  const current = getAutomationRules();
  const idx = current.findIndex((r) => r.id === rule.id);
  const next = idx >= 0 ? current.map((r) => (r.id === rule.id ? rule : r)) : [rule, ...current];
  safeWriteJSON(AUTOMATION_RULES_STORAGE_KEY, next);
  return next;
}

export function toggleAutomationRule(ruleId: string): AutomationRule[] {
  const next = getAutomationRules().map((r) =>
    r.id === ruleId ? { ...r, enabled: !r.enabled } : r
  );
  safeWriteJSON(AUTOMATION_RULES_STORAGE_KEY, next);
  return next;
}

export function deleteAutomationRule(ruleId: string): AutomationRule[] {
  const next = getAutomationRules().filter((r) => r.id !== ruleId || r.isBuiltIn);
  safeWriteJSON(AUTOMATION_RULES_STORAGE_KEY, next);
  return next;
}

export function getAutomationHistory(): AutomationExecutionRecord[] {
  const list = safeReadJSON<AutomationExecutionRecord[]>(AUTOMATION_HISTORY_STORAGE_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function recordAutomationExecution(
  rule: AutomationRule,
  outcome: string,
  status: 'success' | 'error' | 'skipped' = 'success',
  errorMessage?: string
): AutomationExecutionRecord {
  const record: AutomationExecutionRecord = {
    id: `exec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ruleId: rule.id,
    ruleName: rule.name,
    outcome,
    status,
    errorMessage,
    timestamp: new Date().toISOString(),
  };
  const updatedRules = getAutomationRules().map((r) =>
    r.id === rule.id ? { ...r, lastExecutedAt: record.timestamp } : r
  );
  safeWriteJSON(AUTOMATION_RULES_STORAGE_KEY, updatedRules);

  const nextHistory = [record, ...getAutomationHistory()].slice(0, 50);
  safeWriteJSON(AUTOMATION_HISTORY_STORAGE_KEY, nextHistory);
  return record;
}

export function isWithinQuietHours(settings = getAISettings()): boolean {
  if (!settings.quietHoursEnabled) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = (settings.quietHoursStart || '22:00').split(':').map(Number);
  const [eh, em] = (settings.quietHoursEnd || '07:00').split(':').map(Number);
  const startMin = (sh || 0) * 60 + (sm || 0);
  const endMin = (eh || 0) * 60 + (em || 0);
  if (startMin <= endMin) {
    return currentMinutes >= startMin && currentMinutes <= endMin;
  }
  return currentMinutes >= startMin || currentMinutes <= endMin;
}

export function runMemorySavedAutomations(memory: Memory): AutomationExecutionRecord[] {
  const settings = getAISettings();
  if (!settings.masterAiEnabled || !settings.smartRemindersEnabled) return [];
  if (isWithinQuietHours(settings)) return [];

  const rules = getAutomationRules().filter((r) => r.enabled && r.trigger === 'memory_saved');
  const results: AutomationExecutionRecord[] = [];
  const haystack = `${memory.title} ${memory.description} ${(memory.tags || []).join(' ')}`.toLowerCase();

  for (const rule of rules) {
    if (
      rule.id === 'rule-important-reminder' &&
      !/passport|id card|license|prescription|receipt|exam|ticket|warranty|key/.test(haystack)
    ) {
      results.push(
        recordAutomationExecution(
          rule,
          `Reviewed "${memory.title}" — no time-sensitive document keywords detected.`,
          'skipped'
        )
      );
      continue;
    }

    const rec = recordAutomationExecution(
      rule,
      `Processed "${memory.title}" cleanly (${memory.category || 'Memory'}).`,
      'success'
    );
    results.push(rec);
    recordAIActivity(
      'automation_run',
      rule.name,
      `Triggered by saving "${memory.title}"`,
      'success'
    );
  }
  return results;
}

export function executeAutomationRuleNow(
  rule: AutomationRule,
  context: { memories: Memory[]; belongings: Belonging[]; reminders: DailyReminder[] }
): AutomationExecutionRecord {
  const settings = getAISettings();
  if (!settings.masterAiEnabled) {
    return recordAutomationExecution(
      rule,
      'Skipped because Findly AI Master toggle is turned off.',
      'skipped',
      'Enable AI Features in AI Settings to run automations.'
    );
  }
  try {
    if (rule.trigger === 'daily_summary') {
      const summary = computeDailyMemorySummary(
        context.memories,
        context.belongings,
        context.reminders
      );
      const msg = `Generated summary: ${summary.totalMemories} memories, ${summary.pendingRemindersCount} upcoming reminders.`;
      recordAIActivity('daily_summary', rule.name, msg, 'success');
      return recordAutomationExecution(rule, msg, 'success');
    }
    if (rule.trigger === 'reminder_approaching') {
      const stale = getForgottenItems(context.memories, context.belongings);
      const msg =
        stale.length > 0
          ? `Found ${stale.length} older or untagged record${stale.length === 1 ? '' : 's'} worth reviewing.`
          : 'All saved items and important memories look up to date.';
      recordAIActivity('automation_run', rule.name, msg, 'success');
      return recordAutomationExecution(rule, msg, 'success');
    }
    const msg = `Rule "${rule.name}" ran smoothly across ${context.memories.length} memories.`;
    recordAIActivity('automation_run', rule.name, msg, 'success');
    return recordAutomationExecution(rule, msg, 'success');
  } catch (err: any) {
    const errMsg = err?.message || 'Unexpected error running rule.';
    return recordAutomationExecution(rule, 'Rule execution failed', 'error', errMsg);
  }
}

/**
 * Local Heuristic Classifier (works 100% offline as instant preview or fallback)
 */
export function inferLocalCategoryAndTags(
  title: string,
  description: string
): { category: MemoryAICategory; tags: string[] } {
  const text = `${title} ${description}`.toLowerCase();
  if (/laptop|phone|charger|earbud|airpod|camera|watch|headphone|tablet|tv|remote|cable/.test(text)) {
    return { category: 'Electronics', tags: ['Electronics', 'Device', 'Everyday'] };
  }
  if (/passport|license|id|certificate|insurance|receipt|warranty|prescription|tax|bill/.test(text)) {
    return { category: 'Documents', tags: ['Documents', 'Important', 'Safekeeping'] };
  }
  if (/glasses|key|wallet|ring|necklace|bag|backpack|umbrella|sunglass/.test(text)) {
    return { category: 'Accessories', tags: ['Accessories', 'Essential', 'Daily'] };
  }
  if (/jacket|coat|shirt|shoe|sweater|scarf|hat|dress/.test(text)) {
    return { category: 'Clothing', tags: ['Clothing', 'Wardrobe'] };
  }
  if (/school|exam|notebook|homework|college|study|book|library|lecture/.test(text)) {
    return { category: 'School', tags: ['School', 'Notes', 'Study'] };
  }
  if (/flight|train|airport|hotel|luggage|suitcase|trip|vacation|ticket|holiday/.test(text)) {
    return { category: 'Travel', tags: ['Travel', 'Trip'] };
  }
  if (/kitchen|bedroom|table|sofa|drawer|living room|garden|fridge|mug|chai|coffee/.test(text)) {
    return { category: 'Household', tags: ['Household', 'Home'] };
  }
  return { category: 'Personal', tags: ['Personal', 'Memory'] };
}

/**
 * Smart Context Suggestions (dismissible, non-intrusive, honest)
 */
export function getDismissedSuggestionIds(): string[] {
  const list = safeReadJSON<string[]>(DISMISSED_SUGGESTIONS_STORAGE_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function dismissSmartSuggestion(suggestionId: string): void {
  const next = Array.from(new Set([...getDismissedSuggestionIds(), suggestionId])).slice(-100);
  safeWriteJSON(DISMISSED_SUGGESTIONS_STORAGE_KEY, next);
}

export function computeSmartSuggestions(
  memories: Memory[],
  belongings: Belonging[],
  reminders: DailyReminder[]
): SmartContextSuggestion[] {
  const settings = getAISettings();
  if (!settings.masterAiEnabled || !settings.smartSuggestionsEnabled) return [];

  const dismissed = new Set(getDismissedSuggestionIds());
  const reminderTitlesLower = reminders.map((r) => r.title.toLowerCase());
  const belongingNamesLower = belongings.map((b) => b.name.toLowerCase());
  const suggestions: SmartContextSuggestion[] = [];

  for (const mem of memories.slice(0, 20)) {
    const text = `${mem.title} ${mem.description}`.toLowerCase();

    if (
      (/passport|license|id card|prescription|ticket/.test(text) || mem.important) &&
      !reminderTitlesLower.some((t) => t.includes(mem.title.toLowerCase().slice(0, 12)))
    ) {
      const id = `sug-rem-${mem.id}`;
      if (!dismissed.has(id)) {
        suggestions.push({
          id,
          sourceId: mem.id,
          sourceTitle: mem.title,
          title: `Add a reminder for "${mem.title}"?`,
          explanation: 'You saved an important document or date. Adding a reminder helps you check it on time.',
          actionType: 'CREATE_REMINDER',
          suggestedReminderTitle: `Check ${mem.title}`,
        });
      }
    }

    if (
      /laptop|macbook|computer|camera/.test(text) &&
      !belongingNamesLower.some((b) => b.includes('charger'))
    ) {
      const id = `sug-charger-${mem.id}`;
      if (!dismissed.has(id)) {
        suggestions.push({
          id,
          sourceId: mem.id,
          sourceTitle: mem.title,
          title: 'Track the Charger with your Laptop?',
          explanation: `Detected "${mem.title}" without a paired charger entry in Items.`,
          actionType: 'ADD_RELATED_ITEM',
          suggestedItemName: `${mem.title} Charger`,
        });
      }
    }

    if (
      /school|exam|study|lecture|notebook/.test(text) &&
      mem.category !== 'School'
    ) {
      const id = `sug-cat-school-${mem.id}`;
      if (!dismissed.has(id)) {
        suggestions.push({
          id,
          sourceId: mem.id,
          sourceTitle: mem.title,
          title: `Organise "${mem.title}" under School?`,
          explanation: 'Findly noticed study or school keywords inside this memory.',
          actionType: 'APPLY_CATEGORY',
          suggestedCategory: 'School',
        });
      }
    }

    if (suggestions.length >= 4) break;
  }

  for (const b of belongings) {
    if (/passport|license/.test(b.name.toLowerCase())) {
      const id = `sug-bel-rem-${b.id}`;
      if (!dismissed.has(id) && !reminderTitlesLower.some((t) => t.includes(b.name.toLowerCase()))) {
        suggestions.push({
          id,
          sourceId: b.id,
          sourceTitle: b.name,
          title: `Keep a travel check-in reminder for ${b.name}?`,
          explanation: `Currently stored at "${b.lastKnownLocation}".`,
          actionType: 'CREATE_REMINDER',
          suggestedReminderTitle: `Verify ${b.name} spot before trip`,
        });
      }
    }
    if (suggestions.length >= 4) break;
  }

  return suggestions.slice(0, 3);
}

/**
 * Duplicate Memory Detector
 */
function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

export function detectDuplicateMemories(memories: Memory[]): DuplicateMemoryCandidate[] {
  const settings = getAISettings();
  if (!settings.duplicateDetectionEnabled || memories.length < 2) return [];

  const pairs: DuplicateMemoryCandidate[] = [];
  for (let i = 0; i < memories.length; i++) {
    for (let j = i + 1; j < memories.length; j++) {
      const a = memories[i];
      const b = memories[j];
      const samePhoto =
        Boolean(a.photoUrl && b.photoUrl) &&
        a.photoUrl === b.photoUrl &&
        !a.photoUrl.startsWith('data:image/svg+xml');
      const titleA = tokenize(a.title);
      const titleB = tokenize(b.title);
      const descA = tokenize(`${a.title} ${a.description}`);
      const descB = tokenize(`${b.title} ${b.description}`);

      const titleOverlap =
        titleA.size && titleB.size
          ? Array.from(titleA).filter((t) => titleB.has(t)).length /
            Math.max(titleA.size, titleB.size)
          : 0;
      const bodyOverlap =
        descA.size && descB.size
          ? Array.from(descA).filter((t) => descB.has(t)).length /
            Math.max(descA.size, descB.size)
          : 0;

      const score = Math.min(
        0.99,
        Math.max(samePhoto ? 0.92 : 0, titleOverlap * 0.65 + bodyOverlap * 0.35)
      );

      if (score >= 0.58) {
        pairs.push({
          id: `dup-${a.id}-${b.id}`,
          first: a,
          second: b,
          similarityScore: Math.round(score * 100),
          reason: samePhoto
            ? 'Both memories share the exact same photograph.'
            : titleOverlap >= 0.6
            ? 'Very similar memory titles and story details.'
            : 'Overlapping descriptions and keywords.',
        });
      }
      if (pairs.length >= 8) return pairs;
    }
  }
  return pairs;
}

/**
 * Forgotten Items Check
 */
export function getForgottenItems(
  memories: Memory[],
  belongings: Belonging[]
): Array<{ kind: 'belonging' | 'memory'; id: string; title: string; detail: string; daysOld: number }> {
  const settings = getAISettings();
  if (!settings.forgottenAlertsEnabled) return [];

  const now = Date.now();
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  const flagged: Array<{
    kind: 'belonging' | 'memory';
    id: string;
    title: string;
    detail: string;
    daysOld: number;
  }> = [];

  for (const item of belongings) {
    const updatedMs = new Date(item.lastUpdated || item.dateAdded).getTime();
    const ageMs = now - updatedMs;
    if (item.status === 'looking' || (Number.isFinite(updatedMs) && ageMs >= fourteenDaysMs)) {
      flagged.push({
        kind: 'belonging',
        id: item.id,
        title: item.name,
        detail:
          item.status === 'looking'
            ? `Currently marked "Looking for this" (last seen: ${item.lastKnownLocation})`
            : `Location (${item.lastKnownLocation}) not confirmed recently`,
        daysOld: Math.max(0, Math.floor(ageMs / (24 * 60 * 60 * 1000))),
      });
    }
  }

  for (const mem of memories) {
    if (mem.important && (!mem.tags || mem.tags.length === 0)) {
      flagged.push({
        kind: 'memory',
        id: mem.id,
        title: mem.title,
        detail: 'Marked important, missing helpful tags for faster lookup',
        daysOld: 0,
      });
    }
  }

  return flagged.slice(0, 5);
}

/**
 * Daily Memory Summary & Dismissal
 */
export interface DailyMemorySummaryData {
  dateKey: string;
  totalMemories: number;
  totalBelongings: number;
  yesterdayCount: number;
  pendingRemindersCount: number;
  importantCount: number;
  lookingCount: number;
  summaryText: string;
}

export function computeDailyMemorySummary(
  memories: Memory[],
  belongings: Belonging[],
  reminders: DailyReminder[]
): DailyMemorySummaryData {
  const today = new Date();
  const dateKey = today.toISOString().split('T')[0];
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const yesterdayCount = memories.filter((m) => m.date === yesterday).length;
  const pendingRemindersCount = reminders.filter((r) => !r.completed).length;
  const importantCount = memories.filter((m) => m.isFavorite || m.important).length;
  const lookingCount = belongings.filter((b) => b.status === 'looking').length;

  const parts: string[] = [];
  if (yesterdayCount > 0) {
    parts.push(`${yesterdayCount} new memor${yesterdayCount === 1 ? 'y' : 'ies'} added yesterday`);
  } else {
    parts.push(`${memories.length} memories & ${belongings.length} belongings safely stored`);
  }
  if (pendingRemindersCount > 0) {
    parts.push(`${pendingRemindersCount} upcoming reminder${pendingRemindersCount === 1 ? '' : 's'} today`);
  }
  if (lookingCount > 0) {
    parts.push(`${lookingCount} item flagged to locate`);
  }

  return {
    dateKey,
    totalMemories: memories.length,
    totalBelongings: belongings.length,
    yesterdayCount,
    pendingRemindersCount,
    importantCount,
    lookingCount,
    summaryText: parts.join(' • '),
  };
}

export function isDailySummaryDismissedToday(): boolean {
  const todayKey = new Date().toISOString().split('T')[0];
  return localStorage.getItem(DAILY_SUMMARY_DISMISSED_KEY) === todayKey;
}

export function dismissDailySummaryToday(): void {
  try {
    localStorage.setItem(DAILY_SUMMARY_DISMISSED_KEY, new Date().toISOString().split('T')[0]);
  } catch {}
}

/**
 * Local Natural-Language & Date Smart Search Fallback / Scorer
 * Strictly uses saved records and never invents data.
 */
export interface LocalSemanticMatch {
  id: string;
  kind: 'memory' | 'belonging';
  score: number;
  reason: string;
}

const STOPWORDS = new Set([
  'where',
  'when',
  'what',
  'did',
  'is',
  'are',
  'was',
  'were',
  'the',
  'my',
  'with',
  'from',
  'about',
  'find',
  'show',
  'saved',
  'memory',
  'memories',
  'item',
  'items',
  'kept',
  'put',
  'left',
  'that',
  'this',
  'some',
  'all',
  'any',
]);

export function localSemanticSearch(
  rawQuery: string,
  memories: Memory[],
  belongings: Belonging[]
): {
  memoryMatches: Map<string, string>;
  belongingMatches: Map<string, string>;
} {
  const q = rawQuery.toLowerCase().trim();
  const memoryMatches = new Map<string, string>();
  const belongingMatches = new Map<string, string>();
  if (!q) return { memoryMatches, belongingMatches };

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterdayStr = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const monthAgoMs = now.getTime() - 35 * 24 * 60 * 60 * 1000;
  const weekAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  const asksToday = /\btoday\b/.test(q);
  const asksYesterday = /\byesterday\b/.test(q);
  const asksLastMonth = /\blast month\b/.test(q);
  const asksThisWeek = /\bthis week\b|\brecent\b/.test(q);

  const tokens = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));

  for (const m of memories) {
    const full = `${m.title} ${m.description} ${m.locationName || ''} ${m.category || ''} ${m.mood || ''} ${(m.tags || []).join(' ')}`.toLowerCase();
    const reasons: string[] = [];

    if (asksToday && m.date === todayStr) reasons.push('Saved today');
    if (asksYesterday && m.date === yesterdayStr) reasons.push('Saved yesterday');
    if (asksThisWeek && new Date(m.date).getTime() >= weekAgoMs) reasons.push('Saved this week');
    if (asksLastMonth && new Date(m.date).getTime() >= monthAgoMs) reasons.push('From the last month');

    const matchedTokens = tokens.filter((t) => full.includes(t));
    if (matchedTokens.length > 0) {
      reasons.push(`Matched: ${matchedTokens.slice(0, 3).join(', ')}`);
    }

    if (reasons.length > 0) {
      memoryMatches.set(m.id, reasons.join(' · '));
    }
  }

  for (const b of belongings) {
    const full = `${b.name} ${b.description} ${b.lastKnownLocation} ${b.category} ${(b.tags || []).join(' ')}`.toLowerCase();
    const matchedTokens = tokens.filter((t) => full.includes(t));
    if (matchedTokens.length > 0) {
      belongingMatches.set(b.id, `Matched: ${matchedTokens.slice(0, 3).join(', ')}`);
    } else if (asksToday && b.lastUpdated.startsWith(todayStr)) {
      belongingMatches.set(b.id, 'Updated today');
    }
  }

  return { memoryMatches, belongingMatches };
}

/**
 * Family Memory Sharing (Opt-In Local State — requires Firebase/cloud backend for cross-user delivery)
 */
export function getFamilyShares(): FamilyShareInvitation[] {
  const list = safeReadJSON<FamilyShareInvitation[]>(FAMILY_SHARES_STORAGE_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function addFamilyShareInvite(
  memberName: string,
  relationship: string,
  sharedMemoryIds: string[]
): FamilyShareInvitation[] {
  const invite: FamilyShareInvitation = {
    id: `share-${Date.now()}`,
    memberName: memberName.trim(),
    relationship: relationship.trim() || 'Family',
    status: 'pending',
    sharedMemoryIds,
    createdAt: new Date().toISOString(),
  };
  const next = [invite, ...getFamilyShares()];
  safeWriteJSON(FAMILY_SHARES_STORAGE_KEY, next);
  return next;
}

export function revokeFamilyShareInvite(inviteId: string): FamilyShareInvitation[] {
  const next = getFamilyShares().map((s) =>
    s.id === inviteId ? { ...s, status: 'revoked' as const } : s
  );
  safeWriteJSON(FAMILY_SHARES_STORAGE_KEY, next);
  return next;
}

export function removeFamilyShareInvite(inviteId: string): FamilyShareInvitation[] {
  const next = getFamilyShares().filter((s) => s.id !== inviteId);
  safeWriteJSON(FAMILY_SHARES_STORAGE_KEY, next);
  return next;
}
