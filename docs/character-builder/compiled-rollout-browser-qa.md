# Three compiled builds: browser rollout and rollback QA — version 27

Saved only. No deployment, real owner identity change, active source catalog change, or production storage mutation.

## Artifacts and procedure

Three complete production builds were compiled independently from saved version 26, commit `4c942f7725e46a14919ed14c9ad957149f78e806`. Each build includes the actual game plus a temporary client QA route importing the real revision reader and writer protocol. Distinct page chunks and artifact-tree digests are recorded in `mixed-build-artifacts.json`.

| Build | Retained character history | Active Showman | Writer |
| --- | --- | --- | --- |
| A-original | original revision 1 | 1 | 1 |
| B-activated | original + synthetic revision 2 | 2 | 2 |
| C-rollback | original + synthetic revision 2 | 1 | 2 |

Each was served by the production Worker through local Wrangler, sequentially on the same `http://127.0.0.1:5173` origin. Earlier browser tabs remained open and running their already-loaded compiled code during server replacement. A and B coexisted; then A, B and C coexisted. This was not HMR, a development server, or two registries passed to the same running bundle.

QA used only keys `ddb-qa-mixed-pins-v27`, `ddb-qa-mixed-edits-v27`, and `ddb-studio-writer-v1:isolated-mixed-build-v27`. The QA page used the production shared lock name for that synthetic owner. All three keys were removed through the QA controls afterward. No actual owner email was needed.

## Observed browser results

1. A pinned Showman revision 1 and saved with floor 1.
2. B read A's revision-1 table successfully, then pinned revision 2 and saved with floor 2.
3. Still-loaded A received a storage-event compatibility warning, rejected reading revision 2, and rejected saving. Inspecting retained storage showed B's edit and floor 2 unchanged.
4. After switching the server to C, its new tab read the retained revision-2 table and saved successfully with floor 2. The still-loaded B tab continued reading revision 2.
5. C pinned its active revision 1. Both B and A could read revision 1. A still could not write because storage floor 2 was retained, and C's stored edit remained unchanged.
6. Navigating the old A tab afresh loaded C (confirmed by its visible compiled label, active references and writer version). Saving then succeeded at floor 2. This confirms recovery by navigation on this loopback server; it does not prove every browser's hard-refresh/cache behavior.
7. The normal compiled game home rendered correctly under C. A practice game dealt seven tiles; playing double six placed it on the board, reduced the hand to six, awarded aura and advanced the turn. This practice game is local to the browser, not a persisted online room.
8. Synthetic QA data was removed. Owned preview servers were stopped.

Screenshots during the run: `/private/tmp/domino-mixed-old-build-blocked.png` and `/private/tmp/domino-mixed-rollback.png`.

## Reproduction support saved in source

Run `node scripts/prepare-mixed-build-qa.mjs /absolute/new/temporary/directory` with installed dependencies. It creates independent source copies from committed HEAD, applies only the documented synthetic candidate/rollback changes, writes provenance, and refuses an existing destination. Build each copy with the normal build command. Start A on a chosen loopback port; keep its tab open while stopping A and starting B on the same port, then C. Use the QA page `/mixed-build-qa` and the steps above. The fixture is stored as text under `tests/fixtures`; it is not a route in the saved application and is never automatically built into the real Site.

The full existing test suite, type check and final production build were also rerun. No application logic defect was observed in this scenario; this save adds reproducible QA support and evidence rather than claiming a new runtime fix.

## Exact remaining limits

- These are real compiled builds with synthetic revision 2 and writer version 2. There is no approved live revision-2 character or incompatible new storage format to validate. The application source remains revision 1 / writer 1.
- Shared browser storage, table-pin response fixtures and protocol checks were exercised. A persistent online D1 room was not carried between the local Workers; full online room continuity across mixed servers remains unverified.
- Hosting edge caches, routing propagation, asset retention for unloaded old chunks, and in-flight API requests during a real deployment were not tested. Publishing is explicitly excluded. Already-loaded client code was tested; arbitrary lazy navigation in an old build after its assets disappear was not.
- Clients from before the shared locking/writer protocol remain uncooperative. They must be closed or reloaded before an incompatible change.
- The version-26 release preflight remains an explicit API. It is not a hosting gate and cannot discover stale connected clients. Its caller must supply accurate manifests/client cohorts before release.
