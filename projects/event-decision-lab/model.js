/* Pure planning model. All defaults are illustrative, in EUR. */
(function(root){
'use strict';
const defaults={attendees:150,travelers:34,nights:2,budget:45000,maxTransfer:25,target:60,window:90,
 venues:[{name:'City studio',rental:6000,capacity:160,fbmin:7000,stations:4},{name:'Garden hall',rental:8500,capacity:200,fbmin:8500,stations:5},{name:'Conference house',rental:11000,capacity:240,fbmin:10000,stations:6}],
 hotels:[{name:'Central hotel',rate:150,rooms:60,travel:[12,22,18]},{name:'Park hotel',rate:135,rooms:75,travel:[24,10,16]},{name:'Airport hotel',rate:110,rooms:90,travel:[35,28,30]}],
 menus:[{name:'Seasonal menu',rate:65},{name:'Premium menu',rate:85}],
 activations:[{name:'Discovery bar',minutes:3,base:900,station:400},{name:'Hosted demo',minutes:5,base:1400,station:500}]};
const categories=['Venue','Transport','Hotel','Food & beverage','Staffing','Activation'];
const scenarios=[{id:'base',name:'Booked plan',attendance:1},{id:'growth',name:'20% more guests',attendance:1.2},{id:'rooms',name:'15 rooms lost',attendance:1,lost:15},{id:'food',name:'Catering +15%',attendance:1,inflation:1.15},{id:'traffic',name:'Transfer +12 min',attendance:1,delay:12},{id:'downtime',name:'20 min activation downtime',attendance:1,downtime:20}];
const copy=x=>JSON.parse(JSON.stringify(x));
const Engine=typeof module!=='undefined'?require('./engine.js'):root.EventSolver;
function toInput(s){
 const event={...(s.requirements||{}),attendees:s.attendees,nights:s.nights,budget:s.budget,guestsPerRoom:s.guestsPerRoom||1,services:s.services??1};
 delete event.travelers;delete event.attendeesPerTraveler;delete event.travelPercent;if(s.budgetEnabled===false)delete event.budget;
 if(s.travelRule?.kind==='ratio')event.attendeesPerTraveler=s.travelRule.value;else if(s.travelRule?.kind==='fixed')event.travelers=s.travelRule.value;else event.travelPercent=s.travelers;
 delete event.maxTransfer;if(s.enforceTransfer!==false)event.maxTransfer=s.maxTransfer;
 const active=s.activations.filter(a=>!a.none);if(active.length){event.participationTarget=s.target;event.activationWindow=s.window;}
 return {event,venues:s.venues.map((v,i)=>({...v.source,id:v.source?.id||'v'+i,name:v.name,hireFee:v.rental,hallCapacity:v.capacity,minimumSpend:v.fbmin,stationCapacity:v.stations,transfer:v.source?.transfer||{legs:1,vehicles:[{type:'40-seat bus',seats:40,costPerTrip:650,available:100}]}})),hotels:s.hotels.map((h,i)=>({...h.source,id:h.source?.id||'h'+i,name:h.name,nightlyRate:h.rate,roomsAvailable:h.rooms,travelMinutes:Object.fromEntries(s.venues.map((v,j)=>[v.source?.id||'v'+j,h.travel[j]]).filter(([,n])=>n!==null))})),caterers:s.menus.map((m,i)=>({...m.source,id:m.source?.id||'m'+i,name:m.name,perCover:m.rate})),activations:active.map((a,i)=>({...a.source,id:a.source?.id||'a'+i,name:a.name,minutes:a.minutes,setupCost:a.base,costPerStation:a.station,hostCost:a.hostCost??144,minStations:a.minStations??1,maxStations:a.maxStations??6})),staffing:s.staffing||{roles:[{role:'Event staff',attendeesPerStaff:25,costPerStaff:144}]}};
}
function validate(s){
 if(!s||!Array.isArray(s.venues)||!Array.isArray(s.hotels)||!Array.isArray(s.menus)||!Array.isArray(s.activations)||!s.activations.length)throw Error('A plan needs venue, hotel, menu and activation lists.');
 for(const k of ['attendees','travelers','nights','budget','maxTransfer','target','window'])if(!Number.isFinite(s[k])||s[k]<0)throw Error('Invalid '+k);
 for(const [group,fields]of [['venues',['rental','capacity','fbmin','stations']],['hotels',['rate','rooms']],['menus',['rate']],['activations',['minutes','base','station']]])for(const o of s[group]){if(!o||typeof o.name!=='string'||o.name.length>120)throw Error('Invalid option name');for(const f of fields)if(!Number.isFinite(o[f])||o[f]<0)throw Error('Invalid '+f);}
 for(const h of s.hotels)if(!Array.isArray(h.travel)||h.travel.length!==s.venues.length||h.travel.some(n=>n!==null&&(!Number.isFinite(n)||n<0)))throw Error('Invalid hotel travel times');
 const errors=Engine.validate(toInput(s));if(errors.length)throw Error(errors.join(' '));return s;
}
function fromInput(input){
 const errors=Engine.validate(input);if(errors.length)throw Error(errors.join(' '));const e=input.event,active=input.activations||[];
 return {attendees:e.attendees,travelers:e.travelPercent??(e.attendeesPerTraveler?100/e.attendeesPerTraveler:100*e.travelers/e.attendees),travelRule:e.attendeesPerTraveler?{kind:'ratio',value:e.attendeesPerTraveler}:e.travelers!==undefined?{kind:'fixed',value:e.travelers}:null,nights:e.nights,budgetEnabled:e.budget!==undefined,budget:e.budget??200000,maxTransfer:e.maxTransfer??60,enforceTransfer:e.maxTransfer!==undefined,target:e.participationTarget||0,window:e.activationWindow||90,guestsPerRoom:e.guestsPerRoom||1,services:e.services??1,requirements:copy(e),staffing:copy(input.staffing),venues:input.venues.map(v=>({name:v.name||v.id,rental:v.hireFee,capacity:v.hallCapacity,fbmin:v.minimumSpend||0,stations:v.stationCapacity??0,source:copy(v)})),hotels:input.hotels.map(h=>({name:h.name||h.id,rate:h.nightlyRate,rooms:h.roomsAvailable,travel:input.venues.map(v=>h.travelMinutes?.[v.id]??null),source:copy(h)})),menus:input.caterers.map(c=>({name:c.name||c.id,rate:c.perCover,source:copy(c)})),activations:active.length?active.map(a=>({name:a.name||a.id,minutes:a.minutes,base:a.setupCost,station:a.costPerStation,hostCost:a.hostCost||0,minStations:a.minStations,maxStations:a.maxStations,source:copy(a)})):[{name:'No activation selected',none:true,minutes:1,base:0,station:0}]};
}
function adapt(s,p){
 const input=toInput(s),v=input.venues.findIndex(x=>x.id===p.venue),h=input.hotels.findIndex(x=>x.id===p.hotel),m=input.caterers.findIndex(x=>x.id===p.caterer),a=p.activation?input.activations.findIndex(x=>x.id===p.activation):0,q=p.quantities;
 const checks=p.checks.map(c=>({...c,name:({'Hotel rooms per night':'Hotel rooms','Transfer seats per departure':'Transfer seats'})[c.name]||c.name}));
 return {...p,engineId:p.id,v,h,m,a,k:p.stations,id:[v,h,m,a,p.stations].join('-'),venue:s.venues[v].name,hotel:s.hotels[h].name,menu:s.menus[m].name,activation:s.activations[a].name,n:q.attendees,rooms:q.rooms,travelers:q.travelers,bookedRooms:q.bookedRooms,extraRooms:q.extraRooms,busCount:q.fleet?.counts.reduce((n,x)=>n+x,0)||0,staff:q.staff.reduce((n,x)=>n+x.count,0)+q.hosts,slots:q.slots,target:q.target,transfer:q.travelers?(q.transferMinutes??0):0,costs:['venue','transport','hotel','catering','staffing','activation'].map(k=>p.cost[k]),checks,failures:checks.filter(c=>c.status==='short'||c.status==='unverified'),rawFailures:p.failures,raw:p};
}
function plans(s){validate(s);const r=Engine.solve(toInput(s));if(!r.ok)throw Error(r.errors.join(' '));return r.plans.map(p=>adapt(s,p)).sort((a,b)=>(a.total??Infinity)-(b.total??Infinity)||a.id.localeCompare(b.id));}
function evaluate(s,p,scenario=scenarios[0],recovery=false){
 const input=toInput(s),v=input.venues[p.v],h=input.hotels[p.h],c=input.caterers[p.m],a=input.activations?.[p.a]||null;
 const base=Engine.evaluate(input,v,h,c,a,p.k),changed=Engine.applyScenario(input,{changes:{attendees:Math.ceil(s.attendees*scenario.attendance),hotelRoomsReduction:scenario.lost||0,cateringRateMultiplier:scenario.inflation||1,transferDelay:scenario.delay||0,activationDowntime:scenario.downtime||0}});
 const r=Engine.evaluate(changed,changed.venues[p.v],changed.hotels[p.h],changed.caterers[p.m],changed.activations?.[p.a]||null,p.k,{locked:base,recovery,policy:{backupRooms:15,backupRate:210}});
 return {...adapt(s,r),scenario:scenario.id,recovery};
}
function replan(s,scenario){const input=Engine.applyScenario(toInput(s),{changes:{attendees:Math.ceil(s.attendees*scenario.attendance),hotelRoomsReduction:scenario.lost||0,cateringRateMultiplier:scenario.inflation||1,transferDelay:scenario.delay||0,activationDowntime:scenario.downtime||0}});const r=Engine.solve(input);return r.ok&&r.best?adapt(s,r.best):null;}
const api={defaults,categories,scenarios,copy,validate,evaluate,plans,replan,toInput,fromInput};if(typeof module!=='undefined')module.exports=api;root.EventLab=api;
})(typeof window==='undefined'?globalThis:window);
