import {DeviceSchema} from '../../src/schemas/deviceSchema';
import {faker} from '@faker-js/faker';
import {getTestPgPool} from '../context';

export const generateTestDevice = (
  override: Partial<DeviceSchema> = {},
): DeviceSchema => {
  return {
    id: faker.string.uuid(),
    created_at: faker.date.recent(),
    ...override,
  };
};

export const createTestDevice = async (
  override: Partial<DeviceSchema> = {},
): Promise<DeviceSchema> => {
  const data = generateTestDevice(override);
  const result = await getTestPgPool().query(
    'INSERT INTO device (id, created_at) VALUES ($1, $2) RETURNING *',
    [data.id, data.created_at],
  );
  return result.rows[0];
};
