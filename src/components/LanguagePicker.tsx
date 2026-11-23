import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { playTapSound, playWaterDropSound } from '../utils/audio';

interface LanguagePickerProps {
  variant?: 'compact' | 'grid';
}

export const LanguagePicker: React.FC<LanguagePickerProps> = ({ variant = 'grid' }) => {
  const { language, setLanguage, langOption, supportedLanguages, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  if (variant === 'compact') {
    return (
      <div className="relative shrink-0" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => {
            playTapSound();
            setOpen((prev) => !prev);
          }}
          className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-2xl liquid-glass text-[#172439] dark:text-slate-100 text-xs font-black hover:bg-white dark:hover:bg-slate-800 transition shadow-xs active:scale-95 border border-white/90 dark:border-slate-700 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          title={t.common.chooseLanguage}
          aria-expanded={open}
        >
          <Globe className="w-4 h-4 text-[#647DAB] dark:text-sky-300 shrink-0" />
          <span className="text-[11px] font-black text-[#293B59] dark:text-slate-100 leading-none">
            {langOption.shortCode}
          </span>
          <ChevronDown
            className={`w-3 h-3 text-[#647DAB] dark:text-slate-400 shrink-0 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-60 rounded-3xl liquid-glass-elevated border-2 border-white/95 dark:border-slate-700 shadow-2xl p-2 z-50 animate-in fade-in">
            <div className="px-3 py-2 border-b border-[#DCE5F2] dark:border-slate-700">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#647DAB] dark:text-sky-300 block">
                {t.common.chooseLanguage}
              </span>
            </div>
            <div className="mt-1.5 space-y-1">
              {supportedLanguages.map((opt) => {
                const isSelected = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      playWaterDropSound();
                      setLanguage(opt.code);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-2xl text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      isSelected
                        ? 'liquid-glass-chrome text-white shadow-sm'
                        : 'hover:bg-white/90 dark:hover:bg-slate-800 text-[#172439] dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-xl text-[11px] font-black flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-white/20 text-[#83CFFF]'
                            : 'bg-[#DCE5F2]/80 dark:bg-slate-700 text-[#293B59] dark:text-slate-200'
                        }`}
                      >
                        {opt.shortCode}
                      </span>
                      <div className="min-w-0">
                        <span className="block text-xs font-extrabold truncate">
                          {opt.nativeName}
                        </span>
                        <span
                          className={`block text-[10px] font-medium truncate ${
                            isSelected ? 'text-[#DCE5F2]' : 'text-[#647DAB] dark:text-slate-400'
                          }`}
                        >
                          {opt.englishName}
                          {opt.statusTag ? ` • ${opt.statusTag}` : ''}
                        </span>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#83CFFF] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
      {supportedLanguages.map((opt) => {
        const isSelected = language === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => {
              playWaterDropSound();
              setLanguage(opt.code);
            }}
            className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer border flex items-center justify-between gap-2 ${
              isSelected
                ? 'liquid-glass-chrome text-white border-white shadow-lg scale-[1.01]'
                : 'bg-white/85 hover:bg-white text-[#172439] border-[#DCE5F2] shadow-xs'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl font-black text-xs flex items-center justify-center shrink-0 border ${
                  isSelected
                    ? 'bg-white/20 text-[#83CFFF] border-white/30'
                    : 'bg-gradient-to-br from-[#DCE5F2] to-[#F2F6FC] text-[#293B59] border-white'
                }`}
              >
                {opt.shortCode}
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-black truncate">{opt.nativeName}</span>
                <span
                  className={`block text-[11px] font-semibold truncate ${
                    isSelected ? 'text-[#DCE5F2]' : 'text-[#647DAB]'
                  }`}
                >
                  {opt.englishName}
                  {opt.statusTag ? ` (${opt.statusTag})` : ''}
                </span>
              </div>
            </div>
            {isSelected && (
              <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Check className="w-3.5 h-3.5 text-[#83CFFF]" />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
};
