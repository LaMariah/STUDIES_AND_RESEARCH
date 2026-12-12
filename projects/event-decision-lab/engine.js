/* Shared, dependency-free event planning engine. Browser and Node use this file. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.EventSolver=factory();})(typeof self!=='undefined'?self:this,function(){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)),round=n=>Math.round((n+Number.EPSILON)*100)/100;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const numeric=(x,min=0,max=1e8)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const integer=(x,min=0,max=10000)=>numeric(x,min,max)&&Number.isInteger(x);
function validate(input){
 const errors=[],need=(v,m)=>{if(!v)errors.push(m);};
 if(!object(input))return ['Input must be a JSON object.'];
 if(!object(input.event))return ['event must be an object.'];const e=input.event;
 need(integer(e.attendees,1),'event.attendees must be a positive whole number, up to 10000.');need(integer(e.nights,0,30),'event.nights must be a whole number from 0 to 30.');
 for(const k of ['travelers','accessibleRooms','wheelchairSpaces'])if(e[k]!==undefined)need(integer(e[k]),'event.'+k+' must be a nonnegative whole number.');
 if(e.attendeesPerTraveler!==undefined)need(integer(e.attendeesPerTraveler,1),'event.attendeesPerTraveler must be positive.');
 if(e.travelPercent!==undefined)need(numeric(e.travelPercent,0,100),'event.travelPercent must be between 0 and 100.');
 need(['travelers','attendeesPerTraveler','travelPercent'].filter(k=>e[k]!==undefined).length===1,'Give exactly one traveler rule: travelers, attendeesPerTraveler or travelPercent.');
 for(const k of ['budget','maxTransfer','setupHoursNeeded'])if(e[k]!==undefined)need(numeric(e[k]),'event.'+k+' must be nonnegative.');
 if(e.guestsPerRoom!==undefined)need(integer(e.guestsPerRoom,1,8),'event.guestsPerRoom must be 1 to 8.');
 if(e.services!==undefined)need(integer(e.services,0,100),'event.services must be a nonnegative whole number.');
 if(e.participationTarget!==undefined)need(numeric(e.participationTarget,0,100),'event.participationTarget must be 0 to 100.');
 if(e.activationWindow!==undefined)need(numeric(e.activationWindow,0,1440),'event.activationWindow must be 0 to 1440.');
 if(e.dietary!==undefined){need(object(e.dietary),'event.dietary must be an object.');if(object(e.dietary))for(const n of Object.values(e.dietary))need(integer(n),'Dietary requirements must be nonnegative whole numbers.');}
 for(const key of ['venues','hotels','caterers'])need(Array.isArray(input[key])&&input[key].length>0&&input[key].length<=20,key+' must be a nonempty list, with at most 20 options.');
 need(object(input.staffing)&&Array.isArray(input.staffing.roles)&&input.staffing.roles.length<=20,'staffing.roles must be a list, with at most 20 roles.');
 if(errors.length)return errors;
 const ids=new Set();
 for(const key of ['venues','hotels','caterers','activations']){
  if(input[key]===undefined)continue;if(!Array.isArray(input[key])){errors.push(key+' must be a list.');continue;}
  input[key].forEach((o,i)=>{const label=key+'['+i+']';if(!object(o)){errors.push(label+' must be an object.');return;}
   need(typeof o.id==='string'&&o.id.length>0&&o.id.length<=80&&!ids.has(o.id),label+'.id must be unique and nonempty.');ids.add(o.id);
   need(o.name===undefined||(typeof o.name==='string'&&o.name.length<=120),label+'.name must be text.');
   need(o.status===undefined||['confirmed','estimated','assumed'].includes(o.status),label+'.status must be confirmed, estimated or assumed.');
   need(o.available===undefined||typeof o.available==='boolean',label+'.available must be true or false.');
   const fields=key==='venues'?['hireFee','hallCapacity','minimumSpend','stationCapacity','setupHours','wheelchairSpaces','staffTravelSurcharge']:key==='hotels'?['nightlyRate','roomsAvailable','accessibleRooms']:key==='caterers'?['perCover','maxCovers','minimumSpend']:['minutes','setupCost','costPerStation','hostCost','minStations','maxStations'];
   for(const f of fields)if(o[f]!==undefined)need(numeric(o[f]),label+'.'+f+' must be nonnegative.');
   const whole=key==='venues'?['hallCapacity','stationCapacity','wheelchairSpaces']:key==='hotels'?['roomsAvailable','accessibleRooms']:key==='caterers'?['maxCovers']:['minStations','maxStations'];
   for(const f of whole)if(o[f]!==undefined)need(integer(o[f]),label+'.'+f+' must be a nonnegative whole number.');
   if(key==='venues'){
    need(numeric(o.hireFee)&&integer(o.hallCapacity),label+' needs hireFee and hallCapacity.');
    need(object(o.transfer)&&Array.isArray(o.transfer.vehicles)&&o.transfer.vehicles.length<=5&&integer(o.transfer.legs,0,100),label+'.transfer needs nonnegative legs and a list of up to five vehicle types.');
    if(object(o.transfer)&&Array.isArray(o.transfer.vehicles))o.transfer.vehicles.forEach(v=>need(object(v)&&integer(v.seats,1,200)&&numeric(v.costPerTrip)&&integer(v.available,0,100),label+' has invalid vehicle seats, rate or availability.'));
    for(const [field,group]of [['hotels','hotels'],['caterers','caterers']])if(o[field]!==undefined){need(Array.isArray(o[field]),label+'.'+field+' must be a list.');if(Array.isArray(o[field]))for(const id of o[field])need(input[group].some(x=>object(x)&&x.id===id),label+' references an unknown '+field+' option.');}
   }
   if(key==='hotels'){need(numeric(o.nightlyRate)&&integer(o.roomsAvailable),label+' needs nightlyRate and roomsAvailable.');if(o.travelMinutes!==undefined){need(object(o.travelMinutes),label+'.travelMinutes must be an object.');if(object(o.travelMinutes))for(const n of Object.values(o.travelMinutes))need(numeric(n,0,1440),label+' has invalid travel time.');}if(o.accessibleRooms!==undefined)need(o.accessibleRooms<=o.roomsAvailable,label+' accessible rooms exceed total rooms.');}
   if(key==='caterers'){need(numeric(o.perCover),label+' needs perCover.');if(o.dietary!==undefined){need(object(o.dietary),label+'.dietary must be an object.');if(object(o.dietary))for(const n of Object.values(o.dietary))need(integer(n),label+' dietary capacity must be a nonnegative whole number.');}}
   if(key==='activations')need(numeric(o.minutes,1,1440)&&numeric(o.setupCost)&&numeric(o.costPerStation)&&integer(o.minStations,1,8)&&integer(o.maxStations,1,8)&&o.maxStations>=o.minStations,label+' needs valid service time, costs and station range (1 to 8).');
  });
 }
 for(const r of input.staffing.roles){if(!object(r)){errors.push('Each staffing role must be an object.');continue;}need(typeof r.role==='string'&&integer(r.attendeesPerStaff,1)&&numeric(r.costPerStaff),'Staff roles need name, positive ratio and nonnegative rate.');if(r.minimum!==undefined)need(integer(r.minimum),'Staff minimum must be a nonnegative whole number.');}
 if(input.activations!==undefined&&Array.isArray(input.activations))need(input.activations.length<=10,'At most ten activation formats are supported.');
 if(Array.isArray(input.activations)&&input.activations.length){need(numeric(e.activationWindow,1,1440),'Activation options require a positive event.activationWindow.');need(numeric(e.participationTarget,0,100),'Activation options require event.participationTarget.');}
 else need(!e.participationTarget,'A positive participation target requires activation options.');
 if(input.scenarios!==undefined){need(Array.isArray(input.scenarios)&&input.scenarios.length<=30,'scenarios must be a list of up to 30 cases.');if(Array.isArray(input.scenarios))for(const sc of input.scenarios){if(!object(sc)||!object(sc.changes)){errors.push('Each scenario needs a changes object.');continue;}for(const k of ['attendees','travelers','hotelRoomsReduction'])if(sc.changes[k]!==undefined)need(integer(sc.changes[k],k==='attendees'?1:0),'Invalid scenario '+k);for(const k of ['cateringRateMultiplier','setupHoursNeeded','transferDelay','activationDowntime'])if(sc.changes[k]!==undefined)need(numeric(sc.changes[k]),'Invalid scenario '+k);}}
 if(!errors.length){const count=input.venues.length*input.hotels.length*input.caterers.length*(input.activations?.reduce((n,a)=>n+a.maxStations-a.minStations+1,0)||1);need(count<=20000,'This browser prototype supports up to 20000 combinations.');}
 return errors;
}
function cheapestFleet(passengers,vehicles){
 if(!integer(passengers,0,100000)||!Array.isArray(vehicles)||vehicles.some(v=>!object(v)||!integer(v.seats,1,200)||!numeric(v.costPerTrip)||!integer(v.available,0,100)))throw Error('Invalid fleet input.');
 let dp=new Array(passengers+1).fill(null);dp[0]={cost:0,seats:0,counts:vehicles.map(()=>0)};
 vehicles.forEach((v,i)=>{let remaining=v.available,bundle=1;while(remaining>0){let take=Math.min(bundle,remaining);remaining-=take;bundle*=2;for(let j=passengers;j>=0;j--){const old=dp[j];if(!old)continue;const at=Math.min(passengers,j+take*v.seats),c=old.cost+take*v.costPerTrip;if(!dp[at]||c<dp[at].cost){const counts=old.counts.slice();counts[i]+=take;dp[at]={cost:c,seats:old.seats+take*v.seats,counts};}}}});return dp[passengers];
}
const travelers=e=>e.travelers!==undefined?e.travelers:e.attendeesPerTraveler!==undefined?Math.ceil(e.attendees/e.attendeesPerTraveler):Math.ceil(e.attendees*e.travelPercent/100);
function evaluate(input,venue,hotel,caterer,activation=null,stations=0,options={}){
 const e=input.event,n=e.attendees,t=travelers(e),rooms=e.nights?Math.ceil(t/(e.guestsPerRoom||1)):0,services=e.services??1,locked=options.locked,recovery=Boolean(options.recovery),policy=options.policy||{};
 const checks=[],rules=[],unknown=[];const check=(name,used,limit,unit)=>{const slack=limit===undefined||limit===null?null:limit-used;checks.push({name,used,limit:limit??null,unit,slack,status:slack===null?'unverified':slack < -1e-8?'short':Math.abs(slack)<1e-8?'binding':'slack'});};
 const capacity=hotel.roomsAvailable,bookedRooms=locked?locked.quantities.rooms:rooms;
 const extraRooms=locked&&recovery?Math.min(policy.backupRooms??0,Math.max(0,rooms-Math.min(bookedRooms,capacity))):0;
 check('Hall seats',n,venue.hallCapacity,'seats');check('Hotel rooms per night',rooms,locked?Math.min(bookedRooms,capacity)+extraRooms:capacity,'rooms');
 const v=venue.transfer.vehicles,legs=venue.transfer.legs,availableSeats=v.reduce((s,x)=>s+x.seats*x.available,0);let fleet=legs>0?cheapestFleet(t,v):{cost:0,seats:0,counts:v.map(()=>0)};
 if(locked){const old=locked.quantities.fleet;const surviving=old?v.map((x,i)=>Math.min(old.counts[i],x.available)):[];fleet=old?{cost:old.cost,seats:surviving.reduce((n,c,i)=>n+c*v[i].seats,0),counts:surviving}:null;if(recovery&&old&&legs>0&&t>fleet.seats){const remaining=v.map((x,i)=>({...x,available:Math.max(0,x.available-surviving[i])}));const add=cheapestFleet(t-fleet.seats,remaining);if(add)fleet={cost:old.cost+add.cost,seats:fleet.seats+add.seats,counts:surviving.map((c,i)=>c+add.counts[i])};}}
 if(legs>0)check('Transfer seats per departure',t,locked?Math.min(availableSeats,fleet?.seats||0):availableSeats,'seats');
 const meals=locked?(recovery?Math.max(locked.quantities.attendees,n):locked.quantities.attendees):n;
 if(services>0){check('Meal covers',n,meals,'covers');if(caterer.maxCovers!==undefined)check('Catering covers per service',n,caterer.maxCovers,'covers');for(const [need,count]of Object.entries(e.dietary||{}))if(count>0)check('Dietary: '+need,count,caterer.dietary?.[need],'meals per service');}
 if(e.accessibleRooms>0)check('Accessible hotel rooms',e.accessibleRooms,hotel.accessibleRooms,'rooms');if(e.wheelchairSpaces>0)check('Wheelchair spaces in hall',e.wheelchairSpaces,venue.wheelchairSpaces,'spaces');
 if(e.setupHoursNeeded!==undefined)check('Setup hours',e.setupHoursNeeded,venue.setupHours,'hours');
 if(t>0&&legs>0&&e.maxTransfer!==undefined)check('Transfer minutes',hotel.travelMinutes?.[venue.id]??null,e.maxTransfer,'minutes');
 // Missing route duration is unknown, not zero.
 const transferCheck=checks.find(c=>c.name==='Transfer minutes');if(transferCheck&&transferCheck.used===null){transferCheck.slack=null;transferCheck.status='unverified';}
 for(const o of [venue,hotel,caterer,activation].filter(Boolean))if(o.available===false)rules.push((o.name||o.id)+' is not available on the event dates.');
 const excluded=Boolean((venue.hotels&&!venue.hotels.includes(hotel.id))||(venue.caterers&&!venue.caterers.includes(caterer.id)));
 if(venue.hotels&&!venue.hotels.includes(hotel.id))rules.push('Hotel is not on this venue route.');if(venue.caterers&&!venue.caterers.includes(caterer.id))rules.push('Caterer is not allowed at this venue.');
 const staffLines=input.staffing.roles.map((r,i)=>{const need=Math.max(r.minimum||0,Math.ceil(n/r.attendeesPerStaff)),book=locked?.quantities.staff[i]?.count??need,count=locked?(recovery?Math.max(book,need):book):need;check('Staff: '+r.role,need,count,'positions');return {role:r.role,count,cost:round(count*r.costPerStaff)};});
 const hostCount=activation?stations:0,hostCost=activation?(activation.hostCost||0)*hostCount:0;
 const slots=activation?stations*Math.floor(e.activationWindow/activation.minutes):0,target=activation?Math.ceil(n*e.participationTarget/100):0;
 if(activation){check('Activation slots',target,slots,'completions');check('Station space',stations,venue.stationCapacity,'stations');}
 const cost={venue:venue.hireFee,transport:fleet?fleet.cost*legs:null,hotel:bookedRooms*e.nights*hotel.nightlyRate+extraRooms*e.nights*(policy.backupRate||0),catering:services?Math.max(meals*services*caterer.perCover,caterer.minimumSpend||0,venue.minimumSpend||0):0,staffing:staffLines.reduce((s,r)=>s+r.cost,0)+(venue.staffTravelSurcharge||0)+hostCost,activation:activation?activation.setupCost+stations*activation.costPerStation:0};
 for(const k of Object.keys(cost))if(cost[k]!==null)cost[k]=round(cost[k]);const total=cost.transport===null?null:round(Object.values(cost).reduce((a,b)=>a+b,0));if(e.budget!==undefined&&total!==null)check('Budget',total,e.budget,'EUR');
 for(const c of checks)if(c.status==='unverified')unknown.push(c.name+': required information is missing.');
 const failures=checks.filter(c=>c.status==='short').map(c=>c.name+': '+c.used+' needed, '+c.limit+' available ('+round(-c.slack)+' short).').concat(rules,unknown);
 if(!fleet&&!failures.some(f=>f.startsWith('Transfer')))failures.push('No available fleet can cover the transfer.');
 const unconfirmed=[venue,hotel,caterer,activation].filter(Boolean).filter(o=>o.status!=='confirmed').map(o=>(o.name||o.id)+' ('+(o.status||'assumed')+')');
 const id=[venue.id,hotel.id,caterer.id].concat(activation?[activation.id,stations]:[]).join('+');
 return {id,name:[venue.name||venue.id,hotel.name||hotel.id,caterer.name||caterer.id,activation?.name].filter(Boolean).join(' · '),venue:venue.id,hotel:hotel.id,caterer:caterer.id,activation:activation?.id||null,stations,feasible:failures.length===0,status:unknown.length?'needs_confirmation':failures.length?'infeasible':'feasible',failures,checks,binding:checks.filter(c=>c.status==='binding').map(c=>c.name),excludedByPairing:excluded,unconfirmed,missingInformation:unknown,cost,total,costPerAttendee:total===null?null:round(total/n),quantities:{attendees:n,travelers:t,rooms,bookedRooms,extraRooms,roomNights:bookedRooms*e.nights,legs,vehiclesPerLeg:fleet?v.map((x,i)=>({type:x.type||'vehicle '+(i+1),count:fleet.counts[i]})).filter(x=>x.count):[],fleet,covers:meals*services,meals,staff:staffLines,hosts:hostCount,slots,target,transferMinutes:hotel.travelMinutes?.[venue.id]??null,cateringMinimumApplied:cost.catering>meals*services*caterer.perCover}};
}
function solve(input){const errors=validate(input);if(errors.length)return {ok:false,errors};const plans=[];for(const v of input.venues)for(const h of input.hotels)for(const c of input.caterers){if(input.activations?.length){for(const a of input.activations)for(let k=a.minStations;k<=a.maxStations;k++)plans.push(evaluate(input,v,h,c,a,k));}else plans.push(evaluate(input,v,h,c));}const feasible=plans.filter(p=>p.feasible).sort((a,b)=>a.total-b.total||a.id.localeCompare(b.id)),rejected=plans.filter(p=>!p.feasible&&!p.excludedByPairing),baseline=plans.find(p=>p.id===input.baseline)||null;return {ok:true,best:feasible[0]||null,nextBest:feasible[1]||null,feasible,rejected,plans,excludedCount:plans.filter(p=>p.excludedByPairing).length,baseline,savingsVsBaseline:feasible[0]&&baseline&&baseline.total!==null?round(baseline.total-feasible[0].total):null,budgetRemaining:feasible[0]&&input.event.budget!==undefined?round(input.event.budget-feasible[0].total):null,noFeasiblePlan:feasible.length?null:rejected.map(p=>({plan:p.name,fixes:p.failures})).sort((a,b)=>a.fixes.length-b.fixes.length).slice(0,3)};}
function applyScenario(input,scenario){const c=copy(input),ch=scenario.changes||{};if(ch.attendees!==undefined)c.event.attendees=ch.attendees;if(ch.travelers!==undefined){delete c.event.travelPercent;delete c.event.attendeesPerTraveler;c.event.travelers=ch.travelers;}if(ch.cateringRateMultiplier!==undefined)c.caterers.forEach(x=>x.perCover=round(x.perCover*ch.cateringRateMultiplier));if(ch.hotelRoomsReduction!==undefined)c.hotels.forEach(x=>{x.roomsAvailable=Math.max(0,x.roomsAvailable-ch.hotelRoomsReduction);if(x.accessibleRooms!==undefined)x.accessibleRooms=Math.min(x.accessibleRooms,x.roomsAvailable);});if(ch.removeVehicle!==undefined)c.venues.forEach(x=>x.transfer.vehicles.forEach(v=>{if(v.type===ch.removeVehicle&&v.available>0)v.available--;}));if(ch.setupHoursNeeded!==undefined)c.event.setupHoursNeeded=ch.setupHoursNeeded;if(ch.transferDelay!==undefined)c.hotels.forEach(h=>Object.keys(h.travelMinutes||{}).forEach(k=>h.travelMinutes[k]+=ch.transferDelay));if(ch.activationDowntime!==undefined)c.event.activationWindow=Math.max(0,c.event.activationWindow-ch.activationDowntime);return c;}
function runScenarios(input){const errors=validate(input);if(errors.length)return [{scenario:'Input errors',errors,best:null,feasibleCount:0}];return [{name:'Base case',changes:{}},...(input.scenarios||[])].map(s=>{const r=solve(applyScenario(input,s)),b=r.plans?.find(p=>p.id===input.baseline);return {scenario:s.name,mode:'pre_booking_replan',best:r.best?{name:r.best.name,total:r.best.total}:null,feasibleCount:r.feasible?.length||0,baselineStillFeasible:b?.feasible??null,baselineFailures:b?.failures??null,errors:r.ok?null:r.errors};});}
return {validate,cheapestFleet,evaluate,solve,applyScenario,runScenarios,travelers,copy};
});
