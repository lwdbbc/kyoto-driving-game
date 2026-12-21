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
<p>N 沿途景点　V 辅助开关　K 更多按键<br>G 引导进出车位　P 驻车 / D 挡　B 手刹　I 点火 / 熄火<br>O 下车看实景　J 日志　H 加油 / 救援　T 山顶返程</p>`;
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
  modeChoice = e.target.value;
  syncDifficultyUI();
  if (!state.go) beginJourney(state, false, 0);
};
syncDifficultyUI();
function travelKey(e) {
  let k = e.code;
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
    activateHome(state);
    return true;
  }
  if (k === 'KeyH') {
    start();
    fuelPanel();
    return true;
  }
  if (['KeyP', 'KeyB', 'KeyI', 'KeyL', 'KeyG'].includes(k)) {
    start();
    if (auto) {
      auto = false;
      trip.mode = 'free';
    }
    if (k === 'KeyG') chooseStop(state);
    else if (k === 'KeyL') {
      let b = bayAt(state);
      if (b && state.stopTime >= 3 && state.hand && state.gear === 0) {
        if (typeof localSet === 'function' && localSet(b.id).length) {
          if (typeof openSpotPhotos === 'function') openSpotPhotos(b.id);
          else {
            const go = document.getElementById('getOut');
            if (go && !go.hidden) go.click();
            else flash('请点「下车」查看景点照片');
          }
        } else requestTour(b, true);
      } else flash('请先停入车位，挂 P 并拉手刹 3 秒');
    } else chooseGear(state, k);
    return true;
  }
  return false;
}
addSection(
  `<dialog class="book" id="fuelBox"><button id="fuelBack" class="close">返回</button><div class="cap">東 山　 /　 SERVICE</div><h1 id="fuelTitle"></h1><p id="tankInfo"></p><div id="fuelChoices" class="tools"></div><p id="fuelReceipt" role="status"></p></dialog>`,
);
function subDialog(node) {
  paused = true;
  keys = {};
  soundMix(state, true, external);
  node.onclose = () => {
    paused = el('panel').open || !!document.querySelector('dialog[open]:not(#tour)');
    prev = performance.now();
    soundMix(state, paused, external);
    if (typeof saveTrip === 'function') saveTrip();
  };
  node.showModal();
}
let fuelPhotoTimer = 0;
function clearFuelPhotoTimer() {
  if (fuelPhotoTimer) {
    clearTimeout(fuelPhotoTimer);
    fuelPhotoTimer = 0;
  }
}
function fuelPanel() {
  clearFuelPhotoTimer();
  let gas = inBay(state, spotBy('gas'));
  if (!gas && trip.fuel) return flash('请先驶入东山给油所的黄色车位');
  if (gas && (state.gear !== 0 || state.engine)) return flash('停稳按 P，再按 I 熄火');
  let txt = () =>
    (el('tankInfo').textContent =
      '油箱 ' +
      trip.fuel.toFixed(2) +
      ' / ' +
      PRICES.tank +
      ' L　·　' +
      (unlimited() ? '自由观光 · 费用全免' : '余额 ¥' + trip.amount + '　·　¥' + PRICES.litre + ' / L'));
  txt();
  el('fuelTitle').textContent = gas ? '东山给油所' : '道路救援';
  el('fuelReceipt').innerHTML = '';
  el('fuelChoices').innerHTML = gas
    ? `<button data-f="5">5 L</button><button data-f="10">10 L</button><button data-f="20">20 L</button><button data-f="9999">加满</button><input id="yen" type="number" min="1" step="1" placeholder="输入日元金额" style="width:152px"><button data-f="yen" class="prim">按金额加油</button><button data-f="photos">📷 看加油站照片</button>`
    : '<button class="prim" data-f="rescue">送油 ' +
      PRICES.rescueLitres +
      ' L · ¥' +
      PRICES.rescue +
      '</button>';
  el('fuelChoices').onclick = (e) => {
    let f = e.target.dataset.f;
    if (!f) return;
    clearFuelPhotoTimer();
    if (f === 'done') return el('fuelBox').close();
    if (f === 'again') return fuelPanel();
    if (f === 'photos') {
      el('fuelBox').close();
      if (typeof openSpotPhotos === 'function') openSpotPhotos('gas');
      return;
    }
    if (f === 'rescue') {
      if (roadsideRescue()) {
        el('fuelBox').close();
        flash('送油完成 · 挂 P 后按 I 启动');
      }
      return;
    }
    let receipt = refuel(
      state,
      f === 'yen' ? Number(el('yen').value) : Number(f),
      f === 'yen' ? 'yen' : 'litres',
    );
    if (receipt) {
      // 成交后主动选择继续才接受下一笔；等待期间先展示明确提示，再自动进入加油站艺术画廊。
      el('fuelChoices').innerHTML =
        '<button data-f="photos" class="prim">立即欣赏 →</button><button data-f="done">跳过，直接回驾驶</button><button data-f="again">继续加油</button>';
      if (trip.fuel >= PRICES.tank - 1e-6 || trip.ended)
        el('fuelChoices').children[2].hidden = true;
    }
    txt();
    el('fuelReceipt').innerHTML = receipt
      ? '<div class="fuel-art-notice"><strong>⛽ 温馨提示：加油期间送艺术人体作品欣赏。</strong><span>已加 ' +
        receipt.qty.toFixed(2) +
        ' L · 支付 ¥' +
        receipt.yen +
        ' · 3 秒后自动进入画廊（随时可点右上角「✕ 回到车上」或下方「跳过」）</span></div>'
      : '请检查金额、余额及油箱剩余容量';
    if (typeof saveTrip === 'function') saveTrip();
    if (receipt && !trip.ended && typeof openSpotPhotos === 'function') {
      flash('⛽ 温馨提示：加油期间送艺术人体作品欣赏。', 3.2);
      fuelPhotoTimer = setTimeout(() => {
        fuelPhotoTimer = 0;
        if (!el('fuelBox').open) return;
        el('fuelBox').close();
        flash('已加 ' + receipt.qty.toFixed(2) + ' L · 看完按 I 点火，P 切前进挡', 3.4);
        openSpotPhotos('gas');
      }, 2800);
    }
  };
  if (!el('fuelBox').open) subDialog(el('fuelBox'));
}
el('fuelBack').onclick = () => {
  clearFuelPhotoTimer();
  el('fuelBox').close();
};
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
    n.fillText('油 ' + Math.ceil(f * 100) + '%', 229, 300);
    n.fillText('游览 ' + trip.visited.length + ' / ' + sights.length, 437, 300);
    n.restore();
    navSurface.map.needsUpdate = true;
  }
}
