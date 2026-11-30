# CB-004B — Crop & Transparency Workshop

Implemented 2026-10-19, starting from saved Site **version 13**, commit `47ebe928343ea61551cdc7d92c68be1b61bca1b9`. Existing recovery **version 12** and starting version 13 remain unchanged. Source was clean before work. Reviewed CB-004A's report, asset Zod metadata/validation, import normalization, owner-partitioned IndexedDB adapter, shared portrait renderer and the owner-only studio integration.

Scope is non-destructive local image preparation. No production deployment, new asset-storage system, paid service, catalog/room modification, sprite frames, per-character asset assignment or asset packages were introduced. CB-004C–E have not begun.

## Implementation

### Visual crop and inspection

The existing asset library now opens a Crop & transparency panel for its selected PNG/WebP. Select crop mode supports dragging a new region, Move crop mode drags an existing region, and a lower-right handle resizes it. Pointer capture supports mouse/touch interaction; coordinates map displayed SVG dimensions back to integer source pixels. Selection/movement clamp to source bounds and retain a minimum 1×1 crop. Keyboard-accessible numeric x/y/width/height controls update the same rectangle and clamp rather than allowing it outside the source. A reset restores the full stored source and original output dimensions.

Inspection offers 1×/2×/4×/8× zoom, scrolling and checkerboard/white/black backgrounds. Zoomed source display uses pixelated rendering for edge inspection. The crop outline/tint is an overlay only; it is never exported. Responsive controls and output layout are implemented for phones but not browser-verified.

The inspector distinguishes **encoded alpha-channel capability** (PNG RGBA/gray-alpha/tRNS and WebP alpha flags) from **actual decoded transparency**. It counts fully transparent and partial-alpha pixels across the source, plus separate perimeter counts. An alpha-capable image whose pixels all have alpha 255 is explicitly labelled fully opaque. Statistics apply to the stored source, not the crop/output. These tools inspect transparency; they do not remove an opaque background.

### Canvas preparation and PNG export

Output width/height are configurable integers up to 4096 per edge, at most 16 megapixels. Lock output aspect ratio to crop computes the other dimension using pixel rounding. This lock is for output dimensions, not a constrained-ratio crop-selection tool. Crops remain freely adjustable.

Transparent padding is an explicit opt-in. Without it, output dimensions must match the crop ratio within nearest-pixel rounding and the crop fills the canvas. With it, a configurable minimum margin and centered contain-fit preserve the crop ratio and leave clear alpha outside the image. An opaque source is not given transparent borders unless this option is enabled. The source's own transparent pixels remain transparent in either mode. Pixel scaling uses nearest-neighbor; no filtering or background removal is performed.

A live canvas uses the same validated geometry/drawing function as export. Its prepared PNG is also shown through the existing CharacterPortrait renderer after a short encoding debounce. The original library/studio previews remain separate and labelled as full-source previews; this milestone does not assign prepared artwork to character definitions.

Export prepared PNG produces a local download named `<source>-prepared.png`. Geometry is validated before decoding/allocation. The export path accepts an integrity-validated local Blob only, never a supplied image URL. It checks decoded dimensions, clears the destination to transparent, draws the requested region, encodes PNG, validates the encoded container/dimensions and rejects oversized (>64 MiB) or failed output. Canvas security/encoding failures, unavailable contexts and null encoder results surface errors. Bitmaps and temporary blob URLs are cleaned up. Source masters are not overwritten.

### Non-destructive settings and reload

PreparationSchema is a strict versioned Zod schema for asset ID, crop and output settings, separate from CharacterDefinition/CharacterDraft. Save preparation settings writes only a `preparation` field on the existing IndexedDB artwork record using the **same** `domino-character-artwork` database, version 1, `artwork` store and owner key. No new database/store or schema upgrade is needed. The stored source Blob, content hash, dimensions, name and other source metadata are retained. Re-importing identical normalized content retains its existing preparation settings.

Saved metadata is revalidated against the source identity/dimensions when the library loads. Reopening that image restores its saved settings. Selection itself is not restored automatically. Reset is local until explicitly saved. Switching images warns about unsaved crop settings; page unload also warns. Settings are not embedded in character draft JSON, and portable packaging remains CB-004E. Browser-profile access/data clearing limitations from CB-004A still apply.

“Original bytes” here means the stored source asset created by CB-004A. That milestone already decodes/re-encodes imports; this workshop never changes those stored source bytes. Keep external artwork masters if original uploaded file bytes must be retained.

## Changed files

| Path | Change |
| --- | --- |
| `lib/character-assets/preparation.ts` | Zod preparation contract, crop/pointer geometry, aspect locking, output layout, alpha capability and decoded-pixel summaries. |
| `lib/character-assets/export.ts` | Validated source decode/inspection, shared canvas drawing and bounded local PNG export. |
| `lib/character-assets/storage.ts` | Save/reload optional preparation metadata on existing records, preserving blobs and settings on duplicate imports. |
| `lib/character-assets/import.ts` | Validate and retain optional saved preparation metadata on stored-asset reads. |
| `lib/character-assets/validation.ts` | Optional preparation type on LocalArtwork; bounded configurable byte inspection limit for larger exported PNGs while retaining the 8 MiB import default. |
| `app/character-builder/crop-workshop.tsx` | Visual crop tools, numeric controls, alpha/edge inspection, canvas options, live/shared-renderer preview, save/reset/export and errors. |
| `app/character-builder/asset-library.tsx` | Reuse selected asset/owner, open workshop, retain saved preparation metadata and warn before discarding edits. |
| `app/character-builder/studio.css` | Scoped responsive crop surface, inspection backgrounds and output preview layout. |
| `tests/load-ts.mjs` | Strip type-only imports before recursive runtime loading, avoiding cycles from shared asset/preparation types. |
| `tests/character-preparation.test.mjs` | Ten new geometry, aspect, alpha, bounds, pixel/export and adapter persistence tests. |
| `docs/character-builder/CB-004B-implementation.md` | This report. |

The shared portrait renderer, public catalog/schema, game engine, multiplayer handlers, voices and owner authorization remain unchanged in this milestone. The existing owner-only route still gates the studio; no server uploads or durable catalog mutation endpoint exists.

## Automated verification

- `node --test tests/*.test.mjs`: **60/60 passed**, including the 50-test CB-004A baseline.
- `node node_modules/typescript/bin/tsc --noEmit`: passed.
- `node /root/.codex/plugins/cache/openai-curated-remote/sites/1.0.2-remix-b.1/scripts/build-site.mjs`: passed.
- `git diff --check`: passed.

New tests cover forward/reverse/boundary selections, movement, displayed-to-source scaling, output aspect locking/rounding, invalid source bounds/dimensions/reference/version, explicit padding/contain layout, JSON settings round trip and alpha/edge classification. A software-canvas test double verifies selected source pixels, nearest-neighbor scaling, preservation of alpha 0/128/255, opaque full-canvas output and explicit transparent margins.

The export pipeline is exercised using a known RGBA source and the software canvas, with an independently encoded PNG inflated afterward to inspect output dimensions and sampled rows. Tests assert original source bytes remain identical, bitmaps close, invalid geometry rejects before decode, and canvas security/null/context failures surface errors. These are **not** browser decoder/canvas tests.

An IndexedDB API double exercises the actual adapter's preparation save/read, owner separation, invalid-write abort, preserved Blob bytes/source metadata and retained preparation on duplicate import. It is **not** real IndexedDB persistence, transaction scheduling, concurrency, quota or reload evidence. Existing legacy mappings, original portraits/dialogue/speech mocks, private projections, reconnection/seat movement, bot assignments, match simulations and layout regression tests remain passing.

## Browser QA — release blocker

At preflight, `sites-preview start /workspace/scratch/00f5bcfa05bf/.sites-checkout` again failed before becoming healthy: `/site/node_modules/vite/bin/vite.js` could not be resolved by the preview runtime. `sites-preview status` reported stopped. No alternate server or public deployment was started.

**Release acceptance remains blocked by unavailable browser QA.** None of the following is claimed verified:

- Import PNG → reload route → restore IndexedDB image and saved preparation settings.
- Real decoded alpha/color values and original four portrait appearance.
- Pointer/touch crop selection, move, resize and numeric synchronization at desktop/mobile widths.
- Browser-generated PNG download followed by independent inspection of actual dimensions, crop pixels and alpha.
- Real shared-renderer preview, crop/canvas visual alignment and alpha edge inspection.
- Browser speech, moods/actions, aura tiers and reduced-motion behavior carried forward from CB-003.
- Real storage quota/abort handling, concurrent tabs and import/export file-dialog behavior.

No screenshots were captured. Passing unit/type/build checks are evidence only for their stated scope, not substitutes for these acceptance checks. Save this version for review only; do not activate artwork in the game until browser checks pass.

## Limits and CB-004C recommendations

- This is a practical preparation panel: one rectangle, lower-right resize, centered contain canvas, optional margins and nearest-neighbor scaling. No freeform masks, automatic background removal, destructive pixel editing, trim algorithm or constrained-ratio crop tool.
- Settings remain per source asset rather than per character draft; multi-variant/per-character assignments belong to CB-004D. Keep working masters and separate future derived variants rather than overwriting sources.
- Source bounds are 8 MiB/4096px from CB-004A. Output can reach 64 MiB under the same dimension/pixel cap; an exported PNG over 8 MiB will not reimport into the current library until explicitly resized or a future import limit is reviewed.
- Restore preview infrastructure and run the blocked browser acceptance cases before adding frame playback. Validate alpha/pixel fidelity on actual PNG/WebP imports, including partially transparent edges.
- CB-004C should reuse these source-coordinate/canvas validation functions for bounded frame rectangles and shared alignment. Define duration/order and playback validation separately, keep motion isolated from rooms, respect reduced motion and preserve source assets. Do not implement frame metadata by copying full images per frame.
- Frame animation, draft artwork assignment, asset packages and any character publication remain deferred. Revision-pinned multiplayer dialogue is still required before CB-005 activates mutable published dialogue.
