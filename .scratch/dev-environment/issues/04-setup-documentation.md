# 04: Comprehensive setup documentation

**What to build:** A developer on a cold machine reaches a verified environment by following the README alone — no tribal knowledge, no agent memory. The README documents: prerequisites (the pinned Node runtime and Docker), the wizard path (`npm run setup`), a manual path replicating every wizard step with plain commands for those who want to understand each moving part, the env-var contract (every variable, its purpose, where it's consumed), a compose reference (what services exist, where their data lives, how to reset), how to run the test suites (noting that both unit and integration suites require the test database), and where to find Swagger UI and the REPL console. The existing TODO list is preserved.

**Blocked by:** 03 (guided, resumable setup wizard)

**Status:** resolved

- [x] Prerequisites section (pinned Node version, Docker)
- [x] The wizard path is documented
- [x] A manual path with equivalent commands is documented
- [x] The env-var contract is documented (names, purpose, consumers)
- [x] Compose reference: services, volumes, reset instructions
- [x] Test instructions note that both suites require the test database, with the commands to run them
- [x] Swagger UI location and REPL console command are documented
- [x] The existing TODO list is preserved

## Comments

- Implemented on branch `ticket-04-setup-documentation`, commit c6237c2 ("Document comprehensive setup: wizard, manual path, env contract, compose reference").
- Merged to `setup/dev-environment` as merge commit fef3546750f0f64fa323fe6ece865b52a8f606e3 (`--no-ff`); post-merge `npm run lint` exits 0.
- The diff is a pure insertion into README.md (136 insertions, 0 deletions, no other paths touched); the existing title, description, and TODO list are byte-identical and in their original positions.
- Accuracy-verification method: every documented command, port, URL, variable, and behavioral claim was traced to the actual artifact in the tree before writing (wizard script, compose file, `.env.example`, DB config, mocharcs, router, console, cluster bootstrap). Only read-only environment checks were performed; the machine's deliberate cold state (no `.env`, no containers) was preserved.
- Process note: the auto-created worktree had forked at the master merge-base (d89c5c9) rather than the integration tip; the implementer correctly created its working branch directly off `setup/dev-environment` instead, bringing in all prior tickets — the base-confirmation step working as designed.
