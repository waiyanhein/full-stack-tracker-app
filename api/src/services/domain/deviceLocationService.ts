import {Service} from 'typedi';
import {IngestDeviceLocationReqDto} from '../../requestValidators/ingestDeviceLocationValidator';
import {PgService} from '../core/pgService';
import {deviceLocationTable} from '../../schemas/deviceLocationSchema';

@Service()
export class DeviceLocationService {
  constructor(private readonly pgService: PgService) {}

  public async ingest(
    deviceId: string,
    locations: IngestDeviceLocationReqDto['locations'],
  ): Promise<void> {
    if (!locations.length) {
      return;
    }
    const numberOfFields = 10;
    const placeholders: string[] = locations.map((location, index) => {
      const startPlaceholder = index * numberOfFields + 1;
      return `($${startPlaceholder}, ST_SetSRID(ST_MakePoint($${startPlaceholder + 1}, $${startPlaceholder + 2}), 4326)::geography, $${startPlaceholder + 3}, $${startPlaceholder + 4}, $${startPlaceholder + 5}, $${startPlaceholder + 6}, $${startPlaceholder + 7}, $${startPlaceholder + 8}, $${startPlaceholder + 9})`;
    });

    const query = `INSERT INTO ${deviceLocationTable} (
            device_id, coords, accuracy, altitude,
            altitude_accuracy, heading, speed, client_timestamp, created_at
        )
        VALUES ${placeholders.join(', ')};`;

    const values: unknown[] = [];
    for (const location of locations) {
      values.push(
        ...[
          deviceId,
          location.longitude,
          location.latitude,
          location.accuracy,
          location.altitude,
          location.altitudeAccuracy,
          location.heading,
          location.speed,
          new Date(location.clientTimestamp),
          new Date(),
        ],
      );
    }

    await this.pgService.getPool().query(query, values);
  }
}
