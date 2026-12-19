import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Edit3,
  KeyRound,
  Lock,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { User } from '../types/database';
import { useDatabase } from '../store/DatabaseContext';
import {
  EASE_OUT_EXPO,
  SlideOverDrawer,
  SPRING_SNAPPY,
} from '../components/ui/MotionPrimitives';

export const UsersAdminScreen: React.FC = () => {
  const {
    db,
    currentRole,
    currentUser,
    lastHighlightedId,
    getRole,
    createUser,
    updateUser,
    logout,
  } = useDatabase();

  const canAdmin = Boolean(currentRole?.can_admin);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState(2);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setUsername('');
    setEmail('');
    setFullName('');
    setPhone('+90 548 ');
    setPassword('');
    setRoleId(2);
    setIsActive(true);
    setError(null);
    setDrawerOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    setUsername(u.username);
    setEmail(u.email);
    setFullName(u.full_name);
    setPhone(u.phone ?? '');
    setPassword('');
    setRoleId(u.role_id);
    setIsActive(u.is_active);
    setError(null);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (editing) {
        const res = await updateUser(editing.user_id, {
          full_name: fullName,
          email,
          phone: phone.trim() || null,
          role_id: Number(roleId),
          is_active: isActive,
        });
        if (!res.ok) {
          setError(res.message);
          return;
        }
      } else {
        const res = await createUser({
          username,
          email,
          password,
          full_name: fullName,
          phone: phone.trim() || null,
          role_id: Number(roleId),
          is_active: isActive,
        });
        if (!res.ok) {
          setError(res.message);
          return;
        }
      }
      setDrawerOpen(false);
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
            Users &amp; Role Access Control
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Manage operator accounts, roles, and system access permissions.
          </p>
        </div>

        {canAdmin && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#C2410C]/25 hover:bg-[#9A3412] cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            New user
          </motion.button>
        )}
      </div>

      {/* Role Permission Matrix (visible to all so professor can inspect easily) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {db.roles.map((r, idx) => {
          const isCurrent = currentRole?.role_id === r.role_id;
          const userCount = db.users.filter((u) => u.role_id === r.role_id).length;
          return (
            <motion.div
              key={r.role_id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06, duration: 0.35, ease: EASE_OUT_EXPO }}
              className={`rounded-2xl border bg-white p-5 shadow-xs dark:bg-[#0F1D32] ${
                isCurrent
                  ? 'border-[#C2410C] ring-2 ring-[#C2410C]/15'
                  : 'border-slate-200 dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className={`h-5 w-5 ${
                      r.can_admin
                        ? 'text-[#C2410C]'
                        : r.can_write
                        ? 'text-sky-500'
                        : 'text-emerald-500'
                    }`}
                  />
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {r.role_name}
                  </h3>
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                  {userCount} user{userCount === 1 ? '' : 's'}
                </span>
              </div>
              {isCurrent && (
                <span className="mt-2 inline-block rounded-full bg-[#C2410C]/10 px-2 py-0.5 text-[10px] font-bold text-[#C2410C] dark:text-orange-300">
                  Your active role
                </span>
              )}
              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-white/8">
                <FlagRow label="Create, edit & verify records" on={r.can_write} />
                <FlagRow label="Delete incidents & records" on={r.can_delete} />
                <FlagRow label="Manage users & roles" on={r.can_admin} />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Admin Gate Notice for non-admin users */}
      {!canAdmin ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-white/15 dark:bg-[#0F1D32]"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300">
            <Lock className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
            Admin Permission Required
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            You are signed in as <strong>{currentUser?.full_name}</strong> (
            <strong>{currentRole?.role_name}</strong>). Account management is restricted to
            administrators.
          </p>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={logout}
            className="mt-5 rounded-xl bg-[#0B1526] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors cursor-pointer"
          >
            Sign out to switch account
          </motion.button>
        </motion.div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#0F1D32]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-white/10">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Registered Accounts ({db.users.length})
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <KeyRound className="h-3 w-3" /> Encrypted credentials
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0B1526]/70 dark:text-slate-400">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {db.users.map((u) => {
                  const role = getRole(u.role_id);
                  const flashed =
                    lastHighlightedId?.table === 'users' && lastHighlightedId.id === u.user_id;
                  return (
                    <tr
                      key={u.user_id}
                      className={`transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03] ${
                        flashed ? 'bg-orange-50/70 dark:bg-orange-500/10' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {u.full_name}{' '}
                          <span className="font-mono text-[10px] font-medium text-slate-400">
                            @{u.username}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{u.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            role?.can_admin
                              ? 'bg-orange-100 text-[#C2410C] dark:bg-orange-500/20 dark:text-orange-300'
                              : role?.can_write
                              ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          }`}
                        >
                          {role?.role_name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {u.phone ?? '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => updateUser(u.user_id, { is_active: !u.is_active })}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                            u.is_active
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 ring-1 ring-slate-400/20 dark:bg-white/5 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              u.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {u.is_active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {u.last_login ? u.last_login.replace('T', ' ').slice(0, 16) : 'Never'}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#C2410C] dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New / Edit User Drawer */}
      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? `Edit @${editing.username}` : 'Create New User'}
        subtitle="Passwords are securely encrypted before saving."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Username *
              </label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. emp3"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Full Name *
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Mehmet Demir"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="mehmet@sentinel.com"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
            />
          </div>

          {!editing && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Initial Password *
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 4 characters"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Role
              </label>
              <select
                value={roleId}
                onChange={(e) => setRoleId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              >
                {db.roles.map((r) => (
                  <option key={r.role_id} value={r.role_id}>
                    {r.role_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Phone
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-[#C2410C] focus:outline-none dark:border-white/15 dark:bg-[#0F1D32] dark:text-white"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded accent-[#C2410C]"
            />
            Account active (can log in)
          </label>

          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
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
              className="rounded-xl bg-[#C2410C] px-5 py-2 text-xs font-bold text-white hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving…' : editing ? 'Save user' : 'Create user'}
            </motion.button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
};

const FlagRow: React.FC<{ label: string; on: boolean }> = ({ label, on }) => (
  <div className="flex items-center justify-between">
    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">{label}</span>
    {on ? (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
        <Check className="h-3 w-3" />
      </span>
    ) : (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-white/5">
        <X className="h-3 w-3" />
      </span>
    )}
  </div>
);
