import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { Menu, RefreshCw, Search } from 'lucide-react';
import type { ScreenId } from './types/database';
import { DatabaseProvider, useDatabase } from './store/DatabaseContext';
import { Sidebar } from './components/Sidebar';
import { CommandPalette } from './components/CommandPalette';
import { EASE_OUT_EXPO, ToastStack } from './components/ui/MotionPrimitives';
import { LoginScreen } from './screens/LoginScreen';
import { DisastersScreen } from './screens/DisastersScreen';
import { TeamsMissionsScreen } from './screens/TeamsMissionsScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { SheltersScreen } from './screens/SheltersScreen';
import { UsersAdminScreen } from './screens/UsersAdminScreen';
import { SqlAuditScreen } from './screens/SqlAuditScreen';

const SCREEN_TITLES: Record<ScreenId, string> = {
  disasters: 'Disasters',
  missions: 'Teams & Missions',
  reports: 'Reports',
  shelters: 'Shelters',
  users: 'Users & Roles',
  sql: 'Analytics & Audit',
};

const SentinelShell: React.FC = () => {
  const {
    currentUser,
    currentRole,
    syncing,
    refreshAll,
    toasts,
    dismissToast,
  } = useDatabase();

  const [activeScreen, setActiveScreen] = useState<ScreenId>('disasters');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Cmd/Ctrl + K command palette shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (currentUser) setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentUser]);

  const renderScreen = () => {
    switch (activeScreen) {
      case 'disasters':
        return <DisastersScreen />;
      case 'missions':
        return <TeamsMissionsScreen />;
      case 'reports':
        return <ReportsScreen />;
      case 'shelters':
        return <SheltersScreen />;
      case 'users':
        return <UsersAdminScreen />;
      case 'sql':
        return <SqlAuditScreen />;
    }
  };

  return (
    <>
      <AnimatePresence mode="wait">
        {!currentUser ? (
          <LoginScreen key="login" />
        ) : (
          <motion.div
            key="workspace"
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            className="flex min-h-screen w-full bg-[#F4F6F9] text-slate-900 transition-colors duration-200 dark:bg-[#08101E] dark:text-slate-100"
          >
            <Sidebar
              activeScreen={activeScreen}
              onSelect={setActiveScreen}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              mobileOpen={mobileMenuOpen}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />

            <div className="flex min-w-0 flex-1 flex-col">
              {/* Sleek Top Command Bar */}
              <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8 dark:border-white/8 dark:bg-[#0B1526]/85">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                    aria-label="Open menu"
                  >
                    <Menu className="h-5 w-5" />
                  </button>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="hidden sm:inline font-mono uppercase tracking-wider">
                      Sentinel
                    </span>
                    <span className="hidden sm:inline">/</span>
                    <span className="truncate font-bold text-slate-800 dark:text-white">
                      {SCREEN_TITLES[activeScreen]}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {/* Command Palette Button */}
                  <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-800 dark:border-white/10 dark:bg-[#0F1D32] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Quick search…</span>
                    <kbd className="hidden sm:inline rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 shadow-2xs ring-1 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10">
                      Ctrl K
                    </kbd>
                  </button>

                  {/* Sync / Refresh Live Data */}
                  <button
                    type="button"
                    onClick={() => void refreshAll()}
                    title="Refresh live data"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:bg-[#0F1D32] dark:text-slate-300 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin text-[#C2410C]' : ''}`} />
                    <span className="hidden md:inline">{syncing ? 'Syncing…' : 'Sync'}</span>
                  </button>

                  {/* Compact Role Pill */}
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1526] px-2.5 py-1 text-[10px] font-bold text-white dark:bg-white/10"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        currentRole?.can_admin
                          ? 'bg-[#EA580C]'
                          : currentRole?.can_write
                          ? 'bg-sky-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                    {currentRole?.role_name}
                  </span>
                </div>
              </header>

              {/* Animated Screen Viewport */}
              <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeScreen}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  >
                    {renderScreen()}
                  </motion.div>
                </AnimatePresence>
              </main>
            </div>

            <CommandPalette
              open={paletteOpen}
              onClose={() => setPaletteOpen(false)}
              onNavigate={setActiveScreen}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ToastStack
        toasts={toasts}
        showSqlBadges={false}
        onDismiss={dismissToast}
      />
    </>
  );
};

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DatabaseProvider>
        <SentinelShell />
      </DatabaseProvider>
    </MotionConfig>
  );
}

export default App;
