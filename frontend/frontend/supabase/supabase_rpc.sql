-- ============================================================
-- SENTINEL — Supabase RPC Functions & Real bcrypt Auth Setup
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. Enable pgcrypto for real bcrypt password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 2. Replace placeholder 'hash_here' passwords with real bcrypt hashes
--    (Safe to re-run: only updates rows still holding 'hash_here')
UPDATE public.users
SET password_hash = extensions.crypt('admin123', extensions.gen_salt('bf', 10))
WHERE username = 'admin1' AND password_hash = 'hash_here';

UPDATE public.users
SET password_hash = extensions.crypt('emp123', extensions.gen_salt('bf', 10))
WHERE username = 'emp1' AND password_hash = 'hash_here';

UPDATE public.users
SET password_hash = extensions.crypt('cit123', extensions.gen_salt('bf', 10))
WHERE username = 'cit1' AND password_hash = 'hash_here';

-- Optional: update any OTHER rows that still have 'hash_here' to default 'sentinel123'
UPDATE public.users
SET password_hash = extensions.crypt('sentinel123', extensions.gen_salt('bf', 10))
WHERE password_hash = 'hash_here';


-- 3. Secure Login (verifies bcrypt hash on the server, never exposes password_hash)
CREATE OR REPLACE FUNCTION public.sp_login(
    p_identifier TEXT,
    p_password   TEXT
)
RETURNS TABLE (
    user_id    INT,
    username   VARCHAR(50),
    email      VARCHAR(120),
    full_name  VARCHAR(120),
    phone      VARCHAR(20),
    role_id    INT,
    is_active  BOOLEAN,
    last_login TIMESTAMP,
    created_at TIMESTAMP,
    role_name  VARCHAR(50),
    can_write  BOOLEAN,
    can_delete BOOLEAN,
    can_admin  BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_user_id INT;
    v_active  BOOLEAN;
    v_hash    VARCHAR(255);
BEGIN
    SELECT u.user_id, u.is_active, u.password_hash
    INTO v_user_id, v_active, v_hash
    FROM public.users u
    WHERE LOWER(u.username) = LOWER(TRIM(p_identifier))
       OR LOWER(u.email)    = LOWER(TRIM(p_identifier))
    LIMIT 1;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Invalid username or password.';
    END IF;

    IF v_active IS NOT TRUE THEN
        RAISE EXCEPTION 'This account is deactivated. Contact an administrator.';
    END IF;

    IF v_hash IS NULL OR v_hash <> crypt(p_password, v_hash) THEN
        RAISE EXCEPTION 'Invalid username or password.';
    END IF;

    UPDATE public.users SET last_login = NOW() WHERE public.users.user_id = v_user_id;

    RETURN QUERY
    SELECT u.user_id, u.username, u.email, u.full_name, u.phone,
           u.role_id, u.is_active, u.last_login, u.created_at,
           r.role_name, r.can_write, r.can_delete, r.can_admin
    FROM public.users u
    JOIN public.roles r ON r.role_id = u.role_id
    WHERE u.user_id = v_user_id;
END;
$$;


-- 4. Create User with real bcrypt hash (Admin only: checks roles.can_admin)
CREATE OR REPLACE FUNCTION public.sp_create_user(
    p_actor_id  INT,
    p_username  TEXT,
    p_email     TEXT,
    p_password  TEXT,
    p_full_name TEXT,
    p_phone     TEXT,
    p_role_id   INT,
    p_is_active BOOLEAN DEFAULT TRUE
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_can_admin BOOLEAN;
    v_new_id    INT;
BEGIN
    SELECT r.can_admin INTO v_can_admin
    FROM public.users u
    JOIN public.roles r ON r.role_id = u.role_id
    WHERE u.user_id = p_actor_id AND u.is_active = TRUE;

    IF v_can_admin IS NOT TRUE THEN
        RAISE EXCEPTION 'Permission denied: administrator access required.';
    END IF;

    IF LENGTH(TRIM(p_password)) < 4 THEN
        RAISE EXCEPTION 'Password must be at least 4 characters.';
    END IF;

    INSERT INTO public.users (username, email, password_hash, full_name, phone, role_id, is_active)
    VALUES (
        TRIM(p_username),
        LOWER(TRIM(p_email)),
        crypt(p_password, gen_salt('bf', 10)),
        TRIM(p_full_name),
        NULLIF(TRIM(COALESCE(p_phone, '')), ''),
        p_role_id,
        COALESCE(p_is_active, TRUE)
    )
    RETURNING user_id INTO v_new_id;

    RETURN v_new_id;
END;
$$;


-- 5. Wrapper for DeleteDisasterSecure (Supabase REST calls FUNCTIONs, not PROCEDUREs)
CREATE OR REPLACE FUNCTION public.fn_delete_disaster_secure(
    p_disaster_id INT,
    p_user_id     INT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    CALL public.DeleteDisasterSecure(p_disaster_id, p_user_id);
    RETURN 'Disaster deleted';
END;
$$;


-- 6. Verify Report (checks roles.can_write = TRUE)
CREATE OR REPLACE FUNCTION public.sp_verify_report(
    p_report_id INT,
    p_user_id   INT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_can_write BOOLEAN;
BEGIN
    SELECT r.can_write INTO v_can_write
    FROM public.users u
    JOIN public.roles r ON r.role_id = u.role_id
    WHERE u.user_id = p_user_id AND u.is_active = TRUE;

    IF v_can_write IS NOT TRUE THEN
        RAISE EXCEPTION 'Permission denied: only staff or administrators can verify reports.';
    END IF;

    UPDATE public.reports
    SET is_verified = TRUE,
        verified_by = p_user_id
    WHERE report_id = p_report_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Report not found.';
    END IF;

    RETURN 'Report verified';
END;
$$;


-- 7. Assign Mission (checks roles.can_write = TRUE, updates team availability)
CREATE OR REPLACE FUNCTION public.sp_assign_mission(
    p_disaster_id  INT,
    p_team_id      INT,
    p_mission_name TEXT,
    p_description  TEXT,
    p_priority     TEXT,
    p_status       TEXT,
    p_progress     INT,
    p_assigned_by  INT,
    p_start_date   DATE DEFAULT CURRENT_DATE
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_can_write BOOLEAN;
    v_new_id    INT;
BEGIN
    SELECT r.can_write INTO v_can_write
    FROM public.users u
    JOIN public.roles r ON r.role_id = u.role_id
    WHERE u.user_id = p_assigned_by AND u.is_active = TRUE;

    IF v_can_write IS NOT TRUE THEN
        RAISE EXCEPTION 'Permission denied: cannot assign missions.';
    END IF;

    INSERT INTO public.missions (
        disaster_id, team_id, mission_name, description,
        priority, status, progress, assigned_by, start_date, end_date
    )
    VALUES (
        p_disaster_id,
        p_team_id,
        TRIM(p_mission_name),
        NULLIF(TRIM(COALESCE(p_description, '')), ''),
        p_priority,
        p_status,
        CASE WHEN p_status = 'Completed' THEN 100 ELSE p_progress END,
        p_assigned_by,
        COALESCE(p_start_date, CURRENT_DATE),
        CASE WHEN p_status = 'Completed' THEN CURRENT_DATE ELSE NULL END
    )
    RETURNING mission_id INTO v_new_id;

    IF p_status = 'In Progress' THEN
        UPDATE public.response_teams SET is_available = FALSE WHERE team_id = p_team_id;
    END IF;

    RETURN v_new_id;
END;
$$;


-- 8. Complete Mission (checks roles.can_write = TRUE, marks team available if no other open missions)
CREATE OR REPLACE FUNCTION public.sp_complete_mission(
    p_mission_id INT,
    p_user_id    INT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_can_write    BOOLEAN;
    v_team_id      INT;
    v_other_active BOOLEAN;
BEGIN
    SELECT r.can_write INTO v_can_write
    FROM public.users u
    JOIN public.roles r ON r.role_id = u.role_id
    WHERE u.user_id = p_user_id AND u.is_active = TRUE;

    IF v_can_write IS NOT TRUE THEN
        RAISE EXCEPTION 'Permission denied: cannot complete missions.';
    END IF;

    UPDATE public.missions
    SET status   = 'Completed',
        progress = 100,
        end_date = CURRENT_DATE
    WHERE mission_id = p_mission_id
    RETURNING team_id INTO v_team_id;

    IF v_team_id IS NULL THEN
        RAISE EXCEPTION 'Mission not found.';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.missions
        WHERE team_id = v_team_id
          AND mission_id <> p_mission_id
          AND status IN ('Pending', 'In Progress')
    ) INTO v_other_active;

    IF NOT v_other_active THEN
        UPDATE public.response_teams SET is_available = TRUE WHERE team_id = v_team_id;
    END IF;

    RETURN 'Mission completed';
END;
$$;


-- 9. Log Report with full description + optional mission_id (plus audit_log entry)
CREATE OR REPLACE FUNCTION public.sp_log_report_full(
    p_disaster_id INT,
    p_mission_id  INT,
    p_reporter_id INT,
    p_title       TEXT,
    p_description TEXT,
    p_rescued     INT
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_new_id INT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.disasters WHERE disaster_id = p_disaster_id) THEN
        RAISE EXCEPTION 'Disaster not found.';
    END IF;
    IF p_rescued < 0 THEN
        RAISE EXCEPTION 'People rescued cannot be negative.';
    END IF;

    INSERT INTO public.reports (
        disaster_id, mission_id, reporter_id, title, description, people_rescued
    )
    VALUES (
        p_disaster_id,
        p_mission_id,
        p_reporter_id,
        TRIM(p_title),
        COALESCE(NULLIF(TRIM(p_description), ''), TRIM(p_title)),
        p_rescued
    )
    RETURNING report_id INTO v_new_id;

    INSERT INTO public.audit_log (table_name, record_id, action, performed_by, details)
    VALUES (
        'reports',
        v_new_id,
        'INSERT',
        p_reporter_id,
        'Filed report for Incident #' || p_disaster_id || ' (' || p_rescued || ' rescued)'
    );

    RETURN v_new_id;
END;
$$;


-- 10. Hide password_hash column from public anon reads/writes (defense in depth)
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.users FROM anon;
GRANT SELECT (user_id, username, email, full_name, phone, role_id, is_active, last_login, created_at)
    ON public.users TO anon;
GRANT UPDATE (full_name, email, phone, role_id, is_active)
    ON public.users TO anon;

GRANT EXECUTE ON FUNCTION public.sp_login(TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.sp_create_user(INT, TEXT, TEXT, TEXT, TEXT, TEXT, INT, BOOLEAN) TO anon;
GRANT EXECUTE ON FUNCTION public.fn_delete_disaster_secure(INT, INT) TO anon;
GRANT EXECUTE ON FUNCTION public.sp_verify_report(INT, INT) TO anon;
GRANT EXECUTE ON FUNCTION public.sp_assign_mission(INT, INT, TEXT, TEXT, TEXT, TEXT, INT, INT, DATE) TO anon;
GRANT EXECUTE ON FUNCTION public.sp_complete_mission(INT, INT) TO anon;
GRANT EXECUTE ON FUNCTION public.sp_log_report_full(INT, INT, INT, TEXT, TEXT, INT) TO anon;

-- Grant EXECUTE on helper functions from procedures.sql if already installed
DO $$
BEGIN
    IF to_regprocedure('public.fn_city_report(text)') IS NOT NULL THEN
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.fn_city_report(TEXT) TO anon';
    END IF;
    IF to_regprocedure('public.fn_coords(numeric,numeric)') IS NOT NULL THEN
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.fn_coords(NUMERIC, NUMERIC) TO anon';
    END IF;
END $$;

-- Refresh PostgREST schema cache so the new functions are available immediately
NOTIFY pgrst, 'reload schema';

-- Quick check (should show $2a$10$... bcrypt hashes, NOT 'hash_here'):
SELECT username, LEFT(password_hash, 10) AS hash_prefix, is_active FROM public.users ORDER BY user_id;
