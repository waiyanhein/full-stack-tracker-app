import type { GeoLocationPosition } from "../types/geoLocationPosition";

// GeoJSON format.
export interface DeviceLocationsResDto {
    type: "FeatureCollection";
    features: DeviceLocationFeature[];
}

type DeviceLocationFeature = {
    type: "Feature";
    geometry: {
        type: "Point";
        coordinates: [number, number]; // [longitude, latitude]
    };
    properties: {
        accuracy: number;
        altitude: number;
        altitude_accuracy: number | null;
        heading: number | null;
        speed: number | null;
        client_timestamp: string;
        distance_meters: number;
    };
};

export const toGeoLocationPositions = (resDto: DeviceLocationsResDto): GeoLocationPosition[] => {
    return resDto.features.map((feature) => {
        return {
            coords: {
                latitude: feature.geometry.coordinates[1],
                longitude: feature.geometry.coordinates[0],
                accuracy: feature.properties.accuracy,
                altitude: feature.properties.altitude ?? 0,
                altitudeAccuracy: feature.properties.altitude_accuracy,
                heading: feature.properties.heading,
                speed: feature.properties.speed,
            },
            timestamp: new Date(feature.properties.client_timestamp).getTime(),
        };
    });
};
