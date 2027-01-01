'use strict';
// 下山沿原地图左侧车道返回。只输出方向和目标速度，车辆仍走原有轮距、制动及碰撞模型。
const homeRoute = [];
function wp(x, s, limit) {
  homeRoute.push([x, s, limit]);
}
for (let s = 262; s < 266.7; s += 0.4) wp(-934, s, 2.54);
for (let a = 0; a < PI / 2; a += 0.0625) wp(-928 - 6 * cos(a), 266.7 + 6 * sin(a), 2.54);
for (let d = 928; d >= 714; d -= 0.5) {
  let s = d >= 168 ? hillS(d) + 0.7 : centerS(d) + 0.7 + 1.3 * (1 - ease((d - 130) / 38));
  wp(-d, s, d > 905 ? 2.58 : d > 130 ? min(4.89, legacyHillSpeed(d)) : d > 38 ? 7 : 3.72);
}
const homeOldRoute=homeRoute.slice();
function oldWp(x,s,limit){homeOldRoute.push([x,s,limit]);}
for(let d=713.5;d>=130;d-=.5){
 let lane=mix(hillS(d)+.7,downLineS(d),ease((714-d)/14));
 oldWp(-d,lane,min(4.89,legacyHillSpeed(d)));
}
for(let d=129.5;d>=8.65;d-=.5){
 let s=mix(downLineS(130),234.15,ease((130-d)/22));
 oldWp(-d,s,d>38?7:3.55);
}
oldWp(-8.65,234.15,3.2);
for(let a=.025;a<=PI/2;a+=.025)oldWp(-8.65+10.8*sin(a),223.35+10.8*cos(a),3.15);
oldWp(2.15,223.35,3.2);
for(let s=223;s>12.98;s-=.35)oldWp(2.15-8.27*ease((29-s)/13),s,s>202?3.56:s>52?8.66:s>32?5.3:2.35);
oldWp(-6.12,13,0);oldWp(-6.12,10,0);
for (const q of loopR26.points)wp(q.x,q.s,loopR26.routeSpeed(q));
for (let s = 206.65; s > 12.98; s -= 0.35)
  wp(2 - 8.12 * ease((29 - s) / 13), s, s > 202 ? 3.56 : s > 52 ? 8.66 : s > 32 ? 5.3 : 2.35);
wp(-6.12, 13, 0);
wp(-6.12, 10, 0);
function activeHomeRoute(p){return p.r29HomeRoute==='old'?homeOldRoute:homeRoute;}
// R33: same accepted alignment check, exposed read-only for explicit
// return readiness. No route motion is generated or started by this query.
function homeAlignment(p){
  function nearest(route){
    let best=Infinity,idx=0;
    for(let i=0;i<route.length-1;i++){let [x,s]=route[i],b=route[i+1],heading=Math.atan2(x-b[0],b[1]-s),dd=Math.hypot(p.x-x,p.s-s);
     if(abs(angleDiff(heading,p.a))>.9)continue;
     if(dd<best){best=dd;idx=i;}
    }return {best,idx};
  }
  let pref=r29Tour.choice(),route=pref==='old'?homeOldRoute:homeRoute,match=nearest(route);
  if(match.best>4){let other=pref==='old'?homeRoute:homeOldRoute,n=nearest(other);if(n.best<=4){pref=pref==='old'?'new':'old';route=other;match=n;}}
  return {pref,match};
}
function activateHome(p) {
  if (trip.leg !== 1 && !r29Tour.get().peak && !p.home) return flash('请先到清水寺再掉头');
  if (p.gear !== 1 || p.hand || !p.engine) return flash('启动后按 B 松手刹，P 切换 D 挡');
  if (p.home) {
    p.home = false;
    return flash('返程已切换手动驾驶');
  }
  const {pref,match}=homeAlignment(p);
  if(match.best>4)return flash('请掉头后靠左');
  p.hi=match.idx;p.r29HomeRoute=pref;
  p.home = true;
  p.entry = '';
  p.guided = false;
  flash('返程引导 · 按住 W，经'+(p.r29HomeRoute==='old'?'八幡与原路':'二年坂·三年坂、高台寺')+'返回起点');
}
// R45 return speed profile: static curvature and braking envelope.
const r45ReturnPaces=new WeakMap();
function r45ReturnPace(route,top){
 let packed=r45ReturnPaces.get(route);
 if(!packed){
  const n=route.length,m=new Float32Array(n),v=new Float32Array(n),ceiling=40/3.6-.075;
  for(let i=1;i<n;i++)m[i]=m[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]);
  for(let i=0;i<n;i++){
   let a=i,b=i;while(a>0&&m[i]-m[a]<3)a--;while(b<n-1&&m[b]-m[i]<3)b++;
   const h0=Math.atan2(route[a][0]-route[i][0],route[i][1]-route[a][1]),h1=Math.atan2(route[i][0]-route[b][0],route[b][1]-route[i][1]);
   const k=a===i||b===i?0:abs(angleDiff(h1,h0))/max(.1,(m[b]-m[a])*.5);
   const [x,s,legacy]=route[i],d=-x;
   let g=min(ceiling,k<.001?ceiling:sqrt(1.05/k));
   if(d>905||s<34&&abs(x)<15)g=min(g,legacy);
   if(abs(x+700)<20&&s<291&&s>249)g=min(g,4.5);
   if(abs(x)<13&&s>=218&&s<=250)g=min(g,3.2);
   v[i]=g;
  }
  for(let i=n-2;i>=0;i--)v[i]=min(v[i],sqrt(v[i+1]**2+2*.85*max(0,m[i+1]-m[i])));
  packed=v;r45ReturnPaces.set(route,packed);
 }
 return packed[top];
}
function homeDrive(p, c, manual, full = false) {
  if (manual || p.gear < 0) {
    p.home = false;
    return;
  }
  const route=activeHomeRoute(p);
  let dist = Infinity,
    top = p.hi;
  for (let j = max(0, p.hi - 3); j < min(route.length, p.hi + 13); j++) {
    let [x, s] = route[j],
      g = Math.hypot(p.x - x, p.s - s);
    if (g < dist) {
      dist = g;
      top = j;
    }
  }
  p.hi = top;
  let next = top,
    look = 0;
  while (next < route.length - 1 && look < max(3.06, p.v * 0.73)) {
    let a = route[next],
      b = route[++next];
    look += Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  let [x, s, goal] = route[next];
  goal=r45ReturnPace(route,top);
  if(-x>(p.r29HomeRoute==='old'?145:714)&&-x<906)s=hillMeetR24.assistLine(p,-x,s,-1);
  goal=loopR26.capFor(p,goal);
  const yielding=r29Tour.yieldGap(p);if(yielding)goal=min(goal,sqrt(3.2*yielding.gap),yielding.gap*.8);
  if (next === route.length - 1) goal = min(2.3, max(0, p.s - 13) * 1.15);
  let time = signalState.time;
  if (!p.r26Complete && !p.r26Active && p.x > -34 && p.x < -15.25 && !p.commitCross && p.s<245) {
    if (signalState.crossPhase===0 && time <= 13.8 && p.x > -20) p.commitCross = true;
    if (!p.commitCross) {
      let gap = -p.x - 18.27;
      goal = min(goal, sqrt(max(0, gap) * 2.45), max(0, gap) * 1.4);
      if (gap < 0.14) goal = 0;
    }
  }
  if (p.x > -5 && p.s < 238 && p.s > 218) {
    for (let { person } of walkers) {
      let h = person.root.position,
        ds = p.s + h.z;
      if (ds > 0 && abs(h.x - 2) < 2.45) goal = min(goal, max(0, ds - 4.9) * 0.81);
    }
  }
  if (top > route.length - 95 && p.s < 13.15) goal = 0;
  let dx = p.x - x,
    ds = s - p.s;
  let angle = angleDiff(Math.atan2(dx, ds), p.a);
  const plan={goal,steer:Math.atan((5.94 * sin(angle)) / max(1.9, Math.hypot(dx, ds)))};
  let ask = inLot(p)||p.entry||p.parkAssist ? pedal(p,plan) : cruisePedal(p,plan);
  c.steer = ask.steer;
  c.gas = full ? ask.gas : min(+!!keys.KeyW, ask.gas);
  c.brake = full ? ask.brake : max(+!!keys.KeyS, ask.brake);
  return {goal,steer:ask.steer};
}
function passingS(p) {
  return p.oncoming ?? 172 - ((p.time * 8.62) % 202);
}
function trafficPosition(p, dt) {
  if(!p.passPending&&r72HoldTraffic(p,{r72Key:'opposite',serial:p.passSerial||0})){p.passSpeed=0;return;}
  // A partially cached older traffic.js must not stop the driver's game.
  // The versioned R8 entry loads the shared flow helpers; only mixed-cache
  // recovery uses this previous safe-to-run fallback until reloading.
  if(typeof bridgeFlowPlan!=='function'||typeof trafficSpawnClear!=='function'){
    const pos=passingS(p),dist=pos-p.s;let target=8.62;
    if(dist>0&&abs(p.x-2.15)<2.2)target=min(target,max(0,dist-7)*.81);
    if(pos>247&&signalState.phase!==0)target=min(target,max(0,pos-249)*.95);
    p.passSpeed=toward(p.passSpeed??8.62,target,dt*4.6);
    p.oncoming=pos-p.passSpeed*dt;
    if(p.oncoming<-30)p.oncoming=trip.leg===1?305:172;
    return;
  }
  // A returning or repeated oncoming sedan uses the same real bridge
  // entrance as the bus. Wait for a safe gap instead of jumping into an
  // occupied lane, and keep the original first-drive starting position.
  if(p.passPending){
    if(!trafficSpawnClear(p,'bridge',-257,2.47,'opposite')||!r74MotionClear(p,'opposite',null,{x:2.15,s:257,a:PI},true))return;
    p.oncoming=257;p.passSpeed=7.6;p.passPending=false;p.passSerial=(p.passSerial||0)+1;
  }
  const pos=passingS(p),speed=p.passSpeed??8.62;
  const desired=8.62*(.975+.025*sin(p.time*.21+.6));
  const next=bridgeFlowPlan(p,pos,2.47,speed,desired,'opposite').step(dt,4.6,2.1);
  const old={x:2.15,s:pos,a:PI,mesh:r74CarSize},q={...old,s:-next.axis};
  if(r74MotionClear(p,'opposite',old,q)){p.passSpeed=next.v;p.oncoming=q.s;}else{p.passSpeed=0;p.oncoming=pos;}
  if(p.oncoming<-30){p.passPending=true;p.passSpeed=0;p.oncoming=-9999;}
}
function logStep(p, dt) {
  let b = namedPlace(p);
  if (!trip.route.length || b !== trip.route.at(-1).name)
    trip.route.push({ name: b, at: trip.time, km: trip.km });
  let last = trip.track.at(-1);
  if (!last || Math.hypot(last[0] - p.x, last[1] - p.s) > 4.2)
    trip.track.push([+p.x.toFixed(2), +p.s.toFixed(2)]);
  if (trip.latch === 'peak' && p.stopTime >= 3 && trip.leg === 0) {
    trip.leg = 1;
    trip.log.push({ what: '清水寺 · 倒车入位', t: trip.time });
  }
  r29Tour.tick(p,trip);
  if (trip.leg === 1 && trip.latch === 'river' && p.stopTime >= 3 && !trip.ended) {
    trip.leg = 2;
    p.home = false;
    trip.log.push({ what: '返回鸭川 · 行程完成', t: trip.time });
    // R27: completing the loop never forces a restart.
  }
}
// R54: separate observed driving, fictional story, challenge statistics,
// and economic settlement. Old rows are never mutated or charged again.
const R38_TRAFFIC_TYPES={
 red:['闯红灯',20,true],wrong:['逆向行驶',15,true],fast:['超速',8,false],line:['单次越线',5,false],danger:['危险变道',20,true],
 refusal:['停车检查挑战未完成',16,true],escape:['脱离追逐',22,true],unresolved:['检查流程未完成',20,true],
 hitAndRun:['事故后持续驶离',24,true],impound:['停驶处置费用',35,true],
 hit:['碰撞维修',12,false],priority:['未礼让行人',20,false],
 pedestrianHit:['重大行人事故',25,true],cyclistHit:['自行车碰擦费用',22,true],
 parking:['禁停提醒',10,false],crosswalk:['斑马线占压提醒',18,false],horn:['鸣笛提醒',10,false]
};
const r38Number=n=>Number.isFinite(Number(n))?Math.max(0,Math.round(Number(n))):0;
const R54_CHALLENGE_CODES=['refusal','escape','unresolved'];
const R54_DRIVING_CODES=['red','wrong','fast','priority','parking','crosswalk','horn','line','danger'];
const R54_IMPACT_CODES=['hit','pedestrianHit','cyclistHit'];
const R54_CATEGORIES={driving:'驾驶表现',challenge:'追逃挑战',expense:'维修与费用',disposition:'停驶处置',plot:'事故剧情'};
function r54Category(row,t){
 const c=row?.code;
 if(R54_CHALLENGE_CODES.includes(c))return row.r65Confirmed?'driving':'challenge';
 if(c==='impound')return 'disposition';
 if(R54_DRIVING_CODES.includes(c))return 'driving';
 if(c==='hit'&&row.r92HardContact===true)return 'driving';
 if(R54_IMPACT_CODES.includes(c))return row.actualImpact&&(row.r65Traffic||row.severity==='major'||c!=='hit')?'plot':'expense';
 if(c==='hitAndRun'){
  const f=t?.flags||{};
  const verified=row.plotEvidence===true||
   (f.r38Pursuit?.accidentFled>0&&(t.infractions||[]).some(r=>R54_IMPACT_CODES.includes(r.code)&&r.actualImpact&&(r.severity==='major'||r.code!=='hit')&&r.at<=row.at));
  return verified?'plot':'challenge';
 }
 return 'expense';
}
function r38TrafficRow(row,t){
 const known=Object.prototype.hasOwnProperty.call(R38_TRAFFIC_TYPES,row?.code)?R38_TRAFFIC_TYPES[row.code]:['其他游戏记录',0,false];
 const cash=r38Number(row?.amount),deposit=r38Number(row?.deposit),category=r54Category(row,t);
 const explicit=Number.isFinite(Number(row?.points))&&row?.points!=null;
 const risk=row?.severity==='major'||(row?.severity!=='minor'&&known[2]);
 // Historical score values remain in source. Only evaluated driving rows
 // enter the current displayed driver score, not challenge or repair fees.
 const scored=category==='driving'||category==='plot'&&row.r65Traffic;
 const major=scored&&risk,points=scored?(explicit?r38Number(row.points):known[1]):0;
 let label=known[0];
 if(category==='plot'&&R54_IMPACT_CODES.includes(row.code))label=row.code==='hit'?(row.r70Decision?'游戏内车辆事故 · '+row.r70Decision:'实际车辆事故'):row.code==='pedestrianHit'?'重大行人事故':'实际自行车事故';
 return {label,category,major,risk,points,cash,deposit,nominal:Math.max(cash+deposit,r38Number(row?.nominal))};
}
function r38ReportStats(t){
 const counts=Object.create(null),by=Object.create(null),rows=Array.isArray(t?.infractions)?t.infractions:[];
 const categories={driving:0,challenge:0,expense:0,disposition:0,plot:0};
 let total=0,major=0,cash=0,deposit=0,points=0,nominal=0;
 for(const row of rows){
  const code=typeof row?.code==='string'&&Object.prototype.hasOwnProperty.call(R38_TRAFFIC_TYPES,row.code)?row.code:'other',r=r38TrafficRow(row,t),key=r.category+':'+code;
  counts[code]=(counts[code]||0)+1;categories[r.category]++;
  const g=by[key]||(by[key]={code,category:r.category,label:r.label,count:0,major:0,points:0,cash:0,deposit:0,nominal:0});
  g.count++;g.major+=r.major?1:0;g.points+=r.points;g.cash+=r.cash;g.deposit+=r.deposit;g.nominal+=r.nominal;
  total+=r.category==='driving'||r.category==='plot'&&row.r65Traffic?1:0;major+=r.major?1:0;cash+=r.cash;deposit+=r.deposit;points+=r.points;nominal+=r.nominal;
 }
 const f=t?.flags||{},u=f.r38Pursuit||{},pursuit={};
 for(const k of ['interceptions','escapes','reacquisitions','refusals','level','clears','activeSeconds','peakPressure','duels','rallies','frontLocks','accidents','accidentFled','accidentCooperated'])pursuit[k]=r38Number(u[k]);
 const events=Array.isArray(f.r54ChallengeEvents)?f.r54ChallengeEvents:[];
 categories.challenge+=events.length;
 const challenge=Object.create(null);
 for(const row of events)challenge[row.code]=(challenge[row.code]||0)+1;
 // Include saved legacy events without converting them to new charges.
 for(const code of R54_CHALLENGE_CODES)challenge[code]=(challenge[code]||0)+(counts[code]||0);
 pursuit.escapes=Math.max(pursuit.escapes,r38Number(f.escapeCount),challenge.escape||0);
 pursuit.refusals=Math.max(pursuit.refusals,challenge.refusal||0);
 if(!pursuit.interceptions&&f.r35Case?.stage==='detained')pursuit.interceptions=1;
 if(!pursuit.frontLocks&&f.r35Case?.r54Containment?.locked)pursuit.frontLocks=1;
 const complete=!!(t?.r27Laps||t?.r29?.last?.full||t?.leg===2);
 const cleanBonus=t?.mode!=='demo'&&complete&&!total&&!categories.plot&&!categories.expense?10:0;
 const baseScore=Math.max(0,100-points);
 return {total,major,minor:total-major,counts,categories,challenge,events,
  groups:Object.values(by).sort((a,b)=>b.major-a.major||b.count-a.count||a.label.localeCompare(b.label,'zh-CN')),
  cash,deposit,totalPenalty:cash+deposit,nominal,points,pursuit,cleanBonus,baseScore,drivingScore:baseScore+cleanBonus};
}
const R53_GRADES=[
 {label:'安稳驾驶',short:'无扣分',color:'clean'},
 {label:'轻微提醒',short:'轻微',color:'light'},
 {label:'一般提醒',short:'一般',color:'normal'},
 {label:'危险驾驶表现',short:'危险',color:'danger'},
 {label:'事故后驶离剧情',short:'严重剧情',color:'severe'},
 {label:'多次事故剧情',short:'重大剧情',color:'extreme'}
];
function r53TrafficGrade(row){
 const category=r54Category(row,typeof trip!=='undefined'?trip:null);
 if(category==='plot')return row.code==='hitAndRun'?4:3;
 if(category!=='driving')return 0;
 if(r38TrafficRow(row).major)return 3;
 return ['horn','parking'].includes(row.code)?1:2;
}
function r53Verdict(t){
 const r=r38ReportStats(t),p=r.pursuit,free=t?.mode==='free'||t?.mode==='demo',rows=Array.isArray(t?.infractions)?t.infractions:[];
 const levels=[0,0,0,0,0,0],cases=Object.create(null),counts=Object.create(null);
 let level=0,actions=0,dispositions=0,actionCash=0,actionDue=0,dispositionCash=0,dispositionDue=0;
 for(const row of rows){
  const x=r38TrafficRow(row,t),code=String(row?.code||'other');
  if(code==='impound'){dispositions++;dispositionCash+=x.cash+x.deposit;dispositionDue+=x.nominal;continue;}
  actionCash+=x.cash+x.deposit;actionDue+=x.nominal;
  // Only witnessed serious impacts and recorded post-impact departure are
  // story evidence. Driver-rating categories and challenge states never
  // become charges, clauses, crimes, or additional story days.
  if(x.category!=='plot')continue;
  const g=code==='hitAndRun'?4:3;
  actions++;levels[g]++;level=Math.max(level,g);counts[code]=(counts[code]||0)+1;
  const a=cases[code]||(cases[code]={code,grade:g,label:x.label,clause:'剧情事件',count:0,points:0,cash:0,nominal:0,firstAt:row.at,where:row.where});
  a.count++;a.cash+=x.cash+x.deposit;a.nominal+=x.nominal;
 }
 const aggravating=[],mitigating=[],danger=levels[3],departures=levels[4];
 if(departures)aggravating.push('事故后实际持续驶离 '+departures+' 次');
 if(danger>=2)aggravating.push('实际事故累计 '+danger+' 次');
 if(departures&&danger>=2||departures>=2)level=5;
 if(p.accidentCooperated)mitigating.push('事故停车配合处理 '+p.accidentCooperated+' 次');
 const otherClears=Math.max(0,p.clears-p.accidentCooperated);
 if(otherClears)mitigating.push('检查流程完成 '+otherClears+' 次');
 let days=t?.ended&&dispositions&&departures?(level===5?8:5):0;
 if(days&&p.accidentCooperated)days=Math.max(1,days-Math.min(2,p.accidentCooperated));
 if(free)days=0;
 const grade=R53_GRADES[level];
 const qualified=free&&!dispositions?'观光资格不受限':dispositions?'本局车辆停驶 · 可重新出发':'可继续行程或重新出发';
 const majorPedestrian=!!counts.pedestrianHit;
 const sanction=free&&!dispositions?'观光模式 · 仅记录':!actions?'无事故剧情裁定':days?'剧情内停留 '+days+' 日':departures?'事故后驶离剧情 · 已记录':majorPedestrian?'重大行人事故 · 现场处理':'事故剧情 · 现场处理';
 return {level,grade,label:!actions?'独立驾驶与挑战评分':level===3?'实际事故剧情':grade.label,levels,actions,dispositions,actionCash,actionDue,dispositionCash,dispositionDue,points:r.points,days,qualified,sanction,
  aggravating,mitigating,cases:Object.values(cases).sort((a,b)=>b.grade-a.grade||a.firstAt-b.firstAt),
  warning:'各项为游戏评分或虚构剧情，不代表玩家违法，不另行扣费。',free,pursuit:r.pursuit};
}
function grades(t) {
  let count = activeVisitCount(t),
    initial = PRICES.start[t.mode] || 0,
    spent = t.ledger.reduce((n, v) => n + (v.amount||0), 0),
    traffic=r38ReportStats(t);
  return {
    count,
    spent,
    civil: traffic.baseScore,
    progress: Math.round((count * 100) / sights.length),
    efficiency: initial ? Math.round(((count * 1000) / Math.max(1, spent)) * 100) / 100 : null,
    traffic
  };
}
