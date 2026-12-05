import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileCheck2,
  LogOut,
  Moon,
  ShieldAlert,
  Sun,
  Users,
  X,
} from 'lucide-react';
import type { ScreenId } from '../types/database';
import { useDatabase } from '../store/DatabaseContext';
import { SPRING_SNAPPY } from './ui/MotionPrimitives';

export const Sidebar: React.FC<{
  activeScreen: ScreenId;
  onSelect: (s: ScreenId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}> = ({
  activeScreen,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { db, currentUser, currentRole, darkMode, setDarkMode, logout } = useDatabase();

  const activeDisasters = db.disasters.filter((d) => d.status === 'Active').length;
  const openMissions = db.missions.filter(
    (m) => m.status === 'Pending' || m.status === 'In Progress'
  ).length;
  const pendingReports = db.reports.filter((r) => !r.is_verified).length;
  const fullShelters = db.shelters.filter((s) => s.status === 'Full').length;

  const navItems: {
    id: ScreenId;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
    badgeTone?: 'orange' | 'red' | 'slate';
    section: 'core' | 'system';
  }[] = [
    {
      id: 'disasters',
      label: 'Disasters',
      icon: AlertTriangle,
      badge: activeDisasters || undefined,
      badgeTone: 'orange',
      section: 'core',
    },
    {
      id: 'missions',
      label: 'Teams & Missions',
      icon: Compass,
      badge: openMissions || undefined,
      badgeTone: 'slate',
      section: 'core',
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: FileCheck2,
      badge: pendingReports || undefined,
      badgeTone: 'orange',
      section: 'core',
    },
    {
      id: 'shelters',
      label: 'Shelters',
      icon: Building2,
      badge: fullShelters || undefined,
      badgeTone: 'red',
      section: 'core',
    },
    {
      id: 'users',
      label: 'Users & Roles',
      icon: Users,
      section: 'system',
    },
    {
      id: 'sql',
      label: 'Analytics & Audit',
      icon: BarChart3,
      badge: db.audit_log.length,
      badgeTone: 'slate',
      section: 'system',
    },
  ];

  const renderContent = (isMobile = false) => {
    const isNarrow = collapsed && !isMobile;
    return (
      <div className="flex h-full flex-col bg-[#0B1526] text-slate-200 select-none">
        {/* Brand Header */}
        <div
          className={`flex h-16 items-center border-b border-white/8 ${
            isNarrow ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <motion.div
              whileHover={{ scale: 1.06, rotate: -3 }}
              whileTap={{ scale: 0.95 }}
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#EA580C] to-[#9A3412] shadow-lg shadow-[#C2410C]/30 ring-1 ring-white/20"
            >
              <ShieldAlert className="h-5 w-5 text-white" />
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-300 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white ring-2 ring-[#0B1526]" />
              </span>
            </motion.div>
            {!isNarrow && (
              <motion.div
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className="min-w-0"
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-extrabold tracking-tight text-white">
                    SENTINEL
                  </span>
                  <span className="rounded bg-[#C2410C]/25 px-1.5 py-0.5 font-mono text-[9px] font-bold text-orange-300 ring-1 ring-[#C2410C]/40">
                    OPS
                  </span>
                </div>
                <p className="truncate text-[10px] font-medium text-slate-400">
                  Emergency Operations
                </p>
              </motion.div>
            )}
          </div>
          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !isNarrow && (
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Collapse sidebar"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
          {(['core', 'system'] as const).map((sec) => (
            <div key={sec}>
              {!isNarrow && (
                <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  {sec === 'core' ? 'Operations' : 'Administration'}
                </p>
              )}
              <div className="space-y-1">
                {navItems
                  .filter((i) => i.section === sec)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = activeScreen === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelect(item.id);
                          if (isMobile) onCloseMobile();
                        }}
                        title={isNarrow ? item.label : undefined}
                        className={`group relative flex w-full items-center rounded-xl transition-colors cursor-pointer ${
                          isNarrow ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2.5'
                        } ${
                          active
                            ? 'text-white'
                            : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={isMobile ? 'activeNavMobile' : 'activeNavDesktop'}
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#C2410C]/25 via-[#C2410C]/14 to-transparent ring-1 ring-inset ring-[#C2410C]/35"
                          >
                            <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-[#EA580C] shadow-[0_0_10px_#EA580C]" />
                          </motion.span>
                        )}
                        <span className="relative z-10 flex items-center gap-3">
                          <Icon
                            className={`h-[18px] w-[18px] transition-transform duration-150 group-hover:scale-105 ${
                              active ? 'text-[#FB923C]' : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                          />
                          {!isNarrow && (
                            <span className="text-[13px] font-semibold tracking-tight">
                              {item.label}
                            </span>
                          )}
                        </span>
                        {!isNarrow && item.badge !== undefined && (
                          <motion.span
                            key={`${item.id}-${item.badge}`}
                            initial={{ scale: 0.8 }}
                            animate={{ scale: 1 }}
                            className={`relative z-10 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                              item.badgeTone === 'orange'
                                ? 'bg-[#C2410C] text-white'
                                : item.badgeTone === 'red'
                                ? 'bg-red-600 text-white'
                                : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {item.badge}
                          </motion.span>
                        )}
                        {isNarrow && item.badge !== undefined && item.badgeTone !== 'slate' && (
                          <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-[#EA580C] ring-2 ring-[#0B1526]" />
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Controls: Theme + Collapse + User Profile */}
        <div className="border-t border-white/8 p-2.5 space-y-2">
          {isNarrow ? (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleCollapse}
                title="Expand sidebar"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/8 hover:text-white cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                title="Toggle Dark Mode"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/8 hover:text-white cursor-pointer"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="flex w-full items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {darkMode ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-sky-300" />
                )}
                {darkMode ? 'Light Workspace' : 'Dark Command Mode'}
              </span>
              <span
                className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                  darkMode ? 'bg-[#C2410C] justify-end' : 'bg-slate-600 justify-start'
                }`}
              >
                <motion.span layout className="h-3 w-3 rounded-full bg-white shadow" />
              </span>
            </button>
          )}

          {/* Active User Card */}
          {currentUser && currentRole && (
            <div
              className={`flex items-center rounded-xl bg-[#122038] ring-1 ring-white/8 ${
                isNarrow ? 'justify-center p-2' : 'justify-between p-2.5'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C2410C]/25 font-mono text-xs font-bold text-orange-300 ring-1 ring-[#C2410C]/40">
                  {currentUser.full_name
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                {!isNarrow && (
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">
                      {currentUser.full_name}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-block h-1.5 w-1.5 rounded-full ${
                          currentRole.can_admin
                            ? 'bg-[#EA580C]'
                            : currentRole.can_write
                            ? 'bg-sky-400'
                            : 'bg-emerald-400'
                        }`}
                      />
                      <span className="text-[10px] font-medium text-slate-400">
                        {currentRole.role_name} · {currentUser.username}
                      </span>
                    </div>
                  </div>
                )}
              </div>
              {!isNarrow && (
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop animated collapsible sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 256 }}
        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
        className="hidden lg:block h-screen sticky top-0 shrink-0 border-r border-slate-900/20 shadow-xl z-30"
      >
        {renderContent(false)}
      </motion.aside>

      {/* Mobile slide-in sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-[#060D19]/65 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 35 }}
              className="relative z-10 h-full w-72 shadow-2xl"
            >
              {renderContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
