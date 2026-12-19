import React, { useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import type {
  DisasterStatus,
  MissionPriority,
  MissionStatus,
  SeverityLevel,
  ShelterStatus,
  ToastItem,
} from '../../types/database';

// Crisp spring presets tuned for high-craft operational UI
export const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.8 };
export const SPRING_SMOOTH = { type: 'spring' as const, stiffness: 300, damping: 30, mass: 0.9 };
export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

// 1. Animated Counter with spring interpolation
export const AnimatedNumber: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  className?: string;
}> = ({ value, suffix = '', prefix = '', decimals = 0, className = '' }) => {
  const spring = useSpring(0, { stiffness: 120, damping: 22, mass: 0.8 });
  const display = useTransform(spring, (latest) => {
    if (decimals > 0) return `${prefix}${latest.toFixed(decimals)}${suffix}`;
    return `${prefix}${Math.round(latest).toLocaleString()}${suffix}`;
  });
  const [text, setText] = useState(() =>
    decimals > 0 ? `${prefix}${value.toFixed(decimals)}${suffix}` : `${prefix}${value.toLocaleString()}${suffix}`
  );

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    return display.on('change', (v) => setText(v));
  }, [display]);

  return <span className={`tabular-nums ${className}`}>{text}</span>;
};

// 2. Semantic Badges with live pulsing indicators for active emergencies
export const SeverityBadge: React.FC<{ severity: SeverityLevel; size?: 'sm' | 'md' }> = ({
  severity,
  size = 'sm',
}) => {
  const styles: Record<SeverityLevel, { wrap: string; dot: string; pulse?: boolean }> = {
    Critical: {
      wrap: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-400/30',
      dot: 'bg-red-600 dark:bg-red-400',
      pulse: true,
    },
    High: {
      wrap: 'bg-orange-50 text-[#C2410C] ring-1 ring-inset ring-[#C2410C]/25 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-400/30',
      dot: 'bg-[#C2410C] dark:bg-orange-400',
      pulse: true,
    },
    Moderate: {
      wrap: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
      dot: 'bg-amber-500',
    },
    Low: {
      wrap: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
      dot: 'bg-emerald-500',
    },
  };
  const s = styles[severity];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-tight ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${s.wrap}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {s.pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${s.dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${s.dot}`} />
      </span>
      {severity}
    </span>
  );
};

export const DisasterStatusBadge: React.FC<{ status: DisasterStatus }> = ({ status }) => {
  const styles: Record<DisasterStatus, { wrap: string; dot: string; pulse?: boolean }> = {
    Active: {
      wrap: 'bg-[#C2410C]/10 text-[#C2410C] ring-1 ring-inset ring-[#C2410C]/25 dark:bg-[#C2410C]/20 dark:text-orange-300',
      dot: 'bg-[#C2410C] dark:bg-orange-400',
      pulse: true,
    },
    Contained: {
      wrap: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300',
      dot: 'bg-sky-500',
    },
    Resolved: {
      wrap: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300',
      dot: 'bg-emerald-500',
    },
  };
  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${s.wrap}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {s.pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${s.dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${s.dot}`} />
      </span>
      {status}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: MissionPriority }> = ({ priority }) => {
  const map: Record<MissionPriority, string> = {
    Urgent: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300',
    High: 'bg-orange-50 text-[#C2410C] ring-[#C2410C]/20 dark:bg-orange-500/15 dark:text-orange-300',
    Medium: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300',
    Low: 'bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-700/50 dark:text-slate-300',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${map[priority]}`}
    >
      {priority}
    </span>
  );
};

export const MissionStatusBadge: React.FC<{ status: MissionStatus }> = ({ status }) => {
  const map: Record<MissionStatus, { cls: string; dot: string; pulse?: boolean }> = {
    Pending: {
      cls: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300',
      dot: 'bg-amber-500',
    },
    'In Progress': {
      cls: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/15 dark:text-blue-300',
      dot: 'bg-blue-500',
      pulse: true,
    },
    Completed: {
      cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300',
      dot: 'bg-emerald-500',
    },
    Cancelled: {
      cls: 'bg-slate-100 text-slate-500 ring-slate-400/20 dark:bg-slate-700/50 dark:text-slate-400',
      dot: 'bg-slate-400',
    },
  };
  const s = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${s.cls}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {s.pulse && (
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${s.dot}`} />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${s.dot}`} />
      </span>
      {status}
    </span>
  );
};

export const ShelterStatusBadge: React.FC<{ status: ShelterStatus }> = ({ status }) => {
  const map: Record<ShelterStatus, string> = {
    Open: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300',
    Full: 'bg-red-50 text-red-700 ring-red-600/25 dark:bg-red-500/20 dark:text-red-300',
    Closed: 'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-700/50 dark:text-slate-400',
  };
  return (
    <motion.span
      key={status}
      initial={{ scale: 0.82, opacity: 0.6 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={SPRING_SNAPPY}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ring-1 ring-inset ${map[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'Open' ? 'bg-emerald-500' : status === 'Full' ? 'bg-red-500 animate-pulse' : 'bg-slate-400'
        }`}
      />
      {status}
    </motion.span>
  );
};

// 3. Gliding Segmented Tabs using Framer Motion layoutId
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className = '',
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  layoutId: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-0.5 rounded-xl bg-slate-200/70 p-1 dark:bg-[#0F1D32] ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative z-10 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              active
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm ring-1 ring-slate-900/5 dark:bg-[#1A2D4D] dark:ring-white/10"
              />
            )}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                  active
                    ? 'bg-[#C2410C]/10 text-[#C2410C] dark:bg-[#C2410C]/25 dark:text-orange-300'
                    : 'bg-slate-300/60 text-slate-600 dark:bg-slate-700/70 dark:text-slate-400'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// 4. Spring Slide-Over Drawer for all Create/Edit/Inspect forms
export const SlideOverDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  sqlHint?: string;
  children: React.ReactNode;
  widthClass?: string;
}> = ({ open, onClose, title, subtitle, sqlHint, children, widthClass = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#060D19]/55 backdrop-blur-[3px]"
          />
          <motion.aside
            initial={{ x: '100%', opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.7 }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className={`relative z-10 flex h-full w-full ${widthClass} flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0B1526]`}
          >
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5 dark:border-white/10">
              <div className="pr-4">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
                )}
                {sqlHint && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:bg-white/5 dark:text-orange-300">
                    <Database className="h-3 w-3 text-[#C2410C]" />
                    {sqlHint}
                  </div>
                )}
              </div>
              <motion.button
                whileHover={{ rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={{ duration: 0.18 }}
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

// 5. Focused Spring Modal (for Delete ON DELETE CASCADE warning, etc.)
export const SpringModal: React.FC<{
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, children, maxWidth = 'max-w-md' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#060D19]/60 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={SPRING_SNAPPY}
            className={`relative z-10 w-full ${maxWidth} overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0F1D32]`}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// 6. Live Telemetry Toast Stack with SQL Trigger Badges
export const ToastStack: React.FC<{
  toasts: ToastItem[];
  showSqlBadges: boolean;
  onDismiss: (id: string) => void;
}> = ({ toasts, showSqlBadges, onDismiss }) => {
  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />,
    warning: <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />,
    danger: <XCircle className="h-4 w-4 text-red-500 shrink-0" />,
    info: <Info className="h-4 w-4 text-sky-500 shrink-0" />,
  };
  const barColor = {
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-red-500',
    info: 'bg-sky-500',
  };

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 48, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.95 }}
            transition={SPRING_SNAPPY}
            className="pointer-events-auto relative overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-[#0F1D32]/95"
          >
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5">{iconMap[t.variant]}</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white">{t.title}</p>
                {t.description && (
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {t.description}
                  </p>
                )}
                {showSqlBadges && t.sqlTag && (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-[#0B1526] px-1.5 py-0.5 font-mono text-[10px] font-medium text-orange-300 dark:bg-black/40">
                    <Database className="h-2.5 w-2.5 text-[#EA580C]" />
                    <span className="truncate max-w-[260px]">{t.sqlTag}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(t.id)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 4.8, ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className={`absolute right-0 bottom-0 left-0 h-[2px] opacity-80 ${barColor[t.variant]}`}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
