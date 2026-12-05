import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Compass,
  Flame,
  HeartPulse,
  LifeBuoy,
  Lock,
  Plus,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import type {
  MissionPriority,
  MissionStatus,
  TeamType,
} from '../types/database';
import { useDatabase } from '../store/DatabaseContext';
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  MissionStatusBadge,
  PriorityBadge,
  SegmentedTabs,
  SlideOverDrawer,
  SPRING_SNAPPY,
} from '../components/ui/MotionPrimitives';

export const TeamsMissionsScreen: React.FC = () => {
  const {
    db,
    currentRole,
    lastHighlightedId,
    assignMission,
    updateMission,
    completeMission,
    deleteMission,
    createTeam,
    toggleTeamAvailability,
  } = useDatabase();

  const canWrite = Boolean(currentRole?.can_write);
  const canDelete = Boolean(currentRole?.can_delete);

  const [view, setView] = useState<'split' | 'missions' | 'teams'>('split');
  const [missionFilter, setMissionFilter] = useState<'All' | MissionStatus>('All');

  // Assign Mission Drawer
  const [missionOpen, setMissionOpen] = useState(false);
  const [mName, setMName] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mDisasterId, setMDisasterId] = useState<number>(db.disasters[0]?.disaster_id ?? 1);
  const [mTeamId, setMTeamId] = useState<number>(db.response_teams[0]?.team_id ?? 1);
  const [mPriority, setMPriority] = useState<MissionPriority>('High');
  const [mStatus, setMStatus] = useState<MissionStatus>('In Progress');
  const [mProgress, setMProgress] = useState<number>(10);
  const [mStart, setMStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [mError, setMError] = useState<string | null>(null);
  const [mSaving, setMSaving] = useState(false);

  // Add Team Drawer
  const [teamOpen, setTeamOpen] = useState(false);
  const [tName, setTName] = useState('');
  const [tOrgId, setTOrgId] = useState<number>(db.organizations[0]?.organization_id ?? 1);
  const [tType, setTType] = useState<TeamType>('Rescue');
  const [tMembers, setTMembers] = useState('6');
  const [tAvail, setTAvail] = useState(true);
  const [tError, setTError] = useState<string | null>(null);
  const [tSaving, setTSaving] = useState(false);

  const filteredMissions = useMemo(() => {
    return db.missions.filter((m) =>
      missionFilter === 'All' ? true : m.status === missionFilter
    );
  }, [db.missions, missionFilter]);

  const inProgressCount = db.missions.filter((m) => m.status === 'In Progress').length;
  const completedCount = db.missions.filter((m) => m.status === 'Completed').length;
  const availTeams = db.response_teams.filter((t) => t.is_available).length;
  const totalPersonnel = db.response_teams.reduce((s, t) => s + t.members_count, 0);

  const openAssign = () => {
    setMName('');
    setMDesc('');
    setMDisasterId(db.disasters[0]?.disaster_id ?? 1);
    const firstAvail = db.response_teams.find((t) => t.is_available) ?? db.response_teams[0];
    setMTeamId(firstAvail?.team_id ?? 1);
    setMPriority('High');
    setMStatus('In Progress');
    setMProgress(10);
    setMStart(new Date().toISOString().slice(0, 10));
    setMError(null);
    setMissionOpen(true);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMError(null);
    setMSaving(true);
    try {
      const res = await assignMission({
        disaster_id: Number(mDisasterId),
        team_id: Number(mTeamId),
        mission_name: mName,
        description: mDesc,
        priority: mPriority,
        status: mStatus,
        progress: Number(mProgress),
        start_date: mStart || null,
        end_date: null,
      });
      if (!res.ok) {
        setMError(res.message);
        return;
      }
      setMissionOpen(false);
    } finally {
      setMSaving(false);
    }
  };

  const handleTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTError(null);
    setTSaving(true);
    try {
      const res = await createTeam({
        organization_id: Number(tOrgId),
        team_name: tName,
        team_type: tType,
        members_count: Number(tMembers),
        is_available: tAvail,
      });
      if (!res.ok) {
        setTError(res.message);
        return;
      }
      setTName('');
      setTeamOpen(false);
    } finally {
      setTSaving(false);
    }
  };

  const teamTypeMeta = (type: TeamType) => {
    switch (type) {
      case 'Medical':
        return {
          icon: <HeartPulse className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
          bg: 'bg-emerald-50 dark:bg-emerald-500/15',
        };
      case 'Fire':
        return {
          icon: <Flame className="h-4 w-4 text-red-600 dark:text-red-400" />,
          bg: 'bg-red-50 dark:bg-red-500/15',
        };
      case 'Rescue':
        return {
          icon: <LifeBuoy className="h-4 w-4 text-[#C2410C] dark:text-orange-400" />,
          bg: 'bg-orange-50 dark:bg-orange-500/15',
        };
      case 'Logistics':
        return {
          icon: <Truck className="h-4 w-4 text-sky-600 dark:text-sky-400" />,
          bg: 'bg-sky-50 dark:bg-sky-500/15',
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Teams &amp; Missions
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Dispatch response units and track live mission progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canWrite ? (
            <>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => {
                  setTOrgId(db.organizations[0]?.organization_id ?? 1);
                  setTError(null);
                  setTeamOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-white/10 dark:bg-[#0F1D32] dark:text-slate-200 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5 text-slate-500" />
                Add team
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={openAssign}
                disabled={db.disasters.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#C2410C]/25 hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Assign mission
              </motion.button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
              <Lock className="h-3.5 w-3.5" /> Read-only ({currentRole?.role_name})
            </span>
          )}
        </div>
      </div>

      {/* Compact Stats Bar */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <MiniStat label="In Progress" value={inProgressCount} tone="blue" />
        <MiniStat label="Completed" value={completedCount} tone="emerald" />
        <MiniStat
          label="Available Teams"
          value={availTeams}
          suffix={` / ${db.response_teams.length}`}
          tone="orange"
        />
        <MiniStat label="Active Personnel" value={totalPersonnel} tone="slate" />
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          layoutId="tmViewTabs"
          value={view}
          onChange={setView}
          options={[
            { value: 'split', label: 'Split Command View' },
            { value: 'missions', label: 'Missions Only', count: db.missions.length },
            { value: 'teams', label: 'Teams Roster', count: db.response_teams.length },
          ]}
        />

        {view !== 'teams' && (
          <SegmentedTabs
            layoutId="missionStatusTabs"
            value={missionFilter}
            onChange={setMissionFilter}
            options={[
              { value: 'All', label: 'All' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Completed', label: 'Completed' },
            ]}
          />
        )}
      </div>

      {/* Main Layout */}
      <div
        className={`grid grid-cols-1 gap-5 ${
          view === 'split' ? 'xl:grid-cols-12' : ''
        }`}
      >
        {/* Response Teams Column */}
        {(view === 'split' || view === 'teams') && (
          <motion.section
            layout
            className={view === 'split' ? 'xl:col-span-4 space-y-3' : 'space-y-3'}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Response Teams ({db.response_teams.length})
              </h2>
            </div>

            <div
              className={
                view === 'teams'
                  ? 'grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3'
                  : 'space-y-3'
              }
            >
              <AnimatePresence initial={false}>
                {db.response_teams.map((t, idx) => {
                  const org = db.organizations.find(
                    (o) => o.organization_id === t.organization_id
                  );
                  const activeMissions = db.missions.filter(
                    (m) =>
                      m.team_id === t.team_id &&
                      (m.status === 'In Progress' || m.status === 'Pending')
                  ).length;
                  const meta = teamTypeMeta(t.team_type);
                  const flashed =
                    lastHighlightedId?.table === 'teams' && lastHighlightedId.id === t.team_id;

                  return (
                    <motion.div
                      key={t.team_id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ delay: idx * 0.04, duration: 0.3, ease: EASE_OUT_EXPO }}
                      whileHover={{ y: -2 }}
                      className={`rounded-2xl border bg-white p-4 shadow-xs transition-all dark:bg-[#0F1D32] ${
                        flashed
                          ? 'border-[#C2410C] ring-2 ring-[#C2410C]/20'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.bg}`}
                          >
                            {meta.icon}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                              {t.team_name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {org?.organization_name} · {t.team_type}
                            </p>
                          </div>
                        </div>

                        <motion.button
                          whileTap={canWrite ? { scale: 0.92 } : undefined}
                          type="button"
                          disabled={!canWrite}
                          onClick={() => toggleTeamAvailability(t.team_id)}
                          title={canWrite ? 'Toggle availability' : 'Read-only'}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ring-1 ring-inset transition-colors ${
                            canWrite ? 'cursor-pointer' : 'cursor-default'
                          } ${
                            t.is_available
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'bg-orange-50 text-[#C2410C] ring-[#C2410C]/25 hover:bg-orange-100 dark:bg-orange-500/15 dark:text-orange-300'
                          }`}
                        >
                          {t.is_available ? 'Available' : 'Deployed'}
                        </motion.button>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-white/8 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Users className="h-3 w-3" /> {t.members_count} members
                        </span>
                        <span className="font-mono">
                          {activeMissions === 0
                            ? 'Standby (0 active)'
                            : `${activeMissions} active mission${activeMissions > 1 ? 's' : ''}`}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.section>
        )}

        {/* Missions Column */}
        {(view === 'split' || view === 'missions') && (
          <motion.section
            layout
            className={view === 'split' ? 'xl:col-span-8 space-y-3' : 'space-y-3'}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Active &amp; Scheduled Missions ({filteredMissions.length})
              </h2>
              <span className="font-mono text-[10px] text-slate-400">
                Drag slider to update progress
              </span>
            </div>

            {filteredMissions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-xs text-slate-400 dark:border-white/15 dark:bg-[#0F1D32]">
                <Compass className="mx-auto mb-2 h-6 w-6 opacity-50" />
                No missions in this status.
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence initial={false}>
                  {filteredMissions.map((m, idx) => {
                    const disaster = db.disasters.find((d) => d.disaster_id === m.disaster_id);
                    const team = db.response_teams.find((t) => t.team_id === m.team_id);
                    const isDone = m.status === 'Completed';
                    const flashed =
                      lastHighlightedId?.table === 'missions' &&
                      lastHighlightedId.id === m.mission_id;

                    return (
                      <motion.div
                        key={m.mission_id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: idx * 0.035, duration: 0.28 }}
                        className={`relative overflow-hidden rounded-2xl border bg-white p-5 shadow-xs transition-all dark:bg-[#0F1D32] ${
                          flashed
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[10px] font-bold text-slate-400">
                                #M-{m.mission_id}
                              </span>
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                {m.mission_name}
                              </h3>
                              <PriorityBadge priority={m.priority} />
                              <MissionStatusBadge status={m.status} />
                            </div>
                            {m.description && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                                {m.description}
                              </p>
                            )}
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>
                                Incident:{' '}
                                <strong className="text-slate-800 dark:text-slate-200">
                                  {disaster?.title ?? `#${m.disaster_id}`}
                                </strong>
                              </span>
                              <span>·</span>
                              <span>
                                Unit:{' '}
                                <strong className="text-slate-800 dark:text-slate-200">
                                  {team?.team_name ?? `#${m.team_id}`}
                                </strong>
                              </span>
                              {m.start_date && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono">Started {m.start_date}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {canWrite && !isDone && (
                              <motion.button
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.94 }}
                                transition={SPRING_SNAPPY}
                                type="button"
                                onClick={() => completeMission(m.mission_id)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm shadow-emerald-600/25 hover:bg-emerald-700 cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Complete
                              </motion.button>
                            )}
                            {isDone && (
                              <motion.span
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={SPRING_SNAPPY}
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Done {m.end_date ?? ''}
                              </motion.span>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deleteMission(m.mission_id)}
                                title="Delete mission"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Interactive Animated Progress Track */}
                        <div className="mt-4">
                          <div className="mb-1.5 flex items-center justify-between text-[11px]">
                            <span className="font-medium text-slate-500 dark:text-slate-400">
                              Mission Progress
                            </span>
                            <span
                              className={`font-mono font-bold tabular-nums ${
                                isDone
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-[#C2410C] dark:text-orange-300'
                              }`}
                            >
                              {m.progress}%
                            </span>
                          </div>
                          <div className="relative flex items-center">
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/8">
                              <motion.div
                                animate={{ width: `${m.progress}%` }}
                                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                                className={`h-full rounded-full ${
                                  isDone
                                    ? 'bg-emerald-500'
                                    : m.status === 'In Progress'
                                    ? 'bg-gradient-to-r from-[#C2410C] to-[#EA580C] progress-striped'
                                    : 'bg-amber-500'
                                }`}
                              />
                            </div>
                            {canWrite && !isDone && (
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={m.progress}
                                aria-label={`Progress for ${m.mission_name}`}
                                onChange={(e) =>
                                  updateMission(m.mission_id, {
                                    progress: Number(e.target.value),
                                  })
                                }
                                className="sentinel-slider absolute inset-0 w-full opacity-85 hover:opacity-100 focus:opacity-100 transition-opacity"
                              />
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </motion.section>
        )}
      </div>

      {/* Assign Mission Drawer */}
      <SlideOverDrawer
        open={missionOpen}
        onClose={() => setMissionOpen(false)}
        title="Assign New Mission"
        subtitle="Dispatches a response team to an active disaster incident."
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Mission Name *
            </label>
            <input
              required
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              placeholder="e.g. Clear East Bridge Drainage"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Disaster *
            </label>
            <select
              value={mDisasterId}
              onChange={(e) => setMDisasterId(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            >
              {db.disasters.map((d) => (
                <option key={d.disaster_id} value={d.disaster_id}>
                  #{d.disaster_id} {d.title} ({d.severity} · {d.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Response Team *
            </label>
            <select
              value={mTeamId}
              onChange={(e) => setMTeamId(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            >
              {db.response_teams.map((t) => (
                <option key={t.team_id} value={t.team_id}>
                  {t.team_name} ({t.team_type} · {t.members_count} members —{' '}
                  {t.is_available ? 'Available' : 'Deployed'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Brief / Description
            </label>
            <textarea
              rows={3}
              value={mDesc}
              onChange={(e) => setMDesc(e.target.value)}
              placeholder="Equipment required, coordinates, or safety notes..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Priority
              </label>
              <select
                value={mPriority}
                onChange={(e) => setMPriority(e.target.value as MissionPriority)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                {(['Low', 'Medium', 'High', 'Urgent'] as MissionPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Initial Status
              </label>
              <select
                value={mStatus}
                onChange={(e) => setMStatus(e.target.value as MissionStatus)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Start Date
              </label>
              <input
                type="date"
                value={mStart}
                onChange={(e) => setMStart(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Initial Progress: <span className="font-mono text-[#C2410C]">{mProgress}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={95}
                step={5}
                value={mProgress}
                onChange={(e) => setMProgress(Number(e.target.value))}
                className="mt-3 w-full accent-[#C2410C]"
              />
            </div>
          </div>

          {mError && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
              {mError}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => setMissionOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={mSaving}
              className="rounded-xl bg-[#C2410C] px-5 py-2 text-xs font-bold text-white shadow-md shadow-[#C2410C]/25 hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
            >
              {mSaving ? 'Dispatching…' : 'Dispatch mission'}
            </motion.button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Add Team Drawer */}
      <SlideOverDrawer
        open={teamOpen}
        onClose={() => setTeamOpen(false)}
        title="Register Response Team"
        subtitle="Add a new emergency unit under an organization."
      >
        <form onSubmit={handleTeamSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Team Name *
            </label>
            <input
              required
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              placeholder="e.g. Bravo Search Unit"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Organization *
            </label>
            <select
              value={tOrgId}
              onChange={(e) => setTOrgId(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            >
              {db.organizations.map((o) => (
                <option key={o.organization_id} value={o.organization_id}>
                  {o.organization_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Specialty
              </label>
              <select
                value={tType}
                onChange={(e) => setTType(e.target.value as TeamType)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                {(['Rescue', 'Medical', 'Fire', 'Logistics'] as TeamType[]).map((tt) => (
                  <option key={tt} value={tt}>
                    {tt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Members (≥ 1)
              </label>
              <input
                type="number"
                min={1}
                required
                value={tMembers}
                onChange={(e) => setTMembers(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={tAvail}
              onChange={(e) => setTAvail(e.target.checked)}
              className="h-4 w-4 rounded accent-[#C2410C]"
            />
            Mark immediately available for dispatch
          </label>

          {tError && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
              {tError}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => setTeamOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={tSaving}
              className="rounded-xl bg-[#C2410C] px-5 py-2 text-xs font-bold text-white hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
            >
              {tSaving ? 'Adding…' : 'Add team'}
            </motion.button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};

const MiniStat: React.FC<{
  label: string;
  value: number;
  suffix?: string;
  tone: 'blue' | 'emerald' | 'orange' | 'slate';
}> = ({ label, value, suffix = '', tone }) => {
  const color = {
    blue: 'text-blue-600 dark:text-blue-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    orange: 'text-[#C2410C] dark:text-orange-400',
    slate: 'text-slate-900 dark:text-white',
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-extrabold ${color}`}>
        <AnimatedNumber value={value} suffix={suffix} />
      </p>
    </div>
  );
};
