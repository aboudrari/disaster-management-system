
CREATE INDEX idx_disasters_status      ON disasters (status);
CREATE INDEX idx_disasters_start_date  ON disasters (start_date);
CREATE INDEX idx_disasters_location    ON disasters (location_id);
CREATE INDEX idx_missions_status       ON missions  (status);
CREATE INDEX idx_missions_disaster     ON missions  (disaster_id);
CREATE INDEX idx_reports_disaster      ON reports   (disaster_id);
CREATE INDEX idx_shelters_location     ON shelters  (location_id);
CREATE INDEX idx_locations_city        ON locations (city);
