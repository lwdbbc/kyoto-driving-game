'use strict';
// 停车点「下车」：全屏沉浸实景相册（顶栏与控制栏自动收起、保留低干扰常驻退出钮、拦截误返回防退出游戏）。
(function () {
  const configJobs=new Map();
  let getOutOpen = false;
  let pushedHistory = false;
  let spot = null,
    photos = [],
    current = -1,
    pausedSlide = false,
    slideTimer = 0,
    chromeTimer = 0,
    slideToken = 0;
  const preloaded = new Set(), getOutURLs=[];
  let loadedPhoto=false,panelWasPaused=false,panelSeq=0,openSeq=0;

  function photoUrl(src) {
    if (!src) return '';
    if(src.startsWith('blob:'))return src;
    return startupR20.url(src);
  }
  function preloadSrc(src) {
    const u = photoUrl(src);
    if (!u || preloaded.has(u)) return;
    preloaded.add(u);
    const im = new Image();
    // Keep successful and in-flight preloads deduplicated, but retry an
    // unsuccessful request on the next normal album/approach action.
    im.onerror=()=>preloaded.delete(u);
    im.src = u;
  }
  window.preloadSpotPhotos = function (id) {
    if (typeof localSet !== 'function') return;
    const list = localSet(id);
    if (list && list.length) {
      if(list[0]?.src)preloadSrc(list[0].src);
    }
  };

  document.body.insertAdjacentHTML(
    'beforeend',
    `<button type="button" id="getOut" hidden aria-label="下车，查看景点照片"><span>下车</span><small>欣赏京都实景</small></button>
<div id="getOutAlbum" class="getout getout-full" hidden aria-label="景点满屏照片">
  <div id="goViewer" class="go-viewer">
    <div class="go-stage">
      <img id="goImage" alt="" />
      <div id="goBusy" class="go-busy" hidden>正在呈现景点画面…</div>
    </div>
    <div class="go-topbar" id="goTopbar">
      <div id="goStamp" class="go-stamp"></div>
    </div>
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
      <div class="go-visit-actions" id="goVisitActions">
        <button type="button" id="goGuide">景点讲解</button>
        <button type="button" id="goCheckin" class="r17-check" disabled>📷 拍照打卡</button>
      </div>
  </div>
  <p id="goEmpty" class="go-empty" hidden></p>
  <button type="button" id="goBack" class="go-back" aria-label="退出看图，回到车上">✕ 回到车上</button>
  <section id="r17TourPanel" class="r17-tour-dialog" hidden aria-label="景点讲解或打卡纪念照">
    <div class="r17-tour-inner"><button type="button" class="r17-tour-close" id="r17PanelClose">关闭</button><div id="r17TourBody"></div></div>
  </section>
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
    if (autoHideMs > 0 && getOutOpen && photos.length && el('r17TourPanel').hidden) {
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

  function parkedSpot(p) {
    if (!p.go || trip.mode === 'demo' || p.finish || trip.ended || trip.flags?.r35Case&&!trip.flags.r35Case.done) return null;
    if (abs(p.v) >= 0.001) return null;
    const b = bayAt(p);
    if (!b) return null;
    if (b.id === 'gas' && !(typeof kyotoPhotos !== 'undefined' && kyotoPhotos.gas && kyotoPhotos.gas.length)) return null;
    if (!(p.stopTime >= 3 && p.hand && p.gear === 0)) return null;
    if(b.id!=='gas'&&!tourR17.legal(b,p,trip))return null;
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
  function accessibleSpot(p) {
    return getOutOpen || showingTour || paused || otherDialogOpen() ? null : parkedSpot(p);
  }
  function available(p) {
    const b=el('quickKeys').hidden ? accessibleSpot(p) : null;
    const guidedStop=assisted||r31Autopilot.guidedStop;
    return b&&(b.id==='gas'||!guidedStop||!tourR18.hasReturned(b)) ? b : null;
  }
  function fitButton() {
    if(btn.hidden)return;
    const vv=window.visualViewport;
    const frame=document.body.getBoundingClientRect();
    const right=(vv?.offsetLeft||0)+(vv?.width||innerWidth);
    const bottom=(vv?.offsetTop||0)+(vv?.height||innerHeight);
    const rotated=document.documentElement.classList.contains('force-landscape');
    btn.style.setProperty('--getout-right-clip',Math.max(0,rotated?frame.bottom-bottom:frame.right-right)+'px');
    btn.style.setProperty('--getout-bottom-clip',Math.max(0,rotated?(vv?.offsetLeft||0)-frame.left:frame.bottom-bottom)+'px');
  }
  function syncButton(p) {
    const b=available(p);
    const changed=btn.hidden===!!b;
    if(changed)btn.hidden=!b;
    if(b){
      if(changed)fitButton();
      const sub=btn.lastElementChild;
      const txt=b.name+(tourR17.has(b.id)?' · 已打卡':' · 实景相册');
      if(sub.textContent!==txt)sub.textContent=txt;
    }
    return b;
  }
  window.kyotoGetOut={available,syncButton};
  window.addEventListener('resize',fitButton);
  window.visualViewport?.addEventListener('resize',fitButton);
  window.visualViewport?.addEventListener('scroll',fitButton);

  function freshConfig(id){
    if(!configJobs.has(id)){
      const job=readConfig(id).then(ok=>{
        // The bundled catalog remains the fallback. A transient failure
        // must not poison this site for the rest of the trip.
        if(!ok&&configJobs.get(id)===job)configJobs.delete(id);
        return ok;
      });
      configJobs.set(id,job);
    }
    return configJobs.get(id);
  }
  async function readConfig(id) {
    try {
      const res = await fetch(startupR20.url('./photos/' + id + '/config.js'), { cache: 'force-cache' });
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
      const list = JSON.parse(m[1]);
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
    const stamp = el('goStamp');if (!stamp || !spot) return;
    const cnt = trip?.visited?.length || 0,total=sights.length,checked=tourR17.count();
    stamp.textContent='观光 '+cnt+'/'+total+' · 打卡 '+checked+'/'+total;
    const b=el('goCheckin');b.hidden=spot.id==='gas';
    const checkedHere=tourR17.has(spot.id);
    b.disabled=!tourR17.legal(spot)||!(checkedHere||loadedPhoto);
    b.textContent=checkedHere?'✓ 查看纪念照':'📷 拍照打卡';
    b.title=checkedHere?'原打卡已记录，查看不重复计费':loadedPhoto?'选择当前照片制作纪念照':'等待照片加载';
  }
  function markViewed(item){
    if(!spot||!trip?.photos)return;
    const id=spot.id;
    // A broken/undecoded photo never earns the original discovery record.
    if(id!=='gas'&&!tourR17.legal(spot))return;
    const seen=trip.photos[id]??=[];if(!seen.includes(item.file))seen.push(item.file);
    if(sights.some(b=>b.id===id)&&!trip.visited.includes(id)){trip.visited.push(id);trip.log.push({t:trip.time,what:'观光 · '+spot.name});saveTrip();}
    else if(id==='gas'&&!trip.log.some(row=>row.what==='加油赏图 · '+spot.name)){trip.log.push({t:trip.time,what:'加油赏图 · '+spot.name});saveTrip();}
  }
  function showPanel(){
    if(!getOutOpen)return false;
    const panel=el('r17TourPanel');if(panel.hidden)panelWasPaused=pausedSlide;
    pausedSlide=true;stopSlideshow();clearChromeTimer();syncPauseBtn();showChrome(0);
    panel.hidden=false;dlg.classList.add('r17-panel-open');return true;
  }
  function closePanel(resume=true){
    panelSeq++;tourR17.resetViewer();el('r17TourPanel').hidden=true;el('goBack').hidden=false;dlg.classList.remove('r17-panel-open');
    if(resume&&getOutOpen){pausedSlide=panelWasPaused;syncPauseBtn();if(photos.length&&!loadedPhoto)showPhoto(current<0?0:current);else if(!pausedSlide&&photos.length)scheduleNext(slideToken);showChrome(pausedSlide?0:3500);}
  }
  function showGuide(){
    if(!spot||!showPanel())return;panelSeq++;tourR17.resetViewer();
    el('r17TourBody').className='';el('r17TourBody').innerHTML=tourR17.html(spot);
  }
  async function checkIn(repair=false){
    if(!spot||!tourR17.legal(spot)||((repair||!tourR17.has(spot.id))&&(!loadedPhoto||!photos[current])))return;
    const b=spot,item=photos[current],img=el('goImage');
    if(!showPanel())return;const seq=++panelSeq;const host=el('r17TourBody');
    host.className='r17-card-body';host.textContent=repair?'正在重制纪念照，保留原打卡…':tourR17.has(b.id)?'正在读取已打卡纪念照…':'正在制作游戏内打卡纪念照…';
    const result=tourR17.has(b.id)&&!repair?await tourR17.read(b.id):await tourR17.capture(b,img,item,repair);
    if(!getOutOpen||spot!==b||seq!==panelSeq)return;
    tourR17.fillCard(host,result);updateStamp();
    if(result.missing&&loadedPhoto&&photos[current]){
      const make=document.createElement('button');make.type='button';make.id='r32RepairCard';make.className='r32-repair';make.textContent='用当前照片重制 · 不重复打卡';make.onclick=()=>checkIn(true);host.append(make);
    }
    if(!result.error){const actions=host.querySelector('.r17-card-actions');const back=document.createElement('button');back.type='button';back.textContent='回到车上';back.className='r18-return';back.onclick=()=>closeGetOut(false);if(actions){actions.append(back);el('goBack').hidden=true;}}
  }
  function showPhoto(i) {
    if (!photos.length||!el('r17TourPanel').hidden) return;
    loadedPhoto=false;updateStamp();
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
      loadedPhoto=img.naturalWidth>0;
      if(loadedPhoto)markViewed(item);updateStamp();scheduleNext(token);
    };

    const url = photoUrl(item.src);
    img.onload = finishLoad;
    img.onerror = () => {
      if (settled || token !== slideToken || !getOutOpen) return;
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
      (item.info ? '<span class="go-info">' + htmlText(item.info) + '</span>' : '') +
      (!item.blob&&item.info!=='实拍照片'&&['ninen','sannen'].includes(spot.id)&&/^r76-real-0[12]\.webp$/.test(item.file||'')
        ? ' <a class="go-info" style="color:#f4d697" href="./photos/credits-r76.html" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">摄影署名与许可</a>' : '');
    el('goPage').textContent =
      current + 1 + ' / ' + photos.length + (pausedSlide ? ' · 已暂停' : ' · 轻点中央显隐控制栏 · 右上角随时回到车上');
    el('goEmpty').hidden = true;
    el('goViewer').hidden = false;
    renderDots();

    updateStamp();
  }

  async function openGetOut(forcedSpot = null) {
    if(r106Hideout.active())return;
    // An explicit album close performs one same-page history pop. Do not
    // reopen while that asynchronous Safari pop is still in flight.
    if(window.kyotoAlbumBackPending)await new Promise(resolve=>{
      const done=()=>{clearTimeout(timer);removeEventListener('popstate',done);resolve();};
      const timer=setTimeout(done,1700);addEventListener('popstate',done,{once:true});
    });
    const b = forcedSpot?.id==='gas'&&state.go&&!trip.ended&&(!trip.flags?.r35Case||trip.flags.r35Case.done)&&inBay(state,forcedSpot)&&Math.abs(state.v)<.001&&state.gear===0 ? forcedSpot : forcedSpot ? accessibleSpot(state) : available(state);
    if (!b || getOutOpen || showingTour || (forcedSpot&&forcedSpot.id!==b.id)) return;
    if (typeof kyotoSyncViewport === 'function') kyotoSyncViewport();
    getOutOpen = true;
    const seq=++openSeq;
    showingTour=true;
    loadedPhoto=false;closePanel(false);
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
    updateHUD();
    updateStamp();
    soundMix(state,true,external);
    await albumsReady;
    const custom=b.id==='gas'?null:await storage('photos/'+b.id).catch(()=>null);
    if(!Array.isArray(custom))await freshConfig(b.id);
    if (seq!==openSeq || spot !== b || !getOutOpen) return;
    const list=['ninen','sannen'].includes(b.id)&&Array.isArray(custom)&&Array.isArray(albums[b.id])?albums[b.id]:Array.isArray(custom)?custom.map(item=>currentPhotoEntry(item,b.id)):localSet(b.id);
    if(b.id!=='gas')albums[b.id]=list;
    photos=list.map(item=>({...item,src:photoURL(item,getOutURLs)}));
    if (photos.length) {
      el('goEmpty').hidden = true;
      showPhoto(0);
      showChrome(5500);
    } else {
      el('goViewer').hidden = true;
      el('goEmpty').hidden = false;
      el('goEmpty').innerHTML='<span>这个停车点还没有照片。<br>可在我的京都相册添加原照。<br><button type="button" id="r17EmptyGuide" class="r17-empty-guide">先看景点讲解</button></span>';
      el('r17EmptyGuide').onclick=showGuide;
      if(tourR17.has(b.id)&&tourR17.legal(b)){const read=document.createElement('button');read.type='button';read.className='r17-empty-guide';read.textContent='✓ 查看已打卡纪念照';read.onclick=()=>checkIn();el('goEmpty').append(read);}
    }
    soundMix(state, true, external);
  }
  function closeGetOut(fromPopState = false) {
    if (!getOutOpen) return;
    stopSlideshow();
    clearChromeTimer();
    getOutOpen = false;
    openSeq++;
    showingTour=false;loadedPhoto=false;closePanel(false);
    el('goImage').removeAttribute('src');releaseURLs(getOutURLs);
    if(typeof saveTrip==='function')saveTrip();
    pausedSlide = false;
    document.body.classList.remove('album-open');
    document.documentElement.classList.remove('album-open');
    dlg.classList.remove('chrome-hidden');
    dlg.hidden = true;
    dlg.removeAttribute('open');
    tourR18.noteReturn(spot);
    updateHUD();
    spot = null;
    photos = [];
    current = -1;
    keys = {};
    prev = performance.now();
    soundMix(state, paused, external);
    if (!fromPopState && pushedHistory) {
      pushedHistory = false;
      try {
        if(history.state?.kyotoAlbum){
          // The game-wide back guard must not mistake the deliberate
          // 回到车上 button for an attempt to leave the game.
          const token=performance.now()+1;window.kyotoAlbumBackPending=token;
          setTimeout(()=>{if(window.kyotoAlbumBackPending===token)window.kyotoAlbumBackPending=0;},1600);
          history.back();
        }
      } catch {window.kyotoAlbumBackPending=0;}
    } else {
      pushedHistory = false;
    }
  }
  window.addEventListener('popstate', () => {
    if(window.kyotoAlbumBackPending){window.kyotoAlbumBackPending=0;return;}
    if (getOutOpen) closeGetOut(true);
  });

  function togglePauseSlide() {
    if (!getOutOpen || !photos.length || !el('r17TourPanel').hidden) return;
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
  el('goGuide').onclick=e=>{e.stopPropagation();showGuide();};
  el('goCheckin').onclick=e=>{e.stopPropagation();checkIn(false);};
  el('r17PanelClose').onclick=e=>{e.stopPropagation();closePanel();};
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
    if (e.target.closest('#goBack, #goControls, #goTopbar, #goVisitActions')) return;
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
      if(!e.target.closest('.r17-tour-inner'))e.preventDefault();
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
          if(!el('r17TourPanel').hidden)closePanel();else closeGetOut(false);
        }
        e.stopImmediatePropagation();
        return;
      }
      if (e.code === 'KeyO' && !e.repeat && available(state)) {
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
