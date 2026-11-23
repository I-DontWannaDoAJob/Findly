import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Sparkles,
  History,
  Trash2,
  Download,
  ArrowLeft,
  Users,
  FolderPlus,
  CheckCircle2,
  Camera,
  Lock,
  Activity,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  AIActivityEntry,
  AISettingsPrefs,
  FamilyShareInvitation,
  Memory,
  NavTab,
} from '../types';
import {
  addCustomCategory,
  addFamilyShareInvite,
  clearAIActivityLog,
  getAIActivityLog,
  getAISettings,
  getCustomCategories,
  getFamilyShares,
  removeFamilyShareInvite,
  revokeFamilyShareInvite,
  saveAISettings,
} from '../services/aiAutomationService';
import { deleteMemory, exportVaultJSON } from '../services/storage';
import { ConnectionTestOutcome, testAIConnection } from '../services/aiFinder';
import {
  formatCooldownDuration,
  getRemainingCooldownSeconds,
} from '../services/apiConfig';
import {
  AIConnectionStatusBadge,
  useAIConnectionStatus,
} from './AIConnectionStatusBadge';
import { playSuccessChime, playTapSound, playWaterDropSound } from '../utils/audio';

interface AIPrivacyAndSettingsViewProps {
  memories: Memory[];
  onRefreshData: () => Promise<void>;
  onNavigateTab: (tab: NavTab) => void;
}

export const AIPrivacyAndSettingsView: React.FC<AIPrivacyAndSettingsViewProps> = ({
  memories,
  onRefreshData,
  onNavigateTab,
}) => {
  const [settings, setSettings] = useState<AISettingsPrefs>(() => getAISettings());
  const [activityLog, setActivityLog] = useState<AIActivityEntry[]>(() => getAIActivityLog());
  const [customCategories, setCustomCategories] = useState<string[]>(() => getCustomCategories());
  const [newCategoryName, setNewCategoryName] = useState('');
  const [familyShares, setFamilyShares] = useState<FamilyShareInvitation[]>(() =>
    getFamilyShares()
  );
  const [inviteName, setInviteName] = useState('');
  const [inviteRelation, setInviteRelation] = useState('Family');
  const [selectedShareMemoryIds, setSelectedShareMemoryIds] = useState<string[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionTestResult, setConnectionTestResult] =
    useState<ConnectionTestOutcome | null>(null);
  const [confirmClearAIHistory, setConfirmClearAIHistory] = useState(false);
  const [confirmDeleteMemories, setConfirmDeleteMemories] = useState(false);
  const connectionStatus = useAIConnectionStatus();
  const [cooldownSecs, setCooldownSecs] = useState<number>(() =>
    getRemainingCooldownSeconds(connectionStatus.retryAvailableAt)
  );

  useEffect(() => {
    const sync = () => {
      const target =
        connectionTestResult?.retryAvailableAt || connectionStatus.retryAvailableAt;
      setCooldownSecs(getRemainingCooldownSeconds(target));
    };
    sync();
    if (
      connectionStatus.status !== 'quota_exceeded' &&
      !connectionTestResult?.retryAvailableAt
    ) {
      return;
    }
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, [
    connectionStatus.status,
    connectionStatus.retryAvailableAt,
    connectionTestResult?.retryAvailableAt,
  ]);

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(null), 3500);
  };

  const updateSetting = (patch: Partial<AISettingsPrefs>) => {
    playTapSound();
    setSettings(saveAISettings(patch));
  };

  const renderSwitch = (checked: boolean, onToggle: () => void, ariaLabel: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onToggle}
      className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer border shrink-0 ${
        checked
          ? 'bg-sky-600 border-sky-500'
          : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );

  const handleRunConnectionTest = async () => {
    if (isTestingConnection) return;
    playTapSound();
    setIsTestingConnection(true);
    try {
      const res = await testAIConnection({ manualCheck: true });
      setConnectionTestResult(res);
      setActivityLog(getAIActivityLog());
      if (res.ok) {
        playSuccessChime();
      }
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleConfirmClearAIHistory = () => {
    playTapSound();
    clearAIActivityLog();
    setActivityLog([]);
    setConfirmClearAIHistory(false);
    flashNotice('AI activity & chat logs cleared safely. Saved memories were preserved.');
  };

  const handleExportAll = async () => {
    playWaterDropSound();
    const json = await exportVaultJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Findly-Memories-Export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    playSuccessChime();
    flashNotice('Downloaded complete memories & belongings export (.json).');
  };

  const handleConfirmDeleteAllMemories = async () => {
    for (const m of memories) {
      await deleteMemory(m.id);
    }
    await onRefreshData();
    setConfirmDeleteMemories(false);
    flashNotice('Saved memories deleted from local storage.');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    playTapSound();
    setCustomCategories(addCustomCategory(newCategoryName));
    setNewCategoryName('');
    flashNotice('Custom category saved.');
  };

  const handleCreateFamilyInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim()) return;
    playSuccessChime();
    setFamilyShares(
      addFamilyShareInvite(inviteName, inviteRelation, selectedShareMemoryIds)
    );
    setInviteName('');
    setSelectedShareMemoryIds([]);
    flashNotice(
      'Opt-in share draft saved locally. Connect Firebase Auth/Firestore to deliver live cross-device updates.'
    );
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
              <ShieldCheck className="w-5 h-5 text-sky-600 dark:text-sky-300" />
              <span>AI Privacy &amp; Settings</span>
            </h1>
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              Control every AI capability, photo analysis permission, memory access scope &amp; data safety
            </p>
          </div>
        </div>
      </div>

      {statusNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* 0. Live AI Connection Status & Test AI Connection */}
      <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Activity className="w-4 h-4 text-sky-600 dark:text-sky-300" />
              <h2 className="text-base font-black text-[#172439] dark:text-white">
                AI Connection &amp; Diagnostics
              </h2>
              <AIConnectionStatusBadge snapshot={connectionStatus} />
            </div>
            <p className="text-xs text-[#475D7D] dark:text-slate-300 break-words">
              {connectionStatus.detail || 'Updates automatically from real Gemini API responses.'}
            </p>
          </div>

          <button
            type="button"
            disabled={isTestingConnection}
            onClick={handleRunConnectionTest}
            className="min-h-[42px] px-4 py-2 rounded-2xl liquid-glass-chrome text-white text-xs font-black flex items-center gap-1.5 disabled:opacity-55 cursor-pointer shrink-0"
          >
            <RefreshCw
              className={`w-4 h-4 text-[#83CFFF] ${
                isTestingConnection ? 'animate-spin' : ''
              }`}
            />
            <span>{isTestingConnection ? 'Testing AI...' : 'Test AI Connection'}</span>
          </button>
        </div>

        {connectionStatus.status === 'quota_exceeded' && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-700 text-xs text-amber-950 dark:text-amber-100 space-y-1">
            <p className="font-black">
              {connectionStatus.quotaScope === 'daily_exhausted'
                ? 'Daily Gemini Quota Exhausted (HTTP 429)'
                : connectionStatus.quotaScope === 'rate_limited'
                ? 'Short-Term Gemini Rate Limit (HTTP 429)'
                : connectionStatus.quotaScope === 'plan_limit_zero'
                ? 'Gemini API Plan / Key Limit is 0 (HTTP 429)'
                : 'Gemini API Usage Limit Reached (HTTP 429)'}
            </p>
            <p className="text-[11px] leading-relaxed">
              Your internet connection is working normally — this limit comes from Google Gemini&apos;s API quota
              {connectionStatus.model ? ` on model ${connectionStatus.model}` : ''}.
              {cooldownSecs > 0
                ? ` Suggested wait window: ~${formatCooldownDuration(cooldownSecs)}.`
                : ' Wait for the quota reset or update your Gemini API key/plan in AI Studio Settings > Secrets.'}
            </p>
          </div>
        )}

        {connectionTestResult && (
          <div
            className={`p-3 rounded-2xl border text-xs font-semibold flex items-start gap-2 ${
              connectionTestResult.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                : connectionTestResult.status === 'quota_exceeded'
                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-700 text-rose-900 dark:text-rose-200'
            }`}
          >
            {connectionTestResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 space-y-0.5">
              <p className="font-black">
                {connectionTestResult.ok
                  ? `Connected (${connectionTestResult.label})`
                  : `Connection Check: ${connectionTestResult.label}`}
              </p>
              <p className="break-words">{connectionTestResult.message}</p>
              {!connectionTestResult.ok && connectionTestResult.model && (
                <p className="text-[11px] opacity-90">
                  Model checked: <code>{connectionTestResult.model}</code>
                  {connectionTestResult.quotaId ? ` · Quota: ${connectionTestResult.quotaId}` : ''}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 1. Master & Per-Feature AI Toggles */}
      <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-300" />
          <h2 className="text-base font-black text-[#172439] dark:text-white">
            AI Feature Controls
          </h2>
        </div>

        <div className="p-3.5 rounded-2xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-black text-[#172439] dark:text-white">
              Enable All AI Features
            </p>
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              Master switch — turn off to use Findly 100% locally with zero AI calls
            </p>
          </div>
          {renderSwitch(
            settings.masterAiEnabled,
            () => updateSetting({ masterAiEnabled: !settings.masterAiEnabled }),
            'Master AI switch'
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {[
            {
              key: 'aiAssistantEnabled' as const,
              label: 'AI Memory Assistant Chat',
              sub: 'Answer questions grounded in saved records',
            },
            {
              key: 'smartSearchEnabled' as const,
              label: 'Smart Natural Language Search',
              sub: 'Interpret conversational descriptions & dates',
            },
            {
              key: 'objectRecognitionEnabled' as const,
              label: 'Object & Photo Recognition',
              sub: 'Suggest object titles & tags from photos',
            },
            {
              key: 'voiceAssistantEnabled' as const,
              label: 'Voice Assistant',
              sub: 'Speech commands & spoken responses',
            },
            {
              key: 'autoCategoriesEnabled' as const,
              label: 'Auto Categories & Tag Suggestions',
              sub: 'Suggest clean folders for saved memories',
            },
            {
              key: 'smartSuggestionsEnabled' as const,
              label: 'Smart Context Suggestions',
              sub: 'Offer helpful related-item or reminder ideas',
            },
            {
              key: 'dailySummaryEnabled' as const,
              label: 'Daily Memory Summary',
              sub: 'In-app morning overview card',
            },
            {
              key: 'smartRemindersEnabled' as const,
              label: 'Smart Reminders & Automations',
              sub: 'Run active rules when saving memories',
            },
            {
              key: 'forgottenAlertsEnabled' as const,
              label: 'Forgotten Item Alerts',
              sub: 'Highlight untouched or missing items gently',
            },
            {
              key: 'duplicateDetectionEnabled' as const,
              label: 'Duplicate Memory Detection',
              sub: 'Spot matching photos or titles to review',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="p-3 rounded-2xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-bold text-[#172439] dark:text-white">{item.label}</p>
                <p className="text-[11px] text-[#475D7D] dark:text-slate-400">{item.sub}</p>
              </div>
              {renderSwitch(
                Boolean(settings[item.key]),
                () => updateSetting({ [item.key]: !settings[item.key] }),
                item.label
              )}
            </div>
          ))}
        </div>

        {/* Daily Summary Preferred Time */}
        {settings.dailySummaryEnabled && (
          <div className="p-3 rounded-2xl bg-white/85 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#172439] dark:text-white">
              Preferred Daily Summary Time
            </span>
            <input
              type="time"
              value={settings.dailySummaryTime}
              onChange={(e) => updateSetting({ dailySummaryTime: e.target.value })}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-600 font-bold text-[#172439] dark:text-white"
            />
          </div>
        )}
      </section>

      {/* 2. Privacy & Security Controls */}
      <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
          <h2 className="text-base font-black text-[#172439] dark:text-white">
            Privacy &amp; Data Protection
          </h2>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Camera className="w-4 h-4 text-violet-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-extrabold text-[#172439] dark:text-white">
                Allow Sending Photos to AI Server for Object Recognition
              </p>
              <p className="text-[11px] text-[#475D7D] dark:text-slate-400">
                Only sent when you explicitly tap &ldquo;Identify Photo with AI&rdquo;. Turn off for strict offline photo capture.
              </p>
            </div>
          </div>
          {renderSwitch(
            settings.sendImagesToAI,
            () => updateSetting({ sendImagesToAI: !settings.sendImagesToAI }),
            'Allow sending images to AI'
          )}
        </div>

        <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 space-y-2">
          <p className="text-xs font-extrabold text-[#172439] dark:text-white">
            Which Saved Memories Can AI Access?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: 'all', label: 'All Saved Memories' },
              { id: 'favorites_and_recent', label: 'Favorites & Last 30 Days' },
              { id: 'none', label: 'No Personal Memories' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  updateSetting({
                    allowedMemoryAccess: opt.id as AISettingsPrefs['allowedMemoryAccess'],
                  })
                }
                className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                  settings.allowedMemoryAccess === opt.id
                    ? 'bg-[#293B59] text-white border-[#293B59]'
                    : 'bg-[#F2F6FC] dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-[#DCE5F2] dark:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Data Ownership Actions */}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleExportAll}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-[#293B59] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#83CFFF]" />
            <span>Export Saved Data (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setConfirmClearAIHistory((prev) => !prev);
              setConfirmDeleteMemories(false);
            }}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-white dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 text-xs font-extrabold text-[#172439] dark:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4 text-amber-600" />
            <span>Clear AI &amp; Chat History</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setConfirmDeleteMemories((prev) => !prev);
              setConfirmClearAIHistory(false);
            }}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-extrabold text-rose-700 dark:text-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Memories ({memories.length})</span>
          </button>
        </div>

        {confirmClearAIHistory && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-700 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-amber-950 dark:text-amber-100">
              Clear AI conversation logs, activity history, and automation logs? Saved memories in <code>findly_memories</code> stay untouched.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmClearAIHistory}
                className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-black cursor-pointer"
              >
                Confirm Clear AI Logs
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAIHistory(false)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {confirmDeleteMemories && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-700 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-rose-900 dark:text-rose-100">
              Permanently delete all {memories.length} saved memories from this device?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmDeleteAllMemories}
                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-black cursor-pointer"
              >
                Delete All Memories
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteMemories(false)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 font-bold cursor-pointer"
              >
                Keep Memories
              </button>
            </div>
          </div>
        )}

        <p className="text-[11px] text-[#475D7D] dark:text-slate-400">
          Your Google Gemini API key is never stored inside app code or requested in the interface; AI requests run strictly through your backend server proxy (`/api/ai/*`).
        </p>
      </section>

      {/* 3. Custom Memory Categories */}
      <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-3">
        <h2 className="text-base font-black text-[#172439] dark:text-white flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-indigo-600 dark:text-sky-300" />
          <span>Custom Memory Categories</span>
        </h2>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="e.g. Garden, Hobby, Medical Docs"
            className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs text-[#172439] dark:text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer"
          >
            Add
          </button>
        </form>
        {customCategories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {customCategories.map((c) => (
              <span
                key={c}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 text-xs font-bold border border-indigo-200 dark:border-indigo-800"
              >
                {c}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 4. Opt-In Family Memory Sharing */}
      <section className="rounded-3xl liquid-glass border border-teal-200/80 dark:border-teal-800/60 p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-600 dark:text-teal-300" />
            <div>
              <h2 className="text-base font-black text-[#172439] dark:text-white">
                Family Memory Sharing (Opt-In)
              </h2>
              <p className="text-[11px] text-[#475D7D] dark:text-slate-300">
                Requires authenticated cloud sync (e.g., Firebase) for live cross-device delivery; nothing is shared automatically.
              </p>
            </div>
          </div>
          {renderSwitch(
            settings.familySharingEnabled,
            () => updateSetting({ familySharingEnabled: !settings.familySharingEnabled }),
            'Enable opt-in family sharing'
          )}
        </div>

        {settings.familySharingEnabled && (
          <form onSubmit={handleCreateFamilyInvite} className="space-y-2.5 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Family member name"
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-teal-200 dark:border-slate-700 text-xs text-[#172439] dark:text-white"
                required
              />
              <input
                type="text"
                value={inviteRelation}
                onChange={(e) => setInviteRelation(e.target.value)}
                placeholder="Relationship (e.g. Daughter)"
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-teal-200 dark:border-slate-700 text-xs text-[#172439] dark:text-white"
              />
            </div>

            {memories.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-[#475D7D] dark:text-slate-300">
                  Select memories to include ({selectedShareMemoryIds.length} chosen):
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {memories.slice(0, 12).map((m) => {
                    const checked = selectedShareMemoryIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          setSelectedShareMemoryIds((prev) =>
                            checked ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          checked
                            ? 'bg-teal-600 text-white border-teal-500'
                            : 'bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-[#DCE5F2] dark:border-slate-700'
                        }`}
                      >
                        {m.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-black cursor-pointer"
            >
              Prepare Opt-In Invite
            </button>
          </form>
        )}

        {familyShares.length > 0 && (
          <div className="space-y-2">
            {familyShares.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-2xl bg-white/90 dark:bg-slate-900 border border-teal-200/80 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-extrabold text-[#172439] dark:text-white">
                    {s.memberName} ({s.relationship}) ·{' '}
                    <span className="capitalize">{s.status}</span>
                  </p>
                  <p className="text-[11px] text-[#475D7D] dark:text-slate-400">
                    {s.sharedMemoryIds.length} selected memor{s.sharedMemoryIds.length === 1 ? 'y' : 'ies'} (local queue until cloud backend linked)
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {s.status !== 'revoked' && (
                    <button
                      type="button"
                      onClick={() => setFamilyShares(revokeFamilyShareInvite(s.id))}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-bold cursor-pointer"
                    >
                      Revoke
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFamilyShares(removeFamilyShareInvite(s.id))}
                    className="p-1.5 text-rose-600 cursor-pointer"
                    aria-label="Remove share entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. AI Activity History */}
      <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-[#172439] dark:text-white flex items-center gap-2">
            <History className="w-4 h-4 text-[#647DAB]" />
            <span>Recent AI Activity History</span>
          </h2>
          <span className="text-xs font-bold text-[#8999AE]">{activityLog.length} entries</span>
        </div>

        {activityLog.length === 0 ? (
          <p className="text-xs text-[#475D7D] dark:text-slate-300">
            No AI activity recorded yet. Smart searches, photo identifications, chat questions, and automated rules appear here.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {activityLog.slice(0, 20).map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-2xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-extrabold text-[#172439] dark:text-white truncate">
                    {entry.title}
                  </p>
                  <p className="text-[#475D7D] dark:text-slate-300 line-clamp-2 mt-0.5">
                    {entry.result}
                  </p>
                </div>
                <span className="text-[10px] font-semibold text-[#8999AE] shrink-0">
                  {new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
