import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Mic,
  Package,
  Camera,
  Calendar,
  Heart,
  Clock,
  ArrowRight,
  MapPin,
  Sparkles,
  Volume2,
  CheckCircle2,
  Circle,
  Coffee,
  Droplets,
  Pill,
  Users,
  Compass,
  AlertCircle,
  GraduationCap,
  MessageSquareHeart,
  Plus,
  Settings,
  Star,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  Bell,
  Award,
  Bot,
  X,
  Lightbulb,
  Workflow,
  CalendarClock,
} from 'lucide-react';
import {
  Belonging,
  Memory,
  DailyReminder,
  MedicationDoseItem,
  NavTab,
  SmartContextSuggestion,
} from '../types';
import { formatTime12h } from '../services/medicationStorage';
import { FEATURE_THEMES, FeatureThemeId } from '../utils/featureThemes';
import { ProgressSummary, recordPersonalisationUpdate } from '../services/progressService';
import {
  computeDailyMemorySummary,
  computeSmartSuggestions,
  dismissDailySummaryToday,
  dismissSmartSuggestion,
  getAISettings,
  isDailySummaryDismissedToday,
} from '../services/aiAutomationService';
import { playWaterDropSound, playTapSound } from '../utils/audio';
import { speakText } from '../utils/speech';
import { useLanguage } from '../i18n/LanguageContext';

interface HomeDashboardProps {
  belongings: Belonging[];
  memories: Memory[];
  reminders?: DailyReminder[];
  onNavigate: (tab: NavTab) => void;
  onOpenAddBelonging: () => void;
  onOpenAddMemory: () => void;
  onUpdateLocation: (item: Belonging) => void;
  onOpenMemoryDetail: (memory: Memory) => void;
  onOpenSearch: () => void;
  onOpenExportToPhone?: () => void;
  onOpenVoiceAssistant?: () => void;
  onOpenSmartFinder?: (query?: string) => void;
  onOpenGentleGuide?: (guideId?: string) => void;
  onOpenCallFamily?: () => void;
  onToggleReminder?: (id: string) => void;
  medicationDoses?: MedicationDoseItem[];
  onOpenAddMedication?: () => void;
  onMedicationTaken?: (dose: MedicationDoseItem) => void;
  onMedicationSnooze?: (dose: MedicationDoseItem) => void;
  progressSummary?: ProgressSummary;
  onDownloadKeepsakeBook?: () => void;
  onOpenAICentre?: () => void;
  onOpenAIChat?: () => void;
  onOpenTimeline?: () => void;
  onOpenAutomations?: () => void;
  onAcceptSmartSuggestion?: (suggestion: SmartContextSuggestion) => void | Promise<void>;
}

const DASHBOARD_PREFS_KEY = 'findly_dashboard_cards';

interface DashboardCardPref {
  id: FeatureThemeId;
  pinned: boolean;
}

const DEFAULT_CARD_PREFS: DashboardCardPref[] = [
  { id: 'medication', pinned: true },
  { id: 'smartFinder', pinned: true },
  { id: 'voice', pinned: false },
  { id: 'reminders', pinned: false },
  { id: 'items', pinned: false },
  { id: 'progress', pinned: false },
  { id: 'feedback', pinned: false },
  { id: 'family', pinned: false },
  { id: 'settings', pinned: false },
];

function loadCardPrefs(): DashboardCardPref[] {
  try {
    const raw = localStorage.getItem(DASHBOARD_PREFS_KEY);
    if (!raw) return DEFAULT_CARD_PREFS;
    const parsed = JSON.parse(raw) as DashboardCardPref[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CARD_PREFS;
    const valid = parsed.filter((p) => p && p.id in FEATURE_THEMES);
    const seen = new Set(valid.map((p) => p.id));
    const missing = DEFAULT_CARD_PREFS.filter((d) => !seen.has(d.id));
    return [...valid, ...missing];
  } catch {
    return DEFAULT_CARD_PREFS;
  }
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  belongings,
  memories,
  reminders = [],
  onNavigate,
  onOpenAddBelonging,
  onOpenAddMemory,
  onUpdateLocation,
  onOpenMemoryDetail,
  onOpenSearch,
  onOpenVoiceAssistant,
  onOpenSmartFinder,
  onOpenCallFamily,
  onToggleReminder,
  medicationDoses = [],
  onOpenAddMedication,
  onMedicationTaken,
  onMedicationSnooze,
  progressSummary,
  onDownloadKeepsakeBook,
  onOpenAICentre,
  onOpenAIChat,
  onOpenTimeline,
  onOpenAutomations,
  onAcceptSmartSuggestion,
}) => {
  const { t } = useLanguage();
  const [currentDayDate, setCurrentDayDate] = useState<string>('');
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');
  const [greetingLabel, setGreetingLabel] = useState<string>('Welcome');
  const [cardPrefs, setCardPrefs] = useState<DashboardCardPref[]>(() => loadCardPrefs());
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [aiSettingsTick, setAiSettingsTick] = useState(0);
  const [summaryDismissed, setSummaryDismissed] = useState<boolean>(() =>
    isDailySummaryDismissedToday()
  );
  const [suggestionTick, setSuggestionTick] = useState(0);

  useEffect(() => {
    const onSettingsUpdate = () => setAiSettingsTick((t) => t + 1);
    window.addEventListener('findly-ai-settings-updated', onSettingsUpdate);
    return () => window.removeEventListener('findly-ai-settings-updated', onSettingsUpdate);
  }, []);

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      const hour = now.getHours();
      setGreetingLabel(
        hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening'
      );
      setCurrentDayDate(
        now.toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      );
      setCurrentTimeStr(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    };
    updateDateTime();
    const interval = setInterval(updateDateTime, 15000);
    return () => clearInterval(interval);
  }, []);

  const persistCardPrefs = (next: DashboardCardPref[]) => {
    setCardPrefs(next);
    try {
      localStorage.setItem(DASHBOARD_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  };

  const togglePinCard = (id: FeatureThemeId) => {
    playTapSound();
    const next = cardPrefs.map((p) => (p.id === id ? { ...p, pinned: !p.pinned } : p));
    persistCardPrefs(next);
    recordPersonalisationUpdate(`Toggled dashboard pin for ${id}.`);
  };

  const moveCard = (id: FeatureThemeId, direction: -1 | 1) => {
    playTapSound();
    const pinnedList = cardPrefs.filter((p) => p.pinned);
    const unpinnedList = cardPrefs.filter((p) => !p.pinned);
    const isPinned = pinnedList.some((p) => p.id === id);
    const targetList = isPinned ? [...pinnedList] : [...unpinnedList];
    const idx = targetList.findIndex((p) => p.id === id);
    const nextIdx = idx + direction;
    if (idx < 0 || nextIdx < 0 || nextIdx >= targetList.length) return;
    [targetList[idx], targetList[nextIdx]] = [targetList[nextIdx], targetList[idx]];
    persistCardPrefs(isPinned ? [...targetList, ...unpinnedList] : [...pinnedList, ...targetList]);
    recordPersonalisationUpdate(`Reordered ${id} on the home command hub.`);
  };

  const orderedPrefs = useMemo(() => {
    const pinned = cardPrefs.filter((p) => p.pinned);
    const rest = cardPrefs.filter((p) => !p.pinned);
    return [...pinned, ...rest];
  }, [cardPrefs]);

  const lookingItems = belongings.filter((b) => b.status === 'looking');
  const recentMemories = memories.slice(0, 4);
  const upcomingReminders = reminders.slice(0, 3);
  const completedRoutineCount = reminders.filter((r) => r.completed).length;
  const pendingRoutineCount = reminders.length - completedRoutineCount;

  const medUpcoming = medicationDoses.filter(
    (d) => d.status === 'scheduled' || d.status === 'snoozed'
  );
  const medTaken = medicationDoses.filter((d) => d.status === 'taken');
  const medMissed = medicationDoses.filter(
    (d) => d.status === 'missed' || d.status === 'dismissed'
  );
  const featuredDoses = [...medMissed, ...medUpcoming].slice(0, 2);

  const aiSettings = useMemo(() => {
    void aiSettingsTick;
    return getAISettings();
  }, [aiSettingsTick]);

  const dailySummary = useMemo(
    () => computeDailyMemorySummary(memories, belongings, reminders),
    [memories, belongings, reminders]
  );

  const smartSuggestions = useMemo(() => {
    void suggestionTick;
    void aiSettingsTick;
    return computeSmartSuggestions(memories, belongings, reminders);
  }, [memories, belongings, reminders, suggestionTick, aiSettingsTick]);

  const getReminderIcon = (category: string) => {
    switch (category) {
      case 'meal':
        return <Coffee className="w-5 h-5 text-amber-600 dark:text-amber-300" strokeWidth={2.2} />;
      case 'water':
        return <Droplets className="w-5 h-5 text-sky-600 dark:text-sky-300" strokeWidth={2.2} />;
      case 'medication':
        return <Pill className="w-5 h-5 text-emerald-600 dark:text-emerald-300" strokeWidth={2.2} />;
      case 'family':
        return <Users className="w-5 h-5 text-teal-600 dark:text-teal-300" strokeWidth={2.2} />;
      default:
        return <Clock className="w-5 h-5 text-amber-600 dark:text-amber-300" strokeWidth={2.2} />;
    }
  };

  const renderFeatureCardContent = (id: FeatureThemeId) => {
    const theme = FEATURE_THEMES[id];
    switch (id) {
      case 'medication':
        return {
          title: 'Medication',
          subtitle:
            medMissed.length > 0
              ? `${medMissed.length} needs review`
              : `${medTaken.length}/${medicationDoses.length} taken today`,
          badge: medMissed.length > 0 ? 'Attention' : `${medUpcoming.length} due`,
          icon: (
            <div className="relative">
              {(medMissed.length > 0 || medUpcoming.length > 0) && (
                <span className="absolute -inset-1.5 rounded-2xl border-2 border-emerald-400/60 findly-med-due-ring pointer-events-none" />
              )}
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
              >
                <Pill className={`w-6 h-6 findly-med-pulse ${theme.iconColorClass}`} strokeWidth={2.3} />
              </div>
            </div>
          ),
          onOpen: () => onNavigate('medications'),
        };
      case 'smartFinder':
        return {
          title: t.home.aiTitle || 'Smart Finder',
          subtitle: lookingItems.length > 0 ? `${lookingItems.length} item searching` : 'AI room & spot clues',
          badge: 'AI Locator',
          icon: (
            <div className="relative">
              <span className="absolute -inset-1 rounded-2xl border border-sky-400/50 findly-radar-ring pointer-events-none" />
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
              >
                <Compass className={`w-6 h-6 ${theme.iconColorClass}`} strokeWidth={2.3} />
              </div>
            </div>
          ),
          onOpen: () => (onOpenSmartFinder ? onOpenSmartFinder('') : onNavigate('items')),
        };
      case 'voice':
        return {
          title: 'Voice Assistant',
          subtitle: t.home.voiceSub || 'Speak naturally to navigate',
          badge: 'Voice AI',
          icon: (
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center gap-0.5 shadow-inner ${theme.iconBgClass}`}
            >
              <Mic className={`w-5 h-5 ${theme.iconColorClass}`} strokeWidth={2.3} />
              <div className="flex items-end gap-0.5 h-4">
                <span className="w-0.5 h-3 rounded-full bg-violet-500 dark:bg-violet-300 findly-wave-bar" />
                <span
                  className="w-0.5 h-4 rounded-full bg-violet-600 dark:bg-violet-200 findly-wave-bar"
                  style={{ animationDelay: '0.2s' }}
                />
              </div>
            </div>
          ),
          onOpen: () => (onOpenVoiceAssistant ? onOpenVoiceAssistant() : onOpenSearch()),
        };
      case 'reminders':
        return {
          title: t.home.cardMyDay || 'Reminders & Day',
          subtitle:
            pendingRoutineCount > 0
              ? `${pendingRoutineCount} routine pending`
              : 'All daily habits done',
          badge: `${completedRoutineCount}/${reminders.length}`,
          icon: (
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
            >
              <Bell className={`w-6 h-6 findly-bell-ring ${theme.iconColorClass}`} strokeWidth={2.3} />
            </div>
          ),
          onOpen: () => onNavigate('myday'),
        };
      case 'items':
        return {
          title: 'My Items & Vault',
          subtitle: `${belongings.length} items · ${memories.length} memories`,
          badge: 'Vault',
          icon: (
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
            >
              <Package className={`w-6 h-6 ${theme.iconColorClass}`} strokeWidth={2.2} />
            </div>
          ),
          onOpen: () => onNavigate('items'),
        };
      case 'feedback':
        return {
          title: 'AI Feedback',
          subtitle: 'Report issue or ask AI help',
          badge: 'Support',
          icon: (
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
            >
              <MessageSquareHeart
                className={`w-6 h-6 findly-coral-breathe ${theme.iconColorClass}`}
                strokeWidth={2.2}
              />
            </div>
          ),
          onOpen: () => onNavigate('feedback'),
        };
      case 'family':
        return {
          title: t.home.cardFamilyHelp || 'Family Support',
          subtitle: 'One-tap trusted contacts',
          badge: 'Care Circle',
          icon: (
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
            >
              <Heart className={`w-6 h-6 findly-teal-connect ${theme.iconColorClass}`} strokeWidth={2.3} />
            </div>
          ),
          onOpen: () => (onOpenCallFamily ? onOpenCallFamily() : onNavigate('people')),
        };
      case 'progress':
        return {
          title: 'My Progress',
          subtitle: progressSummary
            ? `${progressSummary.levelInfo.title} · ${progressSummary.unlockedCount}/${progressSummary.totalBadges} badges`
            : 'Milestones & metallic badges',
          badge: progressSummary ? `Level ${progressSummary.levelInfo.levelNumber}` : 'Progress',
          icon: (
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
            >
              <Award className={`w-6 h-6 ${theme.iconColorClass}`} strokeWidth={2.2} />
            </div>
          ),
          onOpen: () => onNavigate('progress'),
        };
      case 'insights':
        return {
          title: 'Vault Insights',
          subtitle: 'Pattern digest & keepsake book',
          badge: 'Everything Free',
          icon: (
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
            >
              <Sparkles className={`w-6 h-6 ${theme.iconColorClass}`} strokeWidth={2.2} />
            </div>
          ),
          onOpen: () => onNavigate('progress'),
        };
      case 'settings':
      default:
        return {
          title: 'Settings & Studio',
          subtitle: 'Themes, motion & accessibility',
          badge: 'Studio',
          icon: (
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-inner ${theme.iconBgClass}`}
            >
              <Settings className={`w-6 h-6 ${theme.iconColorClass}`} strokeWidth={2.2} />
            </div>
          ),
          onOpen: () => onNavigate('profile'),
        };
    }
  };

  return (
    <div className="space-y-6 pb-28">
      {/* 1. INTELLIGENT COMMAND-CENTRE HEADER & GLOBAL SEARCH */}
      <section className="relative overflow-hidden rounded-3xl liquid-glass-elevated border border-white/95 dark:border-slate-700/70 p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-gradient-to-br from-[#83CFFF]/30 via-[#B9B5FF]/20 to-transparent blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-72 h-72 rounded-full bg-gradient-to-tr from-[#DCE5F2]/55 via-[#83CFFF]/15 to-transparent blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#DCE5F2] to-[#F2F6FC] dark:from-slate-800 dark:to-slate-700 border border-white dark:border-slate-600 shadow-xs text-[#293B59] dark:text-sky-200 text-[11px] font-black uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5 text-[#647DAB] dark:text-sky-300" />
                <span>FINDLY COMMAND CENTRE</span>
              </span>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 dark:bg-slate-800/85 border border-white/90 dark:border-slate-700 shadow-xs text-[#475D7D] dark:text-slate-300 text-xs font-semibold">
                <Calendar className="w-3.5 h-3.5 text-[#647DAB] dark:text-sky-300" />
                <span>{currentDayDate || 'Today'}</span>
                <span className="text-[#AABBD1]">•</span>
                <Clock className="w-3.5 h-3.5 text-[#647DAB] dark:text-sky-300" />
                <span className="font-bold text-[#172439] dark:text-white tabular-nums">{currentTimeStr}</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#172439] dark:text-white tracking-tight">
              {greetingLabel}, Dhairya
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[#475D7D] dark:text-slate-300 font-medium leading-relaxed max-w-xl">
              {t.home.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
            <button
              type="button"
              onClick={() => {
                playTapSound();
                if (onOpenAICentre) onOpenAICentre();
                else onNavigate('ai-centre');
              }}
              className="findly-ripple px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-sky-200" />
              <span>AI Centre</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onOpenAddMemory();
              }}
              className="findly-ripple px-4 py-2.5 rounded-2xl liquid-glass-chrome text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#83CFFF]" />
              <span>Save Memory</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onNavigate('profile');
              }}
              className="group flex items-center gap-2.5 p-1.5 pr-3.5 rounded-full liquid-glass border border-white/95 dark:border-slate-700 shadow-md cursor-pointer"
              title="Dhairya's Studio & Settings"
            >
              <div className="w-10 h-10 rounded-full liquid-glass-chrome text-white flex items-center justify-center font-black text-base shadow-inner border border-white/60">
                D
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-xs font-black text-[#172439] dark:text-white">Dhairya</p>
                <p className="text-[10px] text-[#647DAB] dark:text-sky-300 font-bold">Studio</p>
              </div>
            </button>
          </div>
        </div>

        {/* GLOBAL SEARCH BAR (Electric Blue Theme Accent) */}
        <div className="mt-5">
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              playTapSound();
              onOpenSearch();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                playTapSound();
                onOpenSearch();
              }
            }}
            className="group relative flex items-center justify-between w-full px-5 py-3.5 rounded-3xl bg-white/95 dark:bg-slate-900/90 hover:bg-white border-2 border-sky-200/80 dark:border-sky-700/60 hover:border-sky-400 shadow-[0_8px_28px_rgba(14,165,233,0.12)] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-100 to-cyan-100 dark:from-sky-900/70 dark:to-cyan-900/60 border border-sky-200/80 dark:border-sky-700/60 flex items-center justify-center text-sky-700 dark:text-sky-300 group-hover:scale-105 transition-transform shadow-inner">
                <Search className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-sm sm:text-base font-extrabold text-[#172439] dark:text-white truncate">
                  {t.home.searchPlaceholderTitle}
                </span>
                <span className="block text-xs text-sky-700 dark:text-sky-300 font-semibold truncate">
                  Search items, memories, people, places, reminders &amp; medications
                </span>
              </div>
            </div>

            {onOpenVoiceAssistant && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playWaterDropSound();
                  onOpenVoiceAssistant();
                }}
                className="findly-ripple w-11 h-11 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 text-white flex items-center justify-center shadow-md cursor-pointer shrink-0"
                title="Speak to Voice Assistant"
              >
                <Mic className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* DAILY MEMORY SNAPSHOT (4-column live overview) */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('items')}
            className="p-3 rounded-2xl bg-white/85 dark:bg-slate-800/80 border border-white/90 dark:border-slate-700 text-left cursor-pointer"
          >
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">Tracked Items</p>
            <p className="text-lg font-black text-[#172439] dark:text-white tabular-nums">{belongings.length}</p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('memories')}
            className="p-3 rounded-2xl bg-white/85 dark:bg-slate-800/80 border border-white/90 dark:border-slate-700 text-left cursor-pointer"
          >
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">Memories</p>
            <p className="text-lg font-black text-[#172439] dark:text-white tabular-nums">{memories.length}</p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('medications')}
            className="p-3 rounded-2xl bg-emerald-50/85 dark:bg-emerald-950/45 border border-emerald-200/80 dark:border-emerald-700/50 text-left cursor-pointer"
          >
            <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Meds Taken</p>
            <p className="text-lg font-black text-emerald-950 dark:text-emerald-100 tabular-nums">
              {medTaken.length}/{medicationDoses.length}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('myday')}
            className="p-3 rounded-2xl bg-amber-50/85 dark:bg-amber-950/45 border border-amber-200/80 dark:border-amber-700/50 text-left cursor-pointer"
          >
            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">My Day Done</p>
            <p className="text-lg font-black text-amber-950 dark:text-amber-100 tabular-nums">
              {completedRoutineCount}/{reminders.length}
            </p>
          </button>
        </div>

        {/* YOUR FINDLY JOURNEY — EVERYTHING, FREE */}
        {progressSummary && (
          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-indigo-50/90 via-white/95 to-sky-50/90 dark:from-indigo-950/55 dark:via-slate-900/90 dark:to-sky-950/55 border border-indigo-200/75 dark:border-indigo-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Award className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                  <span>FINDLY — EVERYTHING, FREE.</span>
                  <span aria-hidden="true">·</span>
                  <span>Level {progressSummary.levelInfo.levelNumber}: {progressSummary.levelInfo.title}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {progressSummary.unlockedCount}/{progressSummary.totalBadges} badges
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {progressSummary.metrics.daysActiveCount}{' '}
                    {progressSummary.metrics.daysActiveCount === 1 ? 'day' : 'days'} active
                  </span>
                </div>
                <p className="text-xs font-extrabold text-[#172439] dark:text-white truncate mt-0.5">
                  {progressSummary.nextMilestoneBadge
                    ? `Next milestone: ${progressSummary.nextMilestoneBadge.title} (${progressSummary.nextMilestoneBadge.currentProgress}/${progressSummary.nextMilestoneBadge.targetProgress})`
                    : 'All milestone badges unlocked — keep enjoying Findly!'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  onNavigate('progress');
                }}
                className={`findly-ripple min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${FEATURE_THEMES.progress.buttonClass}`}
              >
                <Award className="w-3.5 h-3.5 text-amber-300" />
                <span>My Progress</span>
              </button>

              {onDownloadKeepsakeBook && (
                <button
                  type="button"
                  onClick={() => {
                    playWaterDropSound();
                    onDownloadKeepsakeBook();
                  }}
                  className={`findly-ripple min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${FEATURE_THEMES.insights.buttonClass}`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                  <span>Keepsake Book</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 1B. DAILY MEMORY SUMMARY & SMART CONTEXT SUGGESTIONS */}
      {((aiSettings.masterAiEnabled && aiSettings.dailySummaryEnabled && !summaryDismissed) ||
        smartSuggestions.length > 0) && (
        <section className="space-y-3">
          {aiSettings.masterAiEnabled && aiSettings.dailySummaryEnabled && !summaryDismissed && (
            <div className="p-4.5 rounded-3xl liquid-glass border border-sky-200/80 dark:border-sky-800/60 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
                      Daily Memory Summary
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200">
                      {dailySummary.importantCount} important
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-[#172439] dark:text-white mt-0.5">
                    {dailySummary.summaryText}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    if (onOpenTimeline) onOpenTimeline();
                    else onNavigate('timeline');
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 text-xs font-extrabold text-sky-800 dark:text-sky-200 flex items-center gap-1 cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Timeline</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    dismissDailySummaryToday();
                    setSummaryDismissed(true);
                  }}
                  aria-label="Dismiss daily summary"
                  className="w-8 h-8 rounded-xl bg-white/80 dark:bg-slate-800 text-[#647DAB] hover:text-[#172439] dark:text-slate-300 flex items-center justify-center border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {smartSuggestions.length > 0 && (
            <div className="p-4 rounded-3xl liquid-glass border border-amber-200/75 dark:border-amber-700/50 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4" />
                  <span>Smart Context Suggestions ({smartSuggestions.length})</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    if (onOpenAutomations) onOpenAutomations();
                    else onNavigate('automations');
                  }}
                  className="text-[11px] font-bold text-[#647DAB] dark:text-sky-300 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Workflow className="w-3.5 h-3.5" />
                  <span>Automations</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {smartSuggestions.slice(0, 2).map((sug) => (
                  <div
                    key={sug.id}
                    className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-amber-200/80 dark:border-amber-800/50 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <h4 className="text-xs font-black text-[#172439] dark:text-white">
                        {sug.title}
                      </h4>
                      <p className="text-[11px] text-[#475D7D] dark:text-slate-300 mt-0.5">
                        {sug.explanation}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          playWaterDropSound();
                          if (onAcceptSmartSuggestion) {
                            await onAcceptSmartSuggestion(sug);
                          }
                          dismissSmartSuggestion(sug.id);
                          setSuggestionTick((t) => t + 1);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playTapSound();
                          dismissSmartSuggestion(sug.id);
                          setSuggestionTick((t) => t + 1);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#F2F6FC] dark:bg-slate-800 text-[#647DAB] dark:text-slate-300 text-[11px] font-bold border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 2. SMART NOTIFICATION AREA */}
      {(lookingItems.length > 0 || medMissed.length > 0 || pendingRoutineCount > 0) && (
        <section className="space-y-2.5">
          {lookingItems.length > 0 && (
            <div className={`p-4 rounded-3xl border-2 flex items-center justify-between gap-3 shadow-md ${FEATURE_THEMES.smartFinder.cardClass}`}>
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-r from-sky-600 to-cyan-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <span className="absolute -inset-1 rounded-2xl border border-sky-400/60 findly-radar-ring pointer-events-none" />
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-sky-900 dark:text-sky-200 uppercase tracking-wider">
                    Searching For {lookingItems.length} Item{lookingItems.length > 1 ? 's' : ''}
                  </h4>
                  <p className="text-xs text-[#475D7D] dark:text-slate-300 font-medium">
                    {lookingItems.map((i) => i.name).join(', ')} — check their recorded locations.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('items')}
                className={`findly-ripple px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${FEATURE_THEMES.smartFinder.buttonClass}`}
              >
                Locate
              </button>
            </div>
          )}

          {medMissed.length > 0 && (
            <div className={`p-4 rounded-3xl border-2 flex items-center justify-between gap-3 shadow-md ${FEATURE_THEMES.medication.cardClass}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Pill className="w-5 h-5 findly-med-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-emerald-900 dark:text-emerald-200 uppercase tracking-wider">
                    {medMissed.length} Medication Dose{medMissed.length > 1 ? 's' : ''} Need Review
                  </h4>
                  <p className="text-xs text-[#475D7D] dark:text-slate-300 font-medium">
                    {medMissed[0].schedule.name} ({formatTime12h(medMissed[0].scheduledTime)})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('medications')}
                className={`findly-ripple px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${FEATURE_THEMES.medication.buttonClass}`}
              >
                Review
              </button>
            </div>
          )}
        </section>
      )}

      {/* 3. CUSTOMISABLE 8-FEATURE COMMAND GRID (EACH FEATURE WITH ITS OWN THEME + ANIMATION) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#172439] dark:text-white tracking-tight">
              Feature Command Hub
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-400 font-medium">
              Each Findly tool with its own identity, motion &amp; quick status
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playTapSound();
              setIsCustomizing((prev) => !prev);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-2xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer transition ${
              isCustomizing
                ? 'liquid-glass-chrome text-white border-white/50'
                : 'bg-white/90 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-[#DCE5F2] dark:border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{isCustomizing ? 'Done' : 'Pin & Reorder'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {orderedPrefs.map((pref) => {
            const theme = FEATURE_THEMES[pref.id];
            const card = renderFeatureCardContent(pref.id);
            return (
              <div
                key={pref.id}
                className={`group relative p-4 rounded-3xl border shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between ${theme.cardClass} ${
                  pref.pinned ? `ring-2 ${theme.ringClass}` : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      card.onOpen();
                    }}
                    className="cursor-pointer text-left"
                  >
                    {card.icon}
                  </button>

                  <div className="flex items-center gap-1">
                    {isCustomizing && (
                      <>
                        <button
                          type="button"
                          onClick={() => moveCard(pref.id, -1)}
                          className="p-1 rounded-lg bg-white/85 dark:bg-slate-800 text-[#475D7D] dark:text-slate-300 border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCard(pref.id, 1)}
                          className="p-1 rounded-lg bg-white/85 dark:bg-slate-800 text-[#475D7D] dark:text-slate-300 border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => togglePinCard(pref.id)}
                      className={`p-1.5 rounded-xl border transition cursor-pointer ${
                        pref.pinned
                          ? 'bg-white text-amber-500 border-amber-200 dark:bg-slate-800 dark:border-amber-600/60 shadow-xs'
                          : 'bg-white/70 dark:bg-slate-800/70 text-[#8999AE] border-transparent hover:text-[#293B59] dark:hover:text-white'
                      }`}
                      title={pref.pinned ? 'Unpin from top' : 'Pin to top'}
                    >
                      <Star className={`w-3.5 h-3.5 ${pref.pinned ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    card.onOpen();
                  }}
                  className="text-left cursor-pointer w-full"
                >
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-extrabold text-sm sm:text-base text-[#172439] dark:text-white truncate">
                      {card.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5 line-clamp-1">
                    {card.subtitle}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${theme.badgeClass}`}>
                      {card.badge}
                    </span>
                    <ArrowRight className={`w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform ${theme.iconColorClass}`} />
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. AI INTELLIGENCE & ASSISTANT SHORTCUTS */}
      {(onOpenVoiceAssistant || onOpenSmartFinder) && (
        <section className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
          {onOpenVoiceAssistant && (
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onOpenVoiceAssistant();
              }}
              className={`md:col-span-2 w-full relative overflow-hidden p-5 rounded-3xl border flex items-center justify-between gap-4 shadow-md hover:shadow-xl cursor-pointer group ${FEATURE_THEMES.voice.cardClass}`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative shrink-0">
                  <span className="absolute -inset-1.5 rounded-full border-2 border-violet-400/50 findly-violet-ring pointer-events-none" />
                  <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center shadow-lg">
                    <Mic className="w-6 h-6" strokeWidth={2.3} />
                  </div>
                </div>
                <div className="text-left min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${FEATURE_THEMES.voice.badgeClass}`}>
                      {t.home.voiceBadge}
                    </span>
                    <div className="flex items-end gap-0.5 h-3">
                      <span className="w-1 h-2 bg-violet-500 rounded-full findly-wave-bar" />
                      <span className="w-1 h-3 bg-violet-600 rounded-full findly-wave-bar" style={{ animationDelay: '0.18s' }} />
                      <span className="w-1 h-2 bg-purple-500 rounded-full findly-wave-bar" style={{ animationDelay: '0.35s' }} />
                    </div>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-[#172439] dark:text-white mt-1 truncate">
                    {t.home.voiceTitle}
                  </h3>
                  <p className="text-xs text-[#475D7D] dark:text-slate-300 font-medium truncate">
                    {t.home.voiceSub}
                  </p>
                </div>
              </div>

              <span className={`hidden sm:flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-black shrink-0 ${FEATURE_THEMES.voice.buttonClass}`}>
                <span>{t.home.speakBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playTapSound();
              if (onOpenAIChat) onOpenAIChat();
              else onNavigate('ai-chat');
            }}
            className="w-full p-5 rounded-3xl bg-gradient-to-br from-sky-50/95 via-white to-indigo-50/90 dark:from-sky-950/60 dark:via-slate-900 dark:to-indigo-950/50 border border-sky-200/80 dark:border-sky-700/60 flex flex-col justify-between gap-3 text-left cursor-pointer group shadow-md hover:shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Bot className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/70 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-700">
                AI Chat
              </span>
            </div>
            <div>
              <h3 className="text-sm font-black text-[#172439] dark:text-white">
                AI Memory Chat
              </h3>
              <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5 line-clamp-1">
                Ask Findly AI about saved spots &amp; notes
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              onNavigate('guide');
            }}
            className="w-full p-5 rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 flex flex-col justify-between gap-3 text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/40 dark:from-slate-800 dark:to-indigo-950 border border-white dark:border-slate-600 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-[#293B59] dark:text-sky-300" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#F2F6FC] dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border border-[#DCE5F2] dark:border-slate-700">
                Tutorial
              </span>
            </div>
            <div>
              <h3 className="text-sm font-black text-[#172439] dark:text-white">
                {t.home.howItWorksCardTitle}
              </h3>
              <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5 line-clamp-1">
                {t.home.howItWorksCardSub}
              </p>
            </div>
          </button>
        </section>
      )}

      {/* 5. MEDICATION REMINDERS SUMMARY (MEDICAL GREEN THEME) */}
      {(() => {
        return (
          <section className={`rounded-3xl border p-5 sm:p-6 shadow-lg space-y-4 ${FEATURE_THEMES.medication.cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#172439] dark:text-white tracking-tight flex items-center gap-2">
                  <Pill className="w-5 h-5 text-emerald-600 dark:text-emerald-300 findly-med-pulse" />
                  <span>Medication Reminders</span>
                </h2>
                <p className="text-xs text-emerald-800 dark:text-emerald-200 font-semibold tabular-nums">
                  {medUpcoming.length} upcoming · {medTaken.length} completed · {medMissed.length} missed today
                </p>
              </div>

              <div className="flex items-center gap-2">
                {onOpenAddMedication && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      onOpenAddMedication();
                    }}
                    className={`findly-ripple min-h-[42px] px-3.5 py-2 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${FEATURE_THEMES.medication.buttonClass}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Medication</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onNavigate('medications');
                  }}
                  className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-slate-800 text-emerald-900 dark:text-emerald-200 text-xs font-extrabold border border-emerald-200 dark:border-emerald-700/60 flex items-center gap-1 cursor-pointer"
                >
                  <span>History &amp; All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {medicationDoses.length === 0 ? (
              <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/75 border border-emerald-200/70 dark:border-emerald-800/50 text-xs font-medium text-[#475D7D] dark:text-slate-300">
                No medication reminders scheduled for today. Tap &ldquo;Add Medication&rdquo; to set up a daily or weekday schedule.
              </div>
            ) : featuredDoses.length === 0 ? (
              <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />
                  <span>All {medTaken.length} medication reminders confirmed for today!</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('medications')}
                  className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  View History
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {featuredDoses.map((dose) => {
                  const isMissed = dose.status === 'missed' || dose.status === 'dismissed';
                  return (
                    <div
                      key={dose.id}
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        isMissed
                          ? 'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200 dark:border-rose-700/60'
                          : 'bg-white/90 dark:bg-slate-900/85 border-emerald-200/80 dark:border-emerald-700/50'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                          {formatTime12h(dose.scheduledTime)} ·{' '}
                          {isMissed ? 'Needs Review' : dose.status === 'snoozed' ? 'Snoozed' : 'Upcoming'}
                        </div>
                        <h3 className="text-base font-black text-[#172439] dark:text-white mt-0.5">
                          {dose.schedule.name}
                        </h3>
                        <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5">
                          {isMissed
                            ? "You haven't confirmed this reminder yet. Would you like to review it?"
                            : dose.schedule.instructions || dose.friendlyGreeting}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {onMedicationTaken && (
                          <button
                            type="button"
                            onClick={() => onMedicationTaken(dose)}
                            className={`findly-ripple min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer ${FEATURE_THEMES.medication.buttonClass}`}
                          >
                            Mark as Taken
                          </button>
                        )}
                        {onMedicationSnooze && (
                          <button
                            type="button"
                            onClick={() => onMedicationSnooze(dose)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-200 text-xs font-bold border border-emerald-200 dark:border-emerald-700/50 cursor-pointer"
                          >
                            Remind Me Later
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })()}

      {/* 6. TODAY'S REMINDERS (WARM AMBER THEME) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#172439] dark:text-white tracking-tight flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-300 findly-bell-ring" />
              <span>{t.home.upcomingReminders}</span>
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-400 font-medium">{t.home.upcomingRemindersSub}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('myday')}
            className="text-xs font-bold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>{t.home.viewAll} ({reminders.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {upcomingReminders.length === 0 ? (
          <div className="p-6 rounded-3xl liquid-glass border border-white/90 dark:border-slate-700 text-center">
            <p className="text-sm font-semibold text-[#172439] dark:text-slate-200">
              No pending reminders right now. Enjoy your peaceful day!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {upcomingReminders.map((reminder) => (
              <div
                key={reminder.id}
                className={`p-4.5 rounded-3xl transition-all border flex items-start gap-3.5 ${
                  reminder.completed
                    ? 'bg-amber-50/40 dark:bg-slate-800/50 border-amber-200/50 dark:border-slate-700 opacity-75'
                    : `${FEATURE_THEMES.reminders.cardClass} shadow-md hover:shadow-lg`
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleReminder && onToggleReminder(reminder.id)}
                  aria-label={reminder.completed ? 'Mark pending' : 'Mark done'}
                  className="mt-0.5 text-amber-600 dark:text-amber-300 transition active:scale-90 cursor-pointer"
                >
                  {reminder.completed ? (
                    <CheckCircle2 className="w-6 h-6 text-amber-600 dark:text-amber-300 fill-amber-100 dark:fill-amber-950" />
                  ) : (
                    <Circle className="w-6 h-6 text-amber-400 dark:text-amber-600" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-xs border ${FEATURE_THEMES.reminders.badgeClass}`}>
                    {getReminderIcon(reminder.category)}
                    <span>{reminder.time}</span>
                  </span>

                  <h3
                    className={`mt-1.5 font-bold text-base text-[#172439] dark:text-white ${
                      reminder.completed ? 'line-through text-[#8999AE] dark:text-slate-500' : ''
                    }`}
                  >
                    {reminder.title}
                  </h3>

                  {reminder.notes && (
                    <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5 line-clamp-1">
                      {reminder.notes}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    speakText(`${reminder.title}. Scheduled for ${reminder.time}. ${reminder.notes || ''}`)
                  }
                  className="p-2 rounded-xl text-amber-700 dark:text-amber-300 hover:bg-white/80 dark:hover:bg-slate-800 cursor-pointer"
                  title="Read aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7. RECENTLY SAVED MEMORIES (SILVER & STEEL BLUE THEME) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#172439] dark:text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#647DAB] dark:text-sky-300" />
              <span>{t.home.recentMemories}</span>
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-400 font-medium">{t.home.recentMemoriesSub}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('memories')}
            className="text-xs font-bold text-[#647DAB] dark:text-sky-300 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>{t.home.viewAll} ({memories.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {recentMemories.map((mem) => (
            <div
              key={mem.id}
              onClick={() => {
                playWaterDropSound();
                onOpenMemoryDetail(mem);
              }}
              className="group overflow-hidden rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 shadow-md hover:shadow-2xl transition-all duration-300 cursor-pointer flex flex-col justify-between"
            >
              <div className="relative aspect-4/3 w-full bg-[#DCE5F2] dark:bg-slate-800 overflow-hidden">
                <img
                  src={mem.photoUrl}
                  alt={mem.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#172439]/70 via-transparent to-transparent pointer-events-none" />

                <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-[10px] font-black text-[#293B59] dark:text-sky-200 shadow-xs border border-white dark:border-slate-700">
                  {mem.mood || 'Cherished'}
                </div>

                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <p className="text-[11px] text-[#BDEBFA] font-medium">
                    {new Date(mem.date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                  <h3 className="font-extrabold text-sm text-white truncate drop-shadow-sm">
                    {mem.title}
                  </h3>
                </div>
              </div>

              <div className="p-3.5 bg-white/85 dark:bg-slate-900/80 flex items-center justify-between">
                <p className="text-xs text-[#172439] dark:text-slate-200 line-clamp-1 font-medium">
                  {mem.description}
                </p>
                <ArrowRight className="w-3.5 h-3.5 text-[#647DAB] dark:text-sky-300 group-hover:translate-x-1 transition-transform shrink-0 ml-2" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. EVERYDAY BELONGINGS & LOCATIONS */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#172439] dark:text-white tracking-tight flex items-center gap-2">
              <Package className="w-5 h-5 text-[#647DAB] dark:text-sky-300" />
              <span>{t.home.trackedBelongings}</span>
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-400 font-medium">{t.home.trackedBelongingsSub}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenAddBelonging}
              className="text-xs font-extrabold text-[#293B59] dark:text-sky-200 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('items')}
              className="text-xs font-bold text-[#647DAB] dark:text-sky-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t.home.viewAll} ({belongings.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {belongings.slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 shadow-md flex items-center gap-3.5"
            >
              <img
                src={item.photoUrl}
                alt={item.name}
                className="w-16 h-16 rounded-2xl object-cover border border-white dark:border-slate-700 shadow-xs shrink-0"
              />
              <div className="flex-1 min-w-0">
                <h4 className="font-extrabold text-base text-[#172439] dark:text-white truncate">
                  {item.name}
                </h4>
                <div className="mt-1 flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#DCE5F2]/80 dark:bg-slate-800 text-[#293B59] dark:text-sky-200 text-xs font-bold w-fit max-w-full truncate border border-white/60 dark:border-slate-700">
                  <MapPin className="w-3.5 h-3.5 text-[#647DAB] dark:text-sky-300 shrink-0" />
                  <span className="truncate">{item.lastKnownLocation}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateLocation(item)}
                  className="mt-1.5 text-[11px] font-bold text-[#647DAB] dark:text-sky-300 hover:underline inline-block cursor-pointer"
                >
                  Update spot
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
