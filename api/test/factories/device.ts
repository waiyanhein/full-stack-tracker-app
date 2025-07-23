import {DeviceSchema} from '../../src/schemas/deviceSchema';
import {faker} from '@faker-js/faker';
import {getTestPgPool} from '../context';

type GeneratableDevice = DeviceSchema;

export const generateTestDevice = (
  override: Partial<GeneratableDevice> = {},
): GeneratableDevice => {
  return {
    id: faker.string.uuid(),
    created_at: faker.date.recent(),
    ...override,
  };
};

export const createTestDevice = async (
  override: Partial<GeneratableDevice> = {},
): Promise<DeviceSchema> => {
  const data = generateTestDevice(override);
  const result = await getTestPgPool().query(
    'INSERT INTO device (id, created_at) VALUES ($1, $2) RETURNING *',
    [data.id, data.created_at],
  );
  return result.rows[0];
};

// export const createTestDevices = async (
//     data: Partial<GeneratableDevice>[] = [],
// ): Promise<GeneratableDevice> => {
//     const finalData = data.map(generateTestDevice);
// };
