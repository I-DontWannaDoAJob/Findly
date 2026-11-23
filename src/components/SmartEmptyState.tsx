import React from 'react';
import {
  Compass,
  Heart,
  MessageSquareHeart,
  Package,
  Pill,
  Search,
  Sparkles,
  Clock,
} from 'lucide-react';
import { FEATURE_THEMES, FeatureThemeId } from '../utils/featureThemes';
import { playTapSound } from '../utils/audio';

interface SmartEmptyStateProps {
  theme: FeatureThemeId;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const SmartEmptyState: React.FC<SmartEmptyStateProps> = ({
  theme,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  const spec = FEATURE_THEMES[theme];

  const renderIcon = () => {
    const cls = `w-8 h-8 ${spec.iconColorClass}`;
    switch (theme) {
      case 'medication':
        return <Pill className={`${cls} findly-med-pulse`} />;
      case 'smartFinder':
        return <Compass className={cls} />;
      case 'reminders':
        return <Clock className={cls} />;
      case 'feedback':
        return <MessageSquareHeart className={`${cls} findly-coral-breathe`} />;
      case 'family':
        return <Heart className={cls} />;
      case 'items':
        return <Package className={cls} />;
      default:
        return <Search className={cls} />;
    }
  };

  return (
    <div
      className={`rounded-3xl border p-7 sm:p-9 text-center space-y-4 shadow-sm findly-page-enter ${spec.cardClass}`}
    >
      {/* Gentle layered SVG-accented emblem */}
      <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
        <svg
          viewBox="0 0 80 80"
          className="absolute inset-0 w-full h-full opacity-55"
          aria-hidden="true"
        >
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            stroke={spec.accentHex}
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />
          <circle cx="40" cy="40" r="24" fill={spec.accentHex} fillOpacity="0.12" />
        </svg>
        <div
          className={`relative z-10 w-14 h-14 rounded-2xl border flex items-center justify-center shadow-sm ${spec.iconBgClass}`}
        >
          {renderIcon()}
        </div>
      </div>

      <div className="max-w-sm mx-auto space-y-1.5">
        <h3 className="text-base sm:text-lg font-black text-[#172439] dark:text-white">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-[#475D7D] dark:text-slate-300 leading-relaxed font-medium">
          {description}
        </p>
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={() => {
            playTapSound();
            onAction();
          }}
          className={`findly-ripple min-h-[44px] px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer ${spec.buttonClass}`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};
