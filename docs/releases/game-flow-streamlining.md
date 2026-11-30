# Streamlined gameplay — implementation and blockers

Baseline: synchronized Site v17, commit 584f37508c31711541465bbf7f7d9d4ae0670c56. Existing v17 character-studio work retained.

## Implemented

- Runtime human and bot plays always use an aura slam. Manual phrase and slam controls removed. Original once-per-hand aura rewards and score rules retained.
- Single valid-end tiles play in one tap. When both ends fit, two explicit endpoint buttons remain; the chosen end is sent to the authoritative server.
- Automatic continuation handles forced passes for humans and bots only when the shared legal-move function returns no move at either end. It stops at a playable human or a finished hand. Practice uses the same pass rule. Manual pass API remains validated for older clients; no Pass button remains.
- Play/pass phrases cycle independently per seat, event and intensity. Leading team score determines levels 1 (0–34), 2 (35–69), 3 (70+). Existing lines are classified by intensity as a fallback; no new explicit phrases were authored.
- Character schema, draft storage/export and editor support three optional tiers of play/pass arrays. Tier-aware text/voice preview included. Original arrays remain compatible and keep their order.
- Bounded ordered public event history keeps consecutive bot moves and automatic passes instead of overwriting them. Events contain public dialogue/action data only. Private counters stay out of room projections. Presentation queue and recent action log consume the history without blocking gameplay.
- Sticky current-player banner, highlighted active seat, counterclockwise current/next turn strip and short own-turn cue.
- Music control moved outside conditional welcome/match screens so it does not reset on joining. AudioContext unlock now occurs inside the first game interaction event. Default music volume increased; mute/pause and explicit browser-block status remain available. Scheduling recovers after background tab pauses.

## Validation

Automated test/typecheck/build results recorded alongside this report. Regression explicitly covers 3 and 3 open ends with 3/2: both placements are legal, preserve chain orientation and cannot auto-pass. Automatic multi-pass tranca, event ordering, phrase cycling, score thresholds, invalid-move rollback and tier schema are covered. Existing room privacy, race, reconnect, scoring and character tests remain included.

## Remaining blockers and limits

1. Browser security previously rejected the supported local preview. No workaround or alternate browser surface was used. Real mouse/touch acceptance, visual timing and mobile audio listening remain unverified. The isolated 3/3 legal-move failure was not reproduced; regression protects that case, but the original observed browser failure is not claimed independently reproduced.
2. Character tier edits remain owner-local drafts until a reviewed character release updates the runtime catalog. Adding tier fields does not silently publish drafts. Existing character-release integration is still needed to apply future owner-added phrases live.
3. Salsa is the existing original synthesized loop, not a licensed recorded track. Playback lifecycle was corrected in source; audibility and musical balance require listening on the target device. Browsers can still require the explicit music button after reload.
4. Speech/animation presentation is separate from authoritative state. A fast sequence can finish before all subtitles are presented; the recent-action log preserves every retained event. History is bounded to 64 events, and reconnect intentionally does not replay old audio.
