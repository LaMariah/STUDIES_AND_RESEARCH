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
