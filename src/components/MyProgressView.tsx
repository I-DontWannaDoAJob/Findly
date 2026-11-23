import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Bookmark,
  Calendar,
  CheckCircle2,
  Compass,
  Crown,
  Download,
  Gem,
  Globe,
  Heart,
  History,
  Lock,
  Mic,
  Package,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Star,
  Sun,
  TrendingUp,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  AchievementBadge,
  BadgeMetalTier,
  Belonging,
  DailyReminder,
  FamiliarPerson,
  Memory,
  NavTab,
} from '../types';
import { evaluateUserProgress } from '../services/progressService';
import {
  computeVaultInsights,
  downloadKeepsakeMemoryBook,
} from '../services/vaultInsightsService';
import { FEATURE_THEMES } from '../utils/featureThemes';
import { playTapSound, playSuccessChime } from '../utils/audio';
import { speakText } from '../utils/speech';

interface MyProgressViewProps {
  belongings: Belonging[];
  memories: Memory[];
  reminders: DailyReminder[];
  people: FamiliarPerson[];
  onNavigateTab: (tab: NavTab) => void;
  onOpenSmartFinder?: () => void;
  onOpenVoiceAssistant?: () => void;
}

type BadgeFilter = 'all' | 'unlocked' | 'locked' | 'memory' | 'activity' | 'feature';

function useAnimatedCounter(target: number, durationMs = 500): number {
  const [displayValue, setDisplayValue] = useState(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.body.classList.contains('findly-reduced-motion'));

    if (prefersReduced) {
      setDisplayValue(target);
      return;
    }

    let rafId = 0;
    const startVal = displayValue;
    const diff = target - startVal;
    if (diff === 0) return;

    const startTime = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startVal + diff * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, durationMs]);

  return displayValue;
}

function renderBadgeIcon(iconKey: AchievementBadge['iconKey'], className: string) {
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'package':
      return <Package className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'mic':
      return <Mic className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'bell':
      return <Bell className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'sliders':
      return <Sliders className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'bookmark':
      return <Bookmark className={className} />;
    case 'globe':
      return <Globe className={className} />;
  }
}

function getTierStyles(tier: BadgeMetalTier, unlocked: boolean): {
  card: string;
  emblem: string;
  tierLabel: string;
} {
  if (!unlocked) {
    return {
      card: 'bg-white/65 dark:bg-slate-900/65 border-slate-200/80 dark:border-slate-700/70 opacity-85',
      emblem:
        'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700',
      tierLabel: 'Locked',
    };
  }

  switch (tier) {
    case 'gold':
      return {
        card: 'bg-gradient-to-br from-amber-50/95 via-white to-yellow-50/80 dark:from-amber-950/55 dark:via-slate-900 dark:to-yellow-950/40 border-amber-300/90 dark:border-amber-600/60 shadow-md',
        emblem:
          'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-amber-950 border-amber-200 shadow-[0_6px_18px_rgba(245,158,11,0.38)] findly-badge-shine',
        tierLabel: 'Gold Metallic',
      };
    case 'platinum':
      return {
        card: 'bg-gradient-to-br from-indigo-50/95 via-white to-slate-100/90 dark:from-indigo-950/55 dark:via-slate-900 dark:to-slate-800 border-indigo-300/85 dark:border-indigo-600/60 shadow-md',
        emblem:
          'bg-gradient-to-br from-slate-200 via-indigo-200 to-slate-400 text-indigo-950 border-white shadow-[0_6px_18px_rgba(99,102,241,0.34)] findly-badge-shine',
        tierLabel: 'Platinum',
      };
    case 'holographic':
      return {
        card: 'bg-gradient-to-br from-sky-50/95 via-white to-violet-50/90 dark:from-sky-950/60 dark:via-slate-900 dark:to-violet-950/55 border-sky-300/90 dark:border-sky-500/60 shadow-lg',
        emblem:
          'bg-gradient-to-br from-[#83CFFF] via-[#DCE5F2] to-[#B9B5FF] text-[#172439] border-white shadow-[0_8px_22px_rgba(131,207,255,0.48)] findly-badge-shine',
        tierLabel: 'Holographic Chrome',
      };
    case 'feature':
      return {
        card: 'bg-gradient-to-br from-white/95 via-sky-50/65 to-indigo-50/45 dark:from-slate-900 dark:via-slate-800/85 dark:to-slate-900 border-sky-200/85 dark:border-sky-700/60 shadow-sm',
        emblem:
          'bg-gradient-to-br from-[#293B59] to-[#647DAB] text-white border-sky-200/60 shadow-md findly-badge-shine',
        tierLabel: 'Feature Mastery',
      };
    case 'silver':
    default:
      return {
        card: 'bg-gradient-to-br from-[#FAFCFF] via-[#F2F6FC] to-[#DCE5F2]/70 dark:from-slate-900 dark:via-slate-800/90 dark:to-slate-900 border-[#AABBD1]/80 dark:border-slate-600 shadow-sm',
        emblem:
          'bg-gradient-to-br from-[#FAFCFF] via-[#DCE5F2] to-[#8999AE] text-[#172439] border-white shadow-md findly-badge-shine',
        tierLabel: 'Liquid Silver',
      };
  }
}

export const MyProgressView: React.FC<MyProgressViewProps> = ({
  belongings,
  memories,
  reminders,
  people,
  onNavigateTab,
  onOpenSmartFinder,
  onOpenVoiceAssistant,
}) => {
  const [filter, setFilter] = useState<BadgeFilter>('all');
  const [selectedBadge, setSelectedBadge] = useState<AchievementBadge | null>(null);
  const [showAllHistory, setShowAllHistory] = useState(false);

  const progressTheme = FEATURE_THEMES.progress;
  const insightsTheme = FEATURE_THEMES.insights;

  const summary = useMemo(
    () =>
      evaluateUserProgress({
        belongings,
        memories,
        reminders,
        people,
      }),
    [belongings, memories, reminders, people]
  );

  const vaultInsights = useMemo(
    () => computeVaultInsights(belongings, memories),
    [belongings, memories]
  );

  const animMemories = useAnimatedCounter(summary.metrics.memoriesCount);
  const animItems = useAnimatedCounter(summary.metrics.belongingsCount);
  const animRemindersCreated = useAnimatedCounter(summary.metrics.remindersCreatedCount);
  const animRemindersDone = useAnimatedCounter(summary.metrics.remindersCompletedCount);
  const animDaysActive = useAnimatedCounter(summary.metrics.daysActiveCount);
  const animBadgesUnlocked = useAnimatedCounter(summary.unlockedCount);

  const filteredBadges = useMemo(() => {
    return summary.badges.filter((badge) => {
      if (filter === 'unlocked') return badge.unlocked;
      if (filter === 'locked') return !badge.unlocked;
      if (filter === 'memory' || filter === 'activity' || filter === 'feature') {
        return badge.category === filter;
      }
      return true;
    });
  }, [summary.badges, filter]);

  const recentUnlocked = useMemo(() => {
    return summary.badges
      .filter((b) => b.unlocked && b.unlockedAt)
      .sort(
        (a, b) =>
          new Date(b.unlockedAt || 0).getTime() - new Date(a.unlockedAt || 0).getTime()
      )
      .slice(0, 3);
  }, [summary.badges]);

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (summary.levelInfo.progressPercent / 100) * ringCircumference;

  const visibleHistory = showAllHistory
    ? summary.state.history
    : summary.state.history.slice(0, 6);

  return (
    <div className="space-y-6 pb-28 findly-page-enter">
      {/* 1. HERO JOURNEY HEADER & LEVEL RING */}
      <section className={`rounded-3xl border p-6 sm:p-8 shadow-xl ${progressTheme.cardClass}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Level Progress Ring */}
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-indigo-200/70 dark:text-slate-700"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#findlyProgressGradient)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
                <defs>
                  <linearGradient id="findlyProgressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#4F46E5" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-bold text-[#647DAB] dark:text-slate-400">
                  Level {summary.levelInfo.levelNumber}
                </span>
                <span className="text-lg font-black text-[#172439] dark:text-white tabular-nums">
                  {animBadgesUnlocked}/{summary.totalBadges}
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <Award className="w-4 h-4" />
                <span>Your Findly Journey</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#293B59] dark:text-sky-300 font-black">
                  FINDLY — EVERYTHING, FREE.
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-[#172439] dark:text-white tracking-tight mt-1">
                {summary.levelInfo.title}
              </h1>

              <p className="text-xs sm:text-sm text-[#475D7D] dark:text-slate-300 mt-1 font-medium">
                {summary.levelInfo.nextLevelTitle && summary.levelInfo.nextLevelBadges
                  ? `${
                      summary.levelInfo.nextLevelBadges - summary.unlockedCount
                    } more badge${
                      summary.levelInfo.nextLevelBadges - summary.unlockedCount === 1 ? '' : 's'
                    } to reach ${summary.levelInfo.nextLevelTitle}`
                  : 'Highest Findly milestone level reached'}
              </p>

              <p className="text-[11px] text-[#647DAB] dark:text-slate-400 mt-1.5">
                First active day recorded {new Date(summary.state.firstUseAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center">
            <button
              type="button"
              onClick={() => {
                playTapSound();
                speakText(
                  `Your Findly Journey. Current level: ${summary.levelInfo.title}. You have ${summary.metrics.memoriesCount} memories saved, ${summary.metrics.belongingsCount} tracked belongings, ${summary.metrics.remindersCreatedCount} reminders, ${summary.metrics.daysActiveCount} active days, and ${summary.unlockedCount} of ${summary.totalBadges} badges unlocked.`
                );
              }}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-white/90 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border border-indigo-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-300" />
              <span>Read Summary</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSuccessChime();
                downloadKeepsakeMemoryBook(belongings, memories);
              }}
              className={`findly-ripple min-h-[44px] px-4 py-2 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${insightsTheme.buttonClass}`}
            >
              <Download className="w-4 h-4 text-sky-300" />
              <span>Export Keepsake Book</span>
            </button>
          </div>
        </div>

        {/* VERIFIED REAL STATS GRID */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6">
          <button
            type="button"
            onClick={() => onNavigateTab('memories')}
            className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-white dark:border-slate-700 text-left cursor-pointer hover:shadow-md transition"
          >
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">
              Memories Saved
            </p>
            <p className="text-2xl font-black text-[#172439] dark:text-white tabular-nums mt-0.5">
              {animMemories}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('items')}
            className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-white dark:border-slate-700 text-left cursor-pointer hover:shadow-md transition"
          >
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">
              Tracked Items
            </p>
            <p className="text-2xl font-black text-[#172439] dark:text-white tabular-nums mt-0.5">
              {animItems}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('myday')}
            className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-white dark:border-slate-700 text-left cursor-pointer hover:shadow-md transition"
          >
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">
              Reminders Created
            </p>
            <p className="text-2xl font-black text-[#172439] dark:text-white tabular-nums mt-0.5">
              {animRemindersCreated}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('myday')}
            className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-white dark:border-slate-700 text-left cursor-pointer hover:shadow-md transition"
          >
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">
              Reminders Done
            </p>
            <p className="text-2xl font-black text-[#172439] dark:text-white tabular-nums mt-0.5">
              {animRemindersDone}
            </p>
          </button>

          <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-white dark:border-slate-700 text-left">
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">Days Active</p>
            <p className="text-2xl font-black text-[#172439] dark:text-white tabular-nums mt-0.5">
              {animDaysActive}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-700/50 text-left">
            <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
              Badges Earned
            </p>
            <p className="text-2xl font-black text-amber-950 dark:text-amber-100 tabular-nums mt-0.5">
              {animBadgesUnlocked}
            </p>
          </div>
        </div>
      </section>

      {/* 2. NEXT MILESTONE + RECENTLY UNLOCKED */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Progress towards next milestone */}
        <div className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 sm:p-6 shadow-md flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-black text-[#172439] dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />
                <span>Next Milestone</span>
              </h2>
              {summary.nextMilestoneBadge && (
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {summary.nextMilestoneBadge.currentProgress} /{' '}
                  {summary.nextMilestoneBadge.targetProgress}{' '}
                  {summary.nextMilestoneBadge.progressUnit}
                </span>
              )}
            </div>

            {summary.nextMilestoneBadge ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-700/60 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
                    {renderBadgeIcon(summary.nextMilestoneBadge.iconKey, 'w-6 h-6')}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-[#172439] dark:text-white">
                      {summary.nextMilestoneBadge.title}
                    </h3>
                    <p className="text-xs text-[#475D7D] dark:text-slate-300">
                      {summary.nextMilestoneBadge.unlockCondition}
                    </p>
                  </div>
                </div>

                <div className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-amber-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (summary.nextMilestoneBadge.currentProgress /
                            Math.max(1, summary.nextMilestoneBadge.targetProgress)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#475D7D] dark:text-slate-300 mt-3">
                Every available milestone badge is unlocked! Keep enjoying Findly at your own pace.
              </p>
            )}
          </div>

          {/* Contextual gentle shortcut (never coercive) */}
          {summary.nextMilestoneBadge && (
            <div className="flex flex-wrap gap-2 pt-1">
              {summary.nextMilestoneBadge.id === 'voice_explorer' && onOpenVoiceAssistant && (
                <button
                  type="button"
                  onClick={onOpenVoiceAssistant}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer"
                >
                  Open Voice Assistant
                </button>
              )}
              {summary.nextMilestoneBadge.id === 'smart_searcher' && onOpenSmartFinder && (
                <button
                  type="button"
                  onClick={onOpenSmartFinder}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Open Smart Finder
                </button>
              )}
              {summary.nextMilestoneBadge.id === 'feedback_hero' && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('feedback')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  Share Feedback
                </button>
              )}
            </div>
          )}
        </div>

        {/* Recent achievements */}
        <div className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 sm:p-6 shadow-md space-y-3">
          <h2 className="text-base sm:text-lg font-black text-[#172439] dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <span>Recent Achievements</span>
          </h2>

          {recentUnlocked.length === 0 ? (
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              Start saving memories, exploring features, and organising your day to unlock metallic badges.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentUnlocked.map((badge) => {
                const styles = getTierStyles(badge.metalTier, true);
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setSelectedBadge(badge);
                    }}
                    className="w-full p-3 rounded-2xl bg-white/85 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 flex items-center gap-3 text-left cursor-pointer hover:shadow-sm transition"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${styles.emblem}`}
                    >
                      {renderBadgeIcon(badge.iconKey, 'w-5 h-5')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-[#172439] dark:text-white truncate">
                        {badge.title}
                      </p>
                      <p className="text-[11px] text-[#647DAB] dark:text-slate-400">
                        {styles.tierLabel} · Unlocked{' '}
                        {badge.unlockedAt ? new Date(badge.unlockedAt).toLocaleDateString() : ''}
                      </p>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. FINDLY — EVERYTHING, FREE. INSIGHTS & KEEPSAKE EXPORT (100% UNLOCKED FOR ALL) */}
      <section className={`rounded-3xl border p-5 sm:p-6 shadow-lg ${insightsTheme.cardClass}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-black text-[#293B59] dark:text-sky-300">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-300" />
              <span>FINDLY — EVERYTHING, FREE.</span>
              <span aria-hidden="true">·</span>
              <span>All Features Unlocked</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#172439] dark:text-white">
              Your Real Vault Pattern Digest &amp; Keepsake Book
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-300">
              {vaultInsights.spokenBriefing}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSuccessChime();
                downloadKeepsakeMemoryBook(belongings, memories);
              }}
              className={`findly-ripple min-h-[44px] px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${insightsTheme.buttonClass}`}
            >
              <Download className="w-4 h-4 text-sky-300" />
              <span>Download Keepsake Book</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-sky-200/70 dark:border-slate-700">
          <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-white dark:border-slate-700">
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">
              Most Common Spot
            </p>
            <p className="text-sm font-black text-[#172439] dark:text-white mt-0.5 truncate">
              {vaultInsights.topLocations[0]?.location || 'No spots recorded yet'}
            </p>
            <p className="text-[11px] text-[#475D7D] dark:text-slate-400 tabular-nums">
              {vaultInsights.topLocations[0]
                ? `${vaultInsights.topLocations[0].count} item(s) kept here`
                : 'Add locations to track patterns'}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-white dark:border-slate-700">
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">
              Top Item Category
            </p>
            <p className="text-sm font-black text-[#172439] dark:text-white mt-0.5 truncate">
              {vaultInsights.topCategory?.category || 'None yet'}
            </p>
            <p className="text-[11px] text-[#475D7D] dark:text-slate-400 tabular-nums">
              {vaultInsights.topCategory
                ? `${vaultInsights.topCategory.count} saved items`
                : 'Save belongings to see breakdown'}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-white dark:border-slate-700">
            <p className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">
              Signature Memory Mood
            </p>
            <p className="text-sm font-black text-[#172439] dark:text-white mt-0.5 truncate">
              {vaultInsights.topMood?.mood || 'Cherished'}
            </p>
            <p className="text-[11px] text-[#475D7D] dark:text-slate-400 tabular-nums">
              {vaultInsights.topMood
                ? `${vaultInsights.topMood.count} memories with this mood`
                : 'Tag memory moods to inspect'}
            </p>
          </div>
        </div>
      </section>

      {/* 4. ACHIEVEMENT & BADGE COLLECTION */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#172439] dark:text-white">
              Achievement &amp; Badge Collection
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-400 font-medium">
              Silver, gold, platinum, and holographic badges earned exclusively from verified activity
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/85 dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: `All (${summary.badges.length})` },
                { id: 'unlocked', label: `Unlocked (${summary.unlockedCount})` },
                { id: 'locked', label: `In Progress (${summary.totalBadges - summary.unlockedCount})` },
                { id: 'memory', label: 'Memories' },
                { id: 'activity', label: 'Activity' },
                { id: 'feature', label: 'Features' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playTapSound();
                  setFilter(tab.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                  filter === tab.id
                    ? progressTheme.buttonClass
                    : 'text-[#475D7D] dark:text-slate-300 hover:text-[#172439] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBadges.map((badge) => {
            const styles = getTierStyles(badge.metalTier, badge.unlocked);
            const pct = Math.min(
              100,
              Math.round((badge.currentProgress / Math.max(1, badge.targetProgress)) * 100)
            );
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => {
                  playTapSound();
                  setSelectedBadge(badge);
                }}
                className={`group rounded-3xl border p-5 text-left transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-4 ${styles.card}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${styles.emblem}`}
                  >
                    {renderBadgeIcon(badge.iconKey, 'w-7 h-7')}
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-bold text-[#647DAB] dark:text-slate-400">
                      {styles.tierLabel}
                    </span>
                    <div className="mt-1 flex items-center justify-end gap-1 text-[11px] font-bold">
                      {badge.unlocked ? (
                        <span className="text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Earned</span>
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Locked</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-black text-[#172439] dark:text-white">
                    {badge.title}
                  </h3>
                  <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-1 leading-relaxed">
                    {badge.description}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#647DAB] dark:text-slate-400 tabular-nums">
                    <span className="truncate pr-2">{badge.unlockCondition}</span>
                    <span className="shrink-0">
                      {badge.currentProgress}/{badge.targetProgress}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        badge.unlocked
                          ? 'bg-gradient-to-r from-emerald-500 to-sky-500'
                          : 'bg-gradient-to-r from-indigo-500 to-sky-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {badge.unlocked && badge.unlockedAt && (
                    <p className="text-[11px] text-[#647DAB] dark:text-slate-400 pt-0.5">
                      Unlocked on {new Date(badge.unlockedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. VERIFIED ACHIEVEMENT HISTORY TIMELINE */}
      <section className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-5 sm:p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#172439] dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />
              <span>Achievement &amp; Activity History</span>
            </h2>
            <p className="text-xs text-[#475D7D] dark:text-slate-400">
              Recorded milestones from your real actions in Findly
            </p>
          </div>
          {summary.state.history.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllHistory((v) => !v)}
              className="text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              {showAllHistory ? 'Show Fewer' : `View All (${summary.state.history.length})`}
            </button>
          )}
        </div>

        {visibleHistory.length === 0 ? (
          <p className="text-xs text-[#475D7D] dark:text-slate-300">
            Your milestones will appear here as you save memories and explore features.
          </p>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-slate-700/70">
            {visibleHistory.map((evt) => (
              <div key={evt.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#172439] dark:text-white truncate">
                    {evt.title}
                  </p>
                  <p className="text-xs text-[#475D7D] dark:text-slate-300 truncate">
                    {evt.detail}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#647DAB] dark:text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                  {new Date(evt.timestamp).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BADGE INSPECTION MODAL */}
      {selectedBadge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172439]/45 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl liquid-glass-elevated border border-white dark:border-slate-700 p-6 shadow-2xl space-y-4 findly-page-enter">
            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[#293B59] dark:text-slate-200 cursor-pointer"
              aria-label="Close badge details"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center shrink-0 ${
                  getTierStyles(selectedBadge.metalTier, selectedBadge.unlocked).emblem
                }`}
              >
                {renderBadgeIcon(selectedBadge.iconKey, 'w-8 h-8')}
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {getTierStyles(selectedBadge.metalTier, selectedBadge.unlocked).tierLabel}
                </p>
                <h3 className="text-xl font-black text-[#172439] dark:text-white">
                  {selectedBadge.title}
                </h3>
              </div>
            </div>

            <p className="text-sm text-[#475D7D] dark:text-slate-300 leading-relaxed">
              {selectedBadge.description}
            </p>

            <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-800/85 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
              <p className="font-bold text-[#172439] dark:text-white">
                Unlock Condition: {selectedBadge.unlockCondition}
              </p>
              <p className="text-[#647DAB] dark:text-slate-300 tabular-nums">
                Current Progress: {selectedBadge.currentProgress} / {selectedBadge.targetProgress}{' '}
                {selectedBadge.progressUnit}
              </p>
              {selectedBadge.unlocked && selectedBadge.unlockedAt ? (
                <p className="text-emerald-700 dark:text-emerald-300 font-bold">
                  Unlocked on {new Date(selectedBadge.unlockedAt).toLocaleString()}
                </p>
              ) : (
                <p className="text-[#647DAB] dark:text-slate-400">
                  Earned naturally through your real Findly activity — never unlocked artificially.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
