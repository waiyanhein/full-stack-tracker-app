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

  private async findDeviceTimestamps(
    deviceId: string,
    timestamps: number[],
  ): Promise<{client_timestamp: Date}[]> {
    if (!timestamps.length) {
      return [];
    }
    const placeholders = timestamps.map((_, i) => `$${i + 1 + 1}`).join(', ');
    const values = [
      deviceId,
      ...timestamps.map(timestamp => new Date(timestamp)),
    ];
    const query = `SELECT client_timestamp, device_id FROM ${deviceLocationTable} WHERE device_id = $1 AND client_timestamp IN (${placeholders})`;
    const result = await this.pgService.getPool().query(query, values);

    return result.rows;
  }

  public async ingest(
    deviceId: string,
    locations: IngestDeviceLocationReqDto['locations'],
  ): Promise<void> {
    if (!locations.length) {
      return;
    }

    const deviceTimestamps = await this.findDeviceTimestamps(
      deviceId,
      locations.map(location => location.timestamp),
    );

    const locationsToSave: IngestDeviceLocationReqDto['locations'] = [];
    /**
     * @IMPORTANT
     * - this is still not safe/ bulletproof because while there're are concurrent requests,
     * - there's a chance that the same timestamp will be saved multiple times.
     * - but it's prevented at the database level (unique constraint on device_id and client_timestamp).
     * @TODO - add unit tests for that too.
     */
    for (const location of locations) {
      const {timestamp} = location;
      const existingLocation = deviceTimestamps.find(
        existingLocation =>
          existingLocation.client_timestamp.getTime() === timestamp,
      );
      if (!existingLocation) {
        locationsToSave.push(location);
      }
    }

    if (!locationsToSave.length) {
      return;
    }

    const numberOfFields = 10;
    const placeholders: string[] = locationsToSave.map((_, index) => {
      const startPlaceholder = index * numberOfFields + 1;
      return `($${startPlaceholder}, ST_SetSRID(ST_MakePoint($${startPlaceholder + 1}, $${startPlaceholder + 2}), 4326)::geography, $${startPlaceholder + 3}, $${startPlaceholder + 4}, $${startPlaceholder + 5}, $${startPlaceholder + 6}, $${startPlaceholder + 7}, $${startPlaceholder + 8}, $${startPlaceholder + 9})`;
    });

    const query = `INSERT INTO ${deviceLocationTable} (
            device_id, coords, accuracy, altitude,
            altitude_accuracy, heading, speed, client_timestamp, created_at
        )
        VALUES ${placeholders.join(', ')};`;

    const values: unknown[] = [];
    for (const location of locationsToSave) {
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
