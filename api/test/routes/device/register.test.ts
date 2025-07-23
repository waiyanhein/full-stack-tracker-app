import {Application} from '../../../src/application';
import supertest from 'supertest';
import {
  getTestPgPool,
  initTestApp,
  withDatabase,
  withMockDateAll,
} from '../../context';
import {deviceTable} from '../../../src/schemas/deviceSchema';
import {isNil} from 'lodash';
import {faker} from '@faker-js/faker';
import {createTestDevice} from '../../factories/device';
import * as jwt from 'jsonwebtoken';

describe('POST /device', () => {
  const mockDate = new Date('2025-01-01T12:11:12.000Z');
  withMockDateAll(mockDate);
  withDatabase();
  let app: Application;
  beforeAll(async () => {
    app = await initTestApp();
  });

  it('should create a new device generating the a device id when device id is not provided', async () => {
    const response = await supertest(app.express).post('/device').send({});
    expect(response.status).toBe(200);

    const result = await getTestPgPool().query(`SELECT * FROM ${deviceTable};`);

    expect(result.rows.length).toBe(1);
    expect(isNil(result.rows[0].id)).toBeFalsy();
    expect(result.rows[0].id.length > 0).toBeTruthy();
    expect(result.rows).toEqual([
      {
        id: result.rows[0].id,
        created_at: mockDate,
      },
    ]);
  });

  it('should create a new device using the device id provided by the client', async () => {
    const payload = {
      deviceId: faker.string.uuid(),
    };
    const response = await supertest(app.express).post('/device').send(payload);
    expect(response.status).toBe(200);

    const result = await getTestPgPool().query(`SELECT * FROM ${deviceTable};`);
    expect(result.rows).toEqual([
      {
        id: payload.deviceId,
        created_at: mockDate,
      },
    ]);
  });

  it('should generate and return the valid auth token for the registered device', async () => {
    const payload = {
      deviceId: faker.string.uuid(),
    };
    const response = await supertest(app.express).post('/device').send(payload);
    expect(response.status).toBe(200);

    expect(isNil(response.body.authToken)).toBeFalsy();
    expect(() => {
      jwt.verify(response.body.authToken, 'test-fake-jwt-token-private-key');
    }).not.toThrow();
    const decodedToken = jwt.decode(response.body.authToken);
    expect((decodedToken as jwt.JwtPayload).deviceId).toBe(payload.deviceId);
  });

  it('should return generate the new auth token for the pre-existing device if the provided device id is alreay registered', async () => {
    const preExistingDevice = await createTestDevice({});
    const response = await supertest(app.express).post('/device').send({
      deviceId: preExistingDevice.id,
    });
    expect(response.status).toBe(200);
    expect(isNil(response.body.authToken)).toBeFalsy();
    expect(() => {
      jwt.verify(response.body.authToken, 'test-fake-jwt-token-private-key');
    }).not.toThrow();
    const decodedToken = jwt.decode(response.body.authToken);
    expect((decodedToken as jwt.JwtPayload).deviceId).toBe(
      preExistingDevice.id,
    );

    // ensure that the new device is not created.
    const result = await getTestPgPool().query(`SELECT * FROM ${deviceTable};`);
    expect(result.rows).toEqual([
      {
        id: preExistingDevice.id,
        created_at: preExistingDevice.created_at,
      },
    ]);
  });
});
