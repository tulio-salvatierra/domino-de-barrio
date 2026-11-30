# Owner browser QA — desktop local preview

Baseline: saved Site v20, 192b353449212fc941b2022eb2d64803006795d3. Save only; no deployment or character activation.

## Authorized identity fixture and restoration

The user explicitly authorized temporarily using their email in the local preview simulated identity. Only the development plugin localEmail constant was changed; local user ID remained local_seedy. No real sign-in credential, production identity or access policy changed. After QA the server was stopped and the original plugin restored byte for byte. git diff --exit-code -- build/sites-vite-plugin.ts passed before build/package. Restart log confirmed seedy@sites.test. A final browser denial recheck could not complete: the stopped-server error page became a data URL rejected by browser URL policy. No bypass was attempted. Source restoration and restart log are verified; final denial browser result is not claimed.

This is owner-role simulation, not validation of production identity-header authentication.

## Actual browser results

- Owner Studio rendered with the authorized simulated email.
- Selected exactly one supported research phrase; creating a draft saved it separately and appended it after the eight original Showman slam lines. Unsupported event controls were disabled; all selections initially off. Published identity/legacy index stayed showman/0.
- Imported generated 8x8 PNG fixture through the real file chooser. Browser displayed 16 transparent pixels, 16 partial-alpha pixels, and matching perimeter counts.
- Changed output width from 8 to 16; locked aspect ratio updated height to 16. Saved preparation, exported PNG using the real download flow. Independent Pillow inspection of the downloaded file confirmed 16x16 with alpha counts 0:64, 128:64, 255:128 and expected sampled colors. Fully transparent RGB becomes zero through canvas; visible red and partial-alpha red remained intact. No claim of preserving hidden RGB under alpha zero.
- Generated 2x2 sprite grid on the prepared 16x16 image. Saved idle; started playback and observed the selected frame advancing. Manual Reduce motion disabled playback. Saved slam separately; UI retained idle and slam.
- Saved draft name, a level-1 phrase and explicit QA-only license/approval notes. Browser export contained legacy ID 0, nine original-plus-selected lines, the tier phrase, source image bytes, 16x16 preparation and both clips.
- Exported revision candidate through the real download flow. Independent JSON inspection confirmed base showman@1, proposed revision 2 and activation review-only, with embedded portable backup.
- Reloaded route: real browser LocalStorage restored the draft; IndexedDB restored the image. Reopening the draft restored both clips and tier text. Reopening the image restored 16x16 preparation.
- Reimported the downloaded portable JSON through the file picker. A second draft was saved with both animation states. The imported draft retained dialogue/crop/identity; existing artwork was reused. No runtime character was activated.
- Set frame width to 99: browser showed frame-outside-image error and disabled save/play. Restored width 8.

## QA-discovered corrections

Selecting artwork previously cleared the in-memory saved assignment even when choosing the same image, and switching away/back did not restore it. A subsequent state save could replace retained clips. The selector now ignores same-image selection and validates/restores the persisted assignment when returning to its image. Errors leave the current selection intact. Actual browser regression switched to the empty selection and back: idle and slam returned with the saved slam selection.

Added explicit accessible names for Artwork, Frame and Animation state. The browser locator for exact Artwork now resolves. Updated obsolete artwork-library text that said assignment/packages were future work.

## Automated verification

93/93 tests passed, zero skipped; TypeScript passed; production build passed; diff whitespace check passed after restoring the identity fixture. No new source-string-only tests were added for UI edits; the regression above exercised the actual browser.

## Evidence and test data

Screenshot: /private/tmp/domino-owner-qa.png. Generated fixture: /private/tmp/domino-qa-alpha.png. Actual browser downloads: /Users/tuliosalvatierra/Downloads/domino-qa-alpha-prepared.png, showman.portable.json and showman.release-candidate.json. These are synthetic local QA artifacts, explicitly not approved for activation. Two QA drafts and one image remain in the localhost local_seedy browser store; they were not copied into production or committed as artwork.

## Exact remaining acceptance limits

- Real mobile/touch and responsive-device acceptance; pointer crop drag/resize and exhaustive keyboard focus were not exercised. Numeric crop/output and native keyboard selector operation were exercised.
- Real WebP decoder/export acceptance was not repeated; this session used a PNG alpha fixture. Arbitrary production artwork and multi-frame visual alignment need their own review.
- Device prefers-reduced-motion changes were not toggled in browser; manual reduced motion was tested. Speech/music audibility, voice availability and mobile audio unlock require listening on target devices.
- Real quota exhaustion, IndexedDB transaction aborts and concurrent-tab writes remain unverified in browser; adapter tests do not establish cross-store or cross-tab atomicity.
- Hot reload emitted React multiple-renderers context warnings in the development server. No failed flow was observed, but a clean production owner-session acceptance run remains advisable; the production build passed.
- Runtime activation remains a separate reviewed release. Candidate export does not activate imported artwork, custom characters or revision 2. Future mixed-client/cache and historical-reference acceptance still needs a specifically reviewed second revision. Production remains unchanged.
