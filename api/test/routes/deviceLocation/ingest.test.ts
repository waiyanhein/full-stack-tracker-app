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
});
