import {Service} from 'typedi';
import * as pg from 'pg';

@Service()
export class PgService {
  private pool: pg.Pool | undefined;

  public async connect() {
    if (this.pool) {
      return;
    }

    this.pool = new pg.Pool({
      connectionString:
        'postgres://root:password@localhost:5432/root?sslmode=disable',
      idleTimeoutMillis: 30000,
    });

    await this.pool.connect();

    return this.pool;
  }

  public getPool() {
    if (!this.pool) {
      // TODO - use custom error class
      throw new Error('Application has not initialised the pool.');
    }

    return this.pool;
  }
}
