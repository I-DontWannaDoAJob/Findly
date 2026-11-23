import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Palette,
  Sparkles,
  Sliders,
  Type,
  Smartphone,
  RotateCcw,
  Save,
  X,
  Home,
  Package,
  BookOpen,
  Settings,
  Mic,
  Search,
  Pill,
  Award,
  Sun,
  Moon,
  Eye,
  Compass,
  Volume2,
  Play,
  Layers,
  LayoutGrid,
  AlertTriangle,
} from 'lucide-react';
import {
  AnimationLevel,
  AppearancePrefs,
  CardStyleOption,
  FontSizeOption,
  NavStyleOption,
  ThemePalette,
} from '../types';
import {
  applyAppearancePrefs,
  CUSTOM_COLOUR_PRESETS,
  DEFAULT_APPEARANCE_PREFS,
  getAppearancePrefs,
  READY_MADE_THEMES,
  resetAppearancePrefs,
  resolveAppearanceTokens,
  saveAppearancePrefs,
} from '../services/appearanceService';
import { recordPersonalisationUpdate } from '../services/progressService';
import { playSuccessChime, playTapSound, playWaterDropSound } from '../utils/audio';

interface AppearanceStudioViewProps {
  onBack: () => void;
}

type StudioCategory = 'themes' | 'colours' | 'motion' | 'display';
type PreviewScreen = 'home' | 'buttons' | 'cards' | 'navigation' | 'settings';

const COLOUR_FIELDS: {
  key: keyof ThemePalette;
  label: string;
  description: string;
}[] = [
  {
    key: 'primary',
    label: 'Primary Colour',
    description: 'Headings, active icons & main brand identity',
  },
  {
    key: 'secondary',
    label: 'Secondary Colour',
    description: 'Supporting labels, chrome tones & dividers',
  },
  {
    key: 'accent',
    label: 'Accent Colour',
    description: 'Highlights, glowing rings & ambient mesh tint',
  },
  {
    key: 'background',
    label: 'Background Colour',
    description: 'Main app canvas (auto-adapts light/dark text)',
  },
  {
    key: 'button',
    label: 'Button Colour',
    description: 'Primary buttons, Save actions & active tabs',
  },
];

const ANIMATION_OPTIONS: {
  id: AnimationLevel;
  title: string;
  subtitle: string;
  timing: string;
}[] = [
  {
    id: 'none',
    title: 'No Animations',
    subtitle: 'Instant screen changes with zero motion or shimmer',
    timing: '0ms · Maximum calm',
  },
  {
    id: 'subtle',
    title: 'Subtle Animations',
    subtitle: 'Gentle opacity fades with quiet visual transitions',
    timing: '140ms · Soft fade',
  },
  {
    id: 'smooth',
    title: 'Smooth Animations',
    subtitle: 'Balanced Liquid Chrome glides and gentle highlights',
    timing: '240ms · Balanced',
  },
  {
    id: 'expressive',
    title: 'Expressive Animations',
    subtitle: 'Springy tactile lifts, shimmer waves & vibrant glows',
    timing: '340ms · Lively',
  },
];

export const AppearanceStudioView: React.FC<AppearanceStudioViewProps> = ({
  onBack,
}) => {
  const savedPrefsRef = useRef<AppearancePrefs>(getAppearancePrefs());
  const committedRef = useRef<boolean>(false);

  const [draft, setDraft] = useState<AppearancePrefs>(() => savedPrefsRef.current);
  const [activeCategory, setActiveCategory] = useState<StudioCategory>('themes');
  const [previewScreen, setPreviewScreen] = useState<PreviewScreen>('home');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [motionDemoTick, setMotionDemoTick] = useState(0);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const tokens = useMemo(() => resolveAppearanceTokens(draft), [draft]);

  const hasUnsavedChanges = useMemo(() => {
    return JSON.stringify(draft) !== JSON.stringify(savedPrefsRef.current);
  }, [draft]);

  // Apply live preview immediately across Findly while editing; revert if user leaves without saving
  useEffect(() => {
    applyAppearancePrefs(draft);
  }, [draft]);

  useEffect(() => {
    return () => {
      if (!committedRef.current) {
        applyAppearancePrefs(savedPrefsRef.current);
      }
    };
  }, []);

  const handleSelectPresetTheme = (presetId: (typeof READY_MADE_THEMES)[number]['id']) => {
    playWaterDropSound();
    const theme = READY_MADE_THEMES.find((t) => t.id === presetId);
    if (!theme) return;
    committedRef.current = false;
    setDraft((prev) => ({
      ...prev,
      themeId: theme.id,
      customColors: { ...theme.palette },
      cardStyle: theme.defaultCardStyle || prev.cardStyle,
    }));
  };

  const handleUpdateCustomColour = (key: keyof ThemePalette, value: string) => {
    committedRef.current = false;
    setDraft((prev) => ({
      ...prev,
      themeId: 'custom',
      customColors: {
        ...prev.customColors,
        [key]: value.toUpperCase(),
      },
    }));
  };

  const handleApplyColourPreset = (palette: ThemePalette) => {
    playWaterDropSound();
    committedRef.current = false;
    setDraft((prev) => ({
      ...prev,
      themeId: 'custom',
      customColors: { ...palette },
    }));
  };

  const handleResetCustomColours = () => {
    playTapSound();
    committedRef.current = false;
    const baseTheme =
      READY_MADE_THEMES.find((t) => t.id === draft.themeId) || READY_MADE_THEMES[0];
    setDraft((prev) => ({
      ...prev,
      themeId: 'liquid-chrome',
      customColors: { ...baseTheme.palette },
    }));
  };

  const handleSaveChanges = () => {
    const saved = saveAppearancePrefs(draft);
    savedPrefsRef.current = saved;
    committedRef.current = true;
    playSuccessChime();
    recordPersonalisationUpdate(
      `Applied ${tokens.themeName} theme (${draft.cardStyle} cards, ${draft.navStyle} nav)`
    );
    setBannerMessage(`Saved "${tokens.themeName}" appearance across all of Findly.`);
    window.setTimeout(() => setBannerMessage(null), 3500);
  };

  const handleCancelChanges = () => {
    playTapSound();
    const restored = savedPrefsRef.current;
    setDraft(restored);
    applyAppearancePrefs(restored);
    setBannerMessage('Reverted unsaved appearance preview.');
    window.setTimeout(() => setBannerMessage(null), 2600);
  };

  const handleConfirmResetDefault = () => {
    const defaults = resetAppearancePrefs();
    savedPrefsRef.current = defaults;
    committedRef.current = true;
    setDraft(defaults);
    setShowResetConfirm(false);
    playWaterDropSound();
    recordPersonalisationUpdate('Reset Appearance Studio to Liquid Chrome default');
    setBannerMessage('Appearance reset to Liquid Chrome default. Memories & data untouched.');
    window.setTimeout(() => setBannerMessage(null), 3500);
  };

  const fontScalePreviewMultiplier =
    draft.fontSize === 'small'
      ? 0.9
      : draft.fontSize === 'large'
        ? 1.1
        : draft.fontSize === 'extra-large'
          ? 1.2
          : 1;

  const previewCardRadiusClass =
    draft.cardStyle === 'minimal'
      ? 'rounded-xl'
      : draft.cardStyle === 'rounded'
        ? 'rounded-[26px]'
        : 'rounded-2xl';

  return (
    <div className="space-y-5 pb-28 findly-page-enter">
      {/* Studio Top Command Header */}
      <section className="liquid-glass-elevated p-5 sm:p-6 border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                playTapSound();
                if (!committedRef.current) {
                  applyAppearancePrefs(savedPrefsRef.current);
                }
                onBack();
              }}
              className="w-10 h-10 rounded-2xl liquid-glass flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Back to Settings"
              title="Back to Settings"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight truncate">
                  Appearance Studio
                </h1>
                <span
                  className="text-xs font-semibold px-2.5 py-0.5 rounded-full border"
                  style={{
                    backgroundColor: `${tokens.palette.accent}22`,
                    borderColor: tokens.borderStrong,
                    color: tokens.primaryReadable,
                  }}
                >
                  {tokens.themeName}
                </span>
              </div>
              <p className="text-xs sm:text-sm mt-0.5" style={{ color: tokens.textMuted }}>
                Personalise colours, animations, typography, cards &amp; navigation live — free for everyone
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playTapSound();
                setShowResetConfirm(true);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl liquid-glass text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Default</span>
            </button>

            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={handleCancelChanges}
                className="min-h-[40px] px-3.5 py-2 rounded-2xl liquid-glass text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveChanges}
              className="findly-ripple findly-theme-primary-btn min-h-[40px] px-4 py-2 rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{hasUnsavedChanges ? 'Save Changes' : 'Saved'}</span>
            </button>
          </div>
        </div>

        {/* Unsaved / Confirmation Notice */}
        {bannerMessage && (
          <div
            className="mt-4 p-3 rounded-2xl border flex items-center justify-between gap-2 text-xs font-bold findly-success-pop"
            style={{
              backgroundColor: `${tokens.palette.accent}1f`,
              borderColor: tokens.borderStrong,
            }}
          >
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" style={{ color: tokens.primaryReadable }} />
              <span>{bannerMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="p-1 rounded-lg cursor-pointer"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Reset Confirmation Dialog */}
        {showResetConfirm && (
          <div
            className="mt-4 p-4 rounded-2xl border space-y-3 findly-page-enter"
            style={{
              backgroundColor: tokens.isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)',
              borderColor: tokens.borderStrong,
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-black">Reset Appearance to Liquid Chrome Default?</h3>
                <p className="text-xs mt-0.5" style={{ color: tokens.textMuted }}>
                  Only your visual theme, colours, card shape, font size, and navigation layout will be restored. Your saved memories, belongings, medication schedules, and achievement badges stay completely safe.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl liquid-glass text-xs font-bold cursor-pointer"
              >
                Keep Current Look
              </button>
              <button
                type="button"
                onClick={handleConfirmResetDefault}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        )}

        {/* Category Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5 pt-4 border-t border-slate-300/40 dark:border-slate-700/60">
          {[
            { id: 'themes' as const, label: 'Ready-Made Themes', icon: Sparkles },
            { id: 'colours' as const, label: 'Colour Builder', icon: Palette },
            { id: 'motion' as const, label: 'Animations', icon: Sliders },
            { id: 'display' as const, label: 'Font & Display', icon: Type },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playTapSound();
                  setActiveCategory(tab.id);
                }}
                className={`min-h-[42px] px-3 py-2 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap ${
                  active ? 'findly-theme-primary-btn shadow-md' : 'liquid-glass'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split Studio Grid: Controls (Left) + Sticky Interactive Live Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Active Category Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. READY-MADE THEMES */}
          {activeCategory === 'themes' && (
            <section className="liquid-glass p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-black">Choose a Signature Theme</h2>
                  <p className="text-xs" style={{ color: tokens.textMuted }}>
                    Each theme transforms backgrounds, glass cards, buttons, navigation, and highlights
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums" style={{ color: tokens.textMuted }}>
                  {READY_MADE_THEMES.length} themes
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {READY_MADE_THEMES.map((theme) => {
                  const selected = draft.themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => handleSelectPresetTheme(theme.id)}
                      className={`group relative text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        selected ? 'ring-2 scale-[1.01]' : 'hover:scale-[1.01]'
                      }`}
                      style={{
                        backgroundColor: theme.palette.background,
                        color: theme.isDark ? '#F8FAFC' : '#172439',
                        borderColor: selected ? theme.palette.accent : `${theme.palette.secondary}44`,
                        boxShadow: selected
                          ? `0 12px 28px -6px ${theme.palette.accent}55, 0 0 0 2px ${theme.palette.accent}`
                          : '0 6px 18px -6px rgba(15, 23, 42, 0.12)',
                      }}
                    >
                      {/* Miniature preview header strip inside card */}
                      <div
                        className="rounded-xl p-2.5 mb-3 border flex items-center justify-between gap-2"
                        style={{
                          background: theme.isDark
                            ? 'rgba(30, 41, 59, 0.85)'
                            : 'rgba(255, 255, 255, 0.88)',
                          borderColor: `${theme.palette.secondary}35`,
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0"
                            style={{
                              backgroundColor: theme.palette.button,
                              color: '#FFFFFF',
                            }}
                          >
                            F
                          </div>
                          <div className="min-w-0">
                            <div className="h-2 w-14 rounded-full mb-1" style={{ backgroundColor: theme.palette.primary }} />
                            <div className="h-1.5 w-10 rounded-full opacity-55" style={{ backgroundColor: theme.palette.secondary }} />
                          </div>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded-lg text-[10px] font-black"
                          style={{
                            backgroundColor: theme.palette.button,
                            color: '#FFFFFF',
                          }}
                        >
                          Action
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-black">{theme.name}</span>
                            {theme.isDark ? (
                              <Moon className="w-3.5 h-3.5 opacity-75" />
                            ) : (
                              <Sun className="w-3.5 h-3.5 opacity-75" />
                            )}
                          </div>
                          <p className="text-[11px] opacity-80 mt-0.5 leading-snug">
                            {theme.tagline}
                          </p>
                        </div>

                        {selected && (
                          <div
                            className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 shadow-sm"
                            style={{
                              backgroundColor: theme.palette.button,
                              color: '#FFFFFF',
                            }}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>

                      {/* Swatch Strip */}
                      <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-current/10">
                        <div className="flex items-center gap-1.5">
                          {theme.previewSwatches.map((hex, i) => (
                            <span
                              key={`${theme.id}-${i}`}
                              className="w-4 h-4 rounded-full border border-black/15 shadow-xs"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-bold opacity-75">
                          {selected ? 'Active' : 'Preview'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2. CUSTOM COLOUR BUILDER */}
          {activeCategory === 'colours' && (
            <section className="liquid-glass p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-black">Custom Colour Builder</h2>
                  <p className="text-xs" style={{ color: tokens.textMuted }}>
                    Design your personal palette — Findly protects text legibility automatically
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetCustomColours}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl liquid-glass text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Colours</span>
                </button>
              </div>

              {/* Quick Colour Presets */}
              <div className="space-y-2">
                <span className="text-xs font-extrabold block">One-Tap Colour Presets</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CUSTOM_COLOUR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyColourPreset(preset.palette)}
                      className="min-h-[44px] p-2.5 rounded-2xl liquid-glass flex items-center gap-2.5 text-left cursor-pointer hover:scale-[1.01] transition"
                    >
                      <div className="flex -space-x-1 shrink-0">
                        <span
                          className="w-4 h-4 rounded-full border border-white/80"
                          style={{ backgroundColor: preset.palette.background }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-white/80"
                          style={{ backgroundColor: preset.palette.primary }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-white/80"
                          style={{ backgroundColor: preset.palette.accent }}
                        />
                      </div>
                      <span className="text-xs font-bold truncate">{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 5 Custom Colour Pickers */}
              <div className="space-y-3">
                {COLOUR_FIELDS.map((field) => {
                  const value = draft.customColors[field.key];
                  return (
                    <div
                      key={field.key}
                      className="p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3"
                      style={{
                        backgroundColor: tokens.isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.72)',
                        borderColor: tokens.borderStrong,
                      }}
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-black block">{field.label}</span>
                        <span className="text-[11px]" style={{ color: tokens.textMuted }}>
                          {field.description}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label
                          className="relative w-10 h-10 rounded-xl border shadow-sm cursor-pointer overflow-hidden flex items-center justify-center"
                          style={{
                            backgroundColor: value,
                            borderColor: tokens.borderStrong,
                          }}
                          title={`Pick ${field.label}`}
                        >
                          <input
                            type="color"
                            value={value}
                            onChange={(e) => handleUpdateCustomColour(field.key, e.target.value)}
                            aria-label={field.label}
                            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                          />
                        </label>
                        <input
                          type="text"
                          value={value}
                          maxLength={7}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                              setDraft((prev) => ({
                                ...prev,
                                themeId: 'custom',
                                customColors: {
                                  ...prev.customColors,
                                  [field.key]: val.toUpperCase(),
                                },
                              }));
                            }
                          }}
                          aria-label={`${field.label} hex value`}
                          className="w-24 px-2.5 py-2 rounded-xl border text-xs font-mono font-bold uppercase focus:outline-none"
                          style={{
                            backgroundColor: tokens.isDark ? '#0F172A' : '#FFFFFF',
                            color: tokens.text,
                            borderColor: tokens.borderStrong,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Automatic Readability Guard */}
              <div
                className="p-3.5 rounded-2xl border flex items-center justify-between gap-3"
                style={{
                  backgroundColor: `${tokens.palette.accent}18`,
                  borderColor: tokens.borderStrong,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 shrink-0" style={{ color: tokens.primaryReadable }} />
                  <div>
                    <span className="text-xs font-black block">
                      Automatic Contrast Protection Active
                    </span>
                    <span className="text-[11px]" style={{ color: tokens.textMuted }}>
                      Text &amp; buttons adapt automatically for {tokens.isDark ? 'dark' : 'light'} canvases
                    </span>
                  </div>
                </div>
                <span className="text-xs font-black tabular-nums shrink-0">
                  {tokens.contrastScore}:1 Contrast
                </span>
              </div>
            </section>
          )}

          {/* 3. ANIMATION CUSTOMISATION */}
          {activeCategory === 'motion' && (
            <section className="liquid-glass p-5 space-y-5">
              <div>
                <h2 className="text-base font-black">Animation Customisation</h2>
                <p className="text-xs" style={{ color: tokens.textMuted }}>
                  Choose how energetic or calm Findly feels — animations never block taps or navigation
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ANIMATION_OPTIONS.map((opt) => {
                  const selected = draft.animationLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playTapSound();
                        committedRef.current = false;
                        setDraft((prev) => ({ ...prev, animationLevel: opt.id }));
                        setMotionDemoTick((t) => t + 1);
                      }}
                      className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                        selected ? 'findly-theme-primary-btn shadow-md' : 'liquid-glass'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black">{opt.title}</span>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </div>
                      <p className="text-xs opacity-85 mt-1 leading-snug">{opt.subtitle}</p>
                      <p className="text-[11px] font-semibold opacity-75 mt-2">{opt.timing}</p>
                    </button>
                  );
                })}
              </div>

              {/* Interactive Animation Preview Sandbox */}
              <div
                className="p-4 rounded-2xl border space-y-3"
                style={{
                  backgroundColor: tokens.isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.72)',
                  borderColor: tokens.borderStrong,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-black">Animation Preview Playground</h3>
                    <p className="text-[11px]" style={{ color: tokens.textMuted }}>
                      Test card entrance, button feedback &amp; shimmer speed before saving
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playWaterDropSound();
                      setMotionDemoTick((t) => t + 1);
                    }}
                    className="findly-theme-primary-btn min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Preview Animation</span>
                  </button>
                </div>

                <div
                  key={motionDemoTick}
                  className="p-3.5 rounded-2xl liquid-glass flex items-center justify-between gap-3 findly-page-enter"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl liquid-glass-chrome water-shimmer flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-black block">
                        House Keys · Study Desk
                      </span>
                      <span className="text-[11px]" style={{ color: tokens.textMuted }}>
                        Mode: {ANIMATION_OPTIONS.find((o) => o.id === draft.animationLevel)?.title}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => playTapSound()}
                    className="findly-ripple px-3 py-2 rounded-xl findly-theme-primary-btn text-xs font-bold cursor-pointer"
                  >
                    Tap Feel
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 4. FONT & DISPLAY SETTINGS */}
          {activeCategory === 'display' && (
            <section className="liquid-glass p-5 space-y-5">
              <div>
                <h2 className="text-base font-black">Font, Layout &amp; Display</h2>
                <p className="text-xs" style={{ color: tokens.textMuted }}>
                  Tune readability, card geometry, bottom bar style &amp; accessibility across every theme
                </p>
              </div>

              {/* Font Size */}
              <div className="space-y-2">
                <span className="text-xs font-extrabold block">Font Size</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'small', label: 'Small' },
                      { id: 'medium', label: 'Medium' },
                      { id: 'large', label: 'Large' },
                      { id: 'extra-large', label: 'Extra Large' },
                    ] as { id: FontSizeOption; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playTapSound();
                        committedRef.current = false;
                        setDraft((prev) => ({ ...prev, fontSize: opt.id }));
                      }}
                      className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                        draft.fontSize === opt.id ? 'findly-theme-primary-btn' : 'liquid-glass'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Card Style */}
              <div className="space-y-2">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Card Style</span>
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'rounded', label: 'Rounded', desc: 'Soft 28px curves' },
                      { id: 'glass', label: 'Glass', desc: 'Frosted highlights' },
                      { id: 'minimal', label: 'Minimal', desc: 'Crisp hairline' },
                    ] as { id: CardStyleOption; label: string; desc: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playTapSound();
                        committedRef.current = false;
                        setDraft((prev) => ({ ...prev, cardStyle: opt.id }));
                      }}
                      className={`p-3 rounded-2xl text-left cursor-pointer transition ${
                        draft.cardStyle === opt.id ? 'findly-theme-primary-btn' : 'liquid-glass'
                      }`}
                    >
                      <span className="text-xs font-black block">{opt.label}</span>
                      <span className="text-[10px] opacity-80">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Navigation Style */}
              <div className="space-y-2">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>Navigation Bar Style</span>
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'floating', label: 'Floating', desc: 'Pill capsule dock' },
                      { id: 'standard', label: 'Standard', desc: 'Edge-to-edge bar' },
                      { id: 'compact', label: 'Compact', desc: 'Slimmer icons' },
                    ] as { id: NavStyleOption; label: string; desc: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        playTapSound();
                        committedRef.current = false;
                        setDraft((prev) => ({ ...prev, navStyle: opt.id }));
                      }}
                      className={`p-3 rounded-2xl text-left cursor-pointer transition ${
                        draft.navStyle === opt.id ? 'findly-theme-primary-btn' : 'liquid-glass'
                      }`}
                    >
                      <span className="text-xs font-black block">{opt.label}</span>
                      <span className="text-[10px] opacity-80">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Layout Density */}
              <div className="space-y-2">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Layout Density</span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['comfortable', 'compact'] as const).map((density) => (
                    <button
                      key={density}
                      type="button"
                      onClick={() => {
                        playTapSound();
                        committedRef.current = false;
                        setDraft((prev) => ({ ...prev, layoutDensity: density }));
                      }}
                      className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold capitalize cursor-pointer transition ${
                        draft.layoutDensity === density ? 'findly-theme-primary-btn' : 'liquid-glass'
                      }`}
                    >
                      {density}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accessibility Safeguards Available Across Every Theme */}
              <div className="pt-3 border-t border-slate-300/40 dark:border-slate-700/60 space-y-2.5">
                <span className="text-xs font-black block">
                  Accessibility Safeguards (Active in Every Theme)
                </span>

                {[
                  {
                    key: 'highContrast' as const,
                    label: 'High Contrast Clarity',
                    desc: 'Stronger borders & sharper foreground text',
                    icon: Eye,
                  },
                  {
                    key: 'largeButtons' as const,
                    label: 'Larger Touch Buttons',
                    desc: 'Minimum 48px tap targets across Findly',
                    icon: Sparkles,
                  },
                  {
                    key: 'simpleNav' as const,
                    label: 'Simple Navigation Labels',
                    desc: 'Always keep bottom navigation labels visible',
                    icon: Compass,
                  },
                  {
                    key: 'soundEffects' as const,
                    label: 'Gentle Tap Sound Effects',
                    desc: 'Soft audio feedback when saving or tapping',
                    icon: Volume2,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const checked = draft[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      onClick={() => {
                        playTapSound();
                        committedRef.current = false;
                        setDraft((prev) => ({ ...prev, [item.key]: !prev[item.key] }));
                      }}
                      className="w-full p-3 rounded-2xl liquid-glass flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" style={{ color: tokens.primaryReadable }} />
                        <div className="min-w-0">
                          <span className="text-xs font-bold block">{item.label}</span>
                          <span className="text-[11px] block truncate" style={{ color: tokens.textMuted }}>
                            {item.desc}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                          checked ? '' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                        style={checked ? { backgroundColor: tokens.buttonBg } : undefined}
                      >
                        <span
                          className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            checked ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Multi-Screen Interactive Live Preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <section className="liquid-glass-elevated p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" style={{ color: tokens.primaryReadable }} />
                <div>
                  <h2 className="text-sm font-black">Live Interactive Preview</h2>
                  <p className="text-[11px]" style={{ color: tokens.textMuted }}>
                    {tokens.themeName} · {draft.cardStyle} cards · {draft.navStyle} nav
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold tabular-nums" style={{ color: tokens.primaryReadable }}>
                {tokens.contrastScore}:1
              </span>
            </div>

            {/* Preview Screen Switcher */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1 rounded-2xl border border-slate-300/40 dark:border-slate-700/60">
              {(
                [
                  { id: 'home', label: 'Home' },
                  { id: 'buttons', label: 'Buttons' },
                  { id: 'cards', label: 'Cards' },
                  { id: 'navigation', label: 'Nav' },
                  { id: 'settings', label: 'Settings' },
                ] as { id: PreviewScreen; label: string }[]
              ).map((scr) => (
                <button
                  key={scr.id}
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setPreviewScreen(scr.id);
                  }}
                  className={`flex-1 min-w-[54px] py-1.5 px-2 rounded-xl text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap ${
                    previewScreen === scr.id ? 'findly-theme-primary-btn' : ''
                  }`}
                >
                  {scr.label}
                </button>
              ))}
            </div>

            {/* Interactive Phone Canvas Preview */}
            <div
              className="relative overflow-hidden rounded-[28px] border-2 p-3.5 min-h-[340px] flex flex-col justify-between transition-all"
              style={{
                backgroundColor: tokens.bg,
                backgroundImage: tokens.bgMesh,
                borderColor: tokens.borderStrong,
                color: tokens.text,
                fontSize: `${13 * fontScalePreviewMultiplier}px`,
              }}
            >
              {/* Preview Top Header Bar */}
              <div
                className="rounded-2xl px-3 py-2 flex items-center justify-between border mb-3"
                style={{
                  background: tokens.topbarBg,
                  borderColor: tokens.borderStrong,
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs"
                    style={{
                      background: tokens.chromeGradient,
                      color: tokens.chromeText,
                    }}
                  >
                    F
                  </div>
                  <div>
                    <div className="text-xs font-black leading-tight">Findly</div>
                    <div className="text-[9px] leading-tight" style={{ color: tokens.textMuted }}>
                      {tokens.themeName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${tokens.palette.accent}28`, color: tokens.primaryReadable }}
                  >
                    <Mic className="w-3 h-3" />
                  </span>
                  <span
                    className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: tokens.buttonBg, color: tokens.buttonText }}
                  >
                    <Search className="w-3 h-3" />
                  </span>
                </div>
              </div>

              {/* Preview Screen Body */}
              <div className="flex-1 space-y-2.5">
                {previewScreen === 'home' && (
                  <>
                    <div
                      className={`p-3 border ${previewCardRadiusClass}`}
                      style={{
                        background: tokens.surfaceElevated,
                        borderColor: tokens.borderStrong,
                        boxShadow: tokens.shadowCard,
                      }}
                    >
                      <div className="text-[10px] font-bold" style={{ color: tokens.secondaryReadable }}>
                        Good Morning · Your Daily Overview
                      </div>
                      <div className="text-sm font-black mt-0.5">
                        Welcome back, Dhairya
                      </div>
                      <div className="flex items-center gap-2 mt-2.5">
                        <button
                          type="button"
                          onClick={() => playTapSound()}
                          className="px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer"
                          style={{
                            backgroundColor: tokens.buttonBg,
                            color: tokens.buttonText,
                          }}
                        >
                          Quick Capture
                        </button>
                        <button
                          type="button"
                          onClick={() => playTapSound()}
                          className="px-3 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer"
                          style={{
                            borderColor: tokens.borderStrong,
                            color: tokens.primaryReadable,
                          }}
                        >
                          Find Item
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: 'House Keys', sub: 'Study Table' },
                        { label: 'Morning Vitamin', sub: '8:00 AM · Next' },
                      ].map((card) => (
                        <div
                          key={card.label}
                          className={`p-2.5 border ${previewCardRadiusClass}`}
                          style={{
                            background: tokens.surface,
                            borderColor: tokens.borderStrong,
                          }}
                        >
                          <div className="text-xs font-black truncate">{card.label}</div>
                          <div className="text-[10px] truncate" style={{ color: tokens.textMuted }}>
                            {card.sub}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {previewScreen === 'buttons' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: 'Voice Assistant', icon: Mic },
                        { label: 'Smart Search', icon: Search },
                        { label: 'Medications', icon: Pill },
                        { label: 'My Progress', icon: Award },
                      ].map((btn) => {
                        const Icon = btn.icon;
                        return (
                          <button
                            key={btn.label}
                            type="button"
                            onClick={() => playTapSound()}
                            className={`p-2.5 border flex items-center gap-2 text-left cursor-pointer ${previewCardRadiusClass}`}
                            style={{
                              background: tokens.surface,
                              borderColor: tokens.borderStrong,
                            }}
                          >
                            <span
                              className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: tokens.buttonBg,
                                color: tokens.buttonText,
                              }}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-[11px] font-black truncate">{btn.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => playWaterDropSound()}
                      className="w-full py-2.5 rounded-2xl text-xs font-black cursor-pointer"
                      style={{
                        background: tokens.chromeGradient,
                        color: tokens.chromeText,
                      }}
                    >
                      Save New Memory
                    </button>
                  </div>
                )}

                {previewScreen === 'cards' && (
                  <div
                    className={`p-3.5 border space-y-2 ${previewCardRadiusClass}`}
                    style={{
                      background: tokens.surfaceElevated,
                      borderColor: tokens.borderStrong,
                      boxShadow: tokens.shadowCard,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">Reading Glasses</span>
                      <span
                        className="px-2 py-0.5 rounded-lg text-[10px] font-black"
                        style={{
                          backgroundColor: `${tokens.palette.accent}28`,
                          color: tokens.primaryReadable,
                        }}
                      >
                        Safe Spot
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed" style={{ color: tokens.textMuted }}>
                      Kept inside the silver velvet case beside your bedside lamp.
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-current/10 text-[10px]">
                      <span>Card: {draft.cardStyle}</span>
                      <span>Font: {draft.fontSize}</span>
                    </div>
                  </div>
                )}

                {previewScreen === 'navigation' && (
                  <div className="space-y-2.5">
                    <div
                      className={`p-3 border ${previewCardRadiusClass}`}
                      style={{
                        background: tokens.surface,
                        borderColor: tokens.borderStrong,
                      }}
                    >
                      <div className="text-xs font-black">Navigation Preview</div>
                      <p className="text-[11px] mt-1" style={{ color: tokens.textMuted }}>
                        Active style: <strong className="capitalize">{draft.navStyle}</strong> · Density:{' '}
                        <strong className="capitalize">{draft.layoutDensity}</strong>
                      </p>
                    </div>
                  </div>
                )}

                {previewScreen === 'settings' && (
                  <div
                    className={`p-3 border space-y-2 ${previewCardRadiusClass}`}
                    style={{
                      background: tokens.surfaceElevated,
                      borderColor: tokens.borderStrong,
                    }}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>High Contrast Borders</span>
                      <span>{draft.highContrast ? 'ON' : 'OFF'}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>Larger Touch Targets</span>
                      <span>{draft.largeButtons ? 'ON' : 'OFF'}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>Animation Mode</span>
                      <span className="capitalize">{draft.animationLevel}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Preview Bottom Nav Dock (reflects Floating / Standard / Compact) */}
              <div
                className={`mt-3 border flex items-center justify-around px-2 ${
                  draft.navStyle === 'standard'
                    ? '-mx-3.5 -mb-3.5 rounded-t-2xl py-2.5'
                    : draft.navStyle === 'compact'
                      ? 'rounded-full py-1.5 mx-2'
                      : 'rounded-full py-2'
                }`}
                style={{
                  background: tokens.navBg,
                  borderColor: tokens.borderStrong,
                }}
              >
                {[
                  { icon: Home, label: 'Home', active: true },
                  { icon: Package, label: 'Items', active: false },
                  { icon: BookOpen, label: 'Vault', active: false },
                  { icon: Settings, label: 'Studio', active: false },
                ].map((nav) => {
                  const Icon = nav.icon;
                  return (
                    <div key={nav.label} className="flex flex-col items-center gap-0.5">
                      <span
                        className="p-1 rounded-lg"
                        style={
                          nav.active
                            ? { backgroundColor: `${tokens.palette.accent}33`, color: tokens.primaryReadable }
                            : { color: tokens.textMuted }
                        }
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      {(draft.navStyle !== 'compact' || draft.simpleNav) && (
                        <span
                          className="text-[9px] font-bold"
                          style={{ color: nav.active ? tokens.primaryReadable : tokens.textMuted }}
                        >
                          {nav.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Quick Save / Reset Bar inside Preview Card */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-medium" style={{ color: tokens.textMuted }}>
                {hasUnsavedChanges
                  ? 'Previewing live across Findly'
                  : 'All changes saved locally'}
              </span>
              <button
                type="button"
                onClick={handleSaveChanges}
                className="findly-theme-primary-btn px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Theme</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
