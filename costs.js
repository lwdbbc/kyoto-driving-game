'use strict';
function unlimited() {
  return trip.mode === 'free' || trip.mode === 'demo';
}
function namedPlace(p) {
  if(abs(p.x)<15&&abs(p.s-232)<24)return 'A · 东岸十字路口';
  if(abs(p.x+700)<18&&abs(p.s-270)<22)return 'B · 十字路口';
  let b = inLot(p);
  if (b) return b.name;
  if(loopR26.southArm(p.x,p.s))return 'B 十字路口 · 新线路预留';
  if(loopR26.trafficLane(p)||((p.s>max(245,centerS(-p.x)+9)||abs(p.x)<9&&p.s>245)&&loopR26.nearby(p.x,p.s,8)))return loopR26.stage(p);
  if (p.x < -129) return sectionName(-p.x);
  return p.x < -10 && p.s > 200
    ? '东岸商店街'
    : p.s < 29
      ? '鸭川河畔'
      : p.s < 157
        ? '鸭川大桥'
        : '东岸街口';
}
function stampTime(seconds) {
  let t = Math.floor(seconds);
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
function result(reason, outcome) {
  if (trip.ended || (typeof r35Enforcement!=='undefined'&&r35Enforcement.activeFlight())) return;
  if (outcome === 'voluntary' || outcome === 'fuel') {
    // Ending a trip is not a new offense or a new expense.
    trip.r104Ending = outcome;
    if (typeof r104CancelRefuel === 'function') r104CancelRefuel();
    if (typeof clearPhone === 'function') clearPhone();
    if (typeof releaseDriveKeys === 'function') releaseDriveKeys();
    if (typeof r31Autopilot !== 'undefined') r31Autopilot.takeover();
  } else {
    // Legacy enforcement termination remains a police/inspection outcome.
    if(typeof r35Enforcement!=='undefined')r35Enforcement.settleOutstanding();
    trip.r104Ending=/燃油|油尽|抛锚/.test(reason)?'fuel':/违章|违停|违规|检查|停车|停驶|行程中止/.test(reason)?'police':'voluntary';
  }
  trip.ended = reason;
  state.v = state.gas = state.brake = 0;
  state.engine = false;
  keys = {};
  if (typeof scheduleReport === 'function') scheduleReport();
}
function charge(what, amount, where, token) {
  if (trip.ended || !Number.isFinite(amount) || amount < 0 || !Number.isInteger(amount)) return false;
  if (token && trip.ledger.some((line) => line.token === token)) return false;
  if (unlimited()) return true;
  let paid = Math.min(amount, trip.amount);
  let depositPart = amount - paid;
  trip.amount -= paid;
  if (depositPart > 0) trip.depositDeducted = (trip.depositDeducted || 0) + depositPart;
  trip.ledger.push({
    what,
    where,
    amount: paid,
    deposit: depositPart,
    due: amount,
    at: trip.time,
    when: new Date().toISOString(),
    left: trip.amount,
    token,
  });
  if (depositPart > 0 && paid > 0) {
    flash(what + '　−¥' + paid + ' · 扣保证金 −¥' + depositPart, 3.2);
  } else if (depositPart > 0) {
    flash(what + '　扣保证金 −¥' + depositPart, 3.2);
  } else if (paid) {
    flash(what + '　−¥' + paid + '　余额 ¥' + trip.amount, 3.2);
  }
  return true;
}
function settleStop(b) {
  if (!trip.active || trip.active.id !== b.id) enterSite(b);
  if (!trip.active.paid) {
    trip.active.paid = true;
    if (b.rate) charge('停车费', b.rate, b.name, 'parking/' + trip.active.n);
  }
  return !trip.ended;
}
function enterSite(b) {
  trip.active = { id: b.id, n: ++trip.epoch, paid: false, time: 0 };
  flash(
    unlimited()
      ? b.name + ' · 自由观光免费'
      : b.rate
        ? b.name + ' · ¥' + b.rate + ' / 次 · 驻车结算'
        : b.name + ' · ¥' + PRICES.litre + '/L',
    3,
  );
}
// R104: the physically short map uses a time-compressed fuel economy.
// Manual, assisted and autonomous driving share this one integration.
const R104_FUEL = Object.freeze({
  base:30, flightStart:3.5, flightEnd:4.25, rampSeconds:90,
  setup:1.5, litresPerSec:2, margin:1.3, reserve:1,
  plannedMovingPerM:.00011, updateSeconds:.5,
});
function r104FlightFactor(t=trip){
  const c=t.flags?.r35Case;
  if(!c||c.done||!c.r65Chasing)return 1;
  const age=max(0,t.time-(c.r92FlightAt??c.r65ChaseAt??t.time));
  return mix(R104_FUEL.flightStart,R104_FUEL.flightEnd,sat(age/R104_FUEL.rampSeconds));
}
function r104FuelUse(p,dt,last,factor=r104FlightFactor()){
  const ds=Math.hypot(p.x-last.x,p.s-last.s,gradeY(-p.x)-gradeY(-last.x));
  const v=abs(p.v),dv=max(0,(v-abs(last.v))/max(dt,.000001));
  const idle=dt*(p.gear===0?.54:.82)/3600;
  const movingPerM=.000073+.000000135*v*v+.000029*dv+.000028*p.gas*p.gas+.000012*p.brake;
  return {ds,idle,movingPerM,used:R104_FUEL.base*(idle+ds*movingPerM*factor)};
}
// Build numeric cumulative distances/time against authored geometry: the
// old route with every hill bend, the new dual-lane loop, and B's south arm.
// This is read-only. It never chooses a driving line or changes police,
// signals, traffic, road masks or speed limits. Current lane/projected
// location is selected from geometry, not historical tour route flags.
let r104FuelNetwork;
function r104BuildFuelNetwork(){
  const main=[];
  let length=0,time=0;
  for(let d=0;d<=LOT;d++){
    if(d){const ds=Math.hypot(1,centerS(d)-centerS(d-1),gradeY(d)-gradeY(d-1));
      length+=ds;time+=ds/(d>230&&d<=280?15/3.6:30/3.6);}
    main.push({m:length,t:time});
  }
  const gas=main[330],B=main[700],boundaryB=loopR26.project(-702,284).m,
    boundaryA=loopR26.project(2.15,232).m;
  const points=[{...loopR26.point(boundaryB),m:boundaryB},
    ...loopR26.points.filter(q=>q.m>boundaryB&&q.m<boundaryA),
    {...loopR26.point(boundaryA),m:boundaryA}];
  const ring=[{m:boundaryB,d:Math.hypot(points[0].x+700,points[0].s-270),t:0}];
  ring[0].t=ring[0].d/(15/3.6);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],q=ring[i-1];
    const ds=Math.hypot(b.x-a.x,b.s-a.s,gradeY(-b.x)-gradeY(-a.x));
    ring.push({m:b.m,d:q.d+ds,t:q.t+ds/(loopR26.commerceAt((a.m+b.m)/2)?15/3.6:30/3.6)});
  }
  const end=ring.at(-1),gap=Math.hypot(points.at(-1).x,points.at(-1).s-232);
  return {main,gas,B,ring,boundaryB,boundaryA,ringLength:end.d+gap,ringTime:end.t+gap/(15/3.6)};
}
function r104FuelPath(p){
  const n=r104FuelNetwork||(r104FuelNetwork=r104BuildFuelNetwork());
  const {main,gas,B,ring,boundaryB,boundaryA,ringLength,ringTime}=n;
  const b=spotBy('gas');
  if(inBay(p,b))return {distance:0,seconds:0,route:'已到加油站',turnaround:false};
  const d=sat(-p.x,0,LOT),i=Math.floor(d),j=min(LOT,i+1),t=d-i,
    md=mix(main[i].m,main[j].m,t),mt=mix(main[i].t,main[j].t,t);
  const mainOff=Math.hypot(p.x+d,p.s-centerS(d));
  const q=loopR26.project(p.x,p.s,true);
  // A's vertical bank leg, normal hill and B's terminal branch.
  let distance,seconds,route,heading,off;
  if(loopR26.southArm(p.x,p.s)&&p.s<260){
    off=abs(p.x+700);distance=abs(270-p.s)+B.m-gas.m;
    seconds=abs(270-p.s)/(15/3.6)+B.t-gas.t;route='返回 B 路口，再往花见小路';heading=0;
  }else if((abs(p.x)<8&&p.s<232)||inLot(p)?.id==='river'){
    off=abs(p.x);distance=max(0,232-p.s)+gas.m;
    seconds=max(0,232-p.s)/(30/3.6)+gas.t;route='经 A 路口往东山';heading=0;
  }else if(q&&q.m>=boundaryB-14&&q.m<=boundaryA+5&&q.off<mainOff+1.2&&p.s>=245){
    let lo=0,hi=ring.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(ring[m].m<=q.m)lo=m;else hi=m;}
    const a=ring[lo],z=ring[hi],k=sat((q.m-a.m)/(z.m-a.m||1)),rd=mix(a.d,z.d,k),rt=mix(a.t,z.t,k);
    const viaA=ringLength-rd+gas.m,viaB=rd+B.m-gas.m;
    if(viaA<viaB){distance=viaA;seconds=ringTime-rt+gas.t;route='经 A 路口往东山';heading=q.heading;}
    else{distance=viaB;seconds=rt+B.t-gas.t;route='经 B 路口往花见小路';heading=q.heading+PI;}
    off=q.off;
  }else{
    distance=abs(md-gas.m);seconds=abs(mt-gas.t);
    const dir=d<330?1:-1;
    route=dir>0?'东山方向 · 花见小路之后':'往花见小路方向';
    heading=bearing(d)+(dir<0?PI:0);off=mainOff;
  }
  // Allow the actual entrance lane plus conservative delay for the two-way
  // parking throat, legal turn/queue and parking approach. No straight-line
  // arrow or claim of guaranteed range during an indefinite obstruction.
  const turnaround=Number.isFinite(p.a)&&abs(angleDiff(p.a,heading))>PI*.52;
  const side=Number.isFinite(off)?off:0;
  const pathDistance=distance+side+20;
  const pathSeconds=seconds+side/(10/3.6)+20/(10/3.6)+min(45,12+distance*.05)+(turnaround?18:0);
  return {distance:pathDistance,seconds:pathSeconds,route,turnaround};
}
function r104FuelEstimate(p,observed=R104_FUEL.plannedMovingPerM){
  const path=r104FuelPath(p),factor=r104FlightFactor();
  // Predict posted-limit legal driving conservatively, at the factor
  // the active fictional pursuit will reach by arrival. If recent actual
  // acceleration/speed cost more, reserve for that measured consumption.
  const c=trip.flags?.r35Case;
  const projectedFactor=factor===1?1:mix(R104_FUEL.flightStart,R104_FUEL.flightEnd,sat((trip.time-(c?.r92FlightAt??c?.r65ChaseAt??trip.time)+path.seconds)/R104_FUEL.rampSeconds));
  const rate=max(R104_FUEL.plannedMovingPerM,Number.isFinite(observed)?observed:0);
  const need=R104_FUEL.base*(path.seconds*.82/3600+path.distance*rate*projectedFactor);
  const threshold=path.distance===0?0:R104_FUEL.margin*need+R104_FUEL.reserve;
  return {...path,need,threshold,factor,projectedFactor,rate,remaining:trip.fuel,
    low:path.distance>0&&trip.fuel<=threshold,insufficient:path.distance>0&&trip.fuel<need};
}
function r104FuelWarning(p){
  if(unlimited()||trip.ended)return null;
  let f=trip.flags.r104Fuel;
  if(!f)f=trip.flags.r104Fuel={movingPerM:R104_FUEL.plannedMovingPerM,at:-Infinity};
  const factor=r104FlightFactor(),old=f.estimate;
  if(!old||trip.time-f.at>=R104_FUEL.updateSeconds||((factor===1)!==(old.factor===1))){
    f.estimate=r104FuelEstimate(p,f.movingPerM);f.at=trip.time;
  }
  return f.estimate;
}
function fuelStep(p, dt, last) {
  const usage=r104FuelUse(p,dt,last);
  trip.time += dt;
  trip.km += usage.ds * .001;
  if(unlimited())return;
  if(p.engine){
    const burned=min(trip.fuel,usage.used);
    trip.fuel=max(0,trip.fuel-burned);
    trip.r104Burned=(trip.r104Burned||0)+burned;
    const f=trip.flags.r104Fuel||(trip.flags.r104Fuel={movingPerM:R104_FUEL.plannedMovingPerM,at:-Infinity});
    // Settle over a moving-distance weighted 35 m window rather than
    // converting stationary idle into an unbounded per-metre estimate.
    if(usage.ds>.00001){
      const alpha=1-Math.exp(-usage.ds/35);
      f.movingPerM=mix(f.movingPerM,usage.movingPerM,alpha);
    }
  }
  if(!trip.fuel){
    if(!trip.flags.r104FuelExhausted){
      trip.flags.r104FuelExhausted=true;
      p.engine=false;p.gas=0;
      if(typeof r104EndForFuel==='function')r104EndForFuel();
      else if(!r35Enforcement.activeFlight())result('燃油耗尽 · 抛锚');
    }
    return;
  }
  // Keep R104's estimator warm; the persistent warning replaces the old
  // transient flash, which could be overwritten by other driving cues.
  r104FuelWarning(p);
}
// No fixed-percent trigger: use exactly the R104 cached path reserve and
// live litres. Urgency changes only presentation, never the fuel calculation.
function r105FuelAlert(p){
  if(!p.go||unlimited()||trip.ended||trip.fuel<=0||inBay(p,spotBy('gas'))||r106Hideout.refuelHere(p))return null;
  const q=r104FuelWarning(p);
  if(!q||q.distance<=0||trip.fuel>q.threshold)return null;
  const ratio=trip.fuel/max(.001,q.threshold);
  const level=ratio<=.35||trip.fuel<=2?3:ratio<=.70||trip.fuel<=4?2:1;
  return {...q,level,insufficient:trip.fuel<q.need};
}
let r104Pump=null;
function r104CanRefuel(p=state){
  return !trip.ended&&trip.fuel>0&&(inBay(p,spotBy('gas'))||r106Hideout.refuelHere(p))&&p.gear===0&&!p.engine&&abs(p.v)<=.00001;
}
function refuel(p,want,unit='litres'){
  if(!r104CanRefuel(p)||r104Pump||!Number.isFinite(want)||want<=0)return null;
  if(unit==='yen'&&!Number.isInteger(want))return null;
  const budget=unlimited()?Infinity:trip.amount,free=max(0,PRICES.tank-trip.fuel);
  const qty=min(free,unit==='yen'?want/PRICES.litre:want,budget/PRICES.litre);
  if(!Number.isFinite(qty)||qty<=1e-7)return null;
  // A single sale remains attached to its owning trip. Metered amount and
  // cash move together in each physics step; no reservation/deposit credit.
  r104Pump={owner:trip,qty,yen:unlimited()?0:Math.ceil(qty*PRICES.litre-1e-7),delivered:0,paid:0,elapsed:0,row:null,where:r106Hideout.refuelHere(p)==='mall'?'商场 B1 · 休息区':spotBy('gas').name};
  return r104Pump;
}
function r104RefuelStep(p,dt){
  const a=r104Pump;if(!a)return;
  if(a.owner!==trip||!r104CanRefuel(p)){r104CancelRefuel();return;}
  const old=a.elapsed;
  a.elapsed+=dt;
  const flow=max(0,a.elapsed-R104_FUEL.setup)-max(0,old-R104_FUEL.setup);
  const remaining=max(0,a.qty-a.delivered);
  const allowed=unlimited()?Infinity:max(0,(trip.amount+a.paid)/PRICES.litre-a.delivered);
  const add=min(remaining,flow*R104_FUEL.litresPerSec,PRICES.tank-trip.fuel,allowed);
  if(add>1e-8){
    const delivered=a.delivered+add,total=unlimited()?0:Math.ceil(delivered*PRICES.litre-1e-7),delta=total-a.paid;
    if(delta<=trip.amount||unlimited()){
      trip.fuel=min(PRICES.tank,trip.fuel+add);
      if(!unlimited()){
        trip.amount-=delta;
        if(!a.row){
          a.row={what:'加油',where:a.where,amount:0,deposit:0,due:0,at:trip.time,when:new Date().toISOString(),left:trip.amount,litres:0};
          trip.ledger.push(a.row);
        }
        Object.assign(a.row,{what:'加油 '+delivered.toFixed(3)+' L',amount:total,due:total,left:trip.amount,litres:delivered});
      }
      a.delivered=delivered;a.paid=total;
      if(trip.flags.r104Fuel)trip.flags.r104Fuel.at=-Infinity;
    }
  }
  const exhaustedFunds=!unlimited()&&trip.amount<=0&&a.delivered>=a.paid/PRICES.litre-1e-7;
  const done=a.delivered>=a.qty-1e-6||trip.fuel>=PRICES.tank-1e-6||exhaustedFunds;
  if(typeof r104PaintPump==='function')r104PaintPump(a,done);
  if(done){
    if(a.delivered>0&&trip.active?.id==='gas')trip.active.filled=true;
    r104Pump=null;
    if(typeof saveTrip==='function')saveTrip();
  }
}
// Engine-off fueling is never a modal pause. Cancel keeps all fuel and
// exact cumulative whole-yen payment actually delivered so far.
function r104CancelRefuel(close=true){
  const a=r104Pump;r104Pump=null;
  if(a&&a.owner===trip){
    if(a.delivered>0&&trip.active?.id==='gas')trip.active.filled=true;
    if(typeof saveTrip==='function')saveTrip();
  }
  if(close&&typeof el==='function'&&el('fuelBox')?.open)el('fuelBox').close();
  return a;
}
function roadsideRescue(){return false;} // no refill after fuel-out
function journeyStep(p, dt, last) {
  if (trip.mode === 'demo' || trip.ended) return;
  fuelStep(p, dt, last);
  if(trip.ended)return;
  r104RefuelStep(p,dt);
  let b = inLot(p) || bayAt(p);
  if (b) {
    if (!trip.active || trip.active.id !== b.id) enterSite(b);
    trip.active.time += dt;
  } else {
    trip.latch = null;
    trip.active = null;
  }
  visitStep(p, dt);
  if (typeof ruleStep === 'function') ruleStep(p, dt, last);
  if(trip.ended){r104CancelRefuel();return;}
  if (typeof logStep === 'function') logStep(p, dt);
}
