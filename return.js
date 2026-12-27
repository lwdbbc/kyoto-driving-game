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
  flash('返程引导 · 按住 W，经'+(p.r29HomeRoute==='old'?'八幡与原路':'二年坂、三年坂')+'返回起点');
}
// R45 return speed profile: static curvature and braking envelope.
const r45ReturnPaces=new WeakMap();
function r45ReturnPace(route,top){
 let packed=r45ReturnPaces.get(route);
 if(!packed){
  const n=route.length,m=new Float32Array(n),v=new Float32Array(n),ceiling=40/3.6-.16;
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
    if (time >= 4 && time <= 13.8 && p.x > -20) p.commitCross = true;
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
  let ask = pedal(p, { goal, steer: Math.atan((5.94 * sin(angle)) / max(1.9, Math.hypot(dx, ds))) });
  c.steer = ask.steer;
  c.gas = full ? ask.gas : min(+!!keys.KeyW, ask.gas);
  c.brake = full ? ask.brake : max(+!!keys.KeyS, ask.brake);
  return {goal,steer:ask.steer};
}
function passingS(p) {
  return p.oncoming ?? 172 - ((p.time * 8.62) % 202);
}
function trafficPosition(p, dt) {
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
    if(!trafficSpawnClear(p,'bridge',-257,2.47,'opposite'))return;
    p.oncoming=257;p.passSpeed=7.6;p.passPending=false;p.passSerial=(p.passSerial||0)+1;
  }
  const pos=passingS(p),speed=p.passSpeed??8.62;
  const desired=8.62*(.975+.025*sin(p.time*.21+.6));
  const next=bridgeFlowPlan(p,pos,2.47,speed,desired,'opposite').step(dt,4.6,2.1);
  p.passSpeed=next.v;p.oncoming=-next.axis;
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
// R38: derive the journey settlement directly from immutable violation
// rows. Legacy rows keep their original amounts and point schedule;
// free-tour mode retains the records without an invented deduction.
const R38_TRAFFIC_TYPES={
 red:['闯红灯',20,true], wrong:['逆向行驶',15,true],
 fast:['超速',8,false], refusal:['拒绝停车检查',16,true],
 escape:['摆脱追逐',22,true], hitAndRun:['肇事后离开现场',24,true], impound:['严重违规停驶',35,true], unresolved:['未完成交通检查',20,true],
 hit:['碰撞维修',12,false], priority:['未礼让行人',20,false],
 pedestrianHit:['碰擦行人',25,true], cyclistHit:['碰擦自行车',22,true],
 parking:['违规停车',10,false], crosswalk:['占压斑马线',18,false], horn:['无故鸣笛',10,false]
};
const r38Number=n=>Number.isFinite(Number(n))?Math.max(0,Math.round(Number(n))):0;
function r38TrafficRow(row){
 const known=Object.prototype.hasOwnProperty.call(R38_TRAFFIC_TYPES,row?.code)?R38_TRAFFIC_TYPES[row.code]:['其他交通记录',0,false];
 const cash=r38Number(row?.amount),deposit=r38Number(row?.deposit);
 const explicit=Number.isFinite(Number(row?.points))&&row?.points!=null;
 const major=row?.severity==='major'||(row?.severity!=='minor'&&known[2]);
 return {label:known[0],major,points:explicit?r38Number(row.points):known[1],
  cash,deposit,nominal:Math.max(cash+deposit,r38Number(row?.nominal))};
}
function r38ReportStats(t){
 const counts=Object.create(null),by=Object.create(null),rows=Array.isArray(t?.infractions)?t.infractions:[];
 let major=0,cash=0,deposit=0,points=0,nominal=0;
 for(const row of rows){
  const code=typeof row?.code==='string'&&Object.prototype.hasOwnProperty.call(R38_TRAFFIC_TYPES,row.code)?row.code:'other',r=r38TrafficRow(row);
  counts[code]=(counts[code]||0)+1;
  const g=by[code]||(by[code]={code,label:r.label,count:0,major:0,points:0,cash:0,deposit:0,nominal:0});
  g.count++;g.major+=r.major?1:0;g.points+=r.points;g.cash+=r.cash;g.deposit+=r.deposit;g.nominal+=r.nominal;
  major+=r.major?1:0;cash+=r.cash;deposit+=r.deposit;points+=r.points;nominal+=r.nominal;
 }
 const f=t?.flags||{},u=f.r38Pursuit||{},pursuit={};
 for(const k of ['interceptions','escapes','reacquisitions','refusals','level','clears','activeSeconds','peakPressure','duels','rallies','frontLocks','accidents','accidentFled','accidentCooperated'])pursuit[k]=r38Number(u[k]);
 // Older saved journeys already stored escape counts independent of fines.
 pursuit.escapes=Math.max(pursuit.escapes,r38Number(f.escapeCount),counts.escape||0);
 pursuit.refusals=Math.max(pursuit.refusals,counts.refusal||0);
 if(!pursuit.interceptions&&f.r35Case?.stage==='detained')pursuit.interceptions=1;
 const complete=!!(t?.r27Laps||t?.r29?.last?.full||t?.leg===2);
 const cleanBonus=t?.mode!=='demo'&&complete&&!rows.length&&!pursuit.refusals&&!pursuit.escapes?10:0;
 const baseScore=Math.max(0,100-points);
 return {total:rows.length,major,minor:rows.length-major,counts,
  groups:Object.values(by).sort((a,b)=>b.major-a.major||b.count-a.count||a.label.localeCompare(b.label,'zh-CN')),
  cash,deposit,totalPenalty:cash+deposit,nominal,points,pursuit,cleanBonus,baseScore,drivingScore:baseScore+cleanBonus};
}
// R53 — fictional in-game code only. Classification does not mutate
// incident records, driving score, police state, balance or deposit.
// Terminal "impound" entries are enforcement outcomes, not new offences.
const R53_GRADES=[
 {label:'守规行程',short:'无违规',color:'clean'},
 {label:'轻微违规',short:'轻微',color:'light'},
 {label:'一般违规',short:'一般',color:'normal'},
 {label:'危险驾驶',short:'危险',color:'danger'},
 {label:'严重交通案件',short:'严重',color:'severe'},
 {label:'恶性交通案件',short:'恶性',color:'extreme'}
];
const R53_GAME_CODE={
 horn:['第1条','无故鸣笛'],parking:['第1条','违规停车'],crosswalk:['第1条','占压斑马线'],
 priority:['第2条','未礼让行人'],red:['第2条','闯红灯'],fast:['第2条','超速'],
 wrong:['第3条','持续逆向行驶'],hit:['第3条','车辆碰撞'],pedestrianHit:['第3条','碰擦行人'],cyclistHit:['第3条','碰擦自行车'],
 refusal:['第4条','拒绝停车检查'],escape:['第4条','脱离追捕'],hitAndRun:['第4条','肇事后离开现场'],unresolved:['第4条','未完成交通检查']
};
function r53TrafficGrade(row){
 const code=row?.code,major=r38TrafficRow(row).major;
 if(code==='impound')return 0;
 if(['refusal','escape','hitAndRun','unresolved'].includes(code))return 4;
 if(major)return 3;
 if(['horn','parking','hit'].includes(code))return 1;
 return 2;
}
function r53Verdict(t){
 const r=r38ReportStats(t),p=r.pursuit,free=t?.mode==='free'||t?.mode==='demo',rows=Array.isArray(t?.infractions)?t.infractions:[];
 const levels=[0,0,0,0,0,0],cases=Object.create(null),counts=Object.create(null);
 let level=0,actions=0,dispositions=0,actionCash=0,actionDue=0,dispositionCash=0,dispositionDue=0;
 for(const row of rows){
  const x=r38TrafficRow(row),g=r53TrafficGrade(row),code=String(row?.code||'other');
  if(code==='impound'){dispositions++;dispositionCash+=x.cash+x.deposit;dispositionDue+=x.nominal;continue;}
  actions++;levels[g]++;level=Math.max(level,g);counts[code]=(counts[code]||0)+1;
  actionCash+=x.cash+x.deposit;actionDue+=x.nominal;
  const clause=(g>=3&&['red','fast','priority','hit'].includes(code))?'第3条':(R53_GAME_CODE[code]?.[0]||'第2条');
  const label=code==='hit'?(g===1?'轻微碰擦维修':'严重车辆碰撞'):code==='red'&&g===3?'危险闯红灯':code==='fast'&&g===3?'危险超速':(R53_GAME_CODE[code]?.[1]||x.label);
  const key=code+'-'+g;
  const a=cases[key]||(cases[key]={code,grade:g,label,clause,count:0,points:0,cash:0,nominal:0,firstAt:row.at,where:row.where});
  a.count++;a.points+=x.points;a.cash+=x.cash+x.deposit;a.nominal+=x.nominal;
 }
 const aggravating=[],mitigating=[];
 const danger=levels[3],serious=levels[4],escapes=counts.escape||0,refusals=counts.refusal||0,hitAndRun=counts.hitAndRun||0;
 // Escalate based on recorded behavior, never on the impound fee or the
 // existence of a patrol. General tickets alone never become a felony.
 if(danger>=2){level=Math.max(level,4);aggravating.push('累计危险行为 '+danger+' 次');}
 if(hitAndRun)aggravating.push('肇事后离开现场 '+hitAndRun+' 次');
 if(refusals)aggravating.push('拒绝交通检查 '+refusals+' 次');
 if(escapes)aggravating.push('脱离追捕 '+escapes+' 次');
 if(counts.unresolved)aggravating.push('未完成交通检查 '+counts.unresolved+' 次');
 if(serious>=2||hitAndRun&&danger>=2||danger>=4){level=5;aggravating.push('多项严重／危险行为并罚（第5条）');}
 if(level===1&&actions>=3){level=2;aggravating.push('累计轻微违规 '+actions+' 次');}
 // These are actual cooperation flags, not conjecture based solely on
 // stopped speed or a clean record.
 if(p.accidentCooperated)mitigating.push('事故停车配合处理 '+p.accidentCooperated+' 次');
 const otherClears=Math.max(0,p.clears-p.accidentCooperated);
 if(otherClears)mitigating.push('配合检查后放行 '+otherClears+' 次');
 let days=level>=5?10:level===4?5:level===3&&dispositions?2:0;
 if(days&&level>=4)days+=Math.min(3,Math.max(0,serious-1)+Math.max(0,danger-2));
 if(days&&mitigating.length)days=Math.max(level>=5?6:level===4?2:0,days-Math.min(2,p.accidentCooperated+otherClears));
 if(free)days=0;
 const grade=R53_GRADES[level],qualified=level>=4?'本程驾驶资格撤销':dispositions?'本程停驶处置':'保留驾驶资格';
 const sanction=free?'观光模式 · 不执行处罚':level===0?(dispositions?'停驶处置（原始行为未记录）':'无处罚 · 结案'):level===1?'警告／维修结案':level===2?'交通扣款／记分结案':days?'判处游戏内拘留 '+days+' 日':'交通检查／记分结案';
 const label=free?'观光记录 · '+grade.label:level===0&&dispositions?'停驶记录 · 原始行为未记录':grade.label;
 return {level,grade,label,levels,actions,dispositions,actionCash,actionDue,dispositionCash,dispositionDue,points:r.points,
  days,qualified:free?'观光资格不受限':qualified,sanction,
  aggravating,mitigating,cases:Object.values(cases).sort((a,b)=>b.grade-a.grade||a.firstAt-b.firstAt),
  warning:free?'仅作行为记录，不执行判罚。':days?'拘留日数为游戏剧情裁定，可立即重新开局。':'已记录的款项在结算时不重复扣除。',
  free,pursuit:r.pursuit
 };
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
