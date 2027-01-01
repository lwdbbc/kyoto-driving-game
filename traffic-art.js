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
  const records=[],loaded=new Map(),requested=new Set(),rimMats=new Map(),rimProtos=new Map();
  let initialized=false,loading=false,errorCount=0;
  const hasR14=typeof trafficR14!=='undefined';
  const preloadOrder=['lead','opposite','bus','taxi','truck'];
  const state={active:0,activeKinds:[],loaded:0,requested:0,errors:0,originalsRestored:true,brakeActive:0,mode:'eco',detailed:0};
  function add(kind,car,sedan){
      if(!car?.root||records.some(r=>r.car===car))return;
      const c=configs[kind];
      const host=sedan?car.shell:car.root;
      // Existing shell children are never removed, disposed or repurposed.
      // The original wheel hubs and shadow meshes remain independently
      // rendered. Existing original brake/turn materials keep updating even
      // while the surrogate high shell hides their meshes.
      const wheels=sedan?car.wheels.map(w=>w.joint):car.wheels;
      const originals=host.children.filter(o=>!wheels.includes(o)&&!(o.isMesh&&(o.material===shade||o.userData?.r98VehicleShadow))).map(o=>[o,o.visible]);
      records.push({kind,c,car,host,sedan,wheels,originals,paletteSeed:records.filter(r=>r.kind===kind).length,
        originalWheelX:wheels.map(w=>w.position.x),active:false,node:null});
  }
  function initialize(){
    if(initialized)return;initialized=true;
    add('lead',lead,true);add('opposite',opposite,true);
    for(const x of extraTraffic)add(x.kind,x.mesh,false);
  }
  // Ring vehicles use the same authored taxi or kei truck assets as the
  // old traffic fleet. Never substitute a truck shell/wheels/plate for a
  // taxi: registration controls rendering only, not collision dimensions.
  function registerHill(car,kind='truck'){initialize();add(kind==='taxi'?'taxi':'truck',car,false);}
  function registerStopBus(car){initialize();add('bus',car,false);}
  const r31Service=car=>typeof r31Stops!=='undefined'&&r31Stops.current()?.mesh===car?r31Stops.current():null;
  const serviceOf=(car,ring,kind)=>extraTraffic.find(c=>c.mesh===car)||r31Service(car)||
    (typeof hillMeetR24!=='undefined'&&hillMeetR24.current()?.mesh===car?hillMeetR24.current():null)||
    (kind==='taxi'?ring.find(c=>c.mesh===car):null);
  let taxiSignMat=null,taxiDoorMat=null;
  function taxiSign(g,body){
    const trim=group(g);
    // Real, low-profile roof lantern with wrap-around ivory housing and
    // green Kyoto taxi mark. Same materials/textures shared by both routes.
    box(trim,0x262d2b,0,1.441,.04,.402,.034,.252);
    oval(trim,unlit(0xfff3ce),0,1.506,.04,.222,.077,.145,0,0,16);
    if(!taxiSignMat)taxiSignMat=ink(canvas(256,100,(a,w,h)=>{
      a.fillStyle='#fff3cf';a.fillRect(0,0,w,h);a.fillStyle='#186746';a.fillRect(0,0,w,11);a.fillRect(0,89,w,11);
      a.font='bold 41px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText('京 都',128,37);a.font='bold 22px sans-serif';a.fillText('TAXI',128,73);
    }),true,{toneMapped:false});
    plane(trim,taxiSignMat,0,1.505,-.108,.337,.106,PI);
    plane(trim,taxiSignMat,0,1.505,.188,.337,.106,0);
    bake(trim);
    // Fit the service mark directly to the curved door by ray sampling;
    // no floating plane, no new collision geometry. Both sides share one
    // material/draw and do not cover handles or window frames.
    if(!taxiDoorMat)taxiDoorMat=ink(canvas(384,96,(a,w,h)=>{
      a.clearRect(0,0,w,h);a.strokeStyle='#dbc784';a.lineWidth=4;
      a.beginPath();a.rect(4,4,w-8,h-8);a.fillStyle='rgba(20,69,52,.90)';a.fill();a.stroke();
      a.fillStyle='#fff3cb';a.textAlign='center';a.textBaseline='middle';a.font='bold 35px sans-serif';a.fillText('京都タクシー',w/2,29);
      a.font='bold 24px sans-serif';a.fillText('KYOTO TAXI',w/2,68);
    }),false,{transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.36,metalness:.16,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const ray=new T.Raycaster(),p=[],u=[],idx=[];
    body.updateWorldMatrix(true,true);
    for(const side of [-1,1]){
      const row=[],start=p.length/3;let ok=true;
      for(let j=0;j<3;j++)for(let i=0;i<5;i++){
        const z=.20+(i/4-.5)*.46*side,y=.69+(j/2-.5)*.117;
        ray.set(V(side*1.35,y,z),V(-side,0,0));ray.far=.62;
        const hit=ray.intersectObject(body,true)[0];
        if(!hit||Math.abs(hit.point.x)<.68){ok=false;break;}
        row.push(hit.point.x+side*.005,hit.point.y,hit.point.z);
      }
      if(!ok||row.length!==45)continue;p.push(...row);
      for(let j=0;j<3;j++)for(let i=0;i<5;i++)u.push(i/4,j/2);
      for(let j=0;j<2;j++)for(let i=0;i<4;i++){const a=start+j*5+i,b=a+1,c=a+5,d=c+1;idx.push(a,c,b,b,c,d);}
    }
    if(idx.length){
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(idx);geo.computeVertexNormals();
      const m=new T.Mesh(geo,taxiDoorMat);m.name='Kyoto Taxi curved door badges';g.add(m);
    }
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
  function addVehicleExtras(rec,g,body){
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
      taxiSign(g,body);
    }else if(rec.kind==='truck'){
      // Keep the existing Uji tea cargo and blue canvas roll, but fit to
      // the actual open bed of the downloaded kei truck exterior.
      box(g,teaCrateMat,-.29,.93,.47,.52,.40,.63);
      box(g,teaCrateMat,.29,.91,.76,.50,.36,.58);
      rod(g,0x254463,[-.49,.865,1.18],[.49,.865,1.18],.102,.102,12);
    }
  }
  // Automotive glazing follows the actual curved body, rather than a
  // screen-space overlay. Sample the same world environment as the rest of
  // Kyoto with view-dependent Fresnel reflection, but retain the dark source
  // albedo and window silhouettes. These meshes lack complete interiors, so
  // do not pretend that the reflective, tinted glass is transparent.
  function glassFinish(m,kind,detailed){
    const category=kind==='bus'?'bus':kind==='truck'?'truck':'sedan';
    const bottom=category==='bus'?1.10:category==='truck'?.87:.86;
    const top=category==='bus'?2.54:category==='truck'?1.60:1.46;
    const span=category==='bus'?3.81:category==='truck'?1.77:1.78;
    m.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 trafficP;\nvarying vec3 trafficN;').replace('#include <begin_vertex>','#include <begin_vertex>\ntrafficP=position;trafficN=normal;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 trafficP;\nvarying vec3 trafficN;').replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        vec3 tx=diffuseColor.rgb;
        float brightness=max(tx.r,max(tx.g,tx.b));
        float neutral=1.0-smoothstep(.12,.38,max(tx.r,max(tx.g,tx.b))-min(tx.r,min(tx.g,tx.b)));
        // Soft, continuous texture and surface-normal mask: leave the roof,
        // pale paint, bright lamps and chrome out of the glass treatment.
        float tm=smoothstep(${(bottom-.05).toFixed(3)},${(bottom+.085).toFixed(3)},trafficP.y)
          *(1.0-smoothstep(${(top-.055).toFixed(3)},${top.toFixed(3)},trafficP.y))
          *(1.0-smoothstep(${(span-.14).toFixed(3)},${span.toFixed(3)},abs(trafficP.z)))
          *(1.0-smoothstep(.06,.30,brightness))*neutral
          *(1.0-smoothstep(.78,.96,abs(normalize(trafficN).y)));
        ${kind==='taxi'?'float taxiPaint=(1.-smoothstep(.11,.28,brightness))*smoothstep(.36,.53,trafficP.y)*(1.-tm); roughnessFactor=mix(roughnessFactor,.165,taxiPaint*.86);':''}
        roughnessFactor=mix(roughnessFactor,${detailed?'.075':'.105'},tm*.94);
      `).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        ${kind==='taxi'?'metalnessFactor=mix(metalnessFactor,.44,taxiPaint*.88);':''}
        metalnessFactor=mix(metalnessFactor,.22,tm*.92);
        // Glazing tint and roughness act on the already scheduled IBL
        // lookup, rather than doing a second expensive environment sample.
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.047,.071),tm*.54);
      `);
    };
    m.customProgramCacheKey=()=> 'trafficGlass-r98-'+category+'-'+(kind==='taxi'?'r102Taxi-':'')+(detailed?'high':'standard');
    if('clearcoat' in m&&detailed){m.clearcoat=.76;m.clearcoatRoughness=.11;}
    m.envMapIntensity=kind==='taxi'?(detailed?1.60:1.40):detailed?1.45:1.12;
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
      circ(127,'#171a1e');circ(123,'#73797c');circ(120,'#d8e0e3');circ(116,'#555f69');circ(111,'#e5e9eb');circ(107,'#787e83');circ(103,'#171c22');
      let gr=a.createRadialGradient(0,0,5,0,0,103);gr.addColorStop(0,'#777d81');gr.addColorStop(.60,'#8c9396');gr.addColorStop(.80,'#55595b');gr.addColorStop(1,'#25292d');circ(92,gr);
      for(let i=0;i<spokes;i++){
        a.save();a.rotate(i*Math.PI*2/spokes);
        if(steel){a.fillStyle='#15191d';a.beginPath();a.ellipse(0,72,16,24,0,0,Math.PI*2);a.fill();a.strokeStyle='#b4bbc1';a.lineWidth=3;a.stroke();}
        else {const sg=a.createLinearGradient(-14,0,16,0);sg.addColorStop(0,'#3b454f');sg.addColorStop(.18,'#9da8b0');sg.addColorStop(.42,'#f0f4f6');sg.addColorStop(.68,'#b9c4c8');sg.addColorStop(.85,'#5e6875');sg.addColorStop(1,'#28333c');a.fillStyle=sg;a.beginPath();a.moveTo(-10,20);a.lineTo(12,20);a.lineTo(25,105);a.lineTo(-16,105);a.closePath();a.fill();}
        a.restore();
      }
      circ(40,'#666e77');circ(34,'#b2bac2');
      for(let i=0;i<5;i++){let ang=i*Math.PI*2/5;a.save();a.translate(Math.cos(ang)*24,Math.sin(ang)*24);circ(5,'#363b43');circ(3,'#dde0e4');a.restore()}
      circ(14,'#3e4850');circ(10,'#bbc3c9');
    });
    const mat=new T.MeshStandardMaterial({map:texture(cv),roughness:.42,metalness:.58,envMap:environment,envMapIntensity:1.12});
    registerEnvMat(mat);rimMats.set(kind,mat);return mat;
  }
  // True relief alloy/pressed-steel rims for close high mode. Each
  // prototype is baked by material, cloned with shared geometry, and rotates
  // on the original wheel joint. No change to tire radius/contact or steering.
  function rimPrototype(kind){
    if(rimProtos.has(kind))return rimProtos.get(kind);
    const g=new T.Group(),steel=kind==='bus'||kind==='truck';
    const metal=registerEnvMat(new T.MeshStandardMaterial({color:steel?0x9aa3a8:0xc4ccd1,metalness:.8,roughness:steel?.48:.29,envMap:environment,envMapIntensity:1.3}));
    const dark=new T.MeshStandardMaterial({color:0x161c22,roughness:.57,metalness:.24});
    const rotor=new T.MeshStandardMaterial({color:0x565d62,roughness:.75,metalness:.60});
    const put=(geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
    const disc=(r,z,h,mat,n=28)=>{const m=put(new T.CylinderGeometry(r,r,h,n),mat,0,0,z);m.rotation.x=PI/2;return m;};
    disc(.86,-.022,.025,dark,32);
    disc(.69,-.006,.012,rotor,28);
    put(new T.TorusGeometry(.916,.033,6,36),metal,0,0,.014);
    put(new T.TorusGeometry(.853,.015,6,36),metal,0,0,.027);
    const n={lead:10,opposite:5,taxi:8,bus:8,truck:6}[kind];
    if(steel){
      // Stamped steel vents are genuine spaces between ring segments.
      for(let i=0;i<n;i++){
        const a=i*tau/n;
        const m=put(new T.RingGeometry(.36,.86,4,1,a+.12,tau/n-.24),metal,0,0,.014);
        m.material.side=T.DoubleSide;
      }
    }else{
      for(let i=0;i<n;i++){
        const a=i*tau/n,sw=kind==='opposite'?.118:.075;
        const corners=[[-sw*.72,.26],[sw*.68,.26],[sw*1.22+.07,.84],[-sw*.80+.045,.84]];
        const pv=[];for(const z of [-.008,.036])for(const [x,y] of corners)pv.push(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z);
        const ix=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pv,3));geo.setAttribute('uv',new T.Float32BufferAttribute(new Array(16).fill(0),2));geo.setIndex(ix);geo.computeVertexNormals();
        put(geo,metal);
      }
    }
    disc(steel?.34:.30,.032,.055,metal,24);
    disc(.12,.070,.024,dark,16);
    for(let i=0;i<5;i++){
      const q=i*tau/5;
      const bolt=put(new T.CylinderGeometry(.046,.046,.045,6),metal,.213*cos(q),.213*sin(q),.056);
      bolt.rotation.x=PI/2;
    }
    bake(g);rimProtos.set(kind,g);return g;
  }
  function addRims(rec){
    const mat=rimMaterial(rec.kind),faces=[],relief=[],proto=rimPrototype(rec.kind);
    const r=rec.sedan?.269:rec.kind==='bus'?.252:rec.kind==='taxi'?.19:.162;
    const off=rec.sedan?.162:rec.kind==='bus'?.157:rec.kind==='taxi'?.124:.102;
    for(let i=0;i<rec.wheels.length;i++){
      const parent=rec.sedan?rec.car.wheels[i].m:rec.wheels[i],side=Math.sign(rec.originalWheelX[i]);
      const m=new T.Mesh(new T.CircleGeometry(r,32),mat);
      m.position.x=side*off;m.rotation.y=side*PI/2;m.visible=false;parent.add(m);faces.push(m);
      const v=proto.clone(true);v.scale.setScalar(r);v.position.x=side*off;
      v.rotation.y=side*PI/2;v.visible=false;parent.add(v);relief.push(v);
    }
    rec.rims=faces;rec.rimRelief=relief;
  }
  // Small lens strips follow the actual front surface via bounded geometric
  // ray sampling. No detached billboard/box or geometry through the body.
  // Existing source headlights remain; the strip adds a daytime running
  // detail and a physically located emitter when the weather is dark.
  function frontLens(body,rec,side,rear=false){
    const [hx,hy,hz]=rear?rec.c.tail:rec.c.head,kind=rec.kind;
    const width=rear?.19:kind==='truck'?.105:kind==='bus'?.19:.19;
    const height=rear?.048:kind==='truck'?.033:kind==='bus'?.049:.035;
    const ray=new T.Raycaster(),pts=[],uv=[],idx=[];
    body.updateWorldMatrix(true,true);
    for(let j=0;j<=2;j++)for(let i=0;i<=4;i++){
      const x=side*hx+(i/4-.5)*width,y=hy+(j/2-.5)*height;
      ray.set(V(x,y,hz+(rear?1.4:-1.4)),V(0,0,rear?-1:1));ray.far=2.5;
      const hit=ray.intersectObject(body,true)[0];if(!hit)return null;
      if(abs(hit.point.z-hz)>.48)return null;
      pts.push(hit.point.x,hit.point.y,hit.point.z+(rear?.006:-.004));uv.push(i/4,j/2);
    }
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){const a=j*5+i,b=a+1,c=a+5,d=c+1;if(rear)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const mat=rear?redLens:registerEnvMat(new T.MeshStandardMaterial({color:0xf0efdc,envMap:environment,envMapIntensity:1.0,metalness:.25,roughness:.19,emissive:0xfff1db,emissiveIntensity:.07,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    const m=new T.Mesh(geo,mat);m.visible=false;return m;
  }
  function setDetail(rec,detailed,near){
    if(rec.detailed!==detailed){
      rec.detailed=detailed;
      for(const x of rec.surfaces){x.o.material=detailed?x.high:x.standard;x.o.castShadow=detailed;}
    }
    if(rec.near!==near||rec.rimDetail!==detailed||rec.visualActive!==rec.active){
      rec.near=near;rec.rimDetail=detailed;rec.visualActive=rec.active;
      for(const m of rec.rims)m.visible=rec.active&&near&&!detailed;
      for(const m of rec.rimRelief)m.visible=rec.active&&detailed;
      for(const m of rec.lenses)m.visible=rec.active&&near;
    }
  }
  function build(rec){
    const asset=loaded.get(rec.kind);if(!asset||rec.node)return;
    const g=new T.Group(),body=asset.scene.clone(true),brakeMats=[],signalMats=[[],[]],surfaces=[];
    if(hasR14)rec.r14u=trafficR14.uniforms(rec.kind);rec.glazing=[];rec.sourceMeshes=[];const openGlass=[];
    g.add(body);
    body.traverse(o=>{
      if(!o.isMesh)return;
      // Share UV/color texture. Standard avoids clearcoat, normals and
      // roughness textures entirely; high activates them only nearby.
      const m=o.material.clone(),std=new T.MeshStandardMaterial({
        name:m.name,map:m.map,color:m.color,roughness:m.name==='traffic_body'?.31:.47,metalness:m.name==='traffic_body'?.44:.20,
        envMap:environment,envMapIntensity:.82,side:m.side,
        emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity
      });
      m.envMap=environment;m.envMapIntensity=1.15;
      if(m.map){const target=min(4,renderer.capabilities.getMaxAnisotropy());if(m.map.anisotropy!==target){m.map.anisotropy=target;m.map.needsUpdate=true;}}
      if(hasR14&&rec.kind==='opposite'){o.geometry=o.geometry.clone();o.userData.r14Base=o.geometry.attributes.position.array.slice();}
      rec.sourceMeshes.push(o);
      if(m.name==='traffic_body'){
        glassFinish(m,rec.kind,true);glassFinish(std,rec.kind,false);
        if(hasR14){
        trafficR14.install(m,rec.kind,rec.r14u);trafficR14.install(std,rec.kind,rec.r14u);
        const glassMat=new T.MeshStandardMaterial({name:'r14_glazing',map:m.map,color:0xffffff,roughness:.13,metalness:.08,envMap:environment,envMapIntensity:.85,transparent:true,opacity:1,depthWrite:false,side:T.FrontSide});
        glassFinish(glassMat,rec.kind,false);trafficR14.install(glassMat,rec.kind,rec.r14u,true);registerEnvMat(glassMat);
        const glassNode=new T.Mesh(trafficR14.glazingGeometry(o.geometry,rec.kind),glassMat);glassNode.frustumCulled=false;glassNode.position.copy(o.position);glassNode.quaternion.copy(o.quaternion);glassNode.scale.copy(o.scale);glassNode.visible=false;glassNode.renderOrder=3;openGlass.push([o.parent,glassNode]);rec.glazing.push(glassNode);
        }
      }
      registerEnvMat(m);registerEnvMat(std);
      o.material=std;o.castShadow=false;o.receiveShadow=true;
      surfaces.push({o,high:m,standard:std});
      for(const x of [m,std]){
        if(x.name==='traffic_brake')brakeMats.push(x);
        if(x.name==='traffic_signal_left')signalMats[0].push(x);
        if(x.name==='traffic_signal_right')signalMats[1].push(x);
      }
    });
    for(const [host,glassNode] of openGlass)host.add(glassNode);
    if(hasR14){
      trafficR14.plates(rec,g);
      rec.cabin=trafficR14.cabin(rec,g);
      if(rec.kind==='opposite')rec.roofRails=trafficR14.rails(rec,g);
      if(rec.kind==='bus')rec.door=trafficR14.busDoor(g);
    }else addPlate(rec,g);
    addVehicleExtras(rec,g,body);
    const c=rec.c,authored=[],blink=[[],[]],headGlows=[],lenses=[];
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
      if(true){
        // Only visible when an existing game's indicator is active; rear
        // signal is mounted on the actual lens rather than flashing a
        // new AI action or adding a persistent duplicated light.
        const ry=rec.sedan||rec.kind==='taxi'?d*.24:0;
        let a=box(g,turnOn,d*tx,ty-.064,tz+.027,rec.kind==='bus'?.19:.112,.042,.020,ry);
        let f=box(g,turnOn,d*hx,hy-.045,hz-.025,rec.kind==='bus'?.19:.108,.041,.020,-ry);
        a.visible=f.visible=false;blink[i].push(a,f);
      }
      const lens=frontLens(body,rec,d);if(lens){g.add(lens);lenses.push(lens);}
      // In the taxi source atlas rear LEDs are a blurred patch. A thin red
      // strip conforms to the actual housing and uses the same existing
      // brake material and physical brake state as the other traffic cars.
      if(rec.kind==='taxi'){const tail=frontLens(body,rec,d,true);if(tail){tail.visible=true;g.add(tail);authored.push(tail);}}
      if(context){
        const hh=new T.Sprite(headHaloMat);hh.position.set(d*hx,hy,hz-.033);
        hh.scale.set(rec.kind==='bus'?.66:.50,.27,1);hh.visible=false;g.add(hh);headGlows.push(hh);
      }
    }
    g.visible=false;rec.host.add(g);g.updateWorldMatrix(true,true);
    rec.surfaces=surfaces;rec.detailed=false;addRims(rec);
    rec.node=g;rec.lenses=lenses;rec.brakeMats=brakeMats;rec.signalMats=signalMats;rec.authored=authored;rec.blink=blink;rec.headGlows=headGlows;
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
    // Detail visibility is reconciled after switching body shells.
    renderer.shadowMap.needsUpdate=true;
  }
  function syncLamps(rec,service){
    if(!rec.active)return false;
    const brakes=rec.sedan?rec.car.brake:rec.car.brakeLamps;
    const braking=!!brakes?.some(m=>m.material===lampOn);
    for(const m of rec.brakeMats){m.emissive.setHex(braking?0xff563c:0x8d1b13);m.emissiveIntensity=braking?1.6:.16;}
    for(const m of rec.authored)m.material=braking?lampOn:redLens;
    for(let i=0;i<2;i++){
      const signal=rec.sedan?rec.car.blink[i].some(m=>m.material===turnOn):!!(service?.signalSide===i+1&&sin(((typeof trafficClock==='function'?trafficClock():0)+.001)*PI/.39)>0);
      for(const m of rec.signalMats[i]){m.emissive.setHex(signal?0xffbd42:0x573710);m.emissiveIntensity=signal?1.7:.08;}
      for(const o of rec.blink[i])o.visible=!!signal;
    }
    const glow=typeof currentAtmos==='string'&&currentAtmos!=='day';
    for(const h of rec.headGlows)h.visible=glow&&rec.near;
    for(const h of rec.lenses){h.material.emissiveIntensity=glow?1.45:.095;h.material.emissive.setHex(glow?0xffecd1:0xfff8e8);}
    return braking;
  }
  function update(mode,cam){
    if(!context||!cam)return;
    initialize();
    r98VehicleFinish.updatePolice();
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
    const ring=typeof loopR26!=='undefined'?loopR26.trafficCars(true):[];
    const busService=extraTraffic.find(c=>c.kind==='bus');
    const nearCars=new Set(candidates.filter(({rec,d})=>enabled&&rec.car.root.visible&&(d<34||rec.kind==='bus'&&(r31Service(rec.car)||busService)?.doorOpen>.01&&d<46)&&loaded.has(rec.kind)).sort((a,b)=>(b.rec.kind==='bus'&&(r31Service(b.rec.car)||busService)?.doorOpen>.01?100:0)-(a.rec.kind==='bus'&&(r31Service(a.rec.car)||busService)?.doorOpen>.01?100:0)+a.d-b.d).slice(0,mode==='high'?2:1).map(x=>x.rec));
    const fleet=[];let cabinCount=0,occupantCount=0,openDoors=0;
    for(const {rec,d} of candidates){
      const c=serviceOf(rec.car,ring,rec.kind);
      const threshold=mode==='high'?(rec.active?rec.c.exit:rec.c.entry):(rec.active?80:70);
      const show=!!(enabled&&rec.car.root.visible&&d<threshold&&loaded.has(rec.kind));
      if(show&&!rec.node)build(rec);
      if(rec.node){
        setMode(rec,show);
        setDetail(rec,show&&mode==='high'&&d<(rec.detailed?42:34),show&&d<(rec.near?40:30));
        if(hasR14&&typeof trafficDriverState==='function'){
        const serial=rec.kind==='opposite'?(trafficDriverState()?.passSerial||0):(c?.serial||0);
        const near=show&&nearCars.has(rec);
        trafficR14.sync(rec,serial+rec.paletteSeed,near,c,trafficClock());
        if(show){fleet.push(rec.profile.name);if(near){cabinCount++;occupantCount+=rec.cabin.count;}if(rec.r14u.r14Door.value)openDoors++;}
        }
      }
      if(rec.car.r23Blink){
        const on=sin((trafficClock()+.001)*PI/.39)>0;
        for(let i=0;i<2;i++)for(const m of rec.car.r23Blink[i])m.visible=!rec.active&&on&&c?.signalSide===i+1;
      }
      if(rec.active){activeKinds.push(rec.kind);if(syncLamps(rec,c))brakeActive++;if(rec.detailed)detailedCount++;}
    }
    if(hasR14&&typeof trafficDriverState==='function'){
      const busRec=records.find(r=>r.kind==='bus');
      const ready=!!(busRec?.active&&nearCars.has(busRec)&&busRec.door);
      trafficR14.servicePeople(busService,trafficDriverState(),ready);
    }
    state.active=activeKinds.length;state.activeKinds=activeKinds;state.loaded=loaded.size;state.requested=requested.size;
    state.errors=errorCount;state.originalsRestored=state.active===0;state.brakeActive=brakeActive;state.mode=mode;state.detailed=detailedCount;state.fleet=fleet;state.cabins=cabinCount;state.occupants=occupantCount;state.openDoors=openDoors;
    if(/[?&]qaFPS=1(?:&|$)/.test(location.search)||location.hash==='#capture')state.taxis=records.filter(r=>r.kind==='taxi').map(r=>({active:r.active,detailed:r.detailed,
      profile:r.profile?.name||null,source:extraTraffic.some(c=>c.mesh===r.car)?'cross':'ring',
      registeredKind:r.kind,bodyKind:r.node?'taxi':null,visible:r.car.root.visible,
      wheelX:r.wheels.map(w=>w.position.x)}));
  }
  return {update,state,registerHill,registerStopBus};
})();
