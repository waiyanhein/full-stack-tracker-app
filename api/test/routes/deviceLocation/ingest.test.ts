import {Application} from '../../../src/application';
import {
  assertResponseHasValidationError,
  getTestPgPool,
  initTestApp,
  withDatabase,
  withMockDateAll,
} from '../../context';
import supertest from 'supertest';
import {createTestDevice} from '../../factories/device';
import {faker} from '@faker-js/faker';
import {deviceLocationTable} from '../../../src/schemas/deviceLocationSchema';
import Container from 'typedi';
import {AuthService} from '../../../src/services/domain/authService';
import * as jwt from 'jsonwebtoken';
import {IngestDeviceLocationReqDto} from '../../../src/requestValidators/ingestDeviceLocationValidator';
import {createTestDeviceLocations} from '../../factories/deviceLocation';

describe('POST /device-location', () => {
  const mockDate = new Date('2025-01-01T12:11:12.000Z');
  withMockDateAll(mockDate);
  withDatabase();
  let app: Application;
  const authService = Container.get(AuthService);
  beforeAll(async () => {
    app = await initTestApp();
  });

  it('should save the locations data in the database associated with the device', async () => {
    const device = await createTestDevice();
    const authToken = authService.generateAuthToken(device.id);
    const payload = {
      locations: [
        generateLocationReqDto(),
        generateLocationReqDto(),
        generateLocationReqDto(),
      ],
    };

    const response = await supertest(app.express)
      .post('/device-location')
      .set('Authorization', `Bearer ${authToken}`)
      .send(payload);
    expect(response.status).toBe(200);

    const locationRecords = await getTestPgPool().query(
      `SELECT device_id, ST_Y(coords::geometry) AS latitude, ST_X(coords::geometry) AS longitude, accuracy, altitude, altitude_accuracy, heading, speed, client_timestamp, created_at FROM ${deviceLocationTable};`,
    );
    expect(locationRecords.rows).toEqual(
      payload.locations.map(reqDto => ({
        device_id: device.id,
        latitude: reqDto.coords.latitude,
        longitude: reqDto.coords.longitude,
        accuracy: reqDto.coords.accuracy,
        altitude: reqDto.coords.altitude,
        altitude_accuracy: reqDto.coords.altitudeAccuracy,
        heading: reqDto.coords.heading,
        speed: reqDto.coords.speed,
        client_timestamp: new Date(reqDto.timestamp),
        created_at: mockDate,
      })),
    );
  });

  /**
   * @TODO - avoid flakiness by ensuring the the random dates/ timestamps generated are not overlapping
   */
  it("should not save the locations data if there's already saved record for the same timestamp", async () => {
    const device = await createTestDevice();
    const dupTimestamp = faker.date.recent();
    const authToken = authService.generateAuthToken(device.id);
    const preExistingDeviceLocations = await createTestDeviceLocations([
      {
        deviceId: device.id,
        clientTimestamp: dupTimestamp,
      },
      {
        deviceId: device.id,
        clientTimestamp: faker.date.recent(),
      },
    ]);
    const payload = {
      locations: [
        {
          ...generateLocationReqDto(),
          timestamp: dupTimestamp.getTime(), // this record should not be saved
        },
        {
          ...generateLocationReqDto(),
          timestamp: faker.date.recent().getTime(), // this record should be saved
        },
      ],
    };

    const response = await supertest(app.express)
      .post('/device-location')
      .set('Authorization', `Bearer ${authToken}`)
      .send(payload);
    expect(response.status).toBe(200);

    const locationRecords = await getTestPgPool().query(
      `SELECT device_id, client_timestamp FROM ${deviceLocationTable};`,
    );
    // this test only cares about the timestamp, therefore it does not explicitly check the other fields
    expect(locationRecords.rows.length).toBe(3);
    expect(locationRecords.rows[0].client_timestamp).toEqual(dupTimestamp);
    expect(locationRecords.rows[0].device_id).toEqual(
      preExistingDeviceLocations[0].deviceId,
    );
    expect(locationRecords.rows[1].client_timestamp).toEqual(
      preExistingDeviceLocations[1].clientTimestamp,
    );
    expect(locationRecords.rows[1].device_id).toEqual(
      preExistingDeviceLocations[1].deviceId,
    );
    // only one record should be saved
    expect(locationRecords.rows[2].client_timestamp).toEqual(
      new Date(payload.locations[1].timestamp),
    );
    expect(locationRecords.rows[2].device_id).toEqual(device.id);
  });

  it('should not allow to ingest locations data if the access token is invalid', async () => {
    const device = await createTestDevice();
    const payload = {
      locations: [generateLocationReqDto()],
    };

    const invalidAuthToken = jwt.sign(
      {
        deviceId: device.id, // device id is valid, but the token is fabricated.
      },
      'invalid-private-key',
      {
        expiresIn: '1y',
      },
    );

    const response = await supertest(app.express)
      .post('/device-location')
      .set('Authorization', `Bearer ${invalidAuthToken}`)
      .send(payload);
    expect(response.status).toBe(401);
  });

  it('should not allow to ingest locations data if the auth token is not provided', async () => {
    await createTestDevice();
    const payload = {
      locations: [generateLocationReqDto()],
    };

    const response = await supertest(app.express)
      .post('/device-location')
      .send(payload);
    expect(response.status).toBe(401);
  });

  it('should not allow to ingest locations data if the device id is invalid', async () => {
    await createTestDevice();
    const authToken = authService.generateAuthToken('invalid-device-id');
    const payload = {
      locations: [generateLocationReqDto()],
    };

    const response = await supertest(app.express)
      .post('/device-location')
      .set('Authorization', `Bearer ${authToken}`)
      .send(payload);
    expect(response.status).toBe(401);
  });

  describe('validation', () => {
    it.each([
      {
        payload: {
          locations: undefined,
        },
        expectedError: {
          fieldName: 'locations',
          error: 'locations is required',
        },
      },
      {
        payload: {
          locations: [],
        },
        expectedError: {
          fieldName: 'locations',
          error: 'locations is required',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                latitude: undefined,
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.latitude',
          error: 'latitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                latitude: 'invalid-value',
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.latitude',
          error: 'latitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                longitude: undefined,
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.longitude',
          error: 'longitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                longitude: undefined,
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.longitude',
          error: 'longitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                longitude: 'invalid-value',
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.longitude',
          error: 'longitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                speed: undefined,
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.speed',
          error: 'speed must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                speed: 'invalid-value',
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.speed',
          error: 'speed must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                altitude: undefined,
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.altitude',
          error: 'altitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                altitude: 'invalid-value',
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.altitude',
          error: 'altitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                altitudeAccuracy: undefined,
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.altitudeAccuracy',
          error: 'altitudeAccuracy must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                altitudeAccuracy: 'invalid-value',
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.altitudeAccuracy',
          error: 'altitudeAccuracy must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                heading: undefined,
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.heading',
          error: 'heading must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                heading: 'invalid-value',
              },
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.coords.heading',
          error: 'heading must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              timestamp: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.timestamp',
          error:
            'timestamp is required and must be a positive number (milliseconds since epoch)',
        },
      },
      {
        payload: {
          locations: [
            {
              timestamp: '2025-01-01T12:11:12.000Z', // must be milliseconds since epoch
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.timestamp',
          error:
            'timestamp is required and must be a positive number (milliseconds since epoch)',
        },
      },
      {
        payload: {
          locations: [
            {
              timestamp: -2334434, // must be milliseconds since epoch
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.timestamp',
          error:
            'timestamp is required and must be a positive number (milliseconds since epoch)',
        },
      },
      {
        payload: {
          locations: [
            {
              coords: {
                latitude: faker.location.latitude(),
                longitude: faker.location.longitude(),
                accuracy: faker.number.float(),
                altitude: faker.number.float(),
                altitudeAccuracy: faker.helpers.arrayElement([
                  faker.number.float(),
                  null,
                ]),
                heading: faker.helpers.arrayElement([
                  faker.number.float(),
                  null,
                ]),
                speed: faker.helpers.arrayElement([faker.number.float(), null]),
              },
              timestamp: mockDate.getTime() - 1000,
            },
            {
              coords: {
                latitude: faker.location.latitude(),
                longitude: faker.location.longitude(),
                accuracy: faker.number.float(),
                altitude: faker.number.float(),
                altitudeAccuracy: faker.helpers.arrayElement([
                  faker.number.float(),
                  null,
                ]),
                heading: faker.helpers.arrayElement([
                  faker.number.float(),
                  null,
                ]),
                speed: faker.helpers.arrayElement([faker.number.float(), null]),
              },
              timestamp: mockDate.getTime() - 1000,
            },
          ],
        },
        expectedError: {
          fieldName: 'timestamp',
          error: 'There can be only one location data for a timestamp',
        },
      },
    ])(
      'should fail validation with error "$expectedError.error" for "$expectedError.fieldName" field',
      async ({payload, expectedError}) => {
        const device = await createTestDevice();
        const authToken = authService.generateAuthToken(device.id);

        const response = await supertest(app.express)
          .post('/device-location')
          .set('Authorization', `Bearer ${authToken}`)
          .send(payload);
        expect(response.status).toBe(422);

        assertResponseHasValidationError(response, expectedError);
      },
    );
  });

  const generateLocationReqDto =
    (): IngestDeviceLocationReqDto['locations'][number] => {
      return {
        coords: {
          latitude: faker.location.latitude(),
          longitude: faker.location.longitude(),
          accuracy: faker.number.float(),
          altitude: faker.number.float(),
          altitudeAccuracy: faker.helpers.arrayElement([
            faker.number.float(),
            null,
          ]),
          heading: faker.helpers.arrayElement([faker.number.float(), null]),
          speed: faker.helpers.arrayElement([faker.number.float(), null]),
        },
        timestamp: faker.date.recent().getTime(),
      };
    };
});
