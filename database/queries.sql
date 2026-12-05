
-- 1. List disasters with their type and location 
SELECT d.title, dt.type_name, l.city, d.severity, d.status, d.affected_people
FROM disasters d
JOIN disaster_types dt ON d.type_id = dt.type_id
JOIN locations l       ON d.location_id = l.location_id
ORDER BY d.start_date DESC;


-- 2. Disasters with more than one mission 
SELECT d.title, COUNT(m.mission_id) AS missions,
       MAX(m.progress) AS best_progress
FROM disasters d
LEFT JOIN missions m ON d.disaster_id = m.disaster_id
GROUP BY d.disaster_id, d.title
HAVING COUNT(m.mission_id) > 1
ORDER BY missions DESC;


-- 3. Full report details with the reporter's role 
SELECT r.report_id, d.title AS disaster, u.username AS reporter,
       ro.role_name, r.people_rescued, r.report_date, r.is_verified
FROM reports r
INNER JOIN disasters d ON r.disaster_id = d.disaster_id
INNER JOIN users u     ON r.reporter_id = u.user_id
INNER JOIN roles ro    ON u.role_id = ro.role_id
ORDER BY r.report_date DESC;


-- 4. Teams and their missions, including teams with no mission 
SELECT t.team_name, m.mission_name
FROM response_teams t
FULL OUTER JOIN missions m ON t.team_id = m.team_id
ORDER BY t.team_name;


-- 5. Disasters that have a mission in progress 
SELECT title, severity FROM disasters
WHERE disaster_id IN (
    SELECT disaster_id FROM missions
    WHERE status = 'In Progress');


-- 6. Shelter occupancy percentage 
SELECT shelter_name, capacity, current_occupancy,
       ROUND(current_occupancy * 100.0 / capacity, 1) AS occupancy_percent
FROM shelters
ORDER BY occupancy_percent DESC;