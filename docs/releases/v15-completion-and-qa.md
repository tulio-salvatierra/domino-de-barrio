# Unfinished-work completion pass — 2026-10-22

Baseline: Site version 14, source 2f7df5bdbba4bd5e571e906a8d39b709b8137ad8. Save only; production remains unchanged.

## Implemented

- Both-end legal moves, orientation, pass enforcement, shared bot choices, server validation, two explicit UI move buttons, both endpoint labels, and side-correct slam target.
- Consecutive online bot turns execute server-side in the same optimistic-revision transaction after actions. No host browser timer is needed. The room poll also drains legacy bot turns.
- On an authenticated poll from another seated player, an absent human's turn advances after 60 seconds since both the last room mutation and that player's last heartbeat. Credentials and human status are retained for recovery. No player is permanently replaced by a bot.
- Lobby host transfers to an authenticated connected player after 60 seconds of absence. Any seated human can start the next hand/rematch. Compare-and-swap protects duplicate and racing actions.
- Durable same-browser seat recovery with fallback to old sessionStorage credentials. Tokens stay out of share links and room views. Clearing browser data or changing computers still needs the original credential; nickname alone cannot reclaim a private hand.
- Owner-only Research Review loads the actual adapted package: 13 original research documents, four character proposals, 61 dialogue candidates. It accepts the adapted ZIP, nested handoff ZIP, or normalized JSON, validates structure and identity, rejects unsafe paths/unknown files/duplicates/overlarge expansion/CRC failures, renders references as inert text, and defaults all adoption controls off.
- Selected supported fields create a validated separate draft. Existing dialogue order, legacy IDs, portrait and voice settings stay intact. Unsupported event proposals stay in research review. Published catalog is unchanged.
- Local sprite grid generation, per-frame geometry/duration editing and deletion, trigger selection, looping/playback, reduced-motion handling, and persistent draft artwork/animation assignment using prepared crop output.
- Portable JSON packages carry draft, validated image bytes, crop/canvas metadata and sprite assignment. Reimport validates integrity and ownership, creates a fresh draft identity, and rolls back newly inserted artwork/assignment on failed draft save. Existing conflicting crop metadata fails closed.
- Release-candidate export requires owner-supplied license and approval notes. This prepares a review artifact; it does not mutate the runtime catalog or publish a Site. Actual character publication is pending release verification and an approved candidate.
- Original synthesized 84 BPM lo-fi salsa montuno, bass, clave and percussion. Opt-in play/pause, independent volume, global sound mute, cleanup on unmount. No third-party music recording is bundled.

## Verification evidence

Automated results are recorded in `validation-results.txt`. Tests exercise real room API logic against an in-memory SQLite/D1 adapter, including duplicate requests, stale revisions, independent tables, reconnect credentials, non-host continuation, absence takeover, scoring, hidden hands, 200 complete matches, research selection/rollback, ZIP integrity and sprite constraints.

The supplied `domino-de-barrio-character-handoff-v2.zip` was also read by the actual ZIP importer and returned four validated proposals.

## Explicit remaining acceptance blockers

Cloud browser navigation to the supported local preview was rejected by browser security policy. No alternate browser route was attempted. Therefore these remain **unverified**, not passed:

- Real multiple-tab/closed-tab/reopen multiplayer interaction and visual timing.
- Actual IndexedDB persistence, image import/crop/export and portable-package roundtrip in browser.
- Sprite visual appearance, touch/keyboard ergonomics and reduced-motion playback.
- Listening QA for music/speech balance and actual mobile audio unlock.

No public production deployment was changed. Actual character publication and release sign-off remain pending; exporting a candidate is not publication. If all browsers are closed, no polling occurs; bot progression resumes on the next authenticated request. These changes remove dependence on the host browser, not the need for some request to wake a room.
