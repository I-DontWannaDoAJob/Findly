import React from 'react';
import {
  Camera,
  Image as ImageIcon,
  Package,
  X,
  Sparkles,
  Search,
  Pill,
  Mic,
  Award,
  Download,
} from 'lucide-react';
import { playWaterDropSound } from '../utils/audio';
import { FEATURE_THEMES } from '../utils/featureThemes';

interface QuickActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onTakePhotoMemory: () => void;
  onGalleryMemory: () => void;
  onAddBelonging: () => void;
  onQuickUpdateLocation?: () => void;
  onOpenSearch?: () => void;
  onOpenAddMedication?: () => void;
  onOpenVoiceAssistant?: () => void;
  onOpenProgress?: () => void;
  onDownloadKeepsakeBook?: () => void;
}

export const QuickActionSheet: React.FC<QuickActionSheetProps> = ({
  isOpen,
  onClose,
  onTakePhotoMemory,
  onGalleryMemory,
  onAddBelonging,
  onOpenSearch,
  onOpenAddMedication,
  onOpenVoiceAssistant,
  onOpenProgress,
  onDownloadKeepsakeBook,
}) => {
  if (!isOpen) return null;

  const itemsTheme = FEATURE_THEMES.items;
  const finderTheme = FEATURE_THEMES.smartFinder;
  const medTheme = FEATURE_THEMES.medication;
  const voiceTheme = FEATURE_THEMES.voice;
  const progressTheme = FEATURE_THEMES.progress;
  const insightsTheme = FEATURE_THEMES.insights;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#293B59]/45 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Backdrop tap to close */}
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-lg bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-t-3xl border-t border-x border-white/95 dark:border-slate-700 shadow-2xl p-6 pb-safe liquid-glass-elevated z-10 animate-in slide-in-from-bottom-6 duration-300">
        {/* Grab Handle */}
        <div className="w-10 h-1 bg-[#293B59]/20 dark:bg-slate-600 rounded-full mx-auto mb-4" />

        <div className="flex items-center justify-between pb-3 border-b border-[#DCE5F2] dark:border-slate-700 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/30 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center text-[#293B59] dark:text-sky-300 border border-white dark:border-slate-600">
              <Sparkles className="w-4 h-4 text-[#83CFFF]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#293B59] dark:text-white">
                Quick Actions Hub
              </h3>
              <p className="text-xs text-[#647DAB] dark:text-slate-300">
                Save, search, set reminders, or speak with Findly
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F2F6FC] dark:bg-slate-800 hover:bg-[#DCE5F2] text-[#293B59] dark:text-slate-200 flex items-center justify-center transition border border-[#DCE5F2] dark:border-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Quick Action 1: Save a new item */}
          <button
            type="button"
            onClick={() => {
              playWaterDropSound();
              onClose();
              onAddBelonging();
            }}
            className="findly-ripple flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass hover:bg-[#F2F6FC] dark:hover:bg-slate-800 transition-all text-left border border-white/90 dark:border-slate-700 group shadow-xs cursor-pointer"
          >
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${itemsTheme.buttonClass}`}
            >
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#293B59] dark:text-white">
                Save a New Item
              </div>
              <div className="text-[11px] text-[#647DAB] dark:text-slate-300">
                Keys, glasses, wallet, spot photo
              </div>
            </div>
          </button>

          {/* Quick Action 2: Search everything */}
          {onOpenSearch && (
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onClose();
                onOpenSearch();
              }}
              className="findly-ripple flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass hover:bg-sky-50 dark:hover:bg-slate-800 transition-all text-left border border-sky-200/80 dark:border-slate-700 group shadow-xs cursor-pointer"
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${finderTheme.buttonClass}`}
              >
                <Search className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#293B59] dark:text-white">
                  Search Everything
                </div>
                <div className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  Items, notes, meds &amp; people
                </div>
              </div>
            </button>
          )}

          {/* Quick Action 3: Add a medication / reminder */}
          {onOpenAddMedication && (
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onClose();
                onOpenAddMedication();
              }}
              className="findly-ripple flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass hover:bg-emerald-50 dark:hover:bg-slate-800 transition-all text-left border border-emerald-200/80 dark:border-slate-700 group shadow-xs cursor-pointer"
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${medTheme.buttonClass}`}
              >
                <Pill className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#293B59] dark:text-white">
                  Add Medication Reminder
                </div>
                <div className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  Schedule pills, times &amp; alerts
                </div>
              </div>
            </button>
          )}

          {/* Quick Action 4: Open voice assistant */}
          {onOpenVoiceAssistant && (
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onClose();
                onOpenVoiceAssistant();
              }}
              className="findly-ripple flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass hover:bg-violet-50 dark:hover:bg-slate-800 transition-all text-left border border-violet-200/80 dark:border-slate-700 group shadow-xs cursor-pointer"
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${voiceTheme.buttonClass}`}
              >
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#293B59] dark:text-white">
                  Open Voice Assistant
                </div>
                <div className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  Speak naturally to navigate
                </div>
              </div>
            </button>
          )}

          {/* Quick Action 5: Take Photo Memory */}
          <button
            type="button"
            onClick={() => {
              playWaterDropSound();
              onClose();
              onTakePhotoMemory();
            }}
            className="findly-ripple flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass hover:bg-[#F2F6FC] dark:hover:bg-slate-800 transition-all text-left border border-white/90 dark:border-slate-700 group shadow-xs cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition-transform">
              <Camera className="w-5 h-5 text-[#83CFFF]" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#293B59] dark:text-white">
                Take Photo Memory
              </div>
              <div className="text-[11px] text-[#647DAB] dark:text-slate-300">
                Launch camera &amp; save memory
              </div>
            </div>
          </button>

          {/* Quick Action 6: Gallery Memory */}
          <button
            type="button"
            onClick={() => {
              playWaterDropSound();
              onClose();
              onGalleryMemory();
            }}
            className="findly-ripple flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass hover:bg-[#F2F6FC] dark:hover:bg-slate-800 transition-all text-left border border-white/90 dark:border-slate-700 group shadow-xs cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/30 dark:from-slate-800 dark:to-slate-700 text-[#293B59] dark:text-sky-300 flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform border border-white dark:border-slate-600">
              <ImageIcon className="w-5 h-5 text-[#647DAB] dark:text-sky-300" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#293B59] dark:text-white">
                From Photo Gallery
              </div>
              <div className="text-[11px] text-[#647DAB] dark:text-slate-300">
                Select existing picture &amp; story
              </div>
            </div>
          </button>

          {/* Quick Action 7: My Progress & Badges */}
          {onOpenProgress && (
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onClose();
                onOpenProgress();
              }}
              className="findly-ripple flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass hover:bg-indigo-50 dark:hover:bg-slate-800 transition-all text-left border border-indigo-200/80 dark:border-slate-700 group shadow-xs cursor-pointer"
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${progressTheme.buttonClass}`}
              >
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#293B59] dark:text-white">
                  My Progress &amp; Badges
                </div>
                <div className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  Journey stats &amp; achievements
                </div>
              </div>
            </button>
          )}

          {/* Quick Action 8: Export Keepsake Memory Book (Free) */}
          {onDownloadKeepsakeBook && (
            <button
              type="button"
              onClick={() => {
                playWaterDropSound();
                onClose();
                onDownloadKeepsakeBook();
              }}
              className="findly-ripple flex items-center gap-3.5 p-3.5 rounded-2xl liquid-glass hover:bg-sky-50 dark:hover:bg-slate-800 transition-all text-left border border-sky-200/80 dark:border-slate-700 group shadow-xs cursor-pointer"
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${insightsTheme.buttonClass}`}
              >
                <Download className="w-5 h-5 text-sky-300" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#293B59] dark:text-white">
                  Export Keepsake Book
                </div>
                <div className="text-[11px] text-[#647DAB] dark:text-slate-300">
                  Save printable album free
                </div>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
