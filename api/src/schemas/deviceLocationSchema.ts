// TODO - use camelCase for all fields.

export const deviceLocationTable = 'device_location';

export type DeviceLocationSchema = {
  device_id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number;
  altitude_accuracy: number;
  heading: number;
  speed: number;
  distance_meters: number;
  client_timestamp: Date;
  created_at: Date;
};
