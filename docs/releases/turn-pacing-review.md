# Counterclockwise turns and readable move presentation

Date: October 30, 2026. Based on saved Site version 31, commit `b8e4f839875126ebbf59402730f83d8b65fb7712`. Save only; no deployment, remote database change, or character activation.

## Authoritative rules

Turns always run **counterclockwise / antihorario**. From seat 0 at the bottom: **you (0) → right (3) → opposite partner (2) → left (1) → you (0)**. Each player sees the same rotation relative to their own seat. Selecting either legal open end never changes the next seat.

1. Four players receive seven tiles each. The holder of double six opens the first hand.
2. A human with a visible, connected table can inspect the board and think without a turn countdown.
3. Choose a legal tile; if it fits both ends, choose the end. Only that player's turn and current room revision can be accepted by the server.
4. Display that tile, its owner's hand-count change, phrase, reaction and effect together. Keep the next controls locked for the observation beat.
5. Move counterclockwise. A player with no legal tile passes automatically; show that pass before proceeding. Four consecutive passes resolve tranca under the existing team-pip rules.
6. Reveal results and final scores only after the last move/pass is presented. Any seated human can deal the next hand or request the available rematch. Only the host closes the table.

The existing 60-second absence policy remains: hidden tabs stop polling and can become absent; another authenticated player's request can then advance the absent seat. That is separate from a visible, connected person's thinking time. If all browsers close, progression resumes on the next authenticated request.

## Findings behind the reported glitch

- The rules engine does not insert tiles into the middle: it validates the current seat, then prepends or appends at a legal end. Existing and new tests reject out-of-turn plays and preserve counterclockwise rotation.
- Online room responses can already contain a human move followed by several automatic moves/passes. Previously the complete final board appeared immediately, while only phrases/effects were replayed later at 900 ms (or 450 ms for a backlog). The current turn controls could become available before those effects caught up. This explains later players appearing to play before the human's visual move.
- The old board layout started from the leftmost tile. Prepending shifted the layout of every existing tile. It could look like a played tile was inserted between moving neighbors.
- The README still described clockwise/right-end-only play. Notifications also used the wrong direction and said non-hosts must wait for the host between hands, despite the working non-host next-hand control.

## Changes

- One monotonic server-authority stream plus a separate sequential presentation queue. Board, own hand, public counts, turn cue, event history, phrase and effect now advance together, one event at a time. Future results and other players' hidden hands are never projected into an intermediate frame.
- **Play: 2.6 seconds; pass: 1.8 seconds; deal: 1.6 seconds.** Practice bots additionally think for 1 second after presentation settles. No backlog acceleration. Reduced motion keeps the observation time.
- Human controls and results wait for presentation to finish. Polling/heartbeats continue against the latest authority, rather than depending on the displayed historical frame. Duplicate/older replies cannot rewind the board; leaving invalidates pending responses and clears playback. A new deal waits behind already queued moves. Reconnect adopts a consistent current snapshot rather than replaying an entire old hand; truncated event history is also adopted consistently.
- Both board arms use stable positions anchored to the opening tile. Public anchor metadata includes its hand number, ignores stale-hand metadata, resets on deal and is inferred safely for legacy rooms. Existing tiles retain their transforms when either end grows. The camera remains centered on the opener and expands symmetrically as needed, retaining readable early-hand tile sizes.
- Corrected the two notification/status issues and the README's rules/play/recovery text. Marked the old architecture audit as historical and superseded. The in-game rules and turn banner explicitly say antihorario and describe thinking time.
- No scoring, tranca, partnership, numeric character IDs, privacy contract, bot strategy or server move-order change. No new database table or migration is required. Automatic server progression stays independent of the host browser; this change controls visual pacing, not a distributed server stopwatch. All players should reload into the revised client when it is eventually released.

## Validation

- Full suite: **134 passed, zero failed/skipped**, including 200 complete simulated matches, real SQLite-backed room-handler privacy/reconnect/concurrency checks, 2,000 full layout chains, and new mixed-end stability and presentation regressions.
- Full TypeScript check passed. Diff whitespace check passed.
- Actual local practice UI: human double-six displayed alone first; all tile controls disabled during its beat; bots then advanced counterclockwise; legal human controls returned afterward. The opening tile's transform stayed identical after three left-end additions.
- Actual normal two-browser local D1 UI: partner invitation/join/ready/start; separate hands; human opening displayed before the already committed bot reply; next human unlocked after the bot beat. A subsequent human left-end placement appeared alone ahead of its queued bot effect; existing opening/neighbor transforms were unchanged. Corrected counterclockwise start notification appeared. Visible humans retained their turns while the checks ran.
- Production build passed during implementation. The final source packaging workflow runs the build again before committing/pushing and archiving this saved version; it does not deploy it.

These are local browser checks, not a hosted rollout. A full 100-point normal-browser match/rematch, physical-device touch/audio acceptance, background-tab throttling across devices, and mixed-old/new hosted-client behavior were not repeated. Public games remain on their existing versions until a separately authorized publication.

Final packaging gate: production build passed before the source commit and archive were generated.
