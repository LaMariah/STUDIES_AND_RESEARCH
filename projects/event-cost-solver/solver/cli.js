#!/usr/bin/env node
// Usage: node cli.js <input.json> [--json]
const fs = require('fs');
const S = require('./solver.js');
const file = process.argv[2];
if (!file) { console.error('Usage: node cli.js <input.json> [--json]'); process.exit(2); }
const input = JSON.parse(fs.readFileSync(file, 'utf8'));
const result = S.solve(input);
if (!result.ok) { console.error('Input errors:\n- ' + result.errors.join('\n- ')); process.exit(1); }
const scenarios = S.runScenarios(input);
if (process.argv.includes('--json')) { console.log(JSON.stringify({ result, scenarios }, null, 2)); process.exit(0); }
const eur = (n) => n === null ? 'n/a' : 'EUR ' + n.toLocaleString('en-US');
console.log('\nFEASIBLE PLANS (ranked by total cost)');
if (!result.feasible.length) console.log('  None. Smallest fixes:', JSON.stringify(result.noFeasiblePlan, null, 2));
result.feasible.forEach((p, i) => console.log('  ' + (i + 1) + '. ' + p.name + '  ' + eur(p.total) +
  '  (' + eur(p.costPerAttendee) + ' per attendee)' + (p.binding.length ? '  binding: ' + p.binding.join(', ') : '')));
console.log('\nREJECTED PLANS');
if (!result.rejected.length) console.log('  None.');
result.rejected.forEach((p) => console.log('  ' + p.name + '\n    - ' + p.failures.join('\n    - ')));
if (result.excludedCount) console.log('  (' + result.excludedCount + ' combinations skipped: hotel or caterer not offered with that venue)');
if (result.savingsVsBaseline !== null) console.log('\nSavings vs baseline: ' + eur(result.savingsVsBaseline));
if (result.budgetRemaining !== null) console.log('Budget remaining: ' + eur(result.budgetRemaining));
if (result.best && result.best.unconfirmed.length) console.log('Not yet confirmed: ' + result.best.unconfirmed.join(', '));
console.log('\nSCENARIOS');
scenarios.forEach((s) => console.log('  ' + s.scenario + ': ' + (s.best ? s.best.name + ' ' + eur(s.best.total) : 'no feasible plan') +
  ' | feasible plans: ' + s.feasibleCount + (s.baselineStillFeasible === false ? ' | baseline fails: ' + s.baselineFailures.join(' ') : '')));
console.log('\nIllustrative model. Costs are inputs you supply, not supplier quotes.');

