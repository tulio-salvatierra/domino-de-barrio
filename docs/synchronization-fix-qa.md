# Synchronization recovery and replay boundaries

## Findings

Version 33 waited five seconds between requests on completed hands. Room reads and actions had no deadline, including while reading the JSON body, so a stalled response could hold the polling loop or action controls indefinitely. An earlier read's failure could also overwrite the connection status after a newer action. Finally, a new deal was appended behind the slower client's obsolete hand replay. A full-hand backlog can take more than a minute to finish at the intended observation pace.

These are reproduced code paths and plausible contributors to the prior live delays. The original production network/browser delay itself was not isolated to one cause.

## Changes

Waiting players and completed hands refresh one second after each response; lobby refresh is three seconds. Own-turn refresh remains four seconds. Hidden and closed tables still do not make recurring requests; visibility and network restoration trigger a refresh. The polling effect stays mounted across ordinary phase changes.

Reads have an eight-second deadline and actions ten seconds, covering both response headers and body. Superseded reads are cancelled and cannot change game or connection state. A timed-out action is followed by a fresh read to reconcile any server commit; the action is never automatically repeated.

A complete new deal cancels obsolete presentation frames and the current presentation timer. Moves within the current hand still receive their full 2600 ms play / 1800 ms pass beats; the new deal gets its 1600 ms beat. The server records independent score/aura baselines at deal time so late observers start the new hand with the correct totals. This optional JSON field is compatible with older stored games and needs no schema migration. Rematches start scores and aura at zero even if the observer missed match end.

## Validation

147 automated tests, full TypeScript checking and whitespace/diff review passed. Regression coverage includes indefinitely stalled headers/body, cancellation, single-send mutation reconciliation, stale reads, missed match end, obsolete replay interruption and immutable hand-start totals.

Two independent local browsers (IAB host and Chrome partner) used a local-only response-delay proxy and disposable room `0G1CR8V`. Controlled local database fixtures supplied hand-end and match-end states. Normal UI controls performed deals, rematch and six human moves.

- The proxy held one successful next-hand response for 12 seconds. Partner observed the new deal in 390 ms; host reconciled in 10,166 ms, before the delayed response arrived. A read-only database check confirmed hand 2 and exactly one deal event: no repeated mutation.
- Both players made two ordinary moves afterward; all six checked post-click frames added only that player's tile, kept prior transforms and disabled play controls during observation.
- An engine-generated 25-tile / 29-event hand created a long legitimate replay backlog. While both browsers were only a few tiles into that replay, the fixture advanced to the next legal deal. Both adopted hand 5 and its correct totals/opening without draining the old backlog.
- A partner-started rematch reset both browsers to hand 1, 0–0 and zero aura/seven tiles per seat in their first observed deal frames. Each player then played another move successfully.
- No browser runtime errors recorded. The QA room was closed and local servers stopped.

Browser evidence, assertions and screenshots are in the workspace's `sync-fix-qa` folder. These are local controlled regression checks, not a new full 100-point match or verification of a deployed fix. Production remains version 33 until publication is explicitly authorized.
