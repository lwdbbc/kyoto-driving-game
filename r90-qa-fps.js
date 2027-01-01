'use strict';
// Explicit opt-in only: ?qaFPS=1. No call-home, no change to physics,
// enforcement, render settings, or normal HUD. Samples actual scene renders.
(function(){
  const host=document.getElementById('menuExtra');
  if(!host||window.kyotoQaFps)return;
  const panel=document.createElement('section');
  panel.setAttribute('aria-label','真机性能测试');
  panel.style.cssText='border-top:1px solid #ffffff38;margin-top:8px;padding:8px 0';
  const title=document.createElement('strong');title.textContent='真机性能测试（仅 QA）';
  const hint=document.createElement('p');hint.style.cssText='font-size:12px;margin:5px 0;line-height:1.5';
  hint.textContent='关闭菜单后连续驾驶10秒。记录实际画面刷新，无需改变画质。结束后回菜单复制报告。';
  const startBtn=document.createElement('button');startBtn.type='button';startBtn.textContent='开始10秒测试';
  const copyBtn=document.createElement('button');copyBtn.type='button';copyBtn.textContent='复制报告';copyBtn.disabled=true;
  const saveBtn=document.createElement('button');saveBtn.type='button';saveBtn.textContent='保存JSON';saveBtn.disabled=true;
  const status=document.createElement('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;margin:5px 0';
  const fallback=document.createElement('textarea');fallback.hidden=true;fallback.readOnly=true;fallback.style.cssText='width:100%;height:80px;font-size:11px;user-select:text';
  const pursuitBtn=document.createElement('button');pursuitBtn.type='button';pursuitBtn.textContent='保存驾驶检查日志';
  const diagnosticBtn=document.createElement('button');diagnosticBtn.type='button';diagnosticBtn.textContent='开始驾驶诊断（不用于帧率测量）';
  panel.append(title,hint,startBtn,copyBtn,saveBtn,diagnosticBtn,pursuitBtn,status,fallback);host.appendChild(panel);
  // R100 diagnostic is explicitly started by the player and stops on
  // export, FPS test, restart, or end. Nothing runs in ordinary entry.
  // Bounded read-only scene samples for hard-to-reproduce iPhone patrol
  // visibility/dispatch issues; no raw screen upload or call-home.
  let diagnosticTimer=null,diagnosticTrip=null,diagnosticStarted=null,diagnosticSamples=[],diagnosticErrors=[];
  const visualEvidence=()=>{
    const v=typeof r100VisualBudgetEvidence==='function'?r100VisualBudgetEvidence():null;
    const g=typeof gionPilot==='undefined'?null:gionPilot.state;
    return v?{...v,paving:g?{visible:g.ground,loaded:g.groundLoaded,attempts:g.groundAttempts,roadMaterialLoaded:g.roadMaterialLoaded,errors:g.errors}:null}:null;
  };
  function patrolEvidence(){
    const fn=r35Enforcement.r100PatrolVisualEvidence;
    if(typeof fn==='function')return fn(state);
    return null;
  }
  function diagnosticSample(){
    const c=trip.flags.r35Case;
    return {ms:round(performance.now()-diagnosticStarted),gameSeconds:round(trip.time),route:getRoute(),
      gear:state.gear,gas:round(state.gas||0),brake:round(state.brake||0),contact:state.r54ContactKind||null,
      stage:c?.stage||null,flight:!!c?.r65Chasing,done:!!c?.done,caseReason:c?.reason||null,
      rows:trip.infractions.length,officer:!!impoundOfficer.root.visible,driverOutside:r62Incident.driverOutside(),
      frameInfo:getInfo(),pressure:r79Perf.pressure,sceneBudget:r97SceneBudget(),
      draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      contextLost:context.isContextLost(),patrolVisual:patrolEvidence(),
      traffic: r74Fleet(state).filter(o=>['primary','support','reinforcement'].includes(o.key)).map(o=>({id:o.key,x:round(o.c.x),s:round(o.c.s),role:o.c.role||o.c.r93Role||null}))};
  }
  function diagnosticTick(final=false){
    if(!diagnosticStarted)return;
    if(trip!==diagnosticTrip){stopDiagnostic('新行程，已停止前一段诊断',false);return;}
    if(!final&&(document.hidden||paused||showingTour||active||context?.isContextLost()))return;
    try{diagnosticSamples.push(diagnosticSample());if(diagnosticSamples.length>900)diagnosticSamples.shift();}
    catch(e){if(diagnosticErrors.length<10)diagnosticErrors.push(String(e));}
    if(trip.ended&&!final)stopDiagnostic('诊断已完成，可保存日志',false);
  }
  function stopDiagnostic(msg='',final=true){
    const running=diagnosticTimer!==null;
    if(running){clearInterval(diagnosticTimer);diagnosticTimer=null;}
    if(final&&running&&trip===diagnosticTrip)diagnosticTick(true);
    diagnosticBtn.textContent='开始驾驶诊断（不用于帧率测量）';if(msg)status.textContent=msg;
  }
  diagnosticBtn.addEventListener('click',()=>{
    if(diagnosticTimer!==null){stopDiagnostic('驾驶诊断已停止，可保存日志');return;}
    if(active||!state?.go||trip.ended){status.textContent='先开始驾驶，且不要同时进行10秒帧率测试。';return;}
    diagnosticSamples=[];diagnosticErrors=[];diagnosticStarted=performance.now();diagnosticTrip=trip;
    diagnosticBtn.textContent='停止驾驶诊断';toggleMenu(false);
    diagnosticTimer=setInterval(()=>diagnosticTick(),650);
    status.textContent='驾驶诊断正在记录，可直接开车；复现后回菜单保存驾驶检查日志。';
  });
  // R99: on-demand local event export. Existing bounded audit only; no
  // extra animation callback, telemetry, or game-state writes.
  const resultPursuitBtn=pursuitBtn.cloneNode(true);
  resultPursuitBtn.style.cssText='display:block;margin:8px auto;padding:7px 12px';
  document.querySelector('#impoundModal .im-card')?.appendChild(resultPursuitBtn);
  function exportPursuit(){
    stopDiagnostic('',true);
    const c=trip.flags.r35Case;
    const result={format:'kyoto-mobile-qa-pursuit-v2',release:release(),created:new Date().toISOString(),engine:navigator.userAgent,
      gameSeconds:round(trip.time),route:getRoute(),stage:c?.stage||null,flight:!!c?.r65Chasing,ended:!!trip.ended,
      units:r74Fleet(state).filter(o=>['primary','support','reinforcement'].includes(o.key)).map(o=>({id:o.key,x:round(o.c.x),s:round(o.c.s),speedKmh:round(Math.abs(o.c.v||0)*3.6),role:o.c.role||o.c.r93Role||null})),
      officer:!!impoundOfficer.root.visible,driverOutside:r62Incident.driverOutside(),trafficEvents:trip.infractions,audit:trip.flags.r86Audit||[],pursuit:trip.flags.r38Pursuit||null,patrolVisual:patrolEvidence(),diagnosticSamples,diagnosticErrors};
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
    a.href=url;a.download='Kyoto-Pursuit-'+result.release+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  pursuitBtn.addEventListener('click',exportPursuit);resultPursuitBtn.addEventListener('click',exportPursuit);
  let active=false,report=null,original=null,rendered=0,rafId=0,startAt=0,lastAt=null,startInfo=null,startGraphics=null,startVisualBudget=null,elapsedMs=0;
  let frames=[],missed=0,callbacks=0,submissionCount=0,ratios=[],qualities=new Set(),viewportMin=null,viewportMax=null,routeStart=null,minSpeed=Infinity,maxSpeed=0;
  const round=(x,n=2)=>Number(x.toFixed(n));
  const getViewport=()=>({width:round(visualViewport?.width??innerWidth),height:round(visualViewport?.height??innerHeight),scale:visualViewport?.scale??1,dpr:devicePixelRatio||1});
  const getInfo=()=>({viewport:getViewport(),logical:typeof kyotoLogicalSize==='function'?kyotoLogicalSize():{w:innerWidth,h:innerHeight},
    canvas:[context.drawingBufferWidth,context.drawingBufferHeight],ratio:renderer.getPixelRatio(),quality:qualityMode});
  // Useful for repeatable R97/R98 real-device checks without touching
  // driving or adding any work to ordinary (non-QA) frames.
  const getRoute=()=>({x:round(state.x),s:round(state.s),heading:round(state.a,4),speedKmh:round(Math.abs(state.v)*3.6),daylight:currentAtmos,season:seasonR21.id,assisted:!!assisted,cruise:!!r31Autopilot.enabled});
  function release(){
    const match=document.baseURI.match(/\/_releases\/([^/]+)\//);
    return match?match[1]:'开发入口（非独立发布目录）';
  }
  function quantile(xs,q){const z=[...xs].sort((a,b)=>a-b);return z.length?round(z[Math.floor((z.length-1)*q)]):null;}
  function stop(reason='10秒采样完成'){
    if(!active)return;
    active=false;cancelAnimationFrame(rafId);
    if(original){render=original;original=null;}
    startBtn.disabled=false;
    const end=getInfo(),endGraphics=typeof r97GraphicsEvidence==='function'?r97GraphicsEvidence(true):null;
    const mean=frames.length?frames.reduce((a,b)=>a+b,0)/frames.length:null;
    report={format:'kyoto-mobile-qa-fps-v2',release:release(),created:new Date().toISOString(),engine:navigator.userAgent,
      valid:reason==='10秒采样完成'&&elapsedMs>=10000&&frames.length>=2&&qualities.size===1,
      reason,measuredMs:round(elapsedMs),callbackCount:callbacks,renderSubmissions:submissionCount,
      renderedFrames:frames.length+(lastAt===null?0:1),framesWithoutSceneRender:missed,
      meanFrameIntervalMs:mean===null?null:round(mean),
      p50FrameIntervalMs:quantile(frames,.5),p90FrameIntervalMs:quantile(frames,.9),
      meanDeliveredFps:elapsedMs>0?round((frames.length+(lastAt===null?0:1))*1000/elapsedMs):null,
      start:startInfo,end,startGraphics,endGraphics,startVisualBudget,endVisualBudget:visualEvidence(),viewportMin,viewportMax,
      renderRatioMin:ratios.length?Math.min(...ratios):null,renderRatioMax:ratios.length?Math.max(...ratios):null,
      testedQualities:[...qualities],routeStart,routeEnd:getRoute(),speedRangeKmh:[minSpeed===Infinity?null:round(minSpeed),round(maxSpeed)],frameIntervalsMs:frames.map(v=>round(v))};
    copyBtn.disabled=saveBtn.disabled=false;
    status.textContent=(report.valid?'完成':'需重测')+' · '+reason+' · 平均 '+(report.meanDeliveredFps??'—')+' FPS · p90 '+(report.p90FrameIntervalMs??'—')+' ms。';
  }
  function frame(t){
    if(!active)return;
    elapsedMs=t-startAt;
    if(document.hidden||paused||showingTour||trip.ended||context.isContextLost()){
      stop('采样中断：页面隐藏、菜单、相册、结算或 WebGL 中断');return;
    }
    callbacks++;
    if(rendered>0){
      submissionCount+=rendered;
      if(lastAt!==null&&t>lastAt)frames.push(t-lastAt);
      lastAt=t;
    }else missed++;
    rendered=0;
    const info=getInfo();
    ratios.push(info.ratio);qualities.add(info.quality);const speed=Math.abs(state.v)*3.6;minSpeed=Math.min(minSpeed,speed);maxSpeed=Math.max(maxSpeed,speed);
    viewportMin.width=Math.min(viewportMin.width,info.viewport.width);viewportMin.height=Math.min(viewportMin.height,info.viewport.height);
    viewportMax.width=Math.max(viewportMax.width,info.viewport.width);viewportMax.height=Math.max(viewportMax.height,info.viewport.height);
    if(elapsedMs>=10000){stop();return;}
    rafId=requestAnimationFrame(frame);
  }
  function begin(){
    if(active)return;
    if(!context||document.hidden||paused||showingTour||trip.ended||!state?.go||context.isContextLost()){
      status.textContent='请先开始驾驶，再从菜单启动测试。';startBtn.disabled=false;return;
    }
    report=null;copyBtn.disabled=saveBtn.disabled=true;fallback.hidden=true;
    startInfo=getInfo();startGraphics=typeof r97GraphicsEvidence==='function'?r97GraphicsEvidence(true):null;startVisualBudget=visualEvidence();viewportMin={...startInfo.viewport};viewportMax={...startInfo.viewport};
    frames=[];ratios=[];qualities=new Set();routeStart=getRoute();minSpeed=Infinity;maxSpeed=0;missed=callbacks=submissionCount=rendered=0;
    lastAt=null;elapsedMs=0;startAt=performance.now();active=true;
    original=render;
    render=function(...args){const value=original.apply(this,args);if(active)rendered++;return value;};
    status.textContent='采样中，保持驾驶，不打开菜单或相册。';
    rafId=requestAnimationFrame(frame);
  }
  startBtn.addEventListener('click',()=>{
    if(active)return;
    if(!state?.go||trip.ended||!context){status.textContent='请先开始驾驶。';return;}
    stopDiagnostic('驾驶诊断已停止，帧率测量单独进行。');startBtn.disabled=true;toggleMenu(false);
    requestAnimationFrame(()=>requestAnimationFrame(begin));
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop('采样中断：页面隐藏');});
  copyBtn.addEventListener('click',async()=>{
    if(!report)return;const str=JSON.stringify(report,null,2);
    try{await navigator.clipboard.writeText(str);status.textContent='已复制报告，可粘贴发送。';}
    catch{fallback.hidden=false;fallback.value=str;fallback.focus();fallback.select();status.textContent='请复制选中的报告。';}
  });
  saveBtn.addEventListener('click',()=>{
    if(!report)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    a.href=url;a.download='Kyoto-FPS-'+report.release+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  });
  window.kyotoQaFps={get active(){return active;},get report(){return report;}};
})();
