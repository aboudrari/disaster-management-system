-- 1. A function logging reports with validation
CREATE OR REPLACE FUNCTION sp_log_report(
    p_disaster_id INT,  p_reporter INT,
    p_title       TEXT, p_rescued  INT
) RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
    v_new_id INT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM disasters WHERE disaster_id = p_disaster_id) THEN
        RETURN 'ERROR: Disaster not found.';
    END IF;
    IF p_rescued < 0 THEN
        RETURN 'ERROR: Rescued cannot be negative.';
    END IF;

    INSERT INTO reports (disaster_id, reporter_id, title, description, people_rescued)
    VALUES (p_disaster_id, p_reporter, p_title, p_title, p_rescued)
    RETURNING report_id INTO v_new_id;

    INSERT INTO audit_log (table_name, record_id, action, performed_by, details)
    VALUES ('reports', v_new_id, 'INSERT', p_reporter,
            'Disaster #' || p_disaster_id || ' rescued=' || p_rescued);

    RETURN 'SUCCESS: Report #' || v_new_id || ' logged.';
EXCEPTION WHEN OTHERS THEN
    RETURN 'ERROR: ' || SQLERRM;
END;
$$;


-- 2. A function returning human-readable coordinates
CREATE OR REPLACE FUNCTION fn_coords(p_lat NUMERIC, p_lng NUMERIC)
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
    SELECT ABS(ROUND(p_lat,4)) || '°' || CASE WHEN p_lat >= 0 THEN 'N' ELSE 'S' END
        || ' ' ||
           ABS(ROUND(p_lng,4)) || '°' || CASE WHEN p_lng >= 0 THEN 'E' ELSE 'W' END;
$$;


-- 3. City disaster stats as a set-returning function
CREATE OR REPLACE FUNCTION fn_city_report(p_city TEXT)
RETURNS TABLE (
    city TEXT, disasters BIGINT, missions BIGINT, shelters BIGINT
) LANGUAGE sql STABLE AS $$
    SELECT l.city::TEXT,
           COUNT(DISTINCT d.disaster_id),
           COUNT(DISTINCT m.mission_id),
           COUNT(DISTINCT s.shelter_id)
    FROM locations l
    LEFT JOIN disasters d ON d.location_id = l.location_id
    LEFT JOIN missions  m ON m.disaster_id = d.disaster_id
    LEFT JOIN shelters  s ON s.location_id = l.location_id
    WHERE l.city = p_city
    GROUP BY l.city;
$$;


-- 4. A procedure checking whether the user can delete a disaster or not
CREATE OR REPLACE PROCEDURE DeleteDisasterSecure(
    p_disaster_id INT,
    p_user_id INT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_can_delete BOOLEAN;
BEGIN
    SELECT r.can_delete
    INTO v_can_delete
    FROM users u
    JOIN roles r ON u.role_id = r.role_id
    WHERE u.user_id = p_user_id;

    IF v_can_delete IS NOT TRUE THEN
        RAISE EXCEPTION 'Permission denied';
    END IF;

    DELETE FROM disasters
    WHERE disaster_id = p_disaster_id;

    RAISE NOTICE 'Disaster deleted';
END;
$$;