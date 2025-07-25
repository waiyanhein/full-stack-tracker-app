import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useApi } from "../micros/useApi";
import { useStorage } from "../micros/useStorage";
import { useConfig } from "../micros/useConfig";
import { isNil } from "lodash";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { RegisterResDto } from "../resDtos/registerResDto";
import { useGeolocated } from "react-geolocated";
import type { GeoLocationPosition } from "../types/geoLocationPosition";
import { toGeoLocationPositions } from "../resDtos/deviceLocationResDto";

type AppStoreContextType = {
    state: {
        serverLocations: GeoLocationPosition[];
        clientLocations: GeoLocationPosition[];
        initialFocusLocation: GeoLocationPosition | null;
        isGeolocationAvailable: boolean;
        isGeolocationEnabled: boolean;
    };
    actions: {
        hasCurrentCoordinates: () => boolean;
    };
};

export const AppStoreContext = createContext<AppStoreContextType | null>(null);

/**
 * @notes
 * - ideally, some of the logic such as checking if the session is valid should be extracted to a separate context
 * - to promote separation of concerns.
 * - To KISS and given this is a small project, things are kept here together for now in one place.
 */
export const AppStoreProvider = ({ children }: { children: React.ReactNode }) => {
    const lastLocationUpdatedAt = useRef<number>(0);
    const isRegisteredRef = useRef(false);
    const hasFetchedServerocations = useRef(false);
    const trackedClientLocationsRef = useRef<GeoLocationPosition[]>([]);
    const [initialFocusLocation, setInitialFocusLocation] = useState<GeoLocationPosition | null>(
        null,
    );
    const [serverLocations, setServerLocations] = useState<GeoLocationPosition[]>([]);
    // const [ clientLocations, setClientLocations ] = useState<GeoLocationPosition[]>([]); // first element of the client locations is the current location.
    const { coords, isGeolocationAvailable, isGeolocationEnabled, timestamp } = useGeolocated({
        positionOptions: {
            enableHighAccuracy: true, // Important!
            maximumAge: 0, // Don't cache
            timeout: 5000,
        },
        watchPosition: true,
        suppressLocationOnMount: false,
        watchLocationPermissionChange: true,
        userDecisionTimeout: 10000,
    });
    const api = useApi();
    const storage = useStorage();
    const config = useConfig();
    const registerMutation = useMutation<RegisterResDto>({
        mutationFn: () => api.device.register(),
    });
    const registerLocationMutation = useMutation<void, Error, GeoLocationPosition>({
        mutationFn: (location) => api.deviceLocation.ingest(location),
    });
    const validationSessionQuery = useQuery({
        queryKey: ["validate-session"],
        queryFn: () => api.device.validateSession(),
        staleTime: 1000 * 60 * 5, // 5 minutes
    });

    /**
     * @notes - browser gives update every few seconds. If we do not want to update every few seconds, batching mechanism can
     * be implemented here. Ingest API endpoint accept array of locations.
     */
    const handleTrackedLocationChanged = async (coords: GeolocationCoordinates) => {
        if (!isRegisteredRef.current) {
            return;
        }

        if (!timestamp) {
            return;
        }

        const now = Date.now();
        if (now - lastLocationUpdatedAt.current < 2000) return;

        lastLocationUpdatedAt.current = now;

        const position: GeoLocationPosition = {
            coords: {
                latitude: coords.latitude,
                longitude: coords.longitude,
                accuracy: coords.accuracy,
                altitude: coords.altitude ?? 0,
                altitudeAccuracy: coords.altitudeAccuracy,
                heading: coords.heading,
                speed: coords.speed,
            },
            timestamp,
        };

        if (isNil(initialFocusLocation)) {
            setInitialFocusLocation(position);
        }

        if (!hasFetchedServerocations.current) {
            const resDto = await api.deviceLocation.findNearestLocations({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
            });
            if (resDto.features.length > 0) {
                setServerLocations(toGeoLocationPositions(resDto));
            }
            hasFetchedServerocations.current = true;
        }

        trackedClientLocationsRef.current = [position, ...trackedClientLocationsRef.current];
        registerLocationMutation.mutate(position);
    };

    const registerDevice = async () => {
        const appConfig = config.getConfig();
        const authToken = storage.getItem(appConfig.storage.authTokenKey);
        if (isNil(authToken)) {
            const result = await registerMutation.mutateAsync();

            storage.setItem(appConfig.storage.authTokenKey, result.authToken);
            isRegisteredRef.current = true;
        } else {
            const result = await validationSessionQuery.refetch();
            if (result.data?.refreshRequired) {
                const result = await registerMutation.mutateAsync();
                storage.setItem(appConfig.storage.authTokenKey, result.authToken);
                isRegisteredRef.current = true;
            } else {
                isRegisteredRef.current = true;
            }
        }
    };

    useEffect(() => {
        registerDevice();
    }, []);

    useEffect(() => {
        if (!isNil(coords)) {
            handleTrackedLocationChanged(coords);
        }

        // For testing – no jogging required :)
        // const mockCoordinates = [
        //     {
        //         latitude: 51.558504,
        //         longitude: -0.223221,
        //     },
        //     {
        //         latitude: 51.558104,
        //         longitude: -0.223221,
        //     },
        //     {
        //         latitude: 51.558304,
        //         longitude: -0.223021,
        //     },
        //     {
        //         latitude: 51.558304,
        //         longitude: -0.223421,
        //     },
        //     {
        //         latitude: 51.55845,
        //         longitude: -0.22305,
        //     },
        //     {
        //         latitude: 51.55815,
        //         longitude: -0.22339,
        //     },
        // ];

        // const timer = setInterval(() => {
        //     const randomCoordinates =
        //         mockCoordinates[Math.floor(Math.random() * mockCoordinates.length)];
        //     handleTrackedLocationChanged({
        //         latitude: randomCoordinates.latitude,
        //         longitude: randomCoordinates.longitude,
        //         accuracy: 10,
        //         altitude: 0,
        //         altitudeAccuracy: 0,
        //         heading: 0,
        //         speed: 0,
        //         toJSON: () => ({}),
        //     });
        // }, 3000);
        // return () => clearTimeout(timer);
    }, [coords]);

    return (
        <AppStoreContext.Provider
            value={{
                state: {
                    isGeolocationAvailable,
                    isGeolocationEnabled,
                    serverLocations,
                    initialFocusLocation,
                    clientLocations: trackedClientLocationsRef.current,
                },
                actions: {
                    hasCurrentCoordinates: () => {
                        return trackedClientLocationsRef.current.length > 0;
                    },
                },
            }}
        >
            {children}
        </AppStoreContext.Provider>
    );
};

export const useAppStoreContext = () => {
    const context = useContext(AppStoreContext);
    if (!context) {
        throw new Error("useAppStoreContext must be used within an AppStoreProvider");
    }

    return context;
};
