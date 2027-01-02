'use strict';
const $ = (id) => document.getElementById(id);
const qualityModes = {
  eco: { ratio: 0.85, shadow: 0, mirror: 6 },
  standard: { ratio: r49Memory.apple ? 1.20 : 1.25, shadow: 1024, mirror: 4 },
  high: { ratio: r49Memory.apple ? 1.50 : 1.85, shadow: 2048, mirror: 3 },
};
const qualityKey = 'kyoto.graphics.quality';
const touchDevice = _isCoarsePointer || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
// All new players enter in Balanced. Keep the saved stable internal keys.
let qualityMode = context ? 'standard' : 'eco';
try {
  const saved = localStorage.getItem(qualityKey);
  if (context && Object.keys(qualityModes).includes(saved)) qualityMode = saved;
} catch {}
// traffic.js uses high to decide whether to refresh sunlight shadows.
let appliedQuality;
let r43BRenderZone=false,r43BeforeRatio=null,r43ZoneRatio=null,r96ChaseCap=false;
let r61SnapPending=null,r61SnapBlobURL='';
function r61ClearSnapshot(){
  r61SnapPending=null;
  if(r61SnapBlobURL){
    const image=$('impoundSnapImg');if(image&&image.src===r61SnapBlobURL){image.removeAttribute('src');image.hidden=true;}
    URL.revokeObjectURL(r61SnapBlobURL);r61SnapBlobURL='';
  }
}
function r61ImpoundSnapshot(p){
  window._captureArrestSnap=false;
  const present=url=>{
    window._arrestSnapshotUrl=url;
    const image=$('impoundSnapImg');
    if(image&&trip.ended&&!$('impoundModal').hidden){image.src=url;image.hidden=false;}
  };
  if(!r49Memory.apple){try{present(renderer.domElement.toDataURL('image/jpeg',.85));}catch{}return;}
  // Optional still image, not a precondition for the result modal. Avoid
  // synchronous base64 encoding and repeated GPU/readback allocation on iOS.
  const caseOwner=trip.flags?.r35Case,old=r61SnapPending;
  if(old?.state===p&&old.caseOwner===caseOwner)return;
  r61ClearSnapshot();
  const cv=document.createElement('canvas'),src=renderer.domElement,k=Math.min(1,480/src.width);
  cv.width=Math.max(1,Math.round(src.width*k));cv.height=Math.max(1,Math.round(src.height*k));
  const pending={state:p,caseOwner};r61SnapPending=pending;
  const cleanup=()=>{cv.width=cv.height=1;if(r61SnapPending===pending)r61SnapPending=null;};
  try{
    if(typeof cv.toBlob!=='function')throw Error('optional capture unavailable');
    cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);
    cv.toBlob(blob=>{
      try{
        if(!blob||r61SnapPending!==pending||state!==p||trip.flags?.r35Case!==caseOwner)return;
        r61SnapBlobURL=URL.createObjectURL(blob);present(r61SnapBlobURL);
      }catch{}finally{cleanup();}
    },'image/jpeg',.70);
  }catch{cleanup();}
}
// R97 true-device acceptance: high must retain at least 1.50x even at B.
// Dedicate the B/pursuit guard to visual complexity and shadow budgets.
const r43RatioCap=()=>r49Memory.apple?(qualityMode==='high'?1.50:qualityMode==='standard'?.95:.85):(qualityMode==='high'?1.45:qualityMode==='standard'?1.15:.85);
function r43ApproachBudget(p){
  if(!context||!touchDevice)return;
  const distance=Math.hypot(p.x+700,p.s-270);
  const chase=r49Memory.chaseBudget||(typeof r35Enforcement!=='undefined'&&typeof trip!=='undefined'&&trip?.flags&&r35Enforcement.activeChase());
  const changedChase=chase!==r96ChaseCap;r96ChaseCap=chase;
  if(r43BRenderZone&&changedChase&&typeof r79Perf!=='undefined')r79Perf.apply();
  if(!r43BRenderZone&&(chase||distance<(r49Memory.apple?330:235))){
    r43BRenderZone=true;r43BeforeRatio=renderer.getPixelRatio();
    r43ZoneRatio=min(r43BeforeRatio,r43RatioCap());
    if(typeof r79Perf!=='undefined')r79Perf.apply();
    else if(r43ZoneRatio!==r43BeforeRatio)renderer.setPixelRatio(r43ZoneRatio);
  }else if(r43BRenderZone&&!chase&&distance>(r49Memory.apple?370:265)){
    const current=renderer.getPixelRatio();r43BRenderZone=false;
    if(typeof r79Perf!=='undefined')r79Perf.apply();
    else if(current===r43ZoneRatio&&r43BeforeRatio!==null&&current!==r43BeforeRatio)renderer.setPixelRatio(min(r43BeforeRatio,qualityModes[qualityMode].ratio,devicePixelRatio));
    r43BeforeRatio=r43ZoneRatio=null;
  }
}
let high = qualityMode !== 'eco';
let assisted = true,
  external = true,
  paused = false,
  auto = false,
  keys = {},
  yaw = 0,
  pitch = 0,
  drag,
  frames = 0,
  noticeUntil = 0,
  state,
  ai,
  lastHUD = '',
  lastDash = '';
let r44DashTime=-Infinity,r44DashCritical='',r44DashOwner=null;
const r44DashStats={updates:0,skipped:0};
const trafficDriverState=()=>state;
const trafficClock=()=>state?.time||0;
const recording = location.hash === '#capture';
let baseFov = 60;
// R79: hysteretic resolution controller, independent of vehicle physics and
// selected graphics preset. Use real painted-frame intervals, not simulated
// driving time. The expensive pixel-buffer allocation is discrete and rare.
// R90: restore R87 adaptive pixel budget; never allocate a lifted B canvas
// from idle-time frame intervals. Maintain the user-accepted quality profile.
const r79Perf=(()=>{
  const factors=[1,.88,.76,.68];
  let pressure=0,mode=null,ema=16.7,lowSince=null,goodSince=null,lastChange=-Infinity,seen=0,slow=0,hard=0,skipNext=true;
  const history=[];let lastBudgetKey='';
  const stats={samples:0,changes:0,downs:0,ups:0,pressure:0,frameMs:0,fpsEstimate:0,ratio:0,requested:0,zoneCap:false,reason:"预设上限",deviceDpr:devicePixelRatio||1};
  function requested(){
    const q=min(devicePixelRatio||1,qualityModes[qualityMode].ratio);
    return r43BRenderZone?min(q,r43RatioCap()):q;
  }
  function apply(){
    const target=requested(),hiFloor=r49Memory.apple&&qualityMode==='high'?Math.min(target,1.50):.60;
    // R100: use the real-device R97 accepted framebuffer size from the first
    // frame. 1.65 allocated 21% more pixels and failed the R99 test at
    // pressure 1; pressure cannot resize Apple high in either direction.
    const factor=r49Memory.apple&&qualityMode==='high'?1:factors[pressure];
    const ratio=Math.min(target,Math.max(hiFloor,target*factor));
    stats.requested=target;stats.ratio=ratio;stats.pressure=pressure;stats.zoneCap=r43BRenderZone;stats.deviceDpr=devicePixelRatio||1;
    stats.reason=[r43BRenderZone?'路口/追捕场景保护':'预设上限',r49Memory.apple&&qualityMode==='high'?'精美保底1.50×':'',pressure?'场景减载 '+pressure+'/3':''].filter(Boolean).join(' · ');
    if(context&&Math.abs(renderer.getPixelRatio()-ratio)>.001)renderer.setPixelRatio(ratio);
    if(context&&qualityMode!=='eco'&&renderer.shadowMap?.enabled){
      const base=(touchDevice?qualityModes[qualityMode].shadow/2:qualityModes[qualityMode].shadow);
      const size=pressure>=2?max(512,base/2):base;
      applyShadowResolution(size);
    }
    if(context&&cinema.setBudget)cinema.setBudget(pressure);
    const k=[qualityMode,ratio,pressure,r43BRenderZone].join('/');
    if(k!==lastBudgetKey){lastBudgetKey=k;history.push({ms:Math.round(performance.now()),quality:qualityMode,ratio,requested:target,pressure,reason:stats.reason,deviceDpr:stats.deviceDpr,canvas:[context?.drawingBufferWidth,context?.drawingBufferHeight],frameMs:stats.frameMs});if(history.length>40)history.shift();}
    r96ResolutionInfo();
    if(r43BRenderZone){r43BeforeRatio=min(devicePixelRatio||1,qualityModes[qualityMode].ratio);r43ZoneRatio=ratio;}
    return ratio;
  }
  function viewportReady(){
    // apply() can run before setSize() during boot/rotation. Capture the
    // final drawable viewport separately so the startup history cannot be
    // mistaken for the temporary 300x150 element dimensions.
    const e=history.at(-1);if(!context||!e)return;
    const actual=[context.drawingBufferWidth,context.drawingBufferHeight];
    if(e.canvas[0]!==actual[0]||e.canvas[1]!==actual[1]){
      history.push({...e,ms:Math.round(performance.now()),canvas:actual,reason:e.reason+' · 视口已设置'});
      if(history.length>40)history.shift();
    }
  }
  function suspend(){lowSince=goodSince=null;seen=slow=hard=0;ema=16.7;skipNext=true;}
  function refresh(){
    if(mode===qualityMode)return;
    mode=qualityMode;pressure=0;lastChange=-Infinity;suspend();stats.pressure=0;
  }
  function change(n,now){
    if(n===pressure)return;
    if(n>pressure)stats.downs++;else stats.ups++;
    stats.changes++;pressure=n;lastChange=now;lowSince=goodSince=null;slow=0;
    apply();
  }
  function observe(ms,now=performance.now()){
    if(!context||!Number.isFinite(ms)||ms<=0)return;
    refresh();
    // Ignore exactly one interval after pause/background, not every severe
    // frame. Repeated multi-second stalls are real pressure too.
    if(skipNext){skipNext=false;return;}
    seen++;stats.samples++;ema=ema*.78+Math.min(ms,320)*.22;
    stats.frameMs=Number(ema.toFixed(1));stats.fpsEstimate=Number((1000/ema).toFixed(1));
    const highMobile=r49Memory.apple&&qualityMode==='high';
    // Real iPhone acceptance is >=43.59fps (22.94ms mean), p90<=29ms.
    // The old 35ms EMA threshold could sit below 36fps indefinitely.
    // Adjust only timing and the R97-approved scene/shadow budget.
    slow=ms>(highMobile?31:43)?slow+1:Math.max(0,slow-1);
    hard=ms>85?hard+1:0;
    if(ema>(highMobile?24.5:35)||slow>=3)lowSince??=now;else lowSince=null;
    if(ema<22&&ms<27)goodSince??=now;else goodSince=null;
    // A rapid downward step for actual slow frames; slow seven-second
    // recovery to prevent repeated allocations/visible resolution pumping.
    const downWait=highMobile&&pressure>0?2500:750;
    if(seen>=3&&pressure<3&&now-lastChange>downWait&&
       (hard>=2||slow>=4||(lowSince!=null&&now-lowSince>850)))change(pressure+1,now);
    else if(pressure>0&&now-lastChange>7300&&goodSince!=null&&now-goodSince>7000)change(pressure-1,now);
  }
  function mirrorCadence(reversing=false){
    const chasing=typeof r35Enforcement!=='undefined'&&typeof trip!=='undefined'&&trip?.flags&&r35Enforcement.activeChase();
    return qualityModes[qualityMode].mirror+(reversing||chasing?0:pressure*2);
  }
  return {stats,apply,refresh,observe,suspend,viewportReady,mirrorCadence,get pressure(){return pressure;},get history(){return history.slice();}};
})();
// R79: transition only the outer edge of prebuilt static main-route
// scenery. Do not fade road geometry or animated/model-swapping groups.
const r79OldFadeLayers=new WeakMap();
function r79OldFade(g,enabled,d,range){
  if(!context||typeof r79StreamFade==='undefined'||!g.children.every(o=>o.isMesh||o.isSprite)){
    g.visible=enabled&&d<range;return;
  }
  const alpha=enabled?ease((range-d)/Math.min(32,range*.25)):0;
  let layer=r79OldFadeLayers.get(g);
  if(alpha<.002){g.visible=false;return;}
  if(!layer&&alpha>.998){g.visible=true;return;}
  if(!layer){layer=r79StreamFade.prepare(g);r79OldFadeLayers.set(g,layer);}
  r79StreamFade.set(layer,0,alpha);
}
// R97 read-only diagnostic: exact drawing buffer and real WebGL sampler
// (only query the GPU when the settings panel/QA asks; never per frame).
// Preserve high framebuffer pixels on iOS by budgeting nonessential scene
// workload from the first frame (not waiting for lag to destroy resolution).
function r97SceneBudget(){
  // Night and the long B approach have the historical heaviest scene
  // budgets. Keep high pixels and proactively lower only optional detail.
  const mobileNight=r49Memory.apple&&typeof currentAtmos!=='undefined'&&currentAtmos==='dusk';
  const mobileHigh=r49Memory.apple&&qualityMode==='high';
  const budget=Math.max(r79Perf.pressure,mobileNight||mobileHigh&&r43BRenderZone?2:mobileHigh?1:0);
  // R97's approved heavy-scene visible-detail floor was budget 2. Keep
  // higher-pressure timing/memory recovery, but never cut more detail.
  return mobileHigh?Math.min(2,budget):budget;
}
function r97TextureEvidence(tex,queryGPU=false){
  if(!context||!tex)return null;
  const ext=context.getExtension('EXT_texture_filter_anisotropic')||context.getExtension('WEBKIT_EXT_texture_filter_anisotropic')||context.getExtension('MOZ_EXT_texture_filter_anisotropic');
  const maxAniso=ext?context.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT):1;
  let actual=null,uploaded=false;
  if(queryGPU&&ext){
    const native=renderer.properties?.get(tex)?.__webglTexture;
    if(native&&context.isTexture(native)){
      const previous=context.getParameter(context.TEXTURE_BINDING_2D);
      try{context.bindTexture(context.TEXTURE_2D,native);actual=context.getTexParameter(context.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT);uploaded=true;}
      finally{context.bindTexture(context.TEXTURE_2D,previous);}
    }
  }
  return {name:tex.name||'',width:tex.image?.width||0,height:tex.image?.height||0,repeat:[tex.repeat.x,tex.repeat.y],set:tex.anisotropy,hardwareMax:maxAniso,actual,uploaded,minFilter:tex.minFilter,magFilter:tex.magFilter,mipmaps:tex.generateMipmaps};
}
function r97GraphicsEvidence(queryGPU=false){
  if(!context)return null;
  const sz=typeof kyotoLogicalSize==='function'?kyotoLogicalSize():{w:innerWidth,h:innerHeight};
  const mats=typeof roadSurfaceMats!=='undefined'?roadSurfaceMats:[];
  const sample=mats.find(m=>m.map?.name==='r97-asphalt-1024'&&renderer.properties?.get(m.map)?.__webglTexture)||mats.find(m=>m.map&&renderer.properties?.get(m.map)?.__webglTexture)||mats.find(m=>m.map)||null;
  const representative=typeof laneMat!=='undefined'?laneMat:null;
  return {deviceDpr:devicePixelRatio||1,logical:[sz.w,sz.h],buffer:[context.drawingBufferWidth,context.drawingBufferHeight],
    ratio:renderer.getPixelRatio(),quality:qualityMode,pressure:r79Perf.pressure,sceneBudget:r97SceneBudget(),reason:r79Perf.stats.reason,requested:r79Perf.stats.requested,
    shadow:renderer.shadowMap.enabled?[sun.shadow.mapSize.x,sun.shadow.camera.right]:null,
    asphalt:r97TextureEvidence(sample?.map,queryGPU),hillAsphalt:r97TextureEvidence(representative?.map,queryGPU),
    roadMaterials:mats.length,frameMs:r79Perf.stats.frameMs,history:r79Perf.history};
}
// R100: inspect the actual source materials/visible counts on demand only.
// The sampler/canvas measurements remain in r97GraphicsEvidence(true).
function r100VisualBudgetEvidence(){
  if(!context)return null;
  const mats=typeof roadSurfaceMats!=='undefined'?roadSurfaceMats:[];
  const uniqueMaps=[...new Set(mats.map(m=>m.map).filter(Boolean))];
  let drawMeshes=0,triangles=0,glowNodes=0;
  scene.traverseVisible(o=>{if(o.isMesh){drawMeshes++;const g=o.geometry;triangles+=(g?.index?.count??g?.attributes?.position?.count??0)/3*(o.isInstancedMesh?o.count:1);}else if(o.isSprite)glowNodes++;});
  return {ratioTarget:qualityModes[qualityMode].ratio,sceneBudget:r97SceneBudget(),pressure:r79Perf.pressure,
    materialFloor:'R97','asphaltMaps':uniqueMaps.map(t=>({name:t.name,width:t.image?.width,height:t.image?.height,anisotropy:t.anisotropy,minFilter:t.minFilter,repeat:t.repeat.toArray()})),
    roadNormalMaterials:mats.filter(m=>m.normalMap).length,roadMaterialCount:mats.length,
    fogDensity:scene.fog?.density,exposure:renderer.toneMappingExposure,shadows:renderer.shadowMap.enabled?sun.shadow.mapSize.toArray():null,
    terrain:typeof r95Scenery==='undefined'?null:{...r95Scenery.stats},visibleSceneMeshes:drawMeshes,visibleSceneTriangles:Math.round(triangles),visibleSpriteNodes:glowNodes,
    renderCalls:cinema.mainFrameStats?.calls??renderer.info.render.calls,renderTriangles:cinema.mainFrameStats?.triangles??renderer.info.render.triangles};
}
function r96ResolutionInfo(verbose=false){
  const el=document.getElementById('r96ResolutionInfo');if(!el||!context)return;
  const actual=renderer.getPixelRatio(),dpr=devicePixelRatio||1;
  const info='实际渲染 '+context.drawingBufferWidth+' × '+context.drawingBufferHeight+' · '+actual.toFixed(2)+'× / 设备 '+dpr.toFixed(2)+'× · '+r79Perf.stats.reason+' · 场景预算 '+r97SceneBudget();
  if(verbose){const e=r97GraphicsEvidence(true),t=e.asphalt;
    el.textContent=info+(t?' ｜ 沥青 '+t.width+'×'+t.height+' · 各向异性硬件 '+t.hardwareMax+'× / 设置 '+t.set+'× / GPU '+(t.actual==null?'未上传或无法读取':t.actual+'×'):'');
  }else el.textContent=info;
}
function resize() {
  const sz = typeof kyotoLogicalSize === 'function' ? kyotoLogicalSize() : { w: innerWidth, h: innerHeight };
  let aspect = sz.w / sz.h;
  driverCam.aspect = aspect;
  baseFov = sat((2 * Math.atan(1.051 / aspect) * 180) / PI, 57, 79);
  driverCam.fov = baseFov;
  driverCam.updateProjectionMatrix();
  const mode = qualityModes[qualityMode];r79Perf.refresh();
  if (context && appliedQuality !== qualityMode) {
    cinema.reset();
    globalReflections = high;
    scene.environment = high ? environment : null;
    if (high) {
      if (!renderer.shadowMap.enabled) setupSunlight(true);
      applyShadowResolution(touchDevice ? mode.shadow / 2 : mode.shadow);
      if (state) updateSunShadow(state, true);
    } else {
      setupSunlight(false);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
    }
    appliedQuality = qualityMode;
  }
  if(context)r79Perf.apply();else renderer.setPixelRatio(min(devicePixelRatio,mode.ratio));
  renderer.setSize(sz.w, sz.h, false);r79Perf.viewportReady();r96ResolutionInfo();
  for (const id of Object.keys(qualityModes)) {
    $(id).classList.toggle('active', id === qualityMode);
    $(id).setAttribute('aria-pressed', String(id === qualityMode));
    $(id).disabled = !context && id !== 'eco';
  }
  $('menuQuality').textContent = '画质 ' + $(qualityMode).textContent;
  if(startupR20.allowed && state){
    sceneDetails.update(qualityMode === 'high', driverCam);
    gionPilot.update(qualityMode === 'high', driverCam);
    trafficArt.update(qualityMode,driverCam);
  }
  frames = 0;
  if (paused && context) cinema.draw(driverCam);
}
function flash(str, sec = 1.85) {
  $('notice').textContent = str;
  noticeUntil = state.time + sec;
  r36Hud.notice(str,sec);
}
function positionCar(car, x, s, a) {
  car.root.position.set(x, gradeY(-x) + garageDepth(-x, s) + loopR26.deckOffset(x,s) + 0.005, -s);
  car.root.rotation.set(
    incline(-x) * sin(a) + garagePitch(-x, s) * cos(a),
    a,
    -incline(-x) * cos(a) + garagePitch(-x, s) * sin(a),
    'YXZ',
  );
}
function reset(run = false, begin = 0) {
  r62Incident.clear();r31Autopilot.reset();
  state = {
    x: -3.87,
    s: 0,
    a: 0,
    v: 0,
    time: 0,
    gear: 1,
    steer: 0,
    gas: 0,
    brake: 0,
    indicator: 0,
    turnStart: null,
    errors: 0,
    cool: 0,
    go: run,
    finish: false,
    guided: false,
    depart: 0,
    red: false,
    turn: false,
    clock: -1,
    wait: 0,
    reverseDistance: 0,
    hold: 0,
    parkAssist: false,
  };
  ai = { d: 14, v: 0, x: -2, s: 14, a: 0, stopped: false, departing: false, gone: false };
  r61ClearSnapshot();
  window._arrestSnapshotUrl = '';
  window._captureArrestSnap = false;
  if (begin) {
    let d = begin === 1 ? 134 : begin === 3 ? 463 : LOT + 22;
    Object.assign(state, { x: -d, s: lineS(d), a: bearing(d), turn: true, clock: 35, go: true });
    Object.assign(ai, { x: 9999, s: 9999, a: 0, d: 9999, v: 0, stopped: true, departing: true, gone: true });
  }
  beginJourney(state, run, begin);
  external = true;
  r50Camera.reset();
  drag = null;
  auto = run;
  keys = {};
  lastHUD = lastDash = '';
  yaw = pitch = 0;
  noticeUntil = 0;
  frames = 0;
  $('finish').hidden = true;
  if (typeof resetImpoundScene === 'function') resetImpoundScene();
  r35Enforcement.clearSupport();
  r48Grip.reset(state);
  if (typeof hideImpoundUI === 'function') hideImpoundUI();
  $('start').style.opacity = state.go ? 0 : 1;
  $('start').inert = state.go;
  $('parkMap').hidden = true;
  $('help').disabled = state.go;
  $('demo').disabled = state.go;
  if ($('difficultyBtn')) $('difficultyBtn').disabled = state.go;
  if (begin === 3) {
    state.viewGarden = true;
    flash('青枫庭院 · 按 W 出发', 2.8);
  }
  if (begin === 2) flash('已停在起倒点 · 按 R 换挡');
  if (run) {
    if (typeof startJapaneseBgm === 'function') startJapaneseBgm(false, false);
    flash('示范驾驶　·　按 W、A、S、D 接管', 3);
  }
  syncModels(0);
  setTraffic(0, -1);
  if(typeof updateExtraTraffic==='function')updateExtraTraffic(state,0);
  hillMeetR24.reset(state);
  reverseR25.reset();
}
function syncModels(dt) {
  let p = state;
  positionCar(player, p.x, p.s, p.a);
  if (!ai.gone) positionCar(lead, ai.x, ai.s, ai.a);
  positionCar(opposite, 2.15, passingS(p), PI);
  moveCar(
    player,
    p.v,
    p.steer,
    p.brake > 0.1 || p.finish,
    sin(((p.time + 0.001) * PI) / 0.39) > 0 ? p.indicator : 0,
    dt,
  );
  if (!ai.gone) {
    moveCar(lead,ai.v,0,ai.stopped,ai.d>197&&ai.d<237&&sin((p.time+.001)*PI/.39)>0?1:0,dt);
  }
  moveCar(opposite, p.passSpeed ?? 8.62, 0, p.passSpeed < 6, 0, dt);
  wheel.rotation.z = p.steer * 2.68;
  playerVisualPoseR37(player,p,dt);
  r41RoadFeedback.step(p,dt);
}
function driveAI(dt) {
  let p = state;
  if (p.clock < 0 && max(ai.gone ? 0 : ai.d, p.s) > 180) p.clock = 0;
  if (p.clock >= 0) p.clock += dt;
  setTraffic(p.time, p.clock);
  if (ai.gone) {
    lead.root.visible = false;
    return;
  }
  // 前方白车过了鸭川大桥红绿灯后沿开放主路快速驶离并永久消失（不穿北侧断头路障），后续不再出现
  if(r72HoldTraffic(p,ai)){ai.v=0;ai.stopped=true;lead.root.visible=true;return;}
  const oldAI={x:ai.x,s:ai.s,a:ai.a,mesh:r74CarSize};
  const oldD=ai.d;
  if (ai.departing || ai.d >= 223) {
    ai.departing = true;
    ai.stopped = false;
    // A reviewed front vehicle continues at normal city pace, including the bend.
    const reviewed=r72MayResume(p,ai),departSpeed=reviewed?(ai.d<233.8?4.5:9.2):16.8;
    ai.v = toward(ai.v, departSpeed, dt * (reviewed?(ai.v>departSpeed?4.5:2.2):5.2));
    ai.d += ai.v * dt;
    const q=pose(ai.d);
    if(r74MotionClear(p,'lead',oldAI,q))Object.assign(ai,q);else{ai.d=oldD;ai.v=0;ai.stopped=true;}
    const farAway = Math.hypot(ai.x - p.x, ai.s - p.s) > 95;
    if (ai.x < -124 || farAway) {
      ai.gone = true;
      ai.v = 0;
      ai.x = 9999;
      ai.s = 9999;
      ai.d = 9999;
      lead.root.visible = false;
    } else {
      lead.root.visible = true;
    }
    return;
  }
  let gap = Infinity;
  if (ai.d <= 216.66 && (signalState.phase !== 0||crossingBusy())) gap = 216.5 - ai.d;
  for (let { person } of walkers) {
    let h = person.root.position;
    if (person.root.visible&&abs(h.x - ai.x) < 1.71 && -h.z > ai.s && ai.d < 224) gap = min(gap, -h.z - ai.s - 3.9);
  }
  let ahead = -(p.x - ai.x) * sin(ai.a) + (p.s - ai.s) * cos(ai.a),
    lat = (p.x - ai.x) * cos(ai.a) + (p.s - ai.s) * sin(ai.a);
  if (ahead > 0 && abs(lat) < 2.15 && ahead < 31) gap = min(gap, ahead - 6.9);
  for(const u of r57PriorityUnits()){
    const dx=u.x-ai.x,ds=u.s-ai.s,f=ds*cos(ai.a)-dx*sin(ai.a),l=dx*cos(ai.a)+ds*sin(ai.a);
    if(f>0&&f<31&&abs(l)<2.15)gap=min(gap,f-6.9);
  }
  // R90: the normal lead car is independent road traffic. The old
  // 24-metre tether to the player and safe following-distance controller
  // trapped both cars at ~18.6 km/h even on the 40 km/h bridge. Keep that
  // scripted lead for demonstration playback only, and preserve the
  // collision, red-light, pedestrian and junction approach limits.
  const scriptedLead=trip.mode==='demo',reviewed=r72MayResume(p,ai);
  let target = min(
    scriptedLead && ai.d < 179 && !reviewed ? max(0, (p.s + 24 - ai.d) * 0.97) : Infinity,
    !scriptedLead && !reviewed && ai.d < 179 ? 40/3.6-.075 : ai.d < 204 ? 9.2 : 7.8,
    sqrt(max(0, gap) * 3.65),
    max(0, gap) * 1.24,
  );
  if (gap < 0.19) target = 0;
  ai.stopped = target < ai.v - 0.08 || target < 0.21;
  ai.v = toward(ai.v, target, dt * (ai.v > target ? max(3, (ai.v * ai.v) / (2 * max(0.16, gap))) : 1.86));
  ai.d += ai.v * dt;
  const q=pose(ai.d);
  if(r74MotionClear(p,'lead',oldAI,q))Object.assign(ai,q);else{ai.d=oldD;ai.v=0;ai.stopped=true;}
  lead.root.visible = true;
}
function followCurve(p, d) {
  let q = pose(d + max(3.32, p.v * 0.72)),
    turn = Math.atan2(p.x - q.x, q.s - p.s) - p.a;
  return Math.atan((5.94 * sin(turn)) / max(3, Math.hypot(q.s - p.s, q.x - p.x)));
}
function pilot(dt) {
  if (state.x <= -129.5) return hillPilot(state, dt);
  let p = state,
    d = roadPos(p.x, p.s),
    steer = followCurve(p, d);
  let gap = ai.d - d - 10.8,
    goal = min(
      d < 191 ? 10.74 : d < 202 ? 8.37 : d < 239 ? 4.32 : 8.35,
      ai.v + gap * 0.49,
      p.x < -98 ? 5.04 : 10.8,
    );
  if (d < 220 && (signalState.phase > 0||crossingBusy())) goal = min(goal, sqrt(max(0, 215 - d) * 3.69));
  if (gap < 0.62 && ai.v < 0.2) goal = 0;
  let gas = sat((goal - p.v) * 0.96 + 0.127),
    brake = sat((p.v - goal) * 0.57);
  if (goal <= 0.05) {
    gas = 0;
    brake = 0.55;
  }
  if (d > 197 && d < 231) p.indicator = 1;
  else p.indicator = 0;
  return { gas, brake, steer };
}
function error(msg) {
  if (state.cool <= 0) {
    state.cool = 2.2;
    state.errors++;
    flash(msg);
    if (ac && !recording) tone(117, 0.22, 0.14, ac.currentTime, 'triangle');
  }
}
// Shared physical road-point predicate: the R25 proximity display uses
// exactly the same road/curb/obstacle boundaries as the driving collision.
function roadPointClear(x,s){
  const inRoad =
    loopR26.road(x,s) ||
    roadExtension(-x, s) ||
    (x <= -129.9 && laneClear(-x, s)) ||
    (s >= -15 && s < 264 && abs(x) < 4.74) ||
    (s > 227.3 && s < 236.7 && x >= -130 && x <= 45) ||
    (abs(x) < 8 && abs(s - 232) < 8 && Math.hypot(8 - abs(x), 8 - abs(s - 232)) > 3.13) ||
    (s < 27 && s >= -15 && x < 0 && x > -14.8);
  return !!inRoad && !(x < -8.39 && x > -13.52 && abs(s - 4.73) < 1.08) &&
    !(abs(x + 8.84) < 0.54 && abs(s - 15.5) < 0.49);
}
function roadFits(p){
  // 全路线启用完整前后保险杠包围盒校验，彻底杜绝桥栏、商铺墙、停车场墙与断头路障穿模
  for (let a of [-2.42, 0, 2.42])
    for (let b of [-0.95, 0.95]) {
      let x = p.x + b * cos(p.a) - a * sin(p.a),
        s = p.s + a * cos(p.a) + b * sin(p.a);
      if(!roadPointClear(x,s))return false;
    }
  return true;
}
// R54: real bodies, not stale or hidden traffic coordinates. The same
// collision roster guards normal movement, nearby clearance and recovery.
// R74: one physical fleet, independent of traffic-signal priority and LOD.
const r74PoliceSize={halfL:2.45,halfW:.96};
const r74CarSize={halfL:2.45,halfW:.96};
// Stable identities for recreated legacy lane poses and patrol wrappers.
function r74Fleet(p,includePlayer=false){
 const rows=[];
 const add=(key,c)=>{if(c&&Number.isFinite(c.x+c.s+c.a)&&!c.pending&&!c.gone)rows.push({key,c});};
 if(includePlayer)add('player',p);
 add('lead',ai);
 if((p.unit??106)>-31)add('patrol',{x:2.17,s:p.unit??106,a:PI,v:p.unitSpeed??8.27,r72Key:'patrol',serial:0,mesh:r74PoliceSize,r74Police:true});
 if(!p.passPending&&passingS(p)>-31)add('opposite',{x:2.15,s:passingS(p),a:PI,v:p.passSpeed??8.62,r72Key:'opposite',serial:p.passSerial||0,mesh:r74CarSize});
 if(typeof impoundScene!=='undefined'&&impoundScene.active&&impoundCar.root.visible&&impoundScene.phase!=='evaded')
   add('primary',{x:impoundScene.x,s:impoundScene.s,a:impoundScene.a,v:impoundScene.v,isPolice:true,mesh:r74PoliceSize});
 const support=r35Enforcement.supportPose();if(support)add('support',{...support,isPolice:true,mesh:r74PoliceSize});
 const extra=r35Enforcement.r62ExtraPose();if(extra)add('reinforcement',{...extra,isPolice:true,mesh:r74PoliceSize});
 if(typeof extraTraffic!=='undefined')for(const c of extraTraffic)add(c,c);
 for(const c of loopR26.trafficCars(true))add(c,c);
 const meeting=hillMeetR24.current();if(meeting)add(meeting,meeting);
 for(const c of r74ParkedCars)add(c,c);
 return rows;
}
function r74SameDeck(p,c){
 return !c.r74Parked||Math.abs(c.y-(gradeY(-p.x)+garageDepth(-p.x,p.s)+loopR26.deckOffset(p.x,p.s)))<1.5;
}
function r54CollisionCars(p){return r74Fleet(p).map(o=>o.c).filter(c=>r74SameDeck(p,c));}
// The same oriented SAT shapes protect both directions of every pair.
// Sweep every candidate, including turns in place. Existing contact may
// separate, but may not deepen or cross through the other body.
function r74MotionClear(p,key,from,to,spawn=false){
 if(!to||!Number.isFinite(to.x+to.s+to.a))return false;
 const shape=from?.mesh||(key==='player'?null:['primary','support','reinforcement','patrol'].includes(key)?r74PoliceSize:r74CarSize);
 const a0=spawn?to.a:from.a,dx=spawn?0:to.x-from.x,ds=spawn?0:to.s-from.s,da=spawn?0:angleDiff(to.a,a0);
 const reach=Math.hypot(dx,ds)+Math.abs(da)*5;
 const old=spawn?{...to,mesh:shape}:{x:from.x,s:from.s,a:a0,mesh:shape};
 const near=r74Fleet(p,true).filter(o=>o.key!==key&&o.c!==from&&Math.hypot(o.c.x-old.x,o.c.s-old.s)<reach+12);
 if(!near.length)return true;
 const count=Math.max(1,Math.ceil(reach/.18));
 const depths=near.map(o=>spawn?0:carContactDepth(old,o.c));
 for(let j=1;j<=count;j++){
  const t=j/count,q={x:old.x+dx*t,s:old.s+ds*t,a:a0+da*t,mesh:shape};
  for(let i=0;i<near.length;i++){
   const d=carContactDepth(q,near[i].c);
   if(r74SameDeck(q,near[i].c)&&d>1e-6&&(spawn||depths[i]<=0||d>depths[i]+1e-7||j===count&&d>=depths[i]-1e-7))return false;
  }
 }
 return true;
}
function r54PoliceLocked(p){
 const flags=trip.flags||{},c=flags.r35Case;
 return !!(flags.trapped||flags.wanted||flags.enforcingStarted||c&&!c.done||
   typeof impoundScene!=='undefined'&&impoundScene.active&&impoundScene.phase!=='evaded');
}
// R72: remember only actual witnessed traffic bodies for this ordinary
// accident. The NPC uses its own path and traffic controller after review.
const r72TrafficContacts=new WeakMap();
function r72RememberTraffic(p,car){
 if(!p||!car||typeof car!=='object')return;
 let m=r72TrafficContacts.get(p);if(!m){m={objects:new WeakMap(),lanes:new Map(),entries:[]};r72TrafficContacts.set(p,m);}
 const entry={index:trip.infractions.length-1,serial:car.serial,released:false,actor:car};m.entries.push(entry);
 if(car.r72Key)m.lanes.set(car.r72Key,entry);else m.objects.set(car,entry);
}
function r72TrafficRecord(p,car){
 const m=r72TrafficContacts.get(p);return car.r72Key?m?.lanes.get(car.r72Key):m?.objects.get(car);
}
// Independent physical rear-end episode; old scenery cooldown is not
// evidence of duplicate contact with this particular traffic actor.
function r100FreshRearEnd(p,car,contact){
 if(!r100ActualRearEnd(contact))return false;
 const record=r72TrafficRecord(p,car);
 const sameActor=record&&record.serial===car.serial;
 const oldRearEnd=sameActor&&r100ActualRearEnd(trip.infractions[record.index]);
 return !oldRearEnd||record.released&&!trip.flags.hitLock;
}
function r72HoldTraffic(p,car){
 const record=r72TrafficRecord(p,car),c=trip.flags.r35Case,req=c&&!c.done?c:trip.flags.r38Pursuit?.pending,a=trip.flags.r52Crash;
 return !!(record&&!record.released&&record.serial===car.serial&&req?.r70VehicleOnly&&!req.r65Chasing&&req.r70VehicleRows?.includes(record.index)&&a&&['warning','waiting'].includes(a.phase));
}
// R73: release belongs to the actual involved vehicle until its next
// spawn, not a 20-second timer (A's signal/queue can exceed that timer).
function r73ReleaseTraffic(p,c){
 const m=r72TrafficContacts.get(p);
 for(const r of m?.entries||[])if(c.r70VehicleRows?.includes(r.index))r.released=true;
 if(m)m.recovery={x:p.x,s:p.s,freeSince:null};
}
function r72MayResume(p,car){
 const record=r72TrafficRecord(p,car);
 return !!(record&&record.serial===car.serial&&record.released);
}
function r73TrafficClearanceWait(p){
 const m=r72TrafficContacts.get(p),r=m?.recovery;
 if(!r||Math.hypot(p.x-r.x,p.s-r.s)>5){if(m)m.recovery=null;return false;}
 const front=r54CollisionCars(p).some(c=>{
  if(!r72MayResume(p,c)||cos(angleDiff(p.a,c.a??0))<.65)return false;
  const dx=c.x-p.x,ds=c.s-p.s,f=ds*cos(p.a)-dx*sin(p.a),l=dx*cos(p.a)+ds*sin(p.a);
  return f>0&&f<14&&abs(l)<2.3;
 });
 const atA=abs(p.x)<18&&abs(p.s-232)<30;
 const signalWait=atA&&(abs(cos(p.a))>.65?signalState.phase!==0||crossingBusy():signalState.crossPhase!==0);
 // The check may end during red. Only start the short recovery grace
 // once there is an open lane and a green signal, not at police release.
 if(front||signalWait){r.freeSince=null;return true;}
 r.freeSince??=trip.time;
 return trip.time-r.freeSince<7;
}
function r72Separation(p,car,q){
 if(!r72MayResume(p,car)||!q)return false;
 const dx=q.x-car.x,ds=q.s-car.s;
 if(dx*dx+ds*ds<1e-10||(car.x-p.x)*dx+(car.s-p.s)*ds<=0)return false;
 // A conservatively expanded clearance must not permanently pin a car
 // whose visible body is moving away from the existing bumper contact.
 // Never permit a new overlap or increased existing penetration.
 const old=carContactDepth(p,car),next=carContactDepth(p,{...q,mesh:car.mesh});
 return next<=0 || old>0&&next<old-1e-7;
}
function vacant(q,p){
 if(!roadFits(q)||r45Fixtures(q).some(o=>fixtureContactDepth(q,o)>-.035))return false;
 return !r54CollisionCars(p).some(o=>fixtureContactDepth(q,o)>-.075);
}
// Local recovery is explicit, bounded and collision-checked. It never jumps
// to a remote checkpoint, skips an intersection or leaves a police enclosure.
function r54RecoveryPose(p,q){
 if(!vacant(q,p))return false;
 const dist=Math.hypot(q.x-p.x,q.s-p.s),turn=angleDiff(q.a,p.a);
 if(dist>8||abs(turn)>.55)return false;
 const src={x:p.x,s:p.s,a:p.a};
 const near=[...r54CollisionCars(p).filter(c=>Math.hypot(c.x-p.x,c.s-p.s)<dist+8),...r45Fixtures(src,dist+7)];
 // If already overlapped, allow only decreasing overlap, never penetration
 // of a new collider. Intermediate body poses must remain in the drivable mask.
 const depth=near.map(o=>max(0,fixtureContactDepth(src,o)));
 let bad=0;
 const roadBad=q=>{let n=0;for(const f of [-2.42,0,2.42])for(const w of [-.95,.95]){
   if(!roadPointClear(q.x+w*cos(q.a)-f*sin(q.a),q.s+w*sin(q.a)+f*cos(q.a)))n++;
 }return n};
 bad=roadBad(src);
 if(bad&&dist>1.8)return false;
 const n=max(1,Math.ceil(dist/.16),Math.ceil(abs(turn)/.045));
 for(let i=1;i<=n;i++){
  const k=i/n,at={x:mix(src.x,q.x,k),s:mix(src.s,q.s,k),a:src.a+turn*k};
  const misses=roadBad(at);if(misses>bad)return false;bad=misses;
  if(near.some((o,j)=>{const d=max(0,fixtureContactDepth(at,o));if(d>depth[j]+1e-6)return true;depth[j]=d;return false;}))return false;
 }
 return true;
}
function r54FindRelief(p,localOnly=false){
 const forward=p.gear<0?-1:1,axis=p.a;
 // Prefer a small reverse clearance from the contacted geometry, rather
 // than rewarding a collision by shifting the car forward through it.
 for(const r of [.38,.65,.95,1.35,1.75]){
  const offsets=[0,.40,-.40,.8,-.8,PI/2,-PI/2];
  for(const da of offsets){
    const a=axis+da,dx=sin(a)*r*forward,ds=-cos(a)*r*forward;
    for(const yaw of [0,.14,-.14,.22,-.22]){
      const q={x:p.x+dx,s:p.s+ds,a:axis+yaw,turn:p.turn};
      if(r54RecoveryPose(p,q))return q;
    }
  }
 }
 if(localOnly)return null;
 // Last safe poses are merely a fallback on the same physical stretch.
 // The interpolated path must be legal and clear of every actual body.
 const history=p.safeRoad||[];
 for(let i=history.length-1;i>=0;i--){
   const q=history[i];
   if(q.leg!==trip.leg||q.turn!==p.turn||Math.hypot(q.x-p.x,q.s-p.s)>8)continue;
   if(r54RecoveryPose(p,q))return q;
 }
 return null;
}
function r54ApplyRelief(p,q,automatic){
 const gear=p.gear;
 Object.assign(p,{x:q.x,s:q.s,a:q.a,v:0,gas:0,brake:0,steer:0,gear,
   contact:false,blockTime:0,stuckReady:false,returning:false,guided:false,hold:0,commitCross:false,
   r54ReliefAt:p.time,r54AutoRelief:!!automatic});
 if(p.parkAssist)p.parkAssist=false;
 (p.r54Recoveries??=0);p.r54Recoveries++;
 // Keep itinerary, parking selection, leg, mode, and ledger intact.
 const h=p.safeRoad||[];p.safeRoad=h.filter(o=>Math.hypot(o.x-p.x,o.s-p.s)<12);
 if(automatic)flash('已腾出转向空间 · 可倒车或调整方向',1.6);
 return true;
}
function checkBlocked(p,prev,dt){
 if(auto||r31Autopilot.enabled)return;
 if(r54PoliceLocked(p)){p.blockTime=0;p.stuckReady=false;return;}
 const moved=Math.hypot(p.x-prev.x,p.s-prev.s),asking=!!(keys.KeyW||touchDrive.gas)&&!keys.KeyS&&!touchDrive.brake&&p.gear&&p.engine&&!p.hand;
 // Legal red, yielding and planned parking stops do not show a rescue
 // button. Actual physical contact can still have a clear backward path.
 const waiting=(!p.contact&&(loopR26.waitB(p)||loopR26.waitA(p)||loopR26.waitQueue(p)||loopR26.waitTraffic(p)||lawfulParkingYield(p)))||
   (!p.contact&&abs(p.x)<6&&p.s>163&&p.s<219&&signalState.phase!==0)||
   (!p.contact&&p.x>-40&&p.x<-14&&p.s>227&&p.s<237&&signalState.crossPhase!==0);
 const invalid=!roadFits(p),blocked=p.contact||invalid;
 const stuck=asking&&!waiting&&blocked&&moved<dt*.20;
 if(!stuck)p.blockTime=0;
 else p.blockTime=(p.blockTime||0)+dt;
 if(p.blockTime>1.55)p.stuckReady=true;
 if(moved>dt*.35||p.hand||!p.gear||waiting||(!blocked&&abs(p.v)>.2))p.stuckReady=false;
 // One automatic, small local clearance from static scenery. Traffic or
 // pedestrian contacts require the player's explicit recovery request.
 // Keep a cooldown to avoid repeatedly bouncing while accelerator is held.
 if(p.blockTime>=2.4&&(!p.r54ReliefAt||p.time-p.r54ReliefAt>6)&&
    (invalid||p.r54ContactKind==='road'||p.r54ContactKind==='fixture')&&!p.parkAssist&&!p.entry&&!p.parked&&!p.reverseOK){
   const q=r54FindRelief(p,true);
   if(q&&r54RecoveryPose(p,q)){r54ApplyRelief(p,q,true);return;}
   p.r54ReliefAt=p.time;
 }
 if(p.contact||p.parkAssist||invalid)return;
 // On departure from the mountain, retain a safe fallback before reaching the road.
 if(trip.leg===1&&p.reverseOK&&p.home&&vacant(p,p)&&p.safeRoad?.at(-1)?.leg!==1){
   (p.safeRoad??=[]).push({x:p.x,s:p.s,a:0,turn:true,leg:1});
 }
 if(inLot(p)||p.entry)return;
 const history=p.safeRoad??=[];
 const last=history.at(-1);
 if(last&&last.leg===trip.leg&&Math.hypot(last.x-p.x,last.s-p.s)<1.4)return;
 const f=navFrame(p);
 if(f.off>2.3||abs(angleDiff(p.a,f.heading))>.48)return;
 const q={x:p.x,s:p.s,a:f.heading,leg:trip.leg,turn:p.turn};
 if(!vacant(q,p))return;
 for(const side of [-1,1])if(!roadFits({...q,x:q.x+side*.36*cos(q.a),s:q.s+side*.36*sin(q.a)}))return;
 history.push(q);if(history.length>60)history.shift();
}
function recoverCar(p){
 if(!p.stuckReady||trip.ended||r54PoliceLocked(p))return false;
 const q=r54FindRelief(p,false);return !!(q&&r54RecoveryPose(p,q)&&r54ApplyRelief(p,q,false));
}
// R35: resolve scraping on the road envelope and real parked/moving car bodies.
// Positive depth means two oriented bumper rectangles intersect. A negative
// result is a real separation on at least one of the four SAT axes.
function carContactDepth(p,c){
 const ah=p.mesh?.halfL??(p===ai?2.45:2.42),aw=p.mesh?.halfW??(p===ai ? .96 : .92),bh=c.mesh?.halfL??(c===state?2.42:2.45),bw=c.mesh?.halfW??(c===state ? .92 : .96);
 const dx=c.x-p.x,ds=c.s-p.s;
 if(abs(dx)>ah+aw+bh+bw||abs(ds)>ah+aw+bh+bw)return -1;
 const aa=p.a,ba=c.a??0,rot=ba-aa,co=abs(cos(rot)),si=abs(sin(rot));
 return min(ah+bh*co+bw*si-abs(ds*cos(aa)-dx*sin(aa)),
  aw+bh*si+bw*co-abs(dx*cos(aa)+ds*sin(aa)),
  bh+ah*co+aw*si-abs(ds*cos(ba)-dx*sin(ba)),
  bw+ah*si+aw*co-abs(dx*cos(ba)+ds*sin(ba)));
}
// Circle vs oriented body; a pole does not become a phantom long box.
function fixtureContactDepth(p,c){
 if(c.w>0&&c.d>0)return carContactDepth(p,{...c,mesh:{halfL:c.d*.5,halfW:c.w*.5}});
 if(!c.r)return carContactDepth(p,c);
 const dx=c.x-p.x,ds=c.s-p.s,l=ds*cos(p.a)-dx*sin(p.a),w=dx*cos(p.a)+ds*sin(p.a);
 const qx=abs(w)-.92,qz=abs(l)-2.42;
 return c.r-(Math.hypot(max(qx,0),max(qz,0))+min(max(qx,qz),0));
}
// R63: collision roster matches actual visible pedestrian rigs, including
// passengers on both bus systems. Use world transforms and ancestor
// visibility, not the local coordinates of nested parking/traffic actors.
const r63PersonWorld=new T.Vector3(),r63PersonScale=new T.Vector3();
function r45NearbyPeople(p,range=7){
 const a=[],seen=new Set(),y=gradeY(-p.x)+garageDepth(-p.x,p.s)+loopR26.deckOffset(p.x,p.s);
 function add(root,kind='pedestrian',source='street'){
  if(!root||seen.has(root)||r62Incident.activeSource(root))return;
  for(let n=root;n;n=n.parent)if(!n.visible)return;
  if(!root.parent)return;
  seen.add(root);const q=root.parent===scene?root.position:root.getWorldPosition(r63PersonWorld);
  if(abs(q.x-p.x)>range||abs(q.z+p.s)>range||abs(q.y-y)>1.35)return;
  const scale=root.parent===scene?root.scale:root.getWorldScale(r63PersonScale);
  a.push({x:q.x,s:-q.z,y:q.y,r:kind==='bike'?.64:.32*sat(max(abs(scale.x),abs(scale.z)),.76,1.26),kind,a:root.rotation.y,root,source});
 }
 for(const w of walkers)add(w.person.root,'pedestrian','crosswalk');
 if(typeof lotWalkers!=='undefined')for(const m of lotWalkers)add(m.root,'pedestrian','parking');
 if(typeof beatOfficers!=='undefined')for(const {m} of beatOfficers)add(m.root,'pedestrian','officer');
 if(typeof bikeList!=='undefined')for(const b of bikeList)add(b.root,'bike','cycle');
 for(const w of idlePeople)add(w.m.root,'pedestrian','street');
 for(const w of bridgeStrollers)add(w.m.root,'pedestrian','bridge');
 for(const w of riverBankStrollers)add(w.m.root,'pedestrian','river');
 if(typeof gionCrowd!=='undefined'&&abs(p.x)<24&&p.s>135&&p.s<245)
  for(const w of gionCrowd.people)add(w.node?.g,'pedestrian','gion');
 if(typeof routeLife!=='undefined')for(const w of routeLife.activeRigs())add(w.rig.g,'pedestrian','route');
 if(typeof r31Stops!=='undefined')for(const root of r31Stops.activePeople())add(root,'pedestrian','bus-return');
 if(typeof trafficR14!=='undefined')for(const root of trafficR14.activePeople())add(root,'pedestrian','bus-city');
 return a;
}
// One actual subject, one collision episode; separate people are not
// suppressed by a global five-second cooldown. No record for a near miss.
let r63ImpactOwner=null,r63ImpactTimes=new WeakMap();
function r63PersonImpact(p,hit,spd){
 if(hit.kind==='r62-casualty'||spd<=.025||!hit.root||trip.ended||trip.mode==='demo')return false;
 if(r63ImpactOwner!==p){r63ImpactOwner=p;r63ImpactTimes=new WeakMap();}
 if(trip.time-(r63ImpactTimes.get(hit.root)??-Infinity)<5)return false;
 const row=incident(hit.kind==='bike'?'cyclistHit':'pedestrianHit',spd,{actualImpact:true,cause:hit.kind,impactX:hit.x,impactS:hit.s,personSource:hit.source,physicalEpisode:true});
 if(!row)return false;
 r63ImpactTimes.set(hit.root,trip.time);
 if(hit.kind==='pedestrian')r62Incident.impact(p,hit);
 error(hit.kind==='bike'?'注意避让自行车 · 已记录':'发生行人事故，请停车');
 return true;
}
function r45Fixtures(p,range=7){
 const y=gradeY(-p.x)+garageDepth(-p.x,p.s);
 const casualties=r62Incident.bodies(state).filter(q=>Math.hypot(q.x-p.x,q.s-p.s)<range);
 return [...r45Solid.near(p.x,p.s,y,range),...r45NearbyPeople(p,range),...casualties];
}
// Accept only a safe pose, or a genuine separation from an overlap an NPC
// created between ticks. Side-scrapes can keep moving parallel at contact;
// entering a vehicle body or crossing a wall is never made passable.
function resolveScrape(p,prev,near=[],arcOnly=false){
 const dx=p.x-prev.x,ds=p.s-prev.s,len=Math.hypot(dx,ds),desired=p.a;
 const a0=prev.a,da=desired-a0;
 const before=near.map(c=>fixtureContactDepth(prev,c));
 const clear=q=>roadFits(q)&&near.every((c,i)=>{
   const d=fixtureContactDepth(q,c),old=before[i];
   return d<=1e-6||(old>0&&d<old-1e-6);
 });
 const safe=q=>clear(q)&&clear({x:(q.x+prev.x)/2,s:(q.s+prev.s)/2,a:(q.a+a0)/2});
 p.x=prev.x;p.s=prev.s;p.a=a0;
 // Rare stale/out-of-bounds initial pose: fix only by a small road-valid
 // separating adjustment. Normal collisions never teleport the car.
 if(!roadFits(prev)){
   for(const r of [.012,.035,.075])for(let i=0;i<16;i++){
     const q={x:prev.x+r*sin(i*PI/8),s:prev.s+r*cos(i*PI/8),a:a0};
     if(clear(q)){Object.assign(p,q);p.v=0;return true}
   }
 }
 if(len<1e-7){p.v=0;return false}
 const angle=Math.atan2(dx,ds);
 // Include both world axes, NPC body tangents and evenly spaced nearby
 // forward travel directions. A projection is never longer than the input.
 const angles=[angle,0,PI/2,...near.flatMap(c=>[c.a??0,(c.a??0)+PI/2])];
 for(let i=1;i<=12;i++)angles.push(angle+i*PI/36,angle-i*PI/36);
 let best=null,bestProgress=0;
 for(const theta of (arcOnly?[]:angles)){
  const u=sin(theta),v=cos(theta),along=dx*u+ds*v;
  if(abs(along)<len*.30||abs(along)/len<bestProgress-1e-7)continue;
  for(const turn of [1,.5,0]){
   const q={x:prev.x+along*u,s:prev.s+along*v,a:a0+da*turn};
   const progress=abs(along)/len;
   if(progress<=bestProgress+1e-7||!safe(q))continue;
   best=q;bestProgress=progress;
  }
 }
 if(best){
   Object.assign(p,best);
   // Rubbing slows motion, but friction is distance-based; repeatedly
   // touching a kerb does not reset throttle or pin the car at zero.
   const speed=abs(p.v),loss=Math.exp(-.65*len*(1-bestProgress));
   p.v=Math.sign(p.v)*min(speed*loss,max(3.4,speed*Math.exp(-.8*len)));
   return true;
 }
 // A square-on impact may approach up to the first valid position, but not
 // beyond it. It stops; steer away, release or reverse to depart naturally.
 let low=0,high=1;
 for(let i=0;i<9;i++){
   const u=(low+high)/2,q={x:prev.x+dx*u,s:prev.s+ds*u,a:a0+da*u};
   if(safe(q))low=u;else high=u;
 }
 if(low>.001)Object.assign(p,{x:prev.x+dx*low,s:prev.s+ds*low,a:a0+da*low});
 p.v=0;return false;
}
function constraints(p, prev) {
  p.contact=false;
  p.r54ContactKind='';
  const allCars=r54CollisionCars(p);
  // Gather only nearby bodies before resolving the requested displacement;
  // the fallback candidate must satisfy road AND every nearby car at once.
  const near=[...allCars.filter(c=>abs(c.x-prev.x)<9&&abs(c.s-prev.s)<9),...r45Fixtures(prev)];
  const roadHit=!roadFits(p);
  const at=t=>({x:mix(prev.x,p.x,t),s:mix(prev.s,p.s,t),a:mix(prev.a,p.a,t)});
  const collides=(q,c)=>{const d=fixtureContactDepth(q,c),old=fixtureContactDepth(prev,c);return d>1e-6&&(old<=0||d>=old-1e-6);};
  let hit=near.find(c=>collides(p,c));
  // A person must actually contact the swept car before any intervening
  // wall/vehicle/edge. Do not let list order turn a genuine impact into a
  // generic scrape, nor count a person behind a physical obstruction.
  const human=c=>['pedestrian','bike','r62-casualty'].includes(c?.kind);
  const people=near.filter(human);
  if(people.length&&Math.hypot(p.x-prev.x,p.s-prev.s)>.00001){
   if(human(hit))hit=near.find(c=>!human(c)&&collides(p,c));
   const n=max(1,Math.ceil(Math.hypot(p.x-prev.x,p.s-prev.s)/.10),Math.ceil(abs(p.a-prev.a)/.035));
   for(let j=1;j<=n;j++){
    const q=at(j/n),h=people.find(c=>collides(q,c));
    if(!h)continue;
    // Refine the first contact on the segment, then verify that no earlier
    // solid body was reached; the final visual pose remains collision-safe.
    let lo=(j-1)/n,hi=j/n;
    for(let k=0;k<8;k++){const m=(lo+hi)/2;if(collides(at(m),h))hi=m;else lo=m;}
    const before=at(lo);
    if(!roadFits(before)||near.some(c=>!human(c)&&collides(before,c)))break;
    hit=h;Object.assign(p,at(hi));break;
   }
  }
  if(roadHit||hit){
    p.contact=true;
    const vehicleContact=!!hit&&allCars.includes(hit)&&!hit.isPolice;
    p.r54ContactKind=human(hit)?'person':roadHit?'road':hit?.isPolice?'police':vehicleContact?'vehicle':'fixture';
    if(human(hit)){
      const spd=abs(p.v);resolveScrape(p,prev,near,true);p.v=0;
      r63PersonImpact(p,hit,spd);
    }else{
      if(trip.flags.hitLock)trip.flags.touch=trip.time;
      const gameContact=!!hit?.isPolice&&!!trip.flags?.r35Case&&!trip.flags.r35Case.done;
      if(gameContact){if(abs(p.v)>.73&&p.cool<=0){p.cool=2.2;flash('警车接触 · 对抗中');}const fwd=(hit.s-prev.s)*cos(prev.a)-(hit.x-prev.x)*sin(prev.a);if(fwd*p.v>0&&abs(p.v)*3.6>=R92_RULE.hardImpact)r35Enforcement.r92PoliceImpact(p,abs(p.v)*3.6);}
      if(!gameContact){
        // A real oriented vehicle contact is separate from a prior scenery
        // rub. Do not let the global scrape cooldown suppress a newly
        // witnessed rear-end; do not charge the same held vehicle per tick.
        const actualImpact=!roadHit&&vehicleContact;
        const r70Contact=actualImpact?r70ContactEvidence(prev,p,hit):undefined;
        const rearEnd=r100ActualRearEnd({actualImpact,cause:'vehicle',r70Contact});
        const newRearEnd=rearEnd&&r100FreshRearEnd(p,hit,{actualImpact,cause:'vehicle',r70Contact});
        const ordinaryContact=!rearEnd&&abs(p.v)>(roadHit?1.3:.73)&&!trip.flags.hitLock;
        if(newRearEnd||ordinaryContact){
          const hv=Number.isFinite(hit?.v)?hit.v:0,ha=hit?.a??0;
          const relativeSpeed=actualImpact?3.6*Math.hypot(-p.v*sin(p.a)+hv*sin(ha),p.v*cos(p.a)-hv*cos(ha)):abs(p.v)*3.6;
          // Distinguish a forceful collision from a glancing edge rub at
          // normal forward speed. Use actual normal-directed game velocity.
          const roadFrame=r35Enforcement.frame(prev,true);
          const dx=hit?hit.x-prev.x:0,ds=hit?hit.s-prev.s:0,span=Math.hypot(dx,ds);
          const into=actualImpact?relativeSpeed:roadHit&&roadFrame?relativeSpeed*abs(sin(angleDiff(p.a,roadFrame.a))):span>.01?Math.max(0,3.6*p.v*(-dx*sin(p.a)+ds*cos(p.a))/span):relativeSpeed;
          const row=incident('hit',abs(p.v),{cause:roadHit?'road':vehicleContact?'vehicle':'fixture',actualImpact,r100FreshRearEnd:newRearEnd,r92HardContact:!actualImpact&&into>=R92_RULE.hardImpact,r92ImpactNormal:into,impactX:hit?.x,impactS:hit?.s,relativeSpeed,...(actualImpact?{r70Contact}:{})});
          if(actualImpact&&row)r72RememberTraffic(p,hit);
          error(roadHit?'轻擦路沿，请缓行':vehicleContact?'碰擦车辆，请留车距':'碰擦路边设施，请缓行');
        }
      }
      resolveScrape(p,prev,near,gameContact);
    }
  }
  // Evaluate actual forward stop-line entry after collision resolution.
  // The prior signal snapshot belongs to the same movement tick.
  r78SignalEntryA(p,prev);
  loopR26.violation(p,prev);
  if (p.s >= 221 && p.s < 238 && p.x < -8) p.turn = true;
}
function engageTurn(p) {
  if (!assisted || p.guided || !turnWindow(p) || p.hand || !p.engine) return;
  p.guided = true;
  if (p.indicator !== 1) turnLamp(1);
  flash('左转辅助已接入 · D 取消', 1.3);
}
// Analog touch axis, positive to the left. Single rate limiter on the actual rack.
const touchDrive={axis:0, wheel:false, gas:false, brake:false};
function mobileAxis(raw,v){
  const t=sat((abs(raw)-.05)/.95);
  return Math.sign(raw)*pow(t,1.22+.55*sat(abs(v)/13));
}
function rack(angle,target,dt){
  const opposite=angle*target<0;
  if(opposite)target=0;
  const returning=abs(target)<abs(angle);
  const diff=target-angle;
  const rate=returning?1.86:1.26;
  // Round the last few degrees without delaying initial input.
  const next=toward(angle,target,dt*min(rate,.052+abs(diff)*23));
  return abs(next-target)<.00012?target:next;
}
// R37: the touring/parking engine remains the established setup. Only a
// deliberately unassisted forward driver outside a lot gets the sport
// power curve. Posted limits are still handled by the existing rules.
function sportManual(p,full){
  return !full&&!auto&&!assisted&&!p.entry&&!p.home&&!p.parkAssist&&!p.guided&&
    p.gear>0&&p.engine&&!p.hand&&!trip.flags?.trapped&&!inLot(p);
}
function sportRackLimit(v,old,p){
  const speed=abs(v),sportGrip= Math.atan(2.97*6.1*r48Grip.factor(p,v)/max(1,speed*speed));
  return mix(old,min(old,sportGrip),ease(sat((speed-7.5)/4.5)));
}
function sportAcceleration(v,gas,brake,old,p){
  // Broad torque at road speed, declining power and quadratic air drag
  // The more responsive automatic transmission settles near 90 km/h.
  // There is no posted-limit or hard top clamp.
  // Preserve the original parking-speed response, including touch ramp.
  const grip=r48Grip.factor(p,v);
  const power=gas*5.65*(1-v/32)*r39Sport.torque(p)*(1-(1-grip)*.48)-(.25+.002*v*v)-brake*(2.7+6.4*brake)*grip;
  return mix(old,power,ease(sat((v-1.6)/4.4)));
}
function movePlayerStep(p,prev,dt){
  // At high speed, consume the same integrated velocity over small
  // increments. A fast frame cannot jump past a thin curb or car body.
  // Stop this tick at first contact; the next step can scrape/escape.
  const distance=abs(p.v)*dt;
  const count=Math.max(1,Math.ceil(distance/.65)),part=dt/count;
  let contact=false;
  for(let j=0;j<count;j++){
    const last=j===0?prev:{x:p.x,s:p.s,a:p.a,v:p.v};
    const da=(p.v/2.97)*Math.tan(p.steer)*part;
    p.x-=p.v*sin(p.a+da*.5)*part;
    p.s+=p.v*cos(p.a+da*.5)*part;
    p.a+=da;
    constraints(p,last);contact=contact||p.contact;
    if(contact||!p.v)break;
  }
  p.contact=contact;
}
function step(dt) {
  let p = state;
  if (paused || !p.go || p.finish || trip.ended || (typeof showingTour !== 'undefined' && showingTour))
    return;
  r106Hideout.preStep(p);
  r35Enforcement.validateResponse(p);
  if(r104PendingStop())r104StopInput();
  r31Autopilot.beforeStep(p);
  p.time += dt;
  p.cool -= dt;
  driveAI(dt);
  mobilePatrol(p, dt);
  trafficPosition(p, dt);
  if (typeof updateExtraTraffic === 'function') updateExtraTraffic(p, dt);
  hillMeetR24.update(p,dt);
  loopR26.tick(p);
  loopR26.updateTraffic(p,dt);
  const full = r31Autopilot.enabled,sport=sportManual(p,full);
  const touringLimit=0.619 / (1 + 0.0132 * p.v * p.v);
  let limit = sport?sportRackLimit(p.v,touringLimit,p):touringLimit,
    analog = mobileAxis(touchDrive.axis,p.v),
    manual = analog || (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0),
    control = full ? r31Autopilot.control(p, dt) : auto ? pilot(dt) : { gas: +!!keys.KeyW, brake: +!!keys.KeyS, steer: manual * limit };
  if(analog){
    p.guided=false;
    p.returning=true;
  }
  const steeringByHand=!!analog||!!p.returning;
  // 转向辅助仅在玩家主动确认左转时请求。踏板始终由玩家控制。
  if (!loopR26.branch(p) && !full && !auto && !p.home && assisted && p.gear > 0 && p.x > -129.5) {
    if (manual < 0 || p.x < -12 || p.s >= 234) p.guided = false;
    else if (!steeringByHand && manual > 0) engageTurn(p);
    if (p.guided) {
      control.steer = followCurve(p, roadPos(p.x, p.s));
      if (p.v > 4.55) {
        control.gas = 0;
        control.brake = max(control.brake, sat((p.v - 4.55) * 0.38));
      }
    }
    // 控制跟车时过高的相对速度，留出手动制动的距离。
    let gap = ai.d - roadPos(p.x, p.s);
    if (
      gap > 0 &&
      gap < 25 &&
      abs(p.x - ai.x) < 2.5 &&
      p.v > ai.v + max(0, (gap - 9) * 0.38) &&
      !p.turn
    ) {
      control.gas = 0;
      if (gap < 13 && p.v > ai.v + 1.4) control.brake = max(control.brake, 0.33);
    }
  }
  if (p.gear < 0 || !assisted || p.x <= -129.5) p.guided = false;
  if (!full && !auto && manual && p.parkAssist) {
    p.parkAssist = false;
    flash('已接管倒车方向');
  }
  if (!loopR26.branch(p) && !full && !auto && assisted && !p.home && !p.entry && p.x <= -129.5 && (!inLot(p) || p.x <= -LOT + 1)) {
    const d = -p.x,
      active =
        p.gear > 0 &&
        d < LOT + 22.75 &&
        abs(angleDiff(p.a, bearing(d))) < 0.91 &&
        abs(p.s - lineS(d)) < roadSpan(d);
    const down=p.gear>0&&d>=145&&d<926&&abs(angleDiff(p.a,bearing(d)+PI))<.88&&abs(p.s-downLineS(d))<roadSpan(d);
    const plan = p.parkAssist ? reverseControl(p) : active ? forwardControl(p) : down ? guideDown(p) : null;
    if (plan) {
      if (!manual && !steeringByHand) control.steer = plan.steer;
      const aid = p.parkAssist || inLot(p) ? pedal(p,plan) : cruisePedal(p,plan);
      control.gas = min(control.gas, aid.gas);
      control.brake = max(control.brake, aid.brake);
    }
  }
  if (!loopR26.branch(p) && !full && !auto && !p.home && assisted && p.x < -15 && p.x > -136 && p.gear > 0) {
    const dist = p.x - ai.x,
      gapSpeed = ai.v + max(0, dist - 10) * 0.39;
    // The westbound straight now uses the same curve preview as full
    // automatic driving rather than the legacy 18/34 km/h fixed section
    // caps. Drivers turning across the road still retain the conservative
    // old fallback; real following traffic and braking always win.
    const aligned=abs(angleDiff(p.a,PI/2))<.5&&abs(p.s-230)<3.6;
    const q=roadPos(p.x,p.s),gap=max(0,130+p.x),hillApproach=hillSpeed(130);
    const roadGoal=aligned?min(r45CurvePace(z=>pose(z).a,q,1,(a,b)=>abs(a-b),speedLimit(p)/3.6-.075,1.4),
      sqrt(hillApproach**2+2*.95*gap)):-p.x<72?9.6:5.05+4.55*(1-ease((-p.x-72)/28));
    const safe=min(roadGoal,dist>0&&dist<32?gapSpeed:15);
    const aid=cruisePedal(p,{goal:max(0,safe),steer:control.steer});
    control.gas=min(control.gas,aid.gas);
    control.brake=max(control.brake,aid.brake);
  }
  if (!full && !auto && p.entry) stopSteer(p, control, manual);
  if (!full && !auto && p.home) homeDrive(p, control, manual);
  if(!full&&!loopR26.branch(p))hillMeetR24.control(p,control);
  if(!full)loopR26.control(p,control,manual);
  r28Speed.govern(p,control);
  // R55: police never alter pedals; contact is resolved by the same vehicle integrator.
  if (p.hand || !p.engine || p.gear === 0 || (p.reverseOK && p.gear < 0 && assisted) || (trip.flags?.trapped&&!r35Enforcement.activeChase())) {
    control.gas = 0;
    control.brake = 1;
    p.gas = 0;
  }
  if(!full && !auto && keys.KeyS) {
    control.gas=0;
    p.gas=0;
  }
  const gentle=touchDrive.gas && !full && !auto && !p.entry && !p.home && !p.parkAssist;
  p.gas=toward(p.gas,control.gas,dt*(gentle&&control.gas>p.gas?(p.gear<0?1.05:1.27):3.6));
  p.brake = toward(p.brake, control.brake, dt * (control.brake ? (touchDrive.brake && !full && !auto ? 1.32 : 1.73) : 4.9));
  let prev = { x: p.x, s: p.s, a: p.a, v: p.v },
    v = abs(p.v);
  let accel =
    p.gas * (p.gear > 0 ? touringDriveForce(p,v) : 1.61*(1-v/4.2)) -
    (0.27 + 0.003 * v * v) -
    p.brake * (2.37 + 5.66 * p.brake);
  r39Sport.update(p,sport,dt);
  if(sport)accel=sportAcceleration(v,p.gas,p.brake,accel,p);
  p.v = p.gear * max(0, v + accel * dt);
  // R32: velocity always comes from engine, brake, drag and collisions.
  // The speed aid commands pedals above; manual driving has no posted-limit clamp.
  if (abs(p.v) < 0.025 && !control.gas) p.v = 0;
  // 无按键时只修正小幅偏航。入弯需玩家按键。
  let dest = control.steer;
  if (!loopR26.branch(p) && !full && !auto && !p.home && !p.entry && assisted && !inLot(p) && !manual && !p.guided && p.v > 0 && p.x > -129.5) {
    if (p.s < 218 && abs(p.a) < 0.238 && abs(p.x + 2) < 2.23)
      dest = sat((p.x + 2) * 0.071 - p.a * 0.77, -0.115, 0.115);
    if (p.x < -12 && abs(p.a - PI / 2) < 0.32)
      dest = sat((p.s - 230) * 0.081 - (p.a - PI / 2) * 0.83, -0.139, 0.139);
  }
  if (p.guided) dest = control.steer;
  // Reduce rack rate at higher speed; still retain immediate manual control.
  const rackDt=sport?dt*(1-.46*ease(sat((abs(p.v)-8)/7))):dt;
  if(steeringByHand&&!full&&!auto){
    p.steer=rack(p.steer,analog*limit,rackDt);
    if(!analog&&!p.steer)p.returning=false;
  }else p.steer = toward(p.steer, sat(dest, -limit, limit), rackDt * (manual ? 1.3 : 1.72));
  if(sport)p.steer=sat(p.steer,-limit,limit);
  loopR26.sampleEntrySignals(p);
  movePlayerStep(p,prev,dt);
  r48Grip.step(p,dt,sport);
  checkBlocked(p,prev,dt);
  checkParking(p, dt);
  journeyStep(p, dt, prev);
  if (
    !full && !auto &&
    !p.parkAssist &&
    p.indicator !== 0 &&
    abs(p.a - p.turnStart) > 1.16 &&
    abs(p.steer) < 0.105
  )
    p.indicator = 0;
  syncModels(dt);
}
function turnLamp(sign) {
  state.indicator = state.indicator === sign ? 0 : sign;
  state.turnStart = state.a;
  lastClick = -1;
}
function updateHUD() {
  let p = state,
    s = p.s;
  updateParkMap(p);
  syncTouchWheel(p);
  const albumSpot = window.kyotoGetOut?.syncButton(p) ?? null;
  const nav = navigate(p, albumSpot);
  showGuidance(p, nav, albumSpot);
  let tick = sin(((p.time + 0.001) * PI) / 0.39) > 0 ? p.indicator : 0;
  let sig = [
    p.x < -129 ? Math.round(-p.x * (p.x < -LOT + 1 ? 15 : 1)) : 0,
    Math.round(abs(p.v) * 3.6),
    p.gear,
    tick,
    Math.round(s),
    p.turn,
    p.finish,
    p.reverseOK,
    nav.head,
    nav.key,
    nav.detail,
    p.entry,
    p.leaving,
    Math.round(p.a * 28),
    Math.round(p.x * 2),
    p.home,
    Math.floor(trip.km * 100),
    Math.floor(trip.fuel * 100),
    p.hand,
    p.engine,
    trip.amount,
    trip.depositDeducted || 0,
    trip.visited.length,
    speedLimit(p),
    Math.round(r39Sport.rpm(p)/100), r39Sport.label(p),
    Math.round(p.gas*10), Math.round(p.brake*10), r48Grip.hud(p).load, r48Grip.hud(p).grip,
  ].join(',');
  // R44: limit CPU canvas redraw and texture upload when the dashboard is
  // not the main view and near B. Important gear/signal/parking/route changes
  // still update in the same render; screen HUD remains fully responsive.
  const pedalEdge=v=>v>=.995?'full':v<=.005?'off':'moving';
  const critical=[external,p.gear,r39Sport.label(p),tick,p.hand,p.engine,p.entry,p.leaving,p.home,p.finish,nav.head,nav.key,speedLimit(p),trip.amount,trip.depositDeducted,trip.visited.length,external?'':pedalEdge(p.gas),external?'':pedalEdge(p.brake)].join('|');
  const urgent=r44DashOwner!==p||critical!==r44DashCritical||p.time<r44DashTime;
  const nearB=touchDevice&&r43Budget.active;
  const interval=external?.50:nearB?.12:.068;
  if (urgent || (sig!==lastDash&&p.time-r44DashTime>=interval-1e-6)) {
    paintInstruments(p.v, p.gear, tick, s, p.turn);
    routeDisplay(p, nav);
    paintTravelDash(p);
    lastDash = sig;r44DashTime=p.time;r44DashCritical=critical;r44DashOwner=p;r44DashStats.updates++;
  }else if(sig!==lastDash)r44DashStats.skipped++;
  const speedText=String(Math.round(abs(p.v)*3.6)),gearText=r39Sport.label(p);
  if($('digit').textContent!==speedText)$('digit').textContent=speedText;
  if($('gear').textContent!==gearText)$('gear').textContent=gearText;
  travelHUD(p, nav);
  arrivalBar(p);
  $('outside').style.display = external && p.go && trip.mode === 'demo' ? 'block' : 'none';
  $('glassfilm').style.display = external ? 'none' : 'block';
  r36Hud.tick(p);
  r39Sport.view(p);
  r106Hideout.sync(p);
}
// Keep the accepted fixed follow camera. At higher manual road speeds only,
// slightly widen its angle for a more natural peripheral sense of motion.
// No camera shake, zoom jumps, blur or steering-dependent camera position.
function r37ViewFov(p, outside){
 const v=abs(p.v),basic=outside?sat(v/14)*2.8:sat(v/16)*1.4;
 const manual=v>14&&!assisted&&!auto&&!r31Autopilot.enabled&&p.gear>0&&!p.home&&!p.entry&&!p.parkAssist&&!p.guided&&!inLot(p);
 const extra=manual?ease(sat((v-14)/9))*(outside?5.5:2.5):0;
 // Optional sport lens opens a little more in a cleared low-follow
 // shot. The classic fixed camera and restricted-scene fallback keep
 // their accepted projection and position; no camera shake.
 const sporty=outside&&manual&&qualityMode!=='eco'&&!r71ReducedMotion.matches&&r50Camera.mode==='sport'&&r50Camera.stats.reason==='sport'&&r50Camera.stats.weight>0;
 const lens=sporty?4.8*ease(sat((v-14)/9))*r50Camera.stats.weight:0;
 return baseFov+basic+extra+lens;
}
function render(audioTime) {
  if(r43Recovering||context?.isContextLost())return;
  let p = state;
  r49Memory.begin(p);r43ApproachBudget(p);r43Budget.begin(p);
  const reversing=reverseR25.prepare(p);
  // Reserve scheduled mirror frames before lazy scene allocation.
  // Otherwise a prolonged construction queue could starve rear visibility.
  const mirrorCadence=r79Perf.mirrorCadence(reversing);
  const r61ReversePriority=touchDevice&&r43Budget.active&&reversing;
  const r61ReversePass=r61ReversePriority&&reverseR25.captureDue(p);
  const r43CabinPass=touchDevice&&r43Budget.active&&!external&&!r61ReversePriority&&(frames===0||frames%(reversing?24:mirrorCadence)===0);
  if(r61ReversePass)r43Budget.claim('reverse camera');
  else if(r43CabinPass)r43Budget.claim('cabin mirror');
  else if(touchDevice&&r40PoliceVisual.exteriorPreviewDue(p,external,reversing,frames,mirrorCadence))r43Budget.claim('exterior mirror');
  // A permanent low-detail landscape must precede optional streamed
  // shops; otherwise high-speed mobile driving can expose empty valleys
  // while every construction slot is consumed by closer decorations.
  if(startupR20.allowed&&typeof r95Scenery!=='undefined')r95Scenery.prime();
  streetAtmosR15.tick(p.time,driverCam);
  waterUniforms.clock.value = p.time;
  if (typeof foliageWind !== 'undefined') foliageWind.value = p.time;
  if (typeof skyUniforms !== 'undefined') skyUniforms.clock.value = p.time;
  if (typeof updateAirMotes === 'function') updateAirMotes(p);
  if (typeof updateRainFX === 'function') updateRainFX(p, lastFrameDt);
  if (typeof updateWipers === 'function') updateWipers(p.time);
  if (typeof updateBankWalkers === 'function') updateBankWalkers(p.time);
  if (typeof updateRiverBirds === 'function') updateRiverBirds(p.time);
  if (typeof updateSunShadow === 'function') updateSunShadow(p, frames === 0 || (streetAtmosR15.stats.mix<1 && frames%12===0));
  updateHUD();
  soundMix(p, paused, external, audioTime);
  let cam = driverCam,
    root = player.root;
  const onR28Loop=loopR26.branch(p)&&p.x<-47&&p.s>centerS(-p.x)+8;
  for (let { g, x, z, d } of blocks)
    r79OldFade(g,!onR28Loop,Math.hypot(p.x - x, p.s + z),d);
  opposite.root.visible = Math.abs(opposite.root.position.z + p.s) < 76;
  lead.root.visible = !ai.gone && Math.hypot(ai.x - p.x, ai.s - p.s) < 113;
  skyline.visible = p.s < 200 && p.x > -225;
  cityGroup.visible = !onR28Loop&&p.x > -315;
  hillView(p);
  updateLots(p);
  loopR26.update(p);
  updatePatrol(p);
  r35Enforcement.renderSupport(p);
  r40PoliceVisual.update(p,external,reversing);r41RoadFeedback.render(p);r48Grip.render(p);const r40RearView=r40PoliceVisual.rearMirrorActive();

  player.cloak.visible = external;
  cockpit.visible = true;
  r62Incident.updateArrest(p);
  occupant.visible = external&&!r62Incident.driverOutside();
  if (
    !external && !r61ReversePriority &&
    !(touchDevice&&r43Budget.active&&r43Budget.stats.frameJobs&&r43Budget.kind!=='cabin mirror'&&!reversing) &&
    (frames === 0 || (reversing ? frames % 24 === 0 : ((abs(p.v) > 0.03 || r40RearView || frames % 23 === 0) && frames % mirrorCadence === 0)))
  ) {
    player.root.visible = false;
    // One offscreen rear-view pass per scheduled mirror update. The two
    // real camera angles alternate rather than doubling sustained GPU cost.
    const mirrorAndCenter = typeof centerMirrorTarget!=='undefined';
    const useCenter = mirrorAndCenter && (r40RearView?r40PoliceVisual.preferCenter(frames,reversing?24:mirrorCadence):Math.floor(frames/(reversing?24:mirrorCadence))%2===0);
    const drawMirror=(centre)=>{
      const mc=centre?centerMirrorCam:mirrorCam,rt=centre?centerMirrorTarget:mirrorTarget;
      mc.position.set(centre?0:1.062,centre?1.39:1.031,centre?.26:-.51)
        .applyAxisAngle(V(0,1,0),p.a).add(root.position);
      mc.rotation.set((centre?-.045:-.079)-incline(-p.x)*sin(p.a),p.a+PI+(centre?0:.093),0,'YXZ');
      sky.position.copy(mc.position);renderer.setRenderTarget(rt);
      const pendingShadow=renderer.shadowMap?.needsUpdate;
      if(renderer.shadowMap)renderer.shadowMap.needsUpdate=false;
      try{renderer.render(scene,mc);}finally{if(renderer.shadowMap)renderer.shadowMap.needsUpdate=pendingShadow;}
    };
    drawMirror(useCenter);if(frames===0&&mirrorAndCenter&&!(touchDevice&&r43Budget.active))drawMirror(!useCenter);
    renderer.setRenderTarget(null);
    player.root.visible = true;
  }
  if(external)r40PoliceVisual.refreshExterior(p,root,frames,mirrorCadence);
  if (external) {
    // 正对车顶正后方追尾视角（去除斜向偏角，彻底避免贴边行车时镜头被路侧树木遮挡）
    const a = p.a;
    let r = p.x < -130 ? 5.15 : 5.75;
    let backing = p.gear < 0 && -p.x > LOT - 2;
    cam.position.set(r * sin(a), backing ? 6.2 : 3.22, r * cos(a)).add(root.position);
    if (backing) cam.position.z = min(cam.position.z, -LOT_S + 14.6);
    if (abs(-p.x - 65) < 20.5 && p.s < 228.5) {
      cam.position.x = sat(cam.position.x, -83.9, -46.1);
      cam.position.z = min(cam.position.z, -211.9);
      if (cam.position.z > -222.2 || garageDepth(-p.x, p.s) < -0.25)
        cam.position.y = min(cam.position.y, 1.48);
    } else if (garageDepth(-p.x, p.s) < -0.25) cam.position.y = min(cam.position.y, 1.41);
    cam.lookAt(root.position.clone().add(V(-2.4 * sin(p.a), backing ? 0 : 1.08, -2.4 * cos(p.a))));
    r50Camera.apply(p,cam,root.position,backing,lastFrameDt);
    r40PoliceVisual.interceptionShot(p,cam,root.position,lastFrameDt);
    r62Incident.camera(p,cam,root.position);r62Incident.arrestCamera(p,cam,root.position);
    r106Hideout.view(cam,p);
  } else {
    r50Camera.reset();
    cam.position
      .set(0.345, 1.221 + 0.0009 * sin(p.time * 13) * min(1, abs(p.v)), 0.39)
      .applyAxisAngle(V(0, 1, 0), p.a)
      .add(root.position);
    cam.rotation.set(
      -0.122 +
        garagePitch(-p.x, p.s) * cos(p.a) * 0.82 +
        incline(-p.x) * sin(p.a) * 0.82 +
        pitch -
        0.012 * p.brake +
        0.004 * p.gas,
      p.a + yaw,
      0.003 * p.steer * p.v,
      'YXZ',
    );
  }
  // R97: exterior camera is metres from the vehicle. A 12cm near plane
  // instead of 3.5cm gives the far road markings substantially more depth
  // precision, without changing FOV or pose. Cabin retains its old near clip.
  const nearClip=external?.12:.035;
  if(Math.abs(cam.near-nearClip)>.001){cam.near=nearClip;cam.updateProjectionMatrix();}
  sky.position.copy(cam.position);
  // 轻微随车速呼吸的电影感视野（加速更有速度感，停车平滑回正）
  const targetFov = r37ViewFov(p, external);
  if (abs(cam.fov - targetFov) > 0.04) {
    cam.fov = mix(cam.fov, targetFov, 1-Math.exp(-sat(lastFrameDt,.008,.1)*7));
    cam.updateProjectionMatrix();
  }
  if(startupR20.allowed){
    // Only optional visual detail is budgeted. Don't change the driving,
    // enforcement, route-life roster or collision/controller inputs.
    const sceneBudget=r97SceneBudget();
    if(qualityMode==='high')sceneDetails.update(true,cam);
    gionPilot.update(qualityMode==='high',cam);
    trafficArt.update(qualityMode==='high'&&sceneBudget>=1?'standard':qualityMode,cam);
    routeLife.update(qualityMode,cam,p);
    r28Speed.update(p);
    if(typeof r28Commerce!=='undefined'&&r28Commerce.update)r28Commerce.update(p, lastFrameDt);
    if(typeof r28Nature!=='undefined'&&r28Nature.update)r28Nature.update(p);
    if(typeof r28Landmarks!=='undefined'&&r28Landmarks.update)r28Landmarks.update(p);
    landmarksR22.update(qualityMode,cam,p);
    streetAtmosR15.update(qualityMode,cam);
    cinematicArt.update(qualityMode);
  }
  nightR19.update(qualityMode,cam);
  if(typeof r97CullGlows==='function')r97CullGlows(cam);
  artStatus.update();
  if(reversing)reverseR25.capture(p);
  r62Incident.render(p);
  cinema.draw(cam);
  r40PoliceVisual.drawExterior();
  if(reversing)reverseR25.draw(p);
  if (window._captureArrestSnap) r61ImpoundSnapshot(p);
  syncWheelHorn();
  r49Memory.sweep();
  frames++;
}
const _hornPos = V();
function syncWheelHorn() {
  const hb = $('wheelHorn');
  if (!hb) return;
  const show =
    !external &&
    !paused &&
    !state.finish &&
    !trip.ended &&
    !document.body.classList.contains('album-open') &&
    !document.querySelector('dialog[open]');
  hb.hidden = !show;
  if (!show) return;
  wheel.updateWorldMatrix(true, false);
  _hornPos.set(0, 0, 0.03).applyMatrix4(wheel.matrixWorld).project(driverCam);
  if (_hornPos.z > 1) {
    hb.hidden = true;
    return;
  }
  const sz = typeof kyotoLogicalSize === 'function' ? kyotoLogicalSize() : { w: innerWidth, h: innerHeight };
  const px = (_hornPos.x * 0.5 + 0.5) * sz.w;
  const py = (-_hornPos.y * 0.5 + 0.5) * sz.h;
  hb.style.left = px.toFixed(1) + 'px';
  hb.style.top = py.toFixed(1) + 'px';
}
function start() {
  if (!recording) audioStart();
  if (!state.go) {
    $('start').inert = true;
    state.depart = state.time;
    state.go = true;
    $('start').style.opacity = 0;
    $('help').disabled = true;
    $('demo').disabled = true;
    if ($('difficultyBtn')) $('difficultyBtn').disabled = true;
    if (!recording && typeof startJapaneseBgm === 'function') startJapaneseBgm(false, true);
    if (!recording && typeof ATMOS_PRESETS !== 'undefined' && ATMOS_PRESETS[currentAtmos]) {
      setTimeout(() => {
        const cfg = ATMOS_PRESETS[currentAtmos];
        if (cfg && state?.go && !paused) {
          const extra = isRainR21() ? ' · 雨刮与车灯已自动开启' : '';
          flash((cfg.icon || '🌤') + ' 京都：' + seasonR21.name + ' · ' + cfg.short + extra + '（U切时段，菜单选季节）', 2.6);
        }
      }, 2600);
    }
  }
}
function toggleMenu(value) {
  if(value&&r104PendingStop())return flash('请等候交警到场完成结算',1.5);
  if(value&&trip.ended)return r104ShowEnding();
  if (value === paused) return;
  paused = value;
  keys = {};
  if (paused) {
    if(typeof r104CancelRefuel==='function')r104CancelRefuel();
    r40PoliceVisual.hideExterior('menu');
    const hadReverse=reverseR25.state.active;reverseR25.hide();if(hadReverse)render();
    r31Autopilot.syncUI();
    $('endRunMenu').hidden=!state.go||trip.mode==='demo'||!!trip.ended;
    $('panel').showModal();
    r96ResolutionInfo(true);
    $('panel').scrollTop = 0;
    saveTrip();
  } else $('panel').close();
  soundMix(state, paused, external);
}
function soundToggle() {
  const wasInactive = !ac || ac.state !== 'running';
  audioStart();
  if (wasInactive && !muted) {
    // 首次点「声音」时若此前受限于浏览器静音策略尚未真正出声，直接保持开启并播确认提示音
    muted = false;
  } else {
    muted = !muted;
  }
  $('wave').setAttribute('d', muted ? 'm16 9 6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14');
  if (muted && typeof stopAllAudioNow === 'function') stopAllAudioNow();
  soundMix(state, paused, external);
  if (typeof window.refreshMusicPickerUI === 'function') window.refreshMusicPickerUI();
  if (!muted) {
    if (typeof playSoundChime === 'function') playSoundChime();
    flash('声音已开启', 2.4);
  } else {
    flash('已静音', 1.5);
  }
}
function cameraToggle() {
  drag = null;
  external = !external;
  yaw = pitch = 0;
  frames = 0;
  flash(external ? r50Camera.status() : '车内视角', 1.7);
}
function setAssist(on, silent = false) {
  assisted = !!on;
  $('assist').checked = assisted;
  const b = $('assistBtn');
  if (b) {
    b.classList.toggle('on', assisted);
    b.setAttribute('aria-pressed', String(assisted));
    b.lastElementChild.textContent = assisted ? '辅助开' : '辅助关';
  }
  if (!assisted) state.parkAssist = false;
  state.guided = false;
  r31Autopilot.syncUI();
  lastHUD = '';
  if (!silent)
    flash(assisted ? '驾驶辅助开启' : '手动驾驶', 2.1);
}
function assistToggle(fromButton=false) {
  if(r31Autopilot.enabled){r31Autopilot.takeover();if(!fromButton)setAssist(true);return;}
  setAssist(!assisted);
}
addEventListener('keydown', (e) => {
  let k = e.code;
  if (e.repeat) return;
  if(r104PendingStop())return;
  if (shortcutKey(k)) return;
  if (travelKey(e)) return;
  if (k === 'Escape') {
    e.preventDefault();
    if ($('panel').open) toggleMenu(false);
    return;
  }
  if (paused) return;
  if (k === 'KeyC') cameraToggle();
  if (k === 'KeyV') assistToggle();
  if (k === 'KeyU' && typeof cycleAtmosphere === 'function') cycleAtmosphere();
  if (k === 'Space' && typeof triggerHorn === 'function') {
    e.preventDefault();
    triggerHorn(state);
    return;
  }
  if (k === 'KeyF') yaw = pitch = 0;
  if (k === 'KeyM') soundToggle();
  if (k === 'KeyX' && typeof nextBgmTrack === 'function') {
    audioStart();
    nextBgmTrack(true);
    return;
  }
  if (state.finish || trip.ended) return;
  if (trip.flags?.trapped&&!r35Enforcement.activeChase()) {
    if (['KeyW', 'KeyR', 'KeyA', 'KeyD'].includes(k)) flash('请停稳', 1.8);
    return;
  }
  if (['KeyR','KeyW','KeyS','KeyA','KeyD'].includes(k)) r31Autopilot.takeover();
  if (k === 'KeyW' && (state.hand || !state.engine || state.gear === 0)) {
    flash(!state.engine ? '按 I 启动发动机' : state.hand ? '按 B 松开手刹' : '按 P 切换 D 挡');
    return;
  }
  if (['KeyR', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyQ', 'KeyE'].includes(k)) {
    start();
    if (auto) {
      if (trip.mode === 'demo') trip.mode = 'free';
      auto = false;
      state.turnStart = state.a;
      flash('已接管驾驶');
    }
    if (k === 'KeyW' && state.viewGarden) {
      yaw = pitch = 0;
      state.viewGarden = false;
      noticeUntil = 0;
      r36Hud.clear('notice');
    }
    keys[k] = true;
    // 屏幕按钮或按键的按下和抬起即使落在同一帧也会生效。
    if (k === 'KeyA') engageTurn(state);
    if (k === 'KeyD') state.guided = false;
    if (k === 'KeyQ' || k === 'KeyE') turnLamp(k === 'KeyQ' ? 1 : -1);
    if (k === 'KeyR') {
      if (!state.gear) flash('按 P 退出驻车挡');
      else shift(state);
    }
  }
});
addEventListener('keyup', (e) => (keys[e.code] = false));
addEventListener('blur', () => {
  releaseDriveKeys();
  keys = {};
  drag = null;
});
screenEl.onpointerdown = (e) => {
  if (phoneGestureActive()) return;
  if (external) {
    if (!recording) audioStart();
    return;
  }
  {
    const pt = typeof mapPointerEvent === 'function' ? mapPointerEvent(e) : { x: e.clientX, y: e.clientY };
    drag = [pt.x, pt.y];
  }
  screenEl.setPointerCapture(e.pointerId);
  if (!recording) audioStart();
};
screenEl.onpointermove = (e) => {
  if (phoneGestureActive() || external || !drag || !screenEl.hasPointerCapture(e.pointerId)) return;
  {
    const pt = typeof mapPointerEvent === 'function' ? mapPointerEvent(e) : { x: e.clientX, y: e.clientY };
    yaw = sat(yaw - (pt.x - drag[0]) * 0.004, -1.52, 1.52);
    pitch = sat(pitch - (pt.y - drag[1]) * 0.003, -0.38, 0.3);
    drag = [pt.x, pt.y];
  }
};
screenEl.onlostpointercapture = () => (drag = null);
screenEl.oncontextmenu = (e) => e.preventDefault();
screenEl.ondblclick = () => {
  yaw = pitch = 0;
};
// Only an uninterrupted tap that begins and ends on the same button opens settings.
// Ignore delayed compatibility clicks, including those retargeted after a drag.
function bindSettings(buttons) {
  let tap = null;
  const down = new Set();
  const clear = () => { tap = null; down.clear(); };
  const inside = (e,b) => {
    const r = b.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right &&
      e.clientY >= r.top && e.clientY <= r.bottom;
  };
  const valid = e => tap && e.pointerId === tap.id && !tap.button.disabled &&
    Math.hypot(e.clientX-tap.x,e.clientY-tap.y) <= 9 && inside(e,tap.button);
  addEventListener('pointerdown', e => {
    down.add(e.pointerId);
    tap = null;
    const button = buttons.find(b => b.contains(e.target));
    if (!button || phoneGestureActive() || paused || document.hidden || button.disabled || !e.isPrimary || e.button !== 0 ||
        down.size !== 1 || !inside(e,button)) return;
    tap = {button,id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};
  },true);
  addEventListener('pointermove', e => {
    if (tap && !valid(e)) tap = null;
  },true);
  addEventListener('pointercancel', e => { down.delete(e.pointerId); tap = null; },true);
  addEventListener('pointerup', e => {
    down.delete(e.pointerId);
    const open = valid(e) && !phoneGestureActive() && !down.size && e.timeStamp-tap.time < 650 &&
      tap.button.contains(e.target);
    tap = null;
    if (open) toggleMenu(true);
  },true);
  for (const b of buttons) {
    b.onkeydown = e => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      if (e.target !== b || document.activeElement !== b) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat && !down.size) toggleMenu(true);
    };
    b.onclick = e => e.preventDefault();
  }
  addEventListener('blur',clear);
  addEventListener('pagehide',clear);
  document.addEventListener('visibilitychange',clear);
}
bindSettings([$('menu'),$('help')]);
$('closeSettings').onclick = () => toggleMenu(false);
$('sound').onclick = soundToggle;
$('camera').onclick = cameraToggle;
if ($('assistBtn')) $('assistBtn').onclick = () => assistToggle(true);
if ($('atmosBtn') && typeof cycleAtmosphere === 'function') $('atmosBtn').onclick = cycleAtmosphere;
if ($('nextTrackBtn')) {
  $('nextTrackBtn').onclick = () => {
    audioStart();
    if (muted) {
      muted = false;
      $('wave').setAttribute('d', 'M16 8q4 4 0 8m3-11q7 7 0 14');
    }
    if (typeof nextBgmTrack === 'function') nextBgmTrack(true);
  };
}
window.refreshMusicPickerUI = function () {
  if (typeof getBgmState !== 'function') return;
  const st = getBgmState();
  const listEl = $('musicTrackList');
  const nowEl = $('musicNowLabel');
  if (nowEl) {
    const cur = st.tracks[st.current];
    nowEl.textContent = cur
      ? (st.muted ? '已静音 · ' : st.userPaused ? '已暂停 · ' : '正在播放：') + '《' + cur.name + '》 (' + cur.kind + ')'
      : '点击下方曲目即可开始播放';
  }
  const pBtn = $('musicPauseBtn');
  if (pBtn) {
    pBtn.textContent = st.userPaused || st.muted ? '▶ 播放' : '⏸ 暂停';
  }
  if (listEl) {
    listEl.innerHTML = st.tracks
      .map(
        (tr, idx) =>
          '<button type="button" class="music-row' +
          (idx === st.current ? ' active' : '') +
          '" data-track="' +
          idx +
          '">' +
          '<span class="mr-idx">' +
          (idx === st.current ? '♪' : String(idx + 1).padStart(2, '0')) +
          '</span>' +
          '<span class="mr-name">' +
          tr.name +
          '</span>' +
          '<span class="mr-tag">' +
          tr.kind +
          '</span>' +
          '<span class="mr-dur">' +
          tr.dur +
          '</span>' +
          '</button>',
      )
      .join('');
  }
};
if ($('musicBtn') && $('musicDialog')) {
  const mDlg = $('musicDialog');
  $('musicBtn').onclick = () => {
    audioStart();
    window.refreshMusicPickerUI();
    if (!mDlg.open) mDlg.showModal();
  };
  if ($('musicCloseBtn')) $('musicCloseBtn').onclick = () => mDlg.close();
  if ($('musicPauseBtn')) {
    $('musicPauseBtn').onclick = () => {
      if (typeof toggleBgmPause === 'function') toggleBgmPause();
    };
  }
  if ($('musicNextBtn')) {
    $('musicNextBtn').onclick = () => {
      if (typeof nextBgmTrack === 'function') nextBgmTrack(true);
    };
  }
  if ($('musicTrackList')) {
    $('musicTrackList').onclick = (e) => {
      const btn = e.target.closest('[data-track]');
      if (!btn || typeof selectBgmTrack !== 'function') return;
      selectBgmTrack(Number(btn.dataset.track), true);
    };
  }
  mDlg.onclick = (e) => {
    if (e.target === mDlg) mDlg.close();
  };
}
if ($('wheelHorn')) {
  $('wheelHorn').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('wheelHorn').onclick = (e) => {
    e.stopPropagation();
    if (typeof triggerHorn === 'function') triggerHorn(state);
  };
}
document.querySelectorAll('.season-row [data-season]').forEach(b=>{b.onclick=()=>seasonR21.set(b.dataset.season,true);});
seasonR21.sync();
seasonR21.applyFoliage(null);
document.querySelectorAll('.atmos-row [data-atmos]').forEach((b) => {
  b.onclick = () => typeof applyAtmosphere === 'function' && applyAtmosphere(b.dataset.atmos, true);
});
$('resume').onclick = () => {
  toggleMenu(false);
  audioStart();
};
$('again').onclick = $('reset').onclick = newDrive;
if ($('impoundRestartBtn')) {
  $('impoundRestartBtn').onclick = r104Replay;
}
if ($('impoundReportBtn')) {
  $('impoundReportBtn').onclick = () => {
    if (typeof openReport === 'function') openReport();
  };
}
$('demo').onclick = $('watch').onclick = () => {
  if(r35Enforcement.activeFlight()||state.go&&!trip.ended&&trip.mode!=='demo')return r104RequestEnd();
  if(trip.ended)return r104ReturnMenu();
  toggleMenu(false);
  audioStart();
  reset(true);
};
for (const id of Object.keys(qualityModes)) {
  $(id).onclick = () => {
    if (!context) return;
    if (id !== qualityMode) {
      qualityMode = id;
      high = id !== 'eco';
      resize(); r96ResolutionInfo(true);
    }
    try { localStorage.setItem(qualityKey, id); } catch {}
  };
}
$('panel').oncancel = (e) => {
  e.preventDefault();
  toggleMenu(false);
};
addEventListener('resize', () => { if(!window.kyotoViewportHeld?.()) resize(); });
function advance(duration) {
  let n = Math.ceil(duration * 100);
  for (let i = 0; i < n; i++) step(duration / n);
}
$('assist').onchange = () => { const on=$('assist').checked; if(r31Autopilot.enabled)r31Autopilot.takeover();setAssist(on, true); };
$('autoDriveR31').onchange=()=>r31Autopilot.setEnabled($('autoDriveR31').checked);
$('r31OutboundRoute').onchange=()=>r31Autopilot.setRoute($('r31OutboundRoute').value);
// Safari may restore a lost WebGL context without reloading the page.
// Pause physics and sounds while it is unavailable, don't open the menu or
// drop journey records. A whole-tab OS kill cannot be recovered here.
let r43Recovering=false,r43RecoveryNotice=null,r43AudioWasRunning=false;
if(context){
 screenEl.addEventListener('webglcontextlost',e=>{
  e.preventDefault();r43Recovering=true;
  try{if(r49Memory.apple&&state?.go&&!trip.ended){localStorage.setItem('kyoto.r49.lastCorridor',JSON.stringify({at:Date.now(),x:state.x,s:state.s,phase:'webgl-context-loss'}));saveTrip();}}catch{}
  r43AudioWasRunning=typeof ac!=='undefined'&&ac?.state==='running';
  if(typeof stopAllAudioNow==='function')stopAllAudioNow();
  if(!r43RecoveryNotice){
   r43RecoveryNotice=document.createElement('div');r43RecoveryNotice.setAttribute('role','status');
   Object.assign(r43RecoveryNotice.style,{position:'fixed',left:'50%',top:'42%',transform:'translate(-50%,-50%)',zIndex:'1000',background:'rgba(20,30,28,.87)',color:'white',padding:'12px 18px',borderRadius:'8px',fontSize:'14px',textAlign:'center',pointerEvents:'none'});
   document.body.appendChild(r43RecoveryNotice);
  }
  r43RecoveryNotice.textContent='画面暂时中断，车辆已暂停，正在恢复…';
 });
 screenEl.addEventListener('webglcontextrestored',()=>{
  if(!r43Recovering)return;
  // Recover with a smaller GPU budget for the remainder of this session.
  // The saved preference is not overwritten, and menu remains available.
  qualityMode=qualityMode==='high'?'standard':'eco';high=qualityMode!=='eco';
  appliedQuality=undefined;r43Recovering=false;resize();
  r43RecoveryNotice?.remove();r43RecoveryNotice=null;
  if(r43AudioWasRunning&&!paused&&typeof ac!=='undefined'&&ac)ac.resume().catch(()=>{});
  r43AudioWasRunning=false;
  if(state){flash('画面已恢复',2);render();}
 });
}
let prev = performance.now(),
  lastFrameDt = 0.016;
function tick(t) {
  const rawMs=t-prev;
  let dt = sat(rawMs / 1000, 0, context ? 0.124 : 0.22);
  lastFrameDt = dt;
  prev = t;
  if (document.hidden || r43Recovering || context?.isContextLost()) {r79Perf.suspend();requestAnimationFrame(tick);return;}
  if ((paused || trip.ended) && el('getOut')?.hidden === false) updateHUD();
  if(context&&!paused&&state?.go&&!showingTour&&!trip.ended)r79Perf.observe(rawMs,t);
  else r79Perf.suspend();
  if (trip.ended) {
    reverseR25.hide();
    arrivalBar(state);
    $('driverBar').hidden = true;
    $('quickKeys').hidden = true;
    // 若因违停被交警扣车结束，继续实时渲染 3D 现场让警灯爆闪、警官走至车窗旁
    if (!paused && !showingTour && typeof impoundScene !== 'undefined' && impoundScene.active) {
      state.time += dt;
      waterUniforms.clock.value = state.time;
      if (typeof foliageWind !== 'undefined') foliageWind.value = state.time;
      if (typeof skyUniforms !== 'undefined') skyUniforms.clock.value = state.time;
      render();
    }
  }
  if (!paused && !showingTour && !trip.ended) {
    if (!state.go || state.finish) {
      state.time += dt;
      waterUniforms.clock.value = state.time;
      if (typeof foliageWind !== 'undefined') foliageWind.value = state.time;
      if (typeof skyUniforms !== 'undefined') skyUniforms.clock.value = state.time;
      bikes.forEach((b) => b(state.time));
      if (!state.go) state.clock = -1;
    } else advance(dt);
    render();
  }
  requestAnimationFrame(tick);
}
// 固定街区、山脊和树木只计算一次世界矩阵，材质和几何精度保持不变。
scene.updateMatrixWorld(true);
scene.matrixAutoUpdate = false;
cityGroup.matrixAutoUpdate = false;
for (const { g } of [...blocks, ...hillParts]) g.matrixWorldAutoUpdate = false;
for (const lot of forecourts) {
  lot.root.matrixAutoUpdate = false;
  lot.root.children[0].matrixWorldAutoUpdate = false;
}
window.kyotoBoot?.setPhase('设置视口与场景');
resize();
if (typeof applyAtmosphere === 'function') applyAtmosphere('day', false);

window.kyotoBoot?.setPhase('初始化驾驶状态');
reset();
window.kyotoBoot?.setPhase('渲染首帧');
render();
// The cover is cleared by kyotoBoot.finish() after first render and the
// input/album scripts are installed; police art is prioritized by the
// background queue and no longer controls first-playable time.
window.kyotoBoot?.setPhase('初始化本地记录');
journalInit();
window.kyotoBoot?.markCoreReady();
if (!recording) requestAnimationFrame(tick);

// R90 opt-in device QA. The normal game does not fetch or run diagnostics.
if(!recording&&new URLSearchParams(location.search).get('qaFPS')==='1'){
  const qa=document.createElement('script');qa.src='./r90-qa-fps.js';
  document.head.appendChild(qa);
}
