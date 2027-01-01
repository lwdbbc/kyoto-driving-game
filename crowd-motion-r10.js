'use strict';
// R11: shared motion controller; absolute clip evaluation and bounded gaze. All poses
// derive from the existing walk clip and rest skeleton, never from a moving
// flat picture. Constrain the added figures to the walkways; no traffic AI,
// steering, camera or collision authority is changed.
const crowdMotionR10=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
  const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
  const names=['Hips','Spine02','Spine01','Spine','neck','Head','LeftShoulder','RightShoulder','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'];
  const lower=['Hips','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'];
  const strides=new Map(),target=V(),from=V(),to=V(),rot=Q(),delta=Q(),a=V(),b=V();
  const stance=(x)=>x*x*(3-2*x),DEG=Math.PI/180;
  const gazeLimits=Object.freeze({yaw:32*DEG,pitch:12*DEG,roll:3*DEG,walkYaw:6*DEG,walkPitch:3*DEG,walkRoll:1*DEG,yawRate:24*DEG,pitchRate:12*DEG,rollRate:6*DEG});
  const headParentQ=Q(),headParentInv=Q(),rootQ=Q(),yawQ=Q(),pitchQ=Q(),rollQ=Q(),worldQ=Q(),localQ=Q(),upAxis=V(),rightAxis=V(),frontAxis=V();
  const baseUp=new T.Vector3(0,1,0),baseRight=new T.Vector3(1,0,0),baseFront=new T.Vector3(0,0,-1);
  // AnimationMixer has change detection: a repeated clip time can legally
  // leave properties untouched. Additive rotateY/rotateX after setTime()
  // therefore accumulated during R10 pauses. Evaluate the original tracks
  // directly and write their absolute pose EVERY evaluation, including
  // repeated timestamps. No body/limb/head transforms inherit last frame.
  function setupTracks(n){
    n.poseTracks=[];n.missingTracks=0;
    for(const tr of n.clip?.tracks||[]){
      const dot=tr.name.lastIndexOf('.');if(dot<1){n.missingTracks++;continue;}
      const name=tr.name.slice(0,dot),prop=tr.name.slice(dot+1),obj=n.model.getObjectByName(name)||n.model.getObjectByProperty?.('uuid',name);
      if(!obj||!['position','quaternion','scale'].includes(prop)||!obj[prop]?.fromArray){n.missingTracks++;continue;}
      n.poseTracks.push({obj,prop,sampler:tr.createInterpolant()});
    }
  }
  function sampleClip(n,t){
    if(!n.poseTracks)setupTracks(n);
    if(n.missingTracks)n.mixer.setTime(t); // only for an unexpected external rig's unmapped tracks
    for(const tr of n.poseTracks){tr.obj[tr.prop].fromArray(tr.sampler.evaluate(t));if(tr.prop==='quaternion')tr.obj.quaternion.normalize();}
  }
  function newGaze(){return {yaw:0,pitch:0,roll:0};}
  function moveAngle(value,goal,dt,rate){
    // Exponential ease followed by angular velocity limit. Targets also
    // use a smooth entrance/exit envelope, avoiding a mechanical sweep.
    return value+clamp((goal-value)*(1-Math.exp(-4.2*dt)),-rate*dt,rate*dt);
  }
  function boundedGaze(n,time,dt,idle,action,partner){
    const head=n.bones.Head,neck=n.bones.neck,hr=n.rest.Head,nr=n.rest.neck;if(!head||!hr||!head.parent)return;
    if(neck&&nr){neck.quaternion.copy(nr.q);neck.position.copy(nr.p);neck.scale.copy(nr.s);}
    // Preserve original neck/head attachment and rest orientation. A
    // bounded anatomical quaternion is composed once from the current
    // body heading; never rotate an already modified head incrementally.
    head.quaternion.copy(hr.q);head.position.copy(hr.p);head.scale.copy(hr.s);
    n.look??=newGaze();const seed=Math.abs(Math.floor(n.variant||0)),period=7.1+(seed%5)*.72;
    const clock=(time+seed*.917)%period,slot=Math.floor((time+seed*.917)/period),dir=(slot+seed)%2?-1:1;
    const dur=1.9+(seed%3)*.24,k=clamp(clock/dur,0,1),env=clock<dur?Math.sin(Math.PI*k)**2:0;
    // Most time facing forwards or the shop/partner: occasional eased
    // glance. Walking uses very small gaze angles; no continuous sine wag.
    const browse=['browse','shopping','window'].includes(action),talk=['meet','greet','pair','queue'].includes(action);
    let glance=dir*(browse?22:talk?20:15)*DEG;
    if(partner&&talk){const p=n.g.worldToLocal(partner.clone());glance=clamp(Math.atan2(-p.x,-p.z),-25*DEG,25*DEG);}
    const moving=1-idle,walkBias=dir*4*DEG*env;
    const goalYaw=clamp(idle*glance*env+moving*walkBias,-gazeLimits.yaw,gazeLimits.yaw);
    const pitchBase=action==='photograph'?-4:browse?-3:action==='umbrella'?-1:0;
    const goalPitch=clamp(idle*(pitchBase-3*env)*DEG+moving*(-1.0*DEG),-gazeLimits.pitch,gazeLimits.pitch);
    const goalRoll=idle*dir*1.5*DEG*env;
    const yawRate=(12+12*idle)*DEG,pitchRate=(8+4*idle)*DEG;
    n.look.yaw=clamp(moveAngle(n.look.yaw,goalYaw,dt,yawRate),-gazeLimits.yaw,gazeLimits.yaw);
    n.look.pitch=clamp(moveAngle(n.look.pitch,goalPitch,dt,pitchRate),-gazeLimits.pitch,gazeLimits.pitch);
    n.look.roll=clamp(moveAngle(n.look.roll,goalRoll,dt,gazeLimits.rollRate),-gazeLimits.roll,gazeLimits.roll);
    // Anatomical axes use the actor's body, not glTF's arbitrary joint
    // local axes. Parent-space application preserves bind neck position.
    n.g.updateWorldMatrix(true,false);n.g.getWorldQuaternion(rootQ);
    upAxis.copy(baseUp).applyQuaternion(rootQ);rightAxis.copy(baseRight).applyQuaternion(rootQ);frontAxis.copy(baseFront).applyQuaternion(rootQ);
    yawQ.setFromAxisAngle(upAxis,n.look.yaw);rightAxis.applyQuaternion(yawQ);frontAxis.applyQuaternion(yawQ);
    pitchQ.setFromAxisAngle(rightAxis,n.look.pitch);frontAxis.applyQuaternion(pitchQ);rollQ.setFromAxisAngle(frontAxis,n.look.roll);
    worldQ.copy(rollQ).multiply(pitchQ).multiply(yawQ);
    head.parent.getWorldQuaternion(headParentQ);headParentInv.copy(headParentQ).invert();
    localQ.copy(headParentInv).multiply(worldQ).multiply(headParentQ);head.quaternion.copy(hr.q).premultiply(localQ).normalize();
    // Defense in depth: even an invalid source axis cannot exceed a safe
    // combined local joint rotation. Rest scale and translation never move.
    const angle=head.quaternion.angleTo(hr.q),maxAngle=35*DEG;
    if(!Number.isFinite(angle)){head.quaternion.copy(hr.q);n.look=newGaze();}
    else if(angle>maxAngle)head.quaternion.slerp(hr.q,1-maxAngle/angle).normalize();
    n.lookInfo={yaw:n.look.yaw,pitch:n.look.pitch,roll:n.look.roll,joint:head.quaternion.angleTo(hr.q),moving:moving>.65,env,dt};
  }
  function capture(n){
    n.bones={};n.rest={};
    for(const k of names){const bone=n.model.getObjectByName(k);if(bone){n.bones[k]=bone;n.rest[k]={q:bone.quaternion.clone(),p:bone.position.clone(),s:bone.scale.clone()};}}
    n.g.updateMatrixWorld(true);
    const toes=[n.bones.LeftToeBase,n.bones.RightToeBase].filter(Boolean);
    n.footRest=toes.length?Math.min(...toes.map(o=>o.getWorldPosition(V()).y))-n.g.position.y:0;
    n.walkWeight=0;n.posePhase=0;n.ground=0;n.lastPoseTime=null;n.baseY=0;n.look=newGaze();setupTracks(n);
    return n;
  }
  function stride(n,h,kind){
    const key=kind||'default';if(strides.has(key))return strides.get(key)*h;
    if(!n.mixer||!n.clip)return 1.08*h/1.7;
    const foot=n.bones.LeftToeBase||n.bones.LeftFoot;if(!foot)return 1.08*h/1.7;
    let lo=Infinity,hi=-Infinity;
    for(let i=0;i<20;i++){
      sampleClip(n,n.clip.duration*i/20);n.g.updateMatrixWorld(true);
      const p=n.g.worldToLocal(foot.getWorldPosition(V()));lo=Math.min(lo,p.z);hi=Math.max(hi,p.z);
    }
    // One supportive half-cycle carries the body over roughly the toe's
    // backward range. A full two-step cycle is twice that distance.
    const distance=clamp(2*(hi-lo),.78*h/1.7,1.5*h/1.7);strides.set(key,distance/h);
    for(const [k,r] of Object.entries(n.rest)){const bone=n.bones[k];bone.quaternion.copy(r.q);bone.position.copy(r.p);bone.scale.copy(r.s);}
    n.g.updateMatrixWorld(true);return distance;
  }
  function aim(bone,child,world,weight){
    if(!bone||!child||!bone.parent||weight<.001)return;
    bone.parent.updateWorldMatrix(true,false);
    from.copy(child.position).normalize().applyQuaternion(bone.quaternion).normalize();
    to.copy(world);bone.parent.worldToLocal(to);to.sub(bone.position).normalize();
    if(from.lengthSq()<.1||to.lengthSq()<.1)return;
    delta.setFromUnitVectors(from,to);rot.copy(bone.quaternion).premultiply(delta);
    bone.quaternion.slerp(rot,clamp(weight,0,1));bone.updateWorldMatrix(false,false);
  }
  function prop(n,kind){
    if(n.props?.[kind])return n.props[kind];
    n.props??={};const g=new T.Group();g.visible=false;scene.add(g);
    const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.82,metalness:.02});
    if(kind==='phone'){
      const m=new T.Mesh(new T.BoxGeometry(.069,.138,.012),mat(0x1b2530));g.add(m);const screen=new T.Mesh(new T.BoxGeometry(.057,.122,.002),mat(0x657986));screen.position.z=.007;g.add(screen);
    }else if(kind==='umbrella'){
      const canopy=new T.Mesh(new T.ConeGeometry(.48,.24,12,1,true),new T.MeshStandardMaterial({color:n.variant%2?0x586778:0xb77c64,roughness:.9,side:T.DoubleSide}));canopy.position.y=.61;g.add(canopy);
      const shaft=new T.Mesh(new T.CylinderGeometry(.012,.012,.69,6),mat(0x3b3531));shaft.position.y=.34;g.add(shaft);
    }
    n.props[kind]=g;return g;
  }
  function hide(n){if(n?.props)for(const p of Object.values(n.props))p.visible=false;}
  function gest(n,action,time,w,partner){
    const bs=n.bones, h=n.h||1.7,s=h/1.7,phase=time*1.3+n.variant*.73,wave=Math.sin(phase),base=V();
    // Blend away the arm swing into actual shoulder/elbow gestures. World
    // targets are measured from the shoulder and transformed to local bones.
    const alarm=action==='alarm',photo=action==='photograph',talk=['meet','pair','greet','shopping','browse'].includes(action),umb=action==='umbrella';
    for(const side of ['Left','Right']){
      const arm=bs[side+'Arm'],fore=bs[side+'ForeArm'],hand=bs[side+'Hand'];if(!arm||!fore||!hand)continue;
      n.g.updateWorldMatrix(true,false);arm.getWorldPosition(base);const local=n.g.worldToLocal(base.clone());const sign=local.x<0?-1:1;
      let elbow=[local.x+sign*.035*s,local.y-.22*s,local.z-.025*s];
      let wrist=[local.x+sign*.015*s,local.y-.44*s,local.z-.06*s];
      if(alarm){elbow=[local.x+sign*.10*s,local.y-.16*s,local.z-.08*s];wrist=[local.x+sign*.05*s,local.y-.05*s,local.z-.27*s];}
      else if(photo){elbow=[local.x+sign*.10*s,local.y-.19*s,local.z-.13*s];wrist=[sign*.035*s,local.y-.03*s,local.z-.32*s];}
      else if(umb&&side==='Right'){elbow=[local.x+sign*.055*s,local.y-.19*s,local.z-.13*s];wrist=[local.x+sign*.02*s,local.y+.025*s,local.z-.20*s];}
      else if(talk&&side==='Right'){elbow=[local.x+sign*.055*s,local.y-.20*s,local.z-.10*s];wrist=[local.x+sign*(.05+.045*wave)*s,local.y-(.21-.10*wave)*s,local.z-(.23+.05*wave)*s];}
      // The inner hands of a paired couple reach toward a shared point.
      const inner=partner&&Math.sign(n.g.worldToLocal(partner.clone()).x)===sign;
      if(inner){
        const pp=n.g.worldToLocal(partner.clone());elbow=[local.x+sign*.12*s,local.y-.21*s,local.z-.03*s];wrist=[clamp(pp.x,-.40,.40),pp.y,pp.z];
      }
      const wt=umb&&side==='Right'?Math.max(w,.90):inner?Math.max(w,.85):w;
      target.set(...elbow);n.g.localToWorld(target);aim(arm,fore,target,wt);
      target.set(...wrist);n.g.localToWorld(target);aim(fore,hand,target,wt);
    }
    hide(n);
    if((photo&&w>.45)||umb){
      const k=umb?'umbrella':'phone',p=prop(n,k),r=bs.RightHand;
      if(r){r.getWorldPosition(p.position);if(photo)p.position.y+=.015*s;p.rotation.set(0,n.g.rotation.y,0);p.visible=n.g.visible;}
    }
  }
  function pose(n,time,speed,action,phase,baseY,partner=null){
    if(!n.bones)capture(n);if(!n.mixer||!n.clip)return false;
    const dt=n.lastPoseTime===null||time<n.lastPoseTime||time-n.lastPoseTime>.5?.15:Math.max(0,time-n.lastPoseTime);
    if(n.lastPoseTime===null||time<n.lastPoseTime)n.look=newGaze();
    n.lastPoseTime=time;n.baseY=baseY;
    n.walkWeight=lerp(n.walkWeight,stance(clamp(speed/.38,0,1)),Math.min(1,dt*8));
    const idle=1-n.walkWeight;const bs=n.bones;
    sampleClip(n,(((phase%1)+1)%1)*n.clip.duration);
    // Neutral stance from authored bind bones. Do not leave the walk clip
    // frozen on a mid-step pose when somebody waits or greets a shopper.
    for(const k of lower){const bone=bs[k],r=n.rest[k];if(!bone||!r)continue;bone.quaternion.slerp(r.q,idle);bone.position.lerp(r.p,idle);}
    const f=time*.82+n.variant*1.13,gesture=['alarm','browse','shopping','window','queue','meet','greet','photograph','pause','pair','umbrella'].includes(action);

    // These torso offsets are layered on the freshly sampled clip, not
    // the prior modifier. Small weight shift keeps the head coordinated.
    const gait=Math.sin(phase*2*Math.PI),weight=n.walkWeight;
    const age=n.appearance?.age,child=age==='child',elder=age==='elder';
    if(bs.Spine02){
      // Hips and chest counterrotate gently with each stride. Tourists
      // carry their own body weight; elders take a slightly quieter step,
      // children keep a lighter bounce. Absolute clip sampling prevents accumulation.
      bs.Spine02.rotateZ((elder?.016:child?.013:.008)*weight*gait);
      bs.Spine02.rotateY((elder?.025:.040)*weight*gait+.045*idle*Math.sin(f*.43));
      bs.Spine02.rotateZ(.017*idle*Math.sin(f*.39));
    }
    if(bs.Hips){bs.Hips.rotateY(-.024*weight*gait);bs.Hips.rotateZ(.010*weight*gait);}
    if(action==='alarm'&&bs.Spine02)bs.Spine02.rotateX(-.055);

    n.g.position.y=baseY;n.g.updateWorldMatrix(true,false);
    boundedGaze(n,time,dt,idle,action,partner);
    // Follow the lowest toe at the planted point with a bounded pelvis
    // correction. This is clip-based grounding, not full environment IK.
    const feet=[bs.LeftToeBase,bs.RightToeBase].filter(Boolean);
    if(feet.length){const minY=Math.min(...feet.map(o=>o.getWorldPosition(V()).y));const adjust=clamp(n.footRest+baseY-minY,-.090,.090);n.ground=lerp(n.ground,adjust,Math.min(1,dt*12));n.g.position.y+=n.ground;n.g.updateWorldMatrix(true,false);}
    if(gesture||partner){gest(n,action,time,action==='alarm'?.60:action==='umbrella'?.92:idle,partner);}else hide(n);
    return true;
  }
  // R94: the existing signal scheduler and actual collision roster stay
  // authoritative. A cached local vehicle list is shared by sidewalk
  // walkers; no vehicle state is written and no person is teleported.
  let fleetOwner=null,fleetAt=-Infinity,fleet=[],hazards=[];
  const trafficStats={yielded:0,alarm:0,blocked:0,steps:0};
  function environment(){
    if(fleetOwner!==state||state.time<fleetAt||state.time-fleetAt>=.10){
      fleetOwner=state;fleetAt=state.time;
      const py=gradeY(-state.x)+garageDepth(-state.x,state.s)+loopR26.deckOffset(state.x,state.s);
      fleet=[state,...r54CollisionCars(state)].filter(c=>Math.hypot(c.x-state.x,c.s-state.s)<90).map(c=>({x:c.x,s:c.s,a:c.a,v:c.v,W:c.mesh?.halfW??1.02,L:c.mesh?.halfL??2.45,y:c.y??gradeY(-c.x)+garageDepth(-c.x,c.s)+loopR26.deckOffset(c.x,c.s)}));
      hazards=r35Enforcement.priorityUnits().map(c=>({x:c.x,z:-c.s,y:gradeY(-c.x)+garageDepth(-c.x,c.s)+loopR26.deckOffset(c.x,c.s),r:15}));
      for(const b of r62Incident.bodies(state))hazards.push({x:b.x,z:-b.s,y:py,r:11});
    }
  }
  function threatened(x,y,z){
    environment();return hazards.some(h=>Math.abs(y-h.y)<1.6&&Math.hypot(x-h.x,z-h.z)<h.r);
  }
  function carClear(x,y,z,predict=0){
    environment();
    for(const c of fleet){
      if(Math.abs(y-c.y)>1.45||Math.abs(x-c.x)>13||Math.abs(z+c.s)>13)continue;
      const dx=x-c.x,ds=-z-c.s,lat=dx*Math.cos(c.a)+ds*Math.sin(c.a),f=ds*Math.cos(c.a)-dx*Math.sin(c.a);
      const ahead=Math.min(3.2,Math.abs(c.v||0)*predict),sign=Math.sign(c.v||0);
      if(Math.abs(lat)<c.W+.37&&f>-c.L-.36-(sign<0?ahead:0)&&f<c.L+.36+(sign>0?ahead:0))return false;
    }
    return true;
  }
  function sidewalkTarget(n,x,y,z,prev,dx,dz,dt){
    if(!prev||!Number.isFinite(prev.x+prev.z)||dt<=0||dt>.5)return {x,y,z,alarm:false};
    // Approaching police sirens or a visible incident produce a short
    // retreat along the existing sidewalk, never into a traffic lane.
    const alarm=threatened(prev.x,y,prev.z),safeX=x,safeZ=z;
    const length=Math.hypot(dx,dz)||1;let onRoad=null;const isOnRoad=()=>onRoad??(onRoad=roadPointClear(prev.x,-prev.z));
    dx/=length;dz/=length;
    if(alarm&&!isOnRoad()){
      let nearest=null,best=Infinity;for(const h of hazards){if(Math.abs(h.y-y)>1.6)continue;const d=(prev.x-h.x)**2+(prev.z-h.z)**2;if(d<best){best=d;nearest=h;}}
      const away=Math.sign((prev.x-nearest.x)*dx+(prev.z-nearest.z)*dz)||1;
      const anchor=n.r94Anchor??(n.r94Anchor={x:prev.x,z:prev.z});
      const ta=Math.hypot(prev.x-anchor.x,prev.z-anchor.z)<2.4;
      if(ta){x=prev.x+dx*away*dt*1.55;z=prev.z+dz*away*dt*1.55;}else{x=prev.x;z=prev.z;}
      trafficStats.alarm++;
    }else n.r94Anchor=null;
    const mx=x-prev.x,mz=z-prev.z,d=Math.hypot(mx,mz);
    // Don't skate sideways while a body finishes a reversal. Keep a tiny
    // advancing step so the target heading remains available to the caller,
    // then accelerate naturally once the hips face the travel vector.
    const turn=d>.001?Math.abs(Math.atan2(Math.sin(Math.atan2(-mx,-mz)-n.g.rotation.y),Math.cos(Math.atan2(-mx,-mz)-n.g.rotation.y))):0;
    const facing=alarm?1:.20+.80*stance(1-clamp((turn-.55)/1.95,0,1));
    const cap=dt*(alarm?1.65:1.80)*facing;
    if(d>cap){x=prev.x+mx/d*cap;z=prev.z+mz/d*cap;}
    // The ordinary target was checked by safeWalker immediately before
    // entering this function. A bounded point on that already-swept path
    // needs only the local dynamic-car test. Query expensive road
    // geometry only for a new emergency/avoidance direction.
    const clear=(a,b,deviate)=>carClear(a,y,b,.45)&&(!deviate||((isOnRoad()||!roadPointClear(a,-b))&&r45Solid.walkerClear(a,y,b,.34)&&r45Solid.sweptWalker(a,y,b,prev,.34)));
    const changed=alarm&&Math.abs(x-safeX)+Math.abs(z-safeZ)>.00001;
    // Try a small forward lateral alternative only on an existing
    // sidewalk; if none fits, wait at the actual prior visible position.
    if(!clear(x,z,changed)){
      trafficStats.yielded++;
      if(!isOnRoad()){
        for(const side of [-1,1]){
          const a=prev.x+(-dz)*side*cap*.6,b=prev.z+dx*side*cap*.6;
          if(clear(a,b,true)){trafficStats.steps++;return {x:a,y,z:b,alarm};}
        }
      }
      trafficStats.blocked++;return {x:prev.x,y,z:prev.z,alarm};
    }
    trafficStats.steps++;return {x,y,z,alarm};
  }
  function interval(n,d,act){
    // Keep close facial/limb motion live; reduce expensive IK evaluations
    // for distant bodies. No increase to the near/far geometry budget.
    if(act==='alarm'||act==='umbrella')return d<18?0:.067;
    const budget=typeof r97SceneBudget==='function'?r97SceneBudget():0;
    if(budget>=1&&d>12)return n.lite?(d>25?.12:.085):.067;
    return d<9?0:n.lite?(d>25?.095:.067):.032;
  }
  return {capture,stride,pose,hide,gazeLimits,sidewalkTarget,carClear,threatened,interval,trafficStats};
})();
