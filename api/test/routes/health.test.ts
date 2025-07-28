import supertest from 'supertest';
import {Application} from '../application';
import {initTestApp, withDatabase} from '../context';
import Container from 'typedi';
import {PgService} from '../../src/services/core/pgService';

describe('GET /health', () => {
  withDatabase();
  let app: Application;
  beforeAll(async () => {
    app = await initTestApp();
  });
  it('should return 200 if the application can connect to the database', async () => {
    const response = await supertest(app.express).get('/health').send({});
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'healthy',
    });
  });

  it('should return 500 if the application cannot connect to the database', async () => {
    const pgService = Container.get(PgService);
    jest.spyOn(pgService, 'connect').mockImplementation(() => {
      throw new Error('Unable to connect to the database.');
    });
    const response = await supertest(app.express).get('/health').send({});
    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      status: 'unhealthy',
    });
  });
});
