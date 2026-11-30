# CB-004A — Local Character Asset Library

Implemented 2026-10-19. Starting recovery point: **saved Site version 12**, commit `d49de1569c2c90e0084f3ac6d368f4177418caf0`. Version 12 is retained unchanged. Scope: draft-only PNG/WebP asset import, validation, local library and shared-renderer preview. CB-004B–E are not implemented. No publication or deployment.

## Preflight and pending visual QA

Inspected the CB-003 character schema, local draft storage, portrait renderer and existing source. Starting checkout was clean and the Site reported version 12. Existing owner-only route authorization is retained: dispatch-verified ChatGPT identity plus `isDashboardOwner`, with no new upload or mutation endpoint. No public game route, catalog definition, character ID, room protocol, scoring, bot or speech behavior changed.

Retried the supported preview after refreshing ignored checkout-local execution configuration via `configure-execution-profile.mjs`. Configuration selected managed-linux; `sites-preview start` still failed before health check because the preview runtime cannot resolve `/site/node_modules/vite/bin/vite.js`. `sites-preview status` reported stopped. No replacement server or deployment was used. The original CB-003 visual/audio QA remains pending and is a gate before any artwork activation in the public game. No screenshots were captured.

## Delivered workflow

An Artwork workshop panel on owner-only `/character-builder` accepts a single PNG or WebP per import. It shows local thumbnails on a checkerboard, image name, dimensions, size, selected status and remove controls. Selecting an image displays it through `CharacterPortrait` immediately, even before selecting a character draft. Selecting a character below also previews that local artwork with existing mood/action controls. Use draft atlas preview restores the character's original approved atlas crop.

Imported artwork previews use the full image, not a sprite frame or editable crop. Existing crop controls continue to edit the approved atlas definition only. The preview explicitly labels that distinction. Frame alignment, background removal, transparency painting, frame animation editing, per-draft artwork assignments and packaged exports remain CB-004B–E work.

Imports do not alter CharacterDefinition or CharacterDraft. The published schema still rejects blob/data/remote asset references, and all original atlas references/mappings remain identical. Workshop preview accepts only a browser blob URL with bounded integral dimensions. Actual blob URLs are created only from validated library records and revoked on replacement/unmount. No remote URL import field exists.

## Validation and processing

- Input: filename extension, browser MIME, byte signature and encoded format must agree. Only `.png` + `image/png` or `.webp` + `image/webp` is accepted. Empty MIME is rejected rather than guessed.
- Bounds: 8 MiB per input/output image, up to 4096 pixels per edge and 16 megapixels. UI and import utility reject oversized files before reading their bytes; encoded dimensions are checked before decoding.
- PNG: header, chunk containment, required image data/end and complete container checks. APNG animation chunks are rejected. Trailing/truncated containers are rejected. The browser decoder remains responsible for full image/CRC validation.
- WebP: RIFF size, chunk bounds, frame dimensions and extended dimension agreement. One static VP8/VP8L frame is required; animation flags/chunks are rejected.
- Browser decoding verifies actual dimensions against the header. Canvas re-encodes into the same PNG/WebP format, retaining alpha and discarding ancillary metadata. The output is validated again. Decoded bitmaps are closed on success or error. Browsers that cannot re-encode the requested format report failure rather than silently storing another format.
- SHA-256 of normalized bytes supplies immutable asset identity (`asset-<digest>`). Stored metadata is validated with Zod; bytes, MIME, dimensions and content hash are rechecked before a stored image is previewed. Filename display removes path separators, markup delimiters and control characters.
- PNG re-encoding preserves decoded pixel content, but WebP canvas re-encoding uses quality 1 and is not guaranteed pixel-lossless or byte-identical. Keep source masters externally; this milestone is an import/preview foundation, not a final fidelity approval.

## Persistence and limits

Images and metadata use browser IndexedDB database `domino-character-artwork`, version 1, `artwork` store. Each record uses `ownerId:assetId` as key and an owner index. Reads/writes/deletes are owner-partitioned; stored owner identity must match the signed-in owner. Limit: 24 unique normalized images and 64 MiB per owner's library. Duplicate normalized content reuses the same asset key (the latest imported display metadata replaces prior metadata).

Library capacity check and write occur in one readwrite transaction, preventing parallel imports from bypassing the limit. Failed decode, validation, hashing, quota or transaction operations surface an error without replacing the existing selection or reporting save success. Local storage corruption fails closed. If local image storage cannot be opened/read, imports stay disabled rather than overwriting unknown data.

Saved images reload into the library. Preview selection is transient and not restored. Images are **not embedded in draft JSON**, uploaded, synchronized, encrypted, or backed up by saving a Site version. Browser data clearing can remove them. Artwork should retain an external source backup; portable asset-package export is explicitly deferred to CB-004E. An owner gate protects the route, but local browser storage is accessible to people with access to that browser profile.

## Changed files

| File | Change |
| --- | --- |
| `lib/character-assets/validation.ts` | PNG/WebP byte/container inspection, file validation, Zod asset metadata and library bounds. |
| `lib/character-assets/import.ts` | Browser decode/re-encode, SHA-256 identity, integrity validation. |
| `lib/character-assets/storage.ts` | Owner-partitioned IndexedDB library, bounded transactional writes, reload and deletion. |
| `app/character-builder/asset-library.tsx` | Import, thumbnails, selection, local preview, deletion, status/errors and resource cleanup. |
| `app/character-builder/studio.tsx` | Connect local library selection to isolated character preview. |
| `app/character-builder/studio.css` | Scoped thumbnail/checkerboard and responsive workshop layout. |
| `app/character.tsx` | Optional workshop-only blob artwork input to the existing SVG renderer. Numeric runtime adapter unchanged. |
| `tests/character-assets.test.mjs` | Ten new validation, processing, integrity, limits and renderer regression tests. |
| `docs/character-builder/CB-004A-implementation.md` | This report. |

No paid API, AI image service, R2 binding, new server/database table, production migration or durable catalog mutation was added. Images are supplied by the owner; the workshop does not generate concepts.

## Tests and verification

- `node --test tests/*.test.mjs`: **50/50 passed**. Baseline CB-003: 40/40.
- `node node_modules/typescript/bin/tsc --noEmit`: passed.
- `node /root/.codex/plugins/cache/openai-curated-remote/sites/1.0.2-remix-b.1/scripts/build-site.mjs`: passed.
- `git diff --check`: passed.

New tests inspect a static PNG fixture and the actual original WebP atlas; reject mismatched MIME/extensions, SVG, incomplete/trailing containers, oversized files, excessive dimensions and animation markers; verify library capacity and deduplication rules; exercise decode/re-encode success/failure with browser API mocks; verify hash/metadata/owner checks; SSR-render imported artwork through the existing portrait component; prove the published schema remains strict and catalog unchanged; check feature dependencies for absence of upload/room mutations; and verify unsupported IndexedDB is reported.

These tests do **not** perform real browser decoding, alpha/color comparison, IndexedDB transactions/reload, quota behavior, file selection or interactive preview. PNG fixture and WebP header/container inspection are real; canvas/bitmap processing is mocked. IndexedDB success/concurrency paths remain unverified in a real browser. All existing original-character, speech-mock, legacy room, seat/rejoin, private projection, gameplay and layout tests still pass. No audible speech or desktop/mobile/reduced-motion visual checks were completed.

## Next steps and boundaries

1. Restore preview dependencies and complete CB-003 visual/audio checks plus CB-004A real file/decode/alpha/IndexedDB reload/quota/deletion checks at desktop/mobile widths. Record actual results/screenshots before artwork activation.
2. CB-004B can add isolated crop/transparency operations against local source assets, retaining masters and explicit preview versus saved-artwork boundaries.
3. CB-004C should define and validate sprite frame geometry/durations and reuse a separate preview playback path; the current game still uses whole-image motion.
4. CB-004D can design artwork/state references in a versioned draft envelope, while keeping published definitions and numeric rooms compatible. Do not put ephemeral blob URLs into exported draft JSON or room state.
5. CB-004E needs a portable package manifest bundling validated images and identity/provenance, with bounded reimport and reference integrity checks. Current draft JSON exports do not include assets.
6. **Revision-pinned multiplayer dialogue is still unimplemented and remains a blocking prerequisite for CB-005 activation of mutable published dialogue.** No artwork or character publication path is introduced here.
