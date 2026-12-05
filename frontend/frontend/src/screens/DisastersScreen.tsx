import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Building2,
  Calendar,
  ChevronRight,
  Compass,
  Edit3,
  Eye,
  FileCheck2,
  HeartHandshake,
  Lock,
  Map as MapIcon,
  MapPin,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import type { Disaster, DisasterStatus, SeverityLevel } from '../types/database';
import { fnCoords, useDatabase } from '../store/DatabaseContext';
import {
  AnimatedNumber,
  DisasterStatusBadge,
  EASE_OUT_EXPO,
  MissionStatusBadge,
  SegmentedTabs,
  SeverityBadge,
  SlideOverDrawer,
  SPRING_SNAPPY,
  SpringModal,
} from '../components/ui/MotionPrimitives';
import { CyprusMap } from '../components/CyprusMap';

export const DisastersScreen: React.FC = () => {
  const {
    db,
    currentRole,
    lastHighlightedId,
    createDisaster,
    updateDisaster,
    deleteDisasterSecure,
    fnCityReport,
    getUser,
  } = useDatabase();

  const [statusFilter, setStatusFilter] = useState<'All' | DisasterStatus>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');
  const [search, setSearch] = useState('');
  const [showMap, setShowMap] = useState(true);

  // Drawers & Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Disaster | null>(null);
  const [inspecting, setInspecting] = useState<Disaster | null>(null);
  const [deleting, setDeleting] = useState<Disaster | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [typeId, setTypeId] = useState<number>(1);
  const [locationId, setLocationId] = useState<number>(1);
  const [orgId, setOrgId] = useState<number>(1);
  const [severity, setSeverity] = useState<SeverityLevel>('High');
  const [status, setStatus] = useState<DisasterStatus>('Active');
  const [affected, setAffected] = useState<string>('100');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canWrite = Boolean(currentRole?.can_write);
  const canDelete = Boolean(currentRole?.can_delete);

  // Live KPI metrics
  const activeCount = db.disasters.filter((d) => d.status === 'Active').length;
  const totalAffected = db.disasters.reduce((s, d) => s + d.affected_people, 0);
  const totalRescued = db.reports.reduce((s, r) => s + r.people_rescued, 0);
  const totalCapacity = db.shelters.reduce((s, sh) => s + sh.capacity, 0);
  const totalOccupied = db.shelters.reduce((s, sh) => s + sh.current_occupancy, 0);
  const shelterPct = totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.disasters
      .filter((d) => {
        if (statusFilter !== 'All' && d.status !== statusFilter) return false;
        if (severityFilter !== 'All' && d.severity !== severityFilter) return false;
        if (!q) return true;
        const loc = db.locations.find((l) => l.location_id === d.location_id);
        const dt = db.disaster_types.find((t) => t.type_id === d.type_id);
        return (
          d.title.toLowerCase().includes(q) ||
          (loc?.city.toLowerCase().includes(q) ?? false) ||
          (loc?.location_name.toLowerCase().includes(q) ?? false) ||
          (dt?.type_name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.start_date.localeCompare(a.start_date));
  }, [db.disasters, db.locations, db.disaster_types, statusFilter, severityFilter, search]);

  const openNewForm = () => {
    setEditing(null);
    setTitle('');
    setTypeId(db.disaster_types[0]?.type_id ?? 1);
    setLocationId(db.locations[0]?.location_id ?? 1);
    setOrgId(db.organizations[0]?.organization_id ?? 1);
    setSeverity('High');
    setStatus('Active');
    setAffected('0');
    setStartDate(new Date().toISOString().slice(0, 10));
    setEndDate('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (d: Disaster) => {
    setEditing(d);
    setTitle(d.title);
    setTypeId(d.type_id);
    setLocationId(d.location_id);
    setOrgId(d.organization_id);
    setSeverity(d.severity);
    setStatus(d.status);
    setAffected(String(d.affected_people));
    setStartDate(d.start_date);
    setEndDate(d.end_date ?? '');
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const numAffected = Number(affected);
    if (Number.isNaN(numAffected)) {
      setFormError('Affected people must be a valid number.');
      return;
    }
    const payload = {
      title,
      type_id: Number(typeId),
      location_id: Number(locationId),
      organization_id: Number(orgId),
      severity,
      status,
      affected_people: numAffected,
      start_date: startDate,
      end_date: endDate.trim() ? endDate.trim() : null,
    };
    setSaving(true);
    try {
      const res = editing
        ? await updateDisaster(editing.disaster_id, payload)
        : await createDisaster(payload);
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      setFormOpen(false);
      if (inspecting && editing && inspecting.disaster_id === editing.disaster_id) {
        setInspecting({ ...editing, ...payload });
      }
    } finally {
      setSaving(false);
    }
  };

  const dateConstraintBad = Boolean(endDate && startDate && endDate < startDate);
  const affectedConstraintBad = Number(affected) < 0;

  const severityCounts = useMemo(() => {
    const levels: SeverityLevel[] = ['Critical', 'High', 'Moderate', 'Low'];
    const max = Math.max(
      1,
      ...levels.map((lv) => db.disasters.filter((d) => d.severity === lv).length)
    );
    return levels.map((lv) => {
      const count = db.disasters.filter((d) => d.severity === lv).length;
      return { level: lv, count, pct: (count / max) * 100 };
    });
  }, [db.disasters]);

  const deleteCascadeStats = useMemo(() => {
    if (!deleting) return { missions: 0, reports: 0 };
    return {
      missions: db.missions.filter((m) => m.disaster_id === deleting.disaster_id).length,
      reports: db.reports.filter((r) => r.disaster_id === deleting.disaster_id).length,
    };
  }, [deleting, db.missions, db.reports]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Disasters &amp; Incident Command
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Monitor and coordinate active incidents, locations, and lead organizations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-[#0F1D32] dark:text-slate-200 dark:hover:bg-[#152540] cursor-pointer"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#C2410C]" />
            {showMap ? 'Hide Map' : 'Show Map'}
          </motion.button>

          {canWrite ? (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#C2410C]/25 transition-colors hover:bg-[#9A3412] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New disaster
            </motion.button>
          ) : (
            <span
              title="Only Employee and Admin roles can add disasters"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400"
            >
              <Lock className="h-3.5 w-3.5" />
              Read-only ({currentRole?.role_name})
            </span>
          )}
        </div>
      </div>

      {/* 4 Animated KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          index={0}
          label="Active Disasters"
          value={activeCount}
          sub={`${db.disasters.length} total recorded`}
          icon={<AlertTriangle className="h-4 w-4 text-[#C2410C]" />}
          accent="orange"
          pulse={activeCount > 0}
        />
        <KpiCard
          index={1}
          label="People Affected"
          value={totalAffected}
          sub="Across all incidents"
          icon={<Users className="h-4 w-4 text-sky-600 dark:text-sky-400" />}
          accent="blue"
        />
        <KpiCard
          index={2}
          label="People Rescued"
          value={totalRescued}
          sub={`From ${db.reports.length} field report(s)`}
          icon={<HeartHandshake className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
          accent="emerald"
        />
        <KpiCard
          index={3}
          label="Shelter Occupancy"
          value={shelterPct}
          suffix="%"
          sub={`${totalOccupied.toLocaleString()} / ${totalCapacity.toLocaleString()} beds`}
          icon={<Building2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
          accent="amber"
        />
      </div>

      {/* Collapsible Live Cyprus Operational Map + Severity Mix */}
      <AnimatePresence initial={false}>
        {showMap && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <CyprusMap
                  disasters={db.disasters}
                  locations={db.locations}
                  shelters={db.shelters}
                  selectedDisasterId={inspecting?.disaster_id ?? null}
                  onSelectDisaster={(d) => setInspecting(d)}
                  className="h-[255px] sm:h-[275px] w-full"
                />
              </div>

              {/* Severity Breakdown & City Spotlight */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Severity Distribution
                    </h3>
                    <Activity className="h-4 w-4 text-[#C2410C]" />
                  </div>
                  <div className="mt-4 space-y-3">
                    {severityCounts.map((s) => {
                      const barCls =
                        s.level === 'Critical'
                          ? 'bg-red-500'
                          : s.level === 'High'
                          ? 'bg-[#C2410C]'
                          : s.level === 'Moderate'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500';
                      return (
                        <button
                          key={s.level}
                          type="button"
                          onClick={() =>
                            setSeverityFilter((cur) => (cur === s.level ? 'All' : s.level))
                          }
                          className="group block w-full text-left cursor-pointer"
                        >
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span
                              className={`font-semibold transition-colors ${
                                severityFilter === s.level
                                  ? 'text-[#C2410C]'
                                  : 'text-slate-700 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-white'
                              }`}
                            >
                              {s.level}
                              {severityFilter === s.level && ' (filtered)'}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                              {s.count}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/8">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${s.count === 0 ? 0 : Math.max(10, s.pct)}%` }}
                              transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
                              className={`h-full rounded-full ${barCls}`}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600 dark:bg-[#0B1526] dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-white">Tip:</span> Click
                  any pulsing marker on the map or any row below to inspect linked missions,
                  reports, and the city overview.
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Toolbar + Table Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between dark:border-white/10">
          <SegmentedTabs
            layoutId="disasterStatusTabs"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'All', label: 'All', count: db.disasters.length },
              {
                value: 'Active',
                label: 'Active',
                count: db.disasters.filter((d) => d.status === 'Active').length,
              },
              {
                value: 'Contained',
                label: 'Contained',
                count: db.disasters.filter((d) => d.status === 'Contained').length,
              },
              {
                value: 'Resolved',
                label: 'Resolved',
                count: db.disasters.filter((d) => d.status === 'Resolved').length,
              },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, city, type..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#C2410C] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B1526] dark:text-white"
              />
            </div>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'All' | SeverityLevel)}
              aria-label="Filter by severity"
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#C2410C] focus:outline-none dark:border-white/10 dark:bg-[#0B1526] dark:text-slate-200 cursor-pointer"
            >
              <option value="All">All severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Moderate">Moderate</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0B1526]/70 dark:text-slate-400">
                <th className="px-4 py-3">Incident</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Affected</th>
                <th className="px-4 py-3">Start Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              <AnimatePresence initial={false}>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                      No disasters match your current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((d, idx) => {
                    const dt = db.disaster_types.find((t) => t.type_id === d.type_id);
                    const loc = db.locations.find((l) => l.location_id === d.location_id);
                    const org = db.organizations.find(
                      (o) => o.organization_id === d.organization_id
                    );
                    const missionCount = db.missions.filter(
                      (m) => m.disaster_id === d.disaster_id
                    ).length;
                    const isFlashed =
                      lastHighlightedId?.table === 'disasters' &&
                      lastHighlightedId.id === d.disaster_id;

                    return (
                      <motion.tr
                        key={d.disaster_id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                        onClick={() => setInspecting(d)}
                        className={`group cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.04] ${
                          isFlashed ? 'bg-orange-50/90 dark:bg-orange-500/15' : ''
                        }`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-[10px] font-bold text-slate-400">
                              #{d.disaster_id}
                            </span>
                            <div>
                              <p className="font-bold text-slate-900 group-hover:text-[#C2410C] transition-colors dark:text-white">
                                {d.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {org?.organization_name ?? '—'} ·{' '}
                                <span className="font-mono">{missionCount} mission{missionCount === 1 ? '' : 's'}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-white/8 dark:text-slate-200">
                            {dt?.type_name ?? '—'}
                          </span>
                          <p className="mt-0.5 text-[10px] text-slate-400">{dt?.category}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
                            <MapPin className="h-3 w-3 text-[#C2410C] shrink-0" />
                            <span>{loc?.city ?? '—'}</span>
                          </div>
                          <p className="text-[10px] text-slate-400">{loc?.location_name}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <SeverityBadge severity={d.severity} />
                        </td>
                        <td className="px-4 py-3.5">
                          <DisasterStatusBadge status={d.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {d.affected_people.toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {d.start_date}
                        </td>
                        <td
                          className="px-4 py-3.5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setInspecting(d)}
                              title="Inspect details"
                              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-800 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {canWrite && (
                              <button
                                type="button"
                                onClick={() => openEditForm(d)}
                                title="Edit disaster"
                                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-orange-50 hover:text-[#C2410C] dark:text-slate-400 dark:hover:bg-orange-500/15 dark:hover:text-orange-300 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeleting(d)}
                                title="Delete disaster"
                                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-400 cursor-pointer"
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

      {/* Create / Edit Disaster Slide-Over Drawer */}
      <SlideOverDrawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Disaster #${editing.disaster_id}` : 'Record New Disaster'}
        subtitle={
          editing
            ? 'Update incident details, severity, and operational status.'
            : 'Register a new emergency incident and assign a lead organization.'
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Incident Title *
            </label>
            <input
              required
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Kyrenia Coastal Landslide"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:ring-4 focus:ring-[#C2410C]/10 focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Disaster Type *
              </label>
              <select
                value={typeId}
                onChange={(e) => setTypeId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                {db.disaster_types.map((t) => (
                  <option key={t.type_id} value={t.type_id}>
                    {t.type_name} ({t.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Location *
              </label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                {db.locations.map((l) => (
                  <option key={l.location_id} value={l.location_id}>
                    {l.city} — {l.location_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Lead Organization *
            </label>
            <select
              value={orgId}
              onChange={(e) => setOrgId(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            >
              {db.organizations.map((o) => (
                <option key={o.organization_id} value={o.organization_id}>
                  {o.organization_name} ({o.organization_type})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                {(['Low', 'Moderate', 'High', 'Critical'] as SeverityLevel[]).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DisasterStatus)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                {(['Active', 'Contained', 'Resolved'] as DisasterStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Affected People
            </label>
            <input
              type="number"
              value={affected}
              onChange={(e) => setAffected(e.target.value)}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:outline-none dark:bg-[#0F1D32] dark:text-white ${
                affectedConstraintBad
                  ? 'border-red-500 ring-2 ring-red-500/20'
                  : 'border-slate-300 focus:border-[#C2410C] dark:border-white/15'
              }`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                End Date (optional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={`w-full rounded-xl border bg-white px-3 py-2.5 font-mono text-xs text-slate-900 focus:outline-none dark:bg-[#0F1D32] dark:text-white ${
                  dateConstraintBad
                    ? 'border-red-500 ring-2 ring-red-500/20'
                    : 'border-slate-300 focus:border-[#C2410C] dark:border-white/15'
                }`}
              />
            </div>
          </div>

          {/* Live validation indicator */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] space-y-1 dark:border-white/10 dark:bg-[#0F1D32]">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Validation Checks
            </p>
            <p className={dateConstraintBad ? 'text-red-600 font-semibold' : 'text-emerald-600 dark:text-emerald-400'}>
              {dateConstraintBad ? '✗' : '✓'} End date is empty or on/after start date
            </p>
            <p className={affectedConstraintBad ? 'text-red-600 font-semibold' : 'text-emerald-600 dark:text-emerald-400'}>
              {affectedConstraintBad ? '✗' : '✓'} Affected people is 0 or more
            </p>
          </div>

          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#C2410C] px-5 py-2 text-xs font-bold text-white shadow-md shadow-[#C2410C]/25 hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create disaster'}
            </motion.button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Inspect Disaster Drawer */}
      <SlideOverDrawer
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={inspecting?.title ?? ''}
        subtitle={inspecting ? `Incident #${inspecting.disaster_id} · Overview` : ''}
      >
        {inspecting && (() => {
          const liveD =
            db.disasters.find((x) => x.disaster_id === inspecting.disaster_id) ?? inspecting;
          const loc = db.locations.find((l) => l.location_id === liveD.location_id);
          const dt = db.disaster_types.find((t) => t.type_id === liveD.type_id);
          const org = db.organizations.find((o) => o.organization_id === liveD.organization_id);
          const creator = getUser(liveD.created_by);
          const linkedMissions = db.missions.filter((m) => m.disaster_id === liveD.disaster_id);
          const linkedReports = db.reports.filter((r) => r.disaster_id === liveD.disaster_id);
          const cityStats = loc ? fnCityReport(loc.city) : null;

          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={liveD.severity} size="md" />
                <DisasterStatusBadge status={liveD.status} />
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-200">
                  {dt?.type_name} · {dt?.category}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#0F1D32]">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Affected People</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
                    {liveD.affected_people.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#0F1D32]">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Total Rescued</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {linkedReports.reduce((s, r) => s + r.people_rescued, 0).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-xs dark:border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Location</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {loc?.location_name}, {loc?.city}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Coordinates</span>
                  <span className="font-mono text-[11px] font-semibold text-[#C2410C]">
                    {fnCoords(loc?.latitude ?? null, loc?.longitude ?? null)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Organization</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {org?.organization_name}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Timeline
                  </span>
                  <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
                    {liveD.start_date} → {liveD.end_date ?? 'Ongoing'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Created by</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {creator?.full_name ?? `User #${liveD.created_by}`}
                  </span>
                </div>
              </div>

              {cityStats && (
                <div className="rounded-xl bg-[#0B1526] p-4 text-white">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-orange-300">
                    City Summary — {cityStats.city}
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-white/8 py-2">
                      <p className="font-mono text-lg font-bold">{cityStats.disasters}</p>
                      <p className="text-[10px] text-slate-400">Disasters</p>
                    </div>
                    <div className="rounded-lg bg-white/8 py-2">
                      <p className="font-mono text-lg font-bold">{cityStats.missions}</p>
                      <p className="text-[10px] text-slate-400">Missions</p>
                    </div>
                    <div className="rounded-lg bg-white/8 py-2">
                      <p className="font-mono text-lg font-bold">{cityStats.shelters}</p>
                      <p className="text-[10px] text-slate-400">Shelters</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Linked Missions */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <Compass className="h-3.5 w-3.5 text-blue-500" />
                  Linked Missions ({linkedMissions.length})
                </h4>
                {linkedMissions.length === 0 ? (
                  <p className="text-xs text-slate-400">No missions dispatched yet.</p>
                ) : (
                  <div className="space-y-2">
                    {linkedMissions.map((m) => (
                      <div
                        key={m.mission_id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-xs dark:border-white/10"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {m.mission_name}
                          </p>
                          <p className="font-mono text-[10px] text-slate-400">
                            Progress: {m.progress}%
                          </p>
                        </div>
                        <MissionStatusBadge status={m.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linked Reports */}
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <FileCheck2 className="h-3.5 w-3.5 text-emerald-500" />
                  Linked Reports ({linkedReports.length})
                </h4>
                {linkedReports.length === 0 ? (
                  <p className="text-xs text-slate-400">No reports filed yet.</p>
                ) : (
                  <div className="space-y-2">
                    {linkedReports.map((r) => (
                      <div
                        key={r.report_id}
                        className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs dark:border-white/10"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {r.title}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            +{r.people_rescued} rescued
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {r.description}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(canWrite || canDelete) && (
                <div className="flex items-center gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
                  {canWrite && (
                    <button
                      type="button"
                      onClick={() => openEditForm(liveD)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B1526] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#152540] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit incident
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setInspecting(null);
                        setDeleting(liveD);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}
      </SlideOverDrawer>

      {/* Delete Cascade Confirmation Modal */}
      <SpringModal open={Boolean(deleting)} onClose={() => setDeleting(null)}>
        {deleting && (
          <div className="p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
              Delete &ldquo;{deleting.title}&rdquo;?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              This action permanently deletes the incident and cannot be undone.
            </p>

            <div className="mt-4 rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-xs dark:border-red-500/25 dark:bg-red-500/10">
              <p className="font-bold text-red-800 dark:text-red-300">
                Linked records that will also be removed:
              </p>
              <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-red-700 dark:text-red-200">
                <li className="flex items-center gap-1.5">
                  <ChevronRight className="h-3 w-3" /> {deleteCascadeStats.missions} linked mission(s)
                </li>
                <li className="flex items-center gap-1.5">
                  <ChevronRight className="h-3 w-3" /> {deleteCascadeStats.reports} linked report(s)
                </li>
              </ul>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={async () => {
                  await deleteDisasterSecure(deleting.disaster_id);
                  setDeleting(null);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-red-600/25 hover:bg-red-700 cursor-pointer"
              >
                Delete incident
              </motion.button>
            </div>
          </div>
        )}
      </SpringModal>
    </div>
  );
};

const KpiCard: React.FC<{
  index: number;
  label: string;
  value: number;
  suffix?: string;
  sub: string;
  icon: React.ReactNode;
  accent: 'orange' | 'blue' | 'emerald' | 'amber';
  pulse?: boolean;
}> = ({ index, label, value, suffix = '', sub, icon, accent, pulse }) => {
  const iconBg = {
    orange: 'bg-orange-50 ring-orange-600/15 dark:bg-orange-500/15',
    blue: 'bg-sky-50 ring-sky-600/15 dark:bg-sky-500/15',
    emerald: 'bg-emerald-50 ring-emerald-600/15 dark:bg-emerald-500/15',
    amber: 'bg-amber-50 ring-amber-600/15 dark:bg-amber-500/15',
  }[accent];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.4, ease: EASE_OUT_EXPO }}
      whileHover={{ y: -2 }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md dark:border-white/10 dark:bg-[#0F1D32]"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            <AnimatedNumber value={value} suffix={suffix} />
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{sub}</p>
        </div>
        <div className={`relative flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${iconBg}`}>
          {icon}
          {pulse && (
            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EA580C] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#C2410C]" />
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
