import {Service} from 'typedi';
import {IngestDeviceLocationReqDto} from '../../requestValidators/ingestDeviceLocationValidator';
import {PgService} from '../core/pgService';
import {
  DeviceLocationSchema,
  deviceLocationTable,
} from '../../schemas/deviceLocationSchema';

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
    const placeholders: string[] = locations.map((_, index) => {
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
      const {coords, timestamp} = location;
      values.push(
        ...[
          deviceId,
          coords.longitude,
          coords.latitude,
          coords.accuracy,
          coords.altitude,
          coords.altitudeAccuracy,
          coords.heading,
          coords.speed,
          new Date(timestamp),
          new Date(),
        ],
      );
    }

    await this.pgService.getPool().query(query, values);
  }

  /**
   * @NOTE
   * - for indoor positioning, buildings, dronts, etc, use precise 3D location with ST_3DDWithin function.
   */
  public async findNeastLocations(args: {
    deviceId: string;
    currentLocation: {
      latitude: number;
      longitude: number;
    };
    radiusInKm: number;
    limit: number;
  }): Promise<DeviceLocationSchema[]> {
    const distanceMeters = args.radiusInKm * 1000;
    const query = `
      SELECT 
        dl.device_id,
        ST_Y(dl.coords::geometry) AS latitude,
        ST_X(dl.coords::geometry) AS longitude,
        dl.accuracy,
        dl.altitude,
        dl.altitude_accuracy,
        dl.heading,
        dl.speed,
        dl.client_timestamp,
        dl.created_at,
        ST_Distance(
          dl.coords,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
        ) AS distance_meters
      FROM device_location dl
      WHERE ST_DWithin(
          dl.coords,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
          $3
        )
        AND dl.device_id = $4
      ORDER BY distance_meters ASC, dl.client_timestamp DESC
      LIMIT $5;
      `;
    const values = [
      args.currentLocation.longitude,
      args.currentLocation.latitude,
      distanceMeters,
      args.deviceId,
      args.limit,
    ];
    const result = await this.pgService.getPool().query(query, values);
    return result.rows;
  }
}
