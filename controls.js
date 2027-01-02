'use strict';
const guidanceSymbols = {
  straight: 'M20 36V5M7 18L20 5L33 18',
  left: 'M32 36V23Q32 14 23 14H6M15 5L6 14L15 23',
  right: 'M8 36V23Q8 14 17 14H34M25 5L34 14L25 23',
  bendL: 'M30 36V29Q30 16 10 6M10 19V6H23',
  bendR: 'M10 36V29Q10 16 30 6M17 6H30V19',
  park: 'M11 36V5H22C37 5 37 23 22 23H11',
  reverse: 'M20 4V35M7 22L20 35L33 22',
  done: 'M5 22L15 32L35 9',
  stop: 'M13 4H27L36 13V27L27 36H13L4 27V13ZM12 20H28',
};
const extraActions = {
  Q: '左转灯',
  E: '右转灯',
  R: '换挡',
  P: '驻车',
  B: '手刹',
  I: '熄火',
  G: '停车引导',
  H: '加油',
  T: '返程引导',
  J: '旅行日志',
  L: '重看相册',
  F: '视线回正',
};
function keyHTML(k, name, id = '') {
  return (
    '<button type="button" ' +
    (id ? 'id="' + id + '" ' : '') +
    'data-code="' +
    k +
    '"><kbd>' +
    k +
    '</kbd><span>' +
    name +
    '</span></button>'
  );
}
el('driverBar').innerHTML =
  [
    ['W', '加速'],
    ['S', '刹车'],
    ['A', '左转'],
    ['D', '右转'],
  ]
    .map(([k, t]) => keyHTML(k, t))
    .join('') +
  keyHTML('G', '停车引导', 'contextAction') +
  keyHTML('R', '倒车挡', 'nextAction') +
  keyHTML('K', '更多', 'allKeys');
el('quickKeys').innerHTML = Object.entries(extraActions)
  .map(([k, t]) => keyHTML(k, t))
  .join('');
el('allKeys').setAttribute('aria-controls', 'quickKeys');
el('contextAction').hidden=true;
el('quickKeys').querySelector('[data-code=L]').hidden=true;
el('nextAction').setAttribute('aria-label','切换前进倒车挡');
const heldButtons = new Map();
function releaseDriveKeys() {
  for (let code of heldButtons.values()) keys['Key' + code] = false;
  heldButtons.clear();
}
function openKeys(open) {
  el('quickKeys').hidden = !open;
  el('allKeys').setAttribute('aria-expanded', String(open));
  el('allKeys').lastElementChild.textContent = open ? '收起' : '更多';
}
function shortcutKey(k) {
  if (k !== 'KeyN' && k !== 'KeyK') return false;
  if (k === 'KeyN' && el('roadBook').open) {
    el('roadBook').close();
    return true;
  }
  if (showingTour || paused || trip.ended || document.querySelector('dialog[open]')) return true;
  if (k === 'KeyK') openKeys(el('quickKeys').hidden);
  else openRoadBook();
  return true;
}
function tapDrive(k) {
  if (showingTour || paused || trip.ended || r104PendingStop() || document.querySelector('dialog[open]')) return;
  if (k !== 'K') openKeys(false);
  if (k === 'K') return openKeys(el('quickKeys').hidden);
  if (keys['Key' + k]) return;
  KyotoControls.press('Key' + k);
  KyotoControls.press('Key' + k, false);
}
function bindDriveButton(b) {
  const continuous = () => ['W', 'S', 'A', 'D'].includes(b.dataset.code);
  b.addEventListener('pointerdown', (e) => {
    if (!continuous() || e.button !== 0 || paused || trip.ended || r104PendingStop() || showingTour) return;
    let k = b.dataset.code;
    if (keys['Key' + k]) return;
    b.setPointerCapture(e.pointerId);
    heldButtons.set(e.pointerId, k);
    openKeys(false);
    KyotoControls.press('Key' + k);
  });
  const up = (e) => {
    let k = heldButtons.get(e.pointerId);
    if (k) {
      heldButtons.delete(e.pointerId);
      KyotoControls.press('Key' + k, false);
    }
  };
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(evt, up);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('click', (e) => {
    if (!continuous()) tapDrive(b.dataset.code);
    else if (e.detail === 0) {
      const code = 'Key' + b.dataset.code;
      KyotoControls.press(code);
      setTimeout(() => KyotoControls.press(code, false), 180);
    }
  });
}
document.querySelectorAll('[data-code]').forEach(bindDriveButton);
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !el('quickKeys').hidden && !paused && !showingTour) {
    e.preventDefault();
    e.stopImmediatePropagation();
    openKeys(false);
  }
});
addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#quickKeys,#allKeys')) openKeys(false);
});
function changeText(node, t) {
  if (node.textContent !== t) node.textContent = t;
}
function keyLabel(k, p) {
  switch (k) {
    case 'B':
      return p.hand ? '松手刹' : '拉手刹';
    case 'P':
      return p.gear === 0 ? '挂 D 挡' : '挂 P 挡';
    case 'R':
      return p.gear < 0 ? '前进挡' : '倒车挡';
    case 'I':
      return p.engine ? '熄火' : '点火';
    case 'Y':
      return '重新启动离场';
    case 'G':
      return r31Autopilot.parkingTarget||p.entry&&!p.parked ? '取消引导' : p.parked ? '出场' : '停车引导';
    case 'T':
      return p.home?'取消返程':'返程引导';
    case 'H':
      return '加油';
    default:
      return extraActions[k] || k;
  }
}
function showGuidance(p, nav, albumSpot) {
  el('r83Surrender').hidden=paused||showingTour||!r35Enforcement.r83SurrenderUnit(p);
  const { area, head, detail, frame, icon } = nav;
  const spot = nearStop(p),
    ready = trip.mode !== 'demo' && canEnter(p, spot) && !trip.ended;
  const key = auto ? '' : nav.key;
  let tag = r31Autopilot.enabled ? '自动驾驶' : auto
    ? '示范驾驶'
    : p.entry
      ? '车位引导'
      : frame.back
        ? p.home
          ? '返程引导'
          : '返程'
        : p.guided
          ? '左转辅助'
          : assisted
            ? '驾驶辅助'
            : '手动驾驶';
  const label = area + '  /  ' + tag;
  const autoDetail=r31Autopilot.enabled?detail.split(' · ').filter(t=>!/按[住 ]|松开|接入返程|手动选路|[WASD] 键/.test(t)).join(' · '):'';
  const sub = r31Autopilot.enabled ? (autoDetail?autoDetail+' · 操作即接管':'自动控制方向和油门 · 操作即接管') : auto ? '示范驾驶 · 按 W 接管' : detail;
  const hash = [label, icon, head, sub].join('/');
  if (hash !== lastHUD) {
    changeText(el('sectionName'), label);
    changeText(el('cue'), head);
    changeText(el('road'), sub);
    el('guide').dataset.icon = icon;
    el('turnicon').setAttribute('d', guidanceSymbols[icon] || guidanceSymbols.straight);
    lastHUD = hash;
  }
  // Existing navigation retains the next manoeuvre/distance. A single
  // compact row gives actual auto state and a deliberate touch action.
  const parkingHint = tourR18.render(p, nav, spot, ready);
  const parkFlow=!!(p.entry||p.leaving||parkingHint&&['setup','hold','settled','entering'].includes(parkingHint.kind));
  const card=el('autoTourR33'),q=r31Autopilot.view(p),button=el('autoTourAction');
  // One owner for each parking action. Do not show the normal tour-setting
  // card or a second gear/start action while a parking flow owns it.
  card.hidden=!!(auto||trip.ended||p.finish||parkFlow);
  card.dataset.kind=q.kind;
  r36Hud.auto(q);
  card.title=q.detail;
  changeText(el('autoTourTitle'),q.title);
  changeText(el('autoTourDetail'),q.detail);
  changeText(button,q.label);button.disabled=q.action==='none';
  button.setAttribute('aria-label',q.label);
  updateSpotBar(p, frame, albumSpot);
  const bar = el('driverBar'),
    quick = el('quickKeys');
  bar.hidden = !!(p.finish || trip.ended);
  if (bar.hidden || paused) openKeys(false);
  // R58: navigation no longer consumes the gear selector. Keep a
  // permanent R action and a separate contextual action for parking,
  // return guidance or the journal. During pursuit these suggestions
  // stay in More instead of distracting from the physical controls.
  let next = el('nextAction'), contextAction=el('contextAction');
  const parkingAction = parkingHint?.secondary?'':parkingHint?.action;
  const navAction = 'PBIHGTLJ'.includes(key)&&key?key:'';
  const waiting = !!(parkingHint?.kind==='hold'&&p.hand&&p.gear===0&&p.stopTime<3&&!navAction);
  const action = parkingAction || navAction || (p.gear===0?'P':p.hand?'B':'R');
  next.disabled=false;
  next.dataset.code='R';
  changeText(next.firstElementChild,'R');
  changeText(next.lastElementChild,keyLabel('R',p));
  next.setAttribute('aria-label',p.gear<0?'切换前进挡':'切换倒车挡');
  const pursuing=r35Enforcement.activeChase();
  // Restore the original contextual control rail above the brake: G/P/B/Y
  // are the actual single actions, while sideStop carries the instruction.
  // Never offer a premature restart or shift while parking is settling.
  contextAction.hidden=pursuing||action==='R'||!!(parkingHint?.kind==='hold'&&!waiting&&!parkingAction&&!navAction);
  contextAction.disabled=waiting;
  contextAction.dataset.code=action;
  changeText(contextAction.firstElementChild,waiting?String(Math.ceil(3-p.stopTime)):action);
  let actionLabel=waiting?'停稳 '+Math.ceil(3-p.stopTime)+' 秒':keyLabel(action,p);
  if(action==='G'&&parkingHint?.title.startsWith('点击预选停车'))actionLabel='预选停车';
  changeText(contextAction.lastElementChild,actionLabel);
  contextAction.setAttribute('aria-label',actionLabel);
  changeText(bar.children[0].lastElementChild, p.gear === -1 ? '倒车' : '加速');
  for (let b of bar.children) {
    const k = b.dataset.code;
    b.classList.toggle('pressed', !!keys['Key' + k] || (k === 'K' && !quick.hidden));
    b.classList.toggle('suggested', key === k || (b===contextAction&&!!parkingAction&&action===parkingAction));
    b.classList.toggle('braking', k === 'S' && key === k);
  }
  const reviewBay=bayAt(p),reopen=!!(reviewBay&&tourR18.hasReturned(reviewBay)&&tourR17.legal(reviewBay,p,trip));
  const review=quick.querySelector('[data-code=L]');review.hidden=!reopen;
  if (!quick.hidden) {
    for (let b of quick.children) {
      let k = b.dataset.code;
      changeText(b.lastElementChild, keyLabel(k, p));
      b.classList.toggle(
        'pressed',
        (k === 'Q' && p.indicator === 1) ||
          (k === 'E' && p.indicator === -1) ||
          (k === 'B' && p.hand) ||
          (k === 'P' && p.gear === 0),
      );
      // A shown parking action has one owner; More only exposes alternative
      // manual operations, not another copy of the same promoted control.
      b.hidden=k==='L'?!reopen:k===parkingAction&&!contextAction.hidden;
      b.disabled =
        (k === 'T' && trip.leg !== 1) ||
        (k === 'G' && !p.entry && !p.parked && !ready&&!r31Autopilot.parkingTarget) ||
        (k === 'L' && !reopen);
    }
  }
  changeText(el('sound').lastElementChild, muted ? '静音' : '声音');
  changeText(el('camera').lastElementChild, external ? '切车内' : '切车外');
  el('camera').classList.toggle('cam-ext', external);
  el('camera').setAttribute('title', external ? '当前：'+r50Camera.status()+' · 点击切换车内驾驶视角 (C)' : '当前：车内视角 · 点击切换车外全景视角 (C)');
}
let lastSpotBarKey = '';
function updateSpotBar(p, frame, albumSpot) {
  const bar = el('spotBar');
  if (!bar) return;
  const hide = trip.mode === 'demo' || p.finish || trip.ended || !el('parkMap').hidden;
  bar.hidden = hide;
  if (hide) return;
  const visitedCount = activeVisitCount();
  const total = sights.length;
  const here = bayAt(p) || inLot(p);
  const recommended=tourR17.next(frame);
  const chosenPlan=tourR17.plan();
  const planProgress=tourR17.remaining();
  const upcoming = recommended || (frame.trace.stations
        .filter((row) => row.b.id !== 'gas' && row.m >= frame.m - 12)
        .sort((a, b) => a.m - b.m)
        .find((row) => !trip.visited.includes(row.b.id)) ||
      frame.trace.stations
        .filter((row) => row.b.id !== 'gas' && row.m >= frame.m - 12)
        .sort((a, b) => a.m - b.m)[0]);
  let nextText = '';
  if (!p.go) {
    nextText = '沿途 '+total+' 处景点 · 停稳下车观光';
  } else if(p.r26Complete&&abs(p.x)<7&&p.s>207&&p.s<240){{const r=r29Tour.get();nextText=(r.last?.full?'✓ 完整环线 '+r.circuits+' 圈':'✓ 已返回起点十字路口')+' · 打卡 '+tourR17.count()+'/'+total+' · 可继续兜风';}
  } else if (visitedCount >= total && !chosenPlan.ids.length) {
    nextText = '京都 '+total+' 景已集齐 · 随时可重温';
  } else if (here && here.id !== 'gas') {
    nextText =
      albumSpot?.id===here.id ? here.name + ' · 点「下车」拍照打卡'
        : tourR17.legal(here,p,trip) ? here.name + ' · 停车已结算'
        : here.name + ' · 挂 P 拉手刹停稳 3 秒';
  } else if(frame.oldDown||frame.oldReturn){
    nextText='原路返程 · 双向停车口 · 打卡 '+tourR17.count()+'/'+total;
  } else if(chosenPlan.ids.length&&planProgress.done===planProgress.all){
    nextText=chosenPlan.name+' · 打卡 '+planProgress.done+'/'+planProgress.all+' 完成';
  } else if (recommended) {
    nextText='推荐下一站 '+recommended.b.name+' '+metres(Math.max(0,recommended.m-frame.m));
  } else if(chosenPlan.ids.length&&!recommended){
    nextText=chosenPlan.name+' · 打卡 '+planProgress.done+'/'+planProgress.all+' · 沿路安全驾驶';
  } else if (upcoming) {
    const dist = Math.max(0, upcoming.m - frame.m);
    const seen = trip.visited.includes(upcoming.b.id);
    nextText =
      '下一景点 ' +
      upcoming.b.name +
      ' · ' +
      metres(dist) +
      (seen ? '（已赏景）' : (frame.direct&&upcoming.b.r26?'（对侧车位，返程停车）':'（停车赏景）'));
  } else {
    nextText = (frame.direct?'前往清水寺':'返程途中')+' · 已打卡 ' + tourR17.count() + '/' + total + ' 景';
  }
  const dotsKey = sights
    .map((s) => (trip.visited.includes(s.id) ? '1' : upcoming?.b.id === s.id || here?.id === s.id ? '2' : '0'))
    .join('');
  const key = visitedCount + '|' + dotsKey + '|' + nextText+'|'+tourR17.count()+'|'+chosenPlan.id;
  if (key === lastSpotBarKey) return;
  lastSpotBarKey = key;
  bar.classList.toggle('all-done', visitedCount >= total);
  bar.classList.toggle('r17-planned',!!chosenPlan.ids.length);
  changeText(el('spotCount'), '观光 '+visitedCount+'/'+total+' · 打卡 '+tourR17.count()+'/'+total);
  el('spotDots').innerHTML = sights
    .map((s) => {
      const done = trip.visited.includes(s.id);
      const cur = !done && (upcoming?.b.id === s.id || here?.id === s.id);
      return '<i class="' + (done ? 'done' : cur ? 'next' : '') + '" title="' + s.name + '"></i>';
    })
    .join('');
  changeText(el('spotNext'), nextText);
}
el('spotBar')?.addEventListener('click', openRoadBook);
el('autoTourAction')?.addEventListener('click',()=>{if(!paused&&!showingTour&&!phoneGestureActive())r31Autopilot.action(state);});
function travelHUD(p, nav) {
  const m = el('meter');
  m.hidden = !p.go || trip.mode === 'demo';
  if (m.hidden) return;
  const limit = speedLimit(p),
    v = Math.round(abs(p.v) * 3.6),
    f = trip.flags;
  const trafficWarning=r35Enforcement.lawfulWait(p)?'':r35Enforcement.warning(p);
  const wh=r105FuelAlert(p);
  const fuelHint=wh?'东山给油所 · '+Math.ceil(wh.distance/5)*5+' m' : '';
  const status = trip.fuel<=0?'燃油耗尽 · 车辆抛锚':
    f.parkingLock&&f.anchor?'请驶离禁停区':f.anchor&&f.parking>=2?'请驶离禁停区':trafficWarning||fuelHint;
  const gear =
    (r39Sport.active(p)?r39Sport.label(p):p.gear === 0 ? 'P' : p.gear > 0 ? 'D' : 'R') + (p.hand ? ' 手刹' : '') + (!p.engine ? ' 熄火' : '');
  const dep = trip.depositDeducted || 0;
  const walletTxt = unlimited()
    ? '¥ ∞'
    : trip.amount > 0
      ? '¥ ' + trip.amount.toLocaleString()
      : dep > 0
        ? '<span class="dep-warn">扣保证金 −¥' + dep.toLocaleString() + '</span>'
        : '¥ 0';
  // Keep the fuel elements mounted; changing speed or rpm must not restart
  // the flashing animation each frame. Update only the other affected nodes.
  if(!m.querySelector('#r105FuelGauge')){
    m.innerHTML='<div class="speed"></div><div class="wallet"><span id="r105Wallet"></span><span id="r105FuelGauge"><span id="r105FuelText"></span><span class="r105-fuel-track" aria-hidden="true"><i id="r105FuelFill"></i></span></span><small id="r105Mileage"></small></div><div id="r105FuelBanner" hidden role="status"><strong>低油警告 · 尽快加油</strong><span id="r105FuelRoute"></span><span id="r105FuelDirection"></span></div>';
  }
  const speed='<em title="道路限速">'+limit+'</em><b>'+v+'</b><span>km/h</span><strong>'+gear+'</strong>';
  const speedNode=m.querySelector('.speed');
  if(speedNode.dataset.v!==speed){speedNode.innerHTML=speed;speedNode.dataset.v=speed;}
  const wallet=el('r105Wallet');if(wallet.dataset.v!==walletTxt){wallet.innerHTML=walletTxt;wallet.dataset.v=walletTxt;}
  const percent=trip.fuel<=0?0:max(1,Math.floor((100*trip.fuel)/PRICES.tank+1e-9));
  const gauge=el('r105FuelGauge'), banner=el('r105FuelBanner');
  changeText(el('r105FuelText'),unlimited()?'油量不限':'油 '+min(100,percent)+'% · '+trip.fuel.toFixed(1)+' L');
  const fill=min(100,percent)+'%';
  if(el('r105FuelFill').style.width!==fill)el('r105FuelFill').style.width=fill;
  changeText(el('r105Mileage'),trip.km.toFixed(2)+' km　'+activeVisitCount()+'/'+sights.length+' 景');
  const level=String(wh?.level||0);
  if(gauge.dataset.level!==level)gauge.dataset.level=level;
  if(banner.dataset.level!==level)banner.dataset.level=level;
  banner.hidden=!wh;
  if(wh){
    changeText(el('r105FuelRoute'),fuelHint+(wh.insufficient?' · 续航紧张':''));
    changeText(el('r105FuelDirection'),wh.route+(wh.turnaround?' · 安全处调头':'')+' · 按限速前往');
  }
  const panel=r39Sport.panel(p);
  if(m.dataset.r105Sport!==panel){
    m.querySelector('.r39-revs')?.remove();
    if(panel)m.insertAdjacentHTML('beforeend',panel);
    m.dataset.r105Sport=panel;
  }
  m.dataset.r39Telemetry=r39Sport.active(p)?'yes':'no';
  m.title=status;
}
addSection(
  `<dialog id="roadBook" class="book"><button class="close" id="roadBack">返回驾驶</button><div class="cap">京 都　 /　 沿 途 路 线</div><h1 id="roadTitle"></h1><div id="roadNow"></div><section id="r26Overview" style="margin:8px 0"></section><section id="r29Loop"></section><section id="r18Overview"></section><section id="r17RoadPlan"></section><section id="r17RoadDetail" hidden></section><div id="roadList"></div><p id="roadHelp">路线按实际道路顺序排列。临近选停地点时按 G，再按住 W 驶入。山顶按 R 倒车入位。</p></dialog>`,
);
function openRoadBook() {
  if (paused || showingTour || trip.ended || el('roadBook').open) return;
  openKeys(false);
  const p = state,
    nav = navigate(p),
    f = nav.frame,
    back = f.back;
  el('roadHelp').textContent = f.loop?(f.direct?'经高台寺、二年坂·三年坂直行至 B，右转去清水寺。停车口双向可进出，转弯前先让行。':'返程新路：二年坂·三年坂 → 高台寺 → 起点 A。按 T 切换辅助；到站按 G 停车。'):back
    ? (r29Tour.chosen(p)==='old'?'沿双向短段下山，B 十字路口直行八幡返回 A。':'沿双向短段下山，B 十字路口左转沿新回程返回 A。')
    : '距离沿主路计算，按 G 选择沿途停车点，按住 W 驶入。山顶需倒车入位。';
  el('roadTitle').textContent = f.oldDown?'原路返程 · 返回起点 A':f.loop?(f.direct?'反向兜风 · 前往清水寺':'新回程 · 返回起点'):back ? '清水寺 至 起点十字路口' : '鸭川 至 清水寺';
  el('r26Overview').innerHTML=loopR26.overview();
  el('roadNow').textContent = nav.area + '　·　' + nav.head + '　' + (r31Autopilot.enabled ? '自动驾驶' : auto ? '示范驾驶' : nav.detail);
  const points = f.trace.stations
    .filter((z) => !back || z.b.id === 'river' || z.b.id === 'peak' || f.oldReturn&&!z.b.r26 || !f.oldReturn&&z.b.r26)
    .map(({ b, m }) => ({
      b,
      m,
      name: b.name,
      note:
        b.kind + (b.id!=='peak'?' · 双向停车口':'') +
        '　' +
        (unlimited() ? '免费' : b.id === 'gas' ? '¥' + PRICES.litre + '/L' : '¥' + b.rate + '/次'),
    }));
  if(f.loop){points.push({m:f.direct?f.trace.length:loopR26.returnM,name:'B 十字红绿灯',note:f.direct?'右转接清水寺短段':'蓝色道路标线 · 新回程'});points.push({m:f.direct?0:f.trace.length,name:'A 起点十字路口',note:f.direct?'去程出发':'环线返回'});}
  else points.push({
    m: f.trace.turn,
    name: '东岸街口',
    note: back ? '看灯右转 · 返回鸭川' : '绿灯左转 · 进入商店街',
  });
  if (back)
    points.push({
      m: projectTrace(f.trace,-700,centerS(700)).m,
      name: 'B 十字路口',
      note: r29Tour.chosen(p)==='old'?'B 直行八幡 · 靠左通行':'B 左转新回程 · 靠左通行',
    });
  if(!f.loop&&!back){const fork=projectTrace(f.trace,-700,lineS(700)).m;points.push({m:fork,name:'B 十字红绿灯',note:'八幡之后双向 · 去程直行清水寺'});}
  points.sort((a, b) => a.m - b.m);
  const current = inLot(p) || bayAt(p);
  let next = -1;
  el('roadList').innerHTML = points
    .map(({ b, m, name, note }, i) => {
      const here = b && current?.id === b.id,
        passed = m < f.m - 2,
        seen = b && trip.stops.includes(b.id);
      if (next === -1 && (!passed || here)) next = i;
      const isSight = b && b.id !== 'gas';
      const photoVisited = isSight && trip.visited.includes(b.id);
      const n=isSight?(albums[b.id]?.length??localSet(b.id).length):0;
      const photoTag = isSight ? (tourR17.has(b.id)?' · ✓已打卡':photoVisited?' · ✓已赏景':n?' · 📷'+n+'张相册':' · 照片待添加') : '';
      const tag = here ? '当前所在' : photoVisited ? '已赏景' : passed ? (seen ? '已停靠' : '已驶过') : metres(m - f.m);
      return (
        '<div class="waypoint ' +
        (here || next === i ? 'upcoming' : passed ? 'passed' : '')+(b&&tourR17.plan().ids.includes(b.id)?' r17-recommended':'') +
        '"><i></i><b>' +
        name +
        '</b><span>' +
        note +
        photoTag + (isSight?'<button type="button" class="r17-inline" data-r17-detail="'+b.id+'">讲解</button>':'') +
        '</span><strong>' +
        tag +
        '</strong></div>'
      );
    })
    .join('');
  r29Tour.render(p);tourR17.renderRoadPlan(f);tourR18.overview(f);el('r17RoadDetail').hidden=true;
  subDialog(el('roadBook'));
  const list = el('roadList');
  list.scrollTop = max(0, (list.children[next]?.offsetTop || 0) - 88);
}
el('itinerary').onclick = openRoadBook;
el('roadBack').onclick = () => el('roadBook').close();
el('r29Loop').addEventListener('click',e=>{const b=e.target.closest('[data-r29-route]');if(!b)return;e.stopPropagation();r29Tour.select(b.dataset.r29Route,state);r29Tour.render(state);});
el('roadBook').addEventListener('click',e=>{const a=e.target.closest('[data-r17-plan],[data-r17-detail],[data-r17-guide-close]');if(!a)return;e.stopPropagation();if(a.dataset.r17Plan){tourR17.choose(a.dataset.r17Plan);tourR17.renderRoadPlan(navFrame(state));tourR18.overview(navFrame(state));for(const row of el('roadList').querySelectorAll('.waypoint'))row.classList.toggle('r17-recommended',tourR17.plan().ids.includes(row.querySelector('[data-r17-detail]')?.dataset.r17Detail));}else if(a.dataset.r17Detail)tourR17.guideRoad(a.dataset.r17Detail);else el('r17RoadDetail').hidden=true;});

// Separate pointer ownership allows simultaneous steering and pedal input.
addSection(`<div id="mobileDrive">
  <div id="rimPad" aria-label="左右滑动转向"><div id="rim"><i></i><b></b></div></div>
  <div id="pedalPair"><button id="footBrake">刹车</button><button id="footGas">油门</button></div>
</div>`);
const phonePointers=new Map();
function releasePhone(id){
  const item=phonePointers.get(id);
  if(!item)return;
  phonePointers.delete(id);
  item.node.classList.remove('down');
  touchDrive[item.kind]=false;
  if(item.kind==='wheel')touchDrive.axis=0;
  else keys[item.code]=false;
}
function clearPhone(){
  for(const id of [...phonePointers.keys()])releasePhone(id);
}
addSection('<button id="unstick" hidden>车辆脱困</button>');
el('unstick').onclick=()=>{
 if(r54PoliceLocked(state))return flash('交通检查中，请配合停稳');
 if(!recoverCar(state))return flash('附近道路被占用，请倒车或稍候');
 clearPhone();releaseDriveKeys();keys={};
 el('unstick').hidden=true;
 flash('已脱困，缓慢起步');
};
function syncTouchWheel(p){
  el('unstick').hidden=!p.stuckReady||trip.ended||p.finish||r54PoliceLocked(p);
  if(!p.go||p.finish||trip.ended)clearPhone();
  el('mobileDrive').hidden=!!(p.finish||trip.ended);
  el('rim').style.transform='rotate('+(-p.steer*120/.619)+'deg)';
  el('driverBar').classList.toggle('turnReady',!p.guided&&assisted&&turnWindow(p));
}
// Use native Touch Events for touchscreen steering/pedals. Pointer capture
// alone does not cancel Safari's viewport pan. Mouse/pen retain pointer capture.
const phoneControls = [['rimPad','wheel',''],['footGas','gas','KeyW'],['footBrake','brake','KeyS']];
const nativeTouch = 'ontouchstart' in window;
const touchLocks = new Set();
function phoneGestureActive(){ return phonePointers.size > 0 || touchLocks.size > 0; }
function phoneAllowed(kind){
  return !paused && !showingTour && !trip.ended && !r104PendingStop() && !document.querySelector('dialog[open]') && !touchDrive[kind];
}
function beginPhone(id,node,kind,code,e){
  if(!phoneAllowed(kind)) return false;
  openKeys(false);
  const pt=typeof mapPointerEvent==='function'?mapPointerEvent(e):{x:e.clientX,y:e.clientY};
  phonePointers.set(id,{node,kind,code,x:pt.x,y:pt.y});
  touchDrive[kind]=true;
  node.classList.add('down');
  if(code)KyotoControls.press(code);
  else {r31Autopilot.takeover();start();if(auto){auto=false;trip.mode='free'}}
  return true;
}
function movePhone(id,e){
  const h=phonePointers.get(id);
  if(!h)return;
  const pt=typeof mapPointerEvent==='function'?mapPointerEvent(e):{x:e.clientX,y:e.clientY};
  if(h.kind==='wheel'){
    const spanSrc=typeof kyotoLogicalSize==='function'?kyotoLogicalSize().w:innerWidth;
    const distance=h.x-pt.x, span=sat(spanSrc*.082,54,86);
    // Preserve the accepted steering response; keep ownership outside the pad.
    touchDrive.axis=abs(distance)<=2?0:Math.sign(distance)*(.05+.95*sat((abs(distance)-2)/(span-2)));
    return;
  }
  const r=h.node.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)releasePhone(id);
}
for(const [name,kind,code] of phoneControls){
  const node=el(name);
  node.oncontextmenu=e=>e.preventDefault();
  // Direct non-passive listeners on each contact surface: WebKit can run
  // its default action before delegated bubbling handlers. The capture
  // handler below still owns input and reconciles all touch identifiers.
  if(nativeTouch)for(const name of ['touchstart','touchmove','touchend'])
    node.addEventListener(name,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  node.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()},true);
  node.onpointerdown=e=>{
    if(nativeTouch && e.pointerType==='touch'){
      // Capture the native pointer as well, so it cannot become a camera
      // gesture or a menu tap while Touch Events own steering.
      if(e.cancelable)e.preventDefault();
      try{node.setPointerCapture(e.pointerId)}catch{}
      return;
    }
    if(e.button!==0 || !phoneAllowed(kind))return;
    e.preventDefault();
    try {node.setPointerCapture(e.pointerId);} catch {}
    beginPhone(e.pointerId,node,kind,code,e);
  };
  node.onpointermove=e=>{
    if(nativeTouch && e.pointerType==='touch')return;
    if(phonePointers.has(e.pointerId) && e.cancelable)e.preventDefault();
    movePhone(e.pointerId,e);
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    node.addEventListener(event,e=>{if(!nativeTouch || e.pointerType!=='touch')releasePhone(e.pointerId)});
}
if(nativeTouch){
  const opts={capture:true,passive:false};
  const touchId=t=>'touch:'+t.identifier;
  // The browser may cancel several contacts but report only one changed ID.
  function reconcile(e){
    const live=new Set(Array.from(e.touches,touchId));
    for(const id of touchLocks){
      if(live.has(id))continue;
      releasePhone(id);
      touchLocks.delete(id);
    }
  }
  const cancel=e=>{if(e.cancelable)e.preventDefault()};
  window.addEventListener('touchstart',e=>{
    // Identify the originating target, not the element under a moving finger.
    // Once acquired, a touch stays locked even if a pedal is released off-pad.
    if(touchLocks.size)reconcile(e);
    let owns=touchLocks.size>0;
    const starts=[];
    for(const t of Array.from(e.changedTouches)){
      const control=phoneControls.find(([name])=>el(name).contains(t.target));
      if(!control || paused || showingTour || trip.ended || document.querySelector('dialog[open]'))continue;
      const id=touchId(t);
      touchLocks.add(id);
      starts.push([id,el(control[0]),control[1],control[2],t]);
      owns=true;
    }
    if(!owns)return;
    cancel(e); // cancel on touchstart, before Safari commits the pan gesture
    for(const t of Array.from(e.changedTouches))touchLocks.add(touchId(t));
    for(const args of starts)beginPhone(...args);
  },opts);
  window.addEventListener('touchmove',e=>{
    if(!touchLocks.size){
      // After blur/rotation, suppress residual pans without restarting a pedal.
      if(Array.from(e.touches).some(t=>phoneControls.some(([name])=>el(name).contains(t.target))))cancel(e);
      return;
    }
    cancel(e);
    for(const t of Array.from(e.changedTouches)){
      const id=touchId(t);
      if(touchLocks.has(id))movePhone(id,t);
    }
  },opts);
  const end=e=>{
    if(!touchLocks.size)return;
    if(Array.from(e.changedTouches).some(t=>touchLocks.has(touchId(t))))cancel(e);
    reconcile(e);
  };
  window.addEventListener('touchend',end,opts);
  window.addEventListener('touchcancel',end,opts);
  // A page offset is never part of steering. Keep a defensive reset while
  // a game touch is active, but leave dialog scrolling and idle page alone.
  addEventListener('scroll',()=>{
    if(touchLocks.size && (scrollX || scrollY))window.scrollTo(0,0);
  },{passive:true});
}
function resetPhoneInput(){clearPhone();touchLocks.clear()}
for(const ev of ['blur','pagehide','orientationchange'])addEventListener(ev,resetPhoneInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetPhoneInput()});
document.addEventListener('gesturestart',e=>{if(!e.target.closest('dialog'))e.preventDefault()},{passive:false});
new MutationObserver(()=>{if(document.querySelector('dialog[open]'))clearPhone()}).observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true});

// Optional on-device evidence, enabled only by ?touchdebug=1.
// Counts real input; does not simulate or certify a test.
if(new URLSearchParams(location.search).get('touchdebug')==='1'){
  const hud=document.createElement('div');
  hud.id='touchDebug';
  hud.setAttribute('aria-hidden','true');
  Object.assign(hud.style,{position:'fixed',top:'42%',left:'50%',transform:'translate(-50%,-50%)',
    zIndex:'90',font:'11px monospace',lineHeight:'1.4',padding:'5px 8px',whiteSpace:'pre',
    background:'#071a18d9',color:'#e8fff1',borderRadius:'5px',pointerEvents:'none'});
  document.body.append(hud);
  let baseline=null,started=0,heldMS=0,drift=0,menus=0,prevMenu=false,moves=0,uncancelled=0;
  const metrics=()=>{
    const r=el('view').getBoundingClientRect(),v=window.visualViewport;
    return [r.x,r.y,r.width,r.height,scrollX,scrollY,v?.offsetLeft||0,v?.offsetTop||0,(v?.scale||1)*100];
  };
  // Diagnostic is attached after the native handlers, so defaultPrevented
  // reports what actually happened to the incoming touch.
  document.addEventListener('touchmove',e=>{
    if(touchLocks.size){moves++;if(!e.defaultPrevented)uncancelled++;}
  },{passive:true});
  function sampleTouch(){
    const now=performance.now(),wheel=touchDrive.wheel;
    if(wheel&&!baseline){baseline=metrics();started=now;}
    if(baseline){
      const a=metrics();drift=Math.max(drift,...a.map((v,i)=>Math.abs(v-baseline[i])));
      if(!wheel){heldMS+=now-started;baseline=null;}
    }
    const menu=!!document.querySelector('dialog[open]');
    if(menu&&!prevMenu&&wheel)menus++;
    prevMenu=menu;
    hud.textContent='单手方向盘验收记录\n累计滑动 '+((heldMS+(baseline?now-started:0))/1000).toFixed(1)+' 秒 · '+moves+' 次移动\n视口最大位移 '+drift.toFixed(1)+' px · 未拦截 '+uncancelled+'\n滑动中弹窗 '+menus+' 次 · '+(wheel?'正在锁定':'未触摸');
    requestAnimationFrame(sampleTouch);
  }
  requestAnimationFrame(sampleTouch);
}

el('r83Surrender').onclick=()=>{if(r35Enforcement.r83Surrender())el('r83Surrender').hidden=true;};
