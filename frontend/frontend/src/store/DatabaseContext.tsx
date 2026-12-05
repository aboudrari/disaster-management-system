import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  ActionResult,
  Disaster,
  DisasterStatus,
  Mission,
  MissionPriority,
  MissionStatus,
  Role,
  SentinelDatabase,
  SeverityLevel,
  Shelter,
  ShelterStatus,
  TeamType,
  ToastItem,
  User,
} from '../types/database';
import { supabase } from '../lib/supabaseClient';
import { isSupabaseConfigured } from '../config/supabaseConfig';

const THEME_KEY = 'sentinel_theme_v1';
const SESSION_USER_KEY = 'sentinel_session_user_id';

const EMPTY_DB: SentinelDatabase = {
  roles: [],
  users: [],
  organizations: [],
  disaster_types: [],
  locations: [],
  disasters: [],
  response_teams: [],
  missions: [],
  reports: [],
  shelters: [],
  audit_log: [],
};

function safeGet(storage: 'local' | 'session', key: string): string | null {
  try {
    return (storage === 'local' ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: 'local' | 'session', key: string, value: string | null): void {
  try {
    const store = storage === 'local' ? window.localStorage : window.sessionStorage;
    if (value === null) store.removeItem(key);
    else store.setItem(key, value);
  } catch {
    // Ignore in restricted / sandboxed contexts
  }
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function friendlyDbError(error: { message?: string; code?: string } | null | undefined): string {
  if (!error) return 'An unexpected error occurred.';
  const msg = error.message || '';
  const code = error.code || '';

  if (code === '23505') {
    if (msg.includes('username')) return 'That username is already taken.';
    if (msg.includes('email')) return 'That email address is already registered.';
    if (msg.includes('team_name')) return 'This organization already has a team with that name.';
    return 'A record with the same unique value already exists.';
  }
  if (code === '23514') {
    if (msg.includes('current_occupancy')) return 'Occupancy cannot exceed shelter capacity or go below 0.';
    if (msg.includes('capacity')) return 'Shelter capacity must be greater than 0.';
    if (msg.includes('end_date')) return 'End date cannot be earlier than start date.';
    if (msg.includes('affected_people')) return 'Affected people cannot be negative.';
    if (msg.includes('people_rescued')) return 'People rescued cannot be negative.';
    if (msg.includes('progress')) return 'Progress must be between 0 and 100.';
    if (msg.includes('members_count')) return 'A team must have at least 1 member.';
    return 'One or more values failed validation rules.';
  }
  if (code === '23503') {
    return 'Referenced record does not exist or is still linked to other items.';
  }
  if (code === '42501') {
    return 'Access blocked by database permissions. Check your table access policies.';
  }
  if (code === 'PGRST202' || msg.includes('Could not find the function')) {
    return 'Required database function is missing. Run supabase/supabase_rpc.sql in your project.';
  }
  return msg || 'Database request failed.';
}

// Formats decimal latitude/longitude into compass degrees (e.g. 35.1856°N 33.3823°E)
export function fnCoords(lat: number | null, lng: number | null): string {
  if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) return '—';
  const latStr = `${Math.abs(Number(lat.toFixed(4))).toFixed(4)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngStr = `${Math.abs(Number(lng.toFixed(4))).toFixed(4)}°${lng >= 0 ? 'E' : 'W'}`;
  return `${latStr} ${lngStr}`;
}

export interface CityReportRow {
  city: string;
  disasters: number;
  missions: number;
  shelters: number;
}

interface DatabaseContextValue {
  db: SentinelDatabase;
  isConfigured: boolean;
  loading: boolean;
  syncing: boolean;
  connectionError: string | null;
  currentUser: User | null;
  currentRole: Role | null;
  darkMode: boolean;
  lastHighlightedId: { table: string; id: number } | null;
  toasts: ToastItem[];
  setDarkMode: (v: boolean) => void;
  dismissToast: (id: string) => void;
  pushToast: (t: Omit<ToastItem, 'id' | 'createdAt'>) => void;
  refreshAll: (silent?: boolean) => Promise<void>;

  // Auth
  login: (username: string, password: string) => Promise<ActionResult>;
  logout: () => void;

  // Helpers
  getRole: (roleId: number) => Role | undefined;
  getUser: (userId: number | null) => User | undefined;
  fnCityReport: (city: string) => CityReportRow | null;

  // Disasters CRUD
  createDisaster: (input: {
    title: string;
    type_id: number;
    location_id: number;
    organization_id: number;
    severity: SeverityLevel;
    status: DisasterStatus;
    affected_people: number;
    start_date: string;
    end_date: string | null;
  }) => Promise<ActionResult>;
  updateDisaster: (
    disaster_id: number,
    input: Partial<Omit<Disaster, 'disaster_id' | 'created_by' | 'created_at'>>
  ) => Promise<ActionResult>;
  deleteDisasterSecure: (disaster_id: number) => Promise<ActionResult>;

  // Teams & Missions
  createTeam: (input: {
    organization_id: number;
    team_name: string;
    team_type: TeamType;
    members_count: number;
    is_available: boolean;
  }) => Promise<ActionResult>;
  toggleTeamAvailability: (team_id: number) => Promise<ActionResult>;
  assignMission: (input: {
    disaster_id: number;
    team_id: number;
    mission_name: string;
    description: string;
    priority: MissionPriority;
    status: MissionStatus;
    progress: number;
    start_date: string | null;
    end_date: string | null;
  }) => Promise<ActionResult>;
  updateMission: (
    mission_id: number,
    input: Partial<Omit<Mission, 'mission_id' | 'assigned_by' | 'created_at'>>
  ) => Promise<ActionResult>;
  completeMission: (mission_id: number) => Promise<ActionResult>;
  deleteMission: (mission_id: number) => Promise<ActionResult>;

  // Reports
  logReport: (input: {
    disaster_id: number;
    mission_id: number | null;
    title: string;
    description: string;
    people_rescued: number;
  }) => Promise<ActionResult>;
  verifyReport: (report_id: number) => Promise<ActionResult>;
  deleteReport: (report_id: number) => Promise<ActionResult>;

  // Shelters
  createShelter: (input: {
    organization_id: number;
    shelter_name: string;
    location_id: number;
    capacity: number;
    current_occupancy: number;
    contact_phone: string | null;
    status: ShelterStatus;
  }) => Promise<ActionResult>;
  updateShelter: (
    shelter_id: number,
    input: Partial<Omit<Shelter, 'shelter_id'>>
  ) => Promise<ActionResult>;
  adjustShelterOccupancy: (shelter_id: number, delta: number) => Promise<ActionResult>;
  deleteShelter: (shelter_id: number) => Promise<ActionResult>;

  // Users (Admin only)
  createUser: (input: {
    username: string;
    email: string;
    password: string;
    full_name: string;
    phone: string | null;
    role_id: number;
    is_active: boolean;
  }) => Promise<ActionResult>;
  updateUser: (
    user_id: number,
    input: Partial<Pick<User, 'full_name' | 'email' | 'phone' | 'role_id' | 'is_active'>>
  ) => Promise<ActionResult>;
}

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isConfigured = isSupabaseConfigured();
  const [db, setDb] = useState<SentinelDatabase>(EMPTY_DB);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [sessionRole, setSessionRole] = useState<Role | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => safeGet('local', THEME_KEY) === 'dark');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [lastHighlightedId, setLastHighlightedId] = useState<{ table: string; id: number } | null>(
    null
  );

  useEffect(() => {
    safeSet('local', THEME_KEY, darkMode ? 'dark' : 'light');
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  const highlight = useCallback((table: string, id: number) => {
    setLastHighlightedId({ table, id });
    window.setTimeout(() => {
      setLastHighlightedId((prev) => (prev && prev.table === table && prev.id === id ? null : prev));
    }, 2200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (t: Omit<ToastItem, 'id' | 'createdAt'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const item: ToastItem = { ...t, id, createdAt: Date.now() };
      setToasts((prev) => [item, ...prev].slice(0, 4));
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  // Fetch all 11 tables live from Supabase
  const refreshAll = useCallback(
    async (silent = false) => {
      if (!supabase) {
        setLoading(false);
        setConnectionError('Supabase anon key is not configured yet.');
        return;
      }
      if (!silent) setSyncing(true);
      try {
        const [
          rolesRes,
          usersRes,
          orgsRes,
          typesRes,
          locsRes,
          disRes,
          teamsRes,
          misRes,
          repRes,
          shRes,
          auditRes,
        ] = await Promise.all([
          supabase.from('roles').select('*').order('role_id', { ascending: true }),
          supabase
            .from('users')
            .select(
              'user_id, username, email, full_name, phone, role_id, is_active, last_login, created_at'
            )
            .order('user_id', { ascending: true }),
          supabase.from('organizations').select('*').order('organization_id', { ascending: true }),
          supabase.from('disaster_types').select('*').order('type_id', { ascending: true }),
          supabase.from('locations').select('*').order('location_id', { ascending: true }),
          supabase
            .from('disasters')
            .select('*')
            .order('start_date', { ascending: false })
            .order('disaster_id', { ascending: false }),
          supabase.from('response_teams').select('*').order('team_id', { ascending: true }),
          supabase.from('missions').select('*').order('mission_id', { ascending: false }),
          supabase
            .from('reports')
            .select('*')
            .order('report_date', { ascending: false })
            .order('report_id', { ascending: false }),
          supabase.from('shelters').select('*').order('shelter_id', { ascending: true }),
          supabase
            .from('audit_log')
            .select('*')
            .order('performed_at', { ascending: false })
            .order('log_id', { ascending: false })
            .limit(200),
        ]);

        const firstErr =
          rolesRes.error ||
          usersRes.error ||
          orgsRes.error ||
          typesRes.error ||
          locsRes.error ||
          disRes.error ||
          teamsRes.error ||
          misRes.error ||
          repRes.error ||
          shRes.error ||
          auditRes.error;

        if (firstErr) {
          setConnectionError(friendlyDbError(firstErr));
          return;
        }

        const nextDb: SentinelDatabase = {
          roles: (rolesRes.data ?? []) as Role[],
          users: (usersRes.data ?? []) as User[],
          organizations: orgsRes.data ?? [],
          disaster_types: typesRes.data ?? [],
          locations: (locsRes.data ?? []).map((l) => ({
            ...l,
            latitude: l.latitude === null || l.latitude === undefined ? null : Number(l.latitude),
            longitude:
              l.longitude === null || l.longitude === undefined ? null : Number(l.longitude),
          })),
          disasters: (disRes.data ?? []).map((d) => ({
            ...d,
            affected_people: Number(d.affected_people ?? 0),
          })),
          response_teams: (teamsRes.data ?? []).map((t) => ({
            ...t,
            members_count: Number(t.members_count ?? 1),
          })),
          missions: (misRes.data ?? []).map((m) => ({
            ...m,
            progress: Number(m.progress ?? 0),
          })),
          reports: (repRes.data ?? []).map((r) => ({
            ...r,
            people_rescued: Number(r.people_rescued ?? 0),
          })),
          shelters: (shRes.data ?? []).map((s) => ({
            ...s,
            capacity: Number(s.capacity ?? 0),
            current_occupancy: Number(s.current_occupancy ?? 0),
          })),
          audit_log: auditRes.data ?? [],
        };

        setDb(nextDb);
        setConnectionError(null);

        // Restore session user if stored in sessionStorage
        const savedId = safeGet('session', SESSION_USER_KEY);
        if (savedId) {
          const idNum = Number(savedId);
          const foundUser = nextDb.users.find((u) => u.user_id === idNum && u.is_active);
          if (foundUser) {
            const foundRole = nextDb.roles.find((r) => r.role_id === foundUser.role_id) ?? null;
            setSessionUser(foundUser);
            setSessionRole(foundRole);
          } else {
            safeSet('session', SESSION_USER_KEY, null);
            setSessionUser(null);
            setSessionRole(null);
          }
        }
      } catch (err) {
        setConnectionError(err instanceof Error ? err.message : 'Unable to reach server.');
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    []
  );

  useEffect(() => {
    void refreshAll(true);
  }, [refreshAll]);

  const currentUser = sessionUser
    ? db.users.find((u) => u.user_id === sessionUser.user_id) ?? sessionUser
    : null;
  const currentRole = currentUser
    ? db.roles.find((r) => r.role_id === currentUser.role_id) ?? sessionRole
    : null;

  const getRole = useCallback(
    (roleId: number) => db.roles.find((r) => r.role_id === roleId),
    [db.roles]
  );

  const getUser = useCallback(
    (userId: number | null) =>
      userId === null ? undefined : db.users.find((u) => u.user_id === userId),
    [db.users]
  );

  // --- AUTH ---
  const login = async (username: string, password: string): Promise<ActionResult> => {
    if (!supabase) {
      return {
        ok: false,
        message: 'Add your Supabase anon key in src/config/supabaseConfig.ts first.',
      };
    }

    const { data, error } = await supabase.rpc('sp_login', {
      p_identifier: username.trim(),
      p_password: password,
    });

    if (error) {
      return { ok: false, message: friendlyDbError(error) };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      return { ok: false, message: 'Invalid username or password.' };
    }

    const loggedUser: User = {
      user_id: row.user_id,
      username: row.username,
      email: row.email,
      full_name: row.full_name,
      phone: row.phone,
      role_id: row.role_id,
      is_active: row.is_active,
      last_login: row.last_login,
      created_at: row.created_at,
    };
    const loggedRole: Role = {
      role_id: row.role_id,
      role_name: row.role_name,
      can_write: row.can_write,
      can_delete: row.can_delete,
      can_admin: row.can_admin,
    };

    safeSet('session', SESSION_USER_KEY, String(loggedUser.user_id));
    setSessionUser(loggedUser);
    setSessionRole(loggedRole);

    await refreshAll(true);
    pushToast({
      title: `Welcome back, ${loggedUser.full_name}`,
      description: `Signed in as ${loggedRole.role_name} (${loggedUser.username}).`,
      variant: 'success',
    });
    return { ok: true, message: 'Authenticated' };
  };

  const logout = () => {
    safeSet('session', SESSION_USER_KEY, null);
    setSessionUser(null);
    setSessionRole(null);
    pushToast({
      title: 'Signed out',
      description: 'Session ended safely.',
      variant: 'info',
    });
  };

  // --- City stats summary (mirrors fn_city_report) ---
  const fnCityReport = useCallback(
    (city: string): CityReportRow | null => {
      const locs = db.locations.filter((l) => l.city.toLowerCase() === city.toLowerCase());
      if (locs.length === 0) return null;
      const locIds = new Set(locs.map((l) => l.location_id));
      const dis = db.disasters.filter((d) => locIds.has(d.location_id));
      const disIds = new Set(dis.map((d) => d.disaster_id));
      const mis = db.missions.filter((m) => disIds.has(m.disaster_id));
      const sh = db.shelters.filter((s) => locIds.has(s.location_id));
      return {
        city: locs[0].city,
        disasters: dis.length,
        missions: mis.length,
        shelters: sh.length,
      };
    },
    [db.locations, db.disasters, db.missions, db.shelters]
  );

  // --- DISASTERS ---
  const createDisaster: DatabaseContextValue['createDisaster'] = async (input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) {
      return { ok: false, message: 'Permission denied: your role cannot create disasters.' };
    }
    if (!input.title.trim()) return { ok: false, message: 'Disaster title is required.' };
    if (input.affected_people < 0) {
      return { ok: false, message: 'Affected people cannot be negative.' };
    }
    if (input.end_date && input.end_date < input.start_date) {
      return { ok: false, message: 'End date cannot be earlier than start date.' };
    }

    const { data, error } = await supabase
      .from('disasters')
      .insert({
        title: input.title.trim(),
        type_id: input.type_id,
        location_id: input.location_id,
        organization_id: input.organization_id,
        severity: input.severity,
        status: input.status,
        affected_people: Math.floor(input.affected_people),
        start_date: input.start_date,
        end_date: input.end_date || null,
        created_by: currentUser.user_id,
      })
      .select()
      .single();

    if (error) return { ok: false, message: friendlyDbError(error) };

    await refreshAll(true);
    if (data?.disaster_id) highlight('disasters', data.disaster_id);
    pushToast({
      title: `Incident #${data?.disaster_id ?? ''} recorded`,
      description: `"${input.title.trim()}" saved (${input.severity} · ${Math.floor(input.affected_people).toLocaleString()} affected).`,
      variant: 'success',
    });
    return { ok: true, message: 'Created' };
  };

  const updateDisaster: DatabaseContextValue['updateDisaster'] = async (disaster_id, input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) {
      return { ok: false, message: 'Permission denied: your role cannot edit disasters.' };
    }
    const existing = db.disasters.find((d) => d.disaster_id === disaster_id);
    if (!existing) return { ok: false, message: 'Disaster not found.' };

    const merged = { ...existing, ...input };
    if (merged.affected_people < 0) {
      return { ok: false, message: 'Affected people cannot be negative.' };
    }
    if (merged.end_date && merged.end_date < merged.start_date) {
      return { ok: false, message: 'End date cannot be earlier than start date.' };
    }

    const { error } = await supabase
      .from('disasters')
      .update({
        title: merged.title.trim(),
        type_id: merged.type_id,
        location_id: merged.location_id,
        organization_id: merged.organization_id,
        severity: merged.severity,
        status: merged.status,
        affected_people: Math.floor(merged.affected_people),
        start_date: merged.start_date,
        end_date: merged.end_date || null,
      })
      .eq('disaster_id', disaster_id);

    if (error) return { ok: false, message: friendlyDbError(error) };

    const changes: string[] = [];
    if (existing.status !== merged.status) changes.push(`Status: ${existing.status} → ${merged.status}`);
    if (existing.severity !== merged.severity)
      changes.push(`Severity: ${existing.severity} → ${merged.severity}`);

    await refreshAll(true);
    highlight('disasters', disaster_id);
    pushToast({
      title: `Updated "${merged.title.trim()}"`,
      description: changes.length > 0 ? changes.join(' · ') : 'Changes saved.',
      variant: 'success',
    });
    return { ok: true, message: 'Updated' };
  };

  const deleteDisasterSecure: DatabaseContextValue['deleteDisasterSecure'] = async (
    disaster_id
  ) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_delete) {
      pushToast({
        title: 'Permission denied',
        description: 'Your role does not have permission to delete disasters.',
        variant: 'danger',
      });
      return { ok: false, message: 'Permission denied.' };
    }

    const target = db.disasters.find((d) => d.disaster_id === disaster_id);
    const cascadedMissions = db.missions.filter((m) => m.disaster_id === disaster_id).length;
    const cascadedReports = db.reports.filter((r) => r.disaster_id === disaster_id).length;

    const { error } = await supabase.rpc('fn_delete_disaster_secure', {
      p_disaster_id: disaster_id,
      p_user_id: currentUser.user_id,
    });

    if (error) {
      const msg = friendlyDbError(error);
      pushToast({ title: 'Delete failed', description: msg, variant: 'danger' });
      return { ok: false, message: msg };
    }

    await refreshAll(true);
    pushToast({
      title: `Deleted "${target?.title ?? '#' + disaster_id}"`,
      description: `Also removed ${cascadedMissions} linked mission(s) and ${cascadedReports} report(s).`,
      variant: 'warning',
    });
    return { ok: true, message: 'Deleted' };
  };

  // --- TEAMS & MISSIONS ---
  const createTeam: DatabaseContextValue['createTeam'] = async (input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) {
      return { ok: false, message: 'Permission denied: your role cannot add response teams.' };
    }
    if (!input.team_name.trim()) return { ok: false, message: 'Team name is required.' };
    if (input.members_count < 1) return { ok: false, message: 'A team must have at least 1 member.' };

    const { data, error } = await supabase
      .from('response_teams')
      .insert({
        organization_id: input.organization_id,
        team_name: input.team_name.trim(),
        team_type: input.team_type,
        members_count: Math.floor(input.members_count),
        is_available: input.is_available,
      })
      .select()
      .single();

    if (error) return { ok: false, message: friendlyDbError(error) };

    await refreshAll(true);
    if (data?.team_id) highlight('teams', data.team_id);
    pushToast({
      title: `Team "${input.team_name.trim()}" registered`,
      description: `${input.team_type} unit · ${Math.floor(input.members_count)} members.`,
      variant: 'success',
    });
    return { ok: true, message: 'Team added' };
  };

  const toggleTeamAvailability: DatabaseContextValue['toggleTeamAvailability'] = async (
    team_id
  ) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) return { ok: false, message: 'Permission denied.' };
    const team = db.response_teams.find((t) => t.team_id === team_id);
    if (!team) return { ok: false, message: 'Team not found.' };

    const nextAvail = !team.is_available;
    const { error } = await supabase
      .from('response_teams')
      .update({ is_available: nextAvail })
      .eq('team_id', team_id);

    if (error) {
      const msg = friendlyDbError(error);
      pushToast({ title: 'Update failed', description: msg, variant: 'danger' });
      return { ok: false, message: msg };
    }

    await refreshAll(true);
    pushToast({
      title: `${team.team_name} is now ${nextAvail ? 'Available' : 'Deployed'}`,
      variant: 'info',
    });
    return { ok: true, message: 'Updated' };
  };

  const assignMission: DatabaseContextValue['assignMission'] = async (input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) {
      return { ok: false, message: 'Permission denied: your role cannot assign missions.' };
    }
    if (!input.mission_name.trim()) return { ok: false, message: 'Mission name is required.' };
    if (input.progress < 0 || input.progress > 100) {
      return { ok: false, message: 'Progress must be between 0 and 100.' };
    }

    const { data, error } = await supabase.rpc('sp_assign_mission', {
      p_disaster_id: input.disaster_id,
      p_team_id: input.team_id,
      p_mission_name: input.mission_name.trim(),
      p_description: input.description.trim() || null,
      p_priority: input.priority,
      p_status: input.status,
      p_progress: Math.floor(input.progress),
      p_assigned_by: currentUser.user_id,
      p_start_date: input.start_date || todayDate(),
    });

    if (error) return { ok: false, message: friendlyDbError(error) };

    const team = db.response_teams.find((t) => t.team_id === input.team_id);
    await refreshAll(true);
    if (typeof data === 'number') highlight('missions', data);
    pushToast({
      title: `Mission #${data ?? ''} assigned`,
      description: `"${input.mission_name.trim()}" dispatched to ${team?.team_name ?? 'team'}.`,
      variant: 'success',
    });
    return { ok: true, message: 'Assigned' };
  };

  const updateMission: DatabaseContextValue['updateMission'] = async (mission_id, input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) return { ok: false, message: 'Permission denied.' };
    const existing = db.missions.find((m) => m.mission_id === mission_id);
    if (!existing) return { ok: false, message: 'Mission not found.' };

    const merged = { ...existing, ...input };
    if (input.progress !== undefined) {
      if (input.progress === 100 && merged.status !== 'Completed') {
        merged.status = 'Completed';
        merged.end_date = todayDate();
      } else if (input.progress > 0 && merged.status === 'Pending') {
        merged.status = 'In Progress';
      }
    }

    // Optimistic local state update so dragging the progress slider feels instant
    setDb((prev) => ({
      ...prev,
      missions: prev.missions.map((m) => (m.mission_id === mission_id ? merged : m)),
    }));

    const { error } = await supabase
      .from('missions')
      .update({
        progress: merged.progress,
        status: merged.status,
        end_date: merged.end_date,
      })
      .eq('mission_id', mission_id);

    if (error) {
      await refreshAll(true);
      return { ok: false, message: friendlyDbError(error) };
    }
    return { ok: true, message: 'Updated' };
  };

  const completeMission: DatabaseContextValue['completeMission'] = async (mission_id) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) {
      return { ok: false, message: 'Permission denied: your role cannot complete missions.' };
    }
    const existing = db.missions.find((m) => m.mission_id === mission_id);

    const { error } = await supabase.rpc('sp_complete_mission', {
      p_mission_id: mission_id,
      p_user_id: currentUser.user_id,
    });

    if (error) {
      const msg = friendlyDbError(error);
      pushToast({ title: 'Could not complete mission', description: msg, variant: 'danger' });
      return { ok: false, message: msg };
    }

    await refreshAll(true);
    highlight('missions', mission_id);
    pushToast({
      title: 'Mission completed',
      description: `"${existing?.mission_name ?? '#' + mission_id}" reached 100%.`,
      variant: 'success',
    });
    return { ok: true, message: 'Completed' };
  };

  const deleteMission: DatabaseContextValue['deleteMission'] = async (mission_id) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_delete) {
      return { ok: false, message: 'You do not have permission to delete missions.' };
    }
    const existing = db.missions.find((m) => m.mission_id === mission_id);

    const { error } = await supabase.from('missions').delete().eq('mission_id', mission_id);
    if (error) {
      const msg = friendlyDbError(error);
      pushToast({ title: 'Delete failed', description: msg, variant: 'danger' });
      return { ok: false, message: msg };
    }

    await refreshAll(true);
    pushToast({
      title: `Mission "${existing?.mission_name ?? '#' + mission_id}" removed`,
      description: 'Linked reports were kept as general incident reports.',
      variant: 'warning',
    });
    return { ok: true, message: 'Deleted' };
  };

  // --- REPORTS ---
  const logReport: DatabaseContextValue['logReport'] = async (input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser) return { ok: false, message: 'You must be signed in to file a report.' };
    if (!input.title.trim()) return { ok: false, message: 'Report title is required.' };
    if (input.people_rescued < 0) {
      return { ok: false, message: 'People rescued cannot be negative.' };
    }

    const { data, error } = await supabase.rpc('sp_log_report_full', {
      p_disaster_id: input.disaster_id,
      p_mission_id: input.mission_id,
      p_reporter_id: currentUser.user_id,
      p_title: input.title.trim(),
      p_description: input.description.trim() || input.title.trim(),
      p_rescued: Math.floor(input.people_rescued),
    });

    if (error) return { ok: false, message: friendlyDbError(error) };

    await refreshAll(true);
    if (typeof data === 'number') highlight('reports', data);
    pushToast({
      title: `Report #${data ?? ''} submitted`,
      description: `"${input.title.trim()}" · ${Math.floor(input.people_rescued)} rescued · awaiting verification.`,
      variant: 'success',
    });
    return { ok: true, message: 'Submitted' };
  };

  const verifyReport: DatabaseContextValue['verifyReport'] = async (report_id) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) {
      pushToast({
        title: 'Permission denied',
        description: 'Only staff or administrators can verify reports.',
        variant: 'danger',
      });
      return { ok: false, message: 'Permission denied.' };
    }

    const { error } = await supabase.rpc('sp_verify_report', {
      p_report_id: report_id,
      p_user_id: currentUser.user_id,
    });

    if (error) {
      const msg = friendlyDbError(error);
      pushToast({ title: 'Verification failed', description: msg, variant: 'danger' });
      return { ok: false, message: msg };
    }

    await refreshAll(true);
    highlight('reports', report_id);
    pushToast({
      title: `Report #${report_id} verified`,
      description: `Verified by ${currentUser.full_name} (${currentRole.role_name}).`,
      variant: 'success',
    });
    return { ok: true, message: 'Verified' };
  };

  const deleteReport: DatabaseContextValue['deleteReport'] = async (report_id) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_delete) return { ok: false, message: 'Permission denied.' };

    const { error } = await supabase.from('reports').delete().eq('report_id', report_id);
    if (error) {
      const msg = friendlyDbError(error);
      pushToast({ title: 'Delete failed', description: msg, variant: 'danger' });
      return { ok: false, message: msg };
    }

    await refreshAll(true);
    pushToast({ title: `Report #${report_id} deleted`, variant: 'warning' });
    return { ok: true, message: 'Deleted' };
  };

  // --- SHELTERS ---
  const createShelter: DatabaseContextValue['createShelter'] = async (input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) {
      return { ok: false, message: 'Permission denied: your role cannot add shelters.' };
    }
    if (!input.shelter_name.trim()) return { ok: false, message: 'Shelter name is required.' };
    if (input.capacity <= 0) return { ok: false, message: 'Capacity must be greater than 0.' };
    if (input.current_occupancy < 0 || input.current_occupancy > input.capacity) {
      return {
        ok: false,
        message: `Occupancy (${input.current_occupancy}) must be between 0 and capacity (${input.capacity}).`,
      };
    }

    const { data, error } = await supabase
      .from('shelters')
      .insert({
        organization_id: input.organization_id,
        shelter_name: input.shelter_name.trim(),
        location_id: input.location_id,
        capacity: Math.floor(input.capacity),
        current_occupancy: Math.floor(input.current_occupancy),
        contact_phone: input.contact_phone?.trim() || null,
        status: input.status,
      })
      .select()
      .single();

    if (error) return { ok: false, message: friendlyDbError(error) };

    await refreshAll(true);
    if (data?.shelter_id) highlight('shelters', data.shelter_id);
    pushToast({
      title: `Shelter "${input.shelter_name.trim()}" added`,
      description: `Capacity ${data?.current_occupancy}/${data?.capacity} · ${data?.status}`,
      variant: 'success',
    });
    return { ok: true, message: 'Shelter added' };
  };

  const updateShelter: DatabaseContextValue['updateShelter'] = async (shelter_id, input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_write) {
      return { ok: false, message: 'Permission denied: your role cannot edit shelters.' };
    }
    const existing = db.shelters.find((s) => s.shelter_id === shelter_id);
    if (!existing) return { ok: false, message: 'Shelter not found.' };

    const merged: Shelter = { ...existing, ...input };
    if (merged.capacity <= 0) return { ok: false, message: 'Capacity must be greater than 0.' };
    if (merged.current_occupancy < 0 || merged.current_occupancy > merged.capacity) {
      return {
        ok: false,
        message: `Occupancy (${merged.current_occupancy}) cannot exceed capacity (${merged.capacity}).`,
      };
    }

    const { data, error } = await supabase
      .from('shelters')
      .update({
        organization_id: merged.organization_id,
        shelter_name: merged.shelter_name.trim(),
        location_id: merged.location_id,
        capacity: Math.floor(merged.capacity),
        current_occupancy: Math.floor(merged.current_occupancy),
        contact_phone: merged.contact_phone?.trim() || null,
        status: merged.status,
      })
      .eq('shelter_id', shelter_id)
      .select()
      .single();

    if (error) return { ok: false, message: friendlyDbError(error) };

    const returnedStatus = (data?.status ?? merged.status) as ShelterStatus;
    const statusFlipped = existing.status !== returnedStatus;

    await refreshAll(true);
    highlight('shelters', shelter_id);
    pushToast({
      title: statusFlipped
        ? `${merged.shelter_name.trim()} is now ${returnedStatus}`
        : `Updated ${merged.shelter_name.trim()}`,
      description: `${merged.current_occupancy} / ${merged.capacity} occupied (${Math.round(
        (merged.current_occupancy / merged.capacity) * 100
      )}%).${statusFlipped ? ` Status switched ${existing.status} → ${returnedStatus}.` : ''}`,
      variant: returnedStatus === 'Full' && statusFlipped ? 'warning' : 'success',
    });
    return { ok: true, message: 'Updated' };
  };

  const adjustShelterOccupancy: DatabaseContextValue['adjustShelterOccupancy'] = async (
    shelter_id,
    delta
  ) => {
    const existing = db.shelters.find((s) => s.shelter_id === shelter_id);
    if (!existing) return { ok: false, message: 'Shelter not found.' };
    if (existing.status === 'Closed') {
      pushToast({
        title: 'Shelter is closed',
        description: 'Re-open the shelter via Edit before changing occupancy.',
        variant: 'warning',
      });
      return { ok: false, message: 'Shelter is closed.' };
    }
    const target = existing.current_occupancy + delta;
    if (target > existing.capacity) {
      pushToast({
        title: 'Capacity limit reached',
        description: `Cannot set occupancy to ${target} because maximum capacity is ${existing.capacity}.`,
        variant: 'danger',
      });
      return { ok: false, message: 'Exceeds capacity.' };
    }
    if (target < 0) return { ok: false, message: 'Cannot go below 0.' };
    return updateShelter(shelter_id, { current_occupancy: target });
  };

  const deleteShelter: DatabaseContextValue['deleteShelter'] = async (shelter_id) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_delete) return { ok: false, message: 'Permission denied.' };
    const existing = db.shelters.find((s) => s.shelter_id === shelter_id);

    const { error } = await supabase.from('shelters').delete().eq('shelter_id', shelter_id);
    if (error) {
      const msg = friendlyDbError(error);
      pushToast({ title: 'Delete failed', description: msg, variant: 'danger' });
      return { ok: false, message: msg };
    }

    await refreshAll(true);
    pushToast({
      title: `Shelter "${existing?.shelter_name ?? '#' + shelter_id}" removed`,
      variant: 'warning',
    });
    return { ok: true, message: 'Deleted' };
  };

  // --- USERS (Admin only) ---
  const createUser: DatabaseContextValue['createUser'] = async (input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_admin) {
      return { ok: false, message: 'Permission denied: administrator access required.' };
    }
    if (!input.username.trim() || !input.email.trim() || !input.full_name.trim()) {
      return { ok: false, message: 'Username, email, and full name are required.' };
    }
    if (input.password.length < 4) {
      return { ok: false, message: 'Password must be at least 4 characters.' };
    }

    const { data, error } = await supabase.rpc('sp_create_user', {
      p_actor_id: currentUser.user_id,
      p_username: input.username.trim(),
      p_email: input.email.trim().toLowerCase(),
      p_password: input.password,
      p_full_name: input.full_name.trim(),
      p_phone: input.phone?.trim() || null,
      p_role_id: input.role_id,
      p_is_active: input.is_active,
    });

    if (error) return { ok: false, message: friendlyDbError(error) };

    await refreshAll(true);
    if (typeof data === 'number') highlight('users', data);
    pushToast({
      title: `User "${input.username.trim()}" created`,
      description: 'Account created with encrypted password.',
      variant: 'success',
    });
    return { ok: true, message: 'User created' };
  };

  const updateUser: DatabaseContextValue['updateUser'] = async (user_id, input) => {
    if (!supabase) return { ok: false, message: 'Not connected.' };
    if (!currentUser || !currentRole?.can_admin) {
      return { ok: false, message: 'Administrator access required.' };
    }
    if (user_id === currentUser.user_id && input.is_active === false) {
      return { ok: false, message: 'You cannot deactivate your own active Admin session.' };
    }
    const existing = db.users.find((u) => u.user_id === user_id);
    if (!existing) return { ok: false, message: 'User not found.' };

    const { error } = await supabase
      .from('users')
      .update({
        full_name: input.full_name !== undefined ? input.full_name.trim() : existing.full_name,
        email: input.email !== undefined ? input.email.trim().toLowerCase() : existing.email,
        phone: input.phone !== undefined ? input.phone : existing.phone,
        role_id: input.role_id !== undefined ? input.role_id : existing.role_id,
        is_active: input.is_active !== undefined ? input.is_active : existing.is_active,
      })
      .eq('user_id', user_id);

    if (error) return { ok: false, message: friendlyDbError(error) };

    await refreshAll(true);
    highlight('users', user_id);
    pushToast({
      title: `Updated user "${existing.username}"`,
      variant: 'success',
    });
    return { ok: true, message: 'User updated' };
  };

  return (
    <DatabaseContext.Provider
      value={{
        db,
        isConfigured,
        loading,
        syncing,
        connectionError,
        currentUser,
        currentRole,
        darkMode,
        lastHighlightedId,
        toasts,
        setDarkMode,
        dismissToast,
        pushToast,
        refreshAll,
        login,
        logout,
        getRole,
        getUser,
        fnCityReport,
        createDisaster,
        updateDisaster,
        deleteDisasterSecure,
        createTeam,
        toggleTeamAvailability,
        assignMission,
        updateMission,
        completeMission,
        deleteMission,
        logReport,
        verifyReport,
        deleteReport,
        createShelter,
        updateShelter,
        adjustShelterOccupancy,
        deleteShelter,
        createUser,
        updateUser,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
};

export function useDatabase(): DatabaseContextValue {
  const ctx = useContext(DatabaseContext);
  if (!ctx) throw new Error('useDatabase must be used inside DatabaseProvider');
  return ctx;
}
