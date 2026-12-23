'use strict';
// Optional road traffic shells in standard/high. No player/AI/collision changes.
// The existing model roots, wheel rotations and brake/indicator states are
// authoritative; these visual replacements follow those nodes.
const trafficArt=(()=>{
  const configs={
    lead:{entry:82,exit:96,plate:'京  は  31·28',plateY:.54,fp:-2.463,rp:2.469,plateW:.43,head:[.63,.83,-2.254],tail:[.66,.92,2.326],sedan:true},
    opposite:{entry:82,exit:96,plate:'京  ひ  21·93',plateY:.54,fp:-2.450,rp:2.467,plateW:.43,head:[.64,.81,-2.227],tail:[.68,.91,2.336],sedan:true},
    taxi:{entry:82,exit:96,plate:'京都500 あ10-28',plateY:.48,fp:-2.232,rp:2.267,plateW:.42,head:[.63,.73,-2.068],tail:[.64,.84,2.161],wheelX:.80,commercial:true},
    bus:{entry:94,exit:110,plate:'京都200 か20-71',plateY:.52,fp:-3.682,rp:3.804,plateW:.52,head:[.84,.55,-3.658],tail:[.91,.53,3.798],wheelX:1.0,commercial:true,authoredBrake:true},
    truck:{entry:82,exit:96,plate:'京都480 つ12-84',plateY:.46,fp:-1.736,rp:1.71,plateW:.37,head:[.56,.77,-1.721],tail:[.54,.47,1.713],wheelX:.65,kei:true,authoredBrake:true}
  };
  const records=[],loaded=new Map(),requested=new Set(),rimMats=new Map();
  let initialized=false,loading=false,errorCount=0;
  const preloadOrder=['lead','opposite','bus','taxi','truck'];
  const state={active:0,activeKinds:[],loaded:0,requested:0,errors:0,originalsRestored:true,brakeActive:0,mode:'eco',detailed:0};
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
    }).catch(e=>{errorCount++;console.warn('Traffic art fallback',kind,e);}).finally(()=>{loading=false;});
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
  // Use the original source's curved coachwork geometry and color UVs in
  // both modes. Only near high adds the normal/roughness and glass reflection
  // shading. Continuous per-pixel dark window masking avoids polygon seams;
  // glass remains opaque/tinted, not fake transparency over a missing cabin.
  function glassFinish(m,kind){
    const bottom=kind==='bus'?1.12:kind==='truck'?.89:.88;
    const top=kind==='bus'?2.52:kind==='truck'?1.58:1.45;
    const span=kind==='bus'?3.78:kind==='truck'?1.76:1.73;
    m.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 trafficP;').replace('#include <begin_vertex>','#include <begin_vertex>\ntrafficP=position;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 trafficP;').replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        vec3 tx=diffuseColor.rgb;
        float brightness=max(tx.r,max(tx.g,tx.b));
        float neutral=1.0-smoothstep(.10,.34,max(tx.r,max(tx.g,tx.b))-min(tx.r,min(tx.g,tx.b)));
        float tm=smoothstep(${(bottom-.04).toFixed(3)},${(bottom+.10).toFixed(3)},trafficP.y)
          *(1.0-smoothstep(${(top-.07).toFixed(3)},${top.toFixed(3)},trafficP.y))
          *(1.0-smoothstep(${(span-.14).toFixed(3)},${span.toFixed(3)},abs(trafficP.z)))
          *(1.0-smoothstep(.055,.29,brightness))*neutral;
        roughnessFactor=mix(roughnessFactor,.095,tm*.92);
      `).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=mix(metalnessFactor,.38,tm*.82);
      `);
    };
    m.customProgramCacheKey=()=> 'trafficGlass-v2-'+kind;
    if('clearcoat' in m){m.clearcoat=.62;m.clearcoatRoughness=.17;}
    m.envMapIntensity=1.15;
  }
  // Wheel faces are perspective-correct rotating meshes, not a screen HUD.
  // The existing wheel, tire, brake/suspension and spin transforms remain;
  // a lightweight 256px hand-authored radial rim atlas replaces the flat
  // old face only at close high distances. Five distinct styles.
  function rimMaterial(kind){
    if(rimMats.has(kind))return rimMats.get(kind);
    const spokes={lead:10,opposite:5,taxi:8,bus:8,truck:6}[kind];
    const steel=kind==='bus'||kind==='truck';
    const cv=canvas(256,256,(a,w,h)=>{
      a.translate(128,128);const circ=(r,fill)=>{a.beginPath();a.arc(0,0,r,0,Math.PI*2);a.fillStyle=fill;a.fill()};
      circ(127,'#181b20');circ(122,'#c5cbd1');circ(116,'#60666e');circ(109,'#d6dbe0');circ(103,'#242a30');
      let gr=a.createRadialGradient(0,0,5,0,0,103);gr.addColorStop(0,'#777d81');gr.addColorStop(.60,'#8c9396');gr.addColorStop(.80,'#55595b');gr.addColorStop(1,'#25292d');circ(92,gr);
      for(let i=0;i<spokes;i++){
        a.save();a.rotate(i*Math.PI*2/spokes);
        if(steel){a.fillStyle='#15191d';a.beginPath();a.ellipse(0,72,16,24,0,0,Math.PI*2);a.fill();a.strokeStyle='#b4bbc1';a.lineWidth=3;a.stroke();}
        else {const sg=a.createLinearGradient(-14,0,16,0);sg.addColorStop(0,'#525b65');sg.addColorStop(.42,'#e4e8ec');sg.addColorStop(.72,'#a4adb6');sg.addColorStop(1,'#444a51');a.fillStyle=sg;a.beginPath();a.moveTo(-10,20);a.lineTo(12,20);a.lineTo(25,105);a.lineTo(-16,105);a.closePath();a.fill();}
        a.restore();
      }
      circ(40,'#666e77');circ(34,'#b2bac2');
      for(let i=0;i<5;i++){let ang=i*Math.PI*2/5;a.save();a.translate(Math.cos(ang)*24,Math.sin(ang)*24);circ(5,'#363b43');circ(3,'#dde0e4');a.restore()}
      circ(14,'#3e4850');circ(10,'#bbc3c9');
    });
    const mat=new T.MeshStandardMaterial({map:texture(cv),roughness:.42,metalness:.58,envMap:environment,envMapIntensity:1.12});
    registerEnvMat(mat);rimMats.set(kind,mat);return mat;
  }
  function addRims(rec){
    const mat=rimMaterial(rec.kind),faces=[];
    const r=rec.sedan?.269:rec.kind==='bus'?.252:rec.kind==='taxi'?.19:.162;
    const off=rec.sedan?.162:rec.kind==='bus'?.157:rec.kind==='taxi'?.124:.102;
    for(let i=0;i<rec.wheels.length;i++){
      const parent=rec.sedan?rec.car.wheels[i].m:rec.wheels[i],side=Math.sign(rec.originalWheelX[i]);
      const m=new T.Mesh(new T.CircleGeometry(r,32),mat);
      m.position.x=side*off;m.rotation.y=side*PI/2;m.visible=false;parent.add(m);faces.push(m);
    }
    rec.rims=faces;
  }
  function setDetail(rec,detailed){
    if(rec.detailed===detailed)return;rec.detailed=detailed;
    for(const x of rec.surfaces){x.o.material=detailed?x.high:x.standard;x.o.castShadow=detailed;}
    for(const m of rec.rims)m.visible=detailed&&rec.active;
  }
  function build(rec){
    const asset=loaded.get(rec.kind);if(!asset||rec.node)return;
    const g=new T.Group(),body=asset.scene.clone(true),brakeMats=[],signalMats=[[],[]],surfaces=[];
    g.add(body);
    body.traverse(o=>{
      if(!o.isMesh)return;
      // Share UV/color texture. Standard avoids clearcoat, normals and
      // roughness textures entirely; high activates them only nearby.
      const m=o.material.clone(),std=new T.MeshStandardMaterial({
        name:m.name,map:m.map,color:m.color,roughness:.61,metalness:.14,
        envMap:environment,envMapIntensity:.58,side:m.side,
        emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity
      });
      m.envMap=environment;m.envMapIntensity=1.15;
      if(m.name==='traffic_body')glassFinish(m,rec.kind);
      registerEnvMat(m);registerEnvMat(std);
      o.material=std;o.castShadow=false;o.receiveShadow=true;
      surfaces.push({o,high:m,standard:std});
      for(const x of [m,std]){
        if(x.name==='traffic_brake')brakeMats.push(x);
        if(x.name==='traffic_signal_left')signalMats[0].push(x);
        if(x.name==='traffic_signal_right')signalMats[1].push(x);
      }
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
    rec.surfaces=surfaces;rec.detailed=false;addRims(rec);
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
      // exactly as before. Economy restores the original X position.
      w.position.x=show&&rec.c.wheelX?Math.sign(x)*rec.c.wheelX:x;
      w.updateMatrixWorld(true);
    }
    rec.active=show;
    for(const m of rec.rims)m.visible=show&&rec.detailed;
    renderer.shadowMap.needsUpdate=true;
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
    for(const h of rec.headGlows)h.visible=glow&&rec.detailed;
    return braking;
  }
  function update(mode,cam){
    if(!context||!cam)return;
    initialize();
    // Accept boolean callers for safe backward compatibility during a
    // mixed-cache reload; current integration always passes the quality id.
    mode=mode===true?'high':mode===false?'eco':mode;
    const enabled=mode==='high'||mode==='standard';
    const candidates=records.map(rec=>({rec,d:Math.hypot(cam.position.x-rec.car.root.position.x,cam.position.z-rec.car.root.position.z)}));
    // Preload all five route vehicles sequentially while the start/menu
    // screen is visible. Do not wait for an approaching car at 36m:
    // on a phone the model may not arrive before that car has passed.
    if(enabled&&!loading){
      const next=preloadOrder.find(k=>!requested.has(k));
      if(next)getModel(next);
    }
    const activeKinds=[];let brakeActive=0,detailedCount=0;
    for(const {rec,d} of candidates){
      const threshold=mode==='high'?(rec.active?rec.c.exit:rec.c.entry):(rec.active?80:70);
      const show=!!(enabled&&rec.car.root.visible&&d<threshold&&loaded.has(rec.kind));
      if(show&&!rec.node)build(rec);
      if(rec.node){
        setMode(rec,show);
        setDetail(rec,show&&mode==='high'&&d<(rec.detailed?42:34));
      }
      if(rec.active){activeKinds.push(rec.kind);if(syncLamps(rec))brakeActive++;if(rec.detailed)detailedCount++;}
    }
    state.active=activeKinds.length;state.activeKinds=activeKinds;state.loaded=loaded.size;state.requested=requested.size;
    state.errors=errorCount;state.originalsRestored=state.active===0;state.brakeActive=brakeActive;state.mode=mode;state.detailed=detailedCount;
  }
  return {update,state};
})();
