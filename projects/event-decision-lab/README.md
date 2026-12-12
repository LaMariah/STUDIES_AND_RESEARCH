# Event Decision Lab

A visual decision-support prototype connecting OPM 9500 concepts with hospitality and experiential-event production. All default data are illustrative assumptions. The tool does not query suppliers or make bookings.

![Event Decision Lab overview](cover.svg)

Download `preview.html` for the self-contained interactive review file. Regenerate it with `python projects/event-decision-lab/build_preview.py`.

## What works

- Edit attendance, travel share, nights, budget, transfer tolerance, activation participation target and service window.
- Edit venue hire, room rates, menu rates and activation station costs.
- Evaluate all 216 combinations of three venues, three hotels, two menus, two activation formats and one to six stations.
- Inspect a lowest-cost feasible plan, a shortest-transfer plan and a plan with the most unbooked hotel inventory. These alternatives may coincide.
- Explore stacked costs, nine capacity checks, a seat map, activation flow and throughput, a cost/service scatter plot, fixed-booking stress scenarios and sampled attendance sensitivity.
- Save a plan in browser storage, import/export JSON, and print a decision report.

## Decision model

Choose one venue, one hotel, one menu, one activation and an integer station count. Minimise the sum of the six modelled cost categories subject to the nine checks. Enumeration establishes a minimum only within this finite choice set. The cheapest plan need not deliver an equivalent creative experience: menu and activation quality are not scored.

### Default example, independently reconciled

| Cost | Calculation | EUR |
|---|---|---:|
| Venue | City studio hire | 6,000 |
| Transport | 2 whole buses × 650 | 1,300 |
| Hotel | 51 single rooms × 2 nights × 135 | 13,770 |
| Food and beverage | max(150 × 65, 7,000 minimum) | 9,750 |
| Staffing | (ceil(150 / 25) + 3 station hosts) × 144 | 1,296 |
| Activation | 900 setup + 3 stations × 400 | 2,100 |
| Total | Sum of included categories | 34,216 |

The baseline uses Park hotel, the seasonal menu and Discovery bar. Its 24-minute transfer meets a 25-minute limit. Three stations each complete floor(90 / 3) = 30 sessions, or 90 total, exactly the 60% participation target. The EUR45,000 budget has EUR10,784 slack. One guest uses one slot. All 216 combinations are tested rather than sampled.

### Requirements

Hall seats, reserved hotel rooms, transfer seats, meal covers, staff positions, activation slots, transfer duration, budget and station space must all pass. The hall seat map does not verify layouts, exits or accessibility. The staffing rule is a simplified headcount rule, not a roster or role/shift optimisation.

Travelers = ceil(attendees × travel share). One traveler uses one single room per night and one simultaneous transfer seat. Buses have 40 seats. No vehicle cycles or staggered departures are modelled. Venue minimums apply only to catering. All entered rates represent inclusive model totals; no separate VAT, service, gratuity or currency calculation is applied. Outside these six categories, AV, decor, permits, insurance and other items require an expanded model.

## Scenarios: decisions before and after booking

The selected venue, hotel, menu, activation and station count remain fixed. Initial rooms, meals, buses and staff remain paid. No-action quantities remain at the base booking. Recovery adds up to 15 backup rooms at EUR210 per night, extra buses at EUR650, and meal/staff top-ups at the chosen rates. Supply is assumed and must be confirmed. Lost rooms reduce the hotel's available inventory, not necessarily the purchased block. A loss matters only when remaining inventory is below booked or required demand. Original room charges are retained if booked rooms are lost. The backup room rate includes no different transfer time. Traffic delay applies equally to all rooms.

| Scenario | Change |
|---|---|
| Base | Original brief |
| Growth | Attendance rises 20%, rounded up |
| Room loss | Hotel inventory falls by 15 |
| Catering inflation | Uncontracted per-person catering rate rises 15% |
| Traffic | All hotel transfers add 12 minutes |
| Activation downtime | Service window loses 20 minutes |

Venue capacity, station-space limits and fixed station counts do not increase during recovery. Staff and meal top-ups cannot resolve hall or activation shortfalls. Recovery amounts are incremental to the same shocked no-action case. A pre-booking benchmark permits a fresh choice with advance knowledge, so it is not a post-contract saving. Scenario weights are not assigned and scenario pass counts are not failure probabilities.

The planning input limit is 240 attendees. Scenarios still evaluate a fixed plan above 240, but a fresh planning benchmark beyond that input range is unavailable. The app labels an unavailable benchmark separately from a searched option set with no feasible plan.

## Interpretation

Activation throughput is a deterministic service bound, not a queue or engagement forecast. Unsampled points on the sensitivity graph require recalculation. Costs displayed in charts are rounded for reading. The cost table and exported JSON retain greater precision. Save data are local to the browser. Reset removes the browser save. Exports contain input assumptions and computed results. Imports validate inputs and recompute results, rather than trusting supplied outputs.

## Run and verify

No build tools, service account or external scripts are required. Serve the repository with any static HTTP server and open this directory. Open the page directly for basic use; browser storage policies differ for local files.

```sh
node projects/event-decision-lab/tests/model.test.js
python projects/event-decision-lab/tests/browser_test.py
```

The browser test requires Python Playwright and Chromium. Set `EVENT_LAB_CHROMIUM` for a custom executable. It starts its own local HTTP server and checks real interactions, saved data, export/import, quote editing, invalid imports and responsive widths. Model tests independently reconcile the baseline, bus thresholds, bounded recovery, zero travelers, fixed bookings, capacity failures and state isolation.

Source: OPM 9500 decision models and analytics concepts. Author: Gerusa Souza. This prototype is for review and practical validation, with no claim of market novelty or proven client savings.
