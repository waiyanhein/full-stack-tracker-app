import { Popup } from "react-leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { useAppStoreContext } from "./contexts/appStoreContext";
import type { GeoLocationPosition } from "./types/geolocationPosition";
import { toPresentableDate } from "./utilities";

export const MapView = () => {
    const {
        state: { initialFocusLocation, serverLocations, clientLocations },
    } = useAppStoreContext();

    const renderMarker = (
        location: GeoLocationPosition,
        index: number,
        type: "server" | "client",
    ) => {
        if (type === "client" && index === 0) {
            return (
                <Marker
                    key={`${location.coords.latitude}-${location.coords.longitude}`}
                    position={{ lat: location.coords.latitude, lng: location.coords.longitude }}
                >
                    <Popup>
                        <div className="map-popup-content">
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
                key={`prev-location-${index}`}
                position={{ lat: location.coords.latitude, lng: location.coords.longitude }}
            >
                <Popup>
                    <div className="map-popup-content">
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
            ) : (
                <p>Detecting your location...</p>
            )}
        </>
    );
};
