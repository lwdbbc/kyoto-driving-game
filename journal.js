'use strict';
const modeNames = { standard: '标准旅行', challenge: '挑战旅行', free: '自由观光', demo: '示范驾驶' };
let favs = [],
  saveAvailable = null;
addSection(`<dialog id="journal" class="book"><button class="close" id="jClose">返回</button>
<div class="cap" id="jName">京都旅行日志</div><h1 id="jTitle">旅行日志</h1>
<div class="tools tabs"><button data-tab="overview">旅程</button><button data-tab="route">行驶路线</button><button data-tab="photos">景点与收藏</button><button data-tab="money">账本</button><button data-tab="traffic">交通记录</button></div>
<div id="logContent"></div><p id="jNote" role="status"></p>
<div class="tools foot"><button id="savePNG" class="prim">保存成绩单 PNG</button><button id="endTrip">结束旅行</button><button id="restartTrip">重新出发</button></div></dialog>
<div id="arrived" hidden><span id="arriveText"></span><button id="showReport">旅行成绩单</button><button id="restartHill">重新出发</button></div>`);
el('menuExtra').insertAdjacentHTML(
  'beforeend',
  '<div class="tools" id="restoreLine"><button hidden id="restoreSave" class="prim">继续上次行程</button><span id="saveStatus"></span></div>',
);
function saveSnapshot() {
  return structuredClone({
    version: 2,
    when: Date.now(),
    state,
    ai,
    trip,
    view: { external, yaw, pitch, high, assisted, muted },
  });
}
async function saveTrip(force = false) {
  if (!state?.go || trip.mode === 'demo' || (recording && force !== true)) return;
  let data = saveSnapshot();
  try {
    await storage('journey', data);
    showResume(data);
    return data;
  } catch (err) {
    el('saveStatus').textContent = '未能保存，请检查站点存储空间';
  }
}
function showResume(data) {
  if (data?.version !== 2) return;
  saveAvailable = data;
  el('restoreSave').hidden = false;
  el('restoreSave').textContent = data.trip.ended ? '上次成绩单' : '继续上次行程';
  el('saveStatus').textContent =
    modeNames[data.trip.mode] + ' · ' + namedPlace(data.state) + ' · ' + stampTime(data.trip.time);
}
// Historical saved text only: preserve all amounts, timestamps, IDs and event codes.
function r36LegacyCopy(v){
 if(typeof v!=='string')return v;
 const pairs=[['游戏模拟 · 严重交通违规处置','行程中止'],['严重交通违规 · 模拟扣车拘留','严重交通违规 · 行程中止'],['逃逸被截停 · 罚款及行政拘留决定','行程中止'],['逃逸被截停 · 罚款及行政拘留','行程中止'],['违停未驶离 · 车辆已被京都府警察依法扣留','行程中止'],['逃逸被截停扣车及拘留','未配合检查 · 行程中止'],['逃逸截停扣车处置费','检查后停驶费用'],['违停扣车处置费','禁停停驶费用'],['违停扣车','禁停 · 行程中止'],['模拟罚款','交通扣款'],['罚款','交通扣款'],['扣车','停驶'],['行政拘留','行程中止'],['拘留','行程中止'],['模拟','游戏']];
 for(const [a,b] of pairs)v=v.split(a).join(b);
 return v;
}
function r36LegacyJournal(t){
 if(!t)return;
 if(t.ended)t.ended=r36LegacyCopy(t.ended);
 for(const key of ['infractions','ledger','log'])for(const event of t[key]||[])if(event.what)event.what=r36LegacyCopy(event.what);
}
function loadTrip(data) {
  if (!data || data.version !== 2) return;
  let item = structuredClone(data);
  if (paused && el('panel').open) toggleMenu(false);
  reset();
  state = item.state;
  ai = item.ai;
  trip = item.trip;
  r36LegacyJournal(trip);
  // R22 checkpoints moved, but all existing IDs, album/check-in and costs
  // survive. Only a legacy save physically inside a retired pad is moved
  // onto the contiguous old road; no migration of normal road positions.
  if(!trip.r26Version){
    const retired={temple:640,fushimi:710,kinkaku:790,arashiyama:870};
    const old=Object.keys(retired).find(id=>abs(-state.x-retired[id])<20&&state.s<lineS(-state.x)-3.7);
    if(old&&!roadFits(state)){
      const d=-state.x;Object.assign(state,{s:lineS(d),a:bearing(d),v:0,gas:0,brake:0,steer:0,gear:1,hand:false,entry:'',parked:'',stopTime:0,leaving:false,parkAssist:false,home:false,returning:false,safeRoad:[]});
      trip.active=null;trip.latch=null;
    }
    if(loopR26.ids.includes(state.entry)){state.entry='';state.leaving=false;}
    trip.r26Version=1;
  }
  if(!trip.r27Version){
    // Preserve all previous visits, check-ins, user photo records and costs.
    // Retired R26 geometry is not a legal location; only recover a vehicle
    // saved on that removed branch, without resetting its trip.
    if(state.r26Active||state.home||!roadFits(state)||(trip.leg===1&&state.x>-700&&state.s>100)){
      const summit=trip.leg===1&&state.x<-815;
      const d=summit?850:150;
      Object.assign(state,{x:-d,s:summit?hillS(d)+.7:lineS(d),a:bearing(d)+(summit?PI:0),v:0,gas:0,brake:0,steer:0,gear:1,hand:false,entry:'',parked:'',stopTime:0,leaving:false,parkAssist:false,home:false,returning:false,safeRoad:[],turn:true,r26Active:false,r26Complete:false});
      if(!summit)trip.leg=0;
      trip.active=null;trip.latch=null;
    }
    state.r26Active=false;state.r26Complete=false;state.r27Return=false;
    trip.r27Version=1;
  }
  if(!trip.r27bVersion){
    // R27's previous return corridor was at s390. Preserve data and
    // move only obsolete road/parking positions to the new closest safe
    // LEFT travel lane. Existing old-route positions stay unchanged.
    if(state.r26Active||(!roadFits(state)&&state.s>264)){
      const oldId=state.parked||state.entry;
      const dest=oldId==='ninen'?spotBy('ninen'):oldId==='sannen'?spotBy('sannen'):null;
      const q=dest?loopR26.project(dest.x,loopR26.siteS(dest.id)):loopR26.project(state.x,state.s);
      const pt=loopR26.point(q.m);
      if(dest&&inBay({...state,x:dest.x,s:dest.s,a:dest.angle},dest)){
       Object.assign(state,{x:dest.x,s:dest.s,a:dest.angle,v:0,entry:'',leaving:false,parkAssist:false,home:false,r26Active:true,r27Return:true,safeRoad:[]});
      }else{
       Object.assign(state,{x:pt.x,s:pt.s,a:pt.a,v:0,gear:1,hand:false,entry:'',parked:'',stopTime:0,leaving:false,parkAssist:false,home:false,r26Active:true,r27Return:true,safeRoad:[]});
       trip.active=null;trip.latch=null;
      }
    }else if(state.home){state.home=false;state.hi=0;}
    trip.r27bVersion=1;
  }
  if(!trip.r27cVersion){
    // Never reset the itinerary or album. Only rescue genuinely stranded
    // old-save positions on the previously obstructed branch.
    const q=loopR26.project(state.x,state.s,true);
    if(q&&q.off<12&&state.s>242&&!roadFits(state)){
      const f=loopR26.frame(state),pt=f.trace.points[Math.max(0,Math.min(f.index,f.trace.points.length-1))];
      const test={x:pt.x,s:pt.s,a:f.heading};
      if(roadFits(test)){Object.assign(state,{...test,v:0,gas:0,brake:0,steer:0,returning:false,contact:false,blockTime:0,stuckReady:false,home:false,entry:'',parkAssist:false,safeRoad:[]});trip.active=null;trip.latch=null;}
    }
    trip.r27cVersion=1;
  }
  modeChoice = trip.mode;
  el('mode').value = modeChoice;
  if (typeof syncDifficultyUI === 'function') syncDifficultyUI();
  ({ yaw, pitch, external, assisted, high, muted } = item.view);
  if (typeof setAssist === 'function') setAssist(assisted, true);
  else el('assist').checked = assisted;
  el('start').style.opacity = 0;
  el('start').inert = true;
  el('help').disabled = el('demo').disabled = true;
  if (el('difficultyBtn')) el('difficultyBtn').disabled = true;
  frames = 0;
  keys = {};
  paused = false;
  resize();
  syncModels(0);
  setTraffic(state.time, state.clock);
  prev = performance.now();
  if (!recording) audioStart();
  render();
  if (trip.ended) openReport();
  else flash('行程已恢复 · ' + namedPlace(state));
}
function restoreSaved() {
  loadTrip(saveAvailable);
}
function reasons(t) {
  let out = [];
  if (activeVisitCount(t)) out.push('初见京都');
  if (activeVisitCount(t) >= 4) out.push('街巷漫游');
  if(t.r27Laps)out.push('完成京都环线 '+t.r27Laps+' 圈');
  if(t.r29?.last&&!t.r29.last.full)out.push('已返回A · 同路或自由往返');
  if(activeVisitCount(t)===sights.length)out.push('十景集齐');
  if (t.leg > 0) out.push('山顶倒车');
  if (t.leg === 2) out.push('往返鸭川');
  if (t.km >= 1 && !t.infractions.length) out.push('驾驶评分');
  return out.join('　·　') || '沿途正确停车并欣赏照片，即可解锁景点';
}
function routeSketch(c) {
  let ctx = c.getContext('2d'),
    w = c.width,
    h = c.height;
  const map = (x, s) => [w - 49 + ((x - 12) * (w - 115)) / 960, h - 38 - (s * (h - 78)) / 550];
  ctx.fillStyle = '#e0e8dc';
  ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = 24;
  ctx.strokeStyle = '#93c4cc';
  ctx.beginPath();
  ctx.moveTo(0, map(0, 88)[1]);
  ctx.lineTo(w, map(0, 88)[1]);
  ctx.stroke();
  ctx.strokeStyle = '#a6b4a5';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(...map(-2, 0));
  ctx.lineTo(...map(-2, 230));
  for (let d = 5; d < 938; d++) ctx.lineTo(...map(-d, lineS(d)));
  ctx.stroke();
  ctx.strokeStyle='#3988a7';ctx.lineWidth=4;ctx.beginPath();for(const p of loopR26.points)ctx.lineTo(...map(p.x,p.s));ctx.stroke();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#1d695e';
  ctx.beginPath();
  for (let [x, s] of trip.track) ctx.lineTo(...map(x, s));
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 19px sans-serif';
  for (let [i, b] of places.entries()) {
    let [x, y] = map(b.x, b.s);
    ctx.fillStyle = trip.visited.includes(b.id) ? '#b9492f' : '#32483e';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, 7);
    ctx.fill();
    ctx.fillText(
      ({river:'鸭川',mall:'四条',gion:'祇园',coin:'格子町',gas:'给油所',garden:'庭院',street:'竹径',hachiman:'八幡',ninen:'二年坂',sannen:'三年坂',peak:'清水寺'})[b.id],
      x,
      y + (i % 2 ? 27 : -16),
    );
  }
  ctx.fillStyle = '#ce6c32';
  ctx.beginPath();
  ctx.arc(...map(state.x, state.s), 9, 0, 7);
  ctx.fill();
}
function reportCard() {
  let stats = grades(trip),
    c = canvas(1440, 1160),
    q = c.getContext('2d');
  const print = (t, x, y, size, color = '#153d35', face = 'sans-serif') => {
    q.font = '600 ' + size + 'px ' + face;
    q.fillStyle = color;
    q.fillText(t, x, y);
  };
  q.fillStyle = '#f8f5ea';
  q.fillRect(0, 0, 1440, 1160);
  q.fillStyle = '#113c37';
  q.fillRect(0, 0, 1440, 220);
  print('京 都 兜 风    /    鸭 川 到 东 山', 68, 72, 28, '#e5cb96');
  print(trip.ended || '京都旅行成绩单', 66, 165, 56, '#fff7e2', 'serif');
  print(
    modeNames[trip.mode] + '     ' + stampTime(trip.time) + '     ' + trip.km.toFixed(2) + ' km',
    840,
    157,
    30,
    '#fdf5d9',
  );
  for (let [i, [key, val]] of [
    ['驾驶评分', stats.civil + ' 分'],
    ['观光进度', stats.progress + '%'],
    ['累计消费', '¥ ' + stats.spent],
    ['资金余额', unlimited() ? '不限' : '¥ ' + trip.amount],
  ].entries()) {
    print(key, 68 + i * 330, 303, 25, '#677a6b');
    print(val, 65 + i * 330, 372, 47);
  }
  let map = canvas(1310, 375);
  routeSketch(map);
  q.drawImage(map, 65, 429);
  print(
    '解锁地点   ' +
      stats.count +
      ' / ' +
      sights.length +
      '     ·     交通记录   ' +
      trip.infractions.length +
      ' 次     ·     每千日元游览 ' +
      (stats.efficiency ?? '—') +
      ' 处',
    68,
    884,
    30,
  );
  print('里程章     ' + reasons(trip), 68, 953, 27, '#91512c');
  print('实际停车     ' + trip.stops.map((id) => spotBy(id).name).join(' / '), 68, 1021, 22);
  print(
    new Date().toLocaleDateString('zh-CN') + '     ·     游戏旅费（日元）     /     示意路线',
    68,
    1103,
    22,
    '#617c70',
  );
  return c;
}
function journalTab(tab = 'overview') {
  let stats = grades(trip),
    root = el('logContent');
  for (let btn of document.querySelectorAll('[data-tab]'))
    btn.classList.toggle('prim', btn.dataset.tab === tab);
  el('jNote').textContent = '';
  function gridRows(headers, rows) {
    return (
      '<table><thead><tr>' +
      headers.map((t) => '<th>' + t + '</th>').join('') +
      '</tr></thead><tbody>' +
      rows
        .map((row) => '<tr>' + row.map((x) => '<td>' + htmlText(x) + '</td>').join('') + '</tr>')
        .join('') +
      '</tbody></table>' +
      (rows.length ? '' : '<p>暂无记录</p>')
    );
  }
  if (tab === 'overview') {
    const fields = [
      ['驾驶评分', stats.civil + ' 分'],
      ['已解锁 · ' + stats.progress + '%', stats.count + ' / ' + sights.length],
      ['累计消费', '¥ ' + stats.spent.toLocaleString()],
      ['旅行余额', unlimited() ? '不限' : '¥ ' + trip.amount.toLocaleString()],
    ];
    root.innerHTML =
      '<div class="figures">' +
      fields
        .map(([name, value]) => '<div><small>' + name + '</small><strong>' + value + '</strong></div>')
        .join('') +
      '</div><div class="journal-line">' +
      trip.km.toFixed(2) +
      ' km　 ·　交通记录 ' +
      trip.infractions.length +
      ' 次　 ·　余油 ' +
      trip.fuel.toFixed(2) +
      ' L' +
      (stats.efficiency == null ? '' : '　 ·　每千日元游览 ' + stats.efficiency + ' 处') +
      '</div><div class="stamps">' +
      htmlText(reasons(trip)) +
      '</div>';
    el('jNote').textContent =
      trip.mode === 'challenge'
        ? trip.leg === 2
          ? '已返回指定车位'
          : '挑战目标 · 山顶倒车后按 T 引导返程，回到鸭川黄色车位驻车'
        : '资金效率按每千日元解锁的景点数计算，照片与行驶路线仅保存在本地';
  } else if (tab === 'route') {
    let map = canvas(1210, 320);
    routeSketch(map);
    root.replaceChildren(map);
    root.insertAdjacentHTML(
      'beforeend',
      gridRows(
        ['行程时间', '地点', '累计里程'],
        trip.route.map((x) => [stampTime(x.at), x.name, x.km.toFixed(2) + ' km']),
      ),
    );
  } else if (tab === 'money') {
    root.innerHTML = gridRows(
      ['行程时间', '项目', '位置', '实付', '余额'],
      trip.ledger.map((x) => [stampTime(x.at), x.what, x.where, '¥' + x.amount, '¥' + x.left]),
    );
    el('jNote').textContent = unlimited()
      ? '当前模式不扣费'
      : '总计 ¥' +
        stats.spent +
        '　·　剩余 ¥' +
        trip.amount +
        '　·　剩余油量 ' +
        trip.fuel.toFixed(3) +
        ' L';
  } else if (tab === 'traffic') {
    root.innerHTML = gridRows(
      ['行程时间', '事项', '地点', '实付'],
      trip.infractions.map((x) => [stampTime(x.at), x.what, x.where, '¥' + x.amount]),
    );
    el('jNote').textContent = '驾驶评分 ' + stats.civil + ' 分 · 交通记录';
  } else {
    root.innerHTML = '<div class="r17-journal-progress"><b>停车打卡纪念册 '+tourR17.count()+'/'+sights.length+'</b><small> · 赏景和拍照打卡分别记录</small></div>'+albumSights
      .map((b) => {
        const hist=r35Enforcement.album(),historical=hist.visited.includes(b.id),pastCard=!!hist.checkins[b.id];
        let seen = trip.visited.includes(b.id),
          count = albums[b.id]?.length || 0;
        return (
          '<div class="placeRow"><div><b>' +
          b.name +
          '</b><p>' +
          b.kind +
          ' · ¥' +
          b.rate +
          ' / 次　' +
          (seen
            ? '已解锁 · 看过 ' + (trip.photos[b.id]?.length || 0) + ' 张'
            : historical ? '历史已赏景 · 看过 '+(hist.photos[b.id]?.length||0)+' 张'
            : trip.stops.includes(b.id)
              ? '已停车'
              : '未到访') +
          '</p></div><div class="tools"><button data-fav="' +
          b.id +
          '">' +
          (favs.includes(b.id) ? '已收藏' : '收藏') +
          '</button><button data-look="' +
          b.id +
          '" ' +
          (count && (seen || historical || trip.mode === 'free') ? '' : 'disabled') +
          '>' +
          (count ? '回顾 ' + count + ' 张' : '待添加') +
          '</button>'+(tourR17.has(b.id)?'<button data-r17-card="'+b.id+'" class="prim">✓ 纪念照</button>':pastCard?'<button data-r17-card="'+b.id+'">历史纪念照</button>':'')+'</div></div>'
        );
      })
      .join('');
  }
  root.scrollTop = 0;
}
function openReport() {
  if (el('journal').open) return;
  el('jName').textContent = '京 都   /   ' + modeNames[trip.mode] + '　' + stampTime(trip.time);
  el('jTitle').textContent = trip.ended || '旅行日志';
  el('endTrip').hidden = !!trip.ended || !state.go || trip.mode === 'demo';
  el('restartTrip').hidden = !trip.ended;
  journalTab();
  subDialog(el('journal'));
}
function scheduleReport() {
  saveTrip();
  soundMix(state, true, external);
  const openWhenReady = () => {
    if (!trip.ended) return;
    if (showingTour) {
      setTimeout(openWhenReady, 200);
      return;
    }
    if (el('fuelBox').open) el('fuelBox').close();
    setTimeout(() => {
      if (trip.ended) openReport();
    }, 80);
  };
  setTimeout(openWhenReady, 130);
}
function newDrive() {
  const priorAlbum=r35Enforcement.archiveRestart(trip);
  if (el('journal').open) el('journal').close();
  if (el('panel').open) toggleMenu(false);
  modeChoice = el('mode').value;
  paused = false;
  reset();
  trip.r35Album=priorAlbum;
  el('arrived').hidden = true;
  prev = performance.now();
  render();
}
el('journal').onclick = async (e) => {
  let { fav, look, tab, r17Card } = e.target.dataset;
  if(r17Card){await tourR17.journalCard(r17Card);return;}
  if (fav) {
    favs = favs.includes(fav) ? favs.filter((id) => id !== fav) : favs.concat(fav);
    journalTab('photos');
    await storage('favorites', favs).catch(() => (el('jNote').textContent = '收藏未保存'));
  }
  if (look) requestTour(spotBy(look), false);
  if (tab) journalTab(tab);
};
el('jClose').onclick = () => el('journal').close();
el('savePNG').onclick = () => reportCard().toBlob((b) => downloadFile(b, 'Kyoto-' + Date.now() + '.png'));
el('endTrip').onclick = () => {
  if (confirm('结束当前旅行并生成成绩单？')) {
    el('journal').close();
    result('本次旅行已结束');
  }
};
el('journalBtn').onclick = el('showReport').onclick = openReport;
el('restoreSave').onclick = restoreSaved;
el('restartTrip').onclick = el('restartHill').onclick = newDrive;
function arrivalBar(p) {
  let box = el('arrived');
  box.hidden = !(
    (trip.ended && !trip.flags?.impounded) ||
    (p.stopTime >= 3 && (trip.latch === 'peak' || (trip.leg === 2 && trip.latch === 'river')))
  );
  if (!box.hidden)
    el('arriveText').textContent =
      trip.ended || (trip.leg === 1 ? '清水寺 · 已倒车入位' : '已回到鸭川') + '　' + stampTime(trip.time);
}
function journalInit() {
  r35Enforcement.hydrateAlbum();
  storage('journey')
    .then(showResume)
    .catch(() => (el('saveStatus').textContent = '本地存储不可用'));
  storage('favorites')
    .then((list) => (favs = list || []))
    .catch(() => {});
  if (!recording) {
    setInterval(() => {
      if (!paused && !showingTour && !trip.ended && state.go) saveTrip();
    }, 2200);
    addEventListener('pagehide', () => saveTrip());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) saveTrip();
    });
  }
}
// 触控适配入口，保留键盘事件的同一套驾驶限制和音频激活时机。
window.KyotoControls = {
  press(code, down = true) {
    if (
      ![
        'KeyN',
        'KeyK',
        'KeyW',
        'KeyS',
        'KeyA',
        'KeyD',
        'KeyP',
        'KeyB',
        'KeyI',
        'KeyG',
        'KeyT',
        'KeyH',
        'KeyR',
        'KeyC',
        'KeyM',
        'KeyL',
        'KeyJ',
        'KeyF',
        'Escape',
        'KeyQ',
        'KeyE',
      ].includes(code)
    )
      return;
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, cancelable: true }));
  },
  wakeAudio() {
    audioStart();
  },
};
