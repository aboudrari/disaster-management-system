-- 1. ROLES
CREATE TABLE roles (
    role_id    SERIAL PRIMARY KEY,
    role_name  VARCHAR(50) NOT NULL UNIQUE,
    can_write  BOOLEAN NOT NULL DEFAULT FALSE,
    can_delete BOOLEAN NOT NULL DEFAULT FALSE,
    can_admin  BOOLEAN NOT NULL DEFAULT FALSE
);

-- 2. USERS
CREATE TABLE users (
    user_id       SERIAL PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(120) NOT NULL,
    phone         VARCHAR(20)  NULL,
    role_id       INT NOT NULL REFERENCES roles(role_id) ON UPDATE CASCADE,
    is_active     BOOLEAN   NOT NULL DEFAULT TRUE,
    last_login    TIMESTAMP NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 3. ORGANIZATIONS
CREATE TABLE organizations (
    organization_id   SERIAL PRIMARY KEY,
    organization_name VARCHAR(120) NOT NULL UNIQUE,
    organization_type VARCHAR(50)  NOT NULL
        CHECK (organization_type IN ('Government','NGO','Emergency Service','Hospital','Other')),
    email      VARCHAR(120) UNIQUE,
    phone      VARCHAR(20),
    address    VARCHAR(200) NOT NULL,
    country    VARCHAR(80)  NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 4. DISASTER TYPES
CREATE TABLE disaster_types (
    type_id   SERIAL PRIMARY KEY,
    type_name VARCHAR(60) NOT NULL UNIQUE,
    category  VARCHAR(20) NOT NULL
        CHECK (category IN ('Natural','Man-made','Biological'))
);

-- 5. LOCATIONS
CREATE TABLE locations (
    location_id   SERIAL PRIMARY KEY,
    location_name VARCHAR(150) NOT NULL,
    city          VARCHAR(80)  NOT NULL,
    country       VARCHAR(80)  NOT NULL,
    latitude      NUMERIC(9,6) NULL CHECK (latitude  BETWEEN -90  AND 90),
    longitude     NUMERIC(9,6) NULL CHECK (longitude BETWEEN -180 AND 180)
);

-- 6. DISASTERS
CREATE TABLE disasters (
    disaster_id     SERIAL PRIMARY KEY,
    title           VARCHAR(150) NOT NULL,
    type_id         INT NOT NULL REFERENCES disaster_types(type_id),
    location_id     INT NOT NULL REFERENCES locations(location_id),
    organization_id INT NOT NULL REFERENCES organizations(organization_id),
    severity        VARCHAR(10) NOT NULL DEFAULT 'Moderate'
        CHECK (severity IN ('Low','Moderate','High','Critical')),
    status          VARCHAR(15) NOT NULL DEFAULT 'Active'
        CHECK (status IN ('Active','Contained','Resolved')),
    affected_people INT NOT NULL DEFAULT 0 CHECK (affected_people >= 0),
    start_date      DATE NOT NULL,
    end_date        DATE NULL,
    created_by      INT NOT NULL REFERENCES users(user_id),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    CHECK (end_date IS NULL OR end_date >= start_date)
);

-- 7. RESPONSE TEAMS
CREATE TABLE response_teams (
    team_id         SERIAL PRIMARY KEY,
    organization_id INT NOT NULL REFERENCES organizations(organization_id),
    team_name       VARCHAR(100) NOT NULL,
    team_type       VARCHAR(20)  NOT NULL
        CHECK (team_type IN ('Medical','Fire','Rescue','Logistics')),
    members_count   INT NOT NULL DEFAULT 1 CHECK (members_count >= 1),
    is_available    BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (organization_id, team_name)
);

-- 8. MISSIONS 
CREATE TABLE missions (
    mission_id   SERIAL PRIMARY KEY,
    disaster_id  INT NOT NULL REFERENCES disasters(disaster_id) ON DELETE CASCADE,
    team_id      INT NOT NULL REFERENCES response_teams(team_id),
    mission_name VARCHAR(120) NOT NULL,
    description  TEXT,
    priority     VARCHAR(10) NOT NULL DEFAULT 'Medium'
        CHECK (priority IN ('Low','Medium','High','Urgent')),
    status       VARCHAR(15) NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending','In Progress','Completed','Cancelled')),
    progress     INT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    assigned_by  INT NOT NULL REFERENCES users(user_id),
    start_date   DATE NULL,
    end_date     DATE NULL,
    created_at   TIMESTAMP NOT NULL DEFAULT NOW(),
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

-- 9. REPORTS
CREATE TABLE reports (
    report_id      SERIAL PRIMARY KEY,
    disaster_id    INT NOT NULL REFERENCES disasters(disaster_id) ON DELETE CASCADE,
    mission_id     INT NULL REFERENCES missions(mission_id) ON DELETE SET NULL,
    reporter_id    INT NOT NULL REFERENCES users(user_id),
    title          VARCHAR(150) NOT NULL,
    description    TEXT NOT NULL,
    people_rescued INT NOT NULL DEFAULT 0 CHECK (people_rescued >= 0),
    report_date    DATE NOT NULL DEFAULT CURRENT_DATE,
    is_verified    BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by    INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
    created_at     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 10. SHELTERS
CREATE TABLE shelters (
    shelter_id        SERIAL PRIMARY KEY,
    organization_id   INT NOT NULL REFERENCES organizations(organization_id),
    shelter_name      VARCHAR(120) NOT NULL,
    location_id       INT NOT NULL REFERENCES locations(location_id),
    capacity          INT NOT NULL CHECK (capacity > 0),
    current_occupancy INT NOT NULL DEFAULT 0
        CHECK (current_occupancy >= 0 AND current_occupancy <= capacity),
    contact_phone     VARCHAR(20),
    status            VARCHAR(15) NOT NULL DEFAULT 'Open'
        CHECK (status IN ('Open','Full','Closed'))
);

-- 11. AUDIT LOG 
CREATE TABLE audit_log (
    log_id       BIGSERIAL PRIMARY KEY,
    table_name   VARCHAR(60) NOT NULL,
    record_id    INT NOT NULL,
    action       VARCHAR(10) NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE')),
    performed_by INT NULL,
    details      TEXT NULL,
    performed_at TIMESTAMP NOT NULL DEFAULT NOW()
);