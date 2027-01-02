'use strict';
// R27: approved V1. Old R26 independent Gion loop is retired. The original
// outbound carriageway remains; after the summit the return turns at B and
// reaches the SAME initial intersection A from its northern approach.
// R79: opaque, depth-writing screen-door transitions for static, baked
// scenery. The two sides of a LOD transition use complementary intervals
// in the same screen-space pattern (no transparent building sorting or
// double-opacity ghost). Materials and textures owned by other streets
// remain untouched; only these small streaming batches create fade variants.
const r79StreamFade=(()=>{
 const stats={variants:0,activeFades:0};
 function prepare(g,alwaysFog=false,include=()=>true){
  const source=[],interval={lo:{value:0},hi:{value:1}};
  g.traverse(o=>{if((o.isMesh||o.isSprite)&&o.material&&!Array.isArray(o.material)&&include(o))
   source.push({o,mat:o.material,cast:o.castShadow,variant:null,clearVista:/r79-loop-nature|r79-shop-silhouette|r28-open-highland|r95-village/.test(g.name)});});
  g.visible=false;
  return {g,source,interval,alwaysFog,lastLo:-1,lastHi:-1};
 }
 function variant(rec,interval){
  if(rec.variant)return rec.variant;
  const original=rec.mat,mat=original.clone();
  if(rec.o.isSprite||mat.isShaderMaterial){
   mat.transparent=true;mat.depthWrite=false;rec.simple=true;
  }else{
   const inherited=original.onBeforeCompile,shaderKey=original.customProgramCacheKey?.()||'';
   mat.onBeforeCompile=function(shader,r){
    inherited?.call(this,shader,r);
    shader.uniforms.r79LodLo=interval.lo;shader.uniforms.r79LodHi=interval.hi;
    shader.fragmentShader='uniform float r79LodLo; uniform float r79LodHi;\n'+shader.fragmentShader;
    const screenDoor=`float r79Pattern=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(0.06711056,0.00583715))));
     if(r79Pattern<r79LodLo||r79Pattern>=r79LodHi)discard;`;
    const marker=shader.fragmentShader.includes('#include <alphatest_fragment>')?'#include <alphatest_fragment>':'#include <fog_fragment>';
    shader.fragmentShader=shader.fragmentShader.replace(marker,marker+'\n'+screenDoor);
    // Add atmospheric perspective only to streamed scenery and only at a
    // distance. The normal environment fog/color (seasons and night) is
    // still authoritative, and the nearby player's view is unchanged.
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
     #ifdef USE_FOG
       gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,${rec.clearVista?'0.31*(1.0-smoothstep(0.55,0.998,r79LodHi-r79LodLo))*smoothstep(116.0,330.0,vFogDepth)':'0.82*smoothstep(82.0,248.0,vFogDepth)'});
     #endif`);
   };
   mat.customProgramCacheKey=()=>shaderKey+'|r96-opaque-fade-2|'+(rec.clearVista?'clear':'original');
  }
  rec.variant=mat;stats.variants++;return mat;
 }
 function sync(rec,mat,amount){
  const src=rec.mat;
  if(mat.color&&src.color)mat.color.copy(src.color);
  if(mat.emissive&&src.emissive)mat.emissive.copy(src.emissive);
  for(const k of ['emissiveIntensity','envMapIntensity','roughness','metalness','opacity','alphaTest'])
   if(src[k]!==undefined)mat[k]=src[k];
  if(rec.simple)mat.opacity=(src.opacity??1)*amount;
  for(const k of ['map','emissiveMap','normalMap','envMap','roughnessMap','metalnessMap','alphaMap','aoMap'])
   if(mat[k]!==src[k]){mat[k]=src[k];mat.needsUpdate=true;}
 }
 function set(layer,lo,hi){
  if(!layer)return;
  lo=sat(lo);hi=sat(hi);const amount=max(0,hi-lo),show=amount>.002;
  const stableOriginal=!layer.alwaysFog&&lo<.002&&hi>.998&&layer.lastLo>=0&&layer.lastLo<.002&&layer.lastHi>.998&&layer.g.visible;
  layer.interval.lo.value=lo;layer.interval.hi.value=hi;
  layer.lastLo=lo;layer.lastHi=hi;
  if(stableOriginal)return;
  if(!show){layer.g.visible=false;return;}
  layer.g.visible=true;
  const useOriginal=!context||(!layer.alwaysFog&&lo<.002&&hi>.998);
  if(!useOriginal)stats.activeFades++;
  for(const rec of layer.source){
   const m=useOriginal?rec.mat:variant(rec,layer.interval);
   if(!useOriginal)sync(rec,m,amount);
   if(rec.o.material!==m)rec.o.material=m;
   // Far silhouettes and partial transitions do not cast into the real
   // near shadow map. Fully established geometry retains its original flag.
   rec.o.castShadow=rec.cast&&useOriginal;
  }
 }
 return {prepare,set,stats};
})();
const loopR26=(()=>{
 const B=700, roadS=318, returnS=286, half=6.6, leftEdge=-2.45,rightEdge=6.55,laneSeparation=4.1, ids=['ninen','sannen'],sites={ninen:590,sannen:115};
 const siteS=id=>id==='ninen'?roadS:returnS;
 const points=[],zones=[],nodes=new Map(),natureNodes=new Map(),lots=new Map(),lamps=[];
 function add(x,s){let a=points.at(-1);if(a&&Math.hypot(x-a.x,s-a.s)<.001)return;points.push({x,s,m:a?a.m+Math.hypot(x-a.x,s-a.s):0});}
 function line(x,s){let a=points.at(-1),n=Math.ceil(Math.hypot(x-a.x,s-a.s)/.6);for(let i=1;i<=n;i++)add(mix(a.x,x,i/n),mix(a.s,s,i/n));}
 function curve(b,c,d){let a=points.at(-1),n=Math.ceil((Math.hypot(a.x-b[0],a.s-b[1])+Math.hypot(b[0]-c[0],b[1]-c[1])+Math.hypot(c[0]-d[0],c[1]-d[1]))/.6);for(let i=1;i<=n;i++){let t=i/n,q=1-t;add(q*q*q*a.x+3*q*q*t*b[0]+3*q*t*t*c[0]+t*t*t*d[0],q*q*q*a.s+3*q*q*t*b[1]+3*q*t*t*c[1]+t*t*t*d[1]);}}
 // Guide coordinates are the LEFT travel lane, not the road center.
 // The right lane is 4.1m across. Keep the old x endpoints, shorten
 // north excursions, and move the two independent bays toward B and A.
 add(-714,hillS(714)+.7);
 curve([-707,hillS(714)+.7],[-702,276],[-702,284]);
 line(-702,305);curve([-702,313],[-696,318],[-687,318]);
 line(-435,318);curve([-365,318],[-240,286],[-170,286]);
 line(-35,286);curve([-12,286],[2.15,276],[2.15,259]);
 line(2.15,232);line(2.15,207);
 const length=points.at(-1).m,returnM=0;
 const buckets=new Map(),key=(x,s)=>Math.floor(x/20)+':'+Math.floor(s/20);
 for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];for(let x=Math.floor((min(a.x,b.x)-half-2)/20);x<=Math.floor((max(a.x,b.x)+half+2)/20);x++)for(let s=Math.floor((min(a.s,b.s)-half-2)/20);s<=Math.floor((max(a.s,b.s)+half+2)/20);s++){let k=x+':'+s;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i);}}
 function point(m){m=sat(m,0,length);let l=0,r=points.length-1;while(r-l>1){let i=(l+r)>>1;if(points[i].m<=m)l=i;else r=i;}const a=points[l],b=points[r],t=(m-a.m)/(b.m-a.m||1);return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),a:Math.atan2(a.x-b.x,b.s-a.s)};}
 function project(x,s,local=false){let best=null,near=buckets.get(key(x,s)),indices=local?(near||[]):near||Array.from({length:points.length-1},(_,i)=>i);for(let i of indices){let a=points[i],b=points[i+1],dx=b.x-a.x,ds=b.s-a.s,t=sat(((x-a.x)*dx+(s-a.s)*ds)/(dx*dx+ds*ds||1)),X=a.x+t*dx,S=a.s+t*ds,off=Math.hypot(x-X,s-S);if(!best||off<best.off)best={m:mix(a.m,b.m,t),index:i,x:X,s:S,off,heading:Math.atan2(-dx,ds)};}return best;}
 const commercialRanges=[{id:"ninen",lo:project(-644,318).m,hi:project(-536,318).m},{id:"sannen",lo:project(-169,286).m,hi:project(-61,286).m}];
 const commerceAt=m=>commercialRanges.find(r=>m>=r.lo&&m<=r.hi);
 function lotContains(x,s){return ids.some(id=>abs(x+sites[id])<19.8&&s>=siteS(id)-.1&&s<siteS(id)+16);}
 function lotAt(p){return ids.filter(id=>p.s>siteS(id)+2.6&&p.s<siteS(id)+16).map(spotBy).find(b=>abs(p.x-b.x)<19.8)||null;}
 const lateral=(q,x,s)=>(x-q.x)*cos(q.heading)+(s-q.s)*sin(q.heading);
 function inLane(q,x,s){if(!q||q.off>half+.2)return false;let z=lateral(q,x,s);return z>leftEdge&&z<rightEdge;}
 // The fourth arm is a usable two-way connector with a marked temporary
 // turning apron, not a new sight or a phantom dead-end. Extend southEnd
 // and replace the apron when a future route is approved.
 const southEnd=215,southCenter=-700,southHalf=4.5;
 function southArm(x,s){return abs(x-southCenter)<southHalf&&s>=southEnd&&s<265.2||abs(x-southCenter)<11.5&&s>201&&s<224;}
 function tApron(x,s){return x>-716&&x<-684&&s>=264.9&&s<275.5||x>-707&&x<-693&&s>=270&&s<291||southArm(x,s); }
 // R62C: match visual tyre/actor contact to the authored deck height.
 // Geometry only; the lane/project/driveable predicate stays unchanged.
 function deckOffset(x,s){
  let h=0;const q=project(x,s,true);
  if(q&&inLane(q,x,s))h=q.m<12?.042:q.m>length-37?.012:.112;
  if(lotContains(x,s))h=max(h,.055);
  if(x>-716&&x<-684&&s>=264.9&&s<275.5)h=max(h,.076);
  if(x>-707&&x<-693&&s>=270&&s<291)h=max(h,.093);
  if(southArm(x,s))h=max(h,s<224?.057:.055);
  if(typeof r31Stops!=='undefined'&&r31Stops.road(x,s))h=max(h,.119);
  return h;
 }
 function road(x,s){const q=project(x,s,true);return lotContains(x,s)||tApron(x,s)||inLane(q,x,s)||(typeof r31Stops!=='undefined'&&r31Stops.road(x,s));}
 // R72: physical lane only, independent of tour progress, selected route
 // and sticky navigation flags. Intersections are handled by their own
 // actual signal/turn geometry, not by the recommendation.
 function trafficLane(p){
  const q=project(p.x,p.s,true);
  return q&&inLane(q,p.x,p.s)&&q.m>14&&p.s>245?q:null;
 }
 function branch(p){let q=project(p.x,p.s,true);return !!p.r27NorthTurn||!!p.r26Active||lotContains(p.x,p.s)||inLane(q,p.x,p.s)&&(q.m>14&&p.s>max(264,centerS(-p.x)+8)||abs(p.x)<5&&p.s>242&&p.s<286);}
 function nearby(x,s,r=0){let q=project(x,s,true);return !!q&&q.off<half+r&&q.m>14&&q.m<length-24;}
 function alongReturn(p,q){return cos(angleDiff(p.a,q.heading))>=0;}
 function laneGoal(q,dir,look){const z=point(q.m+dir*look);if(dir>0)return z;return {x:z.x+laneSeparation*cos(z.a),s:z.s+laneSeparation*sin(z.a),a:z.a+PI};}
 function junction(){return false;} // no selectable Gion fork
 function toggle(){return false;} // existing T button enables homeDrive
 function stage(p){if(p.s<270&&abs(p.x)<10)return 'A · 东岸十字路口';if(-p.x>B-35&&p.s<305)return 'B · 十字路口返程';let q=project(p.x,p.s,true),r=q&&commerceAt(q.m);if(r)return r.id==='ninen'?'二年坂·三年坂 · 陶艺坡道':'高台寺 · 茶屋塔影';if(p.x<-48)return '田园连络道 · 双向';return '返回起点十字路口';}
 // The HUD, minimap, safe-road recovery and station ordering must follow
 // the driver's direction, not always B→A.
 const reversePoints=points.slice().reverse().map(z=>{const q=point(z.m);return {x:q.x+laneSeparation*cos(q.a),s:q.s+laneSeparation*sin(q.a),m:length-z.m};});
 function trace(direct=false){return {points:direct?reversePoints:points,length,turn:0,lot:length,curves:[],stations:ids.map(id=>{let m=project(-sites[id],siteS(id)).m;return {b:spotBy(id),m:direct?length-m:m};})};}
 function frame(p){const q=project(p.x,p.s),direct=!!p.r27NorthTurn||!alongReturn(p,q);if(!direct)return {...q,trace:trace(),back:false,loop:true,left:length-q.m,turn:0};
  const z=laneGoal(q,-1,0);return {...q,m:length-q.m,index:points.length-2-q.index,x:z.x,s:z.s,off:Math.hypot(p.x-z.x,p.s-z.s),heading:q.heading+PI,trace:trace(true),back:false,loop:true,direct:true,left:q.m,turn:0};
 }
 function tick(p){
  if(trip.mode==='demo')return;
  if(p.r27BMovement!=null&&(p.x<-719||p.x>-682||p.s>294||p.s<250||p.gear<0))p.r27BMovement=null;
  const q=project(p.x,p.s,true);
  // Direction is inferred from the physical lane, not a completed parking task.
  // A→B uses the opposite lane and B→A the original guided lane.
  if(p.r27NorthTurn&&(p.x>-684||p.s<258)){p.r27NorthTurn=false;p.r26Active=false;}
  if(p.r27NorthTurn&&-p.x>721&&abs(p.s-lineS(-p.x))<3&&sin(p.a)>.65){p.r27NorthTurn=false;p.r26Active=false;p.turn=true;}
  if(q&&inLane(q,p.x,p.s)&&q.m>12&&q.m<length-22&&p.s>max(268,centerS(-p.x)+8)&&alongReturn(p,q)){
   p.r26Active=true;if(trip.leg===1||q.m<70)p.r27Return=true;
  }
  if(p.r26Active&&q&&!alongReturn(p,q)&&!p.home)p.r26Active=false;
  if(p.r26Active&&p.s<231&&abs(p.x)<8&&!p.r27Return)p.r26Active=false;
  if(p.r26Active&&q&&inLane(q,p.x,p.s)&&p.s<232.5&&abs(p.x)<5&&p.r27Return&&!p.r26Complete&&cos(p.a)<-.5){
   p.r26Active=false;p.r26Complete=true;
   if(typeof r29Tour==='undefined'){trip.r27Laps=(trip.r27Laps||0)+1;trip.log.push({what:'完成环线 · 清水寺经二年坂·三年坂、高台寺回到开头十字路口',t:trip.time});}
   else r29Tour.complete(p,trip);
  }
 }
 // R57: one demand-actuated controller for B. Empty arms no longer
 // consume green slots. All display, driving rules, NPCs and HUD query the
 // same state. A's independent signal remains geographically confined.
 const signalPeriod=36; // historical report compatibility; B is no longer periodic
 const bSignals=new WeakMap(),movement=v=>v===true?1:v===false?0:Number(v);
 const greenMax=6,yellowTime=1,clearTime=1,walkTime=10,walkClear=2,pedSpacing=28;
 function activePoliceB(){
  // Only an actually dispatched emergency vehicle can request priority.
  // A distant/stationary patrol or ordinary traffic never changes B's lights.
  const units=typeof r35Enforcement!=='undefined'&&r35Enforcement.priorityUnits?r35Enforcement.priorityUnits():[];
  return units.some(v=>{
   if(!v||!Number.isFinite(v.x+v.s))return false;
   if(inConflictB(v))return true;
   const dx=-700-v.x,ds=270-v.s,d=Math.hypot(dx,ds);
   return d<22&&abs(v.v||0)>.3&&(ds*cos(v.a||0)-dx*sin(v.a||0))>0;
  });
 }
 function inConflictB(v){
  if(!v||!Number.isFinite(v.x+v.s))return false;
  // Actual physical vehicle footprint, not a broad centre-only reservation
  // that could include a car legally waiting upstream of a painted line.
  const a=v.a||0,L=v.mesh?.halfL??2.42,W=v.mesh?.halfW??1.05;
  if(abs(v.x+700)>13+L||abs(v.s-270)>16+L)return false;
  for(const f of [-L,0,L])for(const w of [-W,0,W]){
   const x=v.x+w*cos(a)-f*sin(a),s=v.s+w*sin(a)+f*cos(a);
   if(x>-711.8&&x<-688.8&&s>254.8&&s<285.2)return true;
  }
  return false;
 }
 function boxVehicles(p){
  return [p,...cars.filter(c=>!c.pending&&c.mesh?.root.visible),typeof r31Stops!=='undefined'?r31Stops.current():null,
   typeof impoundScene!=='undefined'&&impoundScene.active&&typeof impoundCar!=='undefined'&&impoundCar.root.visible&&impoundScene.phase!=='evaded'?impoundScene:null,window.r40SupportPolicePose?.()];
 }
 function protectedBWait(p){
  return abs(p.x+700)<45&&abs(p.s-270)<52&&(roadPointClear(p.x,p.s)||p.contact||p.stuckReady||p.blockTime>0);
 }
 function signalDemand(p){
  const out=new Map();
  for(const v of [p,...cars.filter(c=>!c.pending),typeof r31Stops!=='undefined'?r31Stops.current():null]){
   if(!v||!Number.isFinite(v.x+v.s+v.a))continue;
   const a=bApproach(v===p?v:{...v,gear:1});
   if(a&&a.gap<Math.max(18,abs(v.v||0)*4.5)&&a.gap>=-4){
    // Driver is served next, unless a real competing queue has already
    // waited unusually long. Do not reserve an arm based on past routes.
    const score=v===p?2:1,old=out.get(a.dir)||0;out.set(a.dir,Math.max(score,old));
   }
  }
  return out;
 }
 function controller(p){
  const t=Number.isFinite(p.time)?p.time:0;
  let c=bSignals.get(p);
  if(!c||t<c.last-1e-6){
   c={kind:'idle',dir:-1,at:t,end:t,last:t-1,serial:0,pedAt:t,grant:false,queued:new Map(),demand:new Map()};
   bSignals.set(p,c);
  }
  // step(), rendered lamps, dashboard and rule checks in one game tick
  // observe exactly the same decision; queries never run another phase.
  if(t<=c.last+1e-7)return c;
  c.last=t;const demand=signalDemand(p);c.demand=demand;
  for(const d of [...c.queued.keys()])if(!demand.has(d))c.queued.delete(d);
  for(const d of demand.keys())if(!c.queued.has(d))c.queued.set(d,t);
  const priority=activePoliceB(),busy=boxVehicles(p).some(inConflictB);
  const change=(kind,d=-1,duration=0)=>{
   c.kind=kind;c.dir=d;c.at=t;c.end=t+duration;c.serial++;c.grant=false;
   if(kind==='green')c.queued.set(d,t);
   if(kind==='walk'){c.pedAt=t;c.grant=!busy;}
  };
  function choose(){
   const pending=[...demand.keys()].sort((a,b)=>{
    const qa=t-(c.queued.get(a)??t),qb=t-(c.queued.get(b)??t);
    return (qb>=15?100:0)-(qa>=15?100:0)||demand.get(b)-demand.get(a)||qb-qa||a-b;
   });
   // Keep a real protected 12-second pedestrian interval. When possible
   // deliver it while no vehicle is waiting, instead of delaying the driver.
   if(!busy&&((!pending.length&&t-c.pedAt>=12)||t-c.pedAt>=pedSpacing)){change('walk',-1,walkTime);return;}
   if(pending.length){change('green',pending[0],greenMax);return;}
   change('idle');
  }
  if(priority){if(c.kind!=='priority')change('priority');return c;}
  if(c.kind==='priority'){change('clear',-1,clearTime);return c;}
  if(c.kind==='idle'){choose();return c;}
  if(c.kind==='walk'){
   if(busy)c.grant=false; // do not regrant partway through an occupied crossing
   if(t>=c.end)change('pedClear',-1,walkClear);
   return c;
  }
  if(c.kind==='pedClear'||c.kind==='clear'){
   if(t>=c.end)choose();
   return c;
  }
  if(c.kind==='yellow'){
   if(t>=c.end)change('clear',-1,clearTime);
   return c;
  }
  const other=[...demand.keys()].some(d=>d!==c.dir);
  if(t-c.at>=2&&!demand.has(c.dir)||t>=c.end&&(other||t-c.pedAt>=pedSpacing)){
   change('yellow',c.dir,yellowTime);
  }else if(t>=c.end&&demand.has(c.dir)){c.end=t+greenMax;}
  return c;
 }
 function aspect(p,dir){const c=controller(p),d=movement(dir);return c.dir===d?(c.kind==='green'?0:c.kind==='yellow'?1:2):2;}
 const green=(p,dir)=>aspect(p,dir)===0;
 function greenInB(p,dir){
  const c=controller(p),d=movement(dir),t=p.time;
  if(c.kind==='green'&&c.dir===d)return 0;
  // Estimate the next switch, not a fabricated fixed cycle. A real
  // occupied box and priority interruption are explicitly unbounded.
  if(c.kind==='priority')return null;
  const remain=Math.max(0,c.end-t);
  if(c.kind==='idle')return 1;
  if(c.kind==='walk')return Math.ceil(remain+walkClear);
  if(c.kind==='pedClear'||c.kind==='clear')return Math.max(1,Math.ceil(remain));
  if(c.kind==='yellow')return Math.ceil(remain+clearTime);
  return Math.ceil(Math.min(greenMax,remain)+yellowTime+clearTime);
 }
 function signalRemainingB(p,dir){
  const c=controller(p),a=aspect(p,dir);
  if(a===1)return Math.max(1,Math.ceil(c.end-p.time));
  return null; // actuated greens and reds have no unconditional countdown
 }
 function signalStatusB(p,dir){
  const c=controller(p),a=aspect(p,dir);
  if(c.kind==='priority')return '警车通行 · 请让行';
  if(c.kind==='walk'||c.kind==='pedClear')return '行人通行 · 短时等候';
  if(a===0)return canEnterB(p,dir)?'绿灯通行':'前车尚未驶离 · 请让行';
  return a===1?'黄灯减速':'车辆感应 · 即将调度';
 }
 function canEnterB(p,dir,subject=p){
  if(!green(p,dir))return false;
  return !boxVehicles(p).some(v=>v&&v!==subject&&inConflictB(v));
 }
 function pedestrianAspect(p){const c=controller(p);return c.kind==='walk'&&c.grant?0:2;}
 function signalAuditB(p){const c=controller(p);return {kind:c.kind,dir:c.dir,at:c.at,end:c.end,serial:c.serial,pedAt:c.pedAt,queued:[...c.queued.keys()],priority:c.kind==='priority'};}
 const northStop=289.1, northLine=286;
 function bApproach(p){
  let d=-p.x,down=sin(p.a)<-.5;
  if(p.gear<=0)return null;
  if(abs(p.x+698)<7&&cos(p.a)<-.65&&p.s>=northLine&&p.s<320)return {dir:2,down:2,gap:p.s-northStop};
  if(abs(p.x+702)<5&&cos(p.a)>.65&&p.s<=254&&p.s>225)return {dir:3,down:3,gap:251-p.s};
  return abs(sin(p.a))>.56&&abs(p.s-centerS(d))<5.0&&(down?d>=713&&d<755:d>=650&&d<=689)?{dir:down?1:0,down,gap:down?d-716.1:686.0-d}:null;
 }
 function waitB(p){const a=bApproach(p);return !!a&&a.gap<15&&!canEnterB(p,a.dir);}
 function waitA(p){return branch(p)&&cos(p.a)<-.6&&abs(p.x)<4.7&&p.s>=240&&p.s<280&&signalState.phase!==0;}
 function frontA(p){
  if(!(branch(p)||p.r26Complete&&p.home)||Math.abs(p.x)>5||p.s<210||p.s>335||cos(p.a)>-.65)return null;
  let cars=[];if((p.unit??106)>-31&&p.s<212)cars.push({x:2.17,s:p.unit??106,a:PI,v:p.unitSpeed??8.27});if(!p.passPending)cars.push({x:2.15,s:passingS(p),a:PI,v:p.passSpeed??8.62});cars.push(...trafficCars());
  if(typeof extraTraffic!=='undefined')cars.push(...extraTraffic.filter(c=>c.mesh.root.visible&&!c.pending));
  let nearest=null;
  for(let c of cars){let gap=p.s-c.s-(2.5+(c.mesh?.halfL||2.5));if(Math.abs(c.x-p.x)<2.25&&gap>=-1&&gap<35&&(!nearest||gap<nearest.gap))nearest={gap,v:cos(c.a)<-.5?max(0,c.v||0):0};}
  return nearest;
 }
 function waitQueue(p){const f=frontA(p);return !!f&&f.gap<14&&f.v<2.0;}
 function waitTraffic(p){const q=project(p.x,p.s,true),g=trafficGap(p,q||{});return (branch(p)||-p.x>713&&-p.x<928&&sin(p.a)>.6)&&!!g&&g.gap<14&&g.v<2;}
 function routeSpeed(q){
  if(!q)return 5.2;let p=point(q.m);
  if(q.m<30||p.x<-685&&p.s<318||p.x>-42)return 3.25;
  if(commerceAt(q.m))return 5.25;
  let bend=abs(angleDiff(point(q.m+12).a,point(q.m-12).a));
  return min(10.7,10.7-5.4*min(1,bend*2.5));

 }
 // Player pace follows posted boundaries and actual route curvature; NPC pace stays original.
 const playerPaces=[new Map(),new Map()];
 function playerRouteSpeed(q,dir=1){
  if(!q)return 4.0;
  const m=Math.round(q.m),cache=playerPaces[dir>0?0:1];
  if(cache.has(m))return cache.get(m);
  const p=point(m),limit=commerceAt(m)?20:40;
  let goal=r45CurvePace(z=>point(z).a,m,dir,(a,b)=>abs(a-b),limit/3.6-.075,1.20);
  if(m<30||p.x<-685&&p.s<318||p.x>-42)goal=min(goal,3.25);
  cache.set(m,goal);return goal;
 }
 function limit(p){const q=trafficLane(p);return q?(commerceAt(q.m)?20:40):null;}
 function approachLimit(p){
  const q=project(p.x,p.s,true);if(!q||!branch(p)||p.r27NorthTurn)return null;
  const dir=alongReturn(p,q)?1:-1;
  if(commerceAt(q.m))return 20/3.6-.075;
  let target=40/3.6-.075;
  for(const r of commercialRanges){
   const dist=dir>0?r.lo-q.m:q.m-r.hi;
   if(dist>=0)target=min(target,r28Speed.approachCurve(20,dist));
  }
  return target;
 }

 function capFor(p,target){
  if(abs(p.x+700)<19&&p.s>250&&p.s<292)target=min(target,4.6);
  let a=bApproach(p);if(a&&!canEnterB(p,a.dir)){let gap=max(0,a.gap);target=min(target,sqrt(3.4*gap),gap*.85);}
  if(waitA(p)){let gap=max(0,p.s-249);target=min(target,sqrt(3.4*gap),gap*.85);}
  const f=frontA(p);if(f){let gap=max(0,f.gap-3.5);target=min(target,f.v+gap*.54,sqrt(3.4*gap)+f.v);if(f.gap<3.7)target=0;}
  const q=project(p.x,p.s,true);
  if(!branch(p)&&-p.x>713&&-p.x<928&&sin(p.a)>.6){const g=trafficGap(p,q||{});if(g){let gap=max(0,g.gap-4);target=min(target,g.v+gap*.52,sqrt(3.2*gap)+g.v);if(g.gap<3.8)target=0;}}
  if(branch(p)&&q&&(q.m>20||p.r27NorthTurn)&&!p.entry&&!lotAt(p)){
   target=min(target,playerRouteSpeed(q,alongReturn(p,q)?1:-1));
   const g=trafficGap(p,q);if(g){let gap=max(0,g.gap-4);target=min(target,g.v+gap*.48,sqrt(3.2*gap)+g.v);if(g.gap<3.8)target=0;}
  }
  return target;
 }
 // R31 read-only path target; physical branch and existing signal planner remain authoritative.
 function fullTargetR31(p){
  const q=project(p.x,p.s,true);if(!q)return null;
  const dir=alongReturn(p,q)?1:-1;
  const north=!!p.r27NorthTurn||dir<0&&abs(p.x+698)<7&&p.s<296&&p.s>265&&cos(p.a)<-.55;
  let dest;
  if(north){let best=0,err=Infinity;for(let i=0;i<northPath.length;i++){const z=northPath[i],d=Math.hypot(z.x-p.x,z.s-p.s);if(d<err){err=d;best=i;}}
   dest=northPoint(northPath[best].m+max(3.1,p.v*.73));}
  else dest=laneGoal(q,dir,max(4.1,p.v*.85));
  return {dest,goal:north?2.8:playerRouteSpeed(q,dir),north,dir};
 }
 function control(p,c,manual){
  if(!assisted&&!p.home)return;
  let goal=capFor(p,16),q=project(p.x,p.s,true);
  if(p.gear>0&&!p.turn&&!p.guided&&abs(p.x+2)<2.5&&p.s>194&&p.s<217&&cos(p.a)>.8&&(signalState.phase!==0||crossingBusy())){
   let gap=max(0,214.3-p.s);goal=min(goal,sqrt(3.4*gap),gap*.85);
  }
  if(!p.home&&p.gear>0&&!p.entry&&!p.parkAssist&&!lotAt(p)&&q&&branch(p)){
   const dir=alongReturn(p,q)?1:-1;
   // North approach follows the same real right-turn geometry as traffic,
   // but only when assisted driving is enabled; manual steering always wins.
   if(dir<0&&abs(p.x+698)<7&&p.s<296&&p.s>265&&cos(p.a)<-.55)p.r27NorthTurn=true;
   if(!manual&&!p.returning){
    let dest;
    if(p.r27NorthTurn){
     let best=0,err=Infinity;for(let i=0;i<northPath.length;i++){const z=northPath[i],d=Math.hypot(z.x-p.x,z.s-p.s);if(d<err){err=d;best=i;}}
     dest=northPoint(northPath[best].m+max(3.1,p.v*.73));goal=min(goal,2.8);
    }else dest=laneGoal(q,dir,max(4.1,p.v*.85));
    if(dest&&Math.hypot(dest.x-p.x,dest.s-p.s)>1.2){
     let delta=angleDiff(Math.atan2(p.x-dest.x,dest.s-p.s),p.a);
     c.steer=Math.atan(5.94*sin(delta)/max(2.3,Math.hypot(dest.x-p.x,dest.s-p.s)));
    }
   }
  }
  if(southArm(p.x,p.s)&&p.gear>0){goal=min(goal,3.0);if(cos(p.a)<-.65&&p.s<228)goal=min(goal,max(0,(p.s-211)*.6));}
  if(goal<15){
   const plan={goal,steer:c.steer};
   const z=p.entry||p.parkAssist||inLot(p)?pedal(p,plan):cruisePedal(p,plan);
   c.gas=min(c.gas,z.gas);c.brake=max(c.brake,z.brake);
  }
 }
 // R78: the stop bar corresponds to the nose of the car. Keep a
 // per-tick signal snapshot established before moving the player so an
 // actuated phase cannot be re-evaluated from the post-entry demand.
 const entrySignals=new WeakMap();
 function sampleEntrySignals(p){
  if(abs(p.x+700)>55||abs(p.s-270)>60)return;
  const c=controller(p);
  entrySignals.set(p,{time:p.time,serial:c.serial,aspects:[0,1,2,3].map(d=>aspect(p,d))});
 }
 function violation(p,prev){
  if(trip.mode==='demo'||trip.ended||abs(p.x+700)>34||abs(p.s-270)>42)return;
  const bars=[{x:-689,s:centerS(689),a:PI/2},{x:-713,s:centerS(713),a:bearing(713)+PI},
   {x:-700,s:northLine,a:PI},{x:-700,s:254,a:0}];
  const prior=p.r27BMovement;
  for(let dir=0;dir<4;dir++){
   if(!r78CrossedStop(p,prev,bars[dir]))continue;
   p.r27BMovement=dir;
   const snapshot=entrySignals.get(p),hasSnapshot=snapshot?.time===p.time;
   const phase=hasSnapshot?snapshot.aspects[dir]:aspect(p,dir),serial=hasSnapshot?snapshot.serial:controller(p).serial;
   if(phase!==2||prior!=null)continue;
   const key='B'+serial+':'+dir;
   if(trip.flags.r27Red===key)continue;
   trip.flags.r27Red=key;
   offense('red','十字路口闯红灯',PRICES.penalties.red,{speed:max(abs(prev.v||0),abs(p.v||0))*3.6,r86Signal:{junction:'B',arm:dir,phase,key,snapshot:hasSnapshot}});error('红灯，请停车');
  }
 }
 function nav(p,make){const f=frame(p),b=spotBy(p.entry)||bayAt(p)||inLot(p),q=point(f.m+11),turn=angleDiff(q.a,f.heading);
  if(b?.r26)return navParking(p,b,make);
  if(p.hand)return make('park','手刹已拉起','按 B 松开手刹','B');if(!p.gear)return make('park','当前为 P 挡','按 P 切回前进挡','P');if(!p.engine)return make('park','发动机已关闭','按 I 点火','I');
  const bc=bApproach(p);if(bc?.dir===2){if(!canEnterB(p,2))return make('stop',green(p,2)?'B 十字路口 · 前车尚未驶离':'B 十字路口 · 回程来车红灯',signalStatusB(p,2)+' · 等候不计违停','S');return make('bendR','B 十字路口 · 右转清水寺','双向回程来车 · 八幡方向亦可左转','W');}
  const prox=project(p.x,p.s,true),against=prox&&abs(angleDiff(p.a,prox.heading))>PI/2;
  if(p.r27NorthTurn)return make('bendR','B 十字路口 · 右转清水寺','绿灯通行 · 靠左驶上原清水寺短段','W',stage(p));
  if(against){const z=laneGoal(prox,-1,18),a=angleDiff(z.a,p.a);return make(abs(a)>.20?(a>0?'bendL':'bendR'):'straight','直行去清水寺 · '+stage(p),'靠左 · '+metres(prox.m)+' 后到 B 右转 · 双向停车口转弯让行','W',stage(p));}
  if(waitA(p))return make('stop','A 十字路口 · 红灯停车','绿灯直行到原起点','S');if(waitQueue(p))return make('stop','A 十字路口 · 跟车等候','与前车保持距离','S');
  return make(abs(turn)>.24?(turn>0?'bendL':'bendR'):'straight',p.s<280&&abs(p.x)<8?'A 十字路口 · 即将完成环线':'沿蓝色新回程 · '+stage(p),(p.home?'按住 W · 可接管':'T 启用返程引导')+' · 剩余 '+metres(f.left),p.home?'W':'T',stage(p));
 }
 for(let m=0;m<length;m+=36)zones.push({lo:m,hi:min(length,m+36),mid:point(m+18)});
 // Split only the expensive commercial rows into 18m build batches.
 // Infrastructure, signage, countryside and collision geometry keep their
 // original 36m authored intervals.
 const shopPatches=[];
 for(const z of zones)for(let lo=z.lo;lo<z.hi;lo+=18){
  let hi=min(z.hi,lo+18);
  if(commercialRanges.some(r=>lo<r.hi+8&&hi>r.lo-8))
   shopPatches.push({lo,hi,mid:point((lo+hi)/2),shell:null,full:null,paving:null,reveal:0,shellReveal:0});
 }
 let streamTick=0;
 const streamStats={ahead:0,behind:0,proxyAhead:0,buildJobs:0,heavyJobs:0,lastJob:'',lastMs:0,maxJobMs:0,jobKinds:{},jobMax:{},shells:0,fullPatches:0,activeShell:0,activeFull:0,activeZones:0,activeBlend:0,nearMisses:0};
 function strip(g,z,lo,hi,mat,h=0){return grid(g,mat,max(1,Math.ceil((hi-lo)/1.2)),1,(u,v)=>{let p=point(mix(lo,hi,u)),w=mix(z[0],z[1],v),x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);return [x,gradeY(-x)+h,-s];});}
 const signAudit=[];
 function sign(g,p,txt,side=1,backText=null){
  const preferred=side<0?-4.0:8.15;
  for(const width of [2.15,1.40])for(const shift of [0,-.35,.35,-.70,.70,1.15,1.65]){
   const w=preferred+shift*side,x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);
   let clear=true;
   for(const k of [-width/2-.08,0,width/2+.08])for(const f of [-.20,.20]){
    if(roadPointClear(x+k*cos(p.a)-f*sin(p.a),s+k*sin(p.a)+f*cos(p.a)))clear=false;
   }
   if(!clear)continue;
   siteBoard(g,x,gradeY(-x)-.02,-s,p.a,txt,width,'#176579','#fff8d8',backText);
   signAudit.push({x,s,a:p.a,width,txt});return;
  }
  signAudit.push({skipped:true,txt,x:p.x,s:p.s,a:p.a});
 }
 let base,hardware,vehicleHardware,hardwareWork=null,hardwareReady=false,bSurveyReady=false;
 function createBase(){
  base=group();
  // Low, continuous supporting ground between old road and new path. Avoid
  // layering across existing carriageways; road geometry uses same grade.
  // Continuous underlying countryside, below all accepted driving/parking
  // surfaces. Prevent visible blue "world edge" between field patches.
  // The original mall B1 is excavated 2.35 m. A single countryside
  // support mesh laid across that footprint would completely cover it.
  function support(x0,x1,s0,s1,drop=.42){
   grid(base,greenGround,max(1,Math.ceil((x1-x0)/5)),max(1,Math.ceil((s1-s0)/5.9)),(u,v)=>{const x=mix(x0,x1,u),s=mix(s0,s1,v);return [x,gradeY(-x)-drop,-s];});
  }
  support(-750,-85,215,450);support(-45,-27,215,450);
  support(-85,-45,215,227.3,2.82);support(-85,-45,227.3,450);
  grid(base,greenGround,100,15,(u,v)=>{let x=mix(-740,16,u),s=mix(278,351,v);return [x,gradeY(-x)-.20,-s];});
  grid(base,greenGround,30,24,(u,v)=>{let x=mix(-736,-673,u),s=mix(247,340,v);return [x,gradeY(-x)-.12,-s];});
  // Four-arm junction pad, with a 9m reserve road and temporary turnaround.
  const bMat=typeof r37BJunction!=='undefined'?r37BJunction.pavement():laneMat;
  grid(base,bMat,28,8,(u,v)=>{let x=mix(-716,-684,u),s=mix(264.9,275.5,v);return [x,gradeY(-x)+.076,-s];});
  grid(base,bMat,12,16,(u,v)=>{let x=mix(-707,-693,u),s=mix(270,291,v);return [x,gradeY(-x)+.093,-s];});
  grid(base,greenGround,22,24,(u,v)=>{let x=mix(-718,-682,u),s=mix(195,266,v);return [x,gradeY(-x)-.14,-s];});
  function southStrip(x0,x1,s0,s1,mat,h){grid(base,mat,5,Math.ceil((s1-s0)/2),(u,v)=>{let x=mix(x0,x1,u),s=mix(s0,s1,v);return [x,gradeY(-x)+h,-s];});}
  southStrip(-704.5,-695.5,224,270,bMat,.055);southStrip(-711.5,-688.5,201,224,bMat,.057);
  for(let s=225;s<251;s+=5)southStrip(-700.09,-699.91,s,min(s+3,251),stripe,.100);
  for(let x of [-704.27,-695.73])southStrip(x-.08,x+.08,224,253.6,stripe,.100);
  southStrip(-711.35,-688.65,201.12,201.34,stripe,.100);
  const breaks=[12,...commercialRanges.flatMap(r=>[r.lo,r.hi]),length-37].sort((a,b)=>a-b);
  for(let i=1;i<breaks.length;i++){const lo=breaks[i-1],hi=breaks[i],r=commerceAt((lo+hi)/2),mat=r?r28Speed.stone(r.id):laneMat;
   for(let m=lo;m<hi;m+=18)strip(base,[leftEdge,rightEdge],m,min(m+18,hi),mat,.112);
  }

  strip(base,[leftEdge,rightEdge],0,12,bMat,.042);
  strip(base,[leftEdge,rightEdge],length-37,length,laneMat,.012);
  // The stripes terminate at the actual approach stops of B and A, not
  // inside their zebra or conflict boxes. Split at the real deck height seam.
  const first=project(-702,286.6).m,last=project(2.15,245.1).m;
  function paint(edges,a,b,mat=stripe){
   for(const [l,h,y] of [[12,length-37,.145],[length-37,length,.039]]){
    let lo=max(l,a),hi=min(h,b);if(hi>lo)strip(base,edges,lo,hi,mat,y);
   }
  }
  for(let m=first;m<last;m+=5)paint([1.96,2.14],m,min(last,m+3));
  for(const side of [-1,1]){
   const edge=side<0?leftEdge+.19:rightEdge-.19;
   for(let m=first;m<last;m+=1.2){
    let end=min(last,m+1.2),p=point((m+end)/2);
    if(side<0&&(ids.some(id=>abs(p.x+sites[id])<20.5&&abs(p.s-siteS(id))<2)||typeof r31Stops!=='undefined'&&r31Stops.clearRange((m+end)/2)))continue;
    paint([edge-.08,edge+.08],m,end);
   }
  }
  // Keep the accepted blue route cue, distinct and subordinate to white lane
  // paint; leave a gap at arrows and parking entrances.
  const cue=unlit(0x68aac1);
  for(let m=first+4;m<last-2;m+=10){let p=point(m);if(!ids.some(id=>abs(p.x+sites[id])<20.5&&abs(p.s-siteS(id))<2))paint([-.055,.055],m,min(last-2,m+2),cue);}
  strip(base,[-23,leftEdge],15,length-44,greenGround,-.12);strip(base,[rightEdge,24],15,length-44,greenGround,-.12);
  bake(base);
 }
 function paintArrow(g,x,s,a,h,mat=stripe){
  function at(l,z){let X=x+l*cos(a)-z*sin(a),S=s+l*sin(a)+z*cos(a);return [X,gradeY(-X)+h,-S];}
  grid(g,mat,1,5,(u,v)=>at((u-.5)*.20,mix(-1.32,.35,v)));
  // The point is in the direction of travel (positive forward).
  grid(g,mat,2,2,(u,v)=>at((u-.5)*1.04*(1-v),mix(.35,1.32,v)));
 }
 function* createHardware(){
  hardware=group();hardware.visible=false;
  vehicleHardware=group();vehicleHardware.visible=false;
  const yellow=unlit(0xffe0a1);
  const approaches=[
   {dir:0,stopX:-689,stopS:centerS(689),a:bearing(689),headX:-706,headS:265.8,txt:'清水寺　直進'},
   {dir:1,stopX:-713,stopS:centerS(713),a:bearing(713)+PI,headX:-694,headS:274.9,txt:'二年坂・三年坂　高台寺　左折'},
   {dir:2,stopX:-700,stopS:northLine,a:PI,headX:-694.5,headS:273.8,txt:'清水寺　右折'},
   {dir:3,stopX:-700,stopS:254,a:0,headX:-705.2,headS:263.8,txt:'清水寺　左折　八幡　右折'}
  ];
  for(const a of approaches){
   const upgraded=typeof r37BJunction!=='undefined'&&r37BJunction.build(vehicleHardware,a,lamps);
   if(!upgraded){
   const node=group(vehicleHardware,a.headX,gradeY(-a.headX),-a.headS,a.a);
   rod(node,0x696a62,[0,0,0],[0,4.2,0],.10);
   // One vehicle head per approach; the legacy low duplicate is retired.
   rod(node,0x696a62,[0,4.1,0],[2.3,4.1,0],.08);
   box(node,0x232e31,2.3,4.1,0,1.74,.58,.22);
   const list=[];
   for(let i=0;i<3;i++){const m=unlit(0x29332e);disk(node,m,1.76+i*.54,4.1,.14,.205,.03,12);list.push(m);}
   lamps.push({dir:a.dir,list});
   }
   if(typeof r37BJunction==='undefined'||!r37BJunction.buildCrossings){
   // Project pavement markings onto the actual grade. Zebra crossings
   // sit between the individual approach stop line and the conflict area.
   const ca=cos(a.a),sa=sin(a.a);
   function mark(lat,fwd,w,d,mat){grid(hardware,mat,4,4,(u,v)=>{let l=lat+(u-.5)*w,z=fwd+(v-.5)*d,x=a.stopX+l*ca-z*sa,ss=a.stopS+l*sa+z*ca;
     const q=project(x,ss,true),onLoop=q&&inLane(q,x,ss);
     // Original east/west graded lane, four-arm pad, and real return strip
     // have distinct elevations. Follow their highest surface without burying
     // the white stripe under the new commercial/asphalt road mesh.
     const h=onLoop?(q.m>=12?.148:.127):.118;
     return [x,gradeY(-x)+h,-ss];});}
   mark(-2.05,0,4.1,.30,stripe);
   for(let i=0;i<11;i++)mark(-3.75+i*.75,2.35,.45,1.8,stripe);
   }
   if(!upgraded){const sx=a.stopX-6.15*cos(a.a),ss=a.stopS-6.15*sin(a.a);siteBoard(hardware,sx,gradeY(-sx)+.05,-ss,a.a,a.txt,3.85,'#176579','#fff8d8');}
   yield;
  }
  if(typeof r37BJunction!=='undefined'&&r37BJunction.crossingJobs)yield* r37BJunction.crossingJobs(hardware,approaches);
  else if(typeof r37BJunction!=='undefined'&&r37BJunction.buildCrossings)r37BJunction.buildCrossings(hardware,approaches);
  yield;
  // Direction arrows on the actual approach lanes, projected onto the grade.
  const arrow=(x,s,a,h,mat=stripe)=>paintArrow(hardware,x,s,a,h,mat);
  for(let dd of [654,672,733,751])for(const dir of [1,-1]){
   arrow(-dd,centerS(dd)-dir*roadSpan(dd)*.48,bearing(dd)+(dir<0?PI:0),.034);
  }
  arrow(-702.2,237,0,.111);arrow(-697.9,299,PI,.148);
  // Short inset dotted turn guide along the actual B north-to-summit path.
  for(let i=4;i<17;i+=3){
   const q=northPoint(i);if(q.s<279&&q.s>267&&q.x>-710&&q.x<-694)
    grid(hardware,stripe,2,2,(u,v)=>{let l=(u-.5)*.13,z=(v-.5)*.8,x=q.x+(2.0+l)*cos(q.a)-z*sin(q.a),ss=q.s+(2.0+l)*sin(q.a)+z*cos(q.a);return [x,gradeY(-x)+.152,-ss];});
  }
  sign(hardware,{x:-670,s:lineS(670),a:bearing(670)},'八幡神社先　対面通行',-1);
  if(typeof r37BJunction==='undefined'||!r37BJunction.reserveBoard(hardware))siteBoard(hardware,-714.4,gradeY(714.4)+.05,-222.4,PI,'新路線予定　転回所',4.5,'#176579','#fff8d8');
  sign(hardware,{x:-875,s:lineS(875),a:bearing(875)},'清水寺　P　直進',-1);
  sign(hardware,{x:-915,s:hillS(915),a:bearing(915)+PI},'帰路　二年坂・三年坂　高台寺',1);
  hardwareReady=true;
 }
 function createZone(z){let g=group(),{lo,hi}=z;g.name='r79-loop-zone-'+lo;g.userData.r79StaticShadow=true;
  // Road and continuous markings are built atomically in createBase().
  // White center divider on the real lane boundary, two solid edge
  // lines. Blue guidance is an additional short dashed left-lane cue.
  for(let side of [-1,1]){
   for(let k=lo;k<hi;k+=5){let end=min(hi,k+5),p=point((k+end)/2);if(side<0&&ids.some(id=>abs(p.x+sites[id])<20&&abs(p.s-siteS(id))<2))continue;
     // no curb/surface obstruction at shared T and A.
     if(k<15||p.s<264&&abs(p.x)<9||side<0&&typeof r31Stops!=='undefined'&&r31Stops.clearRange((k+end)/2))continue;
     strip(g,side<0?[leftEdge-1.35,leftEdge]:[rightEdge,rightEdge+1.35],k,end,sideMat,.085);
    }
   if(lo>20)strip(g,side<0?[leftEdge-10,leftEdge-1.35]:[rightEdge+1.35,rightEdge+10],lo,hi,greenGround,-.08);
  }
  for(let t=max(lo+6,23);t<hi-2;t+=15){let p=point(t);
   if(p.s<267&&abs(p.x)<9)continue;
   const first=project(-702,291).m,last=project(2.15,248).m;
   if(t>first&&t<last){
    const h=t<length-37?.153:.047;
    paintArrow(g,p.x,p.s,p.a,h);
    let ox=p.x+laneSeparation*cos(p.a),os=p.s+laneSeparation*sin(p.a);
    paintArrow(g,ox,os,p.a+PI,h);
   }
   if(t>17&&Math.floor(t/15)%3===0){let x=p.x+8.3*cos(p.a),s=p.s+8.3*sin(p.a);lamp(g,x,gradeY(-x),-s,2.6,false);nightR19.register(x,gradeY(-x)+.04,-s,4.8,4.4,0,0);}
  }
  // R38: remove the redundant old 5.2 m return sign at x=-693.4,s=288.89.
  // Its dark reverse face obscured the north crossing from normal view;
  // the four B-specific directional boards already provide the guidance.
  if(lo>length-120&&lo<length-75)sign(g,point(lo+12),'起点交差点　直進',1,'高台寺　二年坂・三年坂　清水寺');
  if(lo<length-45&&lo>40&&abs(angleDiff(point(lo+30).a,point(lo).a))>.10){sign(g,point(lo+2),'徐行　カーブ');const q=point(lo+30);sign(g,{...q,x:q.x+laneSeparation*cos(q.a),s:q.s+laneSeparation*sin(q.a),a:q.a+PI},'徐行　カーブ',-1);}
  if(Math.floor(lo/36)%4===2&&lo>70&&lo<length-120)sign(g,point(lo+12),stage({x:point(lo+12).x,s:point(lo+12).s}));
  for(const r of commercialRanges)for(const [m,k,dir] of [[r.lo,20,1],[r.hi,40,1],[r.hi,20,-1],[r.lo,40,-1]])if(m>=lo&&m<hi){
   const p=point(r.id==='ninen'&&m===r.lo&&k===20&&dir===1?m+2.5:m),w=r.id==='sannen'&&m===r.hi&&k===40&&dir===1?-8.15:dir>0?-4.25:8.4,x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);
   r28Speed.sign(g,x,s,p.a+(dir<0?PI:0),k);
  }
  // Drivers see a notice *before* each 40→20 entry, in either direction.
  for(const r of commercialRanges)for(const [m,dir] of [[r.lo-r28Speed.noticeM,1],[r.hi+r28Speed.noticeM,-1]])if(m>=lo&&m<hi){
   const p=point(m),w=dir>0?-4.25:8.4,x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);
   r28Speed.warning(g,x,s,p.a+(dir<0?PI:0),20);
  }
  for(const x0 of [-435,-248]){
   const mm=project(x0, x0<-400?318:291).m;
   if(mm>=lo&&mm<hi)for(const dir of [1,-1]){
    const p=point(mm),w=dir>0?-4.25:8.4,x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);
    r28Speed.sign(g,x,s,p.a+(dir<0?PI:0),40);
   }
  }
  bake(g);nodes.set(z,r79StreamFade.prepare(g));
 }
 function createZoneNature(z){
  const g=group();g.name='r79-loop-nature-'+z.lo;g.userData.r79StaticShadow=true;
  if(typeof r28Nature!=='undefined')r28Nature.build(g,z,z.lo,z.hi);
  bake(g);const layer=r79StreamFade.prepare(g);layer.created=performance.now();natureNodes.set(z,layer);
 }
 function makeProxy(z,p){
  const g=group();g.name='r79-shop-silhouette-'+z.lo;
  z.count=r28Commerce.proxy(g,z);
  bake(g);z.shell=r79StreamFade.prepare(g,true);z.shellAt=streamRange(p,z).dist;z.shellReveal=0;z.shellStarted=performance.now();streamStats.shells++;
 }
 function advanceFull(z,p){
  if(!z.pending){
   const pave=group(),g=group();pave.name='r79-shop-paving-'+z.lo;g.name='r79-shop-facade-'+z.lo;
   pave.visible=g.visible=false;g.userData.r79StaticShadow=true;
   const work=r28Commerce.prepareBuild(pave,z,z.lo,z.hi,g);
   // Separate all bakes from shop construction; the source groups stay
   // hidden until all resources are established and ready for the fade.
   work.push(()=>bake(pave),()=>bake(g));
   work.push(()=>{
    z.paving=r79StreamFade.prepare(pave);z.full=r79StreamFade.prepare(g);
    z.fullAt=streamRange(p,z).dist;z.reveal=0;z.detailStarted=performance.now();streamStats.fullPatches++;
   });
   z.pending={work,i:0};
   return;
  }
  const task=z.pending;task.work[task.i++]();
  if(task.i===task.work.length)z.pending=null;
 }
 function makeLot(b){const g=group();grid(g,laneMat,24,4,(u,v)=>{let x=b.x+mix(-19.8,19.8,u),s=mix(siteS(b.id),siteS(b.id)+16,v);return [x,gradeY(-x)+.055,-s];});bayOutline(g,b);if(typeof r34Facilities==='undefined'||!context)siteBoard(g,b.x-13,gradeY(b.d+13)+.16,-(siteS(b.id)+17.7),0,'P　'+b.name+'　¥'+b.rate,4.8);bake(g);lots.set(b.id,g);}
 // The same 3D traffic body/physics hooks as the accepted R24/R23
 // fleet, with actual independent left-hand lanes in the new corridor.
 const cars=[],trafficStats={spawned:0,passed:0,stops:0,northTurns:0,minClearance:Infinity};
 let owner=null,spawned=false,densityRetry=-1;
 const northM=project(-702,northStop).m;
 function npcPose(m,dir){let q=point(m);if(dir>0)return q;return {x:q.x+laneSeparation*cos(q.a),s:q.s+laneSeparation*sin(q.a),a:q.a+PI};}
 const northPath=[];let n0=npcPose(northM,-1);
 function pushNorth(x,s){let last=northPath.at(-1);northPath.push({x,s,m:last?last.m+Math.hypot(x-last.x,s-last.s):0});}
 pushNorth(n0.x,n0.s);
 for(let j=1;j<=60;j++){let t=j/60,u=1-t;pushNorth(u*u*u*n0.x+3*u*u*t*(-697.9)+3*u*t*t*(-706)+t*t*t*(-716),u*u*u*n0.s+3*u*u*t*276+3*u*t*t*lineS(716)+t*t*t*lineS(716));}
 for(let d=716.5;d<922;d+=.5)pushNorth(-d,lineS(d));
 // Clear the through lane at the summit rather than stopping at d=850.
 for(let d=922;d<=940;d+=.5)pushNorth(-d,272+7*ease((d-922)/18));
 function northPoint(m){let i=1;while(i<northPath.length-1&&northPath[i].m<m)i++;let a=northPath[i-1],b=northPath[i],t=sat((m-a.m)/(b.m-a.m||1));return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),a:Math.atan2(a.x-b.x,b.s-a.s)};}
 function createCar(dir){let mesh=dir>0?buildKyotoTaxi():buildKeiTruck(),kind=dir>0?'taxi':'truck';trafficArt.registerHill(mesh,kind);return {mesh,kind,dir,m:dir>0?115:length-65,v:dir>0?6.5:6.4,pending:false,signalSide:0,serial:1,commitNorth:false,turned:false,met:false,phase:'lane'};}
 function trafficCars(physical=false){const list=cars.filter(c=>!c.pending&&(physical||c.mesh.root.visible));const bus=typeof r31Stops!=='undefined'?r31Stops.current():null;if(bus&&(physical||bus.mesh.root.visible))list.push(bus);return list;}
 function trafficGap(p,q){
  if(!q)return null;let best=null;
  for(const c of [...cars,...(typeof r31Stops!=='undefined'&&r31Stops.current()?[r31Stops.current()]:[])]){if(c.pending||!['lane','turn','leaveA','bridge','dwell','merge'].includes(c.phase))continue;let dx=c.x-p.x,ds=c.s-p.s,along=ds*cos(p.a)-dx*sin(p.a),lat=dx*cos(p.a)+ds*sin(p.a);
   if(along>0&&along<42&&abs(lat)<2.05){let gap=along-2.5-c.mesh.halfL,v=abs(angleDiff(c.a,p.a))<.8?c.v:0;if(!best||gap<best.gap)best={gap,v};}
  }
  return best;
 }
 function updateTraffic(p,dt){
  if(owner!==p){owner=p;spawned=false;densityRetry=-1;for(const c of cars){c.pending=true;c.mesh.root.visible=false;r99CivilianTraffic.reset(c);if(c.r99Density)c.phase='density';}Object.assign(trafficStats,{spawned:0,passed:0,stops:0,northTurns:0,minClearance:Infinity});}
  if(!spawned&&p.go&&(branch(p)||trip.leg===1&&-p.x>700&&-p.x<758&&sin(p.a)<-.5)){
   spawned=true;
   for(let dir of [1,-1]){let idx=dir>0?0:1,c=cars[idx];if(!c){c=createCar(dir);cars[idx]=c;}else Object.assign(c,{dir,m:dir>0?115:length-65,v:6.2,pending:false,signalSide:0,phase:'lane',commitNorth:false,turned:false,met:false,stopped:false});
    if(dir<0&&branch(p)&&!alongReturn(p,project(p.x,p.s))){const f=project(p.x,p.s);c.m=max(northM+30,f.m-75);}
    Object.assign(c,npcPose(c.m,c.dir));if(dir>0){c.pending=true;c.phase='spawn';c.mesh.root.visible=false;}else if(!r74MotionClear(p,c,c,c,true)){c.pending=true;c.phase='end';c.mesh.root.visible=false;}else trafficStats.spawned++;
   }
  }
  // R99 adds one pooled civilian on the long ring only. Choose the
  // oncoming authored lane at an entry portal far outside the visibility
  // radius. Keep >38m to peers and retain all collisions/traffic signals.
  // No new download, no increasing fleet count or spawning in sight.
  if(spawned&&branch(p)&&(!cars[2]||cars[2].pending)&&p.time>=densityRetry){
   densityRetry=p.time+.72;
   const f=project(p.x,p.s,true),dir=f&&alongReturn(p,f)?-1:1;
   const m=dir>0?45:length-65,q=npcPose(m,dir),old=cars[2];
   if(f&&Math.hypot(p.x-q.x,p.s-q.s)>136&&cars.every(o=>o===old||o.pending||Math.hypot(o.x-q.x,o.s-q.s)>38)
      &&r74MotionClear(p,old||'r99-density',old||{...q,mesh:{halfL:2.05,halfW:.95}},q,true)){
    const c=old||{...createCar(-1),r99Density:true};cars[2]=c;
    r99CivilianTraffic.reset(c);
    Object.assign(c,q,{m,dir,v:5.2,phase:'lane',pending:false,commitNorth:false,met:false,stopped:false,signalSide:0,serial:(c.serial||0)+1});
    trafficStats.spawned++;r99CivilianTraffic.stats.addedCars++;
   }
  }
  for(const c of cars){
   if(!c.r99Density&&c.pending&&c.phase==='spawn'&&branch(p)){
    const f=project(p.x,p.s,true);
    if(f&&(alongReturn(p,f)?f.m<length-130:f.m>110)){const m=alongReturn(p,f)?f.m+65:f.m-65,pt=npcPose(m,1);
     // Start around the next bend only when the driver has entered. The
     // car is then a real visible leader, not always far out of view.
     if(Math.hypot(p.x-pt.x,p.s-pt.s)>46&&r74MotionClear(p,c,{...pt,mesh:c.mesh},pt,true)){r99CivilianTraffic.reset(c);Object.assign(c,pt,{m,v:5.5,phase:'lane',pending:false,commitNorth:false,met:false,stopped:false,signalSide:0});trafficStats.spawned++;}
    }
   }
   if(!c.r99Density&&c.pending&&c.phase!=='spawn'&&spawned&&branch(p)){
    const m=c.dir>0?45:length-65,q=npcPose(m,c.dir);
    if(Math.hypot(p.x-q.x,p.s-q.s)>128&&r74MotionClear(p,c,{...q,mesh:c.mesh},q,true)&&cars.every(o=>o===c||o.pending||Math.hypot(o.x-q.x,o.s-q.s)>18)){
     r99CivilianTraffic.reset(c);Object.assign(c,q,{m,v:5,phase:'lane',pending:false,commitNorth:false,met:false,stopped:false,signalSide:0});trafficStats.spawned++;
    }
   }
   if(c.pending)continue;
   if(r72HoldTraffic(p,c)){c.v=0;c.stopped=true;syncExtraTrafficVisual(c,p,dt,true);continue;}
   let want=0,q,next,prevV=c.v,oldM=c.m,oldN=c.n,oldPhase=c.phase;
   const room=r99CivilianTraffic.nearby(p).length&&c.phase==='lane'&&c.m>northM+36&&c.m<length-135
      &&abs(angleDiff(point(c.m+8).a,point(c.m-8).a))<.18?.78:0;
   const reactive=r99CivilianTraffic.intent(p,c,dt,room);
   if(c.phase==='lane'){
    let f=point(c.m);want=min(c.dir>0?7.0:7.5,routeSpeed({m:c.m}),reactive.speed);
    if(c.dir<0){
     const gap=c.m-northM;
     const open=canEnterB(p,2,c);
     if(!open)want=min(want,max(0,gap*.8),sqrt(3.4*max(0,gap)));
     c.commitNorth=false; // no reservation while waiting upstream
     if(open&&gap<.25){c.commitNorth=true;c.phase='turn';c.n=0;c.signalSide=2;trafficStats.northTurns++;}
    }else if(c.m>length-110){
     want=min(want,3.8);
     if(f.s>249&&f.s<280&&(signalState.phase!==0||crossingBusy()))want=min(want,max(0,(f.s-249)*.82),sqrt(3.4*max(0,f.s-249)));
     // The same real crosswalk occupancy applies after the stop line,
     // with the actual walker body in this lane, not a phantom signal.
     for(const w of walkers){
      if(!w.crossing||abs(w.wx)>5.1)continue;
      const dx=w.wx-c.x,ds=w.ws-c.s,fwd=ds*cos(c.a)-dx*sin(c.a),lat=dx*cos(c.a)+ds*sin(c.a);
      if(fwd>0&&fwd<18&&abs(lat)<c.mesh.halfW+.55){const gap=max(0,fwd-c.mesh.halfL-1.0);want=min(want,sqrt(3.2*gap),gap*.9);}
     }
     const old=[...extraTraffic.filter(o=>!o.pending)];if((p.unit??106)>-31&&p.s<212)old.push({x:2.17,s:p.unit??106,a:PI,v:p.unitSpeed??8.27});if(!p.passPending)old.push({x:2.15,s:passingS(p),a:PI,v:p.passSpeed??8.62});
     for(const o of old){let dx=o.x-c.x,ds=o.s-c.s,fwd=ds*cos(c.a)-dx*sin(c.a),lat=dx*cos(c.a)+ds*sin(c.a);let gap=fwd-(o.mesh?.halfL??2.47)-c.mesh.halfL;if(fwd>0&&abs(lat)<2.1&&gap<33)want=min(want,max(0,(gap-2)*.6)+max(0,(o.v||0)*cos(angleDiff(o.a??PI,c.a))));}
    }
    // Peer traffic follows bumper gaps along its actual authored lane.
    // With the extra pooled car, never let the following pair race into
    // the same turn or a red-light queue.
    for(const o of cars){
     if(o===c||o.pending||o.phase!=='lane'||o.dir!==c.dir)continue;
     const ahead=(o.m-c.m)*c.dir;
     if(ahead<=0||ahead>42)continue;
     const free=max(0,ahead-c.mesh.halfL-o.mesh.halfL-2.6);
     want=min(want,sqrt(max(0,o.v*o.v+3.5*free)),max(0,o.v+(free-max(2,c.v*.8))*.62));
    }
    // Actual player obstacle, not a scripted pass. Stop if the player
    // invades the lane; normal opposing lanes give ~2m clearance.
    let dx=p.x-c.x,ds=p.s-c.s,along=ds*cos(c.a)-dx*sin(c.a),lat=dx*cos(c.a)+ds*sin(c.a);
    if(along>0&&along<35&&abs(lat)<2.2)want=min(want,max(0,(along-8)*.7),sqrt(3.2*max(0,along-8)));
    // Civilian ring traffic yields to actual emergency car bodies while
    // continuing to use its own legal lane and signal. No phantom roadblock.
    for(const u of r57PriorityUnits()){
     const dx=u.x-c.x,ds=u.s-c.s,along=ds*cos(c.a)-dx*sin(c.a),lat=dx*cos(c.a)+ds*sin(c.a),da=angleDiff(u.a,c.a);
     const w=1.02*abs(cos(da))+2.45*abs(sin(da)),l=2.45*abs(cos(da))+1.02*abs(sin(da));
     if(along>0&&along<36&&abs(lat)<c.mesh.halfW+w+.30){
      const gap=max(0,along-c.mesh.halfL-l-1.4);want=min(want,sqrt(3.2*gap)+max(0,(u.v||0)*cos(da)));
     }
    }
    const bus=typeof r31Stops!=='undefined'?r31Stops.current():null;
    if(bus){const bx=bus.x-c.x,bs=bus.s-c.s,ba=bs*cos(c.a)-bx*sin(c.a),bl=bx*cos(c.a)+bs*sin(c.a);if(ba>0&&ba<35&&abs(bl)<2.8){const gap=max(0,ba-c.mesh.halfL-4.1-1.5);want=min(want,max(0,gap*.65)+(abs(angleDiff(bus.a,c.a))<.8?bus.v:0));}}
    const opposing=abs(angleDiff(p.a,c.a))>2.60&&abs(lat)<8;
    if(opposing&&abs(along)<9&&abs(lat)>2){trafficStats.minClearance=min(trafficStats.minClearance,abs(lat)-(.98+c.mesh.halfW));}
    if(opposing&&!c.met&&along<-4&&Math.hypot(dx,ds)<19){c.met=true;trafficStats.passed++;}
    c.v=toward(c.v,want,dt*(want<c.v?4.5:1.8));
    next=sat(c.m+c.dir*c.v*dt,c.dir<0?northM:0,length);
    q=npcPose(next,c.dir);c.m=next;
    if(c.dir>0&&c.m>=length-.05)c.phase='leaveA';
   }else if(c.phase==='turn'){
    want=2.8;c.v=toward(c.v,want,dt*1.5);c.n=min(northPath.at(-1).m,c.n+c.v*dt);q=northPoint(c.n);if(c.n>26)c.signalSide=0;
    if(c.n>=northPath.at(-1).m-.05){c.phase='end';c.v=0;}
   }else if(c.phase==='leaveA'){
    // Do not finish an NPC's journey by parking it in the live traffic lane.
    // Join the same bridge queue and exit only past the southern portal.
    const plan=bridgeFlowPlan(p,c.s,c.mesh.halfL,c.v,3.6,'r26-leave');
    const z=plan.step(dt,4.6,1.8);c.v=z.v;q={x:2.15,s:-z.axis,a:PI};
    if(c.s<-31){c.pending=true;c.phase='end';c.mesh.root.visible=false;continue;}
   }
   else{c.v=0;if(Math.hypot(c.x-p.x,c.s-p.s)>95){c.pending=true;c.mesh.root.visible=false;}continue;}
   if(q){
    const move=oldPhase==='lane'?r99CivilianTraffic.pose(c,q,reactive,dt):{q,pull:0};
    if(!move){c.v=0;c.m=oldM;c.n=oldN;c.phase=oldPhase;syncExtraTrafficVisual(c,p,dt,true);continue;}
    q=move.q;
    let dx=p.x-q.x,ds=p.s-q.s;
    const b=typeof r31Stops!=='undefined'?r31Stops.current():null;
    const busConflict=b&&abs((b.s-q.s)*cos(q.a)-(b.x-q.x)*sin(q.a))<c.mesh.halfL+4.1+.38&&abs((b.x-q.x)*cos(q.a)+(b.s-q.s)*sin(q.a))<c.mesh.halfW+1.32+.20;
    const policeConflict=r57PriorityUnits().some(u=>{
     const dx=u.x-q.x,ds=u.s-q.s,da=angleDiff(u.a,q.a),f=ds*cos(q.a)-dx*sin(q.a),l=dx*cos(q.a)+ds*sin(q.a);
     return abs(f)<c.mesh.halfL+2.45*abs(cos(da))+1.02*abs(sin(da))+.20&&abs(l)<c.mesh.halfW+1.02*abs(cos(da))+2.45*abs(sin(da))+.16;
    });
    const playerConflict=carContactDepth(p,{...q,mesh:c.mesh})>1e-6;
    if(!r74MotionClear(p,c,c,q)||policeConflict||busConflict||playerConflict&&!r72Separation(p,c,q)){c.v=0;c.m=oldM;c.n=oldN;c.phase=oldPhase;}else {Object.assign(c,q);r99CivilianTraffic.commit(c,reactive,move.pull);}
   }
   if(!c.stopped&&c.v<.07&&prevV>.15)trafficStats.stops++;c.stopped=c.v<.07;
   syncExtraTrafficVisual(c,p,dt,c.v<prevV-.025||c.v<.07);
  }
  if(typeof r31Stops!=='undefined')r31Stops.tick(p,dt,cars);
 }
 // Streaming distances depend on measured speed and actual heading, not
 // the selected navigation route. The farther horizon opens in the
 // vehicle's direction of travel, with a complete radial rear allowance.
 function streamRange(p,z){
  const dx=z.mid.x-p.x,ds=z.mid.s-p.s,dist=Math.hypot(dx,ds),
   a=p.a+(p.v<-.05?PI:0),v=min(35,abs(p.v)),
   forward=dist>.001?max(0,(-dx*sin(a)+ds*cos(a))/dist):1;
  const front=ease(forward);
  return {dist,forward,detail:154+front*(72+v*7.8),proxy:285+front*(78+v*8.0),infra:154+front*(28+v*4.2)};
 }
 function streamSnapshot(p){
  return {stats:{...streamStats,jobKinds:{...streamStats.jobKinds},jobMax:{...streamStats.jobMax}},patches:shopPatches.map(z=>{
   const r=streamRange(p,z);
   return {lo:z.lo,hi:z.hi,dist:r.dist,detailRange:r.detail,proxyRange:r.proxy,count:z.count||0,
    shell:!!z.shell,full:!!z.full,pending:z.pending?{done:z.pending.i,total:z.pending.work.length}:null,shellAt:z.shellAt,fullAt:z.fullAt,reveal:z.reveal,shellReveal:z.shellReveal,
    shellVisible:!!z.shell?.g.visible,fullVisible:!!z.full?.g.visible,
    shellLo:z.shell?.lastLo,shellHi:z.shell?.lastHi,fullHi:z.full?.lastHi};
  })};
 }
 function update(p){
  const v=min(35,abs(p.v)),bd=Math.hypot(p.x+B,p.s-270),distance=Math.min(...zones.map(z=>streamRange(p,z).dist)),
   needWorld=distance<245||bd<215;
  streamStats.ahead=226+v*7.8;streamStats.behind=154;streamStats.proxyAhead=363+v*8.0;
  streamStats.lastJob='';streamStats.lastMs=0;r79StreamFade.stats.activeFades=0;streamTick++;
  let builtThisFrame=false;
  const run=(kind,job)=>{
   if(builtThisFrame||!r43Budget.claim(kind))return false;
   const t=performance.now();job();const ms=performance.now()-t;
   builtThisFrame=true;streamStats.buildJobs++;streamStats.lastJob=kind;streamStats.lastMs=ms;streamStats.maxJobMs=max(streamStats.maxJobMs,ms);
   streamStats.jobKinds[kind]=(streamStats.jobKinds[kind]||0)+1;streamStats.jobMax[kind]=max(streamStats.jobMax[kind]||0,ms);
   if(kind!=='shop silhouette')streamStats.heavyJobs++;
   return true;
  };
  if(startupR20.allowed){
   if(needWorld&&!base)run('loop road',createBase);
   if(base)base.visible=needWorld;
   // Saved/resumed poses may start inside an unprepared commercial row.
   // Establish the cheap silhouettes first and then nearest detail before
   // unrelated far construction. Keep B's actual signal logic independent;
   // finishing visible B geometry remains first inside its own intersection.
   // Signal heads are safety furniture: build four before discretionary
   // silhouettes/plazas and display as soon as the heads are all present.
   // Do not wait for the later pedestrian plazas, shop decorations or signs.
   if(bd<270+v*3.0&&!hardwareReady&&lamps.length<4)run('B signals',()=>{if(!hardwareWork)hardwareWork=createHardware();hardwareWork.next();});
   if(context&&base&&bd>32&&typeof r28Commerce!=='undefined'){
    const near=shopPatches.map(z=>({z,d:streamRange(p,z).dist})).filter(a=>a.d<94&&!a.z.full).sort((a,b)=>a.d-b.d);
    const missingShell=near.find(a=>!a.z.shell),missingDetail=near[0];
    if(missingShell)run('shop silhouette',()=>makeProxy(missingShell.z,p));
    else if(missingDetail)run('shop detail',()=>advanceFull(missingDetail.z,p));
   }
   // B signal heads, crossings and final signs use separate offscreen
   // budget slots. All four logical signal aspects remain authoritative.
   if(bd<270+v*3.0&&!bSurveyReady)run('B shop survey',()=>{if(typeof r37BShops!=='undefined')r37BShops.survey();bSurveyReady=true;});
   // Interleave offscreen crossing rows with upcoming commercial work.
   // At the junction itself the unfinished safety geometry has priority.
   if(bd<270+v*3.0&&!hardwareReady&&(bd<180||streamTick%2===0))run('B signals',()=>{if(!hardwareWork)hardwareWork=createHardware();hardwareWork.next();});
   if(vehicleHardware)vehicleHardware.visible=lamps.length===4&&bd<220;
   if(hardware)hardware.visible=hardwareReady&&(Math.abs(p.x+B)<145||p.x<-640);
   for(const a of lamps)for(let i=0;i<3;i++)a.list[i].color.set(i===aspect(p,a.dir)?[0x26e78c,0xffbd38,0xff3433][i]:0x29332e);
   if(hardwareReady&&typeof r37BJunction!=='undefined'&&r37BJunction.updateCrossings)r37BJunction.updateCrossings(p,pedestrianAspect(p));
   if(typeof r37BShops!=='undefined')r37BShops.update(p);
   const jobs=[];
   for(const z of zones){const r=streamRange(p,z);
    if(!nodes.has(z)&&r.dist<r.infra)jobs.push({kind:'loop infrastructure',score:r.dist-48-r.forward*v*.8,job:()=>createZone(z)});
    else if(nodes.has(z)&&!natureNodes.has(z)&&r.dist<r.infra)jobs.push({kind:'loop nature',score:r.dist-42-r.forward*v*.8,job:()=>createZoneNature(z)});
   }
   if(context&&typeof r28Commerce!=='undefined'){
    for(const z of shopPatches){
     const r=streamRange(p,z);
     if(!z.shell&&r.dist<r.proxy)jobs.push({kind:'shop silhouette',score:r.dist-131-r.forward*v*.6,job:()=>makeProxy(z,p)});
     else if(z.shell&&!z.full&&(z.pending||r.dist<r.detail))jobs.push({kind:'shop detail',score:r.dist-82-r.forward*v-(z.pending?20:0),job:()=>advanceFull(z,p)});
    }
   }
   for(const id of ids){let b=spotBy(id),d=Math.hypot(p.x-b.x,p.s-b.s);if(!lots.has(id)&&d<156)jobs.push({kind:'loop parking',score:d-62,job:()=>makeLot(b)});}
   jobs.sort((a,b)=>a.score-b.score);
   if(jobs.length)run(jobs[0].kind,jobs[0].job);
  }
  streamStats.activeZones=0;streamStats.activeShell=0;streamStats.activeFull=0;streamStats.activeBlend=0;
  // Radial, reversible fades: looking back or turning around never tears
  // down an already visible row. Fog hides the outer 55m of the silhouette
  // horizon. Far shops genuinely use a much cheaper geometry, not hidden
  // full draw calls.
  for(const [z,layer] of nodes){const d=streamRange(p,z).dist;
   r79StreamFade.set(layer,0,ease((172-d)/52));if(layer.g.visible)streamStats.activeZones++;
  }
  for(const [z,layer] of natureNodes){const d=streamRange(p,z).dist;
   r79StreamFade.set(layer,0,ease((172-d)/52)*ease((performance.now()-layer.created)/650));
  }
  const fadeNow=performance.now();
  for(const z of shopPatches){
   const d=streamRange(p,z).dist;
   if(z.shell)z.shellReveal=min(1,(fadeNow-z.shellStarted)/630);
   if(z.full)z.reveal=min(1,(fadeNow-z.detailStarted)/820);
   const detail=z.full?ease((126-d)/55)*ease(z.reveal):0,
    // A real cold resume can be inside the silhouette horizon. Its first
    // appearance is softly revealed, not a fresh opaque row popping in.
    shellLimit=max(detail,ease(z.shellReveal)*ease((278-d)/73));
   r79StreamFade.set(z.shell,detail,shellLimit);
   r79StreamFade.set(z.full,0,detail);
   r79StreamFade.set(z.paving,0,ease((152-d)/36));
   if(z.shell?.g.visible)streamStats.activeShell++;
   if(z.full?.g.visible)streamStats.activeFull++;
   if(z.shell?.g.visible&&z.full?.g.visible)streamStats.activeBlend++;
   if(d<54&&!z.full)streamStats.nearMisses++;
  }
  for(let [id,g] of lots){let b=spotBy(id);g.visible=Math.hypot(p.x-b.x,p.s-b.s)<145;}
  if(typeof r31Stops!=='undefined')r31Stops.update(p);
  if(typeof r34Facilities!=='undefined')r34Facilities.update(p);
 }
 function overview(){
  return '<svg viewBox="0 0 600 225" width="100%" role="img" aria-label="原去程橙色、新回程蓝色，B 十字路口至清水寺短段双向" style="background:#f1f5ec;border-radius:10px;display:block"><path d="M35 180V151H440H566" stroke="#cd8439" stroke-width="6" fill="none"/><path d="M566 161H440V42H35V151" stroke="#3988a7" stroke-width="6" fill="none"/><g font-size="12" fill="#254748"><text x="20" y="143">A 起点</text><text x="90" y="143">四条</text><text x="158" y="143">祇园</text><text x="335" y="143">八幡</text><text x="415" y="137">B 十字灯</text><text x="512" y="143">C 清水寺</text><text x="468" y="184">短段双向</text><text x="310" y="31">二年坂·三年坂</text><text x="104" y="31">高台寺</text><text x="110" y="67" fill="#347aa3">↔ 双向支线，直行也可去清水寺</text><text x="255" y="180">八幡↔B 双向</text><path d="M440 151V209" stroke="#728b84" stroke-width="6" stroke-dasharray="6 4"/><text x="450" y="209">预留新支线</text></g><circle cx="35" cy="151" r="6" fill="#244e56"/><circle cx="440" cy="151" r="6" fill="#244e56"/><circle cx="566" cy="151" r="6" fill="#cd8439"/></svg><small>橙原去程 · 蓝双向支线 · A 左转或直行均可去清水寺。非比例示意。</small>';
 }
 return {deckOffset,signAudit,commercialRanges,commerceAt,approachLimit,southArm,southEnd,nearby,B,roadS,returnS,siteS,ids,sites,routeSpeed,limit,trafficCars,updateTraffic,trafficStats,road,lotContains,lotAt,project,point,points,length,returnM,trafficLane,branch,junction,toggle,frame,stage,tick,control,fullTargetR31,nav,update,overview,green,aspect,pedestrianAspect,signalPeriod,greenInB,signalRemainingB,signalStatusB,signalAuditB,bApproach,protectedBWait,canEnterB,inConflictB,waitB,waitA,waitQueue,waitTraffic,capFor,violation,sampleEntrySignals,streamSnapshot,streamStats};
})();
