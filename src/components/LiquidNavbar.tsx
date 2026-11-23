import React from 'react';
import { Home, Package, Plus, BookOpen, Users, Compass, Calendar, GraduationCap } from 'lucide-react';
import { NavTab } from '../types';
import { playTapSound } from '../utils/audio';
import { useLanguage } from '../i18n/LanguageContext';

interface LiquidNavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenQuickAction: () => void;
  lookingCount?: number;
}

const TAB_ACTIVE_ACCENTS: Record<string, { box: string; icon: string; bar: string }> = {
  home: {
    box: 'bg-gradient-to-br from-[#DCE5F2] to-[#BDEBFA]/60 dark:from-slate-800 dark:to-sky-900/60 border-white dark:border-slate-600',
    icon: 'text-[#293B59] dark:text-sky-300',
    bar: 'from-[#83CFFF] to-[#B9B5FF]',
  },
  myday: {
    box: 'bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/70 dark:to-orange-900/60 border-amber-200 dark:border-amber-700/60',
    icon: 'text-amber-700 dark:text-amber-300',
    bar: 'from-amber-400 to-orange-400',
  },
  items: {
    box: 'bg-gradient-to-br from-[#DCE5F2] to-sky-100 dark:from-slate-800 dark:to-sky-900/60 border-white dark:border-slate-600',
    icon: 'text-[#293B59] dark:text-sky-300',
    bar: 'from-sky-400 to-[#647DAB]',
  },
  people: {
    box: 'bg-gradient-to-br from-teal-100 to-cyan-100 dark:from-teal-900/70 dark:to-cyan-900/60 border-teal-200 dark:border-teal-700/60',
    icon: 'text-teal-700 dark:text-teal-300',
    bar: 'from-teal-400 to-cyan-400',
  },
  memories: {
    box: 'bg-gradient-to-br from-[#DCE5F2] to-[#B9B5FF]/55 dark:from-slate-800 dark:to-indigo-900/60 border-white dark:border-slate-600',
    icon: 'text-[#293B59] dark:text-indigo-300',
    bar: 'from-[#83CFFF] to-[#B9B5FF]',
  },
  places: {
    box: 'bg-gradient-to-br from-sky-100 to-cyan-100 dark:from-sky-900/70 dark:to-cyan-900/60 border-sky-200 dark:border-sky-700/60',
    icon: 'text-sky-700 dark:text-sky-300',
    bar: 'from-sky-400 to-cyan-400',
  },
  guide: {
    box: 'bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-900/70 dark:to-purple-900/60 border-violet-200 dark:border-violet-700/60',
    icon: 'text-violet-700 dark:text-violet-300',
    bar: 'from-violet-400 to-purple-400',
  },
};

export const LiquidNavbar: React.FC<LiquidNavbarProps> = ({
  activeTab,
  onTabChange,
  onOpenQuickAction,
  lookingCount = 0,
}) => {
  const { t } = useLanguage();

  const handleNav = (tab: NavTab) => {
    playTapSound();
    onTabChange(tab);
  };

  const navItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'myday', label: t.nav.myday, icon: Calendar },
    { id: 'items', label: t.nav.items, icon: Package },
    { id: 'people', label: t.nav.people, icon: Users },
    { id: 'memories', label: t.nav.memories, icon: BookOpen },
    { id: 'places', label: t.nav.places, icon: Compass },
    { id: 'guide', label: t.nav.guide, icon: GraduationCap },
  ];

  const renderTabButton = (item: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    const accent = TAB_ACTIVE_ACCENTS[item.id] || TAB_ACTIVE_ACCENTS.home;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNav(item.id)}
        className={`relative flex flex-col items-center justify-center min-w-[38px] sm:min-w-[46px] min-h-[46px] rounded-2xl transition-all duration-300 cursor-pointer ${
          isActive
            ? 'text-[#172439] dark:text-white font-black scale-105'
            : 'text-[#647DAB] dark:text-slate-400 hover:text-[#172439] dark:hover:text-white font-semibold'
        }`}
        title={item.label}
      >
        <div
          className={`p-1.5 rounded-xl transition-all duration-300 border ${
            isActive
              ? `${accent.box} shadow-sm`
              : 'border-transparent hover:bg-white/60 dark:hover:bg-slate-800/60'
          }`}
        >
          <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${isActive ? `stroke-[2.5] ${accent.icon}` : 'stroke-[1.9]'}`} />
        </div>
        <span
          className={`findly-nav-label text-[9px] sm:text-[10px] tracking-tight mt-0.5 max-w-[46px] truncate ${
            isActive ? 'font-black text-[#172439] dark:text-white' : ''
          }`}
        >
          {item.label}
        </span>
        {item.id === 'items' && lookingCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-sky-400 shadow-sm animate-pulse" />
        )}
        {isActive && (
          <div className={`absolute -bottom-1 w-4 h-1 rounded-full bg-gradient-to-r ${accent.bar}`} />
        )}
      </button>
    );
  };

  return (
    <nav className="findly-bottom-nav fixed bottom-0 left-0 right-0 z-40 px-1.5 sm:px-6 pb-safe pt-2 pointer-events-none">
      <div className="findly-nav-container max-w-xl mx-auto pointer-events-auto">
        <div className="findly-nav-pill relative rounded-full liquid-glass-nav border-2 border-white/95 dark:border-slate-700/80 shadow-[0_-12px_40px_rgba(41,59,89,0.12),0_18px_40px_rgba(131,207,255,0.22)] px-2 sm:px-3 py-2 flex items-center justify-between backdrop-blur-3xl">
          {/* Left group */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            {navItems.slice(0, 3).map(renderTabButton)}
          </div>

          {/* Center Floating Plus Liquid Chrome Capture Hub */}
          <div className="relative -top-3.5 flex items-center justify-center px-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playTapSound();
                onOpenQuickAction();
              }}
              className="findly-ripple relative w-12 h-12 sm:w-14 sm:h-14 rounded-full liquid-glass-chrome text-white flex items-center justify-center shadow-[0_12px_30px_rgba(41,59,89,0.4)] hover:shadow-[0_16px_36px_rgba(131,207,255,0.5)] active:scale-95 transition-all group water-shimmer border-2 border-white dark:border-slate-600 cursor-pointer"
              title="Quick Actions & Capture"
            >
              <div className="absolute -inset-1.5 rounded-full bg-gradient-to-r from-[#83CFFF]/50 to-[#B9B5FF]/50 blur-sm group-hover:scale-110 transition-transform pointer-events-none" />
              <Plus className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.8] relative z-10 text-white transition-transform group-hover:rotate-90 duration-300" />
            </button>
          </div>

          {/* Right group */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            {navItems.slice(3).map(renderTabButton)}
          </div>
        </div>
      </div>
    </nav>
  );
};
