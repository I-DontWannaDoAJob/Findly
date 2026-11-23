import {
  MedicationDoseItem,
  MedicationDoseLog,
  MedicationDoseStatus,
  MedicationNotificationSettings,
  MedicationSchedule,
  WeekdayKey,
} from '../types';

const MEDS_STORAGE_KEY = 'findly_medications';
const MED_HISTORY_KEY = 'findly_med_history';
const MED_SETTINGS_KEY = 'findly_med_settings';

export const ALL_WEEKDAYS: { key: WeekdayKey; short: string; label: string }[] = [
  { key: 'mon', short: 'Mon', label: 'Monday' },
  { key: 'tue', short: 'Tue', label: 'Tuesday' },
  { key: 'wed', short: 'Wed', label: 'Wednesday' },
  { key: 'thu', short: 'Thu', label: 'Thursday' },
  { key: 'fri', short: 'Fri', label: 'Friday' },
  { key: 'sat', short: 'Sat', label: 'Saturday' },
  { key: 'sun', short: 'Sun', label: 'Sunday' },
];

export const DEFAULT_MED_NOTIFICATION_SETTINGS: MedicationNotificationSettings = {
  notificationsEnabled: true,
  soundChimeEnabled: true,
  spokenVoiceEnabled: true,
  snoozeMinutes: 15,
  missedGraceMinutes: 30,
  gentleMissedReminder: true,
};

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekdayKeyFromDate(dateStr: string): WeekdayKey {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const map: WeekdayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[dt.getDay()];
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr || '0', 10);
  const m = parseInt(mStr || '0', 10);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getFriendlyMedicationPrompt(hhmm: string): string {
  const hour = parseInt(hhmm.split(':')[0] || '8', 10);
  if (hour < 12) {
    return 'Good morning! You have a scheduled medication reminder.';
  }
  if (hour < 17) {
    return 'Your scheduled reminder is here.';
  }
  return "Here's your evening medication reminder.";
}

function getStarterMedications(): MedicationSchedule[] {
  const today = getLocalDateString();
  const now = new Date().toISOString();
  return [
    {
      id: 'med-starter-1',
      name: 'Morning Vitamin D3 Supplement',
      instructions: 'Take one tablet with a glass of warm water after breakfast.',
      times: ['08:00'],
      frequencyMode: 'every_day',
      daysOfWeek: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      startDate: today,
      paused: false,
      lockedByCaregiver: false,
      createdByRole: 'caregiver',
      createdByName: 'Neha (Daughter)',
      updatedByRole: 'caregiver',
      updatedByName: 'Neha (Daughter)',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'med-starter-2',
      name: 'Evening Blood Pressure Tablet',
      instructions: 'Take after dinner and rest comfortably for 10 minutes.',
      times: ['20:00'],
      frequencyMode: 'selected_days',
      daysOfWeek: ['mon', 'tue', 'wed', 'thu', 'fri'],
      startDate: today,
      paused: false,
      lockedByCaregiver: true,
      createdByRole: 'caregiver',
      createdByName: 'Neha (Daughter)',
      updatedByRole: 'caregiver',
      updatedByName: 'Neha (Daughter)',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function getMedicationSchedules(): MedicationSchedule[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MEDS_STORAGE_KEY);
    if (raw === null) {
      const starter = getStarterMedications();
      window.localStorage.setItem(MEDS_STORAGE_KEY, JSON.stringify(starter));
      return starter;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllMedicationSchedules(list: MedicationSchedule[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MEDS_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

export function saveMedicationSchedule(schedule: MedicationSchedule): MedicationSchedule[] {
  const existing = getMedicationSchedules();
  const normalizedTimes = Array.from(
    new Set(schedule.times.filter((t) => /^\d{2}:\d{2}$/.test(t)))
  ).sort();

  const normalized: MedicationSchedule = {
    ...schedule,
    name: schedule.name.trim(),
    instructions: schedule.instructions?.trim() || undefined,
    times: normalizedTimes.length > 0 ? normalizedTimes : ['08:00'],
    daysOfWeek:
      schedule.frequencyMode === 'every_day'
        ? ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
        : schedule.daysOfWeek.length > 0
        ? schedule.daysOfWeek
        : ['mon', 'tue', 'wed', 'thu', 'fri'],
    updatedAt: new Date().toISOString(),
  };

  const idx = existing.findIndex((m) => m.id === normalized.id);
  const next =
    idx >= 0
      ? existing.map((m) => (m.id === normalized.id ? normalized : m))
      : [normalized, ...existing];
  saveAllMedicationSchedules(next);
  return next;
}

export function togglePauseMedicationSchedule(
  id: string,
  paused: boolean,
  actorRole: 'user' | 'caregiver' = 'user',
  actorName: string = 'Dhairya'
): MedicationSchedule | null {
  const existing = getMedicationSchedules();
  const target = existing.find((m) => m.id === id);
  if (!target) return null;

  const updated: MedicationSchedule = {
    ...target,
    paused,
    updatedByRole: actorRole,
    updatedByName: actorName,
    updatedAt: new Date().toISOString(),
  };

  saveAllMedicationSchedules(existing.map((m) => (m.id === id ? updated : m)));
  return updated;
}

export function deleteMedicationSchedule(id: string): MedicationSchedule[] {
  const next = getMedicationSchedules().filter((m) => m.id !== id);
  saveAllMedicationSchedules(next);
  return next;
}

export function getMedicationLogs(): MedicationDoseLog[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MED_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMedicationLogs(logs: MedicationDoseLog[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MED_HISTORY_KEY, JSON.stringify(logs.slice(0, 500)));
  } catch {}
}

export function getMedicationNotificationSettings(): MedicationNotificationSettings {
  if (typeof window === 'undefined') return DEFAULT_MED_NOTIFICATION_SETTINGS;
  try {
    const raw = window.localStorage.getItem(MED_SETTINGS_KEY);
    if (!raw) return DEFAULT_MED_NOTIFICATION_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_MED_NOTIFICATION_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_MED_NOTIFICATION_SETTINGS;
  }
}

export function saveMedicationNotificationSettings(
  next: MedicationNotificationSettings
): MedicationNotificationSettings {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MED_SETTINGS_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function isScheduleActiveOnDate(
  schedule: MedicationSchedule,
  dateStr: string
): boolean {
  if (schedule.startDate && dateStr < schedule.startDate) return false;
  if (schedule.endDate && dateStr > schedule.endDate) return false;
  if (schedule.frequencyMode === 'every_day') return true;
  const weekday = getWeekdayKeyFromDate(dateStr);
  return schedule.daysOfWeek.includes(weekday);
}

function parseMinutesSinceMidnight(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getMedicationDosesForDate(
  dateStr: string = getLocalDateString(),
  now: Date = new Date()
): MedicationDoseItem[] {
  const schedules = getMedicationSchedules();
  const logs = getMedicationLogs();
  const settings = getMedicationNotificationSettings();
  const todayStr = getLocalDateString(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const items: MedicationDoseItem[] = [];

  for (const schedule of schedules) {
    if (!isScheduleActiveOnDate(schedule, dateStr)) continue;
    // Skip paused schedules ONLY if there is no already-recorded log for that dose today
    for (const time of schedule.times) {
      const doseId = `${schedule.id}__${dateStr}__${time}`;
      const existingLog = logs.find((l) => l.id === doseId);

      if (schedule.paused && !existingLog) {
        continue;
      }

      let status: MedicationDoseStatus = 'scheduled';
      if (existingLog) {
        status = existingLog.status;
        // If snoozed and snooze deadline + grace has passed cleanly on a past/today date without confirmation
        if (existingLog.status === 'snoozed' && existingLog.snoozedUntil) {
          if (dateStr < todayStr) {
            status = 'missed';
          } else if (dateStr === todayStr) {
            const snoozeTarget = new Date(existingLog.snoozedUntil).getTime();
            if (
              !Number.isNaN(snoozeTarget) &&
              now.getTime() > snoozeTarget + settings.missedGraceMinutes * 60000
            ) {
              status = 'missed';
            }
          }
        }
      } else {
        // Never assume taken if user did not respond!
        if (dateStr < todayStr) {
          status = 'missed';
        } else if (dateStr === todayStr) {
          const schedMin = parseMinutesSinceMidnight(time);
          if (nowMinutes > schedMin + settings.missedGraceMinutes) {
            status = 'missed';
          } else {
            status = 'scheduled';
          }
        } else {
          status = 'scheduled';
        }
      }

      items.push({
        id: doseId,
        schedule,
        date: dateStr,
        scheduledTime: time,
        status,
        log: existingLog,
        friendlyGreeting: getFriendlyMedicationPrompt(time),
      });
    }
  }

  return items.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
}

export function recordMedicationDoseAction(
  schedule: MedicationSchedule,
  dateStr: string,
  scheduledTime: string,
  status: 'taken' | 'snoozed' | 'dismissed',
  options?: {
    snoozeMinutes?: number;
    confirmedBy?: 'user' | 'caregiver' | 'notification';
  }
): MedicationDoseLog {
  const logs = getMedicationLogs();
  const id = `${schedule.id}__${dateStr}__${scheduledTime}`;
  const now = new Date();
  const snoozeMins =
    options?.snoozeMinutes ?? getMedicationNotificationSettings().snoozeMinutes;

  const entry: MedicationDoseLog = {
    id,
    scheduleId: schedule.id,
    medicationName: schedule.name,
    instructions: schedule.instructions,
    date: dateStr,
    scheduledTime,
    status,
    actionAt: now.toISOString(),
    snoozedUntil:
      status === 'snoozed'
        ? new Date(now.getTime() + snoozeMins * 60000).toISOString()
        : undefined,
    confirmedBy: options?.confirmedBy || 'user',
  };

  const idx = logs.findIndex((l) => l.id === id);
  const next = idx >= 0 ? logs.map((l) => (l.id === id ? entry : l)) : [entry, ...logs];
  saveMedicationLogs(next);
  return entry;
}
