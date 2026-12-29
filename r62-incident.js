'use strict';
// R62: fictional, non-graphic incident staging. Reuse the impacted
// pedestrian's visible rig/geometry; no blood, injury close-up or camera lock.
const r62Incident=(()=>{
 let shot=null,owner=null;
 function clear(){
  if(shot){scene.remove(shot.root);if(shot.source)shot.source.visible=shot.sourceVisible;}
  shot=null;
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
  source.visible=false;
 }
 function activeSource(root){return !!(shot&&owner===state&&shot.source===root);}
 function body(p){
  if(!shot||owner!==p||trip.flags.r52Crash?.phase==='resolved'||Math.hypot(p.x-shot.x,p.s-shot.s)>100||trip.time-shot.at>70)return null;
  const t=sat(Math.max(0,trip.time-shot.at)/.65),k=t*t*(3-2*t);
  return {x:shot.x+shot.dx*.75*k,s:shot.s+shot.ds*.75*k,r:.45,kind:'r62-casualty',a:shot.a};
 }
 function render(p){
  if(owner!==p){clear();owner=p;return;}
  if(!shot)return;
  const age=Math.max(0,trip.time-shot.at);
  if(Math.hypot(p.x-shot.x,p.s-shot.s)>100||age>70||trip.flags.r52Crash?.phase==='resolved'&&trip.time-(trip.flags.r35ReleasedAt??trip.time)>1.5){clear();return;}
  const k=sat(age/.65),smooth=k*k*(3-2*k);
  const x=shot.x+shot.dx*.75*smooth,s=shot.s+shot.ds*.75*smooth;
  shot.root.position.set(x,gradeY(-x)+garageDepth(-x,s)+.04+.10*smooth,-s);
  const fall=new T.Quaternion().setFromAxisAngle(new T.Vector3(-shot.ds,0,-shot.dx),1.46*smooth);
  const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),shot.a);shot.root.quaternion.copy(fall.multiply(yaw));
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
 return {impact,activeSource,body,render,camera,clear};
})();
