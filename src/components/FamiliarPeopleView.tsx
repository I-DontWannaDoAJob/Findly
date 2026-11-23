import React, { useState } from 'react';
import {
  Users,
  Phone,
  Plus,
  Volume2,
  Heart,
  Edit2,
  Trash2,
  X,
  Check,
  Image as ImageIcon,
} from 'lucide-react';
import { FamiliarPerson } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';
import { playWaterDropSound, playSuccessChime } from '../utils/audio';
import { compressImageFile, DEFAULT_ILLUSTRATIONS } from '../services/storage';
import { FEATURE_THEMES } from '../utils/featureThemes';
import { SmartEmptyState } from './SmartEmptyState';

interface FamiliarPeopleViewProps {
  people: FamiliarPerson[];
  onAddPerson: (person: FamiliarPerson) => Promise<void>;
  onEditPerson: (person: FamiliarPerson) => Promise<void>;
  onDeletePerson: (id: string) => Promise<void>;
  isCaregiverMode: boolean;
}

export const FamiliarPeopleView: React.FC<FamiliarPeopleViewProps> = ({
  people,
  onAddPerson,
  onEditPerson,
  onDeletePerson,
  isCaregiverMode,
}) => {
  const [selectedPerson, setSelectedPerson] = useState<FamiliarPerson | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<FamiliarPerson | null>(null);

  const familyTheme = FEATURE_THEMES.family;

  // Form states
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isTrustedContact, setIsTrustedContact] = useState(true);

  const openAddModal = () => {
    setName('');
    setRelationship('');
    setDescription('');
    setPhone('');
    setPhotoUrl(DEFAULT_ILLUSTRATIONS.personRahul);
    setIsTrustedContact(true);
    setEditingPerson(null);
    setIsAddModalOpen(true);
    playWaterDropSound();
  };

  const openEditModal = (p: FamiliarPerson) => {
    setName(p.name);
    setRelationship(p.relationship);
    setDescription(p.description);
    setPhone(p.phone || '');
    setPhotoUrl(p.photoUrl);
    setIsTrustedContact(p.isTrustedContact);
    setEditingPerson(p);
    setIsAddModalOpen(true);
    playWaterDropSound();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      playWaterDropSound();
      const compressed = await compressImageFile(file, 800, 0.85);
      setPhotoUrl(compressed);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !relationship.trim()) return;

    const personToSave: FamiliarPerson = {
      id: editingPerson?.id || `person-${Date.now()}`,
      name: name.trim(),
      relationship: relationship.trim(),
      description: description.trim() || `${name} is your ${relationship.toLowerCase()}.`,
      photoUrl: photoUrl || DEFAULT_ILLUSTRATIONS.personRahul,
      phone: phone.trim() || undefined,
      isTrustedContact,
      enteredBy: isCaregiverMode ? 'caregiver' : 'user',
      createdAt: editingPerson?.createdAt || new Date().toISOString(),
    };

    playSuccessChime();
    if (editingPerson) {
      await onEditPerson(personToSave);
    } else {
      await onAddPerson(personToSave);
    }
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-28 findly-page-enter">
      {/* Soft Teal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold mb-1 shadow-xs ${familyTheme.badgeClass}`}
          >
            <Heart className="w-3.5 h-3.5 text-teal-600 dark:text-teal-300 fill-current" />
            <span>FAMILY SUPPORT NETWORK</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#293B59] dark:text-white tracking-tight">
            People I Know
          </h2>
          <p className="text-sm text-[#647DAB] dark:text-slate-300 font-medium">
            Your loving family, trusted contacts, and friends who care for you
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className={`findly-ripple py-3 px-5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 self-start sm:self-auto cursor-pointer ${familyTheme.buttonClass}`}
        >
          <Plus className="w-5 h-5" />
          <span>Add Familiar Person</span>
        </button>
      </div>

      {/* Animated Family Connecting-Line Visual */}
      {people.length > 0 && (
        <section
          className={`rounded-3xl border p-4 sm:p-5 shadow-sm overflow-hidden ${familyTheme.cardClass}`}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-black text-teal-900 dark:text-teal-200 uppercase tracking-wider">
              Connected Circle ({people.length})
            </span>
            <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
              Tap any portrait to hear &amp; view
            </span>
          </div>

          <div className="relative flex items-center gap-3 overflow-x-auto no-scrollbar py-2 px-1">
            {/* Animated dashed connecting SVG line behind portraits */}
            <svg
              className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-4 w-[calc(100%-2rem)] pointer-events-none"
              preserveAspectRatio="none"
              viewBox="0 0 400 12"
              aria-hidden="true"
            >
              <line
                x1="0"
                y1="6"
                x2="400"
                y2="6"
                stroke="#0D9488"
                strokeOpacity="0.45"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                className="findly-teal-connect"
              />
            </svg>

            {people.map((person) => (
              <button
                key={`circle-${person.id}`}
                type="button"
                onClick={() => {
                  playWaterDropSound();
                  setSelectedPerson(person);
                  speakText(`${person.name}. ${person.description}`);
                }}
                className="relative z-10 flex flex-col items-center gap-1 shrink-0 group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-teal-400 dark:border-teal-500 shadow-md bg-white dark:bg-slate-800 group-hover:scale-105 transition-transform">
                  <img
                    src={person.photoUrl}
                    alt={person.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[11px] font-bold text-[#172439] dark:text-white bg-white/90 dark:bg-slate-800/90 px-2 py-0.5 rounded-full border border-teal-200 dark:border-teal-700/60">
                  {person.name}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Grid of Large Photograph Cards */}
      {people.length === 0 ? (
        <SmartEmptyState
          theme="family"
          title="No family contacts added yet"
          description="Add photos, helpful stories, and phone numbers of loved ones or doctors for comforting one-tap support."
          actionLabel="Add Familiar Person"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {people.map((person, idx) => (
            <div
              key={person.id}
              style={{ animationDelay: `${Math.min(idx * 45, 220)}ms` }}
              onClick={() => {
                playWaterDropSound();
                setSelectedPerson(person);
                speakText(`${person.name}. ${person.description}`);
              }}
              className={`findly-page-enter p-5 rounded-3xl border shadow-md hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between ${familyTheme.cardClass}`}
            >
              <div className="flex items-start gap-4">
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-teal-50 dark:bg-slate-800 border-2 border-teal-300/80 dark:border-teal-600/60 shadow-md shrink-0">
                  <img
                    src={person.photoUrl}
                    alt={person.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg sm:text-xl font-black text-[#293B59] dark:text-white truncate">
                      {person.name}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${familyTheme.badgeClass}`}
                    >
                      {person.relationship}
                    </span>
                  </div>

                  <p className="mt-2 text-xs sm:text-sm text-[#293B59]/85 dark:text-slate-300 leading-relaxed font-normal line-clamp-3">
                    {person.description}
                  </p>
                </div>
              </div>

              {/* Bottom Row: Call Button + Audio Read Out */}
              <div className="mt-4 pt-3.5 border-t border-teal-200/70 dark:border-teal-800/50 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playWaterDropSound();
                      speakText(`${person.name}. ${person.description}`);
                    }}
                    className="p-2 rounded-xl bg-white/85 dark:bg-slate-800 hover:bg-white text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-slate-700 transition flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                    title="Listen to description"
                  >
                    <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-300" />
                    <span className="hidden sm:inline">Listen</span>
                  </button>

                  {isCaregiverMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(person);
                      }}
                      className="p-2 rounded-xl bg-white/85 dark:bg-slate-800 hover:bg-white text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-slate-700 transition cursor-pointer"
                      title="Edit person"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {person.phone ? (
                  <a
                    href={`tel:${person.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className={`findly-ripple py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 ${familyTheme.buttonClass}`}
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call {person.name}</span>
                  </a>
                ) : (
                  <span className="text-[11px] text-teal-700 dark:text-teal-300 italic">
                    Tap card to view
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Person Full Details Modal */}
      {selectedPerson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/45 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl liquid-glass-elevated border border-teal-200/90 dark:border-slate-700 shadow-2xl p-6 sm:p-7 overflow-hidden text-center space-y-4">
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setSelectedPerson(null);
              }}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-teal-50 dark:bg-slate-800 hover:bg-teal-100 text-teal-800 dark:text-slate-200 flex items-center justify-center transition border border-teal-200 dark:border-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-36 h-36 mx-auto rounded-3xl overflow-hidden border-4 border-teal-300 dark:border-teal-600 shadow-xl bg-teal-50 dark:bg-slate-800">
              <img
                src={selectedPerson.photoUrl}
                alt={selectedPerson.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <h3 className="text-2xl sm:text-3xl font-black text-[#293B59] dark:text-white">
                {selectedPerson.name}
              </h3>
              <span
                className={`inline-block px-3 py-1 rounded-full text-sm font-bold mt-1 border shadow-xs ${familyTheme.badgeClass}`}
              >
                {selectedPerson.relationship}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-800/90 border border-teal-200/80 dark:border-slate-700 text-left shadow-inner">
              <p className="text-sm sm:text-base text-[#293B59] dark:text-slate-200 leading-relaxed font-normal">
                {selectedPerson.description}
              </p>
            </div>

            {selectedPerson.phone && (
              <a
                href={`tel:${selectedPerson.phone}`}
                className={`findly-ripple w-full py-4 rounded-2xl text-base font-extrabold flex items-center justify-center gap-2 ${familyTheme.buttonClass}`}
              >
                <Phone className="w-5 h-5" />
                <span>Call {selectedPerson.name} ({selectedPerson.phone})</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => speakText(`${selectedPerson.name}. ${selectedPerson.description}`)}
              className="py-2.5 px-4 rounded-xl bg-white/85 dark:bg-slate-800 hover:bg-white text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-300" />
              <span>Read Aloud with Voice</span>
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Person Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/45 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="relative w-full max-w-lg my-6 rounded-3xl liquid-glass-elevated border border-teal-200/90 dark:border-slate-700 shadow-2xl p-6 sm:p-7 overflow-hidden">
            <div className="flex items-center justify-between pb-3.5 border-b border-teal-200/70 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shadow-md ${familyTheme.buttonClass}`}>
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-[#293B59] dark:text-white">
                  {editingPerson ? 'Edit Familiar Person' : 'Add Familiar Person'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-teal-50 dark:bg-slate-800 hover:bg-teal-100 text-teal-800 dark:text-slate-200 flex items-center justify-center transition border border-teal-200 dark:border-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                  Photograph
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-teal-300 dark:border-teal-600 shadow-md bg-teal-50 dark:bg-slate-800 shrink-0">
                    <img src={photoUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                  <label className="py-2 px-3.5 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white text-[#293B59] dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-teal-200 dark:border-slate-700 cursor-pointer shadow-xs transition">
                    <ImageIcon className="w-4 h-4 text-teal-600 dark:text-teal-300" />
                    <span>Upload Photo</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahul, Neha"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-teal-200 dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-xs font-medium focus:ring-2 focus:ring-teal-400/40 focus:border-teal-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1">Relationship *</label>
                  <input
                    type="text"
                    value={relationship}
                    onChange={(e) => setRelationship(e.target.value)}
                    placeholder="e.g. Grandson, Daughter, Doctor"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-teal-200 dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-xs font-medium focus:ring-2 focus:ring-teal-400/40 focus:border-teal-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1">
                  Contact Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +1 (555) 234-5678"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-teal-200 dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-xs font-medium focus:ring-2 focus:ring-teal-400/40 focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1">
                  Helpful Personal Description *
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="e.g. Rahul is your grandson. He visits on Sundays and loves playing chess with you."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-teal-200 dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-xs leading-relaxed focus:ring-2 focus:ring-teal-400/40 focus:border-teal-500"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="trusted"
                  checked={isTrustedContact}
                  onChange={(e) => setIsTrustedContact(e.target.checked)}
                  className="w-4 h-4 rounded accent-teal-600"
                />
                <label htmlFor="trusted" className="text-xs font-semibold text-[#293B59] dark:text-slate-200 cursor-pointer">
                  Show in &ldquo;Call My Family&rdquo; Quick Help
                </label>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                {editingPerson && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeletePerson(editingPerson.id);
                      setIsAddModalOpen(false);
                    }}
                    className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1 transition border border-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="py-2.5 px-4 rounded-xl border border-[#DCE5F2] dark:border-slate-700 text-[#647DAB] dark:text-slate-300 text-xs font-semibold hover:bg-[#F2F6FC] dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`findly-ripple py-2.5 px-5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${familyTheme.buttonClass}`}
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Person</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
