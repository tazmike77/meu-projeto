# Repository Guidelines

## Project Structure & Module Organization
Aquario_controller is split into service directories and data volumes. `backend/src` holds the Express controllers, routes, and services that talk to Shelly devices; keep reusable logic inside `services/` and isolate HTTP concerns inside `controllers/`. The React UI lives in `frontend/src` with `components/` for dashboards, `hooks/` for WebSocket/theme helpers, and `services/` for API clients. Reference material sits in `docs/`, while Docker data folders (`grafana_data/`, `influxdb_data/`, etc.) are mounted volumes that should never contain application code.

## Build, Test, and Development Commands
Use Docker Compose at the repository root for the full stack: `docker-compose up -d` to boot all services, `docker-compose logs -f <service>` for targeted logs, and `docker-compose down` for cleanup. For backend work run `cd backend && npm install && npm run dev` (nodemon) or `npm start` for the production build; `npm test` currently fails intentionally, so add tests before enabling it. Frontend developers should run `cd frontend && npm install && npm run dev` for Vite’s dev server, `npm run build` to generate `dist/`, and `npm run preview` to smoke-test the bundled output.

## Coding Style & Naming Conventions
Backend files use CommonJS modules, two-space indentation, and single quotes (`server.js` is the reference). Keep services and controllers named after the resource they target (e.g., `devices.controller.js`), prefer camelCase for functions/variables, and document complex flows with short JSDoc comments. React components live in PascalCase files (`PowerConsumption.jsx`), hooks start with `use`, and shared utilities go under `frontend/src/services`. Keep imports ordered (core → third-party → local) and align object literals to emphasize key metrics (power, temperature, relay state).

## Testing Guidelines
Although automated tests are absent, every feature should ship with a plan to activate `npm test` (Jest/SuperTest for the API, Vitest/React Testing Library for UI). Add backend integration tests under a future `backend/tests/` folder that hit the REST endpoints via the in-memory server, and snapshot UI states under `frontend/src/__tests__/`. Until those suites exist, provide manual verification steps (e.g., `curl http://localhost:3001/api/devices` plus screenshots of the relevant dashboard cards) inside the PR description.

## Commit & Pull Request Guidelines
The distributed workspace lacks `.git`, so follow a Conventional Commits style to keep upstream history readable: `feat(frontend): add relay scheduler` or `fix(backend): clamp mqtt reconnects`. Each pull request should include a concise summary, linked issues (if any), output from the commands you ran, and before/after screenshots for UI work. Update README-style docs whenever behavior or ports change, and note any required migrations for persisted Docker volumes.

## Security & Configuration Tips
Never commit secrets; copy `.env.example` under each service and fill credentials locally. Change default InfluxDB, Grafana, and Mosquitto passwords in `docker-compose.yml`, and restrict `NETWORK_PREFIX` / `CORS_ORIGIN` to production values. When exposing the stack, terminate TLS in front of the backend, enable Mosquitto authentication, and audit `frontend/src/services/api.js` so it reads the backend base URL from environment variables instead of hardcoded literals.
