// TODO - use camelCase for all fields.

export const deviceLocationTable = 'device_location';

export type DeviceLocationSchema = {
  device_id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number;
  altitude_accuracy: number | null;
  heading: number | null;
  speed: number | null;
  distance_meters: number;
  client_timestamp: Date;
  created_at: Date;
};
