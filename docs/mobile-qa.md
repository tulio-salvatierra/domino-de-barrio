# Mobile browser review

Baseline: published version 34, 2026-10-30. Changes saved without publication.

Found and fixed: 36px-wide tile targets; 27px-high header controls; narrow board caused by side-seat gutters; turn guide disappearing while choosing tiles; endpoint controls too wide on phones. Added a scrollable enlarged public-table dialog with native modal isolation, Escape/close, and focus restoration. Phone rack scrolls horizontally to preserve target size. No engine, transport, or pacing changes.

Verified in two desktop browsers with phone-sized viewports, not physical devices: 320x740, 360x800, 390x844, 430x932, 844x390. No page horizontal overflow. Tile targets 44x80px; header controls >=44px high; both endpoint buttons 171x48px at390px. Board usable width grew from262px to360px at390px. Modal horizontal keyboard scrolling and close/focus return passed.

Normal two-human/two-bot local room18ER1VV: mandatory double-six opening; manual1-6 selection with two endpoint choices; four further human plays across both clients. Human tile displayed during the observation phase with play controls unavailable, followed by counterclockwise next player. No protocol issues recorded. Production baseline room0B0AKPA also exercised five human moves. No full100-point match or rematch repeated in this mobile pass.

147 automated tests passed; TypeScript passed. Build verified during packaging. Evidence and screenshots are in the task workspace mobile-qa folder. Native touch gestures, iOS Safari and Android browser behavior still need physical-device validation.
