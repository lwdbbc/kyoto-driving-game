'use strict';
// 坐标 u 沿主路，v 指向左侧停车区。每一处使用独立的角点判定。
const places = [
  ['river', '鸭川河畔', 13, 6.12, '河畔停车区', '流水与堤岸步道'],
  ['mall', '四条河原町', 65, 12.6, '商场 B1', '地下一层 · 步行前往商场'],
  ['gion', '八坂神社 · 祇园', 150, 10, '外围停车场', '神社与花见小路请步行参观'],
  ['coin', '花见小路', 250, 9.6, '投币停车场', '木格窗与町屋'],
  ['gas', '东山给油所', 330, 9, '加油站', '停在油泵旁，挂 P 后按 I 熄火'],
  ['garden', '青枫庭院', 470, 9.7, '庭院停车场', '石灯、青枫与踏石小径'],
  ['street', '竹影小径', 550, 4.6, '路边车位', '在竹林边稍作停留'],
  ['hachiman','八幡神社',640,10,'神社外围停车场','白墙石垣、朱红鸟居 · 参道请步行'],
  ['ninen','二年坂·三年坂',590,10,'传统街停车区','陶艺坡道 · 20公里限速'],
  ['sannen','高台寺',115,10,'传统街停车区','茶屋塔影 · 20公里限速'],
  ['peak','清水寺 · 东山观景台',934,0,'山景停车场','清水寺观景 · 安全掉头后返程'],
].map(([id, name, d, offset, kind, desc]) => ({
  id,
  name,
  d,
  offset,
  kind,
  desc,
  rate: PRICES.rates[id],
  r22New:loopR26.ids.includes(id)||id==='hachiman',
  r26:loopR26.ids.includes(id),
  s: id === 'river' ? 13 : id === 'peak' ? 262.1 : (loopR26.ids.includes(id)?loopR26.siteS(id)+offset:lineS(d)-offset),
  x: id === 'river' ? -offset : -d,
  angle: id === 'river' || id === 'peak' ? 0 : loopR26.ids.includes(id)?-PI/2:PI / 2,
}));
const lineLots = places.slice(1, -1).filter(b=>!b.r26),
  lineLotsEnd = Math.max(...lineLots.map(b=>b.d)) + 22,
  sights = ['river','mall','gion','coin','garden','street','hachiman','peak','ninen','sannen'].map(id=>places.find(b=>b.id===id));
const archivedSites=[['temple','历史 · 旧清水寺'],['fushimi','历史 · 伏见稻荷'],['kinkaku','历史 · 金阁寺'],['arashiyama','历史 · 岚山']].map(([id,name])=>({id,name,kind:'旧线路相册',rate:PRICES.rates[id],archived:true}));
const albumSights=[...sights,...archivedSites],spotBy=id=>places.find(b=>b.id===id)||archivedSites.find(b=>b.id===id);
const activeVisitCount=(t=trip)=>sights.filter(b=>t.visited.includes(b.id)).length;
const atU = (p, b) => (b.id === 'river' ? p.s - b.d : b.r26?p.x+b.d:-p.x-b.d);
const sideV = (d, s) => lineS(d) - s;
function inBay(p, b) {
  if (!b || abs(p.x - b.x) > 5 || abs(p.s - b.s) > 5) return false;
  if (b.id === 'peak') return parkStatus(p).inside;
  let t = angleDiff(p.a, b.angle),
    l = abs(cos(t)),
    m = abs(sin(t)),
    cross = b.angle ? abs(p.s - b.s) : abs(p.x - b.x),
    along = b.angle ? abs(p.x - b.x) : abs(p.s - b.s);
  return m < 0.205 && along + 2.475 * l + 0.975 * m <= 3.65 && cross + 0.975 * l + 2.475 * m <= 1.825;
}
function bayAt(p) {
  return places.find((b) => inBay(p, b));
}
function inLot(p) {
  const branchLot=loopR26.lotAt(p);if(branchLot)return branchLot;
  if(loopR26.branch(p)&&p.s>centerS(-p.x)+12)return null;
  if (p.x < -LOT + 1) return spotBy('peak');
  if (p.s < 25 && p.s > -13 && p.x < -4.43) return places[0];
  let d = -p.x;
  return lineLots.find((b) => abs(d - b.d) < 20 && sideV(d, p.s) > (b.id === 'street' ? 2.3 : 3.1));
}
function roadExtension(d, s) {
  if (d < 40 || d > lineLotsEnd) return false;
  let b = lineLots.find((b) => abs(d - b.d) < (b.id === 'mall' ? 19.25 : 19.55));
  if (!b) return false;
  let v = sideV(d, s),
    u = d - b.d;
  if (v < 0 || v > b.offset + (b.id === 'street' ? 1.97 : b.id === 'mall' ? 5.25 : 5.6)) return false;
  if (b.id === 'street') return true;
  if (b.id === 'mall' && v > 8.1 && abs(u) > 19.05) return false;
  if (v > b.offset + 2.13 && abs(u + 8.4) < 2.65) return false;
  if (abs(u) < 1.05 && (abs(v - 4.6) < 0.64 || (b.id === 'gas' && abs(v - 11.64) < 0.66))) return false;
  return true;
}
function garageDepth(d, s) {
  return abs(d - 65) < 20 ? -2.35 * ease((230 - s - 2.73) / 8.3) : 0;
}
// R31: same physical yellow bay in both travel directions. Direction is
// measured against the immediate carriageway, not trip.leg (tour choice).
const parkR31=(()=>{
  const cache=new Map();
  function u(p,b,dir){return atU(p,b)*dir;}
  function lane(b,t,dir){
    const raw=t*dir;
    if(b.id==='river')return [dir>0?-2:2.15,b.d+raw];
    if(b.r26)return [b.x+raw,loopR26.siteS(b.id)-(dir>0?0:4.1)];
    const d=b.d+raw;
    return [-d,dir>0?lineS(d):(d<130?mix(downLineS(130),234.15,ease((130-d)/22)):downLineS(d))];
  }
  function bayLine(b,t,dir){
    const raw=t*dir;
    return b.id==='river'?[b.x,b.s+raw]:b.r26?[b.x+raw,b.s]:[b.x-raw,b.s];
  }
  function pose(b,t,dir,exit,far,hold){
    const l=lane(b,t,dir),q=bayLine(b,t,dir),a=ease((far-Math.abs(t))/(far-hold));
    return [mix(l[0],q[0],a),mix(l[1],q[1],a)];
  }
  // Prevalidated curves: [outward entrance, outward exit, opposite
  // entrance, opposite exit] in metres. Each 0.2 m swept-car sample was
  // checked on the real roadFits mask; no slow search during a mobile frame.
  const spans={"river":[13.5,13.5,18,18],"mall":[22,22,25.5,25.5],"gion":[20,20,21.5,21.5],"coin":[19.5,19.5,25,20.5],"gas":[19,19,20,20],"garden":[24.5,19.5,20.5,25],"street":[18,18,18,18],"hachiman":[20.5,20,28.5,23],"ninen":[20,20,23.5,23.5],"sannen":[20,20,23.5,23.5]};
  function calculate(b,dir,exit){
    const key=b.id+':'+dir+':'+(+exit);if(cache.has(key))return cache.get(key);
    const a=spans[b.id],far=a?.[(dir<0?2:0)+(+exit)];if(!far)return null;
    const q={far,hold:1.5,exit,dir};cache.set(key,q);return q;
  }
  function samples(b,dir,exit,step=.2){
    const a=calculate(b,dir,exit),out=[];if(!a)return out;
    const start=exit?0:-a.far,end=exit?a.far:0,n=Math.ceil((end-start)/step);
    for(let i=0;i<=n;i++){
      const t=mix(start,end,i/n),p=pose(b,t,dir,exit,a.far,a.hold),l=pose(b,t-.025,dir,exit,a.far,a.hold),r=pose(b,t+.025,dir,exit,a.far,a.hold);
      out.push({x:p[0],s:p[1],a:Math.atan2(l[0]-r[0],r[1]-l[1]),t});
    }return out;
  }
  function headingDir(p,b){
    const q=b.id==='river'?0:b.r26?-PI/2:bearing(-p.x);
    return cos(angleDiff(p.a,q))>=0?1:-1;
  }
  function onLane(p,b,dir){
    const t=u(p,b,dir),a=b.id==='river'?0:b.r26?-PI/2:bearing(-p.x);
    const q=lane(b,t,dir);
    const off=Math.hypot(p.x-q[0],p.s-q[1]);
    return abs(angleDiff(p.a,a+(dir<0?PI:0)))<.68&&off<2.1;
  }
  function candidate(p,b){
    if(!b||b.id==='peak')return false;
    const raw=atU(p,b),reach=b.id==='river'?60:65;
    if(abs(raw)>reach)return false; // remote bays have no possible entry on either heading
    const dir=headingDir(p,b),t=raw*dir;
    if(t>2||t<-reach)return false;
    if(b.id==='river'&&p.s>74)return false;
    if(b.r26&&!loopR26.branch(p))return false;
    if(!b.r26&&b.id!=='river'&&(p.x>-12||p.s<190||loopR26.branch(p)&&p.s>centerS(-p.x)+10))return false;
    return onLane(p,b,dir);
  }
  function margin(p,b){
    const dir=headingDir(p,b),path=calculate(b,dir,false);
    if(!path)return -Infinity;
    // Oncoming-lane access starts early enough to cross only at the
    // driveway, not at an arbitrary point on the carriageway.
    const t=u(p,b,dir),lead=b.id==='river'&&dir>0?0:max(0,abs(p.v)*.7);
    return -t-path.far-lead+(b.id==='river'&&dir>0&&p.x<-2.4?2.5:0);
  }
  function point(b,t,dir,exit){const path=calculate(b,dir,exit);return path?pose(b,t,dir,exit,path.far,path.hold):lane(b,t,dir);}
  return {u,lane,calculate,samples,headingDir,onLane,candidate,margin,point};
})();

function nearStop(p) {
  const lot=spotBy(p.entry)||bayAt(p)||inLot(p);
  if(lot)return lot;
  if(p.x<-895)return spotBy('peak');
  let best=null,d=Infinity;
  for(const b of places)if(parkR31.candidate(p,b)){const n=abs(atU(p,b));if(n<d){best=b;d=n;}}
  return best;
}
let trip;
function newTrip(mode = 'standard') {
  return {
    mode,
    r26Version:1,r27Version:1,r27bVersion:1,r27cVersion:1,
    visited: [],
    stops: [],
    latch: null,
    active: null,
    epoch: 0,
    time: 0,
    km: 0,
    amount: PRICES.start[mode] ?? PRICES.start.standard,
    depositDeducted: 0,
    fuel: PRICES.tank * (mode === 'standard' ? 1 : mode === 'master' ? 0.45 : PRICES.initial),
    ledger: [],
    infractions: [],
    track: [],
    log: [],
    flags: {},
    ended: '',
    route: [],
    photos: {},
    r17Checkins: {},
    r17Plan: typeof tourR17==='undefined'?'free':tourR17.startPlan(),
    leg: 0,
  };
}
function beginJourney(p, run, begin) {
  trip = newTrip(run ? 'demo' : typeof modeChoice === 'string' ? modeChoice : 'standard');
  Object.assign(p, {
    hand: false,
    engine: true,
    stopTime: 0,
    parked: '',
    entry: '',
    leaving: false,
    reverseOK: false,
  });
}
function chooseGear(p, key) {
  if (abs(p.v) > 0.04) {
    flash('按 S 停稳后操作');
    return;
  }
  p.v = 0;
  p.gas = 0;
  p.brake = 0;
  if (key === 'KeyP') {
    p.gear = p.gear === 0 ? 1 : 0;
    p.parkAssist = false;
    p.guided = false;
    flash(p.gear ? '前进挡 D' : '驻车挡 P');
  }
  if (key === 'KeyB') {
    p.hand = !p.hand;
    flash(p.hand ? '驻车制动已开启' : '驻车制动已释放');
  }
  if (key === 'KeyI') {
    if (p.gear !== 0) return flash('请先挂 P 挡');
    if (!p.engine && trip.fuel <= 0) return flash('燃油耗尽 · 车辆无法启动');
    p.engine = !p.engine;
    if (trip.active?.id === 'gas' && !p.engine) trip.active.pump = true;
    flash(p.engine ? '发动机已启动' : '发动机已关闭');
  }
}
// 入口引导和按键使用相同的边界，给减速、转向及道闸留足距离。

function entryMargin(p,b){return b&&b.id!=='peak'?parkR31.margin(p,b):-Infinity;}
function canEnter(p,b){
  if(!b||b.id==='peak'||p.entry||p.gear!==1||p.hand||!p.engine||inLot(p))return false;
  return parkR31.candidate(p,b)&&entryMargin(p,b)>=0;
}
// A turning car must yield to real vehicles in the intersected lane.
// This is only speed assistance; the normal physical collision checks
// always run, and W remains the driver's pedal. Never drive through cars.
// Parking geometry is static: build its critical crossing points once per
// real bay/direction and entry/exit path, never cache live traffic decisions.
const parkingCriticalCache=new WeakMap();
function parkingCritical(b,dir,exit,path){
 if(parkingCriticalCache.has(path))return parkingCriticalCache.get(path);
 const t0=exit?0:-path.far,laneDirs=exit&&dir<0?[1,-1]:[dir>0?dir:1],critical=[];
 let x0=Infinity,x1=-Infinity,s0=Infinity,s1=-Infinity;
 for(let i=0;i<=12;i++){
  const t=t0+i*path.far/12,q=parkR31.point(b,t,dir,exit);
  if(laneDirs.some(laneDir=>{const lane=parkR31.lane(b,t*dir*laneDir,laneDir);return Math.hypot(q[0]-lane[0],q[1]-lane[1])<2.0;})){
    critical.push(q);x0=min(x0,q[0]);x1=max(x1,q[0]);s0=min(s0,q[1]);s1=max(s1,q[1]);
  }
 }
 const result={critical,x0,x1,s0,s1};parkingCriticalCache.set(path,result);return result;
}
function parkingConflict(p,b,dir,exit,path){
  if(dir>0&&!exit)return false; // adjacent-side entrance needs no opposing lane crossing
  const {critical,x0,x1,s0,s1}=parkingCritical(b,dir,exit,path);
  if(!critical.length)return false;
  const cars=[];
  if(typeof ai!=='undefined'&&!ai.gone)cars.push(ai);
  if(typeof passingS==='function'){
    cars.push({x:2.17,s:p.unit??106,a:PI,v:p.unitSpeed??6.4},{x:2.15,s:passingS(p),a:PI,v:p.passSpeed??8.4});
  }
  if(typeof extraTraffic!=='undefined')cars.push(...extraTraffic.filter(c=>!c.pending&&c.mesh.root.visible));
  if(typeof hillMeetR24!=='undefined'){const c=hillMeetR24.current();if(c)cars.push(c);}
  cars.push(...loopR26.trafficCars());
  for(const c of cars){
    const a=c.a??0,v=abs(c.v??0),range=max(12,min(64,v*7.5));
    // Bounding radius covers both original tests (near 5.4 m OR forward
    // range plus lateral 2.55 m). The +.01 guard avoids boundary rounding.
    const r=Math.hypot(range,2.55)+.01;
    if(c.x<x0-r||c.x>x1+r||c.s<s0-r||c.s>s1+r)continue;
    const co=cos(a),si=sin(a);
    for(const q of critical){
      const dx=q[0]-c.x,ds=q[1]-c.s,along=ds*co-dx*si,lat=dx*co+ds*si;
      if(Math.hypot(dx,ds)<5.4||along>0&&along<range&&abs(lat)<2.55)return true;
    }
  }
  return false;
}
function lawfulParkingYield(p){
  if(!p.entry||!p.r31ParkWait||p.r31ParkCommitted||p.gear!==1||p.hand||!p.engine||abs(p.v)>.15)return false;
  const b=spotBy(p.entry),dir=p.r31ParkDir,a=b&&parkR31.calculate(b,dir,p.leaving);
  return !!(a&&parkingConflict(p,b,dir,p.leaving,a)&& (p.leaving?inLot(p)===b:parkR31.onLane(p,b,dir)));
}
function lawfulParkingTurn(p){
  const b=spotBy(p.entry),dir=p.r31ParkDir,path=b&&parkR31.calculate(b,dir,p.leaving);
  if(!path||!p.r31ParkTurning||p.gear!==1||p.hand||!p.engine||abs(p.v)>3.15)return false;
  const u=parkR31.u(p,b,dir),q=parkR31.point(b,u,dir,p.leaving);
  return (p.leaving?u>=-.5&&u<=path.far+.4:u>=-path.far-.4&&u<.8)&&Math.hypot(p.x-q[0],p.s-q[1])<1.0;
}
// R92: a driver using manual controls has the same right to use a
// marked two-direction driveway as the parking guide. Verify the actual
// low-speed pose AND heading against the existing validated swept curve.
// Nearby straight opposing-lane travel is not exempt.
function lawfulManualParkingTurn(p,prev){
  if(!prev||p.gear!==1||p.hand||!p.engine||abs(p.v)>3.15||p.contact)return false;
  for(const b of places){
    if(b.id==='peak'||Math.abs(atU(p,b))>32||Math.hypot(p.x-b.x,p.s-b.s)>38)continue;
    for(const dir of [1,-1])for(const exit of [false,true]){
      const path=parkR31.calculate(b,dir,exit);if(!path)continue;
      const t=parkR31.u(p,b,dir),last=parkR31.u(prev,b,dir);
      if(t-last<-.025||(exit?t<-.55||t>path.far+.65:t< -path.far-.65||t>.8))continue;
      const q=parkR31.point(b,t,dir,exit),l=parkR31.lane(b,t,dir);
      if(Math.hypot(p.x-q[0],p.s-q[1])>1.35||Math.hypot(q[0]-l[0],q[1]-l[1])<.8)continue;
      const a=parkR31.point(b,t-.20,dir,exit),z=parkR31.point(b,t+.20,dir,exit),heading=Math.atan2(a[0]-z[0],z[1]-a[1]);
      if(abs(angleDiff(p.a,heading))<.63)return true;
    }
  }
  return false;
}
function clearParkingGuide(p){p.entry='';p.leaving=false;p.r31ParkDir=null;p.r31ParkWait=false;p.r31ParkTurning=false;p.r31ParkCommitted=false;}
function chooseStop(p){
  let b=nearStop(p);
  if(p.entry&&!p.parked&&!inBay(p,b)){clearParkingGuide(p);return flash('已取消停车引导');}
  if(!b||b.id==='peak')return flash('请在沿途停车提示出现时按 G');
  if(p.gear!==1||p.hand||!p.engine)return flash('启动，挂 D 挡，松手刹');
  const leaving=inBay(p,b)||p.parked===b.id,dir=parkR31.headingDir(p,b);
  if(!leaving&&!canEnter(p,b))return flash('可手动驶入车位');
  if(!parkR31.calculate(b,dir,leaving))return flash('低速驶入车位');
  p.leaving=leaving;p.entry=b.id;p.r31ParkDir=dir;p.home=false;p.guided=false;
  p.r31ParkWait=false;p.r31ParkTurning=false;p.r31ParkCommitted=false;
  flash(leaving?'按住 W 驶出':'按住 W 入位，注意让行');
}
function bayPath(b,u,exit,dir=1){return parkR31.point(b,u,dir,exit);}
function stopSteer(p,control,manual,full=false){
  const b=spotBy(p.entry);if(!b||p.gear!==1)return;
  if(manual){clearParkingGuide(p);return;}
  const dir=p.r31ParkDir??parkR31.headingDir(p,b),u=parkR31.u(p,b,dir),exit=p.leaving,path=parkR31.calculate(b,dir,exit);
  if(!path){clearParkingGuide(p);return;}
  if(exit&&u>=path.far-.05){
    const q=parkR31.lane(b,u,dir),l=parkR31.lane(b,u-.1,dir),r=parkR31.lane(b,u+.1,dir);
    if(Math.hypot(p.x-q[0],p.s-q[1])<.65&&abs(angleDiff(Math.atan2(l[0]-r[0],r[1]-l[1]),p.a))<.32&&roadFits(p)){clearParkingGuide(p);return;}
  }
  const look=1.85+min(.40,abs(p.v)*.12),target=exit?u+look:u+look;
  const q=bayPath(b,target,exit,dir),dx=p.x-q[0],ds=q[1]-p.s,da=angleDiff(Math.atan2(dx,ds),p.a);
  let goal=exit?min(2.45,max(.55,(path.far-u)*1.2)):min(u<-path.far-3?4.3:2.30,sqrt(2.0*max(0,-u)),max(0,-u)*1.4);
  if(!exit&&u>-.10)goal=0;
  p.r31ParkWait=false;
  if((dir<0||exit)&&!p.r31ParkCommitted){
    const risk=parkingConflict(p,b,dir,exit,path);
    const before=exit?u<1.3:u<-path.far+1.3;
    if(before&&risk){
      const gap=exit?0:max(0,-path.far-.75-u);
      goal=min(goal,gap*1.12,sqrt(gap*2.2));p.r31ParkWait=gap<.5;
    }else if(exit?u>.35:u>-path.far-.25)p.r31ParkCommitted=true;
  }
  const z=pedal(p,{goal,steer:Math.atan(5.94*sin(da)/max(1.5,Math.hypot(dx,ds)))});
  p.r31ParkTurning=abs(u)<path.far+.25;
  control.steer=z.steer;control.gas=full?z.gas:min(+!!keys.KeyW,z.gas);control.brake=full?z.brake:max(+!!keys.KeyS,z.brake);
}
function visitStep(p, dt) {
  if (trip.mode === 'demo' || trip.ended) return;
  const b = abs(p.v) < 0.001 ? bayAt(p) : null;
  if (!b) {
    p.parked = '';
    p.stopTime = 0;
    return;
  }
  p.parked = b.id;
  if (b.id === 'peak' && !p.reverseOK) {
    p.stopTime = 0;
    return;
  }
  if (p.gear !== 0 || !p.hand) {
    p.stopTime = 0;
    return;
  }
  p.stopTime += dt;
  // 同一仿真步更新计费、相册和返程。防止 2.99999999998 秒时先暂停了驾驶。
  if (p.stopTime >= 3 - 1e-7) p.stopTime = 3;
  if (p.stopTime < 3 || trip.latch === b.id || b.id === 'gas') return;
  trip.latch = b.id;
  clearParkingGuide(p);
  if (!trip.stops.includes(b.id)) trip.stops.push(b.id);
  if (!settleStop(b) || trip.ended) return;
  flash('停车已结算',3.2);
}

function garagePitch(d, s) {
  return Math.atan((garageDepth(d, s + 0.35) - garageDepth(d, s - 0.35)) / 0.7);
}
