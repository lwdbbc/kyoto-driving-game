'use strict';
// R15: local street-life geometry and atmosphere. No new render targets,
// asset requests, controls, physics, people, vehicles, or audio changes.
const streetAtmosR15=(()=>{
  const entries=[],ids=new WeakSet(),stats={registered:0,active:0,glow:0,steam:0,glass:0,curtains:0,props:0,poles:0,mix:1,errors:0};
  const clock={value:0},wind={value:1},viewer={value:new T.Vector3()};
  let glowTex,steamTex,routeCloth,glassMat,reflectMood='',phase=null,sharedLamp=null,openMap=null,mood='day',time=0;
  const levels={day:.06,sunset:.38,dusk:1,rain:.39};
  const level=m=>typeof seasonR21!=='undefined'&&seasonR21.raining&&m==='day'?.39:(levels[m]??.06);
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const hash=(x,z)=>Math.abs(Math.sin(x*9.13+z*1.17)*14321.123)%1;
  function clothShader(mat){
    if(!context)return mat;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.r15Time=clock;shader.uniforms.r15Wind=wind;shader.uniforms.r15Viewer=viewer;
      shader.vertexShader='uniform float r15Time; uniform float r15Wind; uniform vec3 r15Viewer;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 wpos=(modelMatrix*vec4(position,1.0)).xyz;
        // Top edge is pinned. UVs are inside a 4x4 atlas cell; lower edge
        // rolls gently with independent phase and a little transverse ripple.
        float v=fract(uv.y*4.0), hang=pow(clamp((0.985-v)/0.97,0.0,1.0),1.6);
        float pulse=sin(r15Time*1.75+wpos.z*0.41+wpos.x*0.68);
        float curl=sin(r15Time*2.4+wpos.x*5.0+wpos.z*5.0);
        float nearFade=1.0-smoothstep(22.0,62.0,distance(wpos,r15Viewer));
        transformed+=normal*(hang*(0.18*pulse+0.065*curl)*r15Wind*nearFade);
        transformed.y+=hang*0.045*abs(pulse)*r15Wind*nearFade;`);
    };
    mat.customProgramCacheKey=()=> 'kyoto-r15-noren-1';
    return mat;
  }
  function snapshot(){
    // Copy only lighting/sky/water properties which interpolate naturally.
    // Env-map selection, rain visibility, wipers and the preset button stay
    // immediate. The underlying preset remains the canonical target.
    const refs=[];
    const prop=(obj,key)=>{if(obj&&obj[key]!==undefined){const v=obj[key];if(typeof v==='number'||v?.isColor||v?.isVector3)refs.push({obj,key,v:typeof v==='number'?v:v.clone()});}};
    for(const k of ['sunDir','zenithCol','horizonCol','cloudCol','cloudShade','sunCol','nightAmt'])prop(skyUniforms[k],'value');
    for(const k of ['sunDir','deepCol','skyCol','zenithCol','fogCol','glintCol','lanternAmt'])prop(waterUniforms[k],'value');
    prop(sun,'color');prop(sun,'intensity');prop(hemi,'color');prop(hemi,'groundColor');prop(hemi,'intensity');prop(rimLight,'color');prop(rimLight,'intensity');
    prop(scene.fog,'color');prop(scene.fog,'density');prop(scene,'background');if(context)prop(renderer,'toneMappingExposure');
    // R19: the ground, mountains, existing lamp meshes and headlights
    // follow the same transition; never reset them before the fade.
    prop(glowHaloMat,'opacity');prop(glowHaloMat,'color');prop(lit,'color');
    prop(headBeamMat,'opacity');prop(headHaloMat,'opacity');prop(tailHaloMat,'opacity');
    prop(teahouseFacadeMat,'emissiveIntensity');prop(airMotes?.mat,'opacity');prop(airMotes?.mat,'color');prop(airMotes?.mat,'size');
    for(const m of ridgeMats)prop(m,'color');
    for(const m of hillVistaMats)prop(m,'color');
    for(const m of leaves)prop(m,'color');
    prop(willowMat,'color');prop(sunOffset,'x');prop(sunOffset,'y');prop(sunOffset,'z');
    return refs;
  }
  function write(a,b,k){if(typeof a.v==='number')a.obj[a.key]=mix(a.v,b.v,k);else a.obj[a.key].copy(a.v).lerp(b.v,k);}
  function setMood(next,previous,before,animated){
    let from=brightness();mood=next;
    if(!context||!animated||!before){phase=null;stats.mix=1;setEnvironmentMood(next);return;}
    const after=snapshot();if(before.length!==after.length){phase=null;return;}
    phase={start:null,from,to:level(next),before,after,envChanged:false};stats.mix=0;
    for(let i=0;i<before.length;i++)write(before[i],after[i],0);
    playerHeadBeams.visible=headBeamMat.opacity>.01;
  }
  function fraction(delay=0){
    if(!phase||phase.start===null)return phase?0:1;
    return smooth((time-phase.start-delay)/6);
  }
  function brightness(delay=0){return phase?mix(phase.from,phase.to,fraction(delay)):level(mood);}
  function tick(t,cam){
    time=Number.isFinite(t)?t:0;clock.value=time;viewer.value.copy(cam.position);wind.value=isRainR21()?1.48:1;
    if(phase){if(phase.start===null||time<phase.start)phase.start=time;
      const k=fraction();stats.mix=k;for(let i=0;i<phase.before.length;i++)write(phase.before[i],phase.after[i],k);
      if(k>=.50&&!phase.envChanged){setEnvironmentMood(mood);phase.envChanged=true;}
      playerHeadBeams.visible=headBeamMat.opacity>.01;
      if(time-phase.start>=9){phase=null;stats.mix=1;}
    }
  }
  function textures(){
    if(glowTex)return;
    glowTex=texture(canvas(96,96,(a,w,h)=>{
      const g=a.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
      g.addColorStop(0,'rgba(255,235,184,1)');g.addColorStop(.15,'rgba(255,191,102,0.80)');
      g.addColorStop(.42,'rgba(255,151,62,0.52)');g.addColorStop(.78,'rgba(255,115,34,0.12)');g.addColorStop(1,'rgba(255,115,34,0)');
      a.fillStyle=g;a.fillRect(0,0,w,h);
    }));
    steamTex=texture(canvas(96,96,(a,w,h)=>{
      // Soft, asymmetric overlapping wisps, not opaque smoke balls.
      for(let j=0;j<7;j++){const x=w*(.5+.12*Math.sin(j*2.4)),y=h*(.42+.14*Math.cos(j*2.2)),r=w*(.22+.025*(j%3));
        const g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(241,239,226,0.40)');g.addColorStop(.42,'rgba(238,237,228,0.20)');g.addColorStop(1,'rgba(230,228,221,0)');
        a.fillStyle=g;a.fillRect(0,0,w,h);}
    }));
    openMap=texture(canvas(96,160,(a,w,h)=>{a.fillStyle='#47382a';a.fillRect(0,0,w,h);a.fillStyle='#f1d8a2';a.fillRect(5,5,w-10,h-10);a.fillStyle='#5b3526';a.font='bold 39px serif';a.textAlign='center';['営','業','中'].forEach((c,j)=>a.fillText(c,w/2,46+j*44));}));
    glassMat=new T.MeshStandardMaterial({color:0xbdcfdd,metalness:.82,roughness:.23,envMap:environment,envMapIntensity:1.33,
      transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});
  }
  const rect=new T.PlaneGeometry(1,1);
  function sprite(g,map,x,y,z,s,add=true){
    const mat=new T.SpriteMaterial({map,transparent:true,opacity:0,depthWrite:false,depthTest:true,
      blending:add?T.AdditiveBlending:T.NormalBlending,toneMapped:!add,fog:true});
    const o=new T.Sprite(mat);g.add(o);o.position.set(x,y,z);o.scale.set(s,s,1);return o;
  }
  function add(rec,opts){if(ids.has(rec))return;ids.add(rec);entries.push({rec,...opts,seed:hash(rec.x,rec.z),node:null});stats.registered=entries.length;}
  function r15ClothMat(){
    if(routeCloth)return routeCloth;
    const labels=['茶','麺','京','珈琲','和','菓','染','宿'];
    const cols=['#405d52','#794448','#31536d','#6e5142','#435e68','#9b624c','#4e4767','#73634a'];
    const map=texture(canvas(512,512,(a,w,h)=>{
      for(let i=0;i<16;i++){const x=i%4*128,y=Math.floor(i/4)*128,c=cols[i%8];
        a.fillStyle=c;a.fillRect(x,y,128,128);
        a.globalAlpha=.09;a.strokeStyle='#fff9df';for(let j=0;j<128;j+=4){a.beginPath();a.moveTo(x+j,y);a.lineTo(x+j,y+128);a.stroke();}
        a.globalAlpha=1;a.fillStyle='#f2e5c8';a.fillRect(x+2,y+112,124,3);
        a.font='bold 36px serif';a.textAlign='center';a.fillText(labels[i%8],x+64,y+71);
      }
    }));
    routeCloth=clothShader(new T.MeshStandardMaterial({map,color:0xffffff,side:T.DoubleSide,roughness:.95,envMapIntensity:.08}));
    return routeCloth;
  }
  function routeCurtain(g,d,x,z,w,h=.52){
    if(!context)return;
    const id=({tea:0,ramen:1,soba:1,pottery:2,coffee:3,cafe:3,dining:3,wagashi:5,textile:6,inn:7,kimono:6})[d.type]??4;
    const width=Math.min(1.92,w*.26),y=2.46;
    for(let j=0;j<3;j++){
      let geo=new T.PlaneGeometry(width/3-.027,h,4,4),uv=geo.attributes.uv,pos=geo.attributes.position;
      for(let k=0;k<uv.count;k++){const u=uv.getX(k),v=uv.getY(k);
        uv.setXY(k,(id%4+.014+.972*(j+u)/3)/4,(3-Math.floor(id/4)+.014+.972*v)/4);
        pos.setZ(k,.018*Math.sin(u*Math.PI*2)*(1-v));}
      mesh(g,geo,r15ClothMat(),x+(j-1)*width/3,y,z);
    }
    rod(g,0x43372e,[x-width*.53,y+h/2,z],[x+width*.53,y+h/2,z],.018,.018,6);
    stats.curtains++;
  }
  const food=new Set(['tea','ramen','soba','cafe','coffee','dining','bakery','deli','sweets','wagashi']);
  function lamp(g,x,y,z,style){
    const warm=sharedLamp??=new T.MeshStandardMaterial({color:0xf2bb76,roughness:.72,emissive:0xffa750,emissiveIntensity:.3});
    // The shared lamp material stays in the street batch; in the animated
    // nearby overlay only the halo and spill change per address.
    rod(g,0x48392c,[x,y+.2,z],[x,y+.39,z],.012,.012,6);
    oval(g,warm,x,y,z,.102,.18,.103,0,0,9);
    for(const sy of [-1,1])rod(g,0x46332b,[x,y+sy*.17-.014,z],[x,y+sy*.17+.014,z],.077,.077,8);
  }
  function machine(g,x,z,red){
    const b=group(g,x,.17,z),body=red?0x9c3e37:0xe3e3dc;
    r45Solid.fixture(b,0,0,.025,.84,.43,'vending');
    box(b,body,0,.84,0,.83,1.68,.37);box(b,0x353b40,0,.95,.20,.70,.92,.015);
    box(b,0xcbd8dd,0,1.08,.218,.63,.63,.018);
    for(let r=0;r<3;r++)for(let c=0;c<5;c++){
      const cc=[0xceb251,0x648a64,0xb74f3b,0x5081a1,0xd9d9cd][(r+c)%5];
      box(b,cc,(c-2)*.118,1.31-r*.19,.239,.078,.138,.023);
      box(b,0x212831,(c-2)*.118,1.216-r*.19,.24,.068,.023,.02);
    }
    box(b,0x283036,-.09,.28,.211,.53,.19,.032);box(b,0x969e9e,.31,.73,.216,.08,.20,.03);
    box(b,0xd8e6e2,.31,.82,.24,.048,.05,.01);stats.props++;
  }
  function bike(g,x,z,variant){
    const b=group(g,x,.17,z),col=variant?0x9c513b:0x3e6461;
    for(const xx of [-.48,.48]){ring(b,0x252829,xx,.29,0,.275,.026,0,0,12);ring(b,0x929a9b,xx,.29,0,.24,.008,0,0,10);
      for(let i=0;i<6;i++){const a=i*Math.PI/3;rod(b,0x8a9295,[xx,.29,0],[xx+.23*cos(a),.29+.23*sin(a),0],.004,.004,4);}}
    for(const [a,c] of [[[-.48,.29,0],[-.16,.71,0]],[[-.16,.71,0],[.3,.61,0]],[[-.16,.71,0],[.04,.29,0]],[[-.48,.29,0],[.04,.29,0]],[[.04,.29,0],[.3,.61,0]],[[.3,.61,0],[.48,.29,0]],[[.3,.61,0],[.28,.86,0]]])rod(b,col,a,c,.018,.018,6);
    box(b,0x363132,-.16,.74,0,.18,.046,.12);rod(b,0x939a97,[.28,.86,-.18],[.28,.86,.18],.014,.014,6);box(b,0x8d8d78,.43,.69,.01,.21,.18,.26);stats.props++;
  }
  function decoratePole(g,x,s,j,d){
    // Detail the existing concrete poles (no extra pole in the footway).
    if(j>4)return;
    for(let z of [-1,1])for(let k of [-.87,.72,1.05])rod(g,0xc0beb1,[x+k,8.23,-s+z*.065],[x+k,8.38,-s+z*.065],.043,.043,6);
    if(j%2===0){rod(g,0x717979,[x-d*.17,5.65,-s],[x-d*.17,6.44,-s],.195,.195,9);
      for(let y of [5.73,6.35])rod(g,0x464b4c,[x-d*.17,y-.025,-s],[x-d*.17,y+.025,-s],.205,.205,9);
      box(g,0x676d6b,x+d*.03,4.99,-s,.27,.37,.24);
      path(g,0x303333,[[x-d*.16,6.44,-s],[x-d*.38,6.89,-s],[x-d*.55,8.33,-s]],.018,7,4);
    }
    // Striped protective sleeve on lower pole, warning and address plates.
    for(let i=0;i<3;i++)rod(g,i%2?0x343636:0xb8a253,[x,.32+i*.19,-s],[x,.48+i*.19,-s],.154,.154,8);
    box(g,0xeee8d8,x-d*.145,1.76,-s,.025,.26,.14);stats.poles++;
  }
  function registerGion(g,rec,s,door,w){
    const lamps=[];
    if(s.id===7)for(let j=0;j<3;j++)lamps.push([-w*.33+j*.55,2.65,1.81,1.48]);
    else if(![4,5,11,13].includes(s.id))lamps.push([w*.17,2.58,1.73,1.38]);
    const sign=[(s.id%3===0?-.40:.39)*w,s.sign==='vertical'?3.13:2.81+(s.id%3)*.17,1.85,1.02];
    if(s.cover==='noren'||s.cover==='short')stats.curtains++;
    if(s.id===5)machine(g,-w*.38,1.42,false);
    if(s.id===12)bike(g,-w*.31,1.43,true);
    add(rec,{source:'gion',y:0,ry:rec.angle,w,lamps,sign,steam:food.has(s.goods),steamX:door*w,steamZ:1.4,
      glass:s.layout!=='lattice'&&s.layout!=='fabric',windowX:(door>0?-.24:.24)*w,windowZ:1.215,windowW:w*.29,
      glassY:1.48,glassH:1.48,front:1.3,hill:false});
  }
  function registerRoute(g,rec,d,depth,w){
    if(!context)return;
    const traditional=['tea','ramen','soba','pottery','wagashi','textile','kimono','inn','pickles'].includes(d.type);
    if(traditional&&(rec.hill||d.source==='shared'||d.variation%2===0))routeCurtain(g,d,d.door*w,depth+.11,w,rec.hill?.45:.51);
    let lamps=[];
    if(d.fixture==='lantern')lamps.push([(d.door>0?-.22:.18)*w,2.36,depth+.27,1.12]);
    else if(food.has(d.type)){
      const lx=d.door*w+(d.door<0?-.65:.65);lamp(g,lx,2.55,depth+.18,'paper');lamps.push([lx,2.55,depth+.39,1.18]);
    }
    if(!rec.hill&&d.variation===1&&['coffee','books','design','cafe'].includes(d.type))bike(g,-w*.31,depth+.29,d.seed%2);
    if(!rec.hill&&d.variation===2&&['travel','inn','deli'].includes(d.type))machine(g,-w*.42,depth+.27,!!(d.seed%2));
    add(rec,{source:'route',y:rec.y,ry:rec.ry,w,lamps,sign:[w*.42,2.36,depth+.30,.92],
      steam:food.has(d.type),steamX:d.door*w,steamZ:depth+.16,glass:!['textile','fabric','kimono','inn'].includes(d.type),
      windowX:(d.door>0?-.22:.22)*w,windowZ:depth+.045,windowW:w*.28,glassY:1.53,glassH:1.40,front:depth+.12,hill:rec.hill});
  }
  function build(e){
    textures();const r=e.rec,g=group(scene,r.x,e.y,r.z,e.ry);g.name='r15-street-'+e.source+'-'+r.x+'-'+r.z;
    g.visible=false;
    const halo=e.lamps.map(([x,y,z,s])=>sprite(g,glowTex,x,y,z,s));
    // Sign glow is deliberately smaller than lantern bloom, mounted at
    // the sign itself; the shadowed facade remains readable.
    const sign=e.sign?sprite(g,glowTex,...e.sign):null;
    let glass=null;
    if(e.glass){glass=mesh(g,rect,glassMat,e.windowX,e.glassY,e.windowZ);glass.scale.set(e.windowW,e.glassH,1);glass.renderOrder=2;}
    const vapour=e.steam?Array.from({length:3},()=>sprite(g,steamTex,e.steamX,2.10,e.steamZ,.45,false)):[];
    const spill=e.lamps.length&&!e.hill&&e.source!=='river'?mesh(g,rect,new T.MeshBasicMaterial({map:glowTex,transparent:true,opacity:0,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide}),e.lamps[0][0],.189,e.front+.86):null;
    if(spill){spill.rotation.x=-PI/2;spill.scale.set(2.35,2.55,1);}
    // Physical warm light under selected eaves and an open-business plaque.
    // These are surface emitters, not additional shadow-casting lights.
    let bar=null,barGlow=null,open=null;
    if(e.source!=='river'){
      const mm=new T.MeshStandardMaterial({color:0xe8ca91,emissive:0xffb867,emissiveIntensity:0,roughness:.65});
      bar=box(g,mm,e.windowX,2.82,e.front+.10,Math.min(e.windowW*.85,2.15),.045,.075);
      barGlow=mesh(g,rect,new T.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:0,side:T.DoubleSide}),e.windowX,2.52,e.front+.055);
      barGlow.scale.set(Math.min(3.1,e.windowW*1.26),1.4,1);
      if(e.steam){const om=new T.MeshStandardMaterial({map:openMap,emissiveMap:openMap,emissive:0xffc87c,emissiveIntensity:0,side:T.DoubleSide,roughness:.8});
        open=mesh(g,rect,om,e.steamX+.52,1.73,e.front+.16);open.scale.set(.205,.35,1);}
    }
    return {g,halo,sign,glass,vapour,spill,bar,barGlow,open};
  }
  function update(mode,cam){
    stats.active=stats.glow=stats.steam=stats.glass=0;if(!context)return;
    // The R13 shop zones are authoritative. Do not show effects over an
    // unloaded/fallback facade, or on an adjacent but hidden hill zone.
    const activeGion=gionShopLife.state.r12Active;
    const seenRoute=new Set();
    for(const z of routeLife.zones.values())if(z.built?.visible)for(const r of z.shops)seenRoute.add(r);
    const pressure=typeof r97SceneBudget==='function'?r97SceneBudget():0;const candidates=mode==='eco'?[]:entries.filter(e=>(e.source==='gion'?activeGion:e.source==='river'?routeShopR13.state.riverActive:seenRoute.has(e.rec))&&
      Math.hypot(e.rec.x-cam.position.x,e.rec.z-cam.position.z)<(mode==='high'&&pressure===0?36:27))
      .map(e=>({e,d:Math.hypot(e.rec.x-cam.position.x,e.rec.z-cam.position.z)})).sort((a,b)=>a.d-b.d).slice(0,mode==='high'&&pressure===0?6:pressure>=2?3:4);
    const chosen=new Set(candidates.map(c=>c.e));let budget=2;
    for(const e of entries)if(e.node)e.node.g.visible=chosen.has(e);
    if(glassMat&&reflectMood!==environment){reflectMood=environment;glassMat.envMap=environment;glassMat.needsUpdate=true;}
    for(const {e,d} of candidates){
      if(!e.node){if(budget<=0)continue;budget--;e.node=build(e);}
      const n=e.node;n.g.visible=true;stats.active++;
      const light=brightness(e.seed*2.6),fade=1-smooth((d-22)/17),a=light*fade;
      for(const h of n.halo){h.material.opacity=a*.88;h.visible=a>.025;if(h.visible)stats.glow++;}
      if(n.sign){n.sign.material.opacity=a*.52;n.sign.visible=a>.08;}
      if(n.bar){n.bar.material.emissiveIntensity=.09+light*2.1;n.barGlow.material.opacity=a*.56;n.barGlow.visible=a>.05;}
      if(n.open)n.open.material.emissiveIntensity=.08+light*.90;
      if(n.spill){n.spill.material.opacity=a*(isRainR21()?.86:.48);n.spill.scale.set(isRainR21()?2.18:2.35,isRainR21()?3.2:2.55,1);n.spill.visible=a>.07;}
      if(n.glass){n.glass.visible=pressure===0&&currentAtmos!=='dusk'&&d<22;if(n.glass.visible)stats.glass++;}
      for(let j=0;j<n.vapour.length;j++){
        const h=n.vapour[j],q=((time*.25+j/3+e.seed)%1+1)%1;
        h.position.set(e.steamX+.14*Math.sin(q*5+e.seed*8),2.03+q*1.72,e.steamZ+.42+q*.44);
        h.scale.set(.37+q*.82,.45+q*.74,1);h.material.opacity=Math.sin(q*Math.PI)*(.84+light*.13)*(1-smooth((d-13)/12));
        h.material.rotation=.23*Math.sin(q*4+j+e.seed);h.visible=mode==='high'&&pressure===0&&currentAtmos!=='dusk'&&h.material.opacity>.025;
        if(h.visible)stats.steam++;
      }
    }
    if(sharedLamp)sharedLamp.emissiveIntensity=.12+brightness()*1.2;
    if(glassMat){glassMat.opacity=isRainR21()?.30:mood==='day'?.20:.26;}
  }
  function registerRiver(r){
    const rec={x:r.x,z:r.z+r.dir*2.714};
    const lamps=[];
    for(let x=-r.w*.36,j=0;x<=r.w*.36;x+=2.2,j++)if(j%3===0)lamps.push([x,2.78,.50,1.28]);
    add(rec,{source:'river',y:-.30,ry:r.dir>0?0:PI,w:r.w,lamps,sign:null,steam:false,glass:false,hill:false,front:.34});
  }
  return {stats,clothShader,registerGion,registerRoute,registerRiver,decoratePole,snapshot,setMood,tick,brightness,update};
})();
