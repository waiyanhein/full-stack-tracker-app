import "cypress-wait-until";
import registerDeviceResDto from "../fixtures/registerDeviceResDto.json";
import emptyDeviceLocationsResDto from "../fixtures/emptyDeviceLocationsResDto.json";
import deviceLocationsResDto from "../fixtures/deviceLocationsResDto.json";
import { generateTestGeoLocationPosition, mockPeriodicGeoLocationTracking } from "../support/mocks";

/**
 * @todo
 * - add more tests especially to cover unhappy paths and more edge cases such as:
 * - location permission is denied
 * - if device is already registered, it should not register again.
 * - if the device is not registered, it should register (this is already covered implicitly at least)
 * - etc.
 */
describe("Location Tracker", () => {
    it(`should refresh the auth session if the current auth session is expired`, () => {
        const fakeFreshAuthToken = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkZha2UgVXNlciIsImlhdCI6MTY4MDAwMDAwMCwiZXhwIjoxNzAwMDAwMDAwfQ.dummy_signature_for_testing_only`;
        cy.intercept("POST", "**/device-location", {
            statusCode: 200,
            body: {
                error: false,
            },
        }).as(`ingestDeviceLocation`);
        cy.intercept(
            "GET",
            "**/device-location?latitude=40.7128&longitude=-74.006&limit=50&radiusInKm=20",
            {
                statusCode: 200,
                body: emptyDeviceLocationsResDto,
            },
        ).as(`fetchDevicePreviousLocations`);
        const fakeValidateSessionResponse = {
            refreshRequired: true,
            error: "Session is invalid.",
        };
        cy.intercept("GET", "**/device/validate-session", {
            statusCode: 200,
            headers: {
                authorization: `Bearer ${registerDeviceResDto.authToken}`,
            },
            body: fakeValidateSessionResponse,
        }).as(`validateSession`);
        cy.intercept(
            {
                method: "POST",
                url: "**/device/refresh-session",
                headers: {
                    authorization: `Bearer ${registerDeviceResDto.authToken}`,
                },
            },
            {
                statusCode: 200,
                body: {
                    authToken: fakeFreshAuthToken,
                },
            },
        ).as("refreshSession");
        const mockPositions = [
            generateTestGeoLocationPosition({
                coords: {
                    latitude: 40.7128,
                    longitude: -74.006,
                },
                timestamp: new Date("2025-01-01T12:00:00Z").getTime(),
            }),
        ];

        cy.visit("/", {
            onBeforeLoad(win) {
                win.localStorage.setItem(`cypress_auth_token`, registerDeviceResDto.authToken);
                mockPeriodicGeoLocationTracking(win, 3000, mockPositions);
            },
        });

        cy.get(`[cy-data-id="map-container"] .leaflet-container`, { timeout: 10000 }).should(
            "be.visible",
        );
        cy.wait("@validateSession").then((interception) => {
            expect(interception?.response?.body).to.deep.equal(fakeValidateSessionResponse);
        });
        cy.wait("@refreshSession").then((interception) => {
            expect(interception?.response?.body).to.deep.equal({
                authToken: fakeFreshAuthToken,
            });
        });
        cy.window().then((win) => {
            // assert that the auth token is updated in the local storage.
            expect(win.localStorage.getItem(`cypress_auth_token`)).to.deep.equal(
                fakeFreshAuthToken,
            );
        });
    });

    it("should render current location marker in the map once the device's current location is detected", () => {
        cy.intercept("POST", "**/device-location", {
            statusCode: 200,
            body: {
                error: false,
            },
        }).as(`ingestDeviceLocation`);
        cy.intercept("POST", "**/device", {
            statusCode: 200,
            body: {
                authToken: registerDeviceResDto.authToken,
            },
        }).as(`registerDevice`);
        cy.intercept(
            "GET",
            "**/device-location?latitude=40.7128&longitude=-74.006&limit=50&radiusInKm=20",
            {
                statusCode: 200,
                body: emptyDeviceLocationsResDto,
            },
        ).as(`fetchDevicePreviousLocations`);
        const mockPositions = [
            generateTestGeoLocationPosition({
                coords: {
                    latitude: 40.7128,
                    longitude: -74.006,
                },
                timestamp: new Date("2025-01-01T12:00:00Z").getTime(),
            }),
        ];

        cy.visit("/", {
            onBeforeLoad(win) {
                mockPeriodicGeoLocationTracking(win, 3000, mockPositions);
            },
        });

        cy.get(`[cy-data-id="map-container"] .leaflet-container`, { timeout: 10000 });
        cy.get(`.leaflet-marker-icon.client-current-location-marker`).should("be.visible", {
            timeout: 10000,
        });
        // ensure that when the first marker is clicked, the popup opens up and the content within it is the content for the first/ current location
        cy.get(`.leaflet-marker-icon.client-current-location-marker`).click({
            force: true,
        });

        cy.get('[data-cy-id="current-location-marker-popup"]', { timeout: 10000 })
            .should("be.visible")
            .within(() => {
                cy.contains("You are here!");
                cy.contains("📍 40.7128,-74.006"); // location
                cy.contains("⏰ 1 January 2025 at 12:00:00 pm"); // timestamp
            });
    });

    /**
     * @notes
     * - this also covers the scenario where new tracked locations are added one-by-one (instead of being added in bulk)
     */
    it(`should render the markers for previous locations fetched from the server and continue adding new location markers as the device moves`, () => {
        cy.intercept("POST", "**/device-location", {
            statusCode: 200,
            body: {
                error: false,
            },
        }).as(`ingestDeviceLocation`);
        cy.intercept("POST", "**/device", {
            statusCode: 200,
            body: {
                authToken: registerDeviceResDto.authToken,
            },
        }).as(`registerDevice`);
        cy.intercept(
            "GET",
            "**/device-location?latitude=40.7131&longitude=-74.0057&limit=50&radiusInKm=20",
            {
                statusCode: 200,
                body: deviceLocationsResDto,
            },
        ).as(`fetchDevicePreviousLocations`);
        const mockPositions = [
            generateTestGeoLocationPosition({
                coords: {
                    latitude: 40.7131,
                    longitude: -74.0057,
                },
                timestamp: new Date("2025-01-01T12:12:10Z").getTime(),
            }),
            generateTestGeoLocationPosition({
                coords: {
                    latitude: 40.7132,
                    longitude: -74.0056,
                },
                timestamp: new Date("2025-01-01T12:25:10Z").getTime(),
            }),
            generateTestGeoLocationPosition({
                coords: {
                    latitude: 40.7133,
                    longitude: -74.0055,
                },
                timestamp: new Date("2025-01-01T12:55:10Z").getTime(),
            }),
        ];

        cy.visit("/", {
            onBeforeLoad(win) {
                mockPeriodicGeoLocationTracking(win, 4000, mockPositions);
            },
        });

        cy.get(`[cy-data-id="map-container"] .leaflet-container`, { timeout: 10000 });
        cy.get(`.leaflet-marker-icon`).should("be.visible", { timeout: 10000 });
        // assert that the previous locations fetched from the server are rendered on the map.
        // initially 4 markers. 3 locations from the serveer and 1 for the initial current location (client).
        cy.get(`.leaflet-marker-icon`).should("have.length", 4);
        // ensure that the initial current location is the one added last.
        cy.get(".leaflet-marker-icon.client-current-location-marker").click({ force: true }); // first marker
        // initial current location marker popup.
        cy.get('[data-cy-id="current-location-marker-popup"]', { timeout: 10000 })
            .should("be.visible")
            .within(() => {
                cy.contains("You are here!");
                cy.contains("📍 40.7131,-74.0057"); // location
                cy.contains("⏰ 1 January 2025 at 12:12:10 pm"); // timestamp
            });
        cy.get(".leaflet-popup-close-button").click({ force: true });

        // wait for the next marker to appear (5th marker).
        cy.get(".leaflet-marker-icon").eq(4, { timeout: 10000 });
        // This ensures that the trakced locations are added one-by-one.
        cy.get(`.leaflet-marker-icon`).should("have.length", 5);
        cy.get(".leaflet-marker-icon.client-current-location-marker").click({ force: true });
        cy.get('[data-cy-id="current-location-marker-popup"]', { timeout: 10000 })
            .should("be.visible")
            .within(() => {
                cy.contains("You are here!");
                cy.contains("📍 40.7132,-74.0056"); // location
                cy.contains("⏰ 1 January 2025 at 12:25:10 pm"); // timestamp
            });
        cy.get(".leaflet-popup-close-button").click({ force: true });

        // wait for the next marker to appear (5th marker).
        cy.get(".leaflet-marker-icon").eq(5, { timeout: 10000 });
        // This ensures that the trakced locations are added one-by-one.
        cy.get(`.leaflet-marker-icon`).should("have.length", 6);
        cy.get(".leaflet-marker-icon.client-current-location-marker").click({ force: true });
        cy.get('[data-cy-id="current-location-marker-popup"]', { timeout: 10000 })
            .should("be.visible")
            .within(() => {
                cy.contains("You are here!");
                cy.contains("📍 40.7133,-74.0055"); // location
                cy.contains("⏰ 1 January 2025 at 12:55:10 pm"); // timestamp
            });
        cy.get(".leaflet-popup-close-button").click({ force: true });

        const expectedServerMarkerContents = [
            {
                location: `📍 ${deviceLocationsResDto.features[0].geometry.coordinates[1]},${deviceLocationsResDto.features[0].geometry.coordinates[0]}`,
                timestamp: `⏰ 1 January 2025 at 11:30:00 am`,
            },
            {
                location: `📍 ${deviceLocationsResDto.features[1].geometry.coordinates[1]},${deviceLocationsResDto.features[1].geometry.coordinates[0]}`,
                timestamp: `⏰ 1 January 2025 at 11:57:00 am`,
            },
            {
                location: `📍 ${deviceLocationsResDto.features[2].geometry.coordinates[1]},${deviceLocationsResDto.features[2].geometry.coordinates[0]}`,
                timestamp: `⏰ 1 January 2025 at 12:01:00 pm`,
            },
        ];
        // ensure that the markers for the locations fetched from the server has content content in the popop
        [0, 1, 2].forEach((index) => {
            cy.get(`.leaflet-marker-icon.server-location-marker-${index}`).click({ force: true });
            cy.get(`[data-cy-id="server-location-marker-popup-${index}"]`, { timeout: 10000 })
                .should("be.visible")
                .within(() => {
                    cy.contains("You were here!");
                    cy.contains(expectedServerMarkerContents[index].location);
                    cy.contains(expectedServerMarkerContents[index].timestamp);
                });
        });
    });

    it(`should save each new tracked location on the server`, () => {
        cy.intercept("POST", "**/device-location", {
            statusCode: 200,
            body: {
                error: false,
            },
        }).as(`ingestDeviceLocation`);
        cy.intercept("POST", "**/device", {
            statusCode: 200,
            body: {
                authToken: registerDeviceResDto.authToken,
            },
        }).as(`registerDevice`);
        cy.intercept(
            "GET",
            "**/device-location?latitude=40.7131&longitude=-74.0057&limit=50&radiusInKm=20",
            {
                statusCode: 200,
                body: emptyDeviceLocationsResDto,
            },
        ).as(`fetchDevicePreviousLocations`);
        const mockPositions = [
            generateTestGeoLocationPosition({
                coords: {
                    latitude: 40.7131,
                    longitude: -74.0057,
                },
                timestamp: new Date("2025-01-01T12:12:10Z").getTime(),
            }),
            generateTestGeoLocationPosition({
                coords: {
                    latitude: 40.7132,
                    longitude: -74.0056,
                },
                timestamp: new Date("2025-01-01T12:25:10Z").getTime(),
            }),
            generateTestGeoLocationPosition({
                coords: {
                    latitude: 40.7133,
                    longitude: -74.0055,
                },
                timestamp: new Date("2025-01-01T12:55:10Z").getTime(),
            }),
        ];

        cy.visit("/", {
            onBeforeLoad(win) {
                mockPeriodicGeoLocationTracking(win, 4000, mockPositions);
            },
        });

        // wait for the first call
        cy.wait("@ingestDeviceLocation").then((interception) => {
            expect(interception.request.body).to.deep.equal({
                locations: [mockPositions[0]],
            });
        });
        cy.get(`[cy-data-id="map-container"] .leaflet-container`, { timeout: 10000 });
        cy.get(`.leaflet-marker-icon`).should("be.visible", { timeout: 10000 });
        cy.get(`.leaflet-marker-icon`).should("have.length", 1);
        // wait for the second call
        cy.wait("@ingestDeviceLocation").then((interception) => {
            expect(interception.request.body).to.deep.equal({
                locations: [mockPositions[1]],
            });
        });
        cy.get(".leaflet-marker-icon").eq(1, { timeout: 10000 });
        cy.get(`.leaflet-marker-icon`).should("have.length", 2);
        // wait for the third call
        cy.wait("@ingestDeviceLocation").then((interception) => {
            expect(interception.request.body).to.deep.equal({
                locations: [mockPositions[2]],
            });
        });
        cy.get(".leaflet-marker-icon").eq(2, { timeout: 10000 });
        cy.get(`.leaflet-marker-icon`).should("have.length", 3);
    });
});
