# Event Cost Solver Planning Specification

An event cost model for comparing venue, transport, hotel, food and beverage, and staffing as one delivery plan. The aim is to find the lowest-cost feasible combination while preserving agreed service standards and arrival deadlines. It is the written companion to the [interactive visual guide](https://lamariah.github.io/STUDIES_AND_RESEARCH/projects/event-cost-solver/). Sections that mention a chart or simulator refer to that guide.

## Decision brief

Start with a three-day convention. Fix the program, guest groups, service standards, and budget before selecting suppliers. Compare the current plan with alternative combinations, then test attendance and disruption scenarios. The first version supports a producer’s decision and records the assumptions behind each recommendation.

## Decision flow diagram

Inputs describe the event. Decision variables describe the choices. Constraints reject plans that fail requirements. The objective compares the cost of the remaining feasible plans.

```mermaid
flowchart TD
 A["Inputs: guests, dates, quotes"] --> B["Choose venue, hotel and catering"]
 A --> C["Assign vehicles and staff"]
 B --> D{"All requirements met?"}
 C --> D
 D -->|No| E["Reject or revise plan"]
 D -->|Yes| F["Compare total delivery cost"]
 F --> G["Lowest cost among feasible plans"]
```

Feasible means every hard requirement holds. Optimal means the lowest cost among all feasible choices represented in the model. A low quote alone proves neither.

## Inputs and decisions

| Area | Required inputs | Decisions |
|---|---|---|
| Venue | Date availability, room capacities by layout, hire fees, access hours, setup and breakdown time, AV and furniture inclusions, catering restrictions | Select venue and rooms, assign sessions, choose rental extras |
| Transport | Passenger groups, flight arrivals, travel times, vehicle capacities, trip fees, driver hours, loading time, accessibility | Select vehicles, assign passengers, schedule trips and backup capacity |
| Hotel | Guest arrival and departure dates, room types, nightly rates, block limits, attrition terms, distance to venue | Allocate room nights by hotel and guest group, choose room blocks |
| Food and beverage | Attendance per service, dietary counts, menus, minimum spend, package tiers, service fees, preparation capacity | Select packages and quantities for each meal or break, assign service locations |
| Staffing | Roles, skills, shift availability, hourly rates, minimum calls, overtime rules, agency fees | Assign people to roles and shifts, schedule breaks and setup teams |

Track a quote’s supplier, validity date, currency, tax basis, payment schedule, inclusions, cancellation terms, and confirmation status. Use one reporting currency and dated exchange-rate assumptions. Keep estimates visibly separate from confirmed quotes.

## Total event cost

Minimize the sum of venue and room hire, equipment, transport, hotel room nights, catering, staffing, and applicable fees. Include fixed booking costs, per-unit charges, minimum commitments, overtime, attrition, and change costs. Exclude duplicated inclusions, such as security already bundled into venue hire.

For an unbooked event, compare total expected delivery cost. For recovery after contracts are signed, minimize remaining avoidable cost plus cancellation and switching charges. Show sunk expenditure separately. Reconcile actual spend, unpaid commitments, and uncommitted forecast so each expense appears once. Compare forecast at completion with the approved budget.

### Stacked cost chart

The chart compares complete plans using the same guest scope. The nearby venue saves EUR 1,800 on transport, but its higher venue and hotel costs increase the total. In the guide, select, hover or tab to any segment to inspect its cost.

## Constraints

### Capacity constraint graph

Read the dashed 100% line as the upper bound. Below the line, the resource has slack. At the line, the constraint is binding. Above the line, the plan violates the constraint. In the guide’s capacity graph (Lesson 3), move the current plan’s attendance from 150 to 160 to 161: the hall moves from slack to binding to infeasible. Extra hotel rooms alone do not fix a hall shortage.

| Requirement | Model rule |
|---|---|
| Venue selection | Select one primary venue unless a split-site event is explicitly allowed |
| Room suitability | Attendance fits the selected room’s capacity for the required layout and accessibility needs |
| Program timing | Sessions sharing a room do not overlap, including turnover and cleaning time |
| Venue access | Setup finishes before guest arrival and breakdown fits permitted access hours |
| Transport coverage | Every required passenger journey has an assigned departure and vehicle seat |
| Arrival deadlines | Departure, loading, travel, and agreed buffer fit the required arrival time |
| Vehicle availability | A vehicle or driver does not serve overlapping trips |
| Hotel coverage | Every confirmed traveler has a suitable room for every required night |
| Hotel commitments | Room blocks respect capacity, release dates, and contractual minimums |
| Catering coverage | Each service covers its planned diners and dietary requirements without counting guests twice |
| Staffing coverage | Every active area and shift has its required roles and skills |
| Staff availability | Assignments respect shifts, breaks, rest requirements, and permitted overtime |
| Activation | An unselected venue, supplier, or vehicle receives no assigned activity |
| Budget | Forecast cost fits the approved limit when the budget is a hard constraint |

Treat dietary suitability, accessibility, critical skills, and safety requirements as hard constraints. Make preferences explicit, such as hotel proximity or a preferred menu. If no feasible plan exists, identify the conflicting requirements and the smallest practical changes for producer review. Do not silently remove a requirement to create savings.

### Feasibility and bottlenecks in practice

Open “Compare all three plans as attendance changes” in Lesson 3 of the guide and move attendance from 150 to 151. The lower hire fee venue runs out of hotel rooms because travelers increase from 50 to 51. Its lower cost does not make the plan feasible. The current plan becomes the lowest-cost option among the three plans passing the illustrated capacity checks. At 161 attendees, its hall capacity also fails, leaving the nearby venue as the only plan passing these checks.

Simulator assumptions:

- One traveler per three attendees, rounded up.
- Single rooms for two nights.
- Catering at EUR 72 per attendee.
- One EUR 800 staff package per 25 attendees, rounded up. The lower hire fee venue adds EUR 600 in extra staffing.
- Venue hire and transport costs stay fixed per plan as attendance changes. Only hotel, catering, and staffing costs scale with attendance.
- Limits in plan order (current plan, nearby venue, lower hire fee venue): halls of 160, 200, and 180 seats, hotels of 55, 70, and 50 rooms, and transfers of 60, 80, and 60 seats.

These are teaching inputs, not venue quotes. The three capacity checks demonstrate part of the full model, not complete operational feasibility.

## Decisions that interact

Compare complete plans rather than isolated supplier prices. A lower venue fee might require more shuttles, longer driver shifts, external furniture, or a separate caterer. A higher hotel rate near the venue might reduce transfer costs and guest travel time. Catering minimums and staffing thresholds create cost steps when attendance changes.

Use binary variables for selections, integer variables for vehicles and people, and quantity variables for meals and room nights. Keep allocations separate by day, guest group, service, and departure. A total seat count across the whole event does not establish that each departure has enough seats.

## Scenario comparisons

Use the same service requirements and scope when comparing supplier plans. The following numbers are illustrative planning inputs in EUR, not supplier quotes or solver results. Assumed base scope: 150 attendees, three days, and 50 travelers using single rooms for two nights. Catering and staff costs are provisional totals pending service-level detail.

| Cost category | Current plan | Nearby venue | Lower hire fee venue |
|---|---:|---:|---:|
| Venue | 12,000 | 16,000 | 9,000 |
| Transport | 3,600 | 1,800 | 6,000 |
| Hotel | 15,000 | 16,500 | 13,000 |
| Food and beverage | 10,800 | 10,800 | 10,800 |
| Staffing | 4,800 | 4,800 | 5,400 |
| Total | 46,200 | 49,900 | 44,200 |
| Difference from current plan | 0 | +3,700 | -2,000 |

The lower hire fee venue offers a provisional EUR 2,000 saving across the complete plan, despite higher transport and staffing costs. This does not establish feasibility or optimality. Check travel deadlines, access hours, room layouts, and catering terms before recommending any option.

| Stress scenario | Change to inputs | Compare |
|---|---|---|
| Higher attendance | Increase attendees from 150 to 180. Travelers follow the one-in-three rule and rise from 50 to 60 | Room capacity, catering tiers, vehicle requirements, staffing coverage, cost per attendee |
| Late flight arrivals | Shift the affected passenger group’s arrival time | Additional departure, driver overtime, missed program time |
| Vehicle cancellation | Remove one planned vehicle or supplier option | Feasible replacement, recovery cost, arrival reliability |
| Hotel shortage | Reduce available room nights at the primary hotel | Split allocations, extra transfers, attrition and switching costs |
| Catering price increase | Increase affected menu rates by an assumed 10% | Alternative package costs while preserving dietary and service requirements |
| Reduced venue access | Shorten setup time by an assumed two hours | Crew levels, overtime, setup sequence, feasibility |

First re-optimize each scenario to show the best response after the change is known. Then test the selected base plan under every scenario, allowing only realistic recovery decisions. Report recovery cost and service failures. A plan that works only after changing already-committed bookings is not a reliable base plan. Assign scenario probabilities only when evidence supports them.

### Scenario comparison chart

In the guide’s Lesson 4, compare the same three plans under each scenario. Shorter bars mean lower cost. Striped bars fail at least one of the three illustrated capacity checks, so a low cost does not qualify them for selection. At 180 attendees, the nearby venue is the only plan passing those checks.

The chart recalculates the simulator’s costs and hall, room, and transfer constraints. Catering inflation changes only the per-attendee catering rate. The hotel-shortage scenario removes ten rooms from each option and assumes no replacement rooms. Each scenario is a separate planning comparison before commitments, excluding switching fees. These are illustrative calculations, not live supplier quotes or a full event optimization.

## Solver choice

| Model structure | Method |
|---|---|
| Linear costs and constraints | Simplex LP |
| Linear model with yes or no selections and whole-unit quantities | Simplex LP with binary and integer restrictions |
| Smooth nonlinear model with the appropriate convex minimization structure | GRG Nonlinear |
| Smooth nonlinear model with multiple local optima | GRG Nonlinear with multiple starts |
| Decision-dependent IF rules, rounding, discontinuities, or complex package logic that has not been linearized | Evolutionary Solver |

Start with a linear integer formulation where practical. Pricing tiers and minimum charges often have linear formulations using additional variables. Use Evolutionary for remaining discontinuous logic, document time limits and settings, and compare repeated runs. Its best-found solution is not a proof of optimality.

### Why whole vehicles change the model

In the guide’s Lesson 5, move the passenger count from 40 to 41. Per-person cost increases by EUR 15. A private-bus plan needs a second vehicle, adding EUR 600. Integer decisions explain this step. The rule passengers ≤ 40 × buses and the cost 600 × buses are linear, so this example supports integer linear programming rather than requiring Evolutionary Solver.

## Producer dashboard

Show total forecast cost, savings against the baseline, cost per attendee, remaining budget, unresolved commitments, and scenario recovery cost. Pair cost with operational measures: longest guest transfer, arrival delays, uncovered dietary requests, staffing gaps, and setup completion time.

Use a stacked cost chart for supplier-plan comparisons, a schedule for room and transport conflicts, and a scenario table for costs and requirement failures. Highlight the binding capacities or deadlines that prevent further savings. Rank feasible plans first, then let the producer assess cost and service trade-offs.

## First build and acceptance

1. Enter the event schedule and requirements, then collect two or three comparable options per cost category.

2. Build a transparent baseline and reconcile every inclusion and commitment.

3. Solve the base model and inspect allocations, timings, quantities, and capacity use.

4. Run stress scenarios and identify backup actions with their cost and lead time.

5. Review the recommended plan, next-best feasible option, and assumptions before booking.

Accept the first version when every assignment meets its hard constraints, costs reconcile with the selected supplier terms, the baseline is reproducible, and scenario results distinguish feasible recovery from unresolved service failures. Label every input as confirmed, estimated, or assumed. This specification defines the model. An operational recommendation follows only after event data and quotes are entered.


## One application and one calculation engine

The visual lessons now link to [Event Decision Lab](../event-decision-lab/). The old working-tool URL routes to the Lab's convention preset. `projects/event-decision-lab/engine.js` is the shared calculation and validation source for both example datasets, the CLI and generated learning figures. The detailed operational requirements above remain the full planning specification; only checks explicitly shown in a result are implemented.
