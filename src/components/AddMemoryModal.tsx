import React, { useState, useEffect } from 'react';
import {
  Camera,
  Image as ImageIcon,
  MapPin,
  Calendar,
  Heart,
  Tag,
  X,
  Check,
  BookOpen,
  Sparkles,
  Wand2,
  AlertTriangle,
  Star,
} from 'lucide-react';
import { Memory, MemoryMood } from '../types';
import { CameraCaptureModal } from './CameraCaptureModal';
import { compressImageFile, DEFAULT_ILLUSTRATIONS } from '../services/storage';
import {
  requestAutoOrganize,
  requestObjectRecognition,
} from '../services/aiFinder';
import {
  getAllMemoryCategories,
  inferLocalCategoryAndTags,
} from '../services/aiAutomationService';
import { playWaterDropSound, playSuccessChime, playTapSound } from '../utils/audio';
import confetti from 'canvas-confetti';

interface AddMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (memory: Memory) => void;
  existingMemory?: Memory | null;
}

const MOODS: { mood: MemoryMood; label: string; emoji: string }[] = [
  { mood: 'Joyful', label: 'Joyful', emoji: '✨' },
  { mood: 'Peaceful', label: 'Peaceful', emoji: '🌿' },
  { mood: 'Inspiring', label: 'Inspiring', emoji: '💡' },
  { mood: 'Nostalgic', label: 'Nostalgic', emoji: '🎞️' },
  { mood: 'Cozy', label: 'Cozy', emoji: '☕' },
  { mood: 'Excited', label: 'Excited', emoji: '🚀' },
];

export const AddMemoryModal: React.FC<AddMemoryModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingMemory,
}) => {
  const [title, setTitle] = useState(existingMemory?.title || '');
  const [description, setDescription] = useState(existingMemory?.description || '');
  const [date, setDate] = useState(
    existingMemory?.date || new Date().toISOString().split('T')[0]
  );
  const [locationName, setLocationName] = useState(
    existingMemory?.lastKnownLocation || existingMemory?.locationName || ''
  );
  const [category, setCategory] = useState<string>(existingMemory?.category || 'Personal');
  const [mood, setMood] = useState<MemoryMood>(existingMemory?.mood || 'Peaceful');
  const [photoUrl, setPhotoUrl] = useState<string>(
    existingMemory?.photoUrl || DEFAULT_ILLUSTRATIONS.memorySunset
  );
  const [isFavorite, setIsFavorite] = useState(existingMemory?.isFavorite || false);
  const [important, setImportant] = useState(existingMemory?.important || false);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(existingMemory?.tags || ['Memory']);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false);
  const [isAutoOrganizing, setIsAutoOrganizing] = useState(false);
  const [aiNote, setAiNote] = useState<{ text: string; isWarning?: boolean } | null>(null);

  const availableCategories = getAllMemoryCategories();

  useEffect(() => {
    if (isOpen) {
      setTitle(existingMemory?.title || '');
      setDescription(existingMemory?.description || '');
      setDate(existingMemory?.date || new Date().toISOString().split('T')[0]);
      setLocationName(existingMemory?.lastKnownLocation || existingMemory?.locationName || '');
      setCategory(existingMemory?.category || 'Personal');
      setMood(existingMemory?.mood || 'Peaceful');
      setPhotoUrl(existingMemory?.photoUrl || DEFAULT_ILLUSTRATIONS.memorySunset);
      setIsFavorite(existingMemory?.isFavorite || false);
      setImportant(existingMemory?.important || false);
      setTags(existingMemory?.tags || ['Memory']);
      setTagInput('');
      setErrorMsg('');
      setAiNote(null);
      setIsAnalyzingPhoto(false);
      setIsAutoOrganizing(false);
    }
  }, [isOpen, existingMemory]);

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
    if (isAnalyzingPhoto) return;
    setErrorMsg('');
    setAiNote(null);
    setIsAnalyzingPhoto(true);
    playTapSound();
    try {
      const res = await requestObjectRecognition({
        imageDataUrl: photoUrl,
        mode: 'memory',
      });
      if (!title.trim()) setTitle(res.objectName);
      if (!description.trim()) setDescription(res.description);
      setCategory(res.suggestedCategory);
      setTags(Array.from(new Set([...tags.filter((t) => t !== 'Memory'), ...res.suggestedTags])));
      setAiNote({
        text: res.isClear
          ? `${res.confidenceNote} Review or edit any field before saving.`
          : `Unclear photo: ${res.confidenceNote} Please verify or type the name manually.`,
        isWarning: !res.isClear,
      });
      playSuccessChime();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not identify this photo automatically. You can type details manually.');
    } finally {
      setIsAnalyzingPhoto(false);
    }
  };

  const handleAutoOrganize = async () => {
    if (isAutoOrganizing) return;
    if (!title.trim() && !description.trim()) {
      setErrorMsg('Enter a short title or description first so Findly can organise it.');
      return;
    }
    setErrorMsg('');
    setIsAutoOrganizing(true);
    playTapSound();
    try {
      const res = await requestAutoOrganize({
        title,
        description,
        existingTags: tags,
      });
      setCategory(res.suggestedCategory);
      setTags(Array.from(new Set([...tags, ...res.suggestedTags])));
      setAiNote({ text: `${res.reason} You can edit the category or tags anytime.` });
    } catch {
      const fallback = inferLocalCategoryAndTags(title, description);
      setCategory(fallback.category);
      setTags(Array.from(new Set([...tags, ...fallback.tags])));
      setAiNote({
        text: `Applied local organisation (${fallback.category}). Connect AI backend for deeper tag suggestions.`,
      });
    } finally {
      setIsAutoOrganizing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please give your memory a title');
      return;
    }

    const trimmedLocation = locationName.trim() || undefined;
    const prevHistory = Array.isArray(existingMemory?.locationHistory)
      ? [...existingMemory.locationHistory]
      : [];
    if (
      trimmedLocation &&
      (!prevHistory.length ||
        prevHistory[0].location.toLowerCase() !== trimmedLocation.toLowerCase())
    ) {
      prevHistory.unshift({
        location: trimmedLocation,
        timestamp: new Date().toISOString(),
      });
    }

    const inferred = inferLocalCategoryAndTags(title, description);
    const memoryToSave: Memory = {
      id: existingMemory?.id || `mem-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || 'A cherished personal moment.',
      date: date || new Date().toISOString().split('T')[0],
      locationName: trimmedLocation,
      lastKnownLocation: trimmedLocation,
      locationHistory: prevHistory.length ? prevHistory.slice(0, 20) : undefined,
      category: category || inferred.category,
      mood,
      photoUrl,
      tags: tags.length ? tags : ['Moment'],
      isFavorite,
      important,
      createdAt: existingMemory?.createdAt || new Date().toISOString(),
    };

    playSuccessChime();
    confetti({
      particleCount: 45,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#83CFFF', '#B9B5FF', '#DCE5F2', '#AABBD1'],
    });

    onSave(memoryToSave);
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
                <BookOpen className="w-5 h-5 text-[#83CFFF]" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#293B59] dark:text-white">
                  {existingMemory ? 'Edit Memory' : 'Save A Memory'}
                </h3>
                <p className="text-xs text-[#647DAB] dark:text-slate-300">
                  Preserve moments that bring warmth and comfort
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

            {/* Photo Preview & Live Camera Controls */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-2">
                Memory Photograph
              </label>
              <div className="relative w-full h-44 rounded-2xl overflow-hidden border-2 border-white dark:border-slate-700 shadow-md bg-[#293B59]/10 group">
                <img
                  src={photoUrl}
                  alt="Memory Preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#293B59]/75 via-transparent to-black/20" />

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#293B59] font-bold text-xs flex items-center gap-1.5 transition shadow-sm border border-white cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#647DAB]" />
                      <span>Take Live Photo</span>
                    </button>
                    <label className="px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#293B59] font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm border border-white">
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
                      disabled={isAnalyzingPhoto}
                      onClick={handleIdentifyPhoto}
                      className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isAnalyzingPhoto ? 'Identifying...' : 'Identify Photo'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playWaterDropSound();
                      setIsFavorite(!isFavorite);
                    }}
                    className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition shadow-sm shrink-0 cursor-pointer ${
                      isFavorite ? 'bg-rose-500 text-white' : 'bg-white/90 text-[#293B59] hover:bg-white'
                    }`}
                    title="Favorite"
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                Memory Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="e.g. Sunset Walk by the Lake, Tea with Grandchildren..."
                className="w-full px-4 py-2.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-sm focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] transition shadow-inner"
                required
              />
            </div>

            {/* Date and Location in 2 Columns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                  Date
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#647DAB]">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-[#293B59] dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                  Where did you last keep this item?
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#647DAB]">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="e.g. Study table beside the lamp..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-xs focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40"
                  />
                </div>
              </div>
            </div>

            {/* Category + Important Row + Auto-Organise Button */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-[#293B59] dark:text-white text-xs font-bold focus:outline-none"
                >
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAutoOrganize}
                  disabled={isAutoOrganizing}
                  className="flex-1 py-2 px-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{isAutoOrganizing ? 'Organising...' : 'Auto-Organise'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSound();
                    setImportant(!important);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border flex items-center gap-1 cursor-pointer ${
                    important
                      ? 'bg-amber-500 text-white border-amber-400'
                      : 'bg-white/90 dark:bg-slate-900 text-[#293B59] dark:text-slate-200 border-[#DCE5F2] dark:border-slate-700'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${important ? 'fill-white' : ''}`} />
                  <span>Important</span>
                </button>
              </div>
            </div>

            {/* Mood selector */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                Vibe &amp; Feeling
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m.mood}
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMood(m.mood);
                    }}
                    className={`py-2 px-1.5 rounded-xl text-xs font-bold transition text-center flex flex-col items-center gap-0.5 ${
                      mood === m.mood
                        ? 'bg-[#293B59] text-white shadow-sm ring-1 ring-[#293B59]'
                        : 'bg-white/80 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 hover:bg-[#F2F6FC] border border-[#DCE5F2] dark:border-slate-700'
                    }`}
                  >
                    <span className="text-sm">{m.emoji}</span>
                    <span className="text-[10px] truncate max-w-full">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Story / Description */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
                Story &amp; Thoughts
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="What made this moment special? Who were you with? What did it feel like?"
                className="w-full px-4 py-2.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-xs focus:outline-none focus:ring-2 focus:ring-[#83CFFF]/40 focus:border-[#83CFFF] transition shadow-inner leading-relaxed"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-bold text-[#293B59] dark:text-slate-200 mb-1.5">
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
                    placeholder="Add tag (e.g. Family, Holiday, Garden)"
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-[#DCE5F2] dark:border-slate-700 text-[#293B59] dark:text-white placeholder-[#8999AE] text-xs focus:outline-none focus:ring-1 focus:ring-[#83CFFF]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-800 hover:bg-white text-[#293B59] dark:text-white font-bold text-xs border border-[#DCE5F2] dark:border-slate-700 transition shadow-xs"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCE5F2]/60 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 text-xs font-semibold border border-white dark:border-slate-700"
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

            {/* Actions */}
            <div className="pt-3 border-t border-[#DCE5F2] dark:border-slate-700 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#DCE5F2] dark:border-slate-700 text-[#647DAB] dark:text-slate-300 font-bold text-xs hover:bg-[#F2F6FC] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl liquid-glass-chrome text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg active:scale-95 transition"
              >
                <Check className="w-4 h-4 text-[#83CFFF]" />
                <span>{existingMemory ? 'Save Changes' : 'Preserve Memory'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(img) => {
          setPhotoUrl(img);
          setAiNote(null);
        }}
        title="Capture Memory Photo"
      />
    </>
  );
};
