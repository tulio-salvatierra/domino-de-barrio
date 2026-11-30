# Storage failure and multi-client revision checks

Baseline: saved Site v22, 03872494d85876a5796abcb9aca6b5bd4e732c1a. Save only. No deployment or character activation.

## Corrections

- IndexedDB image reads wait for transaction completion, rather than resolving at request success. A later transaction abort/error now rejects the read. Mapping errors reject rather than leaving a pending promise. Connections close in success/failure paths.
- A blocked database open rejects with the existing close-other-tabs message, and now closes a connection if that rejected open eventually succeeds; it no longer leaks that connection.
- Portable imports serialize per owner using Web Locks in supporting browsers. The lock encloses validation, source insertion, assignment/draft commit and compensating cleanup. A failed import completes its compensation before a following cooperating import can reuse the source. Without Web Locks, the fallback queue only serializes this JavaScript realm.
- Recheck draft and assignment identities after asynchronous image work, before writing an assignment. Duplicate identities cannot overwrite an existing assignment during the final synchronous stage.
- New client compatibility guard validates room revision references before adopting a response for rendering. Unknown/malformed references produce a Spanish reload/update message and preserve the previously displayed state and seat credentials. The connection guard prevents further actions until a compatible response arrives. Response polling and action/join responses use the check. Nothing submitted by a client can choose the server's character revision.

## Actual browser failure checks

Used a temporary local /storage-qa client harness importing the production storage, package and compatibility functions. All storage data used isolated synthetic owner namespaces, not the owner editor's existing records. The harness temporarily wrapped the IndexedDB factory/connection to abort actual browser transactions after a successful request; wrappers were restored in finally. A bounded StoragePort wrapper threw QuotaExceededError at the draft commit; no disk/quota exhaustion was attempted.

Browser PASS:
1. Real IndexedDB readonly transaction aborted after request success: listArtwork rejected instead of returning success.
2. Real image write transaction aborted after put success: putArtwork rejected; subsequent normal listArtwork returned no image.
3. Two concurrent package imports shared a 1x1 source. The first received an injected quota error at draft commit; actual localStorage assignment and IndexedDB source compensation completed. The second succeeded with one image, one draft and its assignment, with no first assignment left behind.
4. Web Locks was available. Browser tab A held the same owner import lock used by persistPortable. Tab B's actual persistPortable call visibly waited; releasing A's lock let B commit. The browser's own cross-tab lock queue was exercised, not an in-memory mock.

Screenshot of bounded storage/compatibility checks: /private/tmp/domino-storage-revision-qa.png.

## Two browser client histories

Two local tabs exchanged serialized room-shaped snapshots via BroadcastChannel. Both ran the current compatibility code but had different isolated retained histories: one knew only v1; the other retained v1 and a synthetic v2. The v1-only client rejected v2 with CharacterCompatibilityError and the reload/seat-preserved message. The client retaining both accepted showman@1 and showman@2. Synthetic v2 never entered the application active catalog.

A room API regression also submits forged future revision pins during creation, bot fill and match start. Server responses retain authoritative revision-1 pins; subsequent authenticated reads agree and do not expose tokens. Existing stale room-revision/CAS and reconnect tests remain included.

## Automated results and teardown

101/101 tests passed, zero skipped. TypeScript passed. Production build passed after deleting the temporary /storage-qa route. Whitespace check passed. Preview identity plugin was unchanged throughout this turn; the normal seedy fixture was sufficient because the harness used only synthetic data. The temporary test route and fault wrappers are absent from saved source/build. Local server stopped. Production and active revision-1 catalog remain unchanged.

New tests cover request-success/transaction-abort ordering, blocked-open late connection cleanup, concurrent import success, failure followed by serialized successful import, older/newer retained client histories and server rejection of supplied revision selection. Existing incomplete rollback/quota/identity/crop/legacy/room privacy tests remain passing.

## Exact remaining blockers and boundaries

- Web Locks coordinate only cooperating current-version portable imports. Other draft/assignment/image edits and older tabs do not all acquire this lock. Cross-store/cross-tab serializable transactions are not implemented. Without Web Locks, only same-realm import serialization is provided; keep other studio tabs closed for imports in such browsers.
- Abrupt browser/process termination, storage eviction, real full-disk/full-origin quota exhaustion and crashes between the two storage systems remain unverified. Compensation cannot run after process death; a durable recovery journal/single-store transaction would be needed for that guarantee.
- Actual browser blocked-version upgrades and failed cleanup/security-denied removeItem were not induced here. Adapter tests cover those error paths and incomplete rollback reporting, not real-device acceptance.
- The two browser clients used different registry fixtures in a temporary harness. This is not a deployed mixed-build/cache test against a production room service. Old already-published code cannot retroactively acquire this new compatibility guard; any future v2 activation must first ship compatible readers with retained history, then pass real mixed-client/cache/rollback acceptance.
- New custom character selection, runtime use of imported draft artwork, production revision publication and a reviewed revision-2 release remain separate work. The four original numeric identities and gameplay are unchanged.
- Real mobile/Safari audio, touch input, production authentication and target-device storage behavior remain outside these desktop storage checks. Prior mobile viewport and owner-editor reports retain their stated results.

Synthetic QA records from the harness remain in isolated localhost namespaces; none were committed as artwork, copied to the owner library or sent to production.
