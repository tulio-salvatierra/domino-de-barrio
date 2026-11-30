# Character Builder current-source verification

2026-10-22, America/Chicago. Save only; no deployment requested or performed.

## Baseline reconciliation

Requested recovery point v13: 47ebe928343ea61551cdc7d92c68be1b61bca1b9. Retrieved actual Sites repository and inspected CB-002, CB-003, CB-004A and subsequent milestone records. Canonical branch was already v18, 2fe9f4173d1f5b86a210cbd24e1d9f3045a87f5a. Retained v14–18 work rather than replacing the canonical branch with v13. V18 was already deployed by another chat before this session. This session leaves that production state unchanged.

## Existing delivered scope inspected

Research importer bundles 13 original documents, four legacy proposals and 61 candidate phrases. Explicit selected-field adoption creates validated local drafts; original line order, IDs, atlas and voice settings are preserved. Unsupported event proposals remain inert. ZIP checks cover path/integrity/size boundaries. No research code is executed. Original uploaded ZIP was not available in this desktop workspace; bundled adaptation and importer tests were inspected, while earlier original-ZIP verification remains historical evidence only.

CB-004B crop/alpha preparation, CB-004C multi-state sprite editing, CB-004D per-draft assignments and CB-004E portable packages already exist in canonical source. Prior detailed implementation reports remain applicable at their stated scope.

## New correction

Portable package persistence previously captured the draft library before asynchronous image validation/storage. A local save during that interval could be overwritten. Reload the library immediately before the synchronous draft commit and recheck duplicate identity. Regression injects a draft save during image persistence and verifies both drafts survive. This narrows the same-context asynchronous race; it does not promise cross-tab transactions across IndexedDB and localStorage.

## Independently rerun validation

90/90 automated tests passed, zero skipped. TypeScript check passed. Production build passed using the project build script and bundled Node runtime. git diff --check passed. Legacy character and gameplay regressions remain included. No game engine, room protocol, runtime catalog or legacy IDs changed in this correction.

## Browser evidence and precise limits

Portable macOS local preview started successfully at http://127.0.0.1:5173/. The game landing page rendered. Navigating to /character-builder displayed Owner access only for the configured local test identity seedy@sites.test. This verifies the denial UI for that test identity only, not production identity-header security. Local identity is fixed by the checked-in preview plugin; it was not changed to impersonate the owner or bypass authorization.

Owner-authenticated editor acceptance remains unverified: actual IndexedDB reload/quota, PNG/WebP decoding and crop/export pixel fidelity, portable package file dialogs/roundtrip, sprite appearance, mobile touch/keyboard, reduced-motion and audible speech/music. These require an authorized owner preview session. No claim of full browser acceptance or production readiness is made.

CB-005 runtime character activation remains outside this save-only request: immutable revision-pinned resolution/history, artwork/provenance review and release acceptance are still needed. Drafts and candidate exports do not activate runtime characters.
