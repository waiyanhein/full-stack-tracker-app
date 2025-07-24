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
   * - in the real-world, now allowing the same device id to be registered again would be safer.
   * - Instead, letting those devices use the endpoint to refresh the auth token would be preferable.
   * - That would raise other requirements or questions, such as, what if user needs to re-install the app?
   */
  public async register(req: Request, res: Response) {
    const inputDeviceId = req.body.deviceId ?? null;
    let device: DeviceSchema | null = null;
    /**
     * @notes
     * - FE does not pass the device id at the moment. The endpoint simply allow passing the device id just to meet the requirement/ for the purpose of the test.
     * - If the device id is going to be passed from the FE, we would also need to implement a mechanism to verify that the device is the trusted device.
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
   * - Now messages are more specific to the purpose of the test.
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
}
