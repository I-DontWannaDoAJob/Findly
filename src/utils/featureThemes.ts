export type FeatureThemeId =
  | 'medication'
  | 'smartFinder'
  | 'voice'
  | 'reminders'
  | 'items'
  | 'feedback'
  | 'family'
  | 'settings'
  | 'progress'
  | 'insights';

export interface FeatureThemeSpec {
  id: FeatureThemeId;
  name: string;
  accentHex: string;
  cardClass: string;
  badgeClass: string;
  buttonClass: string;
  iconBgClass: string;
  iconColorClass: string;
  ringClass: string;
}

export const FEATURE_THEMES: Record<FeatureThemeId, FeatureThemeSpec> = {
  medication: {
    id: 'medication',
    name: 'Medication',
    accentHex: '#10B981',
    cardClass:
      'theme-card-medication bg-gradient-to-br from-white/95 via-emerald-50/75 to-teal-50/55 dark:from-slate-900/95 dark:via-emerald-950/55 dark:to-slate-900/95 border-emerald-200/80 dark:border-emerald-700/50',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700/60',
    buttonClass:
      'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-[0_8px_22px_-4px_rgba(16,185,129,0.45)] border border-emerald-400/40',
    iconBgClass:
      'bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/70 dark:to-teal-900/60 border-emerald-200/80 dark:border-emerald-700/60',
    iconColorClass: 'text-emerald-700 dark:text-emerald-300',
    ringClass: 'ring-emerald-400/50',
  },
  smartFinder: {
    id: 'smartFinder',
    name: 'Smart Finder',
    accentHex: '#0EA5E9',
    cardClass:
      'theme-card-finder bg-gradient-to-br from-white/95 via-sky-50/80 to-cyan-50/55 dark:from-slate-900/95 dark:via-sky-950/55 dark:to-slate-900/95 border-sky-200/85 dark:border-sky-700/50',
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700/60',
    buttonClass:
      'bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-700 hover:to-cyan-700 text-white shadow-[0_8px_24px_-4px_rgba(14,165,233,0.45)] border border-sky-400/40',
    iconBgClass:
      'bg-gradient-to-br from-sky-100 to-cyan-100 dark:from-sky-900/70 dark:to-cyan-900/60 border-sky-200/80 dark:border-sky-700/60',
    iconColorClass: 'text-sky-700 dark:text-sky-300',
    ringClass: 'ring-sky-400/50',
  },
  voice: {
    id: 'voice',
    name: 'Voice Assistant',
    accentHex: '#7C3AED',
    cardClass:
      'theme-card-voice bg-gradient-to-br from-white/95 via-violet-50/80 to-purple-50/55 dark:from-slate-900/95 dark:via-violet-950/55 dark:to-slate-900/95 border-violet-200/85 dark:border-violet-700/50',
    badgeClass:
      'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/70 dark:text-violet-200 dark:border-violet-700/60',
    buttonClass:
      'bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-[0_8px_24px_-4px_rgba(124,58,237,0.45)] border border-violet-400/40',
    iconBgClass:
      'bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-900/70 dark:to-purple-900/60 border-violet-200/80 dark:border-violet-700/60',
    iconColorClass: 'text-violet-700 dark:text-violet-300',
    ringClass: 'ring-violet-400/50',
  },
  reminders: {
    id: 'reminders',
    name: 'Reminders',
    accentHex: '#D97706',
    cardClass:
      'theme-card-reminders bg-gradient-to-br from-white/95 via-amber-50/80 to-orange-50/50 dark:from-slate-900/95 dark:via-amber-950/45 dark:to-slate-900/95 border-amber-200/85 dark:border-amber-700/50',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700/60',
    buttonClass:
      'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-[0_8px_22px_-4px_rgba(217,119,6,0.42)] border border-amber-300/40',
    iconBgClass:
      'bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/65 dark:to-orange-900/55 border-amber-200/80 dark:border-amber-700/60',
    iconColorClass: 'text-amber-700 dark:text-amber-300',
    ringClass: 'ring-amber-400/50',
  },
  items: {
    id: 'items',
    name: 'My Items & Vault',
    accentHex: '#647DAB',
    cardClass:
      'theme-card-items bg-gradient-to-br from-white/95 via-[#F2F6FC] to-[#DCE5F2]/65 dark:from-slate-900/95 dark:via-slate-800/75 dark:to-slate-900/95 border-[#DCE5F2] dark:border-slate-700',
    badgeClass:
      'bg-[#F2F6FC] text-[#293B59] border-[#DCE5F2] dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    buttonClass:
      'bg-gradient-to-r from-[#293B59] to-[#647DAB] hover:from-[#1E2E47] hover:to-[#4F6894] text-white shadow-[0_8px_22px_-4px_rgba(41,59,89,0.42)] border border-white/30',
    iconBgClass:
      'bg-gradient-to-br from-[#DCE5F2] to-[#F2F6FC] dark:from-slate-800 dark:to-slate-700 border-white/80 dark:border-slate-600',
    iconColorClass: 'text-[#293B59] dark:text-sky-300',
    ringClass: 'ring-[#647DAB]/45',
  },
  feedback: {
    id: 'feedback',
    name: 'AI Feedback Centre',
    accentHex: '#F43F5E',
    cardClass:
      'theme-card-feedback bg-gradient-to-br from-white/95 via-rose-50/75 to-orange-50/50 dark:from-slate-900/95 dark:via-rose-950/45 dark:to-slate-900/95 border-rose-200/80 dark:border-rose-700/50',
    badgeClass:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-700/60',
    buttonClass:
      'bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white shadow-[0_8px_22px_-4px_rgba(244,63,94,0.4)] border border-rose-300/40',
    iconBgClass:
      'bg-gradient-to-br from-rose-100 to-orange-100 dark:from-rose-900/65 dark:to-orange-900/55 border-rose-200/80 dark:border-rose-700/60',
    iconColorClass: 'text-rose-600 dark:text-rose-300',
    ringClass: 'ring-rose-400/50',
  },
  family: {
    id: 'family',
    name: 'Family Support',
    accentHex: '#0D9488',
    cardClass:
      'theme-card-family bg-gradient-to-br from-white/95 via-teal-50/75 to-cyan-50/55 dark:from-slate-900/95 dark:via-teal-950/50 dark:to-slate-900/95 border-teal-200/80 dark:border-teal-700/50',
    badgeClass:
      'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/70 dark:text-teal-200 dark:border-teal-700/60',
    buttonClass:
      'bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-[0_8px_22px_-4px_rgba(13,148,136,0.42)] border border-teal-300/40',
    iconBgClass:
      'bg-gradient-to-br from-teal-100 to-cyan-100 dark:from-teal-900/65 dark:to-cyan-900/55 border-teal-200/80 dark:border-teal-700/60',
    iconColorClass: 'text-teal-700 dark:text-teal-300',
    ringClass: 'ring-teal-400/50',
  },
  settings: {
    id: 'settings',
    name: 'Settings & Studio',
    accentHex: '#475569',
    cardClass:
      'theme-card-settings bg-gradient-to-br from-white/95 via-slate-100/80 to-slate-200/55 dark:from-slate-900/95 dark:via-slate-800/85 dark:to-slate-900/95 border-slate-300/85 dark:border-slate-700',
    badgeClass:
      'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
    buttonClass:
      'bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 text-white shadow-[0_8px_22px_-4px_rgba(51,65,85,0.42)] border border-slate-400/30',
    iconBgClass:
      'bg-gradient-to-br from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-700 border-slate-300/80 dark:border-slate-600',
    iconColorClass: 'text-slate-700 dark:text-slate-200',
    ringClass: 'ring-slate-400/50',
  },
  progress: {
    id: 'progress',
    name: 'My Progress & Badges',
    accentHex: '#4F46E5',
    cardClass:
      'theme-card-progress bg-gradient-to-br from-white/95 via-indigo-50/75 to-amber-50/45 dark:from-slate-900/95 dark:via-indigo-950/55 dark:to-slate-900/95 border-indigo-200/85 dark:border-indigo-700/50',
    badgeClass:
      'bg-indigo-50 text-indigo-900 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700/60',
    buttonClass:
      'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white shadow-[0_8px_24px_-4px_rgba(79,70,229,0.42)] border border-indigo-400/40',
    iconBgClass:
      'bg-gradient-to-br from-indigo-100 to-amber-100/80 dark:from-indigo-900/70 dark:to-amber-900/40 border-indigo-200/80 dark:border-indigo-700/60',
    iconColorClass: 'text-indigo-700 dark:text-indigo-300',
    ringClass: 'ring-indigo-400/50',
  },
  insights: {
    id: 'insights',
    name: 'Findly — Everything, Free',
    accentHex: '#293B59',
    cardClass:
      'theme-card-insights bg-gradient-to-br from-[#FAFCFF] via-sky-50/85 to-indigo-100/65 dark:from-slate-900 dark:via-indigo-950/65 dark:to-slate-900 border-sky-300/90 dark:border-sky-600/60',
    badgeClass:
      'bg-gradient-to-r from-[#293B59] to-indigo-700 text-white border-sky-300/50',
    buttonClass:
      'bg-gradient-to-r from-[#172439] via-[#293B59] to-indigo-700 hover:from-[#0F172A] hover:to-indigo-800 text-white shadow-[0_10px_28px_-4px_rgba(41,59,89,0.5)] border border-sky-300/40',
    iconBgClass:
      'bg-gradient-to-br from-[#83CFFF]/35 via-[#DCE5F2] to-[#B9B5FF]/45 dark:from-sky-900/70 dark:to-indigo-900/70 border-sky-300/70 dark:border-sky-600/60',
    iconColorClass: 'text-[#293B59] dark:text-sky-200',
    ringClass: 'ring-sky-400/60',
  },
};
