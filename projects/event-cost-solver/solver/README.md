# Event Cost Solver: working tool (first version)

The visual guide in the parent folder teaches the model. This folder runs it. Enter your options, and the tool rejects every plan that fails a hard requirement before it compares price.

Open `index.html` through any static server (or the published site), or run it from a terminal:

```
node cli.js example-input.json          # readable report
node cli.js example-input.json --json   # full results for other tools
node test.js                            # 12 checks, no dependencies
```

## Plan

### Inputs

| Area | Fields |
|---|---|
| Event | attendees, travelers or attendeesPerTraveler, guestsPerRoom, nights, catering services, optional budget, dietary counts, accessible rooms, wheelchair spaces, setup hours needed |
| Venues | hire fee, hall capacity, allowed hotels (transfer routes), allowed caterers, setup hours, wheelchair spaces, staff travel surcharge, transfer legs and vehicle types (seats, cost per trip, number available) |
| Hotels | nightly rate, rooms available, accessible rooms |
| Caterers | cost per cover, maximum covers per service, minimum spend, dietary meals they can supply |
| Staffing | roles with attendees per staff member, cost per staff member, minimum headcount |
| Scenarios | attendance change, catering rate multiplier, hotel room reduction, vehicle cancellation, reduced setup time |

Every venue, hotel and caterer carries a status: confirmed, estimated or assumed. The recommendation lists every input in the winning plan that is not confirmed.

### Constraints checked

1. Hall seats cover attendees.
2. Hotel rooms per night cover travelers, at the stated occupancy.
3. Whole vehicles cover every traveler on every transfer leg. The solver picks the cheapest vehicle mix per leg from the fleet actually available.
4. Catering covers and each dietary count fit what the caterer supplies.
5. Accessible rooms and wheelchair spaces meet the stated need.
6. The hotel sits on the venue's transfer route and the venue allows the caterer.
7. Setup hours and supplier availability.
8. Budget, when set, is a hard limit.

### Outputs

The lowest-cost feasible plan and the next best, a cost breakdown by category, cost per attendee, savings against the baseline, budget remaining, binding limits (zero slack), and unconfirmed inputs. Every rejected plan is listed with the exact shortage, for example "Hotel rooms per night: 51 needed, 50 available (1 short)". When nothing passes, the tool shows the closest plans and what each needs. Each scenario is re-solved and reports whether the baseline plan still holds.

### How feasibility comes before price

The solver evaluates every venue, hotel and caterer combination, runs all checks, and only then sorts by total. A failing plan keeps its cost visible for reference but never enters the ranking. The tests prove this: at 151 attendees the cheapest plan fails on hotel rooms and does not win.

## Verification

The example input reproduces the visual guide and the December 2026 audit: totals of EUR 46,200, 49,900 and 44,200, the lower hire fee venue failing at 151, the current hall binding at 160 and failing at 161, and the nearby venue as the only survivor at 180 attendees, under the hotel shortage, and after losing one coach.

## Assumptions in this version (to confirm)

- One venue, one hotel and one caterer per plan. Split hotels and split sites come later.
- Every transfer leg carries every traveler. Per-departure passenger lists come later.
- Catering cost is attendees x services x cost per cover, or the minimum spend if higher.
- Staff headcount scales by attendees per role, rounded up. "Staff travel surcharge" is a flat venue-specific cost for getting staff to a remote site.
- Full enumeration is exact and fast for tens to low hundreds of combinations. Larger searches need an integer programming solver.
- Program timing, driver hours, staff shifts and cancellation or switching fees are not modelled yet.

All example figures are illustrative teaching inputs, not supplier quotes or client results.
