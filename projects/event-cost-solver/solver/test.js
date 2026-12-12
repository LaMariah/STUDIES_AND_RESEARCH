// Run: node test.js   (no dependencies)
const assert = require('assert');
const S = require('./solver.js');
const base = require('./example-input.json');
const at = (n) => { const x = JSON.parse(JSON.stringify(base)); x.event.attendees = n; return S.solve(x); };
const ids = (r) => r.feasible.map((p) => p.venue);
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };

t('reproduces the guide totals at 150 attendees', () => {
  const r = S.solve(base);
  const tot = Object.fromEntries(r.feasible.map((p) => [p.venue, p.total]));
  assert.deepStrictEqual(tot, { 'current-venue': 46200, 'nearby-venue': 49900, 'lower-fee-venue': 44200 });
  assert.strictEqual(r.savingsVsBaseline, 2000);
});
t('151 attendees: lower fee venue fails on hotel rooms', () => {
  const r = at(151);
  assert.deepStrictEqual(ids(r), ['current-venue', 'nearby-venue']);
  assert.match(r.rejected.find((p) => p.venue === 'lower-fee-venue').failures[0], /Hotel rooms per night: 51 needed, 50 available/);
});
t('160 attendees: current hall is binding, still feasible', () => {
  const r = at(160);
  assert.ok(r.feasible.find((p) => p.venue === 'current-venue').binding.includes('Hall seats'));
});
t('161 attendees: only the nearby venue passes', () => assert.deepStrictEqual(ids(at(161)), ['nearby-venue']));
t('scenarios: 180, hotel shortage and coach loss leave nearby only', () => {
  const s = S.runScenarios(base);
  ['Higher attendance (180)', 'Hotel shortage (10 fewer rooms)', 'One 30-seat coach cancelled'].forEach((name) => {
    const row = s.find((x) => x.scenario === name);
    assert.strictEqual(row.feasibleCount, 1);
    assert.match(row.best.name, /^Nearby venue/);
    assert.strictEqual(row.baselineStillFeasible, false);
  });
});
t('the cheapest plan never wins when it fails a check', () => {
  const r = at(151);
  const cheapest = r.rejected.concat(r.feasible).filter((p) => p.total !== null).sort((a, b) => a.total - b.total)[0];
  assert.strictEqual(cheapest.feasible, false);
  assert.notStrictEqual(r.best.id, cheapest.id);
});
t('whole vehicles: the 41st passenger adds a second bus', () => {
  const bus = [{ seats: 40, costPerTrip: 600, available: 5 }];
  assert.strictEqual(S.cheapestFleet(40, bus).cost, 600);
  assert.strictEqual(S.cheapestFleet(41, bus).cost, 1200);
});
t('mixed fleet picks the cheapest whole-vehicle combination', () => {
  const f = S.cheapestFleet(50, [{ seats: 40, costPerTrip: 600, available: 2 }, { seats: 15, costPerTrip: 250, available: 2 }]);
  assert.strictEqual(f.cost, 850); // one 40-seat + one 15-seat
});
t('budget is a hard constraint when set', () => {
  const x = JSON.parse(JSON.stringify(base)); x.event.budget = 45000;
  const r = S.solve(x);
  assert.deepStrictEqual(ids(r), ['lower-fee-venue']);
  assert.strictEqual(r.budgetRemaining, 800);
});
t('dietary needs the caterer cannot cover make the plan infeasible', () => {
  const x = JSON.parse(JSON.stringify(base)); x.event.dietary = { vegan: 12 }; x.caterers[0].dietary = { vegan: 10 };
  const r = S.solve(x);
  assert.strictEqual(r.best, null);
  assert.ok(r.noFeasiblePlan.length > 0);
});
t('catering minimum spend applies', () => {
  const x = JSON.parse(JSON.stringify(base)); x.caterers[0].minimumSpend = 12000;
  const p = S.solve(x).feasible.find((q) => q.venue === 'current-venue');
  assert.strictEqual(p.cost.catering, 12000);
  assert.strictEqual(p.quantities.cateringMinimumApplied, true);
});
t('bad input returns readable errors, not a crash', () => {
  const r = S.solve({ event: { attendees: -1 }, venues: [], hotels: [], caterers: [] });
  assert.strictEqual(r.ok, false);
  assert.ok(r.errors.some((e) => /attendees/.test(e)));
});
console.log(passed + ' tests passed');

