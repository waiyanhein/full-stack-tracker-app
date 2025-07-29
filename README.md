# Fullstack Tech Test

We are testing your ability to implement a distributed, modern full stack application, as well as general knowledge of domain design and development workflow and delivery. This test is timeboxed and so you may want to make some technical decisions that reduce the time taken to implement the solution you submit. In your solution you should emphasize readability, maintainability and good practices for application development.

To begin the test:

1. Clone this repository and start adding your changes.
2. Commit often, we would rather see a history of trial and error than a single monolithic push.
3. When you're finished open a PR and let us know it is ready for review.
4. Please ensure you include all steps taken to get your solution running so that we can reproduce predictably.

## Prerequisites

### ASDF

To ensure that the project runs the same on your machine as well as ours, we encourage you to use [`asdf`](https://asdf-vm.com/). We will be reviewing your work using `asdf` to execute CLI commands, so please ensure you keep this file updated with CLI tools and versions that you use to ensure we share the experience you intend for us.

### Docker & Kubernetes

This project requires you to use Docker and have a local Kubernetes cluster. We recommend you use [Docker Desktop](https://www.docker.com/products/docker-desktop/), but there are other tools you can use if you wish. We will be using Docker Desktop and Kubernetes that ships with it to review your changes, but if you are going to use other tooling please provide the steps you took to setup including an extensions, plugins or tooling you use.

## Setup

Install the project dependencies with `asdf`:

```bash
asdf plugin add dbmate
asdf plugin add nodejs
asdf plugin add kustomize
asdf install
```

# Assessment

The business wants to build a product that will track a device's location. A device can be any piece of hardware that can report geolocation data and each device needs to be uniquely identifiable by the system. When a device reports a location, that geolocation information should be correlated to the device that has reported the location for each location recorded.

## 1. Data

We need to persist a device's location as part of the tracking service. When a device reports it's geolocation we need to ensure we store that location so that it can be interrogated for operations such as whether a the reported location is within a polygon or its distance from another known location. It is important that the full [GeolocationCoordinates](https://www.w3.org/TR/geolocation/#coordinates_interface) interface is supported in the schema design.

You should use the following command to create your migration file(s) replacing `<NAME>` with the name of your migration

```bash
dbmate -d migrations new <NAME>
```

For more information about writing migrations using `dbmate` you can read more [here](https://github.com/amacneil/dbmate?tab=readme-ov-file#migration-files).

### Task

Write schema migration(s) using SQL in the `migrations/` directory to create the relevant table(s) to persist time series, geospatial data for a device. You should make a decision about how you intend to uniquely identify a device and also make a decision about how best to store each data point in a PostGIS database.

**Requirements**

* Correlate each geolocation record to a device by its unique identifier
* Persisted geolocation data should meet the `GeolocationCoordinates` object specification
* Be able to determine a device's current location
* Be able to determine a device's previous (historic) locations

**What we are looking for**

* Normalised database schema
* To understand your decision process - make and share notes that describe your motivations in each of your choices

**Extra Credit**

* Create functions and/or views that answer the three questions the team would like to answer from the list above.

## 2. API

In order to allow devices to report geolocation data the team want to build an API that will be integrated with a UI and ingest geolocation data.

### Task

Implement in the `api/` directory, using Typescript, a stateless, RESTful, headless API that will expose an ingest endpoint for geolocation data that adheres to the `GeolocationCoordinates` specification and a retrieval endpoint that will return a device's current and previous locations. The retrieval endpoint should only expose locations for a device by leveraging the generated device identifier issued by the API for each device. A device should *not* be able to retrieve locations for devices other than itself. The solution should be unit tested and have coverage for all possible scenarios. You should make a decision about what tooling you want to use for building and testing the API and its functionality and for persisting and retrieving data. You should consider how you want to manage returning locations for a device when the device has reported hundreds, thousands or millions of locations.

**Requirements**

* Expose a RESTful `GeolocationCoordinates` ingestion endpoint
* Expose a RESTful retrieval endpoint to return current and previous `GeolocationCoordinates` for a device
* The ingestion endpoint should meet the `GeolocationCoordinates` object specification
* The retrieval endpoint should return `GeolocationCoordinates` objects
* Generate a unique identifier for an unrecognised device
* Recognise and re-establish an existing 'session' with a device that has previously reported a geolocation
* The device identifier should persist across requests for each unqiue device
* The `GeolocationCoordinates` data should be persisted and retrieved from the database
* The API should validate a request, i.e. headers, path and query parameters and/or request body
* The API should sanitize, serialize and deserialize data
* Write unit tests for all endpoints that provide coverage for all scenarios
* Dockerise the application considering security, image size and other best practices using the Dockerfile in `api/` directory.

**Extra Credit**

* A secure mechanism for generating and binding a device identifier to a device that cannot be spoofed or manipulated
* Write a CI pipeline that executes your unit tests when you make changes on the `main` branch

## 3. UI

The business wants a browser-based, user-interface for a user to navigate to which will retrieve the device's current location and send it to the API you created in the previous task and retrieve previous locations for the device and render them on a map.

### Task

Implement in the `ui/` directory, using Typescript, a UI that renders a map using [OpenStreetMap](https://www.openstreetmap.org). The map should render a marker for each previous location for a device returned by the API and render a marker for the current position. The application should also watch for location updates, send them to the API and update the current location marker when the new position is recorded. You should make a decision about which React-based framework you would like to use and any off-the-shelf components you want to utilise.

**Requirements**

* Create a UI that renders a OpenStreetMap map and plot location markers on the map for current and previous locations
* Request permissions to watch the device's location, submit updates to the API when the location changes and update the current location marker
* Write tests that test all scenarios for the UI mocking the backend API for http requests from the UI
* Dockerise the application considering security, image size and other best practices using the Dockerfile in `ui/` directory.

**Extra Credit**

* Lazy load the list of locations tied to the device that when clicked pans the map to and selects the marker associated with that location
* Write a CI pipeline that executes your unit tests when you make changes on the `main` branch

## 4. Kubernetes

The team want to deploy both applications to a Kubernetes cluster. The services need to be correctly configured to be able to communicate with each other and for the team to access the UI on localhost. The resources will be applied to a local Kubernetes cluster using the following command

```bash
kubectl apply -k kustomize/overlays/local
```
### It looks like the folder named overlays does not exist.
Please use the deploy-api.sh and deploy-ui.sh scripts to deploy the applications.

### Task

Write the Kubernetes resources to run the application Pods and expose the application to external ingress traffic.

**Requirements**

* Utilise [Kustomize](https://kustomize.io/) to create the base and overlay for local
* Write Kubernetes resources in `kustomize` directory.
* Create configmaps and secrets for environment variable injection and/or volume mounts
* Ensure application is exposed outside the cluster

**Extra Credit**

* Expose healthchecks in your applications that can be leveraged in Kubernetes to determine application health
* Ensure the application is highly available
* Do not use any templating tools such as Helm
* Horizontal Pod Autoscaling - ensure the pod can scale based on CPU utilisation of 50%

## Completing the Assessment

When you have completed all the tasks associated with this test please push your changes to GitHub and open a pull request and complete the PR including any other relevant information relating to each task.

## Questions

If you have any questions regarding the test, please do ask them by sending an email to [Chris Shaw - Head of Engineering](mailto:christian.shaw@track24.com) and one of the team will be more than happy to assist you.
