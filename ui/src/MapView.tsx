import { Popup } from "react-leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { useAppStoreContext } from "./contexts/appStoreContext";
import type { GeoLocationPosition } from "./types/geoLocationPosition";
import L from "leaflet";
import { useFormatter } from "./micros/useFormatter";

export const currentLocationMarker = new L.Icon({
    iconUrl:
        "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
    className: "client-current-location-marker",
});

export const MapView = () => {
    const {
        state: { initialFocusLocation, serverLocations, clientLocations },
    } = useAppStoreContext();
    const { toPresentableDate } = useFormatter();

    const getPreviousLocationMarker = (type: "server" | "client", index: number) => {
        return new L.Icon({
            iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
            shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            className: `${type}-location-marker-${index}`,
        });
    };

    const renderMarker = (
        location: GeoLocationPosition,
        index: number,
        type: "server" | "client",
    ) => {
        if (type === "client" && index === 0) {
            return (
                <Marker
                    icon={currentLocationMarker}
                    key={`${location.coords.latitude}-${location.coords.longitude}`}
                    position={{ lat: location.coords.latitude, lng: location.coords.longitude }}
                >
                    <Popup>
                        <div
                            data-cy-id="current-location-marker-popup"
                            className="map-popup-content"
                        >
                            <h4>👤 You are here!</h4>
                            <p>
                                📍 {location.coords.latitude},{location.coords.longitude}
                            </p>
                            <p>⏰ {toPresentableDate(new Date(location.timestamp))}</p>
                        </div>
                    </Popup>
                </Marker>
            );
        }

        return (
            <Marker
                icon={getPreviousLocationMarker(type, index)}
                key={`prev-location-${index}`}
                position={{ lat: location.coords.latitude, lng: location.coords.longitude }}
            >
                <Popup>
                    <div
                        data-cy-id={`${type}-location-marker-popup-${index}`}
                        className="map-popup-content"
                    >
                        <h4>👤 You were here!</h4>
                        <p>
                            📍 {location.coords.latitude},{location.coords.longitude}
                        </p>
                        <p>⏰ {toPresentableDate(new Date(location.timestamp))}</p>
                    </div>
                </Popup>
            </Marker>
        );
    };

    return (
        <>
            {initialFocusLocation ? (
                <div cy-data-id="map-container">
                    <MapContainer
                        center={{
                            lat: initialFocusLocation.coords.latitude,
                            lng: initialFocusLocation.coords.longitude,
                        }}
                        zoom={19}
                    >
                        <TileLayer
                            attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {clientLocations.map((l, index) => renderMarker(l, index, "client"))}
                        {serverLocations.map((l, index) => renderMarker(l, index, "server"))}
                    </MapContainer>
                </div>
            ) : (
                <p>Detecting your location...</p>
            )}
        </>
    );
};
