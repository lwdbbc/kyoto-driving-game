'use strict';
// R24: one reusable, distance-gated compact oncoming vehicle on the
// actual East-Higashiyama road. No new download or startup geometry.
// The 1.45m normal offset is conservative through the tightest bends;
// normal traffic is kept separate from the existing bridge flow.
const hillMeetR24=(()=>{
  const gates={1:[325,495,565,650,795],'-1':[815,655,495,355]};
  const stats={spawned:0,passed:0,stops:0,minClearance:Infinity};
  let owner=null, car=null, active=false, used=new Set(), met=false, lastStopped=false, blend=0;
  const lateral=(d,s)=>(s-centerS(d))/Math.hypot(1,slope(d));
  const lane=(d,dir)=>centerS(d)-dir*(1.45+.47*bWiden(d))*Math.hypot(1,slope(d));
  const bearingAt=(d,dir)=>Math.atan2(1,(lane(d+.4,dir)-lane(d-.4,dir))/.8)+(dir<0?PI:0);
  function poseAt(d,dir){return {x:-d,s:lane(d,dir),a:bearingAt(d,dir)};}
  function playerDir(p){return sin(p.a)>=0?1:-1;}
  function reset(p){
    owner=p;active=false;used.clear();met=false;lastStopped=false;blend=0;
    Object.assign(stats,{spawned:0,passed:0,stops:0,minClearance:Infinity});
    if(car){car.pending=true;car.mesh.root.visible=false;r99CivilianTraffic.reset(car);}
  }
  function current(){return active?car:null;}
  function cue(p){
    if(loopR26.branch(p)||!active||owner!==p||p.gear!==1||p.hand||p.entry||inLot(p))return null;
    const d=-p.x,dir=playerDir(p);
    if(d<250||d>906||dir===car.dir||abs(angleDiff(p.a,bearing(d)+(dir<0?PI:0)))>.82)return null;
    const along=(car.d-d)*dir*Math.hypot(1,slope(d));
    if(along< -5||along>48)return null;
    const side=lateral(d,p.s),clear=abs(side+car.dir*1.45)-(.98+car.mesh.halfW);
    const left=side*dir<-.77;
    const conflict=!(left&&clear>.12);
    const gap=max(0,along-4.55);
    const target=conflict?min(3.35,sqrt(2*2.9*max(0,gap-2.4)),max(0,gap-2.4)*.85):mix(2.15,4.4,ease((abs(along)-7)/30));
    return {distance:max(0,along),clearance:clear,conflict,left,target,stopped:car.v<.12,dir};
  }
  function update(p,dt){
    if(owner!==p)reset(p);
    if(loopR26.branch(p)||loopR26.southArm(p.x,p.s)||(-p.x>=686&&-p.x<=720)){if(active){active=false;car.mesh.root.visible=false;}return;}
    const d=-p.x,dir=playerDir(p);
    let wants=0;
    if(active&&dir!==car.dir&&!p.entry&&!inLot(p)&&p.gear===1){
      const delta=(car.d-d)*dir;
      if(delta>-8&&delta<56)wants=ease((56-delta)/25)*(1-ease((-delta-4)/4));
    }
    blend=toward(blend,wants,dt*.62);
    if(!active&&p.go&&!p.hand&&p.gear===1&&p.v>=0&&!p.entry&&!inLot(p)&&d>300&&d<865&&abs(angleDiff(p.a,bearing(d)+(dir<0?PI:0)))<.6){
      const gate=gates[dir].find(g=>abs(d-g)<=18&&!used.has(dir+':'+g));
      if(gate!==undefined){
        // The approaching vehicle originates >90m away, commonly beyond
        // a curved section, rather than materializing adjacent to the car.
        const start=d+dir*98;
        if(start>=247&&start<=904&&!(Math.min(d,start)<720&&Math.max(d,start)>685)){
          if(!car){
            car={kind:'truck',mesh:buildKeiTruck(),serial:1,signalSide:0};
            trafficArt.registerHill(car.mesh);
          }
          const initial=poseAt(start,-dir);if(!r74MotionClear(p,car,{...initial,mesh:car.mesh},initial,true))return;
          used.add(dir+':'+gate);active=true;met=false;lastStopped=false;r99CivilianTraffic.reset(car);
          Object.assign(car,{d:start,dir:-dir,v:3.25,pending:false,braking:false,signalSide:0,serial:stats.spawned+1});
          stats.spawned++;
          Object.assign(car,poseAt(car.d,car.dir));
          syncExtraTrafficVisual(car,p,0,false);
        }
      }
    }
    if(!active)return;
    if(r72HoldTraffic(p,car)){car.v=0;car.braking=true;syncExtraTrafficVisual(car,p,dt,true);return;}
    const distance=Math.hypot(car.x-p.x,car.s-p.s);
    const forward=(d-car.d)*car.dir*Math.hypot(1,slope(car.d));
    const sameRoad=d>242&&d<910&&abs(lateral(d,p.s))<roadHalf(d)+.25;
    const lat=sameRoad?lateral(d,p.s):99;
    const clearance=abs(lat+car.dir*1.45)-(.98+car.mesh.halfW);
    const conflict=sameRoad&&clearance<.23&&forward>-3.8;
    // Space is tight on the old hill road: only the actual remaining
    // road width can be used as an NPC's small outward yield.
    const room=r99CivilianTraffic.nearby(p).length&&car.d>260&&car.d<890?max(0,min(.28,roadHalf(car.d)-1.45-.47*bWiden(car.d)-car.mesh.halfW-.15)):0;
    const reactive=r99CivilianTraffic.intent(p,car,dt,room);
    let wanted=min(4.1,legacyHillSpeed(car.d)*.84,reactive.speed);
    if(sameRoad&&abs(forward)<26)wanted=min(wanted,mix(1.85,3.55,ease((abs(forward)-7)/18)));
    let limit=Infinity;
    if(conflict&&forward>0&&forward<28){
      const free=max(0,forward-14.0);
      wanted=min(wanted,sqrt(2*3.3*free),free*.83);
      limit=free;
    }
    let v=toward(car.v,wanted,dt*(wanted<car.v?4.8:1.45));
    const travel=min(v*dt,limit);
    if(dt>0&&travel<v*dt)v=travel/dt;
    const nextD=sat(car.d+car.dir*travel/Math.hypot(1,slope(car.d)),245,906);
    if(dt>0&&abs(nextD-car.d)<.00001)v=0;
    const motion=r99CivilianTraffic.pose(car,poseAt(nextD,car.dir),reactive,dt);
    const q=motion?.q||car;
    // Prevent the moving NPC from driving into a stationary car. Check
    // the proposed position in its own local coordinate frame.
    const loc=carLocalOffset(p.x,p.s,q);
    if(!motion||!r74MotionClear(p,car,car,q)||sameRoad&&abs(loc.fwd)<4.65&&abs(loc.lat)<1.94&&!r72Separation(p,car,q)||r57PriorityUnits().some(u=>carContactDepth(q,u)>-.08)){
      v=0;
    }else{
      car.d=nextD;Object.assign(car,q);r99CivilianTraffic.commit(car,reactive,motion.pull);
    }
    car.braking=v<car.v-.025||v<.14;car.v=v;
    const stopped=conflict&&forward>0&&forward<18&&v<.12;
    if(stopped&&!lastStopped)stats.stops++;
    lastStopped=stopped;
    if(sameRoad&&Math.abs(forward)<6&&clearance>=0)stats.minClearance=min(stats.minClearance,clearance);
    if(!met&&sameRoad&&forward<-5&&distance<18){met=true;stats.passed++;}
    syncExtraTrafficVisual(car,p,dt,car.braking);
    // Retire only out of sight; a car at the distant endpoint waits until
    // the driver has moved away. Do not reset it at a visible close range.
    if((met&&distance>100)||(distance>160&&Math.sign(d-car.d)!==car.dir)||(nextD===245||nextD===906)&&distance>80){
      active=false;car.pending=true;car.mesh.root.visible=false;
    }
  }
  // Existing optional steering guidance blends toward the left, while
  // a user's analog wheel/keyboard input always takes precedence.
  function assistLine(p,d,base,dir){
    if(owner!==p||!active||dir===car.dir||p.entry||inLot(p))return base;
    return mix(base,centerS(d)-dir*(1.18+.74*bWiden(d))*Math.hypot(1,slope(d)),blend);
  }
  function control(p,control){
    const c=cue(p);if(!c||(!assisted&&!auto&&!p.home))return;
    const target=c.target;
    if(abs(p.v)>target+.12||target<.2){
      control.gas=0;
      control.brake=max(control.brake,target<.2?.78:sat((abs(p.v)-target)*.65+.12));
    }else if(abs(p.v)>target-.35)control.gas=min(control.gas,.13);
  }
  function lawfulWait(p){const c=cue(p);return !!(c&&c.distance<=23&&p.gear===1&&!p.hand&&Math.abs(p.v)<.12);}
  return {update,reset,current,cue,assistLine,control,lawfulWait,poseAt,lane,stats};
})();
