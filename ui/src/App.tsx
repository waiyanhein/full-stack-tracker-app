import { useEffect, useState } from 'react';
// import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import "./App.css";
import "../node_modules/leaflet/dist/leaflet.css";
import { MapView } from './MapView';

type Location = {
  lat: number;
  lng: number;
  timestamp: number;
};

function App() {
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);

  useEffect(() => {
    let watchId: number | undefined;

    const checkIfLocationAccessIsDenied = async (): Promise<boolean> => {
      const result = await navigator.permissions.query({ name: 'geolocation' });
      return result.state === "denied";
    };

    const startWatchingLocation = async () => {
      if (!navigator.geolocation) {
        alert(`Geolocation not supported`);
        return;
      }

      const isDenied = await checkIfLocationAccessIsDenied();
      if (isDenied) {
        alert('You denied location access. Please enable it in your browser settings to continue.');
        return;
      }

      watchId = navigator.geolocation.watchPosition(
        (position) => {
          console.log('position', position);
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            timestamp: Date.now(),
          };
          setCurrentLocation(loc);
        },
        (error) => {
          console.error('Geolocation error:', error);
          // alert(`Location access denied. Please allow location access.`);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 10000,
          timeout: 10000,
        }
      );
    };

    startWatchingLocation();

    // ✅ Clean up watchPosition when component unmounts
    return () => {
      if (watchId !== undefined) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  return (
    <>
    <div>
      {currentLocation ? JSON.stringify(currentLocation) : 'No location'}
    </div>
    <MapView />
    </>
  );
}

export default App;