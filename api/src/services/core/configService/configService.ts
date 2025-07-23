import {Service} from 'typedi';
import {AppConfig} from './appConfig';

@Service()
export class ConfigService {
  private config: AppConfig | undefined;

  public getConfig() {
    if (!this.config) {
      this.config = {
        env: process.env.NODE_ENV ?? 'local',
        database: {
          url: process.env.DATABASE_URL ?? '',
        },
        auth: {
          secretKey: process.env.AUTH_TOKEN_PRIVATE_KEY ?? 'secret',
          tokenExpiresIn: Number(process.env.AUTH_TOKEN_EXPIRES_IN) ?? 3600,
        },
      };
    }

    return this.config;
  }
}
