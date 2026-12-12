"""Event cost optimization model: venue, hotel blocks, shuttles and F&B.

Illustrative 600-attendee, two-day conference. All figures are hypothetical.
The direct spreadsheet formulation uses decision-dependent IF, INT and MAX
rules. Evolutionary search is a heuristic option for that formulation. Whole
vehicles, minimum spends and many tiers also support integer linear models
with auxiliary variables. No global optimum is established here.
The custom Python genetic algorithm and Excel Evolutionary Solver are
separate algorithms with different parameters and stopping rules. Python uses
a generation-based patience window; Excel uses a time-based stopping option.
This organiser-cost model excludes normal guest-paid hotel bills, staffing,
AV and other event costs. Scenario probabilities are illustrative assumptions.
"""
import json, math, random, sys
from pathlib import Path

DATA = {
    "scenarios": [  # name, probability, attendance, room demand (rooms per night)
        {"name": "Low", "p": 0.25, "attendance": 540, "rooms": 380},
        {"name": "Base", "p": 0.50, "attendance": 600, "rooms": 420},
        {"name": "High", "p": 0.25, "attendance": 650, "rooms": 460},
    ],
    "venues": [  # rental for 2 days, F&B minimum spend, travel minutes to hotels A,B,C
        {"name": "Riverside Convention Center", "rental": 38000, "fb_min": 98000, "travel": [6, 14, 22]},
        {"name": "Harbor Pavilion", "rental": 27000, "fb_min": 118000, "travel": [18, 7, 26]},
    ],
    "hotels": [  # nightly group rate, max block (rooms per night)
        {"name": "Hotel A (Downtown)", "rate": 289, "max_block": 250},
        {"name": "Hotel B (Harbor)", "rate": 249, "max_block": 220},
        {"name": "Hotel C (Airport corridor)", "rate": 179, "max_block": 200},
    ],
    "fb": [  # function, base price per head, show rate
        {"name": "Day 1 breakfast", "price": 34, "show": 0.70},
        {"name": "Day 1 lunch", "price": 56, "show": 0.92},
        {"name": "Day 1 reception", "price": 72, "show": 0.78},
        {"name": "Day 2 breakfast", "price": 34, "show": 0.65},
        {"name": "Day 2 lunch", "price": 56, "show": 0.88},
    ],
    "params": {
        "nights": 2, "days": 2, "attrition": 0.80, "overflow_premium": 95,
        "rideshare": 24, "trips_per_day": 2, "bus_capacity": 55, "bus_day_cost": 1250,
        "arrival_window": 60, "load_minutes": 10, "walk_threshold": 8,
        "comp_ratio": 40, "service": 1.30, "tier1": 300, "disc1": 0.06,
        "tier2": 500, "disc2": 0.12, "overset": 0.03, "late_surcharge": 0.60,
        "max_buses": 12, "g_low": 0.80, "g_high": 1.10,
    },
}
P = DATA["params"]
NH, NF = len(DATA["hotels"]), len(DATA["fb"])
BASE = DATA["scenarios"][1]

# decision vector: [venue, block A,B,C, buses A,B,C, guarantee x5]
def bounds():
    b = [(0, 1)]
    b += [(0, h["max_block"]) for h in DATA["hotels"]]
    b += [(0, P["max_buses"])] * NH
    for f in DATA["fb"]:
        fc = BASE["attendance"] * f["show"]
        b.append((math.ceil(P["g_low"] * fc), math.floor(P["g_high"] * fc)))
    return b
BOUNDS = bounds()

def breakdown(x):
    v = DATA["venues"][x[0]]
    blocks, buses, guar = x[1:1+NH], x[1+NH:1+2*NH], x[1+2*NH:]
    out = {"venue": v["rental"], "buses": sum(buses) * P["bus_day_cost"] * P["days"],
           "attrition": 0.0, "comp": 0.0, "overflow": 0.0, "unserved": 0.0, "fb": 0.0}
    T = sum(blocks)
    for s in DATA["scenarios"]:
        R, A, p = s["rooms"], s["attendance"], s["p"]
        fill = min(1.0, R / T) if T > 0 else 0.0
        overflow = max(0, R - T)
        att = comp = uns = 0.0
        for h, hotel in enumerate(DATA["hotels"]):
            pick = blocks[h] * fill
            att += max(0.0, P["attrition"] * blocks[h] - pick) * hotel["rate"] * P["nights"]
            comp += math.floor(pick * P["nights"] / P["comp_ratio"] + 1e-9) * hotel["rate"]
            t = v["travel"][h]
            riders = 0.0 if t <= P["walk_threshold"] else pick
            trips = max(1, math.floor(P["arrival_window"] / (2 * t + P["load_minutes"])))
            cap = P["bus_capacity"] * trips
            uns += max(0.0, riders - buses[h] * cap) * P["rideshare"] * P["trips_per_day"] * P["days"]
        ovf = overflow * P["nights"] * P["overflow_premium"] + overflow * P["rideshare"] * P["trips_per_day"] * P["days"]
        fb_pre = 0.0
        for f, fn in enumerate(DATA["fb"]):
            actual = A * fn["show"]
            billed = max(guar[f], actual)
            disc = P["disc2"] if billed >= P["tier2"] else P["disc1"] if billed >= P["tier1"] else 0.0
            fb_pre += billed * fn["price"] * (1 - disc)
            fb_pre += max(0.0, actual - (1 + P["overset"]) * guar[f]) * fn["price"] * P["late_surcharge"]
        fb = (fb_pre + max(0.0, v["fb_min"] - fb_pre)) * P["service"]
        out["attrition"] += p * att; out["comp"] -= p * comp
        out["overflow"] += p * ovf; out["unserved"] += p * uns; out["fb"] += p * fb
    out["total"] = sum(out.values())
    return out

def cost(x): return breakdown(x)["total"]

def baseline():
    """Planner rule of thumb: cheaper venue, block 100% of base demand split by
    hotel capacity, buses = ROUNDUP(base riders / bus capacity), guarantees =
    100% of base forecast."""
    v = 1
    caps = [h["max_block"] for h in DATA["hotels"]]
    blocks = [round(BASE["rooms"] * c / sum(caps)) for c in caps]
    buses = []
    for h in range(NH):
        t = DATA["venues"][v]["travel"][h]
        riders = 0 if t <= P["walk_threshold"] else blocks[h]
        trips = max(1, math.floor(P["arrival_window"] / (2 * t + P["load_minutes"])))
        buses.append(math.ceil(riders / (P["bus_capacity"] * trips)))
    guar = [round(BASE["attendance"] * f["show"]) for f in DATA["fb"]]
    return [v] + blocks + buses + guar

def evolutionary(seed, pop=80, tol=0.0005, patience=30, max_gen=1500, mut=0.15):
    """Genetic algorithm with bounded integer genes. Stops when the best value
    improves by less than `tol` (relative) over `patience` generations."""
    rnd = random.Random(seed)
    def rand_ind(): return [rnd.randint(lo, hi) for lo, hi in BOUNDS]
    def clip(i, val): lo, hi = BOUNDS[i]; return min(hi, max(lo, val))
    P_ = [rand_ind() for _ in range(pop)]
    fit = [cost(i) for i in P_]
    best_hist, gen = [], 0
    for gen in range(max_gen):
        order = sorted(range(pop), key=fit.__getitem__)
        elite = [P_[i][:] for i in order[:4]]
        new = elite[:]
        while len(new) < pop:
            a = min(rnd.sample(range(pop), 3), key=fit.__getitem__)
            b = min(rnd.sample(range(pop), 3), key=fit.__getitem__)
            child = [P_[a][i] if rnd.random() < 0.5 else P_[b][i] for i in range(len(BOUNDS))]
            for i, (lo, hi) in enumerate(BOUNDS):
                if rnd.random() < mut:
                    span = max(1, round((hi - lo) * 0.1))
                    child[i] = clip(i, child[i] + rnd.randint(-span, span)) if rnd.random() < 0.8 else rnd.randint(lo, hi)
            new.append(child)
        P_ = new; fit = [cost(i) for i in P_]
        best_hist.append(min(fit))
        if len(best_hist) > patience and (best_hist[-patience-1] - best_hist[-1]) / best_hist[-1] < tol:
            break
    k = min(range(pop), key=fit.__getitem__)
    return P_[k], fit[k], gen + 1, best_hist

def local_polish(x):
    """Coordinate search: confirm no single-cell change (any value in bounds) improves the plan."""
    x, best, improved = x[:], cost(x), True
    while improved:
        improved = False
        for i, (lo, hi) in enumerate(BOUNDS):
            for val in range(lo, hi + 1):
                if val == x[i]: continue
                y = x[:]; y[i] = val; c = cost(y)
                if c < best - 1e-6: x, best, improved = y, c, True
    return x, best

def describe(x):
    v = DATA["venues"][x[0]]
    return {"venue": v["name"], "blocks": dict(zip([h["name"] for h in DATA["hotels"]], x[1:1+NH])),
            "buses": dict(zip([h["name"] for h in DATA["hotels"]], x[1+NH:1+2*NH])),
            "guarantees": dict(zip([f["name"] for f in DATA["fb"]], x[1+2*NH:])), "vector": x,
            "cost": {k: round(val, 2) for k, val in breakdown(x).items()}}

if __name__ == "__main__":
    out_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "data"
    base = baseline()
    runs = []
    for seed in range(10):
        x, c, gens, hist = evolutionary(seed)
        runs.append({"seed": seed, "cost": round(c, 2), "generations": gens, "vector": x, "history": [round(h, 2) for h in hist]})
    best_run = min(runs, key=lambda r: r["cost"])
    polished, pc = local_polish(best_run["vector"])
    result = {"data": DATA, "bounds": BOUNDS, "baseline": describe(base), "best": describe(polished),
              "polish_gain": round(best_run["cost"] - pc, 2),
              "runs": [{k: r[k] for k in ("seed", "cost", "generations")} for r in runs],
              "convergence": best_run["history"]}
    # venue comparison: best plan for each venue (venue fixed, rest searched)
    comp = {}
    for vi in (0, 1):
        saved = BOUNDS; BOUNDS = [(vi, vi)] + saved[1:]
        xs = [evolutionary(s)[0] for s in range(10)]
        if polished[0] == vi: xs.append(polished)
        xv, cv = local_polish(min(xs, key=cost))
        comp[DATA["venues"][vi]["name"]] = describe(xv)
        BOUNDS = saved
    result["by_venue"] = comp
    overall = min(comp.values(), key=lambda d: d["cost"]["total"])
    if overall["cost"]["total"] < result["best"]["cost"]["total"]:
        result["best"] = overall
    (out_dir / "results.json").write_text(json.dumps(result, indent=1))
    print("baseline", round(cost(base)), base)
    print("best found", result["best"]["cost"]["total"], result["best"]["vector"], "polish gain", result["polish_gain"])
    print("runs", [r["cost"] for r in runs])
    for k, d in comp.items(): print(k, d["cost"]["total"], d["vector"])

