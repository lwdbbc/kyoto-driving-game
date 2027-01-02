'use strict';
// Optional fictional side rooms at the two existing parking areas. There is
// no extra attraction, route, world-speed clamp or teleport. The street car
// stays parked at its real bay. A non-modal room lets the game clock run.
const r106Hideout=(()=>{
 const CONFIG=Object.freeze({confirm:4,search:28,cooldown:90,maxUses:2,maxStay:45,sample:.25});
 const names={mall:'商场 B1 · 休息区',gas:'给油所 · 休息区'};
 addSection('<button type="button" id="r106HideEntrance" hidden>进入休息区</button>'+
 '<section id="r106HideoutPanel" hidden aria-label="休息区"><div class="r106-cap" id="r106RoomTitle"></div><div class="r106-room-scene" aria-hidden="true"><i></i><b></b><span id="r106RoomFigure">🚘</span></div><strong id="r106RoomStatus" role="status"></strong><small id="r106RoomDetail"></small><div class="r106-room-actions"><button type="button" id="r106RoomFuel">加油</button><button type="button" id="r106RoomWalk">下车参观</button><button type="button" id="r106RoomExit">离开休息区</button></div></section>');
 const title=el('r106RoomTitle'),panel=el('r106HideoutPanel'),button=el('r106HideEntrance'),status=el('r106RoomStatus'),detail=el('r106RoomDetail');
 let owner=null,inside=null,tracking=null,priorSample=-Infinity,avatar=null;
 const data=()=>trip.flags.r106Hideouts||(trip.flags.r106Hideouts={});
 function resetOwner(){
   if(owner!==trip){owner=trip;inside=null;tracking=null;priorSample=-Infinity;panel.hidden=true;button.hidden=true;if(avatar)avatar.root.visible=false;}
 }
 function lot(p){const b=bayAt(p);return b&&names[b.id]?b:null;}
 function active(){resetOwner();return inside;}
 function refuelHere(p){const q=active();return q&&lot(p)?.id===q.id&&(q.id==='gas'||q.flight&&q.phase!=='confirm')?q.id:null;}
 function record(q,event,c,extra={}){
  if(!q)return;
  r35Enforcement.audit('r106-'+event,state,{site:q.id,phase:q.phase,...extra});
 }
 function access(p){
   const b=lot(p);
   if(!b||inside||!p.go||trip.ended||paused||showingTour||r104PendingStop()||abs(p.v)>.15||p.leaving)return null;
   const c=trip.flags.r35Case;
   // Ordinary visitors retain all the existing parking and photo buttons.
   if(c&&!c.done&&!c.r65Chasing)return null;
   if(!r35Enforcement.activeFlight())return b;
   const d=data()[b.id];
   return d&&(d.uses>=CONFIG.maxUses||trip.time<d.cooldownUntil)?null:b;
 }
 function portal(b,p){
   const dir=parkR31.headingDir(p,b),path=parkR31.calculate(b,dir,false);
   const q=parkR31.point(b,-path.far,dir,false);
   return {x:q[0],s:q[1],a:b.angle+(dir<0?PI:0),v:0};
 }
 // Evidence is sampled from the same rendered fictional patrol units.
 // The last actual observed location is retained, never inferred from the
 // active player's hidden coordinates.
 function observe(p,c,visible){
   resetOwner();
   if(!c?.r65Chasing||c.done||inside)return;
   const b=inLot(p),id=b&&names[b.id]?b.id:null;
   if(!tracking||tracking.case!==c)tracking={case:c,site:null,witness:false,lastSeen:null};
   if(id!==tracking.site){tracking.site=id;tracking.witness=!!(id&&tracking.lastSeen&&trip.time-tracking.lastSeen.at<1.1&&Math.hypot(p.x-tracking.lastSeen.x,p.s-tracking.lastSeen.s)<6);}
   if(trip.time-priorSample<CONFIG.sample)return;
   priorSample=trip.time;
   if(visible(p)){
     tracking.lastSeen={x:p.x,s:p.s,a:p.a,v:0,at:trip.time};
     if(id)tracking.witness=true;
   }
 }
 function enter(){
   resetOwner();
   const b=access(state);if(!b)return;
   const c=trip.flags.r35Case,flight=r35Enforcement.activeFlight(),seen=flight&&(
     (tracking?.case===c&&tracking.site===b.id&&tracking.witness)||r35Enforcement.hideoutVisible(state));
   // Do not award shelter simply because the driver parks during an
   // ongoing visible pursuit. A watched entry becomes an exposed room;
   // no confirmed loss yet and no sight evidence means no entry.
   if(flight&&!seen&&!['search','patrol'].includes(c.stage))return flash('休息区暂不可用',2);
   if(flight&&c.stage==='review')return flash('请先接受检查',2);
   const mark=flight?data()[b.id]||(data()[b.id]={uses:0,cooldownUntil:0}):null;
   if(mark){mark.uses++;mark.cooldownUntil=trip.time+CONFIG.cooldown;}
   const door=portal(b,state),last=tracking&&tracking.case===c&&tracking.lastSeen||c?.r65Origin||door;
   inside={id:b.id,flight,phase:flight?(seen?'watched':'confirm'):'visit',entryAt:trip.time,phaseAt:trip.time,
     door,lastSeen:{x:last.x,s:last.s,a:last.a??door.a,v:0},priorStage:c?.stage,priorExternal:external,walk:false,alertLowered:false,seenAt:seen?trip.time:null,nextSample:trip.time};
   r31Autopilot.takeover();clearParkingGuide(state);r104CancelRefuel();clearPhone();releaseDriveKeys();keys={};
   Object.assign(state,{gear:0,hand:true,engine:false,gas:0,brake:0,v:0});external=true;
   if(flight)r35Enforcement.hideoutBegin(state,c,inside);
   record(inside,'entry',c,{witnessed:!!seen});
   saveTrip();sync(state);
 }
 function leave(reason='exit',startCar=true){
   const q=active();if(!q)return false;
   const c=trip.flags.r35Case;
   r104CancelRefuel();inside=null;panel.hidden=true;if(avatar)avatar.root.visible=false;
   external=q.priorExternal;
   if(q.flight){
     const d=data()[q.id];if(d)d.cooldownUntil=trip.time+CONFIG.cooldown;
     r35Enforcement.hideoutEnd(state,c,q,reason);
   }
   record(q,'leave',c,{reason});
   if(startCar&&q.flight&&!r104PendingStop()&&trip.fuel>0){
     Object.assign(state,{gear:1,hand:false,engine:true,gas:0,brake:0});
   }
   if(trip.flags.r104Fuel)trip.flags.r104Fuel.at=-Infinity;
   saveTrip();sync(state);return true;
 }
 function preStep(p){
   const q=active();if(!q)return;
   const c=trip.flags.r35Case;
   if(trip.ended||r104PendingStop()||!lot(p)||lot(p).id!==q.id||q.flight&&(!c||c.done||c.stage==='review')){
     leave('interrupt',false);return;
   }
   if(q.flight&&trip.time-q.entryAt>=CONFIG.maxStay){leave('timeout',true);flash('休息时间结束 · 返回车内',2);}
 }
 function policeTick(p,c,dt,visible){
   const q=active();if(!q?.flight)return null;
   if((q.phase!=='watched'||q.walk)&&trip.time>=q.nextSample){
     q.nextSample=trip.time+CONFIG.sample;
     // Walking out into the authored entrance always exposes the avatar
     // to the same arcade visibility check. Inside a confirmed room the
     // car itself is not a visible street target.
     const seen=q.walk?visible(q.walkPose||q.door):q.phase==='confirm'&&visible(p);
     if(seen){
       if(q.walk){record(q,'walker-found',c);leave('found',false);flash('巡逻车发现了你',2);return null;}
       q.phase='watched';q.phaseAt=trip.time;q.seenAt=trip.time;record(q,'witnessed',c);
     }
   }
   if(q.phase==='confirm'&&trip.time-q.phaseAt>=CONFIG.confirm){
     q.phase='hidden';q.phaseAt=trip.time;record(q,'confirmed',c,{seconds:trip.time-q.entryAt});
   }
   if(q.phase==='hidden'&&!q.alertLowered&&trip.time-q.phaseAt>=CONFIG.search){
     c.r83Alert=max(1,(c.r83Alert||1)-1);q.alertLowered=true;
     record(q,'search-reduced',c,{searchSeconds:trip.time-q.phaseAt,level:c.r83Alert});
   }
   return q;
 }
 // One lazy shared-art actor for the optional doorway visit, never part of
 // the driving crowd budget. The short animated stance uses cleared poses.
 function walkerPose(q){
   const b=spotBy(q.id),door=q.door,near=parkR31.point(b,-parkR31.calculate(b,parkR31.headingDir(state,b),false).far+5,parkR31.headingDir(state,b),false);
   const candidates=[];
   for(const side of [1,-1])for(const offset of [2,2.6,3.2,1.5])for(const along of [0,1,-1,2,-2]){
    const x=near[0]+offset*side*cos(door.a)-along*sin(door.a),s=near[1]+offset*side*sin(door.a)+along*cos(door.a),y=gradeY(-x)+garageDepth(-x,s);
    if(!roadPointClear(x,s)||!r45Solid.walkerClear(x,y,-s,.38)||r54CollisionCars(state).some(o=>Math.hypot(o.x-x,o.s-s)<3))continue;
    candidates.push({x,s,a:door.a,y});
   }
   return candidates.sort((a,b)=>Math.hypot(a.x-door.x,a.s-door.s)-Math.hypot(b.x-door.x,b.s-door.s))[0]||null;
 }
 function renderVisit(){
   const q=active();
   if(!q?.walk){if(avatar)avatar.root.visible=false;return;}
   if(!q.walkPose)q.walkPose=walkerPose(q);
   const w=q.walkPose;if(!w)return;
   if(!avatar){avatar=dressMan(scene,0x63798a,0x353d44,0);avatar.root.visible=false;}
   const t=trip.time-q.walkAt,move=sin(t*.85)*.65,dx=-sin(w.a)*move,ds=cos(w.a)*move,x=w.x+dx,s=w.s+ds,y=gradeY(-x)+garageDepth(-x,s);
   const safe=r45Solid.walkerClear(x,y,-s,.38)&&!r54CollisionCars(state).some(o=>Math.hypot(o.x-x,o.s-s)<3);
   avatar.root.visible=true;avatar.root.position.set(safe?x:w.x,safe?y:w.y,-(safe?s:w.s));
   avatar.root.rotation.y=w.a+(cos(t*.85)<0?PI:0);avatar.walk(t*3.6,safe?.45:0);
 }
 // The outdoor guard/doorway visit has its own stationary cinematic
 // viewpoint; driving and the ordinary parking/album cameras are unchanged.
 function view(cam,p){
   const q=active();
   if(q?.phase==='watched'){
    // High exterior establishing shot only during the optional guarded
    // room. It shows the *actual* waiting car from above nearby tree
    // canopies, without moving any vehicle or adding a police mesh.
    const u=r74Fleet(p).filter(o=>['primary','support','reinforcement'].includes(o.key))
      .map(o=>o.c).sort((a,b)=>Math.hypot(a.x-q.door.x,a.s-q.door.s)-Math.hypot(b.x-q.door.x,b.s-q.door.s))[0]||q.door;
    const x=mix(u.x,p.x,.35),s=mix(u.s,p.s,.35),base=gradeY(-x);
    cam.position.set(x+3.5,base+15,-s-7.0);
    cam.lookAt(x,base+.6,-s);
    return;
   }
   if(q?.walk){
    const w=q.walkPose||q.door,base=gradeY(-w.x)+garageDepth(-w.x,w.s);
    cam.position.set(w.x+2.6,base+6.4,-w.s-5.8);
    cam.lookAt(w.x,base+.9,-w.s);
   }

 }
 function key(e){
   if(!active())return false;
   // The car is parked. The menu/ending path remains available; visitors
   // cannot start a drive without leaving the room. No street input lock.
   const held=['KeyW','KeyA','KeyS','KeyD','KeyP','KeyB','KeyI','KeyR','KeyG','KeyY','KeyH','KeyL','KeyO','KeyT','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code);
   if(held){e.preventDefault();e.stopImmediatePropagation();}
   return held;
 }
 function sync(p){
   resetOwner();const q=inside,b=!q&&access(p);
   button.hidden=!b;
   panel.hidden=!q||paused||trip.ended;
   if(!q)return;
   // Existing context action stays outside this optional indoor scene;
   // none of the original ten-sight controls are redefined.
   if(el('getOut'))el('getOut').hidden=true;
   if(el('contextAction'))el('contextAction').hidden=true;
   renderVisit();
   title.textContent=names[q.id];panel.dataset.site=q.id;panel.dataset.phase=q.phase;
   const age=trip.time-q.phaseAt;
   status.textContent=q.phase==='confirm'?'请稍候 · 确认休息区':q.phase==='watched'?(q.guard?'入口外有巡逻车':'警车正驶向入口'):q.phase==='hidden'?(q.alertLowered?'巡逻警戒已降低':'暂时安全 · 外面仍在巡逻'):'欢迎休息';
   detail.textContent=q.phase==='confirm'?'确认还需 '+max(0,Math.ceil(CONFIG.confirm-age))+' 秒':
     q.phase==='watched'?'这里并不安全 · 离开后追捕继续':
     q.walk?'步行参观 · 可返回车内':q.flight?'可补给或短暂停留 · 游戏记录保留':q.id==='gas'?'可补给、参观或返回驾驶':'可参观或返回停车位';
   el('r106RoomFigure').textContent=q.walk?'🚶':'🚘';
   el('r106RoomWalk').textContent=!q.flight&&q.id==='gas'?'看实景照片':q.walk?'返回车内':'下车参观';
   el('r106RoomWalk').disabled=q.phase==='confirm';
   el('r106RoomFuel').hidden=q.id==='mall'&&!q.flight;
   el('r106RoomFuel').disabled=q.walk||q.phase==='confirm';
   el('r106RoomExit').textContent=q.flight?'驶出休息区':'返回停车位';
 }
 button.onclick=enter;
 el('r106RoomFuel').onclick=()=>{const q=active();if(q&&refuelHere(state)&&!q.walk&&q.phase!=='confirm')fuelPanel();};
 el('r106RoomWalk').onclick=()=>{const q=active();if(!q||q.phase==='confirm')return;if(!q.flight&&q.id==='gas'){r107OpenStationPhotos();return;}r104CancelRefuel();q.walk=!q.walk;q.walkAt=trip.time;if(q.walk)q.walkPose=walkerPose(q);record(q,q.walk?'walk':'return-car',trip.flags.r35Case);sync(state);};
 el('r106RoomExit').onclick=()=>leave();
 return {CONFIG,active,refuelHere,observe,preStep,policeTick,key,sync,leave,view};
})();
