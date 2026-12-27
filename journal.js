'use strict';
const modeNames = { standard: '标准旅行', challenge: '挑战旅行', master:'拟真大师', free: '自由观光', demo: '示范驾驶' };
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
    modeNames[data.trip.mode] + ' · ' + namedPlace(data.state) + ' · ' + stampTime(data.trip.time)+(r49Memory.recovery?' · 上次在B附近，继续最近保存':'');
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
  if (t.km >= 1 && !t.infractions.length) out.push('安稳驾驶');
  if(r38ReportStats(t).cleanBonus)out.push('零违规环线奖励 +10 分');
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
function r38Yen(n){return '¥'+r38Number(n).toLocaleString('zh-CN');}
function r53GradeName(g){return (['0','I','II','III','IV','V'][g]||'0')+'级 '+R53_GRADES[g].short;}
function r53VerdictPanel(t){
 const v=r53Verdict(t),grade=v.grade,rank=r53GradeName(v.level);
 const title=v.level===0&&!v.dispositions?'守规驾驶 · 无违法事实':v.label;
 const terms=v.cases.map(g=>'<li><span><b>'+htmlText(g.label)+'</b> <small>'+htmlText(g.clause)+' · '+htmlText(r53GradeName(g.grade))+'</small></span><strong>'+g.count+'次／'+g.points+'分</strong></li>').join('')||'<li class="r53-none">未发现交通违规记录</li>';
 const aggravating=v.aggravating.length?v.aggravating.join('；'):'无已记录的加重情节';
 const mitigating=v.mitigating.length?v.mitigating.join('；'):'无已记录的从轻情节';
 const tierRows=[1,2,3,4].map(i=>'<span data-grade="'+i+'">'+R53_GRADES[i].short+' '+v.levels[i]+'</span>').join('');
 const disposition=v.dispositions?' · 停驶处置 '+v.dispositions+' 项':'';
 const actual=v.actionCash+v.dispositionCash;
 const balance=v.free?'免扣（应计 '+r38Yen(v.actionDue+v.dispositionDue)+'）':r38Yen(actual);
 return '<section class="r53-verdict" data-grade="'+v.level+'" aria-label="游戏案件裁定">'+
 '<div class="r53-verdict-top"><span class="r53-case-mark">'+rank+'</span><div><small>《京都兜风交通条例》 · 游戏虚构</small><b>'+htmlText(title)+'</b></div><span class="r53-case-seal">结案</span></div>'+
 '<div class="r53-conclusion"><div><small>判罚结论</small><strong>'+htmlText(v.sanction)+'</strong><span>'+htmlText(v.qualified)+'</span></div>'+
 '<div><small>本程实际扣款（含维修与停驶）</small><strong>'+htmlText(balance)+'</strong><span>累计记分 '+v.points+' 分 · 行为 '+v.actions+' 次'+disposition+'</span></div></div>'+
 '<div class="r53-tier-strip" aria-label="逐项违规分布">'+tierRows+'</div>'+
 '<details class="r53-facts" open><summary>审理依据与量刑情节 <span class="r53-scroll-hint">· 向上滑动查看完整记录</span></summary><ul>'+terms+'</ul>'+
 '<div class="r53-factors"><p><b>加重情节</b> '+htmlText(aggravating)+'</p><p><b>从轻情节</b> '+htmlText(mitigating)+'</p></div></details>'+
 '<p class="r53-note">'+htmlText(v.warning)+' 结案不另行扣费。</p></section>';
}
function r38EndingSummary(t,heading='交通记录与结算',withVerdict=true){
 const v=r38ReportStats(t),p=v.pursuit,free=t?.mode==='free'||t?.mode==='demo';
 const caseResult=r53Verdict(t),behaviorMajor=caseResult.levels[3]+caseResult.levels[4];
 const kpis=[['轻微／一般',caseResult.levels[1]+caseResult.levels[2]+' 次'],['危险／严重行为',behaviorMajor+' 次'],['本程交通扣款',r38Yen(v.totalPenalty)],['驾驶扣分累计',v.points+' 分']];
 const score='行为 '+caseResult.actions+' 次'+(caseResult.dispositions?' · 停驶处置 '+caseResult.dispositions+' 项':'')+' · 驾驶评分 '+v.baseScore+' 分'+(v.cleanBonus?' · 净程奖励 +'+v.cleanBonus+' 分 · 挑战得分 '+v.drivingScore+' 分':'');
 const money=free?'当前自由观光免扣旅费'+(v.nominal?' · 记录应扣 '+r38Yen(v.nominal):''):'余额扣除 '+r38Yen(v.cash)+' · 保证金扣除 '+r38Yen(v.deposit);
 const detail=(p.accidents?'交通事故 '+p.accidents+' · 离开现场 '+p.accidentFled+' · 配合处理 '+p.accidentCooperated+' · ':'')+(p.activeSeconds?'追逐 '+Math.round(p.activeSeconds)+' 秒 · 对抗阶段 '+p.duels+' · 对抗成功 '+p.rallies+' · 正面拦停 '+p.frontLocks+' · 最高压力 '+Math.round(p.peakPressure)+'% · ':'')+'拒停 '+p.refusals+' · 摆脱 '+p.escapes+' · 再拦截 '+p.reacquisitions+' · 拦截 '+p.interceptions+' · 配合结束 '+p.clears+' · 执法等级 '+p.level;
 const groups=v.groups.length?v.groups.map(g=>'<span class="r38-type'+(g.major?' major':'')+'">'+htmlText(g.label)+' '+g.count+' 次'+(g.code==='impound'?'（处置结果）':g.major&&g.major!==g.count?'（严重 '+g.major+'）':'')+' · '+g.points+' 分'+(g.cash+g.deposit?' · '+r38Yen(g.cash+g.deposit):free&&g.nominal?' · 免扣 '+r38Yen(g.nominal):'')+'</span>').join(''):'<span class="r38-type clean">无违规记录</span>';
 return (withVerdict&&t?.ended?r53VerdictPanel(t):'')+'<section class="r38-summary"><div class="r38-summary-head"><b>'+htmlText(heading)+'</b><span>'+htmlText(score)+'</span></div>'+
 '<div class="r38-metrics">'+kpis.map(([k,val],i)=>'<div'+(i===1&&behaviorMajor?' class="major"':'')+'><small>'+k+'</small><strong>'+val+'</strong></div>').join('')+'</div>'+
 '<div class="r38-cash">'+htmlText(money)+'</div><div class="r38-types">'+groups+'</div>'+
 '<div class="r38-pursuit">'+htmlText(detail)+'</div></section>';
}
function reportCard() {
  let stats = grades(trip),traffic=stats.traffic,pp=traffic.pursuit,
    rowCount=Math.max(1,Math.ceil(traffic.groups.length/2)),
    verdict=r53Verdict(trip),
    extraVerdict=trip.ended?230:0,
    cardHeight=1405+rowCount*47+extraVerdict,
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
  print('解锁地点 '+stats.count+' / '+sights.length+'     ·     每千日元游览 '+(stats.efficiency ?? '—')+' 处',68,864,29);
  q.fillStyle='#e8eee5';q.fillRect(65,900,1310,278+rowCount*47);
  print('交通记录与结算',85,944,34,'#204238');
  print('累计违规 '+traffic.total+' 次   ·   严重 '+traffic.major+' 次   ·   扣分 '+traffic.points+' 分',85,992,29,traffic.major?'#9a381f':'#285b49');
  print('交通扣款合计 '+r38Yen(traffic.totalPenalty)+'   ·   余额扣除 '+r38Yen(traffic.cash)+'   ·   保证金扣除 '+r38Yen(traffic.deposit),85,1038,26);
  print(unlimited()?'自由观光免扣 · 记录应扣 '+r38Yen(traffic.nominal):'本程交通扣款已结算；不会在行程结束时重复扣除',85,1075,23,'#69786d');
  print((pp.activeSeconds?'追逐 '+Math.round(pp.activeSeconds)+'秒 · 反制 '+pp.rallies+' · ':'')+'拒停 '+pp.refusals+' · 摆脱 '+pp.escapes+' · 再拦截 '+pp.reacquisitions+' · 拦截 '+pp.interceptions+' · 配合结束 '+pp.clears+' · 执法等级 '+pp.level,85,1121,26);
  print('驾驶评分 '+traffic.baseScore+' 分'+(traffic.cleanBonus?'   ·   净程奖励 +'+traffic.cleanBonus+' 分   ·   挑战得分 '+traffic.drivingScore+' 分':''),85,1161,26,'#7d4e24');
  if(!traffic.groups.length)print('无违规记录',85,1207,25,'#37724a');
  traffic.groups.forEach((g,i)=>{
    const x=85+(i%2)*642,y=1207+Math.floor(i/2)*47;
    print(g.label+' '+g.count+' 次（严重 '+g.major+'） · '+g.points+' 分 · '+r38Yen(g.cash+g.deposit),x,y,24,g.major?'#9a381f':'#35554a','sans-serif',620);
  });
  const tail=1258+rowCount*47;
  if(trip.ended){
    q.fillStyle=verdict.level>=4?'#f6ded9':'#eaf0e5';q.fillRect(65,tail-29,1310,200);
    print('游戏案件裁定 · '+r53GradeName(verdict.level)+' · '+verdict.label,85,tail+12,31,verdict.level>=4?'#8a3428':'#35554a');
    print(verdict.sanction+'   ·   '+verdict.qualified,85,tail+60,30,'#204238');
    print('行为依据：'+(verdict.cases.map(g=>g.clause+' '+g.label+' '+g.count+'次').join(' / ')||'无违规'),85,tail+104,26,'#35554a');
    print('加重：'+(verdict.aggravating.join(' / ')||'无')+'     从轻：'+(verdict.mitigating.join(' / ')||'无'),85,tail+148,25,'#69513b');
  }
  print('里程章     '+reasons(trip),68,tail+extraVerdict,26,'#91512c','sans-serif',1300);
  print('实际停车     '+trip.stops.map(id=>spotBy(id)?.name||id).join(' / '),68,tail+56+extraVerdict,23,'#153d35','sans-serif',1300);
  print(new Date().toLocaleDateString('zh-CN')+'     ·     游戏旅费（日元） / 示意路线',68,cardHeight-32,22,'#617c70');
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
      (trip.ended?r38EndingSummary(trip,'最终交通结算'):'')+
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
    root.innerHTML = r38EndingSummary(trip,trip.ended?'最终交通结算':'累计交通违规')+gridRows(
      ['时间', '事项', '地点', '级别', '扣分', '余额扣除', '保证金'],
      trip.infractions.map((x) => {const r=r38TrafficRow(x);return [stampTime(x.at),x.what,x.where,x.code==='impound'?'处置结果':r53GradeName(r53TrafficGrade(x)),r.points+' 分',r38Yen(r.cash),r38Yen(r.deposit)];}),
    );
    el('jNote').textContent = '交通事件按发生顺序保留；已扣款不会在结束时重复计费。';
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
  if(trip.ended&&typeof r53ClearEndingAlerts==='function')r53ClearEndingAlerts();
  el('jName').textContent = '京 都   /   ' + modeNames[trip.mode] + '　' + stampTime(trip.time);
  el('jTitle').textContent = trip.ended || '旅行日志';
  el('endTrip').hidden = !!trip.ended || !state.go || trip.mode === 'demo';
  el('restartTrip').hidden = !trip.ended;
  journalTab();
  subDialog(el('journal'));
}
function scheduleReport() {
  if(trip.ended&&typeof r53ClearEndingAlerts==='function')r53ClearEndingAlerts();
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
