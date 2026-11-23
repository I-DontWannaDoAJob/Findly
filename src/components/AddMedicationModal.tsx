import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Lock,
  Pill,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  MedicationFrequencyMode,
  MedicationSchedule,
  WeekdayKey,
} from '../types';
import {
  ALL_WEEKDAYS,
  formatTime12h,
  getLocalDateString,
} from '../services/medicationStorage';
import { playSuccessChime, playTapSound } from '../utils/audio';

interface AddMedicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (schedule: MedicationSchedule) => void;
  existingSchedule?: MedicationSchedule | null;
  defaultRole?: 'user' | 'caregiver';
  defaultAuthorName?: string;
}

const PRESET_TIMES = [
  { value: '08:00', label: '8:00 AM' },
  { value: '14:00', label: '2:00 PM' },
  { value: '20:00', label: '8:00 PM' },
];

export const AddMedicationModal: React.FC<AddMedicationModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingSchedule,
  defaultRole = 'user',
  defaultAuthorName,
}) => {
  const [name, setName] = useState('');
  const [instructions, setInstructions] = useState('');
  const [times, setTimes] = useState<string[]>(['08:00']);
  const [customTime, setCustomTime] = useState('09:00');
  const [frequencyMode, setFrequencyMode] =
    useState<MedicationFrequencyMode>('every_day');
  const [daysOfWeek, setDaysOfWeek] = useState<WeekdayKey[]>([
    'mon',
    'tue',
    'wed',
    'thu',
    'fri',
  ]);
  const [startDate, setStartDate] = useState(getLocalDateString());
  const [endDate, setEndDate] = useState('');
  const [role, setRole] = useState<'user' | 'caregiver'>(defaultRole);
  const [authorName, setAuthorName] = useState(
    defaultAuthorName || (defaultRole === 'caregiver' ? 'Authorised Caregiver' : 'Dhairya')
  );
  const [lockedByCaregiver, setLockedByCaregiver] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (existingSchedule) {
      setName(existingSchedule.name);
      setInstructions(existingSchedule.instructions || '');
      setTimes(
        existingSchedule.times.length > 0 ? existingSchedule.times : ['08:00']
      );
      setFrequencyMode(existingSchedule.frequencyMode);
      setDaysOfWeek(
        existingSchedule.daysOfWeek.length > 0
          ? existingSchedule.daysOfWeek
          : ['mon', 'tue', 'wed', 'thu', 'fri']
      );
      setStartDate(existingSchedule.startDate || getLocalDateString());
      setEndDate(existingSchedule.endDate || '');
      setRole(defaultRole);
      setAuthorName(
        defaultAuthorName ||
          (defaultRole === 'caregiver'
            ? existingSchedule.updatedByRole === 'caregiver'
              ? existingSchedule.updatedByName
              : 'Authorised Caregiver'
            : 'Dhairya')
      );
      setLockedByCaregiver(Boolean(existingSchedule.lockedByCaregiver));
    } else {
      setName('');
      setInstructions('');
      setTimes(['08:00']);
      setCustomTime('09:00');
      setFrequencyMode('every_day');
      setDaysOfWeek(['mon', 'tue', 'wed', 'thu', 'fri']);
      setStartDate(getLocalDateString());
      setEndDate('');
      setRole(defaultRole);
      setAuthorName(
        defaultAuthorName ||
          (defaultRole === 'caregiver' ? 'Authorised Caregiver' : 'Dhairya')
      );
      setLockedByCaregiver(defaultRole === 'caregiver');
    }
  }, [isOpen, existingSchedule, defaultRole, defaultAuthorName]);

  if (!isOpen) return null;

  const handleTogglePresetTime = (hhmm: string) => {
    playTapSound();
    setTimes((prev) => {
      if (prev.includes(hhmm)) {
        return prev.length > 1 ? prev.filter((t) => t !== hhmm) : prev;
      }
      return [...prev, hhmm].sort();
    });
  };

  const handleAddCustomTime = () => {
    if (!customTime) return;
    playTapSound();
    setTimes((prev) => (prev.includes(customTime) ? prev : [...prev, customTime].sort()));
  };

  const handleRemoveTime = (hhmm: string) => {
    playTapSound();
    setTimes((prev) => (prev.length > 1 ? prev.filter((t) => t !== hhmm) : prev));
  };

  const handleToggleDay = (day: WeekdayKey) => {
    playTapSound();
    setDaysOfWeek((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    playSuccessChime();
    const now = new Date().toISOString();
    const effectiveAuthor =
      authorName.trim() ||
      (role === 'caregiver' ? 'Authorised Caregiver' : 'Dhairya');

    const schedule: MedicationSchedule = {
      id: existingSchedule?.id || `med-${Date.now()}`,
      name: name.trim(),
      instructions: instructions.trim() || undefined,
      times: times.length > 0 ? [...times].sort() : ['08:00'],
      frequencyMode,
      daysOfWeek:
        frequencyMode === 'every_day'
          ? ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
          : daysOfWeek,
      startDate: startDate || getLocalDateString(),
      endDate: endDate || undefined,
      paused: existingSchedule ? existingSchedule.paused : false,
      lockedByCaregiver: role === 'caregiver' ? lockedByCaregiver : false,
      createdByRole: existingSchedule ? existingSchedule.createdByRole : role,
      createdByName: existingSchedule
        ? existingSchedule.createdByName
        : effectiveAuthor,
      updatedByRole: role,
      updatedByName: effectiveAuthor,
      createdAt: existingSchedule?.createdAt || now,
      updatedAt: now,
    };

    onSave(schedule);
  };

  const daysSummary =
    frequencyMode === 'every_day'
      ? 'Every day'
      : ALL_WEEKDAYS.filter((d) => daysOfWeek.includes(d.key))
          .map((d) => d.short)
          .join(', ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/45 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-xl my-6 rounded-3xl liquid-glass-elevated border-2 border-white/95 p-5 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#DCE5F2]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-md">
              <Pill className="w-5 h-5 text-[#83CFFF]" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#172439]">
                {existingSchedule ? 'Edit Medication Reminder' : 'Add Medication'}
              </h2>
              <p className="text-xs text-[#475D7D] font-medium">
                Schedule calm, reliable Android &amp; Findly medication alerts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center border border-[#DCE5F2] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* A. Medication Name */}
          <div className="space-y-1.5">
            <label className="block text-sm font-black text-[#172439]">
              Medication Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter medication name (e.g., Vitamin D3 or Evening Tablet)"
              className="w-full px-4 py-3.5 rounded-2xl bg-white border-2 border-[#DCE5F2] focus:border-[#83CFFF] outline-none text-base font-semibold text-[#172439] shadow-inner"
            />
          </div>

          {/* B. Optional Instructions */}
          <div className="space-y-1.5">
            <label className="block text-sm font-black text-[#172439]">
              Reminder Instructions <span className="font-medium text-[#647DAB]">(Optional)</span>
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Optional notes, e.g. Take with a full glass of water after breakfast"
              className="w-full px-4 py-3 rounded-2xl bg-white border-2 border-[#DCE5F2] focus:border-[#83CFFF] outline-none text-sm text-[#172439] shadow-inner"
            />
          </div>

          {/* C. Reminder Times (Multiple per day) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-black text-[#172439] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#647DAB]" />
                <span>Reminder Times</span>
              </label>
              <span className="text-xs font-bold text-[#647DAB] tabular-nums">
                {times.length} time{times.length > 1 ? 's' : ''} per day
              </span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2">
              {PRESET_TIMES.map((p) => {
                const active = times.includes(p.value);
                return (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => handleTogglePresetTime(p.value)}
                    className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs font-extrabold border transition cursor-pointer ${
                      active
                        ? 'liquid-glass-chrome text-white border-white shadow-md'
                        : 'bg-white text-[#293B59] border-[#DCE5F2] hover:bg-[#F2F6FC]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Add Custom Time */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-2xl bg-white border-2 border-[#DCE5F2] text-sm font-bold text-[#172439]"
              />
              <button
                type="button"
                onClick={handleAddCustomTime}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#293B59] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 text-[#83CFFF]" />
                <span>Add Time</span>
              </button>
            </div>

            {/* Selected Times List */}
            <div className="flex flex-wrap gap-2 pt-1">
              {times.map((t) => (
                <div
                  key={t}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#F2F6FC] border border-[#DCE5F2] text-xs font-black text-[#172439] tabular-nums"
                >
                  <span>{formatTime12h(t)}</span>
                  {times.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTime(t)}
                      className="p-1 rounded-lg hover:bg-white text-[#647DAB] hover:text-[#172439] cursor-pointer"
                      aria-label={`Remove ${formatTime12h(t)}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* D. Days of the Week */}
          <div className="space-y-2.5">
            <label className="block text-sm font-black text-[#172439]">
              Days of the Week
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setFrequencyMode('every_day');
                }}
                className={`min-h-[44px] px-3.5 py-2.5 rounded-2xl text-xs font-extrabold border transition cursor-pointer ${
                  frequencyMode === 'every_day'
                    ? 'bg-[#293B59] text-white border-[#293B59] shadow-sm'
                    : 'bg-white text-[#293B59] border-[#DCE5F2]'
                }`}
              >
                Every day
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setFrequencyMode('selected_days');
                }}
                className={`min-h-[44px] px-3.5 py-2.5 rounded-2xl text-xs font-extrabold border transition cursor-pointer ${
                  frequencyMode === 'selected_days'
                    ? 'bg-[#293B59] text-white border-[#293B59] shadow-sm'
                    : 'bg-white text-[#293B59] border-[#DCE5F2]'
                }`}
              >
                Selected days only
              </button>
            </div>

            {frequencyMode === 'selected_days' && (
              <div className="grid grid-cols-7 gap-1.5 pt-1">
                {ALL_WEEKDAYS.map((day) => {
                  const active = daysOfWeek.includes(day.key);
                  return (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => handleToggleDay(day.key)}
                      title={day.label}
                      className={`min-h-[44px] rounded-2xl text-xs font-black border transition cursor-pointer ${
                        active
                          ? 'liquid-glass-chrome text-white border-white shadow-sm'
                          : 'bg-white text-[#293B59] border-[#DCE5F2] hover:bg-[#F2F6FC]'
                      }`}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* E. Start Date & Optional End Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-black text-[#172439] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#647DAB]" />
                <span>Start Date</span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-white border-2 border-[#DCE5F2] text-sm font-semibold text-[#172439]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-black text-[#172439] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#647DAB]" />
                <span>End Date (Optional)</span>
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-white border-2 border-[#DCE5F2] text-sm font-semibold text-[#172439]"
              />
            </div>
          </div>

          {/* F. Author / Caregiver Attribution & Safeguard */}
          <div className="p-4 rounded-2xl bg-white/85 border border-[#DCE5F2] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-[#172439] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#647DAB]" />
                <span>Configured By</span>
              </span>
              <span className="text-xs font-semibold text-[#475D7D]">
                {times.length}x daily · {daysSummary}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setRole('user');
                    setAuthorName('Dhairya');
                    setLockedByCaregiver(false);
                  }}
                  className={`flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    role === 'user'
                      ? 'bg-[#293B59] text-white border-[#293B59]'
                      : 'bg-[#F2F6FC] text-[#293B59] border-[#DCE5F2]'
                  }`}
                >
                  Myself
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setRole('caregiver');
                    if (authorName === 'Dhairya' || !authorName) {
                      setAuthorName('Authorised Caregiver');
                    }
                  }}
                  className={`flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    role === 'caregiver'
                      ? 'bg-[#293B59] text-white border-[#293B59]'
                      : 'bg-[#F2F6FC] text-[#293B59] border-[#DCE5F2]'
                  }`}
                >
                  Caregiver
                </button>
              </div>

              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name (optional)"
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#DCE5F2] text-xs font-semibold text-[#172439]"
              />
            </div>

            {role === 'caregiver' && (
              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockedByCaregiver}
                  onChange={(e) => setLockedByCaregiver(e.target.checked)}
                  className="w-4 h-4 accent-[#293B59]"
                />
                <span className="text-xs font-bold text-[#293B59] flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-[#647DAB]" />
                  <span>Protect schedule with Caregiver PIN for edits/deletion</span>
                </span>
              </label>
            )}
          </div>

          {/* G. Save Reminder Button */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-white text-[#293B59] text-sm font-bold border border-[#DCE5F2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="findly-ripple flex-1 sm:flex-none min-h-[48px] px-7 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-sm font-black shadow-[0_10px_24px_-4px_rgba(16,185,129,0.45)] cursor-pointer water-shimmer"
            >
              {existingSchedule ? 'Update Medication Reminder' : 'Save Reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
