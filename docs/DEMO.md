# External evaluation walkthrough

## Explain the project

“CareFlow manages hospital patients, doctors, appointments and billing. The React frontend uses Astryx Neutral components and calls a Node.js REST API. Vite builds the frontend, and Docker packages the built assets with the backend. The backend validates requests and stores records in SQLite. The DevOps workflow checks the code, tests it, builds a versioned Docker image, deploys it through Jenkins, checks the running application, and monitors it with Prometheus and Grafana.”

```mermaid
flowchart LR
  Developer --> Git
  Git --> CI[Syntax and API tests]
  CI --> Image[Versioned Docker image]
  Image --> Compose[Compose deployment]
  Compose --> Smoke[Authenticated smoke test]
  Browser --> App[Frontend and Node API]
  App --> DB[(SQLite volume)]
  Compose --> App
  App --> Metrics[Prometheus metrics]
  Metrics --> Grafana[Grafana dashboard]
```

## Prepare before the evaluation

1. Install Node.js 22.13+ and run `npm ci`, `npm run check`, `npm test`.
2. Run `npm run seed`, then `npm start`. Open http://localhost:3100 and sign in as `admin` / `demo1234` when using default settings.
3. Run `npm run smoke` from another terminal. Show the success output.
4. Stop native CareFlow with Ctrl+C before the Docker demonstration.
5. Install and start Docker Desktop with Linux containers. Run `docker compose -p careflow --profile monitoring up -d --build --wait`. Download images before going to the evaluation room.
6. Run `docker compose -p careflow exec -T hospital npm run seed`. The container has a separate database volume from the native installation.
7. Open the application, Prometheus and Grafana once. Sign in to Grafana, complete any initial password prompt and open the CareFlow Operations dashboard.
8. Set up GitHub and Jenkins ahead of time if you will demonstrate the full delivery pipeline. Keep a screenshot of a successful pipeline run as supporting evidence.

## Demonstrate the application and architecture

Sign in, open Patients and add a fictional patient. Register a doctor. Create an appointment using those names. Mark the appointment completed, create a bill, then mark it paid. Show searching and filtering. Return to Overview and show updated counts and revenue.

Open `frontend/api.js` and `frontend/App.jsx` to show frontend API calls. Follow a request through `src/routes/api.js`, `controllers/records.js`, `services/records.js`, `services/validation.js`, `repositories/records.js` and `database/index.js`. Show the prepared SQL queries and JSON validation.

## Demonstrate DevOps concepts

| Concept | Evidence to show |
| --- | --- |
| Version control | Git history and a small committed change |
| Continuous integration | GitHub Actions or Jenkins validation and test stages |
| Continuous delivery | Successful image build and deployment smoke test |
| Containerization | Dockerfile, unprivileged user and running container |
| Configuration as code | Compose services, Jenkinsfile and monitoring YAML |
| Environment configuration | `.env.example` and ignored `.env` |
| Persistent storage | Records survive application container recreation |
| Observability | JSON logs, metrics, dashboard and alert rules |
| Release identification | Image tag and version returned by `/health` |
| Recovery | Redeploy a previously built image |

## Create Git history and enable GitHub CI

Create an empty repository in your GitHub account, then replace `YOUR_REPOSITORY_URL` below with its URL. Review the files before committing.

```sh
git init
git add .
git commit -m "Build CareFlow application and DevOps pipeline"
git branch -M main
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

Open the repository's Actions tab and inspect CareFlow CI. For a change demonstration, edit the app subtitle, run the checks, commit and push. Show that a failed test stops a pipeline before deployment by describing the stage order or using a disposable branch.

## Configure Jenkins

Use a Linux or WSL Jenkins agent with Git, Node.js, npm and Docker Compose installed. Jenkins needs permission to access that Docker daemon.

1. Install Jenkins Pipeline and Git plugins.
2. Create a Pipeline job using “Pipeline script from SCM”. Select Git and enter your repository URL and credentials if required.
3. Set the branch to `*/main` and script path to `Jenkinsfile`.
4. Run “Build Now”. Open each stage's output.
5. For automatic triggering, configure a GitHub webhook when Jenkins is reachable, or use “Poll SCM” with `H/2 * * * *` for a local demo.

Keep the Compose project name `careflow` for repeated builds so they share the database volume. Jenkins executes deployment on its agent's Docker host. If the agent is remote, open that host through an appropriate local tunnel. All demo service ports bind to loopback by default.

## Show persistence, logs and monitoring

```sh
docker compose -p careflow ps
docker compose -p careflow exec -T hospital npm run smoke
docker compose -p careflow logs --tail=20 hospital
docker compose -p careflow up -d --force-recreate --wait hospital
```

Sign in again if necessary and verify your records still exist. The named volume retains SQLite independently of container replacement.

Open http://localhost:9090/targets to show the `hospital` target as UP. Query `hospital_requests_total`, `rate(hospital_requests_total[1m])` and `hospital_uptime_seconds`. Open http://localhost:3001/d/careflow-overview to show the provisioned dashboard. Wait for two scrapes before checking rates.

For an outage demonstration, stop only the application with `docker compose -p careflow stop hospital`. Leave Prometheus running. After at least 45 to 60 seconds, show the target DOWN and the `CareFlowDown` alert firing. Recover with `docker compose -p careflow start hospital` and wait for the next scrapes. This demonstrates detection and recovery. Notification delivery requires Alertmanager, while this project displays alert states in Prometheus.

## Demonstrate release tags and rollback

After two successful Jenkins builds, inspect `docker image ls careflow`. Suppose `build-1` is the earlier verified release. On PowerShell use the following commands from the project root.

```powershell
$env:APP_VERSION = 'build-1'
docker compose -p careflow up -d --no-build --wait hospital
docker compose -p careflow exec -T hospital npm run smoke
Remove-Item Env:APP_VERSION
```

On Linux or WSL use `APP_VERSION=build-1 docker compose -p careflow up -d --no-build --wait hospital`, then the same container smoke command. The earlier image must already exist on that Docker host. Check `/health` for the earlier version. Application rollback reuses the existing data volume. Future schema changes would require a separate database migration and backup strategy.

## Viva questions

- **What is CI?** Each pushed change automatically runs validation and tests so integration problems are found early.
- **What is CD here?** Jenkins builds and deploys a tested image, waits for health, then verifies authenticated application behavior.
- **Image versus container?** The image packages the application and runtime. A container is a running instance of that image.
- **Why Compose?** It declares the app, monitoring services, network connections and volumes in a repeatable file.
- **Why a volume?** Container files are disposable. The named volume retains the database across replacement.
- **Why both health and smoke checks?** Health verifies application and database responsiveness. The smoke test also exercises login, record reads, statistics and logout.
- **Prometheus versus Grafana?** Prometheus scrapes time-series metrics and evaluates rules. Grafana displays those metrics through dashboards.
- **Why versioned image tags?** They identify what was deployed and allow selecting a previously tested release.
- **Where are secrets stored?** Local environment variables or an ignored `.env` file configure this demo. A larger deployment can inject them from a dedicated secret store.
- **What happens when tests fail?** Jenkins stops before the image build and deployment stages. The running release continues serving.
- **What happens if a deployment fails?** The pipeline reports failure and prints container logs. The supplied rollback command selects a previous image manually.
- **How does GitOps relate?** Configuration is versioned here. A GitOps controller that continuously reconciles the deployment is a separate component.

## Troubleshooting

If the browser shows a directory listing, raw source or API 404s, open the Node application URL on port 3100. Start it with `npm start`. An editor's Live Preview serves static files.

If port 3100 is occupied, set `PORT` for native execution or `HOST_PORT` for Docker. Match the native smoke target using `BASE_URL` when necessary.

If `node:sqlite` is unavailable, install Node.js 22.13 or newer. If Docker is unrecognized, install Docker Desktop, reopen the terminal and start Docker. If Jenkins cannot use Docker, check the agent's daemon permissions and installation.

If the dashboard is empty, inspect Prometheus Targets, confirm the monitoring profile is running, navigate through the application and allow at least two scrape intervals. If login fails, check `ADMIN_USER` and `ADMIN_PASSWORD` in the environment used to start the service.
