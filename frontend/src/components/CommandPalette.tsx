import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  FileCheck2,
  LogOut,
  RefreshCw,
  Search,
  Shield,
  Users,
  Compass,
  ArrowRight,
} from 'lucide-react';
import type { ScreenId } from '../types/database';
import { useDatabase } from '../store/DatabaseContext';
import { SPRING_SNAPPY } from './ui/MotionPrimitives';

interface PaletteAction {
  id: string;
  group: 'Screens' | 'Disasters' | 'Shelters' | 'Actions';
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (s: ScreenId) => void;
}> = ({ open, onClose, onNavigate }) => {
  const { db, refreshAll, logout } = useDatabase();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  const actions = useMemo<PaletteAction[]>(() => {
    const navs: PaletteAction[] = [
      {
        id: 'nav-disasters',
        group: 'Screens',
        label: 'Disasters & Live Map',
        hint: `${db.disasters.length} records`,
        icon: <AlertTriangle className="h-4 w-4 text-[#C2410C]" />,
        run: () => onNavigate('disasters'),
      },
      {
        id: 'nav-missions',
        group: 'Screens',
        label: 'Teams & Missions',
        hint: `${db.missions.length} missions`,
        icon: <Compass className="h-4 w-4 text-blue-500" />,
        run: () => onNavigate('missions'),
      },
      {
        id: 'nav-reports',
        group: 'Screens',
        label: 'Field Reports',
        hint: `${db.reports.filter((r) => !r.is_verified).length} unverified`,
        icon: <FileCheck2 className="h-4 w-4 text-emerald-500" />,
        run: () => onNavigate('reports'),
      },
      {
        id: 'nav-shelters',
        group: 'Screens',
        label: 'Emergency Shelters',
        hint: `${db.shelters.length} shelters`,
        icon: <Building2 className="h-4 w-4 text-amber-500" />,
        run: () => onNavigate('shelters'),
      },
      {
        id: 'nav-users',
        group: 'Screens',
        label: 'Users & Roles (Admin)',
        hint: `${db.users.length} accounts`,
        icon: <Users className="h-4 w-4 text-slate-500" />,
        run: () => onNavigate('users'),
      },
      {
        id: 'nav-sql',
        group: 'Screens',
        label: 'Analytics & Audit Log',
        hint: `6 reports · ${db.audit_log.length} logs`,
        icon: <BarChart3 className="h-4 w-4 text-[#EA580C]" />,
        run: () => onNavigate('sql'),
      },
    ];

    const dis: PaletteAction[] = db.disasters.map((d) => ({
      id: `dis-${d.disaster_id}`,
      group: 'Disasters',
      label: d.title,
      hint: `${d.severity} · ${d.status} · ${d.affected_people} affected`,
      icon: <Shield className="h-4 w-4 text-[#C2410C]" />,
      run: () => onNavigate('disasters'),
    }));

    const sh: PaletteAction[] = db.shelters.map((s) => ({
      id: `sh-${s.shelter_id}`,
      group: 'Shelters',
      label: s.shelter_name,
      hint: `${s.current_occupancy}/${s.capacity} · ${s.status}`,
      icon: <Building2 className="h-4 w-4 text-emerald-500" />,
      run: () => onNavigate('shelters'),
    }));

    const sys: PaletteAction[] = [
      {
        id: 'act-refresh',
        group: 'Actions',
        label: 'Refresh live data',
        hint: 'Sync now',
        icon: <RefreshCw className="h-4 w-4 text-sky-500" />,
        run: () => {
          void refreshAll();
        },
      },
      {
        id: 'act-logout',
        group: 'Actions',
        label: 'Sign out',
        icon: <LogOut className="h-4 w-4 text-red-500" />,
        run: () => logout(),
      },
    ];

    return [...navs, ...dis, ...sh, ...sys];
  }, [db, logout, onNavigate, refreshAll]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        (a.hint && a.hint.toLowerCase().includes(q))
    );
  }, [actions, query]);

  const closeAndReset = () => {
    setQuery('');
    setActiveIdx(0);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setQuery('');
        setActiveIdx(0);
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].run();
        setQuery('');
        setActiveIdx(0);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIdx, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAndReset}
            className="fixed inset-0 bg-[#060D19]/60 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0F1D32]"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                placeholder="Jump to screen, search disasters, shelters, or actions..."
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
              <kbd className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-300">
                ESC
              </kbd>
            </div>
            <div className="max-h-[360px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No matches for &ldquo;{query}&rdquo;
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
                  const showHeader = item.group !== prevGroup;
                  const isActive = idx === activeIdx;
                  return (
                    <React.Fragment key={item.id}>
                      {showHeader && (
                        <div className="px-3 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {item.group}
                        </div>
                      )}
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => {
                          item.run();
                          closeAndReset();
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#C2410C]/10 text-slate-900 dark:bg-[#C2410C]/20 dark:text-white'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {item.icon}
                          <span className="truncate font-semibold">{item.label}</span>
                        </span>
                        <span className="ml-3 flex items-center gap-2 shrink-0 text-[11px] text-slate-400">
                          {item.hint && <span className="font-mono">{item.hint}</span>}
                          {isActive && <ArrowRight className="h-3.5 w-3.5 text-[#C2410C]" />}
                        </span>
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[10px] text-slate-500 dark:border-white/5 dark:bg-[#0B1526] dark:text-slate-400">
              <span>Use ↑↓ arrows and Enter to select</span>
              <span className="font-mono">SENTINEL Command</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
