# SENTINEL — Disaster Management System

**SENTINEL** is a live, full-stack Disaster Management Command System for tracking emergency incidents, dispatching response teams, logging verified field reports, monitoring shelter capacity, and recording automated audit trails — built with **React**, **TypeScript**, and **Supabase**.

---

## Key Features

- **Live Direct Database Connection** — Powered directly by Supabase (`@supabase/supabase-js`) with real-time sync and zero hardcoded mock data.
- **Role-Based Access Control (RBAC)** — Three permission tiers enforced across both the UI and database functions (`Admin`, `Employee`, `Citizen`).
- **Secure Password Hashing (`bcrypt`)** — Passwords are hashed and verified server-side via `pgcrypto` (`sp_login`, `sp_create_user`). The `password_hash` column is blocked from public client reads and writes.
- **Automated Database Triggers**
  - **`trg_disaster_audit_check`** — Automatically logs `INSERT`, status/severity `UPDATE`, and `DELETE` events on `disasters` to `audit_log`.
  - **`trg_shelter_status_check`** — Automatically switches shelter status between `Open` and `Full` based on `current_occupancy` vs. `capacity` and logs status transitions.
- **Interactive Animated Interface** — Navy (`#0B1526`) & burnt orange (`#C2410C`) operational UI with dark mode toggle, keyboard command palette (`Ctrl+K` / `⌘K`), Framer Motion transitions, and an animated incident radar map.
- **7 Interactive Screens**
  1. **Sign-In Portal** — Live telemetry strip, animated map, and server-side authentication.
  2. **Disasters & Live Map** — Incident creation, editing, severity/status filtering, detail inspector, and secure cascading delete.
  3. **Teams & Missions** — Response team management, mission dispatch, live progress tracking (`0–100%`), and completion workflows.
  4. **Field Reports** — Rescue report logging with validation, optional mission linking, and staff verification.
  5. **Shelters** — Real-time occupancy meters, quick occupancy adjustments, and automatic `Open ↔ Full` status handling.
  6. **Users & Admin** — Operator management, role assignment, and account activation *(Admin only)*.
  7. **Reports & Audit Log** — 6 live summary reports, city statistics lookup, coordinate formatter, and full audit history.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 |
| **Motion & Icons** | Framer Motion, Lucide React |
| **Database & API** | Supabase (PostgreSQL, PostgREST RPC, Row Level Security) |
| **Auth Security** | PostgreSQL `pgcrypto` (`bcrypt`, cost factor `10`) + column-level grants |

---

## Project Structure

```text
disaster-management-system/
├── database/
│   ├── schema.sql          # 11 relational tables, keys, CHECK constraints, cascades
│   ├── seed_data.sql       # Initial reference and sample operational records
│   ├── procedures.sql      # sp_log_report, fn_coords, fn_city_report, DeleteDisasterSecure
│   ├── triggers.sql        # trg_disaster_audit & trg_shelter_status triggers
│   └── queries.sql         # 6 analytical & operational reporting queries
├── frontend/
│   ├── supabase/
│   │   └── supabase_rpc.sql    # pgcrypto bcrypt setup, RPC wrappers & column grants
│   ├── src/
│   │   ├── config/supabaseConfig.ts  # External Supabase URL & public key config
│   │   ├── lib/supabaseClient.ts     # Shared Supabase client singleton
│   │   ├── store/DatabaseContext.tsx # Live state, parallel sync & async mutations
│   │   ├── types/database.ts         # TypeScript models for all 11 tables
│   │   ├── components/               # Sidebar, CommandPalette, CyprusMap, MotionPrimitives
│   │   └── screens/                  # 7 operational screens
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## Database Schema (11 Tables)

| # | Table | Purpose | Key Rules |
| :- | :--- | :--- | :--- |
| 1 | `roles` | Permission tiers (`Admin`, `Employee`, `Citizen`) | `can_write`, `can_delete`, `can_admin` |
| 2 | `users` | System accounts & credentials | Unique `username` & `email`, `bcrypt` `password_hash` |
| 3 | `organizations` | Government, NGO, hospital & emergency agencies | `CHECK` on `organization_type` |
| 4 | `disaster_types` | Hazard taxonomy (`Flood`, `Earthquake`, `Fire`) | `Natural`, `Man-made`, `Biological` |
| 5 | `locations` | Operational zones & GPS coordinates | `latitude` `[-90, 90]`, `longitude` `[-180, 180]` |
| 6 | `disasters` | Active & historical incidents | `affected_people >= 0`, `end_date >= start_date` |
| 7 | `response_teams` | Field units linked to organizations | `UNIQUE (organization_id, team_name)`, `members_count >= 1` |
| 8 | `missions` | Team deployments per disaster | `ON DELETE CASCADE`, `progress` `0–100` |
| 9 | `reports` | Field updates & rescue counts | `ON DELETE CASCADE` (disaster), `SET NULL` (mission/verifier) |
| 10 | `shelters` | Evacuation sites & capacity tracking | `capacity > 0`, `0 <= current_occupancy <= capacity` |
| 11 | `audit_log` | Immutable change history | Populated automatically by triggers & RPCs |

### Default Seed Snapshot
After loading `seed_data.sql`, the database contains:
- **3** roles, **3** users, **2** organizations, **3** disaster types, **2** locations (`Nicosia`, `Famagusta`)
- **2** disasters (`Downtown Flood` — 250 affected; `Harbor Fire` — 80 affected)
- **2** response teams (`Alpha Rescue` — 8 members; `Crescent Medics` — 5 members)
- **4** missions (`0%`, `30%`, `60%`, `100%` progress)
- **2** reports (`40` + `25` = `65` total rescued)
- **3** shelters (`City Sports Hall` `120/300`, `Harbor School Gym` `95/100`, `Old Town Hall` `50/50`)

---

## Setup & Installation

### Prerequisites
- **Node.js** `20+` and **npm** `10+`
- A **Supabase** project

### 1. Set Up the Database (Supabase SQL Editor)
Run the SQL scripts **in order** inside **Supabase Dashboard → SQL Editor → New query**:

1. `database/schema.sql` — creates the 11 tables and constraints
2. `database/seed_data.sql` — inserts initial records
3. `database/procedures.sql` — creates stored functions and `DeleteDisasterSecure`
4. `database/triggers.sql` — installs the disaster audit and shelter status triggers
5. `frontend/supabase/supabase_rpc.sql` — enables `pgcrypto`, upgrades placeholder passwords to `bcrypt` hashes, creates RPC functions (`sp_login`, `sp_create_user`, `fn_delete_disaster_secure`, `sp_verify_report`, `sp_assign_mission`, `sp_complete_mission`, `sp_log_report_full`), and blocks public access to `users.password_hash`

> **Verify hashing:** The final query in `supabase_rpc.sql` should print `$2a$10$...` prefixes for all users (never `'hash_here'`).  
> **Row Level Security (RLS):** If RLS is enabled on your tables, ensure policies allow the required operations for `anon` and set `SECURITY DEFINER` on `trg_disaster_audit()` and `trg_shelter_status()` so triggers can write to `audit_log`.

### 2. Configure the Frontend
Navigate to `frontend/` and create a `.env.local` file *(ignored by Git)* using `.env.example`:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

*(Alternatively, paste those values directly into `frontend/src/config/supabaseConfig.ts` for local testing.)*

> **Security note:** Only use your project's **public `anon` / `sb_publishable_...`** key in frontend code. **Never** commit or expose your `service_role` / `sb_secret_...` key.

### 3. Install & Run Locally

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### 4. Production Build

```bash
cd frontend
npm run build
```

Output is generated in `frontend/dist/`.

---

## Roles & Default Accounts

| Username | Role | Password *(initial)* | Permissions |
| :--- | :--- | :--- | :--- |
| `admin1` | **Admin** | `admin123` | Read, create/edit, secure delete, manage users |
| `emp1` | **Employee** | `emp123` | Read, create/edit incidents, missions, shelters, verify reports |
| `cit1` | **Citizen** | `cit123` | Read live data and submit field reports |

> Change all default passwords before deploying to production.

---

## Deploying Online (Vercel / Netlify)

1. Connect this repository and set the **Root Directory** to `frontend`.
2. **Build Command:** `npm run build`
3. **Output Directory:** `dist`
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Environment Variables**.

---
