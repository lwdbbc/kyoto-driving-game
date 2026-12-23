'use strict';
// Optional high-quality road traffic shells. No player/AI/collision changes.
// The existing model roots, wheel rotations and brake/indicator states are
// authoritative; these visual replacements follow those nodes.
const trafficArt=(()=>{
  const configs={
    lead:{entry:38,exit:46,plate:'京  は  31·28',plateY:.54,fp:-2.463,rp:2.469,plateW:.43,head:[.63,.83,-2.254],tail:[.66,.92,2.326],sedan:true},
    opposite:{entry:38,exit:46,plate:'京  ひ  21·93',plateY:.54,fp:-2.450,rp:2.467,plateW:.43,head:[.64,.81,-2.227],tail:[.68,.91,2.336],sedan:true},
    taxi:{entry:36,exit:44,plate:'京都500 あ10-28',plateY:.48,fp:-2.232,rp:2.267,plateW:.42,head:[.63,.73,-2.068],tail:[.64,.84,2.161],wheelX:.80,commercial:true},
    bus:{entry:48,exit:58,plate:'京都200 か20-71',plateY:.52,fp:-3.682,rp:3.804,plateW:.52,head:[.84,.55,-3.658],tail:[.91,.53,3.798],wheelX:1.0,commercial:true,authoredBrake:true},
    truck:{entry:36,exit:44,plate:'京都480 つ12-84',plateY:.46,fp:-1.736,rp:1.71,plateW:.37,head:[.56,.77,-1.721],tail:[.54,.47,1.713],wheelX:.65,kei:true,authoredBrake:true}
  };
  const records=[],loaded=new Map(),requested=new Set();
  let initialized=false,loading=false,errorCount=0;
  const state={active:0,activeKinds:[],loaded:0,requested:0,errors:0,originalsRestored:true,brakeActive:0};
  function initialize(){
    if(initialized)return;initialized=true;
    function add(kind,car,sedan){
      if(!car?.root)return;
      const c=configs[kind];
      const host=sedan?car.shell:car.root;
      // Existing shell children are never removed, disposed or repurposed.
      // The original wheel hubs and shadow meshes remain independently
      // rendered. Existing original brake/turn materials keep updating even
      // while the surrogate high shell hides their meshes.
      const wheels=sedan?car.wheels.map(w=>w.joint):car.wheels;
      const originals=host.children.filter(o=>!wheels.includes(o)&&!(o.isMesh&&o.material===shade)).map(o=>[o,o.visible]);
      records.push({kind,c,car,host,sedan,wheels,originals,
        originalWheelX:wheels.map(w=>w.position.x),active:false,node:null});
    }
    add('lead',lead,true);add('opposite',opposite,true);
    for(const x of extraTraffic)add(x.kind,x.mesh,false);
  }
  function getModel(kind){
    if(requested.has(kind)||loading)return;
    requested.add(kind);loading=true;
    new T.GLTFLoader().loadAsync('./assets/gion/traffic/'+kind+'.glb?v=1').then(asset=>{
      if(!asset.scene||!asset.scene.children.length)throw Error('empty '+kind);
      loaded.set(kind,asset);
    }).catch(e=>{errorCount++;console.warn('Traffic art fallback',kind,e);}).finally(()=>{loading=false});
  }
  function addPlate(rec,g){
    const c=rec.c,base=c.kei?'#f1c833':c.commercial?'#1a6040':'#ecebdd',
      fg=c.kei?'#292621':c.commercial?'#fff6e1':'#184632';
    const p=label(c.plate,base,fg,320,110,c.commercial||c.kei?42:53,'sans-serif');
    const h=rec.kind==='bus'?.20:.145;
    plane(g,p,0,c.plateY,c.fp-.022,c.plateW,rec.kind==='bus'?.18:h,PI);
    plane(g,p,0,c.plateY,c.rp+.020,c.plateW,rec.kind==='bus'?.18:h,0);
  }
  function addVehicleExtras(rec,g){
    const c=rec.c;
    if(rec.kind==='bus'){
      // Source GLB has a dark blank destination recess; match the existing
      // game's fictional Gion 207 signage rather than inventing an actual
      // operating timetable. Flush signs are calibrated against the fitted
      // source surface so they don't float off the curved front/rear.
      const dest=label('207　祇園・清水寺','#182b26','#ffd77c',400,76,39,'sans-serif');
      plane(g,dest,0,2.45,-3.585,1.52,.24,PI);
      plane(g,dest,0,2.43,3.743,1.24,.21);
      const sideDest=label('207　祇園','#172823','#ffd17b',264,80,44,'sans-serif');
      plane(g,sideDest,-1.135,2.12,-1.56,.64,.18,-PI/2);
    }else if(rec.kind==='taxi'){
      // Same Kyoto taxi identity and commercial green plate, on the
      // fitted dark sedan rather than the old rectangular model.
      box(g,0x2c3230,0,1.433,.04,.31,.042,.19);
      oval(g,lit,0,1.495,.04,.145,.085,.085,0,0,16);
      const sign=label('京 都','#f4e5b9','#4d3e27',180,80,47,'sans-serif');
      plane(g,sign,0,1.51,-.052,.215,.060,PI);
      plane(g,sign,0,1.51,.132,.215,.060);
    }else if(rec.kind==='truck'){
      // Keep the existing Uji tea cargo and blue canvas roll, but fit to
      // the actual open bed of the downloaded kei truck exterior.
      box(g,teaCrateMat,-.29,.93,.47,.52,.40,.63);
      box(g,teaCrateMat,.29,.91,.76,.50,.36,.58);
      rod(g,0x254463,[-.49,.865,1.18],[.49,.865,1.18],.102,.102,12);
    }
  }
  function build(rec){
    const asset=loaded.get(rec.kind);if(!asset||rec.node)return;
    const g=new T.Group(),body=asset.scene.clone(true),brakeMats=[],signalMats=[[],[]];
    g.add(body);
    body.traverse(o=>{
      if(!o.isMesh)return;
      // A model's material is cloned before per-vehicle emission updates.
      const m=o.material=o.material.clone();
      m.envMap=environment;m.envMapIntensity=.95;
      registerEnvMat(m);
      o.castShadow=true;o.receiveShadow=true;
      if(m.name==='traffic_brake')brakeMats.push(m);
      if(m.name==='traffic_signal_left')signalMats[0].push(m);
      if(m.name==='traffic_signal_right')signalMats[1].push(m);
    });
    addPlate(rec,g);addVehicleExtras(rec,g);
    const c=rec.c,authored=[],blink=[[],[]],headGlows=[];
    // The bus and truck source rear textures lack usable red brake lenses;
    // this thin, actual rear fixture is positioned on the measured rear
    // body surface. Sedan brake patches instead use the original texture
    // triangles (no duplicate or disconnected light housing).
    for(let i=0;i<2;i++){
      const d=i?1:-1,[tx,ty,tz]=c.tail,[hx,hy,hz]=c.head;
      if(c.authoredBrake){
        const w=rec.kind==='bus'?.27:.22,h=rec.kind==='bus'?.15:.105;
        box(g,0x42282a,d*tx,ty,tz+.010,w+.035,h+.032,.018);
        authored.push(box(g,redLens,d*tx,ty+.008,tz+.023,w,h,.018));
        box(g,unlit(0xb26b27),d*tx,ty-h*.65,tz+.016,w*.85,.040,.012);
      }
      if(rec.sedan){
        // Only visible when an existing game's indicator is active; rear
        // signal is mounted on the actual lens rather than flashing a
        // new AI action or adding a persistent duplicated light.
        const ry=d*.29;
        let a=box(g,turnOn,d*tx,ty-.038,tz+.018,.105,.027,.010,ry);
        let f=box(g,turnOn,d*hx,hy-.035,hz-.018,.10,.027,.010,-ry);
        a.visible=f.visible=false;blink[i].push(a,f);
      }
      if(context){
        const hh=new T.Sprite(headHaloMat);hh.position.set(d*hx,hy,hz-.033);
        hh.scale.set(rec.kind==='bus'?.66:.50,.27,1);hh.visible=false;g.add(hh);headGlows.push(hh);
      }
    }
    g.visible=false;rec.host.add(g);g.updateWorldMatrix(true,true);
    rec.node=g;rec.brakeMats=brakeMats;rec.signalMats=signalMats;rec.authored=authored;rec.blink=blink;rec.headGlows=headGlows;
  }
  function setMode(rec,show){
    if(!rec.node||rec.active===show)return;
    rec.node.visible=show;
    for(const [o,vis] of rec.originals)o.visible=show?false:vis;
    for(let i=0;i<rec.wheels.length;i++){
      const w=rec.wheels[i],x=rec.originalWheelX[i];
      // Pure visual track fit on taxi/bus/truck; old wheelbase Z and radius
      // Y, wheel angle/angular speed, actual traffic bounds and state remain
      // exactly as before. Standard restores the original X position.
      w.position.x=show&&rec.c.wheelX?Math.sign(x)*rec.c.wheelX:x;
      w.updateMatrixWorld(true);
    }
    rec.active=show;renderer.shadowMap.needsUpdate=true;
  }
  function syncLamps(rec){
    if(!rec.active)return false;
    const brakes=rec.sedan?rec.car.brake:rec.car.brakeLamps;
    const braking=!!brakes?.some(m=>m.material===lampOn);
    for(const m of rec.brakeMats){m.emissive.setHex(braking?0xff563c:0x8d1b13);m.emissiveIntensity=braking?1.6:.16;}
    for(const m of rec.authored)m.material=braking?lampOn:redLens;
    for(let i=0;i<2;i++){
      const signal=rec.sedan&&rec.car.blink[i].some(m=>m.material===turnOn);
      for(const m of rec.signalMats[i]){m.emissive.setHex(signal?0xffbd42:0x573710);m.emissiveIntensity=signal?1.7:.08;}
      for(const o of rec.blink[i])o.visible=!!signal;
    }
    const glow=typeof currentAtmos==='string'&&currentAtmos!=='day';
    for(const h of rec.headGlows)h.visible=glow;
    return braking;
  }
  function update(enabled,cam){
    if(!context||!cam)return;
    initialize();
    const candidates=records.map(rec=>({rec,d:Math.hypot(cam.position.x-rec.car.root.position.x,cam.position.z-rec.car.root.position.z)}));
    // Stagger download/decode, nearest visible car first; no simultaneous
    // five-model allocation, and no high art download in standard/eco.
    if(enabled){
      const need=candidates.filter(({rec,d})=>rec.car.root.visible&&d<rec.c.exit+20&&!requested.has(rec.kind)).sort((a,b)=>a.d-b.d);
      if(need.length)getModel(need[0].rec.kind);
    }
    const activeKinds=[];let brakeActive=0;
    for(const {rec,d} of candidates){
      const show=!!(enabled&&rec.car.root.visible&&d<(rec.active?rec.c.exit:rec.c.entry)&&loaded.has(rec.kind));
      if(show&&!rec.node)build(rec);
      if(rec.node)setMode(rec,show);
      if(rec.active){activeKinds.push(rec.kind);if(syncLamps(rec))brakeActive++;}
    }
    state.active=activeKinds.length;state.activeKinds=activeKinds;state.loaded=loaded.size;state.requested=requested.size;
    state.errors=errorCount;state.originalsRestored=state.active===0;state.brakeActive=brakeActive;
  }
  return {update,state};
})();
