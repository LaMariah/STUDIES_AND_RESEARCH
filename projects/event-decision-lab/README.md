# Event Decision Lab

One visual planning app, one validated calculation engine, and linked learning sections for OPM 9500 concepts applied to events.

[Open the Lab](https://lamariah.github.io/STUDIES_AND_RESEARCH/projects/event-decision-lab/) · [Learn the model](../event-cost-solver/) · [Advanced case](../event-cost-optimization/)

![Event Decision Lab](cover.svg)

## What was combined

The Lab contributes visual planning, activation throughput and fixed-booking recovery. The working solver contributes flexible supplier options, mixed fleets, dietary/accessibility requirements, supplier restrictions and confirmation labels. All calculation and validation logic now lives in `engine.js`. `model.js` adapts UI state and scenario display to that engine. The old `event-cost-solver/solver/` URL opens the same app with the convention preset, and its Node entry re-exports the shared engine. The guide is a linked learning companion whose figures are generated through the same engine.

The historical Evolutionary case remains a separately scoped advanced case study. It is not another app and its heuristic result is not a global optimality proof.

## Two examples, separate assumptions

| Preset | Base scope | Lowest-cost passing plan |
|---|---|---:|
| Hospitality + activation | 150 guests, 34% travelers rounded up, two nights, 60% participation target | EUR34,216 |
| Convention guide | 150 guests, one traveler per three attendees rounded up, two nights, no activation | EUR44,200 |

Their cost difference is not a saving. Rates, capacities and service packages differ. The convention also reproduces the current EUR46,200 and nearby EUR49,900 alternatives. Its original traveler ratio is retained when attendance changes. Editing the traveler percentage explicitly replaces that rule. The fixed-traveler option is also preserved on imports.

## Using the app

Choose a preset. Edit the brief and supplier rates/capacities. Required setup hours, accessible rooms, wheelchair spaces and vegan meals have dedicated fields. Additional dietary categories, supplier restrictions, availability, routes, role ratios and formats are supported through the documented input JSON. Supplier confirmation labels appear beside the recommendation. No supplier data are fetched or verified automatically.

Save inputs in the browser, export/import a JSON plan, or print the decision report. The importer accepts the previous Lab envelope and the working solver input format. Imported output values are ignored and recalculated. Blank optional supplier capacities mean unknown rather than zero. Missing information for a required check blocks an unqualified recommendation.

Budget and transfer-time limits have explicit on/off controls. Turning off a limit changes the model and does not establish operational suitability. The convention has no activation, so participation controls are disabled. The hospitality preset demonstrates activation planning.

## Shared calculation model

Enumerate one venue, one hotel and one caterer, plus one activation format and an allowed integer station count where applicable. The hospitality preset has 216 combinations. The convention has nine combinations, six rejected by pairing restrictions. The engine supports up to 20,000 combinations and bounds input collections to prevent runaway browser searches.

Cost categories are venue, transport, hotel, catering, staffing and activation. Mixed vehicle counts are found using bounded dynamic programming. Fleet availability is respected for each transfer leg. Each leg carries all travelers; vehicle scheduling and driver hours are not modelled. A zero-leg plan has no transfer-seat requirement. Venue and caterer minimums apply to catering. Standard room cost is organiser-paid in these presets. Monetary category totals are rounded to cents.

Checks include hall seats, hotel rooms, whole-vehicle seats, meal covers, supplied catering/dietary capacities, setup hours, accessibility, supplier pairing/availability, staff quantities, activation throughput and station space, route duration and budget when required. Only checks shown in the result are implemented. A passed model is not a safety, accessibility or supplier-availability certification.

The minimum applies only within the defined finite options. Menu and activation quality are not scored. More expensive creative formats are not assumed equivalent to cheaper ones.

## Planning and recovery

Pre-booking benchmarks choose anew under each scenario. Fixed-booking comparisons retain the selected venue, hotel, caterer, activation, station count and paid base quantities. Recovery can add up to 15 assumed backup rooms at EUR210 per night, fleet seats within the selected venue's remaining inventory, and meal/staff top-ups at selected rates. Original room nights remain paid. No venue/format switches occur. A gap beyond the permitted backup stock remains unresolved.

Hotel loss reduces available inventory, not necessarily the reserved block. Additional catering inflation is an assumed uncontracted exposure. Backup rooms have the selected route-time assumption. Availability requires confirmation. No cancellation fees, timetable, driver shift, staff roster or queue simulation is implemented. Scenario counts are not probabilities.

The activation chart shows theoretical service completions, not observed participation, queues, leads or revenue. The attendance curve is sampled at 10-person intervals from 20 to 240; unsampled levels require recalculation.

## Files and verification

- `engine.js`: shared validation, fleet sizing, costing, feasibility and pre-booking scenarios.
- `model.js`: UI adapters, preset conversion and fixed-booking scenario configuration.
- `app.js`, `index.html`, `style.css`: the one visual interface.
- `convention-example.json`: canonical convention teaching data.
- `build_preview.py`, `preview.html`: generated self-contained review file, with both datasets embedded.
- `../event-cost-solver/build_learning.js`: generates teaching figures using the engine.

```sh
node projects/event-decision-lab/tests/model.test.js
node projects/event-decision-lab/tests/shared-engine.test.js
node projects/event-cost-solver/solver/test.js
python projects/event-decision-lab/tests/browser_test.py
python projects/event-decision-lab/tests/consolidation_browser.py
node projects/event-cost-solver/build_learning.js
python projects/event-decision-lab/build_preview.py
```

Browser tests require Python Playwright and Chromium. Set `EVENT_LAB_CHROMIUM` for a custom executable. Tests cover both datasets, independent arithmetic, mixed-fleet results against exhaustive reference calculations, missing information, negative/malformed inputs, saved/imported data, old routes and responsive layouts. All defaults are illustrative, not client results.
