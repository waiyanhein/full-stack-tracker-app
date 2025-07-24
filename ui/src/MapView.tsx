import { useState, type ReactNode } from "react";
import { Popup } from "react-leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";

const mockData = [
    {
        lat: 48.71291,
        long: 44.52693,
        content: (
            <>
                A pretty CSS3 popup. <br /> Easily customizable.
            </>
        ),
    },
    {
        lat: 48.51291,
        long: 44.52693,
        content: (
            <>
                A pretty CSS3 popup. <br /> Easily customizable.
            </>
        ),
    },
];

export const MapView = () => {
    const [markers, setMarkers] = useState<{ lat: number; lng: number; content: ReactNode }[]>([]);
    return (
        <div>
            <div>
                <button
                    onClick={() => {
                        setMarkers(
                            mockData.map(({ lat, long, content }) => ({
                                lat,
                                lng: long,
                                content,
                            })),
                        );
                    }}
                >
                    Add more markers
                </button>
            </div>
            <MapContainer center={{ lat: 48.71291, lng: 44.52693 }} zoom={13}>
                <TileLayer
                    attribution='&copy; <a href="http://osm.org/copyright%22%3EOpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {/* <Marker position={{ lat: 48.71291, lng: 44.52693 }}>
      <Popup>
        A pretty CSS3 popup. <br /> Easily customizable.
      </Popup>
    </Marker> */}
                {markers.map(({ lat, lng, content }) => (
                    <Marker key={`${lat}-${lng}`} position={{ lat, lng }}>
                        <Popup>{content}</Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
};
