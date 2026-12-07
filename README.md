# CareFlow Hospital Management

CareFlow is a full-stack academic project demonstrating a DevOps delivery cycle. Staff can sign in, manage patients and doctors, schedule appointments, update bills, search records, and view operational totals. All example records are fictional.

## Run locally

Requires Node.js 22.13 or newer. The backend uses built-in Node HTTP and SQLite modules. The frontend uses React 19 and Astryx Neutral, built with Vite. Astryx Core, CLI and Neutral are aligned at version 0.7.19.

```sh
npm ci
npm run check
npm test
npm run seed
npm start
```

Open http://localhost:3100 and sign in with username `admin` and password `demo1234`. Run `npm run smoke` in another terminal to verify the live application. `npm start` builds the frontend automatically. `npm test` also builds it before running API tests.

For frontend development, run `npm run dev` for the backend and `npm run dev:ui` in a second terminal. Open http://localhost:5173 for hot reload. Vite proxies API and health requests to port 3100. Run `npm run build` to regenerate production assets in `dist/`.

Run `npm run astryx -- doctor --built frontend` to check components, theme wiring and package alignment. The app imports the generated `src/astryx-themes.js` once. Astryx provides navigation, tables, inputs, dialogs, banners and locally bundled Figtree fonts.

The seed command inserts fictional patients, doctors, appointments and bills only when all record tables are empty. Repeating it preserves existing records. SQLite data is created in `data/hospital.db`.

For custom settings, copy `.env.example` to `.env`, edit the values, run `npm run build`, then start with `node --env-file=.env server.js`. To seed the same custom database, run `node --env-file=.env scripts/seed.js`. To smoke-test custom credentials, run `node --env-file=.env scripts/smoke.js`. Plain `npm start` reads environment variables supplied by your shell.

Use the application URL above. The backend serves the frontend and API together. An IDE Live Preview server serves static files and cannot execute the API.

## Project structure

```text
CareFlow-Professional-Backend/
|-- frontend/                React screens, API client and entry point
|-- dist/                    Built frontend, generated and ignored by Git
|-- src/
|   |-- astryx-themes.js      Generated Neutral theme imports
|   |-- config/              Environment configuration
|   |-- routes/              API URL dispatch
|   |-- middleware/          Bearer authentication
|   |-- controllers/         HTTP methods and response handling
|   |-- services/            Validation, business operations, sessions
|   |-- repositories/        Prepared SQL queries
|   |-- database/            SQLite connection and schema bootstrap
|   |-- utils/               JSON parsing, HTTP responses and errors
|   `-- app.js               HTTP server, static assets, health and metrics
|-- scripts/                 Syntax checks, safe seeding and smoke test
|-- test/                    API, security and operations regression tests
|-- monitoring/              Prometheus rules and Grafana provisioning
|-- .github/workflows/ci.yml  GitHub Actions CI
|-- Dockerfile               Frontend build stage and application runtime
|-- compose.yaml             Application and optional monitoring stack
|-- Jenkinsfile              CI and deployment pipeline
|-- docs/DEMO.md              External evaluation walkthrough and viva answers
|-- server.js                Process startup and graceful shutdown
`-- data/                    Local database, excluded from source control
```

The frontend and backend have separate source directories and share one deployable container. Requests flow through route, authentication, controller, service, repository and database layers.

## Container deployment

Install and start Docker Desktop or Docker Engine with Compose v2. From the project root run the following commands.

```sh
docker compose -p careflow up -d --build --wait
docker compose -p careflow exec -T hospital npm run seed
docker compose -p careflow exec -T hospital npm run smoke
docker compose -p careflow ps
docker compose -p careflow logs --tail=20 hospital
```

Open http://localhost:3100. Stop a native CareFlow process using the same host port before starting containers. `HOST_PORT` in `.env` changes the public container port. The application listens on port 3000 inside Docker.

Compose reads `.env` automatically. The application uses `ADMIN_USER` and `ADMIN_PASSWORD` from that file. If you leave `.env` absent, the academic demo credentials apply. The image runs as the unprivileged `node` user. Docker checks `/health`, waits for readiness, restarts failed processes, and mounts the database on a named volume. The Node process handles termination signals and finishes active requests.

`docker compose -p careflow down` removes containers while retaining named volumes. Starting again restores records. `down -v` deletes the volumes and their data.

## Monitoring and logs

```sh
docker compose -p careflow --profile monitoring up -d --build --wait
```

| Surface | Address | Purpose |
| --- | --- | --- |
| Application | http://localhost:3100 | Hospital workflows |
| Health | http://localhost:3100/health | Database connectivity, release version and uptime |
| Metrics | http://localhost:3100/metrics | Prometheus exposition |
| Prometheus | http://localhost:9090 | Targets, metric queries and alert states |
| Grafana | http://localhost:3001/d/careflow-overview | Provisioned CareFlow Operations dashboard |

Grafana initially uses `admin` / `admin`, or the `GRAFANA_PASSWORD` in `.env`. It may prompt for a password change on first sign-in. Monitoring data and Grafana settings persist in named volumes.

The dashboard shows availability, uptime, request rate, server errors, mean response duration and resident memory. Prometheus scrapes the application every 15 seconds. Navigate in the application to generate traffic. Wait for two scrapes before expecting rate charts to populate. Requests from monitoring and health checks also contribute to the counters.

Prometheus evaluates application-down and server-error alerts. Alert states are visible in the Prometheus UI. External notification delivery would require an Alertmanager integration. JSON request logs include method, path, response status, timestamp and duration. Set `REQUEST_LOGGING=true` for native execution. Containers enable logging by default.

## Continuous integration and deployment

GitHub Actions runs installation, syntax checks, tests, a Docker Compose build, container readiness and a live smoke test on pushes and pull requests. It prints diagnostics and stops its stack after the run.

Jenkins runs checkout, installation, validation, tests, image build, deployment and smoke testing. Each build tags its image as `careflow:build-N` and reports the version from `/health`. Configure a Pipeline job from SCM with script path `Jenkinsfile`. The Jenkins agent needs Linux or WSL, Node.js 22.13+, npm, Git, Docker Compose and Docker daemon access. Deployment occurs on that agent's Docker host. Use a dedicated demo agent with port 3100 available. Jenkins and GitHub Actions are independent ways to demonstrate the pipeline.

Create a repository and push the project to activate hosted CI. See the exact commands, Jenkins setup, persistence demonstration and rollback procedure in [the evaluation guide](docs/DEMO.md).

## API

All `/api` record and statistics routes require `Authorization: Bearer <token>`.

| Method | Path | Behavior |
| --- | --- | --- |
| POST | `/api/login` | JSON username and password, returns token |
| POST | `/api/logout` | Revokes the current session |
| GET | `/api/stats` | Counts for the four modules |
| GET, POST | `/api/{patients,doctors,appointments,bills}` | List or create records |
| GET, PUT, DELETE | `/api/{module}/:id` | Read, replace or delete a record |
| GET | `/health` | Public application and database health |
| GET | `/metrics` | Public Prometheus metrics |

Required fields are `name, age, phone, condition` for patients, `name, specialization, phone` for doctors, `patient, doctor, date, status` for appointments, and `patient, amount, status` for bills. Dates use `YYYY-MM-DD`. Appointment statuses are `Scheduled`, `Completed`, `Cancelled`. Bill statuses are `Pending`, `Paid`. Unknown fields are rejected. The frontend sends the same contracts.

## Verification and scope

Local syntax checks, API and security tests, monitoring regression tests, safe reseeding and the live authenticated smoke test have been exercised. GitHub Actions successfully exercised the Docker image build, container readiness and authenticated smoke test. Jenkins and the Prometheus/Grafana runtime remain unverified in this environment. The Astryx login, overview, appointment form and desktop and mobile record layouts were checked in Edge. The build passes with a bundle-size advisory. Astryx doctor passes with a Windows CLI-discovery warning; use the explicit npm run astryx script.

This single-admin academic system stores hashed, expiring session tokens in SQLite. Login failures are throttled per socket IP in memory. Prepared statements protect SQL values, and HTTP responses include security headers. Sessions persist across restarts. Appointments and bills retain names as text references. Scheduling conflicts, relational integrity between modules, roles, clinical audit trails and clinical privacy controls are outside the implemented scope. Use fictional records for the evaluation. `NODE_ENV=production` rejects the default demo password. SQLite support in Node 22 is experimental.
