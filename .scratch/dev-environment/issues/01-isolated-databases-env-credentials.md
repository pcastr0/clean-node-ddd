# 01: Isolated dev and test databases with env-indirected credentials

**What to build:** A developer can bring the project's databases up entirely from the repo: two fully isolated MySQL containers under one compose file (dev on the default localhost port, test on an alternate localhost port), provisioned with credentials from a single gitignored env file — no secrets anywhere in tracked files. The application's database config reads those credentials from the environment and fails loudly when they are absent, with dev and test differing only by port; the production path is untouched. The repo documents the env contract in an example file, replaces the stale example database config with one matching reality, pins the verified Node runtime, and retires the old ad-hoc container. After migrations, the full test suite passes against the isolated test container — test runs can no longer touch dev data.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `docker compose up -d` brings up two healthy mysql:8 services bound to localhost only (dev on the default port, test on the alternate), each with a named volume, `unless-stopped` restart policy, and a healthcheck, under a pinned compose project name so resource names don't depend on the checkout directory
- [x] Container credentials are interpolated from a single gitignored env file; no secrets remain in tracked files
- [x] The database config module reads username/password from environment variables and fails with a clear, actionable error when unset; dev and test differ only in port; production path unchanged
- [x] The example env file documents every required variable with comments (replacing the currently empty one)
- [x] The stale example database config is replaced with one matching the real shape (mysql, env-indirected)
- [x] The verified Node runtime is pinned in the repo
- [x] The old ad-hoc MySQL container is removed and replaced by the compose-managed pair
- [x] Migrations run on both databases; `npm run test:all` is green (46 specs) against the isolated test container
- [x] Lockfile format unchanged; `npm ci` remains the install path

## Comments

Implemented on `ticket-01-isolated-dbs` (commit 237af8b), merged to `setup/dev-environment` (merge commit 0b7db267cacbdcdd6e33387ca14d071a9c27bfd2, via --no-ff).

Evidence: both containers healthy and running (clean-node-ddd-mysql-dev on 127.0.0.1:3306, clean-node-ddd-mysql-test on 127.0.0.1:3307); migrations applied on both databases; suite 46/46 green against the isolated test container; isolation proven via a dev marker row that survived a full unit-suite run; no secrets in tracked files; lockfile still v1. Post-merge `npm run lint` exits 0 and `docker compose ps` from the main checkout shows both services Up (healthy) under the pinned project name.

Accepted deviations:

- The test config block retains its pre-existing `logging: false` alongside the port difference, rather than the test environment differing *only* by port.
- `.nvmrc` pins the LTS line `24`, not an exact patch version.
