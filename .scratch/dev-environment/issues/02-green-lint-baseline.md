# 02: Green lint baseline

**What to build:** `npm run lint` exits 0. All 14 pre-existing style errors are fixed — line-ending normalization in the production environment config, missing semicolons in three files, and removal of two unused symbols — without touching lint rules or lint config: the code complies rather than the rules loosening. With a green baseline, any future lint failure is immediately attributable to new code, and the full suite stays green.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `npm run lint` exits 0 with zero changes to lint rules or lint config
- [x] Line endings normalized (CRLF → LF) in the production environment config
- [x] Missing semicolons added in the app bootstrap, the route-factory utility, and the logging adapter spec
- [x] The two unused symbols (in the user migration and the user model) removed with no behavior change
- [x] The full test suite is still green after the fixes

## Comments

- Implemented on branch `ticket-02-lint-baseline` (commit a6f707e, "Fix 14 pre-existing lint errors for a green baseline"): 14 lint errors fixed across the 6 documented files, zero changes to lint rules or config.
- Merged to `setup/dev-environment` with `--no-ff` (merge commit `3dbe6f02f0a9c817c42d78f249a8a0611f3a11d8`).
- Post-merge verification in the main checkout: `npm run lint` exits 0.
- Full suite verified green by the implementer: 35 unit + 11 integration (46/46). One intermediate flaky run was attributed to the documented test-DB singleton race and was unreproducible across three subsequent green runs. (Suite not re-run at merge time — MySQL containers were being rebuilt by a parallel ticket.)
