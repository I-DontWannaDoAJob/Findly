import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, WifiOff } from 'lucide-react';
import {
  AIConnectionSnapshot,
  formatCooldownDuration,
  getAIConnectionSnapshot,
  getRemainingCooldownSeconds,
  subscribeAIConnectionStatus,
} from '../services/apiConfig';

export function useAIConnectionStatus(): AIConnectionSnapshot {
  const [snapshot, setSnapshot] = useState<AIConnectionSnapshot>(() =>
    getAIConnectionSnapshot()
  );

  useEffect(() => {
    setSnapshot(getAIConnectionSnapshot());
    return subscribeAIConnectionStatus((next) => {
      setSnapshot(next);
    });
  }, []);

  return snapshot;
}

interface AIConnectionStatusBadgeProps {
  snapshot?: AIConnectionSnapshot;
  compact?: boolean;
}

export const AIConnectionStatusBadge: React.FC<AIConnectionStatusBadgeProps> = ({
  snapshot: providedSnapshot,
  compact = false,
}) => {
  const liveSnapshot = useAIConnectionStatus();
  const snap = providedSnapshot || liveSnapshot;
  const [remainingSecs, setRemainingSecs] = useState<number>(() =>
    getRemainingCooldownSeconds(snap.retryAvailableAt)
  );

  useEffect(() => {
    const update = () => {
      setRemainingSecs(getRemainingCooldownSeconds(snap.retryAvailableAt));
    };
    update();
    if (snap.status !== 'quota_exceeded' || !snap.retryAvailableAt) {
      return;
    }
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [snap.status, snap.retryAvailableAt]);

  const styles =
    snap.status === 'connected'
      ? {
          wrap: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700/70 text-emerald-800 dark:text-emerald-200',
          Icon: CheckCircle2,
        }
      : snap.status === 'connecting'
      ? {
          wrap: 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-700/70 text-sky-800 dark:text-sky-200',
          Icon: Loader2,
        }
      : snap.status === 'quota_exceeded'
      ? {
          wrap: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-700/70 text-amber-900 dark:text-amber-200',
          Icon: AlertTriangle,
        }
      : {
          wrap: 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-700/70 text-rose-800 dark:text-rose-200',
          Icon: WifiOff,
        };

  const Icon = styles.Icon;
  const displayLabel =
    snap.status === 'quota_exceeded' && remainingSecs > 0 && !compact
      ? `${snap.label} · ${formatCooldownDuration(remainingSecs)}`
      : snap.label;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-xl border font-extrabold whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      } ${styles.wrap}`}
      role="status"
      aria-live="polite"
      aria-label={`AI status: ${displayLabel}`}
      title={snap.detail || displayLabel}
    >
      <Icon
        className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0 ${
          snap.status === 'connecting' ? 'animate-spin' : ''
        }`}
      />
      <span>{displayLabel}</span>
    </span>
  );
};
