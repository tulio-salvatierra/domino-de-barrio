# CB-002 — Shared Character Registry

Implemented 2026-10-19 UTC. Requested baseline: `88cbe9b7cf2cff886d65794d86e44382e1c175ff`. Starting source: `b7063e42e255af275e541597527e31871f2cffd6` (Site version 10). The only difference from the audited baseline was `docs/character-builder/architecture-audit.md`; application source was identical. Read the audit and README before changes. No AGENTS.md was found in the checkout or workspace ancestors.

## Contract and compatibility

`lib/characters/schema.ts` exports strict Zod v1 definition/catalog schemas, inferred types and a separate draft envelope. Definitions contain stable ID, positive published revision, optional immutable legacy mapping, locale, portrait/crop, allowlisted mood/action/effect presets, ordered slam/pass/win dialogue, browser speech configuration and optional bounded plain-text provenance. Unknown fields and schema versions are rejected. IDs, text, arrays, voice values and geometry are bounded. Asset references use an explicit repository-reviewed allowlist, currently only `/characters-v2.webp`, with exact known intrinsic dimensions and crop containment. No executable renderer, CSS, HTML or remote resource fields exist. Text rejects markup, control characters and executable URL schemes; text must still be rendered as text by future consumers.

`catalog.ts` validates all four built-ins at module initialization and recursively freezes the resulting catalog. Stable IDs are `showman`, `jefa`, `vocero`, `mandamas`; legacy IDs remain 0–3, in that order. Published revision is 1. `findCharacter` performs exact string lookup; `resolveCharacter` falls back to Showman. Validation prevents duplicate IDs/mappings and reassignment of reserved legacy identities. This is a static release catalog, not a publication service; revision immutability across releases must be enforced by future publication workflows.

`assets.ts` holds atlas geometry and supported preset IDs. Presets describe existing shared CSS and cosmetic tiers; they do not modify gameplay, rewards, scoring or effect timing. `index.ts` exposes the shared editor-facing API.

`legacy.ts` preserves numeric validation, supplied fallback values, personality fallback to Showman, portrait modulo-four behavior (including negative integer wrap), and historical speech indexing. Speech invalid indexes retain undefined rate/pitch as before; no new normalization changes this behavior. The renderer's historical invalid fractional/NaN index failure is also unchanged. Normal room requests continue accepting only numeric integer IDs 0–3. Missing serialized Player.character values still use the seat index through the unchanged game projection. No room schema, database, storage binding or API protocol changes were made.

## Changed files

| Files | Change |
| --- | --- |
| `lib/characters/schema.ts`, `catalog.ts`, `legacy.ts`, `assets.ts`, `index.ts` | New validated shared contract, static catalog, asset metadata and compatibility adapters. |
| `lib/personalities.ts` | Backward-compatible export facade; dramaLevel unchanged. |
| `app/character.tsx` | Reads original unequal atlas crops from the adapter; same SVG, classes, overlays and actions. |
| `lib/voice.ts` | Reads extracted rate/pitch/volume defaults; voice preference, cancellation, language fallback and mute behavior unchanged. |
| `lib/rooms.ts` | Replaces duplicated bot-name arrays with personality lookup; assignments and API logic unchanged. |
| `tests/load-ts.mjs` | Shared recursive TypeScript loader for tests, resolving the new module graph and actual Zod runtime. |
| `tests/fixtures/legacy-characters.json` | Independent exact dialogue/name fixture extracted from the audited baseline. |
| `tests/characters.test.mjs` | Mapping, freezing, complete dialogue/order, crop/mood/action SSR, fallbacks, schema, speech mock and practice assignment checks. |
| `tests/game.test.mjs` | Adapts module loading; adds SQLite-backed legacy room, seat movement, authenticated rejoin, bot assignment and privacy assertions. |
| `docs/character-builder/CB-002-implementation.md` | This implementation and review record. |

`lib/game.ts` and `app/domino.tsx` already consume personalities through the compatibility exports and required no changes. Win dialogue remains unused. Pass selection and slam index validation are unchanged. All four characters remain selectable; no new selection was activated.

## Verification

- Original suite: **23/23 passed** after extraction, matching CB-001.
- Full suite: `node --test tests/*.test.mjs`: **31/31 passed**, including original 200 complete-match simulations, concurrent API mutation/privacy tests and 2,000 layout chains.
- `node node_modules/typescript/bin/tsc --noEmit`: passed.
- Production Sites build: passed (`build-site.mjs`, exit 0; client/server/Worker artifacts generated).
- SSR checks cover all four crop geometries × five moods × three action states. Speech is checked with a browser API mock; it does not verify installed voices or audible output. Reduced-motion CSS is unchanged and its media rule is checked; live reduced-motion browser behavior was not retested. Practice rotation is checked against the actual unchanged UI source and legacy names; no interactive browser practice run was performed.

## Known limits and CB-003 guidance

No revision-pinned multiplayer dialogue is implemented. Rooms still store optional numeric `character`, with no published revision pin. Do not activate editable dialogue or additional characters in multiplayer until the room protocol and backward compatibility tests explicitly cover stable ID + revision resolution and phrase-index semantics.

For CB-003, use the schema and catalog directly for isolated editor drafts and the existing renderer for existing atlas previews. Keep draft ownership/status metadata in `CharacterDraftSchema`, outside published definitions and rooms. Validate imports before replacing a valid draft; JSON size limits and parse error handling belong at the future import boundary. Additional assets require repository review and updating the allowlist and intrinsic dimension validation. Do not treat schema-valid provenance as legal clearance.

The current renderer remains a numeric compatibility adapter; a future definition-based isolated preview can share its SVG structure without changing live selections. Existing effect and animation presets are shared capabilities, not independently editable gameplay behavior. Any durable draft mutation needs server-verified owner authorization. Publication, revision retention, authentication, uploads and new storage remain future scoped work.

The known host-dependent bot progression defect is unchanged. No visual Builder, external assets, new tables, gameplay changes or deployment were included. Save this changeset for review only.
