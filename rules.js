'use strict';
function speedLimit(p) {
  const z = PRICES.limits;
  const ring=loopR26.limit(p);if(ring!=null)return ring;
  // A tour/parking marker must never impose the 10 km/h parking cap on
  // either marked travel lane. A true off-road bay still has its cap.
  const d=-p.x,road=(abs(p.x)<4.55&&p.s>-13&&p.s<286)||(d>10&&d<130&&abs(p.s-232.05)<4.3)||(d>=130&&d<920&&abs(p.s-centerS(d))<roadSpan(d)+.05);
  if(road&&d>=r28Speed.hanamikoji.lo&&d<r28Speed.hanamikoji.hi)return 20;
  return !road&&inLot(p)?z.lot:p.x<-140?z.hill:p.s<153?z.bridge:z.city;
}
let vbTimer = 0;
// R58: a brief driving cue, not the internal rule/fee ledger.
function showViolationAlert(code, what, amount, where = '', depositPart = 0, row=null) {
  const box=document.getElementById('violationBanner');if(!box)return;
  const cues={red:'红灯，请停车',wrong:'请靠左行驶',fast:'请减速',
    hit:'碰擦，请注意车距',pedestrianHit:'发生事故，请停车',cyclistHit:'注意自行车',
    hitAndRun:'请靠边停车',parking:'请驶离禁停区',crosswalk:'请让出斑马线',
    priority:'请礼让行人',horn:'请按需鸣笛',impound:'请停稳车辆'};
  const isHit=['hit','pedestrianHit','cyclistHit'].includes(code);
  document.getElementById('vbBadge').textContent='';
  document.getElementById('vbTitle').textContent=cues[code]||'请安全驾驶';
  document.getElementById('vbSub').textContent='';
  box.dataset.kind=isHit?'hit':code==='horn'?'horn':'rule';
  // Stylistic polarity only, never an exposed gameplay tier.
  box.dataset.severity=(row||trip.infractions.at(-1))?.severity||'minor';
  box.dataset.r38Severity=box.dataset.severity;
  box.hidden=false;box.classList.add('show');
  if(vbTimer){clearTimeout(vbTimer);vbTimer=0;}
  // Single wall/game-time deadline owned by r36Hud; no second timer or
  // animation that might hide a newer cue.
  r36Hud.fine(code);
}
function hasHornEmergency(p) {
  if (!p) return true;
  if (p.gear < 0 || p.contact) return true;
  // 检测车头前方 15m 内是否有行人/巡逻员/自行车或 12m 内有阻挡车辆
  const checkTarget = (qx, qs, maxFwd, maxLat) => {
    const dx = qx - p.x,
      ds = qs - p.s;
    const fwd = ds * cos(p.a) - dx * sin(p.a);
    const lat = dx * cos(p.a) + ds * sin(p.a);
    return fwd > -1.5 && fwd < maxFwd && abs(lat) < maxLat;
  };
  if (typeof walkers !== 'undefined') {
    for (let { person } of walkers)
      if (person.root.visible && checkTarget(person.root.position.x, -person.root.position.z, 15, 4.6)) return true;
  }
  if (typeof lotWalkers !== 'undefined') {
    for (let m of lotWalkers)
      if (m.root.parent?.visible && checkTarget(m.root.position.x, -m.root.position.z, 14, 4.5)) return true;
  }
  if (typeof beatOfficers !== 'undefined') {
    for (let { m } of beatOfficers)
      if (m.root.visible && checkTarget(m.root.position.x, -m.root.position.z, 14, 4.2)) return true;
  }
  if (typeof bikeList !== 'undefined') {
    for (let b of bikeList)
      if (b.root.visible && checkTarget(b.root.position.x, -b.root.position.z, 16, 4.5)) return true;
  }
  const cars = [ai, { x: 2.17, s: p.unit ?? 106 }, { x: 2.15, s: passingS(p) }];
  if (typeof extraTraffic !== 'undefined') {
    for (let c of extraTraffic) if (c.mesh.root.visible) cars.push(c);
  }
  const meeting=hillMeetR24.current();if(meeting)cars.push(meeting);
  for (let c of cars) {
    if (checkTarget(c.x, c.s, 12.5, 3.2)) return true;
  }
  return false;
}
function triggerHorn(p = state) {
  if (!p || paused || trip?.ended || p.finish) return;
  if (typeof playCarHorn === 'function') playCarHorn();
  const hb = document.getElementById('wheelHorn');
  if (hb) {
    hb.classList.remove('honking');
    void hb.offsetWidth;
    hb.classList.add('honking');
  }
  if (!p.go || trip.mode === 'demo') {
    flash('🔊 请按需鸣笛', 2.0);
    return;
  }
  if (hasHornEmergency(p)) {
    flash('🔊 注意避让', 1.8);
    return;
  }
  incident('horn');
}
// R38: values are game scoring/fictional currency, not real penalties.
function r38OffenseMeta(code,amount,detail={}){
 // R58: all severity is a game rating from measured episode evidence.
 const speed=detail.speed??abs(state?.v||0)*3.6,limit=detail.limit??speedLimit(state);
 const r58Risk=r58GameRisk.event(code,{...detail,speed,limit});
 const priorRed=code==='red'?trip.infractions.filter(r=>r.code==='red').reduce((v,r)=>v+(Number.isFinite(r.r58Risk)?r.r58Risk:r58GameRisk.event('red',r))*Math.exp(-Math.max(0,trip.time-r.at)/(551.175/6)),0):0;
 const major=code==='hit'&&r100ActualRearEnd(detail)?true:code==='hit'&&(detail.actualImpact&&detail.cause==='vehicle'||detail.r92HardContact)&&Number(detail.relativeSpeed??speed)>=R92_RULE.hardImpact?true:detail.r92Risk?true:detail.r86Signal?.phase===2&&code==='red'?true:detail.r92HardContact&&code==='hit'?true:detail.severity?detail.severity==='major':
  r58Risk+priorRed>=1||['hitAndRun','impound'].includes(code);
 const points=({red:major?20:10,wrong:15,line:5,danger:20,fast:major?14:8,parking:5,crosswalk:8,priority:10,horn:5,hit:detail.actualImpact||detail.r92HardContact?(major?12:6):0,pedestrianHit:detail.actualImpact?25:0,cyclistHit:detail.actualImpact?14:0,hitAndRun:detail.plotEvidence?24:0,refusal:detail.r65Confirmed?16:0,escape:detail.r65Confirmed?22:0})[code]||0;
 return {severity:major?'major':'minor',points,r58Risk,limit};
}
// R70: game-only contact assessment from the actual collider pose and
// relative velocity. Never claim a real legal finding. Ambiguous side
// contact is recorded without inventing fault.
function r70ContactEvidence(prev,p,other){
 const dx=other.x-prev.x,ds=other.s-prev.s,a=prev.a,ha=other.a??0;
 const f=ds*Math.cos(a)-dx*Math.sin(a),l=dx*Math.cos(a)+ds*Math.sin(a);
 const alignment=Math.cos(ha-a),own=p.v,otherAlong=(Number.isFinite(other.v)?other.v:0)*alignment;
 return {f,l,alignment,own,otherAlong};
}
function r70GameResponsibility(e){
 if(!e||![e.f,e.l,e.alignment,e.own,e.otherAlong].every(Number.isFinite))return '车辆碰撞 · 责任待定';
 const axial=Math.abs(e.f)>Math.abs(e.l)*1.7&&Math.abs(e.f)>2.5&&e.alignment>.86;
 if(axial&&e.f>0&&e.own>0&&e.own-e.otherAlong>.15)return '本车追尾责任';
 if(axial&&e.f<0&&e.own>=-.15&&e.otherAlong>0&&e.otherAlong-e.own>.15)return '后车追尾责任';
 if(axial&&e.f<0&&e.own<-.15&&Math.abs(e.otherAlong)<.15)return '本车倒车碰撞责任';
 return '车辆碰撞 · 责任待定';
}
// R100: a witnessed same-direction rear-end is an accident even at low
// closing speed. The oriented contact/velocity evidence is mandatory; a
// close pass, static object or road scrape does not satisfy this predicate.
function r100ActualRearEnd(detail){
 return !!(detail?.actualImpact&&detail.cause==='vehicle'&&r70GameResponsibility(detail.r70Contact)==='本车追尾责任');
}
function offense(code, what, amount, detail={}) {
  if (trip.mode === 'demo' || trip.ended) return;
  // Chase state transitions and deliberate game challenge button clicks
  // are gameplay telemetry only: no new offense row, points or currency.
  if(['refusal','escape','unresolved'].includes(code)&&!detail.r65Confirmed){
    const list=trip.flags.r54ChallengeEvents||(trip.flags.r54ChallengeEvents=[]);
    const item={code,what:({refusal:'停车检查挑战未完成',escape:'挑战脱离追逐',unresolved:'检查流程未完成'})[code],at:trip.time,where:namedPlace(state),x:state.x,s:state.s,category:'challenge'};
    list.push(item);
    if(typeof saveTrip==='function')saveTrip();
    return item;
  }
  const crash=trip.flags.r52Crash,limit=detail.limit??speedLimit(state);
  const plotEvidence=code==='hitAndRun'&&crash?.phase==='fled'&&crash.travel>(crash.departureDistance??r58GameRisk.departDistance(limit))&&crash.moving>(crash.departureSeconds??r58GameRisk.departSeconds(limit));
  if(plotEvidence)detail={...detail,plotEvidence:true,departureTravel:crash.travel,departureDistance:crash.departureDistance??r58GameRisk.departDistance(limit)};
  const meta=r38OffenseMeta(code,amount,detail);
  // A bare departure marker without observed accident evidence is only a
  // challenge record, never a fabricated charge or incident.
  if(code==='hitAndRun'&&!plotEvidence){
    const list=trip.flags.r54ChallengeEvents||(trip.flags.r54ChallengeEvents=[]);
    const item={code,what:'离开现场提示（无事故剧情证据）',at:trip.time,where:namedPlace(state),category:'challenge'};
    list.push(item);return item;
  }
  if(code==='red'&&meta.severity==='minor'&&amount===PRICES.penalties.red)amount=PRICES.penalties.redMinor;
  const scaled = trip.mode === 'master' ? Math.round(amount * 1.5) : amount;
  const paid = unlimited() ? 0 : min(scaled, trip.amount);
  const depositPart = unlimited() ? 0 : max(0, scaled - paid);
  if (['hit', 'pedestrianHit', 'cyclistHit'].includes(code)) {
    trip.flags.hitCount = (trip.flags.hitCount || 0) + 1;
  }
  let item = {
    code,
    what,
    at: trip.time,
    where: detail.r76Parking?.where ?? (code==='red'&&what==='十字路口闯红灯'?'B 十字路口':namedPlace(state)),
    x: detail.r76Parking?.x ?? state.x,
    s: detail.r76Parking?.s ?? state.s,
    ...(detail.r76Parking?{r76ParkingId:detail.r76Parking.id,r76ParkingAt:detail.r76Parking.at}:{}),
    amount: paid,
    deposit: depositPart,
    nominal: scaled,
    ...meta,
    ...(plotEvidence?{plotEvidence:true}:{}),
    ...(detail.r65Confirmed?{r65Confirmed:true}:{}),
    ...(detail.r91Refusal?{r91Refusal:detail.r91Refusal}:{}),
    ...(detail.r92Risk?{r92Risk:structuredClone(detail.r92Risk)}:{}),
    ...(detail.r92HardContact?{r92HardContact:true,r92ImpactNormal:detail.r92ImpactNormal}:{}),
    ...(detail.actualImpact||plotEvidence?{r65Traffic:true}:{}),
    speed:Math.round((detail.speed??abs(state.v)*3.6)*10)/10,
    ...(Number.isFinite(detail.relativeSpeed)?{relativeSpeed:detail.relativeSpeed}:{}),
    ...(detail.actualImpact&&detail.cause==='vehicle'&&detail.r70Contact?{r70Contact:detail.r70Contact,r70Decision:r70GameResponsibility(detail.r70Contact)}:{}),
    ...(Number.isFinite(detail.exposure)?{exposure:detail.exposure}:{}),
    ...(Number.isFinite(detail.distance)?{distance:detail.distance}:{}),
    ...(plotEvidence?{departureTravel:detail.departureTravel,departureDistance:detail.departureDistance,r90ImpactRow:crash.r90ImpactRow}:{}),
    ...(detail.cause?{cause:detail.cause}:{}),
    ...(detail.r86Signal?{r86Signal:detail.r86Signal}:{}),
    ...(detail.r86Episode?{r86Episode:detail.r86Episode}:{}),
    ...(detail.actualImpact?{actualImpact:true,impactX:detail.impactX,impactS:detail.impactS,personSource:detail.personSource}:{}),
  };
  trip.infractions.push(item);
  charge(what, scaled, item.where, 'event/' + trip.infractions.length);
  // Record and dispatch from the physical event before optional mobile HUD
  // or WebAudio effects. Capture mode skips audio; the actual phone doesn't.
  r35Enforcement.audit('violation',state,{index:trip.infractions.length-1,code,where:item.where,severity:item.severity,speed:item.speed,limit:item.limit,exposure:item.exposure,distance:item.distance,signal:item.r86Signal,actualImpact:!!item.actualImpact,amount:item.nominal});
  r35Enforcement.registerOffense(item);
  if(item.severity==='major'&&typeof saveTrip==='function')saveTrip();
  try{showViolationAlert(code, what, paid, item.where, depositPart,item);}
  catch(e){r35Enforcement.audit('optional-alert-error',state,{code,message:String(e).slice(0,120)});}
  if (ac && !recording && (detail.actualImpact || plotEvidence)){
   try{for (let k = 0; k < 2; k++) tone(650 + k * 175, 0.19, 0.19, ac.currentTime + 0.23 * k);}
   catch(e){r35Enforcement.audit('optional-audio-error',state,{code,message:String(e).slice(0,120)});}
  }
  return item;
}
function upgradeSpeedOffense(row,limit,evidence={}){
 if(!row||row.code!=='fast'||trip.ended)return;
 const total=trip.mode==='master'?Math.round(PRICES.penalties.veryFast*1.5):PRICES.penalties.veryFast;
 if((row.nominal||0)>=total){r35Enforcement.registerOffense(row);return;}
 const diff=Math.max(0,total-(row.nominal||0)),paid=unlimited()?0:min(diff,trip.amount),dep=unlimited()?0:max(0,diff-paid);
 row.severity='major';row.points=14;row.what='超速';row.limit=limit;row.exposure=evidence.exposure??row.exposure;row.r58Risk=r58GameRisk.event('fast',{...evidence,limit,speed:abs(state.v)*3.6});row.amount+=paid;row.deposit+=dep;row.nominal=total;row.speed=Math.round(abs(state.v)*36)/10;
 charge(row.what+' · 补扣差额',diff,row.where,'upgrade/'+(trip.infractions.indexOf(row)+1));
 r35Enforcement.registerOffense(row);
 // Keep the measured-major dispatch independent of optional mobile HUD.
 try{showViolationAlert('fast',row.what,paid,row.where,dep,row);}
 catch(e){r35Enforcement.audit('optional-alert-error',state,{code:'fast',message:String(e).slice(0,120)});}
 if(typeof saveTrip==='function')saveTrip();
}
function incident(code, speed = 0, detail={}) {
  if (trip.mode === 'demo' || trip.ended) return;
  const f = trip.flags;
  if (code === 'red') {
    let key = signalState.cycle + ':' + (state.turn ? 'cross' : 'bridge');
    if (key !== f.redKey) {
      f.redKey = key;
      offense('red', '闯红灯', PRICES.penalties.red,{speed:abs(state.v)*3.6});
    }
  } else if (code === 'hit') {
    let row;
    if (!f.hitLock||detail.r100FreshRearEnd&&r100ActualRearEnd(detail)){
      const evidence={...detail,speed:abs(speed)*3.6,limit:speedLimit(state)};
      const impact=detail.relativeSpeed??evidence.speed;
      const decision=detail.actualImpact&&detail.cause==='vehicle'?r70GameResponsibility(detail.r70Contact):'';
      const behavior=decision.includes('追尾')?'追尾碰撞':decision.includes('倒车')?'倒车碰撞':detail.actualImpact?'车辆碰撞':'碰撞维修';
      row=offense('hit',behavior,PRICES.repair[impact/3.6>=8?2:impact/3.6>=4?1:0],evidence);
    }
    f.hitLock = true;
    f.touch = trip.time;
    f.clear = 0;
    return row;
  } else if (code === 'priority' && trip.time > (f.yieldAgain ?? -1)) {
    f.yieldAgain = trip.time + 12;
    offense('priority', '未礼让行人', PRICES.penalties.priority);
  } else if (code === 'pedestrianHit' && (detail.physicalEpisode||trip.time > (f.pedHitAgain ?? -1))) {
    f.pedHitAgain = trip.time + 5;
    return offense('pedestrianHit', '重大行人事故', PRICES.penalties.pedestrianHit,{...detail,severity:detail.actualImpact?'major':undefined,speed:abs(speed)*3.6});
  } else if (code === 'cyclistHit' && (detail.physicalEpisode||trip.time > (f.bikeHitAgain ?? -1))) {
    f.bikeHitAgain = trip.time + 5;
    return offense('cyclistHit', '碰擦自行车赔付', PRICES.penalties.cyclistHit,{...detail,speed:abs(speed)*3.6});
  } else if (code === 'horn' && trip.time > (f.hornAgain ?? -1)) {
    f.hornAgain = trip.time + 2.5;
    offense('horn', '无故鸣笛', PRICES.penalties.horn);
  }
}
// A final decision takes priority over temporary in-drive alerts.
function r53ClearEndingAlerts(){
 if(vbTimer){clearTimeout(vbTimer);vbTimer=0;}
 for(const id of ['violationBanner','impoundBanner','r47Contest','r105FuelBanner']){
  const n=document.getElementById(id);if(n){n.hidden=true;n.classList.remove('show');}
 }
 const fuelGauge=document.getElementById('r105FuelGauge');if(fuelGauge)fuelGauge.dataset.level='0';
 const notice=document.getElementById('notice');if(notice)notice.textContent='';
 if(typeof noticeUntil!=='undefined')noticeUntil=0;
}
function hideImpoundUI() {
  const ban = document.getElementById('impoundBanner');
  if (ban) {ban.hidden=true;delete ban.dataset.r35;}
  const mod = document.getElementById('impoundModal');
  if (mod) {mod.hidden=true;delete mod.dataset.r35;}
}
function updateImpoundBanner(sec, maxSec, reasonTitle, stageMode) {
  const ban = document.getElementById('impoundBanner');
  if (!ban) return;
  const titleEl = document.getElementById('impoundBanTitle');
  const subEl = document.getElementById('impoundBanSub');
  const fillEl = document.getElementById('impoundBanFill');
  if (stageMode === 'tail') {
    r36Hud.police('old-tail');
    ban.hidden = false;
    ban.dataset.stage = 'police';
    if (titleEl) titleEl.textContent = '🚨 请靠左停车';
    if (subEl) subEl.textContent = '警车在后方';
    if (fillEl) fillEl.style.width = '100%';
    return;
  }
  if (stageMode === 'hidden' || stageMode === 'stakeout') {
    ban.hidden = true;
    return;
  }
  if (stageMode === 'trapped') {
    r36Hud.police('old-trapped');
    ban.hidden = false;
    ban.dataset.stage = 'police';
    if (titleEl) titleEl.textContent = '🚨 请停稳';
    if (subEl) subEl.textContent = '请等待交警';
    if (fillEl) fillEl.style.width = '100%';
    return;
  }
  if (stageMode === 'enforcing') {
    r36Hud.police('old-enforcing');
    ban.hidden = false;
    ban.dataset.stage = 'police';
    if (titleEl) titleEl.textContent = '🚔 正在检查';
    if (subEl) subEl.textContent = '请稍候';
    if (fillEl) fillEl.style.width = '100%';
    return;
  }
  const grace = PRICES.grace || 5;
  if (sec < grace || trip.ended) {
    ban.hidden = true;
    return;
  }
  const span = max(1, maxSec - grace);
  const elapsed = max(0, sec - grace);
  const left = max(0, Math.ceil(maxSec - sec));
  ban.hidden = false;
  ban.dataset.stage = stageMode === 'police' ? 'police' : elapsed >= span * 0.45 ? 'urgent' : 'warn';
  r36Hud.police('old-parking-'+ban.dataset.stage,stageMode==='police');
  if (titleEl) {
    titleEl.textContent =
      stageMode === 'police'
        ? '🚔 请配合检查 · ' + left + ' 秒'
        : '⚠ 禁停区 · 请驶离 · ' + left + ' 秒';
  }
  if (subEl) {
    subEl.textContent = stageMode === 'police' ? '可驶离；检查开始后请配合' : '此处严禁停放';
  }
  if (fillEl) fillEl.style.width = sat((elapsed / span) * 100, 0, 100).toFixed(1) + '%';
}
function showImpoundEnding(where, reasonTitle, reasonDesc, fee, customTitle = '', customDesc = '', isWanted = false) {
  const mod = document.getElementById('impoundModal');
  const ban = document.getElementById('impoundBanner');
  if (ban) ban.hidden = true;
  if (!mod) return;
  // The result gets a visible DOM before any optional summary builders.
  mod.hidden=false;mod.scrollTop=0;
  r53ClearEndingAlerts();mod.dataset.r35='yes';
  const f = trip.flags || {};
  const police=r104EndingKind(trip)==='police';
  mod.dataset.outcome=r104EndingKind(trip);
  mod.querySelector('.im-visual').hidden=!police||!f.impounded;
  mod.querySelector('.im-lightbar').hidden=!police;
  const moving=!!(f.r35Case?.done&&f.r35Case.stage==='detained');
  const depTotal = trip.depositDeducted || 0;
  const fineCash = trip.infractions.reduce((sum, x) => sum + (x.code === 'impound' ? 0 : x.amount || 0), 0);
  const fineDep = trip.infractions.reduce((sum, x) => sum + (x.code === 'impound' ? 0 : x.deposit || 0), 0);
  const totalRoadFine = fineCash + fineDep;
  const badgeEl = mod.querySelector('.im-badge');
  const headEl = mod.querySelector('h2');
  const descEl = document.getElementById('impoundDesc');
  const snapImg = document.getElementById('impoundSnapImg');
  const camLoc = document.getElementById('impoundCamLoc');
  const stampEl = document.getElementById('impoundStamp');
  const detTitle = document.getElementById('impoundDetTitle');
  const detSub = document.getElementById('impoundDetSub');
  const gridEl = document.getElementById('impoundGrid');

  if (badgeEl) badgeEl.textContent = police?'🚔 游戏挑战 · 行程结算':'京都兜风 · 行程结算';
  if (headEl) headEl.textContent = r104OutcomeLabel(trip);
  if (stampEl) stampEl.textContent = moving?'现场检查完毕':'停车检查';
  if (camLoc) camLoc.textContent = where;

  if (snapImg) {
    if (window._arrestSnapshotUrl) {
      snapImg.src = window._arrestSnapshotUrl;
      snapImg.hidden = false;
    } else {
      snapImg.hidden = true;
    }
  }
  if (detTitle) {
    detTitle.textContent = f.r35Case?.r65Outcome==='inspection'?'检查完成':'车辆暂停使用';
  }
  if(detSub)detSub.textContent='本次行程结束，可以重新出发';
  if(descEl)descEl.textContent=police&&f.r104StopIntent==='fuel'?'追捕期间燃油耗尽，已停稳并完成既有抓获流程。收藏照片保留。':!police?(r104EndingKind(trip)==='fuel'?'燃油已耗尽，车辆抛锚。':'主动结束本局，不增加违章、罚款或出警。')+' 已有游戏记录和收藏照片保留。':f.r35Case?.r65Outcome==='inspection'?'本次停车检查完成，游戏记录已结算。':moving||isWanted?'本次驾驶挑战已结束。车辆暂停使用，已收藏的照片仍保留。':'本次行程结束，可重新出发。';
  if (gridEl) {
    const fineVal = unlimited() ? '自由观光免扣' : '−¥' + totalRoadFine.toLocaleString();
    const depVal = unlimited() ? '免扣' : depTotal > 0 ? '−¥' + depTotal.toLocaleString() : '¥0';
    const impVal = unlimited() ? '免扣' : '−¥' + fee.toLocaleString();
    gridEl.innerHTML =
      '<div class="im-kpi"><span>驾驶及历史费用 / 维修</span><strong>' +
      fineVal +
      '</strong></div>' +
      '<div class="im-kpi' +
      (depTotal > 0 ? ' warn' : '') +
      '"><span>保证金扣除</span><strong>' +
      depVal +
      '</strong></div>' +
      '<div class="im-kpi"><span>停驶费用</span><strong>' +
      impVal +
      '</strong></div>' +
      '<div class="im-kpi"><span>行程结果</span><strong>本次行程结束</strong></div>';
  }
  // Put the judgment before the incident photograph so it is immediately
  // visible in landscape, and keep the existing itemized settlement below.
  const priorVerdict=mod.querySelector('.r53-verdict');if(priorVerdict)priorVerdict.remove();
  if(typeof r53VerdictPanel==='function')mod.querySelector('.im-head')?.insertAdjacentHTML('afterend',r53VerdictPanel(trip));
  if(gridEl&&typeof r38EndingSummary==='function')gridEl.insertAdjacentHTML('afterbegin',r38EndingSummary(trip,'驾驶表现与挑战结算',false));
  mod.hidden = false;mod.scrollTop=0;
}
// R61: keep the journey commitment and its result presentation separate.
// A rendering/summary failure must not stop a committed journey without
// a panel. The fallback shows the same recorded, fictional game charges.
function r61ShowCommittedEnding(c){
  try{showImpoundEnding(c.where,c.reasonTitle,c.reasonDesc,c.fee,c.customTitle,c.customDesc,c.isWanted);}
  catch(e){
    console.warn('详细结算显示暂不可用，使用基本结算',e);
    const mod=document.getElementById('impoundModal');
    if(!mod)return;
    mod.dataset.r35='yes';mod.hidden=false;mod.scrollTop=0;
    const head=mod.querySelector('h2'),desc=document.getElementById('impoundDesc'),grid=document.getElementById('impoundGrid');
    const police=r104EndingKind(trip)==='police';
    mod.querySelector('.im-visual').hidden=!police||!trip.flags?.impounded;
    mod.querySelector('.im-lightbar').hidden=!police;
    if(head)head.textContent=r104OutcomeLabel(trip);
    if(desc)desc.textContent='本局行程已结束，可查看记录、返回菜单或再来一局。';
    if(grid){
     grid.replaceChildren();
     try{grid.insertAdjacentHTML('afterbegin',r104EndingMetrics(trip));}catch(_){}
     const title=document.createElement('b');title.textContent='游戏判决 · 本局处罚结果';grid.appendChild(title);
     const summary=document.createElement('p');const rows=Array.isArray(trip.infractions)?trip.infractions:[];
     const driving=rows.filter(x=>['red','wrong','fast','priority','parking','crosswalk','horn','line','danger'].includes(x.code)||x.r65Confirmed||x.r92HardContact);
     const points=driving.reduce((n,x)=>n+(Number.isFinite(Number(x.points))&&x.points!=null?Math.max(0,Number(x.points)):R38_TRAFFIC_TYPES[x.code]?.[1]||0),0);
     summary.textContent='违章行为统计：'+driving.length+' 次 · 游戏扣分 '+points+' 分 · 本局费用 ¥'+rows.reduce((n,x)=>n+(Number(x.amount)||0)+(Number(x.deposit)||0),0).toLocaleString();
     grid.appendChild(summary);
    try{if(typeof r74VerdictCard==='function'){mod.querySelectorAll('.r53-verdict,.r74-combined-verdict').forEach(e=>e.remove());grid.insertAdjacentHTML('beforeend',r74VerdictCard(trip));}}catch(_){}
     let entries;
     try{entries=r73EventRows(trip);}catch(_){
      entries=rows.filter(r=>!['refusal','escape','unresolved','hitAndRun'].includes(r.code)||r.r65Confirmed||r.plotEvidence||r.amount||r.deposit).slice().sort((a,b)=>(a.at||0)-(b.at||0)).map(r=>({
       place:r.where||'地点未记录',
       behavior:r.code==='hit'&&r.r70Decision?r.r70Decision:r.code==='hitAndRun'&&r.plotEvidence?'肇事逃逸（事故后持续驶离）':r.what||'游戏记录',
       penalty:'余额扣除 ¥'+(Number(r.amount)||0).toLocaleString()+' · 保证金扣除 ¥'+(Number(r.deposit)||0).toLocaleString()+' · '+(Number(r.points)?'扣 '+Number(r.points)+' 分':'不扣分')
      }));
     }
     for(const e of entries){
      const el=document.createElement('div');
      el.textContent=e.place+' · '+e.behavior+' · '+e.penalty;
      grid.appendChild(el);
     }
     const note=document.createElement('p');note.textContent='以上为虚构游戏剧情和游戏币结算，非现实处罚。';grid.appendChild(note);
    }
  }
}
function finalizeImpoundCase(p, where, reasonTitle, reasonDesc, customTitle = '', customDesc = '', isWanted = false, movingCase = null) {
  const f = trip.flags;
  // A confirmed pursuit may only commit the captured ending from the
  // live boxed review and the present officer. Do not let a legacy or
  // stale save bypass the same geometric gate used by the controller.
  if(!f.impounded&&!trip.ended&&(!r35Enforcement.activeFlight()||
     !r35Enforcement.r77CaptureReady(p,movingCase))){
    r35Enforcement.audit('end-rejected',p,{reason:'missing-confirmed-capture'});return;
  }
  if(!f.impounded&&!trip.ended)r35Enforcement.audit('capture-end',p,{kind:movingCase.r65ReviewKind,evidence:movingCase.r86Rows||[],officerAt:movingCase.r61ArrivedAt,handsAt:movingCase.r83HandsSince});
  // Only one financial disposition per trip, even if the handler is retried.
  if(f.impounded||trip.ended){if(f.r61Settlement&&!trip.ended)trip.ended=f.r61Settlement.customTitle||'行程中止';if(f.r61Settlement&&document.getElementById('impoundModal')?.hidden)r61ShowCommittedEnding(f.r61Settlement);return;}
  f.impounded = true;
  // R66: the fictional disposition is proportional to confirmed game
  // scoring, with no additional service charge for cooperative inspection.
  // The older non-moving parking service retains its existing amount.
  const baseFee = movingCase?.r65Outcome==='inspection'?0:
    movingCase?.r65Outcome==='pursued'?(movingCase.r66Result||r66ChallengeProfile(trip.infractions,movingCase)).fee:(PRICES.penalties.impound||6000);
  const scaled = trip.mode === 'master' ? Math.round(baseFee * 1.5) : baseFee;
  const paid = unlimited() ? 0 : min(scaled, trip.amount);
  const depPart = unlimited() ? 0 : max(0, scaled - paid);
  trip.infractions.push({
    code: 'impound',
    what: movingCase?.r65Outcome==='inspection'?'检查完成（无额外停驶费用）':'本局车辆停驶处置费用',
    at: trip.time,
    where,
    x: p.x,
    s: p.s,
    amount: paid,
    deposit: depPart,
    nominal: scaled,
    severity:'minor',points:0,category:'disposition',
  });
  if (!unlimited() && scaled > 0) {
    trip.amount -= paid;
    if (depPart > 0) trip.depositDeducted = (trip.depositDeducted || 0) + depPart;
    trip.ledger.push({
      what: isWanted ? '检查后停驶费用' : '禁停停驶费用',
      where,
      amount: paid,
      deposit: depPart,
      due: scaled,
      at: trip.time,
      when: new Date().toISOString(),
      left: trip.amount,
      token: 'event/impound',
    });
  }
  // Mark the game result before optional sound, persistence or graphics.
  f.r61Settlement={where,reasonTitle,reasonDesc,fee:scaled,customTitle,customDesc,isWanted};
  if(movingCase){movingCase.done=true;movingCase.stage='detained';impoundScene.phase='r35_detained';}
  else if (typeof finalizeImpoundArrival === 'function') {try{finalizeImpoundArrival();}catch(e){console.warn('现场动作结束不可用',e);}}
  trip.r104Ending='police';
  if(typeof r104CancelRefuel==='function')r104CancelRefuel();
  trip.ended = customTitle || '行程中止';
  if(typeof r104CloseDialogs==='function')r104CloseDialogs();
  if(typeof clearPhone==='function')clearPhone();
  p.v = p.gas = p.brake = 0;
  p.engine = false;
  p.hand = true;
  keys = {};
  r61ShowCommittedEnding(f.r61Settlement);
  if (typeof playPoliceSiren === 'function') {try{playPoliceSiren(2,1);}catch(e){console.warn('检查音效不可用',e);}}
  r35Enforcement.archiveRestart(trip);
  if (typeof saveTrip === 'function') {try{Promise.resolve(saveTrip()).catch(e=>console.warn('结算暂未保存',e));}catch(e){console.warn('结算暂未保存',e);}}
  if(f.r35Case?.stage==='detained'&&!window._arrestSnapshotUrl)window._captureArrestSnap=true;
}
function lockInterceptedPlayer(p) {
  // R55: migrate the old timed chase to the live geometry-driven game.
  // No legacy branch may lock the player's inputs before a road capture.
  const f=trip.flags;
  if(f.impounded||r35Enforcement.activeChase())return;
  r35Enforcement.parkingPursuit(p,true);
}
function illegalParkingInfo(p, lot) {
  if (lot || (typeof bayAt === 'function' && bayAt(p))) return null;
  // Automatic parking entry/exit, waiting behind traffic, and a stopped
  // vehicle recovering from a contact are not deliberate lane parking.
  if(p.entry||p.leaving||p.parkAssist||p.contact||r31Autopilot.enabled)return null;
  if (p.s <= 27 && p.x >= -15) return null;
  // B junction traffic waiting and collision recovery is never storage parking.
  if(loopR26.protectedBWait(p)||r73TrafficClearanceWait(p))return null;
  const onCrosswalk = abs(p.x) < 6.4 && p.s > 219.6 && p.s < 227.6;
  const inIntersection = !onCrosswalk && abs(p.x) < 8.4 && abs(p.s - 232) < 6.2;
  const wrongLane =
    (p.s > 29 && p.s < 216 && abs(p.x)<5.2 && cos(p.a)*p.x>0.65) || (p.x < -17 && p.x > -129 && (p.s-232)*sin(p.a)>0.65);
  const queue = r54CollisionCars(p).some(c=>{const dx=c.x-p.x,ds=c.s-p.s,f=ds*cos(p.a)-dx*sin(p.a),l=dx*cos(p.a)+ds*sin(p.a);return f>0&&f<16&&abs(l)<2.1&&abs(c.v||0)<2;});
  // A driver stopped by occupied roadway or real pedestrians cannot be
  // treated as deliberately parking on the crossing. A freely chosen
  // prolonged stop on the zebra still follows the existing warning rule.
  if(queue&&!wrongLane)return null;
  const yieldingPerson=r45NearbyPeople(p,12).some(q=>{const dx=q.x-p.x,ds=q.s-p.s,f=ds*cos(p.a)-dx*sin(p.a),l=dx*cos(p.a)+ds*sin(p.a);return f>=-.5&&f<10&&abs(l)<2.1;});
  if(yieldingPerson&&!wrongLane)return null;
  if(r35Enforcement.lawfulWait(p)||lawfulParkingYield(p)||typeof r31Autopilot!=='undefined'&&r31Autopilot.lawfulWait(p)||typeof r29Tour!=='undefined'&&r29Tour.lawfulYield(p)||hillMeetR24.lawfulWait(p)||loopR26.waitB(p)||loopR26.waitA(p)||loopR26.waitQueue(p)||loopR26.waitTraffic(p))return null;
  if(onCrosswalk){
    const yielding=r45NearbyPeople(p,12).some(q=>{const dx=q.x-p.x,ds=q.s-p.s,f=ds*cos(p.a)-dx*sin(p.a),l=dx*cos(p.a)+ds*sin(p.a);return f>=-1&&f<10&&abs(l)<2.5;});
    if(yielding||crossingBusy())return null;
    return {code:'crosswalk',title:'占压斑马线违停',desc:'斑马线停车提醒，注意行人过街'};
  }
  const waitRedBridge = abs(p.x) < 6.2 && p.s > 163 && p.s <= 219.6 && signalState.phase !== 0;
  const waitRedCross = p.x < -14 && p.x > -42 && p.s > 226 && p.s < 237 && signalState.crossPhase!==0;
  const legalRedWait = waitRedBridge || waitRedCross;
  if (legalRedWait && !wrongLane) return null;
  if (inIntersection) {
    return {
      code: 'parking',
      title: '路口中央违停滞留',
      desc: '滞留十字路口中央阻碍双向车辆通行',
    };
  }
  if (wrongLane) {
    return {
      code: 'parking',
      title: '逆向车道停车提醒',
      desc: '对向车道停车提醒',
    };
  }
  return {
    code: 'parking',
    title: '禁停路段停车提醒',
    desc: '主干道禁停路段停车提醒',
  };
}
// R76: short stops in a travel lane are not police events. Warnings are
// cumulative until one actual check, but each independently stopped
// episode first receives a fresh five-second grace. No wall-clock timers.
function r76ParkingStep(p,dt,info,protectedResponse=false){
 const f=trip.flags;
 const w=f.r76ParkingWarning||(f.r76ParkingWarning={elapsed:0,next:5,count:0,last:-999});
 if(protectedResponse){
   // A separate traffic/accident/flight case owns its own HUD and response.
   // Never carry a partial stationary timer or third-warning dispatch into it.
   w.elapsed=0;w.next=5;w.count=0;w.last=-999;w.fined=false;
   return;
 }
 if(!info){
   // Keep repeated deliberate illegal stops cumulative, but never carry
   // a completed third warning into a new stop or legal traffic wait.
   if(abs(p.v)*3.6<.35||p.entry||p.leaving||p.parkAssist||inLot(p)||r31Autopilot.enabled){w.count=0;w.last=-999;}
   else if(w.count>=3){w.count=2;w.last=-999;}
   w.elapsed=0;w.next=5;w.fined=false;return;
 }
 if(w.fined)return;
 w.elapsed+=dt;
 const messages=['请尽快驶离车道','请勿在行车道久停','请驶往安全停车处'];
 if(w.count<messages.length&&w.elapsed>w.next+1e-7){
   flash(messages[w.count],2.4);w.count++;w.next+=5;w.last=trip.time;
   r35Enforcement.audit('parking-warning',p,{count:w.count,code:info.code,elapsed:w.elapsed});
   if(typeof saveTrip==='function')saveTrip();
 }
 // Allow the final subtitle its display interval before booking one
 // charge per stopped episode.
 if(w.elapsed>5+1e-7&&w.count>=messages.length&&trip.time-w.last>=2.45){
   if(r35Enforcement.requestParkingCheck(p,info)){
     w.elapsed=0;w.next=5;w.count=0;w.last=-999;w.fined=true;
   }
 }
}
// R78: a signal offence is decided at the painted stop bar, when the
// front of the actual moving car enters it, not when its centre later
// clears the junction. A car committed before the red phase is allowed
// to finish crossing. Reverse positioning, tiny recovery shifts and
// turning onto an outgoing arm are not red-light entries.
function r78CrossedStop(p,prev,bar){
  if(p.gear<=0||!Number.isFinite(prev.a)||!Number.isFinite(p.a))return false;
  const a=bar.a,co=cos(a),si=sin(a),forward=(q)=>(q.s-bar.s)*co-(q.x-bar.x)*si;
  const nose=q=>forward(q)+2.42*cos(angleDiff(q.a,a));
  const adv=(p.s-prev.s)*co-(p.x-prev.x)*si;
  if(adv<=1e-5||cos(angleDiff(prev.a,a))<.65||cos(angleDiff(p.a,a))<.5)return false;
  // A centre-line position alone is not enough: it must belong to the
  // physical approach of this signal (both ends of the crossing sample).
  const lat=q=>(q.x-bar.x)*co+(q.s-bar.s)*si+2.42*sin(angleDiff(q.a,a))*-1;
  return abs(lat(prev))<5.25&&abs(lat(p))<5.25&&nose(prev)<=0&&nose(p)>0;
}
function r78SignalEntryA(p,prev){
  if(trip.mode==='demo'||trip.ended||abs(p.x)>35||abs(p.s-232)>35)return;
  // A has one north/south phase and an independent east/west phase.
  const bars=[{x:0,s:219.35,a:0,phase:signalState.phase},
    {x:0,s:244.65,a:PI,phase:signalState.phase},
    {x:-12.65,s:232,a:-PI/2,phase:signalState.crossPhase},
    {x:12.65,s:232,a:PI/2,phase:signalState.crossPhase}];
  for(let i=0;i<bars.length;i++){
    if(!r78CrossedStop(p,prev,bars[i]))continue;
    const key=signalState.cycle+':A:'+i;
    if(bars[i].phase===2&&trip.flags.redKey!==key){
      trip.flags.redKey=key;
      offense('red','闯红灯',PRICES.penalties.red,{speed:max(abs(prev.v||0),abs(p.v||0))*3.6,r86Signal:{junction:'A',arm:i,phase:2,key}});
      error('红灯，请停车');p.red=true;
    }
  }
}
function ruleStep(p, dt, prev) {
  if (trip.mode === 'demo' || trip.ended) return;
  const f = trip.flags,
    kmh = abs(p.v) * 3.6,
    limit = speedLimit(p),
    lot = inLot(p),
    dir = sin(p.a),
    forward = cos(p.a);
  const dx = Math.hypot(p.x - prev.x, p.s - prev.s);
  if (f.hitLock) {
    f.clear += dx;
    if (trip.time - f.touch > 2 && f.clear > 3) f.hitLock = false;
  }
  r35Enforcement.roadRules(p,dt,prev,lot,limit);
  // R65: a confirmed moving or parking violation has one response
  // owner. A legal stop/queue/parking bay is not a violation.
  // Stale legacy flags never manufacture a new pursuit.
  r35Enforcement.validateResponse(p);
  const response=r35Enforcement.r65Response();
  const handled=r35Enforcement.policeStep(p,dt);
  if(response||handled||r35Enforcement.r65Response()||trip.ended)r76ParkingStep(p,dt,null,true);
  else r76ParkingStep(p,dt,kmh<.35?illegalParkingInfo(p,lot):null);
  // Actual signal crossings are handled once, in constraints(), using the painted front-bar crossing.
}
function mobilePatrol(p, dt) {
  if (p.unit === undefined) p.unit = 106;
  if (p.unit < -32) return;
  if(r72HoldTraffic(p,{r72Key:'patrol',serial:0})){p.unitSpeed=0;return;}
  let target = 8.27;
  let obstacle = p.unit - p.s;
  if (obstacle > 0 && abs(p.x - 2.17) < 2.16) target = min(target, sqrt(3 * max(0, obstacle - 7)));
  for(const u of r57PriorityUnits())if(abs(u.x-2.17)<2.16&&p.unit>u.s&&p.unit-u.s<31)target=min(target,sqrt(3*max(0,p.unit-u.s-7)));
  p.unitSpeed = toward(p.unitSpeed ?? 8.27, target, dt * 4.6);
  const old={x:2.17,s:p.unit,a:PI,mesh:r74PoliceSize},q={...old,s:p.unit-dt*p.unitSpeed};
  if(r74MotionClear(p,'patrol',old,q))p.unit=q.s;else p.unitSpeed=0;
}
function checkPerson(p, q, last, kind = 'pedestrian') {
  if (!q || p.v === 0) return false;
  let dx = q.x - p.x,
    ds = -q.z - p.s,
    l = ds * cos(p.a) - dx * sin(p.a),
    w = dx * cos(p.a) + ds * sin(p.a);
  const halfW = kind === 'bike' ? 1.36 : 1.24;
  const halfL = kind === 'bike' ? 3.12 : 2.94;
  if (abs(w) < halfW && l * p.v > 0 && abs(l) < halfL) {
    const spd = abs(p.v);
    p.x = last.x;
    p.s = last.s;
    p.a = last.a;
    p.v = p.gas = 0;
    if (spd > 0.22) {
      incident(kind === 'bike' ? 'cyclistHit' : 'pedestrianHit', spd,{actualImpact:true,cause:kind,impactX:q.x,impactS:-q.z});
      const fee = unlimited() ? '自由观光免赔' : '−¥' + PRICES.penalties[kind === 'bike' ? 'cyclistHit' : 'pedestrianHit'];
      error((kind === 'bike' ? '碰擦避让中的自行车 ' : '碰擦避让中的行人 ') + fee + ' · 已记录');
    } else {
      error('前方行人，请让行');
    }
    return true;
  }
  return false;
}
