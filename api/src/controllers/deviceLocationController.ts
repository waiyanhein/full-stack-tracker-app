import {Service} from 'typedi';
import {Request, Response} from 'express';
import {IngestDeviceLocationValidator} from '../requestValidators/ingestDeviceLocationValidator';
import {DeviceLocationService} from '../services/domain/deviceLocationService';
import {DeviceLocationsResDto} from '../resDtos/deviceLocationResDto';
import {FindNearestDeviceLocationsValidator} from '../requestValidators/findNearestDeviceLocationsValidator';

@Service()
export class DeviceLocationController {
  constructor(
    private readonly ingestValidator: IngestDeviceLocationValidator,
    private readonly deviceLocationService: DeviceLocationService,
    private readonly findNearestLocationsValidator: FindNearestDeviceLocationsValidator,
  ) {}

  /**
   * @TODO - Refactor this to implement a retry mechanism.
   * For example:
   * - Use a pub/sub pattern to ensure data is not lost during high workloads.
   * - Use a FIFO queue to guarantee that data is processed in the order it was received.
   */
  public async ingest(req: Request, res: Response) {
    const data = await this.ingestValidator.validate(req);
    await this.deviceLocationService.ingest(req.deviceId!, data.locations);
    return res.status(200).json({
      error: false,
    });
  }

  public async findNearestLocations(req: Request, res: Response) {
    /**
     * @TODO - move the validation logic into to the validation layer.
     */
    const data = await this.findNearestLocationsValidator.validateQsParams(req);
    const locations = await this.deviceLocationService.findNeastLocations({
      deviceId: req.deviceId!,
      currentLocation: {
        latitude: data.latitude,
        longitude: data.longitude,
      },
      radiusInKm: data.radiusInKm,
      limit: data.limit,
    });

    const resDto: DeviceLocationsResDto = {
      type: 'FeatureCollection',
      features: locations.map(l => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [l.longitude, l.latitude],
        },
        properties: {
          accuracy: l.accuracy,
          altitude: l.altitude,
          altitude_accuracy: l.altitude_accuracy,
          heading: l.heading,
          speed: l.speed,
          client_timestamp: l.client_timestamp.toISOString(),
          distance_meters: l.distance_meters,
        },
      })),
    };

    return res.json(resDto).status(200);
  }
}
