import {Request, Response, NextFunction} from 'express';
import Container, {Service} from 'typedi';
import {AuthService} from '../services/domain/authService';
import {isNil} from 'lodash';
import {asyncRequestHandler} from '../core/request';
import {DeviceService} from '../services/domain/deviceService';

@Service()
export class Authenticate {
  constructor(
    private readonly authService: AuthService,
    private readonly deviceService: DeviceService,
  ) {}

  public async handle(req: Request, res: Response, next: NextFunction) {
    const accessToken = this.authService.extractAuthToken(req);
    if (!accessToken) {
      return res.status(401).json({error: 'Unauthorized'});
    }
    const payload = await this.authService.verifyAuthToken(accessToken);
    if (isNil(payload)) {
      return res.status(401).json({error: 'Unauthorized'});
    }
    req.deviceId = payload.deviceId;
    const device = await this.deviceService.findOneById(payload.deviceId);
    if (isNil(device)) {
      return res.status(401).json({error: 'Authorized device.'});
    }

    return next();
  }
}

export const authenticate = asyncRequestHandler(async (req, res, next) => {
  await Container.get(Authenticate).handle(req, res, next);
});
