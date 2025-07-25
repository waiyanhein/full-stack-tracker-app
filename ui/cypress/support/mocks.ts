type GeoLocationPosition = {
    coords: {
        latitude: number;
        longitude: number;
        accuracy: number;
        altitude: number | null;
        altitudeAccuracy: number | null;
        heading: number | null;
        speed: number | null;
    };
    timestamp: number;
};

export const generateTestGeoLocationPosition = (data: {
    coords: {
        latitude: number;
        longitude: number;
    };
    timestamp: number;
}): GeoLocationPosition => {
    return {
        coords: {
            latitude: data.coords.latitude,
            longitude: data.coords.longitude,
            accuracy: 10,
            altitude: 0,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
        },
        timestamp: data.timestamp,
    };
};

export const mockPeriodicGeoLocationTracking = (
    win: Window,
    intervalInMs: number,
    positions: GeoLocationPosition[],
) => {
    // Mock Permissions API
    cy.stub(win.navigator.permissions, "query").callsFake((params) => {
        if (params.name === "geolocation") {
            return Promise.resolve({ state: "granted" }); // Change to "denied" or "prompt" to test others
        }
        return Promise.resolve({ state: "prompt" });
    });

    // Mock getCurrentPosition
    cy.stub(win.navigator.geolocation, "getCurrentPosition").callsFake((success) => {
        if (!positions.length) {
            // TODO - throw an error
            return;
        }

        success(positions[0]);
    });

    // 👇 Live update mock for watchPosition
    cy.stub(win.navigator.geolocation, "watchPosition").callsFake((success) => {
        const tempPositions = [...positions];
        setInterval(() => {
            let resultPosition: GeoLocationPosition | undefined;
            if (tempPositions.length > 0) {
                resultPosition = tempPositions.shift();
            }

            if (!resultPosition) {
                // no more coords to return, stop the interval.
                return;
            }

            success(resultPosition);
        }, intervalInMs);

        return 1; // mock watch ID
    });

    // Optionally mock clearWatch if needed
    win.navigator.geolocation.clearWatch = (id: number) => {
        console.log(`Cleared watch with ID: ${id}`);
    };
};
