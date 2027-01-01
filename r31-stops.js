'use strict';
// R31: two real off-carriageway stops on the return corridor near A and B.
// Existing R23 bridge bus and its passenger cycle remain unchanged.
const r31Stops=(()=>{
 const specs=[{id:'B',name:'東山口',x:-668,s:318},{id:'A',name:'東岸口',x:-38,s:286}];
 const stopNodes=new Map(), riders=new Map(),boards=new Map(),lastDeparture=new Map();
 const stats={stops:0,boarded:0,alighted:0,departed:0,mergeWait:0,spawned:0,roadViolations:0,minClearance:Infinity,stations:[],obstacleScans:0,boardUpdates:0};
 let bus=null,owner=null,cachedStops=null,cachedSignals=null;const stops=()=>cachedStops??=(specs.map(o=>({...o,m:loopR26.project(o.x,o.s).m})));
 const clamp=sat;
 const blend=(m,c)=>{const d=abs(m-c);return d<=7?1:d>=22?0:ease((22-d)/15);};
 const full=(m,c)=>{const d=abs(m-c);return d<=21?1:d>=26?0:ease((26-d)/5);};
 function clearRange(m){return stops().some(o=>abs(o.m-m)<26);}
 function offset(m){let k=0;for(const o of stops())k=max(k,blend(m,o.m));return -4.93*k;}
 function sill(m){let k=0;for(const o of stops())k=max(k,full(m,o.m));return -2.45-4.92*k;}
 function pos(m,w=0){const q=loopR26.point(m);return {x:q.x+w*cos(q.a),s:q.s+w*sin(q.a),a:q.a};}
 function routePose(m){const p=pos(m,offset(m)),u=pos(m-.24,offset(m-.24)),v=pos(m+.24,offset(m+.24));return {...p,a:Math.atan2(u.x-v.x,v.s-u.s)};}
 function road(x,s){const q=loopR26.project(x,s,true);if(!q||!clearRange(q.m))return false;const lat=(x-q.x)*cos(q.heading)+(s-q.s)*sin(q.heading);return lat>=sill(q.m)-.025&&lat<=-2.43;}
 function surface(g,o,w0,w1,lo,hi,mat,h){return grid(g,mat,max(1,Math.ceil((hi-lo)/.7)),1,(u,v)=>{const m=mix(lo,hi,u),l=typeof w0==='function'?w0(m):w0,r=typeof w1==='function'?w1(m):w1,p=pos(m,mix(l,r,v));return [p.x,gradeY(-p.x)+h,-p.s];});}
 const paintMark=()=>unlit(0xf3e5b3);
 function groundAt(o,m,l){const p=pos(m,l);return [p.x,gradeY(-p.x)+.165,-p.s,loopR26.point(m).a];}
 function addBuilding(g,o,m,l,tea){
  const p=groundAt(o,m,l),b=group(g,...p); // local +Z faces the road after adjustment below
  b.rotation.y=p[3]+PI/2;
  const w=5.9,h=3.25,d=3.65,wood=0x49372d,cream=tea?0xe4cfad:0xd3c6ab;
  r45Solid.building(b,0,0,-.1,w+.28,d+.22);
  box(b,0x7e6b55,0,.11,-.1,w+.28,.22,d+.22);
  box(b,cream,0,h/2,0,w,h,d);
  box(b,wood,0,.67,d/2+.01,w,.96,.08);
  for(const x of [-2.78,-1.65,0,1.65,2.78])box(b,wood,x,1.58,d/2+.06,.115,2.86,.15);
  for(const side of [-1,1]){
   box(b,0x333e37,side*1.55,1.50,d/2+.10,1.9,1.53,.065);
   box(b,lit,side*1.55,1.51,d/2+.145,1.76,1.36,.025);
   for(let i=-3;i<=3;i++)box(b,wood,side*1.55+i*.25,1.50,d/2+.18,.034,1.38,.04);
   box(b,wood,side*1.55,.80,d/2+.31,1.88,.10,.34);
  }
  box(b,wood,0,1.08,d/2+.10,.87,2.12,.075);
  box(b,0xf1e0b9,0,2.37,d/2+.20,1.24,.38,.065);
  plane(b,label(tea?'茶 屋':'京 便 利','#4d3a2e','#fff0ca',384,128,66,'serif'),0,2.37,d/2+.24,2.35,.40);
  for(let i=0;i<4;i++)plane(b,tea?0x9d3931:0x3b6555,(i-1.5)*.30,2.02,d/2+.27,.28,.46);
  for(const s of [-1,1]){
   const z=s*(d/4+.16);box(b,0x45494a,0,3.33,z,w+.68,.09,d*.57,0,s*.33);
   for(let i=-11;i<=11;i++)rod(b,0x555655,[i*.275,3.60,0],[i*.275,3.10,s*(d/2+.25)],.032,.037,6);
  }
  for(let side of [-1,1]){rod(b,wood,[side*2.54,2.3,d/2+.18],[side*2.54,2.9,d/2+.18],.018);oval(b,unlit(tea?0xc65b43:0xf4d194),side*2.54,2.30,d/2+.29,.14,.22,.14,0,0,8);}
  // Real product silhouettes and tidy planters behind the front pavement.
  for(const x of [-2.55,2.55]){box(b,0x77614b,x,.15,d/2+.40,.63,.30,.31);for(let i=0;i<5;i++)oval(b,0x587749,x+(i-2)*.09,.43+(i%2)*.09,d/2+.40,.09,.15,.09,0,0,6);}
 }
 function makeStop(o){
  const g=group(),m=o.m;
  surface(g,o,sill,-2.40,m-26,m+26,laneMat,.119);
  // Raised, straight boarding platform outside the genuine widened road.
  surface(g,o,-10.0,-7.35,m-10,m+10,sideMat,.174);
  surface(g,o,-7.50,-7.35,m-9.8,m+9.8,0xa8a397,.205);
  surface(g,o,-7.70,-7.45,m-7.5,m+7.5,paintMark(),.182);
  for(let v=-16;v<=16;v+=4)surface(g,o,-2.50,-2.42,m+v,m+v+1.7,signalWhite,.134);
  // Bus bay outline and Japanese-lettered marking on the graded pavement.
  surface(g,o,-7.12,-7.04,m-8,m+8,signalWhite,.135);
  surface(g,o,-7.1,-2.55,m-8,m-7.87,signalWhite,.135);
  surface(g,o,-7.1,-2.55,m+7.87,m+8,signalWhite,.135);
  const p=groundAt(o,m,-8.65),h=group(g,...p);h.rotation.y=p[3]+PI/2;
  // Small Kyoto timber shelter: tiled shallow pitched roof, glazed screen,
  // raised bench, timetable and clear queue stripe. No column in bay.
  for(const x of [-2.45,2.45]){
   for(const z of [-.9,.9]){box(h,0x503d2e,x,1.27,z,.13,2.54,.13);r45SolidPost(h,x,0,z,.10,"shelter post");}
   box(h,0x40352b,x,2.51,0,.20,.11,2.20);
  }
  box(h,0x4d4840,0,2.63,-.18,5.35,.12,2.42,0,.09);
  for(let i=-9;i<=9;i++)rod(h,0x67645b,[i*.27,2.80,-1.40],[i*.27,2.59,1.27],.033,.033,5);
  const glass=new T.MeshStandardMaterial({color:0xa9bebe,transparent:true,opacity:.30,roughness:.3,metalness:0,side:T.DoubleSide,depthWrite:false});
  for(let i=-1;i<=1;i++){box(h,glass,i*1.55,1.46,-.92,1.47,1.53,.045);box(h,0x49392e,i*1.55,.67,-.92,1.49,.13,.10);}
  box(h,0x7d6046,0,.46,-.55,3.4,.09,.46);
  r45Solid.fixture(h,0,0,-.92,4.62,.10,"shelter glass");r45Solid.fixture(h,0,0,-.55,3.4,.48,"bench");
  for(const x of [-1.45,1.45])box(h,0x493e35,x,.23,-.55,.10,.46,.42);
  plane(h,label(o.name+'　バス停','#2b5a52','#fff7d3',456,96,47,'sans-serif'),0,2.39,1.13,4.35,.40);
  // A real small electronic status sign, driven by the existing bus
  // position/door service state. No additional lamps or fake timetable.
  const screen=canvas(640,128),map=texture(screen),statusMat=new T.MeshBasicMaterial({map,side:T.DoubleSide});
  // Mount the small electronic sign over the canopy so the parked
  // bus roof cannot hide the state from the driver's normal viewpoint.
  box(h,0x31453d,0,3.02,1.10,3.48,.42,.10);
  for(const dx of [-1.5,1.5])box(h,0x493a30,dx,2.81,1.10,.075,.42,.075);
  plane(h,statusMat,0,3.02,1.16,3.38,.36);
  boards.set(o.id,{screen,map,key:''});
  plane(h,label('207　のりば\n時刻表　｜　京都','#e6e3d1','#254b43',256,330,31,'sans-serif'),-1.91,1.55,-.80,.64,.84);
  const sign=groundAt(o,m+6.3,-8.20);busStop(g,sign[0],sign[2],sign[3],o.name).position.y=sign[1];
  // Vending machine and small traditional stores well behind the platform.
  const v=groundAt(o,m-4.35,-10.85),vm=group(g,...v);vm.rotation.y=v[3]+PI/2;
  r45Solid.fixture(vm,0,0,0,.85,.62,'vending');
  box(vm,0x8d3833,0,1.00,0,.83,1.99,.57);box(vm,0x252f32,0,1.30,.295,.69,1.05,.035);
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){const col=[0x5f985e,0xd4e6c3,0xf2c777,0x4386b0,0xcf5b4d][(i+j)%5];box(vm,col,(i-2)*.125,.97+j*.29,.32,.081,.19,.05);}
  box(vm,unlit(0xcfe7d9),0,1.90,.31,.69,.12,.035);box(vm,0x222b2b,0,.40,.31,.50,.18,.045);
  addBuilding(g,o,m-5.5,-13.4,true);addBuilding(g,o,m+5.5,-13.4,false);
  bake(g);stopNodes.set(o.id,g);return g;
 }
 function makePeople(o){
  const list=[dressMan(scene,0xb47945,0x414d53,1),dressMan(scene,0x566b94,0x554e40,2),dressMan(scene,0xe0c5a1,0x405746,3)];
  list.forEach((a,i)=>a.root.scale.setScalar([1,.95,1.025][i]));riders.set(o.id,list);return list;
 }
 function roadFitsBus(q){
  for(const z of [-4,0,4])for(const w of [-1.30,1.30]){
   const x=q.x+w*cos(q.a)-z*sin(q.a),s=q.s+w*sin(q.a)+z*cos(q.a);
   if(!roadPointClear(x,s))return false;
  }return true;
 }
 const carDimensions={halfL:2.45,halfW:.98},sedanDimensions={halfL:2.47,halfW:.96};
 function obstacles(p,cars){
  // One compact observation of the traffic fleet per physics tick. Do not
  // repeatedly clone every property of the player's complete trip state.
  stats.obstacleScans++;
  const list=[{x:p.x,s:p.s,a:p.a,v:p.v,mesh:carDimensions}];
  for(const c of cars)if(!c.pending&&c!==bus)list.push(c);
  for(const c of extraTraffic)if(!c.pending)list.push(c);
  if(!p.passPending)list.push({x:2.15,s:passingS(p),a:PI,v:p.passSpeed??8.62,mesh:sedanDimensions});
  if((p.unit??106)>-31&&p.s<212&&p.x>-80)list.push({x:2.17,s:p.unit??106,a:PI,v:p.unitSpeed??8.27,mesh:sedanDimensions});
  list.push(...r74Fleet(p).filter(o=>o.c.isPolice||o.key==='lead').map(o=>o.c));
  return list;
 }
 function conflict(q,obs,margin=.55){return obs.some(c=>{const dx=c.x-q.x,ds=c.s-q.s;return abs(ds*cos(q.a)-dx*sin(q.a))<4.1+(c.mesh?.halfL??2.47)+margin&&abs(dx*cos(q.a)+ds*sin(q.a))<1.32+(c.mesh?.halfW??.98)+margin;});}
 // R78: the padded traffic margin must not turn a close rear follower
 // into a permanent brake on the bus. Only allow an already-existing
 // padded conflict to separate; exact swept SAT remains mandatory.
 function motionConflict(b,q,obs){
  if(Math.hypot(q.x-b.x,q.s-b.s)+abs(angleDiff(q.a,b.a))<1e-9)return false;
  const next={...q,mesh:b.mesh};
  return obs.some(c=>{
   if(!conflict(q,[c]))return false;
   if(!conflict(b,[c]))return true;
   return carContactDepth(next,c)>=carContactDepth(b,c)-1e-8;
  });
 }
 function mergeClear(obs,o){
  // Look both ways on the live travel lane, not merely the next frame.
  return obs.every(c=>{const q=loopR26.project(c.x,c.s,true);if(!q||abs(q.m-o.m-12)>25)return true;const lat=(c.x-q.x)*cos(q.heading)+(c.s-q.s)*sin(q.heading);return abs(lat)>2.6;});
 }
 function stationStatus(id,p=state){
  const o=stops().find(x=>x.id===id),b=current();
  if(!o)return {kind:'wait',text:'207 · 次班候车'};
  if(b?.stop?.id===id){
   if(b.phase==='dwell')return {kind:'dwell',text:'207 · 正在上下客 '+max(0,ceilWait(11.75-b.dwell))+'秒'};
   if(b.phase==='merge')return {kind:'merge',text:'207 · 礼让车流'};
   if(b.served.has(id))return {kind:'depart',text:'207 · 已发车'};
  }
  const elapsed=p.time-(lastDeparture.get(id)??-Infinity);
  if(elapsed<14)return {kind:'depart',text:'207 · 已发车'};
  if(b&&b.phase==='lane'&&!b.served.has(id)&&b.m<=o.m&&o.m-b.m<65)
   return {kind:'approach',text:'207 · 来车 '+max(0,Math.ceil((o.m-b.m)/5)*5)+'米'};
  return {kind:'wait',text:'207 · 次班候车'};
 }
 const ceilWait=v=>Math.ceil(v);
 function boardUpdate(o,p){
  const b=boards.get(o.id);if(!b)return;
  const status=stationStatus(o.id,p),key=status.kind+'|'+status.text;
  if(b.key===key)return;b.key=key;
  const a=b.screen.getContext('2d');a.fillStyle='#182f29';a.fillRect(0,0,640,128);
  a.fillStyle=status.kind==='dwell'?'#dff4cb':status.kind==='merge'?'#ffcc88':'#f4d797';
  a.font='bold 56px sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(status.text,320,64,610);
  b.map.needsUpdate=true;stats.boardUpdates++;
 }
 function current(){return bus&&!bus.pending?bus:null;}
 function tick(p,dt,cars){
  if(owner!==p){owner=p;lastDeparture.clear();if(bus){bus.pending=true;bus.mesh.root.visible=false;r99CivilianTraffic.reset(bus);}Object.assign(stats,{stops:0,boarded:0,alighted:0,departed:0,mergeWait:0,spawned:0,roadViolations:0,minClearance:Infinity,stations:[],obstacleScans:0,boardUpdates:0});}
  if(!p.go||!startupR20.allowed)return;
  const os=stops();let obs=null;
  if(!bus||bus.pending){
   // Spawn beyond sight on the actual route. A early journey starts near
   // the A approach; otherwise dispatch from the B end if the driver is
   // heading into that district. Never respawn alongside the player.
   const targets=os.filter(o=>Math.hypot(o.x-p.x,o.s-p.s)<130).sort((a,b)=>Math.hypot(a.x-p.x,a.s-p.s)-Math.hypot(b.x-p.x,b.s-p.s));
   const first=targets[0];if(!first)return;
   const m=max(36,first.m-73),q=routePose(m);if(Math.hypot(q.x-p.x,q.s-p.s)<48)return;obs=obstacles(p,cars);if(conflict(q,obs,2)||!roadFitsBus(q))return;
   if(!bus){const mesh=buildKyotoBus();trafficArt.registerStopBus(mesh);bus={kind:'bus',mesh,serial:0};}
   if(!r74MotionClear(p,bus,{...q,mesh:bus.mesh},q,true))return;
   r99CivilianTraffic.reset(bus);Object.assign(bus,q,{m,v:5,phase:'lane',pending:false,dir:1,signalSide:0,doorOpen:0,dwell:0,serviceDone:false,served:new Set(),serial:bus.serial+1,stop:null});
   stats.spawned++;
  }
  const b=bus;if(b.pending)return;
  if(r72HoldTraffic(p,b)&&b.phase!=='dwell'){b.v=0;syncExtraTrafficVisual(b,p,dt,true);return;}
  obs??=obstacles(p,cars);
  const stop=os.find(o=>!b.served.has(o.id)&&o.m>=b.m-.30);
  let q,next,oldV=b.v;
  if(b.phase==='lane'){
   // Bus-stop approaches/dwells retain their authored path.
   const room=r99CivilianTraffic.nearby(p).length&&b.m>92&&b.m<loopR26.length-135&&os.every(o=>abs(o.m-b.m)>36)?.45:0;
   const reactive=r99CivilianTraffic.intent(p,b,dt,room);
   let target=min(6.3,loopR26.routeSpeed({m:b.m}),reactive.speed),signalM=Infinity;
   cachedSignals??=[loopR26.project(2.15,249.6).m,loopR26.project(2.15,233.0).m];
   for(const r of loopR26.commercialRanges)if(b.m<r.lo)target=min(target,sqrt(5.25*5.25+3.2*max(0,r.lo-b.m-2)));
   // A's existing signal and zebra remain authoritative, including for
   // our bus returning from the recessed bay.
   if(abs(b.x)<8&&b.s>249.6&&b.s<282&&signalState.phase!==0){
    const gap=b.s-249.6;target=min(target,sqrt(3.2*gap),gap*.85);signalM=cachedSignals[0];
   }
   if(abs(b.x)<5&&b.s>233.0&&b.s<251&&crossingBusy()){
    const gap=b.s-233.0;target=min(target,sqrt(3.2*gap),gap*.85);signalM=min(signalM,cachedSignals[1]);
   }
   if(stop&&stop.m-b.m<27){target=min(target,sqrt(max(0,stop.m-b.m)*3.0),max(0,stop.m-b.m)*.96);b.signalSide=1;}
   for(const c of obs){
    const dx=c.x-b.x,ds=c.s-b.s,along=ds*cos(b.a)-dx*sin(b.a),lat=dx*cos(b.a)+ds*sin(b.a);
    if(along>0&&along<35&&abs(lat)<2.8)target=min(target,max(0,(along-4.1-(c.mesh?.halfL??2.45)-2)*.65)+(abs(angleDiff(c.a,b.a))<.8?max(0,c.v||0):0));
   }
   b.v=toward(b.v,target,dt*(target<b.v?4.5:1.65));
   next=min(loopR26.length,b.m+b.v*dt,stop?.m??Infinity,signalM);
   const arrived=stop&&stop.m-next<.025&&b.v<.20;
   const move=r99CivilianTraffic.pose(b,routePose(next),reactive,dt);
   q=move?.q;
   if(!move){b.v=0;syncExtraTrafficVisual(b,p,dt,true);return;}
   if(!roadFitsBus(q)){stats.roadViolations++;b.v=0;syncExtraTrafficVisual(b,p,dt,true);return;}
   if(!r74MotionClear(p,b,b,q)||motionConflict(b,q,obs)&&!(r72Separation(p,b,q)&&!motionConflict(b,q,obs.slice(1)))){b.v=0;syncExtraTrafficVisual(b,p,dt,true);return;}
   Object.assign(b,q,{m:next});r99CivilianTraffic.commit(b,reactive,move.pull);
   if(arrived){b.phase='dwell';b.stop=stop;b.dwell=0;b.v=0;b.doorOpen=0;b.signalSide=0;stats.stops++;stats.stations.push(stop.id);}
   if(b.m>=loopR26.length-.05){b.phase='bridge';b.signalSide=0;}
  }else if(b.phase==='dwell'){
   b.v=0;b.dwell+=dt;b.doorOpen=ease((b.dwell-.35)/.95)*(1-ease((b.dwell-10.3)/1));b.signalSide=0;
   // Count the actual threshold crossing exactly once per stop.
   if(b.dwell-dt<3.9&&b.dwell>=3.9)stats.alighted++;
   for(const k of [6.65,9.45])if(b.dwell-dt<k&&b.dwell>=k)stats.boarded++;
   if(b.dwell>=11.75){b.doorOpen=0;b.phase='merge';b.signalSide=2;}
  }else if(b.phase==='merge'){
   b.v=0;if(!mergeClear(obs,b.stop)){stats.mergeWait+=dt;}else{b.served.add(b.stop.id);b.phase='lane';b.serviceDepartTime=p.time;lastDeparture.set(b.stop.id,p.time);stats.departed++;b.v=.1;}
  }else if(b.phase==='bridge'){
   const plan=bridgeFlowPlan(p,b.s,b.mesh.halfL,b.v,5.7,'r31-bus');
   next=plan.step(dt,4.5,1.65);q={x:2.15,s:-next.axis,a:PI};
   if(r74MotionClear(p,b,b,q)&&(!motionConflict(b,q,obs)||r72Separation(p,b,q)&&!motionConflict(b,q,obs.slice(1)))){Object.assign(b,q);b.v=next.v;}else b.v=0;
   if(b.s<-24&&Math.hypot(p.x-b.x,p.s-b.s)>75){b.pending=true;b.mesh.root.visible=false;}
  }
  if(b.phase==='lane'&&b.stop&&b.m>b.stop.m+22){b.signalSide=0;b.stop=null;}
  for(const c of obs){
   const dx=c.x-b.x,ds=c.s-b.s;if(Math.hypot(dx,ds)>35)continue;
   const along=ds*cos(b.a)-dx*sin(b.a),lat=dx*cos(b.a)+ds*sin(b.a);
   stats.minClearance=min(stats.minClearance,max(abs(along)-4.1-(c.mesh?.halfL??2.45),abs(lat)-1.32-(c.mesh?.halfW??.98)));
  }
  syncExtraTrafficVisual(b,p,dt,b.v<oldV-.025||b.v<.07);
 }
 function update(p){
  for(const o of stops()){
   const near=Math.hypot(o.x-p.x,o.s-p.s)<112;
   let g=stopNodes.get(o.id);if(near&&startupR20.allowed&&!g)g=makeStop(o);if(g)g.visible=near;if(near)boardUpdate(o,p);
   let list=riders.get(o.id);if(!list&&near&&startupR20.allowed)list=makePeople(o);if(!list)continue;
   const refill=p.time-(lastDeparture.get(o.id)??-Infinity);
   const active=bus&&!bus.pending&&bus.stop?.id===o.id, t=active?bus.dwell+(bus.serviceDepartTime&&bus.served.has(o.id)?max(0,p.time-bus.serviceDepartTime):0):0, served=bus?.served?.has(o.id),doorReady=active&&bus.doorOpen>.05;
   for(let i=0;i<3;i++){
    const a=list[i];let l=-8.15-i*.14,m=o.m+1.8+i*.82,y=.17,show=near;
    if(i===0){
     show=near&&active&&t>=1.4&&t<14;
     const f=ease((t-1.4)/2.5);l=mix(-6.03,-8.25,f);m=o.m+min(7,max(0,t-3.9)*.84);y=mix(.45,.17,f);
    }else{
     const begin=4.1+(i-1)*2.8,finish=begin+2.55,f=doorReady?ease((t-begin)/(finish-begin)):t>=finish?1:0;
     show=near&&!served&&f<.999;l=mix(l,-6.04,f);m=mix(m,o.m,ease((t-begin)/1.5));y=mix(.17,.45,ease((f-.28)/.72));
     // After the previous passengers have boarded, refill the platform
     // over several seconds from its far end, only outside the bay.
     if(!active&&refill<31){show=near&&refill>=24;const r=ease((refill-24)/7);m=mix(o.m+9.2-i*.7,o.m+1.8+i*.82,r);l=-8.15-i*.14;}
     else if(!active&&served){show=near&&refill>=31;}
    }
    const prev=a.root.visible?{x:a.root.position.x,z:a.root.position.z}:null;
    a.root.visible=show;if(!show)continue;const q=pos(m,l),yy=gradeY(-q.x)+y,clear=r45Solid.safeWalker(q.x,yy,-q.s,q.x,-q.s,.32,prev);
    if(!clear){a.root.visible=false;continue;}a.root.position.set(clear.x,gradeY(-clear.x)+y,clear.z);
    a.root.rotation.y=q.a+(!active&&refill>=24&&refill<31?PI:i===0&&t>3.9?0:i===0?PI/2:-PI/2);
    const moving=active&&(i===0||t>=4.1+(i-1)*2.8)||!active&&i>0&&refill>=24&&refill<31;
    a.walk(p.time*5.2,moving?.76:0);
   }
  }
 }
 return {road,clearRange,stops,tick,update,current,stats,routePose,stationStatus,activePeople:()=>Array.from(riders.values()).flatMap(list=>list.filter(a=>a.root.visible).map(a=>a.root))};
})();
