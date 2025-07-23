import {Request, Response} from 'express';
import {Service} from 'typedi';
import {DeviceService} from '../services/domain/deviceService';
import {AuthService} from '../services/domain/authService';
import {DeviceSchema} from '../schemas/deviceSchema';

@Service()
export class DeviceLocationController {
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
    if (inputDeviceId) {
      device = await this.deviceService.findOneByDeviceId(inputDeviceId);
    }
    if (!device) {
      device = await this.deviceService.createOne(req.body.deviceId ?? null);
    }
    const authToken = this.authService.generateAuthToken(device.id);

    return res.json({authToken}).status(200);
  }

  public async refreshSession() {}
}
