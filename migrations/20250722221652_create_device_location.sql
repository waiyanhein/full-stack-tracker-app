-- migrate:up
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS device_location (
  id SERIAL PRIMARY KEY,
  device_id VARCHAR(255) NOT NULL,
  name TEXT,
  coords GEOGRAPHY(Point, 4326),
  accuracy DOUBLE PRECISION,
  altitude DOUBLE PRECISION,
  altitude_accuracy DOUBLE PRECISION,
  heading DOUBLE PRECISION,
  speed DOUBLE PRECISION,
  created_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT fk_device_location_device_id FOREIGN KEY (device_id) REFERENCES device(id) ON DELETE CASCADE
);

-- migrate:down
DROP TABLE IF EXISTS device_location;
