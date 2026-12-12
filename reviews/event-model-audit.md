# Event model review

Review scope: the published Event Cost Solver guide, the Evolutionary Solver case, its Python model, page generator, workbook generator, saved results, repository README and homepage. Corrections preserve the historical numerical comparison and revise its interpretation.

| Finding | Correction |
|---|---|
| Whole buses and thresholds were said to break standard solvers | Explain integer linear formulations for whole units, minimums and many tiers. Evolutionary search applies to the direct discontinuous formulation, not universally to event contracts. |
| Attrition shortfall was described as a step | Identify a continuous piecewise-linear rule with a kink. |
| Best-found results suggested global optimality | Label search results best found. Repeated starts and coordinate polishing do not certify a global minimum. |
| Custom Python search was described as the same engine/settings as Excel | Distinguish algorithms and parameters. Python stops by generations; Excel settings use a time window. |
| The objective was labelled total event cost | Define organiser-cost scope. Normal guest-paid rooms, staffing, AV and other production costs are excluded from the historical case. |
| Savings language lacked consistent evidence labels | Label the 4.9% as a hypothetical model comparison, not realised savings. |
| Spreadsheet options were attributed to course guidance without evidence | Label them example settings instead. |
| Zero-cost categories had a visible minimum-width bar | Render zero width for zero values. Credits remain labelled negative and shown as magnitudes. |
| Source print output could refer to the earlier candidate after venue comparison | Print the final best-found saved result. |
| Scenario availability and weights lacked prominence | State assumed probabilities, fractional expected pickup, unlimited overflow and rideshare assumptions. |

The saved baseline EUR/USD currency is not changed: the historical case is in USD. Its baseline USD194,923.05 and best-found USD185,368.36 were re-evaluated from the model by category and reconciled to saved outputs to the cent. Workbook explanatory text and labels are regenerated from the corrected source. The review does not claim a new Excel Solver run or global optimality proof.

## New Lab boundaries

Event Decision Lab is a separate EUR model. It includes the six displayed categories, evaluates a finite set of 216 combinations, and distinguishes pre-booking choice from fixed-booking recovery. It adds nine checks but does not implement a full event operation: detailed schedules, vehicle cycles, staff rosters, accessibility, contract-specific cancellation fees, queue simulation and measured marketing outcomes remain outside scope.

The existing visual learning guide already correctly explained integer linear models for whole vehicles and the limits of Evolutionary search. It remains available as the teaching companion. This review does not replace supplier confirmation or operational review.
