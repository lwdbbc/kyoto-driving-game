'use strict';
// R25: a real rear-facing camera in the existing WebGL scene. Low-resolution
// GPU target + lightweight compositor; no new canvas WebGL context/readback.
// All guidance follows the existing reverse bicycle model, never steers.
const reverseR25=(()=>{
  const panel=document.getElementById('reversePanel'),lines=document.getElementById('r25Lines');
  const g=lines.getContext('2d'),size=new T.Vector2(),vp=new T.Vector4(),sc=new T.Vector4();
  const cam=new T.PerspectiveCamera(74,16/9,.045,105),quadCam=new T.Camera();
  const state={captures:0,composites:0,active:false,fallback:false,errors:0,width:0,height:0,distances:[4,4,4],guideBend:0};
  let target=null,stage=null,material=null,geometry=null,last=-Infinity,lastQuality='',snap=null,failed=false,beepAt=-Infinity,owner=null,box=null;
  const modes={eco:{w:256,h:144,interval:.20},standard:{w:320,h:180,interval:.14},high:{w:384,h:216,interval:.10}};
  const range=3.8;
  const cameraPosition=V(),cameraAim=V(),skySave=V(),p3=V();
  function active(p){
    return !!(p?.go&&p.gear<0&&!p.finish&&!trip.ended&&!paused&&!showingTour&&!document.hidden&&!document.querySelector('dialog[open]'));
  }
  function dispose(){
    if(target)target.dispose();if(material)material.dispose();if(geometry)geometry.dispose();
    target=stage=material=geometry=null;lastQuality='';snap=null;
  }
  function hide(){
    if(state.active){panel.hidden=true;state.active=false;last=-Infinity;snap=null;beepAt=-Infinity;frames=0;}
  }
  function reset(){
    hide();last=-Infinity;snap=null;owner=null;beepAt=-Infinity;
    Object.assign(state,{captures:0,composites:0,active:false,fallback:false,errors:0,distances:[4,4,4],guideBend:0});
  }
  function layout(){
    // client sizes are the unrotated logical game surface; unlike
    // getBoundingClientRect this works in forced-landscape mode as well.
    const w=screenEl.clientWidth||innerWidth,h=screenEl.clientHeight||innerHeight;
    const width=Math.round(min(420,w*.41,h*.49*16/9)),height=Math.round(width*9/16);
    const left=Math.round((w-width)/2),top=Math.round(max(h*.225,min(h*.29,h-height-78)));
    const key=[w,h,left,top,width,height].join(':');
    if(box?.key!==key){
      box={key,w,h,left,top,width,height};
      Object.assign(panel.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    }
    return box;
  }
  function prepare(p){
    if(!active(p)){hide();return false;}
    if(owner!==p){reset();owner=p;}
    if(!state.active){panel.hidden=false;state.active=true;last=-Infinity;}
    layout();
    return true;
  }
  function build(mode){
    if(target&&lastQuality===mode)return;
    dispose();
    const m=modes[mode]||modes.eco;
    target=new T.WebGLRenderTarget(m.w,m.h,{depthBuffer:true,stencilBuffer:false});
    target.texture.minFilter=T.LinearFilter;target.texture.magFilter=T.LinearFilter;
    target.texture.generateMipmaps=false;
    // Conventional mirrored camera: vehicle left stays display left.
    target.texture.repeat.x=-1;target.texture.offset.x=1;
    material=new T.MeshBasicMaterial({map:target.texture,color:0xffffff,depthTest:false,depthWrite:false,fog:false});
    geometry=new T.PlaneGeometry(2,2);
    stage=new T.Scene();
    const quad=new T.Mesh(geometry,material);quad.frustumCulled=false;stage.add(quad);
    lastQuality=mode;last=-Infinity;state.width=m.w;state.height=m.h;
  }
  function toWorld(p,side,rear){
    return {x:p.x+side*cos(p.a)+rear*sin(p.a),s:p.s+side*sin(p.a)-rear*cos(p.a)};
  }
  function nearby(p){
    const cars=[],actors=[];
    const add=(c,halfL=2.46,halfW=1.0)=>{
      if(c&&Number.isFinite(c.x)&&Number.isFinite(c.s)&&Math.hypot(c.x-p.x,c.s-p.s)<13)
        cars.push({x:c.x,s:c.s,a:c.a||0,halfL:c.mesh?.halfL??halfL,halfW:c.mesh?.halfW??halfW});
    };
    if(!ai.gone)add(ai);
    if(!p.passPending)add({x:2.15,s:passingS(p),a:PI});
    add({x:2.17,s:p.unit??106,a:PI});
    for(const c of extraTraffic)if(!c.pending)add(c);
    add(hillMeetR24.current());
    if(typeof impoundScene!=='undefined'&&impoundScene.active&&impoundCar.root.visible)add(impoundScene);
    // These parked sedans are the actual deterministic forecourt positions,
    // rather than arbitrary raycast hits on foliage or ground decals.
    add({x:-10.99,s:4.73,a:-PI/2});
    for(const u of [6.8,21.2])add({x:-LOT-u,s:LOT_S-9.95,a:0});
    for(const b of lineLots)if(b.id!=='street'){
      const d=b.d-8.4;add({x:-d,s:lineS(d)-b.offset-3.8,a:PI/2});
    }
    const person=(r,radius)=>{
      if(!r?.visible||!r.parent?.visible||!r.position)return;
      const x=r.position.x,s=-r.position.z;
      if(Math.hypot(x-p.x,s-p.s)<12)actors.push({x,s,radius});
    };
    for(const w of walkers)person(w.person.root,.40);
    if(typeof lotWalkers!=='undefined')for(const m of lotWalkers)person(m.root,.40);
    if(typeof beatOfficers!=='undefined')for(const o of beatOfficers)person(o.m.root,.40);
    for(const b of bikeList)person(b.root,.66);
    return {cars,actors};
  }
  function blocked(q,objects){
    if(!roadPointClear(q.x,q.s))return true;
    for(const c of objects.cars){
      const l=carLocalOffset(q.x,q.s,c);
      if(abs(l.fwd)<c.halfL+.08&&abs(l.lat)<c.halfW+.08)return true;
    }
    for(const a of objects.actors)if(Math.hypot(q.x-a.x,q.s-a.s)<a.radius)return true;
    return false;
  }
  // Three rear bumper beams, sampled in 0.1 m increments against the
  // existing road predicate and local physical objects. This is an aid,
  // not a guarantee that every decoration is a collidable obstacle.
  function sense(p){
    const objects=nearby(p);
    return [-.78,0,.78].map(side=>{
      for(let i=0;i<=38;i++){
        const d=i*.1;if(blocked(toWorld(p,side,2.42+d),objects))return d;
      }
      return range+.1;
    });
  }
  function level(d){return d<=.65?'red':d<=1.5?'amber':'green';}
  function updateSensorUI(p,dist){
    state.distances=dist;
    const nearest=min(...dist),severity=level(nearest);panel.dataset.level=severity;
    for(const [i,name] of ['Left','Center','Right'].entries()){
      const el=document.getElementById('r25'+name),d=dist[i];
      el.textContent=d>range?'>3.8m':d.toFixed(1)+'m';el.parentElement.dataset.level=level(d);
    }
    document.getElementById('r25Warn').textContent=severity==='red'?'STOP · 注意停车':severity==='amber'?'注意 · 后方 '+nearest.toFixed(1)+'m':'观察后方 · R';
    // The existing audio state and mute setting govern this brief sensor
    // beep; no autoplay attempt or new audio resources.
    if(nearest<=1.5&&p.v<-.035&&!recording&&ac?.state==='running'&&!muted){
      const interval=nearest<=.65?.22:.56;
      if(p.time-beepAt>=interval){tone(nearest<=.65?1000:770,.075,.075,ac.currentTime+.006,'sine');beepAt=p.time;}
    }
  }
  function captureDue(p){
    const mode=qualityMode,settings=modes[mode]||modes.eco;
    const interval=abs(p.v)>.04?settings.interval:.38;
    return !(p.time>=last&&p.time-last<interval&&mode===lastQuality&&snap);
  }
  function capture(p){
    const mode=qualityMode;
    if(!captureDue(p))return;
    last=p.time;
    snap={x:p.x,s:p.s,a:p.a,steer:p.steer||0,v:p.v};
    updateSensorUI(p,sense(p));
    if(!context||failed||context.isContextLost()){
      panel.dataset.fallback='true';state.fallback=true;document.getElementById('r25Mode').textContent='兼容模式 · 距障引导';lastQuality=mode;return;
    }
    const oldTarget=renderer.getRenderTarget(),oldViewport=renderer.getViewport(vp).clone(),oldScissor=renderer.getScissor(sc).clone(),oldScissorTest=renderer.getScissorTest();
    const oldVisible=player.root.visible,shadowPending=renderer.shadowMap?.needsUpdate;
    skySave.copy(sky.position);
    try{
      build(mode);
      // build() resets the sampling state only when quality changes.
      last=p.time;snap={x:p.x,s:p.s,a:p.a,steer:p.steer||0,v:p.v};
      player.root.updateWorldMatrix(true,false);
      cameraPosition.set(0,.96,2.36);cameraAim.set(0,-1.10,6.0);
      player.root.localToWorld(cameraPosition);player.root.localToWorld(cameraAim);
      cam.position.copy(cameraPosition);cam.lookAt(cameraAim);cam.updateMatrixWorld(true);
      player.root.visible=false;sky.position.copy(cam.position);
      // Reuse the existing shadow map. The main camera owns shadow updates.
      if(renderer.shadowMap)renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(target);renderer.setScissorTest(false);renderer.render(scene,cam);
      state.captures++;state.fallback=false;panel.dataset.fallback='false';document.getElementById('r25Mode').textContent='倒车影像 · 实时';
    }catch(e){
      failed=true;state.errors++;state.fallback=true;panel.dataset.fallback='true';document.getElementById('r25Mode').textContent='兼容模式 · 距障引导';console.warn('Reverse camera fallback',e);
    }finally{
      player.root.visible=oldVisible;sky.position.copy(skySave);renderer.setRenderTarget(oldTarget);
      if(renderer.shadowMap)renderer.shadowMap.needsUpdate=shadowPending;
      renderer.setViewport(oldViewport);renderer.setScissor(oldScissor);renderer.setScissorTest(oldScissorTest);
    }
  }
  // Trajectory samples integrate the same 2.97m wheelbase and steering
  // convention as step(), beginning at the actual rear bumper.
  function path(p,steer){
    let q={x:p.x,s:p.s,a:p.a},out=[];
    const curve=Math.tan(sat(steer,-.619,.619))/2.97;
    for(let i=0;i<=55;i++){
      const d=i*.1;
      out.push({d,left:toWorld(q,-1.02,2.42),right:toWorld(q,1.02,2.42)});
      const da=-.1*curve;
      q.x+=.1*sin(q.a+da*.5);q.s-=.1*cos(q.a+da*.5);q.a+=da;
    }
    return out;
  }
  function project(q){
    const y=gradeY(-q.x)+garageDepth(-q.x,q.s)+.035;
    p3.set(q.x,y,-q.s);
    // In the mirrored camera, x is flipped, while projection remains
    // tied to the exact captured rear camera pose.
    p3.project(cam);
    if(!Number.isFinite(p3.x)||!Number.isFinite(p3.y)||p3.z>1||p3.z< -1)return null;
    return [(1-p3.x)*lines.width*.5,(1-p3.y)*lines.height*.5];
  }
  const colors=['#ff625d','#ffcc3e','#58e6a0'];
  function drawGuides(p){
    g.clearRect(0,0,lines.width,lines.height);
    const use=snap||p,points=path(use,p.steer||0);
    // Expose a testable signed bending displacement relative to the
    // vehicle centerline (not an arbitrary decorative curve).
    const end=points[points.length-1],mid={x:(end.left.x+end.right.x)*.5,s:(end.left.s+end.right.s)*.5};
    state.guideBend=(mid.x-use.x)*cos(use.a)+(mid.s-use.s)*sin(use.a);
    const xy=state.fallback?q=>{
      const dx=q.x-use.x,ds=q.s-use.s;
      const lateral=dx*cos(use.a)+ds*sin(use.a),rear=dx*sin(use.a)-ds*cos(use.a);
      return [lines.width*.5+lateral*31,lines.height-25-(rear-2.42)*24];
    }:project;
    const seg=(a,b,color,width)=>{
      if(!a||!b)return;g.lineCap='round';g.lineJoin='round';g.lineWidth=width+2;g.strokeStyle='#152025c9';
      g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
      g.lineWidth=width;g.strokeStyle=color;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
    };
    // Do not paint a reassuring green path beyond an immediate detected
    // barrier. Clip to the nearest short-range beam conservatively.
    const nearest=min(...state.distances);
    const maxIndex=nearest<=1.5?min(55,max(3,Math.round(nearest*10))):55;
    for(let i=3;i<=maxIndex;i++){
      const prev=points[i-1],cur=points[i],col=cur.d<=.7?colors[0]:cur.d<=1.7?colors[1]:colors[2];
      for(const side of ['left','right'])seg(xy(prev[side]),xy(cur[side]),col,2.3);
    }
    for(const i of [7,17,35,55].filter(i=>i<=maxIndex)){
      const row=points[i];seg(xy(row.left),xy(row.right),i<=7?colors[0]:i<=17?colors[1]:colors[2],2.6);
    }
    if(maxIndex<17){
      const row=points[maxIndex];seg(xy(row.left),xy(row.right),nearest<=.65?colors[0]:colors[1],3.4);
    }
    if(state.fallback){
      g.fillStyle='#d1e1d6';g.font='13px sans-serif';g.textAlign='center';
      g.fillText('倒车轨迹示意 · 无实时画面',lines.width/2,35);
    }
  }
  function draw(p){
    if(!state.active)return;
    if(!state.fallback&&target&&stage&&context&&!context.isContextLost()){
      const b=layout();renderer.getSize(size);
      const x=b.left*size.x/b.w,w=b.width*size.x/b.w,h=b.height*size.y/b.h,y=size.y-(b.top+b.height)*size.y/b.h;
      const oldTarget=renderer.getRenderTarget(),oldViewport=renderer.getViewport(vp).clone(),oldScissor=renderer.getScissor(sc).clone(),oldScissorTest=renderer.getScissorTest(),oldAuto=renderer.autoClear;
      try{
        renderer.setRenderTarget(null);renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);renderer.setScissorTest(true);
        renderer.autoClear=false;renderer.render(stage,quadCam);state.composites++;
      }catch(e){
        failed=true;state.fallback=true;state.errors++;panel.dataset.fallback='true';
        document.getElementById('r25Mode').textContent='兼容模式 · 距障引导';console.warn('Reverse compositor fallback',e);
      }finally{
        renderer.autoClear=oldAuto;renderer.setRenderTarget(oldTarget);renderer.setViewport(oldViewport);renderer.setScissor(oldScissor);renderer.setScissorTest(oldScissorTest);
      }
    }
    drawGuides(p);
  }
  screenEl.addEventListener('webglcontextlost',()=>{failed=true;hide();dispose();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
  return {prepare,captureDue,capture,draw,hide,reset,active,sense,path,state};
})();
