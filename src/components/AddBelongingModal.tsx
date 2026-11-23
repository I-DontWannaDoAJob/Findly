import React, { useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  MapPin,
  Tag,
  X,
  Check,
  Package,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { Belonging, BelongingCategory, MemoryAICategory } from '../types';
import { CameraCaptureModal } from './CameraCaptureModal';
import { compressImageFile, DEFAULT_ILLUSTRATIONS } from '../services/storage';
import { requestObjectRecognition } from '../services/aiFinder';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';
import confetti from 'canvas-confetti';

interface AddBelongingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (belonging: Belonging) => void;
  existingItem?: Belonging | null;
}

const CATEGORIES: BelongingCategory[] = [
  'Essentials',
  'Tech & Gadgets',
  'Accessories',
  'Work & School',
  'Documents',
  'Personal',
];

function mapAICategoryToBelongingCategory(aiCat: MemoryAICategory): BelongingCategory {
  switch (aiCat) {
    case 'Electronics':
      return 'Tech & Gadgets';
    case 'Documents':
      return 'Documents';
    case 'Accessories':
      return 'Accessories';
    case 'School':
      return 'Work & School';
    case 'Personal':
    case 'Clothing':
    case 'Travel':
      return 'Personal';
    default:
      return 'Essentials';
  }
}

const PRESET_LOCATIONS = [
  'Study table',
  'Bedside nightstand',
  'Jacket inner pocket',
  'Front hall key bowl',
  'Car dashboard',
  'Backpack front pocket',
  'Office desk drawer',
  'Living room sofa',
];

export const AddBelongingModal: React.FC<AddBelongingModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingItem,
}) => {
  const [name, setName] = useState(existingItem?.name || '');
  const [category, setCategory] = useState<BelongingCategory>(existingItem?.category || 'Essentials');
  const [location, setLocation] = useState(existingItem?.lastKnownLocation || '');
  const [description, setDescription] = useState(existingItem?.description || '');
  const [photoUrl, setPhotoUrl] = useState<string>(existingItem?.photoUrl || DEFAULT_ILLUSTRATIONS.keys);
  const [status, setStatus] = useState<'safe' | 'looking'>(existingItem?.status || 'safe');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(existingItem?.tags || ['Daily']);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [aiNote, setAiNote] = useState<{ text: string; isWarning?: boolean } | null>(null);

  if (!isOpen) return null;

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      playWaterDropSound();
      const compressed = await compressImageFile(file);
      setPhotoUrl(compressed);
      setAiNote(null);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to process image');
    }
  };

  const handleIdentifyPhoto = async () => {
    if (isRecognizing) return;
    setErrorMsg('');
    setAiNote(null);
    setIsRecognizing(true);
    playTapSound();
    try {
      const res = await requestObjectRecognition({
        imageDataUrl: photoUrl,
        mode: 'belonging',
      });
      if (!name.trim()) setName(res.objectName);
      if (!description.trim()) setDescription(res.description);
      setCategory(mapAICategoryToBelongingCategory(res.suggestedCategory));
      setTags(Array.from(new Set([...tags, ...res.suggestedTags])));
      setAiNote({
        text: res.isClear
          ? `${res.confidenceNote} Review or adjust any field before saving.`
          : `Unclear photo: ${res.confidenceNote} Please verify or type details manually.`,
        isWarning: !res.isClear,
      });
      playSuccessChime();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not identify this photo automatically. Type details manually.');
    } finally {
      setIsRecognizing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Please enter an item name');
      return;
    }
    if (!location.trim()) {
      setErrorMsg('Please enter or pick a location');
      return;
    }

    const itemToSave: Belonging = {
      id: existingItem?.id || `item-${Date.now()}`,
      name: name.trim(),
      category,
      lastKnownLocation: location.trim(),
      description: description.trim() || 'No additional notes provided.',
      photoUrl,
      status,
      tags: tags.length ? tags : ['Personal'],
      dateAdded: existingItem?.dateAdded || new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };

    playSuccessChime();
    confetti({
      particleCount: 45,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#83CFFF', '#B9B5FF', '#DCE5F2', '#AABBD1'],
    });

    onSave(itemToSave);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/40 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
        <div className="relative w-full max-w-lg my-8 rounded-3xl liquid-glass-elevated border border-white/95 dark:border-slate-700 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#DCE5F2] dark:border-slate-700 bg-white/80 dark:bg-slate-900/90 backdrop-blur-lg">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-md">
                <Package className="w-5 h-5 text-[#83CFFF]" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#293B59] dark:text-white">
                  {existingItem ? 'Edit Belonging' : 'Track New Belonging'}
                </h3>
                <p className="text-xs text-[#647DAB] dark:text-slate-300">
                  Never lose track of your everyday essentials
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F2F6FC] dark:bg-slate-800 hover:bg-[#DCE5F2] text-[#293B59] dark:text-slate-200 flex items-center justify-center transition border border-[#DCE5F2] dark:border-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto no-scrollbar">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs">
                {errorMsg}
              </div>
            )}

            {aiNote && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                  aiNote.isWarning
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                    : 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-700 text-sky-900 dark:text-sky-200'
                }`}
              >
                {aiNote.isWarning ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{aiNote.text}</span>
              </div>
            )}

            {/* Photo Preview & Capture Controls */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-2">
                Item Photo
              </label>
              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-white dark:border-slate-700 shadow-md bg-[#DCE5F2]/40 shrink-0">
                  <img
                    src={photoUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#293B59]/30 to-transparent pointer-events-none" />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      className="px-3 py-2 rounded-xl liquid-glass text-[#293B59] dark:text-white font-bold text-xs flex items-center gap-1.5 hover:bg-[#F2F6FC] transition shadow-xs border border-white dark:border-slate-700 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#647DAB]" />
                      <span>Take Live Photo</span>
                    </button>
                    <label className="px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white text-[#293B59] dark:text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer border border-[#DCE5F2] dark:border-slate-700 shadow-xs">
                      <ImageIcon className="w-3.5 h-3.5 text-[#647DAB]" />
                      <span>Gallery</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleGalleryUpload}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={isRecognizing}
                      onClick={handleIdentifyPhoto}
                      className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isRecognizing ? 'Identifying...' : 'Identify Photo'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-[#647DAB] dark:text-slate-400">
                    Capture a snapshot or let AI pre-fill editable details
                  </p>
                </div>
              </div>
            </div>

            {/* Item Name */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                Item Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="e.g. House Keys, Reading Glasses, Leather Wallet..."
                className="w-full px-4 py-2.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-sm focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] transition shadow-inner"
                required
              />
            </div>

            {/* Category Selector */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] mb-1.5">
                Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setCategory(cat);
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition text-center truncate ${
                      category === cat
                        ? 'bg-[#293B59] text-white shadow-sm ring-1 ring-[#293B59]'
                        : 'bg-white/80 text-[#293B59] hover:bg-[#F2F6FC] border border-[#DCE5F2]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Last Known Location */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] mb-1.5">
                Last Known Location *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#647DAB]">
                  <MapPin className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="e.g. Study table, Jacket pocket, Bedside table..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/90 border border-[#DCE5F2] text-[#293B59] placeholder-[#8999AE] text-sm focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] transition shadow-inner"
                  required
                />
              </div>

              {/* Quick suggestions */}
              <div className="flex flex-wrap gap-1 mt-2">
                {PRESET_LOCATIONS.slice(0, 5).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setLocation(loc);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-[#293B59] text-[11px] font-semibold border border-[#DCE5F2] transition shadow-xs"
                  >
                    +{loc}
                  </button>
                ))}
              </div>
            </div>

            {/* Description / Notes */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] mb-1.5">
                Description &amp; Distinguishing Details
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="e.g. Silver keyring with brass tag; left on the bedside table..."
                className="w-full px-4 py-2 rounded-xl bg-white/90 border border-[#DCE5F2] text-[#293B59] placeholder-[#8999AE] text-xs focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] transition shadow-inner"
              />
            </div>

            {/* Status toggle */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] mb-1.5">
                Current Status
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStatus('safe')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    status === 'safe'
                      ? 'bg-[#293B59] text-white shadow-sm'
                      : 'bg-white/80 text-[#293B59] hover:bg-[#F2F6FC] border border-[#DCE5F2]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 text-[#83CFFF]" />
                  <span>Safe &amp; In Place</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('looking')}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    status === 'looking'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-white/80 text-amber-800 hover:bg-amber-50 border border-amber-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Looking for this!</span>
                </button>
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] mb-1.5">
                Tags
              </label>
              <div className="flex items-center gap-2 mb-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#647DAB]">
                    <Tag className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Add tag (e.g. Work, Bag, Daily)"
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/90 border border-[#DCE5F2] text-[#293B59] placeholder-[#8999AE] text-xs focus:outline-none focus:ring-1 focus:ring-[#83CFFF]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white text-[#293B59] font-bold text-xs border border-[#DCE5F2] transition shadow-xs"
                >
                  Add
                </button>
              </div>

              {/* Tag chips */}
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCE5F2]/60 text-[#293B59] text-xs font-semibold border border-white"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="hover:text-rose-600 ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="pt-3 border-t border-[#DCE5F2] flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#DCE5F2] text-[#647DAB] font-bold text-xs hover:bg-[#F2F6FC] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl liquid-glass-chrome text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg active:scale-95 transition"
              >
                <Check className="w-4 h-4 text-[#83CFFF]" />
                <span>{existingItem ? 'Save Changes' : 'Track Belonging'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Live Camera Modal */}
      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(img) => setPhotoUrl(img)}
        title="Capture Belonging Photo"
      />
    </>
  );
};
