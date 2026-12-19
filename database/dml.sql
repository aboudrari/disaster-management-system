INSERT INTO roles (role_name, can_write, can_delete, can_admin) VALUES
('Admin', TRUE, TRUE, TRUE),
('Employee', TRUE, FALSE, FALSE),
('Citizen', FALSE, FALSE, FALSE);

INSERT INTO users (username, email, password_hash, full_name, role_id) VALUES
('admin1', 'admin@sentinel.com', 'hash_here', 'System Admin', 1),
('emp1',   'emp@sentinel.com',   'hash_here', 'Ali Employee', 2),
('cit1',   'cit@sentinel.com',   'hash_here', 'Sara Citizen', 3);

INSERT INTO organizations (organization_name, organization_type, address, country) VALUES
('Civil Defense', 'Government', 'Main St 1', 'Cyprus'),
('Red Crescent', 'NGO', 'Aid St 5', 'Cyprus');

INSERT INTO disaster_types (type_name, category) VALUES
('Flood', 'Natural'), ('Earthquake', 'Natural'), ('Fire', 'Man-made');

INSERT INTO locations (location_name, city, country, latitude, longitude) VALUES
('Downtown', 'Nicosia', 'Cyprus', 35.185566, 33.382276),
('Harbor Area', 'Famagusta', 'Cyprus', 35.125000, 33.940000);

INSERT INTO disasters (title, type_id, location_id, organization_id, severity, affected_people, start_date, created_by)
VALUES ('Downtown Flood', 1, 1, 1, 'High', 250, '2026-12-01', 2);

INSERT INTO response_teams (organization_id, team_name, team_type, members_count) VALUES
(1, 'Alpha Rescue', 'Rescue', 8),
(2, 'Crescent Medics', 'Medical', 5);

INSERT INTO missions (disaster_id, team_id, mission_name, priority, assigned_by)
VALUES (1, 1, 'Evacuate Downtown', 'Urgent', 2);

INSERT INTO reports (disaster_id, mission_id, reporter_id, title, description, people_rescued)
VALUES (1, 1, 2, 'First evacuation', 'Evacuated 40 people', 40);

INSERT INTO shelters (organization_id, shelter_name, location_id, capacity, current_occupancy)
VALUES (2, 'City Sports Hall', 1, 300, 120);

-- Test them : 

-- SELECT 'roles' AS tbl, COUNT(*) FROM roles
-- UNION ALL SELECT 'users', COUNT(*) FROM users
-- UNION ALL SELECT 'organizations', COUNT(*) FROM organizations
-- UNION ALL SELECT 'disaster_types', COUNT(*) FROM disaster_types
-- UNION ALL SELECT 'locations', COUNT(*) FROM locations
-- UNION ALL SELECT 'disasters', COUNT(*) FROM disasters
-- UNION ALL SELECT 'response_teams', COUNT(*) FROM response_teams
-- UNION ALL SELECT 'missions', COUNT(*) FROM missions
-- UNION ALL SELECT 'reports', COUNT(*) FROM reports
-- UNION ALL SELECT 'shelters', COUNT(*) FROM shelters
-- UNION ALL SELECT 'audit_log', COUNT(*) FROM audit_log;