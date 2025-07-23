import {Service} from 'typedi';
import {RequestValidator} from '../core/requestValidator';
import * as z from 'zod';

// @note - query string values are either string or string[] due to the nature of the query string.
const qsParamsSchema = z.object({
  latitude: z.preprocess(
    val => {
      if (typeof val === 'string') {
        const parsed = parseFloat(val);
        return isNaN(parsed) ? undefined : parsed;
      }
      return val;
    },
    z.number({
      message: 'latitude is required and must be a number',
    }),
  ),
  longitude: z.preprocess(
    val => {
      if (typeof val === 'string') {
        const parsed = parseFloat(val);
        return isNaN(parsed) ? undefined : parsed;
      }
      return val;
    },
    z.number({
      message: 'longitude is required and must be a number',
    }),
  ),
  radiusInKm: z.preprocess(
    val => {
      if (typeof val === 'string') {
        const parsed = parseFloat(val);
        return isNaN(parsed) ? undefined : parsed;
      }
      return val;
    },
    z
      .number({
        message: 'radiusInKm is required and must be a number',
      })
      .min(1, {
        message: 'radiusInKm must be greater than 0',
      }),
  ),
  limit: z.preprocess(
    val => {
      if (typeof val === 'string') {
        const parsed = parseInt(val);
        return isNaN(parsed) ? undefined : parsed;
      }
      return val;
    },
    z
      .number({
        message: 'limit is required and must be a number',
      })
      .min(1, {
        message: 'limit must be greater than 0',
      }),
  ),
});

@Service()
export class FindNearestDeviceLocationsValidator extends RequestValidator<
  typeof qsParamsSchema
> {
  getSchema() {
    return qsParamsSchema;
  }
}
