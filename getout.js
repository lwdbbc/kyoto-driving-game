'use strict';
// 停车点「下车」：全屏沉浸实景相册（顶栏与控制栏自动收起、保留低干扰常驻退出钮、拦截误返回防退出游戏）。
(function () {
  const PHOTO_VER = '20261216s';
  let getOutOpen = false;
  let pushedHistory = false;
  let spot = null,
    photos = [],
    current = -1,
    pausedSlide = false,
    slideTimer = 0,
    chromeTimer = 0,
    slideToken = 0;
  const preloaded = new Set();

  function photoUrl(src) {
    if (!src) return '';
    return src + (src.includes('?') ? '&' : '?') + 'v=' + PHOTO_VER;
  }
  function preloadSrc(src) {
    const u = photoUrl(src);
    if (!u || preloaded.has(u)) return;
    preloaded.add(u);
    const im = new Image();
    im.src = u;
  }
  window.preloadSpotPhotos = function (id) {
    if (typeof localSet !== 'function') return;
    const list = localSet(id);
    if (list && list.length) {
      list.forEach((item) => preloadSrc(item.src));
    }
  };

  document.body.insertAdjacentHTML(
    'beforeend',
    `<button type="button" id="getOut" hidden aria-label="下车，查看景点照片"><span>下车</span><small>欣赏京都实景</small></button>
<div id="getOutAlbum" class="getout getout-full" hidden aria-label="景点满屏照片">
  <div id="goViewer" class="go-viewer">
    <div class="go-stage">
      <img id="goImage" alt="" />
      <div id="goBusy" class="go-busy" hidden>正在呈现京都实景…</div>
    </div>
    <div class="go-topbar" id="goTopbar">
      <div id="goStamp" class="go-stamp"></div>
    </div>
    <button type="button" id="goBack" class="go-back" aria-label="退出看图，回到车上">✕ 回到车上</button>
    <div class="go-overlay" id="goOverlay">
      <div class="go-meta-pill">
        <p id="goSpot" class="go-spot"></p>
        <p id="goCaption" class="go-caption"></p>
      </div>
      <div class="go-controls" id="goControls">
        <button type="button" id="goPrev" aria-label="上一张">‹ 上一张</button>
        <div id="goDots" class="go-dots" aria-label="照片进度"></div>
        <button type="button" id="goPause" aria-label="暂停或继续自动播放">暂停</button>
        <button type="button" id="goNext" aria-label="下一张">下一张 ›</button>
      </div>
      <p id="goPage" class="go-page"></p>
    </div>
  </div>
  <p id="goEmpty" class="go-empty" hidden></p>
</div>`,
  );
  const btn = el('getOut'),
    dlg = el('getOutAlbum');

  function clearChromeTimer() {
    if (chromeTimer) {
      clearTimeout(chromeTimer);
      chromeTimer = 0;
    }
  }
  function showChrome(autoHideMs = 2600) {
    clearChromeTimer();
    dlg.classList.remove('chrome-hidden');
    if (autoHideMs > 0 && getOutOpen && photos.length) {
      chromeTimer = setTimeout(() => {
        if (getOutOpen && !pausedSlide) dlg.classList.add('chrome-hidden');
      }, autoHideMs);
    }
  }
  function toggleChrome() {
    if (dlg.classList.contains('chrome-hidden')) showChrome(3500);
    else {
      clearChromeTimer();
      dlg.classList.add('chrome-hidden');
    }
  }

  function parkedSpot() {
    const p = state;
    if (!p.go || trip.mode === 'demo' || p.finish || trip.ended) return null;
    if (abs(p.v) >= 0.001) return null;
    const b = bayAt(p);
    if (!b) return null;
    if (b.id === 'gas' && !(typeof kyotoPhotos !== 'undefined' && kyotoPhotos.gas && kyotoPhotos.gas.length)) return null;
    if (!(p.stopTime >= 3 && p.hand && p.gear === 0)) return null;
    if (b.id === 'peak' && !p.reverseOK) return null;
    return b;
  }
  function otherDialogOpen() {
    return !!document.querySelector('dialog[open]:not(#getOutAlbum):not(#tour)');
  }
  function dismissTourIfNeeded() {
    if (typeof showingTour !== 'undefined' && showingTour && typeof leaveTour === 'function') {
      try {
        leaveTour();
      } catch {}
    } else if (el('tour')?.open) {
      try {
        el('tour').close();
      } catch {}
      showingTour = false;
    }
  }
  function updateButton() {
    const b = parkedSpot();
    const show = !getOutOpen && !paused && !otherDialogOpen() && el('quickKeys').hidden && !!b;
    if (btn.hidden === !!show) btn.hidden = !show;
    if (show && b) {
      const seen = trip.visited.includes(b.id);
      const sub = btn.querySelector('small');
      const txt = seen ? b.name + ' · 重温实景' : b.name + ' · 实景相册';
      if (sub && sub.textContent !== txt) sub.textContent = txt;
    }
    requestAnimationFrame(updateButton);
  }
  requestAnimationFrame(updateButton);

  async function freshConfig(id) {
    try {
      const res = await fetch('./photos/' + id + '/config.js?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return false;
      const text = await res.text();
      const m = text.match(
        new RegExp(
          'kyotoPhotos\\s*\\.\\s*' +
            id +
            '\\s*=\\s*(\\[\\s*\\{[\\s\\S]*?\\}\\s*(?:,\\s*\\{[\\s\\S]*?\\}\\s*)*,?\\s*\\]|\\[\\s*\\])\\s*;',
        ),
      );
      if (!m) return false;
      const list = new Function('return (' + m[1] + ')')();
      if (Array.isArray(list)) {
        kyotoPhotos[id] = list;
        return true;
      }
    } catch {}
    return false;
  }

  function stopSlideshow() {
    slideToken++;
    if (slideTimer) {
      clearTimeout(slideTimer);
      slideTimer = 0;
    }
  }
  function syncPauseBtn() {
    const pb = el('goPause');
    if (pb) pb.textContent = pausedSlide ? '▶ 继续' : '⏸ 暂停';
  }
  function scheduleNext(token) {
    if (!getOutOpen || !photos.length || pausedSlide) return;
    if (token !== slideToken) return;
    const wait = Math.max(3000, (photos[current]?.seconds || 4) * 1000);
    slideTimer = setTimeout(() => {
      if (token !== slideToken || !getOutOpen || pausedSlide) return;
      showPhoto(current + 1);
    }, wait);
  }
  function renderDots() {
    const wrap = el('goDots');
    if (!wrap) return;
    wrap.innerHTML = photos
      .map(
        (_, idx) =>
          '<button type="button" class="go-dot' +
          (idx === current ? ' active' : '') +
          '" data-idx="' +
          idx +
          '" aria-label="第 ' +
          (idx + 1) +
          ' 张"></button>',
      )
      .join('');
  }
  function updateStamp() {
    const stamp = el('goStamp');
    if (!stamp || !spot) return;
    const cnt = trip?.visited?.length || 0;
    const total = typeof sights !== 'undefined' ? sights.length : 8;
    stamp.textContent =
      cnt >= total
        ? '✓ 京都 8 景已集齐 · ' + spot.name
        : '京都实景 · ' + cnt + ' / ' + total + ' 景';
  }
  function showPhoto(i) {
    if (!photos.length) return;
    stopSlideshow();
    const token = slideToken;
    current = (i + photos.length) % photos.length;
    const item = photos[current];
    const nextItem = photos[(current + 1) % photos.length];
    if (nextItem) preloadSrc(nextItem.src);

    const img = el('goImage');
    const busy = el('goBusy');
    let settled = false;
    const finishLoad = () => {
      if (settled || token !== slideToken || !getOutOpen) return;
      settled = true;
      if (busy) busy.hidden = true;
      img.classList.remove('loading');
      scheduleNext(token);
    };

    const url = photoUrl(item.src);
    img.onload = finishLoad;
    img.onerror = () => {
      if (settled || token !== slideToken || !getOutOpen) return;
      if (img.src.includes('?v=')) {
        img.src = item.src;
        return;
      }
      settled = true;
      if (busy) busy.hidden = true;
      img.classList.remove('loading');
      el('goCaption').textContent = '照片读取稍慢，已自动跳至下一张：' + item.file;
      scheduleNext(token);
    };
    if (busy) busy.hidden = false;
    img.classList.add('loading');
    img.alt = item.title || spot.name;
    img.src = url;
    if (img.complete && img.naturalWidth > 0) finishLoad();
    setTimeout(() => {
      if (!settled && token === slideToken && getOutOpen) {
        if (busy) busy.hidden = true;
        img.classList.remove('loading');
      }
    }, 1400);

    el('goCaption').innerHTML =
      '<strong>' +
      htmlText(item.title || spot.name) +
      '</strong>' +
      (item.info ? '<span class="go-info">' + htmlText(item.info) + '</span>' : '');
    el('goPage').textContent =
      current + 1 + ' / ' + photos.length + (pausedSlide ? ' · 已暂停' : ' · 轻点中央显隐控制栏 · 右上角随时回到车上');
    el('goEmpty').hidden = true;
    el('goViewer').hidden = false;
    renderDots();

    if (spot && trip?.photos) {
      const id = spot.id;
      const seen = (trip.photos[id] ??= []);
      if (!seen.includes(item.file)) seen.push(item.file);
      if (id !== 'gas' && !trip.visited.includes(id)) {
        trip.visited.push(id);
        trip.log.push({ t: trip.time, what: '观光 · ' + spot.name });
        if (typeof saveTrip === 'function') saveTrip();
      } else if (id === 'gas' && !trip.log.some((row) => row.what === '加油赏图 · ' + spot.name)) {
        trip.log.push({ t: trip.time, what: '加油赏图 · ' + spot.name });
        if (typeof saveTrip === 'function') saveTrip();
      }
    }
    updateStamp();
  }

  async function openGetOut(forcedSpot = null) {
    const b = forcedSpot && forcedSpot.id ? forcedSpot : parkedSpot();
    if (!b || getOutOpen) return;
    dismissTourIfNeeded();
    if (typeof kyotoSyncViewport === 'function') kyotoSyncViewport();
    getOutOpen = true;
    pausedSlide = false;
    syncPauseBtn();
    spot = b;
    keys = {};
    if (typeof clearPhone === 'function') clearPhone();
    if (typeof releaseDriveKeys === 'function') releaseDriveKeys();
    btn.hidden = true;
    document.body.classList.add('album-open');
    document.documentElement.classList.add('album-open');
    dlg.classList.remove('chrome-hidden');
    // 压入一条历史记录，手机侧滑返回/系统返回键只退出相册，不会退出游戏网页
    try {
      history.pushState({ kyotoAlbum: true }, '', location.href);
      pushedHistory = true;
    } catch {}
    el('goSpot').textContent = b.name + '　·　' + b.kind;
    el('goEmpty').hidden = false;
    el('goEmpty').textContent = '正在读取景点照片…';
    el('goViewer').hidden = true;
    dlg.hidden = false;
    dlg.setAttribute('open', '');
    updateStamp();
    await freshConfig(b.id);
    if (spot !== b || !getOutOpen) return;
    photos = localSet(b.id);
    if (photos.length) {
      photos.forEach((p) => preloadSrc(p.src));
      el('goEmpty').hidden = true;
      showPhoto(0);
      showChrome(2200);
    } else {
      el('goViewer').hidden = true;
      el('goEmpty').hidden = false;
      el('goEmpty').innerHTML =
        '这个停车点还没有照片。<br />请在网站的 <code>photos/' +
        htmlText(b.id) +
        '/</code> 添加照片。';
    }
    soundMix(state, true, external);
  }
  function closeGetOut(fromPopState = false) {
    if (!getOutOpen) return;
    stopSlideshow();
    clearChromeTimer();
    getOutOpen = false;
    pausedSlide = false;
    document.body.classList.remove('album-open');
    document.documentElement.classList.remove('album-open');
    dlg.classList.remove('chrome-hidden');
    dlg.hidden = true;
    dlg.removeAttribute('open');
    spot = null;
    photos = [];
    current = -1;
    keys = {};
    prev = performance.now();
    soundMix(state, paused, external);
    if (!fromPopState && pushedHistory) {
      pushedHistory = false;
      try {
        if (history.state?.kyotoAlbum) history.back();
      } catch {}
    } else {
      pushedHistory = false;
    }
  }
  window.addEventListener('popstate', () => {
    if (getOutOpen) closeGetOut(true);
  });

  function togglePauseSlide() {
    if (!getOutOpen || !photos.length) return;
    pausedSlide = !pausedSlide;
    syncPauseBtn();
    el('goPage').textContent =
      current + 1 + ' / ' + photos.length + (pausedSlide ? ' · 已暂停' : ' · 轻点中央显隐控制栏 · 右上角随时回到车上');
    if (pausedSlide) {
      stopSlideshow();
      showChrome(0);
    } else {
      scheduleNext(slideToken);
      showChrome(2200);
    }
  }

  btn.addEventListener('click', () => openGetOut());
  window.openSpotPhotos = function (id) {
    const b = typeof spotBy === 'function' ? spotBy(id) : null;
    if (b) openGetOut(b);
  };
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  el('goBack').addEventListener('pointerdown', (e) => e.stopPropagation());
  el('goBack').onclick = (e) => {
    e.stopPropagation();
    closeGetOut(false);
  };
  el('goPrev').onclick = (e) => {
    e.stopPropagation();
    showPhoto(current - 1);
    showChrome(2600);
  };
  el('goNext').onclick = (e) => {
    e.stopPropagation();
    showPhoto(current + 1);
    showChrome(2600);
  };
  el('goPause').onclick = (e) => {
    e.stopPropagation();
    togglePauseSlide();
  };
  el('goDots').addEventListener('click', (e) => {
    const dot = e.target.closest('[data-idx]');
    if (!dot) return;
    e.stopPropagation();
    showPhoto(Number(dot.dataset.idx));
    showChrome(2600);
  });

  // 避开最外侧 8% 浏览器手势边区；10%~30% 上一张、70%~90% 下一张、中间 30%~70% 显隐操作栏
  el('goViewer').addEventListener('click', (e) => {
    if (e.target.closest('#goBack, #goControls, #goTopbar')) return;
    if (!photos.length) return;
    const isRotatedPortrait =
      matchMedia('(orientation: portrait)').matches &&
      !document.documentElement.classList.contains('force-landscape');
    let ratio;
    if (isRotatedPortrait) {
      ratio = e.clientY / Math.max(1, innerHeight);
    } else {
      const sz = typeof kyotoLogicalSize === 'function' ? kyotoLogicalSize() : { w: innerWidth, h: innerHeight };
      const pt = typeof mapPointerEvent === 'function' ? mapPointerEvent(e) : { x: e.clientX, y: e.clientY };
      ratio = pt.x / Math.max(1, sz.w);
    }
    if (ratio < 0.08 || ratio > 0.92) {
      showChrome(3000);
      return;
    }
    if (ratio < 0.30) {
      showPhoto(current - 1);
    } else if (ratio > 0.70) {
      showPhoto(current + 1);
    } else {
      toggleChrome();
    }
  });
  // 拦截相册内的边缘滑动，避免触发浏览器返回或露白
  dlg.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
    },
    { passive: false },
  );
  el('goViewer').addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && getOutOpen && photos.length) showChrome(2600);
  });

  addEventListener(
    'keydown',
    (e) => {
      if (getOutOpen) {
        if (e.code === 'ArrowLeft') showPhoto(current - 1);
        if (e.code === 'ArrowRight') showPhoto(current + 1);
        if (e.code === 'Space') {
          e.preventDefault();
          togglePauseSlide();
        }
        if (e.code === 'Escape') {
          e.preventDefault();
          closeGetOut(false);
        }
        e.stopImmediatePropagation();
        return;
      }
      if (e.code === 'KeyO' && !e.repeat && !btn.hidden) {
        e.preventDefault();
        openGetOut();
      }
    },
    true,
  );

  const _step = step;
  step = function (dt) {
    if (getOutOpen) return;
    return _step(dt);
  };
})();
