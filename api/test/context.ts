import {Application} from '../src/application';
import {initApp} from '../src/init';
import Container from 'typedi';
import {PgService} from '../src/services/core/pgService';
import {deviceTable} from '../src/schemas/deviceSchema';
import timekeeper from 'timekeeper';
import supertest from 'supertest';

let app: Application | null = null;

export const initTestApp = async () => {
  if (!app) {
    app = await initApp();
  }

  return app;
};

export const withDatabase = () => {
  const pgService = Container.get(PgService);
  beforeAll(async () => {
    await pgService.connect();
  });

  afterEach(async () => {
    /**
     * @todo - research into a better or cleaner way to purge the database after each test.
     */
    await pgService
      .getPool()
      .query(`TRUNCATE TABLE ${deviceTable} RESTART IDENTITY CASCADE;`);
  });
};

export const getTestPgPool = () => {
  const pool = Container.get(PgService).getPool();
  if (!pool) {
    throw new Error(
      'Test pg pool not initialised. Use withDatabase() hook to initialise the pool.',
    );
  }

  return pool;
};

export const withMockDateAll = (mockDate: Date) => {
  beforeAll(() => {
    /**
     * TODO - use this approach instead of timekeeper.  Look into why jest.useFakeTimers() is not working (timing out) when there's more time.
     */
    // jest.useFakeTimers().setSystemTime(mockDate);
    timekeeper.freeze(mockDate);
  });

  afterAll(() => {
    // jest.useRealTimers();
    timekeeper.reset();
  });
};

export const assertResponseHasValidationError = (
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
