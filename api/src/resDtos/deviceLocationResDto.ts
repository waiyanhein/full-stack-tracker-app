// GeoJSON format.
export interface DeviceLocationsResDto {
  type: 'FeatureCollection';
  features: DeviceLocationFeature[];
}

type DeviceLocationFeature = {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
  };
  properties: {
    accuracy: number | null;
    altitude: number | null;
    altitude_accuracy: number | null;
    heading: number | null;
    speed: number | null;
    client_timestamp: string;
    distance_meters: number;
  };
};
