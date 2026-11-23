import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  History,
  Image as ImageIcon,
  Lightbulb,
  Lock,
  MessageSquareHeart,
  Mic,
  MicOff,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  Wrench,
} from 'lucide-react';
import {
  ApprovedImprovementTip,
  ExperienceMood,
  FeedbackRecord,
  FeedbackSectionType,
  NavTab,
  RecommendedFixAction,
  SupportChatMessage,
} from '../types';
import {
  confirmFeedbackResolution,
  deleteMyFeedbackRecord,
  fetchApprovedImprovements,
  getMyFeedbackHistory,
  getStoredAIConsent,
  retryQueuedFeedbackAI,
  saveStoredAIConsent,
  sendSupportChatMessage,
  submitAndAnalyzeFeedback,
} from '../services/feedbackService';
import {
  AIClientError,
  canRetryAIClientError,
  formatCooldownDuration,
  getRemainingCooldownSeconds,
} from '../services/apiConfig';
import {
  ConnectionTestOutcome,
  ensureInitialAIConnectionCheck,
  testAIConnection,
} from '../services/aiFinder';
import {
  clearSupportChatHistory,
  getSupportChatHistory,
  saveSupportChatHistory,
} from '../services/aiAutomationService';
import {
  AIConnectionStatusBadge,
  useAIConnectionStatus,
} from './AIConnectionStatusBadge';
import {
  getAccessibilityPrefs,
  saveAccessibilityPrefs,
} from '../utils/accessibility';
import { setVoiceSpokenSetting } from '../services/storage';
import { playSuccessChime, playTapSound, playWaterDropSound } from '../utils/audio';
import {
  isSpeechRecognitionSupported,
  speakAssistantResponse,
  speakText,
} from '../utils/speech';
import { useLanguage } from '../i18n/LanguageContext';
import { getLanguageOption } from '../i18n/translations';
import { AdminFeedbackDashboard } from './AdminFeedbackDashboard';
import { FEATURE_THEMES } from '../utils/featureThemes';
import { SmartEmptyState } from './SmartEmptyState';

type ActiveFeedbackTab =
  | 'report_problem'
  | 'suggest_improvement'
  | 'share_experience'
  | 'ai_chat'
  | 'history';

interface FeedbackCentreViewProps {
  onNavigateTab: (tab: NavTab) => void;
  onOpenSearch: () => void;
  onOpenCapture: () => void;
}

const EXPERIENCE_MOODS: {
  id: ExperienceMood;
  label: string;
  defaultTab: FeedbackSectionType | 'ai_chat';
}[] = [
  {
    id: 'working_well',
    label: 'Everything is working well.',
    defaultTab: 'share_experience',
  },
  {
    id: 'experiencing_problem',
    label: 'I am experiencing a problem.',
    defaultTab: 'report_problem',
  },
  {
    id: 'something_confusing',
    label: 'Something is confusing.',
    defaultTab: 'ai_chat',
  },
  {
    id: 'idea_for_improvement',
    label: 'I have an idea for improvement.',
    defaultTab: 'suggest_improvement',
  },
  {
    id: 'need_help',
    label: 'I need help using the application.',
    defaultTab: 'ai_chat',
  },
];

const SUGGESTED_CHAT_QUESTIONS = [
  'Help me fix a problem.',
  'I cannot save an item.',
  'Make the text bigger.',
  'I have an improvement idea.',
];

const AFFECTED_AREA_OPTIONS = [
  'Photo & Camera',
  'Saving Items or Memories',
  'Search & Finding Things',
  'Navigation & Buttons',
  'Text Size & Contrast',
  'Voice Assistant',
  'Speed & Performance',
  'Something Else',
];

function getRecordVisualStyle(record: FeedbackRecord): {
  cardClass: string;
  badgeClass: string;
  label: string;
} {
  if (record.userResolvedConfirmed === true || record.status === 'Resolved') {
    return {
      cardClass:
        'bg-gradient-to-br from-white/95 via-emerald-50/75 to-teal-50/55 dark:from-slate-900/95 dark:via-emerald-950/45 dark:to-slate-900/95 border-emerald-200 dark:border-emerald-700/60',
      badgeClass:
        'bg-emerald-600 text-white',
      label: 'Resolved',
    };
  }
  if (
    record.section === 'suggest_improvement' ||
    record.aiAnalysis?.solutionCategory === 'FEATURE_IMPROVEMENT'
  ) {
    return {
      cardClass:
        'bg-gradient-to-br from-white/95 via-amber-50/70 to-orange-50/45 dark:from-slate-900/95 dark:via-amber-950/40 dark:to-slate-900/95 border-amber-200 dark:border-amber-700/60',
      badgeClass:
        'bg-amber-500 text-white',
      label: 'Suggestion',
    };
  }
  return {
    cardClass:
      'bg-gradient-to-br from-white/95 via-rose-50/75 to-orange-50/45 dark:from-slate-900/95 dark:via-rose-950/45 dark:to-slate-900/95 border-rose-200 dark:border-rose-700/60',
    badgeClass:
      'bg-rose-500 text-white',
    label: 'Reported Problem',
  };
}

export const FeedbackCentreView: React.FC<FeedbackCentreViewProps> = ({
  onNavigateTab,
  onOpenSearch,
  onOpenCapture,
}) => {
  const { language } = useLanguage();
  const speechLang = getLanguageOption(language).speechLang;
  const speechSupported = isSpeechRecognitionSupported();
  const feedbackTheme = FEATURE_THEMES.feedback;

  const [showAdminDashboard, setShowAdminDashboard] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveFeedbackTab>('report_problem');
  const [experienceMood, setExperienceMood] = useState<ExperienceMood>('experiencing_problem');

  // Feedback form state
  const [problemDescription, setProblemDescription] = useState('');
  const [affectedArea, setAffectedArea] = useState('');
  const [whatTryingToDo, setWhatTryingToDo] = useState('');
  const [whatHappenedInstead, setWhatHappenedInstead] = useState('');
  const [desiredChange, setDesiredChange] = useState('');
  const [showGuidingQuestions, setShowGuidingQuestions] = useState(false);
  const [aiConsentGranted, setAiConsentGranted] = useState<boolean>(() =>
    getStoredAIConsent()
  );

  // Voice dictation state
  const [isDictatingForm, setIsDictatingForm] = useState(false);
  const [isDictatingChat, setIsDictatingChat] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Submission & history state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latestSubmitted, setLatestSubmitted] = useState<FeedbackRecord | null>(null);
  const [submissionNotice, setSubmissionNotice] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [appliedFixIds, setAppliedFixIds] = useState<Record<string, boolean>>({});
  const [history, setHistory] = useState<FeedbackRecord[]>(() => getMyFeedbackHistory());
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [approvedTips, setApprovedTips] = useState<ApprovedImprovementTip[]>([]);

  // Persistent Support Chat state (survives page navigation and app restarts)
  const [chatMessages, setChatMessages] = useState<SupportChatMessage[]>(() =>
    getSupportChatHistory()
  );
  const [chatInput, setChatInput] = useState('');
  const [isChatSending, setIsChatSending] = useState(false);
  const [chatConsentPromptOpen, setChatConsentPromptOpen] = useState(false);
  const [confirmClearChatOpen, setConfirmClearChatOpen] = useState(false);
  const [isTestingAI, setIsTestingAI] = useState(false);
  const [supportTestOutcome, setSupportTestOutcome] =
    useState<ConnectionTestOutcome | null>(null);
  const connectionStatus = useAIConnectionStatus();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inFlightChatRef = useRef(false);

  useEffect(() => {
    const hasCooldown =
      connectionStatus.status === 'quota_exceeded' ||
      Boolean(connectionStatus.retryAvailableAt) ||
      chatMessages.some(
        (m) =>
          m.error &&
          m.retryAvailableAt &&
          getRemainingCooldownSeconds(m.retryAvailableAt) > 0
      );
    if (!hasCooldown) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [connectionStatus.status, connectionStatus.retryAvailableAt, chatMessages]);

  useEffect(() => {
    fetchApprovedImprovements().then(setApprovedTips);
  }, []);

  useEffect(() => {
    saveSupportChatHistory(chatMessages);
  }, [chatMessages]);

  useEffect(() => {
    if (activeTab === 'ai_chat') {
      ensureInitialAIConnectionCheck().catch(() => {});
    }
  }, [activeTab]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatSending]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const showTempToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 4000);
  };

  const handleConsentChange = (checked: boolean) => {
    playTapSound();
    setAiConsentGranted(checked);
    saveStoredAIConsent(checked);
    if (checked) {
      setChatConsentPromptOpen(false);
    }
  };

  const applyConfirmedUserFix = (
    actionType: RecommendedFixAction,
    recordOrMsgId?: string
  ) => {
    playSuccessChime();
    const prefs = getAccessibilityPrefs();

    switch (actionType) {
      case 'INCREASE_TEXT_SIZE': {
        const nextScale = prefs.textScale === 'normal' ? 'large' : 'extra-large';
        saveAccessibilityPrefs({ ...prefs, textScale: nextScale });
        showTempToast(
          nextScale === 'extra-large'
            ? 'Text size increased to Extra Large.'
            : 'Text size increased to Large for easier reading.'
        );
        break;
      }
      case 'ENABLE_HIGH_CONTRAST': {
        saveAccessibilityPrefs({ ...prefs, highContrast: true });
        showTempToast('High Contrast clarity mode is now turned on.');
        break;
      }
      case 'ENABLE_LARGE_BUTTONS': {
        saveAccessibilityPrefs({ ...prefs, largeButtons: true });
        showTempToast('Larger Touch Buttons are now turned on.');
        break;
      }
      case 'ENABLE_SPOKEN_REPLIES': {
        setVoiceSpokenSetting(true);
        speakText('Spoken replies are now turned on.');
        showTempToast('Spoken voice replies are now enabled.');
        break;
      }
      case 'OPEN_SEARCH': {
        onOpenSearch();
        break;
      }
      case 'OPEN_CAPTURE': {
        onOpenCapture();
        break;
      }
      case 'OPEN_GUIDE': {
        onNavigateTab('guide');
        break;
      }
      case 'OPEN_ITEMS': {
        onNavigateTab('items');
        break;
      }
      default:
        break;
    }

    if (recordOrMsgId) {
      setAppliedFixIds((prev) => ({ ...prev, [recordOrMsgId]: true }));
      setChatMessages((prev) =>
        prev.map((m) =>
          m.id === recordOrMsgId && m.suggestedAction
            ? { ...m, suggestedAction: { ...m.suggestedAction, applied: true } }
            : m
        )
      );
    }
  };

  const startVoiceDictation = (target: 'form' | 'chat') => {
    if (!speechSupported) {
      showTempToast('Microphone dictation is not supported on this browser.');
      return;
    }

    if (isDictatingForm || isDictatingChat) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsDictatingForm(false);
      setIsDictatingChat(false);
      return;
    }

    try {
      const SpeechRec =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRec();
      recognition.lang = speechLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      if (target === 'form') setIsDictatingForm(true);
      else setIsDictatingChat(true);

      recognition.onresult = (event: any) => {
        const spoken = event?.results?.[0]?.[0]?.transcript?.trim();
        if (spoken) {
          if (target === 'form') {
            setProblemDescription((prev) => (prev ? `${prev} ${spoken}` : spoken));
          } else {
            setChatInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
          }
        }
      };

      recognition.onerror = () => {
        setIsDictatingForm(false);
        setIsDictatingChat(false);
        showTempToast('Could not hear voice clearly. You can type anytime.');
      };

      recognition.onend = () => {
        setIsDictatingForm(false);
        setIsDictatingChat(false);
      };

      recognition.start();
    } catch {
      setIsDictatingForm(false);
      setIsDictatingChat(false);
      showTempToast('Microphone could not be started.');
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemDescription.trim() || isSubmitting) return;

    playWaterDropSound();
    setIsSubmitting(true);
    setSubmissionNotice(null);

    const section: FeedbackSectionType =
      activeTab === 'suggest_improvement'
        ? 'suggest_improvement'
        : activeTab === 'share_experience'
        ? 'share_experience'
        : 'report_problem';

    try {
      const { record, aiNotice } = await submitAndAnalyzeFeedback({
        section,
        experienceMood,
        problemDescription,
        affectedArea,
        whatTryingToDo,
        whatHappenedInstead,
        desiredChange,
        aiConsentGranted,
      });

      setLatestSubmitted(record);
      setSubmissionNotice(aiNotice || null);
      setHistory(getMyFeedbackHistory());
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('findly-progress-updated'));
      }

      setProblemDescription('');
      setAffectedArea('');
      setWhatTryingToDo('');
      setWhatHappenedInstead('');
      setDesiredChange('');

      if (record.aiAnalysis?.friendlyExplanation) {
        playSuccessChime();
        speakAssistantResponse(record.aiAnalysis.friendlyExplanation);
      } else {
        playTapSound();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResolutionCheck = async (recordId: string, resolved: boolean) => {
    playTapSound();
    const next = await confirmFeedbackResolution(recordId, resolved);
    setHistory(next);
    if (latestSubmitted?.id === recordId) {
      const updated = next.find((r) => r.id === recordId) || null;
      setLatestSubmitted(updated);
    }
    if (resolved) {
      playSuccessChime();
      showTempToast("Thank you for confirming! We're glad Findly helped.");
    } else {
      showTempToast(
        'Noted — you can talk directly with Findly AI Help or inspect our next gentle step.'
      );
    }
  };

  const handleRetryAI = async (recordId: string) => {
    if (!aiConsentGranted) {
      showTempToast('Please turn on AI Analysis permission first to analyse queued feedback.');
      return;
    }
    playTapSound();
    setRetryingId(recordId);
    const res = await retryQueuedFeedbackAI(recordId);
    setRetryingId(null);
    if (res.record) {
      setHistory(getMyFeedbackHistory());
    }
    if (res.error) {
      showTempToast(res.error);
    } else {
      playSuccessChime();
      showTempToast('Feedback analysed with Findly AI.');
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    playTapSound();
    const next = await deleteMyFeedbackRecord(recordId);
    setHistory(next);
    if (latestSubmitted?.id === recordId) {
      setLatestSubmitted(null);
    }
    showTempToast('Feedback removed from your device and queue.');
  };

  const executeSupportChat = async (params: {
    baseHistory: SupportChatMessage[];
    typedContent?: string;
    appendUserMessage: boolean;
  }) => {
    if (inFlightChatRef.current) return;
    inFlightChatRef.current = true;
    setIsChatSending(true);
    playTapSound();

    let nextHistory = params.baseHistory;
    if (params.appendUserMessage && params.typedContent) {
      const content = params.typedContent.trim();
      const last = nextHistory[nextHistory.length - 1];
      const alreadyDuplicate = last && last.role === 'user' && last.text.trim() === content;
      if (!alreadyDuplicate) {
        const userMsg: SupportChatMessage = {
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'user',
          text: content,
          timestamp: new Date().toISOString(),
        };
        nextHistory = [...nextHistory, userMsg];
      }
      setChatInput('');
    }
    setChatMessages(nextHistory);

    try {
      const result = await sendSupportChatMessage(nextHistory.filter((m) => !m.error));
      const aiMsg: SupportChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: result.reply,
        followUpQuestion: result.followUpQuestion || undefined,
        suggestedAction:
          result.suggestedAction && result.suggestedAction.actionType !== 'NONE'
            ? { ...result.suggestedAction, applied: false }
            : undefined,
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, aiMsg]);
      speakAssistantResponse(result.reply);
    } catch (err: any) {
      const category = err instanceof AIClientError ? err.category : 'unknown';
      const retryable = err instanceof AIClientError ? err.retryable : true;
      const quotaScope = err instanceof AIClientError ? err.quotaScope : undefined;
      const retryAvailableAt =
        err instanceof AIClientError ? err.retryAvailableAt : undefined;
      const quotaMetric = err instanceof AIClientError ? err.quotaMetric : undefined;
      const model = err instanceof AIClientError ? err.model : undefined;
      const errText =
        err?.message || 'Findly AI is temporarily unavailable. Please try again.';

      if (params.appendUserMessage && params.typedContent) {
        const preserved = params.typedContent;
        setChatInput((current) => (current.trim() ? current : preserved));
      }

      const offlineMsg: SupportChatMessage = {
        id: `ai-err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: errText,
        timestamp: new Date().toISOString(),
        error: true,
        retryable,
        errorCategory: category,
        quotaScope,
        retryAvailableAt,
        quotaMetric,
        model,
      };
      setChatMessages((prev) => [...prev, offlineMsg]);
    } finally {
      inFlightChatRef.current = false;
      setIsChatSending(false);
    }
  };

  const handleSendChat = async (textToSend?: string) => {
    const content = (textToSend ?? chatInput).trim();
    if (!content || inFlightChatRef.current) return;

    if (!aiConsentGranted) {
      setChatConsentPromptOpen(true);
      return;
    }

    const cleanedBase = chatMessages.filter(
      (m, idx) => !(idx === chatMessages.length - 1 && m.error)
    );
    await executeSupportChat({
      baseHistory: cleanedBase,
      typedContent: textToSend ? undefined : content,
      appendUserMessage: true,
    });
  };

  const handleRetrySupportChat = async (errorMsgId: string) => {
    if (inFlightChatRef.current) return;
    const cleaned = chatMessages.filter((m) => m.id !== errorMsgId);
    const hasUser = cleaned.some((m) => m.role === 'user');
    if (!hasUser) return;
    await executeSupportChat({
      baseHistory: cleaned,
      appendUserMessage: false,
    });
  };

  const handleContinueInChatFromAnalysis = (record: FeedbackRecord) => {
    playTapSound();
    const summaryText = record.aiAnalysis?.clarifyingQuestion
      ? `${record.aiAnalysis.friendlyExplanation}\n\n${record.aiAnalysis.clarifyingQuestion}`
      : record.aiAnalysis?.friendlyExplanation ||
        'Let us look closely at this together. Tell me what you see on your screen right now.';

    setChatMessages([
      {
        id: `ctx-user-${Date.now()}`,
        role: 'user',
        text: record.problemDescription,
        timestamp: new Date().toISOString(),
      },
      {
        id: `ctx-ai-${Date.now() + 1}`,
        role: 'assistant',
        text: summaryText,
        suggestedAction:
          record.aiAnalysis?.recommendedFix &&
          record.aiAnalysis.recommendedFix.actionType !== 'NONE'
            ? { ...record.aiAnalysis.recommendedFix, applied: false }
            : undefined,
        timestamp: new Date().toISOString(),
      },
    ]);
    setActiveTab('ai_chat');
  };

  if (showAdminDashboard) {
    return <AdminFeedbackDashboard onBack={() => setShowAdminDashboard(false)} />;
  }

  return (
    <div className="space-y-5 pb-28 findly-page-enter">
      {/* Warm Coral Header Banner */}
      <section
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-7 shadow-xl ${feedbackTheme.cardClass}`}
      >
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-gradient-to-br from-rose-300/35 to-orange-200/30 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-black uppercase tracking-wider shadow-xs ${feedbackTheme.badgeClass}`}
              >
                <MessageSquareHeart className="w-3.5 h-3.5 findly-coral-breathe" />
                <span>FEEDBACK &amp; CORAL AI SUPPORT</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#172439] dark:text-white tracking-tight">
              Help Us Improve Findly
            </h1>
            <p className="text-xs sm:text-sm text-[#475D7D] dark:text-slate-300 font-medium max-w-xl leading-relaxed">
              Tell us in your own words if something feels difficult, broken, or could be gentler. Findly listens with patience and never blames you.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setShowAdminDashboard(true);
            }}
            className="self-start sm:self-center px-3.5 py-2.5 rounded-2xl liquid-glass text-[#293B59] dark:text-white text-xs font-extrabold border border-white/95 dark:border-slate-700 shadow-xs hover:bg-white dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Developer / Administrator Only"
          >
            <Lock className="w-3.5 h-3.5 text-rose-500" />
            <span>Developer Portal</span>
          </button>
        </div>

        {/* Polite Experience Mood Prompt */}
        <div className="relative z-10 mt-5 pt-4 border-t border-rose-200/70 dark:border-rose-800/40 space-y-2.5">
          <p className="text-sm font-black text-[#172439] dark:text-white">
            How is your experience with Findly?
          </p>
          <div className="flex flex-wrap gap-2">
            {EXPERIENCE_MOODS.map((m) => {
              const selected = experienceMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setExperienceMood(m.id);
                    setActiveTab(m.defaultTab);
                  }}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition cursor-pointer border ${
                    selected
                      ? feedbackTheme.buttonClass
                      : 'bg-white/90 dark:bg-slate-800/90 text-[#293B59] dark:text-slate-200 border-rose-200/80 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Action Toast */}
      {actionToast && (
        <div className={`p-3.5 rounded-2xl text-xs font-bold shadow-md flex items-center justify-between gap-2 findly-success-pop ${feedbackTheme.buttonClass}`}>
          <span>{actionToast}</span>
          <Check className="w-4 h-4 shrink-0" />
        </div>
      )}

      {/* 5 Navigation Sections */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {[
          { id: 'report_problem', label: 'Report a Problem', icon: AlertCircle },
          { id: 'suggest_improvement', label: 'Suggest an Improvement', icon: Lightbulb },
          { id: 'share_experience', label: 'Share Your Experience', icon: MessageSquareHeart },
          { id: 'ai_chat', label: 'Ask Findly AI for Help', icon: Bot },
          {
            id: 'history',
            label: `View Previous Feedback (${history.length})`,
            icon: History,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playTapSound();
                setActiveTab(tab.id as ActiveFeedbackTab);
              }}
              className={`p-3 rounded-2xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 text-center border cursor-pointer ${
                isActive
                  ? feedbackTheme.buttonClass
                  : 'liquid-glass text-[#293B59] dark:text-slate-200 border-rose-200/70 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-white' : 'text-rose-500 dark:text-rose-300'
                }`}
              />
              <span className="leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Privacy Consent Notice Bar */}
      <div className="rounded-3xl liquid-glass border border-white/95 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 rounded-2xl border flex items-center justify-center shrink-0 ${feedbackTheme.iconBgClass}`}>
            <ShieldCheck className={`w-5 h-5 ${feedbackTheme.iconColorClass}`} />
          </div>
          <div className="text-xs space-y-0.5">
            <p className="font-black text-[#172439] dark:text-white">
              Your Privacy Comes First
            </p>
            <p className="text-[#475D7D] dark:text-slate-300 leading-relaxed">
              Only the feedback message you write and basic app capability flags (like camera or voice availability) are sent to Findly AI.{' '}
              <strong className="text-[#293B59] dark:text-white">
                Your saved photos, memories, family contacts, and passwords are never shared.
              </strong>
            </p>
          </div>
        </div>

        <label className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-slate-800/90 border border-rose-200/80 dark:border-slate-700 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={aiConsentGranted}
            onChange={(e) => handleConsentChange(e.target.checked)}
            className="w-4 h-4 accent-rose-500 cursor-pointer"
          />
          <span className="text-xs font-extrabold text-[#293B59] dark:text-slate-100">
            Allow AI Analysis &amp; Help Chat
          </span>
        </label>
      </div>

      {/* Approved Helper Tips Published by Developer (if any) */}
      {approvedTips.length > 0 && activeTab !== 'history' && (
        <section className="rounded-3xl bg-gradient-to-r from-rose-50/90 to-orange-50/80 dark:from-rose-950/40 dark:to-slate-900 border border-rose-200/80 dark:border-rose-800/50 p-4 space-y-2 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-black text-[#172439] dark:text-white">
            <Sparkles className="w-4 h-4 text-rose-500" />
            <span>Helpful Updates &amp; Quick Tips from the Findly Team</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {approvedTips.slice(0, 4).map((tip) => (
              <div
                key={tip.id}
                className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-rose-200/70 dark:border-slate-700 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h4 className="text-xs font-black text-[#172439] dark:text-white">{tip.title}</h4>
                  <p className="text-[11px] text-[#475D7D] dark:text-slate-300 mt-0.5">{tip.message}</p>
                </div>
                {tip.actionType && tip.actionType !== 'NONE' && (
                  <button
                    type="button"
                    onClick={() => applyConfirmedUserFix(tip.actionType!, tip.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${feedbackTheme.buttonClass}`}
                  >
                    Apply
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 1, 2, 3: FEEDBACK COLLECTION FORM */}
      {(activeTab === 'report_problem' ||
        activeTab === 'suggest_improvement' ||
        activeTab === 'share_experience') && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitFeedback}
            className="rounded-3xl liquid-glass-elevated border border-rose-200/80 dark:border-slate-700 p-5 sm:p-6 space-y-4 shadow-lg"
          >
            <div>
              <h2 className="text-lg font-black text-[#172439] dark:text-white">
                {activeTab === 'report_problem'
                  ? 'Tell Us What Happened'
                  : activeTab === 'suggest_improvement'
                  ? 'Share Your Idea for Findly'
                  : 'Share Your Experience with Findly'}
              </h2>
              <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-0.5">
                {activeTab === 'report_problem'
                  ? 'Write or speak naturally in your own words. Even one short sentence is completely fine.'
                  : activeTab === 'suggest_improvement'
                  ? 'How could Findly feel simpler, clearer, or more helpful for you?'
                  : 'Let us know what feels comforting or anything you wish worked differently.'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-[#293B59] dark:text-slate-200">
                  Your message
                </label>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => startVoiceDictation('form')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer border ${
                      isDictatingForm
                        ? `${feedbackTheme.buttonClass} animate-pulse`
                        : 'bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border-rose-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isDictatingForm ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" />
                        <span>Listening... Tap to Stop</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5 text-rose-500" />
                        <span>Speak Instead of Typing</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <textarea
                rows={4}
                required
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder={
                  activeTab === 'report_problem'
                    ? 'For example: "My photo disappears when I save my keys" or "The buttons are too small to read easily"'
                    : activeTab === 'suggest_improvement'
                    ? 'For example: "Please add a bigger home button for saved medicines"'
                    : 'Share how Findly has been working for you...'
                }
                className="w-full p-4 rounded-2xl bg-white/95 dark:bg-slate-900 border-2 border-rose-200/80 dark:border-slate-700 focus:border-rose-400 outline-none text-sm text-[#172439] dark:text-white placeholder:text-[#8999AE] shadow-inner"
              />
            </div>

            {/* Optional Guiding Questions */}
            <div className="rounded-2xl bg-white/75 dark:bg-slate-800/75 border border-rose-200/70 dark:border-slate-700 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setShowGuidingQuestions((prev) => !prev);
                }}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-extrabold text-[#293B59] dark:text-slate-200 cursor-pointer hover:bg-white/60 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-rose-500" />
                  <span>Optional Extra Details (Helpful, Never Required)</span>
                </span>
                {showGuidingQuestions ? (
                  <ChevronUp className="w-4 h-4 text-rose-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-rose-500" />
                )}
              </button>

              {showGuidingQuestions && (
                <div className="px-4 pb-4 pt-2 space-y-3 border-t border-rose-200/70 dark:border-slate-700">
                  <div>
                    <label className="block text-[11px] font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                      Which part of Findly is causing difficulty?
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {AFFECTED_AREA_OPTIONS.map((area) => (
                        <button
                          key={area}
                          type="button"
                          onClick={() =>
                            setAffectedArea(affectedArea === area ? '' : area)
                          }
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                            affectedArea === area
                              ? 'bg-rose-500 text-white border-rose-500'
                              : 'bg-white dark:bg-slate-900 text-[#293B59] dark:text-slate-200 border-rose-200/80 dark:border-slate-700'
                          }`}
                        >
                          {area}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#293B59] dark:text-slate-200 mb-1">
                        What were you trying to do?
                      </label>
                      <input
                        type="text"
                        value={whatTryingToDo}
                        onChange={(e) => setWhatTryingToDo(e.target.value)}
                        placeholder="Optional..."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs text-[#172439] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#293B59] dark:text-slate-200 mb-1">
                        What happened instead?
                      </label>
                      <input
                        type="text"
                        value={whatHappenedInstead}
                        onChange={(e) => setWhatHappenedInstead(e.target.value)}
                        placeholder="Optional..."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs text-[#172439] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#293B59] dark:text-slate-200 mb-1">
                        What would you like Findly to do?
                      </label>
                      <input
                        type="text"
                        value={desiredChange}
                        onChange={(e) => setDesiredChange(e.target.value)}
                        placeholder="Optional..."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-xs text-[#172439] dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-[#475D7D] dark:text-slate-300 font-semibold">
                {aiConsentGranted
                  ? 'AI will analyse this gently and suggest a clear next step.'
                  : 'AI permission is off — this will be saved privately on your device.'}
              </span>

              <button
                type="submit"
                disabled={isSubmitting || !problemDescription.trim()}
                className={`findly-ripple px-5 py-3 rounded-2xl text-sm font-black disabled:opacity-50 flex items-center gap-2 cursor-pointer ${feedbackTheme.buttonClass}`}
              >
                <Send className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'Saving & Understanding...'
                    : aiConsentGranted
                    ? 'Send Feedback & Get Help'
                    : 'Save Privately'}
                </span>
              </button>
            </div>
          </form>

          {/* Latest Submitted Feedback & 3-Category AI Response Card */}
          {latestSubmitted && (() => {
            const visual = getRecordVisualStyle(latestSubmitted);
            return (
              <section
                className={`rounded-3xl border-2 p-5 sm:p-6 space-y-4 shadow-xl findly-page-enter ${visual.cardClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-9 h-9 rounded-2xl border flex items-center justify-center ${feedbackTheme.iconBgClass}`}
                    >
                      <Sparkles className={`w-4.5 h-4.5 findly-coral-breathe ${feedbackTheme.iconColorClass}`} />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-[#172439] dark:text-white">
                        {latestSubmitted.aiStatus === 'analyzed'
                          ? 'Findly AI Reviewed Your Feedback'
                          : 'Feedback Saved Safely'}
                      </h3>
                      <p className="text-[11px] text-[#475D7D] dark:text-slate-300">
                        Status:{' '}
                        <strong className="text-[#293B59] dark:text-white">
                          {latestSubmitted.status}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className={`px-3 py-1 rounded-full text-[11px] font-black ${visual.badgeClass}`}>
                      {visual.label}
                    </span>
                    {latestSubmitted.aiAnalysis && (
                      <span className="px-3 py-1 rounded-full bg-white/85 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 text-[11px] font-black border border-white dark:border-slate-700">
                        {latestSubmitted.aiAnalysis.category}
                      </span>
                    )}
                  </div>
                </div>

                {submissionNotice && (
                  <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-[#DCE5F2] dark:border-slate-700 text-xs font-semibold text-[#293B59] dark:text-slate-200">
                    {submissionNotice}
                  </div>
                )}

                {latestSubmitted.aiAnalysis && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-[#DCE5F2] dark:border-slate-700 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-[#172439] dark:text-white leading-relaxed">
                          {latestSubmitted.aiAnalysis.friendlyExplanation}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            speakText(
                              `${latestSubmitted.aiAnalysis?.friendlyExplanation}. ${latestSubmitted.aiAnalysis?.stepByStepFirstStep}`
                            )
                          }
                          className="p-2 rounded-xl bg-rose-50 dark:bg-slate-800 text-rose-600 dark:text-rose-300 hover:bg-rose-100 shrink-0 cursor-pointer"
                          title="Read aloud"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-slate-800 border border-rose-200/70 dark:border-slate-700 text-xs text-[#293B59] dark:text-slate-200">
                        <strong className="block mb-0.5">Gentle First Step:</strong>
                        <span>{latestSubmitted.aiAnalysis.stepByStepFirstStep}</span>
                      </div>

                      {latestSubmitted.aiAnalysis.clarifyingQuestion && (
                        <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#475D7D] dark:text-slate-300">
                            Follow-up: {latestSubmitted.aiAnalysis.clarifyingQuestion}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              handleContinueInChatFromAnalysis(latestSubmitted)
                            }
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${feedbackTheme.buttonClass}`}
                          >
                            Continue in AI Help Chat
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Category A: Confirmed User-Side Fix */}
                    {latestSubmitted.aiAnalysis.recommendedFix &&
                      latestSubmitted.aiAnalysis.recommendedFix.actionType !== 'NONE' && (
                        <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 to-orange-50 dark:from-slate-800 dark:to-slate-900 border-2 border-white dark:border-slate-700 space-y-2.5">
                          <div className="flex items-center gap-2 text-xs font-black text-[#172439] dark:text-white">
                            <Wrench className="w-4 h-4 text-rose-500" />
                            <span>Suggested Setting Adjustment</span>
                          </div>
                          <p className="text-xs font-semibold text-[#293B59] dark:text-slate-200">
                            {latestSubmitted.aiAnalysis.recommendedFix.confirmationPrompt}
                          </p>
                          {appliedFixIds[latestSubmitted.id] ? (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-200 text-xs font-black">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Applied!</span>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  applyConfirmedUserFix(
                                    latestSubmitted.aiAnalysis!.recommendedFix!.actionType,
                                    latestSubmitted.id
                                  )
                                }
                                className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${feedbackTheme.buttonClass}`}
                              >
                                Yes, {latestSubmitted.aiAnalysis.recommendedFix.buttonLabel}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setAppliedFixIds((prev) => ({
                                    ...prev,
                                    [latestSubmitted.id]: true,
                                  }))
                                }
                                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-200 text-xs font-bold border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
                              >
                                No, Thanks
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                    {latestSubmitted.aiAnalysis.solutionCategory === 'APPLICATION_BUG' && (
                      <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-rose-200 dark:border-rose-800/50 text-xs text-[#475D7D] dark:text-slate-300">
                        <strong className="text-[#172439] dark:text-white">Reported to Developer Team:</strong>{' '}
                        This looks like an application issue that our developers need to test and fix safely in code — we will never claim it is fixed until verified.
                      </div>
                    )}

                    {latestSubmitted.aiAnalysis.solutionCategory === 'FEATURE_IMPROVEMENT' && (
                      <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-amber-200 dark:border-amber-800/50 text-xs text-[#475D7D] dark:text-slate-300">
                        <strong className="text-[#172439] dark:text-white">Improvement Idea Logged:</strong>{' '}
                        Thank you! Your suggestion has been organized for the Findly development team.
                      </div>
                    )}

                    {/* Resolution Confirmation Loop */}
                    <div className="p-3.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-[#DCE5F2] dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#172439] dark:text-white">
                        Did this solve your problem?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleResolutionCheck(latestSubmitted.id, true)
                          }
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${
                            latestSubmitted.userResolvedConfirmed === true
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-emerald-50 dark:bg-slate-800 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-slate-700'
                          }`}
                        >
                          Yes, It Helped
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleResolutionCheck(latestSubmitted.id, false)
                          }
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${
                            latestSubmitted.userResolvedConfirmed === false
                              ? 'bg-rose-500 text-white border-rose-500'
                              : 'bg-rose-50 dark:bg-slate-800 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-slate-700'
                          }`}
                        >
                          Still Need Help
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            );
          })()}
        </div>
      )}

      {/* TAB 4: PATIENT AI SUPPORT CONVERSATION ("ASK FINDLY AI FOR HELP") */}
      {activeTab === 'ai_chat' && (
        <section className="rounded-3xl liquid-glass-elevated border border-rose-200/80 dark:border-slate-700 overflow-hidden shadow-xl flex flex-col">
          {/* Coral Chat Header with live AI Status & Controls */}
          <div className="p-4 sm:p-5 bg-gradient-to-r from-rose-50/90 to-orange-50/75 dark:from-rose-950/50 dark:to-slate-900 border-b border-rose-200/70 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md shrink-0 ${feedbackTheme.buttonClass}`}
              >
                <Bot className="w-6 h-6 findly-coral-breathe" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-black text-[#172439] dark:text-white">
                    Ask Findly AI for Help
                  </h2>
                  <AIConnectionStatusBadge snapshot={connectionStatus} compact />
                </div>
                <p className="text-[11px] text-[#475D7D] dark:text-slate-300 font-medium truncate">
                  Calm, step-by-step guidance • Saved safely across page changes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isTestingAI}
                onClick={async () => {
                  if (isTestingAI) return;
                  playTapSound();
                  setIsTestingAI(true);
                  try {
                    const outcome = await testAIConnection({ manualCheck: true });
                    setSupportTestOutcome(outcome);
                  } finally {
                    setIsTestingAI(false);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-800 hover:bg-white text-[#293B59] dark:text-slate-200 text-xs font-extrabold border border-rose-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Activity
                  className={`w-3.5 h-3.5 text-rose-500 ${
                    isTestingAI ? 'animate-pulse' : ''
                  }`}
                />
                <span>{isTestingAI ? 'Testing...' : 'Test AI Connection'}</span>
              </button>

              <button
                type="button"
                disabled={isChatSending}
                onClick={() => {
                  playTapSound();
                  setConfirmClearChatOpen((prev) => !prev);
                }}
                className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white text-[#293B59] dark:text-slate-200 text-xs font-bold border border-rose-200 dark:border-slate-700 flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                <span>Delete History</span>
              </button>
            </div>
          </div>

          {confirmClearChatOpen && (
            <div className="mx-4 mt-3 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-rose-900 dark:text-rose-100">
                Delete Support Chat conversation history?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setChatMessages(clearSupportChatHistory());
                    setConfirmClearChatOpen(false);
                  }}
                  className="px-3 py-1 rounded-xl bg-rose-600 text-white font-black cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearChatOpen(false)}
                  className="px-3 py-1 rounded-xl bg-white dark:bg-slate-800 text-[#172439] dark:text-slate-200 border border-[#DCE5F2] dark:border-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {supportTestOutcome && (
            <div
              className={`mx-4 mt-3 p-3 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 ${
                supportTestOutcome.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                  : supportTestOutcome.status === 'quota_exceeded'
                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                  : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-700 text-rose-900 dark:text-rose-200'
              }`}
            >
              <span>{supportTestOutcome.message}</span>
              <button
                type="button"
                onClick={() => setSupportTestOutcome(null)}
                className="text-[11px] font-black underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {(connectionStatus.status === 'unavailable' ||
            connectionStatus.status === 'quota_exceeded') && (
            <div className="mx-4 mt-3 p-3 rounded-2xl bg-white/95 dark:bg-slate-900 border border-rose-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#293B59] dark:text-slate-200">
                Offline tools stay active: browse saved photos, memories &amp; local search anytime.
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenSearch()}
                  className="px-2.5 py-1 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1 cursor-pointer"
                >
                  <Search className="w-3 h-3" />
                  <span>Search Local</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('memories')}
                  className="px-2.5 py-1 rounded-xl bg-[#F2F6FC] dark:bg-slate-800 border border-[#DCE5F2] dark:border-slate-700 font-bold text-[#172439] dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <ImageIcon className="w-3 h-3" />
                  <span>Memories</span>
                </button>
              </div>
            </div>
          )}

          {/* Privacy Consent Guard for Chat */}
          {chatConsentPromptOpen && !aiConsentGranted && (
            <div className="m-4 p-4 rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-700 space-y-2.5">
              <p className="text-xs font-bold text-[#172439] dark:text-white">
                Permission Required Before Sending Message to Findly AI
              </p>
              <p className="text-xs text-[#475D7D] dark:text-slate-300">
                To reply to your question, Findly sends only what you type here (never your photos, memories, or contacts) to our AI helper. Would you like to allow AI Help Chat?
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleConsentChange(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer ${feedbackTheme.buttonClass}`}
                >
                  Allow &amp; Continue
                </button>
                <button
                  type="button"
                  onClick={() => setChatConsentPromptOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-200 text-xs font-bold border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
                >
                  Not Now
                </button>
              </div>
            </div>
          )}

          {/* Suggested Quick Questions */}
          <div className="px-4 pt-3 flex flex-wrap gap-1.5">
            {SUGGESTED_CHAT_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isChatSending}
                onClick={() => {
                  const cleaned = chatMessages.filter(
                    (m, idx) => !(idx === chatMessages.length - 1 && m.error)
                  );
                  if (!aiConsentGranted) {
                    setChatConsentPromptOpen(true);
                    return;
                  }
                  executeSupportChat({
                    baseHistory: [...cleaned, {
                      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      role: 'user',
                      text: q,
                      timestamp: new Date().toISOString(),
                    }],
                    appendUserMessage: false,
                  });
                }}
                className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-slate-700 border border-rose-200/80 dark:border-slate-700 text-[11px] font-bold text-[#293B59] dark:text-slate-200 transition cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages List */}
          <div className="p-4 space-y-3 max-h-[380px] overflow-y-auto">
            {chatMessages.map((msg) => {
              const isQuotaError = msg.error && msg.errorCategory === 'quota';
              const remainingSecs = getRemainingCooldownSeconds(msg.retryAvailableAt, nowMs);
              const retryAllowed = msg.error
                ? canRetryAIClientError(
                    {
                      category: (msg.errorCategory || 'unknown') as any,
                      retryable: Boolean(msg.retryable),
                      quotaScope: msg.quotaScope,
                      retryAvailableAt: msg.retryAvailableAt,
                    },
                    nowMs
                  )
                : false;

              return (
                <div
                  key={msg.id}
                  className={`findly-page-enter flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl p-3.5 text-xs sm:text-sm space-y-2 shadow-xs break-words ${
                      msg.role === 'user'
                        ? feedbackTheme.buttonClass
                        : isQuotaError
                        ? 'bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                        : msg.error
                        ? 'bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
                        : 'bg-white/95 dark:bg-slate-800/95 border border-rose-200/75 dark:border-slate-700 text-[#172439] dark:text-white'
                    }`}
                  >
                    {msg.error && (
                      <div
                        className={`flex items-center gap-1.5 text-[11px] font-black ${
                          isQuotaError
                            ? 'text-amber-800 dark:text-amber-200'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isQuotaError
                            ? msg.quotaScope === 'daily_exhausted'
                              ? 'Daily Gemini Usage Limit Reached'
                              : msg.quotaScope === 'rate_limited'
                              ? 'Temporary Rate Limit Notice'
                              : 'AI Usage Limit Notice'
                            : msg.errorCategory === 'offline'
                            ? 'Offline Notice'
                            : 'Support Assistant Notice'}
                        </span>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <p className="leading-relaxed whitespace-pre-line font-medium break-words">
                        {msg.text}
                      </p>
                      {msg.role === 'assistant' && !msg.error && (
                        <button
                          type="button"
                          onClick={() => speakText(msg.text)}
                          className="p-1.5 rounded-lg bg-rose-50 dark:bg-slate-700 text-rose-500 dark:text-rose-300 shrink-0 cursor-pointer"
                          title="Read message aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {msg.error && (retryAllowed || remainingSecs > 0) && (
                      <div className="pt-1">
                        {retryAllowed ? (
                          <button
                            type="button"
                            disabled={isChatSending}
                            onClick={() => handleRetrySupportChat(msg.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-[11px] font-black cursor-pointer disabled:opacity-50 border ${
                              isQuotaError
                                ? 'text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700 hover:bg-amber-100/70'
                                : 'text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-700 hover:bg-rose-100/70'
                            }`}
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>
                              {msg.quotaScope === 'daily_exhausted'
                                ? 'Check After Reset'
                                : 'Retry'}
                            </span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-amber-200 dark:border-amber-700 text-[11px] font-bold text-amber-900 dark:text-amber-200">
                            <RefreshCw className="w-3 h-3 opacity-70" />
                            <span>
                              {msg.quotaScope === 'daily_exhausted'
                                ? `Resets in ~${formatCooldownDuration(remainingSecs)}`
                                : `Retry available in ${formatCooldownDuration(remainingSecs)}`}
                            </span>
                          </span>
                        )}
                      </div>
                    )}

                  {msg.followUpQuestion && (
                    <p className="text-xs font-bold text-[#475D7D] dark:text-slate-300 pt-1 border-t border-rose-200/60 dark:border-slate-700">
                      {msg.followUpQuestion}
                    </p>
                  )}

                  {msg.suggestedAction && msg.suggestedAction.actionType !== 'NONE' && (
                    <div className="p-2.5 rounded-xl bg-rose-50/80 dark:bg-slate-900 border border-rose-200/70 dark:border-slate-700 space-y-2">
                      <p className="text-[11px] font-bold text-[#293B59] dark:text-slate-200">
                        {msg.suggestedAction.confirmationPrompt}
                      </p>
                      {msg.suggestedAction.applied ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Done! Applied for you.</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            applyConfirmedUserFix(
                              msg.suggestedAction!.actionType,
                              msg.id
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer ${feedbackTheme.buttonClass}`}
                        >
                          Yes, {msg.suggestedAction.buttonLabel}
                        </button>
                      )}
                    </div>
                  )}
                  </div>
                </div>
              );
            })}

            {isChatSending && (
              <div className="flex justify-start" aria-live="polite">
                <div className="rounded-2xl px-4 py-3 bg-white/95 dark:bg-slate-800 border border-rose-200/80 dark:border-slate-700 text-xs font-bold text-rose-600 dark:text-rose-300 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Thinking gently...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat();
            }}
            className="p-3.5 bg-white/85 dark:bg-slate-900/90 border-t border-rose-200/70 dark:border-slate-700 flex items-center gap-2"
          >
            {speechSupported && (
              <button
                type="button"
                disabled={isChatSending}
                onClick={() => startVoiceDictation('chat')}
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border cursor-pointer disabled:opacity-50 ${
                  isDictatingChat
                    ? `${feedbackTheme.buttonClass} animate-pulse`
                    : 'bg-rose-50 dark:bg-slate-800 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-slate-700'
                }`}
                title="Speak your question"
              >
                {isDictatingChat ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
            )}

            <input
              type="text"
              value={chatInput}
              disabled={isChatSending}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask a question or describe what feels confusing..."
              className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-200/80 dark:border-slate-700 focus:border-rose-400 outline-none text-xs sm:text-sm text-[#172439] dark:text-white"
            />

            <button
              type="submit"
              disabled={isChatSending || !chatInput.trim()}
              className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0 ${feedbackTheme.buttonClass}`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </section>
      )}

      {/* TAB 5: VIEW PREVIOUS FEEDBACK */}
      {activeTab === 'history' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-base font-black text-[#172439] dark:text-white">
                Your Previous Feedback
              </h2>
              <p className="text-xs text-[#475D7D] dark:text-slate-300">
                Color-coded by Reported Problems, Suggestions, and Resolved Issues.
              </p>
            </div>
          </div>

          {history.length === 0 ? (
            <SmartEmptyState
              theme="feedback"
              title="No feedback submitted yet"
              description="If you ever notice a glitch or have a gentle idea to make Findly easier, tell us anytime."
              actionLabel="Report a Problem or Idea"
              onAction={() => setActiveTab('report_problem')}
            />
          ) : (
            <div className="space-y-3">
              {history.map((item) => {
                const visual = getRecordVisualStyle(item);
                return (
                  <div
                    key={item.id}
                    className={`p-4 sm:p-5 rounded-3xl border shadow-sm space-y-3 findly-page-enter ${visual.cardClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${visual.badgeClass}`}>
                          {visual.label}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-white/85 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border border-[#DCE5F2] dark:border-slate-700 text-[10px] font-black">
                          {item.status}
                        </span>
                        {item.aiAnalysis?.category && (
                          <span className="px-2.5 py-0.5 rounded-full bg-white/85 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 text-[10px] font-bold">
                            {item.aiAnalysis.category}
                          </span>
                        )}
                        {item.aiStatus === 'offline_queued' && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F2F6FC] dark:bg-slate-800 border border-[#AABBD1] dark:border-slate-600 text-[#293B59] dark:text-slate-200 text-[10px] font-bold">
                            Saved Offline (Queued for AI)
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#647DAB] dark:text-slate-400 font-semibold">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecord(item.id)}
                          className="p-1.5 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white text-[#647DAB] dark:text-slate-300 hover:text-rose-600 border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
                          title="Delete my feedback"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-bold text-[#172439] dark:text-white">
                      &ldquo;{item.problemDescription}&rdquo;
                    </p>

                    {item.aiAnalysis?.friendlyExplanation && (
                      <div className="p-3 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-[#DCE5F2] dark:border-slate-700 text-xs text-[#293B59] dark:text-slate-200 space-y-1.5">
                        <p>{item.aiAnalysis.friendlyExplanation}</p>
                        <p className="text-[#475D7D] dark:text-slate-400">
                          <strong>First step:</strong> {item.aiAnalysis.stepByStepFirstStep}
                        </p>
                      </div>
                    )}

                    {item.aiStatus === 'offline_queued' && (
                      <button
                        type="button"
                        disabled={retryingId === item.id}
                        onClick={() => handleRetryAI(item.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${feedbackTheme.buttonClass}`}
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            retryingId === item.id ? 'animate-spin' : ''
                          }`}
                        />
                        <span>
                          {retryingId === item.id
                            ? 'Analysing...'
                            : 'Analyse With Findly AI Now'}
                        </span>
                      </button>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#DCE5F2]/70 dark:border-slate-700/70">
                      <span className="text-[11px] font-bold text-[#475D7D] dark:text-slate-300">
                        {item.userResolvedConfirmed === true
                          ? 'Confirmed resolved by you'
                          : item.userResolvedConfirmed === false
                          ? 'Marked as still needing help'
                          : 'Did this solve your problem?'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleResolutionCheck(item.id, true)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold border border-emerald-200 dark:border-emerald-700 cursor-pointer"
                        >
                          Yes, Solved
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolutionCheck(item.id, false)}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-200 text-[11px] font-bold border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
                        >
                          Still Need Help
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
