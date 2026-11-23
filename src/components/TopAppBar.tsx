import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  Sparkles,
  ShieldCheck,
  Heart,
  Mic,
  KeyRound,
  GraduationCap,
  MessageSquareHeart,
  Pill,
  Award,
  LayoutGrid,
  Globe,
  X,
  Palette,
  Bot,
  Workflow,
  Lock,
} from 'lucide-react';
import { playTapSound, playWaterDropSound } from '../utils/audio';
import { useLanguage } from '../i18n/LanguageContext';

interface TopAppBarProps {
  onOpenSearch: () => void;
  onOpenProfile: () => void;
  onGoHome?: () => void;
  onOpenExportToPhone?: () => void;
  onOpenCallFamily?: () => void;
  onOpenVoiceAssistant?: () => void;
  onOpenCaregiver?: () => void;
  onOpenGuide?: () => void;
  onOpenFeedback?: () => void;
  onOpenMedications?: () => void;
  onOpenProgress?: () => void;
  onOpenAppearance?: () => void;
  onOpenAICentre?: () => void;
  onOpenAIChat?: () => void;
  onOpenAutomations?: () => void;
  onOpenAIPrivacy?: () => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  onOpenSearch,
  onOpenProfile,
  onGoHome,
  onOpenCallFamily,
  onOpenVoiceAssistant,
  onOpenCaregiver,
  onOpenGuide,
  onOpenFeedback,
  onOpenMedications,
  onOpenProgress,
  onOpenAppearance,
  onOpenAICentre,
  onOpenAIChat,
  onOpenAutomations,
  onOpenAIPrivacy,
}) => {
  const { t, language, setLanguage, supportedLanguages } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 w-full bg-[#FAFCFF]/92 dark:bg-slate-950/90 backdrop-blur-xl border-b border-[#DCE5F2]/90 dark:border-slate-800 shadow-[0_4px_18px_-8px_rgba(41,59,89,0.08)] pt-[env(safe-area-inset-top)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 w-full">
        {/* Left Zone: Balanced Liquid Chrome Logo & Clean App Name */}
        <button
          type="button"
          onClick={() => {
            if (onGoHome) {
              playTapSound();
              onGoHome();
            }
          }}
          className={`flex items-center gap-3 min-w-0 shrink-1 text-left focus:outline-none ${
            onGoHome ? 'cursor-pointer' : 'cursor-default'
          }`}
          aria-label={t.common.appName}
        >
          <div className="w-10 h-10 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center font-black text-lg leading-none shadow-[0_4px_14px_rgba(41,59,89,0.2)] border border-white/60 shrink-0">
            F
          </div>

          <div className="min-w-0 flex flex-col justify-center">
            <span className="text-[17px] sm:text-lg font-extrabold text-[#172439] dark:text-white tracking-tight leading-tight whitespace-nowrap">
              {t.common.appName}
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-[#647DAB] dark:text-sky-300/85 leading-tight truncate">
              {t.common.tagline}
            </span>
          </div>
        </button>

        {/* Right Zone: Minimal Essential Actions with Uniform Touch Targets & Consistent Spacing */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Smart Search */}
          <button
            type="button"
            onClick={() => {
              playTapSound();
              onOpenSearch();
            }}
            className="h-10 min-w-[40px] w-10 sm:w-auto sm:px-3.5 rounded-2xl bg-white/95 dark:bg-slate-900 text-[#172439] dark:text-slate-100 hover:bg-[#F2F6FC] dark:hover:bg-slate-800 transition border border-[#DCE5F2] dark:border-slate-700 shadow-2xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
            title="Search memories, items & reminders"
            aria-label={t.common.search}
          >
            <Search className="w-[18px] h-[18px] text-[#293B59] dark:text-sky-300 shrink-0" />
            <span className="hidden sm:inline text-xs font-bold leading-none">
              {t.common.search}
            </span>
          </button>

          {/* Voice Assistant */}
          {onOpenVoiceAssistant && (
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onOpenVoiceAssistant();
              }}
              className="w-10 h-10 rounded-2xl bg-white/95 dark:bg-slate-900 text-[#293B59] dark:text-sky-200 hover:bg-[#F2F6FC] dark:hover:bg-slate-800 transition border border-[#DCE5F2] dark:border-slate-700 shadow-2xs flex items-center justify-center cursor-pointer shrink-0"
              title="Voice Memory Assistant"
              aria-label="Voice Memory Assistant"
            >
              <Mic className="w-[18px] h-[18px] shrink-0" />
            </button>
          )}

          {/* Overflow Tools & Quick Navigation Drawer */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => {
                playTapSound();
                setMenuOpen((prev) => !prev);
              }}
              className={`w-10 h-10 rounded-2xl flex items-center justify-center border shadow-2xs transition cursor-pointer ${
                menuOpen
                  ? 'liquid-glass-chrome text-white border-white/50'
                  : 'bg-white/95 dark:bg-slate-900 text-[#293B59] dark:text-slate-200 hover:bg-[#F2F6FC] dark:hover:bg-slate-800 border-[#DCE5F2] dark:border-slate-700'
              }`}
              title="More Findly Tools & Languages"
              aria-label="More Findly Tools"
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <X className="w-[18px] h-[18px] shrink-0" />
              ) : (
                <LayoutGrid className="w-[18px] h-[18px] shrink-0" />
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2.5 w-64 max-w-[calc(100vw-24px)] rounded-3xl liquid-glass-elevated border border-[#DCE5F2] dark:border-slate-700 shadow-xl p-2.5 z-50 space-y-1 animate-in fade-in">
                <div className="px-2.5 py-1.5 border-b border-[#DCE5F2] dark:border-slate-700 flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#647DAB] dark:text-sky-300">
                    Findly Tools
                  </span>
                  <span className="text-[10px] font-bold text-[#647DAB] dark:text-slate-400">
                    All Free
                  </span>
                </div>

                {onOpenAIChat && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenAIChat();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-sky-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <Bot className="w-4 h-4 text-sky-600 dark:text-sky-300 shrink-0" />
                    <span>AI Memory Chat</span>
                  </button>
                )}

                {onOpenAICentre && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenAICentre();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-sky-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-300 shrink-0" />
                    <span>AI Command Centre</span>
                  </button>
                )}

                {onOpenAutomations && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenAutomations();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-violet-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <Workflow className="w-4 h-4 text-violet-600 dark:text-violet-300 shrink-0" />
                    <span>Automations &amp; Cleanup</span>
                  </button>
                )}

                {onOpenCallFamily && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenCallFamily();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <Heart className="w-4 h-4 text-teal-600 dark:text-teal-300 shrink-0" />
                    <span>Family Help Contacts</span>
                  </button>
                )}

                {onOpenMedications && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenMedications();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <Pill className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                    <span>Medication Reminders</span>
                  </button>
                )}

                {onOpenProgress && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenProgress();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-indigo-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-300 shrink-0" />
                    <span>My Progress &amp; Badges</span>
                  </button>
                )}

                {onOpenAppearance && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenAppearance();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-[#F2F6FC] dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <Palette className="w-4 h-4 text-[#647DAB] dark:text-sky-300 shrink-0" />
                    <span>Appearance Studio</span>
                  </button>
                )}

                {onOpenAIPrivacy && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenAIPrivacy();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
                    <span>AI Privacy &amp; History</span>
                  </button>
                )}

                {onOpenFeedback && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenFeedback();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-rose-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <MessageSquareHeart className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
                    <span>Help Us Improve Findly</span>
                  </button>
                )}

                {onOpenGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenGuide();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-[#F2F6FC] dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <GraduationCap className="w-4 h-4 text-[#647DAB] dark:text-sky-300 shrink-0" />
                    <span>{t.guide.heroBadge}</span>
                  </button>
                )}

                {onOpenCaregiver && (
                  <button
                    type="button"
                    onClick={() => {
                      playTapSound();
                      setMenuOpen(false);
                      onOpenCaregiver();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-2xl hover:bg-[#F2F6FC] dark:hover:bg-slate-800 flex items-center gap-2.5 text-left text-xs font-extrabold text-[#172439] dark:text-slate-100 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-[#647DAB] dark:text-sky-300 shrink-0" />
                    <span>Caregiver Portal</span>
                  </button>
                )}

                {/* Language Switcher Row */}
                <div className="pt-1.5 mt-1 border-t border-[#DCE5F2] dark:border-slate-700 px-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#647DAB] dark:text-slate-400 mb-1.5 px-1">
                    <Globe className="w-3 h-3" />
                    <span>{t.common.chooseLanguage}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {supportedLanguages.map((opt) => {
                      const active = language === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            playWaterDropSound();
                            setLanguage(opt.code);
                            setMenuOpen(false);
                          }}
                          className={`py-1.5 px-2 rounded-xl text-[11px] font-black transition cursor-pointer ${
                            active
                              ? 'liquid-glass-chrome text-white'
                              : 'bg-white/80 dark:bg-slate-800 text-[#293B59] dark:text-slate-200 border border-[#DCE5F2] dark:border-slate-700'
                          }`}
                        >
                          {opt.shortCode}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Profile & Vault Settings */}
          <button
            type="button"
            onClick={() => {
              playTapSound();
              onOpenProfile();
            }}
            className="w-10 h-10 rounded-2xl bg-white/95 dark:bg-slate-900 flex items-center justify-center text-[#293B59] dark:text-slate-200 hover:bg-[#F2F6FC] dark:hover:bg-slate-800 transition border border-[#DCE5F2] dark:border-slate-700 shadow-2xs cursor-pointer shrink-0"
            title="Settings, Studio & Vault Security"
            aria-label="Settings and Studio"
          >
            <ShieldCheck className="w-[18px] h-[18px] shrink-0" />
          </button>
        </div>
      </div>
    </header>
  );
};
