# Event Cost Optimization with Evolutionary Solver

An optimization model that plans a two-day, 600-attendee conference at the lowest expected cost. It decides four linked questions at once:

- Venue: Riverside Convention Center or Harbor Pavilion
- Room blocks at three hotels
- Shuttle buses per hotel route
- Catering guarantees for five meal functions

Every cost line moves in steps. Buses are rented whole, caterers reprice at 300 and 500 covers, hotels bill attrition below 80% pickup, comp rooms arrive one per 40 room-nights and venues enforce food and beverage minimums. Step functions break Simplex LP and GRG Nonlinear, so the model uses an evolutionary search, the same engine as Excel's Evolutionary Solver.

## Result

| | Rule of thumb | Optimized |
|---|---|---|
| Expected total cost | $194,923 | $185,368 |
| Shuttle buses per day | 6 | 4 |
| Room overflow exposure | $2,860 | $0 |

Expected saving: $9,555 (4.9%), weighted across low (25%), base (50%) and high (25%) attendance scenarios.

Key moves: block rooms to the high scenario while low-scenario pickup still clears the 80% attrition line, concentrate rooms in the hotel within walking distance, cover a few peak riders by rideshare instead of a fifth bus, and raise catering guarantees when the venue minimum binds so the minimum buys real food.

## Files

| Path | Purpose |
|---|---|
| `index.html` | Case study page with charts |
| `deliverables/event_cost_optimizer.xlsx` | Full model in live Excel formulas, Solver setup documented |
| `src/model.py` | Python model, genetic algorithm (10 random starts), baseline plan |
| `src/build_workbook.py` | Generates the Excel workbook from the same data |
| `src/build_page.py` | Generates the case study page |
| `data/results.json` | Model output |

## Reproduce

```bash
python3 src/model.py && python3 src/build_workbook.py && python3 src/build_page.py
```

Python 3 with `openpyxl`. The Excel workbook's objective, recalculated in LibreOffice, matches the Python model to the cent for both plans.

## Excel Solver settings

Objective `Model!B74` (minimize). Variables `Model!B4` (binary venue), `Model!B8:C10` (integer blocks and buses), `Model!B14:B18` (integer guarantees), all bounded. Engine: Evolutionary, Require Bounds checked, Convergence 0.0005, Max Time without improvement 30 seconds. Run several times from different starting values.

All venues, hotels and prices are hypothetical.
