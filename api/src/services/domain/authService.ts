import {Request} from 'express';
import {Service} from 'typedi';
import jwt from 'jsonwebtoken';
import {ConfigService} from '../core/configService/configService';
import {isNil} from 'lodash';

@Service()
export class AuthService {
  constructor(private readonly configService: ConfigService) {}

  public extractAuthToken(req: Request): string | null {
    const authHeader = req.header('Authorization');
    if (!authHeader) {
      return null;
    }
    const tokens = authHeader.split(' ');
    if (tokens.length !== 2) {
      return null;
    }
    if (tokens[0] !== 'Bearer') {
      return null;
    }

    return tokens[1] ? tokens[1] : null;
  }

  public generateAuthToken(deviceId: string): string {
    const payload = {
      deviceId,
    };

    const config = this.configService.getConfig();
    /**
     * @todo - retrieve the secrets from the config/ env variables.
     */
    return jwt.sign(payload, config.auth.secretKey, {
      expiresIn: config.auth.tokenExpiresIn,
    });
  }

  public verifyAuthToken(token: string): jwt.JwtPayload | null {
    try {
      const config = this.configService.getConfig();
      const payload = jwt.verify(token, config.auth.secretKey);
      if (typeof payload === 'string') {
        return null;
      }
      if (isNil(payload.deviceId)) {
        return null;
      }
      return payload;
    } catch (e) {
      return null;
    }
  }

  public decodeAuthToken(token: string): jwt.JwtPayload | null {
    try {
      const payload = jwt.decode(token);
      if (typeof payload === 'string') {
        return null;
      }

      return payload;
    } catch (e) {
      return null;
    }
  }
}
