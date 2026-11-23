import {
  AchievementBadge,
  Belonging,
  DailyReminder,
  FamiliarPerson,
  Memory,
  ProgressActivityEvent,
  ProgressTrackingState,
} from '../types';
import { getLocalDateString } from './medicationStorage';
import { getMyFeedbackHistory } from './feedbackService';

const PROGRESS_STORAGE_KEY = 'findly_progress_state';

export interface AchievementLevelInfo {
  levelNumber: number;
  title: string;
  minBadges: number;
  nextLevelTitle?: string;
  nextLevelBadges?: number;
  progressPercent: number;
}

const LEVELS: { levelNumber: number; title: string; minBadges: number }[] = [
  { levelNumber: 1, title: 'Starter', minBadges: 0 },
  { levelNumber: 2, title: 'Explorer', minBadges: 3 },
  { levelNumber: 3, title: 'Organiser', minBadges: 6 },
  { levelNumber: 4, title: 'Curator', minBadges: 10 },
  { levelNumber: 5, title: 'Memory Architect', minBadges: 14 },
  { levelNumber: 6, title: 'Findly Legend', minBadges: 17 },
];

export function getProgressState(): ProgressTrackingState {
  const today = getLocalDateString();
  const nowIso = new Date().toISOString();

  if (typeof window === 'undefined') {
    return {
      firstUseAt: nowIso,
      activeDays: [today],
      voiceSuccessCount: 0,
      smartFinderSuccessCount: 0,
      userRemindersCreatedCount: 0,
      userPersonalisationCount: 0,
      languageSwitchCount: 0,
      unlockedBadges: {},
      history: [],
    };
  }

  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      const initial: ProgressTrackingState = {
        firstUseAt: nowIso,
        activeDays: [today],
        voiceSuccessCount: 0,
        smartFinderSuccessCount: 0,
        userRemindersCreatedCount: 0,
        userPersonalisationCount: 0,
        languageSwitchCount: 0,
        unlockedBadges: {},
        history: [
          {
            id: `evt-first-${Date.now()}`,
            type: 'first_use',
            title: 'Started Findly Journey',
            detail: 'Recorded first active day in Findly.',
            timestamp: nowIso,
          },
        ],
      };
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<ProgressTrackingState>;
    const activeDays = Array.isArray(parsed.activeDays)
      ? Array.from(new Set(parsed.activeDays.filter((d) => typeof d === 'string')))
      : [today];

    return {
      firstUseAt: typeof parsed.firstUseAt === 'string' && parsed.firstUseAt ? parsed.firstUseAt : nowIso,
      activeDays: activeDays.length > 0 ? activeDays : [today],
      voiceSuccessCount: Number(parsed.voiceSuccessCount) || 0,
      smartFinderSuccessCount: Number(parsed.smartFinderSuccessCount) || 0,
      userRemindersCreatedCount: Number(parsed.userRemindersCreatedCount) || 0,
      userPersonalisationCount: Number(parsed.userPersonalisationCount) || 0,
      languageSwitchCount: Number(parsed.languageSwitchCount) || 0,
      unlockedBadges:
        parsed.unlockedBadges && typeof parsed.unlockedBadges === 'object'
          ? parsed.unlockedBadges
          : {},
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return {
      firstUseAt: nowIso,
      activeDays: [today],
      voiceSuccessCount: 0,
      smartFinderSuccessCount: 0,
      userRemindersCreatedCount: 0,
      userPersonalisationCount: 0,
      languageSwitchCount: 0,
      unlockedBadges: {},
      history: [],
    };
  }
}

function saveProgressState(state: ProgressTrackingState): ProgressTrackingState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write quota errors
    }
    queueMicrotask(() => {
      window.dispatchEvent(new CustomEvent('findly-progress-updated', { detail: state }));
    });
  }
  return state;
}

function appendHistoryEvent(
  history: ProgressActivityEvent[],
  event: Omit<ProgressActivityEvent, 'id' | 'timestamp'>
): ProgressActivityEvent[] {
  const entry: ProgressActivityEvent = {
    ...event,
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  return [entry, ...history].slice(0, 60);
}

/**
 * Records today's local YYYY-MM-DD date as active without backdating or fabricating days.
 */
export function recordDailyActivity(): ProgressTrackingState {
  const state = getProgressState();
  const today = getLocalDateString();
  if (!state.activeDays.includes(today)) {
    const next: ProgressTrackingState = {
      ...state,
      activeDays: [...state.activeDays, today],
    };
    return saveProgressState(next);
  }
  return state;
}

/**
 * Called only after Voice Assistant successfully parses/handles a command or saves a location.
 */
export function recordVoiceSuccess(detail: string): ProgressTrackingState {
  const state = recordDailyActivity();
  const next: ProgressTrackingState = {
    ...state,
    voiceSuccessCount: state.voiceSuccessCount + 1,
    history: appendHistoryEvent(state.history, {
      type: 'voice_success',
      title: 'Voice Assistant Action Completed',
      detail,
    }),
  };
  return saveProgressState(next);
}

/**
 * Called only after Smart Finder locates or confirms an item spot.
 */
export function recordSmartFinderSuccess(itemName: string): ProgressTrackingState {
  const state = recordDailyActivity();
  const next: ProgressTrackingState = {
    ...state,
    smartFinderSuccessCount: state.smartFinderSuccessCount + 1,
    history: appendHistoryEvent(state.history, {
      type: 'finder_success',
      title: 'Item Located via Smart Finder',
      detail: `Confirmed location for ${itemName}.`,
    }),
  };
  return saveProgressState(next);
}

/**
 * Called only when a new daily reminder is actually created and saved.
 */
export function recordReminderCreated(title: string): ProgressTrackingState {
  const state = recordDailyActivity();
  const next: ProgressTrackingState = {
    ...state,
    userRemindersCreatedCount: state.userRemindersCreatedCount + 1,
    history: appendHistoryEvent(state.history, {
      type: 'reminder_created',
      title: 'Daily Reminder Created',
      detail: title,
    }),
  };
  return saveProgressState(next);
}

/**
 * Called only when user changes theme, accessibility, or dashboard layout preferences.
 */
export function recordPersonalisationUpdate(detail: string): ProgressTrackingState {
  const state = recordDailyActivity();
  const next: ProgressTrackingState = {
    ...state,
    userPersonalisationCount: state.userPersonalisationCount + 1,
    history: appendHistoryEvent(state.history, {
      type: 'personalisation_saved',
      title: 'Personalised Findly',
      detail,
    }),
  };
  return saveProgressState(next);
}

/**
 * Called only when user selects a different interface language.
 */
export function recordLanguageSwitch(languageName: string): ProgressTrackingState {
  const state = recordDailyActivity();
  const next: ProgressTrackingState = {
    ...state,
    languageSwitchCount: state.languageSwitchCount + 1,
    history: appendHistoryEvent(state.history, {
      type: 'language_switched',
      title: 'Language Customised',
      detail: `Switched Findly interface to ${languageName}.`,
    }),
  };
  return saveProgressState(next);
}

function addCalendarYears(isoTimestamp: string, years: number): Date {
  const base = new Date(isoTimestamp);
  const target = new Date(base.getTime());
  target.setFullYear(target.getFullYear() + years);
  return target;
}

function getElapsedDaysSince(isoTimestamp: string): number {
  const start = new Date(isoTimestamp).getTime();
  if (Number.isNaN(start)) return 0;
  return Math.max(0, Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24)));
}

export function getLevelForBadgeCount(unlockedCount: number): AchievementLevelInfo {
  let current = LEVELS[0];
  let nextLevel: (typeof LEVELS)[number] | undefined;

  for (let i = 0; i < LEVELS.length; i++) {
    if (unlockedCount >= LEVELS[i].minBadges) {
      current = LEVELS[i];
      nextLevel = LEVELS[i + 1];
    }
  }

  if (!nextLevel) {
    return {
      levelNumber: current.levelNumber,
      title: current.title,
      minBadges: current.minBadges,
      progressPercent: 100,
    };
  }

  const span = nextLevel.minBadges - current.minBadges;
  const gained = unlockedCount - current.minBadges;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    levelNumber: current.levelNumber,
    title: current.title,
    minBadges: current.minBadges,
    nextLevelTitle: nextLevel.title,
    nextLevelBadges: nextLevel.minBadges,
    progressPercent,
  };
}

export interface ProgressEvaluationInput {
  belongings: Belonging[];
  memories: Memory[];
  reminders: DailyReminder[];
  people: FamiliarPerson[];
}

export interface ProgressSummary {
  state: ProgressTrackingState;
  badges: AchievementBadge[];
  newlyUnlocked: AchievementBadge[];
  unlockedCount: number;
  totalBadges: number;
  levelInfo: AchievementLevelInfo;
  nextMilestoneBadge: AchievementBadge | null;
  metrics: {
    memoriesCount: number;
    belongingsCount: number;
    totalOrganisedCount: number;
    remindersCreatedCount: number;
    remindersCompletedCount: number;
    daysActiveCount: number;
    elapsedDaysSinceFirstUse: number;
    feedbackSubmittedCount: number;
    favoriteMemoriesCount: number;
  };
}

/**
 * Evaluates all badges purely from verified real stored data & verified action counts.
 * Never fabricates history, never rewards medication adherence, and never punishes inactivity.
 */
export function evaluateUserProgress(input: ProgressEvaluationInput): ProgressSummary {
  const state = recordDailyActivity();
  const now = new Date();
  const nowIso = now.toISOString();

  const memoriesCount = input.memories.length;
  const belongingsCount = input.belongings.length;
  const totalOrganisedCount = memoriesCount + belongingsCount;
  const remindersCreatedCount = input.reminders.length;
  const remindersCompletedCount = input.reminders.filter((r) => r.completed).length;
  const daysActiveCount = state.activeDays.length;
  const elapsedDaysSinceFirstUse = getElapsedDaysSince(state.firstUseAt);
  const feedbackSubmittedCount = getMyFeedbackHistory().length;
  const favoriteMemoriesCount = input.memories.filter((m) => m.isFavorite).length;

  const oneYearTarget = addCalendarYears(state.firstUseAt, 1);
  const threeYearTarget = addCalendarYears(state.firstUseAt, 3);
  const reachedOneYear = now >= oneYearTarget;
  const reachedThreeYears = now >= threeYearTarget;

  const seedReminderIds = new Set(['rem-1', 'rem-2', 'rem-3', 'rem-4', 'rem-5']);
  const userCreatedReminders = input.reminders.filter(
    (r) => r.enteredBy === 'user' && !seedReminderIds.has(r.id)
  );
  const userAddedReminder =
    state.userRemindersCreatedCount > 0 || userCreatedReminders.length > 0;
  const reminderProgressCount = Math.max(
    state.userRemindersCreatedCount,
    userCreatedReminders.length
  );

  interface RawBadgeDef {
    id: string;
    title: string;
    description: string;
    unlockCondition: string;
    category: AchievementBadge['category'];
    metalTier: AchievementBadge['metalTier'];
    accentColor: string;
    iconKey: AchievementBadge['iconKey'];
    currentProgress: number;
    targetProgress: number;
    progressUnit: string;
    conditionMet: boolean;
  }

  const definitions: RawBadgeDef[] = [
    // Memory achievements
    {
      id: 'first_memory',
      title: 'First Memory',
      description: 'Saved your very first belonging or cherished memory in Findly.',
      unlockCondition: 'Save 1 item or memory',
      category: 'memory',
      metalTier: 'silver',
      accentColor: '#647DAB',
      iconKey: 'sparkles',
      currentProgress: Math.min(totalOrganisedCount, 1),
      targetProgress: 1,
      progressUnit: 'saved',
      conditionMet: totalOrganisedCount >= 1,
    },
    {
      id: 'getting_started',
      title: 'Getting Started',
      description: 'Built momentum by saving 5 everyday items and photo memories.',
      unlockCondition: 'Save 5 items or memories',
      category: 'memory',
      metalTier: 'silver',
      accentColor: '#647DAB',
      iconKey: 'package',
      currentProgress: Math.min(totalOrganisedCount, 5),
      targetProgress: 5,
      progressUnit: 'saved',
      conditionMet: totalOrganisedCount >= 5,
    },
    {
      id: 'elite_organiser',
      title: 'Elite Organiser',
      description: 'Organised 10 items and memories with clear spots and stories.',
      unlockCondition: 'Save 10 items or memories',
      category: 'memory',
      metalTier: 'gold',
      accentColor: '#D97706',
      iconKey: 'award',
      currentProgress: Math.min(totalOrganisedCount, 10),
      targetProgress: 10,
      progressUnit: 'saved',
      conditionMet: totalOrganisedCount >= 10,
    },
    {
      id: 'memory_master',
      title: 'Memory Master',
      description: 'Created a rich personal archive of 50 saved items and memories.',
      unlockCondition: 'Save 50 items or memories',
      category: 'memory',
      metalTier: 'platinum',
      accentColor: '#4F46E5',
      iconKey: 'crown',
      currentProgress: Math.min(totalOrganisedCount, 50),
      targetProgress: 50,
      progressUnit: 'saved',
      conditionMet: totalOrganisedCount >= 50,
    },
    {
      id: 'ultimate_collector',
      title: 'Ultimate Collector',
      description: 'Preserved an extraordinary vault of 100 items and photo memories.',
      unlockCondition: 'Save 100 items or memories',
      category: 'memory',
      metalTier: 'holographic',
      accentColor: '#0EA5E9',
      iconKey: 'gem',
      currentProgress: Math.min(totalOrganisedCount, 100),
      targetProgress: 100,
      progressUnit: 'saved',
      conditionMet: totalOrganisedCount >= 100,
    },

    // Activity achievements
    {
      id: 'first_steps',
      title: 'First Steps',
      description: 'Opened and explored Findly on your very first active day.',
      unlockCondition: 'Use Findly for 1 active day',
      category: 'activity',
      metalTier: 'silver',
      accentColor: '#647DAB',
      iconKey: 'sun',
      currentProgress: Math.min(daysActiveCount, 1),
      targetProgress: 1,
      progressUnit: 'day active',
      conditionMet: daysActiveCount >= 1,
    },
    {
      id: 'consistent_user',
      title: 'Consistent User',
      description: 'Returned to Findly across 7 distinct days at your own pace.',
      unlockCondition: 'Be active on 7 different days',
      category: 'activity',
      metalTier: 'feature',
      accentColor: '#0EA5E9',
      iconKey: 'calendar',
      currentProgress: Math.min(daysActiveCount, 7),
      targetProgress: 7,
      progressUnit: 'days active',
      conditionMet: daysActiveCount >= 7,
    },
    {
      id: 'monthly_organiser',
      title: 'Monthly Organiser',
      description: 'Built lasting familiarity with 30 distinct active days in Findly.',
      unlockCondition: 'Be active on 30 different days',
      category: 'activity',
      metalTier: 'gold',
      accentColor: '#D97706',
      iconKey: 'compass',
      currentProgress: Math.min(daysActiveCount, 30),
      targetProgress: 30,
      progressUnit: 'days active',
      conditionMet: daysActiveCount >= 30,
    },
    {
      id: 'veteran',
      title: 'Veteran',
      description: 'One full calendar year since your recorded first day with Findly.',
      unlockCondition: 'Reach 1 real year since first use',
      category: 'activity',
      metalTier: 'platinum',
      accentColor: '#4F46E5',
      iconKey: 'shield',
      currentProgress: reachedOneYear ? 365 : Math.min(elapsedDaysSinceFirstUse, 364),
      targetProgress: 365,
      progressUnit: 'days elapsed',
      conditionMet: reachedOneYear,
    },
    {
      id: 'three_year_legend',
      title: 'Three-Year Legend',
      description: 'Three real calendar years since your first Findly journey began.',
      unlockCondition: 'Reach 3 real years since first use',
      category: 'activity',
      metalTier: 'holographic',
      accentColor: '#0EA5E9',
      iconKey: 'star',
      currentProgress: reachedThreeYears ? 1095 : Math.min(elapsedDaysSinceFirstUse, 1094),
      targetProgress: 1095,
      progressUnit: 'days elapsed',
      conditionMet: reachedThreeYears,
    },

    // Feature achievements
    {
      id: 'voice_explorer',
      title: 'Voice Explorer',
      description: 'Successfully used Findly Voice Assistant to navigate or record a spot.',
      unlockCondition: 'Complete 1 voice assistant action',
      category: 'feature',
      metalTier: 'feature',
      accentColor: '#7C3AED',
      iconKey: 'mic',
      currentProgress: Math.min(state.voiceSuccessCount, 1),
      targetProgress: 1,
      progressUnit: 'voice action',
      conditionMet: state.voiceSuccessCount >= 1,
    },
    {
      id: 'smart_searcher',
      title: 'Smart Searcher',
      description: 'Confirmed and found an item location using Smart Finder.',
      unlockCondition: 'Successfully find or confirm an item in Smart Finder',
      category: 'feature',
      metalTier: 'feature',
      accentColor: '#0EA5E9',
      iconKey: 'search',
      currentProgress: Math.min(state.smartFinderSuccessCount, 1),
      targetProgress: 1,
      progressUnit: 'item located',
      conditionMet: state.smartFinderSuccessCount >= 1,
    },
    {
      id: 'reminder_creator',
      title: 'Reminder Creator',
      description: 'Added a helpful daily routine reminder to organise your day.',
      unlockCondition: 'Create your first daily reminder',
      category: 'feature',
      metalTier: 'feature',
      accentColor: '#D97706',
      iconKey: 'bell',
      currentProgress: Math.min(reminderProgressCount, 1),
      targetProgress: 1,
      progressUnit: 'reminder',
      conditionMet: userAddedReminder,
    },
    {
      id: 'feedback_hero',
      title: 'Feedback Hero',
      description: 'Shared real feedback or an idea to help make Findly even better.',
      unlockCondition: 'Submit feedback in Help Us Improve Findly',
      category: 'feature',
      metalTier: 'feature',
      accentColor: '#F43F5E',
      iconKey: 'heart',
      currentProgress: Math.min(feedbackSubmittedCount, 1),
      targetProgress: 1,
      progressUnit: 'feedback',
      conditionMet: feedbackSubmittedCount >= 1,
    },
    {
      id: 'personalisation_pro',
      title: 'Personalisation Pro',
      description: 'Tailored Findly themes, accessibility, or dashboard pins to suit you.',
      unlockCondition: 'Customise theme, studio, or pinned cards',
      category: 'feature',
      metalTier: 'feature',
      accentColor: '#475569',
      iconKey: 'sliders',
      currentProgress: Math.min(state.userPersonalisationCount, 1),
      targetProgress: 1,
      progressUnit: 'customisation',
      conditionMet: state.userPersonalisationCount >= 1,
    },
    {
      id: 'memory_storyteller',
      title: 'Memory Storyteller',
      description: 'Marked 3 cherished photo memories as favourites in your album.',
      unlockCondition: 'Favourite 3 memories',
      category: 'memory',
      metalTier: 'gold',
      accentColor: '#7C3AED',
      iconKey: 'bookmark',
      currentProgress: Math.min(favoriteMemoriesCount, 3),
      targetProgress: 3,
      progressUnit: 'favourites',
      conditionMet: favoriteMemoriesCount >= 3,
    },
    {
      id: 'care_circle_builder',
      title: 'Care Circle Connector',
      description: 'Maintained trusted family & support contacts ready for one-tap help.',
      unlockCondition: 'Keep at least 4 contacts in Familiar People',
      category: 'feature',
      metalTier: 'feature',
      accentColor: '#0D9488',
      iconKey: 'users',
      currentProgress: Math.min(input.people.length, 4),
      targetProgress: 4,
      progressUnit: 'contacts',
      conditionMet: input.people.length >= 4,
    },
    {
      id: 'polyglot_explorer',
      title: 'Multilingual Explorer',
      description: 'Tried Findly in another language using the built-in language switcher.',
      unlockCondition: 'Switch Findly interface language once',
      category: 'feature',
      metalTier: 'silver',
      accentColor: '#0EA5E9',
      iconKey: 'globe',
      currentProgress: Math.min(state.languageSwitchCount, 1),
      targetProgress: 1,
      progressUnit: 'switch',
      conditionMet: state.languageSwitchCount >= 1,
    },
  ];

  let nextState = state;
  const newlyUnlocked: AchievementBadge[] = [];
  const nextUnlockedMap = { ...state.unlockedBadges };
  let nextHistory = [...state.history];
  let didUpdateState = false;

  const badges: AchievementBadge[] = definitions.map((def) => {
    const previouslyUnlockedAt = nextUnlockedMap[def.id];
    const isUnlocked = Boolean(previouslyUnlockedAt) || def.conditionMet;
    let unlockedAt = previouslyUnlockedAt;

    if (def.conditionMet && !previouslyUnlockedAt) {
      unlockedAt = nowIso;
      nextUnlockedMap[def.id] = nowIso;
      nextHistory = appendHistoryEvent(nextHistory, {
        type: 'badge_unlocked',
        title: `Unlocked Badge: ${def.title}`,
        detail: def.unlockCondition,
      });
      didUpdateState = true;
    }

    const badge: AchievementBadge = {
      id: def.id,
      title: def.title,
      description: def.description,
      unlockCondition: def.unlockCondition,
      category: def.category,
      metalTier: def.metalTier,
      accentColor: def.accentColor,
      iconKey: def.iconKey,
      unlocked: isUnlocked,
      unlockedAt,
      currentProgress: isUnlocked ? def.targetProgress : def.currentProgress,
      targetProgress: def.targetProgress,
      progressUnit: def.progressUnit,
    };

    if (def.conditionMet && !previouslyUnlockedAt) {
      newlyUnlocked.push(badge);
    }

    return badge;
  });

  if (didUpdateState) {
    nextState = saveProgressState({
      ...state,
      unlockedBadges: nextUnlockedMap,
      history: nextHistory,
    });
  }

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const levelInfo = getLevelForBadgeCount(unlockedCount);

  // Pick closest upcoming locked badge by completion ratio
  const lockedBadges = badges.filter((b) => !b.unlocked);
  lockedBadges.sort((a, b) => {
    const ratioA = a.targetProgress > 0 ? a.currentProgress / a.targetProgress : 0;
    const ratioB = b.targetProgress > 0 ? b.currentProgress / b.targetProgress : 0;
    return ratioB - ratioA;
  });
  const nextMilestoneBadge = lockedBadges[0] || null;

  return {
    state: nextState,
    badges,
    newlyUnlocked,
    unlockedCount,
    totalBadges: badges.length,
    levelInfo,
    nextMilestoneBadge,
    metrics: {
      memoriesCount,
      belongingsCount,
      totalOrganisedCount,
      remindersCreatedCount,
      remindersCompletedCount,
      daysActiveCount,
      elapsedDaysSinceFirstUse,
      feedbackSubmittedCount,
      favoriteMemoriesCount,
    },
  };
}
