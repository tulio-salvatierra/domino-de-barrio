# Mobile-size and revision checks

Baseline: saved Site v21, 53b8f54696aadf76e1ffdd5a5901c5231f149e67. Save only. No deployment or character activation.

## Responsive browser results

Used the supported browser viewport override at 390x844, 320x740 and 768x1024. Continued the previously explicitly authorized owner-email simulation in the loopback development plugin; production identity/access never changed. Restored that plugin byte for byte and stopped the server before building. Verified git diff --exit-code on the plugin. Reset the browser viewport override before teardown.

- Initial 390px editor had no page overflow but 46 buttons shorter than 44px. Updated controls to at least 44px high for narrow layouts and coarse pointers, with 16px form text, larger checkboxes and minimum-width-safe grid columns. After the change, browser measurements showed zero short buttons at 390px and 768px.
- DOM measurements at 320px, 390px and 768px confirmed document width equals viewport width and no inputs, selects, textareas or buttons extend beyond the page. Large zoomed crop artwork stays within its intentionally scrollable inspection area; 2x zoom at 320px did not increase page width.
- Phone action toolbar now uses two columns, avoiding broken mid-word labels. Native Save Draft succeeded at 390px. Screenshot: /private/tmp/domino-mobile-qa.png.
- Crop pointer selection at 320px using the real pointer drag from source coordinate (1,1) to (6,6) produced x=1, y=1, width=5, height=5. Restored the fixture's original 8x8 crop/16x16 output afterward without altering the source image.
- Tiny image QA uncovered an oversized resize handle covering the whole fixture. Capped the handle to one fifth of the shortest source dimension so ordinary selection remains available; retained the existing scale behavior for larger images.
- Added explicit accessible names to inspection zoom and background selectors. Inspection zoom now works through the exact named browser locator. Focus outline and narrow-screen error contrast were improved.

These are desktop browser viewport tests with mouse/native keyboard input, not touch-device emulation or physical iPhone/iPad acceptance. The browser preview used previously saved synthetic QA drafts/artwork, not live character assets.

## Revision correction and regression coverage

Previously only deal checked the pin-array length, and dialogue could silently resolve revision 1 for a missing/null seat reference. Added full-table pin validation shared by deal and dialogue/play resolution: exactly four strict references, matching legacy identities and known historical revisions. Invalid pins fail before game state/counters mutate. Pin computation validates first, then assigns the entire set, avoiding partial migration.

New registry-level release/rollback test creates an isolated reviewed-v2 fixture without activating it in the application's static catalog. New matches select v2; old in-progress matches without pins retain v1; serialized v1 pins remain v1 after a v2 release. A rollback selects v1 for new matches while a previously pinned v2 match still resolves v2 from retained history. Omitting v2 history fails explicitly. This checks the actual pinning helper used by the engine, not a deployed mixed-client browser release.

Additional tests cover partial arrays, null entries, invalid revision numbers and wrong legacy identity; nextDialogue and deal both reject them without mutating state. Existing 200-match simulations, room/API concurrency/privacy/reconnection, character, image and package tests remain included.

## Validation

95/95 tests passed, zero skipped. TypeScript passed. Production build passed after restoring the identity fixture. Diff whitespace check passed. Active catalog remains the four original revision-1 characters; no new phrases/artwork were activated.

## Exact remaining limits

1. Physical Safari/iOS/Android touch behavior, on-screen keyboard, device rotation, file picker behavior, audible voice/music and mobile audio unlocking still need real-device acceptance. Viewport width alone does not establish those results.
2. Pointer select was exercised at narrow width; exhaustive drag move/resize, pointer cancellation, multi-touch and screen-reader/keyboard journeys remain unverified. Automatic device reduced-motion changes were not toggled; prior manual reduced-motion browser check passed.
3. Browser quota exhaustion, real IndexedDB abort/concurrent-tab cases and cross-store atomicity remain unverified. Existing compensation and adapter tests are not serializable cross-tab storage.
4. Future revision activation still needs a specific reviewed release, retained history, and real mixed-client/cache/rollback acceptance. This session tested isolated v2 release/rollback logic, without changing the static active registry or publishing. Custom character selection and runtime use of imported local artwork remain separate integration work.
5. Real production authentication is not tested by an owner-role local fixture. The development identity was restored in source; this session did not claim a new production authentication test or repeat the previously blocked final browser denial check.

The previous owner-browser report remains evidence for PNG pixel/alpha verification, reload, sprite persistence and actual portable-package roundtrip. The remaining limits above are not implied passed by the 95-test result.
