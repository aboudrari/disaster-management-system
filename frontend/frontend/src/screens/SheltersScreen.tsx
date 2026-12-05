import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  Edit3,
  Lock,
  MapPin,
  Minus,
  Phone,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Shelter, ShelterStatus } from '../types/database';
import { useDatabase } from '../store/DatabaseContext';
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  ShelterStatusBadge,
  SlideOverDrawer,
  SPRING_SNAPPY,
} from '../components/ui/MotionPrimitives';

export const SheltersScreen: React.FC = () => {
  const {
    db,
    currentRole,
    lastHighlightedId,
    createShelter,
    updateShelter,
    adjustShelterOccupancy,
    deleteShelter,
  } = useDatabase();

  const canWrite = Boolean(currentRole?.can_write);
  const canDelete = Boolean(currentRole?.can_delete);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Shelter | null>(null);

  const [name, setName] = useState('');
  const [orgId, setOrgId] = useState(db.organizations[0]?.organization_id ?? 1);
  const [locId, setLocId] = useState(db.locations[0]?.location_id ?? 1);
  const [capacity, setCapacity] = useState('250');
  const [occupancy, setOccupancy] = useState('0');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<ShelterStatus>('Open');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const totalCap = db.shelters.reduce((s, sh) => s + sh.capacity, 0);
  const totalOcc = db.shelters.reduce((s, sh) => s + sh.current_occupancy, 0);
  const totalPct = totalCap > 0 ? Math.round((totalOcc / totalCap) * 100) : 0;
  const availBeds = Math.max(0, totalCap - totalOcc);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setOrgId(db.organizations[0]?.organization_id ?? 1);
    setLocId(db.locations[0]?.location_id ?? 1);
    setCapacity('250');
    setOccupancy('40');
    setPhone('+90 392 ');
    setStatus('Open');
    setFormError(null);
    setDrawerOpen(true);
  };

  const openEdit = (s: Shelter) => {
    setEditing(s);
    setName(s.shelter_name);
    setOrgId(s.organization_id);
    setLocId(s.location_id);
    setCapacity(String(s.capacity));
    setOccupancy(String(s.current_occupancy));
    setPhone(s.contact_phone ?? '');
    setStatus(s.status);
    setFormError(null);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const payload = {
      shelter_name: name,
      organization_id: Number(orgId),
      location_id: Number(locId),
      capacity: Number(capacity),
      current_occupancy: Number(occupancy),
      contact_phone: phone.trim() || null,
      status,
    };
    setSaving(true);
    try {
      const res = editing
        ? await updateShelter(editing.shelter_id, payload)
        : await createShelter(payload);
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      setDrawerOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const capNum = Number(capacity);
  const occNum = Number(occupancy);
  const overflowBad = occNum > capNum || occNum < 0 || capNum <= 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Emergency Shelters
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Monitor live shelter capacity and occupancy. Status updates automatically between{' '}
            <strong>Open</strong> and <strong>Full</strong> at 100%.
          </p>
        </div>

        {canWrite ? (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#C2410C]/25 hover:bg-[#9A3412] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add shelter
          </motion.button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
            <Lock className="h-3.5 w-3.5" /> Read-only ({currentRole?.role_name})
          </span>
        )}
      </div>

      {/* Island-Wide Capacity Hero Strip */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1526] p-5 text-white shadow-lg dark:border-white/10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-orange-300">
              Total Shelter Capacity
            </p>
            <div className="mt-1.5 flex items-baseline gap-3">
              <span className="font-mono text-3xl font-extrabold">
                <AnimatedNumber value={totalOcc} />
              </span>
              <span className="text-sm text-slate-400">
                / {totalCap.toLocaleString()} beds occupied (
                <strong className="text-white">{totalPct}%</strong>)
              </span>
            </div>
          </div>
          <div className="flex items-center gap-5 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Available Beds</p>
              <p className="font-mono text-lg font-bold text-emerald-400">
                <AnimatedNumber value={availBeds} />
              </p>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Full Shelters</p>
              <p className="font-mono text-lg font-bold text-red-400">
                <AnimatedNumber value={db.shelters.filter((s) => s.status === 'Full').length} />
              </p>
            </div>
          </div>
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, totalPct)}%` }}
            transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
            className={`h-full rounded-full ${
              totalPct >= 95
                ? 'bg-red-500'
                : totalPct >= 75
                ? 'bg-amber-400'
                : 'bg-gradient-to-r from-emerald-500 to-teal-400'
            }`}
          />
        </div>
      </div>

      {/* Shelter Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence initial={false}>
          {db.shelters.map((s, idx) => {
            const loc = db.locations.find((l) => l.location_id === s.location_id);
            const org = db.organizations.find((o) => o.organization_id === s.organization_id);
            const pct = s.capacity > 0 ? Math.round((s.current_occupancy / s.capacity) * 1000) / 10 : 0;
            const isFull = s.status === 'Full' || pct >= 100;
            const isHigh = !isFull && pct >= 70;
            const isClosed = s.status === 'Closed';
            const barColor = isClosed
              ? 'bg-slate-400'
              : isFull
              ? 'bg-red-500'
              : isHigh
              ? 'bg-amber-500'
              : 'bg-emerald-500';
            const flashed =
              lastHighlightedId?.table === 'shelters' && lastHighlightedId.id === s.shelter_id;

            return (
              <motion.div
                key={s.shelter_id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ delay: idx * 0.05, duration: 0.35, ease: EASE_OUT_EXPO }}
                whileHover={{ y: -3 }}
                className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all hover:shadow-md dark:bg-[#0F1D32] ${
                  flashed
                    ? 'border-[#C2410C] ring-2 ring-[#C2410C]/25'
                    : isFull
                    ? 'border-red-200 dark:border-red-500/30'
                    : 'border-slate-200 dark:border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isFull
                            ? 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400'
                            : isClosed
                            ? 'bg-slate-100 text-slate-400 dark:bg-white/5'
                            : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                        }`}
                      >
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {s.shelter_name}
                        </h3>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {org?.organization_name}
                        </p>
                      </div>
                    </div>
                    <ShelterStatusBadge status={s.status} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#C2410C]" />
                      {loc?.city} · {loc?.location_name}
                    </span>
                    {s.contact_phone && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px]">
                        <Phone className="h-2.5 w-2.5" />
                        {s.contact_phone}
                      </span>
                    )}
                  </div>

                  {/* Animated Occupancy Bar */}
                  <div className="mt-5">
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <span className="font-mono text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                        <AnimatedNumber value={s.current_occupancy} />{' '}
                        <span className="text-xs font-medium text-slate-400">
                          / {s.capacity}
                        </span>
                      </span>
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          isFull
                            ? 'text-red-600 dark:text-red-400'
                            : isHigh
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                    </div>

                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/8">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, pct)}%` }}
                        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                        className={`h-full rounded-full transition-colors duration-300 ${barColor}`}
                      />
                    </div>
                    <p className="mt-1.5 text-[10px] text-slate-400">
                      {isClosed
                        ? 'Temporarily closed'
                        : isFull
                        ? 'At maximum capacity — marked Full automatically'
                        : `${s.capacity - s.current_occupancy} free spaces remaining`}
                    </p>
                  </div>
                </div>

                {/* Live Trigger Controls + Edit/Delete */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-white/8">
                  {canWrite ? (
                    <div className="flex items-center gap-1">
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        disabled={isClosed || s.current_occupancy < 10}
                        onClick={() => adjustShelterOccupancy(s.shelter_id, -10)}
                        title="Check out 10 evacuees"
                        className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" /> 10
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        disabled={isClosed}
                        onClick={() => adjustShelterOccupancy(s.shelter_id, 10)}
                        title="Check in 10 evacuees"
                        className="inline-flex items-center gap-0.5 rounded-lg border border-orange-200 bg-orange-50 px-2 py-1 font-mono text-[11px] font-bold text-[#C2410C] hover:bg-orange-100 disabled:opacity-40 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> 10
                      </motion.button>
                    </div>
                  ) : (
                    <span className="font-mono text-[10px] text-slate-400">ID #{s.shelter_id}</span>
                  )}

                  <div className="flex items-center gap-1">
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#C2410C] dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => deleteShelter(s.shelter_id)}
                        title="Delete shelter"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {canWrite && (
        <div className="flex items-center gap-2.5 rounded-xl border border-orange-200/70 bg-orange-50/70 px-4 py-3 text-xs text-[#9A3412] dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-200">
          <Sparkles className="h-4 w-4 shrink-0 text-[#C2410C]" />
          <span>
            <strong>Quick tip:</strong> Use the <strong>-10 / +10</strong> buttons on any active
            shelter card to update occupancy. Reaching 100% capacity automatically marks the shelter{' '}
            <strong>Full</strong>, and dropping below re-opens it.
          </span>
        </div>
      )}

      {/* Add / Edit Shelter Drawer */}
      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? `Edit Shelter #${editing.shelter_id}` : 'Add Emergency Shelter'}
        subtitle="Setting occupancy equal to capacity automatically sets status to Full."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Shelter Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Lefkoşa High School Gym"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Organization *
              </label>
              <select
                value={orgId}
                onChange={(e) => setOrgId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                {db.organizations.map((o) => (
                  <option key={o.organization_id} value={o.organization_id}>
                    {o.organization_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Location *
              </label>
              <select
                value={locId}
                onChange={(e) => setLocId(Number(e.target.value))}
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

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Capacity (&gt; 0) *
              </label>
              <input
                type="number"
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Current Occupancy *
              </label>
              <input
                type="number"
                required
                value={occupancy}
                onChange={(e) => setOccupancy(e.target.value)}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:outline-none dark:bg-[#0F1D32] dark:text-white ${
                  overflowBad
                    ? 'border-red-500 ring-2 ring-red-500/20'
                    : 'border-slate-300 focus:border-[#C2410C] dark:border-white/15'
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Contact Phone
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+90 392 227 9010"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ShelterStatus)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                <option value="Open">Open</option>
                <option value="Full">Full</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] space-y-1 dark:border-white/10 dark:bg-[#0F1D32]">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Capacity Validation
            </p>
            <p className={overflowBad ? 'text-red-600 font-semibold' : 'text-emerald-600 dark:text-emerald-400'}>
              {overflowBad ? '✗' : '✓'} Occupancy ({occNum || 0}) within capacity ({capNum || 0})
            </p>
            {!overflowBad && status !== 'Closed' && occNum === capNum && capNum > 0 && (
              <p className="text-amber-600 dark:text-amber-400 font-semibold">
                Status will automatically update to Full
              </p>
            )}
          </div>

          {formError && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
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
              {saving ? 'Saving…' : editing ? 'Save shelter' : 'Add shelter'}
            </motion.button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};
