# CB-003 — Visual Character Studio

Implemented 2026-10-19. Starting recovery point: saved Site version **11**, commit `cd533964de97de8099b784f1bd0850044c054f0f`. That saved version remains available unchanged. Read `CB-002-implementation.md`, actual schema/catalog/adapters, portrait and speech consumers, README and administrative authorization before implementation. Starting checkout was clean and matched version 11. No deployment, database migration or published catalog changes.

## Features

Private `/character-builder` shows all four published characters and the owner's locally saved drafts. Selecting an original creates a separate editable draft retaining its immutable string ID and legacy mapping. New/duplicate drafts receive a UUID-based stable string ID and no legacy numeric mapping. IDs, schema version and published revision are not editable controls. Original definitions remain recursively frozen and unchanged.

Editing supports name, description, ordered slam/pass/win lines (edit/add/remove/move), validated portrait crops, allowed mood/action presets, voice rate/pitch/volume, effects and source/license/approval metadata. Locale and asset selectors intentionally offer only the schema's existing `es-VE` and approved atlas; unsupported locales, uploads and external assets are not introduced. Crop bounds validate against the known 1774×887 image. At least one line in each dialogue group is retained. Invalid edits display schema errors and disable save/export/preview until corrected.

Save Draft, Reset, Import JSON and Export JSON are implemented. Reset uses the last saved version or the current session's original template/import snapshot. Dirty navigation has a before-unload warning and switching/duplicating prompts before discarding unsaved work. Import validates before replacing the current draft, enforces owner identity, rejects malformed/unsupported/unsafe/oversized data and prevents identity/revision reassignment of existing saved drafts. Export emits the existing CharacterDraft envelope, not a new competing model.

## Preview isolation

`app/character.tsx` now exposes `CharacterPortrait` accepting a validated definition. The original default numeric adapter still calls the same SVG renderer, preserving existing game markup, classes, crops and overlays. Studio previews independently control five moods, two actions, replay, phrase group/index, tiers 1–3, mute and reduced motion. Selected draft presets gate previews. Aura uses the existing stateless SVG Board impact rendering with a fixed sample tile, not a room or game instance. Tiers retain the existing cumulative sparks/fire/thunder presentation; the requested tier's preset can be disabled. No aura rewards or counters are changed.

`lib/voice.ts` exposes `speakConfigured`; the original `speak(text,enabled,seat)` remains a wrapper with identical legacy settings and selection/cancellation behavior. Studio supplies draft settings to the same generic browser speech path. Mute defaults on, stopping voice cancels speech, and unmount stops playback. Win/pass lines can be previewed in the studio; neither is newly activated in live gameplay.

The manual reduced-motion class disables animation/transitions and hides falling tiles, fire/thunder and sparks within the preview only. Existing system reduced-motion styles still apply. No preview handler imports room actions, fetches the multiplayer API, changes game state or writes game credentials.

## Storage and authorization

Server page uses `requireChatGPTUser('/character-builder')`, followed by the existing `isDashboardOwner` predicate: nonempty dispatch-verified user ID and owner email `salvacorp@gmail.com`. Guests enter the existing sign-in redirect; other accounts receive an owner-only page without Studio props. The page is force-dynamic. The deployment's existing verified identity headers are the trust boundary; anonymous room bearer tokens cannot authorize this route. No new server mutations or persistence endpoints exist.

LocalStorage key: `domino-character-drafts-v1:<verified-user-id>`. Versioned container `{version:1,drafts:[...]}` uses the existing strict CharacterDraftSchema and single-definition CharacterCatalogSchema mapping validation. Maximum 50 drafts and 256 KiB UTF-8 per library/import. Reads validate complete data before loading; write/quota errors are surfaced and no success is reported. Drafts are saved explicitly, not automatically. Reload restores the saved library; select a saved draft to reopen it. Unsaved edits do not survive a refresh. Browser storage is not encrypted or synchronized; anyone with access to the same browser profile may inspect local data. Export backups before clearing site data. Imported exports must belong to the same verified owner ID.

## Changed files

| Path | Purpose |
| --- | --- |
| `app/character-builder/page.tsx` | Server-authorized private route. |
| `app/character-builder/studio.tsx` | Character library, editor, controls, import/export and isolated preview. |
| `app/character-builder/studio.css` | Scoped responsive studio layout, focus styles, manual reduced motion. |
| `lib/characters/drafts.ts` | Schema-backed draft creation, duplication, validation, import/export, bounded local persistence and ordered dialogue updates. |
| `app/character.tsx` | Extract definition-based renderer; retain numeric game adapter. |
| `lib/voice.ts` | Extract configurable speech path; retain public legacy function. |
| `tests/character-studio.test.mjs` | Nine new draft, preview, access, storage and regression tests. |
| `docs/character-builder/CB-003-implementation.md` | This report. |

No runtime catalog, schema, gameplay engine, room handler, scoring, bot logic, public picker, CSS gameplay rules, database or hosting binding changes.

## Verification

Commands:

- `node --test tests/*.test.mjs`: **40/40 passed** (CB-002: 31/31, CB-001: 23/23).
- `node node_modules/typescript/bin/tsc --noEmit`: passed.
- `node /root/.codex/plugins/cache/openai-curated-remote/sites/1.0.2-remix-b.1/scripts/build-site.mjs`: passed, producing client/server/Worker artifacts including `/character-builder`.
- `git diff --check`: passed.

New tests verify creation/duplication and distinct IDs, published definition protection, ordered edits, local persistence/reload and owner separation, JSON round trips, malformed/schema/oversize/unsafe imports without storage replacement, storage corruption/quota errors, custom-crop SSR through the shared renderer, configured speech with an API mock, and server page owner/non-owner/guest branches. Page tests use the actual page function with mocked identity retrieval/sign-in and a stubbed client component; they do not assert production header authentication. Preview-isolation tests inspect dependencies and prohibited API use; these are not end-to-end interaction tests. Existing tests continue verifying mappings, all original dialogue, portrait crops/moods/actions, voice parity, legacy room deserialization, private projections, bot assignments, rejoin, seat movement, match simulation and layout.

Browser attempt: `sites-preview start /workspace/scratch/00f5bcfa05bf/.sites-checkout` failed before health check: preview runtime could not resolve `/site/node_modules/vinext/dist/cli.js`. `sites-preview status` confirmed stopped. No replacement preview server or deployment was started. Desktop/mobile layout rules are implemented but not browser-verified. No screenshots were captured. Actual audible speech, crop appearance, motion/reduced-motion rendering, file dialog/download behavior, keyboard interaction and browser localStorage reload were not manually tested. Automated SSR, storage-adapter and speech mocks cover only the stated portions.

## Limits and next integration

This editor has no character publication path. Drafts cannot alter the runtime catalog, public selections or active matches. **Revision-pinned multiplayer dialogue remains unimplemented and blocks any CB-005 feature that activates mutable published dialogue.** Future activation must resolve immutable stable ID + published revision server-side, retain old revisions and test phrase-index interpretation and legacy room compatibility.

CB-004 recommendations:

1. Restore preview infrastructure and verify owner sign-in/denial, desktop/mobile editing, actual crop rendering, all action/effect tiers, speech, reduced-motion preference and keyboard focus. Capture screenshots then; do not imply current screenshots exist.
2. Keep refinement of approved artwork separate from runtime changes. Additional assets require reviewed local asset paths, intrinsic dimensions and provenance validation; frame sprites need an explicit renderer/schema extension.
3. Test larger draft libraries and real browsers' quota/recovery/import workflows before adding remote persistence. Any future durable storage needs verified owner authorization at each endpoint, version conflict handling and separate draft/publication boundaries.
4. Preserve draft import/export compatibility. IDs are created once and displayed read-only; a future catalog release process must enforce immutable revisions beyond this static catalog.
5. Keep any editor improvements separate from unrelated host-dependent bot progression work; that existing limitation remains unchanged.

Stop at CB-003. Save a new review version only, without publishing.
