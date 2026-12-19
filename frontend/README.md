# SENTINEL — Disaster Management System (Frontend)

Live, animated web interface for the **Sentinel** Disaster Management System — connected directly to **Supabase** with **zero mock data**.

## Quick Setup (3 Steps)

### 1. Run the RPC & auth SQL in Supabase
Open your Supabase Dashboard → **SQL Editor → New query**, paste **`supabase/supabase_rpc.sql`**, and click **Run**.

This enables encrypted password hashing, upgrades existing placeholder passwords (`admin1` / `admin123`, `emp1` / `emp123`, `cit1` / `cit123`), creates all database functions (`sp_login`, `sp_create_user`, `sp_verify_report`, `sp_assign_mission`, `sp_complete_mission`, `sp_log_report_full`, `fn_delete_disaster_secure`), and hides `password_hash` from public reads.

### 2. Add your Supabase `anon` key
Open **`src/config/supabaseConfig.ts`** and paste your project's public `anon` key *(from Supabase Dashboard → Project Settings → API)* — **or** create a `.env` file using `.env.example`:

```env
VITE_SUPABASE_URL=https://oeqvqjdcxzrvadiliugg.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key-here
```

> Never put your `service_role` secret key in frontend code.

### 3. Install & run
```bash
npm install
npm run dev
```

## Deploy Online (Vercel / Netlify)
- Build command: `npm run build`
- Output directory: `dist`
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under Environment Variables.
