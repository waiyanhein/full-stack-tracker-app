import {Service} from 'typedi';
import {Request, Response} from 'express';
import {IngestDeviceLocationValidator} from '../requestValidators/ingestDeviceLocationValidator';
import {DeviceLocationService} from '../services/domain/deviceLocationService';
import {DeviceService} from '../services/domain/deviceService';
import {isNil} from 'lodash';

/**
 * @todo - move validation logic in its own abstraction layer
 */
@Service()
export class DeviceLocationController {
  constructor(
    private readonly ingestValidator: IngestDeviceLocationValidator,
    private readonly deviceLocationService: DeviceLocationService,
    private readonly deviceService: DeviceService,
  ) {}

  /**
   * @TODO - refactor this implementing the retry mechanism
   * eg - use pub/sub pattern to ensure that when workload is heavy, the data is not lost.
   * - use FIFO Q to ensure that the data is processed in the order it was received.
   */
  public async ingest(req: Request, res: Response) {
    const data = await this.ingestValidator.validate(req);
    await this.deviceLocationService.ingest(req.deviceId!, data.locations);
    return res.status(200).json({
      message: 'Device location data ingested successfully.',
    });
  }
}
