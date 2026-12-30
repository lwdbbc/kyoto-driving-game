'use strict';
// 手机竖持时强制进入横版驾驶布局（CSS 旋转），用实时 visualViewport 满屏外扩锁死防露边，
// 加「退出横屏」防误触二次确认，并拦截单次边缘侧滑返回防止误退出到网站首页。
(function () {
  const root = document.documentElement;
  const enterBtn = document.getElementById('forceLandscape');
  const navEnterBtn = document.getElementById('portraitLandBtn');
  const exitBtn = document.getElementById('forceLandscapeExit');

  function isPortrait() {
    return innerHeight > innerWidth || matchMedia('(orientation: portrait)').matches;
  }
  function forced() {
    return root.classList.contains('force-landscape');
  }
  // Keep the CSS layout and the renderer on one immutable viewport for a
  // steering/pedal gesture. Safari toolbar animation may emit visualViewport
  // resize/scroll while a finger is down; it must not resize the game canvas.
  let heldViewport = null;
  const viewportTouches = new Set();
  const drivingFinger = t => t.target instanceof Element && !!t.target.closest('#rimPad,#footGas,#footBrake');
  const prevent = e => { if (e.cancelable) e.preventDefault(); };
  const nonPassive = {capture:true,passive:false};
  function inScrollableUI(t) {
    return t.target instanceof Element && !!t.target.closest('dialog[open],#quickKeys:not([hidden]),#getOutAlbum:not([hidden]),#impoundModal:not([hidden])');
  }
  function restoreOrigin() {
    if (window.scrollX || window.scrollY) window.scrollTo(0,0);
  }
  function holdViewport() {
    if (heldViewport) return;
    heldViewport = viewportMetrics();
    root.style.setProperty('--drive-vw', heldViewport.vw+'px');
    root.style.setProperty('--drive-vh', heldViewport.vh+'px');
    root.classList.add('drive-viewport-held');
    restoreOrigin();
  }
  function releaseViewport() {
    viewportTouches.clear();
    if (!heldViewport) return;
    const previous = heldViewport;
    heldViewport = null;
    root.classList.remove('drive-viewport-held');
    root.style.removeProperty('--drive-vw');
    root.style.removeProperty('--drive-vh');
    restoreOrigin();
    syncViewportVars();
    const next=viewportMetrics();
    if ((next.vw!==previous.vw || next.vh!==previous.vh) && typeof resize === 'function') resize();
  }
  // Neutralize native page panning even for a single finger and even if a
  // subsequent move is retargeted by WebKit. Scrollable menus remain usable.
  document.addEventListener('touchstart',e=>{
    for(const t of Array.from(e.changedTouches)) if(drivingFinger(t)) viewportTouches.add(t.identifier);
    if(viewportTouches.size){holdViewport();prevent(e);}
  },nonPassive);
  document.addEventListener('touchmove',e=>{
    if(viewportTouches.size || Array.from(e.touches).some(t=>!inScrollableUI(t))) {
      prevent(e);restoreOrigin();
    }
  },nonPassive);
  function endViewport(e){
    if (!viewportTouches.size) return;
    const live=new Set(Array.from(e.touches,t=>t.identifier));
    for(const id of viewportTouches) if(!live.has(id)) viewportTouches.delete(id);
    if(!viewportTouches.size)releaseViewport();
  }
  document.addEventListener('touchend',endViewport,nonPassive);
  document.addEventListener('touchcancel',endViewport,nonPassive);
  for (const name of ['gesturestart','gesturechange','gestureend']) document.addEventListener(name,e=>{
    if (heldViewport || !e.target.closest?.('dialog[open]')) prevent(e);
  },nonPassive);
  window.addEventListener('scroll',restoreOrigin,{passive:true});
  for (const name of ['blur','pagehide','orientationchange']) window.addEventListener(name,releaseViewport);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseViewport()});
  window.kyotoViewportHeld=()=>!!heldViewport;
  function viewportMetrics() {
    if(heldViewport)return heldViewport;
    const vv = window.visualViewport;
    const vw = Math.round(Math.max(innerWidth, vv ? vv.width : 0));
    const vh = Math.round(Math.max(innerHeight, vv ? vv.height : 0));
    return { vw, vh };
  }
  function syncViewportVars() {
    const { vw, vh } = viewportMetrics();
    // +6px 轻微外扩并回正滚动，彻底消除亚像素黑边/网站底边露出
    root.style.setProperty('--fl-w', vh + 6 + 'px');
    root.style.setProperty('--fl-h', vw + 6 + 'px');
    root.style.setProperty('--fl-left', vw + 3 + 'px');
    if (forced() && (window.scrollX || window.scrollY)) {
      try {
        window.scrollTo(0, 0);
      } catch {}
    }
  }
  function logicalSize() {
    const { vw, vh } = viewportMetrics();
    if (forced() && isPortrait()) return { w: vh, h: vw };
    return { w: vw, h: vh };
  }
  // 页面 rotate(90deg) 且原点为左上、body left=vw 时：屏幕 (x,y) -> 逻辑 (y, vw-x)
  function mapPointerEvent(e) {
    if (!(forced() && isPortrait())) return { x: e.clientX, y: e.clientY };
    const { vw } = viewportMetrics();
    return { x: e.clientY, y: vw - e.clientX };
  }
  window.mapPointerEvent = mapPointerEvent;
  window.kyotoLogicalSize = logicalSize;
  window.kyotoForceLandscape = forced;
  window.kyotoSyncViewport = syncViewportVars;

  let exitArmedUntil = 0;
  let exitResetTimer = 0;
  function resetExitConfirm() {
    exitArmedUntil = 0;
    if (exitResetTimer) {
      clearTimeout(exitResetTimer);
      exitResetTimer = 0;
    }
    if (exitBtn) {
      exitBtn.textContent = '退出横屏';
      exitBtn.classList.remove('armed');
    }
  }

  function syncExitVisibility() {
    if (exitBtn) {
      exitBtn.hidden = !forced();
      if (!forced()) resetExitConfirm();
    }
  }
  function tryNativeOrientationLock(on) {
    try {
      if (!on && screen.orientation?.unlock) screen.orientation.unlock();
    } catch {}
  }
  function apply(on) {
    const want = !!on;
    syncViewportVars();
    root.classList.toggle('force-landscape', want);
    try {
      if (want) sessionStorage.setItem('kyotoForceLandscape', '1');
      else sessionStorage.removeItem('kyotoForceLandscape');
    } catch {}
    tryNativeOrientationLock(want);
    syncExitVisibility();
    if (typeof audioStart === 'function') {
      try {
        audioStart();
      } catch {}
    }
    const doResize = () => {
      syncViewportVars();
      if (typeof resize === 'function') resize();
      dispatchEvent(new Event('resize'));
    };
    doResize();
    requestAnimationFrame(doResize);
    setTimeout(doResize, 120);
  }
  let lastTap = 0;
  function enter(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const now = performance.now();
    if (now - lastTap < 250) return;
    lastTap = now;
    apply(true);
  }
  function leave(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const now = performance.now();
    if (now - lastTap < 220) return;
    lastTap = now;
    // 防误触：单次轻碰只进入确认态，2.6 秒内再点一次才真正退出横屏
    if (now > exitArmedUntil) {
      exitArmedUntil = now + 2600;
      if (exitBtn) {
        exitBtn.textContent = '再点退出横屏';
        exitBtn.classList.add('armed');
      }
      if (exitResetTimer) clearTimeout(exitResetTimer);
      exitResetTimer = setTimeout(resetExitConfirm, 2650);
      if (typeof flash === 'function') flash('为防误触，请 2.5 秒内再点一次退出横屏', 2.0);
      return;
    }
    resetExitConfirm();
    apply(false);
  }

  for (const b of [enterBtn, navEnterBtn]) {
    if (!b) continue;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', enter);
    b.addEventListener('touchend', enter, { passive: false });
  }
  if (exitBtn) {
    exitBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    exitBtn.addEventListener('click', leave);
    exitBtn.addEventListener('touchend', leave, { passive: false });
  }

  // 全局防误触返回守卫：避免玩游戏时边缘侧滑直接退出回到网站首页
  let backGuardPushed = false;
  let lastBackAt = 0;
  function armBackGuard() {
    if (backGuardPushed) return;
    backGuardPushed = true;
    try {
      history.pushState({ kyotoGameGuard: 1 }, '', location.href);
    } catch {}
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach((ev) =>
    document.addEventListener(ev, armBackGuard, { capture: true, passive: true, once: true }),
  );
  window.addEventListener('popstate', () => {
    // 相册的主动「回到车上」只撤回相册自己的历史记录；不重压游戏守卫，
    // 也不误报边缘误触。真正的系统返回仍按原逻辑。
    if(window.kyotoAlbumBackPending)return;
    // 若正在浏览相册，由 getout.js 负责关闭相册，不重复拦截
    const album = document.getElementById('getOutAlbum');
    if (album && !album.hidden) return;
    // 若有弹窗打开，先关闭弹窗而非退回网站首页
    const openDlg = document.querySelector('dialog[open]');
    if (openDlg) {
      try {
        openDlg.close();
      } catch {}
      try {
        history.pushState({ kyotoGameGuard: 1 }, '', location.href);
      } catch {}
      return;
    }
    const now = performance.now();
    if (now - lastBackAt < 2200) {
      // 用户 2.2 秒内连续两次返回，放行离开游戏并停止音乐
      if (typeof stopAllAudioNow === 'function') stopAllAudioNow();
      return;
    }
    lastBackAt = now;
    try {
      history.pushState({ kyotoGameGuard: 1 }, '', location.href);
    } catch {}
    if (typeof flash === 'function') {
      flash('已拦截边缘误触返回（如需退回首页请连续返回两次）', 2.4);
    }
  });

  syncViewportVars();
  addEventListener('resize', syncViewportVars);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      syncViewportVars();
      if (forced() && !heldViewport && typeof resize === 'function') resize();
    });
    window.visualViewport.addEventListener('scroll', syncViewportVars);
  }

  try {
    if (sessionStorage.getItem('kyotoForceLandscape') === '1' && isPortrait()) apply(true);
  } catch {}

  addEventListener('orientationchange', () => {
    setTimeout(() => {
      syncViewportVars();
      // 仅在物理设备真正稳定转为横屏时解除模拟旋转，保持横屏体验不跳回竖屏
      if (!isPortrait() && forced() && innerWidth > innerHeight + 80) {
        root.classList.remove('force-landscape');
        syncExitVisibility();
        if (typeof resize === 'function') resize();
      }
    }, 300);
  });
})();
