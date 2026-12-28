'use strict';
function speedLimit(p) {
  const z = PRICES.limits;
  return inLot(p)?z.lot:loopR26.limit(p)??(p.x<-140?z.hill:p.s<153?z.bridge:z.city);
}
let vbTimer = 0;
function showViolationAlert(code, what, amount, where = '', depositPart = 0, row=null) {
  const box = document.getElementById('violationBanner');
  if (!box) return;
  const isHit = ['hit', 'pedestrianHit', 'cyclistHit'].includes(code);
  const isHorn = code === 'horn';
  document.getElementById('vbBadge').textContent = depositPart > 0
    ? '保证金扣除'
    : isHit
      ? '车辆维修'
      : isHorn
        ? '请勿鸣笛'
        : '交通提醒';
  document.getElementById('vbTitle').textContent = what;
  const feeText = unlimited()
    ? '自由观光 · 免费'
    : depositPart > 0 && amount > 0
      ? '扣费 −¥' + amount.toLocaleString() + ' · 扣保证金 −¥' + depositPart.toLocaleString()
      : depositPart > 0
        ? '扣保证金 −¥' + depositPart.toLocaleString()
        : amount > 0
          ? '扣费 −¥' + amount.toLocaleString()
          : '免扣费';
  const tally=typeof r38ReportStats==='function'?r38ReportStats(trip):null;
  const record=row||trip.infractions.at(-1),category=typeof r54Category==='function'?r54Category(record,trip):'driving';
  document.getElementById('vbSub').textContent = feeText + (where ? ' · ' + where : '') + (category==='driving'&&tally?.major?' · 高风险驾驶记录 '+tally.major+' 次':' · 游戏记录');
  box.dataset.kind = isHit || depositPart > 0 ? 'hit' : isHorn ? 'horn' : 'rule';
  box.dataset.severity=(row||trip.infractions.at(-1))?.severity||'minor';
  box.hidden = false;
  box.classList.remove('show');
  const bar = document.getElementById('vbBar');
  if (bar) {
    bar.classList.remove('run');
    void bar.offsetWidth;
    bar.classList.add('run');
  }
  void box.offsetWidth;
  box.classList.add('show');
  r36Hud.fine(code);
  const major=box.dataset.severity==='major';box.dataset.r38Severity=major?'major':'minor';
  document.getElementById('vbBadge').textContent=category==='plot'?'事故剧情':category==='expense'?'维修费用':category==='driving'?(major?'高风险驾驶表现':'驾驶表现提醒'):'游戏挑战记录';
  if (vbTimer) clearTimeout(vbTimer);
  vbTimer = setTimeout(() => {
    box.classList.remove('show');
    vbTimer = setTimeout(() => {
      box.hidden = true;
    }, 280);
  }, 2800);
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
 // R51 game categories, not real-world law. A single low-speed signal
 // mistake is a ticket; dangerous speed, repeated signal offences and
 // sustained wrong-way driving trigger the police system.
 const speed=detail.speed??abs(state?.v||0)*3.6;
 const repeat=code==='red'&&trip.infractions.some(r=>r.code==='red');
 const major=detail.severity?detail.severity==='major':
  ['wrong','refusal','escape','hitAndRun','impound','unresolved'].includes(code)||
  ['pedestrianHit','cyclistHit'].includes(code)&&detail.actualImpact===true||
  code==='red'&&(speed>=35||repeat)||
  code==='fast'&&amount>=PRICES.penalties.veryFast||
  code==='hit'&&detail.actualImpact===true&&detail.cause==='vehicle'&&speed>=30;
 const points=({red:major?20:10,wrong:15,fast:major?14:8,parking:5,crosswalk:8,priority:10,horn:5})[code]||0;
 return {severity:major?'major':'minor',points};
}
function offense(code, what, amount, detail={}) {
  if (trip.mode === 'demo' || trip.ended) return;
  // Chase state transitions and deliberate game challenge button clicks
  // are gameplay telemetry only: no new offense row, points or currency.
  if(['refusal','escape','unresolved'].includes(code)){
    const list=trip.flags.r54ChallengeEvents||(trip.flags.r54ChallengeEvents=[]);
    const item={code,what:({refusal:'停车检查挑战未完成',escape:'挑战脱离追逐',unresolved:'检查流程未完成'})[code],at:trip.time,where:namedPlace(state),x:state.x,s:state.s,category:'challenge'};
    list.push(item);
    if(typeof saveTrip==='function')saveTrip();
    return item;
  }
  const meta=r38OffenseMeta(code,amount,detail);
  const plotEvidence=code==='hitAndRun'&&trip.flags.r52Crash?.phase==='fled'&&trip.flags.r52Crash.travel>14&&trip.flags.r52Crash.moving>2.2;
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
    where: code==='red'&&what==='十字路口闯红灯'?'B 十字路口':namedPlace(state),
    x: state.x,
    s: state.s,
    amount: paid,
    deposit: depositPart,
    nominal: scaled,
    ...meta,
    ...(plotEvidence?{plotEvidence:true}:{}),
    speed:Math.round((detail.speed??abs(state.v)*3.6)*10)/10,
    ...(detail.actualImpact?{actualImpact:true,impactX:detail.impactX,impactS:detail.impactS,cause:detail.cause}:{}),
  };
  trip.infractions.push(item);
  charge(what, scaled, item.where, 'event/' + trip.infractions.length);
  showViolationAlert(code, what, paid, item.where, depositPart,item);
  r35Enforcement.registerOffense(item);
  if(item.severity==='major'&&typeof saveTrip==='function')saveTrip();
  if (ac && !recording)
    for (let k = 0; k < 2; k++) tone(650 + k * 175, 0.19, 0.19, ac.currentTime + 0.23 * k);
  return item;
}
function upgradeSpeedOffense(row,limit){
 if(!row||row.code!=='fast'||row.severity==='major'||trip.ended)return;
 const total=trip.mode==='master'?Math.round(PRICES.penalties.veryFast*1.5):PRICES.penalties.veryFast;
 const diff=Math.max(0,total-(row.nominal||0)),paid=unlimited()?0:min(diff,trip.amount),dep=unlimited()?0:max(0,diff-paid);
 row.severity='major';row.points=14;row.what='危险超速 · 限 '+limit;row.amount+=paid;row.deposit+=dep;row.nominal=total;row.speed=Math.round(abs(state.v)*36)/10;
 charge(row.what+' · 补扣差额',diff,row.where,'upgrade/'+(trip.infractions.indexOf(row)+1));
 showViolationAlert('fast',row.what,paid,row.where,dep,row);r35Enforcement.registerOffense(row);if(typeof saveTrip==='function')saveTrip();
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
    if (!f.hitLock) offense('hit',detail.actualImpact&&detail.cause==='vehicle'&&speed>=30/3.6?'交通事故 · 车辆碰撞':'碰撞维修',PRICES.repair[speed >= 8 ? 2 : speed >= 4 ? 1 : 0],{...detail,speed:abs(speed)*3.6});
    f.hitLock = true;
    f.touch = trip.time;
    f.clear = 0;
  } else if (code === 'priority' && trip.time > (f.yieldAgain ?? -1)) {
    f.yieldAgain = trip.time + 12;
    offense('priority', '未礼让行人', PRICES.penalties.priority);
  } else if (code === 'pedestrianHit' && trip.time > (f.pedHitAgain ?? -1)) {
    f.pedHitAgain = trip.time + 5;
    offense('pedestrianHit', '碰擦行人赔付', PRICES.penalties.pedestrianHit,{...detail,speed:abs(speed)*3.6});
  } else if (code === 'cyclistHit' && trip.time > (f.bikeHitAgain ?? -1)) {
    f.bikeHitAgain = trip.time + 5;
    offense('cyclistHit', '碰擦自行车赔付', PRICES.penalties.cyclistHit,{...detail,speed:abs(speed)*3.6});
  } else if (code === 'horn' && trip.time > (f.hornAgain ?? -1)) {
    f.hornAgain = trip.time + 2.5;
    offense('horn', '无故鸣笛', PRICES.penalties.horn);
  }
}
// A final decision takes priority over temporary in-drive alerts.
function r53ClearEndingAlerts(){
 if(vbTimer){clearTimeout(vbTimer);vbTimer=0;}
 for(const id of ['violationBanner','impoundBanner','r47Contest']){
  const n=document.getElementById(id);if(n){n.hidden=true;n.classList.remove('show');}
 }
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
  r53ClearEndingAlerts();mod.dataset.r35='yes';
  const f = trip.flags || {};
  const moving=!!(f.r35Case?.done&&f.r35Case.stage==='detained');
  const escapeCount = max(isWanted ? 1 : 0, f.escapeCount || 0);
  const hitCount = f.hitCount || 0;
  const depTotal = trip.depositDeducted || 0;
  const fineCash = trip.infractions.reduce((sum, x) => sum + (x.code === 'impound' ? 0 : x.amount || 0), 0);
  const fineDep = trip.infractions.reduce((sum, x) => sum + (x.code === 'impound' ? 0 : x.deposit || 0), 0);
  const totalRoadFine = fineCash + fineDep;
  const verdict=typeof r53Verdict==='function'?r53Verdict(trip):null;

  const badgeEl = mod.querySelector('.im-badge');
  const headEl = mod.querySelector('h2');
  const descEl = document.getElementById('impoundDesc');
  const snapImg = document.getElementById('impoundSnapImg');
  const camLoc = document.getElementById('impoundCamLoc');
  const stampEl = document.getElementById('impoundStamp');
  const detTitle = document.getElementById('impoundDetTitle');
  const detSub = document.getElementById('impoundDetSub');
  const gridEl = document.getElementById('impoundGrid');

  if (badgeEl) badgeEl.textContent = '🚔 游戏挑战 · 行程结算';
  if (headEl) headEl.textContent = customTitle || '行程中止';
  if (stampEl) stampEl.textContent = '停车检查';
  if (camLoc) camLoc.textContent = 'CAM-04 · ' + where;

  if (snapImg) {
    if (window._arrestSnapshotUrl) {
      snapImg.src = window._arrestSnapshotUrl;
      snapImg.hidden = false;
    } else {
      snapImg.hidden = true;
    }
  }
  if (detTitle) {
    detTitle.textContent = verdict?verdict.sanction:'车辆暂停使用';
  }
  if (detSub) {
    detSub.textContent = verdict?verdict.qualified+' · 可重新出发':moving?'本次行程结束，可重新出发；收藏照片保留':isWanted
      ? '未按指示停车' +
        (escapeCount > 1 ? '（' + escapeCount + ' 次）' : '') +
        (hitCount > 0 ? ' · 途中碰撞 ' + hitCount + ' 次' : '') +
        ' · 本次行程结束'
      : '未驶离禁停区 · 本次行程结束';
  }
  if (descEl) {
    descEl.textContent =
      (customDesc?customDesc.replace(/严重交通违规/g,'挑战结束').replace(/交通违法/g,'驾驶表现'):null) ||
      (isWanted
        ? '在「' +
          where +
          '」未按停车指示配合，车辆被拦停' +
          (hitCount > 0 ? '，途中发生碰撞' : '') +
          '。本次行程结束，可重新出发。'
        : '你在「' + where + '」' + reasonDesc + '，未能及时驶离。车辆暂停使用，可重新出发。');
  }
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
      '<div class="im-kpi"><span>挑战流程</span><strong>' +
      (moving?'挑战检查记录':isWanted ? '脱离追逐 ' + escapeCount + ' 次 · 碰撞 ' + hitCount + ' 次' : where + ' · ' + activeVisitCount() + '/' + sights.length + ' 景') +
      '</strong></div>';
  }
  // Put the judgment before the incident photograph so it is immediately
  // visible in landscape, and keep the existing itemized settlement below.
  const priorVerdict=mod.querySelector('.r53-verdict');if(priorVerdict)priorVerdict.remove();
  if(typeof r53VerdictPanel==='function')mod.querySelector('.im-head')?.insertAdjacentHTML('afterend',r53VerdictPanel(trip));
  if(gridEl&&typeof r38EndingSummary==='function')gridEl.insertAdjacentHTML('afterbegin',r38EndingSummary(trip,'驾驶表现与挑战结算',false));
  mod.hidden = false;mod.scrollTop=0;
}
function finalizeImpoundCase(p, where, reasonTitle, reasonDesc, customTitle = '', customDesc = '', isWanted = false) {
  const f = trip.flags;
  f.impounded = true;
  // Fixed game vehicle-service cost. Challenge success/refusal counts
  // never add a charge or increase the fictional outcome.
  const baseFee = PRICES.penalties.impound || 6000;
  const scaled = trip.mode === 'master' ? Math.round(baseFee * 1.5) : baseFee;
  const paid = unlimited() ? 0 : min(scaled, trip.amount);
  const depPart = unlimited() ? 0 : max(0, scaled - paid);
  trip.infractions.push({
    code: 'impound',
    what: '本局车辆停驶处置费用',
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
  if (typeof finalizeImpoundArrival === 'function') finalizeImpoundArrival();
  if (typeof playPoliceSiren === 'function') playPoliceSiren(2, 1);
  trip.ended = customTitle || '行程中止';
  p.v = p.gas = p.brake = 0;
  p.engine = false;
  p.hand = true;
  keys = {};
  if (typeof saveTrip === 'function') saveTrip();
  showImpoundEnding(where, reasonTitle, reasonDesc, scaled, customTitle, customDesc, isWanted);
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
  if (p.s <= 27 && p.x >= -15) return null;
  // B junction traffic waiting and collision recovery is never storage parking.
  if(loopR26.protectedBWait(p))return null;
  const onCrosswalk = abs(p.x) < 6.4 && p.s > 219.6 && p.s < 227.6;
  const inIntersection = !onCrosswalk && abs(p.x) < 8.4 && abs(p.s - 232) < 6.2;
  const wrongLane =
    (p.s > 29 && p.s < 216 && abs(p.x)<5.2 && cos(p.a)*p.x>0.65) || (p.x < -17 && p.x > -129 && (p.s-232)*sin(p.a)>0.65);
  // 占压斑马线永远视作违停（红灯也必须停在停止线后方，不能压在斑马线上）
  if (onCrosswalk) {
    return {
      code: 'crosswalk',
      title: '占压斑马线违停',
      desc: '斑马线停车提醒，注意行人过街',
    };
  }
  if(r35Enforcement.lawfulWait(p)||lawfulParkingYield(p)||typeof r31Autopilot!=='undefined'&&r31Autopilot.lawfulWait(p)||typeof r29Tour!=='undefined'&&r29Tour.lawfulYield(p)||hillMeetR24.lawfulWait(p)||loopR26.waitB(p)||loopR26.waitA(p)||loopR26.waitQueue(p)||loopR26.waitTraffic(p))return null;
  const queue = Math.hypot(ai.x - p.x, ai.s - p.s) < 17;
  if (queue && !wrongLane) return null;
  const waitRedBridge = abs(p.x) < 6.2 && p.s > 163 && p.s <= 219.6 && signalState.phase !== 0;
  const waitRedCross = p.x < -14 && p.x > -42 && p.s > 226 && p.s < 237 && signalState.crossPhase!==0;
  const legalRedWait = (waitRedBridge || waitRedCross) && !(p.gear === 0 && p.hand);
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
  // 单车与警车追逐主循环：
  // 1) 常规违停 5s 先罚 ¥500 + 倒计时；倒计时前开走绝不追赶；
  // 2) 倒计时归零、交警到车旁后再逃逸（>10m），进入低速警车追赶（警车明显慢于玩家，甩开至警笛消失即摆脱）；
  // 3) 摆脱后只要玩家再次停车，警车从后方再次追来，且玩家在警车真正挡到车前之前可反复再次逃逸；
  // 4) 仅当警车实际斜横挡在车头正前方才锁车截停，播完现场执法动画后展示「罚款与拘留处置画面」。
  const maxImpound = PRICES.impoundSec || 27;
  const grace = PRICES.grace || 5;
  const enforceDur = 4.5;
  const parkInfo = kmh < 0.35 ? illegalParkingInfo(p, lot) : null;
  // A queue can become legal while the vehicle is still stationary. Do
  // not carry a stale parking countdown or legacy patrol into B.
  if(kmh<.35&&!parkInfo&&!f.wanted&&!f.trapped&&!f.impounded&&!(f.r35Case&&!f.r35Case.done)){
   if(f.parking||f.anchor||f.enforcingStarted||f.policeDispatched){
    if(f.policeDispatched&&typeof clearImpoundPolice==='function')clearImpoundPolice();
    Object.assign(f,{parking:0,parkingLock:false,parkingWarned:false,anchor:null,policeDispatched:false,officerWalking:false,enforcingStarted:false,enforceElapsed:0});
    updateImpoundBanner(0,maxImpound,'','warn');
   }
  }

  // Saved legacy pursuit sessions also use the collision-only system.
  if(trip.mode!=='free'&&!f.impounded&&(f.wanted||f.trapped)&&!r35Enforcement.activeChase()){
    r35Enforcement.parkingPursuit(p,true);
  }
  // 状态 A：已被警车物理封堵在车前（锁车截停），等待车前执法动画与取证抓拍后展示罚款与拘留画面
  if(trip.mode==='free'){
    // Free sightseeing records genuine traffic/parking incidents but never
    // initiates an arrest, impound, or physical pursuit.
    r35Enforcement.policeStep(p,dt);
    if(impoundScene.active)resetImpoundScene();
    f.wanted=false;f.trapped=false;f.policeDispatched=false;f.enforcingStarted=false;
    if(parkInfo){f.parking=(f.parking||0)+dt;
      if(f.parking>=grace&&!f.parkingLock){f.parkingLock=true;offense(parkInfo.code,parkInfo.title,PRICES.penalties[parkInfo.code]||500);flash('⚠ 禁停区，请驶离',2.6);}
    }else if(kmh>1.2){f.parking=0;f.parkingLock=false;f.anchor=null;}
  } else if(r35Enforcement.policeStep(p,dt)) {
    // Moving-traffic enforcement owns its own physical patrol scene.
  } else if (f.trapped && !f.impounded) {
    f.trappedElapsed = (f.trappedElapsed || 0) + dt;
    updateImpoundBanner(0, maxImpound, '', 'trapped');
    const doneAnim =
      typeof impoundScene !== 'undefined' &&
      impoundScene.phase === 'ambush_enforce' &&
      impoundScene.enforceTime >= 3.0;
    if (doneAnim || f.trappedElapsed >= 10.5) {
      const spot = f.trappedSpot || namedPlace(p);
      finalizeImpoundCase(
        p,
        spot,
        '未按指示停车',
        '未配合停车检查',
        '行程中止',
        '',
        true,
      );
      return;
    }
  } else if (f.wanted && !f.impounded) {
    // 状态 B：逃逸通缉状态 —— 低速追赶 / 摆脱后安静行驶 / 停车后从后方再追（可反复再次逃逸！）
    const phase = typeof impoundScene !== 'undefined' ? impoundScene.phase : 'evaded';
    if (phase === 'evaded') {
      if (!f.countedCurrentEvade) {
        f.countedCurrentEvade = true;
        f.escapeCount = (f.escapeCount || 0) + 1;
        const x=r35Enforcement.pursuitStats();x.escapes=(x.escapes||0)+1;
        offense('escape','未配合检查 · 追逐脱离',Math.min(5500,2500+(x.escapes-1)*1000));
        r35Enforcement.updateLevel();
      }
      updateImpoundBanner(0, maxImpound, '', 'hidden');
      if (lot) {
        f.wantedLot = lot;
        // 停进景点停车场暂不惊动，驶出后再触发后方追赶
        if (lot.id === 'peak' && kmh < 0.7) {
          f.wantedStopSec = (f.wantedStopSec || 0) + dt;
          if (f.wantedStopSec >= 1.4) {
            f.wantedStopSec = 0;
            f.countedCurrentEvade = false;
            if (typeof startRePursuitFromBehind === 'function'){startRePursuitFromBehind(p);const x=r35Enforcement.pursuitStats();x.reacquisitions=(x.reacquisitions||0)+1;}
          }
        } else f.wantedStopSec = 0;
      } else if (f.wantedLot) {
        const outOfRamp = typeof garageDepth === 'function' ? garageDepth(-p.x, p.s) > -0.15 : true;
        if (outOfRamp) {
          f.wantedLot = null;
          f.wantedStopSec = 0;
          f.countedCurrentEvade = false;
          if (typeof startRePursuitFromBehind === 'function'){startRePursuitFromBehind(p);const x=r35Enforcement.pursuitStats();x.reacquisitions=(x.reacquisitions||0)+1;}
          updateImpoundBanner(0, maxImpound, '', 'tail');
        }
      } else {
        // 摆脱后只要在路上停车或长时间低速爬行，后方警车就会再次鸣笛追来（此时仍可提速再次逃逸）
        const isStopped = kmh < 1.2 || (kmh < 2.8 && (p.hand || p.gear === 0));
        const isCreeping = kmh < (p.x < -130 ? 5.5 : 8.0);
        if (isStopped || isCreeping) {
          f.wantedStopSec = (f.wantedStopSec || 0) + dt * (isStopped ? 1 : 0.45);
          if (f.wantedStopSec >= 1.1) {
            f.wantedStopSec = 0;
            f.countedCurrentEvade = false;
            if (typeof startRePursuitFromBehind === 'function'){startRePursuitFromBehind(p);const x=r35Enforcement.pursuitStats();x.reacquisitions=(x.reacquisitions||0)+1;}
            updateImpoundBanner(0, maxImpound, '', 'tail');
          }
        } else {
          f.wantedStopSec = 0;
        }
      }
    } else if (phase === 'tailing') {
      f.countedCurrentEvade = false;
      updateImpoundBanner(0, maxImpound, '', 'tail');
      // 追赶中一旦玩家停车或车速明显低于警车（城区 < 17 km/h、山路 < 12 km/h），后方警车果断提速绕前拦停，绝不在后方干等！
      const slowKmh = p.x < -130 ? 12 : 17;
      const stoppedNow = kmh < 2.2 || (kmh < 4.0 && (p.hand || p.gear === 0));
      if (stoppedNow || kmh < slowKmh) {
        f.wantedStopSec = (f.wantedStopSec || 0) + dt * (stoppedNow ? 1.8 : 1.0);
        if (f.wantedStopSec >= 1.0) {
          f.wantedStopSec = 0;
          const distNow = Math.hypot(impoundScene.x - p.x, impoundScene.s - p.s);
          if (distNow <= 13.5) {
            if (typeof startFrontAmbush === 'function') startFrontAmbush(p);
          } else {
            impoundScene.phase = 're_pursuit';
          }
        }
      } else {
        f.wantedStopSec = 0;
      }
    } else {
      // re_pursuit / ambush_approach：保持简短追赶提示，玩家在被挡在车前之前踩油门即可再次甩开！
      f.countedCurrentEvade = false;
      f.wantedStopSec = 0;
      updateImpoundBanner(0, maxImpound, '', 'tail');
    }
  } else {
    // 状态 C：常规违停阶梯流程（先罚 ¥500 → 简短倒计时 → 倒计时前开走绝不追赶 → 倒计时结束后再逃触发追逐战）
    const distFromAnchor = f.anchor ? Math.hypot(p.x - f.anchor[0], p.s - f.anchor[1]) : 0;
    const escapedBeforeEnd = f.anchor && !f.enforcingStarted && distFromAnchor > 8;
    const escapedAfterEnd = f.anchor && f.enforcingStarted && distFromAnchor > 10 && f.officerWalking;

    if (escapedBeforeEnd && !f.impounded) {
      f.anchor = null;
      f.ask = false;
      f.parkingWarned = false;
      f.parkingLock = false;
      f.policeDispatched = false;
      f.officerWalking = false;
      f.enforcingStarted = false;
      f.enforceElapsed = 0;
      f.parking = 0;
      if (typeof clearImpoundPolice === 'function') clearImpoundPolice();
      updateImpoundBanner(0, maxImpound, '', 'warn');
      flash('已驶离禁停区', 2.0);
    } else if (escapedAfterEnd && !f.impounded) {
      f.anchor = null;
      f.ask = false;
      f.parkingWarned = false;
      f.parkingLock = false;
      f.policeDispatched = false;
      f.officerWalking = false;
      f.enforcingStarted = false;
      f.enforceElapsed = 0;
      f.parking = 0;
      f.escapeCount = 0;
      f.countedCurrentEvade = false;
      f.wantedStopSec = 0;
      f.wantedLot = null;
      r35Enforcement.parkingPursuit(p);
    } else if (parkInfo&&!f.parkingReviewed) {
      f.parking = (f.parking || 0) + dt;
      f.parkReason = parkInfo;
      if (f.parking >= 2.5 && !f.parkingWarned) {
        f.parkingWarned = true;
        flash('⚠ 禁停区，请驶离', 2.4);
      }
      if (f.parking >= grace && !f.parkingLock) {
        f.parkingLock = true;
        f.anchor = [p.x, p.s];
        offense(parkInfo.code, parkInfo.title, PRICES.penalties[parkInfo.code] || 500);
        flash('⚠ 请驶离禁停区', 2.8);
      }
      if (f.parking >= maxImpound - 12 && !f.policeDispatched) {
        f.policeDispatched = true;
        flash('🚔 请配合检查', 2.8);
        if (typeof dispatchImpoundPolice === 'function') dispatchImpoundPolice(p);
        if (typeof playPoliceSiren === 'function') playPoliceSiren(2, 1);
      }
      if (f.parking >= maxImpound - 6 && !f.officerWalking) {
        f.officerWalking = true;
        if (typeof startOfficerWalkToCar === 'function') startOfficerWalkToCar(p);
      }
      if (f.parking < maxImpound) {
        updateImpoundBanner(f.parking, maxImpound, parkInfo.title, f.policeDispatched ? 'police' : 'warn');
      } else if (!f.impounded) {
        if (!f.enforcingStarted) {
          f.enforcingStarted = true;
          f.enforceElapsed = 0;
          if (typeof startOfficerEnforcement === 'function') startOfficerEnforcement(p);
          if (typeof playPoliceSiren === 'function') playPoliceSiren(1, 1);
          flash('🚔 正在检查', 2.4);
        }
        f.enforceElapsed = (f.enforceElapsed || 0) + dt;
        updateImpoundBanner(maxImpound, maxImpound, parkInfo.title, 'enforcing');
        if (f.enforceElapsed >= enforceDur) {
          // Cooperation completes a minor parking check. Only an actual
          // subsequent refusal can enter the severe pursuit game.
          f.enforcingStarted=false;f.enforceElapsed=0;f.policeDispatched=false;f.officerWalking=false;f.parkingReviewed=true;f.anchor=null;
          if(typeof clearImpoundPolice==='function')clearImpoundPolice();
          updateImpoundBanner(0,maxImpound,'','warn');
          flash('一般违停检查完毕 · 请驶离',3);return;
        }
      }
    } else if (!f.anchor && kmh > 1.2) {
      f.parkingReviewed=false;f.parkingLock=false;f.parking = 0;
      f.parkingWarned = false;
      updateImpoundBanner(0, maxImpound, '', 'warn');
    } else if (f.anchor && !f.impounded) {
      if (f.enforcingStarted) updateImpoundBanner(maxImpound, maxImpound, f.parkReason?.title || '停车提醒', 'enforcing');
      else updateImpoundBanner(f.parking || 0, maxImpound, f.parkReason?.title || '停车提醒', f.policeDispatched ? 'police' : 'warn');
    }
  }
  if (
    p.turn &&
    p.v > 0 &&
    dir < -0.6 &&
    prev.x < -15.05 &&
    p.x >= -15.05 &&
    p.s > 227 &&
    p.s < 237 &&
    signalState.crossPhase===2
  )
    incident('red');
}
function mobilePatrol(p, dt) {
  if (p.unit === undefined) p.unit = 106;
  if (p.unit < -32) return;
  let target = 8.27;
  let obstacle = p.unit - p.s;
  if (obstacle > 0 && abs(p.x - 2.17) < 2.16) target = min(target, sqrt(3 * max(0, obstacle - 7)));
  for(const u of r57PriorityUnits())if(abs(u.x-2.17)<2.16&&p.unit>u.s&&p.unit-u.s<31)target=min(target,sqrt(3*max(0,p.unit-u.s-7)));
  p.unitSpeed = toward(p.unitSpeed ?? 8.27, target, dt * 4.6);
  p.unit -= dt * p.unitSpeed;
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
