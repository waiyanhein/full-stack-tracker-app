# Highlights

This section outlines a few important notes regarding the implementation and the reasoning behind certain decisions:

- **.env Files**: Some `.env` files such as `.env.production` and `.env.local` have been committed to Git to simplify running the project. In a real-world scenario, these files should **not** be committed, as they may contain sensitive information. Comments in the code further clarify this decision.
- **Incomplete Improvements**: Due to time constraints, some improvements were not completed. For example, tests for edge cases were not written, and optimization work was limited.
- **Configuration Duplication**: Some configuration values, like the application/server port, appear in multiple places. These could be centralized to improve the development experience and streamline deployment.
- **Docker Compose for Production**: The `docker-compose.prod.yaml` file is **not production-ready**, despite the name. Environment variables are hardcoded, and some configurations are not suitable for production use. This file exists solely to simplify running the app when there are issues using Kubernetes.

---

# Running the Project on Kubernetes (Minikube)

Ensure that **Minikube** is installed. It is also listed in the `.tool-versions` file (for use with `asdf`).

> ⚠️ Setting this up involves multiple steps. The process could be further streamlined with more time.

## Step 1 — Start Minikube

In the root folder of the project, run:

```bash
minikube start --driver=docker
```

## Step 2 — Build Docker Images & Load into Minikube

Run the following script, replacing {VERSION_NUMBER} with the desired version (e.g., v1, v2, etc.):

```bash
sh build-images.sh --version={VERSION_NUMBER}
```

## Step 3 — Deploy the API Project

Deploy the API by running:
```bash
sh deploy-api.sh --version={VERSION_NUMBER}
```
⏳ This may take a while as it waits for the database to become ready.
Please do not close the terminal window when it's being deployed.

## Step 4 — Run the Minikube Tunnel

Start the Minikube tunnel:

```bash
npm run k:tunnel
# or
minikube tunnel
```
Leave this terminal open.

## Step 5 — Start the API Project

Open a new terminal window, and from the root directory of the project, run:

```bash
sh start-api.sh
```
Leave this terminal open. The API should now be accessible in the browser. Take note of the URL — you'll need it in the next step.

## Step 6 — Deploy the UI Project

Open another terminal window and execute the following command from the project root folder. Replace the placeholders with the actual image version and API URL:

```bash
sh deploy-ui.sh --version={IMAGE_VERSION} --api-url={API_URL}
```

## Step 7 — Start the UI Project

To open the UI in your browser, run:

```bash
sh start-ui.sh
```