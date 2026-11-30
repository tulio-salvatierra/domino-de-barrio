# Dominó de Barrio — polish gauntlet

Draft review only. Nothing deployed or merged. Rules, scoring, room authority, game engine, and dependencies are unchanged.

## Baseline and audit

Pulled main at d562151 and created polish-gauntlet. Read the complete README; no AGENTS.md or CLAUDE.md files were present. Played one complete browser practice hand before source edits: team 1 won 8–0. Bot pacing, legal tile selection, automatic passes, results and next deal worked. The document required scrolling on desktop and phone; the phone rack also scrolled sideways. Portraits consumed table space. The turn order called the immediate next seat LUEGO and later seats DESPUÉS. Long result/reveal content pushed the next-deal action down the page.

## Punch list and acceptance

Implementation is separated from acceptance: the common lint gate is BLOCKED, so none of the implementation items is claimed as fully accepted.

- [x] P1 — UX / M — Implement one-screen gameplay: at 390×844 and 1280×800, document dimensions equal viewport dimensions, all seven initial tiles remain inside the viewport without horizontal rack scrolling, score/current/next turn and move controls remain available. Move secondary music/history controls into disclosures. Browser layout check passed.
- [x] P2 — UX / S — Clarify turn feedback: SIGUE names the immediate counterclockwise successor; OBSERVANDO names the displayed event actor. Input remains disabled during playback. No engine order or observation timing changes. Browser check passed.
- [x] P3 — polish / S — Reserve numbered portrait slots in gameplay, entry and lobby instead of rendering character art. Retain character IDs, personality selections and existing dialogue. Independent Character Studio tools are untouched. No new artwork or animation. Browser check passed.
- [x] P4 — UX / M — Keep result and next deal visible in a centered overlay. Revealed hands are available on demand with bounded internal scrolling; main gameplay does not scroll. Rules/history and optional board inspection remain reachable. Browser result/next-deal check passed.
- [x] P5 — tech debt / S — Restore executable shell helpers; normal build completes without permission errors. ESLint excludes generated runtime/cache outputs, while continuing to check application code. No lint rules disabled.
- [x] P6 — bug / tech debt / M — Audit source markers, errors and rough states. No standalone TODO/FIXME/HACK markers found in app/lib; TODOS in Spanish and mktemp XXXXXX are not TODOs. No app-origin console errors observed. Existing tests cover stale snapshots, transport, closed rooms and private-hand projection; those scenarios were not all reproduced in a multi-human browser session.
- [ ] P7 — tech debt / L — BLOCKED: make the repository lint-clean. Both unmodified main and this branch have 22 errors. Includes hook state/ref/immutability reports in gameplay, admin and Character Studio, Next Link navigation reports, and prefer-const in game.ts. Clearing these safely needs a broader lifecycle/refactor pass; no rule suppressions or game-engine edits were used to conceal them.
- [ ] Acceptance of P1–P6 — BLOCKED by P7 and the per-commit browser-verification gap below.

## Gate attempts

1. Normal lint initially exhausted the default Node heap by traversing generated runtime dependencies; build also failed on missing shell executable bits.
2. Source-only diagnosis reached the actual source errors: 22 errors. The build passed after restoring executable bits.
3. Added only generated-directory ignores, then reran the normal lint command: still 22 errors / 26 warnings. Confirmed unmodified main independently also reports 22 errors. No test or lint rule was loosened. Stopped after the third gate attempt and left acceptance BLOCKED.

Final checks: build PASS; TypeScript noEmit PASS; all 147 existing tests PASS; diff whitespace PASS; lint FAIL (22 baseline errors). No tests were added because changes are presentation/CSS and helper permissions, not rules, scoring or transport logic.

## Browser evidence

Real browser, practice against three bots, at an actual 390×844 iframe content viewport and 1280×800 desktop iframe content viewport. This is viewport QA, not real phone hardware emulation.

Completed hands: baseline desktop 8–0; intermediate phone 16–0; combined polished checks phone tranca 0–26 and desktop dominó 6–0; final regression after retaining board inspection phone dominó 0–10 and desktop dominó 2–0. Played via visible enabled tile controls and end-choice buttons; did not inject hands, call the engine in the page, or skip presentation beats. Checked rules/history, next deal, optional enlarged-board open/close, seven-tile bounds, and console errors. Browser extension metadata errors were excluded from app-origin errors, not hidden or fixed.

P1/P2/P3 share the same gameplay before/after pairs because their visual changes coexist in the final screen. P4 also has result screenshots. P5 is a tooling change and has no visual difference.

| View | Before | After |
| --- | --- | --- |
| Phone gameplay — P1/P2/P3 | ![Before phone](polish-gauntlet/before-phone.jpg) | ![After phone](polish-gauntlet/after-phone.jpg) |
| Desktop gameplay — P1/P2/P3 | ![Before desktop](polish-gauntlet/before-desktop.jpg) | ![After desktop](polish-gauntlet/after-desktop.jpg) |

Baseline screenshots show the scrolled position needed to reach the hand; they do not claim to show the whole original page. Final gameplay screenshots show the complete viewport.

![Phone result with reveal expanded — P4](polish-gauntlet/after-phone-result.jpg)
![Desktop result — P4](polish-gauntlet/after-desktop-result.jpg)

Raw measurements: [viewport metrics](polish-gauntlet/viewport-metrics.json). Console summary: [console check](polish-gauntlet/console-check.json).

## Blocked

- P7 / common lint gate: third attempt still fails with the same 22 errors as main. Needs a focused React lifecycle/ref/navigation cleanup, followed by the unchanged gates. No credentials, paid services, deployment, or client input needed.
- Strict per-item gauntlet: commits were made separately, but full phone+desktop browser hands were run on the combined implementation, not repeated independently at every individual commit. This does not meet the requested per-commit gate. Needs replay at each commit before claiming full acceptance.
- Four-human online browser session, reconnect/host-close regression, and live database configuration were not exercised. Existing automated room tests pass, but do not substitute for four independent browser clients.

## Questions for Tulio

No suspected rule/scoring bugs identified. No rule changes proposed. Existing personality names and adult dialogue remain while artwork is replaced by placeholders; a future content change would be separate scope.

## Gaps in my own ability / verification

I could run the local managed preview, play full practice hands, inspect the DOM, measure overflow and save screenshots. I did not test real iOS/Android hardware, Safari, four independently connected human players, production D1, or every disconnection state. I did not complete the requested full-hand browser replay at each commit. The PR is intentionally draft and is not ready to merge while lint fails.

## Remaining lint errors

- `app/admin/dashboard.tsx:7` — `react-hooks/set-state-in-effect`
- `app/admin/dashboard.tsx:11` — `@next/next/no-html-link-for-pages`
- `app/admin/page.tsx:5` — `@next/next/no-html-link-for-pages`
- `app/character-builder/asset-library.tsx:16` — `react-hooks/set-state-in-effect`
- `app/character-builder/crop-workshop.tsx:20` — `react-hooks/set-state-in-effect`
- `app/character-builder/crop-workshop.tsx:23` — `react-hooks/set-state-in-effect`
- `app/character-builder/page.tsx:7` — `@next/next/no-html-link-for-pages`
- `app/character-builder/sprite-workshop.tsx:21` — `react-hooks/set-state-in-effect`
- `app/character-builder/sprite-workshop.tsx:22` — `react-hooks/set-state-in-effect`
- `app/character-builder/studio.tsx:25` — `react-hooks/refs`
- `app/character-builder/studio.tsx:45` — `@next/next/no-html-link-for-pages`
- `app/domino.tsx:35` — `react-hooks/immutability`
- `app/domino.tsx:35` — `react-hooks/set-state-in-effect`
- `app/domino.tsx:37` — `react-hooks/refs`
- `app/domino.tsx:40` — `react-hooks/refs`
- `app/domino.tsx:47` — `react-hooks/immutability`
- `app/domino.tsx:76` — `react-hooks/set-state-in-effect`
- `app/domino.tsx:89` — `react-hooks/refs`
- `app/domino.tsx:94` — `react-hooks/immutability`
- `app/domino.tsx:113` — `react-hooks/immutability`
- `app/salsa-radio.tsx:10` — `react-hooks/set-state-in-effect`
- `lib/game.ts:79` — `prefer-const`
