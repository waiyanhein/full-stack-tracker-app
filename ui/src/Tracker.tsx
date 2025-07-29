import { useAppStoreContext } from "./contexts/appStoreContext";
import { MapView } from "./MapView";
import { useConfig } from "./micros/useConfig";
import type { GeoLocationPosition } from "./types/geoLocationPosition";
import logo from "./assets/logo.svg";
import { useFormatter } from "./micros/useFormatter";

export const Tracker = () => {
    const config = useConfig();
    const appConfig = config.getConfig();
    const { toPresentableDate } = useFormatter();
    const {
        state: { isGeolocationAvailable, isGeolocationEnabled, serverLocations, clientLocations },
        actions,
    } = useAppStoreContext();

    if (!isGeolocationAvailable) {
        return <div>Geolocation is not available in your browser.</div>;
    }

    /**
     * @important - isGeolocationEnabled is alone is not reliable.
     */
    if (!isGeolocationEnabled && !actions.hasCurrentCoordinates()) {
        return <div>Please enable location tracking in your browser settings.</div>;
    }

    const renderLogItem = (
        location: GeoLocationPosition,
        index: number,
        type: "server" | "client",
    ) => {
        if (type === "client" && index === 0) {
            return (
                <li className="log-item" key={`${type}-log-item-${index}`}>
                    <h4>👤 You are here!</h4>
                    <p>
                        📍 {location.coords.latitude},{location.coords.longitude}
                    </p>
                    <p>⏰ {toPresentableDate(new Date(location.timestamp))}</p>
                </li>
            );
        } else {
            return (
                <li className="log-item" key={`${type}-log-item-${index}`}>
                    <p>
                        📍 {location.coords.latitude},{location.coords.longitude}
                    </p>
                    <p>⏰ {toPresentableDate(new Date(location.timestamp))}</p>
                </li>
            );
        }
    };

    return (
        <>
            <div className="tracker-header-section">
                <img cy-data-id="logo" src={logo} alt="logo" className="tracker-logo" />
            </div>
            <div className="tracker-container">
                <div className="tracker-map-container">
                    <div className="tracker-map-info-container">
                        <h3 className="section-header">
                            Your current location and the most recent locations within a{" "}
                            {appConfig.nearestLocation.radiusInKm}-km radius are shown below.
                        </h3>
                        <p>
                            You might not see all your previous locations, as only the{" "}
                            {appConfig.nearestLocation.limit} most recent ones are displayed when
                            the map is first opened.
                        </p>
                        <p className="color-danger">
                            You current environment is {config.getConfig().appEnv}
                        </p>
                    </div>
                    <div>
                        <MapView />
                    </div>
                </div>
                <div className="tracker-logs-container">
                    <h3 className="section-header">Logs</h3>
                    <p className="color-danger">
                        This section is not covered by tests, as it was added solely to make
                        debugging and testing easier.
                    </p>
                    <ul className="log-list">
                        {clientLocations.map((location, index) =>
                            renderLogItem(location, index, "client"),
                        )}
                        {serverLocations.map((location, index) =>
                            renderLogItem(location, index, "server"),
                        )}
                    </ul>
                </div>
            </div>
        </>
    );
};
