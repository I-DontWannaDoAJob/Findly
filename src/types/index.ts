export type BelongingCategory = 
  | 'Essentials'
  | 'Tech & Gadgets'
  | 'Accessories'
  | 'Work & School'
  | 'Documents'
  | 'Personal';

export interface LocationHistoryEntry {
  location: string;
  timestamp: string; // ISO date
  note?: string;
  enteredBy?: 'user' | 'caregiver';
}

export interface Belonging {
  id: string;
  name: string;
  photoUrl: string;
  description: string;
  lastKnownLocation: string;
  locationHistory?: LocationHistoryEntry[];
  category: BelongingCategory;
  dateAdded: string; // ISO date
  lastUpdated: string; // ISO date
  status: 'safe' | 'looking';
  tags: string[];
  enteredBy?: 'user' | 'caregiver';
}

export type MemoryMood = 'Joyful' | 'Peaceful' | 'Nostalgic' | 'Inspiring' | 'Cozy' | 'Excited';

export interface Memory {
  id: string;
  title: string;
  description: string;
  photoUrl: string;
  date: string; // ISO date or YYYY-MM-DD
  locationName?: string;
  lastKnownLocation?: string;
  locationNotes?: string;
  locationHistory?: LocationHistoryEntry[];
  mood?: MemoryMood;
  category?: string;
  tags: string[];
  isFavorite: boolean;
  important?: boolean;
  lastAccessedAt?: string;
  createdAt: string;
  enteredBy?: 'user' | 'caregiver';
}

export interface FamiliarPerson {
  id: string;
  name: string;
  relationship: string; // e.g. "Grandson", "Daughter", "Doctor", "Sister"
  description: string; // e.g. "Rahul is your grandson. He visits on Sundays."
  photoUrl: string;
  phone?: string;
  isTrustedContact: boolean; // Shows in "Call My Family"
  enteredBy?: 'user' | 'caregiver';
  createdAt: string;
}

export type ReminderCategory = 'meal' | 'water' | 'medication' | 'appointment' | 'activity' | 'family';

export interface DailyReminder {
  id: string;
  title: string;
  time: string; // "09:00"
  category: ReminderCategory;
  completed: boolean;
  repeat: 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'once';
  dueDate?: string; // Optional YYYY-MM-DD
  notes?: string;
  enteredBy?: 'user' | 'caregiver';
  createdAt: string;
}

export interface FamilyMessage {
  id: string;
  senderName: string;
  senderRelationship: string;
  senderPhotoUrl: string;
  message: string;
  timestamp: string;
  isHearted?: boolean;
}

export interface FamiliarPlace {
  id: string;
  name: string;
  description: string;
  directions?: string; // e.g. "Down the main hall from your bedroom"
  photoUrl: string;
  enteredBy?: 'user' | 'caregiver';
  createdAt: string;
}

export interface GentleGuideStep {
  stepNumber: number;
  title: string;
  instruction: string;
  photoUrl?: string;
}

export interface GentleGuide {
  id: string;
  title: string;
  description: string;
  iconName: string;
  steps: GentleGuideStep[];
}

export type AppLanguage = 'en' | 'hi' | 'mr' | 'gu' | 'es' | 'fr';

export type NavTab = 
  | 'home' 
  | 'myday' 
  | 'medications'
  | 'items' 
  | 'people' 
  | 'memories' 
  | 'places' 
  | 'guide'
  | 'feedback'
  | 'progress'
  | 'appearance'
  | 'ai-centre'
  | 'ai-chat'
  | 'timeline'
  | 'automations'
  | 'ai-privacy'
  | 'profile';

export type ExperienceMood =
  | 'working_well'
  | 'experiencing_problem'
  | 'something_confusing'
  | 'idea_for_improvement'
  | 'need_help';

export type FeedbackSectionType =
  | 'report_problem'
  | 'suggest_improvement'
  | 'share_experience';

export type FeedbackCategory =
  | 'Photo and camera problems'
  | 'Saving problems'
  | 'Search problems'
  | 'Navigation problems'
  | 'Accessibility problems'
  | 'Performance problems'
  | 'Feature requests'
  | 'Other problems';

export type SolutionCategory =
  | 'USER_SIDE_FIX'
  | 'APPLICATION_BUG'
  | 'FEATURE_IMPROVEMENT';

export type FeedbackStatus =
  | 'New'
  | 'Analysing'
  | 'Fix proposed'
  | 'Testing'
  | 'Resolved';

export type RecommendedFixAction =
  | 'INCREASE_TEXT_SIZE'
  | 'ENABLE_HIGH_CONTRAST'
  | 'ENABLE_LARGE_BUTTONS'
  | 'ENABLE_SPOKEN_REPLIES'
  | 'OPEN_SEARCH'
  | 'OPEN_CAPTURE'
  | 'OPEN_GUIDE'
  | 'OPEN_ITEMS'
  | 'NONE';

export interface FeedbackAIAnalysis {
  category: FeedbackCategory;
  problemType: string;
  affectedFeature: string;
  severity: 'Low' | 'Medium' | 'High';
  userGoal: string;
  possibleCauses: string[];
  solutionCategory: SolutionCategory;
  friendlyExplanation: string;
  stepByStepFirstStep: string;
  clarifyingQuestion?: string;
  recommendedFix?: {
    actionType: RecommendedFixAction;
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

export interface FeedbackRecord {
  id: string;
  clientId: string;
  section: FeedbackSectionType;
  experienceMood: ExperienceMood;
  problemDescription: string;
  affectedArea?: string;
  whatTryingToDo?: string;
  whatHappenedInstead?: string;
  desiredChange?: string;
  aiConsentGranted: boolean;
  aiStatus: 'analyzed' | 'offline_queued' | 'declined_ai';
  aiAnalysis?: FeedbackAIAnalysis;
  userResolvedConfirmed?: boolean | null;
  status: FeedbackStatus;
  clusterTag?: string;
  similarCount?: number;
  devNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovedImprovementTip {
  id: string;
  title: string;
  message: string;
  actionType?: RecommendedFixAction;
  approvedAt: string;
}

export type AIQuotaScope =
  | 'rate_limited'
  | 'daily_exhausted'
  | 'plan_limit_zero'
  | 'usage_limit';

export interface SupportChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestedAction?: {
    actionType: RecommendedFixAction;
    confirmationPrompt: string;
    buttonLabel: string;
    applied?: boolean;
  };
  followUpQuestion?: string;
  error?: boolean;
  retryable?: boolean;
  errorCategory?: string;
  quotaScope?: AIQuotaScope;
  retryAvailableAt?: string;
  quotaMetric?: string;
  model?: string;
}

export interface AccessibilityPrefs {
  textScale: 'normal' | 'large' | 'extra-large';
  highContrast: boolean;
  largeButtons: boolean;
  themeMode: 'light' | 'dark';
  animationIntensity: 'minimal' | 'balanced' | 'rich';
  soundEffects: boolean;
  layoutDensity: 'comfortable' | 'compact';
  reducedMotion: boolean;
  simpleNav: boolean;
}

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type MedicationFrequencyMode = 'every_day' | 'selected_days';

export type MedicationDoseStatus =
  | 'scheduled'
  | 'taken'
  | 'snoozed'
  | 'dismissed'
  | 'missed';

export interface MedicationSchedule {
  id: string;
  name: string;
  instructions?: string;
  times: string[]; // Array of "HH:MM" 24-hour format, e.g. ["08:00", "20:00"]
  frequencyMode: MedicationFrequencyMode;
  daysOfWeek: WeekdayKey[]; // Active when selected_days, all 7 when every_day
  startDate: string; // YYYY-MM-DD
  endDate?: string; // Optional YYYY-MM-DD
  paused: boolean;
  lockedByCaregiver?: boolean;
  createdByRole: 'user' | 'caregiver';
  createdByName: string;
  updatedByRole: 'user' | 'caregiver';
  updatedByName: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface MedicationDoseLog {
  id: string; // Deterministic `${scheduleId}__${date}__${time}`
  scheduleId: string;
  medicationName: string;
  instructions?: string;
  date: string; // YYYY-MM-DD
  scheduledTime: string; // "HH:MM"
  status: Exclude<MedicationDoseStatus, 'scheduled' | 'missed'>; // 'taken' | 'snoozed' | 'dismissed'
  actionAt: string; // ISO timestamp
  snoozedUntil?: string; // "HH:MM" or ISO
  confirmedBy?: 'user' | 'caregiver' | 'notification';
}

export interface MedicationDoseItem {
  id: string; // `${scheduleId}__${date}__${time}`
  schedule: MedicationSchedule;
  date: string; // YYYY-MM-DD
  scheduledTime: string; // "HH:MM"
  status: MedicationDoseStatus;
  log?: MedicationDoseLog;
  friendlyGreeting: string;
}

export interface MedicationNotificationSettings {
  notificationsEnabled: boolean;
  soundChimeEnabled: boolean;
  spokenVoiceEnabled: boolean;
  snoozeMinutes: number; // e.g., 10, 15, 30
  missedGraceMinutes: number; // e.g., 30, 60
  gentleMissedReminder: boolean;
}

export interface VaultStats {
  totalMemories: number;
  totalBelongings: number;
  totalPeople: number;
  totalReminders: number;
  lookingItemsCount: number;
  recentlyUpdatedItem?: Belonging;
  latestMemory?: Memory;
}

export type AchievementCategory = 'memory' | 'activity' | 'feature';

export type BadgeMetalTier = 'silver' | 'gold' | 'platinum' | 'holographic' | 'feature';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlockCondition: string;
  category: AchievementCategory;
  metalTier: BadgeMetalTier;
  accentColor: string;
  iconKey:
    | 'sparkles'
    | 'package'
    | 'award'
    | 'crown'
    | 'gem'
    | 'sun'
    | 'calendar'
    | 'compass'
    | 'shield'
    | 'star'
    | 'mic'
    | 'search'
    | 'bell'
    | 'heart'
    | 'sliders'
    | 'users'
    | 'bookmark'
    | 'globe';
  unlocked: boolean;
  unlockedAt?: string;
  currentProgress: number;
  targetProgress: number;
  progressUnit: string;
}

export interface ProgressActivityEvent {
  id: string;
  type:
    | 'first_use'
    | 'badge_unlocked'
    | 'voice_success'
    | 'finder_success'
    | 'reminder_created'
    | 'personalisation_saved'
    | 'language_switched';
  title: string;
  detail: string;
  timestamp: string;
}

export interface ProgressTrackingState {
  firstUseAt: string;
  activeDays: string[];
  voiceSuccessCount: number;
  smartFinderSuccessCount: number;
  userRemindersCreatedCount: number;
  userPersonalisationCount: number;
  languageSwitchCount: number;
  unlockedBadges: Record<string, string>;
  history: ProgressActivityEvent[];
}

export type ThemePresetId =
  | 'liquid-chrome'
  | 'midnight'
  | 'aurora'
  | 'emerald'
  | 'sunset'
  | 'rose-gold'
  | 'arctic'
  | 'minimal'
  | 'custom';

export interface ThemePalette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  button: string;
}

export type AnimationLevel = 'none' | 'subtle' | 'smooth' | 'expressive';
export type FontSizeOption = 'small' | 'medium' | 'large' | 'extra-large';
export type CardStyleOption = 'rounded' | 'glass' | 'minimal';
export type NavStyleOption = 'floating' | 'standard' | 'compact';

export interface AppearancePrefs {
  themeId: ThemePresetId;
  customColors: ThemePalette;
  animationLevel: AnimationLevel;
  fontSize: FontSizeOption;
  cardStyle: CardStyleOption;
  navStyle: NavStyleOption;
  layoutDensity: 'comfortable' | 'compact';
  highContrast: boolean;
  largeButtons: boolean;
  simpleNav: boolean;
  soundEffects: boolean;
}

export type MemoryAICategory =
  | 'Electronics'
  | 'Documents'
  | 'Accessories'
  | 'Clothing'
  | 'Household'
  | 'School'
  | 'Personal'
  | 'Travel'
  | 'Other';

export interface AISettingsPrefs {
  version: number;
  masterAiEnabled: boolean;
  aiAssistantEnabled: boolean;
  smartSearchEnabled: boolean;
  objectRecognitionEnabled: boolean;
  sendImagesToAI: boolean;
  autoCategoriesEnabled: boolean;
  voiceAssistantEnabled: boolean;
  smartSuggestionsEnabled: boolean;
  dailySummaryEnabled: boolean;
  dailySummaryTime: string;
  smartRemindersEnabled: boolean;
  forgottenAlertsEnabled: boolean;
  duplicateDetectionEnabled: boolean;
  familySharingEnabled: boolean;
  allowedMemoryAccess: 'all' | 'favorites_and_recent' | 'none';
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export type AIActivityType =
  | 'image_analysis'
  | 'smart_search'
  | 'auto_categorise'
  | 'ai_chat'
  | 'voice_command'
  | 'automation_run'
  | 'duplicate_check'
  | 'daily_summary'
  | 'error';

export interface AIActivityEntry {
  id: string;
  type: AIActivityType;
  title: string;
  result: string;
  status: 'success' | 'skipped' | 'error';
  timestamp: string;
}

export type AutomationTriggerType =
  | 'memory_saved'
  | 'reminder_approaching'
  | 'item_searched'
  | 'important_date_saved'
  | 'daily_summary';

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  trigger: AutomationTriggerType;
  actionDescription: string;
  enabled: boolean;
  scheduleTime?: string;
  isBuiltIn?: boolean;
  lastExecutedAt?: string;
  nextScheduledAt?: string;
}

export interface AutomationExecutionRecord {
  id: string;
  ruleId: string;
  ruleName: string;
  outcome: string;
  status: 'success' | 'error' | 'skipped';
  errorMessage?: string;
  timestamp: string;
}

export interface SmartContextSuggestion {
  id: string;
  sourceId: string;
  sourceTitle: string;
  title: string;
  explanation: string;
  actionType: 'CREATE_REMINDER' | 'ADD_RELATED_ITEM' | 'APPLY_CATEGORY' | 'REVIEW_ITEM';
  suggestedReminderTitle?: string;
  suggestedCategory?: string;
  suggestedItemName?: string;
}

export interface DuplicateMemoryCandidate {
  id: string;
  first: Memory;
  second: Memory;
  similarityScore: number;
  reason: string;
}

export interface MemoryChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  referencedIds?: Array<{ type: 'memory' | 'belonging'; id: string; title: string }>;
  error?: boolean;
  retryable?: boolean;
  retryQuestion?: string;
  errorCategory?: string;
  quotaScope?: AIQuotaScope;
  retryAvailableAt?: string;
  quotaMetric?: string;
  model?: string;
}

export interface FamilyShareInvitation {
  id: string;
  memberName: string;
  relationship: string;
  status: 'pending' | 'accepted' | 'revoked';
  sharedMemoryIds: string[];
  createdAt: string;
}


