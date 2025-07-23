import {Application} from '../../../src/application';
import {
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

/**
 * @TODO - add tests to cover the validation logic.
 */
describe('POST /device-location/:deviceId', () => {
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
      .post(`/device-location/${device.id}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send(payload);
    expect(response.status).toBe(200);

    const locationRecords = await getTestPgPool().query(
      `SELECT device_id, ST_Y(coords::geometry) AS latitude, ST_X(coords::geometry) AS longitude, accuracy, altitude, altitude_accuracy, heading, speed, client_timestamp, created_at FROM ${deviceLocationTable};`,
    );
    expect(locationRecords.rows).toEqual(
      payload.locations.map(reqDto => ({
        device_id: device.id,
        latitude: reqDto.latitude,
        longitude: reqDto.longitude,
        accuracy: reqDto.accuracy,
        altitude: reqDto.altitude,
        altitude_accuracy: reqDto.altitudeAccuracy,
        heading: reqDto.heading,
        speed: reqDto.speed,
        client_timestamp: new Date(reqDto.clientTimestamp),
        created_at: mockDate,
      })),
    );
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
      .post(`/device-location/${device.id}`)
      .set('Authorization', `Bearer ${invalidAuthToken}`)
      .send(payload);
    expect(response.status).toBe(401);
  });

  it('should not allow to ingest locations data if the auth token is not provided', async () => {
    const device = await createTestDevice();
    const payload = {
      locations: [generateLocationReqDto()],
    };

    const response = await supertest(app.express)
      .post(`/device-location/${device.id}`)
      .send(payload);
    expect(response.status).toBe(401);
  });

  it('should not allow to ingest locations data if the device id is invalid', async () => {
    const device = await createTestDevice();
    const authToken = authService.generateAuthToken('invalid-device-id');
    const payload = {
      locations: [generateLocationReqDto()],
    };

    const response = await supertest(app.express)
      .post(`/device-location/${device.id}`)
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
              latitude: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.latitude',
          error: 'latitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              latitude: 'invalid-value',
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.latitude',
          error: 'latitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              longitude: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.longitude',
          error: 'longitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              longitude: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.longitude',
          error: 'longitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              longitude: 'invalid-value',
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.longitude',
          error: 'longitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              speed: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.speed',
          error: 'speed is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              speed: 'invalid-value',
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.speed',
          error: 'speed is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              altitude: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.altitude',
          error: 'altitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              altitude: 'invalid-value',
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.altitude',
          error: 'altitude is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              altitudeAccuracy: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.altitudeAccuracy',
          error: 'altitudeAccuracy is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              altitudeAccuracy: 'invalid-value',
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.altitudeAccuracy',
          error: 'altitudeAccuracy is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              heading: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.heading',
          error: 'heading is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              heading: 'invalid-value',
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.heading',
          error: 'heading is required and must be a number',
        },
      },
      {
        payload: {
          locations: [
            {
              clientTimestamp: undefined,
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.clientTimestamp',
          error: 'clientTimestamp is required and must be a valid ISO datetime',
        },
      },
      {
        payload: {
          locations: [
            {
              clientTimestamp: 12445645, // invalid value
            },
          ],
        },
        expectedError: {
          fieldName: 'locations.0.clientTimestamp',
          error: 'clientTimestamp is required and must be a valid ISO datetime',
        },
      },
    ])(
      'should fail validation with error "$expectedError.error" for "$expectedError.fieldName" field',
      async ({payload, expectedError}) => {
        const device = await createTestDevice();
        const authToken = authService.generateAuthToken(device.id);

        const response = await supertest(app.express)
          .post(`/device-location/${device.id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .send(payload);
        expect(response.status).toBe(422);

        assertResponseHasValidationError(response, expectedError);
      },
    );
  });

  const generateLocationReqDto = () => {
    return {
      latitude: faker.location.latitude(),
      longitude: faker.location.longitude(),
      accuracy: faker.number.float(),
      altitude: faker.number.float(),
      altitudeAccuracy: faker.number.float(),
      heading: faker.number.float(),
      speed: faker.number.float(),
      clientTimestamp: faker.date.recent().toISOString(),
    };
  };

  const assertResponseHasValidationError = (
    response: supertest.Response,
    expectedError: {fieldName: string; error: string},
  ) => {
    expect(response.status).toBe(422);
    expect(response.body?.errors?.length > 0).toBeTruthy();
    /**
     * @TODO - find a better/ cleaner way.
     */
    let hasExpectedError = false;
    for (const fieldError of response.body!.errors) {
      if (fieldError.fieldName === expectedError.fieldName) {
        hasExpectedError = fieldError.errors.includes(expectedError.error);
        if (!hasExpectedError) {
          console.error(`Expected error not found: ${expectedError.error}`);
          console.error('Field errors:');
          console.error(fieldError.errors);
        }
      }
    }

    expect(hasExpectedError).toBeTruthy();
  };
});
