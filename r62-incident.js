'use strict';
// R62: fictional, non-graphic incident staging. Reuse the impacted
// pedestrian's visible rig/geometry; no blood, injury close-up or camera lock.
const r62Incident=(()=>{
 let shot=null,owner=null,driver=null,driverCase=null,driverSpot=null;
 function clear(){
  if(shot){scene.remove(shot.root);if(shot.accessory)scene.remove(shot.accessory);if(shot.source)shot.source.visible=shot.sourceVisible;}
  shot=null;hideDriver();
 }
 function impact(p,hit){
  if(!hit?.root||hit.kind!=='pedestrian'||trip.mode==='demo'||trip.ended)return;
  if(owner!==p){clear();owner=p;}
  if(shot)return;
  const source=hit.root,root=source.clone(true);
  const a=source.rotation.y;root.rotation.set(0,a,0,'YXZ');
  root.position.set(hit.x,gradeY(-hit.x)+garageDepth(-hit.x,hit.s)+.03,-hit.s);
  root.visible=true;scene.add(root);
  // Animate a short stumble and collapse at the observed contact point.
  // The source's normal walking controller remains intact for other runs.
  const dx=hit.x-p.x,ds=hit.s-p.s,d=Math.hypot(dx,ds)||1;
  shot={root,source,sourceVisible:source.visible,x:hit.x,s:hit.s,dx:dx/d,ds:ds/d,a,at:trip.time};
  // The umbrella of a kimono pedestrian is a separate existing geometry.
  // Let it reach the road independently rather than remain rigidly attached.
  let umbrella=null;root.traverse(n=>{if(!umbrella&&n.isGroup&&Math.abs(n.position.x-.22)<.002&&Math.abs(n.position.y-.24)<.002&&Math.abs(n.position.z+.1)<.002)umbrella=n;});
  if(umbrella){
   root.updateWorldMatrix(true,true);scene.attach(umbrella);
   shot.accessory=umbrella;shot.accessoryOrigin=umbrella.position.clone();shot.accessoryRotation=umbrella.quaternion.clone();
  }
  source.visible=false;
 }
 function activeSource(root){return !!(shot&&owner===state&&shot.source===root);}
 function body(p){
  if(!shot||owner!==p||trip.flags.r52Crash?.phase==='resolved'||Math.hypot(p.x-shot.x,p.s-shot.s)>100||trip.time-shot.at>70)return null;
  const t=sat(Math.max(0,trip.time-shot.at)/.82),k=t*t*(3-2*t);
  return {x:shot.x+shot.dx*.75*k,s:shot.s+shot.ds*.75*k,r:.45,kind:'r62-casualty',a:shot.a};
 }
 function render(p){
  if(owner!==p){clear();owner=p;return;}
  if(!shot)return;
  const age=Math.max(0,trip.time-shot.at);
  if(Math.hypot(p.x-shot.x,p.s-shot.s)>100||age>70||trip.flags.r52Crash?.phase==='resolved'&&trip.time-(trip.flags.r35ReleasedAt??trip.time)>1.5){scene.remove(shot.root);if(shot.accessory)scene.remove(shot.accessory);if(shot.source)shot.source.visible=shot.sourceVisible;shot=null;return;}
  const k=sat(age/.82),smooth=k*k*(3-2*k);
  const x=shot.x+shot.dx*.75*smooth,s=shot.s+shot.ds*.75*smooth;
  shot.root.position.set(x,gradeY(-x)+garageDepth(-x,s)+.04+.10*smooth+.16*sin(PI*smooth),-s);
  const fall=new T.Quaternion().setFromAxisAngle(new T.Vector3(-shot.ds,0,-shot.dx),1.46*smooth);
  const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),shot.a);shot.root.quaternion.copy(fall.multiply(yaw));
  if(shot.accessory){
   const u=ease(sat(age/1.05)),o=shot.accessoryOrigin,ax=o.x+shot.dx*.85*u,as=-o.z+shot.ds*.85*u;
   const base=gradeY(-ax)+garageDepth(-ax,as);
   shot.accessory.position.set(ax,mix(o.y,base+.16,u)+.12*sin(PI*u),-as);
   const roll=new T.Quaternion().setFromAxisAngle(new T.Vector3(-shot.ds,0,-shot.dx),1.56*u);
   shot.accessory.quaternion.copy(roll.multiply(shot.accessoryRotation));
  }
  shot.root.visible=true;shot.source.visible=false;
 }
 // Short, unobstructed exterior incident view only while stationary.
 function camera(p,cam,root){
  if(!shot||owner!==p||Math.abs(p.v)>.35||p.gear<0||trip.time-shot.at>2.1||trip.time-shot.at<.12)return;
  const side=Math.sign(shot.dx*cos(p.a)+shot.ds*sin(p.a))||1;
  const q={x:p.x+5.4*sin(p.a)+side*3.0*cos(p.a),s:p.s-5.4*cos(p.a)+side*3.0*sin(p.a)};
  const y=gradeY(-q.x)+garageDepth(-q.x,q.s);
  if(!roadPointClear(q.x,q.s)||r45Solid.near(q.x,q.s,y,1.6,true).some(o=>r45Solid.pointDepth(q.x,q.s,o,.7)>0))return;
  const age=trip.time-shot.at,w=ease(sat(age/.25))*ease(sat((2.1-age)/.45));
  cam.position.lerp(V(q.x,y+4.8,-q.s),w);
  const look=V((p.x+shot.x)*.5,root.y+.5,-(p.s+shot.s)*.5);
  cam.lookAt(look);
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
  for(const sign of [side,-side])for(const l of [1.62,1.85,2.12])for(const f of [-.85,.35,1.25,-1.55]){
   const x=p.x+sign*l*cos(p.a)-f*sin(p.a),s=p.s+sign*l*sin(p.a)+f*cos(p.a);
   const y=gradeY(-x)+garageDepth(-x,s),d=Math.hypot(x-officer.x,s-officer.s);
   if(d<.69||d>2.7||!r45Solid.walkerClear(x,y,-s,.32))continue;
   // Person-sized clearance against actual traffic and patrol bodies.
   if(cars.some(o=>{const dx=x-o.x,ds=s-o.s,a=o.a??0;return abs(ds*cos(a)-dx*sin(a))<2.73&&abs(dx*cos(a)+ds*sin(a))<1.25;}))continue;
   if(!roadPointClear(x,s)&&![.45,.85].some(r=>[0,PI/2,PI,3*PI/2].some(a=>roadPointClear(x+r*cos(a),s+r*sin(a)))))continue;
   candidates.push({x,s,y,side:sign,score:abs(d-1.05)+abs(f-.35)*.28+(sign!==side?.45:0)});
  }
  return candidates.sort((a,b)=>a.score-b.score)[0]||null;
 }
 function updateArrest(p){
  const c=trip.flags.r35Case;
  if(!c?.r62Pedestrian||!c.severe||!c.r62ArrestGesture||!c.r59Proof||!Number.isFinite(c.r61ArrivedAt)||
     !['review','detained'].includes(c.stage)||Math.abs(p.v)>.15||!impoundOfficer.root.visible||
     Math.hypot(p.x-c.r59Proof.x,p.s-c.r59Proof.s)>.12){hideDriver();return false;}
  if(driverCase!==c){hideDriver();driverSpot=findSpot(p);driverCase=c;}
  if(!driverSpot)return false;
  const d=makeDriver(),q=driverSpot,t=ease(sat((c.review-2)/.55));
  d.root.visible=true;d.root.position.set(q.x,q.y+.02,-q.s);
  d.root.rotation.set(0,Math.atan2(q.x-impoundScene.offX,impoundScene.offS-q.s),0);
  d.pelvis.position.y=.924;d.pelvis.position.x=0;d.pelvis.rotation.set(0,0,0);d.upper.rotation.set(-.045,0,0);d.head.rotation.set(.10,0,0);
  for(const l of d.limbs){
   l.hip.rotation.set(.02,0,0);l.knee.rotation.set(-.03,0,0);l.foot.rotation.set(0,0,0);
   l.shoulder.rotation.set(.10+1.06*t,0,l.d*(.12+.72*t));
   l.elbow.rotation.set(.20+.60*t,0,0);
  }
  return true;
 }
 function driverOutside(){return !!driver?.root.visible;}
 function arrestCamera(p,cam,root){
  if(!driverOutside()||!driverSpot)return;
  const q=driverSpot,c=driverCase,side=q.side||1;
  const candidates=[{back:6.1,lat:side*4.6,h:5.0},{back:5.5,lat:side*3.0,h:6.1},{back:5.3,lat:-side*2.6,h:6.1}];
  for(const k of candidates){
   const x=p.x+k.back*sin(p.a)+k.lat*cos(p.a),s=p.s-k.back*cos(p.a)+k.lat*sin(p.a),y=gradeY(-x)+garageDepth(-x,s);
   if(r45Solid.near(x,s,y,1.2,true).some(o=>r45Solid.pointDepth(x,s,o,.6)>0))continue;
   const w=ease(sat((c.review-2)/.32));cam.position.lerp(V(x,y+k.h,-s),w);
   cam.lookAt(V((p.x+q.x+impoundScene.offX)/3,root.y+.85,-(p.s+q.s+impoundScene.offS)/3));return;
  }
 }
 return {impact,activeSource,body,render,camera,clear,updateArrest,driverOutside,arrestCamera};
})();
