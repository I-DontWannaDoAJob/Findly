import {
  MedicationDoseItem,
  MedicationSchedule,
} from '../types';
import {
  formatTime12h,
  getFriendlyMedicationPrompt,
  getLocalDateString,
  getMedicationDosesForDate,
  getMedicationNotificationSettings,
  getMedicationSchedules,
  recordMedicationDoseAction,
} from './medicationStorage';
import { playSuccessChime, playWaterDropSound } from '../utils/audio';
import { speakText } from '../utils/speech';

export interface FindlyAndroidBridge {
  scheduleMedicationReminder?: (scheduleJson: string) => void;
  cancelMedicationAlarms?: (reminderId: string) => void;
  snoozeMedicationReminder?: (snoozeJson: string) => void;
  consumePendingMedicationActions?: () => string;
  isNativeSchedulerReady?: () => boolean;
  setSystemBarAppearance?: (isDarkTheme: boolean, bgHex: string) => void;
  isTtsAvailable?: () => boolean;
  speakText?: (
    text: string,
    langTag: string,
    rate: number,
    pitch: number,
    utteranceId: string
  ) => void;
  stopSpeaking?: () => void;
  isSpeechRecognitionAvailable?: () => boolean;
  startSpeechRecognition?: (langTag: string) => void;
  stopSpeechRecognition?: () => void;
}

declare global {
  interface Window {
    FindlyAndroid?: FindlyAndroidBridge;
    onFindlyMedicationAction?: (
      scheduleId: string,
      doseDate: string,
      scheduledTime: string,
      action: 'taken' | 'snooze' | 'dismiss'
    ) => void;
    __findlyOnSpeechReady?: () => void;
    __findlyOnSpeechInterim?: (transcript: string) => void;
    __findlyOnSpeechResult?: (transcript: string) => void;
    __findlyOnSpeechError?: (code: string, message: string) => void;
    __findlyOnTtsStart?: (utteranceId: string) => void;
    __findlyOnTtsDone?: (utteranceId: string) => void;
    __findlyOnTtsError?: (utteranceId: string, message: string) => void;
  }
}

const FIRED_NOTIFICATIONS_KEY = 'findly_med_fired_today';

export function isNativeAndroidBridgeAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.FindlyAndroid?.scheduleMedicationReminder);
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/**
 * Cancels existing Android alarms before rescheduling to prevent duplicates
 */
export function cancelNativeAlarmsForSchedule(scheduleId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.FindlyAndroid?.cancelMedicationAlarms?.(scheduleId);
  } catch (err) {
    console.warn('Could not cancel native alarms:', err);
  }
}

/**
 * Schedules or cancels native Android AlarmManager notifications for a medication schedule.
 * On edit, always cancels existing alarms first to avoid duplicates.
 */
export function syncScheduleToAndroid(schedule: MedicationSchedule): void {
  if (typeof window === 'undefined') return;
  const settings = getMedicationNotificationSettings();

  // Always cancel prior PendingIntents for this schedule ID first
  cancelNativeAlarmsForSchedule(schedule.id);

  if (schedule.paused || !settings.notificationsEnabled) {
    return;
  }

  try {
    if (window.FindlyAndroid?.scheduleMedicationReminder) {
      const payload = JSON.stringify({
        id: schedule.id,
        name: schedule.name,
        instructions: schedule.instructions || '',
        times: schedule.times,
        frequencyMode: schedule.frequencyMode,
        daysOfWeek: schedule.daysOfWeek,
        startDate: schedule.startDate,
        endDate: schedule.endDate || '',
        snoozeMinutes: settings.snoozeMinutes,
        soundEnabled: settings.soundChimeEnabled,
      });
      window.FindlyAndroid.scheduleMedicationReminder(payload);
    }
  } catch (err) {
    console.warn('Native Android alarm sync warning:', err);
  }
}

export function snoozeNativeNotification(
  schedule: MedicationSchedule,
  dateStr: string,
  scheduledTime: string,
  snoozeMinutes: number
): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.FindlyAndroid?.snoozeMedicationReminder) {
      window.FindlyAndroid.snoozeMedicationReminder(
        JSON.stringify({
          id: schedule.id,
          name: schedule.name,
          instructions: schedule.instructions || '',
          date: dateStr,
          scheduledTime,
          snoozeMinutes,
        })
      );
    }
  } catch (err) {
    console.warn('Native snooze scheduling warning:', err);
  }
}

export function syncAllMedicationAlarms(): void {
  const schedules = getMedicationSchedules();
  for (const sched of schedules) {
    syncScheduleToAndroid(sched);
  }
}

/**
 * Syncs actions triggered from the Android notification shade (Mark as Taken / Remind Me Later / Dismiss)
 * back into Findly localStorage history cleanly.
 */
export function processPendingAndroidNotificationActions(): boolean {
  if (typeof window === 'undefined') return false;
  let changed = false;

  try {
    const raw = window.FindlyAndroid?.consumePendingMedicationActions?.();
    if (raw) {
      const actions = JSON.parse(raw);
      if (Array.isArray(actions)) {
        const schedules = getMedicationSchedules();
        for (const act of actions) {
          const sched = schedules.find((s) => s.id === act.scheduleId);
          if (!sched) continue;
          const mappedStatus =
            act.action === 'taken'
              ? 'taken'
              : act.action === 'snooze'
              ? 'snoozed'
              : 'dismissed';
          recordMedicationDoseAction(
            sched,
            act.doseDate || getLocalDateString(),
            act.scheduledTime || sched.times[0] || '08:00',
            mappedStatus,
            { confirmedBy: 'notification' }
          );
          changed = true;
        }
      }
    }
  } catch (err) {
    console.warn('Failed reading pending Android actions:', err);
  }

  return changed;
}

function getFiredMap(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(FIRED_NOTIFICATIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed ? parsed : {};
  } catch {
    return {};
  }
}

function markDoseFired(doseKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    const today = getLocalDateString();
    const map = getFiredMap();
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(map)) {
      if (v === today) cleaned[k] = v;
    }
    cleaned[doseKey] = today;
    window.localStorage.setItem(FIRED_NOTIFICATIONS_KEY, JSON.stringify(cleaned));
  } catch {}
}

export function triggerForegroundReminderAlert(dose: MedicationDoseItem): void {
  const settings = getMedicationNotificationSettings();
  if (!settings.notificationsEnabled) return;

  if (settings.soundChimeEnabled) {
    playSuccessChime();
  } else {
    playWaterDropSound();
  }

  const greeting = getFriendlyMedicationPrompt(dose.scheduledTime);
  const body = `${greeting}\n${dose.schedule.name} (${formatTime12h(dose.scheduledTime)})${
    dose.schedule.instructions ? ` — ${dose.schedule.instructions}` : ''
  }`;

  if (settings.spokenVoiceEnabled) {
    speakText(
      `${greeting} Time for ${dose.schedule.name}. ${dose.schedule.instructions || ''}`
    );
  }

  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted' &&
    !isNativeAndroidBridgeAvailable()
  ) {
    try {
      new Notification('Findly Reminder', {
        body,
        tag: dose.id,
        icon: '/icon.svg',
      });
    } catch {
      // Fallback handled by in-app liquid-chrome banner
    }
  }
}

/**
 * Checks if any scheduled or snoozed dose is due right now while the web/WebView app is active.
 * Guarantees no duplicate triggers for the same dose instance on the same day.
 */
export function checkDueMedicationDoses(
  onDueDose: (dose: MedicationDoseItem) => void
): void {
  const settings = getMedicationNotificationSettings();
  if (!settings.notificationsEnabled) return;

  const now = new Date();
  const todayStr = getLocalDateString(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const firedMap = getFiredMap();

  const doses = getMedicationDosesForDate(todayStr, now);

  for (const dose of doses) {
    if (dose.status === 'taken' || dose.status === 'dismissed') continue;

    // Case 1: Snoozed dose reached snoozedUntil time
    if (dose.status === 'snoozed' && dose.log?.snoozedUntil) {
      const snoozeTargetMs = new Date(dose.log.snoozedUntil).getTime();
      const snoozeKey = `${dose.id}__snooze__${dose.log.snoozedUntil}`;
      if (
        !Number.isNaN(snoozeTargetMs) &&
        now.getTime() >= snoozeTargetMs &&
        now.getTime() <= snoozeTargetMs + 5 * 60000 &&
        !firedMap[snoozeKey]
      ) {
        markDoseFired(snoozeKey);
        triggerForegroundReminderAlert(dose);
        onDueDose(dose);
        return;
      }
      continue;
    }

    // Case 2: Scheduled dose reached HH:MM within a 2-minute trigger window
    const [h, m] = dose.scheduledTime.split(':').map(Number);
    const schedMinutes = (h || 0) * 60 + (m || 0);
    if (
      dose.status === 'scheduled' &&
      nowMinutes >= schedMinutes &&
      nowMinutes <= schedMinutes + 2 &&
      !firedMap[dose.id]
    ) {
      markDoseFired(dose.id);
      triggerForegroundReminderAlert(dose);
      onDueDose(dose);
      return;
    }
  }
}

export function sendTestMedicationNotification(): void {
  const settings = getMedicationNotificationSettings();
  if (settings.soundChimeEnabled) {
    playSuccessChime();
  }
  const prompt = getFriendlyMedicationPrompt(
    `${String(new Date().getHours()).padStart(2, '0')}:00`
  );
  if (settings.spokenVoiceEnabled) {
    speakText(`${prompt} Sample Check: Morning Vitamin D3 Supplement.`);
  }
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification('Findly Reminder', {
        body: `${prompt} — Sample Test Medication`,
        icon: '/icon.svg',
      });
    } catch {}
  }
}
