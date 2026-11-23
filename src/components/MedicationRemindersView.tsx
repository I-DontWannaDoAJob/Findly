import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Cross,
  Edit3,
  History,
  Lock,
  Pause,
  Pill,
  Play,
  Plus,
  Settings2,
  ShieldCheck,
  Smartphone,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { SmartEmptyState } from './SmartEmptyState';
import {
  MedicationDoseItem,
  MedicationNotificationSettings,
  MedicationSchedule,
} from '../types';
import {
  ALL_WEEKDAYS,
  formatTime12h,
  getLocalDateString,
  getMedicationDosesForDate,
  getMedicationNotificationSettings,
  getMedicationSchedules,
  recordMedicationDoseAction,
  saveMedicationNotificationSettings,
  saveMedicationSchedule,
  togglePauseMedicationSchedule,
  deleteMedicationSchedule,
} from '../services/medicationStorage';
import {
  cancelNativeAlarmsForSchedule,
  getBrowserNotificationPermission,
  isNativeAndroidBridgeAvailable,
  requestBrowserNotificationPermission,
  sendTestMedicationNotification,
  snoozeNativeNotification,
  syncAllMedicationAlarms,
  syncScheduleToAndroid,
} from '../services/medicationNotifications';
import { AddMedicationModal } from './AddMedicationModal';
import { playSuccessChime, playTapSound, playWaterDropSound } from '../utils/audio';
import { speakText } from '../utils/speech';

interface MedicationRemindersViewProps {
  onMedicationDataChanged?: () => void;
}

type MedSubTab = 'today' | 'schedules' | 'history' | 'settings';

export const MedicationRemindersView: React.FC<
  MedicationRemindersViewProps
> = ({ onMedicationDataChanged }) => {
  const [subTab, setSubTab] = useState<MedSubTab>('today');
  const [refreshTick, setRefreshTick] = useState(0);
  const [historyDate, setHistoryDate] = useState(getLocalDateString());
  const [settings, setSettings] = useState<MedicationNotificationSettings>(() =>
    getMedicationNotificationSettings()
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Add/Edit Modal + Caregiver PIN Gate State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] =
    useState<MedicationSchedule | null>(null);
  const [pinModalAction, setPinModalAction] = useState<{
    type: 'edit' | 'pause' | 'delete';
    schedule: MedicationSchedule;
  } | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const todayStr = getLocalDateString();
  const isNativeAndroid = isNativeAndroidBridgeAvailable();
  const [browserPerm, setBrowserPerm] = useState(() =>
    getBrowserNotificationPermission()
  );

  const schedules = useMemo(
    () => getMedicationSchedules(),
    [refreshTick]
  );

  const todayDoses = useMemo(
    () => getMedicationDosesForDate(todayStr),
    [todayStr, refreshTick]
  );

  const historyDoses = useMemo(
    () => getMedicationDosesForDate(historyDate),
    [historyDate, refreshTick]
  );

  const upcomingToday = todayDoses.filter(
    (d) => d.status === 'scheduled' || d.status === 'snoozed'
  );
  const completedToday = todayDoses.filter((d) => d.status === 'taken');
  const missedToday = todayDoses.filter(
    (d) => d.status === 'missed' || d.status === 'dismissed'
  );

  const triggerRefresh = () => {
    setRefreshTick((t) => t + 1);
    onMedicationDataChanged?.();
  };

  const showNotice = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleSaveSchedule = async (schedule: MedicationSchedule) => {
    saveMedicationSchedule(schedule);
    syncScheduleToAndroid(schedule);

    if (
      settings.notificationsEnabled &&
      !isNativeAndroid &&
      browserPerm === 'default'
    ) {
      const res = await requestBrowserNotificationPermission();
      setBrowserPerm(res);
    }

    setIsAddOpen(false);
    setEditingSchedule(null);
    triggerRefresh();
    showNotice(
      isNativeAndroid
        ? `Saved "${schedule.name}" and updated native Android notifications.`
        : `Saved "${schedule.name}"! Scheduled reminders are ready.`
    );
  };

  const handleDoseTaken = (dose: MedicationDoseItem) => {
    playSuccessChime();
    recordMedicationDoseAction(
      dose.schedule,
      dose.date,
      dose.scheduledTime,
      'taken',
      { confirmedBy: 'user' }
    );
    triggerRefresh();
    showNotice(`Marked "${dose.schedule.name}" as taken.`);
  };

  const handleDoseSnooze = (dose: MedicationDoseItem) => {
    playTapSound();
    recordMedicationDoseAction(
      dose.schedule,
      dose.date,
      dose.scheduledTime,
      'snoozed',
      { snoozeMinutes: settings.snoozeMinutes, confirmedBy: 'user' }
    );
    snoozeNativeNotification(
      dose.schedule,
      dose.date,
      dose.scheduledTime,
      settings.snoozeMinutes
    );
    triggerRefresh();
    showNotice(
      `We will remind you again in ${settings.snoozeMinutes} minutes for "${dose.schedule.name}".`
    );
  };

  const handleDoseDismiss = (dose: MedicationDoseItem) => {
    playTapSound();
    recordMedicationDoseAction(
      dose.schedule,
      dose.date,
      dose.scheduledTime,
      'dismissed',
      { confirmedBy: 'user' }
    );
    triggerRefresh();
    showNotice(
      `Dismissed "${dose.schedule.name}" without marking it as taken.`
    );
  };

  const executeProtectedAction = (
    type: 'edit' | 'pause' | 'delete',
    schedule: MedicationSchedule,
    actorRole: 'user' | 'caregiver' = 'user'
  ) => {
    if (type === 'edit') {
      setEditingSchedule(schedule);
      setIsAddOpen(true);
      return;
    }

    if (type === 'pause') {
      playTapSound();
      const updated = togglePauseMedicationSchedule(
        schedule.id,
        !schedule.paused,
        actorRole,
        actorRole === 'caregiver' ? 'Authorised Caregiver' : 'Dhairya'
      );
      if (updated) {
        syncScheduleToAndroid(updated);
        triggerRefresh();
        showNotice(
          updated.paused
            ? `Paused "${updated.name}" and cancelled its upcoming alarms.`
            : `Resumed "${updated.name}" and re-scheduled its notifications.`
        );
      }
      return;
    }

    if (type === 'delete') {
      playWaterDropSound();
      cancelNativeAlarmsForSchedule(schedule.id);
      deleteMedicationSchedule(schedule.id);
      triggerRefresh();
      showNotice(
        `Deleted "${schedule.name}" and cancelled all its scheduled alarms.`
      );
    }
  };

  const requestScheduleChange = (
    type: 'edit' | 'pause' | 'delete',
    schedule: MedicationSchedule
  ) => {
    if (schedule.lockedByCaregiver) {
      playTapSound();
      setPinInput('');
      setPinError(false);
      setPinModalAction({ type, schedule });
      return;
    }
    executeProtectedAction(type, schedule, 'user');
  };

  const handleVerifyCaregiverPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinModalAction) return;
    if (pinInput === '1234') {
      playSuccessChime();
      const { type, schedule } = pinModalAction;
      setPinModalAction(null);
      executeProtectedAction(type, schedule, 'caregiver');
    } else {
      setPinError(true);
    }
  };

  const handleUpdateSettings = (
    patch: Partial<MedicationNotificationSettings>
  ) => {
    playTapSound();
    const next = saveMedicationNotificationSettings({ ...settings, ...patch });
    setSettings(next);
    syncAllMedicationAlarms();
    triggerRefresh();
  };

  const formatDaysList = (s: MedicationSchedule) => {
    if (s.frequencyMode === 'every_day') return 'Every day';
    return ALL_WEEKDAYS.filter((d) => s.daysOfWeek.includes(d.key))
      .map((d) => d.short)
      .join(', ');
  };

  return (
    <div className="space-y-5 pb-28 animate-in fade-in duration-300">
      {/* Header Banner — Medical Green Healthcare Theme */}
      <section className="relative overflow-hidden rounded-3xl liquid-glass-elevated border border-emerald-200/80 dark:border-emerald-700/50 bg-gradient-to-br from-white/95 via-emerald-50/65 to-teal-50/45 dark:from-slate-900/95 dark:via-emerald-950/45 dark:to-slate-900/95 p-6 sm:p-7 shadow-xl">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-gradient-to-br from-emerald-300/30 to-teal-200/25 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="relative shrink-0 mt-0.5">
              {(missedToday.length > 0 || upcomingToday.length > 0) && (
                <div className="absolute -inset-1.5 rounded-2xl border-2 border-emerald-400/60 findly-med-due-ring pointer-events-none" />
              )}
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg border border-white/60">
                <Cross className="w-6 h-6 findly-med-pulse" />
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                Medical Care &amp; Daily Health
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#172439] dark:text-white tracking-tight">
                Medication Reminders
              </h1>
              <p className="text-sm text-[#475D7D] dark:text-slate-300 font-medium max-w-xl">
                Clear daily schedules, friendly prompts, and reliable Android alerts so every dose is gently remembered.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              setEditingSchedule(null);
              setIsAddOpen(true);
            }}
            className="findly-ripple min-h-[48px] px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-sm font-black shadow-[0_10px_24px_-4px_rgba(16,185,129,0.45)] flex items-center justify-center gap-2 cursor-pointer shrink-0 water-shimmer border border-emerald-400/40"
          >
            <Plus className="w-5 h-5 text-emerald-100" />
            <span>Add Medication</span>
          </button>
        </div>

        {/* Summary Strip (Today's counts) */}
        <div className="relative z-10 grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-emerald-200/70 dark:border-emerald-800/50">
          <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-800/80 border border-emerald-200/70 dark:border-emerald-800/60 text-center">
            <span className="text-2xl font-black text-emerald-800 dark:text-emerald-200 tabular-nums">
              {upcomingToday.length}
            </span>
            <span className="block text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
              Upcoming Today
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-300/70 dark:border-emerald-700/60 text-center">
            <span className="text-2xl font-black text-emerald-900 dark:text-emerald-100 tabular-nums">
              {completedToday.length}
            </span>
            <span className="block text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
              Confirmed Taken
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-800/80 border border-amber-200/80 dark:border-amber-700/50 text-center">
            <span className="text-2xl font-black text-amber-800 dark:text-amber-200 tabular-nums">
              {missedToday.length}
            </span>
            <span className="block text-xs font-bold text-amber-700 dark:text-amber-300 mt-0.5">
              Needs Review
            </span>
          </div>
        </div>
      </section>

      {toastMsg && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-bold shadow-md flex items-center justify-between gap-2 findly-success-pop">
          <span>{toastMsg}</span>
          <Check className="w-4 h-4 text-emerald-100 shrink-0" />
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 'today', label: "Today's Doses", icon: Clock },
          { id: 'schedules', label: `All Schedules (${schedules.length})`, icon: Pill },
          { id: 'history', label: 'Medication History', icon: History },
          { id: 'settings', label: 'Alert Settings', icon: Settings2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playTapSound();
                setSubTab(t.id as MedSubTab);
              }}
              className={`min-h-[46px] px-3 py-2.5 rounded-2xl text-xs font-extrabold border transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-500 shadow-md'
                  : 'liquid-glass text-[#293B59] dark:text-slate-200 border-white/95 dark:border-slate-700 hover:bg-emerald-50/70'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-emerald-100' : 'text-emerald-600 dark:text-emerald-400'
                }`}
              />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TODAY'S MEDICATION REMINDERS */}
      {subTab === 'today' && (
        <div className="space-y-6">
          {/* Needs Review / Missed Reminders Banner */}
          {missedToday.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-black text-[#172439] flex items-center gap-2 px-1">
                <AlertCircle className="w-5 h-5 text-[#647DAB]" />
                <span>Unconfirmed / Missed Today ({missedToday.length})</span>
              </h2>
              <div className="space-y-3">
                {missedToday.map((dose) => (
                  <div
                    key={dose.id}
                    className="p-5 rounded-3xl bg-gradient-to-br from-[#FAFCFF] to-[#DCE5F2]/80 border-2 border-[#B9B5FF] shadow-md space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#475D7D] flex items-center gap-2 tabular-nums">
                          <span>{formatTime12h(dose.scheduledTime)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {dose.status === 'dismissed'
                              ? 'Dismissed (Not marked as taken)'
                              : 'Missed / Overdue'}
                          </span>
                        </div>
                        <h3 className="text-lg font-black text-[#172439]">
                          {dose.schedule.name}
                        </h3>
                        {dose.schedule.instructions && (
                          <p className="text-sm text-[#475D7D] font-medium">
                            {dose.schedule.instructions}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(
                            `You have not confirmed ${dose.schedule.name} scheduled for ${formatTime12h(
                              dose.scheduledTime
                            )}. Would you like to review it?`
                          )
                        }
                        className="min-w-[44px] min-h-[44px] rounded-2xl bg-white text-[#293B59] border border-[#DCE5F2] flex items-center justify-center cursor-pointer"
                        title="Read aloud"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs font-bold text-[#293B59] bg-white/85 px-3.5 py-2.5 rounded-2xl border border-[#DCE5F2]">
                      You haven&apos;t confirmed this reminder yet. Would you like to review it?
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleDoseTaken(dose)}
                        className="findly-ripple min-h-[44px] px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-100" />
                        <span>Mark as Taken</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDoseSnooze(dose)}
                        className="min-h-[44px] px-4 py-2 rounded-2xl bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-100 text-xs font-extrabold border border-emerald-200 dark:border-emerald-700/50 cursor-pointer"
                      >
                        Remind Me Later ({settings.snoozeMinutes}m)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Upcoming & Snoozed Reminders */}
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-black text-[#172439] dark:text-white flex items-center gap-2 px-1">
              <BellRing className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Upcoming Today ({upcomingToday.length})</span>
            </h2>

            {upcomingToday.length === 0 ? (
              <SmartEmptyState
                theme="medication"
                title="No Upcoming Medication Doses Right Now"
                description="Your remaining schedule for today is clear. Tap below whenever you want to add a new medication schedule."
                actionLabel="Add Medication"
                onAction={() => {
                  setEditingSchedule(null);
                  setIsAddOpen(true);
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {upcomingToday.map((dose) => (
                  <div
                    key={dose.id}
                    className="p-5 rounded-3xl bg-gradient-to-br from-white/95 via-emerald-50/55 to-teal-50/40 dark:from-slate-900/95 dark:via-emerald-950/35 dark:to-slate-900/95 border border-emerald-200/80 dark:border-emerald-700/50 shadow-md space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[#475D7D] flex items-center gap-2 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#647DAB]" />
                          <span>{formatTime12h(dose.scheduledTime)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {dose.status === 'snoozed'
                              ? 'Snoozed — Remind Soon'
                              : 'Scheduled'}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#647DAB] mt-1">
                          {dose.friendlyGreeting}
                        </p>
                        <h3 className="text-lg font-black text-[#172439] mt-1">
                          {dose.schedule.name}
                        </h3>
                        {dose.schedule.instructions && (
                          <p className="text-sm text-[#475D7D] mt-0.5 leading-relaxed">
                            {dose.schedule.instructions}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          speakText(
                            `${dose.friendlyGreeting} ${dose.schedule.name} at ${formatTime12h(
                              dose.scheduledTime
                            )}. ${dose.schedule.instructions || ''}`
                          )
                        }
                        className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/90 text-[#293B59] border border-[#DCE5F2] flex items-center justify-center shrink-0 cursor-pointer"
                        title="Read aloud"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-[11px] font-semibold text-[#647DAB]">
                      Added by {dose.schedule.updatedByName} (
                      {dose.schedule.updatedByRole === 'caregiver'
                        ? 'Authorised Caregiver'
                        : 'Personal'}
                      )
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleDoseTaken(dose)}
                        className="findly-ripple flex-1 min-h-[44px] px-3.5 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-100" />
                        <span>Mark as Taken</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDoseSnooze(dose)}
                        className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-800 text-[#293B59] dark:text-slate-100 text-xs font-extrabold border border-emerald-200 dark:border-emerald-700/50 cursor-pointer"
                      >
                        Remind Me Later
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDoseDismiss(dose)}
                        className="min-h-[44px] px-3 py-2 rounded-2xl bg-emerald-50/70 dark:bg-slate-800/80 text-[#475D7D] dark:text-slate-300 text-xs font-bold border border-emerald-200/70 dark:border-slate-700 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Completed (User-Confirmed Taken) Today */}
          {completedToday.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-black text-[#172439] dark:text-white flex items-center gap-2 px-1">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>Confirmed Taken Today ({completedToday.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {completedToday.map((dose) => (
                  <div
                    key={dose.id}
                    className="p-4 rounded-3xl bg-emerald-50/85 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-700/50 flex items-center justify-between gap-3 findly-success-pop"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {formatTime12h(dose.scheduledTime)} · Confirmed Taken
                        {dose.log?.actionAt
                          ? ` at ${new Date(dose.log.actionAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : ''}
                      </div>
                      <h3 className="text-base font-black text-[#172439] dark:text-white truncate mt-0.5">
                        {dose.schedule.name}
                      </h3>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Check className="w-5 h-5" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: ALL SCHEDULES MANAGER */}
      {subTab === 'schedules' && (
        <section className="space-y-3.5">
          {schedules.length === 0 ? (
            <SmartEmptyState
              theme="medication"
              title="No Medication Schedules Added Yet"
              description="Create a clear schedule for yourself or a loved one with custom times and gentle notifications."
              actionLabel="Add First Medication"
              onAction={() => {
                setEditingSchedule(null);
                setIsAddOpen(true);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {schedules.map((s) => (
                <div
                  key={s.id}
                  className={`p-5 rounded-3xl border transition space-y-3 ${
                    s.paused
                      ? 'bg-[#F2F6FC]/75 border-[#DCE5F2] opacity-80'
                      : 'liquid-glass border-white/95 shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#647DAB] flex items-center gap-1.5 flex-wrap">
                        <span>{formatDaysList(s)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{s.paused ? 'Paused' : 'Active'}</span>
                        {s.lockedByCaregiver && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#293B59]">
                              <Lock className="w-3 h-3" />
                              Caregiver Protected
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-black text-[#172439] mt-1">
                        {s.name}
                      </h3>
                      {s.instructions && (
                        <p className="text-xs text-[#475D7D] mt-0.5">
                          {s.instructions}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Times list */}
                  <div className="text-xs font-extrabold text-[#293B59] tabular-nums">
                    Times: {s.times.map((t) => formatTime12h(t)).join(' · ')}
                  </div>

                  <div className="text-[11px] text-[#647DAB] font-medium space-y-0.5">
                    <div>
                      Starts {s.startDate}
                      {s.endDate ? ` · Ends ${s.endDate}` : ' · Ongoing'}
                    </div>
                    <div>
                      Created by {s.createdByName} · Last updated by{' '}
                      {s.updatedByName} (
                      {s.updatedByRole === 'caregiver'
                        ? 'Authorised Caregiver'
                        : 'User'}
                      )
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#DCE5F2]/80">
                    <button
                      type="button"
                      onClick={() => requestScheduleChange('pause', s)}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white text-[#293B59] text-xs font-extrabold border border-[#DCE5F2] flex items-center gap-1.5 cursor-pointer"
                    >
                      {s.paused ? (
                        <>
                          <Play className="w-3.5 h-3.5 text-[#647DAB]" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="w-3.5 h-3.5 text-[#647DAB]" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestScheduleChange('edit', s)}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white text-[#293B59] text-xs font-extrabold border border-[#DCE5F2] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#647DAB]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestScheduleChange('delete', s)}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F2F6FC] text-[#293B59] text-xs font-extrabold border border-[#DCE5F2] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#647DAB]" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: MEDICATION HISTORY BY DATE */}
      {subTab === 'history' && (
        <section className="rounded-3xl liquid-glass border border-white/95 p-5 sm:p-6 space-y-4 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-[#172439] flex items-center gap-2">
                <History className="w-5 h-5 text-[#647DAB]" />
                <span>Medication History</span>
              </h2>
              <p className="text-xs text-[#475D7D]">
                Clear record of confirmed taken, snoozed, dismissed, and missed doses by date.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#647DAB]" />
              <input
                type="date"
                value={historyDate}
                onChange={(e) => setHistoryDate(e.target.value)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#DCE5F2] text-xs font-bold text-[#172439]"
              />
            </div>
          </div>

          {historyDoses.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white/85 border border-[#DCE5F2] text-center text-xs font-semibold text-[#647DAB]">
              No medication doses were scheduled on {historyDate}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {historyDoses.map((dose) => {
                const statusText =
                  dose.status === 'taken'
                    ? 'User-confirmed taken'
                    : dose.status === 'snoozed'
                    ? 'Snoozed (Remind me later)'
                    : dose.status === 'dismissed'
                    ? 'Dismissed — Not confirmed as taken'
                    : dose.status === 'missed'
                    ? 'Missed / Overdue (Unconfirmed)'
                    : 'Scheduled (Not yet due)';

                return (
                  <div
                    key={dose.id}
                    className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-[#647DAB] flex items-center gap-2 tabular-nums">
                        <span>{formatTime12h(dose.scheduledTime)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#293B59]">{statusText}</span>
                      </div>
                      <h4 className="text-base font-black text-[#172439]">
                        {dose.schedule.name}
                      </h4>
                      {dose.log?.actionAt && (
                        <p className="text-[11px] text-[#647DAB]">
                          Recorded at{' '}
                          {new Date(dose.log.actionAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>

                    {dose.status !== 'taken' && (
                      <button
                        type="button"
                        onClick={() => handleDoseTaken(dose)}
                        className="min-h-[42px] px-4 py-2 rounded-xl liquid-glass-chrome text-white text-xs font-black shrink-0 cursor-pointer"
                      >
                        Confirm Taken Now
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: NOTIFICATION BEHAVIOUR & ANDROID BRIDGE STATUS */}
      {subTab === 'settings' && (
        <section className="rounded-3xl liquid-glass border border-white/95 p-5 sm:p-6 space-y-4 shadow-md">
          <div>
            <h2 className="text-lg font-black text-[#172439] flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#647DAB]" />
              <span>Notification Behaviour</span>
            </h2>
            <p className="text-xs text-[#475D7D]">
              Control how Findly gently reminds you without alarming alerts.
            </p>
          </div>

          {/* Native Android AlarmManager Status */}
          <div className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5 text-[#83CFFF]" />
              </div>
              <div className="text-xs space-y-0.5">
                <p className="font-black text-[#172439]">
                  {isNativeAndroid
                    ? 'Native Android AlarmManager Connected'
                    : 'WebView / Browser Notification Mode'}
                </p>
                <p className="text-[#475D7D]">
                  {isNativeAndroid
                    ? 'Alarms are scheduled natively in Android and continue even when Findly is closed.'
                    : 'When exported into AIDE with the Findly Java AlarmManager classes, alarms wake natively when closed. In browser mode, in-app & Web Notifications are active.'}
                </p>
              </div>
            </div>

            {!isNativeAndroid && (
              <button
                type="button"
                onClick={async () => {
                  const res = await requestBrowserNotificationPermission();
                  setBrowserPerm(res);
                  showNotice(
                    res === 'granted'
                      ? 'Browser notifications enabled!'
                      : `Notification status: ${res}`
                  );
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#293B59] text-white text-xs font-extrabold shrink-0 cursor-pointer"
              >
                {browserPerm === 'granted'
                  ? 'Notifications Permitted'
                  : 'Enable Browser Alerts'}
              </button>
            )}
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/90 border border-[#DCE5F2]">
              <div>
                <span className="font-extrabold text-[#172439] block">
                  Scheduled Medication Alerts
                </span>
                <span className="text-[11px] text-[#647DAB]">
                  Master toggle for all medication reminder notifications
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.notificationsEnabled}
                onClick={() =>
                  handleUpdateSettings({
                    notificationsEnabled: !settings.notificationsEnabled,
                  })
                }
                className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer border ${
                  settings.notificationsEnabled
                    ? 'bg-[#293B59] border-[#293B59]'
                    : 'bg-[#DCE5F2] border-[#AABBD1]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    settings.notificationsEnabled
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/90 border border-[#DCE5F2]">
              <div>
                <span className="font-extrabold text-[#172439] block">
                  Gentle Chime Sound
                </span>
                <span className="text-[11px] text-[#647DAB]">
                  Play a soft water chime when a reminder arrives
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.soundChimeEnabled}
                onClick={() =>
                  handleUpdateSettings({
                    soundChimeEnabled: !settings.soundChimeEnabled,
                  })
                }
                className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer border ${
                  settings.soundChimeEnabled
                    ? 'bg-[#293B59] border-[#293B59]'
                    : 'bg-[#DCE5F2] border-[#AABBD1]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    settings.soundChimeEnabled
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/90 border border-[#DCE5F2]">
              <div>
                <span className="font-extrabold text-[#172439] block">
                  Speak Reminder Aloud
                </span>
                <span className="text-[11px] text-[#647DAB]">
                  Calmly read medication name &amp; instructions
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.spokenVoiceEnabled}
                onClick={() =>
                  handleUpdateSettings({
                    spokenVoiceEnabled: !settings.spokenVoiceEnabled,
                  })
                }
                className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer border ${
                  settings.spokenVoiceEnabled
                    ? 'bg-[#293B59] border-[#293B59]'
                    : 'bg-[#DCE5F2] border-[#AABBD1]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    settings.spokenVoiceEnabled
                      ? 'translate-x-6'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-white/90 border border-[#DCE5F2] flex items-center justify-between">
                <span className="font-extrabold text-[#172439]">
                  Remind Me Later (Snooze)
                </span>
                <select
                  value={settings.snoozeMinutes}
                  onChange={(e) =>
                    handleUpdateSettings({
                      snoozeMinutes: Number(e.target.value),
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#F2F6FC] border border-[#DCE5F2] font-bold text-[#293B59]"
                >
                  <option value={10}>10 mins</option>
                  <option value={15}>15 mins</option>
                  <option value={30}>30 mins</option>
                </select>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/90 border border-[#DCE5F2] flex items-center justify-between">
                <span className="font-extrabold text-[#172439]">
                  Missed Window After
                </span>
                <select
                  value={settings.missedGraceMinutes}
                  onChange={(e) =>
                    handleUpdateSettings({
                      missedGraceMinutes: Number(e.target.value),
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#F2F6FC] border border-[#DCE5F2] font-bold text-[#293B59]"
                >
                  <option value={15}>15 mins</option>
                  <option value={30}>30 mins</option>
                  <option value={60}>60 mins</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sendTestMedicationNotification();
              showNotice('Sample medication alert triggered!');
            }}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl liquid-glass-chrome text-white text-xs font-black cursor-pointer"
          >
            Test Medication Alert Now
          </button>
        </section>
      )}

      {/* Add / Edit Medication Modal */}
      <AddMedicationModal
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
          setEditingSchedule(null);
        }}
        onSave={handleSaveSchedule}
        existingSchedule={editingSchedule}
      />

      {/* Caregiver PIN Verification Modal for Locked Schedules */}
      {pinModalAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#293B59]/45 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-3xl liquid-glass-elevated border-2 border-white p-6 shadow-2xl space-y-4 text-center">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPinModalAction(null)}
                className="p-2 rounded-xl bg-[#F2F6FC] text-[#293B59] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-14 h-14 rounded-3xl liquid-glass-chrome text-white flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7 text-[#83CFFF]" />
            </div>
            <h3 className="text-lg font-black text-[#172439]">
              Caregiver Authorization Required
            </h3>
            <p className="text-xs text-[#475D7D]">
              This medication schedule is protected by an authorised caregiver. Enter Caregiver PIN (<strong className="text-[#172439]">1234</strong>) to{' '}
              {pinModalAction.type} it.
            </p>
            <form onSubmit={handleVerifyCaregiverPin} className="space-y-3">
              <input
                type="password"
                maxLength={6}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder="Enter PIN (1234)"
                className="w-44 mx-auto block text-center text-xl font-black tracking-widest py-2.5 px-4 rounded-2xl bg-white border-2 border-[#DCE5F2] text-[#172439]"
                autoFocus
              />
              {pinError && (
                <p className="text-xs font-bold text-[#293B59]">
                  Incorrect Caregiver PIN. Try 1234.
                </p>
              )}
              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 rounded-2xl liquid-glass-chrome text-white text-sm font-black cursor-pointer"
              >
                Verify &amp; Continue
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
