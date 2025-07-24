import { useEffect } from "react";
import { useAppStoreContext } from "./contexts/appStoreContext";
import { MapView } from "./MapView";
import { isNil } from "lodash";

export const Tracker = () => {
    const { state, actions } = useAppStoreContext();

    useEffect(() => {
        actions.initialiseLocationTracking();

        // ✅ Clean up watchPosition when component unmounts
        return () => {
            if (!isNil(state.watchIdRef.current)) {
                navigator.geolocation.clearWatch(state.watchIdRef.current);
            }
        };
    }, []);

    return (
        <>
            <MapView />
        </>
    );
};
