import Container from 'typedi';
import {Application} from '../../../src/application';
import {
  assertResponseHasValidationError,
  initTestApp,
  withDatabase,
  withMockDateAll,
} from '../../context';
import {AuthService} from '../../../src/services/domain/authService';
import {createTestDevice} from '../../factories/device';
import supertest from 'supertest';
import {
  createTestDeviceLocations,
  GeneratableDeviceLocation,
} from '../../factories/deviceLocation';

describe('GET /device-location', () => {
  const mockDate = new Date('2025-01-01T12:11:12.000Z');
  withMockDateAll(mockDate);
  withDatabase();
  let app: Application;
  const authService = Container.get(AuthService);
  beforeAll(async () => {
    app = await initTestApp();
  });

  /**
   * @notes
   * - implicitly test that the locations of the other devices are not included in the response.
   */
  it('should return the nearest locations that belong to the device sorted within the radius sorted by distance in the correct JSON structure', async () => {
    const device = await createTestDevice();
    const deviceLocations = await createTestDeviceLocations([
      // ❌ Outside 10 km radius from Camden (51.538156, -0.154366)
      {latitude: 51.427605, longitude: -0.333592, deviceId: device.id}, // Richmond Park (~12.1 km) - index 0
      {latitude: 51.409538, longitude: -0.230991, deviceId: device.id}, // Wimbledon (~13.0 km) - index 1
      {latitude: 51.387332, longitude: -0.278655, deviceId: device.id}, // Kingston upon Thames (~15.8 km) - index 2
      {latitude: 51.61763, longitude: -0.30803, deviceId: device.id}, // Barnet (~13.3 km) - index 3
      // ✅ Inside 10 km
      {latitude: 51.523766, longitude: -0.158555, deviceId: device.id}, // Regent's Park - index 4
      {latitude: 51.537744, longitude: -0.153061, deviceId: device.id}, // Camden A - index 5
      {latitude: 51.537281, longitude: -0.153322, deviceId: device.id}, // Camden B - index 6
      {latitude: 51.509865, longitude: -0.118092, deviceId: device.id}, // Covent Garden - index 7
      {latitude: 51.500729, longitude: -0.124625, deviceId: device.id}, // Westminster - index 8
      {latitude: 51.495214, longitude: -0.146501, deviceId: device.id}, // Pimlico - index 9
      {latitude: 51.565054, longitude: -0.148654, deviceId: device.id}, // Hampstead - index 10
      {latitude: 51.511013, longitude: -0.090278, deviceId: device.id}, // St. Paul's - index 11
      {latitude: 51.532344, longitude: -0.105496, deviceId: device.id}, // King's Cross - index 12
      {latitude: 51.5165, longitude: -0.13, deviceId: device.id}, // Soho - index 13
    ]);
    const deviceToIgnore = await createTestDevice();
    // to ensure that the locations of the other devices are not included in the response.
    await createTestDeviceLocations([
      {latitude: 51.537745, longitude: -0.154355, deviceId: deviceToIgnore.id}, // Camden
      {latitude: 51.537748, longitude: -0.154358, deviceId: deviceToIgnore.id}, // Camden
    ]);
    const authToken = authService.generateAuthToken(device.id);
    const response = await supertest(app.express)
      .get(
        '/device-location?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=20', // Camden
      )
      .set('Authorization', `Bearer ${authToken}`)
      .send();
    expect(response.status).toBe(200);

    assertResponseJson(response, [
      {
        ...deviceLocations[5],
        distanceMeters: 101.48642097,
      },
      {
        ...deviceLocations[6],
        distanceMeters: 121.34349114,
      },
      {
        ...deviceLocations[4],
        distanceMeters: 1627.18441985,
      },
      {
        ...deviceLocations[13],
        distanceMeters: 2943.57928917,
      },
      {
        ...deviceLocations[10],
        distanceMeters: 3018.75199836,
      },
      {
        ...deviceLocations[12],
        distanceMeters: 3452.04378192,
      },
      {
        ...deviceLocations[7],
        distanceMeters: 4030.57728294,
      },
      {
        ...deviceLocations[8],
        distanceMeters: 4647.68209886,
      },
      {
        ...deviceLocations[9],
        distanceMeters: 4808.73972703,
      },
      {
        ...deviceLocations[11],
        distanceMeters: 5376.20605605,
      },
    ]);
  });

  it('should only return the number of locations based on the limit parameter', async () => {
    const device = await createTestDevice();
    const deviceLocations = await createTestDeviceLocations([
      // ✅ Inside 10 km
      {latitude: 51.523766, longitude: -0.158555, deviceId: device.id}, // Regent's Park - index 0
      {latitude: 51.537744, longitude: -0.153061, deviceId: device.id}, // Camden A - index 1
      {latitude: 51.537281, longitude: -0.153322, deviceId: device.id}, // Camden B - index 2
      {latitude: 51.509865, longitude: -0.118092, deviceId: device.id}, // Covent Garden - index 3
      {latitude: 51.500729, longitude: -0.124625, deviceId: device.id}, // Westminster - index 4
      {latitude: 51.495214, longitude: -0.146501, deviceId: device.id}, // Pimlico - index 5
      {latitude: 51.565054, longitude: -0.148654, deviceId: device.id}, // Hampstead - index 6
      {latitude: 51.511013, longitude: -0.090278, deviceId: device.id}, // St. Paul's - index 7
      {latitude: 51.532344, longitude: -0.105496, deviceId: device.id}, // King's Cross - index 8
      {latitude: 51.5165, longitude: -0.13, deviceId: device.id}, // Soho - index 9
    ]);
    const authToken = authService.generateAuthToken(device.id);
    const response = await supertest(app.express)
      .get(
        '/device-location?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=5', // Camden
      )
      .set('Authorization', `Bearer ${authToken}`)
      .send();
    expect(response.status).toBe(200);
    assertResponseJson(response, [
      {
        ...deviceLocations[1],
        distanceMeters: 101.48642097,
      },
      {
        ...deviceLocations[2],
        distanceMeters: 121.34349114,
      },
      {
        ...deviceLocations[0],
        distanceMeters: 1627.18441985,
      },
      {
        ...deviceLocations[9],
        distanceMeters: 2943.57928917,
      },
      {
        ...deviceLocations[6],
        distanceMeters: 3018.75199836,
      },
    ]);
  });

  it('should sort the locations by client timestamp in descending order if the locations have the same distance', async () => {
    const device = await createTestDevice();
    const deviceLocations = await createTestDeviceLocations([
      // ✅ Inside 10 km
      {
        latitude: 51.523766,
        longitude: -0.158555,
        deviceId: device.id,
        clientTimestamp: new Date('2025-01-01T12:11:12.000Z'),
      }, // Regent's Park
      {
        latitude: 51.523766,
        longitude: -0.158555,
        deviceId: device.id,
        clientTimestamp: new Date('2025-01-01T12:11:13.000Z'),
      }, // Regent's Park
      {
        latitude: 51.523766,
        longitude: -0.158555,
        deviceId: device.id,
        clientTimestamp: new Date('2025-01-01T12:11:14.000Z'),
      }, // Regent's Park
      {
        latitude: 51.523766,
        longitude: -0.158555,
        deviceId: device.id,
        clientTimestamp: new Date('2025-01-01T12:11:15.000Z'),
      }, // Regent's Park
    ]);
    const authToken = authService.generateAuthToken(device.id);
    const response = await supertest(app.express)
      .get(
        '/device-location?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=10', // Camden
      )
      .set('Authorization', `Bearer ${authToken}`)
      .send();
    expect(response.status).toBe(200);
    assertResponseJson(response, [
      {
        ...deviceLocations[3],
        distanceMeters: 1627.18441985,
      },
      {
        ...deviceLocations[2],
        distanceMeters: 1627.18441985,
      },
      {
        ...deviceLocations[1],
        distanceMeters: 1627.18441985,
      },
      {
        ...deviceLocations[0],
        distanceMeters: 1627.18441985,
      },
    ]);
  });

  it('should not allow to find nearest location if the auth token is invalid', async () => {
    await createTestDevice();
    const response = await supertest(app.express)
      .get(
        '/device-location?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=5',
      )
      .set('Authorization', 'Bearer invalid-token');
    expect(response.status).toBe(401);
  });

  it('should not allow to find nearest location if the auth token is not provided', async () => {
    await createTestDevice();
    const response = await supertest(app.express).get(
      '/device-location?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=5',
    );
    expect(response.status).toBe(401);
  });

  it('should not allow to find the nearest location if the device id is invalid', async () => {
    const authToken = authService.generateAuthToken('invalid-device-id');
    const response = await supertest(app.express)
      .get(
        '/device-location?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=5',
      )
      .set('Authorization', `Bearer ${authToken}`);
    expect(response.status).toBe(401);
  });

  describe('validation', () => {
    it.each([
      {
        pathQsParamsPart:
          '?latitude=&longitude=-0.154366&radiusInKm=10&limit=5',
        expectedError: {
          error: 'latitude is required and must be a number',
          fieldName: 'latitude',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=invalid-number&longitude=-0.154366&radiusInKm=10&limit=5',
        expectedError: {
          error: 'latitude is required and must be a number',
          fieldName: 'latitude',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=51.538156&longitude=&radiusInKm=10&limit=5',
        expectedError: {
          error: 'longitude is required and must be a number',
          fieldName: 'longitude',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=51.538156&longitude=invalid-number&radiusInKm=10&limit=5',
        expectedError: {
          error: 'longitude is required and must be a number',
          fieldName: 'longitude',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=51.538156&longitude=-0.154366&radiusInKm=&limit=10',
        expectedError: {
          error: 'radiusInKm is required and must be a number',
          fieldName: 'radiusInKm',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=51.538156&longitude=-0.154366&radiusInKm=invalid-number&limit=10',
        expectedError: {
          error: 'radiusInKm is required and must be a number',
          fieldName: 'radiusInKm',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=51.538156&longitude=-0.154366&radiusInKm=0&limit=10',
        expectedError: {
          error: 'radiusInKm must be greater than 0',
          fieldName: 'radiusInKm',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=',
        expectedError: {
          error: 'limit is required and must be a number',
          fieldName: 'limit',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=invalid-number',
        expectedError: {
          error: 'limit is required and must be a number',
          fieldName: 'limit',
        },
      },
      {
        pathQsParamsPart:
          '?latitude=51.538156&longitude=-0.154366&radiusInKm=10&limit=0',
        expectedError: {
          error: 'limit must be greater than 0',
          fieldName: 'limit',
        },
      },
    ])(
      'should fail valiation with error "$expectedError.error" for "$pathQsParamsPart" QS param',
      async ({pathQsParamsPart, expectedError}) => {
        const device = await createTestDevice();
        const authToken = authService.generateAuthToken(device.id);
        const response = await supertest(app.express)
          .get(`/device-location${pathQsParamsPart}`)
          .set('Authorization', `Bearer ${authToken}`);
        expect(response.status).toBe(422);
        assertResponseHasValidationError(response, expectedError);
      },
    );
  });

  const assertResponseJson = (
    response: supertest.Response,
    expectedLocations: (GeneratableDeviceLocation & {distanceMeters: number})[],
  ) => {
    expect(response.body).toEqual({
      type: 'FeatureCollection',
      features: expectedLocations.map(location => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [location.longitude, location.latitude],
        },
        properties: {
          accuracy: location.accuracy,
          altitude: location.altitude,
          altitude_accuracy: location.altitudeAccuracy,
          heading: location.heading,
          speed: location.speed,
          client_timestamp: location.clientTimestamp.toISOString(),
          distance_meters: location.distanceMeters,
        },
      })),
    });
  };
});
