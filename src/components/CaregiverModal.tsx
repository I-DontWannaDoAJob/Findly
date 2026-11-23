import React, { useState } from 'react';
import { 
  X, 
  Lock, 
  Unlock, 
  Users, 
  Clock, 
  MapPin, 
  MessageSquare, 
  Plus, 
  Trash2, 
  Check, 
  AlertCircle,
  Sparkles,
  Pill,
  Edit3,
  Pause,
  Play
} from 'lucide-react';
import { FamiliarPerson, DailyReminder, FamiliarPlace, FamilyMessage, MedicationSchedule } from '../types';
import {
  ALL_WEEKDAYS,
  deleteMedicationSchedule,
  formatTime12h,
  getMedicationSchedules,
  saveMedicationSchedule,
  togglePauseMedicationSchedule,
} from '../services/medicationStorage';
import {
  cancelNativeAlarmsForSchedule,
  syncScheduleToAndroid,
} from '../services/medicationNotifications';
import { AddMedicationModal } from './AddMedicationModal';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';

interface CaregiverModalProps {
  onClose: () => void;
  people: FamiliarPerson[];
  reminders: DailyReminder[];
  places: FamiliarPlace[];
  messages: FamilyMessage[];
  onAddPerson: (person: Omit<FamiliarPerson, 'id' | 'createdAt'>) => void;
  onAddReminder: (reminder: Omit<DailyReminder, 'id' | 'createdAt'>) => void;
  onAddMessage: (msg: Omit<FamilyMessage, 'id' | 'timestamp'>) => void;
  onAddPlace: (place: Omit<FamiliarPlace, 'id' | 'createdAt'>) => void;
  onDeletePerson: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onDeleteMessage: (id: string) => void;
  onMedicationDataChanged?: () => void;
}

export const CaregiverModal: React.FC<CaregiverModalProps> = ({
  onClose,
  people,
  reminders,
  places,
  messages,
  onAddPerson,
  onAddReminder,
  onAddMessage,
  onAddPlace,
  onDeletePerson,
  onDeleteReminder,
  onDeleteMessage,
  onMedicationDataChanged
}) => {
  const [pin, setPin] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [activeTab, setActiveTab] = useState<'medications' | 'reminders' | 'messages' | 'contacts' | 'overview'>('overview');
  const [medSchedules, setMedSchedules] = useState<MedicationSchedule[]>(() => getMedicationSchedules());
  const [isMedModalOpen, setIsMedModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<MedicationSchedule | null>(null);

  // New item states
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [newReminderTime, setNewReminderTime] = useState('12:00');
  const [newReminderCategory, setNewReminderCategory] = useState<'meal' | 'water' | 'medication' | 'appointment' | 'activity'>('medication');
  const [newReminderNotes, setNewReminderNotes] = useState('');

  const [newMessageSender, setNewMessageSender] = useState('');
  const [newMessageRelation, setNewMessageRelation] = useState('');
  const [newMessageText, setNewMessageText] = useState('');

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === '1234' || pin === '0000') {
      playSuccessChime();
      setIsAuthenticated(true);
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminderTitle.trim()) return;
    playSuccessChime();
    onAddReminder({
      title: newReminderTitle.trim(),
      time: newReminderTime,
      category: newReminderCategory,
      completed: false,
      repeat: 'daily',
      notes: newReminderNotes.trim(),
      enteredBy: 'caregiver'
    });
    setNewReminderTitle('');
    setNewReminderNotes('');
  };

  const handleCreateMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !newMessageSender.trim()) return;
    playSuccessChime();
    onAddMessage({
      senderName: newMessageSender.trim(),
      senderRelationship: newMessageRelation.trim() || 'Family',
      senderPhotoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
      message: newMessageText.trim(),
      isHearted: false
    });
    setNewMessageText('');
    setNewMessageSender('');
    setNewMessageRelation('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#293B59]/40 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-gradient-to-b from-[#FAFCFF] via-white to-[#F2F6FC] rounded-3xl p-6 md:p-8 shadow-2xl border-2 border-white/95 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#DCE5F2]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-md">
              {isAuthenticated ? <Unlock className="w-5 h-5 text-[#83CFFF]" /> : <Lock className="w-5 h-5 text-[#83CFFF]" />}
            </div>
            <div>
              <h2 className="text-xl font-black text-[#293B59]">Caregiver &amp; Family Portal</h2>
              <p className="text-xs text-[#647DAB] font-medium">Manage reminders, leave family notes, and configure trusted contacts.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-2xl bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PIN Screen */}
        {!isAuthenticated ? (
          <form onSubmit={handlePinSubmit} className="mt-8 text-center max-w-sm mx-auto space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/30 text-[#293B59] flex items-center justify-center mx-auto mb-2 border border-white shadow-inner">
              <Lock className="w-8 h-8 text-[#293B59]" />
            </div>
            <h3 className="font-extrabold text-lg text-[#293B59]">Enter Caregiver PIN</h3>
            <p className="text-xs text-[#647DAB] leading-relaxed">
              To keep settings safe and distraction-free for your loved one, enter the caregiver PIN (Default: <strong className="text-[#293B59]">1234</strong>).
            </p>

            <input
              type="password"
              maxLength={6}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setPinError(false);
              }}
              placeholder="1234"
              className="text-center text-2xl tracking-widest font-black py-3 px-4 w-40 mx-auto rounded-2xl border-2 border-[#DCE5F2] bg-white text-[#293B59] focus:border-[#83CFFF] focus:ring-2 focus:ring-[#83CFFF]/30 outline-none shadow-inner"
              autoFocus
            />

            {pinError && (
              <p className="text-xs text-rose-600 font-bold flex items-center justify-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Incorrect PIN. Try 1234.</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl liquid-glass-chrome text-white font-bold text-sm shadow-md transition-all active:scale-95 water-shimmer"
            >
              Unlock Caregiver Portal
            </button>
          </form>
        ) : (
          /* Authenticated Caregiver Dashboard */
          <div className="mt-5 space-y-5">
            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-[#DCE5F2] pb-2 overflow-x-auto no-scrollbar">
              <button
                onClick={() => {
                  playTapSound();
                  setActiveTab('overview');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'overview' ? 'bg-[#293B59] text-white shadow-xs' : 'bg-white/80 text-[#293B59] hover:bg-[#F2F6FC] border border-[#DCE5F2]'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => {
                  playTapSound();
                  setActiveTab('medications');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap ${
                  activeTab === 'medications' ? 'bg-[#293B59] text-white shadow-xs' : 'bg-white/80 text-[#293B59] hover:bg-[#F2F6FC] border border-[#DCE5F2]'
                }`}
              >
                <Pill className="w-3.5 h-3.5" />
                <span>Medications ({medSchedules.length})</span>
              </button>
              <button
                onClick={() => {
                  playTapSound();
                  setActiveTab('reminders');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  activeTab === 'reminders' ? 'bg-[#293B59] text-white shadow-xs' : 'bg-white/80 text-[#293B59] hover:bg-[#F2F6FC] border border-[#DCE5F2]'
                }`}
              >
                Reminders ({reminders.length})
              </button>
              <button
                onClick={() => {
                  playTapSound();
                  setActiveTab('messages');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'messages' ? 'bg-[#293B59] text-white shadow-xs' : 'bg-white/80 text-[#293B59] hover:bg-[#F2F6FC] border border-[#DCE5F2]'
                }`}
              >
                Family Notes ({messages.length})
              </button>
              <button
                onClick={() => {
                  playTapSound();
                  setActiveTab('contacts');
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'contacts' ? 'bg-[#293B59] text-white shadow-xs' : 'bg-white/80 text-[#293B59] hover:bg-[#F2F6FC] border border-[#DCE5F2]'
                }`}
              >
                Trusted People ({people.length})
              </button>
            </div>

            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#F2F6FC] border border-[#DCE5F2] text-xs text-[#293B59] font-medium leading-relaxed">
                  <strong className="text-[#293B59] font-black">Caregiver Safeguard Mode Active:</strong> You can schedule daily routine prompts, post loving reassurance notes that appear on the main dashboard, and ensure your loved one can reach you with one tap.
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                  <div className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] shadow-sm">
                    <p className="text-2xl font-black text-[#293B59]">{reminders.length}</p>
                    <p className="text-xs text-[#647DAB] font-bold mt-1">Reminders</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] shadow-sm">
                    <p className="text-2xl font-black text-[#293B59]">{messages.length}</p>
                    <p className="text-xs text-[#647DAB] font-bold mt-1">Family Notes</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] shadow-sm">
                    <p className="text-2xl font-black text-[#293B59]">{people.filter(p => p.isTrustedContact).length}</p>
                    <p className="text-xs text-[#647DAB] font-bold mt-1">Call Contacts</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] shadow-sm">
                    <p className="text-2xl font-black text-[#293B59]">{places.length}</p>
                    <p className="text-xs text-[#647DAB] font-bold mt-1">Familiar Rooms</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl liquid-glass-chrome text-white flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h4 className="font-extrabold text-sm">Caregiver Actions</h4>
                    <p className="text-xs text-[#DCE5F2]">Configure protected medication schedules or post a loving note.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        playTapSound();
                        setActiveTab('medications');
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-white text-[#293B59] text-xs font-bold hover:bg-[#F2F6FC] transition-colors shadow-xs"
                    >
                      Medications
                    </button>
                    <button
                      onClick={() => {
                        playTapSound();
                        setActiveTab('messages');
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-white/20 text-white text-xs font-bold border border-white/40 transition-colors shadow-xs"
                    >
                      Post Message
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: AUTHORISED MEDICATION SCHEDULES */}
            {activeTab === 'medications' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-black text-sm text-[#293B59]">
                      Caregiver Medication Schedules
                    </h4>
                    <p className="text-xs text-[#647DAB]">
                      Create, edit, pause, or lock medication alerts on behalf of your loved one.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setEditingMed(null);
                      setIsMedModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl liquid-glass-chrome text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4 text-[#83CFFF]" />
                    <span>Add Medication</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {medSchedules.map((m) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-2xl bg-white border border-[#DCE5F2] flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-black text-sm text-[#172439] flex items-center gap-1.5">
                          <span>{m.name}</span>
                          {m.lockedByCaregiver && <Lock className="w-3.5 h-3.5 text-[#647DAB]" />}
                        </div>
                        <div className="text-[#475D7D] font-bold tabular-nums">
                          {m.times.map(formatTime12h).join(' · ')} —{' '}
                          {m.frequencyMode === 'every_day'
                            ? 'Every day'
                            : ALL_WEEKDAYS.filter((d) => m.daysOfWeek.includes(d.key))
                                .map((d) => d.short)
                                .join(', ')}
                        </div>
                        {m.instructions && (
                          <p className="text-[#647DAB]">{m.instructions}</p>
                        )}
                        <p className="text-[11px] text-[#8999AE]">
                          Starts {m.startDate}
                          {m.endDate ? ` · Ends ${m.endDate}` : ''} · Updated by {m.updatedByName}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = togglePauseMedicationSchedule(
                              m.id,
                              !m.paused,
                              'caregiver',
                              'Authorised Caregiver'
                            );
                            if (updated) syncScheduleToAndroid(updated);
                            setMedSchedules(getMedicationSchedules());
                            onMedicationDataChanged?.();
                          }}
                          className="p-2 rounded-xl bg-[#F2F6FC] text-[#293B59] border border-[#DCE5F2] cursor-pointer"
                          title={m.paused ? 'Resume' : 'Pause'}
                        >
                          {m.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMed(m);
                            setIsMedModalOpen(true);
                          }}
                          className="p-2 rounded-xl bg-[#F2F6FC] text-[#293B59] border border-[#DCE5F2] cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            cancelNativeAlarmsForSchedule(m.id);
                            setMedSchedules(deleteMedicationSchedule(m.id));
                            onMedicationDataChanged?.();
                          }}
                          className="p-2 rounded-xl bg-[#F2F6FC] text-[#293B59] border border-[#DCE5F2] cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: REMINDERS */}
            {activeTab === 'reminders' && (
              <div className="space-y-4">
                <form onSubmit={handleCreateReminder} className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] space-y-3">
                  <h4 className="font-bold text-sm text-[#293B59]">Add Daily Routine Reminder</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={newReminderTitle}
                      onChange={(e) => setNewReminderTitle(e.target.value)}
                      placeholder="e.g. Afternoon Medication / Tea"
                      className="px-3.5 py-2.5 rounded-xl border border-[#DCE5F2] text-sm text-[#293B59] placeholder-[#8999AE] outline-none focus:ring-2 focus:ring-[#83CFFF]/40"
                    />
                    <div className="flex gap-2">
                      <input
                        type="time"
                        value={newReminderTime}
                        onChange={(e) => setNewReminderTime(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-[#DCE5F2] text-sm text-[#293B59] outline-none"
                      />
                      <select
                        value={newReminderCategory}
                        onChange={(e) => setNewReminderCategory(e.target.value as any)}
                        className="flex-1 px-3 py-2 rounded-xl border border-[#DCE5F2] text-xs text-[#293B59] outline-none bg-white font-semibold"
                      >
                        <option value="medication">Medication</option>
                        <option value="meal">Meal</option>
                        <option value="water">Drink Water</option>
                        <option value="appointment">Appointment</option>
                        <option value="activity">Activity / Rest</option>
                      </select>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={newReminderNotes}
                    onChange={(e) => setNewReminderNotes(e.target.value)}
                    placeholder="Helpful notes (e.g. Take with a glass of water after lunch)"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5F2] text-xs text-[#293B59] placeholder-[#8999AE] outline-none focus:ring-2 focus:ring-[#83CFFF]/40"
                  />

                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl liquid-glass-chrome text-white font-bold text-xs shadow-sm transition-all"
                  >
                    Save Reminder
                  </button>
                </form>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {reminders.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-white border border-[#DCE5F2] flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-[#293B59] text-sm">{r.title}</span>
                        <span className="ml-2 text-[#647DAB] font-semibold">{r.time}</span>
                        {r.notes && <p className="text-[#8999AE] text-[11px] mt-0.5">{r.notes}</p>}
                      </div>
                      <button
                        onClick={() => {
                          playTapSound();
                          onDeleteReminder(r.id);
                        }}
                        className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: MESSAGES */}
            {activeTab === 'messages' && (
              <div className="space-y-4">
                <form onSubmit={handleCreateMessage} className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] space-y-3">
                  <h4 className="font-bold text-sm text-[#293B59]">Send a Note to Loved One</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={newMessageSender}
                      onChange={(e) => setNewMessageSender(e.target.value)}
                      placeholder="Your Name (e.g., Sarah)"
                      className="px-3.5 py-2 rounded-xl border border-[#DCE5F2] text-xs text-[#293B59] placeholder-[#8999AE] outline-none focus:ring-2 focus:ring-[#83CFFF]/40"
                    />
                    <input
                      type="text"
                      value={newMessageRelation}
                      onChange={(e) => setNewMessageRelation(e.target.value)}
                      placeholder="Relationship (e.g., Daughter)"
                      className="px-3.5 py-2 rounded-xl border border-[#DCE5F2] text-xs text-[#293B59] placeholder-[#8999AE] outline-none focus:ring-2 focus:ring-[#83CFFF]/40"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    placeholder="Write a sweet, calming note... (e.g. Good morning Dad! We love you and will see you for Sunday tea!)"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DCE5F2] text-xs text-[#293B59] placeholder-[#8999AE] outline-none focus:ring-2 focus:ring-[#83CFFF]/40"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl liquid-glass-chrome text-white font-bold text-xs shadow-sm transition-all"
                  >
                    Post Loving Note
                  </button>
                </form>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {messages.map((m) => (
                    <div key={m.id} className="p-3 rounded-xl bg-white border border-[#DCE5F2] flex items-start justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#293B59]">{m.senderName}</span>
                          <span className="text-[10px] text-[#293B59] bg-[#DCE5F2]/60 px-2 py-0.5 rounded-full font-semibold">{m.senderRelationship}</span>
                        </div>
                        <p className="text-[#293B59]/90 mt-1 italic">"{m.message}"</p>
                      </div>
                      <button
                        onClick={() => {
                          playTapSound();
                          onDeleteMessage(m.id);
                        }}
                        className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: CONTACTS */}
            {activeTab === 'contacts' && (
              <div className="space-y-3">
                <p className="text-xs text-[#647DAB] font-medium leading-relaxed">
                  People configured here will appear in the <strong className="text-[#293B59]">"CALL MY FAMILY"</strong> quick dial sheet and the <strong className="text-[#293B59]">"People I Know"</strong> gallery.
                </p>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {people.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-white border border-[#DCE5F2] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <img src={p.photoUrl} alt={p.name} className="w-10 h-10 rounded-2xl object-cover border border-white shadow-xs" />
                        <div>
                          <p className="font-bold text-[#293B59]">{p.name} ({p.relationship})</p>
                          <p className="text-[#647DAB] text-[11px]">{p.phone || 'No phone set'}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          playTapSound();
                          onDeletePerson(p.id);
                        }}
                        className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <AddMedicationModal
        isOpen={isMedModalOpen}
        onClose={() => {
          setIsMedModalOpen(false);
          setEditingMed(null);
        }}
        onSave={(sched) => {
          const next = saveMedicationSchedule(sched);
          syncScheduleToAndroid(sched);
          setMedSchedules(next);
          setIsMedModalOpen(false);
          setEditingMed(null);
          onMedicationDataChanged?.();
        }}
        existingSchedule={editingMed}
        defaultRole="caregiver"
        defaultAuthorName="Authorised Caregiver"
      />
    </div>
  );
};
