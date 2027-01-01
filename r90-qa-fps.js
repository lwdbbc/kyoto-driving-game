'use strict';
// Explicit opt-in only: ?qaFPS=1. No call-home, physics/enforcement changes,
// render-setting changes, or ordinary-game HUD. The real game entry loads it.
(function(){
  const host=document.getElementById('menuExtra'),menu=document.getElementById('panel');
  if(!host||!menu||window.kyotoQaFps||new URLSearchParams(location.search).get('qaFPS')!=='1')return;
  const panel=document.createElement('section');panel.id='r101QaPanel';
  panel.setAttribute('aria-label','10秒 FPS 真机性能测试');
  const style=document.createElement('style');style.textContent=`
    #panel.r101QaMenu{padding:12px 16px}
    #panel.r101QaMenu h1{font-size:25px;margin:3px 0 6px}
    #panel.r101QaMenu .quality-row{margin:5px 0 7px;padding:4px}
    #panel.r101QaMenu .quality-row button{min-height:36px}
    #panel.r101QaMenu #closeSettings{height:36px;padding:0 10px}
    #panel.r101QaMenu #menuExtra{margin:0}
    #r101QaPanel{background:#eaf4e9;border:1px solid #99b6a7;border-radius:10px;padding:6px 7px;margin:5px 0 8px;color:#173d33}
    #r101QaPanel strong{display:block;font-size:13px;line-height:1.15}
    #r101QaPanel .r101QaActions{display:grid;grid-template-columns:1.5fr 1.1fr .9fr;gap:4px;margin:5px 0}
    #panel #r101QaPanel button{margin:0;padding:3px 4px;min-height:39px;border-radius:7px;font:700 12px/1.2 system-ui,sans-serif;white-space:normal;touch-action:manipulation}
    #r101QaPanel #r101QaStart:not(:disabled){background:#155b4d;color:white}
    #r101QaPanel #r101QaSave:not(:disabled){background:#996226;color:white}
    #panel #r101QaPanel p{font-size:12px;line-height:1.3;margin:3px 0;color:#244b40}
    #r101QaPanel summary{font-size:12px;cursor:pointer;touch-action:manipulation}
    #r101QaPanel details>div{display:flex;flex-wrap:wrap;gap:5px;padding-top:5px}
    #r101QaPanel textarea{width:100%;height:90px;font-size:11px;user-select:text!important;-webkit-user-select:text!important;touch-action:pan-y}
    #r101QaPrior{margin-top:3px!important}
  `;
  document.head.appendChild(style);menu.classList.add('r101QaMenu');
  // Preserve the old menuExtra selectors, but surface QA above the long
  // driving instructions. No layout change on URLs without ?qaFPS=1.
  (menu.querySelector('#r96ResolutionInfo')||menu.querySelector('.quality-row'))?.insertAdjacentElement('afterend',host);
  const title=document.createElement('strong');title.textContent='真机性能 · FPS 测试（10秒）';
  const btn=(id,label)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;return b;};
  const startBtn=btn('r101QaStart','开始10秒 FPS测试'),saveBtn=btn('r101QaSave','保存10秒FPS JSON'),copyBtn=btn('r101QaCopy','复制FPS报告'),priorBtn=btn('r101QaPrior','保存上次有效FPS');priorBtn.hidden=true;
  const actions=document.createElement('div');actions.className='r101QaActions';actions.append(startBtn,saveBtn,copyBtn);
  const status=document.createElement('p');status.id='r101QaStatus';status.setAttribute('role','status');status.textContent='选好画质后点开始，直接进入/继续驾驶。测满10秒再开菜单保存。';
  const fallback=document.createElement('textarea');fallback.hidden=true;fallback.readOnly=true;fallback.setAttribute('aria-label','可手动选择复制的 FPS JSON 报告');
  const detail=document.createElement('details'),summary=document.createElement('summary');summary.textContent='驾驶检查日志（与FPS测试分开）';
  const diagnosticBtn=btn('r101QaDiagnostic','开始驾驶诊断（不用于帧率测量）'),pursuitBtn=btn('r101QaPursuit','保存驾驶检查日志');
  const diagnosticActions=document.createElement('div');diagnosticActions.append(diagnosticBtn,pursuitBtn);detail.append(summary,diagnosticActions);
  panel.append(title,actions,status,priorBtn,fallback,detail);host.prepend(panel);
  const resultPursuitBtn=pursuitBtn.cloneNode(true);resultPursuitBtn.removeAttribute('id');
  resultPursuitBtn.style.cssText='display:block;margin:8px auto;padding:7px 12px';
  const resultFpsBtn=btn('r101QaResultSave','保存10秒FPS JSON');resultFpsBtn.hidden=true;resultFpsBtn.style.cssText='display:block;margin:6px auto;padding:7px 12px';
  document.querySelector('#impoundModal .im-card')?.append(resultFpsBtn,resultPursuitBtn);
  const round=(x,n=2)=>Number.isFinite(x)?Number(x.toFixed(n)):null;
  const getViewport=()=>({width:round(window.visualViewport?.width??innerWidth),height:round(window.visualViewport?.height??innerHeight),scale:window.visualViewport?.scale??1,dpr:window.devicePixelRatio||1});
  const getInfo=()=>({viewport:getViewport(),logical:typeof kyotoLogicalSize==='function'?kyotoLogicalSize():{w:innerWidth,h:innerHeight},
    canvas:[context.drawingBufferWidth,context.drawingBufferHeight],ratio:renderer.getPixelRatio(),quality:qualityMode});
  const getRoute=()=>({x:round(state.x),s:round(state.s),heading:round(state.a,4),speedKmh:round(Math.abs(state.v)*3.6),daylight:currentAtmos,season:seasonR21.id,assisted:!!assisted,cruise:!!r31Autopilot.enabled});
  function release(){const match=document.baseURI.match(/\/_releases\/([^/]+)\//);return match?match[1]:'开发入口（非独立发布目录）';}
  function readOptional(label,fn,list){
    try{const value=fn();return value==null?null:JSON.parse(JSON.stringify(value));}
    catch(e){if(list&&list.length<20)list.push(label+': '+String(e).slice(0,250));return null;}
  }
  function visualEvidence(list){
    const v=readOptional('scene',()=>typeof r100VisualBudgetEvidence==='function'?r100VisualBudgetEvidence():null,list);
    const paving=readOptional('paving',()=>{const g=typeof gionPilot==='undefined'?null:gionPilot.state;return g?{visible:g.ground,loaded:g.groundLoaded,attempts:g.groundAttempts,roadMaterialLoaded:g.roadMaterialLoaded,errors:g.errors}:null;},list);
    const streetLife=readOptional('streetLife',()=>typeof r101StreetLifeEvidence==='function'?r101StreetLifeEvidence():null,list);
    const mirror=readOptional('mirror',()=>typeof r40PoliceVisual!=='undefined'&&typeof r40PoliceVisual.stats==='function'?r40PoliceVisual.stats():null,list);
    const mainFrame=readOptional('mainFrame',()=>typeof cinema!=='undefined'?cinema.mainFrameStats:null,list);
    return v||paving||streetLife||mirror||mainFrame?{...v,paving,streetLife,mirror,mainFrame}:null;
  }
  // Cheap counters from already-maintained objects. Diagnostic timer only;
  // no roster traversal or scene updates while driving, and no timer in FPS.
  function streetCounters(){
    const pick=(obj,keys)=>obj?Object.fromEntries(keys.map(k=>[k,obj[k]??null])):null;
    return {
      gion:pick(typeof gionCrowd==='undefined'?null:gionCrowd.stats,['visible','walkers','moving','ready','r101Fallback']),
      route:pick(typeof routeLife==='undefined'?null:routeLife.stats,['visible','walkers','moving','activeShops','r101Fallback']),
      shops:pick(typeof gionShopLife==='undefined'?null:gionShopLife.state,['activeShops','litShops','r101OpenSigns']),
      commercial:pick(typeof r28Commerce==='undefined'?null:r28Commerce.stats,['r101ProxyOpenings','r32ActiveShops','r101ProxyShops'])
    };
  }
  function patrolEvidence(){return typeof r35Enforcement.r100PatrolVisualEvidence==='function'?r35Enforcement.r100PatrolVisualEvidence(state):null;}
  function graphicsEvidence(list){return readOptional('graphics',()=>typeof r97GraphicsEvidence==='function'?r97GraphicsEvidence(true):null,list);}
  // Diagnostic timer is opt-in and is stopped before any FPS sampling. It
  // never runs concurrently with a pending/active FPS acquisition.
  let diagnosticTimer=null,diagnosticTrip=null,diagnosticState=null,diagnosticStarted=null,diagnosticSamples=[],diagnosticErrors=[];
  function diagnosticSample(){
    const c=trip.flags.r35Case;
    return {ms:round(performance.now()-diagnosticStarted),gameSeconds:round(trip.time),route:getRoute(),
      gear:state.gear,gas:round(state.gas||0),brake:round(state.brake||0),contact:state.r54ContactKind||null,
      stage:c?.stage||null,flight:!!c?.r65Chasing,done:!!c?.done,caseReason:c?.reason||null,
      rows:trip.infractions.length,officer:!!impoundOfficer.root.visible,driverOutside:r62Incident.driverOutside(),
      frameInfo:getInfo(),pressure:r79Perf.pressure,sceneBudget:r97SceneBudget(),draws:cinema.mainFrameStats?.calls??renderer.info.render.calls,triangles:cinema.mainFrameStats?.triangles??renderer.info.render.triangles,
      contextLost:context.isContextLost(),patrolVisual:readOptional('patrol',patrolEvidence,diagnosticErrors),
      street:readOptional('streetCounters',streetCounters,diagnosticErrors),
      mirror:readOptional('mirror',()=>typeof r40PoliceVisual!=='undefined'&&typeof r40PoliceVisual.stats==='function'?r40PoliceVisual.stats():null,diagnosticErrors),
      traffic:r74Fleet(state).filter(o=>['primary','support','reinforcement'].includes(o.key)).map(o=>({id:o.key,x:round(o.c.x),s:round(o.c.s),role:o.c.role||o.c.r93Role||null}))};
  }
  function diagnosticTick(final=false){
    if(diagnosticStarted===null||active||starting)return;
    if(trip!==diagnosticTrip||state!==diagnosticState){stopDiagnostic('新行程，已停止前一段诊断',false);return;}
    // A journal/menu end may be paused; do not let the ordinary pause
    // filter keep a stale diagnostics timer alive after the journey ends.
    if(trip.ended&&!final){stopDiagnostic('诊断已完成，可保存日志',true);return;}
    if(!final&&(document.hidden||paused||showingTour||context?.isContextLost()))return;
    try{diagnosticSamples.push(diagnosticSample());if(diagnosticSamples.length>900)diagnosticSamples.shift();}
    catch(e){if(diagnosticErrors.length<20)diagnosticErrors.push(String(e).slice(0,250));}
  }
  function stopDiagnostic(msg='',final=true){
    const running=diagnosticTimer!==null;
    if(running){clearInterval(diagnosticTimer);diagnosticTimer=null;}
    if(final&&running&&trip===diagnosticTrip&&state===diagnosticState)diagnosticTick(true);
    diagnosticBtn.textContent='开始驾驶诊断（不用于帧率测量）';
    if(msg)status.textContent=msg;
  }
  diagnosticBtn.addEventListener('click',()=>{
    if(diagnosticTimer!==null){stopDiagnostic('驾驶诊断已停止，可保存日志');return;}
    if(active||starting||!state?.go||trip.ended){status.textContent='请先开始驾驶；FPS测试与驾驶诊断不能同时进行。';return;}
    diagnosticSamples=[];diagnosticErrors=[];diagnosticStarted=performance.now();diagnosticTrip=trip;diagnosticState=state;
    diagnosticBtn.textContent='停止驾驶诊断';toggleMenu(false);
    diagnosticTimer=setInterval(()=>diagnosticTick(),650);
    status.textContent='驾驶诊断正在记录。复现后回菜单保存驾驶检查日志。';
  });
  function downloadJSON(result,prefix){
    const stamp=prefix==='Kyoto-FPS'?'-'+result.created.replace(/[:.]/g,'-')+(result.valid?'':'-中断'):'';
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
    a.href=url;a.download=prefix+'-'+result.release+stamp+'.json';document.body.appendChild(a);
    try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  }
  function exportPursuit(){
    if(active)finish('采样中断：打开驾驶检查日志',false);
    stopDiagnostic('',true);
    const c=trip.flags.r35Case;
    // Never attach a stale interval's diagnostic samples to another trip.
    const sameTrip=trip===diagnosticTrip&&state===diagnosticState;
    const errors=sameTrip?[...diagnosticErrors]:[];
    const result={format:'kyoto-mobile-qa-pursuit-v2',release:release(),created:new Date().toISOString(),engine:navigator.userAgent,
      gameSeconds:round(trip.time),route:getRoute(),stage:c?.stage||null,flight:!!c?.r65Chasing,ended:!!trip.ended,
      units:r74Fleet(state).filter(o=>['primary','support','reinforcement'].includes(o.key)).map(o=>({id:o.key,x:round(o.c.x),s:round(o.c.s),speedKmh:round(Math.abs(o.c.v||0)*3.6),role:o.c.role||o.c.r93Role||null})),
      officer:!!impoundOfficer.root.visible,driverOutside:r62Incident.driverOutside(),trafficEvents:trip.infractions,audit:trip.flags.r86Audit||[],pursuit:trip.flags.r38Pursuit||null,
      patrolVisual:readOptional('patrol',patrolEvidence,errors),visualBudget:visualEvidence(errors),
      diagnosticSamples:sameTrip?diagnosticSamples:[],diagnosticErrors:errors};
    downloadJSON(result,'Kyoto-Pursuit');
  }
  pursuitBtn.addEventListener('click',exportPursuit);resultPursuitBtn.addEventListener('click',exportPursuit);
  // The R97/R99 delivered-frame schema and percentile arithmetic are
  // retained. Acquire each measurement from real scene render submissions.
  let active=false,starting=false,report=null,lastValid=null,run=null,original=null,wrapped=null,rafId=0,watchdog=0,sequence=0;
  function syncButtons(){
    const busy=active||starting;
    startBtn.disabled=diagnosticBtn.disabled=busy;
    saveBtn.disabled=copyBtn.disabled=busy||!report;
    saveBtn.textContent=report&&!report.valid?'保存中断JSON':report?.durationWarning?'保存超时FPS JSON':'保存10秒FPS JSON';
    copyBtn.textContent=report&&!report.valid?'复制中断报告':report?.durationWarning?'复制超时报告':'复制FPS报告';
    priorBtn.hidden=busy||!lastValid||lastValid===report;
    resultFpsBtn.hidden=!report;resultFpsBtn.textContent=saveBtn.textContent;
  }
  function quantile(xs,q){const z=[...xs].sort((a,b)=>a-b);return z.length?round(z[Math.floor((z.length-1)*q)]):null;}
  function stopReason(){
    if(document.hidden)return '页面隐藏';
    if(!run||trip!==run.trip||state!==run.state)return '重新出发';
    if(trip.ended)return '行程已结束';
    if(!context||context.isContextLost())return 'WebGL中断';
    if(typeof r43Recovering!=='undefined'&&r43Recovering)return '画面恢复中';
    if(showingTour)return '打开相册';
    if(paused||document.querySelector('dialog[open]'))return '打开菜单或弹窗';
    if(!state.go)return '驾驶已停止';
    return '';
  }
  function cleanup(){
    active=false;starting=false;cancelAnimationFrame(rafId);rafId=0;clearTimeout(watchdog);watchdog=0;
    // Never leave the QA wrapper installed, even if optional GPU evidence
    // or browser APIs fail. Do not overwrite someone else's replacement.
    if(original&&render===wrapped)render=original;
    original=wrapped=null;
  }
  function finish(reason='10秒采样完成',complete=true){
    if(!active||!run)return;
    const m=run;cleanup();run=null;
    if(!complete)m.elapsed=Math.max(m.elapsed,performance.now()-m.startAt);
    let end=null,routeEnd=null;
    // Core snapshot failure makes this attempt invalid, but the buttons and
    // earlier valid report remain usable; all expensive evidence is outside
    // the actual timed interval.
    try{end=getInfo();routeEnd=getRoute();}catch(e){m.errors.push('end: '+String(e));complete=false;reason='采样中断：结束数据不可用';}
    const endGraphics=graphicsEvidence(m.errors),endVisualBudget=visualEvidence(m.errors);
    const mean=m.frames.length?m.frames.reduce((a,b)=>a+b,0)/m.frames.length:null;
    const delivered=m.frames.length+(m.lastAt===null?0:1);
    const valid=complete&&m.elapsed>=10000&&m.frames.length>=2&&m.qualities.size===1&&!!end&&!!routeEnd&&
      [m.routeStart.x,m.routeStart.s,routeEnd.x,routeEnd.s,m.startInfo.ratio,end.ratio].every(Number.isFinite);
    if(!valid&&reason==='10秒采样完成')reason=m.qualities.size!==1?'采样中断：画质档位改变':'采样不足：请重新测试';
    report={format:'kyoto-mobile-qa-fps-v2',release:release(),created:new Date().toISOString(),engine:navigator.userAgent,
      acquisitionId:m.id,valid,reason,measuredMs:round(m.elapsed),windowComparable:valid&&m.elapsed<=15000,
      durationWarning:m.elapsed>15000?'采样超出10秒，需重测（仍可保存报告）':null,callbackCount:m.callbacks,renderSubmissions:m.submissions,
      renderedFrames:delivered,framesWithoutSceneRender:m.missed,meanFrameIntervalMs:mean===null?null:round(mean),
      p50FrameIntervalMs:quantile(m.frames,.5),p90FrameIntervalMs:quantile(m.frames,.9),
      meanDeliveredFps:m.elapsed>0?round(delivered*1000/m.elapsed):null,
      start:m.startInfo,end,startGraphics:m.startGraphics,endGraphics,startVisualBudget:m.startVisualBudget,endVisualBudget,
      viewportMin:m.viewportMin,viewportMax:m.viewportMax,renderRatioMin:m.ratioMin===Infinity?null:m.ratioMin,renderRatioMax:m.ratioMax===-Infinity?null:m.ratioMax,
      testedQualities:[...m.qualities],routeStart:m.routeStart,routeEnd,speedRangeKmh:[m.minSpeed===Infinity?null:round(m.minSpeed),round(m.maxSpeed)],
      frameIntervalsMs:m.frames.map(v=>round(v)),evidenceErrors:m.errors};
    if(valid&&report.windowComparable)lastValid=report;
    syncButtons();
    status.textContent=(valid?(report.durationWarning||'完成 · 可保存10秒FPS JSON'):'未完成 · '+reason+' · 可保存中断报告或重测')+
      ' · 平均 '+(report.meanDeliveredFps??'—')+' FPS · p90 '+(report.p90FrameIntervalMs??'—')+' ms。';
    // One ordinary transient cue after (not during) timing, no countdown
    // repaint overhead and no new driving-screen overlay.
    if(!document.hidden&&!menu.open&&!trip.ended&&typeof flash==='function')try{flash(valid?(report.durationWarning?'FPS采样超时，回菜单保存或重测':'10秒FPS测试完成，回菜单保存JSON'):'FPS测试中断，回菜单重测',2.2);}catch{}
  }
  function frame(t){
    if(!active||!run)return;
    try{
      const m=run;m.elapsed=Math.max(0,t-m.startAt);
      const reason=stopReason();if(reason){finish('采样中断：'+reason,false);return;}
      m.callbacks++;
      if(m.rendered>0){
        m.submissions+=m.rendered;
        if(m.lastAt!==null&&t>m.lastAt)m.frames.push(t-m.lastAt);
        m.lastAt=t;
      }else m.missed++;
      m.rendered=0;
      // Read only small live geometry values per RAF; no scene traversal,
      // GPU sampler query, pursuit sampling, UI updates, or logging here.
      const ratio=renderer.getPixelRatio(),vp=getViewport(),speed=Math.abs(state.v)*3.6;
      m.ratioMin=Math.min(m.ratioMin,ratio);m.ratioMax=Math.max(m.ratioMax,ratio);m.qualities.add(qualityMode);
      m.minSpeed=Math.min(m.minSpeed,speed);m.maxSpeed=Math.max(m.maxSpeed,speed);
      m.viewportMin.width=Math.min(m.viewportMin.width,vp.width);m.viewportMin.height=Math.min(m.viewportMin.height,vp.height);
      m.viewportMax.width=Math.max(m.viewportMax.width,vp.width);m.viewportMax.height=Math.max(m.viewportMax.height,vp.height);
      if(m.elapsed>=10000){finish();return;}
      rafId=requestAnimationFrame(frame);
    }catch(e){
      if(run)run.errors.push('frame: '+String(e));finish('采样中断：帧数据不可用',false);
    }
  }
  function begin(){
    if(active||starting)return;
    if(!context||document.hidden||trip.ended||showingTour||context.isContextLost()){
      status.textContent='当前无法测量。请重新出发或返回驾驶画面后再试。';syncButtons();return;
    }
    starting=true;syncButtons();fallback.hidden=true;
    try{
      // Stop diagnostics BEFORE gathering the separate FPS evidence. No
      // pending double-RAF latch; the real start action uses this tap.
      stopDiagnostic('',false);
      if(!state.go)start();
      if(paused)toggleMenu(false);else if(menu.open)menu.close();
      if(!state.go||paused||menu.open||document.hidden)throw Error('请返回驾驶画面');
      const errors=[],startInfo=getInfo(),routeStart=getRoute(),startGraphics=graphicsEvidence(errors),startVisualBudget=visualEvidence(errors);
      run={id:Date.now()+'-'+(++sequence),trip,state,startInfo,routeStart,startGraphics,startVisualBudget,errors,
        viewportMin:{...startInfo.viewport},viewportMax:{...startInfo.viewport},frames:[],qualities:new Set([startInfo.quality]),
        ratioMin:startInfo.ratio,ratioMax:startInfo.ratio,minSpeed:Infinity,maxSpeed:0,callbacks:0,submissions:0,missed:0,rendered:0,lastAt:null,elapsed:0,startAt:performance.now()};
      const baseRender=render;original=baseRender;wrapped=function(...args){const result=baseRender.apply(this,args);if(active&&run)run.rendered++;return result;};render=wrapped;
      starting=false;active=true;status.textContent='测试中：连续驾驶10秒，不要打开菜单或相册。';syncButtons();
      rafId=requestAnimationFrame(frame);
      // A blocked/throttled RAF must not leave a permanently grey Start
      // button. If the browser never supplied a usable 10s interval, retry.
      watchdog=setTimeout(()=>{if(active)finish('采样中断：没有收到完整帧回调',false);},25000);
    }catch(e){
      if(active&&run){run.errors.push('begin: '+String(e));finish('采样中断：启动失败',false);}
      else{cleanup();run=null;status.textContent='测试未启动，请重试：'+String(e).slice(0,100);syncButtons();}
    }
  }
  startBtn.addEventListener('click',begin);
  // Menu/restart/visibility exits always restore the render callback and
  // cancel the active measurement; invalid JSON remains explicitly labeled.
  const interrupt=msg=>{if(active)finish('采样中断：'+msg,false);};
  new MutationObserver(()=>{if(menu.open){interrupt('打开菜单');syncButtons();}}).observe(menu,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt('页面隐藏');});
  window.addEventListener('pagehide',()=>{interrupt('离开页面');stopDiagnostic('',false);});
  window.addEventListener('orientationchange',()=>interrupt('屏幕方向改变'));
  document.getElementById('view')?.addEventListener('webglcontextlost',()=>interrupt('WebGL中断'));
  document.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('#reset,#again,#impoundRestartBtn,#restartTrip,#restartHill')){
    interrupt('重新出发');stopDiagnostic('',false);syncButtons();
  }},true);
  function save(r){
    if(!r)return;
    try{downloadJSON(r,'Kyoto-FPS');status.textContent=r.valid?(r.durationWarning?'已发起保存超时FPS JSON，需重测10秒。':'FPS JSON 已发起保存；若设备未显示下载，可点复制报告。'):'已发起保存中断 JSON；不作为有效10秒成绩。';}
    catch(e){fallback.hidden=false;fallback.value=JSON.stringify(r,null,2);status.textContent='无法直接保存，请复制下方 JSON。';}
  }
  async function copy(r){
    if(!r)return;const str=JSON.stringify(r,null,2);
    try{await navigator.clipboard.writeText(str);status.textContent=r.valid?(r.durationWarning?'已复制超时FPS报告，需重测10秒。':'已复制 FPS 报告，可粘贴发送。'):'已复制中断报告，请重测后再比较。';}
    catch{fallback.hidden=false;fallback.value=str;try{fallback.focus();fallback.select();fallback.setSelectionRange(0,str.length);}catch{}status.textContent='请长按选择复制下方完整 JSON。';}
  }
  saveBtn.addEventListener('click',()=>{if(!active&&!starting)save(report);});
  priorBtn.addEventListener('click',()=>{if(!active&&!starting)save(lastValid);});
  resultFpsBtn.addEventListener('click',()=>{if(!active&&!starting)save(report);});
  copyBtn.addEventListener('click',()=>{if(!active&&!starting)copy(report);});
  syncButtons();
  window.kyotoQaFps={get active(){return active;},get report(){return report;},get lastValid(){return lastValid;},get diagnosticActive(){return diagnosticTimer!==null;}};
})();
