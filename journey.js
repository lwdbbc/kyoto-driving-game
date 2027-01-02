'use strict';
let modeChoice = 'standard';
function difficultyInfo(id = modeChoice) {
  return (typeof DIFFICULTIES !== 'undefined' && DIFFICULTIES.find((d) => d.id === id)) || {
    id: 'standard',
    name: '标准驾驶',
    assistDefault: true,
  };
}
function syncDifficultyUI() {
  const info = difficultyInfo(modeChoice);
  const startBtn = el('difficultyBtn');
  if (startBtn) startBtn.textContent = '难度：' + info.name;
  const menuBtn = el('modeOpen');
  if (menuBtn) menuBtn.textContent = '难度：' + info.name + ' ▾';
  const sel = el('mode');
  if (sel && sel.value !== modeChoice) sel.value = modeChoice;
}
el('menuExtra').innerHTML =
  `<div class="tools"><button id="myPhotos" class="prim">我的京都相册</button><button id="journalBtn">旅行日志</button><button type="button" id="modeOpen">难度：标准驾驶 ▾</button><select id="mode" hidden aria-label="旅行模式"><option value="standard">标准旅行</option><option value="free">自由观光</option><option value="challenge">挑战旅行</option><option value="master">拟真大师</option></select></div>
<p>N 沿途景点　V 辅助开关　K 更多按键<br>G 引导进出车位　P 驻车 / D 挡　B 手刹　I 点火 / 熄火<br>O 下车看实景　J 日志　H 加油　T 山顶返程</p>`;
addSection('<div hidden id="meter"></div>');
addSection(
  `<dialog class="book" id="difficultyDialog" aria-label="驾驶难度选择">
    <button type="button" id="diffBack" class="close">返回</button>
    <div class="cap">京 都　 /　 难 度 设 置</div>
    <h1>驾驶难度</h1>
    <p id="diffHint">现已全面开放 4 档京都驾驶难度：从免费悠闲观光到拟真大师挑战，随时可自由切换。</p>
    <div id="diffGrid" class="diff-grid"></div>
    <div class="tools foot">
      <button type="button" id="diffApply" class="prim">确认</button>
      <button type="button" id="diffRestart" hidden>应用并重新出发</button>
    </div>
  </dialog>`,
);
let pendingDifficulty = modeChoice;
function renderDifficultyCards() {
  const grid = el('diffGrid');
  if (!grid || typeof DIFFICULTIES === 'undefined') return;
  grid.innerHTML = DIFFICULTIES.map((d) => {
    const active = d.id === pendingDifficulty;
    const cls = ['diff-card', active ? 'selected' : '', d.locked ? 'locked' : ''].filter(Boolean).join(' ');
    return (
      '<button type="button" class="' +
      cls +
      '" data-diff="' +
      d.id +
      '" aria-pressed="' +
      String(active) +
      '">' +
      '<div class="diff-head"><strong>' +
      d.name +
      '</strong><span class="diff-badge">' +
      d.badge +
      '</span></div>' +
      '<p class="diff-desc">' +
      d.summary +
      '</p>' +
      '<div class="diff-meta">' +
      d.meta +
      '</div></button>'
    );
  }).join('');
  const restartBtn = el('diffRestart');
  if (restartBtn) restartBtn.hidden = !(state.go && pendingDifficulty !== trip.mode);
}
function openDifficultyDialog() {
  pendingDifficulty = modeChoice;
  renderDifficultyCards();
  if (!el('difficultyDialog').open) subDialog(el('difficultyDialog'));
}
function commitDifficulty(restartNow = false) {
  const info = difficultyInfo(pendingDifficulty);
  if (info.locked) return;
  // Difficulty cannot substitute a new run while the active game chase
  // is unresolved. Even a temporarily lost patrol owns the same case.
  if(r35Enforcement.activeFlight())return r104RequestEnd();
  if(trip.ended)return r104ReturnMenu();
  if(restartNow&&state.go)return r104RequestEnd();
  modeChoice = info.id;
  if (!state.go && typeof setAssist === 'function') setAssist(info.assistDefault, true);
  syncDifficultyUI();
  el('difficultyDialog').close();
  if (restartNow || !state.go) {
    if (state.go && typeof newDrive === 'function') newDrive();
    else beginJourney(state, false, 0);
    flash('当前难度：' + info.name, 2.2);
  } else {
    flash('已预设「' + info.name + '」，点击「重新出发」生效', 2.8);
  }
}
el('diffGrid').onclick = (e) => {
  const card = e.target.closest('[data-diff]');
  if (!card) return;
  const info = difficultyInfo(card.dataset.diff);
  if (info.locked) {
    el('diffHint').textContent = '「' + info.name + '」暂未开放，已为您预留难度扩展窗口，后续版本将逐步上线。';
    return;
  }
  pendingDifficulty = info.id;
  el('diffHint').textContent = '已选择「' + info.name + '」：' + info.summary;
  renderDifficultyCards();
};
el('diffApply').onclick = () => commitDifficulty(false);
el('diffRestart').onclick = () => commitDifficulty(true);
el('diffBack').onclick = () => el('difficultyDialog').close();
el('difficultyBtn')?.addEventListener('click', openDifficultyDialog);
el('modeOpen').onclick = openDifficultyDialog;
el('myPhotos').onclick = () => openAlbum();
el('mode').onchange = (e) => {
  if(r35Enforcement.activeFlight()){e.target.value=modeChoice;return r104RequestEnd();}
  modeChoice = e.target.value;
  syncDifficultyUI();
  if (!state.go) beginJourney(state, false, 0);
};
syncDifficultyUI();
function travelKey(e) {
  let k = e.code;
  if(r106Hideout.key(e))return true;
  if (showingTour) {
    if (k === 'Escape') {
      e.preventDefault();
      leaveTour();
    }
    if (k === 'ArrowLeft') el('prevPhoto').click();
    if (k === 'ArrowRight') el('nextPhoto').click();
    if (k === 'Space') {
      e.preventDefault();
      pauseTour();
    }
    return true;
  }
  if (document.querySelector('dialog[open]:not(#panel)')) return true;
  if (!paused && k === 'KeyJ') {
    openReport();
    return true;
  }
  if (paused || trip.ended) return false;
  if (k === 'KeyT') {
    r31Autopilot.takeover();
    if(!loopR26.toggle(state))activateHome(state);
    return true;
  }
  if (k === 'KeyH') {
    r31Autopilot.takeover();
    start();
    fuelPanel();
    return true;
  }
  if(k==='KeyY'){r31Autopilot.depart(state);return true;}
  if(k==='KeyG'&&r31Autopilot.requestParking(state))return true;
  if (['KeyP', 'KeyB', 'KeyI', 'KeyL', 'KeyG'].includes(k)) {
    r31Autopilot.takeover();
    start();
    if (auto) {
      auto = false;
      trip.mode = 'free';
    }
    if (k === 'KeyG') chooseStop(state);
    else if (k === 'KeyL') {
      let b = bayAt(state);
      if (b && state.stopTime >= 3 && state.hand && state.gear === 0) {
        if (typeof openSpotPhotos === 'function') openSpotPhotos(b.id);
        else flash('相册尚未就绪');
      } else flash('请先停入车位，挂 P 并拉手刹 3 秒');
    } else chooseGear(state, k);
    return true;
  }
  return false;
}
addSection(
  `<dialog class="book" id="fuelBox" aria-label="加油"><div class="r107-pump-head"><h1 id="fuelTitle">东山给油所</h1><button type="button" id="fuelPhotos" data-f="photos" hidden>看照片</button><button type="button" id="fuelBack" aria-label="返回驾驶">关闭</button></div><p id="tankInfo"></p><div class="r107-rate-line"><p id="fuelTiming">¥180/L · 2 L/秒</p><button type="button" id="fuelCustomToggle" aria-expanded="false">自定金额</button></div><div id="fuelChoices" class="r107-options"></div><p id="fuelReceipt" role="status" aria-live="polite"></p><progress id="fuelProgress" hidden max="1" value="0"></progress></dialog>`,
);
function subDialog(node) {
  if(el('fuelBox')?.open)r104CancelRefuel();
  paused = true;
  keys = {};
  soundMix(state, true, external);
  node.onclose = () => {
    paused = el('panel').open || !!document.querySelector('dialog[open]:not(#tour):not(#fuelBox)');
    prev = performance.now();
    soundMix(state, paused, external);
    if (typeof saveTrip === 'function') saveTrip();
  };
  node.showModal();
}
function r104TankText(){
  el('tankInfo').textContent='油箱 '+trip.fuel.toFixed(2)+' / '+PRICES.tank+' L · '+
    (unlimited()?'自由观光 · 费用全免':'余额 ¥'+trip.amount.toLocaleString());
}
function r104InspectionActive(){
  const c=trip.flags?.r35Case;return !!(c&&!c.done);
}
// The original station photographs remain a first-class action; never
// open the pausing album during an active traffic case or a live sale.
function r107StationPhotoReady(){
  return !trip.ended&&!r104InspectionActive()&&inBay(state,spotBy('gas'))&&state.go&&state.gear===0&&abs(state.v)<.001;
}
function r107SyncFuelPhotos(busy){
  const b=el('fuelPhotos');b.hidden=!r107StationPhotoReady();b.disabled=!!busy;
}
function r107OpenStationPhotos(){
  if(!r107StationPhotoReady()||r104Pump)return false;
  r104CancelRefuel();
  const q=r106Hideout.active();
  if(q){if(q.flight||q.id!=='gas')return false;r106Hideout.leave('photos',false);}
  openSpotPhotos('gas');return true;
}
el('fuelPhotos').onclick=r107OpenStationPhotos;
el('fuelCustomToggle').onclick=()=>{
  const row=el('fuelChoices').querySelector('.r107-custom');if(!row)return;
  row.hidden=!row.hidden;el('fuelCustomToggle').setAttribute('aria-expanded',String(!row.hidden));
};
function r104FuelChoices(receipt=''){
  r104TankText();
  el('fuelProgress').hidden=true;
  el('fuelReceipt').textContent=receipt||'';
  r107SyncFuelPhotos(false);
  const custom=el('fuelCustomToggle');custom.hidden=false;custom.setAttribute('aria-expanded','false');
  const affordable=unlimited()?Infinity:trip.amount/PRICES.litre,remaining=max(0,PRICES.tank-trip.fuel),
    disabled=remaining<=1e-7||affordable<=1e-7;
  const html=[5,10,20,9999].map(n=>{
    const qty=min(n,remaining,affordable),yen=unlimited()?0:Math.ceil(qty*PRICES.litre-1e-7),
      name=n===9999?'加满':n+' L';
    return '<button type="button" data-f="'+n+'" '+(disabled?'disabled':'')+'>'+name+
      '<small>'+(n===9999||qty<n-1e-6?qty.toFixed(2)+' L · ':'')+'¥'+yen.toLocaleString()+'</small></button>';
  }).join('');
  el('fuelChoices').innerHTML=html+
    '<div class="r107-custom" hidden><input id="yen" type="number" inputmode="numeric" min="1" step="1" placeholder="金额 ¥" aria-label="加油金额" '+(disabled?'disabled':'')+'>'+
    '<button type="button" data-f="yen" class="prim" '+(disabled?'disabled':'')+'>按金额加油</button></div>';
  custom.disabled=disabled;
  if(disabled&&!receipt)el('fuelReceipt').textContent=remaining<=1e-7?'油箱已满。':'余额不足，无法加油。';
}
function r104PaintPump(pump,done=false){
  const dialog=el('fuelBox');if(!dialog.open)return;
  // 4-Hz visible meter, exact consumption and billing still run every step.
  if(!done&&pump.paintAt!==undefined&&pump.elapsed-pump.paintAt<.25)return;
  pump.paintAt=pump.elapsed;
  r104TankText();
  r107SyncFuelPhotos(!done);
  const bar=el('fuelProgress');bar.hidden=false;bar.value=pump.delivered/max(pump.qty,.000001);
  const left=max(0,R104_FUEL.setup+pump.qty/R104_FUEL.litresPerSec-pump.elapsed);
  el('fuelReceipt').textContent=(pump.elapsed<R104_FUEL.setup?'准备加油':'正在加油')+
    ' · '+pump.delivered.toFixed(2)+' / '+pump.qty.toFixed(2)+' L · 已付 ¥'+pump.paid+
    ' · 余 '+left.toFixed(1)+' 秒'+(r35Enforcement.activeFlight()?' · 警车仍在行动':'');
  if(done){
    r104FuelChoices('加油完成 · '+pump.delivered.toFixed(2)+' L · 支付 ¥'+pump.paid+' · 用时 '+pump.elapsed.toFixed(2)+' 秒');
  }
}
function fuelPanel() {
  if(trip.ended)return;
  if(!inBay(state,spotBy('gas'))&&!r106Hideout.refuelHere(state)){
    if(!trip.fuel)return flash('燃油已耗尽');
    const q=r104FuelPath(state);return flash('东山给油所 '+Math.ceil(q.distance)+' m · 请驶入黄色车位',3);
  }
  if(!r104CanRefuel(state))return flash('停稳挂 P 挡，再按 I 熄火');
  if(r104Pump)return;
  el('fuelTitle').textContent=r106Hideout.refuelHere(state)==='mall'?'商场 B1 · 休息区补给':'东山给油所';
  r104FuelChoices();
  const node=el('fuelBox');
  if(!node.open){
    // Deliberately NON-modal: the game, including police and ordinary
    // traffic, advances while this compact pump console is displayed.
    keys={};if(typeof releaseDriveKeys==='function')releaseDriveKeys();
    if(typeof resetPhoneInput==='function')resetPhoneInput();
    node.show();
  }
}
el('fuelChoices').onclick=e=>{
  const f=e.target.closest('[data-f]')?.dataset.f;
  if(!f)return;
  if(f==='cancel'){
    const a=r104CancelRefuel(false);
    return r104FuelChoices(a?'已结束加油 · '+a.delivered.toFixed(2)+' L · 实付 ¥'+a.paid:'已结束加油');
  }
  const a=refuel(state,f==='yen'?Number(el('yen').value):Number(f),f==='yen'?'yen':'litres');
  if(!a){el('fuelReceipt').textContent='请检查余额、金额或车辆停稳状态';return;}
  el('fuelCustomToggle').hidden=true;
  el('fuelChoices').innerHTML='<button type="button" data-f="cancel" class="prim r107-cancel">停止加油</button>';
  a.paintAt=-Infinity;r104PaintPump(a);
};
el('fuelBack').onclick = () => {
  const a=r104CancelRefuel();
  if(a&&a.delivered>0)flash('已加 '+a.delivered.toFixed(2)+' L · 支付 ¥'+a.paid,3);
};
el('fuelBox').addEventListener('cancel',e=>{e.preventDefault();r104CancelRefuel();});
el('fuelBox').addEventListener('close',()=>{if(r104Pump)r104CancelRefuel(false);});
addEventListener('keydown',e=>{
  if(el('fuelBox').open&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();r104CancelRefuel();}
},true);
function paintTravelDash(p) {
  if (trip.mode === 'demo') return;
  let q = dashScreen.getContext('2d'),
    f = trip.fuel / PRICES.tank;
  q.save();
  q.font = 'bold 26px sans-serif';
  q.textAlign = 'center';
  q.fillStyle = '#d5dcd6';
  q.fillText(trip.km.toFixed(2) + ' km', 512, 268);
  q.fillStyle = '#374a43';
  q.fillRect(414, 299, 196, 12);
  q.fillStyle = f < 0.2 ? '#feab6e' : '#91d6ba';
  q.fillRect(414, 299, 196 * f, 12);
  q.font = '22px sans-serif';
  q.fillText('E', 392, 305);
  q.fillText('F', 632, 305);
  if (p.hand || !p.engine) {
    q.fillStyle = '#ffba8a';
    q.fillText(!p.engine ? 'ENGINE OFF' : 'BRAKE', 512, 345);
  }
  q.restore();
  din.map.needsUpdate = true;
  if (-p.x < LOT - 6) {
    let n = navCanvas.getContext('2d');
    n.save();
    n.fillStyle = '#132f2f';
    n.fillRect(0, 262, 640, 58);
    const dep = trip.depositDeducted || 0;
    n.fillStyle = !unlimited() && trip.amount <= 0 && dep > 0 ? '#ff9f6e' : '#fff5da';
    n.font = 'bold 30px sans-serif';
    n.fillText(
      unlimited()
        ? '¥  ∞'
        : trip.amount > 0
          ? '¥ ' + trip.amount.toLocaleString()
          : dep > 0
            ? '保 −¥' + dep.toLocaleString()
            : '¥ 0',
      17,
      300,
    );
    n.fillText('油 ' + (trip.fuel<=0?0:max(1,Math.floor(f*100+1e-9))) + '%', 229, 300);
    n.fillText('游览 ' + activeVisitCount() + ' / ' + sights.length, 437, 300);
    n.restore();
    navSurface.map.needsUpdate = true;
  }
}
