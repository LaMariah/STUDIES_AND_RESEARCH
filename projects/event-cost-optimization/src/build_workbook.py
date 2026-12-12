"""Build the Excel model with live formulas so Excel's Evolutionary Solver runs on it."""
import json, sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.workbook.defined_name import DefinedName

root = Path(__file__).resolve().parent.parent
res = json.loads((root / "data" / "results.json").read_text())
D, P = res["data"], res["data"]["params"]
plan = res["best"]["vector"] if len(sys.argv) < 3 or sys.argv[2] == "best" else res["baseline"]["vector"]
out = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "deliverables" / "event_cost_optimizer.xlsx"

NAVY, TEAL = "143453", "24866D"
H = Font(bold=True, color="FFFFFF"); HF = PatternFill("solid", fgColor=NAVY)
DEC = PatternFill("solid", fgColor="FFF2CC"); OBJ = PatternFill("solid", fgColor="D9EAD3")
T = Font(bold=True, size=14, color=NAVY)
thin = Side(style="thin", color="D8E2E8"); BOX = Border(top=thin, bottom=thin, left=thin, right=thin)
def hdr(ws, row, vals, col=1):
    for i, v in enumerate(vals):
        c = ws.cell(row, col + i, v); c.font = H; c.fill = HF

wb = Workbook()
# ---------------- Inputs ----------------
I = wb.active; I.title = "Inputs"
I["A1"] = "Inputs (illustrative data, edit freely)"; I["A1"].font = T
hdr(I, 3, ["Scenario", "Low", "Base", "High"])
for r, (lab, key) in enumerate([("Probability", "p"), ("Attendance", "attendance"), ("Room demand (rooms/night)", "rooms")], start=4):
    I.cell(r, 1, lab)
    for c, s in enumerate(D["scenarios"], start=2): I.cell(r, c, s[key])
hdr(I, 9, ["Venue", "Rental (2 days)", "F&B minimum", "Travel to Hotel A (min)", "Travel to Hotel B", "Travel to Hotel C"])
for r, v in enumerate(D["venues"], start=10):
    I.cell(r, 1, v["name"]); I.cell(r, 2, v["rental"]); I.cell(r, 3, v["fb_min"])
    for k, t in enumerate(v["travel"]): I.cell(r, 4 + k, t)
hdr(I, 14, ["Hotel", "Group rate / night", "Max block (rooms/night)"])
for r, h in enumerate(D["hotels"], start=15):
    I.cell(r, 1, h["name"]); I.cell(r, 2, h["rate"]); I.cell(r, 3, h["max_block"])
hdr(I, 20, ["F&B function", "Base price / head", "Show rate"])
for r, f in enumerate(D["fb"], start=21):
    I.cell(r, 1, f["name"]); I.cell(r, 2, f["price"]); I.cell(r, 3, f["show"])
labels = {"nights": "Hotel nights", "days": "Event days", "attrition": "Attrition threshold (share of block)",
          "overflow_premium": "Overflow premium per room-night", "rideshare": "Rideshare cost per trip",
          "trips_per_day": "Transfers per attendee per day", "bus_capacity": "Seats per bus",
          "bus_day_cost": "Bus cost per day", "arrival_window": "Arrival window (minutes)",
          "load_minutes": "Load/unload minutes per loop", "walk_threshold": "Walkable if travel <= (min)",
          "comp_ratio": "Comp room-nights: 1 per", "service": "Service charge + tax multiplier",
          "tier1": "Tier 1 covers", "disc1": "Tier 1 discount", "tier2": "Tier 2 covers", "disc2": "Tier 2 discount",
          "overset": "Caterer overset", "late_surcharge": "Late-add surcharge", "max_buses": "Max buses per route",
          "g_low": "Guarantee lower bound (x forecast)", "g_high": "Guarantee upper bound (x forecast)"}
hdr(I, 28, ["Parameter", "Value"])
PC = {}
for r, k in enumerate(labels, start=29):
    I.cell(r, 1, labels[k]); I.cell(r, 2, P[k]); PC[k] = f"Inputs!$B${r}"
I.column_dimensions["A"].width = 38
for col in "BCDEF": I.column_dimensions[col].width = 20

# ---------------- Model ----------------
M = wb.create_sheet("Model")
M["A1"] = "Event cost model  |  yellow = decision cells, green = objective"; M["A1"].font = T
M["A3"] = "Venue (0 = Riverside, 1 = Harbor)"; M["B4"] = plan[0]; M["A4"] = "Venue choice"; M["B4"].fill = DEC
M["C4"] = '=INDEX(Inputs!$A$10:$A$11,$B$4+1)'
hdr(M, 7, ["Hotel", "Room block (rooms/night)", "Buses", "Travel (min)", "Walkable?", "Trips per bus", "Seats per bus window", "Max block"])
for i in range(3):
    r = 8 + i
    M.cell(r, 1, f"=Inputs!A{15+i}")
    M.cell(r, 2, plan[1 + i]).fill = DEC
    M.cell(r, 3, plan[4 + i]).fill = DEC
    M.cell(r, 4, f"=INDEX(Inputs!$D$10:$F$11,$B$4+1,{i+1})")
    M.cell(r, 5, f'=IF(D{r}<={PC["walk_threshold"]},"walk","shuttle")')
    M.cell(r, 6, f'=MAX(1,INT({PC["arrival_window"]}/(2*D{r}+{PC["load_minutes"]})))')
    M.cell(r, 7, f'={PC["bus_capacity"]}*F{r}')
    M.cell(r, 8, f"=Inputs!C{15+i}")
hdr(M, 13, ["F&B function", "Guarantee (covers)", "Base price", "Show rate", "Lower bound", "Upper bound"])
for j in range(5):
    r = 14 + j
    M.cell(r, 1, f"=Inputs!A{21+j}")
    M.cell(r, 2, plan[7 + j]).fill = DEC
    M.cell(r, 3, f"=Inputs!B{21+j}"); M.cell(r, 4, f"=Inputs!C{21+j}")
    M.cell(r, 5, f'=ROUNDUP({PC["g_low"]}*Inputs!$C$5*D{r},0)')
    M.cell(r, 6, f'=ROUNDDOWN({PC["g_high"]}*Inputs!$C$5*D{r},0)')

hdr(M, 22, ["Scenario calculation", "Low", "Base", "High"])
rows = {}
def row(r, label, f):
    M.cell(r, 1, label)
    for k, col in enumerate("BCD"):
        M[f"{col}{r}"] = "=" + f.format(c=col, ic="BCD"[k])
    rows[label] = r
row(23, "Probability", "Inputs!{ic}4")
row(24, "Attendance", "Inputs!{ic}5")
row(25, "Room demand", "Inputs!{ic}6")
row(26, "Total block", "SUM($B$8:$B$10)")
row(27, "Fill rate", "IF({c}26>0,MIN(1,{c}25/{c}26),0)")
row(28, "Overflow rooms", "MAX(0,{c}25-{c}26)")
for i in range(3):
    row(29+i, f"Pickup hotel {'ABC'[i]}", f"$B${8+i}*{{c}}27")
    row(32+i, f"Attrition hotel {'ABC'[i]}", f"MAX(0,{PC['attrition']}*$B${8+i}-{{c}}{29+i})*Inputs!$B${15+i}*{PC['nights']}")
    row(35+i, f"Comp credit hotel {'ABC'[i]}", f"-INT({{c}}{29+i}*{PC['nights']}/{PC['comp_ratio']}+0.000000001)*Inputs!$B${15+i}")
    row(38+i, f"Shuttle riders hotel {'ABC'[i]}", f'IF($D${8+i}<={PC["walk_threshold"]},0,{{c}}{29+i})')
    row(41+i, f"Rideshare top-up cost {'ABC'[i]}", f"MAX(0,{{c}}{38+i}-$C${8+i}*$G${8+i})*{PC['rideshare']}*{PC['trips_per_day']}*{PC['days']}")
row(44, "Overflow cost", f"{{c}}28*{PC['nights']}*{PC['overflow_premium']}+{{c}}28*{PC['rideshare']}*{PC['trips_per_day']}*{PC['days']}")
for j in range(5):
    r = 14 + j
    row(45+j, f"Actual covers F{j+1}", f"{{c}}24*$D${r}")
    row(50+j, f"Billed covers F{j+1}", f"MAX($B${r},{{c}}{45+j})")
    row(55+j, f"Food cost F{j+1}", f"{{c}}{50+j}*$C${r}*(1-IF({{c}}{50+j}>={PC['tier2']},{PC['disc2']},IF({{c}}{50+j}>={PC['tier1']},{PC['disc1']},0)))+MAX(0,{{c}}{45+j}-(1+{PC['overset']})*$B${r})*$C${r}*{PC['late_surcharge']}")
row(60, "F&B before minimum", "SUM({c}55:{c}59)")
row(61, "Venue F&B minimum", "INDEX(Inputs!$C$10:$C$11,$B$4+1)")
row(62, "F&B billed incl. service", f"({{c}}60+MAX(0,{{c}}61-{{c}}60))*{PC['service']}")
row(63, "Scenario variable cost", "SUM({c}32:{c}37)+SUM({c}41:{c}44)+{c}62")

hdr(M, 66, ["Expected cost summary", "Value"])
summary = [("Venue rental", "=INDEX(Inputs!$B$10:$B$11,$B$4+1)"),
           ("Shuttle buses", f"=SUM($C$8:$C$10)*{PC['bus_day_cost']}*{PC['days']}"),
           ("Hotel attrition", "=SUMPRODUCT($B$23:$D$23,$B$32:$D$32+$B$33:$D$33+$B$34:$D$34)"),
           ("Comp room credits", "=SUMPRODUCT($B$23:$D$23,$B$35:$D$35+$B$36:$D$36+$B$37:$D$37)"),
           ("Rideshare top-up cost", "=SUMPRODUCT($B$23:$D$23,$B$41:$D$41+$B$42:$D$42+$B$43:$D$43)"),
           ("Room overflow", "=SUMPRODUCT($B$23:$D$23,$B$44:$D$44)"),
           ("Food and beverage", "=SUMPRODUCT($B$23:$D$23,$B$62:$D$62)")]
for k, (lab, f) in enumerate(summary, start=67):
    M.cell(k, 1, lab); M.cell(k, 2, f).number_format = '"$"#,##0'
M["A74"] = "MODELLED ORGANISER COST (objective)"; M["A74"].font = Font(bold=True)
M["B74"] = "=SUM(B67:B73)"; M["B74"].fill = OBJ; M["B74"].font = Font(bold=True); M["B74"].number_format = '"$"#,##0'
for r in range(23, 64):
    for col in "BCD": M[f"{col}{r}"].number_format = '#,##0.00'
M.column_dimensions["A"].width = 36
for col in "BCDEFGH": M.column_dimensions[col].width = 16
M.freeze_panes = "B5"

# ---------------- Solver setup ----------------
S = wb.create_sheet("Solver Setup", 0)
S["A1"] = "Event Cost Optimizer: Evolutionary Solver setup"; S["A1"].font = T
lines = [
 "Scenario: illustrative 600-attendee, two-day conference. Three hotels, two venues, shuttles and five catered functions.",
 "Goal: minimize expected modelled organiser cost across Low / Base / High attendance scenarios.",
 "",
 "Data > Solver",
 "  Set Objective: Model!$B$74   To: Min",
 "  By Changing Variable Cells: Model!$B$4, Model!$B$8:$C$10, Model!$B$14:$B$18",
 "  Constraints:",
 "    Model!$B$4 = binary",
 "    Model!$B$8:$C$10 = integer      Model!$B$14:$B$18 = integer",
 "    Model!$B$8:$B$10 >= 0           Model!$B$8:$B$10 <= Model!$H$8:$H$10",
 "    Model!$C$8:$C$10 >= 0           Model!$C$8:$C$10 <= 12",
 "    Model!$B$14:$B$18 >= Model!$E$14:$E$18     Model!$B$14:$B$18 <= Model!$F$14:$F$18",
 "  Solving Method: Evolutionary",
 "",
 "Example Excel options (not verified professor-prescribed settings)",
 "  Require Bounds on Variables: checked (bounding shrinks the search space)",
 "  Convergence: 0.0005    Max Time without improvement: 30 seconds",
 "  Population Size: 100   Mutation Rate: 0.075   Max Time: 300 seconds",
 "",
 "Solver choice for this direct formulation",
 "  Decision-dependent IF/INT/MAX rules motivate a heuristic search for this direct formula model.",
 "  Whole vehicles, minimum spends and many tiers also have integer linear reformulations. Attrition has a kink.",
 "",
 "Run it 3 to 5 times from different starting values. Matching results do not prove a global optimum. Python uses different settings and generation-based stopping.",
 "Scope excludes normal guest-paid hotel bills, staffing, AV and other production costs. Scenario probabilities are assumed.",
 "Rideshare and overflow are assumed available. Comp rooms are organiser credits. Pickup may be fractional expected demand.",
 "The Model sheet ships loaded with the best-found plan. Results lists the rule-of-thumb baseline for comparison.",
]
for i, t in enumerate(lines, start=3): S.cell(i, 1, t)
S.column_dimensions["A"].width = 120

# ---------------- Results ----------------
R = wb.create_sheet("Results")
R["A1"] = "Rule-of-thumb plan vs. best-found plan (from Python run, 10 random starts)"; R["A1"].font = T
hdr(R, 3, ["Item", "Rule of thumb", "Best found"])
b, o = res["baseline"], res["best"]
items = [("Venue", b["venue"], o["venue"])]
items += [(f"Block: {k}", b["blocks"][k], o["blocks"][k]) for k in b["blocks"]]
items += [(f"Buses: {k}", b["buses"][k], o["buses"][k]) for k in b["buses"]]
items += [(f"Guarantee: {k}", b["guarantees"][k], o["guarantees"][k]) for k in b["guarantees"]]
names = {"venue": "Venue rental", "buses": "Shuttle buses", "attrition": "Hotel attrition", "comp": "Comp room credits",
         "unserved": "Rideshare top-up cost", "overflow": "Room overflow", "fb": "Food and beverage", "total": "MODELLED ORGANISER COST"}
items += [(names[k], b["cost"][k], o["cost"][k]) for k in names]
for r, (a, x, y) in enumerate(items, start=4):
    R.cell(r, 1, a); R.cell(r, 2, x); R.cell(r, 3, y)
    if isinstance(x, float) or a in names.values():
        R.cell(r, 2).number_format = R.cell(r, 3).number_format = '"$"#,##0'
R.column_dimensions["A"].width = 42; R.column_dimensions["B"].width = 30; R.column_dimensions["C"].width = 30
wb.save(out); print("saved", out)

