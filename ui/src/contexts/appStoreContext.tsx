import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useApi } from "../micros/useApi";
import { useStorage } from "../micros/useStorage";
import { useConfig } from "../micros/useConfig";
import { isNil } from "lodash";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { RegisterResDto } from "../resDtos/registerResDto";

type AppStoreContextType = {
    state: {
        watchIdRef: React.RefObject<number | null>;
        currentLocation: GeolocationPosition | null;
    };
    actions: {
        initialiseLocationTracking: () => Promise<void>;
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
    const watchIdRef = useRef<number | null>(null);
    const [isRegistered, setIsRegistered] = useState(false);
    const [currentLocation, setCurrentLocation] = useState<GeolocationPosition | null>(null);
    const api = useApi();
    const storage = useStorage();
    const config = useConfig();
    const registerMutation = useMutation<RegisterResDto>({
        mutationFn: () => api.device.register(),
    });
    const validationSessionQuery = useQuery({
        queryKey: ["validate-session"],
        queryFn: () => api.device.validateSession(),
        staleTime: 1000 * 60 * 5, // 5 minutes
    });

    const checkIfLocationAccessIsDenied = async (): Promise<boolean> => {
        const result = await navigator.permissions.query({
            name: "geolocation",
        });
        return result.state === "denied";
    };

    const initialiseLocationTracking = async () => {
        if (!navigator.geolocation) {
            alert(`Geolocation not supported`);
            return;
        }

        const isDenied = await checkIfLocationAccessIsDenied();
        if (isDenied) {
            alert(
                "You denied location access. Please enable it in your browser settings to continue.",
            );
            return;
        }

        watchIdRef.current = navigator.geolocation.watchPosition(
            (position) => {
                console.log("position", position);

                setCurrentLocation(position);
            },
            (error) => {
                console.error("Geolocation error:", error);
                // alert(`Location access denied. Please allow location access.`);
            },
            {
                enableHighAccuracy: true,
                maximumAge: 10000,
                timeout: 10000,
            },
        );
    };

    const registerDevice = async () => {
        const appConfig = config.getConfig();
        const authToken = storage.getItem(appConfig.storage.authTokenKey);
        if (isNil(authToken)) {
            const result = await registerMutation.mutateAsync();
            storage.setItem(appConfig.storage.authTokenKey, result.authToken);
            setIsRegistered(true);
        } else {
            const result = await validationSessionQuery.refetch();
            if (result.data?.refreshRequired) {
                const result = await registerMutation.mutateAsync();
                storage.setItem(appConfig.storage.authTokenKey, result.authToken);
                setIsRegistered(true);
            } else {
                setIsRegistered(true);
            }
        }
    };

    useEffect(() => {
        registerDevice();
    }, []);

    return (
        <AppStoreContext.Provider
            value={{
                state: {
                    watchIdRef,
                    currentLocation,
                },
                actions: {
                    initialiseLocationTracking,
                },
            }}
        >
            {isRegistered ? children : <div>Registering...</div>}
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
