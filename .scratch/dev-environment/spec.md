# Dev Environment Setup

Status: ready-for-agent

## Problem Statement

A developer arriving at this repo cannot set up a working environment from the repo itself. The README contains no setup instructions; the database exists only as an undocumented, ad-hoc container on one machine (its recipe lives in agent memory, invisible to humans); real database credentials are hardcoded in a git-tracked config file; the lint baseline is red (14 pre-existing style errors) so new failures are invisible; nothing pins the verified Node version; and a single shared database serves both development and tests — a global test hook truncates it before every spec, in both suite types — so any test run wipes dev data.

## Solution

A reproducible, documented, wizard-driven development environment: two fully isolated MySQL containers (dev and test) defined in the repo, credentials read from a single gitignored env file (with freshly rotated values, since the historical password sits in git history), a green lint baseline, the verified Node runtime pinned, and a committed guided setup wizard that walks a developer from cold machine to all five verification gates green — backed by a README that documents both the wizard path and the manual equivalent.

## User Stories

1. As a new developer, I want a single guided command that sets up the entire environment, so that I can start contributing without reverse-engineering the setup.
2. As a new developer, I want the README to state the prerequisites, so that I know what to install before starting.
3. As a new developer, I want each setup step explained as it runs, so that I learn what the environment consists of.
4. As a new developer, I want troubleshooting guidance when a step fails, so that environment errors don't block me.
5. As a new developer, I want an example env file listing every required variable, so that I know exactly what to configure.
6. As a new developer, I want the example database config to match reality, so that I'm not misled by stale boilerplate.
7. As a developer, I want test runs to hit an isolated test container, so that running tests never destroys dev data.
8. As a developer, I want dev and test databases in separate containers, so that no test can touch dev state at any layer.
9. As a developer, I want my dev database always available, so that I don't perform startup rituals each session.
10. As a developer, I want the databases to restart automatically after reboots, so that the environment survives machine restarts.
11. As a developer, I want database data on named volumes, so that data survival is predictable and resettable.
12. As a developer, I want databases bound to localhost only, so that they are not exposed on the network.
13. As a developer, I want lint green at baseline, so that any new lint failure is immediately visible as mine.
14. As a developer, I want the verified Node version pinned in the repo, so that I can reproduce the working runtime.
15. As a developer, I want dependency installs reproducible from the lockfile, so that my tree matches what was verified.
16. As a developer, I want container provisioning defined in the repo, so that a lost container is a one-command recovery.
17. As a developer, I want Swagger UI reachable after setup, so that I can explore the API immediately.
18. As a developer, I want the REPL console working after setup, so that I can interact with the running application.
19. As a developer, I want the setup to be resumable, so that a failed step doesn't restart everything.
20. As a maintainer, I want no secrets in tracked files, so that publishing the repo leaks nothing.
21. As a maintainer, I want credentials rotated on setup, so that the historically committed password is worthless.
22. As a maintainer, I want setup codified in the repo, so that onboarding doesn't depend on tribal knowledge or an agent's memory.
23. As an agent, I want the environment spec in the issue tracker, so that a fresh session can execute the setup without re-deriving decisions.
24. As an agent, I want expected benign warnings documented, so that I don't misdiagnose npm/Docker noise as failure.
25. As a reviewer, I want the setup work on its own branch, so that it can be reviewed and merged independently.

## Implementation Decisions

- Two fully isolated MySQL containers under one compose file: dev on the default localhost port, test on an alternate localhost port. Both databases carry the same name; isolation is the container, not the name.
- Named volumes, healthchecks, `unless-stopped` restart policy, localhost-only port bindings for both services.
- Credential indirection: the database config module reads username and password from environment variables and fails loudly when unset. Host, ports, and database names remain structural config. Production keeps its existing URL-based path.
- A single gitignored env file is the source of truth; the compose file interpolates the same variables to provision container credentials. An example env file documents the keys.
- The old ad-hoc container (and its anonymous volume) is removed and replaced by the compose-managed pair; its rows are forfeited test residue. The historically committed password is treated as compromised — new containers get freshly generated credentials. Git history is not scrubbed; the repo is treated as potentially publishable.
- Install discipline: `npm ci` with audit/fund disabled; the lockfile stays in its current v1 format (modernization to v3 is deliberately out of scope). npm warns about the old lockfile format and about blocked postinstall scripts on this machine — benign, and documented in the wizard and README.
- Lint baseline: all 14 pre-existing style errors are fixed — line-ending normalization, missing semicolons, removal of two unused symbols. No lint rule changes: the code complies rather than the rules loosening.
- The verified Node runtime (the 24.x LTS line) is pinned via the repo's version file; the engines floor is left untouched.
- The stale example database config (postgres boilerplate) is replaced with one matching the real mysql shape.
- The setup wizard is a committed, interactive, resumable shell script wrapped as an npm script. Step sequence: preflight (Node version vs pin, Docker running, ports free) → dependency install → env file creation (random credentials; keep-or-regenerate prompt when one exists) → container health wait → migrations on both databases → the five gates (install clean, lint green, full suite green, dev server serving Swagger UI over HTTP, REPL console functional) → summary. Each step explains itself, waits for confirmation, verifies its outcome, and shows troubleshooting on failure; re-runs skip completed steps via state checks.
- Verification protocol: the artifact set is proven by a full smoke pass on a clean machine state (containers up, migrations run, all gates green), then the machine is reset (compose down with volumes) so the human's wizard run is a genuine first-install simulation.
- All work lands on a dedicated branch cut from the current ai-workflow branch.

## Testing Decisions

- A good test here verifies external behavior only: exit codes, HTTP responses, health status — never implementation internals.
- No new test code. The existing Mocha suites are the primary seam: both load the real config module and connect through the DI container to the real (now isolated) test database, so every config/env/topology change is exercised end-to-end — if credential resolution fails, all 46 specs fail loudly with its error.
- The integration suite is the highest existing code seam (it boots the real HTTP app in-process); the wizard adds the missing listen-and-serve dimension by checking Swagger UI over HTTP on the booted dev server.
- The wizard script itself is verified by execution: the smoke pass on a clean state, then the human's real guided run.
- Prior art: the existing unit/integration Mocha suites and their global root hook; container healthchecks.

## Out of Scope

- Test-suite reorganization (relocating DB-dependent specs, making the nominal unit/integration split real). Deliberately deferred; it needs its own design pass before it could be agent-ready.
- Lockfile modernization from v1 to v3.
- CI pipeline, deployment configuration (Heroku/PM2 production path), auth features, MongoDB support (existing README TODOs).
- Git history scrubbing of the historical password.
- Domain glossary or ADR creation (no domain terms crystallized in this work; the container decision fails the hard-to-reverse ADR bar — the compose file and README carry the rationale instead).
- Changing the engines floor.

## Further Notes

- Sequence: codify artifacts → smoke-verify on clean state → reset machine → human runs the wizard for real.
- The REPL gate is inherently interactive (human-driven); the wizard guides it with a sample expression.
- The unit suite currently requires the test database (a global root hook truncates it before every spec, in both suite types). Accepted as-is for this effort; recorded above as deferred future work.
- Machine facts established during planning: full suite green on Node 24 (35 unit + 11 integration specs); `npm ci` viable against the v1 lockfile (dry-run clean, and it adds two packages the current tree is missing); the alternate test port is free; a single env file is loaded (per-env env files are vestigial in the ignore list — nothing loads them).
