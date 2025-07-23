import {Service} from 'typedi';
import {RequestValidator} from '../core/requestValidator';
import * as z from 'zod';

const locationReqDtoSchema = z.object({
  accuracy: z.number({
    message: 'accuracy is required',
  }),
  latitude: z.number({
    message: 'latitude is required',
  }),
  longitude: z.number({
    message: 'longitude is required',
  }),
  altitude: z.number({
    message: 'altitude is required',
  }),
  altitudeAccuracy: z.number({
    message: 'altitudeAccuracy is required',
  }),
  heading: z.number({
    message: 'heading is required',
  }),
  speed: z.number({
    message: 'speed is required',
  }),
  clientTimestamp: z.iso.datetime({
    message: 'clientTimestamp is required',
  }),
});

const reqDtoSchema = z.object({
  locations: z.array(locationReqDtoSchema),
});

export type IngestDeviceLocationReqDto = z.infer<typeof reqDtoSchema>;

@Service()
export class IngestDeviceLocationValidator extends RequestValidator<
  typeof reqDtoSchema
> {
  getSchema() {
    return reqDtoSchema.refine(async () => {
      /**
       * @TODO - add more validation logic here.
       * for example
       * - device cannot be at the same location at the same time more than once.
       * - device cannot be at the different locations at the same time.
       * - etc, etc.
       */
      // @note - consider letting the database handle the uniqueness of the location if the performance is going to be a concern.

      return true;
    });
  }
}
