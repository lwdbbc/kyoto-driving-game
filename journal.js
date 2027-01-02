'use strict';
const modeNames = { standard: '标准旅行', challenge: '挑战旅行', master:'拟真大师', free: '自由观光', demo: '示范驾驶' };
let favs = [],
  saveAvailable = null;
addSection(`<dialog id="journal" class="book"><button class="close" id="jClose">返回</button>
<div class="cap" id="jName">京都旅行日志</div><h1 id="jTitle">旅行日志</h1>
<div class="tools tabs"><button data-tab="overview">旅程</button><button data-tab="route">行驶路线</button><button data-tab="photos">景点与收藏</button><button data-tab="money">账本</button><button data-tab="traffic">交通记录</button></div>
<div id="logContent"></div><p id="jNote" role="status"></p>
<div class="tools foot"><button id="savePNG" class="prim">保存成绩单 PNG</button><button id="endTrip">结束本局</button><button id="returnMenuTrip" hidden>返回菜单</button><button id="restartTrip">再来一局</button></div></dialog>
<div id="arrived" hidden><span id="arriveText"></span><button id="showReport">旅行成绩单</button><button id="restartHill">重新出发</button></div>
<dialog id="r104EndConfirm" class="book" aria-labelledby="r104EndTitle">
<div class="cap">京都兜风 · 本局结算</div>
<h1 id="r104EndTitle">结束本局？</h1>
<p id="r104EndCopy"></p>
<div class="tools foot"><button type="button" id="r104EndCancel">继续驾驶</button><button type="button" id="r104EndAccept" class="prim">确认结束</button></div>
</dialog>`);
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
  const owner=trip;
  let data = saveSnapshot();
  try {
    await storage('journey', data);
    if(trip===owner)showResume(data);
    return data;
  } catch (err) {
    el('saveStatus').textContent = '未能保存，请检查站点存储空间';
  }
}
function showResume(data) {
  if (data?.version !== 2 || data.trip?.ended) {
    saveAvailable=null;el('restoreSave').hidden=true;el('saveStatus').textContent='';
    return;
  }
  saveAvailable = data;
  el('restoreSave').hidden = false;
  el('restoreSave').textContent = '继续上次行程';
  el('saveStatus').textContent =
    modeNames[data.trip.mode] + ' · ' + namedPlace(data.state) + ' · ' + stampTime(data.trip.time)+(r49Memory.recovery?' · 上次行程可能被中断，继续最近保存':'');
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
  if (!data || data.version !== 2 || data.trip?.ended) return;
  if (r35Enforcement.activeFlight()) return r104RequestEnd();
  let item = structuredClone(data);
  if (paused && el('panel').open) toggleMenu(false);
  reset();
  state = item.state;
  ai = item.ai;
  trip = item.trip;
  // R105: older saves keep their remaining fuel, capped only at the new 50 L tank.
  trip.fuel = Math.min(PRICES.tank, trip.fuel);
  r36LegacyJournal(trip);
  if(!trip.ended)r35Enforcement.validateResponse(state);
  // R85: same physical parking IDs with new display labels only.
  if(!trip.r85SiteNames){
    const label=v=>typeof v==='string'?v.replace(/^二年坂(?=\s|$)/,'二年坂·三年坂').replace(/^三年坂(?=\s|$)/,'高台寺'):v;
    for(const key of ['ledger','infractions','log'])for(const e of trip[key]||[]){
      if(e.where)e.where=label(e.where);
      if(typeof e.what==='string')e.what=e.what.replace(/^观光 · 二年坂$/,'观光 · 二年坂·三年坂').replace(/^观光 · 三年坂$/,'观光 · 高台寺');
    }
    if(trip.flags?.r38Pursuit?.r83CaughtAt)trip.flags.r38Pursuit.r83CaughtAt=label(trip.flags.r38Pursuit.r83CaughtAt);
    trip.r85SiteNames=true;
  }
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
  if(r35Enforcement.activeFlight())return r104RequestEnd();
  if(trip.ended)return r104ReturnMenu();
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
  if (t.km >= 1 && !t.infractions.length) out.push('安稳驾驶');
  if(r38ReportStats(t).cleanBonus)out.push('无驾驶扣分环线奖励 +10 分');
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
      ({river:'鸭川',mall:'四条',gion:'祇园',coin:'花见小路',gas:'给油所',garden:'庭院',street:'竹径',hachiman:'八幡',ninen:'二年坂·三年坂',sannen:'高台寺',peak:'清水寺'})[b.id],
      x,
      y + (i % 2 ? 27 : -16),
    );
  }
  ctx.fillStyle = '#ce6c32';
  ctx.beginPath();
  ctx.arc(...map(state.x, state.s), 9, 0, 7);
  ctx.fill();
}
function r38Yen(n){return '¥'+r38Number(n).toLocaleString('zh-CN');}
// R58: a player sees a journey outcome, driving score and virtual
// expenses. Pursuit state machine/rank/pressure/round counters remain
// available in saved telemetry for tests, never in the visible report.
function r58GameLabel(x){return String(x||'游戏记录').replace(/^实际(?=车辆事故|行人事故|自行车事故)/,'游戏内').replace(/实际事故/g,'游戏事故');}
function r58Outcome(t,v=r53Verdict(t)){
 if(t?.ended)return r104OutcomeLabel(t);
 if(t?.flags?.r35Case?.r65Outcome==='escaped')return '追逐挑战 · 成功脱离';
 if(v.free&&!v.dispositions)return '自由观光 · 旅程记录';
 if(v.dispositions)return t?.flags?.r35Case?.r65Outcome==='inspection'?'检查完成 · 本局结束':t?.flags?.r35Case?.stage==='detained'?'拦截完成 · 本局结束':'本局行程结束，可重新出发';
 if(t?.ended)return '本次行程结束';
 return '旅程记录';
}
// The journey ledger is chronological: an event's own recorded position,
// behavior and already-settled amounts, never the car's place at the ending.
function r73EventPlace(row){
 const recorded=typeof row?.where==='string'?row.where.trim():'';
 const x=row?.x,s=row?.s;
 if(Number.isFinite(x)&&Number.isFinite(s)){
  if(Math.abs(x)<20&&s>=222&&s<=250&&!recorded.includes('停车')){
   if(!recorded||['东岸街口','东岸商店街','返回起点十字路口','A · 东岸十字路口'].includes(recorded))return 'A 十字路口 · 东岸';
  }
  if(Math.abs(x+700)<20&&s>=250&&s<=291){
   if(!recorded||/^(B|东山林道|东山石阶|田园连络道)/.test(recorded))return 'B 十字路口';
  }
 }
 return recorded||'地点未记录';
}
function r73EventBehavior(row,r){
 if(row.code==='hit'){
  if(row.actualImpact&&row.cause==='vehicle'){
   if(row.r70Decision&&!row.r70Decision.includes('待定'))return row.r70Decision;
   if(row.r70Decision)return '车辆碰撞（游戏责任待定）';
   const assessed=row.r70Contact&&r70GameResponsibility(row.r70Contact);
   if(assessed&&assessed.includes('追尾'))return assessed.replace('责任','');
   if(assessed&&assessed.includes('倒车'))return '本车倒车碰撞';
   return '车辆碰撞';
  }
  if(row.r92HardContact)return '冲撞道路设施';
  if(row.cause==='fixture')return '车辆剐蹭路边设施';
  if(row.cause==='road')return '车辆碰擦道路边缘';
  return r58GameLabel(row.what||r.label);
 }
 if(row.code==='pedestrianHit')return '撞行人 · 重大行人事故';
 if(row.code==='cyclistHit'&&row.actualImpact)return '碰撞自行车';
 if(row.code==='hitAndRun'&&r.category==='plot')return '肇事逃逸（事故后持续驶离）';
 if(row.code==='red')return '闯红灯';
 if(row.code==='wrong')return '逆向行驶';
 if(row.code==='fast')return '超速';
 if(row.code==='impound')return r58GameLabel(row.what||r.label);
 if(r.category==='challenge')return '历史游戏费用 · '+r58GameLabel(row.what||r.label);
 return r58GameLabel(row.what||r.label);
}
function r73EventPenalty(r,free){
 const pieces=[];
 if(r.cash)pieces.push('余额扣除 '+r38Yen(r.cash));
 if(r.deposit)pieces.push('保证金扣除 '+r38Yen(r.deposit));
 if(!pieces.length)pieces.push(free&&r.nominal?'观光免扣（应计 '+r38Yen(r.nominal)+'）':'无额外扣款');
 pieces.push(r.points?'扣 '+r.points+' 分':'不扣分');
 return pieces.join(' · ');
}
function r73EventRows(t){
 const free=t?.mode==='free'||t?.mode==='demo';
 return (Array.isArray(t?.infractions)?t.infractions:[]).map((row,i)=>{
  const r=r38TrafficRow(row,t);
  return {row,r,i,at:Number.isFinite(row.at)?stampTime(row.at):'—',
   place:r73EventPlace(row),behavior:r73EventBehavior(row,r),penalty:r73EventPenalty(r,free)};
 }).filter(({r})=>r.category!=='challenge'||r.cash+r.deposit>0)
 .sort((a,b)=>(Number(a.row.at)||0)-(Number(b.row.at)||0)||a.i-b.i);
}
function r73EventList(t){
 const rows=r73EventRows(t);
 return '<div class="r59-lines r73-events"><b>违章行为统计 · 逐条记录</b>'+
  '<small class="r73-events-sub">违章、事故与车辆费用按发生顺序列出 · '+rows.length+' 条</small>'+
  (rows.length?'<ol class="r73-event-list">'+rows.map((e,i)=>
   '<li class="r73-event"><div class="r73-event-main"><b>'+String(i+1)+'. '+htmlText(e.behavior)+'</b>'+
   '<span class="r73-event-place">'+htmlText(e.place)+' <small>· '+htmlText(e.at)+'</small></span></div>'+
   '<div class="r73-event-result"><small>'+htmlText(R54_CATEGORIES[e.r.category])+'</small><span>'+htmlText(e.penalty)+'</span></div></li>').join('')+'</ol>':
   '<p class="r73-events-empty">无交通事件或车辆处置记录</p>')+'</div>';
}
// R74: cosmetic journey verdict. Evaluate only recorded in-game conduct;
// repairs, service charges, and unconfirmed chase telemetry do not create
// extra offenses or change the financial ledger.
const R74_VERDICTS=[
 {name:'模范司机',sub:'京都金方向盘',ink:'#236449',pale:'#eef8d8',accent:'#f0c76b',rim:'#59875c',
  words:'宣判：授予京都金方向盘奖！交警今天只负责点赞，连罚单打印机都提前下班了。'},
 {name:'惜刹车学徒',sub:'青铜回炉章',ink:'#746633',pale:'#fff3d6',accent:'#e4ae5f',rim:'#b88f47',
  words:'宣判：罚你给方向盘泡一壶茶，冷静三秒再出发。下一圈还有机会夺金！'},
 {name:'路口迷糊王',sub:'信号灯复习章',ink:'#7e541e',pale:'#fff0cd',accent:'#f7c35a',rim:'#c39843',
  words:'宣判：本局荣获路口复习资格。建议给导航和刹车介绍一下，它俩还没认识够！'},
 {name:'京都马路小霸王',sub:'橙色冷静章',ink:'#92402e',pale:'#ffe7d2',accent:'#e99b54',rim:'#cf764f',
  words:'宣判：取消本局马路霸主竞选资格。方向盘请回去读说明书，刹车踏板申请加班补贴。'},
 {name:'京都交警加班王',sub:'赤色停课章',ink:'#992f46',pale:'#ffe1e3',accent:'#e76873',rim:'#ce5e68',
  words:'宣判：本局交警复印机已启动加班模式。暂停荣誉评比，下一圈请让刹车先发表意见。'},
 {name:'京都交通终审大王',sub:'紫金回炉章',ink:'#66365f',pale:'#f9e4f7',accent:'#c18bb9',rim:'#975e9a',
  words:'宣判：本局方向盘被请去开紧急会议，绿灯都替它捏把汗。下次重新开考，争取别让交警再加班！'}
];
// A small set of illustrated medal paths, used in both the SVG displayed
// in the modal and the synchronous PNG renderer. No network-loaded assets.
const R74_BADGE_ICONS=[
 // Trophy with a star, laurel and tiny handles
 [['M46 25H82V47Q82 62 65 65Q48 62 46 47Z','#fff1b1','#503f23',2],['M46 31H36V40Q36 51 48 51M82 31H92V40Q92 51 80 51M65 65V77M49 81H81V76H49Z','none','#503f23',3],['M64 33L67 40L75 41L69 46L71 54L64 50L57 54L59 46L53 41L61 40Z','#bb7933']],
 // Cup, saucer, little curls
 [['M40 42H79V59Q77 71 60 71Q43 71 40 59ZM79 45H85Q96 45 91 57Q89 61 80 61Z','#fff1b1','#624d31',2.5],['M31 75Q64 84 97 75M53 33Q46 27 54 21M64 33Q56 27 65 20M76 33Q68 27 76 24','none','#624d31',3]],
 // Three-light signal
 [['M53 23H75Q81 23 81 30V72Q81 79 75 79H53Q47 79 47 72V30Q47 23 53 23Z','#273b3f','#423128',2],['M59 34A5 5 0 1 0 69 34A5 5 0 0 0 59 34Z','#ff8f75'],['M59 50A5 5 0 1 0 69 50A5 5 0 0 0 59 50Z','#ffd873'],['M59 66A5 5 0 1 0 69 66A5 5 0 0 0 59 66Z','#80d3a3'],['M66 79V85M55 85H77','none','#423128',3]],
 // Steering wheel and exclamation
 [['M64 24A29 29 0 1 0 64 82A29 29 0 1 0 64 24ZM64 32A21 21 0 1 1 64 74A21 21 0 1 1 64 32Z','#513c34'],['M43 49H85L72 62V76H56V62Z','#513c34'],['M64 41V54M64 62V63','none','#ffe8cd',4]],
 // Police beacon on base; motion lines
 [['M47 65H81L78 40Q77 29 64 29Q51 29 50 40Z','#b63249','#6b3441',2],['M64 36Q73 37 73 54L72 61H64Z','#ffd1c7'],['M40 65H88V75H40Z','#50363c'],['M30 39L38 44M90 44L98 39M64 16V25M40 25L45 31M88 25L83 31','none','#81293e',3]],
 // Open folder, stamp and emphatic lines
 [['M39 38H54L61 45H88V75H39Z','#f0be74','#563855',2],['M34 47H94L86 78H34Z','#ffe1a0','#563855',2],['M44 55H58M44 62H73M44 69H66','none','#986b54',2],['M70 24L86 29L77 49L61 44Z','#6e3b6d','#563855',2],['M58 41L82 49L80 55L56 47Z','#8a4a85','#563855',2],['M92 18L98 11M95 27L104 26','none','#6e3b6d',3]]
];
function r74VerdictData(t){
 const records=Array.isArray(t?.infractions)?t.infractions:[],events=[];
 for(const row of records){
  const x=r38TrafficRow(row,t);
  if(x.category==='driving'||(x.category==='plot'&&(row.r65Traffic||row.actualImpact||row.plotEvidence)))events.push({row,x});
 }
 const count=events.length,types=new Set(events.map(e=>e.row.code)).size,
  major=events.filter(e=>e.x.risk).length,
  points=events.reduce((n,e)=>n+e.x.points,0),
  pedestrian=events.filter(e=>e.row.code==='pedestrianHit'&&e.row.actualImpact).length,
  departed=events.filter(e=>e.row.code==='hitAndRun'&&e.row.plotEvidence).length,
  repairs=records.filter(row=>r38TrafficRow(row,t).category==='expense').length,
  weight=points+count*2+types*3+major*14;
 let rank=0;
 if(count){
  rank=weight<=20?1:weight<=50?2:weight<=100?3:weight<=155?4:5;
  if(major)rank=Math.max(3,rank);
  if(pedestrian||departed)rank=Math.max(4,rank);
  if(major>=3||pedestrian+departed>=2)rank=5;
 }
 const v=R74_VERDICTS[rank];
 return {...v,rank,count,types,major,points,words:count===0&&repairs?
  '宣判：无交通违章扣分，维修账单另册登记！金方向盘请收好，下回让车漆也拿满分。':v.words};
}
function r74BadgePaths(v){
 return [
  ['M40 73L29 110L48 101L57 117L64 89L71 117L80 101L99 110L88 73Z',v.rim,v.ink,1.6],
  ['M64 4A52 52 0 1 0 64 108A52 52 0 1 0 64 4Z',v.ink,'#fff3d7',1.1],
  ['M64 9A47 47 0 1 0 64 103A47 47 0 1 0 64 9Z',v.accent,v.rim,1.1],
  ['M64 15A41 41 0 1 0 64 97A41 41 0 1 0 64 15Z',v.pale,v.ink,1],
  ['M24 41L28 45L24 49L20 45ZM104 41L108 45L104 49L100 45ZM35 84L39 88L35 92L31 88ZM93 84L97 88L93 92L89 88Z',v.rim],
  ...R74_BADGE_ICONS[v.rank],
  ['M43 95Q64 103 85 95L83 109Q64 116 45 109Z',v.rim,v.ink,1],
 ];
}
function r74BadgeSVG(v){
 const paths=r74BadgePaths(v).map(([d,fill,stroke,width])=>'<path d="'+d+'" fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"':'')+'/>').join('');
 return '<svg class="r74-emblem" viewBox="0 0 128 120" role="img" aria-label="'+htmlText(v.sub)+'" xmlns="http://www.w3.org/2000/svg">'+paths+'<text x="64" y="107" text-anchor="middle" font-size="10" font-weight="900" fill="#fff7e6">'+['S','A','B','C','D','E'][v.rank]+'</text></svg>';
}
function r74BadgeDraw(q,v,x,y,size){
 q.save();q.translate(x,y);q.scale(size/128,size/128);
 q.lineCap='round';q.lineJoin='round';
 for(const [d,fill,stroke,width] of r74BadgePaths(v)){
  const p=new Path2D(d);
  if(fill!=='none'){q.fillStyle=fill;q.fill(p);}
  if(stroke){q.strokeStyle=stroke;q.lineWidth=width;q.stroke(p);}
 }
 q.fillStyle='#fff7e6';q.font='900 10px sans-serif';q.textAlign='center';q.fillText(['S','A','B','C','D','E'][v.rank],64,107);q.restore();
}
function r74VerdictCard(t){
 const v=r74VerdictData(t);
 return '<section class="r74-combined-verdict" data-rank="'+v.rank+'" style="--r74-ink:'+v.ink+';--r74-pale:'+v.pale+';--r74-accent:'+v.accent+'">'+
 '<div class="r74-verdict-badge">'+r74BadgeSVG(v)+'<span>'+htmlText(v.sub)+'</span></div>'+
 '<div class="r74-verdict-body"><small>本局综合判决 · 游戏趣味评级</small>'+
 '<h3>'+htmlText(v.name)+'</h3><p>'+htmlText(v.words)+'</p>'+
 '<div class="r74-verdict-kpis"><span>违章 <b>'+v.count+'</b> 次</span><span>种类 <b>'+v.types+'</b> 项</span><span>严重 <b>'+v.major+'</b> 次</span><span>扣分 <b>'+v.points+'</b></span></div></div></section>';
}
function r104EndingKind(t=trip){
 if(t?.r104Ending)return t.r104Ending;
 if(t?.flags?.impounded||t?.flags?.r35Case?.stage==='detained')return 'police';
 if(/燃油|油尽|抛锚/.test(t?.ended||''))return 'fuel';
 if(/违章|违停|违规|检查|停车|停驶|行程中止/.test(t?.ended||''))return 'police';
 return 'voluntary';
}
function r104OutcomeLabel(t=trip){
 const kind=r104EndingKind(t);
 if(kind==='police')return t.flags?.r35Case?.stage==='detained'&&t.flags?.r35Case?.r65Outcome!=='inspection'?'被警车抓获 · 本局结束':'交通检查 · 本局结束';
 return kind==='fuel'?'油尽抛锚 · 本局结束':'主动结束 · 本局结算';
}
function r104EndingFields(t){
 const verdict=r74VerdictData(t),ledger=t.ledger||[];
 const sum=f=>ledger.filter(f).reduce((n,l)=>n+r38Number(l.amount)+r38Number(l.deposit),0);
 // Keep distinct actual costs: the old itemized ledger still shows all
 // repairs, dispositions and expenses, not mislabeled as traffic fines.
 const fine=(t.infractions||[]).map(row=>({row,r:r38TrafficRow(row,t)})).filter(({row,r})=>(r.category==='driving'||r.category==='plot')&&!R54_IMPACT_CODES.includes(row.code)).reduce((n,{r})=>n+r.cash+r.deposit,0);
 const parking=sum(l=>l.what==='停车费'||String(l.token||'').startsWith('parking/'));
 const fuel=sum(l=>/^(加油|送油救援)/.test(String(l.what||'')));
 const current=sights.filter(b=>t.visited?.includes(b.id)).length,checkins=sights.filter(b=>t.r17Checkins?.[b.id]).length;
 return [['行驶时间',stampTime(t.time||0)],['里程',(t.km||0).toFixed(2)+' km'],['十景进度',current+'/'+sights.length+' · 打卡 '+checkins+'/'+sights.length],['违章次数',verdict.count+' 次'],
  ['交通罚款',r38Yen(fine)],['停车费',r38Yen(parking)],['燃油支出',r38Yen(fuel)],['剩余油量',(t.mode==='free'||t.mode==='demo')?'不限':Math.max(0,t.fuel||0).toFixed(2)+' L']];
}
function r104EndingMetrics(t){
 return '<div class="r104-ending-metrics" aria-label="统一结算指标">'+r104EndingFields(t).map(([k,v])=>'<div><small>'+htmlText(k)+'</small><strong>'+htmlText(v)+'</strong></div>').join('')+'</div>';
}
function r53VerdictPanel(t){
 const v=r53Verdict(t),r=r38ReportStats(t),actual=v.actionCash+v.dispositionCash;
 const balance=v.free?'免扣（应计 '+r38Yen(v.actionDue+v.dispositionDue)+'）':r38Yen(actual);
 const terms=v.cases.map(g=>'<li><span><b>'+htmlText(r58GameLabel(g.label))+'</b></span><strong>'+g.count+' 次 · '+r38Yen(g.cash)+'</strong></li>').join('');
 const caught=t?.flags?.r35Case?.stage==='detained'&&!!v.dispositions;
 const kind=t?.ended?r104EndingKind(t):null;
 const decision=kind==='voluntary'?'玩家主动结束本局，保留既有真实游戏记录；本次结束不增加违章或扣款。':kind==='fuel'?'车辆燃油耗尽并停驶，本次行程结束；保留已发生的真实游戏记录。':t?.flags?.r35Case?.r65Outcome==='escaped'?'成功脱离追踪，本局已发生的违章与费用仍计入成绩；未触发停驶处置。':t?.flags?.r35Case?.r65Outcome==='inspection'?'停车检查完成，本次驾驶挑战结束。':v.free&&!caught?'观光记录，不作扣款':caught?(v.cases.some(g=>g.code==='hitAndRun')?'事故后离开现场，追逃剧情结束；本局驾驶资格终止，车辆停驶。':v.actions?'事故剧情处理完成；本局驾驶资格终止，车辆停驶。':'追逃挑战结束；本局驾驶资格终止，车辆停驶。'):v.dispositions?'本局车辆停驶，行程结束。':'本次旅程结束。';
 const profile=t?.flags?.r35Case?.r66Result;
 const pursuit=t?.flags?.r38Pursuit;
 const pursuitRows=pursuit?.r83CaughtAt?[
  '暂时脱离 '+(pursuit.r83Escapes||0)+' 次',
  '重新发现 '+(pursuit.r83Rediscovered||0)+' 次',
  '总追捕时长 '+stampTime(pursuit.r83ChaseSeconds||0),
  '抓获地点 '+pursuit.r83CaughtAt,
 ]:[];
 return '<section class="r53-verdict" aria-label="游戏旅程结果">'+
 '<div class="r53-verdict-top"><span class="r53-case-mark">本局</span><div><small>京都兜风 · 游戏情节</small><b>'+htmlText(r58Outcome(t,v))+'</b></div><span class="r53-case-seal">游戏判决</span></div>'+
 (t?.ended?r104EndingMetrics(t):'')+
 r74VerdictCard(t)+
 '<div class="r53-conclusion"><div><small>旅程结果</small><strong>'+htmlText(t?.ended?r104OutcomeLabel(t):t?.flags?.r35Case?.r65Outcome==='escaped'?'成功脱离':t?.flags?.r35Case?.r65Outcome==='inspection'?'检查完成':v.dispositions?'车辆暂停使用':v.free?'自由观光':'旅程结束')+'</strong><span>收藏照片保留，可重新出发</span></div>'+
 '<div><small>本局费用（含维修与停驶）</small><strong>'+htmlText(balance)+'</strong><span>游戏币结算，非现实处罚</span></div></div>'+
 '<div class="r59-decision"><b>本局处罚结果'+(profile?' · '+htmlText(profile.tier):'')+'</b><span>'+htmlText(decision)+'</span></div>'+
 '<div class="r53-tier-strip" aria-label="驾驶评分"><span>本局交通事件 '+r.total+' 次 · 重大行人事故 '+(r.counts.pedestrianHit||0)+' 次 · 驾驶扣分 '+r.points+' 分 · 评分 '+r.baseScore+' 分</span></div>'+
 (pursuitRows.length?'<div class="r53-tier-strip" aria-label="追捕统计">'+pursuitRows.map(row=>'<span>'+htmlText(row)+'</span>').join('')+'</div>':'')+
 r73EventList(t)+
 (terms?'<div class="r53-facts"><b>本局事故剧情</b><ul>'+terms+'</ul></div>':'')+
 '<p class="r53-note">以上为虚构游戏情节和表现评分，不代表玩家在现实中的行为。</p></section>';
}
function r54Group(g,free=false){
 const fee=g.cash+g.deposit;
 if(g.category==='challenge')return '<span class="r38-type">历史游戏费用 · '+r38Yen(fee)+'</span>';
 return '<span class="r38-type">'+htmlText(r58GameLabel(g.label))+' '+g.count+' 次'+
 (g.category==='driving'||g.category==='plot'&&g.points?' · 游戏扣分 '+g.points:'')+(fee?' · '+r38Yen(fee):free&&g.nominal?' · 免扣 '+r38Yen(g.nominal):'')+'</span>';
}
function r38EndingSummary(t,heading='本局驾驶与费用',withVerdict=true){
 const v=r38ReportStats(t),free=t?.mode==='free'||t?.mode==='demo';
 const kpis=[['驾驶记录',v.total+' 次'],['重大行人事故',(v.counts.pedestrianHit||0)+' 次'],['驾驶评分',v.baseScore+' 分']];
 const score='游戏评分'+(v.cleanBonus?' · 净程奖励 +'+v.cleanBonus+' 分 · 游戏得分 '+v.drivingScore+' 分':'');
 const money=free?'当前自由观光免扣旅费'+(v.nominal?' · 历史应计 '+r38Yen(v.nominal):''):'费用合计 '+r38Yen(v.totalPenalty)+' · 余额扣除 '+r38Yen(v.cash)+' · 保证金扣除 '+r38Yen(v.deposit);
 const plots=v.groups.filter(g=>g.category==='plot');
 const driving=v.groups.filter(g=>g.category==='driving'),costs=v.groups.filter(g=>g.category!=='driving'&&g.category!=='plot'&&(g.cash+g.deposit>0||g.nominal>0||g.category==='expense'||g.category==='disposition'));
 return (withVerdict&&t?.ended?r53VerdictPanel(t):'')+'<section class="r38-summary r54-summary"><div class="r38-summary-head"><b>'+htmlText(heading.replace(/挑战/g,''))+'</b><span>'+htmlText(score)+'</span></div>'+
 '<div class="r38-metrics">'+kpis.map(([k,val])=>'<div><small>'+k+'</small><strong>'+val+'</strong></div>').join('')+'</div>'+
 '<div class="r54-group-title">驾驶表现明细</div><div class="r38-types">'+(driving.length?driving.map(g=>r54Group(g,free)).join(''):'<span class="r38-type clean">无驾驶评分扣分</span>')+'</div>'+
 '<div class="r54-group-title">本局事故判定</div><div class="r38-types">'+(plots.length?plots.map(g=>r54Group(g,free)).join(''):'<span class="r38-type clean">无事故记录</span>')+'</div>'+
 '<div class="r54-group-title">车辆费用与处置</div><div class="r38-cash">'+htmlText(money)+'</div><div class="r38-types">'+(costs.length?costs.map(g=>r54Group(g,free)).join(''):'<span class="r38-type clean">无其他费用记录</span>')+'</div>'+
 '</section>';
}
function reportCard() {
  let stats = grades(trip),traffic=stats.traffic,
    visibleGroups=traffic.groups.filter(g=>g.category!=='challenge'||g.cash+g.deposit>0),
    rowCount=Math.max(1,Math.ceil(visibleGroups.length/2)),
    verdict=r53Verdict(trip),
    extraVerdict=trip.ended?490:0,
    allEvents=r73EventRows(trip),
    printedEvents=allEvents.slice(0,Math.max(0,Math.floor((9800-1405-rowCount*47-extraVerdict-110)/64))),
    extraEvents=allEvents.length?110+printedEvents.length*64:0,
    cardHeight=1405+rowCount*47+extraVerdict+extraEvents,
    c = canvas(1440, cardHeight),
    q = c.getContext('2d');
  const print = (t, x, y, size, color = '#153d35', face = 'sans-serif',width=1300-x) => {
    q.font = '600 ' + size + 'px ' + face;
    q.fillStyle = color;
    q.fillText(t, x, y, Math.max(100,width));
  };
  q.fillStyle = '#f8f5ea';
  q.fillRect(0, 0, 1440, cardHeight);
  q.fillStyle = '#113c37';
  q.fillRect(0, 0, 1440, 220);
  print('京 都 兜 风    /    鸭 川 到 东 山', 68, 72, 28, '#e5cb96');
  print(trip.ended || '京都旅行成绩单', 66, 165, 56, '#fff7e2','serif',730);
  print(
    modeNames[trip.mode] + '     ' + stampTime(trip.time) + '     ' + trip.km.toFixed(2) + ' km',
    840,157,30,'#fdf5d9','sans-serif',535
  );
  for (let [i, [key, val]] of [
    ['驾驶评分', stats.civil + ' 分'],
    ['观光进度', stats.progress + '%'],
    ['累计消费', r38Yen(stats.spent)],
    ['资金余额', unlimited() ? '不限' : r38Yen(trip.amount)],
  ].entries()) {
    print(key, 68 + i * 330, 303, 25, '#677a6b','sans-serif',300);
    print(val, 65 + i * 330, 372, 47,'#153d35','sans-serif',310);
  }
  let map = canvas(1310, 375);
  routeSketch(map);
  q.drawImage(map, 65, 429);
  if(trip.ended){
   const fields=r104EndingFields(trip).slice(4);
   print(fields.map(([k,v])=>k+' '+v).join('    ·    '),68,834,22,'#153d35','sans-serif',1300);
  }
  print('解锁地点 '+stats.count+' / '+sights.length+'     ·     每千日元游览 '+(stats.efficiency ?? '—')+' 处',68,864,29);
  q.fillStyle='#e8eee5';q.fillRect(65,900,1310,278+rowCount*47);
  print('驾驶表现与费用结算',85,944,34,'#204238');
  print('驾驶记录 '+traffic.total+' 次   ·   游戏扣分 '+traffic.points+' 分',85,992,29,'#285b49');
  print('本局费用合计 '+r38Yen(traffic.totalPenalty)+'   ·   余额扣除 '+r38Yen(traffic.cash)+'   ·   保证金扣除 '+r38Yen(traffic.deposit),85,1038,26);
  print(unlimited()?'自由观光免扣 · 记录应扣 '+r38Yen(traffic.nominal):'游戏费用已结算；不会在行程结束时重复扣除',85,1075,23,'#69786d');
  print('本局游戏记录，仅用于游戏评分与费用结算',85,1121,26);
  print('驾驶评分 '+traffic.baseScore+' 分'+(traffic.cleanBonus?'   ·   净程奖励 +'+traffic.cleanBonus+' 分   ·   挑战得分 '+traffic.drivingScore+' 分':''),85,1161,26,'#7d4e24');
  if(!visibleGroups.length)print('无驾驶和费用记录',85,1207,25,'#37724a');
  visibleGroups.forEach((g,i)=>{
    const x=85+(i%2)*642,y=1207+Math.floor(i/2)*47;
    print((g.category==='challenge'?'历史游戏费用':R54_CATEGORIES[g.category]+' · '+r58GameLabel(g.label)+' '+g.count+' 次')+(g.category==='driving'?' · '+g.points+' 游戏分':'')+' · '+r38Yen(g.cash+g.deposit),x,y,24,g.major?'#9a381f':'#35554a','sans-serif',620);
  });
  const tail=1258+rowCount*47;
  if(trip.ended){
    q.fillStyle=verdict.level>=4?'#f6ded9':'#eaf0e5';q.fillRect(65,tail-29,1310,200);
    print('游戏旅程结果 · '+r58Outcome(trip,verdict),85,tail+12,31,'#35554a');
    const chase=trip.flags?.r38Pursuit;
    if(chase?.r83CaughtAt)print('暂时脱离 '+(chase.r83Escapes||0)+' 次 · 重新发现 '+(chase.r83Rediscovered||0)+' 次 · 总追捕时长 '+stampTime(chase.r83ChaseSeconds||0),85,tail+60,26,'#204238');
    else print('收藏照片保留，可重新出发',85,tail+60,30,'#204238');
    print('本局剧情：'+(verdict.cases.map(g=>r58GameLabel(g.label)+' '+g.count+'次').join(' / ')||'无事故剧情'),85,tail+104,26,'#35554a');
    if(chase?.r83CaughtAt)print('抓获地点 · '+chase.r83CaughtAt,85,tail+148,25,'#69513b');
    else print('游戏表现评分，不代表现实行为',85,tail+148,25,'#69513b');
    const v=r74VerdictData(trip),panelY=tail+190;
    q.fillStyle=v.pale;q.fillRect(65,panelY,1310,238);q.strokeStyle=v.rim;q.lineWidth=3;q.strokeRect(65,panelY,1310,238);
    r74BadgeDraw(q,v,92,panelY+21,198);
    print('本局综合判决 · 游戏趣味评级',320,panelY+38,25,v.ink,'sans-serif',960);
    print(v.name+' · '+v.sub,318,panelY+91,43,v.ink,'sans-serif',980);
    print(v.words,320,panelY+136,26,v.ink,'sans-serif',990);
    print('违章 '+v.count+' 次    ·    '+v.types+' 项种类    ·    严重 '+v.major+' 次    ·    扣 '+v.points+' 分',320,panelY+188,26,v.ink);
  }
  if(allEvents.length){
   const top=tail+extraVerdict-28;
   q.fillStyle='#eaf0e5';q.fillRect(65,top,1310,extraEvents-18);
   print('逐条交通记录  ·  '+allEvents.length+' 条',85,top+36,29,'#204238');
   printedEvents.forEach((e,i)=>{
    const y=top+74+i*64;
    print((i+1)+'. '+e.behavior+'   ·   '+e.place+'   '+e.at,85,y,27,'#204238','sans-serif',1300);
    print(R54_CATEGORIES[e.r.category]+'：'+e.penalty,105,y+29,23,'#35554a','sans-serif',1280);
   });
   if(printedEvents.length<allEvents.length)print('完整明细请见旅行日志 · 交通记录',85,top+76+printedEvents.length*64,25,'#91512c');
  }
  print('里程章     '+reasons(trip),68,tail+extraVerdict+extraEvents,26,'#91512c','sans-serif',1300);
  print('实际停车     '+trip.stops.map(id=>spotBy(id)?.name||id).join(' / '),68,tail+56+extraVerdict+extraEvents,23,'#153d35','sans-serif',1300);
  print(new Date().toLocaleDateString('zh-CN')+'     ·     游戏旅费（日元） / 示意路线',68,cardHeight-32,22,'#617c70');
  return c;
}
function r54LedgerLabel(line,t){
 const token=String(line.token||'');
 let row=token==='event/impound'?(t.infractions||[]).find(r=>r.code==='impound'):null;
 const m=token.match(/^(?:event|upgrade)\/(\d+)$/);
 if(!row&&m)row=(t.infractions||[])[Number(m[1])-1];
 if(row){const r=r38TrafficRow(row,t);return (r.category==='challenge'?'历史游戏费用':r58GameLabel(r.label))+(token.startsWith('upgrade/')?' · 差额':'');}
 return String(line.what||'游戏费用').replace(/严重交通违规/g,'停驶处置').replace(/严重违规停驶/g,'停驶处置').replace(/罚款/g,'游戏费用');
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
      (trip.ended?r38EndingSummary(trip,'最终游戏结算'):'')+
      '<div class="figures">' +
      fields
        .map(([name, value]) => '<div><small>' + name + '</small><strong>' + value + '</strong></div>')
        .join('') +
      '</div><div class="journal-line">' +
      trip.km.toFixed(2) +
      ' km　 ·　交通记录 ' +
      stats.traffic.total +
      ' 次　 ·　余油 ' +
      trip.fuel.toFixed(2) +
      ' L' +
      (stats.efficiency == null ? '' : '　 ·　每千日元游览 ' + stats.efficiency + ' 处') +
      '</div><div class="stamps">' +
      htmlText(reasons(trip)) +
      '</div>' + (trip.ended?'':r38EndingSummary(trip));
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
      trip.ledger.map((x) => [stampTime(x.at), r54LedgerLabel(x,trip), x.where, '¥' + x.amount, '¥' + x.left]),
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
    root.innerHTML = r38EndingSummary(trip,trip.ended?'最终游戏结算':'累计驾驶与费用记录')+gridRows(
      ['时间', '事项', '地点', '类别', '游戏扣分', '余额扣除', '保证金'],
      r73EventRows(trip).map(e=>[e.at,e.behavior,e.place,R54_CATEGORIES[e.r.category],e.r.points+' 分',r38Yen(e.r.cash),r38Yen(e.r.deposit)]),
    );
    el('jNote').textContent = '游戏驾驶与车辆费用分别记录；历史已扣款不重复计费。';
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
  if(r104PendingStop())return flash('请等候交警到场完成结算',1.5);
  if (el('journal').open) return;
  if(trip.ended&&typeof r53ClearEndingAlerts==='function')r53ClearEndingAlerts();
  el('jName').textContent = '京 都   /   ' + modeNames[trip.mode] + '　' + stampTime(trip.time);
  el('jTitle').textContent = trip.ended ? r104OutcomeLabel(trip) : '旅行日志';
  el('endTrip').hidden = !!trip.ended || !state.go || trip.mode === 'demo';
  el('restartTrip').hidden = !trip.ended;
  el('returnMenuTrip').hidden = !trip.ended;
  journalTab();
  subDialog(el('journal'));
}
function r104CloseDialogs() {
  // Leaving any nested menu restores simulation; no confirmation dialog
  // may inadvertently freeze the existing police or fuel clocks.
  if(typeof r104CancelRefuel==='function')r104CancelRefuel();
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  paused=false;
  prev=performance.now();
}
function r104PendingStop(){
 return !!trip?.flags?.r104StopIntent&&!trip.ended&&r35Enforcement.activeFlight();
}
function r104StopInput(){
 // An explicit surrender (or an empty tank) is a physical stopped-player
 // request, not a capture. Real braking/standstill, responder arrival,
 // officer beside vehicle and raised hands remain the existing R83/R99
 // capture gate; never force any police positions or alter their timers.
 if(typeof clearPhone==='function')clearPhone();
 if(typeof releaseDriveKeys==='function')releaseDriveKeys();
 keys={};state.engine=false;state.gas=0;
}
function r104Surrender(kind){
 if(!r35Enforcement.activeFlight()||trip.ended)return false;
 trip.flags.r104StopIntent=kind;
 if(r106Hideout.active())r106Hideout.leave('surrender',false);
 r104CloseDialogs();
 r31Autopilot.takeover();
 r104StopInput();
 soundMix(state,false,external);
 flash(kind==='fuel'?'油尽抛锚 · 请等候交警':'已请求主动投降 · 请等候交警',3);
 saveTrip();
 return true;
}
function r104EndForFuel(){
 if(trip.ended)return;
 if(r35Enforcement.activeFlight()){
  if(!r104PendingStop())r104Surrender('fuel');
  else r104StopInput();
  return;
 }
 r104CloseDialogs();
 result('油尽抛锚','fuel');
}
function r104RequestEnd(){
 if(trip.ended){r104ShowEnding();return;}
 if(!state.go||trip.mode==='demo'||r104PendingStop())return;
 const flight=r35Enforcement.activeFlight();
 const dlg=el('r104EndConfirm');
 if(dlg.open)return;
 el('r104EndTitle').textContent=flight?'主动投降，按抓获结算':'结束本局？';
 el('r104EndCopy').textContent=flight?'当前正处于游戏追捕流程。确认后车辆将安全停车，仍需由交警到场、完成举手动作和既有抓获结算。无法跳过处罚。':'确认后将保留本局驾驶、景点、交通和费用记录，生成成绩单；不会增加违章、罚款或出警。';
 el('r104EndAccept').textContent=flight?'确认投降':'确认结束';
 subDialog(dlg);
}
el('r104EndCancel').onclick=()=>el('r104EndConfirm').close();
el('r104EndAccept').onclick=()=>{
 if(trip.ended)return r104CloseDialogs();
 if(r35Enforcement.activeFlight())return r104Surrender('voluntary');
 if(r106Hideout.active())r106Hideout.leave('end',false);
 r104CloseDialogs();
 result('主动结束','voluntary');
};
function r104ShowEnding(){
 if(!trip?.ended)return;
 const existing=trip.flags?.r61Settlement;
 r61ShowCommittedEnding(existing||{where:namedPlace(state),reasonTitle:r104OutcomeLabel(trip),reasonDesc:'本局游戏记录已结算',fee:0,customTitle:r104OutcomeLabel(trip)});
}
function scheduleReport() {
  if(!trip.ended)return;
  if(typeof r53ClearEndingAlerts==='function')r53ClearEndingAlerts();
  r35Enforcement.archiveRestart(trip);
  saveTrip();
  soundMix(state,true,external);
  const owner=trip;
  if(!showingTour){r104CloseDialogs();r104ShowEnding();return;}
  const openWhenReady=()=>{
    if(trip!==owner||!trip.ended)return;
    if(showingTour){setTimeout(openWhenReady,200);return;}
    r104CloseDialogs();r104ShowEnding();
  };
  setTimeout(openWhenReady,130);
}
function r104ResetJourney(replay, mode=trip.mode) {
  // Preserve photos, individual postcard references and favorites before
  // resetting the current journey; score/check-in progress never carries.
  const chosen=modeChoice,priorAlbum=r35Enforcement.archiveRestart(trip);
  r104CloseDialogs();
  if(typeof clearPhone==='function')clearPhone();
  if(typeof releaseDriveKeys==='function')releaseDriveKeys();
  keys={};saveAvailable=null;el('restoreSave').hidden=true;el('saveStatus').textContent='';
  if(replay){modeChoice=mode==='demo'?'standard':mode;el('mode').value=modeChoice;}
  else{modeChoice=chosen==='demo'?'standard':chosen;el('mode').value=modeChoice;}
  reset();
  trip.r35Album=priorAlbum;
  syncDifficultyUI();
  if(typeof setAssist==='function')setAssist(difficultyInfo(modeChoice).assistDefault,true);
  el('arrived').hidden=true;
  paused=false;prev=performance.now();
  if(replay){start();saveTrip(true);}
  else storage('journey',null).catch(()=>{});
  render();
}
function r104Replay(){
 if(r35Enforcement.activeFlight())return r104RequestEnd();
 if(!trip.ended){if(state.go)return r104RequestEnd();return r104ResetJourney(true,modeChoice);}
 r104ResetJourney(true,trip.mode);
}
function r104ReturnMenu(){
 if(r35Enforcement.activeFlight())return r104RequestEnd();
 if(state.go&&!trip.ended&&trip.mode!=='demo')return r104RequestEnd();
 r104ResetJourney(false);
}
function newDrive() {
 if(r35Enforcement.activeFlight())return r104RequestEnd();
 if(state.go&&!trip.ended&&trip.mode!=='demo')return r104RequestEnd();
 if(trip.ended)return r104Replay();
 r104ResetJourney(false);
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
el('endTrip').onclick = el('endRunMenu').onclick = r104RequestEnd;
el('returnMenuTrip').onclick = el('impoundMenuBtn').onclick = r104ReturnMenu;
el('journalBtn').onclick = el('showReport').onclick = openReport;
el('restoreSave').onclick = restoreSaved;
el('restartTrip').onclick = r104Replay;
el('restartHill').onclick = ()=>trip.ended?r104Replay():newDrive();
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
        'KeyY',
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
