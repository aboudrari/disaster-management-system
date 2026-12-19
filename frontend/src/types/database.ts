// TypeScript models matching Sentinel's 11 database tables

export type OrganizationType = 'Government' | 'NGO' | 'Emergency Service' | 'Hospital' | 'Other';
export type DisasterCategory = 'Natural' | 'Man-made' | 'Biological';
export type SeverityLevel = 'Low' | 'Moderate' | 'High' | 'Critical';
export type DisasterStatus = 'Active' | 'Contained' | 'Resolved';
export type TeamType = 'Medical' | 'Fire' | 'Rescue' | 'Logistics';
export type MissionPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type MissionStatus = 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
export type ShelterStatus = 'Open' | 'Full' | 'Closed';
export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE';

// 1. roles
export interface Role {
  role_id: number;
  role_name: 'Admin' | 'Employee' | 'Citizen' | string;
  can_write: boolean;
  can_delete: boolean;
  can_admin: boolean;
}

// 2. users (password_hash is NEVER fetched to the browser)
export interface User {
  user_id: number;
  username: string;
  email: string;
  full_name: string;
  phone: string | null;
  role_id: number;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
}

// 3. organizations
export interface Organization {
  organization_id: number;
  organization_name: string;
  organization_type: OrganizationType;
  email: string | null;
  phone: string | null;
  address: string;
  country: string;
  created_at: string;
}

// 4. disaster_types
export interface DisasterType {
  type_id: number;
  type_name: string;
  category: DisasterCategory;
}

// 5. locations
export interface Location {
  location_id: number;
  location_name: string;
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
}

// 6. disasters
export interface Disaster {
  disaster_id: number;
  title: string;
  type_id: number;
  location_id: number;
  organization_id: number;
  severity: SeverityLevel;
  status: DisasterStatus;
  affected_people: number;
  start_date: string; // YYYY-MM-DD
  end_date: string | null;
  created_by: number;
  created_at: string;
}

// 7. response_teams
export interface ResponseTeam {
  team_id: number;
  organization_id: number;
  team_name: string;
  team_type: TeamType;
  members_count: number;
  is_available: boolean;
}

// 8. missions
export interface Mission {
  mission_id: number;
  disaster_id: number;
  team_id: number;
  mission_name: string;
  description: string | null;
  priority: MissionPriority;
  status: MissionStatus;
  progress: number; // 0..100
  assigned_by: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

// 9. reports
export interface Report {
  report_id: number;
  disaster_id: number;
  mission_id: number | null;
  reporter_id: number;
  title: string;
  description: string;
  people_rescued: number;
  report_date: string; // YYYY-MM-DD
  is_verified: boolean;
  verified_by: number | null;
  created_at: string;
}

// 10. shelters
export interface Shelter {
  shelter_id: number;
  organization_id: number;
  shelter_name: string;
  location_id: number;
  capacity: number;
  current_occupancy: number;
  contact_phone: string | null;
  status: ShelterStatus;
}

// 11. audit_log (populated automatically by database triggers/functions)
export interface AuditLog {
  log_id: number;
  table_name: string;
  record_id: number;
  action: AuditAction;
  performed_by: number | null;
  details: string | null;
  performed_at: string;
}

export interface SentinelDatabase {
  roles: Role[];
  users: User[];
  organizations: Organization[];
  disaster_types: DisasterType[];
  locations: Location[];
  disasters: Disaster[];
  response_teams: ResponseTeam[];
  missions: Mission[];
  reports: Report[];
  shelters: Shelter[];
  audit_log: AuditLog[];
}

export type ScreenId =
  | 'disasters'
  | 'missions'
  | 'reports'
  | 'shelters'
  | 'users'
  | 'sql';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  sqlTag?: string;
  variant: 'success' | 'warning' | 'danger' | 'info';
  createdAt: number;
}

export interface ActionResult {
  ok: boolean;
  message: string;
}
