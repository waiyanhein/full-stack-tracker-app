import {Request, Response} from 'express';
import {Service} from 'typedi';
import {DeviceService} from '../services/domain/deviceService';
import {AuthService} from '../services/domain/authService';
import {DeviceSchema} from '../schemas/deviceSchema';
import {isNil} from 'lodash';

@Service()
export class DeviceController {
  constructor(
    private readonly deviceService: DeviceService,
    private readonly authService: AuthService,
  ) {}
  /**
   * @notes
   * - In a real-world scenario, it would be safer to prevent the same device ID from being registered more than once.
   * - Instead, existing devices should use an endpoint to refresh the auth token.
   * - This approach introduces additional considerations, such as: what should happen if the user needs to reinstall the app?
   */
  public async register(req: Request, res: Response) {
    const inputDeviceId = req.body.deviceId ?? null;
    let device: DeviceSchema | null = null;
    /**
     * @notes
     * - The frontend does not currently pass the device ID. This endpoint allows it purely to satisfy the test requirement.
     * - If the device ID were to be passed from the frontend, we would also need to implement a mechanism to verify that the device is trusted.
     */
    if (inputDeviceId) {
      device = await this.deviceService.findOneById(inputDeviceId);
    }
    if (!device) {
      device = await this.deviceService.createOne(req.body.deviceId ?? null);
    }
    const authToken = this.authService.generateAuthToken(device.id);

    return res.json({authToken}).status(200);
  }

  /**
   * @notes
   * - error messages should be more generic in the real-world for security reasons.
   * - The current messages are more specific to support testing purposes.
   */
  public async validateSession(req: Request, res: Response) {
    const authToken = this.authService.extractAuthToken(req);
    if (!authToken) {
      return res.status(401).json({
        error: 'Auth token is required.',
        refreshRequired: false,
      });
    }
    const payload = this.authService.verifyAuthToken(authToken);
    if (!payload) {
      return res.status(200).json({
        refreshRequired: true,
        error: 'Session is invalid.',
      });
    }
    const device = await this.deviceService.findOneById(payload.deviceId);
    if (isNil(device)) {
      return res.status(200).json({
        refreshRequired: true,
        error: 'Session is invalid.',
      });
    }

    return res
      .json({
        refreshRequired: false,
      })
      .status(200);
  }

  /**
   * @notes
   * - error messages should be more generic in the real-world for security reasons.
   * - The current messages are more specific to support testing purposes.
   */
  public async refreshSession(req: Request, res: Response) {
    /**
     * @TODO - move the validation logic into the validation layer.
     */
    const expiredAuthToken = this.authService.extractAuthToken(req);
    if (!expiredAuthToken) {
      return res.status(401).json({
        error: 'Auth token is required.',
      });
    }
    const payload = this.authService.decodeAuthToken(expiredAuthToken);
    if (!payload) {
      return res.status(401).json({
        error: 'Session is invalid.',
      });
    }
    const device = await this.deviceService.findOneById(payload.deviceId);
    if (isNil(device)) {
      return res.status(401).json({
        error: 'Invalid device.',
      });
    }
    const freshAuthToken = this.authService.generateAuthToken(device.id);
    return res.json({authToken: freshAuthToken}).status(200);
  }
}
