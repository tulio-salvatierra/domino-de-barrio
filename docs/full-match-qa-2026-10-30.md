# Full multiplayer match verification — October 30, 2026

A complete local 100-point match was played on saved version 32 using two independent browsers (IAB host and Chrome partner), two human teammates and two bots. All human moves used normal game controls. No game state was injected. Nothing was deployed.

## Verified match

- 14 hands; final score humans 49, bots 111.
- 406 server events and 162 human moves independently checked against browser evidence.
- Counterclockwise rotation 0 → 3 → 2 → 1 → 0, including opening and passing.
- Board chain, tile conservation, hand scoring, cumulative totals and match termination passed.
- Final award: 26 points from the humans' remaining 12 + 14 pips.
- Each human play appeared before subsequent bot plays; prior tile positions remained stable and controls were disabled during presentation.
- Play/pass/deal beats: 2600/1800/1600 ms. A dedicated observed reaction interval was 2708 ms.
- Both browsers agreed on match end; no browser runtime errors were recorded.

## Rematch

The non-host player started the rematch through its normal button. Scores reset to 0–0, hand to 1, all hands to seven tiles, and stored aura to zero. Both sessions and character selections survived. Two human moves plus two bot moves completed the rotation 2 → 1 → 0 → 3.

Found a presentation defect: old aura briefly appeared during the new deal. A related one-hand-match edge case could briefly show old scores. The correction explicitly starts rematch presentation from zero while preserving accumulated scores and aura on ordinary next hands. Three regression tests cover these cases; the original full match was on version 32 and was not repeated after this narrow display correction.

## Checks after correction

137 tests passed; full TypeScript check and diff whitespace check passed. Production packaging build is recorded in the saved version workflow. Evidence is saved in the workspace's match-qa-2026-10-30 folder. These were local tests; hosted deployment behavior and physical-device testing were not exercised.
