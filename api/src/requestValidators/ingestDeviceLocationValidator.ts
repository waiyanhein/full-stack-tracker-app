import {Service} from 'typedi';
import {RequestValidator} from '../core/requestValidator';
import * as z from 'zod';
import {isNil} from 'lodash';

const locationReqDtoSchema = z.object({
  accuracy: z.number({
    message: 'accuracy is required and must be a number',
  }),
  latitude: z.number({
    message: 'latitude is required and must be a number',
  }),
  longitude: z.number({
    message: 'longitude is required and must be a number',
  }),
  altitude: z.number({
    message: 'altitude is required and must be a number',
  }),
  altitudeAccuracy: z
    .number({
      message: 'altitudeAccuracy is required and must be a number',
    })
    .nullable(),
  heading: z
    .number({
      message: 'heading is required and must be a number',
    })
    .nullable(),
  speed: z
    .number({
      message: 'speed is required and must be a number',
    })
    .nullable(),
  clientTimestamp: z.iso.datetime({
    message: 'clientTimestamp is required and must be a valid ISO datetime',
  }),
});

const reqDtoSchema = z.object({
  locations: z
    .array(locationReqDtoSchema, {
      message: 'locations is required',
    })
    .min(1, {
      message: 'locations is required',
    }),
});

export type IngestDeviceLocationReqDto = z.infer<typeof reqDtoSchema>;

@Service()
export class IngestDeviceLocationValidator extends RequestValidator<
  typeof reqDtoSchema
> {
  getSchema() {
    return reqDtoSchema.refine(async data => {
      /**
       * @TODO - add more validation logic here.
       * for example - check if the latitude and longitude values are valid.
       * detect anomalies in the location data, etc.
       */
      if (data.locations?.length) {
        const timestampCounterMap: Record<string, number> = {};
        for (const location of data.locations) {
          if (isNil(timestampCounterMap[location.clientTimestamp])) {
            timestampCounterMap[location.clientTimestamp] = 0;
          }
          timestampCounterMap[location.clientTimestamp]++;
          if (timestampCounterMap[location.clientTimestamp] > 1) {
            this.failValidation([
              {
                fieldName: 'clientTimestamp',
                errors: ['There can be only one location data for a timestamp'],
              },
            ]);
          }
        }
      }

      return true;
    });
  }
}
