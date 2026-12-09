# 03: Guided, resumable setup wizard

**What to build:** `npm run setup` launches a committed, interactive wizard that takes a developer from a cold machine to a fully verified environment: preflight checks (Node version against the repo pin, Docker daemon running, required ports free) with actionable failure messages; a guided dependency install that documents the expected benign warnings; env file creation with freshly generated random credentials (rotating away the historically committed password), offering keep-or-regenerate when a file already exists; container startup that waits for healthchecks; migrations on both databases; then the five verification gates in order — clean install, lint green, full suite green, dev server serving Swagger UI over HTTP, REPL console functional — each with a troubleshooting panel on failure. Re-runs skip completed steps via state checks. The wizard is proven by a full smoke pass on a reset machine state, then reset again so a human's first run is a genuine first-install simulation.

**Blocked by:** 01 (isolated databases with env-indirected credentials), 02 (green lint baseline)

**Status:** resolved

- [x] `npm run setup` launches the wizard from a fresh checkout
- [x] Preflight verifies Node version vs the repo pin, Docker daemon, and port availability, with actionable failure messages
- [x] The dependency install step documents the expected warnings (old-lockfile fix-up, blocked postinstall scripts, factory-girl deprecation)
- [x] Env file creation generates random credentials and offers keep-or-regenerate when a file exists
- [x] Container startup waits for healthchecks before proceeding; migrations run on both databases
- [x] All five gates run in order, each with a troubleshooting panel on failure
- [x] The wizard is resumable: a re-run skips steps already completed, detected by state checks rather than flow position
- [x] A full smoke pass on a reset machine state proves the entire path end-to-end, then the machine is reset for a first-install simulation
- [x] Human acceptance: a human completes a full guided run with all gates green

## Comments

- Implemented on branch `ticket-03-setup-wizard` (commit ef88f1c, "Add guided, resumable setup wizard (npm run setup)"): `scripts/setup.sh` (new, executable, ten stages, built from the wizard-skill template) plus the package.json `setup` script entry — the only two paths in the diff.
- Merged to `setup/dev-environment` with `--no-ff` (merge commit `0ebd298507ec315dbadf8d27332d52950b55cd91`).
- Post-merge verification in the main checkout: `npm run lint` exits 0; `bash -n scripts/setup.sh` parses cleanly. The test suite, the wizard, and all compose commands were deliberately not run at merge time — the machine is intentionally cold.
- Smoke evidence from the implementer: three full end-to-end wizard runs — (1) cold install, (2) resume with completed stages skipped via state checks, (3) `--auto --regenerate` credential rotation. All five gates green in each run (clean install, lint green, full suite green, dev server serving Swagger UI over HTTP, REPL console functional). Troubleshooting panels fired genuinely during the runs, not staged. REPL probe verified to require output-grepping since the console exits 0 even on DB errors.
- Machine end state: deliberately cold for a first-install simulation — no project containers, volumes, or network; no `.env` anywhere; ports 3306/3307/3000 free.
- The final checkbox ("Human acceptance") is intentionally unticked: it is pending the user's interactive `npm run setup` run. Since the only remaining step requires the human, the status is `ready-for-human`, not `resolved`.
- Human acceptance completed 2026-12-04: the user ran `npm run setup` interactively from the main checkout — all five gates green in a genuine first-install run from the cold machine. Final checkbox ticked; status flipped to `resolved`. PR #2 marked ready for review.
