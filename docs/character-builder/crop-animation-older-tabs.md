# Crop/animation conflicts and older-tab compatibility

Baseline: saved Site v24, 6cef876090259ffbab65a0223b111c230edd1d0a. Save only; no deployment or character activation.

## Corrections

Extracted shared commitPreparation and commitAnimation helpers used by the actual workshop components. They acquire the common owner Studio write lock, validate current storage and reject stale edits. Crop compare-and-save now checks the expected preparation inside the same IndexedDB readwrite transaction, closing the gap between an earlier read and the write. Animation save checks the exact stored assignment both before and after asynchronous source-image validation, so an edit arriving during that await cannot be silently overwritten. Changed crop snapshots and removed images fail without changing the assignment.

Added a strict owner-scoped writer compatibility record, ddb-studio-writer-v1:<owner>. Current writer version is 1. Before any coordinated write/recovery, requireStudioWriter checks the record and raises its minimum monotonically when appropriate. A client below that floor, or a malformed/unsupported record, fails closed. Studio observes cross-tab storage events for this key and shows a newer-version message while retaining in-memory edits for export. It does not reload or discard edits automatically. An advisory tells users to close/reload older Studio tabs before editing.

Future breaking writers must use the SAME shared lock and compatibility key, raising the minimum before writing incompatible data. Rollback must not simply lower/delete the floor; compatible software or an explicitly reviewed migration is needed. This is cooperative compatibility coordination, not an authentication/security boundary against arbitrary same-origin code.

Corrected desktop error-text contrast; the previous dark red on the error panel was difficult to read.

## Actual two-tab browser checks

A temporary localhost /conflict-qa page mounted the real CropWorkshop and SpriteWorkshop components against isolated synthetic owner records, using a validated 1x1 PNG prepared onto an 8x8 canvas and a saved idle clip. It did not use or modify the owner's editor library or production assets.

- Both tabs loaded an 8x8 preparation. Tab A saved 16x16. Tab B attempted 24x24 from its older baseline and displayed Settings were not saved / Crop settings changed in another tab. Its pending 24 value remained visible. The fixture's stored output was restored to 8x8 before animation checks.
- Both tabs held a saved 160ms frame. Tab A saved 200ms. Tab B attempted 240ms and displayed Animation changed in another tab, retaining 240 in its editor instead of overwriting the first save. Screenshot: /private/tmp/domino-crop-animation-conflicts.png. Screenshot was retaken after the error-contrast correction.
- In a separate synthetic compatibility namespace, writer 1 first saved. Tab B then simulated a future writer by raising the minimum to 2 under the same Web Lock. Tab A received the storage-event warning and its next writer-1 save was blocked with the reload-all-older-tabs message. No live catalog or real owner compatibility floor was raised to 2.

The test page's simple reload control did not reliably remount unchanged crop props because React could batch the fixture's unmount/remount. That fixture control is not shipped and is not counted as a Studio reload acceptance check. The crop conflict was verified before restoring its source; animation checks used the separately loaded unchanged assignment snapshots.

## Verification

113/113 automated tests passed, zero skipped; TypeScript passed; production build passed; whitespace check passed. Added tests cover monotonic writer floors, malformed records, namespace isolation, stale crop baselines, transaction-level crop compare-and-save, stale animation baselines, edits arriving during image reads, changed crop and removed source. Existing journal recovery, quota/rollback, writer coordination, legacy character and gameplay/API regressions remain passing.

Temporary QA route removed before build; preview stopped. Identity plugin unchanged throughout. Synthetic data remains only in localhost QA namespaces. Production, original numeric character IDs and active revision-1 catalog remain unchanged.

## Exact remaining blockers and limits

1. Tabs running code from before the compatibility protocol do not check its record and cannot be retroactively prevented from writing. Close/reload every old Studio tab before rollout/use. The new advisory is honest about this; there is no reliable detection or remote shutdown of unknown idle legacy tabs.
2. Future-version test raised a synthetic record to 2 using the current helpers; it was not an actual cached/deployed future build or a production mixed-version rollout. Older/newer software, caches and a rollback must still be tested with a specifically reviewed release. Production has not received these saved changes.
3. The actual workshop components were tested in isolated local fixtures. The owner-only page's compatibility banner is wired to the same checker/storage-event pattern and passes types/build, but a real production-authenticated owner session was not exercised here. No identity/access policy was changed.
4. Crop transactions protect against stored baseline changes, and animation has a second prewrite check, but arbitrary legacy/uncooperative localStorage writers can still race after that final check. LocalStorage has no compare-and-swap transaction; a common single-store versioned transaction/migration would be needed to cover that case completely.
5. Power-loss durability, origin eviction/data clearing, actual full-disk quota, physical mobile/Safari behavior, unsaved-edit crash recovery and live revision activation retain the previous reports' limits. Journaling is recovery logic over two stores, not a claim of atomic durable cross-store commits.
6. Conflicting edits are rejected, not auto-merged. Preserve/export edits, reload the Studio and reopen current saved records before merging. Do not erase a compatibility floor or recovery journal merely to bypass a warning.
