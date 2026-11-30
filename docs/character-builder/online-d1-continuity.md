# Online D1 continuity across compiled builds — saved version 28

Save-only. No deployment or production database changes. Actual local D1, real production Worker API routes, real browser requests, synthetic sessions and synthetic revision-2 character.

## Setup

Three independent full builds based on version 27 were generated with the QA helper. A has original history; B retains and activates a synthetic Showman revision 2; C retains that history but selects revision 1 for new tables. All used the same local database identity and the same absolute persistence directory `/private/tmp/domino-d1-state-v28`. The two existing SQL migrations were applied only to that isolated local database.

Each Worker was stopped before the next one started on the same loopback origin. Browser tabs containing the earlier compiled clients stayed open. Requests were made by the temporary browser QA route using the actual `/api/rooms` and `/api/rooms/:code` handlers, not mocked responses. Each room had one synthetic human host and three bots. Real bearer tokens were retained only in an isolated QA browser key and local runtime state; none are recorded in these documents.

## Observed results

| Room | Created by | Upgrade / rollback result |
| --- | --- | --- |
| `02AZ783` | A, revision-1 characters | B read the exact same board/counts/seat at room revision 2, completed hand 1 and dealt hand 2 at room revision 6. Character pins stayed revision 1. C subsequently read the same room unchanged. |
| `1E6KNQO` | B, Showman revision 2 | C read the exact same state at room revision 2, completed hand 1, and dealt hand 2 at room revision 8. Showman stayed pinned at revision 2. The still-loaded B client also read it through server C. |
| `1710CZG` | C, after rollback | New table selected revision 1, while the B-created table retained revision 2. |

The old A client rejected the new room's revision 2 before adopting it. Under C, stale action revision -1 returned HTTP 409 and an invalid bearer token returned HTTP 401.

Sanitized SQLite checkpoints in `online-d1-checkpoints.json` include row revisions, boards, hand counts, character pins and SHA-256 of the complete serialized state. The before/after rollback-read hashes matched exactly for both existing rooms. Every integrity check returned `ok`; every foreign-key check was empty.

## Defect fixed

The server previously could return a room with character pins unknown to that build before the browser rejected it. Some non-gameplay actions did not resolve character revisions at all. A new regression test first failed with HTTP 200 instead of the required 409.

The saved source now validates persisted character pins on authenticated reads and before POST room mutations. An incompatible server returns HTTP 409 with `CHARACTER_REVISION_INCOMPATIBLE` before heartbeat, automatic progression, join or action writes. Unauthorized requests retain HTTP 401. Legacy unpinned rooms remain supported. The client recognizes this response code and displays the reserved-seat/update message instead of treating it as an ordinary stale-action retry.

Regression coverage checks reads, close, ready and rejoin, with byte-equivalent room rows and unchanged presence rows after rejection. The full suite passed: 117 tests, zero failures. Types and production build also passed.

The final revision-1 build with the fix was served against the same D1 containing the revision-2 room. Its real API rejected that room with HTTP 409 and the final Spanish update message. All persisted room-state hashes and row revisions stayed unchanged. Restoring compatible server C recovered the same session without any data repair: the B client read room revision 8 and successfully played to revision 9, still pinned at Showman revision 2.

## Reproduction and cleanup

`node scripts/prepare-mixed-build-qa.mjs /absolute/new/temporary/directory` now includes the temporary `/online-build-qa` fixture in each generated copy. Build each separately. Apply the existing SQL migrations locally once, then start each Worker with the identical absolute `--persist-to` directory. In A use Create and start room. In B load that room, finish its hand, deal the next, then create a new room. In C load both rooms, finish/redeal B's room, run request guards and create a rollback-era room. Keep earlier tabs open throughout. Never use `--remote` for this QA.

The helper archives committed HEAD. Commit intended runtime fixes before generating new copies if those fixes should be present in every cohort. Fixtures are saved as text and are not routes in the real application. The final application build contains no temporary QA routes.

The isolated browser-session key `ddb-online-d1-qa-v28` was removed through the fixture. All owned servers were stopped. The synthetic D1 runtime remains only in its separate temporary directory; no real user identity was used or changed.

## Exact remaining limits

- This validates local D1 persistence and API behavior across sequential production Workers. It does not validate hosted D1 replication, network partitions, real deployment routing/cache propagation, or requests in flight during edge replacement. No hosting action was performed.
- The online requests came from real compiled QA clients using actual API handlers; the full normal game UI was not used for this continuity scenario. Earlier normal-game practice QA remains separate evidence.
- The synthetic candidate changes character content and writer marker only. No approved live character revision 2 or incompatible D1/storage schema migration exists to validate or activate.
- Old binaries without the new server guard remain unchanged. A real rollback must retain historical definitions and use a compatible patched build; reverting to an arbitrary older snapshot remains unsafe.
- The release-manifest preflight is still an explicit source API, not an enforced hosting gate or a census of connected clients.
