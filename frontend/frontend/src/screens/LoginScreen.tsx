import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useDatabase } from '../store/DatabaseContext';
import { CyprusMap } from '../components/CyprusMap';
import { AnimatedNumber, EASE_OUT_EXPO, SPRING_SNAPPY } from '../components/ui/MotionPrimitives';

export const LoginScreen: React.FC = () => {
  const { db, isConfigured, loading, connectionError, login, refreshAll } = useDatabase();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const activeCount = db.disasters.filter((d) => d.status === 'Active').length;
  const openShelters = db.shelters.filter((s) => s.status === 'Open').length;
  const totalTeams = db.response_teams.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await login(username, password);
      if (!res.ok) {
        setError(res.message);
        setShakeKey((k) => k + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
      className="flex min-h-screen w-full flex-col lg:flex-row bg-[#0B1526]"
    >
      {/* Left Cinematic Command Panel */}
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-[#0B1526] p-7 sm:p-10 lg:p-12 text-white tactical-grid">
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#C2410C]/20 blur-[100px]" />
        <div className="pointer-events-none absolute right-0 bottom-0 h-96 w-96 rounded-full bg-sky-500/10 blur-[120px]" />

        {/* Top Brand Row */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="relative z-10 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EA580C] to-[#9A3412] shadow-xl shadow-[#C2410C]/35 ring-1 ring-white/20">
              <ShieldAlert className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight">SENTINEL</span>
              <p className="text-xs text-slate-400">Disaster Management Command System</p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-[11px] font-medium text-slate-300 ring-1 ring-white/10">
            <span className="relative flex h-2 w-2">
              {isConfigured && !connectionError && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  !isConfigured || connectionError
                    ? 'bg-amber-400'
                    : loading
                    ? 'bg-sky-400'
                    : 'bg-emerald-400'
                }`}
              />
            </span>
            {!isConfigured
              ? 'Setup Required'
              : loading
              ? 'Connecting…'
              : connectionError
              ? 'Connection Issue'
              : 'System Online · Live'}
          </div>
        </motion.div>

        {/* Center Hero Copy + Live Radar Map */}
        <div className="relative z-10 my-8 lg:my-0 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.55, ease: EASE_OUT_EXPO }}
            className="max-w-xl"
          >
            <p className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#FB923C]">
              Emergency Operations Platform
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.1] tracking-tight text-white">
              Coordinate rapid response across{' '}
              <span className="bg-gradient-to-r from-[#FB923C] to-[#EA580C] bg-clip-text text-transparent">
                every incident.
              </span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300/90">
              Real-time tracking for disasters, dispatch missions, field reports, and automated
              shelter capacity monitoring with role-based access control.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.6, ease: EASE_OUT_EXPO }}
            className="overflow-hidden rounded-2xl border border-white/10 shadow-2xl shadow-black/40"
          >
            <CyprusMap
              disasters={db.disasters}
              locations={db.locations}
              shelters={db.shelters}
              variant="hero"
              className="aspect-[16/8.6] max-h-[290px] w-full"
            />
          </motion.div>
        </div>

        {/* Live Telemetry Strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, duration: 0.5, ease: EASE_OUT_EXPO }}
          className="relative z-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-5"
        >
          <div className="rounded-xl bg-white/[0.04] px-3.5 py-2.5 ring-1 ring-white/8">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Active Alerts
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-[#FB923C]">
              <AnimatedNumber value={activeCount} />
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.04] px-3.5 py-2.5 ring-1 ring-white/8">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Response Teams
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-white">
              <AnimatedNumber value={totalTeams} />
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.04] px-3.5 py-2.5 ring-1 ring-white/8">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Open Shelters
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold text-emerald-400">
              <AnimatedNumber value={openShelters} />
            </p>
          </div>
        </motion.div>
      </div>

      {/* Right Authentication Surface */}
      <div className="flex w-full lg:w-[490px] shrink-0 flex-col justify-center bg-[#F4F6F9] px-6 py-10 sm:px-12 text-slate-900">
        <motion.div
          key={shakeKey}
          initial={shakeKey > 0 ? { x: 0 } : { opacity: 0, y: 18 }}
          animate={
            shakeKey > 0 ? { x: [0, -10, 10, -7, 7, -3, 3, 0] } : { opacity: 1, y: 0 }
          }
          transition={
            shakeKey > 0
              ? { duration: 0.42 }
              : { duration: 0.48, delay: 0.08, ease: EASE_OUT_EXPO }
          }
          className="mx-auto w-full max-w-sm"
        >
          <div className="mb-7">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-semibold text-[#C2410C]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Role-Based Access
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Sign in to Sentinel
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter your operator username or email and password to continue.
            </p>
          </div>

          {!isConfigured && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">Configuration key missing</p>
                  <p className="mt-0.5 leading-relaxed text-amber-800">
                    Open <code className="font-mono font-semibold">src/config/supabaseConfig.ts</code>{' '}
                    (or set <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>) and paste your
                    public anon key to enable live sign-in.
                  </p>
                </div>
              </div>
            </div>
          )}

          {isConfigured && connectionError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <p className="leading-relaxed">{connectionError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void refreshAll()}
                  className="shrink-0 rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-red-700 ring-1 ring-red-200 hover:bg-red-100 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Username or Email
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter username or email"
                  autoComplete="username"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm font-medium text-slate-900 shadow-xs transition-all placeholder:text-slate-400 focus:border-[#C2410C] focus:ring-4 focus:ring-[#C2410C]/12 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-11 pl-10 text-sm font-medium text-slate-900 shadow-xs transition-all placeholder:text-slate-400 focus:border-[#C2410C] focus:ring-4 focus:ring-[#C2410C]/12 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: -4 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING_SNAPPY}
              type="submit"
              disabled={submitting || !isConfigured}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#C2410C] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-[#C2410C]/25 transition-colors hover:bg-[#9A3412] disabled:opacity-55 cursor-pointer"
            >
              <span>{submitting ? 'Verifying credentials…' : 'Enter Command Center'}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </motion.button>
          </form>

          <p className="mt-8 text-center text-[11px] text-slate-400">
            Sentinel Disaster Management Platform
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
};
