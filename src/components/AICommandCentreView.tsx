import React, { useMemo } from 'react';
import {
  Sparkles,
  Bot,
  Search,
  Camera,
  Mic,
  FolderKanban,
  Lightbulb,
  CalendarClock,
  Workflow,
  History,
  ShieldCheck,
  Clock,
  CopyCheck,
  ArrowRight,
  Users,
} from 'lucide-react';
import { Belonging, DailyReminder, Memory, NavTab } from '../types';
import {
  computeDailyMemorySummary,
  computeSmartSuggestions,
  detectDuplicateMemories,
  getAIActivityLog,
  getAISettings,
  getAutomationRules,
  getForgottenItems,
} from '../services/aiAutomationService';
import { playTapSound, playWaterDropSound } from '../utils/audio';

interface AICommandCentreViewProps {
  memories: Memory[];
  belongings: Belonging[];
  reminders: DailyReminder[];
  onNavigateTab: (tab: NavTab) => void;
  onOpenSmartSearch: () => void;
  onOpenVoiceAssistant: () => void;
  onOpenAddMemoryWithPhoto: () => void;
  onOpenSmartFinder: () => void;
}

export const AICommandCentreView: React.FC<AICommandCentreViewProps> = ({
  memories,
  belongings,
  reminders,
  onNavigateTab,
  onOpenSmartSearch,
  onOpenVoiceAssistant,
  onOpenAddMemoryWithPhoto,
  onOpenSmartFinder,
}) => {
  const settings = getAISettings();
  const rules = getAutomationRules();
  const activeRulesCount = rules.filter((r) => r.enabled).length;
  const activityLog = getAIActivityLog();
  const duplicates = useMemo(() => detectDuplicateMemories(memories), [memories]);
  const suggestions = useMemo(
    () => computeSmartSuggestions(memories, belongings, reminders),
    [memories, belongings, reminders]
  );
  const forgottenItems = useMemo(
    () => getForgottenItems(memories, belongings),
    [memories, belongings]
  );
  const dailySummary = useMemo(
    () => computeDailyMemorySummary(memories, belongings, reminders),
    [memories, belongings, reminders]
  );

  const hubCards = [
    {
      id: 'assistant',
      code: 'A',
      title: 'Two-Way Voice & AI Chat',
      subtitle: 'Talk naturally with Findly, hear spoken replies & ask follow-ups',
      status: settings.aiAssistantEnabled && settings.masterAiEnabled ? 'Voice Ready' : 'Paused',
      icon: Bot,
      accent: 'from-sky-500 to-indigo-600',
      onClick: () => onNavigateTab('ai-chat'),
    },
    {
      id: 'smart-search',
      code: 'B',
      title: 'Smart Natural Search',
      subtitle: 'Search with full sentences, colours & date clues',
      status: settings.smartSearchEnabled ? 'Active' : 'Off',
      icon: Search,
      accent: 'from-cyan-500 to-sky-600',
      onClick: onOpenSmartSearch,
    },
    {
      id: 'object-recognition',
      code: 'C',
      title: 'AI Photo Recognition',
      subtitle: 'Identify items from camera or gallery before saving',
      status: settings.objectRecognitionEnabled && settings.sendImagesToAI ? 'Ready' : 'Manual',
      icon: Camera,
      accent: 'from-violet-500 to-purple-600',
      onClick: onOpenAddMemoryWithPhoto,
    },
    {
      id: 'voice-assistant',
      code: 'D',
      title: 'Voice Assistant',
      subtitle: 'Speak commands naturally to search or save spots',
      status: settings.voiceAssistantEnabled ? 'Ready' : 'Paused',
      icon: Mic,
      accent: 'from-purple-600 to-fuchsia-600',
      onClick: onOpenVoiceAssistant,
    },
    {
      id: 'auto-org',
      code: 'E',
      title: 'Automatic Organisation',
      subtitle: 'AI categories, custom folders & chronological timeline',
      status: `${memories.filter((m) => Boolean(m.category)).length}/${memories.length} categorised`,
      icon: FolderKanban,
      accent: 'from-indigo-500 to-blue-600',
      onClick: () => onNavigateTab('timeline'),
    },
    {
      id: 'smart-suggestions',
      code: 'F',
      title: 'Smart Context Suggestions',
      subtitle: `${suggestions.length} helpful next step${suggestions.length === 1 ? '' : 's'} · ${forgottenItems.length} item check-in`,
      status: settings.smartSuggestionsEnabled ? `${suggestions.length} active` : 'Off',
      icon: Lightbulb,
      accent: 'from-amber-500 to-orange-500',
      onClick: () => onNavigateTab('home'),
    },
    {
      id: 'daily-summary',
      code: 'G',
      title: 'Daily Memory Summary',
      subtitle: dailySummary.summaryText,
      status: settings.dailySummaryEnabled ? `At ${settings.dailySummaryTime}` : 'Off',
      icon: CalendarClock,
      accent: 'from-emerald-500 to-teal-600',
      onClick: () => onNavigateTab('ai-privacy'),
    },
    {
      id: 'automation-centre',
      code: 'H',
      title: 'Automation & Reminders',
      subtitle: `${activeRulesCount} active rule${activeRulesCount === 1 ? '' : 's'} · ${duplicates.length} duplicate check`,
      status: `${activeRulesCount} On`,
      icon: Workflow,
      accent: 'from-teal-500 to-cyan-600',
      onClick: () => onNavigateTab('automations'),
    },
    {
      id: 'activity-history',
      code: 'I',
      title: 'AI Activity History',
      subtitle: `${activityLog.length} recent AI & rule action${activityLog.length === 1 ? '' : 's'} logged`,
      status: 'Inspect',
      icon: History,
      accent: 'from-slate-600 to-slate-800',
      onClick: () => onNavigateTab('ai-privacy'),
    },
    {
      id: 'privacy-settings',
      code: 'J',
      title: 'AI Privacy & Controls',
      subtitle: `Scope: ${settings.allowedMemoryAccess.replace(/_/g, ' ')} · Local vault safe`,
      status: settings.masterAiEnabled ? 'Protected' : 'All Off',
      icon: ShieldCheck,
      accent: 'from-slate-700 to-indigo-800',
      onClick: () => onNavigateTab('ai-privacy'),
    },
  ];

  return (
    <div className="space-y-6 pb-28 findly-page-enter">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl liquid-glass-elevated border border-white/95 dark:border-slate-700 p-6 sm:p-7 shadow-xl">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-gradient-to-br from-[#83CFFF]/35 via-[#B9B5FF]/25 to-transparent blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-[#647DAB] dark:text-sky-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              <span>FINDLY AI COMMAND CENTRE</span>
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-[#172439] dark:text-white tracking-tight mt-1">
              FINDLY — Your Intelligent Memory Assistant
            </h1>
            <p className="text-xs sm:text-sm text-[#475D7D] dark:text-slate-300 mt-1 max-w-2xl">
              Clear AI guidance, natural search, photo object identification, smart reminders, and full privacy control — with your local memories untouched.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onNavigateTab('ai-chat');
              }}
              className="findly-ripple min-h-[44px] px-4 py-2.5 rounded-2xl liquid-glass-chrome text-white text-xs font-black flex items-center gap-2 shadow-md cursor-pointer"
            >
              <Mic className="w-4 h-4 text-[#83CFFF]" />
              <span>Talk &amp; Chat with AI</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onOpenSmartFinder();
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-800 text-[#172439] dark:text-white border border-[#DCE5F2] dark:border-slate-700 text-xs font-extrabold flex items-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4 text-sky-600 dark:text-sky-300" />
              <span>Smart Finder</span>
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="mt-5 pt-4 border-t border-[#DCE5F2]/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-[#475D7D] dark:text-slate-300 font-semibold">
            <span>
              AI Status:{' '}
              <strong className={settings.masterAiEnabled ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
                {settings.masterAiEnabled ? 'Enabled' : 'Paused by User'}
              </strong>
            </span>
            <span>
              Active Rules: <strong className="text-[#172439] dark:text-white">{activeRulesCount}</strong>
            </span>
            <span>
              Duplicates Flagged:{' '}
              <strong className="text-[#172439] dark:text-white">{duplicates.length}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onNavigateTab('timeline');
              }}
              className="text-xs font-bold text-[#647DAB] dark:text-sky-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Memory Timeline</span>
            </button>
            <span className="text-[#AABBD1]">·</span>
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onNavigateTab('automations');
              }}
              className="text-xs font-bold text-teal-700 dark:text-teal-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <CopyCheck className="w-3.5 h-3.5" />
              <span>Duplicates &amp; Rules</span>
            </button>
          </div>
        </div>
      </section>

      {/* Sections A to J Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {hubCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                playTapSound();
                card.onClick();
              }}
              className="group p-4 sm:p-5 rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 shadow-sm hover:shadow-xl transition-all text-left flex flex-col justify-between gap-3 cursor-pointer min-h-[132px]"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${card.accent} text-white flex items-center justify-center shadow-md shrink-0`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-extrabold text-[#475D7D] dark:text-sky-300 bg-[#F2F6FC] dark:bg-slate-800 px-2.5 py-0.5 rounded-lg border border-[#DCE5F2] dark:border-slate-700">
                  {card.code} · {card.status}
                </span>
              </div>

              <div>
                <h2 className="text-base font-black text-[#172439] dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors">
                  {card.title}
                </h2>
                <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                  {card.subtitle}
                </p>
              </div>

              <div className="flex items-center justify-end text-xs font-bold text-[#647DAB] dark:text-sky-300">
                <span>Open</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          );
        })}
      </section>

      {/* Quick Link for Family Memory Sharing */}
      <section className="rounded-3xl liquid-glass border border-teal-200/80 dark:border-teal-800/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-600 to-cyan-600 text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-[#172439] dark:text-white">
              Opt-In Family Memory Sharing
            </h3>
            <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5">
              Choose specific memories or caregivers to invite. Sharing remains off unless you enable it in Privacy &amp; Settings.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playTapSound();
            onNavigateTab('ai-privacy');
          }}
          className="min-h-[42px] px-4 py-2 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shrink-0 cursor-pointer"
        >
          Manage Sharing
        </button>
      </section>
    </div>
  );
};
