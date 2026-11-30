# Dominó de Barrio — CB-001 Architecture Audit

> Historical baseline audit. Current rules are counterclockwise and allow both ends. Its host-dependent-bot findings were superseded by v15; see README.md and docs/releases/turn-pacing-review.md for current behavior.

Audited 2026-10-18 (America/Chicago). Source baseline: `88cbe9b7cf2cff886d65794d86e44382e1c175ff`, branch `main`. Scope: source inspection and documentation only. No Character Builder implementation, gameplay changes, database migration, or deployment.

## Evidence and limits

Read `README.md`, the hosting/build configuration, dependency manifest, character presentation and dialogue code, game engine, room API, database schema/migrations, and existing tests. No tracked AGENTS.md or HANDOFF instructions were present in this checkout; no AGENTS.md was found in its ancestor directories. README instructs that staging work must not be published until explicitly promoted, and staging databases must remain separate. This audit follows the user's stronger explicit instruction: do not publish anything.

Findings below describe this source snapshot, not a reproduction against production. No production database was read. Historical QA claims in README were not treated as fresh verification. Previous conversation proposals were not treated as implemented architecture.

## 1. Current architecture

| Source path | Confirmed role |
| --- | --- |
| `app/page.tsx` | Home route delegates to Domino. |
| `app/domino.tsx` | Main client component: entry/character picker, practice, room connection/polling, lobby, table, dialogue, audio/effects and result controls. |
| `app/character.tsx` | Shared atlas portrait renderer and mood/action presentation. |
| `lib/personalities.ts` | Four ordered dialogue profiles, numeric validation/fallback, drama tier helper. |
| `lib/game.ts` | Shared TypeScript rules, bot decisions, character-aware dialogue and private player projection. |
| `lib/rooms.ts` | Authoritative room creation/actions, tokens, seat assignment, revisions and persistence. |
| `app/api/rooms/route.ts`, `app/api/rooms/[code]/route.ts` | HTTP route adapters for room logic. |
| `app/board.tsx`, `lib/table-layout.ts` | Native SVG board, stable tile geometry, slam impact effects. |
| `lib/voice.ts`, `lib/sound.ts` | Browser speech and synthesized Web Audio cues. |
| `app/neighborhood.tsx`, `app/globals.css` | Courtyard gags, character/effect styling, responsive and reduced-motion rules. |
| `db/schema.ts`, `drizzle/0000_brown_slayback.sql`, `drizzle/0001_sharp_barracuda.sql` | Room and presence storage definitions/migrations. |
| `app/admin/`, `app/api/admin/stats/route.ts`, `lib/dashboard.ts`, `lib/admin-access.ts`, `app/chatgpt-auth.ts` | Owner-authorized activity reporting; separate from anonymous game credentials. |
| `components/ui/`, `hooks/`, `examples/d1/` | UI scaffold and example database integration; not a character catalog. |
| `vite.config.ts`, `build/sites-worker.ts`, `build/sites-vite-plugin.ts`, `scripts/` | Vinext/Vite, Cloudflare Worker and Sites build/runtime integration. |

`package.json`: React/React DOM 19.2.6, Next 16.3.4 APIs with Vinext 1.0.0-beta.5, Vite 8.0.13, TypeScript 5.9.3, Tailwind 4.2.1, Drizzle ORM 0.45.2, Wrangler 4.92.0; pnpm 11.25.0 and Node >=22.13.0. Zod ^3.25.76 is already declared, alongside shadcn/Base UI/Radix, form, chart and utility dependencies. No Phaser, Colyseus, sprite editor, image-generation SDK, or character-upload service is declared. The manifest's declared dependencies do not imply all are used in gameplay.

Storage: `.openai/hosting.json` binds D1 as `DB`, with R2 null. `domino_rooms` stores the entire serialized Game in `state`, plus code, optimistic revision and updated timestamp. `domino_presence` stores room/seat heartbeat times. `lib/rooms.ts` uses prepared D1 SQL directly; `db/index.ts` also provides a Drizzle wrapper. There is no character/profile/draft/asset table. `public/characters-v2.webp` (~389 KiB) and `public/courtyard.webp` (~478 KiB) are versioned static assets. Practice Game state lives in a React ref and resets on refresh. Session credentials use tab `sessionStorage`, not a user account.

## 2. Existing definitions and selection

| Legacy numeric ID / array position | Character | Atlas x / crop width |
| --- | --- | --- |
| 0 | El Showman | 0 / 510 |
| 1 | La Jefa | 510 / 389 |
| 2 | El Vocero | 899 / 446 |
| 3 | El Mandamás | 1345 / 429 |

`lib/personalities.ts`: `PERSONALITIES` contains name, description, eight slam lines, four pass lines and two win lines per character. There are no explicit stable string IDs. `personality(id)` falls back to index 0; `characterId(value,fallback)` accepts integers 0–3 and otherwise returns the supplied fallback.

`app/domino.tsx`: pre-game state defaults to character 0. Picker maps PERSONALITIES, sets the numeric selection and resets phrase to 0. Create/join sends that number; empty nickname defaults to the character name. Practice rotates four profiles using `(character+i)%4`. Online duo bots use IDs 1 and 3; legacy bot filling uses the seat index. Bot names are duplicated as literal arrays in `lib/rooms.ts`. Duplicate human character selections are allowed. There is no in-lobby character-change action, saved character preference, custom character selection or Builder route.

## 3. Portraits, animation, dialogue and aura

`app/character.tsx` renders a clipped SVG image of `/characters-v2.webp`, intrinsic size 1774×887. The four crop regions above all use y=0 and height=887. Despite its `seat` prop name, callers pass the character number. It normalizes through modulo four, so extending the catalog without refactoring would wrap new characters onto old artwork. This is a single illustration per character, not independently animated frames or a body-part rig. `useId` supplies unique SVG clip IDs.

`app/globals.css` transforms the image for idle/thinking/happy/frustrated and place/slam actions. Confident/slam adds a sparkle overlay; thinking adds dots; actions add a falling tile. `app/domino.tsx` maps active turn, pass, slam and team result to moods, and remounts by event key to restart action animation. The same component serves the picker, welcome cast, lobby and table. Reduced-motion media queries disable animation and hide intensive fire/thunder effects. CSS contains earlier presentation rules overridden by later `.cast-sprite` rules; effective rendering uses the SVG image, not the earlier background positioning.

`lib/game.ts` selects slam dialogue from the player's profile and validates the phrase index server-side; pass dialogue is selected deterministically from hand/event/seat. Bots choose slam phrase indexes from their profile. `app/domino.tsx` exposes slam lines in a select and displays server event text in table/seat bubbles. The defined `win` arrays currently have no consumer in game/UI code: result text is generic. `PHRASES` exports profile 0's slam array as a legacy convenience.

`lib/voice.ts` uses speechSynthesis with an available generic Spanish voice (prefers es-VE/MX/CO, then any Spanish); rate/pitch are four positional arrays. Slam speech receives the character number through a parameter named `seat`. No audio recording, voice cloning, per-character voice asset or generated voice exists. A new utterance cancels previous speech. Pass lines are shown but not spoken by the pass effect branch. Neighborhood gags also speak. SONIDO gates audio and speech, VOZ gates speech, BARRIO gates neighborhood gags; these toggles are component state.

`lib/sound.ts` synthesizes oscillator/noise cues; no downloaded soundtrack or character audio files. `app/domino.tsx` derives effects from the latest server event, and `app/board.tsx` renders sparks/ring/text, fire at tier >=2, thunder at tier 3. Shake and sounds are client effects. `lib/personalities.ts::dramaLevel` clamps repeated slams to tiers 1–3. `lib/game.ts` persists per-seat match slamCounts and hand slammed flags: only first slam per hand gives +1 aura, winning bonuses remain +3 or qualifying finisher +5; aura is separate from match points. A rematch resets aura and counts. Effects are shared presets, not character-specific configurations.

## 4. Multiplayer, bots and reconnection

`lib/game.ts::Player` has optional numeric `character`. `lib/rooms.ts` writes it on create/join into serialized D1 state. `view()` exposes public name/bot/ready/character while stripping tokens, all hidden opponent hands and telemetry; missing legacy character values resolve to seat index. It reveals hands only at hand/match end. Character identity affects dialogue/presentation, not tile legality, bot move ranking, team membership or scoring.

Requests use bearer tokens; non-join mutations require the current revision, then compare-and-swap writes prevent concurrent state overwrite. Join with an existing valid token retains the original player/character. Legacy seat movement transfers the whole Player object. Duo/four invitation rules enforce team seats; catalog membership is only the existing 0–3 validator. There is no authorization model for editing a shared catalog.

`app/domino.tsx` persists `domino-session` and `domino-token-<room>` in sessionStorage, restores the session on mount and polls every 1.2 seconds while the tab is visible. Same-tab reload can restore the seat/character from the server. Closing the tab can lose credentials; no cross-device recovery/profile exists. Only the newest event is stored, so polling/reconnection can skip intermediate cosmetic actions or dialogue; no replay/event history exists.

Confirmed risk: online bot effect explicitly returns unless the local player is the host. `lib/rooms.ts` executes a bot action only on a request; GET does not advance bots and no scheduled server runner is present. Thus bot progression depends on the host browser; any authenticated human could call the bot API, but the UI does not do so for non-hosts. Start, next-hand and rematch are also host-only. This audit does not fix or live-reproduce that condition.

## 5. Can a separate Builder share definitions?

Yes, with extraction and a compatibility layer. The pure TypeScript profile module is already shared by browser and server; it is a useful starting point, but not a complete shared character contract. Crop geometry, voices, mood/action presets, bot display names and numeric validation are distributed elsewhere. Importing the current React game component into a Builder would couple unrelated room, game and editing state.

Recommended first delivery: an owner-only Builder route in the same repository, sharing a dependency-light registry/schema and portrait renderer. A truly separate repository/app should consume a versioned package or exported validated catalog, rather than copying files. Browser-local drafts in another origin cannot automatically become available to game clients. Cross-app publication would require an authenticated catalog service or explicit artifact import/release. No such system currently exists.

## 6. Proposed schema and architecture (not implemented)

Preserve immutable legacy mapping: 0=showman, 1=jefa, 2=vocero, 3=mandamas. Add stable string IDs without reordering the legacy array or silently changing old rooms. Start with static exported data; defer D1/R2 until shared durable editing/uploads are actually required.

Suggested new paths (proposals, not current files):

- `lib/characters/schema.ts`: runtime Zod validation, inferred types, explicit schemaVersion.
- `lib/characters/catalog.ts`: immutable built-in definitions and lookup; no React/browser APIs.
- `lib/characters/legacy.ts`: legacy number/absent-field adapters and unknown-ID fallback.
- `lib/characters/assets.ts`: asset/crop metadata and approved animation preset IDs.
- `components/characters/character-portrait.tsx`: shared renderer accepting a definition, mood and action; preserve `app/character.tsx` adapter initially.
- `app/character-builder/`: owner-gated editor and isolated preview, separate from room state.

Recommended CharacterDefinition fields:

| Field | Proposed contract |
| --- | --- |
| schemaVersion, id, revision | Versioned document, stable slug ID, immutable published revision. |
| legacyIndex | Optional unique 0–3 mapping for built-ins; never arbitrary catalog ordering. |
| name, description, locale | Bounded plain strings; locale initially es-VE. |
| portrait | Tagged atlas or single-image reference; asset ID/path, intrinsic dimensions, bounded crop rectangle and optional anchor. Preserve existing unequal crop widths. |
| animations | Allowlisted presets for idle/thinking/confident/happy/frustrated/place/slam; no executable CSS or JavaScript. Future frame sheets need a separately versioned renderer contract. |
| dialogue | Nonempty bounded slam/pass/win arrays. Retain ordering while legacy phrase indexes are in use; win lines may remain unused until separately authorized. |
| voice | Generic-browser-speech settings: language, bounded rate/pitch/volume; no promise of a specific installed voice. |
| effects | Allowlisted cosmetic preset references only; no scoring multipliers or rules hooks. |
| provenance | Optional concept-art/source/license/approval metadata; keep internal prompts and private references out of public room projections. |

Keep draft workflow metadata (draft ID, owner, updatedAt, status, source definition revision) in a separate CharacterDraft envelope. A future published catalog may use immutable `characterId` + `characterRevision` on Player, with fallback to legacy `character`. Do not put full character drafts/images into room JSON. Pin a published revision so editing dialogue cannot change phrase-index interpretation in an active match. Continue accepting old room shapes; server resolves only published definitions. Exact catalog publication/storage design remains a CB-002 decision, not an existing feature.

## 7. Implementation sequence and acceptance gates

### CB-002 — shared contract and compatibility extraction

1. Define schema, registry, legacy adapters and fixtures for all four existing characters. Move crop/voice metadata into data with identical defaults; replace duplicated bot names through registry lookups.
2. Keep Player's numeric field and API payloads compatible in the first extraction. Route lookup, renderer and dialogue consumers through adapters. Do not enable new characters, change speech behavior or activate unused win lines as incidental refactoring.
3. Validate crop bounds, asset paths, unique IDs/legacy mappings, text length, nonempty arrays and bounded voice settings. Reject executable markup, arbitrary CSS and unapproved remote URLs.
4. If adding published revisions later, specify draft authorization, immutable publication, migrations and old-client behavior before changing room serialization. Distinguish catalog publication from Site deployment.

Acceptance: four definitions reproduce current names, all dialogue indexes, crops, voice parameters, aura presets and fallback behavior; old serialized rooms and create/join requests still work; practice and duo bot assignments remain identical. Tests cover invalid/unknown/absent IDs, schema failures, legacy rooms, rejoin/seat movement, revision-pinned dialogue, and unchanged private projections. Run all existing rules/API/layout/board tests and typecheck. Add focused renderer checks for each crop/mood/action and reduced motion. No scoring/rules changes.

### CB-003 — visual editor, after CB-002

1. Build an owner-gated route using existing dispatch-verified authorization patterns; a hidden URL or room token is insufficient. Decide draft persistence explicitly: local-only JSON drafts are the smallest first step; shared drafts require authenticated server storage.
2. Edit name/description, dialogue, asset crop, approved motion/voice/effect settings. Preview via the same renderer as the game with independent mood/action/aura controls; never call live room actions from previews.
3. Support validated versioned JSON import/export, dirty-state protection, reset and accessible errors. Keep approved concept art and refined runtime sprite references distinct. Do not imply that this editor itself generates AI artwork or rigs sprites.
4. Keep drafts unavailable to multiplayer until an explicitly designed approval/catalog release step. Start with existing atlas assets; uploads, R2, generation APIs and publish controls require their own scoped implementation.

Acceptance/testing: authorized owner can edit/import/export a draft and round-trip all supported fields; malformed/oversized/unsafe data is rejected without replacing a valid draft. Preview covers all five moods, both actions, aura tiers and mute/reduced-motion states at desktop and phone widths. Keyboard labels, validation focus and unsaved-change behavior work. Unauthorized access is denied server-side for any durable mutation. Preview cannot mutate room state, bot progression, scores, credentials or catalog publication. Existing game entry, practice, lobby, invite/join, reconnect, privacy and rules tests remain passing. No automatic deploy or draft activation.

## 8. Risks and verification

- High: numeric IDs are positional and separately interpreted in rendering/voice/dialogue; naive expansion can mismatch characters or break old rooms.
- High: mutable dialogue plus numeric phrase indexes can change server meaning mid-match; published revisions must be pinned before live editing.
- High: public anonymous gameplay credentials must never grant catalog-edit rights; new persistence/upload endpoints require owner authorization.
- Existing reliability risk: host-dependent bot progression and host-only match lifecycle are unrelated to Builder and remain unchanged.
- Medium: atlas art supports whole-image movement only; refined frame animation/parts require new assets and a future renderer, not only editor controls.
- Medium: generic browser voice availability varies; no deterministic voice identity or sync/replay is guaranteed.
- Medium: fallback, modulo-four renderer logic, optional character values and duplicated bot names need deliberate adapters, not broad replacements.
- Medium: no asset provenance manifest is present; document rights/approval for new concept art and exported sprites. Source calls Mandamás an intentional Maduro caricature; this audit makes no legal clearance claim.
- No existing character schema, editor persistence, generation pipeline or character-specific tests were found. These are missing capabilities, not verified defects.

Verification performed: `node --test tests/game.test.mjs tests/layout.test.mjs tests/board.test.mjs` passed 23/23 tests, including 200 simulated complete matches, SQLite-backed API/privacy/CAS tests, duo reconnection and 2,000 layout chains. Dependencies were reused from the existing workspace installation. These tests do not verify browser visuals, production host departure, audio availability or a nonexistent Builder. No browser/live gameplay verification or production migration was performed. A documentation-only diff check is required before saving; gameplay files must remain byte-for-byte unchanged.
