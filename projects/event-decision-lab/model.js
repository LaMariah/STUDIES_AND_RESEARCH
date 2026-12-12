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
function validate(s){
 const ranges={attendees:[20,240],travelers:[0,100],nights:[1,5],budget:[1000,200000],maxTransfer:[5,60],target:[10,100],window:[30,180]};
 for(const [k,[a,b]] of Object.entries(ranges))if(!Number.isFinite(s[k])||s[k]<a||s[k]>b||!Number.isInteger(s[k]))throw Error('Invalid '+k);
 for(const [key,len,fields] of [['venues',3,['rental','capacity','fbmin','stations']],['hotels',3,['rate','rooms']],['menus',2,['rate']],['activations',2,['minutes','base','station']]]){
 if(!Array.isArray(s[key])||s[key].length!==len)throw Error('Invalid '+key);
 s[key].forEach(x=>{if(typeof x.name!=='string'||x.name.length>80)throw Error('Invalid option name');for(const f of fields)if(!Number.isFinite(x[f])||x[f]<0||x[f]>200000)throw Error('Invalid '+f);});
 }
 for(const h of s.hotels)if(!Array.isArray(h.travel)||h.travel.length!==3||h.travel.some(x=>!Number.isFinite(x)||x<0||x>120))throw Error('Invalid transfer time');
 for(const a of s.activations)if(a.minutes<1)throw Error('Service time must be positive');
 for(const v of s.venues)if(!Number.isInteger(v.capacity)||!Number.isInteger(v.stations)||v.stations>6)throw Error('Invalid venue capacity');
 for(const h of s.hotels)if(!Number.isInteger(h.rooms))throw Error('Invalid hotel capacity');
 return s;
}
function evaluate(s,p,scenario=scenarios[0],recovery=false){
 const v=s.venues[p.v],h=s.hotels[p.h],m=s.menus[p.m],a=s.activations[p.a];
 const n=Math.ceil(s.attendees*scenario.attendance),rooms=Math.ceil(n*s.travelers/100),bookedRooms=Math.ceil(s.attendees*s.travelers/100);
 const bookedBuses=Math.ceil(bookedRooms/40),needBuses=Math.ceil(rooms/40),hotelSupply=Math.max(0,h.rooms-(scenario.lost||0));
 const extraRooms=recovery?Math.min(15,Math.max(0,rooms-Math.min(bookedRooms,hotelSupply))):0;
 const roomSupply=Math.min(bookedRooms,hotelSupply)+extraRooms;
 const busCount=recovery?Math.max(bookedBuses,needBuses):bookedBuses;
 const window=Math.max(0,s.window-(scenario.downtime||0)),slots=p.k*Math.floor(window/a.minutes),target=Math.ceil(n*s.target/100);
 const baseStaff=Math.ceil(s.attendees/25)+p.k,needStaff=Math.ceil(n/25)+p.k,staff=recovery?Math.max(baseStaff,needStaff):baseStaff;
 const meals=recovery?Math.max(s.attendees,n):s.attendees,transfer=h.travel[p.v]+(scenario.delay||0);
 const food=Math.max(meals*m.rate*(scenario.inflation||1),v.fbmin);
 // Base quantities remain paid. Backup rooms are added at EUR210 per night.
 const costs=[v.rental,busCount*650,bookedRooms*s.nights*h.rate+extraRooms*s.nights*210,food,staff*144,a.base+p.k*a.station];
 const total=costs.reduce((a,b)=>a+b,0);
 const checks=[{name:'Hall seats',used:n,limit:v.capacity},{name:'Hotel rooms',used:rooms,limit:roomSupply},{name:'Transfer seats',used:rooms,limit:busCount*40},{name:'Meal covers',used:n,limit:meals},{name:'Staff positions',used:needStaff,limit:staff},{name:'Activation slots',used:target,limit:slots},{name:'Transfer minutes',used:rooms?transfer:0,limit:s.maxTransfer},{name:'Budget',used:total,limit:s.budget},{name:'Station space',used:p.k,limit:v.stations}];
 const failures=checks.filter(c=>c.used>c.limit+1e-8);
 return {...p,id:[p.v,p.h,p.m,p.a,p.k].join('-'),venue:v.name,hotel:h.name,menu:m.name,activation:a.name,n,rooms,bookedRooms,extraRooms,busCount,staff,slots,target,transfer:rooms?transfer:0,costs,total,checks,failures,feasible:failures.length===0,scenario:scenario.id,recovery};
}
function plans(s){validate(s);const out=[];for(let v=0;v<3;v++)for(let h=0;h<3;h++)for(let m=0;m<2;m++)for(let a=0;a<2;a++)for(let k=1;k<=6;k++)out.push(evaluate(s,{v,h,m,a,k}));return out.sort((a,b)=>a.total-b.total||a.id.localeCompare(b.id));}
function replan(s,scenario){let t=copy(s);t.attendees=Math.ceil(s.attendees*scenario.attendance);if(t.attendees>240)return null;t.window=Math.max(30,s.window-(scenario.downtime||0));if(s.window-(scenario.downtime||0)<30)return null;for(const h of t.hotels){h.rooms=Math.max(0,h.rooms-(scenario.lost||0));h.travel=h.travel.map(x=>x+(scenario.delay||0));}for(const m of t.menus)m.rate*=scenario.inflation||1;return plans(t).find(p=>p.feasible)||null;}
const api={defaults,categories,scenarios,copy,validate,evaluate,plans,replan};if(typeof module!=='undefined')module.exports=api;root.EventLab=api;
})(typeof window==='undefined'?globalThis:window);
