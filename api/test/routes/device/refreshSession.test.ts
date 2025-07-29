import {Application} from '../../../src/application';
import supertest from 'supertest';
import {getTestPgPool, initTestApp, withDatabase} from '../../context';
import Container from 'typedi';
import {AuthService} from '../../../src/services/domain/authService';
import {createTestDevice} from '../../factories/device';
import * as jwt from 'jsonwebtoken';
import {deviceTable} from '../../../src/schemas/deviceSchema';

describe('POST /device/refresh-session', () => {
  withDatabase();
  let app: Application;
  const authService = Container.get(AuthService);
  beforeAll(async () => {
    app = await initTestApp();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
  });

  it('should generate the new valid auth token for the device and return it', async () => {
    const device = await createTestDevice();
    const authTokenToRefresh = jwt.sign(
      {
        deviceId: device.id, // device id is valid, but the token is fabricated.
      },
      'key-no-longer-valid',
      {
        expiresIn: '1y',
      },
    );
    const response = await supertest(app.express)
      .post('/device/refresh-session')
      .set('Authorization', `Bearer ${authTokenToRefresh}`)
      .send({});

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      authToken: expect.any(String),
    });
    const freshAuthToken = response.body.authToken;
    expect(freshAuthToken).not.toEqual(authTokenToRefresh);
    const decodedPayload = authService.decodeAuthToken(freshAuthToken)!;
    expect(decodedPayload.deviceId).toEqual(device.id);
    expect(authService.verifyAuthToken(freshAuthToken)).not.toBeNull();
  });

  it('should return 401 error when the auth token is not provided', async () => {
    const response = await supertest(app.express)
      .post('/device/refresh-session')
      .send({});

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Auth token is required.',
    });
  });

  it('should return 401 error when the auth token cannot be decoded', async () => {
    jest.spyOn(authService, 'decodeAuthToken').mockReturnValue(null);
    const device = await createTestDevice();
    const authTokenToRefresh = jwt.sign(
      {
        deviceId: device.id, // device id is valid, but the token is fabricated.
      },
      'key-no-longer-valid',
      {
        expiresIn: '1y',
      },
    );
    const response = await supertest(app.express)
      .post('/device/refresh-session')
      .set('Authorization', `Bearer ${authTokenToRefresh}`)
      .send({});

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Session is invalid.',
    });
  });

  it('should return 401 when the device does not exist', async () => {
    const device = await createTestDevice();
    const authTokenToRefresh = jwt.sign(
      {
        deviceId: device.id, // device id is valid, but the token is fabricated.
      },
      'key-no-longer-valid',
      {
        expiresIn: '1y',
      },
    );
    await getTestPgPool().query(`DELETE FROM ${deviceTable} WHERE id = $1`, [
      device.id,
    ]);
    const response = await supertest(app.express)
      .post('/device/refresh-session')
      .set('Authorization', `Bearer ${authTokenToRefresh}`)
      .send({});

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Invalid device.',
    });
  });
});
