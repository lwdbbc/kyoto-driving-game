'use strict';
// R40: lightweight pursuit presentation. Two independently road-clipped
// ground-light meshes follow actual playable police cars. No new camera,
// render target, light source, route, collision geometry or pursuit decision.
const r40PoliceVisual=(()=>{
  const pools=new Map(),screen=document.getElementById('r40-pursuit-edge');
  const preview=document.createElement('div');preview.id='r40-rear-preview';preview.hidden=true;preview.setAttribute('aria-hidden','true');preview.title='后方实景';preview.innerHTML='<span>后视</span>';document.body.appendChild(preview);
  const reducedPref=window.matchMedia('(prefers-reduced-motion: reduce)');
  const metrics={active:false,reduced:false,sources:[],rearMirror:false,centerFov:31,edge:'',red:0,blue:0,groundTriangles:0,groundMeshes:0,geometryUpdates:0,maskChecks:0,exteriorPreview:false,previewRefreshes:0,previewComposites:0,previewCadence:0,previewBox:null,previewVisible:false,previewWanted:false,previewReason:'idle',previewCacheAge:0,previewErrors:0,previewDeferrals:0,rearSubject:'',interceptionShot:false,impactVisible:false};
  let capMats=null,haloMats=null,oldCaps=null,oldHalos=null,priorLabel='',priorEdge='',lastMirrorFov=31;
  let previewCache=false,previewOwner=null,previewStage=null,previewCam=null,layoutKey='',layoutViewport='',lastPreviewFrame=-Infinity,lastPreviewTime=-Infinity,previewRetryAt=-Infinity,previewWantedBefore=false;
  let shotOwner=null,shotWeight=0,shotTime=-1,sparkMesh=null,sparkPositions=null;const shotPos=V(),shotLook=V(),originalLook=V();
  const sizeV=new T.Vector2(),savedViewport=new T.Vector4(),savedScissor=new T.Vector4();
  const primary=()=>typeof impoundScene!=='undefined'&&impoundScene.active&&impoundCar?.root?.visible
    ?{id:'primary',x:impoundScene.x,s:impoundScene.s,a:impoundScene.a,v:impoundScene.v,root:impoundCar.root}:null;
  const movingCase=()=>typeof trip!=='undefined'&&trip?.flags?.r35Case&&!trip.flags.r35Case.done&&!trip.ended;
  function invalidatePreview(){
    previewCache=false;lastPreviewFrame=lastPreviewTime=previewRetryAt=-Infinity;
    preview.hidden=true;metrics.previewVisible=false;
  }
  if(context){renderer.domElement.addEventListener('webglcontextlost',invalidatePreview);renderer.domElement.addEventListener('webglcontextrestored',invalidatePreview);}
  // Exterior rearview is a driving aid, not a police proximity indicator.
  // The regular fixed cabin mirrors remain physical window/dashboard
  // surfaces, and reverse mode owns its separate existing rear camera.
  function exteriorWanted(p,outside,reversing){
    if(!outside)return 'cabin';
    if(!context||context.isContextLost())return 'context';
    if(reversing||p.gear<0)return 'reverse';
    if(!p.go||p.finish||trip.ended||trip.mode==='demo')return 'idle';
    if(p.parked||paused||showingTour||document.hidden||document.body.classList.contains('album-open')||document.querySelector('dialog[open]'))return 'paused';
    return 'driving';
  }
  function previewPeriod(p,cadence){
    // Reserve one small, existing rear target pass, not a second main
    // camera every frame. Preserve the established pursuit rate. Quiet
    // driving/standing waits keep an image on-screen with a slower update.
    const pursuit=!!(movingCase()&&r35Enforcement.activeChase());
    const period=pursuit?Math.max(6,cadence*2)*(touchDevice&&r43Budget.active?2:1):Math.max(12,cadence+8);
    return !pursuit&&abs(p.v)<.03?Math.max(24,period):period;
  }
  function exteriorPreviewDue(p,outside,reversing,frame,cadence){
    if(exteriorWanted(p,outside,reversing)!=='driving')return false;
    if(previewOwner!==p||!previewWantedBefore||!previewCache)return p.time>=previewRetryAt||previewOwner!==p;
    if(p.time<previewRetryAt)return false;
    const period=previewPeriod(p,cadence);
    return frame<lastPreviewFrame||frame-lastPreviewFrame>=period;
  }
  function hideExterior(reason='paused'){preview.hidden=true;metrics.previewVisible=metrics.previewWanted=metrics.exteriorPreview=false;metrics.previewReason=reason;previewWantedBefore=false;}
  function ownsBeacons(){return !!(movingCase()&&primary());}
  function pulses(t,reduced){
    // A local red/blue alternation at 1.25 cycles/sec, eased and bounded;
    // reduced motion uses steady, softer signals with no strobing.
    if(reduced)return [.58,.58];
    const r=(1+Math.sin((Number(t)||0)*Math.PI*2*1.25))/2;
    return [.13+.87*r*r,.13+.87*(1-r)*(1-r)];
  }
  function initCapMats(){
    if(capMats)return;
    capMats=[unlit(0xff3232,{toneMapped:false}),unlit(0x277eff,{toneMapped:false})];
    const haloMap=texture(canvas(64,64,(c,w,h)=>{
      const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
      g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.25,'rgba(255,255,255,.45)');
      g.addColorStop(.68,'rgba(255,255,255,.065)');g.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    }));
    haloMats=[0xff4035,0x408eff].map(color=>new T.SpriteMaterial({map:haloMap,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  }
  function updateCaps(on,r,b){
    if(!on){
      if(oldCaps){impoundBeacons.forEach((m,i)=>m.material=oldCaps[i]);impoundHalos.forEach((m,i)=>m.material=oldHalos[i]);oldCaps=oldHalos=null;}
      return;
    }
    if(!context)return;
    initCapMats();
    if(!oldCaps){oldCaps=impoundBeacons.map(m=>m.material);oldHalos=impoundHalos.map(m=>m.material);}
    // Fixed materials avoid the former per-frame unlit() allocation.
    capMats[0].color.setRGB(.17+.83*r,.016+.055*r,.018+.034*r);
    capMats[1].color.setRGB(.018+.025*b,.055+.25*b,.17+.83*b);
    impoundBeacons.forEach((m,i)=>m.material=capMats[i]);
    if(impoundHalos.length===2){
      haloMats[0].opacity=.65*r;haloMats[1].opacity=.65*b;
      impoundHalos.forEach((m,i)=>m.material=haloMats[i]);
    }
  }
  // A very small terrain-following dynamic mesh, not a billboard or a
  // translucent colour painted on the camera. Rendered by the normal
  // scene AND both real mirrors. Draw only complete drive-surface cells.
  const NX=8,NY=12,N=(NX+1)*(NY+1),MAXIND=NX*NY*6;
  function createPool(id){
    const geometry=new T.BufferGeometry(),pos=new Float32Array(N*3),uv=new Float32Array(N*2),indices=new Uint16Array(MAXIND),valid=new Uint8Array(N);
    for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){
      const k=j*(NX+1)+i;uv[k*2]=i/NX;uv[k*2+1]=j/NY;
    }
    geometry.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    geometry.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage));geometry.setDrawRange(0,0);
    const material=new T.ShaderMaterial({
      uniforms:{red:{value:0},blue:{value:0}},
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`varying vec2 vUv;uniform float red;uniform float blue;
        float pool(vec2 uv,vec2 mid){
          vec2 p=(uv-mid)*vec2(3.15,2.45);
          float a=max(0.0,1.0-dot(p,p));
          return a*a;
        }
        void main(){
          float r=red*pool(vUv,vec2(.31,.57));
          float b=blue*pool(vUv,vec2(.69,.57));
          float m=r+b;
          if(m<.008) discard;
          vec3 c=(r*vec3(1.,.055,.075)+b*vec3(.075,.28,1.))/(m+.0001);
          gl_FragColor=vec4(c,min(.92,m));
        }`,
      transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,toneMapped:false,
      blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
    });
    const m=new T.Mesh(geometry,material);m.name='R40 road light '+id;m.visible=false;m.frustumCulled=false;m.renderOrder=1;
    scene.add(m);
    const pool={m,geometry,material,pos,indices,valid,last:null,triangles:0,checks:0};
    pools.set(id,pool);return pool;
  }
  function height(x,s){
    let off=.046;
    // Match the actual elevated return-road and B-pad/asphalt heights.
    // The old hill road stays much lower; avoid hovering over it.
    const q=loopR26.project(x,s,true);
    if(q&&q.off<7&&q.m>12&&q.m<loopR26.length-37&&
        (s>Math.max(264,centerS(-x)+8)||Math.abs(x+700)<19&&s>265&&s<292))off=.171;
    else if(Math.abs(x+700)<18&&s>251&&s<292)off=.131;
    else if(loopR26.southArm(x,s))off=.108;
    if(typeof r31Stops!=='undefined'&&r31Stops.road(x,s))off=Math.max(off,.195);
    return gradeY(-x)+garageDepth(-x,s)+off;
  }
  function geometryStep(pool,q,t){
    const last=pool.last;
    if(last&&Math.hypot(q.x-last.x,q.s-last.s)<.42&&Math.abs(angleDiff(q.a,last.a))<.035&&t-last.t<.21&&t>=last.t)return;
    const ca=Math.cos(q.a),sa=Math.sin(q.a);
    let checks=0;
    for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){
      const k=j*(NX+1)+i,L=(i/NX-.5)*8.4,F=-6.1+j/NY*18.2;
      const x=q.x+L*ca-F*sa,s=q.s+L*sa+F*ca;
      pool.pos[k*3]=x;pool.pos[k*3+1]=height(x,s);pool.pos[k*3+2]=-s;
      pool.valid[k]=+roadPointClear(x,s);checks++;
    }
    let count=0;
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
      const k=j*(NX+1)+i,a=k,b=k+1,c=k+NX+1,d=c+1;
      if(!(pool.valid[a]&&pool.valid[b]&&pool.valid[c]&&pool.valid[d]))continue;
      pool.indices[count++]=a;pool.indices[count++]=b;pool.indices[count++]=d;
      pool.indices[count++]=a;pool.indices[count++]=d;pool.indices[count++]=c;
    }
    pool.geometry.attributes.position.needsUpdate=true;pool.geometry.index.needsUpdate=true;
    pool.geometry.setDrawRange(0,count);pool.triangles=count/3;pool.last={x:q.x,s:q.s,a:q.a,t};pool.checks=checks;
    metrics.geometryUpdates++;metrics.maskChecks+=checks;
  }
  function relative(p,q){
    const dx=q.x-p.x,ds=q.s-p.s,c=Math.cos(p.a),a=Math.sin(p.a);
    return {f:ds*c-dx*a,l:dx*c+ds*a,dist:Math.hypot(dx,ds)};
  }
  function directionLabel(p,units){
    const list=units.map(q=>({...relative(p,q),id:q.id})).filter(o=>o.dist<85).sort((a,b)=>a.dist-b.dist);
    if(!list.length)return {dir:'search',label:'',nearest:null};
    const n=list[0],round=d=>d<10?Math.max(1,Math.round(d)):Math.round(d/5)*5;
    const dir=o=>Math.abs(o.f)>Math.abs(o.l)*.84?(o.f<0?'rear':'front'):(o.l<0?'left':'right');
    const cn={rear:'后方',front:'前方',left:'左侧',right:'右侧'};
    let label=cn[dir(n)]+round(n.dist)+'m';
    // If two actual active cars are on opposite sides of the player,
    // name both only in a compact edge pill. Never invent a second marker.
    const o=list[1];
    if(o&&dir(o)!==dir(n)&&o.dist<75)label+=(dir(o)==='rear'?' · 后':dir(o)==='front'?' · 前':dir(o)==='left'?' · 左':' · 右')+round(o.dist)+'m';
    return {dir:dir(n),label,nearest:n};
  }
  function activeUnits(p){
    if(!movingCase()||!p.go)return [];
    const list=[],q=primary();if(q)list.push(q);
    // Parent game implements the second physical patrol. No substitute
    // mesh or invented stage is created in the presentation layer.
    const s=typeof window.r40SupportPolicePose==='function'?window.r40SupportPolicePose():null;
    if(s&&s.active!==false&&s.root?.visible&&[s.x,s.s,s.a].every(Number.isFinite))list.push({...s,id:'support'});
    return list.filter(o=>[o.x,o.s,o.a].every(Number.isFinite));
  }
  function setEdge(active,cue,r,b,reduced){
    const banner=document.getElementById('impoundBanner');
    if(screen){
      screen.hidden=!active;
      const key=active?cue.dir:'';
      if(key!==priorEdge){screen.dataset.dir=key;priorEdge=key;}
      if(active){
        // Narrow, low-opacity perimeter only; never an animated
        // full-screen flash and no pointer handlers.
        const heat=trip.flags.r38Pursuit?.level||0,accent=heat>=5?.34:heat>=4?.29:.21;
        const red=reduced?.18:.07+accent*r,blue=reduced?.18:.07+accent*b;
        screen.style.setProperty('--r40-r',red.toFixed(3));
        screen.style.setProperty('--r40-b',blue.toFixed(3));
      }
    }
    const label=active?cue.label:'';
    if(banner){
      if(label){if(banner.dataset.r40Direction!==label)banner.dataset.r40Direction=label;}
      else delete banner.dataset.r40Direction;
      if(label!==priorLabel){if(label)banner.setAttribute('aria-label','交通检查，'+label);else banner.removeAttribute('aria-label');priorLabel=label;}
    }
  }
  function update(p,outside,reversing=false){
    const units=activeUnits(p),reduced=reducedPref.matches,[r,b]=pulses(p.time,reduced);
    impactVisual(p,reduced);
    metrics.active=!!movingCase()&&!!p.go;metrics.reduced=reduced;metrics.red=r;metrics.blue=b;
    const own=ownsBeacons();updateCaps(own,r,b);
    const cue=directionLabel(p,units),show=metrics.active&&!paused&&!document.body.classList.contains('album-open')&&units.length>0;
    setEdge(show,cue,r,b,reduced);metrics.edge=show?cue.label:'';
    const behind=units.map(q=>({...relative(p,q),id:q.id})).filter(o=>o.f<-4&&o.dist<92&&Math.abs(o.l)<Math.abs(o.f)*.96).sort((a,b)=>a.dist-b.dist);
    const rel=behind[0]||null;
    // Center mirror remains the real fixed rear-facing camera. During a
    // physical rear chase, gently narrow its field (not change its aim)
    // so a distant patrol is legible in the miniature physical mirror.
    const rear=!!(!reversing&&rel);metrics.rearSubject=rear?rel.id:'';
    metrics.rearMirror=rear&&!outside;
    const reason=exteriorWanted(p,outside,reversing),wanted=reason==='driving';
    metrics.exteriorPreview=metrics.previewWanted=wanted;metrics.previewReason=reason;
    if(previewOwner!==p){previewOwner=p;invalidatePreview();}
    if(!wanted)hideExterior(reason);
    else if(!previewWantedBefore){
      // A return from a menu/reverse/cabin view is due immediately. A
      // previously captured real image may bridge the one budgeted
      // update; don't clear it because a patrol changed job or position.
      lastPreviewFrame=-Infinity;previewRetryAt=-Infinity;
    }
    metrics.previewCacheAge=previewCache?Math.max(0,p.time-lastPreviewTime):null;
    if(typeof centerMirrorCam!=='undefined'){
      // Keep the physical mirror's fixed backward axis. Widen the lens
      // for a nearby offset-lane cruiser rather than panning toward it
      // or cropping it out with an overly telephoto view.
      const half=rear?Math.min(.98,Math.atan2(Math.abs(rel.l)+1.35,Math.max(3.7,Math.abs(rel.f)-2.35))+.075):0;
      const fit=2*Math.atan(Math.tan(half)/centerMirrorCam.aspect)*180/Math.PI;
      const target=rear?Math.max(20,Math.min(36,fit)):31;
      lastMirrorFov+=(target-lastMirrorFov)*.22;
      if(Math.abs(lastMirrorFov-target)<.04)lastMirrorFov=target;
      if(Math.abs(centerMirrorCam.fov-lastMirrorFov)>.035){centerMirrorCam.fov=lastMirrorFov;centerMirrorCam.updateProjectionMatrix();}
      metrics.centerFov=centerMirrorCam.fov;
    }
    if(!context)return;
    const night=typeof streetAtmosR15!=='undefined'?streetAtmosR15.brightness():0;
    // Daytime is inherently dimmer. These are local road reflections;
    // no new realtime lights, depth pass, shadow pass or screen shader.
    const heat=trip.flags.r38Pursuit?.level||0;
    const intensity=Math.min(.98,(.42+.47*Math.max(0,Math.min(1,night)))*(heat>=5?1.18:heat>=4?1.10:1));
    const visible=new Set();metrics.sources=[];metrics.groundTriangles=0;metrics.groundMeshes=0;
    for(const q of units){
      const rel=relative(p,q);if(rel.dist>108)continue;
      const pool=pools.get(q.id)||createPool(q.id);
      geometryStep(pool,q,p.time);
      const [R,B]=pulses(p.time+(q.id==='support'?.27:0),reduced);
      pool.material.uniforms.red.value=R*intensity;
      pool.material.uniforms.blue.value=B*intensity;
      pool.m.visible=pool.triangles>0;visible.add(q.id);
      metrics.sources.push({id:q.id,x:q.x,s:q.s,a:q.a,dist:rel.dist,f:rel.f,l:rel.l,red:R*intensity,blue:B*intensity,triangles:pool.triangles,indices:pool.geometry.drawRange.count,roadChecks:pool.checks});
      if(pool.m.visible){metrics.groundMeshes++;metrics.groundTriangles+=pool.triangles;}
    }
    for(const [id,pool] of pools)if(!visible.has(id)){pool.m.visible=false;pool.last=null;}
  }
  // R52: a short local spark burst and actual vehicle hazard lamps are
  // triggered by the contact record only, never by a ticket or fake crash.
  function impactVisual(p,reduced){
    const a=trip.flags.r52Crash,age=a?trip.time-a.at:Infinity;
    const active=!!(a&&a.kind==='hit'&&age>=0&&age<.48&&!reduced&&context);
    metrics.impactVisible=active;
    if(a&&age>=0&&age<3&&a.phase!=='resolved'&&abs(p.v)<2&&player.blink){
      for(const list of player.blink)for(const lamp of list)lamp.material=(Math.floor(age*3)%2)?turnOn:lampLow;
    }
    if(active){
      if(!sparkMesh){
        sparkPositions=new Float32Array(30);const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.BufferAttribute(sparkPositions,3).setUsage(T.DynamicDrawUsage));
        const mat=new T.PointsMaterial({color:0xffcf84,size:.095,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});
        sparkMesh=new T.Points(geo,mat);sparkMesh.frustumCulled=false;sparkMesh.name='R52 actual impact sparks';scene.add(sparkMesh);
      }
      const x=(a.x+(Number.isFinite(a.impactX)?a.impactX:a.x))*.5,s=(a.s+(Number.isFinite(a.impactS)?a.impactS:a.s))*.5;
      sparkMesh.position.set(x,gradeY(-x)+garageDepth(-x,s)+.45,-s);
      for(let i=0;i<10;i++){const ang=i*2.39996,r=(.4+(i%3)*.29)*age*2.8;
        sparkPositions[3*i]=cos(ang)*r;sparkPositions[3*i+1]=.15+age*(.5+i%4*.28)-age*age*2.2;sparkPositions[3*i+2]=sin(ang)*r;}
      sparkMesh.geometry.attributes.position.needsUpdate=true;sparkMesh.material.opacity=max(0,1-age/.48);sparkMesh.visible=true;
    }else if(sparkMesh)sparkMesh.visible=false;
  }
  // Gameplay remains fixed-follow while moving. Once an actual patrol
  // and player have physically stopped, compose a single main-pass
  // wider scene showing the two bodies and approaching officer. No new
  // render target, no scripted vehicle, and no temporary loss of steering.
  function interceptionShot(p,cam,root,dt){
    const c=trip.flags.r35Case;
    if(shotOwner!==p){shotOwner=p;shotWeight=0;shotTime=p.time;}
    const ready=!!(c&&!c.done&&c.stage==='review'&&abs(p.v)<.8&&!reducedPref.matches&&!paused);
    const units=ready?activeUnits(p):[],q=units.sort((a,b)=>Math.hypot(a.x-p.x,a.s-p.s)-Math.hypot(b.x-p.x,b.s-p.s))[0];
    let chosen=null;
    if(q&&Math.hypot(q.x-p.x,q.s-p.s)<20){
      const z=relative(p,q),front=z.f>=-2,side=z.l>=0?-1:1;
      const box=units.length>=2&&units.some(u=>relative(p,u).f>2)&&units.some(u=>relative(p,u).f<-2);
      for(const lat of box?[side*3.1,-side*3.1,side*2.1,-side*2.1,0]:[side*2.7,-side*2.7,0]){
        const back=box?11.7:front?8.7:4.5,ax=p.x+back*sin(p.a)+lat*cos(p.a),as=p.s-back*cos(p.a)+lat*sin(p.a);
        let clear=true;for(const u of [.45,.75,1])if(!roadPointClear(mix(p.x,ax,u),mix(p.s,as,u))){clear=false;break;}
        if(clear&&r45Solid.near(ax,as,gradeY(-ax),1.3,true).some(o=>r45Solid.pointDepth(ax,as,o,.65)>0))clear=false;
        if(clear){chosen={ax,as,y:max(root.y+(box?6.6:4.8),gradeY(-ax)+(box?6.4:4.6)),targetX:box?p.x:mix(p.x,q.x,.48),targetS:box?p.s:mix(p.s,q.s,.48)};break;}
      }
    }
    // At tight junction corners use a shorter elevated composition
    // over the roadway. The existing camera follows the actual officer;
    // no overlay movie or replacement road scene.
    if(ready&&!chosen&&c.r59Proof){
      for(const lateral of [0,1.7,-1.7])for(const back of [5.2,3.8]){
        const ax=p.x+back*sin(p.a)+lateral*cos(p.a),as=p.s-back*cos(p.a)+lateral*sin(p.a);
        if(!roadPointClear(ax,as)||r45Solid.near(ax,as,gradeY(-ax),1.1,true).some(o=>r45Solid.pointDepth(ax,as,o,.45)>0))continue;
        chosen={ax,as,y:root.y+5.1,targetX:p.x,targetS:p.s};break;
      }
    }
    if(chosen&&impoundOfficer.root.visible){
      const focus=c.r59Proof?.at!=null?.44*(1-Math.exp(-Math.max(0,c.review||0)*1.5)):0;
      chosen.ax=mix(chosen.ax,p.x,focus);chosen.as=mix(chosen.as,p.s,focus);
      chosen.y=mix(chosen.y,root.y+2.8,focus);
      chosen.targetX=mix(chosen.targetX,impoundScene.offX,.30+focus*.40);
      chosen.targetS=mix(chosen.targetS,impoundScene.offS,.30+focus*.40);
    }
    const target=chosen?1:0;
    if(!ready){shotTime=p.time;shotWeight=0;metrics.interceptionShot=false;return;}
    const delta=Math.max(sat(dt||.016,.008,.10),sat(p.time-shotTime,0,.6));shotTime=p.time;
    shotWeight=mix(shotWeight,target,1-Math.exp(-delta*4.5));
    if(!chosen||shotWeight<.005){metrics.interceptionShot=false;return;}
    metrics.interceptionShot=true;
    shotPos.set(chosen.ax,chosen.y,-chosen.as);shotLook.set(chosen.targetX,root.y+.85,-chosen.targetS);
    cam.getWorldDirection(originalLook);originalLook.multiplyScalar(cam.position.distanceTo(shotLook)).add(cam.position);
    cam.position.lerp(shotPos,shotWeight);originalLook.lerp(shotLook,shotWeight);cam.lookAt(originalLook);
  }
  function rearMirrorActive(){return metrics.rearMirror;}
  function layoutPreview(frame){
    const logical=renderer.getSize(sizeV),W=renderer.domElement.clientWidth||logical.x,H=renderer.domElement.clientHeight||logical.y;
    const header=document.querySelector('header'),guide=document.getElementById('guidance'),tools=document.querySelector('.top-tools');
    // Navigation text and toolbar modes can resize independently of the
    // viewport. Re-layout promptly when the actual safe gap changes.
    const vpKey=[W,H,logical.x,logical.y,header?.offsetLeft,header?.offsetTop,guide?.offsetLeft,guide?.offsetWidth,guide?.offsetHeight,tools?.offsetLeft,tools?.offsetTop,tools?.offsetHeight].join('/');
    if(previewCache&&frame%12!==0&&metrics.previewBox&&layoutViewport===vpKey)return;
    layoutViewport=vpKey;
    // Fit the actual unused top-edge gap; offset coordinates stay in the
    // logical landscape even when the body is rotated for portrait hold.
    let left=header?header.offsetLeft+guide.offsetLeft+guide.offsetWidth+8:W*.24;
    let right=header?header.offsetLeft+tools.offsetLeft-8:W*.49;
    let w=Math.min(146,Math.round(W*.18),Math.floor(right-left)),top=header?Math.max(5,header.offsetTop):6;
    if(w<80){
      // Compact devices: below the first tool row, still in the upper
      // quarter (well clear of center and lower steering/pedal regions).
      w=Math.max(80,Math.min(116,Math.round(W*.15)));left=Math.round((W-w)/2);
      // The old H*.18 shortcut moved the image over the 44px toolbar
      // on short landscape screens. Use actual logical toolbar bounds.
      const nav=tools?.querySelector('nav'),guideLeft=header&&guide?header.offsetLeft+guide.offsetLeft:0;
      const guideOverlaps=header&&guide&&left<guideLeft+guide.offsetWidth&&left+w>guideLeft;
      top=Math.max(46,header&&nav?header.offsetTop+tools.offsetTop+nav.offsetTop+nav.offsetHeight+2:top+46,guideOverlaps?header.offsetTop+guide.offsetTop+guide.offsetHeight+2:0);
      right=left+w;
    }else left=Math.round(left+(right-left-w)/2);
    w=Math.max(80,Math.floor(w));const h=Math.round(w*112/384)+4;
    const box={x:left,y:top,w,h};metrics.previewBox=box;const key=[left,top,w,h].join('/');
    if(key!==layoutKey){preview.style.left=left+'px';preview.style.top=top+'px';preview.style.width=w+'px';preview.style.height=h+'px';document.body.style.setProperty('--r56-rear-bottom',(top+h+4)+'px');layoutKey=key;}
  }
  function refreshExterior(p,root,frame,cadence){
    if(!metrics.exteriorPreview||!context||context.isContextLost()){
      preview.hidden=true;metrics.previewVisible=false;previewWantedBefore=false;return;
    }
    const period=previewPeriod(p,cadence);metrics.previewCadence=period;
    layoutPreview(frame);
    const due=exteriorPreviewDue(p,true,false,frame,cadence);previewWantedBefore=true;
    // A budgeted lazy geometry job may defer an update, never hide a
    // valid already-rendered mirror. The next due frame stays due.
    if(due&&touchDevice&&r43Budget.stats.frameJobs&&r43Budget.kind!=='exterior mirror'){
      metrics.previewDeferrals++;
      preview.hidden=!previewCache;metrics.previewVisible=previewCache;return;
    }
    if(due){
      const prevTarget=renderer.getRenderTarget(),v=root.visible,skyBefore=sky.position.clone(),shadow=renderer.shadowMap?.autoUpdate,shadowPending=renderer.shadowMap?.needsUpdate;
      try{
        root.visible=false;
        centerMirrorCam.position.set(0,1.39,.26).applyAxisAngle(V(0,1,0),p.a).add(root.position);
        centerMirrorCam.rotation.set(-.045-incline(-p.x)*sin(p.a),p.a+PI,0,'YXZ');
        sky.position.copy(centerMirrorCam.position);
        // Reuse main-pass shadows; no new render target, light, or pass
        // apart from the low-resolution rear view itself.
        if(renderer.shadowMap){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;}
        renderer.setRenderTarget(centerMirrorTarget);renderer.render(scene,centerMirrorCam);
        previewCache=true;metrics.previewRefreshes++;lastPreviewFrame=frame;lastPreviewTime=p.time;previewRetryAt=-Infinity;
      }catch(e){
        // A transient GPU/restore/compositor error cannot disable every
        // subsequent frame. Back off before trying the same target again.
        metrics.previewErrors++;previewCache=false;previewRetryAt=p.time+.75;
        console.warn('rear preview refresh retry',e);
      }
      finally{renderer.setRenderTarget(prevTarget);root.visible=v;sky.position.copy(skyBefore);if(renderer.shadowMap){renderer.shadowMap.autoUpdate=shadow;renderer.shadowMap.needsUpdate=shadowPending;}}
    }
    preview.hidden=!previewCache;metrics.previewVisible=previewCache;
    metrics.previewCacheAge=previewCache?Math.max(0,p.time-lastPreviewTime):null;
  }
  function drawExterior(){
    if(!metrics.exteriorPreview||!previewCache||preview.hidden)return;
    // Composite only two triangles into a small scissored viewport after
    // the established main scene. Sample the actual mirror texture on the
    // GPU (identical source to the cockpit mirror); never CPU readback.
    if(!previewStage){
      previewStage=new T.Scene();previewCam=new T.OrthographicCamera(-1,1,1,-1,0,2);previewCam.position.z=1;
      const material=new T.MeshBasicMaterial({map:centerMirrorTarget.texture,color:0xe5edf3,toneMapped:false,depthTest:false,depthWrite:false});
      const q=new T.Mesh(new T.PlaneGeometry(2,2),material);q.frustumCulled=false;previewStage.add(q);
    }
    const logical=renderer.getSize(sizeV),W=renderer.domElement.clientWidth||logical.x,H=renderer.domElement.clientHeight||logical.y;
    const rect=metrics.previewBox,sx=logical.x/W,sy=logical.y/H,x=Math.round((rect.x+2)*sx),w=Math.max(1,Math.round((rect.w-4)*sx)),h=Math.max(1,Math.round((rect.h-4)*sy)),y=Math.round(logical.y-(rect.y+rect.h-2)*sy);
    renderer.getViewport(savedViewport);renderer.getScissor(savedScissor);const wasScissor=renderer.getScissorTest(),wasClear=renderer.autoClear;
    try{
      renderer.autoClear=false;renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);renderer.setScissorTest(true);
      renderer.render(previewStage,previewCam);metrics.previewComposites++;
    }catch(e){metrics.previewErrors++;previewCache=false;preview.hidden=true;metrics.previewVisible=false;previewRetryAt=state.time+.75;console.warn('rear preview compositing retry',e);}
    finally{renderer.autoClear=wasClear;renderer.setViewport(savedViewport);renderer.setScissor(savedScissor);renderer.setScissorTest(wasScissor);}
  }
  // Preserve one render per existing cadence. While really looking into
  // a rear pursuit, 3 of 4 scheduled mirror updates favour the center;
  // the right-wing mirror still receives one. No additional render pass.
  const preferCenter=(frame,cadence)=>Math.floor(frame/Math.max(1,cadence))%4!==3;
  const stats=()=>({...metrics,previewCached:previewCache,previewVisible:metrics.previewVisible&&!preview.hidden&&getComputedStyle(preview).display!=='none',previewLastFrame:Number.isFinite(lastPreviewFrame)?lastPreviewFrame:null,sources:metrics.sources.map(o=>({...o}))});
  return {update,interceptionShot,ownsBeacons,rearMirrorActive,exteriorPreviewActive:()=>metrics.exteriorPreview,exteriorPreviewDue,hideExterior,preferCenter,refreshExterior,drawExterior,roadHeight:height,stats};
})();
