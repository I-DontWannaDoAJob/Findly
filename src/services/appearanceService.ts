import {
  AccessibilityPrefs,
  AnimationLevel,
  AppearancePrefs,
  CardStyleOption,
  FontSizeOption,
  NavStyleOption,
  ThemePalette,
  ThemePresetId,
} from '../types';
import { getAccessibilityPrefs } from '../utils/accessibility';

export const APPEARANCE_STORAGE_KEY = 'findly_appearance_prefs';
const ACCESSIBILITY_STORAGE_KEY = 'findly_accessibility_prefs';

export interface ReadyMadeTheme {
  id: Exclude<ThemePresetId, 'custom'>;
  name: string;
  tagline: string;
  personality: string;
  isDark: boolean;
  palette: ThemePalette;
  defaultCardStyle?: CardStyleOption;
  previewSwatches: [string, string, string, string];
}

export const READY_MADE_THEMES: ReadyMadeTheme[] = [
  {
    id: 'liquid-chrome',
    name: 'Liquid Chrome',
    tagline: 'Pearl white, metallic silver, icy blue & lavender',
    personality: 'Signature frosted glass with cool metallic highlights',
    isDark: false,
    palette: {
      primary: '#293B59',
      secondary: '#647DAB',
      accent: '#83CFFF',
      background: '#FAFCFF',
      button: '#293B59',
    },
    previewSwatches: ['#FAFCFF', '#DCE5F2', '#83CFFF', '#B9B5FF'],
  },
  {
    id: 'midnight',
    name: 'Midnight',
    tagline: 'Deep navy, obsidian & electric blue',
    personality: 'Calm low-glare night vault with sharp electric focus',
    isDark: true,
    palette: {
      primary: '#38BDF8',
      secondary: '#818CF8',
      accent: '#0EA5E9',
      background: '#070D19',
      button: '#0284C7',
    },
    previewSwatches: ['#070D19', '#0F172A', '#38BDF8', '#818CF8'],
  },
  {
    id: 'aurora',
    name: 'Aurora',
    tagline: 'Cosmic violet, luminous cyan & holographic glow',
    personality: 'Ethereal polar light gradients with iridescent sheen',
    isDark: true,
    palette: {
      primary: '#C084FC',
      secondary: '#22D3EE',
      accent: '#E879F9',
      background: '#0C081E',
      button: '#7C3AED',
    },
    previewSwatches: ['#0C081E', '#7C3AED', '#22D3EE', '#E879F9'],
  },
  {
    id: 'emerald',
    name: 'Emerald',
    tagline: 'Premium emerald green & soft botanical mint',
    personality: 'Fresh, restorative clarity with gentle sage surfaces',
    isDark: false,
    palette: {
      primary: '#065F46',
      secondary: '#047857',
      accent: '#34D399',
      background: '#F3FBF7',
      button: '#059669',
    },
    previewSwatches: ['#F3FBF7', '#A7F3D0', '#059669', '#065F46'],
  },
  {
    id: 'sunset',
    name: 'Sunset',
    tagline: 'Warm apricot, sunlit coral & metallic gold',
    personality: 'Inviting golden-hour warmth with crisp legibility',
    isDark: false,
    palette: {
      primary: '#9A3412',
      secondary: '#EA580C',
      accent: '#F59E0B',
      background: '#FFF8F1',
      button: '#EA580C',
    },
    previewSwatches: ['#FFF8F1', '#FED7AA', '#F97316', '#F59E0B'],
  },
  {
    id: 'rose-gold',
    name: 'Rose Gold',
    tagline: 'Blush pearl, warm champagne & metallic gold',
    personality: 'Refined satin warmth with soft metallic rose highlights',
    isDark: false,
    palette: {
      primary: '#881337',
      secondary: '#BE185D',
      accent: '#D97706',
      background: '#FFF7FA',
      button: '#BE185D',
    },
    previewSwatches: ['#FFF7FA', '#FCE7F3', '#EC4899', '#D97706'],
  },
  {
    id: 'arctic',
    name: 'Arctic',
    tagline: 'Glacier frost white, ice cyan & platinum mist',
    personality: 'Crisp high-altitude ice reflections and airy precision',
    isDark: false,
    palette: {
      primary: '#0F2942',
      secondary: '#0284C7',
      accent: '#38BDF8',
      background: '#F5FAFF',
      button: '#0369A1',
    },
    previewSwatches: ['#F5FAFF', '#E0F2FE', '#38BDF8', '#0F2942'],
  },
  {
    id: 'minimal',
    name: 'Minimal',
    tagline: 'Pure white, soft slate grey & clean ink typography',
    personality: 'Quiet distraction-free surfaces with hairline discipline',
    isDark: false,
    palette: {
      primary: '#111827',
      secondary: '#4B5563',
      accent: '#2563EB',
      background: '#FFFFFF',
      button: '#111827',
    },
    defaultCardStyle: 'minimal',
    previewSwatches: ['#FFFFFF', '#F3F4F6', '#4B5563', '#111827'],
  },
];

export interface CustomColorPreset {
  id: string;
  name: string;
  palette: ThemePalette;
}

export const CUSTOM_COLOUR_PRESETS: CustomColorPreset[] = [
  {
    id: 'ocean-ink',
    name: 'Ocean Ink',
    palette: {
      primary: '#1E3A5F',
      secondary: '#3B82F6',
      accent: '#06B6D4',
      background: '#F4F9FF',
      button: '#1D4ED8',
    },
  },
  {
    id: 'lavender-mist',
    name: 'Lavender Mist',
    palette: {
      primary: '#4C1D95',
      secondary: '#7C3AED',
      accent: '#C084FC',
      background: '#F9F7FF',
      button: '#6D28D9',
    },
  },
  {
    id: 'forest-sage',
    name: 'Forest Sage',
    palette: {
      primary: '#14532D',
      secondary: '#15803D',
      accent: '#4ADE80',
      background: '#F4FAF5',
      button: '#166534',
    },
  },
  {
    id: 'deep-obsidian',
    name: 'Deep Obsidian',
    palette: {
      primary: '#38BDF8',
      secondary: '#A78BFA',
      accent: '#2DD4BF',
      background: '#0B1120',
      button: '#0284C7',
    },
  },
  {
    id: 'warm-sand',
    name: 'Warm Sandstone',
    palette: {
      primary: '#78350F',
      secondary: '#B45309',
      accent: '#F59E0B',
      background: '#FFFDF7',
      button: '#92400E',
    },
  },
  {
    id: 'berry-velvet',
    name: 'Berry Velvet',
    palette: {
      primary: '#F472B6',
      secondary: '#C084FC',
      accent: '#FB7185',
      background: '#170B1E',
      button: '#DB2777',
    },
  },
];

export const DEFAULT_APPEARANCE_PREFS: AppearancePrefs = {
  themeId: 'liquid-chrome',
  customColors: {
    primary: '#293B59',
    secondary: '#647DAB',
    accent: '#83CFFF',
    background: '#FAFCFF',
    button: '#293B59',
  },
  animationLevel: 'smooth',
  fontSize: 'medium',
  cardStyle: 'glass',
  navStyle: 'floating',
  layoutDensity: 'comfortable',
  highContrast: false,
  largeButtons: false,
  simpleNav: false,
  soundEffects: true,
};

// ============================================================================
// Colour & WCAG Contrast Utilities
// ============================================================================

export function normalizeHex(hex: string, fallback = '#293B59'): string {
  const cleaned = (hex || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeHex(hex);
  const num = parseInt(safe.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(a.r * (1 - w) + b.r * w);
  const g = Math.round(a.g * (1 - w) + b.g * w);
  const bl = Math.round(a.b * (1 - w) + b.b * w);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickReadableText(bgHex: string, lightText = '#F8FAFC', darkText = '#0F172A'): string {
  const cLight = getContrastRatio(bgHex, lightText);
  const cDark = getContrastRatio(bgHex, darkText);
  return cLight >= cDark ? lightText : darkText;
}

export function isColorDark(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.32;
}

// Ensure accent or primary text over the active canvas stays legible
export function ensureReadableForeground(fgHex: string, bgHex: string, minRatio = 4.2): string {
  if (getContrastRatio(fgHex, bgHex) >= minRatio) {
    return normalizeHex(fgHex);
  }
  const bgIsDark = isColorDark(bgHex);
  const target = bgIsDark ? '#FFFFFF' : '#0F172A';
  for (let step = 0.2; step <= 1.0; step += 0.15) {
    const candidate = mixHex(fgHex, target, step);
    if (getContrastRatio(candidate, bgHex) >= minRatio) {
      return candidate;
    }
  }
  return target;
}

export interface ResolvedAppearanceTokens {
  themeName: string;
  isDark: boolean;
  palette: ThemePalette;
  bg: string;
  bgMesh: string;
  surface: string;
  surfaceElevated: string;
  surfaceSolid: string;
  navBg: string;
  topbarBg: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  primaryReadable: string;
  secondaryReadable: string;
  buttonBg: string;
  buttonBgHover: string;
  buttonText: string;
  chromeGradient: string;
  chromeText: string;
  shadowCard: string;
  shadowGlow: string;
  cardRadius: string;
  contrastScore: number;
}

export function getActivePalette(prefs: AppearancePrefs): {
  name: string;
  palette: ThemePalette;
} {
  if (prefs.themeId === 'custom') {
    return {
      name: 'Custom Studio',
      palette: {
        primary: normalizeHex(prefs.customColors.primary, '#293B59'),
        secondary: normalizeHex(prefs.customColors.secondary, '#647DAB'),
        accent: normalizeHex(prefs.customColors.accent, '#83CFFF'),
        background: normalizeHex(prefs.customColors.background, '#FAFCFF'),
        button: normalizeHex(prefs.customColors.button, '#293B59'),
      },
    };
  }
  const preset =
    READY_MADE_THEMES.find((t) => t.id === prefs.themeId) || READY_MADE_THEMES[0];
  return {
    name: preset.name,
    palette: preset.palette,
  };
}

export function resolveAppearanceTokens(prefs: AppearancePrefs): ResolvedAppearanceTokens {
  const { name, palette } = getActivePalette(prefs);
  const bg = palette.background;
  const dark = isColorDark(bg);

  const text = dark ? '#F8FAFC' : '#172439';
  const textMuted = dark
    ? ensureReadableForeground('#CBD5E1', bg, 4.5)
    : ensureReadableForeground('#475D7D', bg, 4.5);

  const primaryReadable = ensureReadableForeground(palette.primary, bg, 4.5);
  const secondaryReadable = ensureReadableForeground(palette.secondary, bg, 3.6);
  const buttonBg = palette.button;
  const buttonBgHover = dark ? mixHex(buttonBg, '#FFFFFF', 0.12) : mixHex(buttonBg, '#000000', 0.14);
  const buttonText = pickReadableText(buttonBg, '#FFFFFF', '#0F172A');

  const chromeEnd = mixHex(palette.primary, palette.secondary, 0.45);
  const chromeGradient = `linear-gradient(135deg, ${buttonBg} 0%, ${chromeEnd} 55%, ${palette.accent} 100%)`;
  const chromeText = pickReadableText(mixHex(buttonBg, chromeEnd, 0.4), '#FFFFFF', '#0F172A');

  const surfaceBase = dark
    ? mixHex(bg, '#1E293B', 0.55)
    : mixHex(bg, '#FFFFFF', 0.72);
  const surface =
    prefs.cardStyle === 'minimal'
      ? dark
        ? hexToRgba(surfaceBase, 0.96)
        : '#FFFFFF'
      : dark
        ? `linear-gradient(135deg, ${hexToRgba(mixHex(bg, '#1E293B', 0.65), 0.92)} 0%, ${hexToRgba(bg, 0.88)} 100%)`
        : `linear-gradient(135deg, rgba(255,255,255,0.95) 0%, ${hexToRgba(mixHex(bg, palette.accent, 0.08), 0.84)} 100%)`;

  const surfaceElevated = dark
    ? `linear-gradient(140deg, ${hexToRgba(mixHex(bg, '#1E293B', 0.78), 0.98)} 0%, ${hexToRgba(bg, 0.95)} 100%)`
    : `linear-gradient(140deg, rgba(255,255,255,0.98) 0%, ${hexToRgba(mixHex(bg, palette.accent, 0.12), 0.9)} 100%)`;

  const navBg = dark
    ? `linear-gradient(180deg, ${hexToRgba(mixHex(bg, '#1E293B', 0.7), 0.95)} 0%, ${hexToRgba(bg, 0.94)} 100%)`
    : `linear-gradient(180deg, rgba(255,255,255,0.95) 0%, ${hexToRgba(mixHex(bg, palette.secondary, 0.08), 0.9)} 100%)`;

  const topbarBg = dark
    ? `linear-gradient(180deg, ${hexToRgba(bg, 0.96)} 0%, ${hexToRgba(mixHex(bg, '#1E293B', 0.5), 0.9)} 100%)`
    : `linear-gradient(180deg, rgba(255,255,255,0.95) 0%, ${hexToRgba(bg, 0.89)} 100%)`;

  const bgMesh = dark
    ? [
        `radial-gradient(at 0% 0%, ${hexToRgba(palette.accent, 0.22)} 0px, transparent 48%)`,
        `radial-gradient(at 100% 0%, ${hexToRgba(palette.secondary, 0.22)} 0px, transparent 45%)`,
        `radial-gradient(at 50% 45%, ${hexToRgba(mixHex(bg, palette.primary, 0.08), 0.9)} 0px, transparent 70%)`,
        `radial-gradient(at 90% 88%, ${hexToRgba(palette.button, 0.18)} 0px, transparent 55%)`,
      ].join(', ')
    : [
        `radial-gradient(at 0% 0%, ${hexToRgba(palette.accent, 0.24)} 0px, transparent 45%)`,
        `radial-gradient(at 100% 0%, ${hexToRgba(palette.secondary, 0.2)} 0px, transparent 42%)`,
        `radial-gradient(at 50% 30%, rgba(255, 255, 255, 0.92) 0px, transparent 65%)`,
        `radial-gradient(at 12% 75%, ${hexToRgba(palette.accent, 0.15)} 0px, transparent 52%)`,
        `radial-gradient(at 90% 88%, ${hexToRgba(palette.primary, 0.12)} 0px, transparent 55%)`,
      ].join(', ');

  const border = prefs.highContrast
    ? dark
      ? '#E2E8F0'
      : '#1E293B'
    : dark
      ? hexToRgba(palette.accent, 0.26)
      : hexToRgba(mixHex('#FFFFFF', palette.secondary, 0.35), 0.9);

  const borderStrong = dark
    ? hexToRgba(palette.accent, 0.42)
    : hexToRgba(palette.secondary, 0.32);

  const shadowCard =
    prefs.cardStyle === 'minimal'
      ? dark
        ? '0 4px 14px -4px rgba(0, 0, 0, 0.45)'
        : '0 2px 10px -2px rgba(15, 23, 42, 0.06)'
      : dark
        ? `inset 0 1px 1px 0 rgba(255,255,255,0.08), 0 16px 38px -8px rgba(0,0,0,0.52), 0 4px 18px -4px ${hexToRgba(palette.accent, 0.16)}`
        : `inset 0 1.5px 2px 0 rgba(255,255,255,1), inset 0 -1.5px 2px 0 ${hexToRgba(palette.secondary, 0.22)}, 0 12px 34px -8px rgba(41,59,89,0.09), 0 3px 12px -2px ${hexToRgba(palette.accent, 0.18)}`;

  const shadowGlow = `0 0 24px -2px ${hexToRgba(palette.accent, 0.45)}`;

  const cardRadius =
    prefs.cardStyle === 'minimal'
      ? '1rem'
      : prefs.cardStyle === 'rounded'
        ? '1.85rem'
        : '1.5rem';

  const contrastScore = Math.round(getContrastRatio(text, bg) * 10) / 10;

  return {
    themeName: name,
    isDark: dark,
    palette,
    bg,
    bgMesh,
    surface,
    surfaceElevated,
    surfaceSolid: surfaceBase,
    navBg,
    topbarBg,
    border,
    borderStrong,
    text,
    textMuted,
    primaryReadable,
    secondaryReadable,
    buttonBg,
    buttonBgHover,
    buttonText,
    chromeGradient,
    chromeText,
    shadowCard,
    shadowGlow,
    cardRadius,
    contrastScore,
  };
}

// ============================================================================
// Persistence & Global Application
// ============================================================================

function mapOldAnimationToNew(val: AccessibilityPrefs['animationIntensity']): AnimationLevel {
  if (val === 'minimal') return 'none';
  if (val === 'rich') return 'expressive';
  return 'smooth';
}

function mapNewAnimationToOld(val: AnimationLevel): AccessibilityPrefs['animationIntensity'] {
  if (val === 'none') return 'minimal';
  if (val === 'expressive') return 'rich';
  return 'balanced';
}

function mapOldScaleToNew(val: AccessibilityPrefs['textScale']): FontSizeOption {
  if (val === 'large') return 'large';
  if (val === 'extra-large') return 'extra-large';
  return 'medium';
}

function mapNewScaleToOld(val: FontSizeOption): AccessibilityPrefs['textScale'] {
  if (val === 'large') return 'large';
  if (val === 'extra-large') return 'extra-large';
  return 'normal';
}

export function getAppearancePrefs(): AppearancePrefs {
  if (typeof window === 'undefined') return DEFAULT_APPEARANCE_PREFS;
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) {
      // Seed gracefully from existing accessibility prefs on first run
      const legacy = getAccessibilityPrefs();
      return {
        ...DEFAULT_APPEARANCE_PREFS,
        themeId: legacy.themeMode === 'dark' ? 'midnight' : 'liquid-chrome',
        animationLevel: legacy.reducedMotion
          ? 'none'
          : mapOldAnimationToNew(legacy.animationIntensity),
        fontSize: mapOldScaleToNew(legacy.textScale),
        layoutDensity: legacy.layoutDensity,
        highContrast: legacy.highContrast,
        largeButtons: legacy.largeButtons,
        simpleNav: legacy.simpleNav,
        soundEffects: legacy.soundEffects,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppearancePrefs>;
    const validThemeIds: ThemePresetId[] = [
      'liquid-chrome',
      'midnight',
      'aurora',
      'emerald',
      'sunset',
      'rose-gold',
      'arctic',
      'minimal',
      'custom',
    ];
    const validAnims: AnimationLevel[] = ['none', 'subtle', 'smooth', 'expressive'];
    const validFonts: FontSizeOption[] = ['small', 'medium', 'large', 'extra-large'];
    const validCards: CardStyleOption[] = ['rounded', 'glass', 'minimal'];
    const validNavs: NavStyleOption[] = ['floating', 'standard', 'compact'];

    return {
      themeId: validThemeIds.includes(parsed.themeId as ThemePresetId)
        ? (parsed.themeId as ThemePresetId)
        : 'liquid-chrome',
      customColors: {
        primary: normalizeHex(parsed.customColors?.primary || '', '#293B59'),
        secondary: normalizeHex(parsed.customColors?.secondary || '', '#647DAB'),
        accent: normalizeHex(parsed.customColors?.accent || '', '#83CFFF'),
        background: normalizeHex(parsed.customColors?.background || '', '#FAFCFF'),
        button: normalizeHex(parsed.customColors?.button || '', '#293B59'),
      },
      animationLevel: validAnims.includes(parsed.animationLevel as AnimationLevel)
        ? (parsed.animationLevel as AnimationLevel)
        : 'smooth',
      fontSize: validFonts.includes(parsed.fontSize as FontSizeOption)
        ? (parsed.fontSize as FontSizeOption)
        : 'medium',
      cardStyle: validCards.includes(parsed.cardStyle as CardStyleOption)
        ? (parsed.cardStyle as CardStyleOption)
        : 'glass',
      navStyle: validNavs.includes(parsed.navStyle as NavStyleOption)
        ? (parsed.navStyle as NavStyleOption)
        : 'floating',
      layoutDensity: parsed.layoutDensity === 'compact' ? 'compact' : 'comfortable',
      highContrast: Boolean(parsed.highContrast),
      largeButtons: Boolean(parsed.largeButtons),
      simpleNav: Boolean(parsed.simpleNav),
      soundEffects:
        typeof parsed.soundEffects === 'boolean' ? parsed.soundEffects : true,
    };
  } catch {
    return DEFAULT_APPEARANCE_PREFS;
  }
}

export function applyAppearancePrefs(prefs: AppearancePrefs): ResolvedAppearanceTokens {
  const tokens = resolveAppearanceTokens(prefs);
  if (typeof document === 'undefined') return tokens;

  const root = document.documentElement;
  const body = document.body;

  // 1. Dark / Light Tailwind class polarity synced with active canvas luminance
  root.classList.toggle('dark', tokens.isDark);

  // 2. Root font-size scaling
  if (prefs.fontSize === 'small') {
    root.style.fontSize = '14.5px';
  } else if (prefs.fontSize === 'large') {
    root.style.fontSize = '17.5px';
  } else if (prefs.fontSize === 'extra-large') {
    root.style.fontSize = '19px';
  } else {
    root.style.fontSize = '16px';
  }

  // 3. Inject global CSS variables across all Findly pages
  root.style.setProperty('--findly-bg', tokens.bg);
  root.style.setProperty('--findly-bg-mesh', tokens.bgMesh);
  root.style.setProperty('--findly-surface', tokens.surface);
  root.style.setProperty('--findly-surface-elevated', tokens.surfaceElevated);
  root.style.setProperty('--findly-surface-solid', tokens.surfaceSolid);
  root.style.setProperty('--findly-nav-bg', tokens.navBg);
  root.style.setProperty('--findly-topbar-bg', tokens.topbarBg);
  root.style.setProperty('--findly-border', tokens.border);
  root.style.setProperty('--findly-border-strong', tokens.borderStrong);
  root.style.setProperty('--findly-text', tokens.text);
  root.style.setProperty('--findly-text-muted', tokens.textMuted);
  root.style.setProperty('--findly-primary', tokens.palette.primary);
  root.style.setProperty('--findly-primary-readable', tokens.primaryReadable);
  root.style.setProperty('--findly-secondary', tokens.palette.secondary);
  root.style.setProperty('--findly-secondary-readable', tokens.secondaryReadable);
  root.style.setProperty('--findly-accent', tokens.palette.accent);
  root.style.setProperty('--findly-btn-bg', tokens.buttonBg);
  root.style.setProperty('--findly-btn-bg-hover', tokens.buttonBgHover);
  root.style.setProperty('--findly-btn-text', tokens.buttonText);
  root.style.setProperty('--findly-chrome-gradient', tokens.chromeGradient);
  root.style.setProperty('--findly-chrome-text', tokens.chromeText);
  root.style.setProperty('--findly-shadow-card', tokens.shadowCard);
  root.style.setProperty('--findly-shadow-glow', tokens.shadowGlow);
  root.style.setProperty('--findly-card-radius', tokens.cardRadius);
  root.style.setProperty('--findly-accent-soft', hexToRgba(tokens.palette.accent, tokens.isDark ? 0.2 : 0.16));
  root.style.setProperty('--findly-primary-soft', hexToRgba(tokens.palette.primary, tokens.isDark ? 0.22 : 0.12));

  // 4. Body dataset & accessibility classes
  body.dataset.theme = prefs.themeId;
  body.dataset.cardStyle = prefs.cardStyle;
  body.dataset.navStyle = prefs.navStyle;
  body.dataset.motion = prefs.animationLevel;

  body.classList.toggle('findly-high-contrast', prefs.highContrast);
  body.classList.toggle('findly-large-buttons', prefs.largeButtons);
  body.classList.toggle('findly-compact', prefs.layoutDensity === 'compact');
  body.classList.toggle('findly-reduced-motion', prefs.animationLevel === 'none');
  body.classList.toggle('findly-simple-nav', prefs.simpleNav);

  // 5. Update <meta name="theme-color"> & Android WebView system bar if bridged
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', tokens.bg);
  }
  const win = window as unknown as {
    FindlyAndroid?: {
      setSystemBarAppearance?: (isDark: boolean, bgHex: string) => void;
    };
  };
  try {
    win.FindlyAndroid?.setSystemBarAppearance?.(tokens.isDark, tokens.bg);
  } catch {
    // Ignore when running outside Android WebView
  }

  return tokens;
}

function syncAccessibilityMirror(prefs: AppearancePrefs, tokens: ResolvedAppearanceTokens): void {
  if (typeof window === 'undefined') return;
  try {
    const mirror: AccessibilityPrefs = {
      textScale: mapNewScaleToOld(prefs.fontSize),
      highContrast: prefs.highContrast,
      largeButtons: prefs.largeButtons,
      themeMode: tokens.isDark ? 'dark' : 'light',
      animationIntensity: mapNewAnimationToOld(prefs.animationLevel),
      soundEffects: prefs.soundEffects,
      layoutDensity: prefs.layoutDensity,
      reducedMotion: prefs.animationLevel === 'none',
      simpleNav: prefs.simpleNav,
    };
    window.localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(mirror));
    window.dispatchEvent(new CustomEvent('findly-prefs-changed', { detail: mirror }));
  } catch {
    // Ignore storage errors
  }
}

export function saveAppearancePrefs(next: AppearancePrefs): AppearancePrefs {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  const tokens = applyAppearancePrefs(next);
  syncAccessibilityMirror(next, tokens);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('findly-appearance-changed', { detail: next }));
  }
  return next;
}

export function resetAppearancePrefs(): AppearancePrefs {
  return saveAppearancePrefs({
    ...DEFAULT_APPEARANCE_PREFS,
    customColors: { ...DEFAULT_APPEARANCE_PREFS.customColors },
  });
}

export function syncAppearanceFromAccessibilityPatch(
  patch: Partial<AccessibilityPrefs>
): AppearancePrefs {
  const current = getAppearancePrefs();
  const next: AppearancePrefs = { ...current };

  if (patch.themeMode !== undefined) {
    if (patch.themeMode === 'dark' && !resolveAppearanceTokens(current).isDark) {
      next.themeId = 'midnight';
    } else if (patch.themeMode === 'light' && resolveAppearanceTokens(current).isDark) {
      next.themeId = 'liquid-chrome';
    }
  }
  if (patch.animationIntensity !== undefined) {
    next.animationLevel = mapOldAnimationToNew(patch.animationIntensity);
  }
  if (patch.reducedMotion !== undefined) {
    if (patch.reducedMotion) {
      next.animationLevel = 'none';
    } else if (current.animationLevel === 'none') {
      next.animationLevel = 'smooth';
    }
  }
  if (patch.textScale !== undefined) {
    next.fontSize = mapOldScaleToNew(patch.textScale);
  }
  if (patch.layoutDensity !== undefined) next.layoutDensity = patch.layoutDensity;
  if (patch.highContrast !== undefined) next.highContrast = patch.highContrast;
  if (patch.largeButtons !== undefined) next.largeButtons = patch.largeButtons;
  if (patch.simpleNav !== undefined) next.simpleNav = patch.simpleNav;
  if (patch.soundEffects !== undefined) next.soundEffects = patch.soundEffects;

  return saveAppearancePrefs(next);
}
