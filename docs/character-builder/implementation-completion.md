# Character Builder implementation completion pass

Date: 2026-10-22 (America/Chicago). Starting saved Site: **v16**, source `18596f260407b459937f9913c69ba9546bdf7db8`. Earlier v12–v16 versions are retained. Save only; no deployment or catalog activation.

## Verified starting state

This thread's previous v14 checkout was behind the canonical Site. Opened the current source through the supported Sites workflow before edits. V15 already implemented the research importer, sprite editor, local assignment and portable packages alongside game fixes; v16 applied the owner's counterclockwise correction. The current source, not the older memory summary, was used as baseline. Its existing suite was independently rerun: 74/74 passed.

Read the supplied SITES-INTEGRATION-HANDOFF.md. Downloaded the identified handoff-v2 ZIP and passed its actual bytes to the application's ZIP importer. Result: four legacy character proposals, 13 original research files and 61 candidate phrases. Every imported file's text matches the corresponding bundled file; object-key ordering differs but content does not. These are 13 documents, not 13 new characters. No Python or other code from the research ZIP was executed.

## Completed implementation and fixes

- **CB-004C:** Existing grid/frame editing now supports frame reordering and duplication, immediate validation feedback, independent saved animation states and playback controls. Invalid frame geometry cannot start playback. Device reduced-motion changes are observed live; manual reduced motion and frame stepping are available. One shared prepared artwork can hold separate idle/thinking/confident/happy/frustrated/place/slam clips.
- **CB-004D:** Saving one state preserves the other states on the same draft. Assignments validate the expected draft ID, asset identity, frame bounds, active-state consistency and a snapshot of the reviewed crop/canvas settings. A changed source crop fails assignment validation until reviewed and reassigned; the runtime catalog stays separate. Existing single-clip assignments load and migrate on save.
- **CB-004E:** Packages round-trip the draft, validated image bytes, preparation settings and all saved animation states. Export rejects a different draft's assignment. Import checks the source assignment's original identity before rebinding to a fresh local draft. Existing artwork with conflicting crop metadata fails before writes, even without an assignment. Equivalent default preparation is accepted.
- **Portable import transaction boundary:** Added `persistPortable` using the existing asset and draft adapters. Validate first, insert only missing artwork, write the new assignment, then commit the draft. Assignment/draft write failures compensate newly inserted records. Failed cleanup is explicitly reported as incomplete rollback. A view-refresh failure after commit no longer deletes assets supporting an already saved draft.
- **Research Review:** Explicitly selected fields are now saved atomically through the existing draft store after the editor's unsaved-change check. Validation/quota failure preserves prior drafts and the published definition; successful adoption opens the saved draft. Selection still defaults off. Supported dialogue appends after original lines, while unsupported triggers remain inert research data.

## Changed files

| File | Purpose |
| --- | --- |
| `lib/character-assets/sprites.ts` | Multi-state assignment, crop snapshot and identity/consistency validation; shared assignment key. |
| `app/character-builder/sprite-workshop.tsx` | Per-state save/select, frame ordering/duplication, playback validation, live reduced motion and unsaved-edit handling. |
| `lib/character-assets/portable.ts` | Cross-draft export rejection and original assignment identity validation on import. |
| `lib/character-assets/package-storage.ts` | Validated package persistence with commit/compensation boundaries. |
| `app/character-builder/portable-controls.tsx` | Use package persistence helper; keep view refresh outside rollback. |
| `lib/character-research/import.ts` | Explicit selected-field adoption through the existing atomic draft adapter. |
| `app/character-builder/research-review.tsx` | Persist selected research and show save results. |
| `app/character-builder/studio.tsx` | Unsaved-change gate before research commit; load/open saved draft. |
| `tests/research-sprites.test.mjs` | Nine added behavioral regression tests. |
| `docs/character-builder/implementation-completion.md` | This record and remaining gates. |
| `docs/releases/v17-validation-results.txt` | Actual command results and complete passing test output. |

No game engine, room API, public character catalog, public selections, database bindings or owner authorization changes were made in this pass. The v16 counterclockwise/both-end rules and room behavior remain the baseline.

## Validation performed

- Actual supplied handoff-v2 ZIP: importer succeeded; per-file content comparison against bundled research succeeded.
- `node --test tests/*.test.mjs`: **83/83 passed**, versus independently reproduced v16 baseline 74/74.
- `node node_modules/typescript/bin/tsc --noEmit`: passed.
- `node /root/.codex/plugins/cache/openai-curated-remote/sites/1.1.1/scripts/build-site.mjs`: passed.
- `git diff --check`: passed.

Added tests exercise multi-state retention, legacy single-clip migration, crop-change rejection, wrong-draft/contradictory active-state rejection, unsupported dimensions, atomic selected research writes, validation/quota preservation, complete package bytes/settings/state round trips with owner rebinding, package commit, duplicate-identity prevention, compensating rollback, explicit incomplete-rollback errors and existing-crop conflict rejection. Existing gameplay, private projection, host absence, seat recovery, ZIP, crop, speech mock and original-character regressions remain passing.

The repository uses injected storage/canvas adapters and in-memory SQLite for these tests. They do not constitute real browser or production database verification.

## Remaining release gates — not completed or disguised as unit-test success

**Browser acceptance is still blocked.** The supported local preview was retried and failed before becoming healthy because `/site/node_modules/vite/bin/vite.js` is unavailable in the preview runtime. `sites-preview status` reports stopped. No alternate server, browser bypass or public deployment was attempted. No screenshots were captured.

Real browser checks remain required: PNG import → IndexedDB reload → crop/export and independent PNG pixel inspection; portable-package import/export and storage failures; desktop/mobile frame and character preview; keyboard/touch ergonomics; live reduced motion; speech/music listening and real multiplayer tab/closure/recovery timing. These are release blockers.

**CB-005 actual character activation remains incomplete and out of this no-publication handoff.** Release-candidate export is implemented; it is not a published catalog update. Before activating mutable dialogue in rooms, implement and test revision-pinned character/dialogue resolution, retain immutable historical revisions, complete the browser gates, review actual artwork/provenance, and obtain authorization for a specific release. This pass introduces no live publication path.

The new assignment fields are additive for this reader: it accepts legacy assignments. Older v16 readers may reject the added fields under their strict validation; export a backup before using an older studio against new local metadata. Site recovery versions preserve source, not browser-local image/draft backups.

All authorized local Character Builder/research implementation paths reviewed in this pass are implemented and covered at the stated automated scope. Full release acceptance remains gated as listed above; “all implemented” must not be interpreted as production-ready or published.
