'use strict';
// R62: fictional, non-graphic incident staging. Reuse the impacted
// pedestrian's visible rig/geometry; no blood, injury close-up or camera lock.
const r62Incident=(()=>{
 let shot=null,older=[],owner=null,driver=null,driverCase=null,driverSpot=null;
 const aim=new T.Quaternion(),beforeAim=new T.Quaternion(),camLook=new T.Vector3();
 const stats={independentSkins:0,blockedFall:0,blockedCamera:0,clearedAccidents:0};
 function releaseShot(q=shot){
  if(!q)return;const old=shot;shot=q;
  scene.remove(shot.root);if(shot.accessory)scene.remove(shot.accessory);
  if(shot.contactShadow)scene.remove(shot.contactShadow);
  // Own only the cloned skeleton, not the shared clothes/materials.
  shot.root.traverse(n=>{if(n.isSkinnedMesh)n.skeleton?.dispose?.();});
  if(shot.source)shot.source.visible=shot.sourceVisible;
  shot=old===q?null:old;older=older.filter(x=>x!==q);
 }
 function copyRig(source){
  let skinned=false;source.traverse(n=>{if(n.isSkinnedMesh)skinned=true;});
  const root=skinned?T.cloneSkinned(source):source.clone(true);
  if(skinned)stats.independentSkins++;
  // A shadow attached to a falling body would rotate vertically like
  // a black board. Keep the contact shadow on the actual ground instead.
  root.traverse(n=>{if(n.isMesh&&n.material===shade)n.visible=false;});
  return root;
 }
 function ground(x,s){return gradeY(-x)+garageDepth(-x,s)+loopR26.deckOffset(x,s);}
 function clearCamera(x,s,y,tx,ts){
  const ys=ground(x,s);if(y<ys+.8)return false;
  // The look ray as well as the camera must clear shop walls. Static
  // footprint checks are small, only during two stationary story shots.
  for(let i=0;i<=5;i++){
   const f=i/5,xx=mix(x,tx,f),ss=mix(s,ts,f),gy=ground(xx,ss);
   if(r45Solid.near(xx,ss,gy,1,true).some(o=>r45Solid.pointDepth(xx,ss,o,.30)>0))return false;
  }
  return true;
 }
 function blendCamera(cam,pos,look,w){
  if(w<=0)return;
  beforeAim.copy(cam.quaternion);cam.position.lerp(pos,w);
  camLook.copy(look);cam.lookAt(camLook);aim.copy(cam.quaternion);
  cam.quaternion.copy(beforeAim).slerp(aim,w);
 }
 function clear(){
  for(const q of [...older,shot])releaseShot(q);older=[];hideDriver();
 }
 function impact(p,hit){
  if(!hit?.root||hit.kind!=='pedestrian'||trip.mode==='demo'||trip.ended)return;
  if(owner!==p){clear();owner=p;}
  if(shot){older.push(shot);shot=null;}
  if(older.length>=4)releaseShot(older[0]);
  const source=hit.root,root=copyRig(source);
  // An actual incident always gets a visible exterior scene, even from
  // the cabin. No input changes; the camera button remains available.
  external=true;
  const a=source.rotation.y;root.rotation.set(0,a,0,'YXZ');
  root.position.set(hit.x,ground(hit.x,hit.s)+.03,-hit.s);
  root.visible=true;scene.add(root);
  // Animate a short stumble and collapse at the observed contact point.
  // The source's normal walking controller remains intact for other runs.
  const dx=hit.x-p.x,ds=hit.s-p.s,d=Math.hypot(dx,ds)||1;
  shot={root,source,sourceVisible:source.visible,x:hit.x,s:hit.s,dx:dx/d,ds:ds/d,a,at:trip.time,travel:.75};
  // Stop the visual fall before registered solid scenery. Choose the
  // original direction when clear, otherwise shorten the displacement.
  const base=ground(hit.x,hit.s),near=r45Solid.near(hit.x,hit.s,base,3,true);
  const valid=(u,v,len)=>[.25,.65,1.12,1.68].every(k=>near.every(o=>r45Solid.pointDepth(hit.x+u*(len+k),hit.s+v*(len+k),o,.24)<=0));
  if(!valid(shot.dx,shot.ds,.75)){
   for(const len of [.42,.18,0])if(valid(shot.dx,shot.ds,len)){shot.travel=len;break;}
   if(!valid(shot.dx,shot.ds,shot.travel)){
    for(const sign of [1,-1]){const u=-shot.ds*sign,v=shot.dx*sign;if(valid(u,v,.18)){shot.dx=u;shot.ds=v;shot.travel=.18;break;}}
   }
   stats.blockedFall++;
  }
  const sh=group();shot.contactShadow=sh;shadow(sh,0,0,1.05,1.95,.012);
  sh.position.set(hit.x,base,-hit.s);
  // The umbrella of a kimono pedestrian is a separate existing geometry.
  // Let it reach the road independently rather than remain rigidly attached.
  let umbrella=null;root.traverse(n=>{if(!umbrella&&n.isGroup&&Math.abs(n.position.x-.22)<.002&&Math.abs(n.position.y-.24)<.002&&Math.abs(n.position.z+.1)<.002)umbrella=n;});
  if(umbrella){
   root.updateWorldMatrix(true,true);scene.attach(umbrella);
   shot.accessory=umbrella;shot.accessoryOrigin=umbrella.position.clone();shot.accessoryRotation=umbrella.quaternion.clone();
  }
  source.visible=false;
 }
 function activeSource(root){return owner===state&&[...older,shot].some(q=>q?.source===root);}
 function bodyOne(p,shot){
  if(!shot||owner!==p||shot.recovery&&trip.time>=shot.recovery.at+shot.recovery.duration||trip.flags.r52Crash?.phase==='resolved'||Math.hypot(p.x-shot.x,p.s-shot.s)>100||trip.time-shot.at>70)return null;
  const t=sat(Math.max(0,trip.time-shot.at)/.82),k=t*t*(3-2*t);
  return {x:shot.x+shot.dx*shot.travel*k,s:shot.s+shot.ds*shot.travel*k,r:.45,kind:'r62-casualty',a:shot.a};
 }
 function bodies(p){return [...older,shot].map(q=>bodyOne(p,q)).filter(Boolean);}
 function body(p){return bodyOne(p,shot);}
 // R85: casualty scene cleanup belongs to the game incident lifecycle.
 // Preserve the impact and fall first. Once a responder is handling a
 // stationary incident, clear the temporary obstacle, never a car/wall.
 function recover(p){
  if(owner!==p)return false;
  let started=false;
  for(const q of [...older,shot]){
   if(!q||q.recovery||trip.time-q.at<1.1||Math.hypot(q.x-p.x,q.s-p.s)>9)continue;
   const b=bodyOne(p,q);if(!b)continue;
   const cars=[p,...r54CollisionCars(p)].filter(o=>Math.hypot(o.x-b.x,o.s-b.s)<14);
   const clear=(x,s)=>r45Solid.walkerClear(x,ground(x,s),-s,.34)&&cars.every(o=>{
    const dx=x-o.x,ds=s-o.s,a=o.a??0;
    return abs(ds*cos(a)-dx*sin(a))>(o.mesh?.halfL??2.45)+.38||
           abs(dx*cos(a)+ds*sin(a))>(o.mesh?.halfW??.96)+.38;
   });
   let best=null;
   for(const r of [3,4.5,6,8])for(let i=0;i<16;i++){
    const a=i*PI/8,x=b.x+r*cos(a),s=b.s+r*sin(a);
    if(!clear(x,s)||roadPointClear(x,s))continue;
    // Only use a genuinely clear pedestrian repositioning path.
    if(![.25,.5,.75,1].every(t=>clear(mix(b.x,x,t),mix(b.s,s,t))))continue;
    best={x,s};break;
   }
   // No safe sidewalk visible: retire the temporary incident actor
   // during the response, without restoring the moving source in traffic.
   q.recovery={at:trip.time,duration:1.25,from:{x:b.x,s:b.s},to:best};
   stats.clearedAccidents++;started=true;
  }
  return started;
 }
 function render(p){
  if(owner!==p){clear();owner=p;return;}
  for(const q of [...older,shot])if(q)renderOne(p,q);
 }
 function renderOne(p,shot){
  const age=Math.max(0,trip.time-shot.at);
  if(Math.hypot(p.x-shot.x,p.s-shot.s)>100||age>70||trip.flags.r52Crash?.phase==='resolved'&&trip.time-(trip.flags.r35ReleasedAt??trip.time)>1.5){releaseShot(shot);return;}
  if(shot.recovery){
   const r=shot.recovery,t=ease(sat((trip.time-r.at)/r.duration));
   if(!r.to){
    // Remove staged casualty only as the game response clears the scene.
    if(t>=1){shot.root.visible=false;shot.contactShadow.visible=false;if(shot.accessory)shot.accessory.visible=false;shot.source.visible=false;return;}
   }else{
    const x=mix(r.from.x,r.to.x,t),s=mix(r.from.s,r.to.s,t);
    shot.root.position.set(x,ground(x,s)+.06+.14*sin(PI*t),-s);
    shot.root.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(r.from.x-r.to.x,r.to.s-r.from.s));
    const sh=shot.contactShadow;sh.position.set(x,ground(x,s)+.012,-s);sh.scale.set(1,.9,.55);
    if(shot.accessory)shot.accessory.visible=false;
    shot.root.visible=true;shot.source.visible=false;return;
   }
  }
  const k=sat(age/.82),smooth=k*k*(3-2*k);
  const x=shot.x+shot.dx*shot.travel*smooth,s=shot.s+shot.ds*shot.travel*smooth;
  shot.root.position.set(x,ground(x,s)+.04+.10*smooth+.16*sin(PI*smooth),-s);
  const sh=shot.contactShadow;sh.position.set(x+shot.dx*.63*smooth,ground(x,s)+.012,-s-shot.ds*.63*smooth);
  sh.rotation.set(0,Math.atan2(shot.dx,shot.ds),0);
  sh.scale.set(1,.9,.43+.57*smooth);
  const fall=new T.Quaternion().setFromAxisAngle(new T.Vector3(-shot.ds,0,-shot.dx),1.46*smooth);
  const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),shot.a);shot.root.quaternion.copy(fall.multiply(yaw));
  if(shot.accessory){
   const u=ease(sat(age/1.05)),o=shot.accessoryOrigin,ax=o.x+shot.dx*.85*u,as=-o.z+shot.ds*.85*u;
   const base=ground(ax,as);
   shot.accessory.position.set(ax,mix(o.y,base+.16,u)+.12*sin(PI*u),-as);
   const roll=new T.Quaternion().setFromAxisAngle(new T.Vector3(-shot.ds,0,-shot.dx),1.56*u);
   shot.accessory.quaternion.copy(roll.multiply(shot.accessoryRotation));
  }
  shot.root.visible=true;shot.source.visible=false;
 }
 // Short, unobstructed exterior incident view only while stationary.
 function camera(p,cam,root){
  if(!shot||owner!==p||Math.abs(p.v)>.65||trip.time-shot.at>2.5||trip.time-shot.at<.03)return;
  const side=Math.sign(shot.dx*cos(p.a)+shot.ds*sin(p.a))||1;
  const age=trip.time-shot.at,w=ease(sat(age/.16))*ease(sat((2.5-age)/.45));
  for(const c of [{back:1.2,lat:side*5.0,h:5.6},{back:1.6,lat:-side*4.4,h:6.0},{back:1.8,lat:0,h:8.0},{back:3.8,lat:side*3,h:6.3}]){
   const q={x:p.x+c.back*sin(p.a)+c.lat*cos(p.a),s:p.s-c.back*cos(p.a)+c.lat*sin(p.a)},y=ground(q.x,q.s);
   if(!clearCamera(q.x,q.s,y+c.h,shot.x,shot.s)){stats.blockedCamera++;continue;}
   const look=V(mix(p.x,shot.x,.64),root.y+.50,-mix(p.s,shot.s,.64));
   blendCamera(cam,V(q.x,y+c.h,-q.s),look,w);return;
  }
 }
 // R62B: after a proven physical capture and the officer's arrival, a
 // non-violent exterior story shot shows the driver complying with the
 // officer's signal. Shared rig/materials; no physics, input or timer changes.
 function hideDriver(){
  if(driver)driver.root.visible=false;
  driverCase=null;driverSpot=null;
 }
 function makeDriver(){
  if(driver)return driver;
  const source=walkers[1].person,original=[],copy=[];
  source.root.traverse(n=>original.push(n));
  const root=source.root.clone(true);root.traverse(n=>copy.push(n));
  const ref=n=>copy[original.indexOf(n)];
  driver={root,pelvis:ref(source.pelvis),upper:ref(source.upper),head:ref(source.head),limbs:source.limbs.map(l=>({d:l.d,hip:ref(l.hip),knee:ref(l.knee),foot:ref(l.foot),shoulder:ref(l.shoulder),elbow:ref(l.elbow)}))};
  root.visible=false;scene.add(root);return driver;
 }
 function findSpot(p){
  const officer={x:impoundScene.offX,s:impoundScene.offS};
  const side=Math.sign((officer.x-p.x)*cos(p.a)+(officer.s-p.s)*sin(p.a))||1;
  const cars=r54CollisionCars(p);
  const candidates=[];
  const nearRoad=(x,s)=>roadPointClear(x,s)||[.45,.85,1.28].some(r=>
   Array.from({length:8},(_,i)=>i*PI/4).some(a=>roadPointClear(x+r*cos(a),s+r*sin(a))));
  for(const sign of [side,-side])for(const l of [1.45,1.62,1.85,2.12])for(const f of [-.85,.35,1.25,-1.55,0]){
   const x=p.x+sign*l*cos(p.a)-f*sin(p.a),s=p.s+sign*l*sin(p.a)+f*cos(p.a);
   const y=ground(x,s),d=Math.hypot(x-officer.x,s-officer.s);
   if(d<.69||d>4.2||!r45Solid.walkerClear(x,y,-s,.32))continue;
   // Person-sized clearance against actual traffic and patrol bodies.
   if(cars.some(o=>{const dx=x-o.x,ds=s-o.s,a=o.a??0;return abs(ds*cos(a)-dx*sin(a))<2.73&&abs(dx*cos(a)+ds*sin(a))<1.25;}))continue;
   if(!nearRoad(x,s))continue;
   // Check the door-to-standing segment against roadside solids as well.
   if([.4,.65,.85].some(t=>{
    const ax=mix(p.x+sign*.88*cos(p.a)-.42*sin(p.a),x,t);
    const as=mix(p.s+sign*.88*sin(p.a)+.42*cos(p.a),s,t);
    return !r45Solid.walkerClear(ax,ground(ax,as),-as,.24);
   }))continue;
   candidates.push({x,s,y,side:sign,score:abs(d-1.05)+abs(f-.35)*.28+(sign!==side?.45:0)});
  }
  return candidates.sort((a,b)=>a.score-b.score)[0]||null;
 }
 function updateArrest(p){
  const c=trip.flags.r35Case;
  if(!c?.r65Chasing||!c.severe||!c.r62ArrestGesture||!c.r59Proof||!Number.isFinite(c.r61ArrivedAt)||
     !['review','detained'].includes(c.stage)||Math.abs(p.v)>.15||!impoundOfficer.root.visible||
     Math.hypot(p.x-c.r59Proof.x,p.s-c.r59Proof.s)>.12){hideDriver();return false;}
  if(driverCase!==c){hideDriver();driverCase=c;}
  if(!driverSpot&&trip.time>=(c.r83NextSpot||0)){
   c.r83NextSpot=trip.time+.35;driverSpot=findSpot(p);
  }
  if(!driverSpot)return false;
  const d=makeDriver(),q=driverSpot;
  c.r83ExitStart??=c.review;
  const elapsed=max(0,c.review-c.r83ExitStart);
  const exit=ease(sat(elapsed/.72)),t=ease(sat((elapsed-.65)/.65));
  const dx=q.x-p.x,ds=q.s-p.s,side=q.side||1;
  const fromX=p.x+side*.88*cos(p.a)-.42*sin(p.a);
  const fromS=p.s+side*.88*sin(p.a)+.42*cos(p.a);
  const x=mix(fromX,q.x,exit),s=mix(fromS,q.s,exit);
  d.root.visible=true;
  d.root.position.set(x,ground(x,s)+.02+.20*(1-exit),-s);
  const facing=Math.atan2(q.x-impoundScene.offX,impoundScene.offS-q.s);
  const outward=Math.atan2(-dx,ds);
  d.root.rotation.set(0,outward+angleDiff(facing,outward)*exit,0);
  d.pelvis.position.y=.924-.28*(1-exit);d.pelvis.position.x=0;d.pelvis.rotation.set(0,0,0);d.upper.rotation.set(-.045-.16*(1-t),0,0);d.head.rotation.set(.10,0,0);
  for(const l of d.limbs){
   l.hip.rotation.set(.02+.34*(1-exit)+l.d*.19*sin(exit*PI),0,0);l.knee.rotation.set(-.03-.5*(1-exit),0,0);l.foot.rotation.set(0,0,0);
   l.shoulder.rotation.set(.10+1.06*t,0,l.d*(.12+.72*t));
   l.elbow.rotation.set(.20+.60*t,0,0);
  }
  return elapsed>=1.30;
 }
 function driverOutside(){return !!driver?.root.visible;}
 function arrestCamera(p,cam,root){
  if(!driverOutside()||!driverSpot)return;
  const q=driverSpot,c=driverCase,side=q.side||1;
  const candidates=[{back:6.1,lat:side*4.6,h:5.0},{back:5.5,lat:side*3.0,h:6.1},{back:5.3,lat:-side*2.6,h:6.1}];
  for(const k of candidates){
   const x=p.x+k.back*sin(p.a)+k.lat*cos(p.a),s=p.s-k.back*cos(p.a)+k.lat*sin(p.a),y=ground(x,s);
   if(!clearCamera(x,s,y+k.h,q.x,q.s)){stats.blockedCamera++;continue;}
   const w=ease(sat((c.review-2)/.32));
   blendCamera(cam,V(x,y+k.h,-s),V((p.x+q.x+impoundScene.offX)/3,root.y+.85,-(p.s+q.s+impoundScene.offS)/3),w);return;
  }
 }
 return {impact,activeSource,body,bodies,recover,render,camera,clear,updateArrest,driverOutside,arrestCamera,stats};
})();
