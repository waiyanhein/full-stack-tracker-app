-- migrate:up
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS device_location (
  device_id VARCHAR(255) NOT NULL,
  coords GEOGRAPHY(Point, 4326),
  accuracy DOUBLE PRECISION,
  altitude DOUBLE PRECISION,
  altitude_accuracy DOUBLE PRECISION NULL,
  heading DOUBLE PRECISION NULL,
  speed DOUBLE PRECISION NULL,
  client_timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT pk_device_location PRIMARY KEY (device_id, client_timestamp),
  CONSTRAINT fk_device_location_device_id FOREIGN KEY (device_id) REFERENCES device(id) ON DELETE CASCADE
);

-- migrate:down
DROP TABLE IF EXISTS device_location;
