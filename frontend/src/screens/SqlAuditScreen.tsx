import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Globe2,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { fnCoords, useDatabase } from '../store/DatabaseContext';
import { SegmentedTabs, SPRING_SNAPPY } from '../components/ui/MotionPrimitives';

interface ReportViewDef {
  id: number;
  title: string;
  category: string;
  description: string;
  columns: string[];
  rows: (string | number | boolean | null)[][];
}

const MODULE_LABELS: Record<string, string> = {
  disasters: 'Disasters',
  reports: 'Reports',
  shelters: 'Shelters',
  missions: 'Missions',
  users: 'Users',
  response_teams: 'Teams',
};

export const SqlAuditScreen: React.FC = () => {
  const {
    db,
    syncing,
    refreshAll,
    getUser,
    getRole,
    fnCityReport,
  } = useDatabase();

  const [tab, setTab] = useState<'audit' | 'reports' | 'regional'>('audit');
  const [selectedReport, setSelectedReport] = useState<number>(1);

  const uniqueCities = useMemo(
    () => Array.from(new Set(db.locations.map((l) => l.city))),
    [db.locations]
  );
  const [cityInput, setCityInput] = useState<string>('');
  const activeCity = uniqueCities.includes(cityInput) ? cityInput : (uniqueCities[0] ?? '');
  const [latInput, setLatInput] = useState<string>('35.185566');
  const [lngInput, setLngInput] = useState<string>('33.382276');

  // All 6 live operational summary reports backed by the real schema
  const summaryReports = useMemo<ReportViewDef[]>(() => {
    const q1Rows = [...db.disasters]
      .sort((a, b) => b.start_date.localeCompare(a.start_date))
      .map((d) => {
        const dt = db.disaster_types.find((t) => t.type_id === d.type_id);
        const loc = db.locations.find((l) => l.location_id === d.location_id);
        return [
          d.title,
          dt?.type_name ?? '—',
          loc?.city ?? '—',
          d.severity,
          d.status,
          d.affected_people.toLocaleString(),
        ];
      });

    const q2Rows = db.disasters
      .map((d) => {
        const ms = db.missions.filter((m) => m.disaster_id === d.disaster_id);
        return {
          title: d.title,
          count: ms.length,
          best: ms.length ? Math.max(...ms.map((x) => x.progress)) : 0,
        };
      })
      .filter((x) => x.count > 1)
      .sort((a, b) => b.count - a.count)
      .map((x) => [x.title, x.count, `${x.best}%`]);

    const q3Rows = [...db.reports]
      .sort((a, b) => b.report_date.localeCompare(a.report_date))
      .map((r) => {
        const d = db.disasters.find((x) => x.disaster_id === r.disaster_id);
        const u = getUser(r.reporter_id);
        const ro = u ? getRole(u.role_id) : undefined;
        return [
          `#${r.report_id}`,
          d?.title ?? '—',
          u?.full_name ?? '—',
          ro?.role_name ?? '—',
          r.people_rescued,
          r.report_date,
          r.is_verified ? 'Verified' : 'Pending',
        ];
      });

    const q4Rows: (string | null)[][] = [];
    [...db.response_teams]
      .sort((a, b) => a.team_name.localeCompare(b.team_name))
      .forEach((t) => {
        const ms = db.missions.filter((m) => m.team_id === t.team_id);
        if (ms.length === 0) {
          q4Rows.push([t.team_name, 'Unassigned']);
        } else {
          ms.forEach((m) => q4Rows.push([t.team_name, m.mission_name]));
        }
      });

    const inProgDisIds = new Set(
      db.missions.filter((m) => m.status === 'In Progress').map((m) => m.disaster_id)
    );
    const q5Rows = db.disasters
      .filter((d) => inProgDisIds.has(d.disaster_id))
      .map((d) => [d.title, d.severity, d.status]);

    const q6Rows = [...db.shelters]
      .map((s) => ({
        name: s.shelter_name,
        cap: s.capacity,
        occ: s.current_occupancy,
        pct: Math.round((s.current_occupancy * 1000) / s.capacity) / 10,
      }))
      .sort((a, b) => b.pct - a.pct)
      .map((x) => [x.name, x.cap, x.occ, `${x.pct.toFixed(1)}%`]);

    return [
      {
        id: 1,
        title: 'Incidents by Type & City',
        category: 'Incidents',
        description: 'Complete incident directory ordered by most recent start date.',
        columns: ['Incident', 'Type', 'City', 'Severity', 'Status', 'Affected'],
        rows: q1Rows,
      },
      {
        id: 2,
        title: 'Multi-Mission Incidents',
        category: 'Operations',
        description: 'Incidents currently coordinating two or more response missions.',
        columns: ['Incident', 'Missions', 'Highest Progress'],
        rows: q2Rows,
      },
      {
        id: 3,
        title: 'Field Reports & Reporter Roles',
        category: 'Reports',
        description: 'All submitted field reports with reporter identity and verification state.',
        columns: ['ID', 'Incident', 'Reporter', 'Role', 'Rescued', 'Date', 'Status'],
        rows: q3Rows,
      },
      {
        id: 4,
        title: 'Team Assignments (Incl. Standby)',
        category: 'Teams',
        description: 'Full deployment overview including response units waiting on standby.',
        columns: ['Response Team', 'Assigned Mission'],
        rows: q4Rows,
      },
      {
        id: 5,
        title: 'Incidents with Active Missions',
        category: 'Operations',
        description: 'Disasters that have at least one mission currently in progress.',
        columns: ['Incident', 'Severity', 'Status'],
        rows: q5Rows,
      },
      {
        id: 6,
        title: 'Shelter Occupancy Rates',
        category: 'Shelters',
        description: 'Capacity utilization across all emergency shelters, highest first.',
        columns: ['Shelter', 'Capacity', 'Occupied', 'Utilization'],
        rows: q6Rows,
      },
    ];
  }, [db, getUser, getRole]);

  const activeReport = summaryReports.find((q) => q.id === selectedReport) ?? summaryReports[0];
  const cityResult = activeCity ? fnCityReport(activeCity) : null;

  const systemCounts: [string, number][] = [
    ['Disasters', db.disasters.length],
    ['Missions', db.missions.length],
    ['Response Teams', db.response_teams.length],
    ['Field Reports', db.reports.length],
    ['Shelters', db.shelters.length],
    ['Organizations', db.organizations.length],
    ['Locations', db.locations.length],
    ['Incident Types', db.disaster_types.length],
    ['Users', db.users.length],
    ['Roles', db.roles.length],
    ['Audit Entries', db.audit_log.length],
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Analytics &amp; Audit Log
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Track system activity history, live operational summaries, and regional statistics.
          </p>
        </div>

        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={() => void refreshAll()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#0F1D32] dark:text-slate-200 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin text-[#C2410C]' : ''}`} />
          {syncing ? 'Refreshing…' : 'Refresh'}
        </motion.button>
      </div>

      {/* Mode Tabs */}
      <SegmentedTabs
        layoutId="analyticsTabs"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'audit', label: 'Activity Log', count: db.audit_log.length },
          { value: 'reports', label: 'Summary Reports', count: 6 },
          { value: 'regional', label: 'Regional Overview' },
        ]}
      />

      <AnimatePresence mode="wait">
        {tab === 'audit' && (
          <motion.div
            key="audit"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#0F1D32]"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#C2410C]" />
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  System Audit Trail (automatic, read-only)
                </span>
              </div>
              <span className="text-[11px] text-slate-400">Newest first</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0B1526]/70 dark:text-slate-400">
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Module</th>
                    <th className="px-4 py-3">Record</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Performed By</th>
                    <th className="px-4 py-3">Details</th>
                    <th className="px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs dark:divide-white/5">
                  {db.audit_log.map((l) => {
                    const actor = getUser(l.performed_by);
                    const badge =
                      l.action === 'INSERT'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : l.action === 'UPDATE'
                        ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
                        : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300';
                    const actionLabel =
                      l.action === 'INSERT'
                        ? 'Created'
                        : l.action === 'UPDATE'
                        ? 'Updated'
                        : 'Deleted';
                    return (
                      <tr key={l.log_id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                          #{l.log_id}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          {MODULE_LABELS[l.table_name] ?? l.table_name}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          #{l.record_id}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${badge}`}>
                            {actionLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {actor ? (
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {actor.full_name}
                            </span>
                          ) : (
                            <span className="text-slate-400">System</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {l.details}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                          {l.performed_at.replace('T', ' ')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {tab === 'reports' && (
          <motion.div
            key="reports"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            {/* Report Selector List */}
            <div className="space-y-2 lg:col-span-4">
              {summaryReports.map((rep) => {
                const active = rep.id === selectedReport;
                return (
                  <motion.button
                    key={rep.id}
                    whileTap={{ scale: 0.99 }}
                    type="button"
                    onClick={() => setSelectedReport(rep.id)}
                    className={`flex w-full items-start justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#C2410C] bg-[#C2410C]/8 ring-2 ring-[#C2410C]/15 dark:bg-[#C2410C]/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-[#0F1D32]'
                    }`}
                  >
                    <div>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                        {rep.category}
                      </span>
                      <p className="mt-1.5 text-xs font-bold text-slate-900 dark:text-white">
                        {rep.title}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] font-bold text-slate-400">
                      {rep.rows.length} row{rep.rows.length === 1 ? '' : 's'}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Live Report Output */}
            <div className="lg:col-span-8">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
                <div className="flex flex-col gap-1 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {activeReport.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {activeReport.description}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-600/20 sm:self-center dark:bg-emerald-500/15 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Live · {activeReport.rows.length} result{activeReport.rows.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0B1526]/70 dark:text-slate-400">
                        {activeReport.columns.map((c) => (
                          <th key={c} className="px-4 py-3">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {activeReport.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={activeReport.columns.length}
                            className="px-4 py-10 text-center text-xs text-slate-400"
                          >
                            No matching records available right now.
                          </td>
                        </tr>
                      ) : (
                        activeReport.rows.map((row, ri) => (
                          <tr key={ri} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                            {row.map((cell, ci) => (
                              <td
                                key={ci}
                                className={`px-4 py-3 ${
                                  ci === 0
                                    ? 'font-semibold text-slate-900 dark:text-white'
                                    : 'text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {cell === null || cell === 'Unassigned' ? (
                                  <span className="italic text-slate-400">Unassigned</span>
                                ) : (
                                  String(cell)
                                )}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'regional' && (
          <motion.div
            key="regional"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          >
            {/* City Summary */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#C2410C]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  City Operations Summary
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Inspect active incident, mission, and shelter totals by city.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {uniqueCities.map((c) => (
                  <motion.button
                    key={c}
                    whileTap={{ scale: 0.95 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    onClick={() => setCityInput(c)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                      activeCity === c
                        ? 'bg-[#C2410C] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {c}
                  </motion.button>
                ))}
              </div>
              <div className="mt-4 rounded-xl bg-[#0B1526] p-4 text-white">
                <p className="text-[11px] font-bold uppercase tracking-wider text-orange-300">
                  {activeCity || 'City'} Overview
                </p>
                {cityResult ? (
                  <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-lg bg-white/8 p-3">
                      <p className="font-mono text-2xl font-extrabold">{cityResult.disasters}</p>
                      <p className="text-[10px] text-slate-400">Disasters</p>
                    </div>
                    <div className="rounded-lg bg-white/8 p-3">
                      <p className="font-mono text-2xl font-extrabold">{cityResult.missions}</p>
                      <p className="text-[10px] text-slate-400">Missions</p>
                    </div>
                    <div className="rounded-lg bg-white/8 p-3">
                      <p className="font-mono text-2xl font-extrabold">{cityResult.shelters}</p>
                      <p className="text-[10px] text-slate-400">Shelters</p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">No records for this city.</p>
                )}
              </div>
            </div>

            {/* Coordinate Formatter */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
              <div className="flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-[#C2410C]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Coordinate Formatter
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Convert decimal latitude and longitude into compass-ready dispatch coordinates.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Latitude (-90 to 90)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={latInput}
                    onChange={(e) => setLatInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B1526] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Longitude (-180 to 180)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={lngInput}
                    onChange={(e) => setLngInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B1526] dark:text-white"
                  />
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-[#0B1526] p-4 text-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Formatted Output
                </p>
                <p className="mt-2 font-mono text-xl font-extrabold text-emerald-400">
                  {fnCoords(Number(latInput), Number(lngInput))}
                </p>
              </div>
            </div>

            {/* Platform Record Totals */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-white/10 dark:bg-[#0F1D32]">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#C2410C]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  System Record Totals
                </h3>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {systemCounts.map(([name, count]) => (
                  <div
                    key={name}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-white/10 dark:bg-[#0B1526]"
                  >
                    <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {name}
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                      {count}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
