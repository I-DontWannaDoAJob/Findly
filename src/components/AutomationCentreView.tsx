import React, { useMemo, useState } from 'react';
import {
  Workflow,
  Play,
  Plus,
  Trash2,
  ArrowLeft,
  BellPlus,
  Moon,
  CopyCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Clock,
} from 'lucide-react';
import {
  AutomationExecutionRecord,
  AutomationRule,
  AutomationTriggerType,
  Belonging,
  DailyReminder,
  DuplicateMemoryCandidate,
  Memory,
  NavTab,
  ReminderCategory,
} from '../types';
import {
  deleteAutomationRule,
  detectDuplicateMemories,
  executeAutomationRuleNow,
  getAISettings,
  getAutomationHistory,
  getAutomationRules,
  getForgottenItems,
  saveAISettings,
  saveAutomationRule,
  toggleAutomationRule,
} from '../services/aiAutomationService';
import { requestBrowserNotificationPermission } from '../services/medicationNotifications';
import { playSuccessChime, playTapSound, playWaterDropSound } from '../utils/audio';

interface AutomationCentreViewProps {
  memories: Memory[];
  belongings: Belonging[];
  reminders: DailyReminder[];
  onCreateReminder: (reminder: Omit<DailyReminder, 'id' | 'createdAt'>) => Promise<void>;
  onMergeDuplicateMemories: (keepMemory: Memory, discardMemoryId: string) => Promise<void>;
  onNavigateTab: (tab: NavTab) => void;
}

export const AutomationCentreView: React.FC<AutomationCentreViewProps> = ({
  memories,
  belongings,
  reminders,
  onCreateReminder,
  onMergeDuplicateMemories,
  onNavigateTab,
}) => {
  const [rules, setRules] = useState<AutomationRule[]>(() => getAutomationRules());
  const [history, setHistory] = useState<AutomationExecutionRecord[]>(() => getAutomationHistory());
  const [settings, setSettings] = useState(() => getAISettings());
  const [dismissedDupIds, setDismissedDupIds] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Custom rule creator state
  const [showNewRuleForm, setShowNewRuleForm] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleTrigger, setNewRuleTrigger] = useState<AutomationTriggerType>('memory_saved');
  const [newRuleAction, setNewRuleAction] = useState('');

  // Quick Recurring Smart Reminder creator
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('09:00');
  const [remRepeat, setRemRepeat] = useState<'once' | 'daily' | 'weekly' | 'monthly'>('daily');
  const [remDueDate, setRemDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [remCategory, setRemCategory] = useState<ReminderCategory>('activity');
  const [remNotes, setRemNotes] = useState('');

  const duplicates = useMemo(
    () =>
      detectDuplicateMemories(memories).filter((d) => !dismissedDupIds.includes(d.id)),
    [memories, dismissedDupIds]
  );

  const forgottenItems = useMemo(
    () => getForgottenItems(memories, belongings),
    [memories, belongings]
  );

  const showNotice = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleToggleRule = (id: string) => {
    playTapSound();
    setRules(toggleAutomationRule(id));
  };

  const handleRunRule = (rule: AutomationRule) => {
    playWaterDropSound();
    executeAutomationRuleNow(rule, { memories, belongings, reminders });
    setRules(getAutomationRules());
    setHistory(getAutomationHistory());
    showNotice(`Ran "${rule.name}". Check history below for outcome.`);
  };

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim() || !newRuleAction.trim()) return;
    playSuccessChime();
    const rule: AutomationRule = {
      id: `rule-custom-${Date.now()}`,
      name: newRuleName.trim(),
      description: `When ${newRuleTrigger.replace(/_/g, ' ')}: ${newRuleAction.trim()}`,
      trigger: newRuleTrigger,
      actionDescription: newRuleAction.trim(),
      enabled: true,
      isBuiltIn: false,
    };
    setRules(saveAutomationRule(rule));
    setNewRuleName('');
    setNewRuleAction('');
    setShowNewRuleForm(false);
    showNotice('Automation rule added.');
  };

  const handleDeleteRule = (id: string) => {
    playTapSound();
    setRules(deleteAutomationRule(id));
  };

  const handleToggleQuietHours = () => {
    playTapSound();
    setSettings(saveAISettings({ quietHoursEnabled: !settings.quietHoursEnabled }));
  };

  const handleCreateSmartReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    playSuccessChime();
    await onCreateReminder({
      title: remTitle.trim(),
      time: remTime || '09:00',
      category: remCategory,
      completed: false,
      repeat: remRepeat,
      dueDate: remRepeat === 'once' ? remDueDate : undefined,
      notes: remNotes.trim() || undefined,
      enteredBy: 'user',
    });
    await requestBrowserNotificationPermission();
    setRemTitle('');
    setRemNotes('');
    showNotice('Smart reminder scheduled and added to My Day.');
  };

  const handleMergeDuplicate = async (dup: DuplicateMemoryCandidate) => {
    const confirmed = window.confirm(
      `Merge "${dup.second.title}" into "${dup.first.title}"? Tags and notes from both will be combined cleanly.`
    );
    if (!confirmed) return;
    playSuccessChime();
    const mergedTags = Array.from(new Set([...(dup.first.tags || []), ...(dup.second.tags || [])]));
    const combinedDesc = dup.first.description.includes(dup.second.description)
      ? dup.first.description
      : `${dup.first.description}\n\nMerged note: ${dup.second.description}`;
    await onMergeDuplicateMemories(
      {
        ...dup.first,
        description: combinedDesc,
        tags: mergedTags,
        isFavorite: dup.first.isFavorite || dup.second.isFavorite,
      },
      dup.second.id
    );
    setDismissedDupIds((prev) => [...prev, dup.id]);
    showNotice('Duplicate memories merged cleanly.');
  };

  return (
    <div className="space-y-6 pb-28 findly-page-enter">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playTapSound();
              onNavigateTab('ai-centre');
            }}
            className="w-10 h-10 rounded-2xl liquid-glass border border-white/90 dark:border-slate-700 flex items-center justify-center text-[#293B59] dark:text-slate-200 cursor-pointer"
            aria-label="Back to AI Command Centre"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#172439] dark:text-white flex items-center gap-2">
              <Workflow className="w-5 h-5 text-teal-600 dark:text-teal-300" />
              <span>Automation &amp; Smart Reminders</span>
            </h1>
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              Helpful rules, quiet hours, recurring reminders, forgotten-item checks &amp; duplicate cleanup
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playTapSound();
            setShowNewRuleForm((prev) => !prev);
          }}
          className="min-h-[42px] px-4 py-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Rule</span>
        </button>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Custom Rule Builder */}
      {showNewRuleForm && (
        <form
          onSubmit={handleCreateRule}
          className="p-5 rounded-3xl liquid-glass-elevated border border-teal-200 dark:border-teal-700 space-y-3"
        >
          <h2 className="text-sm font-black text-[#172439] dark:text-white">
            Create Custom Automation Rule
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newRuleName}
              onChange={(e) => setNewRuleName(e.target.value)}
              placeholder="Rule name (e.g. Travel Bag Check)"
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs text-[#172439] dark:text-white"
              required
            />
            <select
              value={newRuleTrigger}
              onChange={(e) => setNewRuleTrigger(e.target.value as AutomationTriggerType)}
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs font-bold text-[#172439] dark:text-white"
            >
              <option value="memory_saved">When a memory is saved</option>
              <option value="reminder_approaching">When reviewing items &amp; reminders</option>
              <option value="item_searched">When I search for an item</option>
              <option value="daily_summary">Daily Summary schedule</option>
            </select>
          </div>
          <input
            type="text"
            value={newRuleAction}
            onChange={(e) => setNewRuleAction(e.target.value)}
            placeholder="Action description (e.g. Highlight passports and tickets)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs text-[#172439] dark:text-white"
            required
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewRuleForm(false)}
              className="px-3.5 py-2 rounded-xl border border-[#DCE5F2] text-xs font-bold text-[#475D7D] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-black cursor-pointer"
            >
              Save Rule
            </button>
          </div>
        </form>
      )}

      {/* Automation Rules List + Quiet Hours */}
      <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-[#172439] dark:text-white">
              Active &amp; Suggested Automations
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              Pause, edit triggers, or test any automation at any time
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleQuietHours}
            className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer ${
              settings.quietHoursEnabled
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-white/85 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-[#DCE5F2] dark:border-slate-700'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>
              Quiet Hours ({settings.quietHoursStart}–{settings.quietHoursEnd}):{' '}
              {settings.quietHoursEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <div className="space-y-2.5">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-[#DCE5F2] dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-black text-[#172439] dark:text-white">
                    {rule.name}
                  </h3>
                  <span className="text-[11px] font-bold text-[#647DAB] dark:text-sky-300">
                    {rule.enabled ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5">
                  {rule.description}
                </p>
                {rule.lastExecutedAt && (
                  <p className="text-[11px] text-[#8999AE] mt-1">
                    Last run: {new Date(rule.lastExecutedAt).toLocaleString()}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleRunRule(rule)}
                  className="px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 text-sky-800 dark:text-sky-200 text-xs font-extrabold border border-sky-200 dark:border-sky-800 flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Run Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleRule(rule.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    rule.enabled
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {rule.enabled ? 'On' : 'Off'}
                </button>
                {!rule.isBuiltIn && (
                  <button
                    type="button"
                    onClick={() => handleDeleteRule(rule.id)}
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    aria-label="Delete rule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Schedule Recurring / Date Smart Reminder */}
      <section className="rounded-3xl liquid-glass border border-amber-200/85 dark:border-amber-800/50 p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <BellPlus className="w-5 h-5 text-amber-600 dark:text-amber-300" />
          <div>
            <h2 className="text-base font-black text-[#172439] dark:text-white">
              Schedule Smart Reminder
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              Supports one-time, daily, weekly, or monthly recurring alerts
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateSmartReminder} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Reminder title (e.g. Check passport)"
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-xs text-[#172439] dark:text-white"
              required
            />
            <input
              type="time"
              value={remTime}
              onChange={(e) => setRemTime(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-xs font-bold text-[#172439] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={remRepeat}
              onChange={(e) => setRemRepeat(e.target.value as typeof remRepeat)}
              className="px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-xs font-bold text-[#172439] dark:text-white"
            >
              <option value="once">One-Time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>

            <select
              value={remCategory}
              onChange={(e) => setRemCategory(e.target.value as ReminderCategory)}
              className="px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-xs font-bold text-[#172439] dark:text-white"
            >
              <option value="activity">Routine / Item Check</option>
              <option value="appointment">Appointment</option>
              <option value="medication">Medication</option>
              <option value="family">Family</option>
            </select>

            {remRepeat === 'once' ? (
              <input
                type="date"
                value={remDueDate}
                onChange={(e) => setRemDueDate(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-xs font-bold text-[#172439] dark:text-white"
              />
            ) : (
              <input
                type="text"
                value={remNotes}
                onChange={(e) => setRemNotes(e.target.value)}
                placeholder="Optional note..."
                className="px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-xs text-[#172439] dark:text-white"
              />
            )}
          </div>

          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-black cursor-pointer"
          >
            Schedule Reminder
          </button>
        </form>
      </section>

      {/* Duplicate Memory Detector & Forgotten Item Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Duplicates */}
        <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-[#172439] dark:text-white flex items-center gap-2">
              <CopyCheck className="w-4 h-4 text-sky-600 dark:text-sky-300" />
              <span>Duplicate Memory Check</span>
            </h2>
            <span className="text-xs font-bold text-[#647DAB] dark:text-sky-300">
              {duplicates.length} found
            </span>
          </div>

          {duplicates.length === 0 ? (
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              No duplicate memories detected. Your vault is neat and tidy.
            </p>
          ) : (
            <div className="space-y-3">
              {duplicates.map((dup) => (
                <div
                  key={dup.id}
                  className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900 border border-sky-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#172439] dark:text-white">
                    <span>
                      &ldquo;{dup.first.title}&rdquo; &amp; &ldquo;{dup.second.title}&rdquo;
                    </span>
                    <span className="text-sky-700 dark:text-sky-300">
                      {dup.similarityScore}% match
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475D7D] dark:text-slate-300">{dup.reason}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleMergeDuplicate(dup)}
                      className="px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Merge Carefully
                    </button>
                    <button
                      type="button"
                      onClick={() => setDismissedDupIds((prev) => [...prev, dup.id])}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 text-xs font-bold text-[#475D7D] dark:text-slate-300 cursor-pointer"
                    >
                      Keep Both
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Forgotten Items */}
        <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-[#172439] dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300" />
              <span>Forgotten Item Review</span>
            </h2>
            <span className="text-xs font-bold text-[#647DAB] dark:text-sky-300">
              {forgottenItems.length} item{forgottenItems.length === 1 ? '' : 's'}
            </span>
          </div>

          {forgottenItems.length === 0 ? (
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              Every essential item has a recently confirmed spot.
            </p>
          ) : (
            <div className="space-y-2">
              {forgottenItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-amber-50/75 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/50 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#172439] dark:text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#475D7D] dark:text-slate-300 truncate">
                      {item.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(item.kind === 'belonging' ? 'items' : 'memories')}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    Review
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Real Execution History */}
      <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-[#172439] dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#647DAB]" />
            <span>Automation Run History</span>
          </h2>
          <span className="text-xs font-bold text-[#8999AE]">{history.length} recent</span>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-[#475D7D] dark:text-slate-300">
            No automation executions logged yet. Save a memory or press &ldquo;Run Now&rdquo; above to see real outcomes.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {history.slice(0, 15).map((rec) => {
              const matchingRule = rules.find((r) => r.id === rec.ruleId);
              return (
                <div
                  key={rec.id}
                  className="p-3 rounded-2xl bg-white/85 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#172439] dark:text-white">
                      {rec.ruleName}{' '}
                      <span
                        className={`ml-1 text-[11px] ${
                          rec.status === 'error'
                            ? 'text-rose-600'
                            : rec.status === 'skipped'
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        ({rec.status})
                      </span>
                    </p>
                    <p className="text-[#475D7D] dark:text-slate-300 truncate">{rec.outcome}</p>
                    {rec.errorMessage && (
                      <p className="text-rose-600 text-[11px] font-semibold mt-0.5">
                        {rec.errorMessage}
                      </p>
                    )}
                  </div>
                  {rec.status === 'error' && matchingRule && (
                    <button
                      type="button"
                      onClick={() => handleRunRule(matchingRule)}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
