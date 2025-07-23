import {Service} from 'typedi';
import {PgService} from '../core/pgService';
import {CryptoService} from '../core/cryptoService';
import {DeviceSchema, deviceTable} from '../../schemas/deviceSchema';

@Service()
export class DeviceService {
  constructor(
    private readonly pgService: PgService,
    private readonly cryptoService: CryptoService,
  ) {}

  /**
   * @param deviceId - if the deviceId is null, it would be considered a guest device or some kind of device where device id is unknown or cannot be detected on the client-side.
   */
  public async createOne(deviceId: string | null): Promise<DeviceSchema> {
    const finalDeviceId = deviceId ?? this.cryptoService.generateUUID();
    const result = await this.pgService
      .getPool()
      .query(
        `INSERT INTO ${deviceTable} (id, created_at) VALUES ($1, $2) RETURNING *`,
        [finalDeviceId, new Date()],
      );
    return result.rows[0];
  }

  public async findOneByDeviceId(
    deviceId: string,
  ): Promise<DeviceSchema | null> {
    const result = await this.pgService
      .getPool()
      .query(`SELECT * FROM ${deviceTable} WHERE id = $1`, [deviceId]);
    return result.rows.length ? result.rows[0] : null;
  }
}
