import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Check,
  MapPin,
  Sparkles,
  AlertCircle,
  HelpCircle,
  Compass,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Belonging, FamiliarPlace, Memory, NavTab } from '../types';
import {
  isSpeechRecognitionSupported,
  parseVoiceIntent,
  speakAssistantResponse,
  startVoiceRecognition,
  stopSpeaking,
  VoiceRecognitionHandle,
} from '../utils/speech';
import { requestAIVoiceUnderstand } from '../services/aiFinder';
import {
  getVoiceSpokenSetting,
  setVoiceSpokenSetting,
} from '../services/storage';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';
import { recordVoiceSuccess } from '../services/progressService';
import { getAISettings } from '../services/aiAutomationService';
import { useLanguage } from '../i18n/LanguageContext';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  belongings: Belonging[];
  memories?: Memory[];
  places?: FamiliarPlace[];
  onSaveBelongingLocation: (itemName: string, location: string) => Promise<void>;
  onNavigateTab: (tab: NavTab) => void;
  onOpenCapture: () => void;
  onOpenAddMemory: () => void;
  onOpenAddBelonging: () => void;
  onOpenSmartFinder: (query: string, clue?: string) => void;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  belongings,
  memories = [],
  places = [],
  onSaveBelongingLocation,
  onNavigateTab,
  onOpenCapture,
  onOpenAddMemory,
  onOpenAddBelonging,
  onOpenSmartFinder,
}) => {
  const { t, langOption } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [isUnderstanding, setIsUnderstanding] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [typedInput, setTypedInput] = useState('');
  const [assistantReply, setAssistantReply] = useState<string | null>(null);
  const [spokenEnabled, setSpokenEnabled] = useState<boolean>(() => getVoiceSpokenSetting());
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    itemName: string;
    location: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<VoiceRecognitionHandle | null>(null);
  const handoffTimerRef = useRef<number | null>(null);
  const suppressStopSpeechRef = useRef(false);
  const voiceRequestIdRef = useRef(0);

  const speechSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    if (isOpen) {
      setSpokenEnabled(getVoiceSpokenSetting());
      suppressStopSpeechRef.current = false;
    } else {
      voiceRequestIdRef.current += 1;
      if (handoffTimerRef.current) {
        window.clearTimeout(handoffTimerRef.current);
        handoffTimerRef.current = null;
      }
      if (!suppressStopSpeechRef.current) {
        stopSpeaking();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
      setIsListening(false);
      setIsUnderstanding(false);
      setTranscript('');
      setTypedInput('');
      setAssistantReply(null);
      setPendingConfirmation(null);
      setErrorMsg(null);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (handoffTimerRef.current) {
        window.clearTimeout(handoffTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  if (!isOpen) return null;

  const handleToggleSpoken = () => {
    playTapSound();
    const next = !spokenEnabled;
    setSpokenEnabled(next);
    setVoiceSpokenSetting(next);
    if (!next) {
      stopSpeaking();
    } else {
      speakAssistantResponse('Spoken responses are now turned on.');
    }
  };

  const handleStartListening = async () => {
    stopSpeaking();
    setErrorMsg(null);
    setPendingConfirmation(null);
    setAssistantReply(null);

    if (!speechSupported) {
      setErrorMsg(
        'Voice recognition is not supported in this browser or WebView. Please type your command below instead.'
      );
      return;
    }

    setIsListening(true);
    setTranscript('');
    playWaterDropSound();

    const handle = await startVoiceRecognition({
      lang: langOption.speechLang || 'en-US',
      interimResults: true,
      onReady: () => {
        setIsListening(true);
      },
      onInterim: (partial) => {
        setTranscript(partial);
      },
      onFinalResult: (finalText) => {
        recognitionRef.current = null;
        setIsListening(false);
        setTranscript(finalText);
        processUserInput(finalText);
      },
      onError: (code, msg) => {
        recognitionRef.current = null;
        setIsListening(false);
        if (code !== 'aborted') {
          setErrorMsg(msg);
        }
      },
      onEnd: () => {
        recognitionRef.current = null;
        setIsListening(false);
      },
    });

    if (handle) {
      recognitionRef.current = handle;
    } else {
      setIsListening(false);
    }
  };

  const handleStopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const executeWithDelay = (reply: string, callback: () => void, suppressStop = false) => {
    setAssistantReply(reply);
    speakAssistantResponse(reply);
    if (handoffTimerRef.current) {
      window.clearTimeout(handoffTimerRef.current);
    }
    handoffTimerRef.current = window.setTimeout(() => {
      if (suppressStop) {
        suppressStopSpeechRef.current = true;
      }
      callback();
    }, 650);
  };

  const handoffToSmartFinder = (itemQuery: string, clue?: string, delayMs = 350) => {
    setAssistantReply(
      clue
        ? `Thinking through your clue for "${itemQuery}"...`
        : `Searching Findly for "${itemQuery}"...`
    );
    if (handoffTimerRef.current) {
      window.clearTimeout(handoffTimerRef.current);
    }
    handoffTimerRef.current = window.setTimeout(() => {
      suppressStopSpeechRef.current = true;
      onClose();
      onOpenSmartFinder(itemQuery, clue);
    }, delayMs);
  };

  const hasContextualClue = (text: string): boolean => {
    const words = text.trim().split(/\s+/);
    if (words.length > 5) return true;
    return /\b(was|were|earlier|while|after|before|when|since|because|maybe|think|remember|water|watering|tea|coffee|cooking|walking|sitting|reading|morning|evening|night)\b/i.test(
      text
    );
  };

  const processUserInput = async (input: string) => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const parsed = parseVoiceIntent(trimmed);
    const conversationalOrClue = hasContextualClue(trimmed);

    // 1. Fast deterministic routing for direct navigation, actions, and explicit location saves
    if (parsed.intent === 'NAVIGATE' && parsed.targetTab && !conversationalOrClue) {
      const ack = parsed.spokenAck || 'Navigating now.';
      recordVoiceSuccess(`Navigated to ${parsed.targetTab} via voice command.`);
      executeWithDelay(ack, () => {
        if (parsed.targetTab === 'capture') {
          onClose();
          onOpenCapture();
        } else {
          onNavigateTab(parsed.targetTab as NavTab);
          onClose();
        }
      });
      return;
    }

    if (parsed.intent === 'ACTION' && parsed.actionType && !conversationalOrClue) {
      const ack = parsed.spokenAck || 'Opening that for you.';
      recordVoiceSuccess(`Triggered ${parsed.actionType} via voice command.`);
      executeWithDelay(ack, () => {
        if (parsed.actionType === 'ADD_MEMORY') {
          onClose();
          onOpenAddMemory();
        } else if (parsed.actionType === 'ADD_BELONGING') {
          onClose();
          onOpenAddBelonging();
        } else if (parsed.actionType === 'RECENT_MEMORIES') {
          onNavigateTab('memories');
          onClose();
        }
      });
      return;
    }

    if (parsed.intent === 'SAVE_LOCATION' && parsed.itemName && parsed.location) {
      setPendingConfirmation({
        itemName: parsed.itemName,
        location: parsed.location,
      });
      const confirmPrompt = `Did you keep your ${parsed.itemName} in or at ${parsed.location}?`;
      setAssistantReply(confirmPrompt);
      speakAssistantResponse(confirmPrompt);
      return;
    }

    // 2. Crisp short item query (e.g., "I lost my keys" or "Where are my glasses?")
    if (
      (parsed.intent === 'FIND_ITEM' || parsed.intent === 'QUERY_LOCATION') &&
      parsed.itemName &&
      !conversationalOrClue
    ) {
      recordVoiceSuccess(`Searched for ${parsed.itemName} by voice.`);
      handoffToSmartFinder(parsed.itemName);
      return;
    }

    // 3. Conversational / clue-rich or ambiguous speech: consult Findly Gemini AI if enabled
    const aiSettings = getAISettings();
    if (!aiSettings.masterAiEnabled || !aiSettings.voiceAssistantEnabled) {
      const localQuery = parsed.itemName || trimmed;
      handoffToSmartFinder(localQuery, conversationalOrClue ? trimmed : undefined);
      return;
    }

    const reqId = ++voiceRequestIdRef.current;
    setIsUnderstanding(true);
    setAssistantReply(t.voice.thinking);

    try {
      const aiRes = await requestAIVoiceUnderstand({
        transcript: trimmed,
        belongings,
        memories,
        places,
      });

      if (voiceRequestIdRef.current !== reqId) return;
      setIsUnderstanding(false);

      if (aiRes.action === 'NAVIGATE' && aiRes.targetTab) {
        const ack = aiRes.spokenReply || 'Opening that screen now.';
        recordVoiceSuccess(`Navigated to ${aiRes.targetTab} via AI voice.`);
        executeWithDelay(ack, () => {
          if (aiRes.targetTab === 'capture') {
            onClose();
            onOpenCapture();
          } else {
            onNavigateTab(aiRes.targetTab as NavTab);
            onClose();
          }
        });
        return;
      }

      if (aiRes.action === 'ADD_MEMORY') {
        recordVoiceSuccess('Opened memory capture via AI voice.');
        executeWithDelay(aiRes.spokenReply || 'Opening memory capture.', () => {
          onClose();
          onOpenAddMemory();
        });
        return;
      }

      if (aiRes.action === 'ADD_BELONGING') {
        recordVoiceSuccess('Opened add belonging via AI voice.');
        executeWithDelay(aiRes.spokenReply || 'Opening add item.', () => {
          onClose();
          onOpenAddBelonging();
        });
        return;
      }

      if (aiRes.action === 'SAVE_LOCATION' && aiRes.itemName && aiRes.location) {
        setPendingConfirmation({
          itemName: aiRes.itemName,
          location: aiRes.location,
        });
        const confirmPrompt = `Did you keep your ${aiRes.itemName} in or at ${aiRes.location}?`;
        setAssistantReply(confirmPrompt);
        speakAssistantResponse(confirmPrompt);
        return;
      }

      const itemQuery = aiRes.itemName || parsed.itemName || trimmed;
      const clueText = aiRes.clue || (conversationalOrClue ? trimmed : undefined);
      handoffToSmartFinder(itemQuery, clueText);
    } catch {
      if (voiceRequestIdRef.current !== reqId) return;
      setIsUnderstanding(false);
      // Graceful fallback to local parser if network/AI route is temporarily unreachable
      const fallbackQuery = parsed.itemName || trimmed;
      const fallbackClue = conversationalOrClue ? trimmed : undefined;
      handoffToSmartFinder(fallbackQuery, fallbackClue);
    }
  };

  const handleConfirmSave = async () => {
    if (!pendingConfirmation) return;
    playSuccessChime();
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.6 },
      colors: ['#83CFFF', '#B9B5FF', '#DCE5F2'],
    });

    await onSaveBelongingLocation(pendingConfirmation.itemName, pendingConfirmation.location);
    recordVoiceSuccess(`Saved ${pendingConfirmation.itemName} location via voice.`);
    const savedMsg = `Saved! Your ${pendingConfirmation.itemName} is recorded at ${pendingConfirmation.location}.`;
    setAssistantReply(savedMsg);
    speakAssistantResponse(savedMsg);
    setPendingConfirmation(null);
    setTranscript('');
    setTypedInput('');
  };

  const handleCancelSave = () => {
    playWaterDropSound();
    setPendingConfirmation(null);
    setAssistantReply(null);
    stopSpeaking();
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    setErrorMsg(null);
    setTranscript(typedInput.trim());
    processUserInput(typedInput.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/45 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-lg my-6 rounded-3xl liquid-glass-elevated border border-white/95 shadow-2xl p-6 sm:p-7 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Ambient violet & lavender glow */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-56 h-56 rounded-full bg-gradient-to-br from-violet-400/25 to-purple-300/25 blur-3xl pointer-events-none" />

        {/* Header — Violet Voice Identity */}
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3.5 border-b border-violet-200/70 dark:border-violet-800/50 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center shadow-[0_6px_18px_rgba(124,58,237,0.38)] shrink-0 border border-white/50">
              <Mic className="w-5 h-5 text-violet-100" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-black text-[#172439] dark:text-white tracking-tight truncate">
                {t.voice.title}
              </h3>
              <p className="text-xs text-violet-700 dark:text-violet-300 font-semibold truncate">
                {isListening
                  ? 'Listening · Speak naturally'
                  : isUnderstanding
                  ? 'Processing · Understanding intent'
                  : assistantReply
                  ? 'Speaking · Ready to help'
                  : t.voice.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSpoken}
              className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                spokenEnabled
                  ? 'bg-white text-[#293B59] border-[#83CFFF] shadow-xs'
                  : 'bg-[#F2F6FC] text-[#647DAB] border-[#DCE5F2]'
              }`}
              title={spokenEnabled ? 'Spoken replies ON' : 'Spoken replies muted'}
            >
              {spokenEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#647DAB]" />
                  <span>Voice On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#8999AE]" />
                  <span>Muted</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              aria-label="Close voice assistant"
              className="w-9 h-9 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="relative z-10 mt-4 flex-1 overflow-y-auto no-scrollbar space-y-4">
          {/* Violet Glass Microphone Orb with Expanding Rings & Sound-Wave Visualizer */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-white/95 via-violet-50/70 to-purple-50/55 dark:from-slate-900/95 dark:via-violet-950/45 dark:to-slate-900/95 border border-violet-200/80 dark:border-violet-700/50 text-center flex flex-col items-center justify-center gap-3.5 shadow-sm relative overflow-hidden">
            {/* State indicator tabs: Listening / Processing / Speaking */}
            <div className="relative z-10 flex items-center gap-1.5 text-[11px] font-bold">
              <span
                className={`px-2.5 py-0.5 rounded-md border ${
                  isListening
                    ? 'bg-violet-600 text-white border-violet-500 shadow-xs'
                    : 'bg-white/80 dark:bg-slate-800 text-violet-700 dark:text-violet-300 border-violet-200/70 dark:border-violet-800'
                }`}
              >
                Listening
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-md border ${
                  isUnderstanding
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                    : 'bg-white/80 dark:bg-slate-800 text-[#647DAB] dark:text-slate-300 border-violet-200/70 dark:border-violet-800'
                }`}
              >
                Processing
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-md border ${
                  Boolean(assistantReply) && !isListening && !isUnderstanding
                    ? 'bg-purple-600 text-white border-purple-500 shadow-xs'
                    : 'bg-white/80 dark:bg-slate-800 text-[#647DAB] dark:text-slate-300 border-violet-200/70 dark:border-violet-800'
                }`}
              >
                Speaking
              </span>
            </div>

            <div className="relative flex items-center justify-center mt-1">
              {isListening && (
                <>
                  <div className="absolute -inset-3 rounded-full border-2 border-violet-500/70 findly-violet-ring pointer-events-none" />
                  <div className="absolute -inset-5 rounded-full border border-purple-400/50 findly-violet-ring pointer-events-none" />
                </>
              )}
              {isUnderstanding && (
                <div className="absolute -inset-2.5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin pointer-events-none" />
              )}

              <button
                type="button"
                onClick={isListening ? handleStopListening : handleStartListening}
                className={`findly-ripple relative z-10 w-24 h-24 rounded-full flex items-center justify-center cursor-pointer border-2 ${
                  isListening
                    ? 'bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 text-white border-violet-300 shadow-[0_0_32px_rgba(124,58,237,0.55)]'
                    : isUnderstanding
                    ? 'bg-gradient-to-br from-indigo-600 to-violet-700 text-white border-indigo-300 shadow-lg'
                    : 'bg-gradient-to-br from-[#FAFCFF] via-violet-50 to-purple-100/80 dark:from-slate-800 dark:to-violet-950 text-violet-700 dark:text-violet-200 border-violet-300 dark:border-violet-600 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),0_12px_28px_rgba(124,58,237,0.2)]'
                }`}
                title={isListening ? 'Stop listening' : 'Tap to speak'}
              >
                {isListening ? (
                  <MicOff className="w-10 h-10 text-white" />
                ) : (
                  <Mic className="w-10 h-10" strokeWidth={2.2} />
                )}
              </button>
            </div>

            {/* Live Sound Wave Visualizer (active when listening or speaking) */}
            {(isListening || (Boolean(assistantReply) && !isUnderstanding)) && (
              <div className="flex items-center justify-center gap-1 h-7" aria-hidden="true">
                {[0, 0.14, 0.28, 0.1, 0.22, 0.34, 0.18].map((delay, idx) => (
                  <span
                    key={idx}
                    style={{ animationDelay: `${delay}s` }}
                    className={`w-1.5 rounded-full findly-wave-bar ${
                      isListening
                        ? 'h-6 bg-gradient-to-t from-violet-600 to-purple-400'
                        : 'h-4 bg-gradient-to-t from-purple-500 to-fuchsia-400'
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="relative z-10">
              <span className="text-base font-black text-[#172439] dark:text-white block">
                {isListening
                  ? t.voice.listeningNow
                  : isUnderstanding
                  ? 'Thinking about your request...'
                  : t.voice.tapToSpeak}
              </span>
              <span className="text-xs text-violet-700 dark:text-violet-300 font-medium block mt-0.5">
                {speechSupported
                  ? isListening
                    ? 'Tap again to stop listening'
                    : `${langOption.nativeName} (${langOption.speechLang})`
                  : 'Speech input unavailable here — type a command below'}
              </span>
            </div>
          </div>

          {/* Recognized Speech Transcript */}
          {transcript && (
            <div className="p-4 rounded-2xl bg-white/95 dark:bg-slate-800 border border-violet-200/80 dark:border-violet-700/50 text-left shadow-xs findly-page-enter">
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 block mb-1">
                Recognized Speech
              </span>
              <p className="text-sm font-bold text-[#172439] dark:text-white">&ldquo;{transcript}&rdquo;</p>
            </div>
          )}

          {/* Assistant Response Display */}
          {assistantReply && !pendingConfirmation && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-50/90 to-purple-50/75 dark:from-violet-950/60 dark:to-purple-950/50 border border-violet-200 dark:border-violet-700/60 flex items-center justify-between gap-3 shadow-sm findly-page-enter">
              <div className="flex items-center gap-2.5">
                <Sparkles
                  className={`w-5 h-5 text-violet-600 dark:text-violet-300 shrink-0 ${
                    isUnderstanding ? 'animate-spin' : ''
                  }`}
                />
                <p className="text-sm font-extrabold text-[#172439] dark:text-white">{assistantReply}</p>
              </div>
              {!isUnderstanding && (
                <button
                  type="button"
                  onClick={() => speakAssistantResponse(assistantReply)}
                  className="p-2 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-700 shrink-0 cursor-pointer"
                  title="Replay response"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Error / Permission Message */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-[#F2F6FC] border border-[#AABBD1] text-[#293B59] text-xs font-medium flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#647DAB] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Pending Save Location Confirmation */}
          {pendingConfirmation && (
            <div className="p-5 rounded-3xl bg-white/95 border-2 border-[#83CFFF] shadow-md space-y-3 animate-in fade-in">
              <div className="flex items-center gap-2 text-[#293B59]">
                <HelpCircle className="w-5 h-5 text-[#647DAB] shrink-0" />
                <h4 className="text-sm font-extrabold text-[#172439]">
                  Confirm Saved Location
                </h4>
              </div>

              <div className="p-3 bg-[#FAFCFF] rounded-2xl border border-[#DCE5F2] space-y-1.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[#647DAB] font-semibold w-20">Item:</span>
                  <span className="font-extrabold text-[#172439] text-sm">
                    {pendingConfirmation.itemName}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#647DAB] font-semibold w-20">Location:</span>
                  <span className="font-extrabold text-[#172439] text-sm flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#647DAB]" />
                    {pendingConfirmation.location}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmSave}
                  className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl liquid-glass-chrome text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-95 transition cursor-pointer"
                >
                  <Check className="w-4 h-4 text-[#83CFFF]" />
                  <span>Yes, Save Location</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancelSave}
                  className="min-h-[44px] py-2.5 px-4 rounded-xl border border-[#DCE5F2] text-[#647DAB] text-xs font-semibold hover:bg-[#F2F6FC] transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Fallback / Typed Command Input */}
          <form onSubmit={handleTextSubmit} className="pt-1">
            <span className="text-[11px] font-black text-[#647DAB] uppercase tracking-wider block mb-1.5">
              {t.voice.typeCommandLabel}
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder={t.voice.typePlaceholder}
                className="flex-1 px-4 py-3 rounded-xl bg-white/95 border border-[#DCE5F2] text-[#172439] text-xs placeholder-[#8999AE] focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/50 focus:border-[#83CFFF]"
              />
              <button
                type="submit"
                className="min-h-[44px] py-2.5 px-4 rounded-xl liquid-glass-chrome text-white text-xs font-extrabold shrink-0 hover:shadow-md transition cursor-pointer"
              >
                {t.voice.goBtn}
              </button>
            </div>
          </form>

          {/* Natural Voice Command Examples */}
          <div className="pt-3 border-t border-[#DCE5F2]">
            <span className="text-[11px] font-black text-[#647DAB] uppercase tracking-wider block mb-2">
              {t.voice.examplesHeading}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'I lost my keys',
                'I was making tea earlier and misplaced my glasses',
                'Where are my glasses?',
                'Open my items',
                'Show my memories',
                'Open my reminders',
                'Save a new memory',
                'I kept my wallet in my jacket pocket',
              ].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  disabled={isUnderstanding}
                  onClick={() => {
                    setErrorMsg(null);
                    setTranscript(ex);
                    setTypedInput(ex);
                    processUserInput(ex);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white disabled:opacity-60 text-[#293B59] text-xs border border-[#DCE5F2] transition shadow-xs text-left font-semibold cursor-pointer"
                >
                  "{ex}"
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
