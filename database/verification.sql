-- TEST 1: Row counts (run after schema + seed_data)
SELECT 'roles' AS tbl, COUNT(*) FROM roles                   -- 3
UNION ALL SELECT 'users', COUNT(*) FROM users                 -- 3
UNION ALL SELECT 'organizations', COUNT(*) FROM organizations -- 2
UNION ALL SELECT 'disaster_types', COUNT(*) FROM disaster_types -- 3
UNION ALL SELECT 'locations', COUNT(*) FROM locations         -- 2
UNION ALL SELECT 'disasters', COUNT(*) FROM disasters         -- 2
UNION ALL SELECT 'response_teams', COUNT(*) FROM response_teams -- 2
UNION ALL SELECT 'missions', COUNT(*) FROM missions           -- 4
UNION ALL SELECT 'reports', COUNT(*) FROM reports             -- 2
UNION ALL SELECT 'shelters', COUNT(*) FROM shelters           -- 3
UNION ALL SELECT 'audit_log', COUNT(*) FROM audit_log;        -- 0


-- TEST 2: ON DELETE CASCADE (deleting disaster 1 removes its missions and reports)
BEGIN;
DELETE FROM disasters WHERE disaster_id = 1;
SELECT
  (SELECT COUNT(*) FROM disasters) AS disasters,   -- 1
  (SELECT COUNT(*) FROM missions)  AS missions,    -- 1 (only the Harbor Fire mission is left)
  (SELECT COUNT(*) FROM reports)   AS reports,     -- 1
  (SELECT COUNT(*) FROM shelters)  AS shelters;    -- 3 (no foreign key to disasters)
ROLLBACK;


-- TEST 3: CHECK constraints (each statement must FAIL; run one at a time)
-- 3a: occupancy above capacity -> violates shelters check
INSERT INTO shelters (organization_id, shelter_name, location_id, capacity, current_occupancy)
VALUES (1, 'Bad Shelter', 1, 50, 80);

-- 3b: end date before start date -> violates disasters check
INSERT INTO disasters (title, type_id, location_id, organization_id, start_date, end_date, created_by)
VALUES ('Bad Dates', 1, 1, 1, '2026-12-10', '2026-12-01', 2);


-- TEST 4: sp_log_report (function with validation)
-- 4a: error cases write nothing
SELECT sp_log_report(999, 2, 'x', 5);    -- ERROR: Disaster not found.
SELECT sp_log_report(1, 2, 'x', -5);     -- ERROR: Rescued cannot be negative.

-- 4b: success case
BEGIN;
SELECT sp_log_report(1, 2, 'Water level update', 15);
SELECT
  (SELECT COUNT(*) FROM reports) AS reports,                                  -- 3
  (SELECT COUNT(*) FROM audit_log WHERE table_name = 'reports') AS audit_rows; -- 1
ROLLBACK;


-- TEST 5: fn_coords
SELECT fn_coords(35.185566, 33.382276) AS north_east,   -- 35.1856°N 33.3823°E
       fn_coords(-33.9249, 18.4241)    AS south_east;   -- 33.9249°S 18.4241°E


-- TEST 6: fn_city_report
SELECT * FROM fn_city_report('Nicosia');     -- 1 disaster, 3 missions, 2 shelters
SELECT * FROM fn_city_report('Famagusta');   -- 1 disaster, 1 mission, 1 shelter


-- TEST 7: audit trigger on disasters
BEGIN;
INSERT INTO disasters (title, type_id, location_id, organization_id, severity, affected_people, start_date, created_by)
VALUES ('Test Quake', 2, 1, 1, 'Low', 10, '2026-12-05', 2);              -- logged (INSERT)
UPDATE disasters SET affected_people = 300 WHERE title = 'Test Quake';    -- NOT logged
UPDATE disasters SET status = 'Contained'  WHERE title = 'Test Quake';    -- logged (UPDATE)
SELECT action, details FROM audit_log ORDER BY log_id;
-- expected: 2 rows -> INSERT 'New disaster: Test Quake', UPDATE 'Status: Active -> Contained, ...'
ROLLBACK;


-- TEST 8: shelter trigger
-- 8a: reaching capacity makes the shelter Full
BEGIN;
UPDATE shelters SET current_occupancy = 100 WHERE shelter_name = 'Harbor School Gym';
SELECT s.status,
       (SELECT COUNT(*) FROM audit_log WHERE table_name = 'shelters') AS audit_rows
FROM shelters s WHERE s.shelter_name = 'Harbor School Gym';
-- expected: Full, 1
ROLLBACK;

-- 8b: dropping below capacity reopens it
BEGIN;
UPDATE shelters SET current_occupancy = 100 WHERE shelter_name = 'Harbor School Gym';
UPDATE shelters SET current_occupancy = 80  WHERE shelter_name = 'Harbor School Gym';
SELECT s.status,
       (SELECT COUNT(*) FROM audit_log WHERE table_name = 'shelters') AS audit_rows
FROM shelters s WHERE s.shelter_name = 'Harbor School Gym';
-- expected: Open, 2
ROLLBACK;


-- TEST 9: DeleteDisasterSecure
-- 9a: Citizen (user 3) must be refused. Run alone, no BEGIN.
CALL DeleteDisasterSecure(2, 3);     -- ERROR: Permission denied

-- 9b: Admin (user 1) is allowed
BEGIN;
CALL DeleteDisasterSecure(2, 1);
SELECT
  (SELECT COUNT(*) FROM disasters) AS disasters,                              -- 1
  (SELECT COUNT(*) FROM audit_log WHERE action = 'DELETE') AS delete_logs;    -- 1 (written by the trigger)
ROLLBACK;


-- TEST 10: Final check, everything is back to the start
SELECT
  (SELECT COUNT(*) FROM disasters) AS disasters,   -- 2
  (SELECT COUNT(*) FROM missions)  AS missions,    -- 4
  (SELECT COUNT(*) FROM reports)   AS reports,     -- 2
  (SELECT COUNT(*) FROM audit_log) AS audit_log;   -- 0
