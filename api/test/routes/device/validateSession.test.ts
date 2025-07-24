import {Application} from '../../../src/application';
import {getTestPgPool, initTestApp, withDatabase} from '../../context';
import supertest from 'supertest';
import * as jwt from 'jsonwebtoken';
import {createTestDevice} from '../../factories/device';
import Container from 'typedi';
import {ConfigService} from '../../../src/services/core/configService/configService';
import {deviceTable} from '../../../src/schemas/deviceSchema';

describe('POST /device/validate-session', () => {
  withDatabase();
  let app: Application;
  beforeAll(async () => {
    app = await initTestApp();
  });

  it('should return 401 with refreshRequired false when auth token is not provided', async () => {
    const response = await supertest(app.express)
      .post('/device/validate-session')
      .send({});
    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Auth token is required.',
      refreshRequired: false,
    });
  });

  it('should return 200 with error message and refreshRequired true when auth token is invalid', async () => {
    const device = await createTestDevice();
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
      .post('/device/validate-session')
      .set('Authorization', `Bearer ${invalidAuthToken}`)
      .send({});
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      error: 'Session is invalid.',
      refreshRequired: true,
    });
  });

  it('should return 200 with error message and refreshRequired true when device with the provided device id no longer exists', async () => {
    const configService = Container.get(ConfigService);
    const device = await createTestDevice();
    const validAuthToken = jwt.sign(
      {
        deviceId: device.id,
      },
      configService.getConfig().auth.secretKey,
      {
        expiresIn: '1y',
      },
    );
    await getTestPgPool().query(`DELETE FROM ${deviceTable} WHERE id = $1`, [
      device.id,
    ]);
    const response = await supertest(app.express)
      .post('/device/validate-session')
      .set('Authorization', `Bearer ${validAuthToken}`)
      .send({});
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      error: 'Session is invalid.',
      refreshRequired: true,
    });
  });

  it('should return 200 with refreshRequired false when auth token is valid and device exists', async () => {
    const configService = Container.get(ConfigService);
    const device = await createTestDevice();
    const validAuthToken = jwt.sign(
      {
        deviceId: device.id,
      },
      configService.getConfig().auth.secretKey,
      {
        expiresIn: '1y',
      },
    );
    const response = await supertest(app.express)
      .post('/device/validate-session')
      .set('Authorization', `Bearer ${validAuthToken}`)
      .send({});
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      refreshRequired: false,
    });
  });
});
