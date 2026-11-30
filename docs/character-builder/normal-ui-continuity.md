# Normal game UI: online rollout and rollback — saved version 29

Save-only. All interactions in this scenario used the ordinary game page `/`, invitation links, readiness/start buttons, tile buttons, end selection, next-hand controls and close/exit dialogs. Neither QA route was opened. No direct browser API requests, injected sessions, database edits to game state, or practice games were used.

## Environment and build cohorts

Three complete production Worker builds were generated from version 28 (`33fe539607d11671e72702ff66c10fb9ad424448`). A reads original revision 1; B retains and activates a synthetic Showman revision 2; C retains revision 2 but selects revision 1 for new tables. C was subsequently rebuilt with the UI correction described below. Artifact digests are saved in `normal-ui-builds.json`.

The builds ran sequentially on `http://127.0.0.1:5189` against one isolated local D1 persistence directory, `/private/tmp/domino-normal-ui-d1-v29`. Only the existing two SQL migrations were applied, locally. Host used the in-app browser and partner used Chrome, giving each a separate normal browser session. Both selected their own characters and retained their own bearer tokens through the application's ordinary storage helpers. No owner email or real user identity was changed.

## Completed through the normal UI

| Scenario | Observed outcome |
| --- | --- |
| A creates room `0DHWVJE` | Host opens a duo table, partner follows the invitation and occupies seat 2 opposite host at seat 0. Partner marks ready; host starts. Both receive seven distinct private tiles. |
| A → B with both clients open | Exact serialized game-state hash, hand hash, seats and session-token hashes remain unchanged before the next move. The still-loaded A partner makes a legal move through B's API. |
| Reload host into B | Same room, seat, hand and board recover. B host and A partner finish the first hand using tile/end buttons. Score becomes 0–5. Host deals hand 2; pins remain revision 1 despite B's newer active revision. |
| Close first table | Host confirms close. UI shows the closed state. Players exit normally. |
| B creates room `1IQLZ0P` | Host opens a new duo table; partner joins via its new invitation, chooses character and marks ready. Host starts. D1 pins Showman at revision 2. |
| Temporarily serve incompatible A | Both normal game UIs retain the board/hand and show the server's reserved-seat update message. Tile controls and host close control are disabled. Complete state hashes, hand hashes, seats and token hashes remain unchanged. |
| Restore compatible rollback C | Both already-loaded B clients automatically resume polling successfully and regain actions without repair or new sessions. Host reloads C and retains the same game. |
| Verify corrected UI against A | Patched C client explicitly shows `MESA EN ACTUALIZACIÓN`, the update/reserved-seat detail, and seven disabled tile controls. It does not label the version problem as an internet reconnection. D1 state stays unchanged. |
| Restore C again | The patched UI automatically returns to `PARTIDA EN CURSO` and restores legal tile controls. Host plays a normal tile. Partner reloads C and retains seat 2 and its private hand. |
| Finish and redeal on C | Both players complete the revision-2 hand through normal tiles/end buttons. Score becomes 4–0. Host deals hand 2. Showman remains pinned at revision 2 although C's active default is revision 1. |
| Close and exit | Host confirms close; partner receives `Mesa cerrada.` and has zero tile controls. Both return to the home screen. Both synthetic rooms end closed. |

One later host reload was used to bring its backgrounded view up to date before its final tile; no state or session was injected. The app deliberately pauses polling while its document is hidden. Automatic recovery from the incompatible server was separately observed before those reloads.

## Defect corrected

The normal UI already blocked incompatible actions and showed the detailed update message, but its prominent status and warning toast still called the condition an internet reconnection.

The client now tracks compatibility blocking separately from ordinary connectivity failure. Its status/toast identify a table update and preserve the reserved-seat message. Successful polling clears that condition. An incompatible action response also blocks further actions immediately rather than waiting for the next poll. Exiting resets the condition. Existing gameplay, legacy character IDs and the actual active revision-1 source catalog are unchanged.

This was verified in the compiled C client against the real incompatible A API and then against compatible C. Full suite: 117 tests passed, zero failures. Type checking and the final application production build passed. No extra mock-only test was added for the text change; the actual UI state, disabled controls and recovery were checked in the browser.

## Evidence and reproducibility

- `normal-ui-d1-checkpoints.json`: sanitized real SQLite snapshots, board/counts/scores, immutable pins, seat identities, hashed tokens and hands. No bearer tokens are included.
- `normal-ui-assertions.json`: passing comparisons for exact state preservation during server changes/rejections, unchanged identities and pins, monotonic room revisions, 28 conserved tiles, database integrity and final closure.
- `normal-ui-clicks.json`: observed tile/end control clicks from both browser clients; setup, initial move, reload and lifecycle controls are described above.
- `normal-ui-validation.txt`: final test/type/build results.
- Screenshots: `/private/tmp/domino-normal-ui-upgrade.png`, `/private/tmp/domino-normal-ui-update-blocked.png`, `/private/tmp/domino-normal-ui-rollback-success.png`.

Use the saved mixed-build preparation script to create independent copies from committed source and build each. Initialize a new isolated D1 locally once. Serve each copy on the identical loopback port and absolute `--persist-to` directory, stopping the previous Worker before starting the next. Use two independent browser storage contexts for host and partner. Create/join/ready/start/play/redeal/close exclusively through `/`. For the incompatible-server check, briefly serve A after B has started a revision-2 room, then restore C.

All owned servers were stopped. Both players used the normal Exit/Return controls, removing the current-session keys. The app's ordinary per-room remembered-seat keys for these closed synthetic rooms remain confined to the isolated loopback origin in the two browsers; no claim is made that those remembered keys were erased. Local runtime data is outside the source archive.

## Exact remaining limits

- No hosting deployment was performed. Hosted D1 replication, edge routing/cache propagation, old lazy-chunk retention and requests in flight during a real rollout remain unverified.
- This normal-UI scenario used duo mode: two human browser sessions plus two bots. Four-human normal-UI rollout and a complete 100-point match/rematch were not repeated here; existing API/game tests cover those game paths separately.
- Revision 2 is synthetic. There is no approved live revision-2 character or incompatible data-schema migration to activate or validate.
- Old binaries without server/writer guards remain unchanged. Real rollback still requires retained historical definitions and compatible storage writers. The release preflight remains an explicit API rather than an enforced hosting gate.
