# Clean NodeJS DDD
Trying to implement a REST API inspired by Domain Driven Design + Clean Code Architecture

## Getting Started

This repository ships a complete, reproducible local development environment: two fully isolated MySQL containers (dev and test) defined in [`docker-compose.yml`](docker-compose.yml), credentials read from a single gitignored `.env` file (see [`.env.example`](.env.example)), the Node runtime pinned via [`.nvmrc`](.nvmrc), and a guided setup wizard. Two paths lead to the same verified state — the wizard (recommended) or the manual equivalent below.

### Prerequisites

- **Node.js 24** — the verified major version is pinned in [`.nvmrc`](.nvmrc). With nvm: `nvm install 24 && nvm use 24` (or just `nvm use` if 24.x is already installed).
- **Docker with compose v2** — all commands use `docker compose ...` (the v2 plugin), not the legacy `docker-compose` binary.
- The wizard also uses `curl`, `openssl` and `bash` (present on most dev machines).

### Quick Path: The Setup Wizard

```bash
npm run setup
```

The wizard walks a cold machine to a fully verified environment through ten stages. Each stage explains what it is doing, waits for your confirmation before it acts, verifies its outcome, and prints troubleshooting hints if it fails.

1. **Preflight checks** — runs from the repository root, verifies Node matches the [`.nvmrc`](.nvmrc) pin, that the Docker daemon and compose v2 are reachable, that `curl`/`openssl` are available, and that ports 3306 (dev DB), 3307 (test DB) and 3000 (web) are free.
2. **Install dependencies** — `npm ci --no-audit --no-fund` (skipped when `node_modules` already exists; verifies `package-lock.json` is left untouched).
3. **Create the environment file (`.env`)** — generates fresh random credentials with `openssl` into `.env` (gitignored, written at mode 0600). If `.env` already exists, it asks whether to keep the current credentials or regenerate them — regenerating erases the database volumes, because MySQL binds credentials at first start.
4. **Start the database containers** — `docker compose up -d`, then waits for both healthchecks (first MySQL boot can take a couple of minutes).
5. **Run database migrations** — `sequelize db:migrate` against both the dev and the test database (skipped when the schema is already in place).
6. **Gate 1/5 — dependencies install clean** — the lockfile installs reproducibly and stays untouched.
7. **Gate 2/5 — lint passes** — `npm run lint` is green.
8. **Gate 3/5 — full test suite passes** — `npm run test:all` (unit + integration, sequentially).
9. **Gate 4/5 — dev server serves Swagger UI over HTTP** — starts `npm run dev` in the background and requires HTTP 200 from http://localhost:3000/api/docs, then stops the verification server again.
10. **Gate 5/5 — REPL console works** — drops you into `npm run console` with a probe expression to evaluate.

The wizard is **resumable**: stop at any time with Ctrl-C and re-run `npm run setup` — completed steps are detected via state checks (existing `node_modules`, `.env` keys, container health, migrated schema) and skipped, so a failed step never restarts everything.

Two flags exist for smoke testing and automation: `npm run setup -- --auto` runs fully non-interactively (every confirmation pause is skipped) and verifies every gate programmatically; adding `--regenerate` answers the existing-`.env` question with "regenerate" so that branch can be exercised. `--regenerate` is only valid together with `--auto` — on its own the wizard refuses it with a usage note (an interactive run asks the credential question itself; for non-interactive rotation use `npm run setup -- --auto --regenerate`).

### Manual Path

Every wizard step has a plain-command equivalent. Run these from the repository root:

```bash
# 1. Install dependencies exactly as the lockfile pins them.
#    NEVER run `npm install` — it rewrites the v1 lockfile to v3.
npm ci --no-audit --no-fund

# 2. Create the environment file and fill in real values
#    (generate random ones, e.g.: openssl rand -hex 24)
cp .env.example .env

# 3. Start both database containers and wait for their healthchecks
#    (requires .env — see "Environment Variables" below; first MySQL
#    boot can take a couple of minutes)
docker compose up -d --wait

# 4. Run migrations on both databases
#    (.sequelizerc points sequelize at config/database.js;
#     migrations live in src/infra/database/migrations)
NODE_ENV=development npm run sequelize db:migrate
NODE_ENV=test npm run sequelize db:migrate
```

Then verify the result with the five gates.

### The Five Verification Gates

| # | Gate | Plain command |
|---|------|---------------|
| 1 | Dependencies install clean | `npm ci --no-audit --no-fund` completes without modifying `package-lock.json` (the wizard checks this with `--dry-run`) |
| 2 | Lint passes | `npm run lint` |
| 3 | Full test suite passes | `npm run test:all` |
| 4 | Dev server serves Swagger UI | `npm run dev`, then open http://localhost:3000/api/docs |
| 5 | REPL console works | `npm run console` |

## Environment Variables

A single `.env` file in the repository root is the source of truth. It is gitignored — never commit real values. [`.env.example`](.env.example) documents every required key.

| Variable | Purpose | Consumed by |
|----------|---------|-------------|
| `DB_USERNAME` | MySQL application user, created in both containers | The application ([`config/database.js`](config/database.js), dev and test) **and** [`docker-compose.yml`](docker-compose.yml) (`MYSQL_USER` in both services) |
| `DB_PASSWORD` | Password for that application user | The application ([`config/database.js`](config/database.js), dev and test) **and** [`docker-compose.yml`](docker-compose.yml) (`MYSQL_PASSWORD` in both services) |
| `DB_ROOT_PASSWORD` | MySQL root password, used only inside the containers | [`docker-compose.yml`](docker-compose.yml) only (`MYSQL_ROOT_PASSWORD` in both services) — the application never connects as root |

All three values are interpolated by compose into the `MYSQL_*` variables that provision both containers. The application connects with only `DB_USERNAME`/`DB_PASSWORD`; the host (`127.0.0.1`), ports (3306 dev / 3307 test) and database name (`clean_node_ddd`) are structural config in [`config/database.js`](config/database.js), not environment variables. Production is unchanged and different: with `NODE_ENV=production`, [`config/database.js`](config/database.js) serves `process.env.DATABASE_URL` instead — and loads dotenv only outside production, so the production path reads the pure environment (the production migration command passes `--url` explicitly).

**Expect loud failures when `.env` is missing — that is by design.** [`docker-compose.yml`](docker-compose.yml) uses mandatory variable interpolation (`${DB_USERNAME:?...}`), so *every* `docker compose` command (`up`, `down`, `ps`, `config`, ...) reads `.env` and exits before doing anything if it is absent, with the actionable message `DB_USERNAME is not set. Copy .env.example to .env in the repository root and fill in real values.` Run the wizard (it creates `.env` in stage 3) or copy `.env.example` first — the error's instruction is the fix. The application fails loudly too: [`config/database.js`](config/database.js) throws when `DB_USERNAME`/`DB_PASSWORD` are unset in development/test, so the dev server or console crashes at boot with the same guidance.

## Database Containers

[`docker-compose.yml`](docker-compose.yml) defines two fully isolated `mysql:8` services in one compose project (name pinned to `clean-node-ddd`, so container, volume and network names are identical regardless of which directory or git worktree compose runs from):

| Service | Container | Address | Volume |
|---------|-----------|---------|--------|
| `mysql-dev` (dev database) | `clean-node-ddd-mysql-dev` | `127.0.0.1:3306` | `mysql-dev-data` |
| `mysql-test` (test database) | `clean-node-ddd-mysql-test` | `127.0.0.1:3307` | `mysql-test-data` |

- Both containers create the same database (`clean_node_ddd`) — isolation comes from the container, not the name.
- Ports are bound to `127.0.0.1` only: the databases are not exposed on the network.
- `restart: unless-stopped` — the containers keep running and come back automatically after reboots; there is no per-session startup ritual.
- Both services have healthchecks that log in with the container's own application credentials and run a real query (`SELECT 1` on `clean_node_ddd`), so `healthy` means connectable with the credentials the app uses — not just that the MySQL server process is up. `docker compose up -d --wait` (or the wizard) waits for them to report healthy.
- Data lives in the named volumes `mysql-dev-data` and `mysql-test-data`. It survives container recreation and `docker compose down`.

**Resetting:** `docker compose down -v` removes the containers *and* both volumes — all data in both databases is destroyed. Re-run `npm run setup` (or the manual path) to rebuild from scratch. Because MySQL binds credentials at first start, changed `.env` credentials only take effect after `docker compose down -v` and a fresh start (the wizard warns about exactly this when regenerating credentials).

## Running the Tests

**Both suites — unit and integration — require the test database** (the `mysql-test` container on `127.0.0.1:3307`) to be running and migrated. A global root hook ([`test/setup.js`](test/setup.js), loaded by both mocharcs) truncates the test database's application tables (via the app's Sequelize instance, with cascade) before each spec, in both suite types.

```bash
npm run test:unit        # unit suite
npm run test:integration # integration suite
npm run test:all         # unit then integration, sequentially
npm test                 # alias for test:all
```

- Run suites **sequentially** (`npm run test:all` does this for you). Never run two suites concurrently — both truncate the same single test database and would race each other.
- Tests never touch dev data: the suites run with `NODE_ENV=test`, which resolves to port 3307 — a separate container from the dev database on 3306.

## Exploring the Application

- `npm run dev` — start the dev server (nodemon, `NODE_ENV=development`); it listens on port 3000.
  - API base: http://localhost:3000/api
  - Swagger UI: http://localhost:3000/api/docs
- `npm run console` — an interactive REPL with the application's DI container exposed as `container`. Try:
  ```js
  container.resolve('database').authenticate().then(() => 'database: OK')
  ```
  It should answer `database: OK` (it connects to the dev database). Type `.exit` to leave.
- `npm start` runs the PM2 cluster in production mode — it is not the development path.

## Expected Warnings (Harmless)

These are pre-documented noise, not failures:

- **`npm ci` notices a v1-era lockfile** and reports it is "upgraded in memory" — the `package-lock.json` file on disk stays untouched. (This is why `npm install` must never be run here: it would rewrite the lockfile to v3.)
- **"install scripts not covered by allowScripts"** warnings for `core-js`, `event-loop-stats` and `nodemon` — their postinstall scripts are blocked.
- **Deprecation warnings for old transitive packages** (`core-js@2`, `eslint@7`, `factory-girl`, `superagent`, ...) — the lockfile is deliberately kept in its current format.
- **During test runs:** the `factory-girl` DEP0128 `'main'` field deprecation, and `event-loop-stats not found, ignoring event loop metrics`.

# TO DO
- [ ] GitHub Documentation
- [x] Swagger Documentation
- [ ] MongoDB Support
- [ ] Passport Auth
- [ ] Docker
- [ ] CI/CD pipeline
- [ ] Deploy to AWS/Heroku
