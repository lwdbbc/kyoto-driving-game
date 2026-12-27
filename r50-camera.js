'use strict';
// R50: Optional low racing follow view. Both views are fixed to the
// vehicle, not free-orbit. Original view remains the default and the only
// view for confined/parking maneuvers. No render target or scene asset.
const r50Camera=(()=>{
 const KEY='kyoto.camera.exterior.r50', modes=['classic','sport'];
 let mode='classic',weight=0,owner=null,reason='classic',safeAge=0;
 const low=Object.freeze({distance:6.65,height:1.96,look:4.6,y:1.02});
 const stats={mode,weight,reason,lowFrames:0,fallbackFrames:0,checks:0,extraPasses:0};
 try{const saved=localStorage.getItem(KEY);if(modes.includes(saved))mode=saved;}catch{}
 const select=document.getElementById('r50ExteriorCamera');
 const hint=document.getElementById('r50ExteriorHint');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const pos=V(),look=V(),centre=V();
 function set(v,persist=true){
  if(!modes.includes(v))return false;
  mode=v;stats.mode=v;
  if(select)select.value=v;
  if(hint)hint.textContent=v==='classic'?'原固定跟随；C 切换车内、车外。':'低机位固定跟随；路口、窄路与倒车自动恢复全景。';
  if(persist)try{localStorage.setItem(KEY,v);}catch{}
  return true;
 }
 function reset(){weight=0;owner=null;safeAge=0;stats.weight=0;reason='classic';stats.reason=reason;}
 function status(){return mode==='sport'?'运动车外':'车外全景';}
 function note(value){
  if(reason===value)return;reason=value;stats.reason=value;
  if(hint)hint.textContent=mode==='classic'?'原固定跟随；C 仍然切换车内、车外。':
     '低机位固定跟随；路口、窄路、停车及倒车自动回到全景，视野优先。';
 }
 function cameraFootprint(p,r,root){
  const ax=p.x+r*sin(p.a),as=p.s-r*cos(p.a);
  // The real road predicate also includes the parking entrances. Sample
  // the camera ray's ground projection, not just its final point.
  for(const f of [.50,.72,1]){
   const x=p.x+r*f*sin(p.a),s=p.s-r*f*cos(p.a);
   if(!roadPointClear(x,s))return {safe:false,why:'road-edge'};
  }
  const y=gradeY(-ax)+garageDepth(-ax,as);
  if(!Number.isFinite(y)||abs(y-root.y)>.95)return {safe:false,why:'slope'};
  // Real solid-object footprints. No raycast across the entire scene.
  const local=r45Solid.near(ax,as,y,1.7,true);
  if(local.some(o=>r45Solid.pointDepth(ax,as,o,.72)>0))return {safe:false,why:'fixture'};
  // A low camera cannot sit inside a following vehicle, including patrols.
  const cars=[!ai.gone?ai:null,...loopR26.trafficCars(),hillMeetR24.current(),
   r31Stops.current(),impoundScene.active?impoundScene:null,window.r40SupportPolicePose?.(),
   abs(p.x)<9?{x:2.15,s:passingS(p)}:null].filter(Boolean);
  if(cars.some(c=>Number.isFinite(c.x+c.s)&&Math.hypot(ax-c.x,as-c.s)<3.05))return {safe:false,why:'vehicle'};
  return {safe:true,ax,as,y};
 }
 function allowed(p,backing){
  if(mode!=='sport')return 'classic';
  if(backing||p.gear<=0||p.entry||p.leaving||p.parkAssist||p.parked||p.guided||p.finish||inLot(p)||bayAt(p)&&p.v<2)return 'parking';
  if(Math.hypot(p.x+700,p.s-270)<85||Math.hypot(p.x,p.s-232)<65)return 'junction';
  if(speedLimit(p)<=20||p.x>-130)return 'town';
  if(garageDepth(-p.x,p.s)<-.10)return 'garage';
  return 'sport';
 }
 function apply(p,cam,root,backing,dt){
  if(owner!==p){reset();owner=p;}
  const a=allowed(p,backing);
  if(mode==='classic'&&weight===0){note('classic');return;}
  let target=0,check=null;
  const delta=Math.max(.008,Math.min(.12,dt||.016));
  // Hard fallback immediately if camera clearance failed. Hysteresis on
  // safe return avoids flipping when a follower hovers near the boundary.
  if(a==='sport'){
   stats.checks++;check=cameraFootprint(p,low.distance,root);
   if(check.safe){safeAge+=delta;target=safeAge>=.18?1:0;}else{weight=0;safeAge=0;}
  }
  if(a!=='sport'){safeAge=0;weight=0;}
  const t=reduced.matches?1:1-Math.exp(-delta*5.4);
  weight=target+(weight-target)*(1-t);
  if(weight<.002)weight=0;
  if(weight>.998)weight=1;
  stats.mode=mode;stats.weight=weight;
  if(a==='sport'&&check&&!check.safe){note(check.why);stats.fallbackFrames++;return;}
  if(a!=='sport'){note(a);if(mode==='sport')stats.fallbackFrames++;}
  else {note('sport');stats.lowFrames++;}
  if(!weight)return;
  // Blend only camera pose, never car position, heading or physics.
  // Both tested endpoint positions are behind the same vehicle axis.
  if(!check?.safe){weight=0;stats.weight=0;return;}
  pos.set(low.distance*sin(p.a), Math.max(low.height,check.y-root.y+1.88),low.distance*cos(p.a)).add(root);
  look.set(-low.look*sin(p.a),low.y,-low.look*cos(p.a)).add(root);
  // Original look target preserved exactly in classic mode.
  centre.set(-2.4*sin(p.a),1.08,-2.4*cos(p.a)).add(root);
  cam.position.lerp(pos,weight);centre.lerp(look,weight);cam.lookAt(centre);
 }
 if(select){set(mode,false);select.addEventListener('change',()=>set(select.value));}
 return {apply,set,reset,status,get mode(){return mode;},stats};
})();
