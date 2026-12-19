import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeCheck,
  Clock,
  FilePlus2,
  HeartHandshake,
  Search,
  Trash2,
} from 'lucide-react';
import { useDatabase } from '../store/DatabaseContext';
import {
  AnimatedNumber,
  SegmentedTabs,
  SlideOverDrawer,
  SPRING_SNAPPY,
} from '../components/ui/MotionPrimitives';

export const ReportsScreen: React.FC = () => {
  const {
    db,
    currentRole,
    currentUser,
    lastHighlightedId,
    getRole,
    getUser,
    logReport,
    verifyReport,
    deleteReport,
  } = useDatabase();

  const canWrite = Boolean(currentRole?.can_write);
  const canDelete = Boolean(currentRole?.can_delete);

  const [filter, setFilter] = useState<'all' | 'unverified' | 'verified'>('all');
  const [search, setSearch] = useState('');

  // New report drawer
  const [open, setOpen] = useState(false);
  const [disasterId, setDisasterId] = useState<number>(db.disasters[0]?.disaster_id ?? 1);
  const [missionId, setMissionId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rescued, setRescued] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const verifiedCount = db.reports.filter((r) => r.is_verified).length;
  const unverifiedCount = db.reports.length - verifiedCount;
  const totalRescued = db.reports.reduce((s, r) => s + r.people_rescued, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.reports
      .filter((r) => {
        if (filter === 'verified' && !r.is_verified) return false;
        if (filter === 'unverified' && r.is_verified) return false;
        if (!q) return true;
        const dis = db.disasters.find((d) => d.disaster_id === r.disaster_id);
        const rep = getUser(r.reporter_id);
        return (
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          (dis?.title.toLowerCase().includes(q) ?? false) ||
          (rep?.full_name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.report_date.localeCompare(a.report_date) || b.report_id - a.report_id);
  }, [db.reports, db.disasters, filter, search, getUser]);

  const missionsForDisaster = useMemo(
    () => db.missions.filter((m) => m.disaster_id === Number(disasterId)),
    [db.missions, disasterId]
  );

  const openNew = () => {
    setDisasterId(db.disasters[0]?.disaster_id ?? 1);
    setMissionId('');
    setTitle('');
    setDescription('');
    setRescued('0');
    setError(null);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await logReport({
        disaster_id: Number(disasterId),
        mission_id: missionId ? Number(missionId) : null,
        title,
        description,
        people_rescued: Number(rescued),
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Field &amp; Citizen Reports
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Field updates and public incident reports. Authorized staff can review and verify incoming submissions.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          type="button"
          disabled={db.disasters.length === 0}
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#C2410C]/25 hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer"
        >
          <FilePlus2 className="h-4 w-4" />
          New report
        </motion.button>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Verified Reports
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            <AnimatedNumber value={verifiedCount} />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Awaiting Verification
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#C2410C] dark:text-orange-400">
            <AnimatedNumber value={unverifiedCount} />
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Total People Rescued
          </p>
          <p className="mt-1 flex items-center gap-2 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
            <HeartHandshake className="h-5 w-5 text-emerald-500" />
            <AnimatedNumber value={totalRescued} />
          </p>
        </div>
      </div>

      {/* Filter Bar + Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
          <SegmentedTabs
            layoutId="reportFilterTabs"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All Reports', count: db.reports.length },
              { value: 'unverified', label: 'Unverified', count: unverifiedCount },
              { value: 'verified', label: 'Verified', count: verifiedCount },
            ]}
          />

          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search report, disaster, reporter..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#C2410C] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B1526] dark:text-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0B1526]/70 dark:text-slate-400">
                <th className="px-4 py-3">Report</th>
                <th className="px-4 py-3">Disaster / Mission</th>
                <th className="px-4 py-3">Reporter &amp; Role</th>
                <th className="px-4 py-3 text-right">Rescued</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              <AnimatePresence initial={false}>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No reports found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r, idx) => {
                    const dis = db.disasters.find((d) => d.disaster_id === r.disaster_id);
                    const mis = r.mission_id
                      ? db.missions.find((m) => m.mission_id === r.mission_id)
                      : null;
                    const reporter = getUser(r.reporter_id);
                    const repRole = reporter ? getRole(reporter.role_id) : undefined;
                    const verifier = getUser(r.verified_by);
                    const flashed =
                      lastHighlightedId?.table === 'reports' &&
                      lastHighlightedId.id === r.report_id;

                    return (
                      <motion.tr
                        key={r.report_id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.24, delay: Math.min(idx * 0.03, 0.2) }}
                        className={`transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.04] ${
                          flashed ? 'bg-emerald-50/90 dark:bg-emerald-500/15' : ''
                        }`}
                      >
                        <td className="max-w-xs px-4 py-3.5">
                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 font-mono text-[10px] font-bold text-slate-400">
                              #{r.report_id}
                            </span>
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">{r.title}</p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                                {r.description}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {dis?.title ?? `#${r.disaster_id}`}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {mis ? `Mission: ${mis.mission_name}` : 'General report (no mission)'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {reporter?.full_name ?? `User #${r.reporter_id}`}
                          </p>
                          <span
                            className={`mt-0.5 inline-flex rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                              repRole?.role_name === 'Admin'
                                ? 'bg-orange-100 text-[#C2410C] dark:bg-orange-500/20 dark:text-orange-300'
                                : repRole?.role_name === 'Employee'
                                ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            }`}
                          >
                            {repRole?.role_name ?? 'User'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {r.people_rescued > 0 ? `+${r.people_rescued}` : '0'}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {r.report_date}
                        </td>
                        <td className="px-4 py-3.5">
                          {r.is_verified ? (
                            <motion.div
                              key={`v-${r.report_id}`}
                              initial={{ scale: 0.72, rotate: -6, opacity: 0 }}
                              animate={{ scale: 1, rotate: 0, opacity: 1 }}
                              transition={SPRING_SNAPPY}
                            >
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300">
                                <BadgeCheck className="h-3.5 w-3.5" />
                                Verified
                              </span>
                              {verifier && (
                                <p className="mt-0.5 text-[10px] text-slate-400">
                                  by {verifier.username}
                                </p>
                              )}
                            </motion.div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300">
                              <Clock className="h-3 w-3" />
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {!r.is_verified && canWrite && (
                              <motion.button
                                whileHover={{ scale: 1.04 }}
                                whileTap={{ scale: 0.93 }}
                                transition={SPRING_SNAPPY}
                                type="button"
                                onClick={() => verifyReport(r.report_id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0B1526] px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
                              >
                                <BadgeCheck className="h-3 w-3" />
                                Verify
                              </motion.button>
                            )}
                            {!r.is_verified && !canWrite && (
                              <span className="text-[10px] italic text-slate-400">
                                Needs staff
                              </span>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deleteReport(r.report_id)}
                                title="Delete report"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>

      {/* New Report Drawer */}
      <SlideOverDrawer
        open={open}
        onClose={() => setOpen(false)}
        title="Submit Field Report"
        subtitle={`Filing as ${currentUser?.full_name} (${currentRole?.role_name}).`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Disaster *
            </label>
            <select
              value={disasterId}
              onChange={(e) => {
                setDisasterId(Number(e.target.value));
                setMissionId('');
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            >
              {db.disasters.map((d) => (
                <option key={d.disaster_id} value={d.disaster_id}>
                  #{d.disaster_id} {d.title} ({d.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Linked Mission (optional)
            </label>
            <select
              value={missionId}
              onChange={(e) => setMissionId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            >
              <option value="">None — General situation report</option>
              {missionsForDisaster.map((m) => (
                <option key={m.mission_id} value={m.mission_id}>
                  #M-{m.mission_id} {m.mission_name} ({m.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Report Title *
            </label>
            <input
              required
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Second evacuation wave completed"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Description *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe exact situation, hazards, or evacuees..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              People Rescued
            </label>
            <input
              type="number"
              value={rescued}
              onChange={(e) => setRescued(e.target.value)}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:outline-none dark:bg-[#0F1D32] dark:text-white ${
                Number(rescued) < 0
                  ? 'border-red-500 ring-2 ring-red-500/20'
                  : 'border-slate-300 focus:border-[#C2410C] dark:border-white/15'
              }`}
            />
            {Number(rescued) < 0 && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">
                People rescued cannot be negative.
              </p>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#C2410C] px-5 py-2 text-xs font-bold text-white shadow-md shadow-[#C2410C]/25 hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Submitting…' : 'Log report'}
            </motion.button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
