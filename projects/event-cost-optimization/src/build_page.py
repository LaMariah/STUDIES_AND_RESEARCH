"""Generate index.html (case study page with inline SVG charts) from data/results.json."""
import json, math
from pathlib import Path
root = Path(__file__).resolve().parent.parent
r = json.loads((root / "data" / "results.json").read_text())
D, P, B, O = r["data"], r["data"]["params"], r["baseline"], r["best"]
NAVY="#143453"; DEEP="#0c253d"; BLUE="#3d73a8"; TEAL="#24866d"; GOLD="#d39a32"; RED="#b5484f"; MUTED="#607181"; LINE="#d8e2e8"; SURF="#f2f6f8"; GREY="#9aa8b4"
money = lambda v: f"−${-v:,.0f}" if v < 0 else f"${v:,.0f}"
saving = B["cost"]["total"] - O["cost"]["total"]; pct = saving / B["cost"]["total"] * 100

# ---------- V1: three step functions ----------
def mini(x0, title, sub, xs, ys, xlab, ylab, xmax, ymax, color, marks=""):
    w, h, l, t = 230, 150, 40, 40
    X = lambda v: x0 + l + v / xmax * w
    Y = lambda v: t + h - v / ymax * h
    pts = " ".join(f"{X(a):.1f},{Y(b):.1f}" for a, b in zip(xs, ys))
    return (f'<text x="{x0+l}" y="16" font-size="14" font-weight="800" fill="{NAVY}">{title}</text>'
            f'<text x="{x0+l}" y="32" font-size="11.5" fill="{MUTED}">{sub}</text>'
            f'<line x1="{X(0)}" y1="{Y(0)}" x2="{X(xmax)}" y2="{Y(0)}" stroke="{LINE}" stroke-width="2"/>'
            f'<line x1="{X(0)}" y1="{Y(0)}" x2="{X(0)}" y2="{Y(ymax)}" stroke="{LINE}" stroke-width="2"/>'
            f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="3"/>{marks}'
            f'<text x="{X(xmax/2)}" y="{t+h+22}" text-anchor="middle" font-size="11.5" fill="{MUTED}">{xlab}</text>'
            f'<text x="{x0+12}" y="{t+h/2}" font-size="11.5" fill="{MUTED}" transform="rotate(-90 {x0+12} {t+h/2})" text-anchor="middle">{ylab}</text>')
xs, ys = [], []
for n in range(0, 221):
    xs.append(n); ys.append(math.ceil(n / 55) * 2500)
bus = mini(0, "Shuttle cost", "Rider 56 buys a whole second bus", xs, ys, "Riders on a route", "Cost", 220, 10500, BLUE)
xs, ys = [], []
for n in range(150, 651):
    xs.append(n - 150); ys.append(56 * (1 - (0.12 if n >= 500 else 0.06 if n >= 300 else 0)))
lun = mini(270, "Lunch price per head", "Tier discounts at 300 and 500 covers", xs, [y - 46 for y in ys], "Covers (150 to 650)", "Price", 500, 11, GOLD,
           f'<text x="{270+40+5}" y="52" font-size="11" fill="{MUTED}">$56</text><text x="{270+40+200}" y="{40+150-((49.28-46)/11*150)-6}" font-size="11" fill="{MUTED}">$49</text>')
xs = list(range(0, 101)); ys = [max(0, 80 - p) for p in xs]
att = mini(540, "Hotel attrition penalty", "Owed only below 80% pickup", xs, ys, "Block pickup %", "Penalty", 100, 85, RED)
v1 = f'<svg viewBox="0 0 820 225" role="img" aria-label="Stepped and piecewise-linear event cost rules">{bus}{lun}{att}</svg>'

# ---------- V2: cost breakdown ----------
cats = [("venue","Venue rental"),("fb","Food and beverage"),("buses","Shuttle buses"),("overflow","Room overflow"),("unserved","Rideshare top-up"),("attrition","Hotel attrition"),("comp","Comp room credits")]
lab, x0, wbar, rowh = 200, 210, 420, 46
maxv = 160000
rows = ""
for i, (k, name) in enumerate(cats):
    y = 20 + i * rowh
    bv, ov = B["cost"][k], O["cost"][k]
    def bar(v, yy, col):
        wv = abs(v) / maxv * wbar if k not in ("fb",) else abs(v) / maxv * wbar
        return f'<rect x="{x0}" y="{yy}" width="{wv:.1f}" height="15" rx="3" fill="{col}"/><text x="{x0+wv+6:.1f}" y="{yy+12}" font-size="12" font-weight="700" fill="{NAVY}">{money(v)}</text>'
    rows += f'<text x="0" y="{y+22}" font-size="13.5" font-weight="700" fill="{NAVY}">{name}</text>' + bar(bv, y+2, GREY) + bar(ov, y+20, TEAL)
H2 = 20 + len(cats) * rowh + 30
v2 = (f'<svg viewBox="0 0 760 {H2}" role="img" aria-label="Expected cost by category">{rows}'
      f'<rect x="{x0}" y="{H2-18}" width="14" height="12" fill="{GREY}"/><text x="{x0+20}" y="{H2-8}" font-size="12" fill="{MUTED}">Rule of thumb</text>'
      f'<rect x="{x0+140}" y="{H2-18}" width="14" height="12" fill="{TEAL}"/><text x="{x0+160}" y="{H2-8}" font-size="12" fill="{MUTED}">Best found</text></svg>')

# ---------- V3: room blocks + buses ----------
hotels = list(B["blocks"].keys())
vt = D["venues"][O["vector"][0]]["travel"]
def stack(y, plan, label):
    s, x = f'<text x="0" y="{y+24}" font-size="13.5" font-weight="800" fill="{NAVY}">{label}</text>', 140
    cols = [BLUE, TEAL, GOLD]
    for i, h in enumerate(hotels):
        n = plan["blocks"][h]; w = n * 1.15
        if n: s += f'<rect x="{x}" y="{y}" width="{w}" height="36" fill="{cols[i]}"/><text x="{x+w/2}" y="{y+23}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fff">{n}</text>'
        x += w
    tot = sum(plan["blocks"].values()); s += f'<text x="{140+472*1.15}" y="{y+23}" font-size="12.5" font-weight="700" fill="{NAVY}">{tot} rooms · {sum(plan["buses"].values())} buses</text>'
    return s
lines460 = 140 + 460 * 1.15; l420 = 140 + 420 * 1.15; l380 = 140 + 380 * 1.15
v3 = (f'<svg viewBox="0 0 820 205" role="img" aria-label="Room block mix by hotel">'
      + stack(20, B, "Rule of thumb") + stack(80, O, "Best found")
      + "".join(f'<line x1="{xx}" y1="10" x2="{xx}" y2="128" stroke="{NAVY}" stroke-dasharray="3 4"/><text x="{xx}" y="{yy}" text-anchor="middle" font-size="11" fill="{MUTED}">{t}</text>' for xx, t, yy in ((l380, "Low 380", 146), (l420, "Base 420", 160), (lines460, "High 460", 146)))
      + "".join(f'<rect x="{140+i*225}" y="180" width="14" height="12" fill="{c}"/><text x="{160+i*225}" y="190" font-size="12" fill="{MUTED}">{h.split(" (")[0]} · {"walk" if vt[i] <= P["walk_threshold"] else str(vt[i]) + " min shuttle"}</text>' for i, (h, c) in enumerate(zip(hotels, [BLUE, TEAL, GOLD])))
      + '</svg>')

# ---------- V4: F&B guarantees vs forecast ----------
fns = list(B["guarantees"].keys())
fc = [600 * f["show"] for f in D["fb"]]
gx, gw = 60, 130
s4 = ""
for i, f in enumerate(fns):
    x = gx + i * gw; bg, og = B["guarantees"][f], O["guarantees"][f]
    Y = lambda v: 230 - v / 650 * 200
    s4 += (f'<rect x="{x}" y="{Y(bg)}" width="34" height="{230-Y(bg)}" fill="{GREY}"/><text x="{x+17}" y="{Y(bg)-5}" text-anchor="middle" font-size="11.5" fill="{NAVY}">{bg}</text>'
           f'<rect x="{x+40}" y="{Y(og)}" width="34" height="{230-Y(og)}" fill="{TEAL}"/><text x="{x+57}" y="{Y(og)-5}" text-anchor="middle" font-size="11.5" font-weight="800" fill="{NAVY}">{og}</text>'
           f'<line x1="{x-6}" y1="{Y(fc[i])}" x2="{x+80}" y2="{Y(fc[i])}" stroke="{RED}" stroke-width="2" stroke-dasharray="5 3"/>'
           f'<text x="{x+37}" y="250" text-anchor="middle" font-size="11.5" fill="{MUTED}">{f.replace("Day ", "D")}</text>')
v4 = (f'<svg viewBox="0 0 720 290" role="img" aria-label="Catering guarantees vs forecast">{s4}'
      f'<line x1="40" y1="230" x2="700" y2="230" stroke="{LINE}" stroke-width="2"/>'
      f'<rect x="60" y="270" width="14" height="12" fill="{GREY}"/><text x="80" y="280" font-size="12" fill="{MUTED}">Rule of thumb (100% of forecast)</text>'
      f'<rect x="300" y="270" width="14" height="12" fill="{TEAL}"/><text x="320" y="280" font-size="12" fill="{MUTED}">Best found</text>'
      f'<line x1="420" y1="276" x2="450" y2="276" stroke="{RED}" stroke-width="2" stroke-dasharray="5 3"/><text x="456" y="280" font-size="12" fill="{MUTED}">Base forecast covers</text></svg>')

# ---------- V5: convergence + run spread ----------
hist = r["convergence"]; n = len(hist)
lo, hi = 184000, max(hist[0], 200000)
X = lambda g: 50 + g / (n - 1) * 380
Y = lambda v: 20 + (hi - v) / (hi - lo) * 170
line = " ".join(f"{X(g):.1f},{Y(v):.1f}" for g, v in enumerate(hist))
runs = sorted(x["cost"] for x in r["runs"])
rx = lambda v: 500 + (v - 185000) / (3000) * 230
dots = "".join(f'<circle cx="{rx(v):.1f}" cy="{110 + (i%3-1)*12}" r="7" fill="{TEAL if v == runs[0] else BLUE}" opacity=".85"/>' for i, v in enumerate(runs))
v5 = (f'<svg viewBox="0 0 780 250" role="img" aria-label="Solver convergence and run spread">'
      f'<text x="50" y="12" font-size="13" font-weight="800" fill="{NAVY}">Best plan cost by generation (winning run)</text>'
      f'<line x1="50" y1="190" x2="430" y2="190" stroke="{LINE}" stroke-width="2"/><polyline points="{line}" fill="none" stroke="{TEAL}" stroke-width="3"/>'
      f'<text x="50" y="210" font-size="11.5" fill="{MUTED}">Generation 1</text><text x="430" y="210" text-anchor="end" font-size="11.5" fill="{MUTED}">Stop at {n}: under 0.05% gain in 30 generations</text>'
      f'<text x="46" y="{Y(hist[0])+4}" text-anchor="end" font-size="11" fill="{MUTED}">{money(hist[0])}</text><text x="434" y="{Y(hist[-1])-8}" text-anchor="end" font-size="11" font-weight="800" fill="{NAVY}">{money(hist[-1])}</text>'
      f'<text x="500" y="12" font-size="13" font-weight="800" fill="{NAVY}">10 runs, 10 random starts</text>'
      f'<line x1="500" y1="140" x2="730" y2="140" stroke="{LINE}" stroke-width="2"/>{dots}'
      + "".join(f'<text x="{rx(v)}" y="160" text-anchor="middle" font-size="11" fill="{MUTED}">${v/1000:.0f}K</text>' for v in (185000, 186000, 187000, 188000))
      + f'<text x="500" y="195" font-size="11.5" fill="{MUTED}">Spread: {money(runs[0])} to {money(runs[-1])}</text>'
      f'<text x="500" y="212" font-size="11.5" fill="{MUTED}">Best run polished: no single-cell change improves it</text></svg>')

# ---------- V6: venue head to head ----------
vb = r["by_venue"]
vv = ""
for i, (name, d) in enumerate(vb.items()):
    y = 20 + i * 60; c = d["cost"]
    x = 230
    for k, col in (("venue", NAVY), ("fb", GOLD), ("buses", BLUE)):
        w = c[k] / 200000 * 460; vv += f'<rect x="{x}" y="{y}" width="{w:.1f}" height="30" fill="{col}"/>'; x += w
    other = c["total"] - c["venue"] - c["fb"] - c["buses"]
    vv += (f'<text x="0" y="{y+20}" font-size="13.5" font-weight="800" fill="{NAVY}">{name}</text>'
           f'<text x="{x+8:.1f}" y="{y+20}" font-size="13" font-weight="800" fill="{NAVY}">{money(c["total"])}</text>')
v6 = (f'<svg viewBox="0 0 820 160" role="img" aria-label="Best plan cost by venue">{vv}'
      + "".join(f'<rect x="{230+i*150}" y="135" width="14" height="12" fill="{c}"/><text x="{250+i*150}" y="145" font-size="12" fill="{MUTED}">{t}</text>' for i, (t, c) in enumerate((("Rental", NAVY), ("Food and beverage", GOLD), ("Shuttles", BLUE))))
      + '</svg>')

def tr(label, a, b): return f"<tr><td>{label}</td><td>{a}</td><td><b>{b}</b></td></tr>"
plan_rows = tr("Venue", B["venue"], O["venue"])
plan_rows += "".join(tr(f"Room block, {h}", B["blocks"][h], O["blocks"][h]) for h in hotels)
plan_rows += "".join(tr(f"Buses, {h}", B["buses"][h], O["buses"][h]) for h in hotels)
plan_rows += "".join(tr(f"Guarantee, {f}", B["guarantees"][f], O["guarantees"][f]) for f in fns)
plan_rows += tr("Expected modelled organiser cost", money(B["cost"]["total"]), money(O["cost"]["total"]))
spread = (runs[-1] - runs[0]) / runs[0] * 100
low_pick = D["scenarios"][0]["rooms"] / sum(O["blocks"].values()) * 100

html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Event Cost Optimization with Evolutionary Solver | Gerusa Souza</title>
<meta name="description" content="An Evolutionary Solver model that plans venue, hotel blocks, shuttles and catering guarantees for a 600-attendee conference using a best-found heuristic comparison of modelled organiser costs.">
<style>
:root{{--navy:{NAVY};--deep:{DEEP};--teal:{TEAL};--muted:{MUTED};--line:{LINE};--surface:{SURF}}}
*{{box-sizing:border-box}}body{{margin:0;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#182633;line-height:1.65}}
header,main,footer{{width:min(980px,calc(100% - 2rem));margin:0 auto}}header{{padding:3.5rem 0 2rem;border-bottom:1px solid var(--line)}}
.eyebrow{{margin:0 0 .6rem;color:var(--teal);font-size:.78rem;font-weight:800;letter-spacing:.13em;text-transform:uppercase}}
h1,h2{{color:var(--deep);letter-spacing:-.03em;line-height:1.1}}h1{{font-size:clamp(2.2rem,5vw,3.4rem);margin:0 0 1rem}}h2{{font-size:1.75rem;margin:0 0 .6rem}}
.lede{{color:var(--muted);font-size:1.1rem;max-width:72ch;margin:0}}
.kpis{{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-top:2rem}}.kpi{{padding:1rem 1.1rem;background:var(--surface);border-radius:10px}}
.kpi b{{display:block;font-size:1.6rem;color:var(--navy);letter-spacing:-.02em}}.kpi span{{color:var(--muted);font-size:.82rem}}
section{{padding:3rem 0;border-bottom:1px solid var(--line)}}section p{{max-width:72ch}}
figure{{margin:1.5rem 0 0;padding:1.25rem;border:1px solid var(--line);border-radius:14px;box-shadow:0 14px 40px rgba(20,52,83,.08)}}
figure svg{{width:100%;height:auto;font-family:inherit}}figcaption{{color:var(--muted);font-size:.85rem;margin-top:.6rem}}
.grid2{{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-top:1.2rem}}.card{{padding:1rem 1.2rem;background:var(--surface);border-radius:10px}}
.card h3{{margin:.1rem 0 .4rem;color:var(--navy);font-size:1.05rem}}
table{{width:100%;border-collapse:collapse;margin-top:1.2rem;font-size:.92rem}}th,td{{text-align:left;padding:.5rem;border-bottom:1px solid var(--line)}}
th{{color:var(--muted);font-size:.75rem;letter-spacing:.08em;text-transform:uppercase}}
code{{font-size:.85rem;background:var(--surface);padding:.1rem .35rem;border-radius:4px}}a{{color:var(--teal);font-weight:700}}
footer{{padding:2rem 0 3rem;color:var(--muted);font-size:.85rem}}
@media(max-width:760px){{.kpis,.grid2{{grid-template-columns:1fr 1fr}}}}
</style></head><body>
<header>
<p class="eyebrow">Event operations · Optimization modeling</p>
<h1>Event Cost Optimization with Evolutionary Solver</h1>
<p class="lede">A two-day, 600-attendee conference forces four linked decisions: which venue, how many rooms to block at each hotel, how many shuttle buses per route and how many covers to guarantee the caterer. The direct formulation includes discontinuous rules. A custom genetic algorithm searches all four decisions against illustrative low, base and high attendance scenarios. Results are best-found model comparisons, not verified client savings or a global optimum.</p>
<div class="kpis">
<div class="kpi"><b>{money(saving)}</b><span>illustrative model difference vs. baseline</span></div>
<div class="kpi"><b>{pct:.1f}%</b><span>lower modelled organiser cost</span></div>
<div class="kpi"><b>{sum(B["buses"].values())} → {sum(O["buses"].values())}</b><span>shuttle buses per day</span></div>
<div class="kpi"><b>{money(B["cost"]["overflow"])} → $0</b><span>room overflow exposure</span></div>
</div>
<p class="lede">Budget scope: venue, catering, buses, attrition, overflow premiums, rideshare top-ups and comp-room credits. Ordinary guest-paid room rates, staff, AV and other production costs are excluded. Rideshare and overflow are assumed available without a capacity limit. Fractional hotel pickup represents expected demand. The 25% / 50% / 25% scenario weights are assumptions.</p><p><a href="../event-decision-lab/">Explore Event Decision Lab</a> · <a href="../../reviews/event-model-audit.md">Read the model review</a></p></header>
<main>
<section>
<p class="eyebrow">01 · Why Evolutionary</p>
<h2>Some event costs have steps or kinks</h2>
<p>Whole buses are integer decisions. Minimum spends and many pricing tiers support linear formulations with auxiliary variables. This direct IF/INT/MAX formulation uses evolutionary search as a heuristic. GRG suits smooth nonlinear formulations. Repeated good search results do not prove global optimality.</p>
<figure>{v1}<figcaption>Bus rental and all-units pricing are stepped. The attrition shortfall is continuous and piecewise linear with a kink. Linear reformulations are often possible.</figcaption></figure>
</section>

<section>
<p class="eyebrow">02 · The result</p>
<h2>Where the {money(saving)} comes from</h2>
<p>The benchmark is a common planner rule of thumb: book the cheaper venue, block rooms at 100% of forecast split by hotel size, round up buses per route and guarantee 100% of forecast covers. The best-found plan beats it on expected cost.</p>
<figure>{v2}<figcaption>Expected cost by category, weighted 25% low, 50% base and 25% high attendance. Credits reduce the objective; their bars show magnitude with a negative label. Zero values have zero bar length.</figcaption></figure>
</section>

<section>
<p class="eyebrow">03 · Logistics and rooms</p>
<h2>Put attendees where they walk</h2>
<figure>{v3}<figcaption>Room blocks per night against the three demand scenarios. Hotel B sits a 7-minute walk from Harbor Pavilion.</figcaption></figure>
<div class="grid2">
<div class="card"><h3>Block to the high case</h3>The total block covers 462 rooms, enough for the high scenario. In the low scenario pickup still lands at {low_pick:.1f}%, above the 80% attrition line. Result: zero overflow and zero attrition.</div>
<div class="card"><h3>Shift rooms, cut buses</h3>Filling the walkable hotel and dropping the airport-corridor hotel removes two shuttle buses: {money(B["cost"]["buses"] - O["cost"]["buses"])} saved over two days.</div>
<div class="card"><h3>Rideshare beats a half-empty bus</h3>In the high scenario a few riders exceed bus capacity. Covering them by rideshare costs {money(O["cost"]["unserved"])} in expectation, against $2,500 for another bus.</div>
<div class="card"><h3>Comp rooms as a lever</h3>One comp room-night per 40 picked up rewards concentrating the block in fewer hotels: {money(-O["cost"]["comp"])} in expected credits.</div>
</div>
</section>

<section>
<p class="eyebrow">04 · Food and beverage</p>
<h2>When the minimum binds, guarantee more</h2>
<p>Harbor Pavilion carries a $118,000 food and beverage minimum. At 100% of forecast the rule-of-thumb guarantees fall short of it in the low and base scenarios, so the shortfall gets billed for no food. The model raises guarantees until real meals fill the minimum. Same spend, more food on tables and no late-add surcharge when the room runs full.</p>
<figure>{v4}<figcaption>Guaranteed covers per function. The Day 1 reception crosses 500 covers, the tier where per-head pricing drops 12%.</figcaption></figure>
</section>

<section>
<p class="eyebrow">05 · Venue</p>
<h2>Cheaper rental wins, after the trade-offs</h2>
<p>Riverside sits within walking distance of Hotel A and carries a lower minimum. Harbor rents for $11,000 less. Re-optimizing the full plan for each venue settles it.</p>
<figure>{v6}<figcaption>Best plan cost for each venue, with every other decision re-optimized.</figcaption></figure>
</section>

<section>
<p class="eyebrow">06 · Method</p>
<h2>Solver settings that make it reliable</h2>
<div class="grid2">
<div class="card"><h3>Bound every variable</h3>Blocks between zero and each hotel's maximum, 0 to 12 buses per route, guarantees between 80% and 110% of forecast. Tight bounds shrink the search space.</div>
<div class="card"><h3>Stop on convergence</h3>Tolerance 0.0005 with a 30-step no-improvement window ends the search once gains fall under 0.05%, noise on a $185,000 budget.</div>
</div>
<figure>{v5}<figcaption>Evolutionary search is random. Ten starts land within {spread:.1f}% of each other, and the best run passes a one-cell-at-a-time check.</figcaption></figure>
<table><thead><tr><th>Decision</th><th>Rule of thumb</th><th>Best found</th></tr></thead><tbody>{plan_rows}</tbody></table>
</section>

<section>
<p class="eyebrow">07 · Files</p>
<h2>Run it yourself</h2>
<p><a href="deliverables/event_cost_optimizer.xlsx">event_cost_optimizer.xlsx</a> holds the full model in live Excel formulas with the Solver setup documented. Edit the Inputs sheet with real quotes, then run Data, Solver, Evolutionary. The Python version in <code>src/model.py</code> evaluates the same objective and runs a ten-start custom genetic search. Python and Excel search settings differ. Objective agreement for saved vectors is a calculation check, not independent evidence of optimality.</p>
<p>Next extension: feed the scenarios from a registration-pace forecast instead of fixed low, base and high counts, so trend data drives the plan.</p>
</section>
</main>
<footer>Gerusa Souza · M.S. Business Analytics, Baruch College. All venues, hotels and prices are hypothetical.</footer>
</body></html>'''
(root / "index.html").write_text(html); print("page ok")

