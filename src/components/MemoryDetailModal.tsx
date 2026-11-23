import React, { useState } from 'react';
import { Calendar, MapPin, Heart, Share2, Trash2, Edit3, X, Sparkles, Download } from 'lucide-react';
import { Memory } from '../types';
import { playWaterDropSound, playTapSound } from '../utils/audio';

interface MemoryDetailModalProps {
  memory: Memory | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (memory: Memory) => void;
  onDelete: (id: string) => void;
}

export const MemoryDetailModal: React.FC<MemoryDetailModalProps> = ({
  memory,
  isOpen,
  onClose,
  onToggleFavorite,
  onEdit,
  onDelete,
}) => {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen || !memory) return null;

  const handleShare = () => {
    playWaterDropSound();
    if (navigator.share) {
      navigator.share({
        title: memory.title,
        text: `Findly Memory: ${memory.title} - ${memory.description}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${memory.title}\n${memory.description}\nSaved in Findly`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleDownloadPhoto = () => {
    playWaterDropSound();
    const link = document.createElement('a');
    link.href = memory.photoUrl;
    link.download = `Findly-Memory-${memory.title.replace(/\s+/g, '-')}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#293B59]/40 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl my-6 rounded-3xl liquid-glass-elevated border border-white/95 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Controls Bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#DCE5F2] bg-white/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                playWaterDropSound();
                onToggleFavorite(memory.id);
              }}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                memory.isFavorite
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'bg-[#F2F6FC] text-[#647DAB] hover:text-[#293B59] hover:bg-[#DCE5F2] border border-[#DCE5F2]'
              }`}
              title="Toggle Favorite"
            >
              <Heart className={`w-4 h-4 ${memory.isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={handleShare}
              className="w-9 h-9 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#647DAB] hover:text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
              title="Share Memory"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleDownloadPhoto}
              className="w-9 h-9 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#647DAB] hover:text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
              title="Save Photo to Device"
            >
              <Download className="w-4 h-4" />
            </button>
            {copiedLink && (
              <span className="text-[11px] font-bold text-[#293B59] bg-[#DCE5F2]/70 px-2 py-0.5 rounded-full animate-pulse border border-white">
                Copied!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                playTapSound();
                onEdit(memory);
                onClose();
              }}
              className="w-9 h-9 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#647DAB] hover:text-[#293B59] flex items-center justify-center transition border border-[#DCE5F2]"
              title="Edit Memory"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowConfirmDelete(true)}
              className="w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center transition border border-rose-200"
              title="Delete Memory"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-[#F2F6FC] hover:bg-[#DCE5F2] text-[#293B59] flex items-center justify-center transition ml-1 border border-[#DCE5F2]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
          {/* Hero Photo with Specular Sheen */}
          <div className="relative w-full aspect-4/3 sm:aspect-16/10 bg-[#293B59]/10 overflow-hidden">
            <img
              src={memory.photoUrl}
              alt={memory.title}
              className="w-full h-full object-cover"
            />
            {/* Liquid glossy reflections */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#293B59]/75 via-transparent to-transparent pointer-events-none" />

            {/* Quick Mood Floating Tag */}
            {memory.mood && (
              <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[#293B59] text-xs font-extrabold shadow-md flex items-center gap-1.5 border border-white">
                <Sparkles className="w-3.5 h-3.5 text-[#83CFFF]" />
                <span>{memory.mood}</span>
              </div>
            )}
          </div>

          {/* Body Content */}
          <div className="p-6 space-y-4 bg-white/80 backdrop-blur-lg">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-[#293B59] tracking-tight text-balance">
                {memory.title}
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#647DAB] mt-2 font-medium">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#647DAB]" />
                  {new Date(memory.date).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                {memory.locationName && (
                  <>
                    <span aria-hidden="true" className="text-[#AABBD1]">·</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#647DAB]" />
                      {memory.locationName}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Story prose */}
            <div className="p-4 rounded-3xl liquid-glass border border-white/90">
              <p className="text-sm text-[#293B59] leading-relaxed whitespace-pre-line font-normal">
                {memory.description}
              </p>
            </div>

            {/* Tags */}
            {memory.tags && memory.tags.length > 0 && (
              <div className="pt-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#647DAB] mb-2 block">
                  Tags &amp; Moments
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {memory.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg bg-[#F2F6FC] text-[#293B59] text-xs font-semibold border border-[#DCE5F2]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Confirm Delete Banner */}
            {showConfirmDelete && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 mt-4 animate-in fade-in">
                <p className="text-xs font-bold mb-2">
                  Are you sure you want to permanently delete this memory?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onDelete(memory.id);
                      onClose();
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition shadow-sm"
                  >
                    Yes, Delete
                  </button>
                  <button
                    onClick={() => setShowConfirmDelete(false)}
                    className="px-3.5 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-800 text-xs font-semibold hover:bg-rose-50 transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
