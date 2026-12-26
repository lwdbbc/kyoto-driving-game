'use strict';
function speedLimit(p) {
  const z = PRICES.limits;
  return inLot(p)?z.lot:loopR26.limit(p)??(p.x<-140?z.hill:p.s<153?z.bridge:z.city);
}
let vbTimer = 0;
function showViolationAlert(code, what, amount, where = '', depositPart = 0) {
  const box = document.getElementById('violationBanner');
  if (!box) return;
  const isHit = ['hit', 'pedestrianHit', 'cyclistHit'].includes(code);
  const isHorn = code === 'horn';
  document.getElementById('vbBadge').textContent = depositPart > 0
    ? '⚠ 扣保证金'
    : isHit
      ? '⚠ 碰撞赔付'
      : isHorn
        ? '⚠ 禁鸣处罚'
        : '⚠ 交通违章';
  document.getElementById('vbTitle').textContent = what;
  const feeText = unlimited()
    ? '轻松观光免扣费'
    : depositPart > 0 && amount > 0
      ? '扣费 −¥' + amount.toLocaleString() + ' · 扣保证金 −¥' + depositPart.toLocaleString()
      : depositPart > 0
        ? '扣保证金 −¥' + depositPart.toLocaleString()
        : amount > 0
          ? '扣费 −¥' + amount.toLocaleString()
          : '免扣费';
  document.getElementById('vbSub').textContent = feeText + (where ? ' · ' + where : '') + ' · 已记入交通记录';
  box.dataset.kind = isHit || depositPart > 0 ? 'hit' : isHorn ? 'horn' : 'rule';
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
  if (vbTimer) clearTimeout(vbTimer);
  vbTimer = setTimeout(() => {
    box.classList.remove('show');
    vbTimer = setTimeout(() => {
      box.hidden = true;
    }, 280);
  }, 3400);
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
    flash('🔊 汽车喇叭（起步后请勿在无突发情况时随意鸣笛）', 2.0);
    return;
  }
  if (hasHornEmergency(p)) {
    flash('🔊 警示鸣笛 · 提醒前方注意避让', 1.8);
    return;
  }
  incident('horn');
}
function offense(code, what, amount) {
  if (trip.mode === 'demo' || trip.ended) return;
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
    where: namedPlace(state),
    x: state.x,
    s: state.s,
    amount: paid,
    deposit: depositPart,
  };
  trip.infractions.push(item);
  charge(what, scaled, item.where, 'event/' + trip.infractions.length);
  showViolationAlert(code, what, paid, item.where, depositPart);
  if (ac && !recording)
    for (let k = 0; k < 2; k++) tone(650 + k * 175, 0.19, 0.19, ac.currentTime + 0.23 * k);
}
function incident(code, speed = 0) {
  if (trip.mode === 'demo' || trip.ended) return;
  const f = trip.flags;
  if (code === 'red') {
    let key = signalState.cycle + ':' + (state.turn ? 'cross' : 'bridge');
    if (key !== f.redKey) {
      f.redKey = key;
      offense('red', '闯红灯', PRICES.penalties.red);
    }
  } else if (code === 'hit') {
    if (!f.hitLock) offense('hit', '碰撞维修', PRICES.repair[speed >= 8 ? 2 : speed >= 4 ? 1 : 0]);
    f.hitLock = true;
    f.touch = trip.time;
    f.clear = 0;
  } else if (code === 'priority' && trip.time > (f.yieldAgain ?? -1)) {
    f.yieldAgain = trip.time + 12;
    offense('priority', '未礼让行人', PRICES.penalties.priority);
  } else if (code === 'pedestrianHit' && trip.time > (f.pedHitAgain ?? -1)) {
    f.pedHitAgain = trip.time + 5;
    offense('pedestrianHit', '碰擦行人赔付', PRICES.penalties.pedestrianHit);
  } else if (code === 'cyclistHit' && trip.time > (f.bikeHitAgain ?? -1)) {
    f.bikeHitAgain = trip.time + 5;
    offense('cyclistHit', '碰擦自行车赔付', PRICES.penalties.cyclistHit);
  } else if (code === 'horn' && trip.time > (f.hornAgain ?? -1)) {
    f.hornAgain = trip.time + 2.5;
    offense('horn', '无故鸣笛', PRICES.penalties.horn);
  }
}
function hideImpoundUI() {
  const ban = document.getElementById('impoundBanner');
  if (ban) ban.hidden = true;
  const mod = document.getElementById('impoundModal');
  if (mod) mod.hidden = true;
}
function updateImpoundBanner(sec, maxSec, reasonTitle, stageMode) {
  const ban = document.getElementById('impoundBanner');
  if (!ban) return;
  const titleEl = document.getElementById('impoundBanTitle');
  const subEl = document.getElementById('impoundBanSub');
  const fillEl = document.getElementById('impoundBanFill');
  if (stageMode === 'tail') {
    ban.hidden = false;
    ban.dataset.stage = 'police';
    if (titleEl) titleEl.textContent = '🚨 后方有警车追赶';
    if (subEl) subEl.textContent = '京都府警巡逻车';
    if (fillEl) fillEl.style.width = '100%';
    return;
  }
  if (stageMode === 'hidden' || stageMode === 'stakeout') {
    ban.hidden = true;
    return;
  }
  if (stageMode === 'trapped') {
    ban.hidden = false;
    ban.dataset.stage = 'police';
    if (titleEl) titleEl.textContent = '🚨 已被警车拦停';
    if (subEl) subEl.textContent = '交警正在上前核查';
    if (fillEl) fillEl.style.width = '100%';
    return;
  }
  if (stageMode === 'enforcing') {
    ban.hidden = false;
    ban.dataset.stage = 'police';
    if (titleEl) titleEl.textContent = '🚔 交警正在车前核查…';
    if (subEl) subEl.textContent = '京都府警现场执法';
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
  if (titleEl) {
    titleEl.textContent =
      stageMode === 'police'
        ? '🚔 警察来了！赶快离开 · ' + left + ' 秒'
        : '⚠ 违章停车 · 赶快离开 · ' + left + ' 秒';
  }
  if (subEl) {
    subEl.textContent = stageMode === 'police' ? '请立即驶离' : '此处严禁停放';
  }
  if (fillEl) fillEl.style.width = sat((elapsed / span) * 100, 0, 100).toFixed(1) + '%';
}
function showImpoundEnding(where, reasonTitle, reasonDesc, fee, customTitle = '', customDesc = '', isWanted = false) {
  const mod = document.getElementById('impoundModal');
  const ban = document.getElementById('impoundBanner');
  if (ban) ban.hidden = true;
  if (!mod) return;
  const f = trip.flags || {};
  const escapeCount = max(isWanted ? 1 : 0, f.escapeCount || 0);
  const hitCount = f.hitCount || 0;
  const depTotal = trip.depositDeducted || 0;
  const fineCash = trip.infractions.reduce((sum, x) => sum + (x.code === 'impound' ? 0 : x.amount || 0), 0);
  const fineDep = trip.infractions.reduce((sum, x) => sum + (x.code === 'impound' ? 0 : x.deposit || 0), 0);
  const totalRoadFine = fineCash + fineDep;
  const detainDays = isWanted ? min(15, 5 + max(0, escapeCount - 1) * 3 + hitCount * 2) : 0;

  const badgeEl = mod.querySelector('.im-badge');
  const headEl = mod.querySelector('h2');
  const descEl = document.getElementById('impoundDesc');
  const snapImg = document.getElementById('impoundSnapImg');
  const camLoc = document.getElementById('impoundCamLoc');
  const stampEl = document.getElementById('impoundStamp');
  const detTitle = document.getElementById('impoundDetTitle');
  const detSub = document.getElementById('impoundDetSub');
  const gridEl = document.getElementById('impoundGrid');

  if (badgeEl) badgeEl.textContent = isWanted ? '🚨 京都府警察 · 交通機動隊 拦截拘留' : '🚔 京都府警察 · 现场违停暂扣';
  if (headEl) headEl.textContent = customTitle || (isWanted ? '逃逸被截停 · 罚款及行政拘留决定' : '车辆已被依法暂扣 · 违停处置决定');
  if (stampEl) stampEl.textContent = isWanted ? '截停拘留' : '违停暂扣';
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
    detTitle.textContent = isWanted ? '行政拘留 ' + detainDays + ' 日' : '现场暂扣车辆';
  }
  if (detSub) {
    detSub.textContent = isWanted
      ? '抗拒执法逃逸' +
        (escapeCount > 1 ? '（' + escapeCount + ' 次）' : '') +
        (hitCount > 0 ? ' · 途中碰撞 ' + hitCount + ' 次' : '') +
        ' · 移送京都府警拘留所并暂扣车辆'
      : '违章停放拒不驶离 · 需至京都府警署缴清罚款后领车';
  }
  if (descEl) {
    descEl.textContent =
      customDesc ||
      (isWanted
        ? '在「' +
          where +
          '」被京都府警巡逻车斜横截停。依据京都道路交通法规，对本次违停逃逸' +
          (hitCount > 0 ? '及逃逸途中碰撞肇事' : '') +
          '行为处以罚款、车辆暂扣及行政拘留 ' +
          detainDays +
          ' 日。'
        : '你在「' + where + '」' + reasonDesc + '，未能及时驶离，车辆已被京都府警察依法暂扣。');
  }
  if (gridEl) {
    const fineVal = unlimited() ? '自由观光免扣' : '−¥' + totalRoadFine.toLocaleString();
    const depVal = unlimited() ? '免扣' : depTotal > 0 ? '−¥' + depTotal.toLocaleString() : '¥0';
    const impVal = unlimited() ? '免扣' : '−¥' + fee.toLocaleString();
    gridEl.innerHTML =
      '<div class="im-kpi"><span>违章 / 碰撞罚款</span><strong>' +
      fineVal +
      '</strong></div>' +
      '<div class="im-kpi' +
      (depTotal > 0 ? ' warn' : '') +
      '"><span>保证金扣除</span><strong>' +
      depVal +
      '</strong></div>' +
      '<div class="im-kpi"><span>扣车处置费</span><strong>' +
      impVal +
      '</strong></div>' +
      '<div class="im-kpi"><span>执法记录</span><strong>' +
      (isWanted ? '逃逸 ' + escapeCount + ' 次 · 碰撞 ' + hitCount + ' 次' : where + ' · ' + activeVisitCount() + '/' + sights.length + ' 景') +
      '</strong></div>';
  }
  mod.hidden = false;
}
function finalizeImpoundCase(p, where, reasonTitle, reasonDesc, customTitle = '', customDesc = '', isWanted = false) {
  const f = trip.flags;
  f.impounded = true;
  const baseFee = PRICES.penalties.impound || 6000;
  const scaled = trip.mode === 'master' ? Math.round(baseFee * 1.5) : baseFee;
  const paid = unlimited() ? 0 : min(scaled, trip.amount);
  const depPart = unlimited() ? 0 : max(0, scaled - paid);
  trip.infractions.push({
    code: 'impound',
    what: isWanted ? '逃逸被截停扣车及拘留（' + where + '）' : '违停扣车（' + reasonTitle + '）',
    at: trip.time,
    where,
    x: p.x,
    s: p.s,
    amount: paid,
    deposit: depPart,
  });
  if (!unlimited() && scaled > 0) {
    trip.amount -= paid;
    if (depPart > 0) trip.depositDeducted = (trip.depositDeducted || 0) + depPart;
    trip.ledger.push({
      what: isWanted ? '逃逸截停扣车处置费' : '违停扣车处置费',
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
  trip.ended = customTitle || (isWanted ? '逃逸被截停 · 罚款及行政拘留' : '违停未驶离 · 车辆已被京都府警察依法扣留');
  p.v = p.gas = p.brake = 0;
  p.engine = false;
  p.hand = true;
  keys = {};
  if (typeof saveTrip === 'function') saveTrip();
  showImpoundEnding(where, reasonTitle, reasonDesc, scaled, customTitle, customDesc, isWanted);
}
function lockInterceptedPlayer(p) {
  const f = trip.flags;
  if (f.trapped || f.impounded) return;
  f.trapped = true;
  f.trappedSpot = namedPlace(p);
  f.trappedElapsed = 0;
  p.gas = 0;
  keys = {};
  if (typeof playPoliceSiren === 'function') playPoliceSiren(2, 1);
  flash('🚨 已被警车截停', 3.0);
  updateImpoundBanner(0, 1, '', 'trapped');
}
function illegalParkingInfo(p, lot) {
  if (lot || (typeof bayAt === 'function' && bayAt(p))) return null;
  if (p.s <= 27 && p.x >= -15) return null;
  const onCrosswalk = abs(p.x) < 6.4 && p.s > 219.6 && p.s < 227.6;
  const inIntersection = !onCrosswalk && abs(p.x) < 8.4 && abs(p.s - 232) < 6.2;
  const wrongLane =
    (p.s > 29 && p.s < 216 && abs(p.x)<5.2 && cos(p.a)*p.x>0.65) || (p.x < -17 && p.x > -129 && (p.s-232)*sin(p.a)>0.65);
  // 占压斑马线永远视作违停（红灯也必须停在停止线后方，不能压在斑马线上）
  if (onCrosswalk) {
    return {
      code: 'crosswalk',
      title: '占压斑马线违停',
      desc: '占压斑马线违规停放、阻碍行人正常过街',
    };
  }
  if(lawfulParkingYield(p)||typeof r31Autopilot!=='undefined'&&r31Autopilot.lawfulWait(p)||typeof r29Tour!=='undefined'&&r29Tour.lawfulYield(p)||hillMeetR24.lawfulWait(p)||loopR26.waitB(p)||loopR26.waitA(p)||loopR26.waitQueue(p)||loopR26.waitTraffic(p))return null;
  const queue = Math.hypot(ai.x - p.x, ai.s - p.s) < 17;
  if (queue && !wrongLane) return null;
  const waitRedBridge = abs(p.x) < 6.2 && p.s > 163 && p.s <= 219.6 && signalState.phase !== 0;
  const waitRedCross = p.x < -14 && p.x > -42 && p.s > 226 && p.s < 237 && (signalState.time < 4 || signalState.time >= 18);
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
      title: '逆向车道违规停车',
      desc: '在对向车道内违规停放危及行车安全',
    };
  }
  return {
    code: 'parking',
    title: '禁停路段违规停车',
    desc: '在主干道禁停路段违规停放',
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
  if (kmh > limit + 4 && p.gear > 0 && (limit===PRICES.limits.lot||r28Speed.assistedMode(p))) {
    f.within = 0;
    f.fast = (f.fast || 0) + dt;
    if (f.fast > 1.8 && !f.speedLock) {
      f.speedLock = true;
      offense(
        'fast',
        '超速 · 限 ' + limit,
        kmh - limit > 15 ? PRICES.penalties.veryFast : PRICES.penalties.fast,
      );
    }
  } else {
    f.fast = 0;
    f.within = (f.within || 0) + dt;
    if (f.within > 3) f.speedLock = false;
  }
  const wrong =
    p.gear > 0 &&
    kmh > 4 &&
    !lawfulParkingTurn(p) &&
    (lot
      ? false
      : p.s > 29 && p.s < 216 && abs(p.x) < 5
        ? forward * p.x > 0.45
        : loopR26.branch(p)||loopR26.southArm(p.x,p.s)?false
        : -p.x>=640&&-p.x<685&&Math.abs(p.s-centerS(-p.x))<roadSpan(-p.x)?(p.s-centerS(-p.x))*dir>0.65
        : p.x < -17 && p.x > -129
          ? (p.s - 232) * dir > 0.45
          : false);
  if (wrong) {
    f.rightTime = 0;
    f.wrongDist = (f.wrongDist || 0) + dx;
    if (f.wrongDist > 1.2 && !f.warnWrong) {
      f.warnWrong = true;
      flash('请靠左侧车道行驶');
    }
    if (f.wrongDist > 7 && !f.wrongLock) {
      f.wrongLock = true;
      offense('wrong', '逆向行驶', PRICES.penalties.wrong);
    }
  } else {
    f.rightTime = (f.rightTime || 0) + dt;
    if (f.rightTime > 2) {
      f.wrongLock = false;
      f.warnWrong = false;
      f.wrongDist = 0;
    }
  }
  // 单车与警车追逐主循环：
  // 1) 常规违停 5s 先罚 ¥500 + 倒计时；倒计时前开走绝不追赶；
  // 2) 倒计时归零、交警到车旁后再逃逸（>10m），进入低速警车追赶（警车明显慢于玩家，甩开至警笛消失即摆脱）；
  // 3) 摆脱后只要玩家再次停车，警车从后方再次追来，且玩家在警车真正挡到车前之前可反复再次逃逸；
  // 4) 仅当警车实际斜横挡在车头正前方才锁车截停，播完现场执法动画后展示「罚款与拘留处置画面」。
  const maxImpound = PRICES.impoundSec || 27;
  const grace = PRICES.grace || 5;
  const enforceDur = 4.5;
  const parkInfo = kmh < 0.35 ? illegalParkingInfo(p, lot) : null;

  // 状态 A：已被警车物理封堵在车前（锁车截停），等待车前执法动画与取证抓拍后展示罚款与拘留画面
  if (f.trapped && !f.impounded) {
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
        '违停逃逸被截停',
        '抗拒执法逃逸后被截停',
        '逃逸被截停 · 罚款及行政拘留决定',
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
            if (typeof startRePursuitFromBehind === 'function') startRePursuitFromBehind(p);
          }
        } else f.wantedStopSec = 0;
      } else if (f.wantedLot) {
        const outOfRamp = typeof garageDepth === 'function' ? garageDepth(-p.x, p.s) > -0.15 : true;
        if (outOfRamp) {
          f.wantedLot = null;
          f.wantedStopSec = 0;
          f.countedCurrentEvade = false;
          if (typeof startRePursuitFromBehind === 'function') startRePursuitFromBehind(p);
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
            if (typeof startRePursuitFromBehind === 'function') startRePursuitFromBehind(p);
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
    const escapedAfterEnd = f.anchor && f.enforcingStarted && distFromAnchor > 10;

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
      f.wanted = true;
      f.escapeCount = 0;
      f.countedCurrentEvade = false;
      f.wantedStopSec = 0;
      f.wantedLot = null;
      if (typeof startSlowPoliceTail === 'function') startSlowPoliceTail(p);
      if (typeof playPoliceSiren === 'function') playPoliceSiren(2, 1);
      flash('🚨 后方有警车追上来了', 2.5);
      updateImpoundBanner(0, maxImpound, '', 'tail');
    } else if (parkInfo) {
      f.parking = (f.parking || 0) + dt;
      f.parkReason = parkInfo;
      if (f.parking >= 2.5 && !f.parkingWarned) {
        f.parkingWarned = true;
        flash('⚠ 此处禁停，请尽快驶离', 2.4);
      }
      if (f.parking >= grace && !f.parkingLock) {
        f.parkingLock = true;
        f.anchor = [p.x, p.s];
        offense(parkInfo.code, parkInfo.title, PRICES.penalties[parkInfo.code] || 500);
        flash('⚠ 违章停车，请赶快离开！', 2.8);
      }
      if (f.parking >= maxImpound - 12 && !f.policeDispatched) {
        f.policeDispatched = true;
        flash('🚔 警察来了，请赶快离开！', 2.8);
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
          flash('🚔 交警已到车前', 2.4);
        }
        f.enforceElapsed = (f.enforceElapsed || 0) + dt;
        updateImpoundBanner(maxImpound, maxImpound, parkInfo.title, 'enforcing');
        if (f.enforceElapsed >= enforceDur) {
          finalizeImpoundCase(p, namedPlace(p), parkInfo.title, parkInfo.desc, '', '', false);
          return;
        }
      }
    } else if (!f.anchor && kmh > 1.2) {
      f.parking = 0;
      f.parkingWarned = false;
      updateImpoundBanner(0, maxImpound, '', 'warn');
    } else if (f.anchor && !f.impounded) {
      if (f.enforcingStarted) updateImpoundBanner(maxImpound, maxImpound, f.parkReason?.title || '违规停车', 'enforcing');
      else updateImpoundBanner(f.parking || 0, maxImpound, f.parkReason?.title || '违规停车', f.policeDispatched ? 'police' : 'warn');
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
    (signalState.time < 4 || signalState.time >= 20)
  )
    incident('red');
}
function mobilePatrol(p, dt) {
  if (p.unit === undefined) p.unit = 106;
  if (p.unit < -32) return;
  let target = 8.27;
  let obstacle = p.unit - p.s;
  if (obstacle > 0 && abs(p.x - 2.17) < 2.16) target = min(target, sqrt(3 * max(0, obstacle - 7)));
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
      incident(kind === 'bike' ? 'cyclistHit' : 'pedestrianHit', spd);
      const fee = unlimited() ? '自由观光免赔' : '−¥' + PRICES.penalties[kind === 'bike' ? 'cyclistHit' : 'pedestrianHit'];
      error((kind === 'bike' ? '碰擦避让中的自行车 ' : '碰擦避让中的行人 ') + fee + ' · 已记入账本与交通记录');
    } else {
      error('前方有人避让中，请停车礼让');
    }
    return true;
  }
  return false;
}
