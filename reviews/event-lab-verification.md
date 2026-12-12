# Event Decision Lab verification

Checks completed for the review draft:

- Independent arithmetic reconciliation of the default EUR34,216 plan.
- Enumeration of 216 distinct combinations and minimum-cost selection among feasible plans.
- Whole-bus threshold at 40 and 41 riders, plus the zero-traveler case.
- Fixed bookings retained under growth, bounded backup-room recovery and unresolved venue/activation shortages.
- Activation downtime, impossible budget, invalid inputs and state immutability.
- Real Chromium interaction checks for attendance, quote changes, impossible plans, local save/restore, JSON export/import and invalid imports.
- Responsive layouts at 360, 768 and 1440 pixels, without page overflow.
- SVG text bounds checked at mobile width, without clipped chart labels.
- No JavaScript page errors during the interaction checks.
- Historical baseline USD194,923.05 and best-found USD185,368.36 reconciled from source by cost category.
- Historical workbook regenerated with corrected Solver explanations and objective labels. No new Excel Solver search or global-optimality claim.

Reproduce model checks with `node projects/event-decision-lab/tests/model.test.js`. Run the browser checks with `python projects/event-decision-lab/tests/browser_test.py`, using Python Playwright and Chromium. The `EVENT_LAB_CHROMIUM` environment variable selects a browser executable. Run `python reviews/verify_legacy_model.py` for the historical category reconciliation.

Screenshots are review evidence, not evidence of supplier availability or delivered client results. Operational validation with actual quotes, schedules and service requirements remains the next product step.

## Unified application verification

The combined review draft routes both UI presets, the CLI compatibility entry and generated learning figures through `projects/event-decision-lab/engine.js`. Existing twelve working-solver regressions and original Lab model tests pass. New regressions reject malformed lists, null records, negative legs, negative dietary counts, negative prices and invalid scenarios. Missing required setup/accessibility/route data block recommendations. Fleet dynamic programming is cross-checked against exhaustive enumeration for passenger counts 0 through 90. Cancelled booked-fleet seats are removed while committed charges remain paid.

Chromium integration checks cover both presets, traveler-rule editing, unknown-to-known supplier information, the legacy redirect, preserved lesson anchors and responsive chart bounds. A standalone HTML smoke check confirms both embedded datasets work without a server. The original browser save/import/export tests remain available.
