const assert=require('node:assert/strict'),S=require('../engine.js'),M=require('../model.js'),legacy=require('../../event-cost-solver/solver/solver.js'),guide=require('../convention-example.json');
assert.equal(S,legacy,'Compatibility path must use the same engine object');
for(const [name,change]of [['wrong list',x=>x.venues={}],['null option',x=>x.hotels=[null]],['negative legs',x=>x.venues[0].transfer.legs=-1],['negative diet',x=>x.event.dietary={vegan:-1}],['negative minimum',x=>x.caterers[0].minimumSpend=-10],['negative access',x=>x.hotels[0].accessibleRooms=-1],['bad scenario',x=>x.scenarios=[{changes:{cateringRateMultiplier:-1}}]]]){const x=S.copy(guide);change(x);assert.equal(S.solve(x).ok,false,name);}
assert.equal(S.solve(null).ok,false);
const x=S.copy(guide);x.event.setupHoursNeeded=8;let r=S.solve(x);assert.equal(r.best,null);assert.ok(r.rejected.every(p=>p.status==='needs_confirmation'));x.venues.forEach(v=>v.setupHours=8);assert.ok(S.solve(x).best);
const a=S.copy(guide);a.event.accessibleRooms=3;assert.equal(S.solve(a).best,null);a.hotels.forEach(h=>h.accessibleRooms=3);assert.ok(S.solve(a).best);
const walk=S.copy(guide);walk.venues[0].transfer={legs:0,vehicles:[]};assert.ok(S.solve(walk).feasible.some(p=>p.venue==='current-venue'));
const state=M.fromInput(guide),p=M.plans(state).find(p=>p.feasible);assert.equal(p.total,44200);assert.equal(p.travelers,50);assert.equal(M.toInput(state).event.attendeesPerTraveler,3);state.travelRule=null;state.travelers=34;assert.equal(M.toInput(state).event.travelPercent,34);assert.equal(M.toInput(state).event.attendeesPerTraveler,undefined);
// Check bounded fleet DP against an independent exhaustive reference.
for(let n=0;n<=90;n++){const fleet=[{seats:40,costPerTrip:600,available:2},{seats:15,costPerTrip:250,available:3}];let expected=Infinity;for(let a=0;a<=2;a++)for(let b=0;b<=3;b++)if(a*40+b*15>=n)expected=Math.min(expected,a*600+b*250);assert.equal(S.cheapestFleet(n,fleet)?.cost??Infinity,expected);}
const snap=JSON.stringify(guide);S.solve(guide);S.runScenarios(guide);assert.equal(JSON.stringify(guide),snap);
console.log('PASS shared engine: legacy compatibility, both datasets, malformed inputs, negative quantities, unknown requirements, no-transfer case, fleet exhaustive cross-check and state isolation.');

const fleetInput=S.copy(guide);fleetInput.venues[0].transfer={legs:1,vehicles:[{type:'coach',seats:40,costPerTrip:600,available:2},{type:'minibus',seats:15,costPerTrip:250,available:2}]};const booked=S.solve(fleetInput).plans.find(p=>p.venue==='current-venue'&&p.hotel==='current-hotel');const loss=S.copy(fleetInput);loss.venues[0].transfer.vehicles[0].available=0;const fixed=S.evaluate(loss,loss.venues[0],loss.hotels[0],loss.caterers[0],null,0,{locked:booked});assert.equal(fixed.quantities.fleet.seats,15);assert.equal(fixed.cost.transport,850);const topup=S.evaluate(loss,loss.venues[0],loss.hotels[0],loss.caterers[0],null,0,{locked:booked,recovery:true});assert.equal(topup.feasible,false);
const route=S.copy(guide);route.event.maxTransfer=25;assert.equal(S.solve(M.toInput(M.fromInput(route))).best,null,'Missing route time must survive import as unknown');
console.log('PASS cancelled booked fleet accounting and missing route duration round-trip.');

assert.deepEqual(guide,require('../../event-cost-solver/solver/example-input.json'),'Canonical and compatibility examples must not drift');
