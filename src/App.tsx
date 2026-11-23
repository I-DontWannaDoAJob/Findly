import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, BellRing, CheckCircle2, Clock, Pill, Sparkles, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  AchievementBadge,
  NavTab,
  Belonging,
  Memory,
  FamiliarPerson,
  DailyReminder,
  FamilyMessage,
  FamiliarPlace,
  MedicationDoseItem,
  MedicationSchedule,
  SmartContextSuggestion,
} from './types';
import {
  getBelongings,
  getMemories,
  saveBelonging,
  deleteBelonging,
  updateBelongingLocation,
  saveMemory,
  updateMemoryLocation,
  deleteMemory,
  toggleMemoryFavorite,
  getFamiliarPeople,
  saveFamiliarPerson,
  deleteFamiliarPerson,
  getDailyReminders,
  saveDailyReminder,
  toggleReminderCompleted,
  deleteDailyReminder,
  getFamilyMessages,
  saveFamilyMessage,
  toggleMessageHeart,
  deleteFamilyMessage,
  getFamiliarPlaces,
  saveFamiliarPlace,
  deleteFamiliarPlace
} from './services/storage';
import { TopAppBar } from './components/TopAppBar';
import { LiquidNavbar } from './components/LiquidNavbar';
import { HomeDashboard } from './components/HomeDashboard';
import { BelongingsView } from './components/BelongingsView';
import { MemoriesView } from './components/MemoriesView';
import { ProfileView } from './components/ProfileView';
import { SmartSearchView } from './components/SmartSearchView';
import { QuickActionSheet } from './components/QuickActionSheet';
import { AddBelongingModal } from './components/AddBelongingModal';
import { AddMemoryModal } from './components/AddMemoryModal';
import { UpdateLocationModal } from './components/UpdateLocationModal';
import { MemoryDetailModal } from './components/MemoryDetailModal';
import { CameraCaptureModal } from './components/CameraCaptureModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { DownloadAPKModal } from './components/DownloadAPKModal';
import { PCToPhoneExportModal } from './components/PCToPhoneExportModal';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { SmartFinderModal } from './components/SmartFinderModal';
import { FamiliarPeopleView } from './components/FamiliarPeopleView';
import { MyDayView } from './components/MyDayView';
import { FamiliarPlacesView } from './components/FamiliarPlacesView';
import { GentleGuidanceModal } from './components/GentleGuidanceModal';
import { CallFamilyModal } from './components/CallFamilyModal';
import { CaregiverModal } from './components/CaregiverModal';
import { HowItWorksView } from './components/HowItWorksView';
import { FeedbackCentreView } from './components/FeedbackCentreView';
import { MedicationRemindersView } from './components/MedicationRemindersView';
import { AddMedicationModal } from './components/AddMedicationModal';
import { MyProgressView } from './components/MyProgressView';
import { AppearanceStudioView } from './components/AppearanceStudioView';
import { AICommandCentreView } from './components/AICommandCentreView';
import { AIMemoryChatView } from './components/AIMemoryChatView';
import { MemoryTimelineView } from './components/MemoryTimelineView';
import { AutomationCentreView } from './components/AutomationCentreView';
import { AIPrivacyAndSettingsView } from './components/AIPrivacyAndSettingsView';
import { recordAIActivity, runMemorySavedAutomations } from './services/aiAutomationService';
import {
  formatTime12h,
  getFriendlyMedicationPrompt,
  getLocalDateString,
  getMedicationDosesForDate,
  getMedicationNotificationSettings,
  recordMedicationDoseAction,
  saveMedicationSchedule,
} from './services/medicationStorage';
import {
  checkDueMedicationDoses,
  processPendingAndroidNotificationActions,
  requestBrowserNotificationPermission,
  snoozeNativeNotification,
  syncAllMedicationAlarms,
  syncScheduleToAndroid,
} from './services/medicationNotifications';
import {
  evaluateUserProgress,
  recordReminderCreated,
} from './services/progressService';
import { downloadKeepsakeMemoryBook } from './services/vaultInsightsService';
import { applyAppearancePrefs, getAppearancePrefs } from './services/appearanceService';
import { playWaterDropSound, playSuccessChime, playTapSound } from './utils/audio';

export default function App() {
  const [belongings, setBelongings] = useState<Belonging[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [people, setPeople] = useState<FamiliarPerson[]>([]);
  const [reminders, setReminders] = useState<DailyReminder[]>([]);
  const [messages, setMessages] = useState<FamilyMessage[]>([]);
  const [places, setPlaces] = useState<FamiliarPlace[]>([]);
  
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [isLoading, setIsLoading] = useState(true);

  // Modals state
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [isAddBelongingOpen, setIsAddBelongingOpen] = useState(false);
  const [editingBelonging, setEditingBelonging] = useState<Belonging | null>(null);
  const [isAddMemoryOpen, setIsAddMemoryOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const [updatingLocationItem, setUpdatingLocationItem] = useState<Belonging | null>(null);
  const [activeDetailMemory, setActiveDetailMemory] = useState<Memory | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isStandaloneCameraOpen, setIsStandaloneCameraOpen] = useState(false);
  const [capturedPhotoForNewMemory, setCapturedPhotoForNewMemory] = useState<string | null>(null);
  const [isAPKModalOpen, setIsAPKModalOpen] = useState(false);
  const [isPCToPhoneOpen, setIsPCToPhoneOpen] = useState(false);

  // New Dementia, Voice & Smart Finder Modals
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [isSmartFinderOpen, setIsSmartFinderOpen] = useState(false);
  const [smartFinderQuery, setSmartFinderQuery] = useState('');
  const [smartFinderClue, setSmartFinderClue] = useState('');
  const [isCallFamilyOpen, setIsCallFamilyOpen] = useState(false);
  const [isCaregiverOpen, setIsCaregiverOpen] = useState(false);
  const [gentleGuideId, setGentleGuideId] = useState<string | null>(null);

  // Medication Reminder System state
  const [medicationTick, setMedicationTick] = useState(0);
  const [isAddMedicationOpen, setIsAddMedicationOpen] = useState(false);
  const [dueMedicationDose, setDueMedicationDose] = useState<MedicationDoseItem | null>(null);

  // Progress & Badges state
  const [progressTick, setProgressTick] = useState(0);
  const [celebrationBadge, setCelebrationBadge] = useState<AchievementBadge | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const hasInitializedProgressRef = useRef(false);

  const todayMedicationDoses = useMemo(() => {
    void medicationTick;
    return getMedicationDosesForDate(getLocalDateString());
  }, [medicationTick]);

  const progressSummary = useMemo(() => {
    void progressTick;
    return evaluateUserProgress({
      belongings,
      memories,
      reminders,
      people,
    });
  }, [belongings, memories, reminders, people, progressTick]);

  // Load data from IndexedDB
  const refreshData = async () => {
    try {
      const [
        loadedBelongings, 
        loadedMemories, 
        loadedPeople, 
        loadedReminders, 
        loadedMessages, 
        loadedPlaces
      ] = await Promise.all([
        getBelongings(),
        getMemories(),
        getFamiliarPeople(),
        getDailyReminders(),
        getFamilyMessages(),
        getFamiliarPlaces()
      ]);
      setBelongings(loadedBelongings);
      setMemories(loadedMemories);
      setPeople(loadedPeople);
      setReminders(loadedReminders);
      setMessages(loadedMessages);
      setPlaces(loadedPlaces);
    } catch (err) {
      console.error('Failed to load vault data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    applyAppearancePrefs(getAppearancePrefs());
    refreshData();

    const handleProgressUpdated = () => setProgressTick((t) => t + 1);
    const handleStorageWarning = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      setStorageWarning(
        detail ||
          'Storage space is nearly full. Export a vault backup or remove unused photos.'
      );
    };
    window.addEventListener('findly-progress-updated', handleProgressUpdated);
    window.addEventListener('findly-storage-warning', handleStorageWarning);
    return () => {
      window.removeEventListener('findly-progress-updated', handleProgressUpdated);
      window.removeEventListener('findly-storage-warning', handleStorageWarning);
    };
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (!hasInitializedProgressRef.current) {
      hasInitializedProgressRef.current = true;
      return;
    }
    if (progressSummary.newlyUnlocked.length > 0) {
      const firstNew = progressSummary.newlyUnlocked[0];
      setCelebrationBadge(firstNew);
      playSuccessChime();
      const reduced =
        document.body.classList.contains('findly-reduced-motion') ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) {
        confetti({
          particleCount: 55,
          spread: 70,
          origin: { y: 0.72 },
          colors: ['#83CFFF', '#B9B5FF', '#F59E0B', '#4F46E5'],
        });
      }
    }
  }, [isLoading, progressSummary]);

  useEffect(() => {
    if (!celebrationBadge) return;
    const timer = window.setTimeout(() => {
      setCelebrationBadge(null);
    }, 7000);
    return () => window.clearTimeout(timer);
  }, [celebrationBadge]);

  // Sync Android Notification actions & run gentle due-dose foreground check
  useEffect(() => {
    const didSyncActions = processPendingAndroidNotificationActions();
    if (didSyncActions) {
      setMedicationTick((t) => t + 1);
    }
    syncAllMedicationAlarms();

    const handleAndroidSync = () => {
      if (processPendingAndroidNotificationActions()) {
        setMedicationTick((t) => t + 1);
      }
    };
    window.addEventListener('findly-sync-med-actions', handleAndroidSync);

    const initialTimer = window.setTimeout(() => {
      checkDueMedicationDoses((dose) => setDueMedicationDose(dose));
    }, 2000);

    const intervalId = window.setInterval(() => {
      checkDueMedicationDoses((dose) => setDueMedicationDose(dose));
      setMedicationTick((t) => t + 1);
    }, 20000);

    return () => {
      window.removeEventListener('findly-sync-med-actions', handleAndroidSync);
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, []);

  // Android Back Button support using history API
  useEffect(() => {
    const handlePopState = () => {
      if (gentleGuideId) {
        setGentleGuideId(null);
      } else if (isSmartFinderOpen) {
        setIsSmartFinderOpen(false);
      } else if (isVoiceAssistantOpen) {
        setIsVoiceAssistantOpen(false);
      } else if (isCallFamilyOpen) {
        setIsCallFamilyOpen(false);
      } else if (isCaregiverOpen) {
        setIsCaregiverOpen(false);
      } else if (isAddMedicationOpen) {
        setIsAddMedicationOpen(false);
      } else if (isSearchOpen) {
        setIsSearchOpen(false);
      } else if (activeDetailMemory) {
        setActiveDetailMemory(null);
      } else if (updatingLocationItem) {
        setUpdatingLocationItem(null);
      } else if (isAddBelongingOpen) {
        setIsAddBelongingOpen(false);
      } else if (isAddMemoryOpen) {
        setIsAddMemoryOpen(false);
      } else if (isQuickActionOpen) {
        setIsQuickActionOpen(false);
      } else if (activeTab === 'appearance') {
        setActiveTab('profile');
      } else if (
        activeTab === 'ai-chat' ||
        activeTab === 'automations' ||
        activeTab === 'ai-privacy'
      ) {
        setActiveTab('ai-centre');
      } else if (activeTab === 'timeline') {
        setActiveTab('memories');
      } else if (activeTab !== 'home') {
        setActiveTab('home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    gentleGuideId,
    isSmartFinderOpen,
    isVoiceAssistantOpen,
    isCallFamilyOpen,
    isCaregiverOpen,
    isAddMedicationOpen,
    isSearchOpen,
    activeDetailMemory,
    updatingLocationItem,
    isAddBelongingOpen,
    isAddMemoryOpen,
    isQuickActionOpen,
    activeTab,
  ]);

  // Handlers for Belongings
  const handleSaveBelonging = async (item: Belonging) => {
    await saveBelonging(item);
    await refreshData();
    setIsAddBelongingOpen(false);
    setEditingBelonging(null);
  };

  const handleDeleteBelonging = async (id: string) => {
    playWaterDropSound();
    await deleteBelonging(id);
    await refreshData();
  };

  const handleUpdateLocation = async (itemId: string, newLocation: string) => {
    await updateBelongingLocation(itemId, newLocation);
    await refreshData();
  };

  const handleToggleBelongingStatus = async (item: Belonging) => {
    const nextStatus = item.status === 'looking' ? 'safe' : 'looking';
    const updated: Belonging = {
      ...item,
      status: nextStatus,
      lastUpdated: new Date().toISOString(),
    };
    await saveBelonging(updated);
    await refreshData();
  };

  // Handlers for Memories
  const handleSaveMemory = async (memory: Memory) => {
    await saveMemory(memory);
    runMemorySavedAutomations(memory);
    await refreshData();
    setIsAddMemoryOpen(false);
    setEditingMemory(null);
    setCapturedPhotoForNewMemory(null);
  };

  const handleAcceptSmartSuggestion = async (suggestion: SmartContextSuggestion) => {
    if (suggestion.actionType === 'CREATE_REMINDER' && suggestion.suggestedReminderTitle) {
      await handleSaveReminder({
        title: suggestion.suggestedReminderTitle,
        time: '09:00',
        category: 'activity',
        completed: false,
        repeat: 'once',
        dueDate: new Date().toISOString().split('T')[0],
        notes: `Suggested from "${suggestion.sourceTitle}"`,
        enteredBy: 'user',
      });
      recordAIActivity(
        'automation_run',
        'Accepted Smart Reminder Suggestion',
        `Created "${suggestion.suggestedReminderTitle}"`,
        'success'
      );
      return;
    }

    if (suggestion.actionType === 'APPLY_CATEGORY' && suggestion.suggestedCategory) {
      const targetMem = memories.find((m) => m.id === suggestion.sourceId);
      if (targetMem) {
        await saveMemory({ ...targetMem, category: suggestion.suggestedCategory });
        await refreshData();
        recordAIActivity(
          'auto_categorise',
          'Accepted Smart Category Suggestion',
          `Moved "${targetMem.title}" into ${suggestion.suggestedCategory}`,
          'success'
        );
      }
      return;
    }

    if (suggestion.actionType === 'ADD_RELATED_ITEM' && suggestion.suggestedItemName) {
      const item: Belonging = {
        id: `belonging-${Date.now()}`,
        name: suggestion.suggestedItemName,
        lastKnownLocation: 'Desk / Bag',
        photoUrl:
          'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
        description: `Related item suggested alongside "${suggestion.sourceTitle}"`,
        category: 'Tech & Gadgets',
        status: 'safe',
        dateAdded: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        tags: ['SmartSuggestion'],
        enteredBy: 'user',
      };
      await saveBelonging(item);
      await refreshData();
      recordAIActivity(
        'automation_run',
        'Added Suggested Related Item',
        `Added "${suggestion.suggestedItemName}" to Items`,
        'success'
      );
    }
  };

  const handleMergeDuplicateMemories = async (keepMemory: Memory, discardId: string) => {
    await saveMemory(keepMemory);
    await deleteMemory(discardId);
    await refreshData();
    recordAIActivity(
      'duplicate_check',
      'Merged Duplicate Memories',
      `Kept "${keepMemory.title}" and cleaned up duplicate entry`,
      'success'
    );
  };

  const handleOpenMemoryDetail = (memory: Memory) => {
    const accessed: Memory = { ...memory, lastAccessedAt: new Date().toISOString() };
    setActiveDetailMemory(accessed);
    setMemories((prev) => prev.map((m) => (m.id === accessed.id ? accessed : m)));
    void saveMemory(accessed);
  };

  const handleDeleteMemory = async (id: string) => {
    playWaterDropSound();
    await deleteMemory(id);
    await refreshData();
    setActiveDetailMemory(null);
  };

  const handleToggleFavoriteMemory = async (id: string) => {
    await toggleMemoryFavorite(id);
    await refreshData();
    if (activeDetailMemory && activeDetailMemory.id === id) {
      setActiveDetailMemory({
        ...activeDetailMemory,
        isFavorite: !activeDetailMemory.isFavorite,
      });
    }
  };

  // Handlers for Familiar People
  const handleSavePerson = async (personData: Omit<FamiliarPerson, 'id' | 'createdAt'>) => {
    const newPerson: FamiliarPerson = {
      ...personData,
      id: `person-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    await saveFamiliarPerson(newPerson);
    await refreshData();
  };

  const handleDeletePerson = async (id: string) => {
    playWaterDropSound();
    await deleteFamiliarPerson(id);
    await refreshData();
  };

  // Handlers for Daily Reminders
  const handleSaveReminder = async (reminderData: Omit<DailyReminder, 'id' | 'createdAt'>) => {
    const newReminder: DailyReminder = {
      ...reminderData,
      id: `rem-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    await saveDailyReminder(newReminder);
    recordReminderCreated(reminderData.title);
    await refreshData();
  };

  const handleToggleReminder = async (id: string) => {
    playWaterDropSound();
    await toggleReminderCompleted(id);
    await refreshData();
  };

  const handleDeleteReminder = async (id: string) => {
    await deleteDailyReminder(id);
    await refreshData();
  };

  // Handlers for Family Messages
  const handleSaveMessage = async (msgData: Omit<FamilyMessage, 'id' | 'timestamp'>) => {
    const newMsg: FamilyMessage = {
      ...msgData,
      id: `msg-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    await saveFamilyMessage(newMsg);
    await refreshData();
  };

  const handleHeartMessage = async (id: string) => {
    playWaterDropSound();
    await toggleMessageHeart(id);
    await refreshData();
  };

  const handleDeleteMessage = async (id: string) => {
    await deleteFamilyMessage(id);
    await refreshData();
  };

  // Handlers for Familiar Places
  const handleSavePlace = async (placeData: Omit<FamiliarPlace, 'id' | 'createdAt'>) => {
    const newPlace: FamiliarPlace = {
      ...placeData,
      id: `place-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    await saveFamiliarPlace(newPlace);
    await refreshData();
  };

  const handleDeletePlace = async (id: string) => {
    playWaterDropSound();
    await deleteFamiliarPlace(id);
    await refreshData();
  };

  // Handle voice save belonging callback
  const handleVoiceSaveBelonging = async (name: string, location: string) => {
    const existing = belongings.find(b => b.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      await updateBelongingLocation(existing.id, location);
    } else {
      const newItem: Belonging = {
        id: `belonging-${Date.now()}`,
        name,
        lastKnownLocation: location,
        photoUrl: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&w=800&q=80',
        description: `Recorded via voice: ${name} kept at ${location}`,
        category: 'Essentials',
        status: 'safe',
        dateAdded: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        tags: ['VoiceAdded'],
        enteredBy: 'user'
      };
      await saveBelonging(newItem);
    }
    await refreshData();
  };

  // Handlers for Medication Reminders (never auto-marks taken without explicit confirmation)
  const handleSaveMedicationSchedule = async (schedule: MedicationSchedule) => {
    saveMedicationSchedule(schedule);
    syncScheduleToAndroid(schedule);
    await requestBrowserNotificationPermission();
    setIsAddMedicationOpen(false);
    setMedicationTick((t) => t + 1);
  };

  const handleMedicationTaken = (dose: MedicationDoseItem) => {
    playSuccessChime();
    recordMedicationDoseAction(dose.schedule, dose.date, dose.scheduledTime, 'taken', {
      confirmedBy: 'user',
    });
    if (dueMedicationDose?.id === dose.id) {
      setDueMedicationDose(null);
    }
    setMedicationTick((t) => t + 1);
  };

  const handleMedicationSnooze = (dose: MedicationDoseItem) => {
    playTapSound();
    const settings = getMedicationNotificationSettings();
    recordMedicationDoseAction(dose.schedule, dose.date, dose.scheduledTime, 'snoozed', {
      snoozeMinutes: settings.snoozeMinutes,
      confirmedBy: 'user',
    });
    snoozeNativeNotification(dose.schedule, dose.date, dose.scheduledTime, settings.snoozeMinutes);
    if (dueMedicationDose?.id === dose.id) {
      setDueMedicationDose(null);
    }
    setMedicationTick((t) => t + 1);
  };

  const handleMedicationDismiss = (dose: MedicationDoseItem) => {
    playTapSound();
    recordMedicationDoseAction(dose.schedule, dose.date, dose.scheduledTime, 'dismissed', {
      confirmedBy: 'user',
    });
    if (dueMedicationDose?.id === dose.id) {
      setDueMedicationDose(null);
    }
    setMedicationTick((t) => t + 1);
  };

  const lookingCount = belongings.filter((b) => b.status === 'looking').length;
  const trustedPeople = people.filter(p => p.isTrustedContact);

  return (
    <div className="min-h-screen findly-theme-shell flex flex-col selection:bg-[#83CFFF]/30 selection:text-[#293B59] dark:selection:text-white transition-colors duration-200">
      {/* Top App Bar with Greeting */}
      <TopAppBar
        onOpenSearch={() => {
          window.history.pushState({ modal: 'search' }, '');
          setIsSearchOpen(true);
        }}
        onOpenProfile={() => setActiveTab('profile')}
        onGoHome={() => setActiveTab('home')}
        onOpenExportToPhone={() => setIsPCToPhoneOpen(true)}
        onOpenCallFamily={() => setIsCallFamilyOpen(true)}
        onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
        onOpenCaregiver={() => setIsCaregiverOpen(true)}
        onOpenGuide={() => setActiveTab('guide')}
        onOpenFeedback={() => setActiveTab('feedback')}
        onOpenMedications={() => setActiveTab('medications')}
        onOpenProgress={() => setActiveTab('progress')}
        onOpenAppearance={() => setActiveTab('appearance')}
        onOpenAICentre={() => setActiveTab('ai-centre')}
        onOpenAIChat={() => setActiveTab('ai-chat')}
        onOpenAutomations={() => setActiveTab('automations')}
        onOpenAIPrivacy={() => setActiveTab('ai-privacy')}
      />

      {/* PWA Install Notification Bar */}
      <PWAInstallBanner />

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-3 pb-8">
        {isLoading ? (
          <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-3xl liquid-glass-chrome flex items-center justify-center animate-spin text-white">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
            </div>
            <p className="text-xs font-semibold text-[#647DAB]">
              Awakening Findly Liquid Vault...
            </p>
          </div>
        ) : (
          <div key={activeTab} className="findly-page-enter">
            {activeTab === 'home' && (
              <HomeDashboard
                belongings={belongings}
                memories={memories}
                onNavigate={(tab) => setActiveTab(tab)}
                onOpenAddBelonging={() => {
                  setEditingBelonging(null);
                  setIsAddBelongingOpen(true);
                }}
                onOpenAddMemory={() => {
                  setEditingMemory(null);
                  setIsAddMemoryOpen(true);
                }}
                onUpdateLocation={(item) => setUpdatingLocationItem(item)}
                onOpenMemoryDetail={(mem) => handleOpenMemoryDetail(mem)}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenExportToPhone={() => setIsPCToPhoneOpen(true)}
                onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
                onOpenSmartFinder={(q) => {
                  setSmartFinderQuery(q || '');
                  setSmartFinderClue('');
                  setIsSmartFinderOpen(true);
                }}
                onOpenGentleGuide={(id) => setGentleGuideId(id || 'guide-tea')}
                onOpenCallFamily={() => setIsCallFamilyOpen(true)}
                reminders={reminders}
                onToggleReminder={handleToggleReminder}
                medicationDoses={todayMedicationDoses}
                onOpenAddMedication={() => setIsAddMedicationOpen(true)}
                onMedicationTaken={handleMedicationTaken}
                onMedicationSnooze={handleMedicationSnooze}
                progressSummary={progressSummary}
                onDownloadKeepsakeBook={() => downloadKeepsakeMemoryBook(belongings, memories)}
                onOpenAICentre={() => setActiveTab('ai-centre')}
                onOpenAIChat={() => setActiveTab('ai-chat')}
                onOpenTimeline={() => setActiveTab('timeline')}
                onOpenAutomations={() => setActiveTab('automations')}
                onAcceptSmartSuggestion={handleAcceptSmartSuggestion}
              />
            )}

            {activeTab === 'myday' && (
              <MyDayView
                reminders={reminders}
                familyMessages={messages}
                onToggleReminder={handleToggleReminder}
                onAddReminderClick={() => setIsCaregiverOpen(true)}
                onOpenGentleGuide={(id) => setGentleGuideId(id || 'guide-tea')}
                onOpenCallFamily={() => setIsCallFamilyOpen(true)}
                onHeartMessage={handleHeartMessage}
                onOpenMedications={() => setActiveTab('medications')}
                userName="Dhairya"
              />
            )}

            {activeTab === 'medications' && (
              <MedicationRemindersView
                onMedicationDataChanged={() => setMedicationTick((t) => t + 1)}
              />
            )}

            {activeTab === 'items' && (
              <BelongingsView
                belongings={belongings}
                onAddNew={() => {
                  setEditingBelonging(null);
                  setIsAddBelongingOpen(true);
                }}
                onEdit={(item) => {
                  setEditingBelonging(item);
                  setIsAddBelongingOpen(true);
                }}
                onDelete={handleDeleteBelonging}
                onUpdateLocation={(item) => setUpdatingLocationItem(item)}
                onToggleStatus={handleToggleBelongingStatus}
                onSmartFind={(q) => {
                  setSmartFinderQuery(q || '');
                  setSmartFinderClue('');
                  setIsSmartFinderOpen(true);
                }}
              />
            )}

            {activeTab === 'people' && (
              <FamiliarPeopleView
                people={people}
                onAddPerson={async (p) => {
                  await saveFamiliarPerson(p);
                  await refreshData();
                }}
                onEditPerson={async (p) => {
                  await saveFamiliarPerson(p);
                  await refreshData();
                }}
                onDeletePerson={handleDeletePerson}
                isCaregiverMode={true}
              />
            )}

            {activeTab === 'memories' && (
              <MemoriesView
                memories={memories}
                onAddNew={() => {
                  setEditingMemory(null);
                  setIsAddMemoryOpen(true);
                }}
                onOpenDetail={(mem) => handleOpenMemoryDetail(mem)}
                onToggleFavorite={handleToggleFavoriteMemory}
                onOpenTimeline={() => setActiveTab('timeline')}
                onOpenDuplicates={() => setActiveTab('automations')}
              />
            )}

            {activeTab === 'places' && (
              <FamiliarPlacesView
                places={places}
                onAddPlace={handleSavePlace}
                onDeletePlace={handleDeletePlace}
              />
            )}

            {activeTab === 'guide' && (
              <HowItWorksView
                onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
                onOpenSmartFinder={(q) => {
                  setSmartFinderQuery(q || '');
                  setSmartFinderClue('');
                  setIsSmartFinderOpen(true);
                }}
                onOpenAddBelonging={() => {
                  setEditingBelonging(null);
                  setIsAddBelongingOpen(true);
                }}
                onNavigateMyDay={() => setActiveTab('myday')}
                onOpenCallFamily={() => setIsCallFamilyOpen(true)}
              />
            )}

            {activeTab === 'feedback' && (
              <FeedbackCentreView
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenCapture={() => setIsQuickActionOpen(true)}
              />
            )}

            {activeTab === 'progress' && (
              <MyProgressView
                belongings={belongings}
                memories={memories}
                reminders={reminders}
                people={people}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenSmartFinder={() => {
                  setSmartFinderQuery('');
                  setSmartFinderClue('');
                  setIsSmartFinderOpen(true);
                }}
                onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
              />
            )}

            {activeTab === 'appearance' && (
              <AppearanceStudioView
                onBack={() => setActiveTab('profile')}
              />
            )}

            {activeTab === 'ai-centre' && (
              <AICommandCentreView
                memories={memories}
                belongings={belongings}
                reminders={reminders}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenSmartSearch={() => setIsSearchOpen(true)}
                onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
                onOpenAddMemoryWithPhoto={() => {
                  setEditingMemory(null);
                  setIsAddMemoryOpen(true);
                }}
                onOpenSmartFinder={() => {
                  setSmartFinderQuery('');
                  setSmartFinderClue('');
                  setIsSmartFinderOpen(true);
                }}
              />
            )}

            {activeTab === 'ai-chat' && (
              <AIMemoryChatView
                memories={memories}
                belongings={belongings}
                reminders={reminders}
                onOpenMemory={(mem) => handleOpenMemoryDetail(mem)}
                onOpenBelonging={(item) => {
                  setActiveTab('items');
                  setUpdatingLocationItem(item);
                }}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenSearch={() => setIsSearchOpen(true)}
              />
            )}

            {activeTab === 'timeline' && (
              <MemoryTimelineView
                memories={memories}
                onOpenMemory={(mem) => handleOpenMemoryDetail(mem)}
                onAddNewMemory={() => {
                  setEditingMemory(null);
                  setIsAddMemoryOpen(true);
                }}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'automations' && (
              <AutomationCentreView
                memories={memories}
                belongings={belongings}
                reminders={reminders}
                onCreateReminder={handleSaveReminder}
                onMergeDuplicateMemories={handleMergeDuplicateMemories}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'ai-privacy' && (
              <AIPrivacyAndSettingsView
                memories={memories}
                onRefreshData={refreshData}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                belongingsCount={belongings.length}
                memoriesCount={memories.length}
                onRefreshData={refreshData}
                onOpenFeedback={() => setActiveTab('feedback')}
                onOpenProgress={() => setActiveTab('progress')}
                onOpenAppearance={() => setActiveTab('appearance')}
                onOpenAICentre={() => setActiveTab('ai-centre')}
                onOpenAIPrivacy={() => setActiveTab('ai-privacy')}
                onOpenAutomations={() => setActiveTab('automations')}
                onDownloadKeepsakeBook={() => downloadKeepsakeMemoryBook(belongings, memories)}
              />
            )}
          </div>
        )}
      </main>

      {/* Floating Translucent Liquid Bottom Navbar */}
      <LiquidNavbar
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        onOpenQuickAction={() => setIsQuickActionOpen(true)}
        lookingCount={lookingCount}
      />

      {/* Modals & Drawers */}

      {/* 1. Quick Capture Action Sheet */}
      <QuickActionSheet
        isOpen={isQuickActionOpen}
        onClose={() => setIsQuickActionOpen(false)}
        onTakePhotoMemory={() => {
          setIsStandaloneCameraOpen(true);
        }}
        onGalleryMemory={() => {
          setEditingMemory(null);
          setIsAddMemoryOpen(true);
        }}
        onAddBelonging={() => {
          setEditingBelonging(null);
          setIsAddBelongingOpen(true);
        }}
        onQuickUpdateLocation={() => {
          setActiveTab('items');
        }}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenAddMedication={() => setIsAddMedicationOpen(true)}
        onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
        onOpenProgress={() => setActiveTab('progress')}
        onDownloadKeepsakeBook={() => downloadKeepsakeMemoryBook(belongings, memories)}
      />

      {/* 2. Standalone Live Camera Trigger (from Quick Capture) */}
      <CameraCaptureModal
        isOpen={isStandaloneCameraOpen}
        onClose={() => setIsStandaloneCameraOpen(false)}
        onCapture={(img) => {
          setCapturedPhotoForNewMemory(img);
          setEditingMemory(null);
          setIsAddMemoryOpen(true);
        }}
        title="Capture Live Memory"
      />

      {/* 3. Add / Edit Belonging Modal */}
      <AddBelongingModal
        isOpen={isAddBelongingOpen}
        onClose={() => {
          setIsAddBelongingOpen(false);
          setEditingBelonging(null);
        }}
        onSave={handleSaveBelonging}
        existingItem={editingBelonging}
      />

      {/* 4. Add / Edit Memory Modal */}
      <AddMemoryModal
        isOpen={isAddMemoryOpen}
        onClose={() => {
          setIsAddMemoryOpen(false);
          setEditingMemory(null);
          setCapturedPhotoForNewMemory(null);
        }}
        onSave={handleSaveMemory}
        existingMemory={
          editingMemory ||
          (capturedPhotoForNewMemory
            ? ({
                id: '',
                title: '',
                description: '',
                photoUrl: capturedPhotoForNewMemory,
                date: new Date().toISOString().split('T')[0],
                mood: 'Joyful',
                tags: ['LiveCapture'],
                isFavorite: false,
                createdAt: new Date().toISOString(),
              } as Memory)
            : null)
        }
      />

      {/* 5. Update Location Modal */}
      <UpdateLocationModal
        item={updatingLocationItem}
        isOpen={!!updatingLocationItem}
        onClose={() => setUpdatingLocationItem(null)}
        onSaveLocation={handleUpdateLocation}
      />

      {/* 6. Memory Full Lightbox / Detail Modal */}
      <MemoryDetailModal
        memory={activeDetailMemory}
        isOpen={!!activeDetailMemory}
        onClose={() => setActiveDetailMemory(null)}
        onToggleFavorite={handleToggleFavoriteMemory}
        onEdit={(mem) => {
          setEditingMemory(mem);
          setIsAddMemoryOpen(true);
        }}
        onDelete={handleDeleteMemory}
      />

      {/* 7. Smart Search View (Global Search) */}
      {isSearchOpen && (
        <SmartSearchView
          belongings={belongings}
          memories={memories}
          people={people}
          places={places}
          reminders={reminders}
          medicationDoses={todayMedicationDoses}
          onOpenBelonging={(item) => {
            setActiveTab('items');
            setUpdatingLocationItem(item);
          }}
          onOpenMemory={(mem) => {
            handleOpenMemoryDetail(mem);
          }}
          onNavigateTab={(tab) => setActiveTab(tab)}
          onClose={() => setIsSearchOpen(false)}
        />
      )}

      {/* Storage Quota Warning Banner */}
      {storageWarning && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-md rounded-2xl bg-amber-950/95 text-amber-50 border border-amber-400/70 p-3.5 shadow-2xl flex items-center justify-between gap-3 text-xs font-bold">
          <span>{storageWarning}</span>
          <button
            type="button"
            onClick={() => setStorageWarning(null)}
            className="px-2.5 py-1 rounded-lg bg-amber-400 text-amber-950 font-black shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 8. Download findlyAI.apk Modal */}
      <DownloadAPKModal
        isOpen={isAPKModalOpen}
        onClose={() => setIsAPKModalOpen(false)}
      />

      {/* 9. PC to Phone Export Hub Modal */}
      <PCToPhoneExportModal
        isOpen={isPCToPhoneOpen}
        onClose={() => setIsPCToPhoneOpen(false)}
      />

      {/* 10. Voice Memory Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceAssistantOpen}
        onClose={() => setIsVoiceAssistantOpen(false)}
        belongings={belongings}
        memories={memories}
        places={places}
        onSaveBelongingLocation={async (name, loc) => {
          await handleVoiceSaveBelonging(name, loc);
        }}
        onNavigateTab={(tab) => setActiveTab(tab)}
        onOpenCapture={() => setIsQuickActionOpen(true)}
        onOpenAddMemory={() => {
          setEditingMemory(null);
          setIsAddMemoryOpen(true);
        }}
        onOpenAddBelonging={() => {
          setEditingBelonging(null);
          setIsAddBelongingOpen(true);
        }}
        onOpenSmartFinder={(query, clue) => {
          setSmartFinderQuery(query);
          setSmartFinderClue(clue || '');
          setIsSmartFinderOpen(true);
        }}
      />

      {/* 10B. Smart Lost Item Finder Results Modal */}
      <SmartFinderModal
        isOpen={isSmartFinderOpen}
        initialQuery={smartFinderQuery}
        initialClue={smartFinderClue}
        belongings={belongings}
        memories={memories}
        places={places}
        reminders={reminders}
        onClose={() => {
          setIsSmartFinderOpen(false);
          setSmartFinderClue('');
        }}
        onUpdateBelongingLocation={async (id, newLocation, note, status) => {
          await updateBelongingLocation(id, newLocation, 'user', note, status);
          await refreshData();
        }}
        onUpdateMemoryLocation={async (id, newLocation, note) => {
          await updateMemoryLocation(id, newLocation, note);
          await refreshData();
        }}
        onCreateNewItemWithLocation={async (name, loc, note) => {
          const newItem: Belonging = {
            id: `belonging-${Date.now()}`,
            name,
            lastKnownLocation: loc,
            locationHistory: [
              {
                location: loc,
                timestamp: new Date().toISOString(),
                note,
                enteredBy: 'user',
              },
            ],
            photoUrl:
              'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&w=800&q=80',
            description: note || `Saved via Smart Item Finder: kept at ${loc}`,
            category: 'Essentials',
            status: 'safe',
            dateAdded: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            tags: ['SmartFinder'],
            enteredBy: 'user',
          };
          await saveBelonging(newItem);
          await refreshData();
        }}
        onOpenCallFamily={() => setIsCallFamilyOpen(true)}
        onOpenMemoryDetail={(mem) => setActiveDetailMemory(mem)}
      />

      {/* 11. One-Tap CALL MY FAMILY Sheet */}
      {isCallFamilyOpen && (
        <CallFamilyModal
          trustedPeople={trustedPeople.length > 0 ? trustedPeople : people}
          onClose={() => setIsCallFamilyOpen(false)}
        />
      )}

      {/* 12. Gentle Guidance ("Help Me With My Day") Step-by-Step Modal */}
      {gentleGuideId && (
        <GentleGuidanceModal
          initialGuideId={gentleGuideId}
          onClose={() => setGentleGuideId(null)}
        />
      )}

      {/* 13. PIN-Protected Caregiver & Family Safeguard Portal */}
      {isCaregiverOpen && (
        <CaregiverModal
          onClose={() => setIsCaregiverOpen(false)}
          people={people}
          reminders={reminders}
          places={places}
          messages={messages}
          onAddPerson={handleSavePerson}
          onAddReminder={handleSaveReminder}
          onAddMessage={handleSaveMessage}
          onAddPlace={handleSavePlace}
          onDeletePerson={handleDeletePerson}
          onDeleteReminder={handleDeleteReminder}
          onDeleteMessage={handleDeleteMessage}
          onMedicationDataChanged={() => setMedicationTick((t) => t + 1)}
        />
      )}

      {/* 14. Quick Add Medication Reminder Modal (from Home Dashboard) */}
      <AddMedicationModal
        isOpen={isAddMedicationOpen}
        onClose={() => setIsAddMedicationOpen(false)}
        onSave={handleSaveMedicationSchedule}
        defaultRole="user"
      />

      {/* 15. Gentle Foreground Medication Reminder Banner (Medical Green Theme) */}
      {dueMedicationDose && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-md rounded-3xl bg-gradient-to-br from-white/98 via-emerald-50/90 to-teal-50/85 dark:from-slate-900/98 dark:via-emerald-950/75 dark:to-slate-900/98 backdrop-blur-2xl border-2 border-emerald-400/80 dark:border-emerald-600/70 p-5 shadow-[0_24px_60px_rgba(16,185,129,0.28)] findly-page-enter">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <span className="absolute -inset-1 rounded-2xl border-2 border-emerald-400/70 findly-med-due-ring pointer-events-none" />
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Findly Reminder • {formatTime12h(dueMedicationDose.scheduledTime)}
                </p>
                <h4 className="text-base font-black text-[#172439] dark:text-white mt-0.5 flex items-center gap-1.5">
                  <Pill className="w-4 h-4 text-emerald-600 dark:text-emerald-300 findly-med-pulse" />
                  <span>{dueMedicationDose.schedule.name}</span>
                </h4>
                <p className="text-xs text-[#475D7D] dark:text-slate-300 mt-1 font-medium">
                  {getFriendlyMedicationPrompt(dueMedicationDose.scheduledTime)}
                </p>
                {dueMedicationDose.schedule.instructions && (
                  <p className="text-xs font-semibold text-emerald-950 dark:text-emerald-100 mt-1 bg-white/85 dark:bg-slate-800/85 px-2.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-700/50">
                    {dueMedicationDose.schedule.instructions}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleMedicationDismiss(dueMedicationDose)}
              className="p-2 rounded-xl bg-white/85 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-slate-700 text-[#647DAB] dark:text-slate-300 cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center border border-emerald-200/70 dark:border-slate-700"
              title="Dismiss without marking taken"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            <button
              type="button"
              onClick={() => handleMedicationTaken(dueMedicationDose)}
              className="findly-ripple flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Mark as Taken</span>
            </button>
            <button
              type="button"
              onClick={() => handleMedicationSnooze(dueMedicationDose)}
              className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-[#172439] dark:text-slate-200 border border-emerald-200 dark:border-emerald-700/60 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
              <span>Remind Me Later</span>
            </button>
          </div>
        </div>
      )}

      {/* 16. Newly-Unlocked Achievement Celebration Toast */}
      {celebrationBadge && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-md rounded-3xl bg-gradient-to-r from-indigo-950/95 via-[#172439]/95 to-sky-950/95 text-white border border-amber-300/60 p-4 shadow-2xl flex items-center justify-between gap-3 findly-success-pop backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 flex items-center justify-center shrink-0 shadow-md">
              <Award className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-black text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Achievement Unlocked!</span>
              </p>
              <p className="text-sm font-black text-white truncate">{celebrationBadge.title}</p>
              <p className="text-[11px] text-sky-200 truncate">
                {celebrationBadge.unlockCondition}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playTapSound();
                setCelebrationBadge(null);
                setActiveTab('progress');
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white text-[#172439] text-xs font-black cursor-pointer"
            >
              View Badges
            </button>
            <button
              type="button"
              onClick={() => setCelebrationBadge(null)}
              aria-label="Dismiss achievement toast"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
