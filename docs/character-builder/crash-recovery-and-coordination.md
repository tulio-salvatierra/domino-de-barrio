# Crash recovery and coordinated Studio writes

Baseline: saved Site v23, 9e93a05488eda0bb82bbe2a4aa4d009e3e1f987a. Save only; no deployment or character activation.

## Durable import intent and recovery

Before an import changes either store, it writes a strict owner-scoped localStorage journal containing the validated draft, expected assignment, source ID and whether it intended to create the source. Images remain in IndexedDB; the journal does not duplicate image bytes. Failure to write the journal prevents import mutation.

Studio startup recovers a pending journal under the shared write lock before loading drafts. Imports also recover before starting a new one. If no draft commit exists, recovery removes the expected provisional assignment and the newly created source unless another saved draft references it. If the exact draft commit and expected assignment exist, recovery verifies its source exists and clears only the journal. Recovery is repeatable after interrupted cleanup. Corrupt/foreign/conflicting records fail closed and remain for manual repair. A cleanup failure after draft commit explicitly reports that the import was committed; it never rolls back saved data.

All ordinary current-version writes refuse to proceed while a journal needs recovery. Reload the Studio to retry. A conflicting journal is not silently discarded.

## Shared write coordination and conflicts

Current Studio import, draft-save, research adoption, artwork import/removal, crop-save and sprite-save paths use the same owner-scoped Web Lock. Node adapter tests use a same-realm queue; browsers lacking Web Locks fail closed on writes, with a message to export a backup/use a compatible browser. Reading drafts without a pending recovery does not require a write lock.

Draft saves compare the current stored draft with the exact snapshot opened in the editor. Unrelated drafts merge into the latest library; an edited stale draft is rejected instead of overwriting another tab. Sprite saves compare the assignment snapshot and revalidate against the latest image/crop under lock. Crop saves compare latest preparation with the opened baseline. Conflict messages instruct users to preserve edits, reload the Studio and reopen current saved data before merging.

A queued draft save also avoids replacing newer same-view edits when its response arrives; switching to another draft does not replace that selected draft. These changes do not add automatic merging, live collaborative editing or unsaved-edit autosave.

## Actual browser checks

Temporary /recovery-qa page used production journal/recovery/coordination/draft helpers with isolated synthetic owners. No production data or owner library was changed.

1. Wrote actual localStorage journal and assignment plus IndexedDB image, with no draft commit. Closed the tab. A fresh tab ran recoverPortable: result drafts=0, images=0, journal=false.
2. Wrote the same bounded checkpoint with a committed draft but left journal cleanup pending. Closed the tab and reopened. Recovery retained drafts=1 and images=1 and removed the journal.
3. Two real browser tabs loaded the same synthetic draft. Tab A changed/saved its name. Tab B tried a different edit based on the old snapshot and received the conflict error; its unsaved text remained visible. The current saved draft was not overwritten.

This reproduces persisted crash boundaries and new-tab recovery, not a force-killed browser process or physical power-loss test. Browser APIs were not modified in these checks. Screenshot: /private/tmp/domino-recovery-conflict-qa.png.

The temporary test page was removed before production build. Its isolated synthetic QA records remain only on localhost. Preview server stopped; identity plugin unchanged throughout.

## Verification

108/108 tests passed, zero skipped; TypeScript passed; production build passed; whitespace check passed. New regressions cover import intent/image/assignment/commit crash boundaries, idempotent recovery, shared-source retention, foreign/corrupt/conflicting journals, interrupted cleanup retry, journal quota failure before mutation, preservation after post-commit cleanup failure, a common owner writer queue, stale-draft rejection and pending-recovery/unsupported-browser write refusal. Previous storage, client compatibility, legacy character, gameplay, privacy and API race tests remain included.

## Exact remaining blockers and limits

- Already-open older builds do not acquire the new common lock or understand the journal. Close/reload all old Studio tabs before using this workflow. No publication occurred, so live users still run the currently published build until a later authorized release.
- Web Locks support is required for browser writes/recovery. Device/browser acceptance, including Safari private-mode behavior, is not established by desktop local QA. Read/export paths remain available when no journal is pending; malformed data can still require manual backup/repair.
- Journaling coordinates two stores; it is not one atomic cross-store transaction. OS/process power loss, write durability/reordering, origin eviction, user clearing browser data and total device failure are not proven safe. A missing journal or missing committed source cannot be reconstructed without an external portable backup. Disk/full-origin quota exhaustion remains uninduced; bounded injected failure tests are prior evidence only.
- Automatic recovery does not guess around conflicting committed drafts/assignments or corrupt journals. Those remain blocked for manual inspection; do not clear recovery keys blindly.
- Unsaved editor changes, including pending animation edits, are not crash-autosaved. Existing unload prompts and explicit exports remain necessary. No automatic content merge or live storage-event refresh was added; stale writers receive a conflict and must reload/reopen before merging.
- The browser conflict exercise covered drafts. Crop/animation conflict checks and async owner-editor callback integration passed types/build and existing suites but were not exhaustively exercised across real owner tabs in this pass. The native owner page startup recovery path uses the same tested recovery helper; the browser checkpoint exercise called that helper from a temporary fixture rather than claiming production-owner authentication verification.
- Production mixed-build/cache rollout, custom runtime artwork/character activation, physical-mobile input/audio and a reviewed second revision remain separate release work. Original character IDs, active definitions and gameplay rules remain unchanged.
