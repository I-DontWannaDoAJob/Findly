import { NavTab } from '../types';
import { getVoiceSpokenSetting } from '../services/storage';
import { getStoredLanguage } from '../i18n/LanguageContext';
import { getLanguageOption } from '../i18n/translations';
import '../services/medicationNotifications';

/**
 * Speech Recognition & Natural Text-to-Speech Utilities
 * Built for natural two-way conversation on web browsers and Android WebView.
 */

export type VoiceIntentType =
  | 'NAVIGATE'
  | 'ACTION'
  | 'SAVE_LOCATION'
  | 'FIND_ITEM'
  | 'QUERY_LOCATION'
  | 'SEARCH'
  | 'UNKNOWN';

export type VoiceActionType = 'ADD_MEMORY' | 'ADD_BELONGING' | 'RECENT_MEMORIES';

export interface ParsedVoiceResult {
  intent: VoiceIntentType;
  targetTab?: NavTab | 'capture';
  actionType?: VoiceActionType;
  itemName?: string;
  location?: string;
  spokenAck?: string;
  originalTranscript: string;
}

export interface VoiceSettings {
  voiceURI: string; // '' = auto-select best natural voice
  speechRate: number; // 0.75 to 1.25
  speechPitch: number; // 0.85 to 1.15
  autoSendSpeech: boolean;
  continuousMode: boolean; // Always defaults to false (opt-in)
}

export type VoiceRecognitionErrorCode =
  | 'permission-denied'
  | 'unavailable'
  | 'no-speech'
  | 'audio-capture'
  | 'network'
  | 'aborted'
  | 'unknown';

export interface VoiceRecognitionHandle {
  stop: () => void;
  abort: () => void;
}

export interface SpeakTextOptions {
  text: string;
  utteranceId?: string;
  voiceURI?: string;
  rate?: number;
  pitch?: number;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface RankedVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  score: number;
}

const VOICE_SETTINGS_STORAGE_KEY = 'findly_voice_settings_v1';

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  voiceURI: '',
  speechRate: 0.96,
  speechPitch: 1.0,
  autoSendSpeech: true,
  continuousMode: false,
};

export function getVoiceSettings(): VoiceSettings {
  if (typeof localStorage === 'undefined') {
    return { ...DEFAULT_VOICE_SETTINGS };
  }
  try {
    const raw = localStorage.getItem(VOICE_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VOICE_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<VoiceSettings>;
    const rate =
      typeof parsed.speechRate === 'number' && !Number.isNaN(parsed.speechRate)
        ? Math.min(1.25, Math.max(0.75, parsed.speechRate))
        : DEFAULT_VOICE_SETTINGS.speechRate;
    const pitch =
      typeof parsed.speechPitch === 'number' && !Number.isNaN(parsed.speechPitch)
        ? Math.min(1.15, Math.max(0.85, parsed.speechPitch))
        : DEFAULT_VOICE_SETTINGS.speechPitch;
    return {
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
      speechRate: rate,
      speechPitch: pitch,
      autoSendSpeech:
        typeof parsed.autoSendSpeech === 'boolean'
          ? parsed.autoSendSpeech
          : DEFAULT_VOICE_SETTINGS.autoSendSpeech,
      continuousMode:
        typeof parsed.continuousMode === 'boolean' ? parsed.continuousMode : false,
    };
  } catch {
    return { ...DEFAULT_VOICE_SETTINGS };
  }
}

export function saveVoiceSettings(patch: Partial<VoiceSettings>): VoiceSettings {
  const next: VoiceSettings = {
    ...getVoiceSettings(),
    ...patch,
  };
  next.speechRate = Math.min(1.25, Math.max(0.75, Number(next.speechRate) || 0.96));
  next.speechPitch = Math.min(1.15, Math.max(0.85, Number(next.speechPitch) || 1.0));
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(VOICE_SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

/**
 * Strip markdown, code blocks, JSON literals, links, emojis, and visual symbols
 * so Findly speaks smooth natural prose with clean sentence pauses.
 */
export function cleanTextForSpeech(rawText: string): string {
  if (!rawText) return '';

  let cleaned = String(rawText)
    // Remove fenced code blocks completely
    .replace(/```[\s\S]*?```/g, ' ')
    // Remove inline code backticks while preserving content
    .replace(/`([^`]*)`/g, '$1')
    // Remove raw JSON blocks if any slipped through
    .replace(/\{[\s\S]*?"[\w-]+"[\s\S]*?:[\s\S]*?\}/g, ' ')
    // Convert markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gi, '$1')
    // Remove bare URLs
    .replace(/https?:\/\/\S+/gi, '')
    // Remove markdown headings, blockquotes, bold/italic markers, strikethrough
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/(\*\*|__|\*|~~)/g, '')
    // Convert list bullets into smooth line breaks
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    // Strip emoji / pictographs so TTS does not announce symbol names
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    // Replace middots / pipes with gentle comma pauses
    .replace(/\s*[|·•]\s*/g, ', ');

  // Normalize line breaks into natural punctuation pauses
  cleaned = cleaned
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (/[.!?…,:;—-]$/.test(line) ? line : `${line}.`))
    .join(' ');

  return cleaned
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function scoreVoiceNaturalness(voice: SpeechSynthesisVoice, preferredPrefix: string): number {
  const name = (voice.name || '').toLowerCase();
  const lang = (voice.lang || '').toLowerCase();
  let score = 0;

  // Language relevance
  if (preferredPrefix && lang.startsWith(preferredPrefix)) score += 60;
  if (lang === 'en-in' || lang.startsWith('en-in')) score += 48;
  else if (lang === 'en-gb' || lang.startsWith('en-gb')) score += 45;
  else if (lang === 'en-us' || lang.startsWith('en-us')) score += 42;
  else if (lang.startsWith('en')) score += 30;
  else return -100; // Filter out unrelated languages unless explicitly matched above

  // Quality & naturalness indicators
  if (name.includes('natural')) score += 45;
  if (name.includes('neural')) score += 42;
  if (name.includes('online')) score += 32;
  if (name.includes('google')) score += 28;
  if (
    name.includes('neerja') ||
    name.includes('prabhat') ||
    name.includes('rishi') ||
    name.includes('heera') ||
    name.includes('veena') ||
    name.includes('ravi') ||
    name.includes('samantha') ||
    name.includes('jenny') ||
    name.includes('aria') ||
    name.includes('libby') ||
    name.includes('sonia') ||
    name.includes('daniel') ||
    name.includes('karen')
  ) {
    score += 24;
  }

  // Penalize robotic fallback voices
  if (name.includes('espeak') || name.includes('compact')) score -= 40;
  if (voice.default) score += 4;

  return score;
}

export function getRankedEnglishVoices(preferredLang?: string): RankedVoiceOption[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    const langCode = getStoredLanguage();
    const fallbackTag = getLanguageOption(langCode).speechLang || 'en-US';
    const prefix = (preferredLang || fallbackTag).split('-')[0].toLowerCase();
    const rawVoices = window.speechSynthesis.getVoices() || [];

    const ranked = rawVoices
      .map((v) => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        localService: v.localService,
        score: scoreVoiceNaturalness(v, prefix),
      }))
      .filter((v) => v.score > 0 || v.lang.toLowerCase().startsWith(prefix));

    ranked.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    return ranked;
  } catch {
    return [];
  }
}

export function onVoicesLoaded(callback: () => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return () => {};
  }
  const synth = window.speechSynthesis;
  const handler = () => callback();
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', handler);
    return () => synth.removeEventListener('voiceschanged', handler);
  }
  const prev = synth.onvoiceschanged;
  synth.onvoiceschanged = () => {
    prev?.call(synth, new Event('voiceschanged'));
    callback();
  };
  return () => {
    if (synth.onvoiceschanged === handler) {
      synth.onvoiceschanged = null;
    }
  };
}

export function getTtsAvailability(): {
  available: boolean;
  mode: 'android-native' | 'web' | 'none';
  reason?: string;
} {
  if (typeof window === 'undefined') {
    return { available: false, mode: 'none', reason: 'Speech output requires a browser or device.' };
  }
  const bridge = window.FindlyAndroid;
  if (bridge?.speakText && (bridge.isTtsAvailable ? bridge.isTtsAvailable() : true)) {
    return { available: true, mode: 'android-native' };
  }
  if ('speechSynthesis' in window) {
    return { available: true, mode: 'web' };
  }
  return {
    available: false,
    mode: 'none',
    reason: 'Text-to-Speech is not supported on this browser or WebView.',
  };
}

export function getSpeechRecognitionAvailability(): {
  available: boolean;
  mode: 'web' | 'android-native' | 'none';
  reason?: string;
} {
  if (typeof window === 'undefined') {
    return { available: false, mode: 'none', reason: 'Speech recognition requires a device.' };
  }
  const hasWebRec = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  if (hasWebRec) {
    return { available: true, mode: 'web' };
  }
  const bridge = window.FindlyAndroid;
  if (
    bridge?.startSpeechRecognition &&
    (bridge.isSpeechRecognitionAvailable ? bridge.isSpeechRecognitionAvailable() : true)
  ) {
    return { available: true, mode: 'android-native' };
  }
  return {
    available: false,
    mode: 'none',
    reason: 'Speech recognition is unavailable on this browser or Android WebView.',
  };
}

function splitIntoSpeakableChunks(text: string, maxLen = 190): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text.match(/[^.!?]+[.!?…]*(?:\s+|$)/g) || [text];
  const chunks: string[] = [];
  let current = '';

  for (const rawSentence of sentences) {
    const s = rawSentence.trim();
    if (!s) continue;
    if (!current) {
      current = s;
    } else if (current.length + 1 + s.length <= maxLen) {
      current = `${current} ${s}`;
    } else {
      chunks.push(current);
      current = s;
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

let activeSpeechToken = 0;
let activeWatchdogTimer: number | null = null;
let activeUtteranceCallback: {
  id: string;
  token: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
} | null = null;

function clearWatchdogTimer() {
  if (activeWatchdogTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeWatchdogTimer);
    activeWatchdogTimer = null;
  }
}

/**
 * High-quality Speech Synthesis with Markdown cleaning, voice preference,
 * WebView sentence chunking, and Android native TTS fallback.
 */
export function speakTextWithCallbacks(options: SpeakTextOptions): {
  started: boolean;
  mode: 'android-native' | 'web' | 'none';
} {
  const cleaned = cleanTextForSpeech(options.text);
  if (!cleaned) {
    options.onEnd?.();
    return { started: false, mode: 'none' };
  }

  stopSpeaking();
  const token = ++activeSpeechToken;

  const settings = getVoiceSettings();
  const langCode = getStoredLanguage();
  const langOpt = getLanguageOption(langCode);
  const bcpTag = options.lang || langOpt.speechLang || 'en-US';
  const rate =
    typeof options.rate === 'number'
      ? Math.min(1.25, Math.max(0.75, options.rate))
      : settings.speechRate;
  const pitch =
    typeof options.pitch === 'number'
      ? Math.min(1.15, Math.max(0.85, options.pitch))
      : settings.speechPitch;
  const utteranceId =
    options.utteranceId || `utt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const ttsSupport = getTtsAvailability();
  if (!ttsSupport.available) {
    options.onError?.(
      ttsSupport.reason ||
        'Voice playback is unavailable on this device, so Findly displayed its reply in text.'
    );
    return { started: false, mode: 'none' };
  }

  // 1. Android Native TextToSpeech Bridge (when inside Android APK WebView)
  if (ttsSupport.mode === 'android-native' && typeof window !== 'undefined' && window.FindlyAndroid?.speakText) {
    activeUtteranceCallback = {
      id: utteranceId,
      token,
      onStart: options.onStart,
      onEnd: options.onEnd,
      onError: options.onError,
    };

    window.__findlyOnTtsStart = (id: string) => {
      if (!activeUtteranceCallback || activeUtteranceCallback.token !== activeSpeechToken || id !== activeUtteranceCallback.id) {
        return;
      }
      activeUtteranceCallback.onStart?.();
    };
    window.__findlyOnTtsDone = (id: string) => {
      if (!activeUtteranceCallback || activeUtteranceCallback.token !== activeSpeechToken || id !== activeUtteranceCallback.id) {
        return;
      }
      const cb = activeUtteranceCallback.onEnd;
      activeUtteranceCallback = null;
      cb?.();
    };
    window.__findlyOnTtsError = (id: string, msg: string) => {
      if (!activeUtteranceCallback || activeUtteranceCallback.token !== activeSpeechToken || id !== activeUtteranceCallback.id) {
        return;
      }
      const cb = activeUtteranceCallback.onError;
      activeUtteranceCallback = null;
      cb?.(msg || 'Could not play voice response on this device.');
    };

    try {
      options.onStart?.();
      window.FindlyAndroid.speakText(cleaned, bcpTag, rate, pitch, utteranceId);
      return { started: true, mode: 'android-native' };
    } catch {
      activeUtteranceCallback = null;
      options.onError?.('Android speaker playback failed. Please check device volume or TTS engine.');
      return { started: false, mode: 'none' };
    }
  }

  // 2. Web Speech Synthesis (with sentence chunking to avoid browser truncation)
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.('Voice playback is not supported in this browser.');
    return { started: false, mode: 'none' };
  }

  try {
    const synth = window.speechSynthesis;
    const rawVoices = synth.getVoices() || [];
    const chosenUri = options.voiceURI ?? settings.voiceURI;
    const ranked = getRankedEnglishVoices(bcpTag);

    const selectedVoice =
      (chosenUri ? rawVoices.find((v) => v.voiceURI === chosenUri) : undefined) ||
      (ranked[0] ? rawVoices.find((v) => v.voiceURI === ranked[0].voiceURI) : undefined) ||
      rawVoices.find((v) => v.lang.toLowerCase().startsWith(bcpTag.split('-')[0].toLowerCase())) ||
      rawVoices.find((v) => v.lang.toLowerCase().startsWith('en'));

    const chunks = splitIntoSpeakableChunks(cleaned, 190);
    let idx = 0;
    let notifiedStart = false;

    const speakNextChunk = () => {
      if (token !== activeSpeechToken) return;
      if (idx >= chunks.length) {
        clearWatchdogTimer();
        options.onEnd?.();
        return;
      }

      const chunkText = chunks[idx];
      idx += 1;

      const utterance = new SpeechSynthesisUtterance(chunkText);
      utterance.lang = selectedVoice?.lang || bcpTag;
      utterance.rate = rate;
      utterance.pitch = pitch;
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      let settled = false;
      const finishChunk = () => {
        if (settled) return;
        settled = true;
        clearWatchdogTimer();
        if (token !== activeSpeechToken) return;
        speakNextChunk();
      };

      utterance.onstart = () => {
        if (token !== activeSpeechToken) return;
        if (!notifiedStart) {
          notifiedStart = true;
          options.onStart?.();
        }
      };

      utterance.onend = () => {
        finishChunk();
      };

      utterance.onerror = (ev: any) => {
        clearWatchdogTimer();
        if (token !== activeSpeechToken) return;
        const errType = ev?.error || '';
        if (errType === 'interrupted' || errType === 'canceled') {
          return;
        }
        settled = true;
        options.onError?.(
          'Your browser could not play spoken audio right now. Check device audio or select another voice in Voice Settings.'
        );
      };

      // Watchdog prevents Chrome/Android WebView hangs if onend fails to fire
      const approxMs = Math.max(5500, Math.round((chunkText.length / Math.max(0.6, rate)) * 95) + 4000);
      clearWatchdogTimer();
      activeWatchdogTimer = window.setTimeout(() => {
        if (token === activeSpeechToken && !settled) {
          finishChunk();
        }
      }, approxMs);

      if (!notifiedStart) {
        notifiedStart = true;
        options.onStart?.();
      }
      synth.speak(utterance);
    };

    speakNextChunk();
    return { started: true, mode: 'web' };
  } catch (err) {
    console.warn('Speech synthesis error:', err);
    clearWatchdogTimer();
    options.onError?.('Could not start voice playback right now.');
    return { started: false, mode: 'none' };
  }
}

/**
 * Backward-compatible helper used across the existing codebase.
 */
export function speakText(text: string, onEnd?: () => void) {
  speakTextWithCallbacks({
    text,
    onEnd,
    onError: () => onEnd?.(),
  });
}

/**
 * Speak only when spoken voice responses are enabled in settings.
 */
export function speakAssistantResponse(text: string, onEnd?: () => void) {
  if (!getVoiceSpokenSetting()) {
    if (onEnd) onEnd();
    return;
  }
  speakText(text, onEnd);
}

export function stopSpeaking() {
  activeSpeechToken += 1;
  activeUtteranceCallback = null;
  clearWatchdogTimer();

  if (typeof window !== 'undefined') {
    window.__findlyOnTtsStart = undefined;
    window.__findlyOnTtsDone = undefined;
    window.__findlyOnTtsError = undefined;

    try {
      window.FindlyAndroid?.stopSpeaking?.();
    } catch {}

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }
}

/**
 * Check if Speech Recognition is supported (Web Speech API OR native Android WebView bridge)
 */
export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionAvailability().available;
}

/**
 * Unified Speech-to-Text starter for both modern browsers and Android WebView (`FindlyAndroid`).
 */
export async function startVoiceRecognition(params: {
  lang?: string;
  interimResults?: boolean;
  onReady?: () => void;
  onInterim?: (transcript: string) => void;
  onFinalResult: (transcript: string) => void;
  onError: (code: VoiceRecognitionErrorCode, message: string) => void;
  onEnd?: () => void;
}): Promise<VoiceRecognitionHandle | null> {
  if (typeof window === 'undefined') {
    params.onError('unavailable', 'Speech recognition requires an active browser or app window.');
    return null;
  }

  const storedLang = getStoredLanguage();
  const langTag = params.lang || getLanguageOption(storedLang).speechLang || 'en-US';
  const availability = getSpeechRecognitionAvailability();

  if (!availability.available) {
    params.onError(
      'unavailable',
      'Speech recognition is unavailable on this browser or device. You can still type your message below.'
    );
    return null;
  }

  // Prefer Android native SpeechRecognizer if Web Speech API isn't present
  if (availability.mode === 'android-native' && window.FindlyAndroid?.startSpeechRecognition) {
    let closed = false;

    const cleanupBridgeCallbacks = () => {
      window.__findlyOnSpeechReady = undefined;
      window.__findlyOnSpeechInterim = undefined;
      window.__findlyOnSpeechResult = undefined;
      window.__findlyOnSpeechError = undefined;
    };

    window.__findlyOnSpeechReady = () => {
      if (!closed) params.onReady?.();
    };
    window.__findlyOnSpeechInterim = (text: string) => {
      if (!closed && text) params.onInterim?.(text);
    };
    window.__findlyOnSpeechResult = (text: string) => {
      if (closed) return;
      closed = true;
      cleanupBridgeCallbacks();
      const trimmed = (text || '').trim();
      if (trimmed) {
        params.onFinalResult(trimmed);
      } else {
        params.onError('no-speech', 'No speech was detected. Tap the microphone and speak clearly.');
      }
      params.onEnd?.();
    };
    window.__findlyOnSpeechError = (code: string, message: string) => {
      if (closed) return;
      closed = true;
      cleanupBridgeCallbacks();
      const normalizedCode: VoiceRecognitionErrorCode =
        code === 'permission-denied' ||
        code === 'no-speech' ||
        code === 'audio-capture' ||
        code === 'network' ||
        code === 'unavailable' ||
        code === 'aborted'
          ? code
          : 'unknown';
      params.onError(
        normalizedCode,
        message || 'Could not recognize speech cleanly. Please try again.'
      );
      params.onEnd?.();
    };

    try {
      window.FindlyAndroid.startSpeechRecognition(langTag);
      return {
        stop: () => {
          if (closed) return;
          closed = true;
          cleanupBridgeCallbacks();
          try {
            window.FindlyAndroid?.stopSpeechRecognition?.();
          } catch {}
          params.onEnd?.();
        },
        abort: () => {
          if (closed) return;
          closed = true;
          cleanupBridgeCallbacks();
          try {
            window.FindlyAndroid?.stopSpeechRecognition?.();
          } catch {}
          params.onEnd?.();
        },
      };
    } catch {
      cleanupBridgeCallbacks();
      params.onError(
        'unavailable',
        'Could not open Android speech recognition right now. Please type below.'
      );
      return null;
    }
  }

  // Web Speech API path
  const SpeechRec =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  if (!SpeechRec) {
    params.onError(
      'unavailable',
      'Speech recognition is unavailable in this browser. Please type your message below.'
    );
    return null;
  }

  // Request microphone permission cleanly first when getUserMedia is available
  if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch (permErr: any) {
      const errName = permErr?.name || '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        params.onError(
          'permission-denied',
          'Microphone permission was denied. Please allow microphone access in your browser or Android app settings, or type below.'
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        params.onError(
          'audio-capture',
          'No microphone was detected on this device. You can type your message below anytime.'
        );
      } else {
        params.onError(
          'unavailable',
          'Microphone could not be started on this device. Please check permissions or type below.'
        );
      }
      return null;
    }
  }

  try {
    const recognition = new SpeechRec();
    recognition.lang = langTag;
    recognition.continuous = false;
    recognition.interimResults = params.interimResults ?? true;
    recognition.maxAlternatives = 1;

    let finished = false;
    let manualAborted = false;
    let latestTranscript = '';

    recognition.onstart = () => {
      if (!finished) params.onReady?.();
    };

    recognition.onresult = (event: any) => {
      if (finished) return;
      let combined = '';
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          isFinal = true;
        }
      }
      const cleaned = combined.trim();
      if (cleaned) {
        latestTranscript = cleaned;
        params.onInterim?.(cleaned);
      }
      if (isFinal && cleaned) {
        finished = true;
        try {
          recognition.stop();
        } catch {}
        params.onFinalResult(cleaned);
        params.onEnd?.();
      }
    };

    recognition.onerror = (err: any) => {
      if (finished) return;
      finished = true;
      const code = err?.error;
      if (manualAborted || code === 'aborted') {
        params.onEnd?.();
        return;
      }
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        params.onError(
          'permission-denied',
          'Microphone access is blocked. Please allow microphone permission, or type your message below.'
        );
      } else if (code === 'no-speech') {
        params.onError(
          'no-speech',
          'No speech was detected. Tap the microphone and speak clearly.'
        );
      } else if (code === 'audio-capture') {
        params.onError(
          'audio-capture',
          'No working microphone was detected. Please type your message below.'
        );
      } else if (code === 'network') {
        params.onError(
          'network',
          'Speech service had a temporary network issue. Please try again or type below.'
        );
      } else {
        params.onError(
          'unknown',
          'Could not understand clearly. Tap the microphone to try again, or type below.'
        );
      }
      params.onEnd?.();
    };

    recognition.onend = () => {
      if (finished) return;
      finished = true;
      if (!manualAborted && latestTranscript.trim()) {
        params.onFinalResult(latestTranscript.trim());
      } else if (!manualAborted && !latestTranscript.trim()) {
        params.onError(
          'no-speech',
          'No speech was heard before listening stopped. Tap the microphone to try again.'
        );
      }
      params.onEnd?.();
    };

    recognition.start();

    return {
      stop: () => {
        if (finished) return;
        try {
          recognition.stop();
        } catch {}
      },
      abort: () => {
        if (finished) return;
        manualAborted = true;
        finished = true;
        try {
          recognition.abort();
        } catch {}
        params.onEnd?.();
      },
    };
  } catch {
    params.onError(
      'unavailable',
      'Speech recognition could not be started on this browser or WebView.'
    );
    return null;
  }
}

/**
 * Natural Language Parser for Navigation, Actions, Saving Locations, and Smart Item Search
 */
export function parseVoiceIntent(rawTranscript: string): ParsedVoiceResult {
  const text = rawTranscript.trim();
  const normalized = text
    .toLowerCase()
    .replace(/[.,?!]+$/g, '')
    .replace(/\bplease\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return {
      intent: 'UNKNOWN',
      originalTranscript: text,
    };
  }

  // 1. Specific Actions
  if (
    /^(?:save|add|create|record|capture|make)\s+(?:a\s+)?(?:new\s+)?memor(?:y|ies)$/i.test(normalized) ||
    /(?:i\s+|i'd\s+|we\s+)?(?:want\s+to|like\s+to|need\s+to)\s+(?:save|add|create|record)\s+(?:a\s+)?(?:new\s+)?memory/i.test(normalized)
  ) {
    return {
      intent: 'ACTION',
      actionType: 'ADD_MEMORY',
      spokenAck: 'Opening Save a Memory.',
      originalTranscript: text,
    };
  }

  if (
    /^(?:(?:i\s+|i'd\s+|we\s+)?(?:want\s+to|like\s+to|need\s+to)\s+)?(?:add|track|save|create)\s+(?:an?\s+)?(?:new\s+)?(?:item|belonging|thing|object)$/i.test(
      normalized
    ) ||
    /(?:want\s+to|like\s+to|need\s+to)\s+(?:add|track|save|create)\s+(?:an?\s+)?(?:new\s+)?(?:item|belonging|thing|object)/i.test(
      normalized
    )
  ) {
    return {
      intent: 'ACTION',
      actionType: 'ADD_BELONGING',
      spokenAck: 'Opening Add a New Item.',
      originalTranscript: text,
    };
  }

  if (/(?:show|open|view|see)\s+(?:my\s+)?recent(?:ly)?\s+(?:saved\s+)?memories/i.test(normalized)) {
    return {
      intent: 'ACTION',
      actionType: 'RECENT_MEMORIES',
      targetTab: 'memories',
      spokenAck: 'Showing your recently saved memories.',
      originalTranscript: text,
    };
  }

  // 2. Navigation Commands
  const navRules: { pattern: RegExp; targetTab: NavTab | 'capture'; ack: string }[] = [
    {
      pattern: /^(?:go\s+to|open|show|take\s+me\s+to|return\s+to|back\s+to)\s+(?:my\s+|the\s+)?home(?:\s+screen|\s+dashboard)?$/i,
      targetTab: 'home',
      ack: 'Going to Home.',
    },
    {
      pattern: /^(?:open|show|go\s+to|take\s+me\s+to|launch)\s+(?:the\s+|quick\s+)?capture(?:\s+hub|\s+screen|\s+camera)?$/i,
      targetTab: 'capture',
      ack: 'Opening Quick Capture.',
    },
    {
      pattern: /^(?:open|show|go\s+to|take\s+me\s+to|view)\s+(?:my\s+)?(?:items|belongings|things|tracked\s+items)$/i,
      targetTab: 'items',
      ack: 'Opening your items.',
    },
    {
      pattern: /^(?:open|show|go\s+to|take\s+me\s+to|view)\s+(?:my\s+)?(?:memories|memory\s+vault|journal|photos)$/i,
      targetTab: 'memories',
      ack: 'Opening your memories.',
    },
    {
      pattern: /^(?:open|show|go\s+to|take\s+me\s+to|view)\s+(?:my\s+)?(?:reminders|daily\s+reminders|my\s*day|routine|schedule)$/i,
      targetTab: 'myday',
      ack: 'Opening your reminders and daily routine.',
    },
    {
      pattern: /^(?:open|show|go\s+to|take\s+me\s+to|view)\s+(?:my\s+)?(?:settings|preferences|profile|account|vault\s+settings)$/i,
      targetTab: 'profile',
      ack: 'Taking you to your settings.',
    },
    {
      pattern: /^(?:open|show|go\s+to|take\s+me\s+to|view)\s+(?:my\s+)?(?:people|family|familiar\s+people|contacts)$/i,
      targetTab: 'people',
      ack: 'Opening people you know.',
    },
    {
      pattern: /^(?:open|show|go\s+to|take\s+me\s+to|view)\s+(?:my\s+)?(?:places|rooms|familiar\s+places|home\s+rooms)$/i,
      targetTab: 'places',
      ack: 'Opening your familiar places.',
    },
    {
      pattern: /^(?:open|show|go\s+to|take\s+me\s+to|view)\s+(?:the\s+|my\s+)?(?:guide|tutorial|how\s+it\s+works|help\s+guide)$/i,
      targetTab: 'guide',
      ack: 'Opening the How It Works and Tutorial guide.',
    },
  ];

  for (const rule of navRules) {
    if (rule.pattern.test(normalized)) {
      return {
        intent: 'NAVIGATE',
        targetTab: rule.targetTab,
        spokenAck: rule.ack,
        originalTranscript: text,
      };
    }
  }

  // 3. Save Location
  const savePatterns = [
    /^(?:i\s+|we\s+)?(?:kept|put|placed|left|stored)\s+(?:my\s+|the\s+)?([a-z0-9\s']+?)\s+(?:in|on|at|inside|beside|near|under|by)\s+(?:the\s+|my\s+)?([a-z0-9\s']+)$/i,
    /^(?:my\s+|the\s+)?([a-z0-9\s']+?)\s+(?:is|are)\s+(?:kept\s+|placed\s+|left\s+)?(?:in|on|at|inside|beside|near|under|by)\s+(?:the\s+|my\s+)?([a-z0-9\s']+)$/i,
    /^remember\s+(?:that\s+)?(?:my\s+|the\s+)?([a-z0-9\s']+?)\s+(?:is|are|went)\s+(?:in|on|at|inside|beside|near|under|by)\s+(?:the\s+|my\s+)?([a-z0-9\s']+)$/i,
  ];

  for (const pattern of savePatterns) {
    const match = normalized.match(pattern);
    if (match && match[1] && match[2]) {
      const item = cleanEntity(match[1]);
      const location = cleanEntity(match[2]);
      if (item.length > 1 && location.length > 1) {
        return {
          intent: 'SAVE_LOCATION',
          itemName: capitalize(item),
          location: capitalize(location),
          originalTranscript: text,
        };
      }
    }
  }

  // 4. Smart Lost Item Finder / Item Search Queries
  const findPatterns = [
    /^where\s+(?:did\s+i|have\s+i|did\s+we)\s+(?:put|keep|leave|place)\s+(?:my\s+|the\s+)?(.+)$/i,
    /^where\s+could\s+(?:my\s+|the\s+)?(.+?)\s+be$/i,
    /^where\s+(?:is|are)\s+(?:my\s+|the\s+)?(.+)$/i,
    /^where\s+can\s+i\s+find\s+(?:my\s+|the\s+)?(.+)$/i,
    /^(?:i\s+)?(?:have\s+)?lost\s+(?:my\s+|the\s+)?(.+)$/i,
    /^(?:i\s+)?(?:cannot|can't|cant|couldn't)\s+find\s+(?:my\s+|the\s+)?(.+)$/i,
    /^help\s+(?:me\s+)?(?:to\s+)?find\s+(?:my\s+|the\s+)?(.+)$/i,
    /^(?:find|locate|search\s+for|search|look\s+for)\s+(?:my\s+|the\s+)?(.+)$/i,
    /^(?:show|open)\s+(?:my\s+|the\s+)(.+)$/i,
  ];

  for (const pattern of findPatterns) {
    const match = normalized.match(pattern);
    if (match && match[1]) {
      const item = cleanEntity(match[1]);
      if (item.length > 1) {
        return {
          intent: 'FIND_ITEM',
          itemName: item,
          originalTranscript: text,
        };
      }
    }
  }

  // 5. Fallback
  const fallbackItem = cleanEntity(normalized);
  if (fallbackItem.length > 1) {
    return {
      intent: 'FIND_ITEM',
      itemName: fallbackItem,
      originalTranscript: text,
    };
  }

  return {
    intent: 'UNKNOWN',
    originalTranscript: text,
  };
}

function cleanEntity(str: string): string {
  return str
    .replace(/[.,?!]/g, '')
    .replace(/^(?:my|the|a|an)\s+/i, '')
    .trim();
}

function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
