
-- 1. Audit trigger: log every INSERT / UPDATE / DELETE on disasters
CREATE OR REPLACE FUNCTION trg_disaster_audit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO audit_log (table_name, record_id, action, performed_by, details)
        VALUES ('disasters', NEW.disaster_id, 'INSERT', NEW.created_by,
                'New disaster: ' || NEW.title);
        RETURN NEW;

    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.status IS DISTINCT FROM OLD.status
           OR NEW.severity IS DISTINCT FROM OLD.severity THEN
            INSERT INTO audit_log (table_name, record_id, action, details)
            VALUES ('disasters', NEW.disaster_id, 'UPDATE',
                    'Status: ' || OLD.status || ' -> ' || NEW.status ||
                    ', Severity: ' || OLD.severity || ' -> ' || NEW.severity);
        END IF;
        RETURN NEW;

    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit_log (table_name, record_id, action, details)
        VALUES ('disasters', OLD.disaster_id, 'DELETE',
                'Deleted disaster: ' || OLD.title);
        RETURN OLD;
    END IF;

    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_disaster_audit_check ON disasters;

CREATE TRIGGER trg_disaster_audit_check
AFTER INSERT OR UPDATE OR DELETE ON disasters
FOR EACH ROW EXECUTE FUNCTION trg_disaster_audit();


-- 2. Shelter trigger: set the status automatically from the occupancy
CREATE OR REPLACE FUNCTION trg_shelter_status()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.current_occupancy >= NEW.capacity THEN
        NEW.status := 'Full';
    ELSIF NEW.status = 'Full' THEN
        NEW.status := 'Open';
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
        INSERT INTO audit_log (table_name, record_id, action, details)
        VALUES ('shelters', NEW.shelter_id, 'UPDATE',
                'Status: ' || OLD.status || ' -> ' || NEW.status);
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_shelter_status_check ON shelters;

CREATE TRIGGER trg_shelter_status_check
BEFORE INSERT OR UPDATE ON shelters
FOR EACH ROW EXECUTE FUNCTION trg_shelter_status();