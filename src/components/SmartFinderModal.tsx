import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Sparkles,
  Check,
  RefreshCw,
  HelpCircle,
  X,
  Volume2,
  Package,
  BookOpen,
  History,
  Heart,
  Compass,
  Plus,
  Edit3,
  AlertCircle,
  Brain,
  Send,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Belonging, Memory, FamiliarPlace, DailyReminder } from '../types';
import {
  SmartFinderCandidate,
  SmartFinderSearchResult,
  searchSmartFinder,
} from '../utils/smartFinder';
import {
  AIGuessLocationResult,
  requestAILocationGuesses,
} from '../services/aiFinder';
import {
  AIClientError,
  AIQuotaScope,
  canRetryAIClientError,
  formatCooldownDuration,
  getRemainingCooldownSeconds,
} from '../services/apiConfig';
import { speakAssistantResponse, speakText, stopSpeaking } from '../utils/speech';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';
import { recordSmartFinderSuccess } from '../services/progressService';
import { useLanguage } from '../i18n/LanguageContext';

interface SmartFinderAIErrorState {
  message: string;
  category: string;
  retryable: boolean;
  quotaScope?: AIQuotaScope;
  retryAvailableAt?: string;
}

interface SmartFinderModalProps {
  isOpen: boolean;
  initialQuery?: string;
  initialClue?: string;
  belongings: Belonging[];
  memories: Memory[];
  places?: FamiliarPlace[];
  reminders?: DailyReminder[];
  onClose: () => void;
  onUpdateBelongingLocation: (
    id: string,
    newLocation: string,
    note?: string,
    status?: 'safe' | 'looking'
  ) => Promise<void>;
  onUpdateMemoryLocation: (
    id: string,
    newLocation: string,
    note?: string
  ) => Promise<void>;
  onCreateNewItemWithLocation: (
    name: string,
    location: string,
    note?: string
  ) => Promise<void>;
  onOpenCallFamily?: () => void;
  onOpenMemoryDetail?: (memory: Memory) => void;
}

const QUICK_SPOT_CHIPS = [
  'Study table',
  'Bedside nightstand',
  'Living room sofa',
  'Kitchen counter',
  'Jacket inner pocket',
  'Front hall key bowl',
  'Dresser top tray',
];

export const SmartFinderModal: React.FC<SmartFinderModalProps> = ({
  isOpen,
  initialQuery = '',
  initialClue = '',
  belongings,
  memories,
  places = [],
  reminders = [],
  onClose,
  onUpdateBelongingLocation,
  onUpdateMemoryLocation,
  onCreateNewItemWithLocation,
  onOpenCallFamily,
  onOpenMemoryDetail,
}) => {
  const { t } = useLanguage();
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);

  // Action states inside result view
  const [foundConfirmed, setFoundConfirmed] = useState(false);
  const [foundSpotInput, setFoundSpotInput] = useState('');
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
  const [newLocationInput, setNewLocationInput] = useState('');
  const [newNoteInput, setNewNoteInput] = useState('');
  const [showStillCantFind, setShowStillCantFind] = useState(false);

  // Add missing location form state
  const [showAddMissingForm, setShowAddMissingForm] = useState(false);
  const [missingItemName, setMissingItemName] = useState('');
  const [missingLocationInput, setMissingLocationInput] = useState('');
  const [missingNoteInput, setMissingNoteInput] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // AI Detective Mind state
  const [clueInput, setClueInput] = useState(initialClue);
  const [aiResult, setAiResult] = useState<AIGuessLocationResult | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiError, setAiError] = useState<SmartFinderAIErrorState | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const aiRequestIdRef = useRef(0);

  useEffect(() => {
    if (!aiError?.retryAvailableAt) return;
    if (getRemainingCooldownSeconds(aiError.retryAvailableAt) <= 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [aiError?.retryAvailableAt]);

  const runAIGuess = async (targetQuery: string, clueText?: string, speakResult = false) => {
    const cleanQ = targetQuery.trim();
    if (!cleanQ) return;

    const reqId = ++aiRequestIdRef.current;
    setIsAiThinking(true);
    setAiError(null);

    try {
      const guessRes = await requestAILocationGuesses({
        query: cleanQ,
        extraContext: clueText,
        belongings,
        memories,
        places,
        reminders,
      });

      if (aiRequestIdRef.current !== reqId) return;
      setAiResult(guessRes);
      if (speakResult && guessRes.spokenReply) {
        speakAssistantResponse(guessRes.spokenReply);
      }
    } catch (err: any) {
      if (aiRequestIdRef.current !== reqId) return;
      if (err instanceof AIClientError) {
        setAiError({
          message: err.message,
          category: err.category,
          retryable: err.retryable,
          quotaScope: err.quotaScope,
          retryAvailableAt: err.retryAvailableAt,
        });
      } else {
        setAiError({
          message: err?.message || 'AI reasoning is temporarily unavailable.',
          category: 'unknown',
          retryable: true,
        });
      }
    } finally {
      if (aiRequestIdRef.current === reqId) {
        setIsAiThinking(false);
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      setQueryInput(initialQuery);
      setActiveQuery(initialQuery);
      setClueInput(initialClue);
      setSelectedCandidateId(null);
      setFoundConfirmed(false);
      setFoundSpotInput('');
      setIsUpdatingLocation(false);
      setNewLocationInput('');
      setNewNoteInput('');
      setShowStillCantFind(false);
      setShowAddMissingForm(false);
      setMissingItemName(initialQuery);
      setMissingLocationInput('');
      setMissingNoteInput('');
      setActionFeedback(null);
      setAiResult(null);
      setAiError(null);
      setIsAiThinking(false);

      if (initialQuery.trim()) {
        const res = searchSmartFinder(initialQuery, belongings, memories, places);
        if (res.status === 'not_found' || res.status === 'no_location' || initialClue.trim()) {
          // Automatically engage AI reasoning when item is unrecorded or user spoke a contextual clue
          runAIGuess(initialQuery, initialClue, true);
        } else {
          speakAssistantResponse(res.spokenSummary);
        }
      }
    } else {
      aiRequestIdRef.current += 1;
      stopSpeaking();
    }
  }, [isOpen, initialQuery, initialClue]);

  if (!isOpen) return null;

  const result: SmartFinderSearchResult | null = activeQuery.trim()
    ? searchSmartFinder(activeQuery, belongings, memories, places)
    : null;

  const selectedCandidate: SmartFinderCandidate | undefined =
    selectedCandidateId && result
      ? result.candidates.find((c) => c.id === selectedCandidateId) || result.primaryMatch
      : result?.status === 'exact_match' || result?.status === 'no_location'
      ? result.primaryMatch
      : undefined;

  const isDisambiguating =
    result?.status === 'multiple_matches' && !selectedCandidateId;

  const handleRunSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    playWaterDropSound();
    setActiveQuery(trimmed);
    setQueryInput(trimmed);
    setSelectedCandidateId(null);
    setFoundConfirmed(false);
    setIsUpdatingLocation(false);
    setShowStillCantFind(false);
    setShowAddMissingForm(false);
    setMissingItemName(trimmed);
    setActionFeedback(null);
    setAiResult(null);
    setAiError(null);

    const res = searchSmartFinder(trimmed, belongings, memories, places);
    if (res.status === 'not_found' || res.status === 'no_location' || clueInput.trim()) {
      runAIGuess(trimmed, clueInput, true);
    } else {
      speakAssistantResponse(res.spokenSummary);
    }
  };

  const handleSelectCandidate = (candidate: SmartFinderCandidate) => {
    playWaterDropSound();
    setSelectedCandidateId(candidate.id);
    setFoundConfirmed(false);
    setIsUpdatingLocation(false);
    setShowStillCantFind(false);
    setActionFeedback(null);
    setAiResult(null);
    setAiError(null);

    if (!candidate.lastKnownLocation) {
      runAIGuess(candidate.name, clueInput, true);
    } else {
      speakAssistantResponse(
        `Your ${candidate.name} was last recorded at ${candidate.lastKnownLocation}.`
      );
    }
  };

  const handleFoundIt = async () => {
    if (!selectedCandidate) return;
    playSuccessChime();
    confetti({
      particleCount: 55,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#83CFFF', '#B9B5FF', '#DCE5F2', '#AABBD1'],
    });

    if (selectedCandidate.source === 'belonging' && selectedCandidate.lastKnownLocation) {
      await onUpdateBelongingLocation(
        selectedCandidate.id,
        selectedCandidate.lastKnownLocation,
        undefined,
        'safe'
      );
    }

    setFoundConfirmed(true);
    setIsUpdatingLocation(false);
    setShowStillCantFind(false);
    setFoundSpotInput(selectedCandidate.lastKnownLocation || '');
    recordSmartFinderSuccess(selectedCandidate.name);
    const msg = `Wonderful! Glad you found your ${selectedCandidate.name}.`;
    setActionFeedback(msg);
    speakAssistantResponse(msg);
  };

  const handleSaveFoundSpot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate || !foundSpotInput.trim()) return;
    const spot = foundSpotInput.trim();
    playSuccessChime();
    if (selectedCandidate.source === 'belonging') {
      await onUpdateBelongingLocation(
        selectedCandidate.id,
        spot,
        'Confirmed where found',
        'safe'
      );
    } else {
      await onUpdateMemoryLocation(
        selectedCandidate.id,
        spot,
        'Confirmed where found'
      );
    }
    const msg = `Updated ${selectedCandidate.name} location to ${spot}.`;
    setActionFeedback(msg);
    speakAssistantResponse(msg);
  };

  const handleSaveUpdatedLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate || !newLocationInput.trim()) return;
    const loc = newLocationInput.trim();
    const note = newNoteInput.trim() || undefined;
    playSuccessChime();

    if (selectedCandidate.source === 'belonging') {
      await onUpdateBelongingLocation(selectedCandidate.id, loc, note, 'safe');
    } else {
      await onUpdateMemoryLocation(selectedCandidate.id, loc, note);
    }

    setIsUpdatingLocation(false);
    setNewLocationInput('');
    setNewNoteInput('');
    recordSmartFinderSuccess(selectedCandidate.name);
    const msg = `Saved! Your ${selectedCandidate.name} is now recorded at ${loc}. Previous history was preserved.`;
    setActionFeedback(msg);
    speakAssistantResponse(msg);
  };

  const handleSaveMissingLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const loc = missingLocationInput.trim();
    if (!loc) return;

    playSuccessChime();
    if (selectedCandidate && result?.status === 'no_location') {
      if (selectedCandidate.source === 'memory') {
        await onUpdateMemoryLocation(
          selectedCandidate.id,
          loc,
          missingNoteInput.trim() || undefined
        );
      } else {
        await onUpdateBelongingLocation(
          selectedCandidate.id,
          loc,
          missingNoteInput.trim() || undefined,
          'safe'
        );
      }
      setShowAddMissingForm(false);
      const msg = `Location recorded! ${selectedCandidate.name} saved at ${loc}.`;
      setActionFeedback(msg);
      speakAssistantResponse(msg);
    } else {
      const name = (missingItemName || activeQuery || 'My Item').trim();
      await onCreateNewItemWithLocation(
        name,
        loc,
        missingNoteInput.trim() || undefined
      );
      setShowAddMissingForm(false);
      setActiveQuery(name);
      setQueryInput(name);
      recordSmartFinderSuccess(name);
      const msg = `Saved ${name} at ${loc} in your Findly vault.`;
      setActionFeedback(msg);
      speakAssistantResponse(msg);
    }
  };

  const getConfidenceBadgeStyle = (confidence: string) => {
    if (confidence === 'High') {
      return 'bg-[#293B59] text-white border-[#293B59]';
    }
    if (confidence === 'Medium') {
      return 'bg-[#83CFFF]/35 text-[#172439] border-[#83CFFF]';
    }
    return 'bg-[#B9B5FF]/30 text-[#172439] border-[#B9B5FF]';
  };

  const renderAIMindSection = (targetName: string) => (
    <div className="p-5 rounded-3xl liquid-glass-ice border-2 border-white shadow-lg space-y-4 animate-in fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-md water-shimmer shrink-0">
            <Brain className="w-5 h-5 text-[#83CFFF]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-[#293B59]">
                {t.smartFinder.aiMindTitle}
              </span>
              <Sparkles className="w-3.5 h-3.5 text-[#647DAB]" />
            </div>
            <p className="text-xs text-[#475D7D] font-medium">
              {t.smartFinder.subtitle}
            </p>
          </div>
        </div>

        {aiResult?.spokenReply && (
          <button
            type="button"
            onClick={() => speakText(aiResult.spokenReply)}
            className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#293B59] flex items-center justify-center border border-[#DCE5F2] shrink-0 cursor-pointer"
            title={t.common.readAloud}
          >
            <Volume2 className="w-4 h-4 text-[#647DAB]" />
          </button>
        )}
      </div>

      {/* Interactive Clue Input so AI can re-reason */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          playWaterDropSound();
          runAIGuess(targetName, clueInput, true);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          value={clueInput}
          onChange={(e) => setClueInput(e.target.value)}
          placeholder={t.smartFinder.cluePlaceholder}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/95 border border-[#DCE5F2] text-xs text-[#172439] placeholder-[#8999AE] focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/50"
        />
        <button
          type="submit"
          disabled={isAiThinking}
          className="min-h-[40px] px-4 py-2 rounded-xl liquid-glass-chrome text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md disabled:opacity-60 shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5 text-[#83CFFF]" />
          <span>{t.smartFinder.rethinkBtn}</span>
        </button>
      </form>

      {/* AI Loading State — Electric Blue Radar Sweep */}
      {isAiThinking && (
        <div className="p-4 rounded-2xl bg-sky-50/90 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-700/60 flex items-center gap-4">
          <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
            <span className="absolute inset-0 rounded-full border-2 border-sky-400/70 findly-radar-ring" />
            <span className="absolute inset-0 rounded-full border-2 border-cyan-400/60 findly-radar-ring-delay" />
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-cyan-500 text-white flex items-center justify-center shadow-md">
              <Compass className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-sm font-black text-[#172439] dark:text-white">
              {t.smartFinder.aiThinking}
            </p>
            <p className="text-xs text-sky-700 dark:text-sky-300 font-medium">
              {t.smartFinder.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* AI Error State */}
      {aiError && !isAiThinking && (() => {
        const remainingSecs = getRemainingCooldownSeconds(aiError.retryAvailableAt, nowMs);
        const allowRetry = canRetryAIClientError(
          {
            category: aiError.category as any,
            retryable: aiError.retryable,
            quotaScope: aiError.quotaScope,
            retryAvailableAt: aiError.retryAvailableAt,
          },
          nowMs
        );
        const isQuota = aiError.category === 'quota';
        return (
          <div
            className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
              isQuota
                ? 'bg-amber-50/95 border-amber-300 text-amber-950'
                : 'bg-white/95 border-[#AABBD1] text-[#293B59]'
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertCircle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isQuota ? 'text-amber-600' : 'text-[#647DAB]'
                }`}
              />
              <div className="space-y-1 min-w-0">
                <p className="font-black">
                  {isQuota
                    ? aiError.quotaScope === 'daily_exhausted'
                      ? 'AI Daily Usage Limit Reached'
                      : aiError.quotaScope === 'rate_limited'
                      ? 'Temporary AI Rate Limit'
                      : 'AI Usage Limit Reached'
                    : aiError.category === 'offline'
                    ? 'Device Appears Offline'
                    : 'AI Reasoning Temporarily Unavailable'}
                </p>
                <p className="font-medium leading-relaxed">{aiError.message}</p>
                <p className="text-[11px] opacity-85">
                  Your saved belongings, memories, and general spot suggestions below continue working without AI.
                </p>
              </div>
            </div>

            {(allowRetry || remainingSecs > 0) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {allowRetry ? (
                  <button
                    type="button"
                    onClick={() => runAIGuess(targetName, clueInput, true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#F2F6FC] text-[#293B59] border border-[#AABBD1] text-[11px] font-black cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>
                      {aiError.quotaScope === 'daily_exhausted'
                        ? 'Check AI Again'
                        : 'Retry AI Guesses'}
                    </span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/80 border border-amber-200 text-[11px] font-bold">
                    <Clock className="w-3 h-3 text-amber-600" />
                    <span>
                      {aiError.quotaScope === 'daily_exhausted'
                        ? `Daily quota resets in ~${formatCooldownDuration(remainingSecs)}`
                        : `Retry available in ${formatCooldownDuration(remainingSecs)}`}
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* AI Reasoning Results */}
      {aiResult && !isAiThinking && (
        <div className="space-y-3 animate-in fade-in">
          <div className="p-3.5 rounded-2xl bg-white/95 border border-white shadow-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#647DAB] block mb-1">
              AI Thought Process
            </span>
            <p className="text-sm font-semibold text-[#172439] leading-relaxed">
              {aiResult.reasoningSummary}
            </p>
          </div>

          <div className="space-y-2">
            {aiResult.topGuesses.map((guess, idx) => (
              <div
                key={idx}
                style={{ animationDelay: `${idx * 70}ms` }}
                className="p-3.5 rounded-2xl bg-white/95 dark:bg-slate-800/90 border border-sky-200/80 dark:border-sky-700/50 shadow-xs flex items-start gap-3 findly-page-enter"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-sky-500 to-cyan-600 text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h5 className="text-sm font-black text-[#172439]">
                      {guess.spot}
                    </h5>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${getConfidenceBadgeStyle(
                        guess.confidence
                      )}`}
                    >
                      {guess.confidence} Guess
                    </span>
                  </div>
                  <p className="text-xs text-[#475D7D] mt-1 leading-relaxed">
                    {guess.why}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {aiResult.nextStepTip && (
            <div className="p-3 rounded-2xl bg-[#FAFCFF]/90 border border-[#DCE5F2] text-xs font-semibold text-[#293B59] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#647DAB] shrink-0" />
              <span>{aiResult.nextStepTip}</span>
            </div>
          )}

          <p className="text-[11px] text-[#647DAB] font-medium">
            Note: These are intelligent AI guesses based on your saved context — not confirmed saved records.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/45 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-2xl my-4 rounded-3xl liquid-glass-elevated border border-white/95 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Ambient holographic sheen */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full bg-gradient-to-br from-[#83CFFF]/25 to-[#B9B5FF]/25 blur-3xl pointer-events-none" />

        {/* Header — Electric Blue & Cyan Radar Theme */}
        <div className="relative z-10 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-sky-200/70 dark:border-sky-800/50 bg-gradient-to-r from-white/90 via-sky-50/70 to-cyan-50/50 dark:from-slate-900/95 dark:via-sky-950/50 dark:to-slate-900/95 backdrop-blur-lg shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
              {isAiThinking && (
                <span className="absolute -inset-1 rounded-2xl border-2 border-sky-400/70 findly-radar-ring pointer-events-none" />
              )}
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white flex items-center justify-center shadow-[0_6px_18px_rgba(14,165,233,0.4)] border border-white/60">
                <Compass className="w-5 h-5 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-lg font-black text-[#172439] dark:text-white tracking-tight">
                {t.smartFinder.title}
              </h3>
              <p className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
                {t.smartFinder.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Close Smart Finder"
            className="w-10 h-10 rounded-full bg-[#F2F6FC] dark:bg-slate-800 hover:bg-[#DCE5F2] text-[#293B59] dark:text-slate-200 flex items-center justify-center transition border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Form Bar */}
        <div className="relative z-10 px-5 sm:px-6 pt-4 pb-3 bg-white/65 dark:bg-slate-900/65 border-b border-sky-200/60 dark:border-slate-700/80 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunSearch(queryInput);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sky-600 dark:text-sky-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder={t.smartFinder.searchPlaceholder}
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/95 dark:bg-slate-800 border border-sky-200 dark:border-sky-700/60 text-[#172439] dark:text-white placeholder-[#8999AE] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-400/60 focus:border-sky-500 shadow-inner"
              />
            </div>
            <button
              type="submit"
              className="findly-ripple py-3 px-5 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-600 hover:from-sky-600 hover:to-cyan-700 text-white text-sm font-black shadow-[0_8px_22px_-4px_rgba(14,165,233,0.5)] shrink-0 cursor-pointer"
            >
              {t.smartFinder.findBtn}
            </button>
          </form>
        </div>

        {/* Body */}
        <div className="relative z-10 p-5 sm:p-6 overflow-y-auto no-scrollbar space-y-5 flex-1">
          {/* Action feedback banner */}
          {actionFeedback && (
            <div className="p-4 rounded-2xl liquid-glass-ice border border-white flex items-center gap-3 shadow-sm animate-in fade-in">
              <div className="w-9 h-9 rounded-xl liquid-glass-chrome text-white flex items-center justify-center shrink-0">
                <Check className="w-5 h-5 text-[#83CFFF]" />
              </div>
              <p className="text-sm font-bold text-[#172439] leading-snug">
                {actionFeedback}
              </p>
            </div>
          )}

          {/* STATE 1: No query entered yet */}
          {!result && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 rounded-3xl liquid-glass-chrome mx-auto flex items-center justify-center shadow-lg water-shimmer">
                <Brain className="w-8 h-8 text-[#83CFFF]" />
              </div>
              <div>
                <h4 className="text-lg font-black text-[#172439]">
                  What are we looking for today?
                </h4>
                <p className="text-sm text-[#475D7D] mt-1 max-w-md mx-auto">
                  Search saved items or type any missing object — Findly AI can also reason through your rooms and daily habits to guess where it could be.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {['House Keys', 'Reading Glasses', 'Leather Wallet', 'TV Remote', 'Umbrella'].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleRunSearch(preset)}
                      className="px-4 py-2.5 rounded-2xl bg-white/90 hover:bg-white text-[#293B59] text-xs font-bold border border-[#DCE5F2] shadow-xs transition cursor-pointer"
                    >
                      {preset}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* STATE 2: Multiple Matches Disambiguation */}
          {result && isDisambiguating && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 rounded-3xl bg-white/95 border border-[#83CFFF]/70 shadow-sm flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#DCE5F2] to-[#83CFFF]/40 flex items-center justify-center shrink-0">
                    <HelpCircle className="w-5 h-5 text-[#293B59]" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-[#172439]">
                      Which item did you mean?
                    </h4>
                    <p className="text-sm text-[#475D7D] mt-0.5">
                      I found {result.candidates.length} saved entries matching "{result.query}". Tap one to open its full details.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(result.spokenSummary)}
                  className="p-2.5 rounded-xl bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] border border-[#DCE5F2] shrink-0"
                  title="Read aloud"
                >
                  <Volume2 className="w-4 h-4 text-[#647DAB]" />
                </button>
              </div>

              <div className="space-y-2.5">
                {result.candidates.map((cand) => (
                  <button
                    key={`${cand.source}-${cand.id}`}
                    type="button"
                    onClick={() => handleSelectCandidate(cand)}
                    className="w-full p-4 rounded-3xl liquid-glass border border-white hover:border-[#83CFFF] shadow-sm hover:shadow-md transition text-left flex items-center gap-4 cursor-pointer"
                  >
                    {cand.photoUrl ? (
                      <img
                        src={cand.photoUrl}
                        alt={cand.name}
                        className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-xs shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-[#DCE5F2] flex items-center justify-center shrink-0">
                        <Package className="w-6 h-6 text-[#293B59]" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#DCE5F2]/80 text-[#293B59] border border-white">
                        {cand.source === 'belonging' ? 'Tracked Item' : 'Saved Memory'}
                      </span>
                      <h5 className="text-base font-black text-[#172439] truncate mt-1">
                        {cand.name}
                      </h5>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#647DAB] mt-0.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {cand.lastKnownLocation || 'No saved location recorded yet'}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STATE 3: Not Found or Insufficient Saved Location — AI Mind Automatically Engages! */}
          {result &&
            (result.status === 'not_found' ||
              (result.status === 'no_location' && selectedCandidate)) && (
              <div className="space-y-5 animate-in fade-in">
                {/* Honest Saved-Record Status */}
                <div className="p-5 rounded-3xl bg-white/95 border border-[#DCE5F2] shadow-md space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/40 flex items-center justify-center shrink-0 border border-white">
                        <AlertCircle className="w-5 h-5 text-[#293B59]" />
                      </div>
                      <div>
                        <span className="text-[11px] font-black uppercase tracking-wider text-[#647DAB] block">
                          {selectedCandidate
                            ? `Matched: ${selectedCandidate.name}`
                            : 'No Saved Location Found'}
                        </span>
                        <p className="text-sm font-bold text-[#172439] mt-1 leading-relaxed">
                          I don't have a saved location record for "{activeQuery}" yet — below are AI guesses using your rooms and habits, or you can save its spot now.
                        </p>
                      </div>
                    </div>
                  </div>

                  {selectedCandidate?.photoUrl && (
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAFCFF] border border-[#DCE5F2]">
                      <img
                        src={selectedCandidate.photoUrl}
                        alt={selectedCandidate.name}
                        className="w-14 h-14 rounded-xl object-cover border border-white"
                      />
                      <div className="min-w-0">
                        <h5 className="text-sm font-extrabold text-[#172439] truncate">
                          {selectedCandidate.name}
                        </h5>
                        <p className="text-xs text-[#475D7D] line-clamp-2">
                          {selectedCandidate.savedNotes}
                        </p>
                      </div>
                    </div>
                  )}

                  {!showAddMissingForm ? (
                    <button
                      type="button"
                      onClick={() => {
                        playTapSound();
                        setShowAddMissingForm(true);
                      }}
                      className="w-full min-h-[46px] py-2.5 px-5 rounded-2xl bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] text-xs font-extrabold border border-[#AABBD1] flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-[#647DAB]" />
                      <span>Add Last Recorded Location</span>
                    </button>
                  ) : (
                    <form
                      onSubmit={handleSaveMissingLocation}
                      className="p-4 rounded-2xl bg-[#FAFCFF] border border-[#83CFFF]/70 space-y-3 animate-in fade-in"
                    >
                      {!selectedCandidate && (
                        <div>
                          <label className="block text-xs font-bold text-[#293B59] mb-1">
                            Item Name
                          </label>
                          <input
                            type="text"
                            value={missingItemName}
                            onChange={(e) => setMissingItemName(e.target.value)}
                            placeholder="e.g. House Keys"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE5F2] text-sm text-[#172439]"
                            required
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-bold text-[#293B59] mb-1">
                          Where did you last keep it? *
                        </label>
                        <input
                          type="text"
                          value={missingLocationInput}
                          onChange={(e) => setMissingLocationInput(e.target.value)}
                          placeholder="e.g. Study table beside the lamp"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE5F2] text-sm text-[#172439]"
                          required
                          autoFocus
                        />
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {QUICK_SPOT_CHIPS.slice(0, 5).map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setMissingLocationInput(chip)}
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#F2F6FC] text-[#293B59] text-xs font-semibold border border-[#DCE5F2]"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#293B59] mb-1">
                          Helpful Note (Optional)
                        </label>
                        <input
                          type="text"
                          value={missingNoteInput}
                          onChange={(e) => setMissingNoteInput(e.target.value)}
                          placeholder="e.g. Next to the blue lamp"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE5F2] text-xs text-[#172439]"
                        />
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAddMissingForm(false)}
                          className="flex-1 min-h-[44px] py-2 rounded-xl border border-[#DCE5F2] text-[#647DAB] text-xs font-bold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="flex-1 min-h-[44px] py-2 rounded-xl liquid-glass-chrome text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4 text-[#83CFFF]" />
                          <span>Save Location</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* AI Detective Mind Guesses */}
                {renderAIMindSection(selectedCandidate?.name || activeQuery)}

                {/* Quick fallback general spots */}
                {result.generalSuggestions.length > 0 && (
                  <div className="p-5 rounded-3xl liquid-glass border border-white/95 space-y-3">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#647DAB] block">
                        OTHER GENERAL PLACES TO CHECK
                      </span>
                      <p className="text-xs text-[#475D7D] mt-0.5">
                        Standard checklist for this item type
                      </p>
                    </div>
                    <ul className="space-y-2">
                      {result.generalSuggestions.map((spot, idx) => (
                        <li
                          key={idx}
                          className="p-3 rounded-2xl bg-white/85 border border-[#DCE5F2] text-xs font-semibold text-[#172439] flex items-start gap-2.5"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#DCE5F2] text-[#293B59] text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span>{spot}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

          {/* STATE 4: Full Smart Finder Result View */}
          {result &&
            selectedCandidate &&
            selectedCandidate.lastKnownLocation && (
              <div className="space-y-5 animate-in fade-in">
                {/* Main Item + Photo + Last Recorded Location Card */}
                <div className="p-5 rounded-3xl bg-white/95 border border-white shadow-lg space-y-4">
                  <div className="flex items-start gap-4">
                    {selectedCandidate.photoUrl && (
                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-white shadow-md bg-[#DCE5F2] shrink-0">
                        <img
                          src={selectedCandidate.photoUrl}
                          alt={selectedCandidate.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCE5F2]/80 text-[#293B59] text-[10px] font-black uppercase tracking-wider border border-white">
                            {selectedCandidate.source === 'belonging' ? (
                              <>
                                <Package className="w-3 h-3 text-[#647DAB]" />
                                <span>Saved Belonging</span>
                              </>
                            ) : (
                              <>
                                <BookOpen className="w-3 h-3 text-[#647DAB]" />
                                <span>Saved Memory</span>
                              </>
                            )}
                          </span>
                          <h4 className="text-xl sm:text-2xl font-black text-[#172439] mt-1 tracking-tight">
                            {selectedCandidate.name}
                          </h4>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            speakText(
                              `Your ${selectedCandidate.name} was last recorded at ${selectedCandidate.lastKnownLocation}. ${selectedCandidate.savedNotes}`
                            )
                          }
                          className="w-10 h-10 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center border border-[#DCE5F2] shrink-0 cursor-pointer"
                          title="Read result aloud"
                        >
                          <Volume2 className="w-5 h-5 text-[#647DAB]" />
                        </button>
                      </div>

                      {selectedCandidate.lastUpdated && (
                        <div className="flex items-center gap-1.5 text-xs text-[#647DAB] font-semibold mt-1">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Recorded{' '}
                            {new Date(selectedCandidate.lastUpdated).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Prominent Last Recorded Location */}
                  <div className="p-4 rounded-2xl liquid-glass-ice border border-white flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl liquid-glass-chrome text-white flex items-center justify-center shrink-0 shadow-sm">
                      <MapPin className="w-5 h-5 text-[#83CFFF]" />
                    </div>
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#647DAB] block">
                        Last Recorded Location (Saved Record)
                      </span>
                      <p className="text-lg font-black text-[#172439] mt-0.5">
                        {selectedCandidate.lastKnownLocation}
                      </p>
                    </div>
                  </div>

                  {/* Saved Notes */}
                  {selectedCandidate.savedNotes && (
                    <div className="p-3.5 rounded-2xl bg-[#FAFCFF] border border-[#DCE5F2]">
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#647DAB] block mb-1">
                        Saved Notes
                      </span>
                      <p className="text-sm text-[#293B59] whitespace-pre-line leading-relaxed">
                        {selectedCandidate.savedNotes}
                      </p>
                    </div>
                  )}

                  {selectedCandidate.memoryRef && onOpenMemoryDetail && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenMemoryDetail(selectedCandidate.memoryRef!);
                        onClose();
                      }}
                      className="text-xs font-bold text-[#647DAB] hover:text-[#172439] underline"
                    >
                      Open full memory story →
                    </button>
                  )}

                  {/* Preserved Previous Location History */}
                  {selectedCandidate.locationHistory.length > 1 && (
                    <div className="pt-2 border-t border-[#DCE5F2]">
                      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#647DAB] mb-2">
                        <History className="w-3.5 h-3.5" />
                        <span>Previous Location History</span>
                      </div>
                      <div className="space-y-1.5 max-h-28 overflow-y-auto no-scrollbar">
                        {selectedCandidate.locationHistory.slice(1, 5).map((hist, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between text-xs px-3 py-1.5 rounded-xl bg-[#F2F6FC] text-[#293B59] border border-[#DCE5F2]/70"
                          >
                            <span className="font-semibold truncate">
                              {hist.location}
                              {hist.note ? ` — ${hist.note}` : ''}
                            </span>
                            <span className="text-[11px] text-[#647DAB] shrink-0 ml-2">
                              {new Date(hist.timestamp).toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* THREE ACCESSIBLE PRIMARY ACTION BUTTONS */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={handleFoundIt}
                    className="min-h-[52px] py-3 px-4 rounded-2xl liquid-button-electric text-[#172439] text-sm font-black flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-97 transition cursor-pointer"
                  >
                    <Check className="w-5 h-5" />
                    <span>I Found It!</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setIsUpdatingLocation(!isUpdatingLocation);
                      setFoundConfirmed(false);
                      setNewLocationInput('');
                    }}
                    className="min-h-[52px] py-3 px-4 rounded-2xl liquid-glass-chrome text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-97 transition cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 text-[#83CFFF]" />
                    <span>Update Last Location</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playWaterDropSound();
                      setShowStillCantFind(true);
                      setIsUpdatingLocation(false);
                      runAIGuess(selectedCandidate.name, clueInput, true);
                    }}
                    className="min-h-[52px] py-3 px-4 rounded-2xl bg-white/95 hover:bg-white text-[#293B59] text-sm font-extrabold border border-[#AABBD1] flex items-center justify-center gap-2 shadow-sm hover:shadow-md active:scale-97 transition cursor-pointer"
                  >
                    <Brain className="w-4 h-4 text-[#647DAB]" />
                    <span>Still Can't Find It</span>
                  </button>
                </div>

                {/* Optional Confirm Where Found Panel */}
                {foundConfirmed && (
                  <form
                    onSubmit={handleSaveFoundSpot}
                    className="p-4 rounded-3xl bg-white/95 border-2 border-[#83CFFF] shadow-md space-y-3 animate-in fade-in"
                  >
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#647DAB]" />
                      <h5 className="text-sm font-black text-[#172439]">
                        Great news! Would you like to record or confirm where you found it?
                      </h5>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={foundSpotInput}
                        onChange={(e) => setFoundSpotInput(e.target.value)}
                        placeholder="Where did you find it?"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAFCFF] border border-[#DCE5F2] text-sm text-[#172439]"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 py-2 rounded-xl liquid-glass-chrome text-white text-xs font-extrabold shrink-0 cursor-pointer"
                      >
                        Confirm Found Location
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Update Last Location Form */}
                {isUpdatingLocation && (
                  <form
                    onSubmit={handleSaveUpdatedLocation}
                    className="p-4 rounded-3xl bg-white/95 border-2 border-[#83CFFF] shadow-md space-y-3 animate-in fade-in"
                  >
                    <h5 className="text-sm font-black text-[#172439]">
                      Update Last Recorded Location (History Preserved)
                    </h5>
                    <div>
                      <label className="block text-xs font-bold text-[#293B59] mb-1">
                        New Location *
                      </label>
                      <input
                        type="text"
                        value={newLocationInput}
                        onChange={(e) => setNewLocationInput(e.target.value)}
                        placeholder={`e.g. Dining table (previously ${selectedCandidate.lastKnownLocation})`}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAFCFF] border border-[#DCE5F2] text-sm text-[#172439]"
                        required
                        autoFocus
                      />
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {QUICK_SPOT_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setNewLocationInput(chip)}
                            className="px-2.5 py-1 rounded-lg bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] text-xs font-semibold border border-[#DCE5F2]"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#293B59] mb-1">
                        Optional Note
                      </label>
                      <input
                        type="text"
                        value={newNoteInput}
                        onChange={(e) => setNewNoteInput(e.target.value)}
                        placeholder="Any helpful context (e.g. inside blue coat pocket)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAFCFF] border border-[#DCE5F2] text-xs text-[#172439]"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsUpdatingLocation(false)}
                        className="flex-1 min-h-[44px] py-2 rounded-xl border border-[#DCE5F2] text-[#647DAB] text-xs font-bold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 min-h-[44px] py-2 rounded-xl liquid-glass-chrome text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-4 h-4 text-[#83CFFF]" />
                        <span>Save New Location</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* AI Detective Mind Section — interactive on any item */}
                {renderAIMindSection(selectedCandidate.name)}

                {/* OTHER PLACES TO CHECK (Strictly labeled as general suggestions) */}
                <div className="p-5 rounded-3xl liquid-glass border border-white/95 space-y-3">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-[#293B59] block">
                      OTHER PLACES TO CHECK
                    </span>
                    <p className="text-xs text-[#475D7D] mt-0.5">
                      {showStillCantFind
                        ? 'Additional general places to check (not saved or confirmed records):'
                        : 'General suggestions for this item type — not confirmed saved locations:'}
                    </p>
                  </div>

                  <ul className="space-y-2">
                    {(showStillCantFind
                      ? result.alternateSuggestions
                      : result.generalSuggestions
                    ).map((spot, idx) => (
                      <li
                        key={idx}
                        className="p-3.5 rounded-2xl bg-white/90 border border-[#DCE5F2] text-sm font-semibold text-[#172439] flex items-start gap-3"
                      >
                        <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/40 text-[#293B59] text-xs font-black flex items-center justify-center shrink-0 mt-0.5 border border-white">
                          {idx + 1}
                        </span>
                        <span>{spot}</span>
                      </li>
                    ))}
                  </ul>

                  {showStillCantFind && onOpenCallFamily && (
                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#DCE5F2]">
                      <p className="text-xs text-[#475D7D] font-medium">
                        Take a calm breath. You can also ask a trusted family member to help look with you.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCallFamily();
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#F2F6FC] text-[#293B59] text-xs font-extrabold border border-[#AABBD1] flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
                      >
                        <Heart className="w-4 h-4 text-[#B9B5FF] fill-[#B9B5FF]/40" />
                        <span>Call Family for Help</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Switch between other matching candidates if multiple existed */}
                {result.candidates.length > 1 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedCandidateId(null)}
                      className="text-xs font-bold text-[#647DAB] hover:text-[#172439] underline cursor-pointer"
                    >
                      ← View other {result.candidates.length} matching saved items
                    </button>
                  </div>
                )}
              </div>
            )}
        </div>
      </div>
    </div>
  );
};
