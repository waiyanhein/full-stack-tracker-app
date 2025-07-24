import {faker} from '@faker-js/faker';
import {deviceLocationTable} from '../../src/schemas/deviceLocationSchema';
import {getTestPgPool} from '../context';

export type GeneratableDeviceLocation = {
  deviceId: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
  clientTimestamp: Date;
  createdAt: Date;
};

export const generateTestDeviceLocation = (
  override: Partial<GeneratableDeviceLocation> = {},
): GeneratableDeviceLocation => {
  const data: GeneratableDeviceLocation = {
    deviceId: faker.string.uuid(),
    latitude: faker.location.latitude(),
    longitude: faker.location.longitude(),
    accuracy: faker.number.int({min: 1, max: 100}),
    altitude: faker.number.int({min: 1, max: 100}),
    altitudeAccuracy: faker.helpers.arrayElement([
      faker.number.int({min: 1, max: 100}),
      null,
    ]),
    heading: faker.helpers.arrayElement([
      faker.number.int({min: 1, max: 100}),
      null,
    ]),
    speed: faker.helpers.arrayElement([
      faker.number.int({min: 1, max: 100}),
      null,
    ]),
    clientTimestamp: faker.date.recent(),
    createdAt: faker.date.recent(),
  };

  return {
    ...data,
    ...override,
  };
};

export const createTestDeviceLocations = async (
  data: Partial<GeneratableDeviceLocation>[],
): Promise<GeneratableDeviceLocation[]> => {
  const numberOfFields = 10;
  const placeholders: string[] = data.map((_, index) => {
    const startPlaceholder = index * numberOfFields + 1;
    return `($${startPlaceholder}, ST_SetSRID(ST_MakePoint($${startPlaceholder + 1}, $${startPlaceholder + 2}), 4326)::geography, $${startPlaceholder + 3}, $${startPlaceholder + 4}, $${startPlaceholder + 5}, $${startPlaceholder + 6}, $${startPlaceholder + 7}, $${startPlaceholder + 8}, $${startPlaceholder + 9})`;
  });

  const query = `INSERT INTO ${deviceLocationTable} (
            device_id, coords, accuracy, altitude,
            altitude_accuracy, heading, speed, client_timestamp, created_at
        )
        VALUES ${placeholders.join(', ')};`;

  const finalData: GeneratableDeviceLocation[] = [];
  const values: unknown[] = [];
  for (const override of data) {
    const locationData = generateTestDeviceLocation(override);
    values.push(
      ...[
        locationData.deviceId,
        locationData.longitude,
        locationData.latitude,
        locationData.accuracy,
        locationData.altitude,
        locationData.altitudeAccuracy,
        locationData.heading,
        locationData.speed,
        locationData.clientTimestamp,
        locationData.createdAt,
      ],
    );
    finalData.push(locationData);
  }

  await getTestPgPool().query(query, values);

  return finalData;
};
