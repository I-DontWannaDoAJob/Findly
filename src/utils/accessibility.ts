import { AccessibilityPrefs } from '../types';

const ACCESSIBILITY_STORAGE_KEY = 'findly_accessibility_prefs';

export const DEFAULT_ACCESSIBILITY_PREFS: AccessibilityPrefs = {
  textScale: 'normal',
  highContrast: false,
  largeButtons: false,
  themeMode: 'light',
  animationIntensity: 'balanced',
  soundEffects: true,
  layoutDensity: 'comfortable',
  reducedMotion: false,
  simpleNav: false,
};

export function getAccessibilityPrefs(): AccessibilityPrefs {
  if (typeof window === 'undefined') return DEFAULT_ACCESSIBILITY_PREFS;
  try {
    const raw = window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY);
    if (!raw) return DEFAULT_ACCESSIBILITY_PREFS;
    const parsed = JSON.parse(raw);
    return {
      textScale:
        parsed?.textScale === 'large' || parsed?.textScale === 'extra-large'
          ? parsed.textScale
          : 'normal',
      highContrast: Boolean(parsed?.highContrast),
      largeButtons: Boolean(parsed?.largeButtons),
      themeMode: parsed?.themeMode === 'dark' ? 'dark' : 'light',
      animationIntensity:
        parsed?.animationIntensity === 'minimal' || parsed?.animationIntensity === 'rich'
          ? parsed.animationIntensity
          : 'balanced',
      soundEffects:
        typeof parsed?.soundEffects === 'boolean' ? parsed.soundEffects : true,
      layoutDensity: parsed?.layoutDensity === 'compact' ? 'compact' : 'comfortable',
      reducedMotion: Boolean(parsed?.reducedMotion),
      simpleNav: Boolean(parsed?.simpleNav),
    };
  } catch {
    return DEFAULT_ACCESSIBILITY_PREFS;
  }
}

export function applyAccessibilityPrefs(prefs: AccessibilityPrefs): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  if (prefs.textScale === 'extra-large') {
    root.style.fontSize = '19px';
  } else if (prefs.textScale === 'large') {
    root.style.fontSize = '17.5px';
  } else {
    root.style.fontSize = '16px';
  }

  // Dark / Light mode toggle on <html> for Tailwind @custom-variant dark
  root.classList.toggle('dark', prefs.themeMode === 'dark');

  document.body.classList.toggle('findly-high-contrast', prefs.highContrast);
  document.body.classList.toggle('findly-large-buttons', prefs.largeButtons);
  document.body.classList.toggle('findly-compact', prefs.layoutDensity === 'compact');
  document.body.classList.toggle(
    'findly-reduced-motion',
    prefs.reducedMotion || prefs.animationIntensity === 'minimal'
  );
  document.body.classList.toggle('findly-simple-nav', prefs.simpleNav);
  document.body.dataset.motion = prefs.reducedMotion
    ? 'minimal'
    : prefs.animationIntensity;
}

export function saveAccessibilityPrefs(next: AccessibilityPrefs): AccessibilityPrefs {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  applyAccessibilityPrefs(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('findly-prefs-changed', { detail: next }));
  }
  return next;
}

export function isSoundEffectsEnabled(): boolean {
  return getAccessibilityPrefs().soundEffects;
}

export function getSafeDeviceDiagnostics() {
  if (typeof window === 'undefined') {
    return {
      speechRecognitionSupported: false,
      speechSynthesisSupported: false,
      cameraSupported: false,
      localStorageAvailable: false,
      viewportWidth: 0,
    };
  }

  let localStorageAvailable = false;
  try {
    localStorage.setItem('__findly_probe__', '1');
    localStorage.removeItem('__findly_probe__');
    localStorageAvailable = true;
  } catch {
    localStorageAvailable = false;
  }

  return {
    speechRecognitionSupported:
      'SpeechRecognition' in window || 'webkitSpeechRecognition' in window,
    speechSynthesisSupported: 'speechSynthesis' in window,
    cameraSupported: Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
    localStorageAvailable,
    viewportWidth: window.innerWidth,
    accessibility: getAccessibilityPrefs(),
  };
}
