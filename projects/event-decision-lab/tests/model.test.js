'use strict';
const assert=require('node:assert/strict');const M=require('../model.js');const s=M.copy(M.defaults),all=M.plans(s),best=all.find(p=>p.feasible);
assert.equal(all.length,216);assert.equal(new Set(all.map(p=>p.id)).size,216);
// Independently derived base budget: 51 rooms * 2 nights * 135, 2 buses,
// 150 meals * 65, 9 positions * 144, venue 6000, activation 900 + 3*400.
assert.equal(best.id,'0-1-0-0-3');assert.equal(best.total,34216);assert.equal(best.costs.reduce((a,b)=>a+b,0),34216);assert.equal(best.slots,90);assert.equal(best.target,90);assert.equal(best.staff,9);
for(const p of all){assert.equal(p.feasible,p.checks.every(c=>c.used<=c.limit+1e-8));assert.equal(p.total,p.costs.reduce((a,b)=>a+b,0));assert.ok(!p.feasible||p.total>=best.total);}
// Bus discontinuity and zero-traveler boundary.
for(const [n,buses]of [[40,1],[41,2]]){const t=M.copy(s);t.attendees=n;t.travelers=100;const p=M.evaluate(t,best);assert.equal(p.busCount,buses);assert.equal(p.costs[1],buses*650);}
const zero=M.copy(s);zero.travelers=0;const z=M.evaluate(zero,best);assert.equal(z.busCount,0);assert.equal(z.costs[2],0);assert.equal(z.transfer,0);
// Locked booking plan versus real top-up actions. New guests cannot move halls.
const growth=M.scenarios.find(x=>x.id==='growth'),fixed=M.evaluate(s,best,growth),rec=M.evaluate(s,best,growth,true);
assert.equal(fixed.n,180);assert.equal(fixed.bookedRooms,51);assert.equal(fixed.extraRooms,0);assert.equal(rec.extraRooms,11);assert.equal(rec.staff,11);assert.equal(rec.total-fixed.total,11*2*210+30*65+2*144);assert.equal(rec.id,best.id);assert.ok(rec.failures.some(c=>c.name==='Hall seats'));assert.ok(rec.failures.some(c=>c.name==='Activation slots'));
// Room-loss case where purchased inventory actually falls below the booking.
const narrow=M.copy(s);narrow.hotels[1].rooms=55;const loss=M.scenarios.find(x=>x.id==='rooms');const l=M.evaluate(narrow,best,loss),lr=M.evaluate(narrow,best,loss,true);assert.equal(l.checks.find(c=>c.name==='Hotel rooms').limit,40);assert.equal(lr.extraRooms,11);assert.equal(lr.total-l.total,4620);assert.equal(lr.feasible,true);
// Recovery inventory bound: missing rooms beyond 15 are not silently supplied.
const severe=M.evaluate(narrow,best,{id:'severe',attendance:1,lost:40},true);assert.equal(severe.extraRooms,15);assert.ok(severe.failures.some(c=>c.name==='Hotel rooms'));
// Fixed activation count cannot resolve lost service time.
const down=M.evaluate(s,best,M.scenarios.find(x=>x.id==='downtime'),true);assert.equal(down.slots,69);assert.equal(down.k,3);assert.equal(down.feasible,false);
const poor=M.copy(s);poor.budget=1000;assert.equal(M.plans(poor).filter(p=>p.feasible).length,0);
const bad=M.copy(s);bad.attendees=NaN;assert.throws(()=>M.validate(bad));const bad2=M.copy(s);bad2.activations[0].minutes=0;assert.throws(()=>M.validate(bad2));
// State is not mutated by evaluation, scenario planning or enumeration.
const snapshot=JSON.stringify(s);M.replan(s,growth);M.plans(s);assert.equal(JSON.stringify(s),snapshot);
const ahead=M.replan(s,growth);assert.ok(ahead&&ahead.feasible);assert.notEqual(ahead.venue,best.venue);
console.log('PASS: 216-plan enumeration, independent base budget, bus steps, no-traveler case, fixed bookings, bounded recovery, downtime, infeasibility, validation and state isolation.');
