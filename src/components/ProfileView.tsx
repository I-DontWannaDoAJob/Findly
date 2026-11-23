import React, { useState } from 'react';
import {
  Shield,
  Download,
  Upload,
  RefreshCw,
  Smartphone,
  Code2,
  Copy,
  Check,
  Sparkles,
  Database,
  Volume2,
  VolumeX,
  Globe,
  MessageSquareHeart,
  ArrowRight,
  Eye,
  Type,
  Settings,
  Sun,
  Moon,
  Sliders,
  LayoutGrid,
  Compass,
  ZapOff,
  Award,
  Palette,
  Bot,
  Workflow,
  Lock,
} from 'lucide-react';
import {
  exportVaultJSON,
  importVaultJSON,
  resetVaultToDefaults,
  getVoiceSpokenSetting,
  setVoiceSpokenSetting,
} from '../services/storage';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';
import { speakAssistantResponse, stopSpeaking } from '../utils/speech';
import { getAccessibilityPrefs, saveAccessibilityPrefs } from '../utils/accessibility';
import {
  getActivePalette,
  getAppearancePrefs,
  syncAppearanceFromAccessibilityPatch,
} from '../services/appearanceService';
import { recordPersonalisationUpdate } from '../services/progressService';
import { AccessibilityPrefs } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguagePicker } from './LanguagePicker';
import { FEATURE_THEMES } from '../utils/featureThemes';
import {
  ANDROID_MAIN_ACTIVITY_WITH_BRIDGE_JAVA,
  ANDROID_MEDICATION_MANIFEST,
  ANDROID_MEDICATION_RECEIVERS_JAVA,
  ANDROID_MEDICATION_SCHEDULER_JAVA,
} from '../utils/androidMedicationCode';

interface ProfileViewProps {
  belongingsCount: number;
  memoriesCount: number;
  onRefreshData: () => void;
  onOpenFeedback?: () => void;
  onOpenProgress?: () => void;
  onOpenAppearance?: () => void;
  onOpenAICentre?: () => void;
  onOpenAIPrivacy?: () => void;
  onOpenAutomations?: () => void;
  onDownloadKeepsakeBook?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  belongingsCount,
  memoriesCount,
  onRefreshData,
  onOpenFeedback,
  onOpenProgress,
  onOpenAppearance,
  onOpenAICentre,
  onOpenAIPrivacy,
  onOpenAutomations,
  onDownloadKeepsakeBook,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'profile' | 'backup' | 'android'>('profile');
  const [androidTab, setAndroidTab] = useState<
    'build' | 'manifest' | 'webview' | 'med_alarms' | 'compose' | 'room'
  >('build');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [voiceSpokenEnabled, setVoiceSpokenEnabled] = useState<boolean>(() =>
    getVoiceSpokenSetting()
  );
  const [accessibilityPrefs, setAccessibilityPrefs] = useState<AccessibilityPrefs>(() =>
    getAccessibilityPrefs()
  );

  const appearancePrefs = getAppearancePrefs();
  const activeAppearance = getActivePalette(appearancePrefs);

  const settingsTheme = FEATURE_THEMES.settings;
  const feedbackTheme = FEATURE_THEMES.feedback;
  const insightsTheme = FEATURE_THEMES.insights;

  const handleUpdateAccessibility = (patch: Partial<AccessibilityPrefs>) => {
    playTapSound();
    const next = saveAccessibilityPrefs({ ...accessibilityPrefs, ...patch });
    setAccessibilityPrefs(next);
    syncAppearanceFromAccessibilityPatch(patch);
    recordPersonalisationUpdate('Updated Studio or Accessibility settings');
  };

  const handleToggleVoiceSpoken = () => {
    playTapSound();
    const next = !voiceSpokenEnabled;
    setVoiceSpokenEnabled(next);
    setVoiceSpokenSetting(next);
    if (next) {
      speakAssistantResponse('Spoken voice responses are now enabled.');
    } else {
      stopSpeaking();
    }
  };

  const handleExportBackup = async () => {
    try {
      playWaterDropSound();
      const json = await exportVaultJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Findly-Vault-Backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      playSuccessChime();
      setStatusMessage('Vault successfully exported to your device!');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch {
      setStatusMessage('Failed to export vault backup.');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      playWaterDropSound();
      const text = await file.text();
      const res = await importVaultJSON(text);
      if (res.success) {
        playSuccessChime();
        setStatusMessage(
          `Imported ${res.belongingsCount} items and ${res.memoriesCount} memories!`
        );
        onRefreshData();
        setTimeout(() => setStatusMessage(null), 4000);
      }
    } catch {
      setStatusMessage('Invalid vault JSON file.');
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  const handleResetData = async () => {
    if (
      window.confirm('Reset all belongings and memories back to pristine starter examples?')
    ) {
      playWaterDropSound();
      await resetVaultToDefaults();
      playSuccessChime();
      onRefreshData();
      setStatusMessage('Vault reset to fresh defaults!');
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(label);
    playWaterDropSound();
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const renderToggle = (
    checked: boolean,
    onToggle: () => void,
    label: string
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer border shrink-0 ${
        checked
          ? 'bg-slate-800 dark:bg-slate-200 border-slate-700 dark:border-slate-300'
          : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full shadow-sm transition-transform ${
          checked
            ? 'translate-x-6 bg-white dark:bg-slate-900'
            : 'translate-x-1 bg-white dark:bg-slate-300'
        }`}
      />
    </button>
  );

  return (
    <div className="space-y-5 pb-28 findly-page-enter">
      {/* Graphite & Platinum Settings Header */}
      <section
        className={`relative overflow-hidden rounded-3xl border p-6 shadow-xl ${settingsTheme.cardClass}`}
      >
        <div className="flex items-center gap-4">
          <div className="relative">
            <div
              className={`w-16 h-16 rounded-3xl flex items-center justify-center font-black text-2xl shadow-lg ${settingsTheme.buttonClass}`}
            >
              D
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 border-2 border-white dark:border-slate-900 flex items-center justify-center text-slate-800 dark:text-slate-100 shadow-xs">
              <Settings className="w-3.5 h-3.5" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black text-[#293B59] dark:text-white truncate tracking-tight">
                Dhairya
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${settingsTheme.badgeClass}`}
              >
                GRAPHITE STUDIO
              </span>
            </div>
            <p className="text-xs text-[#647DAB] dark:text-slate-300 font-medium truncate">
              dhairya12344@gmail.com
            </p>
            <p className="text-[11px] text-[#8999AE] dark:text-slate-400 mt-0.5">
              Personalisation, Accessibility &amp; Android Build Studio
            </p>
          </div>
        </div>

        {/* Stats Pill Strip */}
        <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-slate-300/60 dark:border-slate-700">
          <div className="p-3 rounded-2xl bg-white/85 dark:bg-slate-800/85 text-center border border-white/90 dark:border-slate-700">
            <span className="text-xl font-black text-[#293B59] dark:text-white tabular-nums">
              {belongingsCount}
            </span>
            <span className="block text-[11px] font-bold text-[#647DAB] dark:text-slate-300 mt-0.5">
              Tracked Belongings
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white/85 dark:bg-slate-800/85 text-center border border-white/90 dark:border-slate-700">
            <span className="text-xl font-black text-[#293B59] dark:text-white tabular-nums">
              {memoriesCount}
            </span>
            <span className="block text-[11px] font-bold text-[#647DAB] dark:text-slate-300 mt-0.5">
              Saved Memories
            </span>
          </div>
        </div>
      </section>

      {/* FINDLY — EVERYTHING, FREE. & My Progress Card */}
      {(onDownloadKeepsakeBook || onOpenProgress) && (
        <section className={`rounded-3xl border p-5 shadow-md space-y-3 ${insightsTheme.cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${insightsTheme.iconBgClass}`}>
                <Sparkles className="w-5 h-5 text-sky-600 dark:text-sky-300" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#172439] dark:text-white">
                  FINDLY — EVERYTHING, FREE.
                </h3>
                <p className="text-xs text-[#475D7D] dark:text-slate-300">
                  Every badge, Vault Insights, and Keepsake Memory Book unlocked for every user
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenProgress && (
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    onOpenProgress();
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-slate-800 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700/60 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>My Progress</span>
                </button>
              )}
              {onDownloadKeepsakeBook && (
                <button
                  type="button"
                  onClick={() => {
                    playSuccessChime();
                    onDownloadKeepsakeBook();
                  }}
                  className={`findly-ripple min-h-[40px] px-4 py-2 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${insightsTheme.buttonClass}`}
                >
                  <Download className="w-4 h-4 text-sky-300" />
                  <span>Keepsake Book</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Status feedback message */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold shadow-md flex items-center justify-between findly-success-pop ${settingsTheme.buttonClass}`}
        >
          <span>{statusMessage}</span>
          <Check className="w-4 h-4 text-sky-300" />
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl liquid-glass border border-slate-300/70 dark:border-slate-700 shadow-xs">
        <button
          type="button"
          onClick={() => {
            playTapSound();
            setActiveTab('profile');
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'profile'
              ? settingsTheme.buttonClass
              : 'text-[#647DAB] dark:text-slate-300 hover:bg-[#F2F6FC] dark:hover:bg-slate-800'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Studio &amp; {t.profile.tabSecurity}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playTapSound();
            setActiveTab('backup');
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'backup'
              ? settingsTheme.buttonClass
              : 'text-[#647DAB] dark:text-slate-300 hover:bg-[#F2F6FC] dark:hover:bg-slate-800'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>{t.profile.tabBackup}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playTapSound();
            setActiveTab('android');
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'android'
              ? settingsTheme.buttonClass
              : 'text-[#647DAB] dark:text-slate-300 hover:bg-[#F2F6FC] dark:hover:bg-slate-800'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>{t.profile.tabAndroid}</span>
        </button>
      </div>

      {/* Tab 1: Appearance Studio, Personalisation, Accessibility Mode, Language & Privacy */}
      {activeTab === 'profile' && (
        <div className="space-y-4">
          {/* CATEGORY 0: APPEARANCE STUDIO LAUNCHER */}
          {onOpenAppearance && (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onOpenAppearance();
              }}
              className="w-full p-5 rounded-3xl liquid-glass-elevated border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg hover:shadow-xl transition cursor-pointer group text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md water-shimmer"
                  style={{
                    background: 'var(--findly-chrome-gradient)',
                    color: 'var(--findly-chrome-text)',
                  }}
                >
                  <Palette className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-black tracking-tight">
                      Appearance Studio
                    </h3>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full findly-theme-accent-chip">
                      {activeAppearance.name}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--findly-text-muted)' }}>
                    8 themes, custom colour builder, animations, font size &amp; live preview
                  </p>
                  <div className="flex items-center gap-1.5 mt-2">
                    {[
                      activeAppearance.palette.background,
                      activeAppearance.palette.primary,
                      activeAppearance.palette.secondary,
                      activeAppearance.palette.accent,
                      activeAppearance.palette.button,
                    ].map((hex, idx) => (
                      <span
                        key={idx}
                        className="w-4 h-4 rounded-full border border-black/15 shadow-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <span className="text-[10px] font-semibold ml-1 capitalize" style={{ color: 'var(--findly-text-muted)' }}>
                      {appearancePrefs.cardStyle} · {appearancePrefs.navStyle} nav
                    </span>
                  </div>
                </div>
              </div>

              <div className="findly-theme-primary-btn px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0">
                <span>Customise Look</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          )}

          {/* CATEGORY 0B: AI ASSISTANT, AUTOMATIONS & PRIVACY CONTROLS */}
          {(onOpenAICentre || onOpenAIPrivacy || onOpenAutomations) && (
            <div className="rounded-3xl liquid-glass border border-sky-200/80 dark:border-sky-800/60 p-5 space-y-3 shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#172439] dark:text-white">
                    Findly AI, Automations &amp; Privacy Controls
                  </h3>
                  <p className="text-[11px] text-[#647DAB] dark:text-slate-300">
                    Manage AI toggles, photo sharing consent, activity history, and rules
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {onOpenAICentre && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      onOpenAICentre();
                    }}
                    className="py-2.5 px-3 rounded-2xl bg-white/90 dark:bg-slate-800 text-[#172439] dark:text-white border border-sky-200 dark:border-slate-700 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                    <span>AI Command Centre</span>
                  </button>
                )}
                {onOpenAutomations && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      onOpenAutomations();
                    }}
                    className="py-2.5 px-3 rounded-2xl bg-white/90 dark:bg-slate-800 text-[#172439] dark:text-white border border-indigo-200 dark:border-slate-700 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Workflow className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                    <span>Automations</span>
                  </button>
                )}
                {onOpenAIPrivacy && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      onOpenAIPrivacy();
                    }}
                    className="py-2.5 px-3 rounded-2xl bg-sky-600 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>AI Privacy &amp; Logs</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* CATEGORY 1: PERSONALISATION STUDIO */}
          <div className="rounded-3xl liquid-glass border border-slate-300/75 dark:border-slate-700 p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${settingsTheme.iconBgClass}`}>
                <Sliders className={`w-4.5 h-4.5 ${settingsTheme.iconColorClass}`} />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#172439] dark:text-white">
                  Personalisation Studio
                </h3>
                <p className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  Theme appearance, motion intensity, sound &amp; layout density
                </p>
              </div>
            </div>

            {/* Light / Dark Mode */}
            <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <span className="text-xs font-extrabold text-[#293B59] dark:text-slate-100 block">
                Surface Theme
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateAccessibility({ themeMode: 'light' })}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border cursor-pointer transition ${
                    accessibilityPrefs.themeMode === 'light'
                      ? settingsTheme.buttonClass
                      : 'bg-slate-50 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>Pearl Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateAccessibility({ themeMode: 'dark' })}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border cursor-pointer transition ${
                    accessibilityPrefs.themeMode === 'dark'
                      ? settingsTheme.buttonClass
                      : 'bg-slate-50 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>Midnight Glass</span>
                </button>
              </div>
            </div>

            {/* Animation Intensity */}
            <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#293B59] dark:text-slate-100">
                  Animation Intensity
                </span>
                <span className="text-[11px] font-semibold text-[#647DAB] dark:text-slate-400 capitalize">
                  {accessibilityPrefs.animationIntensity}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['minimal', 'balanced', 'rich'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() =>
                      handleUpdateAccessibility({
                        animationIntensity: level,
                        reducedMotion: level === 'minimal',
                      })
                    }
                    className={`py-2 px-2 rounded-xl text-xs font-bold capitalize border cursor-pointer transition ${
                      accessibilityPrefs.animationIntensity === level
                        ? settingsTheme.buttonClass
                        : 'bg-slate-50 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Card Layout Density */}
            <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <span className="text-xs font-extrabold text-[#293B59] dark:text-slate-100">
                  Card Layout Density
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['comfortable', 'compact'] as const).map((density) => (
                  <button
                    key={density}
                    type="button"
                    onClick={() => handleUpdateAccessibility({ layoutDensity: density })}
                    className={`py-2 px-3 rounded-xl text-xs font-bold capitalize border cursor-pointer transition ${
                      accessibilityPrefs.layoutDensity === density
                        ? settingsTheme.buttonClass
                        : 'bg-slate-50 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {density}
                  </button>
                ))}
              </div>
            </div>

            {/* Sound Effects Toggle */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                {accessibilityPrefs.soundEffects ? (
                  <Volume2 className="w-4 h-4 text-slate-700 dark:text-slate-200" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <div>
                  <span className="font-bold text-xs text-[#293B59] dark:text-white block">
                    Water Drop &amp; Tap Sound Effects
                  </span>
                  <span className="text-[11px] text-[#647DAB] dark:text-slate-400">
                    Gentle chimes when tapping buttons &amp; saving items
                  </span>
                </div>
              </div>
              {renderToggle(
                accessibilityPrefs.soundEffects,
                () =>
                  handleUpdateAccessibility({
                    soundEffects: !accessibilityPrefs.soundEffects,
                  }),
                'Toggle sound effects'
              )}
            </div>
          </div>

          {/* CATEGORY 2: ACCESSIBILITY MODE */}
          <div className="rounded-3xl liquid-glass border border-slate-300/75 dark:border-slate-700 p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${settingsTheme.iconBgClass}`}>
                <Eye className={`w-4.5 h-4.5 ${settingsTheme.iconColorClass}`} />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#172439] dark:text-white">
                  Accessibility Mode
                </h3>
                <p className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  Larger text, high contrast, calm navigation &amp; reduced motion
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <Type className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <div>
                    <span className="font-bold text-[#293B59] dark:text-white block">
                      Text Size &amp; Readability
                    </span>
                    <span className="text-[11px] text-[#647DAB] dark:text-slate-400">
                      Make words and labels larger across Findly
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'normal', label: 'Normal' },
                    { id: 'large', label: 'Large' },
                    { id: 'extra-large', label: 'Extra Large' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleUpdateAccessibility({
                          textScale: opt.id as AccessibilityPrefs['textScale'],
                        })
                      }
                      className={`py-2 px-2 rounded-xl font-bold text-xs border transition cursor-pointer ${
                        accessibilityPrefs.textScale === opt.id
                          ? settingsTheme.buttonClass
                          : 'bg-[#F2F6FC] dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-[#DCE5F2] dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <div>
                    <span className="font-bold text-[#293B59] dark:text-white block">
                      High Contrast Clarity
                    </span>
                    <span className="text-[11px] text-[#647DAB] dark:text-slate-400">
                      Sharper text &amp; stronger glass borders
                    </span>
                  </div>
                </div>
                {renderToggle(
                  accessibilityPrefs.highContrast,
                  () =>
                    handleUpdateAccessibility({
                      highContrast: !accessibilityPrefs.highContrast,
                    }),
                  'High contrast'
                )}
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <div>
                    <span className="font-bold text-[#293B59] dark:text-white block">
                      Larger Touch Buttons
                    </span>
                    <span className="text-[11px] text-[#647DAB] dark:text-slate-400">
                      Larger tap targets across every screen
                    </span>
                  </div>
                </div>
                {renderToggle(
                  accessibilityPrefs.largeButtons,
                  () =>
                    handleUpdateAccessibility({
                      largeButtons: !accessibilityPrefs.largeButtons,
                    }),
                  'Larger touch buttons'
                )}
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <div>
                    <span className="font-bold text-[#293B59] dark:text-white block">
                      Simple Navigation Labels
                    </span>
                    <span className="text-[11px] text-[#647DAB] dark:text-slate-400">
                      Always show clear text labels on top &amp; bottom tabs
                    </span>
                  </div>
                </div>
                {renderToggle(
                  accessibilityPrefs.simpleNav,
                  () =>
                    handleUpdateAccessibility({
                      simpleNav: !accessibilityPrefs.simpleNav,
                    }),
                  'Simple navigation labels'
                )}
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2.5">
                  <ZapOff className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <div>
                    <span className="font-bold text-[#293B59] dark:text-white block">
                      Reduced Animations
                    </span>
                    <span className="text-[11px] text-[#647DAB] dark:text-slate-400">
                      Turn off floating, pulsing, and ripple motion
                    </span>
                  </div>
                </div>
                {renderToggle(
                  accessibilityPrefs.reducedMotion,
                  () =>
                    handleUpdateAccessibility({
                      reducedMotion: !accessibilityPrefs.reducedMotion,
                    }),
                  'Reduced animations'
                )}
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2.5">
                  {voiceSpokenEnabled ? (
                    <Volume2 className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-400" />
                  )}
                  <div>
                    <span className="font-bold text-[#293B59] dark:text-white block">
                      Spoken Voice Responses (TTS)
                    </span>
                    <span className="text-[11px] text-[#647DAB] dark:text-slate-400">
                      Read assistant &amp; smart finder results aloud
                    </span>
                  </div>
                </div>
                {renderToggle(
                  voiceSpokenEnabled,
                  handleToggleVoiceSpoken,
                  'Spoken voice responses'
                )}
              </div>
            </div>
          </div>

          {/* CATEGORY 3: LANGUAGE PICKER */}
          <div className="rounded-3xl liquid-glass border border-slate-300/75 dark:border-slate-700 p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${settingsTheme.iconBgClass}`}>
                <Globe className={`w-4 h-4 ${settingsTheme.iconColorClass}`} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#293B59] dark:text-white">
                  {t.profile.languageCardTitle}
                </h3>
                <p className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  {t.profile.languageCardSub}
                </p>
              </div>
            </div>
            <LanguagePicker variant="grid" />
          </div>

          {/* CATEGORY 4: PRIVACY */}
          <div className="rounded-3xl liquid-glass border border-slate-300/75 dark:border-slate-700 p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${settingsTheme.iconBgClass}`}>
                <Shield className={`w-4 h-4 ${settingsTheme.iconColorClass}`} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#293B59] dark:text-white">
                  Local Vault Privacy
                </h3>
                <p className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  100% offline-ready &amp; private
                </p>
              </div>
            </div>
            <p className="text-xs text-[#293B59]/80 dark:text-slate-300 leading-relaxed font-normal">
              Findly stores your photos, belonging locations, and personal memories inside your device&apos;s persistent IndexedDB sandbox. No third-party ad trackers, no public leakage.
            </p>
          </div>

          {onOpenFeedback && (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onOpenFeedback();
              }}
              className={`w-full p-5 rounded-3xl border flex items-center justify-between gap-3 shadow-md hover:shadow-lg transition cursor-pointer group text-left ${feedbackTheme.cardClass}`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md shrink-0 ${feedbackTheme.buttonClass}`}
                >
                  <MessageSquareHeart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#172439] dark:text-white">
                    Help Us Improve Findly
                  </h3>
                  <p className="text-xs text-[#475D7D] dark:text-slate-300">
                    Report a problem, ask Findly AI for patient help, or share an idea
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-rose-500 group-hover:translate-x-1 transition-transform shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* Tab 2: Backup & Restore */}
      {activeTab === 'backup' && (
        <div className="space-y-4">
          <div className="rounded-3xl liquid-glass border border-slate-300/75 dark:border-slate-700 p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${settingsTheme.iconBgClass}`}>
                <Database className={`w-4 h-4 ${settingsTheme.iconColorClass}`} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#293B59] dark:text-white">
                  Backup &amp; Migration
                </h3>
                <p className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  Export and import your complete memories
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={handleExportBackup}
                className={`p-4 rounded-2xl text-left flex items-center gap-3 cursor-pointer ${settingsTheme.buttonClass}`}
              >
                <Download className="w-5 h-5 shrink-0 text-sky-300" />
                <div>
                  <div className="text-xs font-bold">Export Vault Backup</div>
                  <div className="text-[10px] text-slate-200">
                    Download .json backup file
                  </div>
                </div>
              </button>

              <label className="p-4 rounded-2xl bg-white/90 dark:bg-slate-800 text-[#293B59] dark:text-slate-100 text-left flex items-center gap-3 border border-slate-300/75 dark:border-slate-700 shadow-sm hover:bg-[#F2F6FC] dark:hover:bg-slate-700 active:scale-98 transition cursor-pointer">
                <Upload className="w-5 h-5 text-[#647DAB] dark:text-sky-300 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Restore From JSON</div>
                  <div className="text-[10px] text-[#647DAB] dark:text-slate-400">
                    Import saved vault backup
                  </div>
                </div>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleImportBackup}
                />
              </label>
            </div>

            <div className="pt-3 border-t border-slate-300/60 dark:border-slate-700 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#293B59] dark:text-white">
                  Reset Vault to Defaults
                </div>
                <div className="text-[11px] text-[#647DAB] dark:text-slate-400">
                  Revert to fresh seed examples
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetData}
                className="px-3.5 py-1.5 rounded-xl bg-[#F2F6FC] dark:bg-slate-800 hover:bg-[#DCE5F2] text-[#293B59] dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Android Native Build & AIDE Package (com.findly.app) */}
      {activeTab === 'android' && (
        <div className="space-y-4">
          <div className="rounded-3xl liquid-glass border border-slate-300/75 dark:border-slate-700 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shadow-md ${settingsTheme.buttonClass}`}>
                  <Smartphone className="w-5 h-5 text-sky-300" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#293B59] dark:text-white">
                    Android &amp; AIDE Developer Studio (com.findly.app)
                  </h3>
                  <p className="text-[11px] text-[#647DAB] dark:text-slate-300">
                    Java WebView Bridge, AlarmManager, Kotlin &amp; Room DB
                  </p>
                </div>
              </div>
            </div>

            <div className={`p-4 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg ${settingsTheme.buttonClass}`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm">
                    Findly Android APK Ready
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-mono">
                    com.findly.app
                  </span>
                </div>
                <p className="text-xs text-slate-200 mt-0.5">
                  Pre-compiled Android package &amp; full AIDE/Android Studio source ZIP.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href="/findlyAI.apk"
                  download="findlyAI.apk"
                  onClick={() => playWaterDropSound()}
                  className="px-3.5 py-2 rounded-xl bg-white text-[#293B59] font-black text-xs inline-flex items-center justify-center gap-1.5 shadow-md hover:bg-[#F2F6FC] active:scale-95 transition"
                >
                  <Download className="w-3.5 h-3.5 text-[#647DAB]" />
                  <span>Download findlyAI.apk</span>
                </a>

                <a
                  href="/findly-android-project.zip"
                  download="findly-android-project.zip"
                  onClick={() => playWaterDropSound()}
                  className="px-3.5 py-2 rounded-xl bg-[#1B293F] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-md hover:bg-[#142032] active:scale-95 transition border border-white/20"
                  title="Complete Android Studio Project"
                >
                  <Code2 className="w-3.5 h-3.5 text-[#83CFFF]" />
                  <span>Project ZIP (AIDE / AS)</span>
                </a>
              </div>
            </div>

            {/* Sub-selector for Android code */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
              {[
                { id: 'build', label: '1. AIDE & APK Guide' },
                { id: 'manifest', label: '2. AndroidManifest' },
                { id: 'webview', label: '3. MainActivity (Bridge)' },
                { id: 'med_alarms', label: '4. Med Alarms (Java)' },
                { id: 'compose', label: '5. Jetpack Compose' },
                { id: 'room', label: '6. Room Database' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setAndroidTab(sub.id as typeof androidTab);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                    androidTab === sub.id
                      ? settingsTheme.buttonClass
                      : 'bg-white/80 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 hover:bg-[#F2F6FC] border border-[#DCE5F2] dark:border-slate-700'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {androidTab === 'build' && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-[#DCE5F2] dark:border-slate-700 space-y-2 text-xs">
                  <h4 className="font-extrabold text-[#293B59] dark:text-white">
                    Step 1: Bundle Assets for AIDE
                  </h4>
                  <p className="text-[#647DAB] dark:text-slate-300 leading-relaxed">
                    Run <code className="font-mono font-bold">npm run build</code> and copy the bundled output into <code className="font-mono font-bold">app/src/main/assets/index.html</code> alongside <code className="font-mono font-bold">app/src/main/java/com/findly/app/MainActivity.java</code>.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-[#DCE5F2] dark:border-slate-700 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-[#293B59] dark:text-white">
                      Step 2: Build APK (CLI / Android Studio)
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          `npm run build\n./gradlew assembleRelease\nadb install -r app/build/outputs/apk/release/app-release.apk`,
                          'gradle-cmd'
                        )
                      }
                      className="text-[#647DAB] dark:text-sky-300 flex items-center gap-1 font-bold text-[11px] cursor-pointer"
                    >
                      {copiedCode === 'gradle-cmd' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedCode === 'gradle-cmd' ? 'Copied' : 'Copy Commands'}</span>
                    </button>
                  </div>
                  <pre className="p-3 rounded-xl bg-slate-900 text-[#83CFFF] font-mono text-[11px] overflow-x-auto">
{`npm run build
./gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk`}
                  </pre>
                </div>
              </div>
            )}

            {androidTab === 'manifest' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#293B59] dark:text-white">
                    app/src/main/AndroidManifest.xml (com.findly.app)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(ANDROID_MEDICATION_MANIFEST, 'manifest')}
                    className="text-[#647DAB] dark:text-sky-300 flex items-center gap-1 font-bold text-[11px] cursor-pointer"
                  >
                    {copiedCode === 'manifest' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode === 'manifest' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-[#83CFFF] font-mono text-[10px] overflow-x-auto max-h-64">
                  {ANDROID_MEDICATION_MANIFEST}
                </pre>
              </div>
            )}

            {androidTab === 'webview' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#293B59] dark:text-white">
                    app/src/main/java/com/findly/app/MainActivity.java
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(ANDROID_MAIN_ACTIVITY_WITH_BRIDGE_JAVA, 'webview')
                    }
                    className="text-[#647DAB] dark:text-sky-300 flex items-center gap-1 font-bold text-[11px] cursor-pointer"
                  >
                    {copiedCode === 'webview' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode === 'webview' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-[#83CFFF] font-mono text-[10px] overflow-x-auto max-h-64">
                  {ANDROID_MAIN_ACTIVITY_WITH_BRIDGE_JAVA}
                </pre>
              </div>
            )}

            {androidTab === 'med_alarms' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#293B59] dark:text-white">
                      MedicationScheduler.java (com.findly.app)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(ANDROID_MEDICATION_SCHEDULER_JAVA, 'med-scheduler')
                      }
                      className="text-[#647DAB] dark:text-sky-300 flex items-center gap-1 font-bold text-[11px] cursor-pointer"
                    >
                      {copiedCode === 'med-scheduler' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedCode === 'med-scheduler' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="p-3 rounded-xl bg-slate-900 text-[#83CFFF] font-mono text-[10px] overflow-x-auto max-h-56">
                    {ANDROID_MEDICATION_SCHEDULER_JAVA}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#293B59] dark:text-white">
                      Alarm, Action (Taken/Snooze/Dismiss) &amp; Boot Receivers
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(ANDROID_MEDICATION_RECEIVERS_JAVA, 'med-receivers')
                      }
                      className="text-[#647DAB] dark:text-sky-300 flex items-center gap-1 font-bold text-[11px] cursor-pointer"
                    >
                      {copiedCode === 'med-receivers' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedCode === 'med-receivers' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="p-3 rounded-xl bg-slate-900 text-[#83CFFF] font-mono text-[10px] overflow-x-auto max-h-56">
                    {ANDROID_MEDICATION_RECEIVERS_JAVA}
                  </pre>
                </div>
              </div>
            )}

            {androidTab === 'compose' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#293B59] dark:text-white">
                    MainActivity.kt (com.findly.app)
                  </span>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-[#83CFFF] font-mono text-[10px] overflow-x-auto max-h-56">
{`package com.findly.app

import androidx.compose.material3.*
import androidx.compose.runtime.*

@Composable
fun FindlyDashboard(userName: String = "Dhairya") {
    Column {
        Text(
            text = "Welcome back, $userName!",
            style = MaterialTheme.typography.headlineMedium
        )
        Text(
            text = "Liquid Chrome & Feature-Themed Vault Ready",
            style = MaterialTheme.typography.bodyMedium
        )
    }
}`}
                </pre>
              </div>
            )}

            {androidTab === 'room' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#293B59] dark:text-white">
                    Room Database Schema (com.findly.app.data)
                  </span>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-[#83CFFF] font-mono text-[10px] overflow-x-auto max-h-56">
{`package com.findly.app.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "belongings")
data class BelongingEntity(
    @PrimaryKey val id: String,
    val name: String,
    val photoUri: String,
    val lastKnownLocation: String,
    val category: String,
    val lastUpdated: Long
)

@Dao
interface BelongingDao {
    @Query("SELECT * FROM belongings ORDER BY lastUpdated DESC")
    fun getAll(): Flow<List<BelongingEntity>>
}`}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
