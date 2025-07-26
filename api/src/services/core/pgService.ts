import {Service} from 'typedi';
import * as pg from 'pg';
import {ConfigService} from './configService/configService';
import {LogService} from './logService';

@Service()
export class PgService {
  private pool: pg.Pool | undefined;
  constructor(
    private configService: ConfigService,
    private logService: LogService,
  ) {}

  /**
   * @todo - cover the retry logic in tests.
   */
  public async connect(): Promise<pg.Pool> {
    if (this.pool) return this.pool;

    const config = this.configService.getConfig();
    const connectionString = config.database.url;
    const maxAttempts = 10;
    const delay = 3000;

    let attempt = 0;

    while (attempt < maxAttempts) {
      try {
        const pool = new pg.Pool({
          connectionString,
          idleTimeoutMillis: config.database.idleTimeoutMillis,
        });

        const client = await pool.connect(); // validate
        client.release(); // always release after connect

        this.logService.logInfo('✅ Connected to Postgres');
        this.pool = pool;
        return pool;
      } catch (error) {
        attempt++;
        this.logService.logError(
          `❌ Postgres connection failed (attempt ${attempt}/${maxAttempts})`,
        );
        if (attempt >= maxAttempts) {
          throw new Error(
            `💥 Could not connect to Postgres after ${maxAttempts} attempts`,
          );
        }
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw new Error('Unreachable code reached');
  }

  public getPool() {
    if (!this.pool) {
      // TODO - use custom error class
      throw new Error('Application has not initialised the pool.');
    }

    return this.pool;
  }
}
