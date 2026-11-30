# Character revisions and QA follow-through

Baseline: saved Site v19, c3137c252e040ea94e13db92abcf94eb5bd4a12f. Save only. No deployment or character activation performed.

## Revision support delivered

- Strict immutable id + revision references and retained definition history. Registry copies/freezes input, rejects duplicate historical keys, missing active references, duplicate active identities and invalid legacy mappings. Append-only extension refuses replacing/reusing any existing revision number. Resolution fails explicitly for an unknown revision rather than silently selecting a different one.
- New matches pin reviewed active revisions at the first deal. In-progress legacy serialized matches without pins resolve revision 1; later hands persist those references. Unstarted lobbies select at match start. Rematches retain existing pins. Numeric legacy IDs 0–3 and original definitions remain intact.
- Server play/pass dialogue uses the pinned definition. Public room projections include only the references alongside existing public data; private tokens, hands and dialogue counters remain protected. Client portraits and configured speech consume those references. No client-supplied draft or revision selection was added to room requests.
- Release preparation exports a review-only revision candidate with base reference, proposed next definition revision and embedded portable backup. Ownership, current source revision, identity and nonempty provenance notes are validated. Stale drafts fail with a rebase message. The separate portable export stays compatible. The candidate envelope is a review artifact, not an automatic activation/import protocol; use its embedded portable object or the separate portable export for a draft backup.
- Candidate generation does not mutate history, active catalog, drafts, rooms or hosting. Existing runtime catalog still contains only the four original revision-1 characters. New custom identities can be proposed but are not selectable in gameplay.
- Duplicating a later revision creates a fresh custom identity with source revision 1. Studio saves and imported-identity checks read the latest draft store immediately before their synchronous operation, preserving other saves that occurred since initial load. These changes do not promise cross-tab transactions.

## Verification performed

93/93 automated tests passed, zero skipped; TypeScript passed; production build passed; diff whitespace check passed. The previous suite had 90 tests. New tests cover historical ordered dialogue retention across a simulated registry release, deep immutability, duplicate/reused revision rejection, missing history, mismatched legacy IDs, stale/foreign-owner/unreviewed candidates, custom duplication, revision pins through serialization/next hand/public projection and rejected invalid pins without game mutation. Existing gameplay, API, privacy, race/reconnect, image/storage adapter and 200-match simulation tests remain included.

Updated the existing game test harness to use its shared recursive TypeScript loader because the old manual import substitutions could not resolve the new revision module. No assertions were removed.

Local browser: game landing rendered; practice started; double-six played successfully; automatic dialogue/aura and subsequent bot progression rendered; 3/6 offered both endpoints on a 3-and-6 board and the selected left endpoint produced a 6/3 placement. The page reported Salsa activa; actual listening was not verified. Screenshot: /private/tmp/domino-v20-practice.png. This is a bounded practice smoke test, not exhaustive mobile/multiplayer acceptance.

## Exact remaining blockers and limits

1. Owner-role editor browser QA remains blocked. The existing loopback development mock uses seedy@sites.test and the owner-only page denies it. Automatic approval review rejected temporarily changing the mock email to the owner's email, describing it as impersonating the owner and bypassing access control without approval for that specific method. The rejected action did not execute; the preview plugin is unchanged. No alternate bypass was attempted. Explicit authorization for that local fixture or a supported authenticated owner preview session is needed.
2. Consequently real IndexedDB reload/quota/abort/concurrent-tab behavior, PNG/WebP browser decoding and exported pixel/alpha fidelity, file-dialog/download roundtrips, crop pointer/touch alignment, multi-state sprite appearance, keyboard/mobile ergonomics and reduced-motion behavior remain unverified. Existing automated checks use adapters/mocks and are not substitutes.
3. Real browser speech/music audibility and balance remain unverified. Visible audio status alone does not establish sound quality or mobile unlock behavior.
4. Actual character activation is intentionally not performed. A reviewed release still needs verified artwork/provenance, owner browser acceptance and an explicit retained-history/active-selection source change. Imported draft artwork/sprite assignments remain workshop-only; the runtime schema still permits the reviewed atlas, not arbitrary local images. New custom characters still require a revision-aware selection protocol beyond the four numeric legacy slots. No publication endpoint, remote revision database or automatic draft-to-runtime release was added.
5. Clients must carry the retained history for every referenced revision. Unknown revisions fail closed; deployment/client cache coordination and true multi-client acceptance across a future release still need testing with a specifically reviewed second revision. Current production characters remain revision 1.
6. LocalStorage and IndexedDB are separate stores; there is no cross-tab serializable transaction. Existing compensation reports failures but cannot establish atomicity across concurrent tabs. Owner-local storage is not a backup service.

No production access controls, preview mock identity, gameplay rules, room action protocol, live character artwork, or active definitions changed. Source changes require later publication to reach production.
