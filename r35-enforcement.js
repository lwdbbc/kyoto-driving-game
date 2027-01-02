'use strict';
// R35/R38 game traffic rules and fictional pursuit state machine. No velocity clamp.
// The previous parking enforcement stays independent. Only a genuine
// moving-traffic case uses this module's reusable police car/officer.
// R58: an arcade response model, not law or a real-world safety assessment.
// Calibration anchors come from the game's own regression observations:
// controlled 48/40 km/h for 2 s (minor), 62/40 for 3.25 s (major);
// measured game impacts at 11.5 and 37 km/h (minor / incident).
const r58GameRisk=(()=>{
 const length=2*2.42,brake=2.37+5.66;
 const energy=(speed,limit)=>Math.pow(Math.max(0,speed)/Math.max(1,limit),2);
 const lightSpeed=(energy(48,40)-1)*2,hardSpeed=(energy(62,40)-1)*3.25;
 const speedMajor=hardSpeed,impactRef=(11.5**2+37**2)/2;
 const clearance=limit=>length+(limit/3.6)**2/(2*brake);
 const departDistance=limit=>clearance(limit)+length/2;
 const departSeconds=limit=>(departDistance(limit)+2*length)/Math.max(limit/3.6,1);
 const wrongDistance=limit=>clearance(limit);
 // Bound the growth per game second by the verified high-exposure
 // benchmark. A momentary high speed does not instantly max the chase.
 const speedDose=(speed,limit,dt)=>speed>limit+.15?Math.min(energy(62,40)-1,Math.max(0,energy(speed,limit)-1))*dt:0;
 const event=(code,e={})=>{
  const speed=Math.max(0,Number(e.speed)||0),limit=Math.max(1,Number(e.limit)||40);
  if(code==='fast')return Math.log2(1+Math.max(0,Number.isFinite(e.exposure)?e.exposure:(energy(speed,limit)-1)*2)/speedMajor);
  if(code==='red')return .5+energy(speed,limit);
  if(code==='wrong')return Math.max(.1,(Number(e.distance)||wrongDistance(limit))/wrongDistance(limit));
  if(code==='hit')return e.actualImpact&&e.cause==='vehicle'?Math.max(0,Number(e.relativeSpeed??speed)**2/impactRef):0;
  if(['pedestrianHit','cyclistHit'].includes(code))return e.actualImpact?1+energy(speed,limit):0;
  if(code==='hitAndRun')return e.plotEvidence?Math.log2(1+Math.max(1,(Number(e.departureTravel)||departDistance(limit))/Math.max(1,Number(e.departureDistance)||departDistance(limit)))):0;
  if(code==='priority')return .25+energy(speed,limit)*.25;
  return 0;
 };
 // One unit is a game-calibrated serious incident, not a legal offence.
 // Distance since the warning is normalized by actual scene clearance,
 // and reaction is integrated per physics tick. No elapsed-only upgrade.
 const refusalDose=(distance,limit)=>Math.max(0,distance)/(3*clearance(limit));
 const level=score=>score<=1e-8?0:score<1?1:Math.min(5,1+Math.floor(score+1e-7));
 return {energy,lightSpeed,hardSpeed,speedMajor,impactRef,clearance,departDistance,departSeconds,wrongDistance,speedDose,event,refusalDose,level};
})();
// R66 arcade pacing, from the game's recorded scoring (not real law).
// 25 is the existing major incident score; 100 is the game score budget.
// Keep this pure so the same input deterministically yields the same
// game difficulty, review animation length and fictional service fee.
function r66ChallengeProfile(rows=[],c={}){
 const valid=rows.filter(r=>r.category!=='disposition'&&
  (['red','wrong','fast','parking','crosswalk','priority','horn','line','danger'].includes(r.code)||
   ['hit','pedestrianHit','cyclistHit'].includes(r.code)&&(r.actualImpact||r.r92HardContact)||
   r.code==='hitAndRun'&&r.plotEvidence||
   ['refusal','escape'].includes(r.code)&&r.r65Confirmed));
 const points=valid.reduce((n,r)=>n+Math.max(0,Number(r.points)||0),0);
 const major=valid.filter(r=>r.severity==='major').length;
 const repeated=valid.filter(r=>r.code==='escape'&&r.r65Confirmed).length;
 const chased=!!(c.r65Chasing||c.refusalMarked||c.r65ReviewKind==='boxed'||c.r65Outcome==='pursued');
 const intensity=Math.min(1,points/100+Math.max(0,major-1)*.06+repeated*.06);
 const tier=points>=65||major>=3?'特别严重':points>=40||major>=2?'严重':points>=20||major?'较重':'一般';
 const review=chased?2.6+2.0*intensity:1.6+2.0*intensity;
 // These delays govern only NPC appearance and animation staging.
 // Neither the score nor a timer locks a player vehicle or ends a case.
 const escalation=Math.max(0,1-points/49);
 const crossDelay=2.8*escalation;
 const extraDelay=4.2*escalation;
 const fee=chased?Math.round((3500+5500*intensity)/100)*100:0;
 return {points,major,repeated,intensity,tier,review,crossDelay,extraDelay,fee,chased};
}
// R67 game-only response classification. A first speed episode or its
// in-place upgrade is one episode, not evidence for a multi-car challenge.
function r67HeavyEligible(rows=[],c={}){
 if(!c.r65Chasing)return false;
 const fled=rows.some(r=>r.code==='hitAndRun'&&r.plotEvidence);
 const departed=rows.some(r=>['refusal','escape'].includes(r.code)&&r.r65Confirmed);
 const renewed=rows.some(r=>r.code==='escape'&&r.r65Confirmed);
 const serious=rows.filter(r=>r.severity==='major'&&(
   ['red','wrong','fast','priority','crosswalk','line','danger','parking','horn'].includes(r.code)||
   ['hit','pedestrianHit','cyclistHit'].includes(r.code)&&(r.actualImpact||r.r92HardContact)));
 return fled||rows.some(r=>r.code==='refusal'&&r.r65Confirmed&&r.r91Refusal)&&Number.isInteger(c.r91RefusalRow)||departed&&serious.length>=2||renewed&&serious.length>=1||
  (departed||!!c.refusalMarked)&&(c.r75FlightMotion||0)>=9;
}
// R69: stagger only the presentation of additional virtual cars. The
// first responder retains R68 timing; a genuine stop/inspection can
// finish at any moment. Calibrated against the R68 browser scene.
// Higher confirmed game score shortens the staging interval; no score,
// clock or difficulty setting can lock input or end the drive.
function r69ScenePacing(rows=[],c={}){
 const profile=r66ChallengeProfile(rows,c);
 if(!r67HeavyEligible(rows,c))return profile;
 const severity=Math.max(0,Math.min(1,(profile.points-49)/22));
 const beat=2.4-1.2*severity;
 return {...profile,crossDelay:profile.crossDelay+beat,extraDelay:profile.extraDelay+beat+.8};
}
const r67LowSpeed=v=>Math.abs(v)<=2/3.6+1e-7;
const r67BlockedHold=.35;
function r67ReviewDuration(profile,kind){return ['boxed','immobile'].includes(kind)?Math.max(2.35,profile.review-1.15):profile.review;}
const R92_RULE=Object.freeze({speedRatio:1.5,speedSeconds:3,wrongSeconds:2,wrongMetres:20,minorWindow:30,minorCount:3,dispatchSeconds:5,backupSeconds:5,refusalSeconds:10,accelSeconds:2,accelGain:10,accelRatio:1.2,departureMetres:3,departureSeconds:.35,hardImpact:14.4,cutWindow:10});
// R99: an independently tunable profile for the *fictional game*. The
// immutable R93 beginner archive remains available. Keep the original
// eligibility and score/penalty thresholds separate from cinematic pacing.
const R99_BEGINNER=Object.freeze({
 name:'beginner',cooperateSeconds:1.8,localResponseSeconds:2.8,
 maxUnits:3,gateEntryScale:1,gateSqueeze:1,thirdMotionSeconds:14,
 turnReplanSeconds:1.2,gateLeaveDistance:115
});
const r35Enforcement=(()=>{
 const RESET_SEC=3;
 let owner=null,candidate=null,pass=null,trail=[],lastTrail=null,r92CutOwner=null,r92CutPending=null;
 // R40 support is a real scene vehicle with collision envelope. It is
 // allocated only on a serious/repeated moving case, never during sightseeing.
 let support=null,supportCar=null,supportLights=null;
 let r62Extra=null,r62ExtraCar=null;
 // R47: a visible game contest meter. Pressure is accumulated only by
 // actual nearby opponents, never a countdown that disables steering.
 function contest(c){return c.contest||(c.contest={pressure:0,peak:0,moving:0,near:0,duels:0,phase:'tail',lastPhase:'',attempts:0});}
 function accountContest(c,unit,speed,dt){
  const k=contest(c),stats=pursuitStats();
  if(speed>2){k.moving+=dt;stats.activeSeconds=(stats.activeSeconds||0)+dt;}
  const phase=c.stage;
  if(phase!==k.lastPhase){
   if(['pass','block','checkpoint','escort'].includes(phase)){k.duels++;stats.duels=(stats.duels||0)+1;}
   k.lastPhase=phase;
  }
  if(c.stopOrder){k.pressure=100;return k;}
  if(unit&&unit.dist<22&&speed>2){
   k.near+=dt;
   const boost=(phase==='block'||phase==='checkpoint'?1.42:phase==='pass'?1.3:1)*r53Tune().pressure;
   const strength=unit.dist<10?9.5:unit.dist<16?7.5:3.8;
   k.pressure=min(100,k.pressure+dt*strength*boost*(support?1.18:1)*(c.round>1?1.18:1));
  }else{k.near=max(0,k.near-dt);k.pressure=max(0,k.pressure-dt*(unit?1.8:6));}
  k.peak=max(k.peak,k.pressure);stats.peakPressure=max(stats.peakPressure||0,k.peak);
  return k;
 }
 function contestReady(c){const k=contest(c),t=r53Tune();return c.refusalMarked&&c.roundAge>=t.minimum&&k.pressure>=99.5&&k.near>=2;}
 function resetContest(c){delete c.r49Front;c.r54Boxed=false;delete c.r49FrontTried;const k=contest(c);k.pressure=0;k.near=0;k.lastPhase='';k.attempts++;c.sideDuel=0;}
 // R53: explicit arcade challenge window. It is a timing button in
 // the fictional game only: no new steering or real-world driving rule.
 // Continuous interpolation of previous tested response profiles. The
 // game uses measured exposure, not visible rank, to choose pacing.
 const R58_TUNE=[
  {pressure:.85,minimum:18,pass:8,reinforce:6},
  {pressure:.92,minimum:18,pass:7,reinforce:5},
  {pressure:1.06,minimum:15,pass:5.8,reinforce:2.8},
  {pressure:1.18,minimum:12,pass:4,reinforce:1.5}];
 // R93: fictional chase pacing; no evidence, penalty or capture threshold changes.
 // First encounter keeps an opening; actual pursuit time and repeated breaks
 // raise the middle/late pressure without locking the player's controls.
 function r93Pace(c){
  if(!c?.r65Chasing||c.done)return {beat:0,accel:6,gap:8.2,cap:0,lane:.58,pass:1,entry:1,third:0};
  const elapsed=max(0,trip.time-(c.r92FlightAt??c.r65ChaseAt??trip.time)),repeat=max(0,(c.round||1)-1,c.r93Breaks||0);
  const blend=sat((elapsed-10)/32+min(2,repeat)*.22,0,1),beat=elapsed>=42||repeat>=2?3:elapsed>=12||repeat>=1?2:1;
  return {beat,accel:6.7+1.0*blend,gap:7.8-.65*blend,cap:1.2+1.8*blend,lane:.66+.12*blend,pass:.91-.13*blend,entry:.87-.08*blend,third:blend};
 }
 function r53Tune(){
  const x=pursuitStats(),c=trip.flags.r35Case,score=Math.max(c?.refusalMarked&&c.severe?2:0,Number(x.riskScore)||0),n=sat(Math.log2(1+score)-.8,0,3),i=Math.min(2,Math.floor(n)),t=n-i,a=R58_TUNE[i],b=R58_TUNE[i+1];
  const base=Object.fromEntries(Object.keys(a).map(k=>[k,mix(a[k],b[k],t)]));
  if(!c?.r65Chasing)return base;
  const pace=r93Pace(c);return {...base,pressure:base.pressure*(1.08+.10*pace.third),minimum:max(11,base.minimum*(.96-.07*pace.third)),pass:base.pass*pace.pass};
 }
 // R55: the former click-to-escape shortcut is retired. Outcomes now
 // depend solely on physical driving; historic challenge records remain.
 function rallyAvailable(){return false;}
 function rally(){return false;}
 function contestPresentation(c){
  // Do not render challenge diagnostics, even during capture or on reload.
  const b=document.getElementById('impoundBanner'),panel=document.getElementById('r47Contest');
  if(b)delete b.dataset.r47;
  if(panel){panel.hidden=true;delete panel.dataset.r51Heat;delete panel.dataset.r53Level;}
  for(const id of ['r47ContestLabel','r47ContestDetail','r53HeatLabel']){const e=document.getElementById(id);if(e)e.textContent='';}
  const btn=document.getElementById('r47ContestAction');if(btn){btn.hidden=true;btn.disabled=true;}
 }
 function r62ClearExtra(){if(r62ExtraCar){r84FinishReveal(r62ExtraCar);r62ExtraCar.root.visible=false;r68CarMotion(r62ExtraCar,0,0,0);}r62Extra=null;}
 function r68ClonePatrol(){
  const root=supportCar.root.clone(true),src=[],dst=[];supportCar.root.traverse(o=>src.push(o));root.traverse(o=>dst.push(o));
  const map=new Map(src.map((o,i)=>[o,dst[i]])),ref=o=>map.get(o);
  // Never clone the *live* screen-door material of a cruiser that is
  // still arriving. Its shader uniforms belong to the source slot and
  // a second reveal would nest that shader extension. Share the authored
  // materials and geometry instead, with independent reveal intervals.
  const sourceReveal=r84Reveals.get(supportCar.root);
  for(const rec of sourceReveal?.layer.source||[]){
   const copy=ref(rec.o);if(copy){copy.material=rec.mat;copy.castShadow=rec.cast;}
  }
  // Shared geometry/materials; independent wheel nodes and brake lights.
  return {root,shell:ref(supportCar.shell),wheels:supportCar.wheels.map(w=>({...w,joint:ref(w.joint),m:ref(w.m)})),brake:supportCar.brake.map(ref),blink:supportCar.blink.map(a=>a.map(ref))};
 }
 function clearFrontSupport(){if(supportCar){r84FinishReveal(supportCar);supportCar.root.visible=false;r68CarMotion(supportCar,0,0,0);}support=null;}
 function clearSupport(){clearFrontSupport();r62ClearExtra();}
 function r62ExtraPose(){return r62Extra&&r62ExtraCar?.root.visible?r62Extra:null;}
 // A third reusable, lightweight virtual patrol enters the fictional scene
 // from a different lane. Never instantiate a vehicle on the player or
 // disable inputs. On constrained map sections wait for valid road space.
 function r62Reinforcement(p,c,g,dt){
  if(!r67HeavyEligible(trip.infractions,c)||!support||!g||c.done)return;
  if(!r62Extra&&(c.r75Quiet>0||c.r75ExtraRound===c.round||trip.time-(c.r65ChaseAt??trip.time)<r69ScenePacing(trip.infractions,c).extraDelay||
   !trip.infractions.some(r=>r.code==='hitAndRun'&&r.plotEvidence)&&
   (c.r75FlightMotion||0)<(c.round>1?9:R99_BEGINNER.thirdMotionSeconds)))return;
  if(['review','front-lock','terminal-close','terminal-wait'].includes(c.stage))return;
  const list=cars(p).filter(o=>o.id!=='r62extra');
  const clear=q=>safePose(q)&&trafficClearPose(q,list)&&carContactDepth(q,p)<=0&&
   carContactDepth(q,impoundScene)<=0&&carContactDepth(q,support)<=0&&
   !r45Fixtures(q,4).some(o=>fixtureContactDepth(q,o)>0);
  if(r62Extra&&Math.hypot(p.x-r62Extra.x,p.s-r62Extra.s)>105){r62ClearExtra();delete c.r75ExtraRound;}
  if(!r62Extra){
   if(r84Level(c)===1||(c.r62Retry||0)>trip.time)return;
   c.r62Retry=trip.time+.5;
   // Authored game entrances on the mapped road; respect valid lanes and traffic.
   // On a clear virtual straight the third NPC approaches as a side rival
   // instead of duplicating the stopped front car. Otherwise keep the
   // authored distant entry. Every candidate still uses the same collision checks.
   const sideEntry=g.passable&&opposingClear(p,list,g.a,35);
   for(const off of (sideEntry?[-34,-46,-60,96,108,84]:[96,108,84,-34,-46,-60])){
    const m=g.m+g.dir*off;if(m<g.lo+4||m>g.hi-4)continue;
    const q=pose(g,m,1);
    if(off>0)q.a+=PI;
    if(Math.hypot(q.x-p.x,q.s-p.s)<20||!r84ArrivalClear(p,q)||!clear(q)||!r74MotionClear(p,'reinforcement',null,q,true))continue;
    if(!r62ExtraCar){
     // Shared mesh/texture references; no new GPU geometry or textures.
     r62ExtraCar=r68ClonePatrol();scene.add(r62ExtraCar.root);
    }
    r62Extra={...q,key:g.key,dir:g.dir,m,lane:1,sign:off>0?-1:1,v:0,r93Role:off<0?'side':'approach'};
    r62ExtraCar.root.visible=true;positionCar(r62ExtraCar,q.x,q.s,q.a);r68CarMotion(r62ExtraCar,0,0,0);r84Reveal(r62ExtraCar,p,q);
    c.r62ReinforcedAt=trip.time;c.r75ExtraRound=c.round;audit('r93-third-arrived',p,{role:r62Extra.r93Role,level:r84Level(c)});return;
   }
   // When the side slot cannot enter the current authored corridor, it
   // may occupy one of the map's existing scripted A/B approach marks.
   // A guarded scene stays physically present until its corridor is met.
   const marks=[
    {key:'loop',lo:12,hi:loopR26.length-12,m:loopR26.length-62,dir:-1,junction:'A'},
    {key:'bridge',lo:-12.56,hi:212,m:169,dir:-1,junction:'A'},
    {key:'hill',lo:145,hi:911,m:664,dir:-1,junction:'B'},
    {key:'loop',lo:12,hi:loopR26.length-12,m:64,dir:1,junction:'B'}
   ].map(h=>({...h,q:pose(h,h.m)})).map(h=>({...h,d:Math.hypot(h.q.x-p.x,h.q.s-p.s)}))
    .filter(h=>h.d>55&&h.d<125).sort((a,b)=>a.d-b.d);
   for(const h of marks){
    const q=h.q;if(!r84ArrivalClear(p,q)||!clear(q)||!r74MotionClear(p,'reinforcement',null,q,true))continue;
    if(!r62ExtraCar){r62ExtraCar=r68ClonePatrol();scene.add(r62ExtraCar.root);}
    r62Extra={...q,key:h.key,dir:h.dir,m:h.m,lane:0,sign:1,v:0,r93Role:'junction',role:'junction',r99Junction:h.junction};
    r62ExtraCar.root.visible=true;positionCar(r62ExtraCar,q.x,q.s,q.a);r68CarMotion(r62ExtraCar,0,0,0);r84Reveal(r62ExtraCar,p,q);
    c.r75ExtraRound=c.round;c.r62ReinforcedAt=trip.time;
    audit('r99-junction-slot',p,{junction:h.junction,distance:h.d,unit:'extra'});return;
   }
   return;
  }
  const u=r62Extra;
  if(u.r80Local&&(c.r80Still||0)>=.5){u.v=0;return;}
  if(u.r80Local)delete u.r80Local;

  if(g.key===u.key&&g.dir!==u.dir){
   // The position/heading does not change here: only the coordinate
   // convention changes after an actual player turn.
   const h=frame(u);if(h&&h.key===g.key){
    u.m=h.m;u.dir=g.dir;u.lane=closestLane({...g,m:h.m},u).lane;u.sign=cos(angleDiff(u.a,pose(g,h.m,u.lane).a))>=0?1:-1;
    u.r93Role=u.sign===1?'side':'approach';u.role=u.r93Role;
    audit('r99-third-route-reassigned',p,{road:g.key,dir:g.dir,slot:u.r93Role});
   }
  }
  if(g.key!==u.key||g.dir!==u.dir){
   // A local side participant follows previously sampled *game* marks
   // through a road handoff when there is a swept valid path. A different
   // junction guard may keep its authored location instead of warping.
   const d=Math.hypot(u.x-p.x,u.s-p.s);
   if(!u.r99Junction&&d<65&&d>7&&abs(p.v)>1.2){
    let best=-1,err=Infinity;for(let i=0;i<trail.length;i++){const q=trail[i],n=Math.hypot(q.x-u.x,q.s-u.s);if(n<err){best=i;err=n;}}
    if(best>=0&&err<8){
     const t=trail[min(trail.length-1,best+3)],dx=t.x-u.x,ds=t.s-u.s,dist=Math.hypot(dx,ds);
     if(dist>.06){
      const v=toward(Math.abs(u.v||0),min(17,max(2,abs(p.v)+2)),dt*4),k=min(dist,v*dt)/dist,
       q={x:u.x+dx*k,s:u.s+ds*k,a:u.a+angleDiff(Math.atan2(-dx,ds),u.a)*min(1,dt*3)};
      if(clear(q)&&r74MotionClear(p,'reinforcement',u,q)){
       const turn=angleDiff(q.a,u.a)/max(.001,dt);Object.assign(u,q,{v});positionCar(r62ExtraCar,q.x,q.s,q.a);r68CarMotion(r62ExtraCar,v,turn,dt);
       const h=frame(u);if(h&&h.key===g.key){u.key=h.key;u.dir=g.dir;u.m=h.m;u.lane=closestLane({...g,m:h.m},u).lane;u.sign=cos(angleDiff(u.a,pose(g,u.m,u.lane).a))>=0?1:-1;u.r93Role=u.sign===1?'side':'approach';
        audit('r99-third-route-reassigned',p,{road:g.key,dir:g.dir,slot:u.r93Role});}
       return;
      }
     }
    }
   }
   u.v=0;r68CarMotion(r62ExtraCar,0,0,dt);return;
  }
  if(u.r93Role==='junction'){u.r93Role=u.sign===1?'side':'approach';u.role=u.r93Role;delete u.r99Junction;}
  const gap=Math.hypot(u.x-p.x,u.s-p.s),pace=r93Pace(c),along=(g.m-u.m)*g.dir;
  const side=u.r93Role==='side'&&u.sign===1&&g.passable&&opposingClear(u,list,g.a,35)&&abs(p.v)>2;
  const lane=side?toward(u.lane,1,dt*.45):u.r93Role==='side'?toward(u.lane,0,dt*.42):u.lane;
  const target=side?min(23+pace.cap,max(0,abs(p.v)+(along-3.5)*.8)):u.r93Role==='side'?min(21,max(0,abs(p.v)+(along-14)*.7)):gap<10.5?0:Math.min(11+pace.third*2,(gap-10.5)*.62);
  const v=toward(u.v,target,dt*(4.2+pace.third*.7)),m=sat(u.m+u.sign*g.dir*v*dt,g.lo,g.hi),q=pose(g,m,lane);
  if(u.sign<0)q.a+=PI;
  if(r74MotionClear(p,'reinforcement',u,q)&&clear(q)&&clear({x:mix(u.x,q.x,.5),s:mix(u.s,q.s,.5),a:u.a+angleDiff(q.a,u.a)*.5})){
   const turn=angleDiff(q.a,u.a)/max(.001,dt);Object.assign(u,q,{m,v,lane});
   if(side&&abs(along)<8&&abs(lane-1)<.16&&!u.r93SideSeen){u.r93SideSeen=true;audit('r93-side-pressure',p,{gap:along,role:'side'});}positionCar(r62ExtraCar,q.x,q.s,q.a);r68CarMotion(r62ExtraCar,v,turn,dt);
  }else{u.v=0;r68CarMotion(r62ExtraCar,0,0,dt);}
 }
 function r80Units(p){
  return [['primary',impoundScene.active&&impoundCar.root.visible?impoundScene:null],
   ['support',support?.active&&supportCar?.root.visible?support:null],['extra',r62ExtraPose()]]
   .filter(([,q])=>q).map(([id,q])=>({id,q,...relative(p,q,p.a),dist:Math.hypot(p.x-q.x,p.s-q.s)}));
 }
 function r80LocalThird(p,c,g){
  if(!c.r65Chasing||!c.severe||c.done||!support||c.r75Quiet>0||!r67LowSpeed(p.v)||
     (c.r80Still||0)<5||['review','front-lock'].includes(c.stage)||(c.r80ExtraRetry||0)>trip.time)return false;
  const extra=r62ExtraPose();
  if(extra){
   const remote=Math.hypot(p.x-extra.x,p.s-extra.s)>90;
   if(!remote||relative(p,extra,p.a+(external?0:yaw)).f>=0||(c.r80Still||0)<8)return false;
   r62ClearExtra();
  }
  const units=r80Units(p);
  const local=units.filter(o=>o.dist<32).sort((a,b)=>a.dist-b.dist);
  const needsPartner=!!c.r83PatrolAt&&local.length===1&&(c.r80Still||0)>=8;
  if(c.stage==='terminal-close'&&!needsPartner)return false;
  // The extra is a fallback for a genuinely stopped chase whose original
  // patrols cannot transfer through the selected branch. No extra simply
  // for a voluntary short pause or an open, moving play state.
  if(!needsPartner&&units.some(z=>z.dist<25)&&(c.r80Still||0)<12)return false;
  if(captureCandidate(p,c)||r80ProofPending(c))return false;
  c.r80ExtraRetry=trip.time+1;
  const list=cars(p),options=[];
  const add=(q,h)=>{
   const d=Math.hypot(q.x-p.x,q.s-p.s);
   if(d<10||d>26||!r84ArrivalClear(p,q)||!safePose(q)||!trafficClearPose(q,list)||!r74MotionClear(p,'reinforcement',null,q,true))return;
   if(units.some(z=>carContactDepth(q,z.q)>0||Math.hypot(q.x-z.q.x,q.s-z.q.s)<5))return;
   const z=relative(p,q,p.a);
   const wrongApproach=needsPartner&&Math.sign(z.f)===Math.sign(local[0].f);
   options.push({q,h,score:d+abs(z.l)*.3+(wrongApproach?30:0)});
  };
  if(g)for(const d of [12,-12,17,-17,22,-22])for(const lane of [0,1,.5]){
   const m=g.m+g.dir*d;if(m<g.lo+2||m>g.hi-2)continue;
   const q=pose(g,m,lane);add(q,{...g,m,lane});
  }
  for(const d of [12,16,20,25])for(const f of [-1,1])for(const l of [0,-2.05,2.05,-4.1,4.1]){
   const q={x:p.x-f*d*sin(p.a)+l*cos(p.a),s:p.s+f*d*cos(p.a)+l*sin(p.a),a:p.a};
   const h=frame(q);add(q,h?{...h,lane:closestLane(h,q).lane}:null);
  }
  options.sort((a,b)=>a.score-b.score);if(!options.length)return false;
  const {q,h}=options[0];
  if(!r62ExtraCar){r62ExtraCar=r68ClonePatrol();scene.add(r62ExtraCar.root);}
  r62Extra={...q,key:h?.key??'',dir:h?.dir??1,m:h?.m??0,lane:h?.lane??0,sign:1,v:0,r80Local:true};
  r62ExtraCar.root.visible=true;positionCar(r62ExtraCar,q.x,q.s,q.a);r68CarMotion(r62ExtraCar,0,0,0);r84Reveal(r62ExtraCar,p,q);
  c.r75ExtraRound=c.round;c.r62ReinforcedAt=trip.time;if(c.stage==='search')c.stage='tail';
  return true;
 }
 function supportPose(){return support&&support.active?{...support,root:supportCar.root}:null;}
 window.r40SupportPolicePose=supportPose;
 function makeSupport(){
  if(supportCar)return supportCar;
  const car=sedan(scene,paint(0xe6e9e5));driverModel(car,false);
  for(const d of [-1,1]){
   box(car.shell,policeBlack,0,.44,2.345*d,1.54,.42,.27);
   box(car.shell,policeBlack,d*.96,.44,.05,.04,.38,3.65);
   plane(car.shell,label('京都府警察','#181c22','#f5f5ee',340,68,42),d*.985,.706,-.14,1.54,.25,d*PI/2);
  }
  box(car.shell,0x1f2932,0,1.539,0,1.18,.085,.44);
  const red=unlit(0xff2932),blue=unlit(0x2e8eff),rOff=unlit(0x521218),bOff=unlit(0x162b4d);
  supportLights={red,blue,rOff,bOff,
   a:box(car.shell,red,-.34,1.615,-.02,.38,.125,.26),
   b:box(car.shell,blue,.34,1.615,-.02,.38,.125,.26)};
  supportLights.a.name='r62-red';supportLights.b.name='r62-blue';
  car.root.visible=false;supportCar=car;return car;
 }
 // R102: fictional accident arrival staging, separate from R92 evidence and
 // the saved beginner chase controller. One second of distant siren, then
 // a real moving cruiser enters on a clear lane. A stationary investigation
 // starts no earlier than three seconds after the measured accident.
 const R102_ARRIVAL=Object.freeze({entryAfter:1.05,nearAfter:3,deadline:5,nearDistance:21,deferNearUntil:2.5});
 const r102Elapsed=c=>max(0,trip.time-c.r102Arrival.at);
 function r102IncomingPose(p){
  const c=trip.flags.r35Case,a=c?.r102Arrival;
  if(!a||c.done||a.entryAt!==undefined||impoundScene.active||c.stage==='review')return null;
  const elapsed=r102Elapsed(c),d=mix(78,44,sat(elapsed/R102_ARRIVAL.entryAfter));
  // A presentation-only distant sound position; no invisible collision
  // body, no remote stop order and no invented gameplay evidence.
  return {x:p.x+sin(p.a)*d,s:p.s-cos(p.a)*d,incoming:true,gainFade:sat(elapsed/.50)};
 }
 function r102EntryPending(c){
  return c?.r102Arrival&&c.r102Arrival.entryAt===undefined&&r102Elapsed(c)<R102_ARRIVAL.deadline;
 }
 function r102EarlyReview(c){
  return c?.r102Arrival&&r102Elapsed(c)<R102_ARRIVAL.nearAfter;
 }
 function r102MarkArrival(p,c){
  const a=c?.r102Arrival;if(!a||a.nearAt!==undefined||!impoundScene.active)return;
  if(a.entryAt===undefined)r102RecordEntry(p,c);
  const elapsed=r102Elapsed(c),distance=Math.hypot(impoundScene.x-p.x,impoundScene.s-p.s),near=localPatrol(p,R102_ARRIVAL.nearDistance);
  // Independent physical proximity timestamp: a player deliberately
  // reversing toward the approaching cruiser may reach it sooner than
  // the ordinary 3–5s scene. Do not mislabel the minimum review beat
  // as a measured physical distance crossing.
  if(near&&a.physicalAt===undefined){
   a.physicalAt=trip.time;
   audit('r102-accident-first-proximity',p,{elapsed,distance:near.dist,unit:near.id,deadlineMet:elapsed<=R102_ARRIVAL.deadline});
  }
  if(elapsed>=R102_ARRIVAL.nearAfter&&near){
   a.nearAt=trip.time;
   audit('r102-accident-local-arrival',p,{elapsed,physicalElapsed:a.physicalAt-a.at,distance:near.dist,unit:near.id,entryElapsed:a.entryAt-a.at,deadlineMet:elapsed<=R102_ARRIVAL.deadline});
  }else if(elapsed>R102_ARRIVAL.deadline&&!a.late){
   a.late=true;audit('r102-accident-approach-obstructed',p,{elapsed,distance,note:'physical traffic and road clearance respected'});
  }
 }
 function r102RecordEntry(p,c){
  const a=c.r102Arrival;if(!a||a.entryAt!==undefined)return;
  a.entryAt=trip.time;
  const z=relative(p,impoundScene,p.a);
  audit('r102-accident-cruiser-entry',p,{elapsed:r102Elapsed(c),distance:Math.hypot(impoundScene.x-p.x,impoundScene.s-p.s),behind:z.f<0,cruiserSpeed:abs(impoundScene.v)*3.6,pose:[impoundScene.x,impoundScene.s]});
 }
 // R68 presentation easing for visible game NPC cars. The mesh root remains
 // at the exact collision pose. The shell load is cosmetic only.
 const r68Visual=new WeakMap();
 function r68CarMotion(car,v,turn,dt){
  if(!car?.shell)return;
  let q=r68Visual.get(car);
  if(!q||!dt){q={v,acc:0,yaw:0};r68Visual.set(car,q);}
  const t=min(.08,max(0,dt)),k=1-Math.exp(-t/.16);
  q.acc=mix(q.acc,t?sat((v-q.v)/t,-5,5):0,k);q.yaw=mix(q.yaw,sat(turn,-1.4,1.4),k);q.v=v;
  car.shell.rotation.x=sat(q.acc*.004,-.020,.020);
  car.shell.rotation.z=sat(-q.yaw*min(abs(v),5)*.0035,-.022,.022);
  moveCar(car,v,sat(q.yaw*.29,-.42,.42),v<.5||q.acc<-1.2,0,dt);
 }
 function r68SupportPose(q,v,dt){
  if(r84Pinned(support)||!r74MotionClear(state,'support',support,q)){support.v=0;return false;}
  const turn=dt?angleDiff(q.a,support.a)/dt:0;
  Object.assign(support,q,{v});positionCar(supportCar,q.x,q.s,q.a);
  r68CarMotion(supportCar,v,turn,dt);return true;
 }
 function renderSupport(p){
  if(impoundScene.active&&impoundScene.phase!=='evaded'&&impoundScene.phase!=='idle')r84RenderReveal(impoundCar,p,impoundScene);
  if(support)r84RenderReveal(supportCar,p,support);
  if(r62Extra)r84RenderReveal(r62ExtraCar,p,r62Extra);
  if((!support&&!r62ExtraPose())||!supportCar)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const blink=sin(p.time*tau*1.25+2)>0,l=supportLights;
  l.a.material=reduced||blink?l.red:l.rOff;l.b.material=reduced||!blink?l.blue:l.bOff;
  if(r62ExtraPose()){r62ExtraCar.root.getObjectByName('r62-red').material=l.a.material;r62ExtraCar.root.getObjectByName('r62-blue').material=l.b.material;}
 }
 function supportClear(q,p,list){
  return safePose(q)&&trafficClearPose(q,list)&&r74MotionClear(p,'support',null,q,true)&&
   carContactDepth(q,p)<=0&&(!impoundScene.active||carContactDepth(q,impoundScene)<=0)&&
   Math.hypot(q.x-p.x,q.s-p.s)>5.7;
 }
 // R60: a fictional, preplaced arcade encounter for the confirmed
 // accident-departure story. Use only existing drivable game geometry,
 // the ordinary collision bodies and inspection animation; no invisible
 // wall, change to controls or time-based loss of the game.
 // Pacing belongs to the fictional game encounter. The original
 // primary pursuit speed remains in policeStep.
 function r84Level(c){
  const elapsed=trip.time-(c.r84WaveAt??c.r65ChaseAt??trip.time);
  return min(3,max(c.r83Alert||1,elapsed>=46?3:elapsed>=20?2:1,(c.r93Breaks||0)>=2?3:(c.r93Breaks||0)>=1?2:1));
 }
 // A vehicle already inside the driver's visible foreground cannot be
 // an arrival candidate. Distant arrivals have room to reveal safely.
 function r84ArrivalClear(p,q){
  const d=Math.hypot(q.x-p.x,q.s-p.s);
  const horizon=74+min(24,abs(p.v)*1.35);
  if(d>=horizon)return true;
  const view=p.a+(external?0:yaw);
  const z=relative(p,q,view);
  if(z.f< -max(7,d*.27))return true;
  if(d<10)return false;
  const y=(gradeY(-p.x)+garageDepth(-p.x,p.s))+1.25;
  // Check solid building/terrain occlusion, not just road membership.
  for(const t of [.2,.35,.5,.65,.8]){
   const x=mix(p.x,q.x,t),s=mix(p.s,q.s,t);
   const eye=mix(y,gradeY(-q.x)+garageDepth(-q.x,q.s)+1.5,t);
   if(gradeY(-x)>eye+.18||!r45Solid.walkerClear(x,eye,-s,.24))return true;
  }
  return false;
 }
 const r84Reveals=new WeakMap();
 // A visual fade belongs to an arrival, not a logical pursuit role.
 // Any body already participating near the player must be full opaque,
 // including after a slot transfer/recontact or a reused dormant slot.
 function r84FinishReveal(car){
  if(!car?.root)return;
  const item=r84Reveals.get(car.root);
  if(item?.pending||item?.layer.alwaysFog){
   item.pending=false;item.layer.alwaysFog=false;
   r79StreamFade.set(item.layer,0,1);
  }
 }
 function r84Reveal(car,p,q,incidentEntry=false){
  if(!context)return;
  const dist=Math.hypot(q.x-p.x,q.s-p.s),near=incidentEntry?12:45;
  if(dist<near){r84FinishReveal(car);return;}
  let item=r84Reveals.get(car.root);
  if(!item){
   const lights=new Set([...car.brake,...car.blink.flat(),...impoundBeacons,...impoundHalos,supportLights?.a,supportLights?.b]);
   const layer=r79StreamFade.prepare(car.root,true,o=>!lights.has(o)&&!/^r62-(red|blue)$/.test(o.name));
   item={layer};r84Reveals.set(car.root,item);
  }
  item.at=trip.time;item.duration=incidentEntry?.9:1.55;item.near=near;item.pending=true;item.layer.alwaysFog=true;
  // Distant arrivals have a visible silhouette before their beacons
  // draw; never show only a light atop a fully discarded collider.
  r79StreamFade.set(item.layer,0,.4);
 }
 function r84RenderReveal(car,p,q){
  if(!car?.root)return;
  // This is invoked only for a live physical slot. A reused/reattached
  // body must remain in the real scene; dormant/evaded slots never enter.
  const root=car.root;
  if(root.parent!==scene){scene.add(root);r84FinishReveal(car);}
  if(!root.visible){r84FinishReveal(car);root.visible=true;}
  const item=r84Reveals.get(root);
  if(!item?.pending)return;
  const dist=Math.hypot(q.x-p.x,q.s-p.s);
  const t=trip.time<item.at?1:sat((trip.time-item.at)/item.duration);
  if(t>=1||dist<(item.near??45)){r84FinishReveal(car);return;}
  r79StreamFade.set(item.layer,0,mix(.4,1,ease(t)));
 }
 // Read-only on-demand QA evidence, not part of the normal render loop.
 // Counts actual meshes and original/variant materials, not just roots.
 function r100PatrolVisualEvidence(){
  const camera=driverCam,frustum=new T.Frustum();
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  return [
   {id:'primary',car:impoundCar,unit:impoundScene.active&&impoundScene.phase!=='evaded'&&impoundScene.phase!=='idle'?impoundScene:null},
   {id:'support',car:supportCar,unit:support},
   {id:'reinforcement',car:r62ExtraCar,unit:r62Extra}
  ].map(({id,car,unit})=>{
   if(!car)return {id,active:!!unit,exists:false};
   const root=car.root,item=r84Reveals.get(root),fade=item?.layer?.lastHi??1;
   root.updateWorldMatrix(true,true);
   const totals={meshes:0,bodyMeshes:0,visibleBodyMeshes:0,frustumBodyMeshes:0,fadeVariants:0,foreignVariants:0,nestedVariants:0,invalidMaterials:0,zeroDraws:0,hiddenAncestors:0};
   const own=new Map((item?.layer.source||[]).map(rec=>[rec.o,rec]));
   root.traverse(o=>{
    if(!o.isMesh)return;
    totals.meshes++;
    if(car.brake.includes(o)||car.blink.some(a=>a.includes(o))||impoundBeacons.includes(o)||/^r62-(red|blue)$/.test(o.name)||o===supportLights?.a||o===supportLights?.b)return;
    totals.bodyMeshes++;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    if(mats.some(m=>!m||m.visible===false||m.opacity<=.002))totals.invalidMaterials++;
    const shaderKeys=mats.map(m=>String(m?.customProgramCacheKey?.()||''));
    if(shaderKeys.some(k=>k.includes('r96-opaque-fade'))) {
      totals.fadeVariants++;if(!own.get(o)?.variant||own.get(o).variant!==o.material)totals.foreignVariants++;
      if(shaderKeys.some(k=>(k.match(/r96-opaque-fade/g)||[]).length>1))totals.nestedVariants++;
    }
    const geo=o.geometry,n=geo?.index?.count??geo?.attributes?.position?.count??0;
    if(!n||geo?.drawRange?.count===0)totals.zeroDraws++;
    let shown=true;for(let a=o;a;a=a.parent)if(!a.visible){shown=false;break;}
    if(!shown){totals.hiddenAncestors++;return;}
    if(!o.layers.test(camera.layers)||!n||!mats.some(m=>m&&m.visible!==false&&m.opacity>.002))return;
    totals.visibleBodyMeshes++;
    if(!o.frustumCulled||frustum.intersectsObject(o))totals.frustumBodyMeshes++;
   });
   return {id,active:!!unit,exists:true,role:unit?.role||unit?.phase||'',uuid:root.uuid,rootVisible:root.visible,inScene:root.parent===scene,
    position:root.position.toArray(),scale:root.scale.toArray(),distance:unit?Math.hypot(state.x-unit.x,state.s-unit.s):null,
    fade,fadePending:!!item?.pending,...totals};
  });
 }
 function r84Pinned(q,p=state){
  if(!q?.r84Pinned)return false;
  if(Math.hypot(q.x-p.x,q.s-p.s)>124){delete q.r84Pinned;return false;}
  return true;
 }
 function r84Park(unit){
  unit.v=0;unit.r84Pinned=true;unit.r65Turn=null;
 }
 function r60AccidentStory(c){
  return !!(c?.severe&&r67HeavyEligible(trip.infractions,c));
 }
 function r60Roadblock(p,c,g,list){
  if(!r60AccidentStory(c)||!g||support||(c.r60Retry||0)>trip.time)return false;
  c.r60Retry=trip.time+.35;
  // These are scene-placement intervals in the fictional map, not
  // instructions about a real road. Skip any occupied or invalid pose.
  const level=r84Level(c);
  for(const distance of [66,80,94,54]){
   const m=g.m+g.dir*distance;if(m<g.lo+3||m>g.hi-3)continue;
   const openings=(level===1?[.10,.90,.18,.82]:level===2?[.18,.82,.28,.72]:[.28,.72,.18,.82]).map(l=>sat(.5+(l-.5)*R99_BEGINNER.gateSqueeze,0,1));
   for(const lane of openings){
    const base=pose(g,m,lane),q={...base,a:base.a+PI+(lane<.5?.18:-.18)};
    const z=relative(p,q,p.a);
    if(z.f<25||Math.hypot(q.x-p.x,q.s-p.s)<29||!supportClear(q,p,list))continue;

    // Animate into the authored scene mark rather than revealing a fully
    // parked model. Use an eased, swept game-space arc; if it is occupied,
    // retain the original safe pose instead of moving through an object.
    let entry=null;
    launch:for(const offset of [21,17,13])for(const side of lane<.5?[0,1]:[1,0]){
     const sm=m+g.dir*offset;if(sm>g.hi-2||sm<g.lo+2)continue;
     const start=pose(g,sm,side);start.a+=PI;
     if(!r84ArrivalClear(p,start))continue;
     const turn=angleDiff(q.a,start.a),mid=pose(g,m+g.dir*offset*.45,side);
     const at=t=>({...q,x:(1-t)**2*start.x+2*t*(1-t)*mid.x+t*t*q.x,s:(1-t)**2*start.s+2*t*(1-t)*mid.s+t*t*q.s,a:start.a+turn*t*t*(3-2*t)});
     if(Array.from({length:25},(_,j)=>at(j/24)).every(z=>supportClear(z,p,list))){entry={start,mid,end:q,t:0,duration:[0,5.5,4.5,3.7][level]*r93Pace(c).entry*R99_BEGINNER.gateEntryScale};break launch;}
    }
    if(!entry)continue;
    const car=makeSupport(),initial=entry.start;
    support={...initial,active:true,m,key:g.key,dir:g.dir,lane,v:0,caseRound:c.round,role:'r60-cross',originA:q.a,r65Turn:null,r68Entry:entry};
    car.root.visible=true;positionCar(car,initial.x,initial.s,initial.a);r68CarMotion(car,0,0,0);r84Reveal(car,p,initial);
    c.r60BlockAt=trip.time;c.r60BlockCount=(c.r60BlockCount||0)+1;c.supportDispatched=true; audit('r93-gate-entry',p,{lane,distance,level,entrySeconds:entry.duration});
    // Keep the second visible car across the road instead of making
    // both cruisers follow in a line. The rear unit keeps its own path.
    if(['tail','pass','block','escort','checkpoint'].includes(c.stage)&&relative(p,impoundScene,p.a).f<0){
     c.stage='tail';delete c.passLane;delete c.blockLane;c.sideDuel=0;
    }
    flash('前方道路有警车',1.2);return true;
   }
  }return false;
 }
 // R93: a crossed authored game gate becomes a moving support again.
 // A breakthrough needs previous forward encounter and a real nearby pass.
 // The same model turns only along collision-checked poses; if a lane is
 // too narrow, it advances slowly toward a valid turning space.
 function r93GatePass(p,c,g){
  if(!c.r65Chasing||!support||support.role!=='r60-cross'||!g)return false;
  const h=frame(support),z=relative(p,support,p.a),d=Math.hypot(p.x-support.x,p.s-support.s);
  if(!h||g.key!==support.key||g.dir!==support.dir)return false;
  const ahead=(h.m-g.m)*g.dir;
  if(ahead>8&&d<100)support.r93Ahead=true;
  if(support.r93Ahead&&d<15)support.r93Near=true;
  if(!support.r93Near||ahead>=-9||z.f>=-7||abs(p.v)<1.2)return false;
  support.role='r93-rejoin';support.r68Entry=null;delete support.r84Pinned;support.v=0;
  support.r93RejoinAt=trip.time;delete support.r93Turn;delete support.r93TurnRetry;
  c.r93Breaks=(c.r93Breaks||0)+1;c.r93GatePassedAt=trip.time;
  audit('r93-gate-passed',p,{distance:d,breaks:c.r93Breaks,role:'support'});
  return true;
 }
 function r93RejoinStep(p,c,g,dt,list){
  if(!c.r65Chasing||support?.role!=='r93-rejoin')return false;
  const u=support,h=frame(u),dist=Math.hypot(u.x-p.x,u.s-p.s);
  if(!h){u.role='tail';return false;}
  const goalDir=g&&g.key===h.key?g.dir:u.dir,road={...h,dir:goalDir};
  const fit=q=>safePose(q)&&trafficClearPose(q,list)&&carContactDepth(q,p)<=1e-6&&carContactDepth(q,impoundScene)<=1e-6&&r74MotionClear(p,'support',u,q);
  if(dist<7){u.v=0;return true;}
  const targetHeading=pose(road,h.m,.5).a;
  if(abs(angleDiff(targetHeading,u.a))<.085){
   u.key=h.key;u.dir=goalDir;u.m=h.m;u.lane=closestLane(road,u).lane;u.role='tail';delete u.r93Turn;u.v=0;
   audit('r93-gate-rejoined',p,{seconds:trip.time-u.r93RejoinAt,distance:dist});return true;
  }
  if(!u.r93Turn&&(u.r93TurnRetry||0)<=trip.time){
   u.r93TurnRetry=trip.time+.45;
   const turns=[{x:u.x,s:u.s,a:u.a},...([.5,.38,.62].map(l=>({...pose(h,h.m,l),a:u.a})))];
   const clear=q=>safePose(q)&&trafficClearPose(q,list)&&carContactDepth(q,p)<=1e-6&&carContactDepth(q,impoundScene)<=1e-6;
   for(const at of turns){
    const rot=angleDiff(targetHeading,at.a),d=Math.hypot(at.x-u.x,at.s-u.s),n=max(1,Math.ceil(d/.18));
    if(!Array.from({length:n+1},(_,i)=>({x:mix(u.x,at.x,i/n),s:mix(u.s,at.s,i/n),a:u.a})).every(clear))continue;
    if(!Array.from({length:19},(_,i)=>({...at,a:at.a+rot*i/18})).every(clear))continue;
    u.r93Turn={x:at.x,s:at.s,a:targetHeading};break;
   }
  }
  const plan=u.r93Turn;
  if(plan){
   const dx=plan.x-u.x,ds=plan.s-u.s,d=Math.hypot(dx,ds),da=angleDiff(plan.a,u.a);
   const q=d>.06?{x:u.x+dx*min(1,dt*1.7/d),s:u.s+ds*min(1,dt*1.7/d),a:u.a}:{x:u.x,s:u.s,a:u.a+sat(da,-dt*1.1,dt*1.1)};
   if(fit(q))r68SupportPose(q,d>.06?min(1.7,d/dt):0,dt);else{u.v=0;delete u.r93Turn;}
   return true;
  }
  // No valid turn here: roll slowly on our own lane. The rear unit never
  // pauses to let a camera beat finish, and the lane remains escapable.
  const lane=closestLane(h,u),m=sat(h.m+h.dir*min(2.8,max(.6,u.v+dt*2))*dt,h.lo,h.hi),q=pose(h,m,lane.lane);
  if(Math.hypot(q.x-u.x,q.s-u.s)<.16&&fit(q))r68SupportPose(q,min(2.8,max(.6,u.v+dt*2)),dt);else u.v=0;
  if(dist>120){u.role='tail';u.key=h.key;u.dir=h.dir;u.m=h.m;u.lane=lane.lane;}
  return true;
 }
 function r60ParkedBlock(p,c,g,dt,list){
  if(support?.role!=='r60-cross')return false;
  const dist=Math.hypot(p.x-support.x,p.s-support.s);
  if(r93GatePass(p,c,g))return r93RejoinStep(p,c,g,dt,list);
  const road=g&&g.key+':'+g.dir;
  const prior=support.key+':'+support.dir;
  const changed=road&&road!==prior&&abs(p.v)>1.3;
  if(changed){if(c.r99RouteCandidate!==road){c.r99RouteCandidate=road;c.r99RouteAge=0;}c.r99RouteAge=(c.r99RouteAge||0)+dt;}
  else{delete c.r99RouteCandidate;c.r99RouteAge=0;}
  if(changed&&c.r99RouteAge>=R99_BEGINNER.turnReplanSeconds&&
     (relative(p,support,p.a).f< -8||dist>40)){
   // Release the authored gate's responsibility, not its physical body.
   // The same visible car rolls/turns on valid poses; a later gate may
   // only be allocated from an offscreen entry when this unit is distant.
   support.role='r93-rejoin';support.r68Entry=null;delete support.r84Pinned;
   support.r99RouteReassigned=true;support.r93RejoinAt=trip.time;delete support.r93Turn;delete support.r93TurnRetry;
   delete c.r75SupportRound;delete c.r99RouteCandidate;c.r99RouteAge=0;
   audit('r99-gate-route-change',p,{old:prior,new:road,distance:dist});
   return r93RejoinStep(p,c,g,dt,list);
  }
  // Keep the existing body and its collision until the scene has been
  // left well behind. A later encounter is a new offscreen game unit.
  if(dist>R99_BEGINNER.gateLeaveDistance&&Math.abs(p.v)>2&&(!g||g.key!==support.key||g.dir!==support.dir||(g.m-support.m)*support.dir>100)){
   clearFrontSupport();delete c.r75SupportRound;delete c.r75ExtraRound;c.r60Retry=trip.time+.6;return true;
  }
  const e=support.r68Entry;
  if(e){
   const next=min(1,e.t+dt/e.duration),at=u=>{const t=u*u*(3-2*u),a=angleDiff(e.end.a,e.start.a);return {x:(1-t)**2*e.start.x+2*t*(1-t)*e.mid.x+t*t*e.end.x,s:(1-t)**2*e.start.s+2*t*(1-t)*e.mid.s+t*t*e.end.s,a:e.start.a+a*t*t*(3-2*t)};};
   const q=at(next),mid=at((next+e.t)*.5);
   if(supportClear(q,p,list)&&supportClear(mid,p,list)){
    const v=Math.hypot(q.x-support.x,q.s-support.s)/max(.001,dt);if(!r68SupportPose(q,v,dt)){support.v=0;return true;}e.t=next;
    if(next===1){support.r68Entry=null;r84Park(support);r68CarMotion(supportCar,0,0,dt);audit('r93-gate-ready',p,{distance:dist});}
   }else{
    // End at the last non-overlapping pose, without a teleport or ghost
    // barrier; the existing pursuit remains responsible for the encounter.
    support.v=0;
    // Let traffic clear. A stopped lead car holds its last safe pose
    // if the player has already reached the approach.
    if(dist<12){support.r68Entry=null;r84Park(support);}
   }
   return true;
  }
  r84Park(support);r68CarMotion(supportCar,0,0,dt);
  return true;
 }
 // If the first authored encounter was passed or its road changed, a
 // rejoined front car is now a tail/side participant. Keep it at the
 // same pose by transferring its job to the identical third slot, then
 // reuse the vacant front slot through the existing offscreen entrance.
 // Never replace an existing nearby car and never exceed three slots.
 // A live third slot may already be on the new game corridor. Swap
 // only the identical car jobs at their exact physical poses, then ease
 // that actual forward body into a checked scene mark. No extra mesh and
 // no onscreen relocation are required when all three slots are local.
 function r99SwapForward(p,c,g){
  const extra=r62ExtraPose();
  if(!g||!extra||!support?.r99RouteReassigned||!c.r65Chasing||c.stopOrder||
     c.stage==='review'||c.stage==='patrol'||c.stage==='search'||abs(p.v)<1.3||
     (c.r99SwapRetry||0)>trip.time)return false;
  c.r99SwapRetry=trip.time+.7;
  const h=frame(extra);
  if(!h||h.key!==g.key)return false;
  const ahead=(h.m-g.m)*g.dir,z=relative(p,extra,p.a);
  if(ahead<18||ahead>92||z.f<12)return false;
  const lane=closestLane({...g,m:h.m},extra).lane,
   sign=cos(angleDiff(extra.a,pose(g,h.m,lane).a))>=0?1:-1,
   m=sat(h.m+g.dir*sign*min(5.4,1.4+abs(extra.v||0)*.8),g.lo,g.hi);
  if((m-g.m)*g.dir<13)return false;
  const start={x:extra.x,s:extra.s,a:extra.a},end=pose(g,m,lane);
  if(sign<0)end.a+=PI;
  // A modest angle is cosmetic; check the whole authored interpolation.
  end.a+=lane<.5?.12:-.12;
  const mid=pose(g,mix(h.m,m,.5),lane),da=angleDiff(end.a,start.a),
   at=t=>({x:(1-t)**2*start.x+2*t*(1-t)*mid.x+t*t*end.x,
    s:(1-t)**2*start.s+2*t*(1-t)*mid.s+t*t*end.s,a:start.a+da*t*t*(3-2*t)});
  const list=cars(p).filter(o=>o.id!=='r62extra');
  list.push({id:'oldSupport',c:support});
  if(!Array.from({length:20},(_,i)=>at(i/19)).every(q=>safePose(q)&&trafficClearPose(q,list)&&
       Math.hypot(q.x-p.x,q.s-p.s)>8&&r74MotionClear(p,'reinforcement',extra,q)))return false;
  const old=support,oldH=frame(old);
  support={...extra,...start,key:g.key,dir:g.dir,m,lane,active:true,v:extra.v||0,
   role:'r60-cross',r68Entry:{start,mid,end,t:0,duration:2.7*R99_BEGINNER.gateEntryScale},r65Turn:null};
  delete support.r99RouteReassigned;delete support.r99Junction;delete support.r84Pinned;delete support.r93Near;delete support.r93Ahead;
  r62Extra={...old,key:oldH?.key??old.key,dir:oldH?.dir??old.dir,m:oldH?.m??old.m,
    lane:oldH?closestLane(oldH,old).lane:old.lane,sign:1,r93Role:'side',role:'side'};
  delete r62Extra.r84Pinned;delete r62Extra.r68Entry;
  supportCar.root.visible=true;r62ExtraCar.root.visible=true;
  r84FinishReveal(supportCar);r84FinishReveal(r62ExtraCar);
  positionCar(supportCar,support.x,support.s,support.a);r68CarMotion(supportCar,support.v,0,0);
  positionCar(r62ExtraCar,r62Extra.x,r62Extra.s,r62Extra.a);r68CarMotion(r62ExtraCar,r62Extra.v,0,0);
  c.r75SupportRound=c.round;c.r75ExtraRound=c.round;
  audit('r99-front-reallocated',p,{road:g.key,dir:g.dir,units:r80Units(p).length,mode:'existing-forward-slot'});
  return true;
 }
 function r99RenewFront(p,c,g){
  if(!c.r65Chasing||!g||!support||support.role!=='tail'||!support.r99RouteReassigned||
     c.stage==='search'||c.stage==='patrol'||c.stopOrder||c.r75Quiet>0||
     !r67HeavyEligible(trip.infractions,c)||abs(p.v)<2.5||
     trip.time-(support.r93RejoinAt??Infinity)<2.2||
     (c.r99FrontRetry||0)>trip.time)return false;
  c.r99FrontRetry=trip.time+1.6;
  const extra=r62ExtraPose();
  if(extra&&Math.hypot(extra.x-p.x,extra.s-p.s)<124)return false;
  const z=relative(p,support,p.a);
  if(z.f>5||Math.hypot(p.x-support.x,p.s-support.s)<6)return false;
  if(!r62ExtraCar){r62ExtraCar=r68ClonePatrol();scene.add(r62ExtraCar.root);}
  const old=support,oldExtra=r62Extra,oldExtraVisible=r62ExtraCar.root.visible;
  const moved={...old,sign:1,r93Role:'side',role:'side'};
  r62Extra=moved;r62ExtraCar.root.visible=true;r84FinishReveal(r62ExtraCar);positionCar(r62ExtraCar,moved.x,moved.s,moved.a);
  r68CarMotion(r62ExtraCar,moved.v??0,0,0);clearFrontSupport();
  if(r60Roadblock(p,c,g,cars(p))){
   c.r75ExtraRound=c.round;c.r75SupportRound=c.round;
   audit('r99-front-reallocated',p,{road:g.key,dir:g.dir,units:r80Units(p).length});return true;
  }
  // No actual valid entry here: restore the same pose and role without
  // making an extra body or disturbing the existing third slot.
  support=old;supportCar.root.visible=true;r84FinishReveal(supportCar);positionCar(supportCar,old.x,old.s,old.a);
  r68CarMotion(supportCar,old.v??0,0,0);
  r62Extra=oldExtra;r62ExtraCar.root.visible=oldExtraVisible;
  if(oldExtra)positionCar(r62ExtraCar,oldExtra.x,oldExtra.s,oldExtra.a);
  return false;
 }
 function supportStep(p,c,g,dt,list){
  const terminalBackup=!!(c.r65Chasing&&c.severe&&r67LowSpeed(p.v)&&impoundScene.active&&((terminalArea(p)&&c.stop>.8&&carContactDepth(p,impoundScene)>=-.22)||(c.r80Still||0)>=3.5&&Math.hypot(p.x-impoundScene.x,p.s-impoundScene.s)<28||(c.r80Still||0)>=5)&&!captureCandidate(p,c));
  if(!r67HeavyEligible(trip.infractions,c)&&!terminalBackup&&!support?.r78TerminalDispatched)return;
  if(support?.role==='terminal-assist'&&(c.r80Still||0)<.5&&!terminalArea(p))support.role='tail';
  if(c.done||c.stage==='review'||c.stage==='intercept'||c.stage==='front-lock'||c.stage==='terminal-close'&&(support||!terminalBackup)){if(support)support.v=0;return;}
  if(r99SwapForward(p,c,g))return;
  if(r93RejoinStep(p,c,g,dt,list)||r60ParkedBlock(p,c,g,dt,list)||r84Pinned(support))return;
  if(r99RenewFront(p,c,g))return;
  if(!support){
   if(c.r75Quiet>0||c.r75SupportRound===c.round&&!terminalBackup)return;
   if(terminalBackup&&(c.r80DispatchRetry||0)<=trip.time){
    c.r80DispatchRetry=trip.time+.8;
    // A new local game unit may arrive from any valid arm. Prefer the
    // approach opposite the already visible unit; the new body must
    // travel the actual swept path after spawning, never appear touching
    // the player. A tight road end can instead use its real boundary.
    const primary=relative(p,impoundScene,p.a),sign=primary.f>0?-1:1,options=[];
    const add=(q,h)=>{const z=relative(p,q,p.a),dist=Math.hypot(q.x-p.x,q.s-p.s);
     if(dist<10||dist>30||!r84ArrivalClear(p,q)||Math.hypot(q.x-impoundScene.x,q.s-impoundScene.s)<5||!supportClear(q,p,list))return;
     options.push({q,h,score:dist+(Math.sign(z.f)===sign?0:12)+abs(z.l)*.35});};
    if(g)for(const d of [12,17,22,28,-12,-17,-22,-28])for(const lane of [0,1,.5]){
     const m=g.m+g.dir*d;if(m<g.lo+2||m>g.hi-2)continue;
     const q=pose(g,m,lane);add(q,{...g,m,lane});
    }
    for(const d of [12,17,22,27])for(const f of [sign,-sign])for(const l of [0,-2.05,2.05,-4.1,4.1]){
     const q={x:p.x-f*d*sin(p.a)+l*cos(p.a),s:p.s+f*d*cos(p.a)+l*sin(p.a),a:p.a};
     const h=frame(q);add(q,h?{...h,lane:closestLane(h,q).lane}:null);
    }
    options.sort((a,b)=>a.score-b.score);const option=options[0];
    if(option){const {q,h}=option,car=makeSupport();
     support={...q,active:true,m:h?.m??0,key:h?.key??'',dir:h?.dir??1,lane:h?.lane??0,v:0,caseRound:c.round,role:'terminal-assist',r78TerminalDispatched:true};
     car.root.visible=true;positionCar(car,q.x,q.s,q.a);r84Reveal(car,p,q);c.supportDispatched=true;c.r75SupportRound=c.round;return;
    }
   }
   // During the accident story prioritize the authored cross-road
   // encounter; other violations keep their original chase flow.
   if(r60AccidentStory(c)){
    const minimum=1.0;
    const age=trip.time-(c.r84WaveAt??c.r65ChaseAt??trip.time);
    if(age<max(minimum,min(1.6,r69ScenePacing(trip.infractions,c).crossDelay)))return;
    if(r60Roadblock(p,c,g,list)){c.r75SupportRound=c.round;return;}
    // A short branch or occupied scene may not have a valid cross-road
    // pose. Keep the proven ordinary physical encounter as a fallback.
    if(trip.time-(c.r65ChaseAt??trip.time)<1.6)return;
   }
   const level=pursuitStats().level,tune=r53Tune();
   if(!g||!(c.round>1||c.severe&&(level>=3||c.refusalMarked)&&c.roundAge>=min(1.6,tune.reinforce)))return;
   // Allocate only one extra game car. A distant reinforcement can enter
   // from another part of this road; an existing mesh is never relocated.
   for(const offset of [35,40,46,52,28,24,60]){
    const m=g.m-g.dir*offset;if(m<g.lo+2||m>g.hi-2)continue;
    const lane=0;
    const q=pose(g,m,lane);
    if(r84ArrivalClear(p,q)&&supportClear(q,p,list)&&Math.hypot(q.x-impoundScene.x,q.s-impoundScene.s)>9){
     const car=makeSupport();support={...q,active:true,m,key:g.key,dir:g.dir,lane,v:min(11,max(0,abs(p.v))),caseRound:c.round,role:'tail'};
     car.root.visible=true;positionCar(car,q.x,q.s,q.a);c.supportDispatched=true;c.r75SupportRound=c.round;flash('警笛接近',1.2);break;
    }
   }
   return;
  }
  if(r60AccidentStory(c)&&support.role!=='r60-cross'&&Math.hypot(p.x-support.x,p.s-support.s)>R99_BEGINNER.gateLeaveDistance){
   clearFrontSupport();delete c.r75SupportRound;delete c.r75ExtraRound;c.r60Retry=trip.time+.6;return;
  }
  if(!g||g.key!==support.key||g.dir!==support.dir){
   if(support.role==='gate'){r84Park(support);return;}
   // Persist the vehicle while it follows valid prior points through a turn.
   let best=-1,d=Infinity;for(let i=0;i<trail.length;i++){const q=trail[i],n=Math.hypot(q.x-support.x,q.s-support.s);if(n<d){best=i;d=n;}}
   if(best>=0){const t=trail[min(trail.length-1,best+3)],dx=t.x-support.x,ds=t.s-support.s,dist=Math.hypot(dx,ds);
    if(dist>.06){const v=toward(support.v,min(22,max(2,abs(p.v)+3)),dt*5),k=min(dist,v*dt)/dist,q={x:support.x+dx*k,s:support.s+ds*k,a:support.a+angleDiff(Math.atan2(-dx,ds),support.a)*min(1,dt*3)};
     if(supportClear(q,p,list)&&r74MotionClear(p,'support',support,q)){Object.assign(support,q,{v});positionCar(supportCar,q.x,q.s,q.a);moveCar(supportCar,v,0,v<.5,0,dt);}else support.v=0;
    }else support.v=0;
   }else support.v=0;
   const h=frame(support);if(g&&h&&g.key===h.key&&g.dir===h.dir){const ll=closestLane(h,support);if(ll.d<.7){support.key=h.key;support.dir=h.dir;support.m=h.m;support.lane=ll.lane;}}
   return;
  }
  const gap=(g.m-support.m)*g.dir,leadGap=(g.m-c.policeM)*g.dir,pace=r93Pace(c);
  const target=support.role==='terminal-assist'?8:leadGap>0&&leadGap<35?max(11,leadGap+7.8):11.5;
  const prevLane=support.lane;
  let desired=min((g.passable?28:24)+pace.cap*.6,max(0,abs(p.v)+(gap-target)*.97));
  if(c.stage==='search'&&c.arcadeBreak&&c.searchAge<c.arcadeBreak)desired=min(desired,7);
  if(abs(p.v)<.8)desired=min(6,max(0,(gap-target)*.7));
  if(support.role==='gate'){
   // Fixed in-game blocker; do not slide it after the player's steering.
   r84Park(support);return;
  }
  const other=relative(support,impoundScene,support.a);
  if(other.f>0&&other.f<45&&abs(other.l)<2.4)desired=min(desired,sqrt(max(0,impoundScene.v)**2+7*max(0,other.f-7)));
  for(const {c:o} of list){const z=relative(support,o,support.a);if(z.f>0&&z.f<65&&abs(z.l)<2.35)desired=min(desired,sqrt(max(0,sameDirection(support,o)?o.v:0)**2+7*max(0,z.f-7)));}
  const v=toward(support.v,desired,dt*(5.8+pace.third*1.2)),m=sat(support.m+g.dir*v*dt,g.lo,g.hi),q=pose(g,m,support.lane=toward(support.lane,['gate','terminal-assist'].includes(support.role)?support.lane:0,dt*.4));
  let safe=supportClear(q,p,list),distance=Math.hypot(q.x-support.x,q.s-support.s),n=Math.ceil(distance/.65);
  for(let i=1;i<n&&safe;i++){const u=i/n;safe=supportClear({x:mix(support.x,q.x,u),s:mix(support.s,q.s,u),a:support.a+angleDiff(q.a,support.a)*u},p,list);}
  if(safe&&r74MotionClear(p,'support',support,q)){Object.assign(support,q,{v,m});positionCar(supportCar,q.x,q.s,q.a);moveCar(supportCar,v,0,v<.5,0,dt);}
  else{support.v=0;support.lane=prevLane;}
 }
 // Actual local patrol poses only. Same ground level and connected road
 // samples exclude a cruiser on a different deck or a parallel street.
 function localPatrol(p,range=19,pg=frame(p)){
  const units=[['primary',impoundScene.active?impoundScene:null],['support',support],['extra',r62ExtraPose()]];
  const y=gradeY(-p.x)+garageDepth(-p.x,p.s);let best=null;
  for(const [id,q] of units){
   if(!q)continue;const d=Math.hypot(q.x-p.x,q.s-p.s);
   if(d>range||abs((gradeY(-q.x)+garageDepth(-q.x,q.s))-y)>2.5)continue;
   const g=frame(q);let clear=!!(pg&&g&&pg.key===g.key&&pg.dir===g.dir);
   if(!clear){
    clear=true;for(let i=1;i<6;i++)if(!roadPointClear(mix(p.x,q.x,i/6),mix(p.s,q.s,i/6))){clear=false;break;}
   }
   if(clear&&(!best||d<best.dist))best={id,q,dist:d,z:relative(p,q,p.a)};
  }
  return best;
 }
 function orderStop(p,c,unit){
  if(c.stopOrder)return;
  contest(c).pressure=100;contest(c).peak=100;pursuitStats().peakPressure=100;
  c.stopOrder=true;c.orderAge=0;c.orderLost=0;c.orderUnit=unit.id;
  flash('注意警车',1.2);
 }
 // Read the two actual virtual car bodies in the player's local frame.
 function r54Formation(p){
  const units=[['primary',impoundScene.active?impoundScene:null],['support',support]].filter(x=>x[1]);
  const poses=units.map(([id,q])=>({id,q,...relative(p,q,p.a),dist:Math.hypot(p.x-q.x,p.s-q.s)}));
  return {front:poses.filter(z=>z.f>0&&abs(z.l)<2.65).sort((a,b)=>a.f-b.f)[0],rear:poses.filter(z=>z.f<0&&abs(z.l)<2.65).sort((a,b)=>b.f-a.f)[0],poses};
 }
 // R55: pursuit never changes the player's controls. The geometry check
 // is a read-only measurement of the *same* drivable body and steering arc.
 function activeChase(){const c=trip.flags.r35Case;return !!(c&&!c.done&&c.stage!=='patrol');}
 function activeFlight(){const c=trip.flags.r35Case;return !!(c&&!c.done&&c.r65Chasing);}
 // R77: count the same actual visible bodies that the player's collision
 // solver uses, including the third arcade reinforcement. A distant
 // patrol on another deck cannot prove the player has been enclosed.
 function r77PatrolBodies(p,local=false){
  const y=q=>gradeY(-q.x)+garageDepth(-q.x,q.s)+loopR26.deckOffset(q.x,q.s);
  const units=[['primary',impoundScene.active&&impoundCar.root.visible&&impoundScene.phase!=='evaded'?impoundScene:null],
   ['support',support?.active&&supportCar?.root.visible?support:null],['extra',r62ExtraPose()]];
  const py=local?y(p):0;
  return units.filter(([,q])=>q&&Number.isFinite(q.x+q.s+q.a)&&(!local||abs(y(q)-py)<1.5))
   .map(([id,q])=>({id,q:{x:q.x,s:q.s,a:q.a,v:q.v,mesh:r74PoliceSize}}));
 }
 // Actual moving-game patrols only. Static street police and ordinary
 // inspection/patrol traffic must never acquire emergency priority.
 function priorityUnits(){
  const c=trip.flags.r35Case;
  if(!c||c.done||['review','patrol'].includes(c.stage))return [];
  return [impoundScene.active&&impoundCar.root.visible?impoundScene:null,support&&support.active&&supportCar.root.visible&&support.role!=='r60-cross'?support:null,r62ExtraPose()].filter(Boolean);
 }
 function brakeDirective(){}
 // R78: verify reachable space with actual stationary game bodies, not the
 // centimetre-perfect bumper alignment required by the old animation.
 // A close side/diagonal cruiser is as real as a head-on bumper. At a
 // road end there may also be a little longitudinal slack between the
 // gate and a cruiser. Search short combined forward/reverse steering
 // moves so a genuine turning outlet is never mistaken for containment.
 let r78ClosureCache=null;
 const r80TrafficRest=new WeakMap();
 function r80StationaryTraffic(p,c){
  // Real stopped game traffic may be one side of a physical enclosure
  // when an actual responding police body is also in contact. A moving
  // queue/pedestrian or a remote police car never establishes capture.
  // Track positions outside serialized trip state; recheck on every tick.
  let memo=r80TrafficRest.get(c);if(!memo){memo=new Map();r80TrafficRest.set(c,memo);}
  const out=[],seen=new Set();
  for(const {key,c:q} of r74Fleet(p)){
   if(['primary','support','reinforcement'].includes(key)||!r74SameDeck(p,q)||Math.hypot(q.x-p.x,q.s-p.s)>8||abs(q.v||0)>.15)continue;
   const prior=memo.get(key);seen.add(key);
   const same=prior&&Math.hypot(prior.x-q.x,prior.s-q.s)<.045&&abs(angleDiff(prior.a,q.a))<.025;
   const mark=same?prior:{x:q.x,s:q.s,a:q.a,since:trip.time};memo.set(key,mark);
   if(trip.time-mark.since>=.75)out.push(q);
  }
  for(const key of memo.keys())if(!seen.has(key))memo.delete(key);
  return out;
 }
 function r78ClosureEvidence(p,c){
  if(!c?.r65Chasing||!c.severe||!r67LowSpeed(p.v)||abs(p.v)>.15&&!p.contact||!roadFits(p)){if(r78ClosureCache?.case===c)r78ClosureCache=null;return null;}
  const bodies=r77PatrolBodies(p,true).filter(z=>Math.hypot(z.q.x-p.x,z.q.s-p.s)<8);
  // Require a visible cruiser genuinely at the player's body, but allow
  // a small stopping clearance. A distant parked NPC isn't evidence.
  const contacts=bodies.filter(z=>{const d=carContactDepth(p,z.q);return d>=-.22&&d<=1e-5&&(abs(z.q.v||0)<=.22||d>=-.012);});
  if(!contacts.length){if(r78ClosureCache?.case===c)r78ClosureCache=null;return null;}
  const posKey=q=>[q.x.toFixed(3),q.s.toFixed(3),q.a.toFixed(4)];
  const traffic=r80StationaryTraffic(p,c),casualties=r62Incident.bodies(p).filter(q=>Math.hypot(q.x-p.x,q.s-p.s)<8);
  const key=[...posKey(p),...contacts.map(z=>z.id),...bodies.flatMap(z=>[z.id,...posKey(z.q)]),...traffic.flatMap(q=>[...posKey(q),q.mesh?.halfL??2.45,q.mesh?.halfW??.96]),...casualties.flatMap(q=>[q.x.toFixed(3),q.s.toFixed(3),q.r])].join('|');
  if(r78ClosureCache?.case===c&&r78ClosureCache.key===key)return r78ClosureCache.run?r78ClosureCache.run():r78ClosureCache.value;
  const finish=value=>{r78ClosureCache={case:c,key,value};return value;};
  const fixed=[...r45Solid.near(p.x,p.s,gradeY(-p.x)+garageDepth(-p.x,p.s),9),...traffic,...casualties];
  // Not a congestion timer: a responding police body must close an
  // otherwise reachable path, even when a stopped vehicle bounds another.
  const near=[...bodies.map(z=>z.q),...fixed];
  const angles=[-.619,-.465,-.31,-.155,0,.155,.31,.465,.619];
  const escape=1.25,turnEscape=.25;
  const arc=(q,direction,steer,length)=>{const d=length*direction,da=d/2.97*Math.tan(steer);return {x:q.x-d*sin(q.a+da*.5),s:q.s+d*cos(q.a+da*.5),a:q.a+da};};
  const hit=(q,staticOnly=false)=>!roadFits(q)||(staticOnly?fixed:near).some(o=>fixtureContactDepth(q,o)>1e-6);
  const paths=angles.flatMap(a=>[-1,1].map(d=>[a,d]));
  // Quick direct motion test; it also makes the common open-road stop cheap.
  for(const [a,d] of paths){
   let clear=true;
   for(let l=.10;l<escape+.01;l+=.10){if(hit(arc(p,d,a,min(l,escape)))){clear=false;break;}}
   if(clear&&!hit(arc(p,d,a,escape)))return finish(null);
  }
  // The police, not a road boundary alone, must prevent an otherwise
  // available steering direction from the player's present pose.
  const relevant=new Set();
  for(const [a,d] of paths){
   for(const l of [.02,.05,.10,.16,.22,.30,.45,.60,.90,escape]){
    const q=arc(p,d,a,l);if(hit(q,true))break;
    const blocked=bodies.filter(z=>fixtureContactDepth(q,z.q)>1e-6);
    if(blocked.length){for(const z of blocked)relevant.add(z.id);break;}
   }
  }
  if(!relevant.size)return finish(null);
  // Conservative bounded local reachability. If a search is too complex
  // to prove containment, do not settle; keep the driving scene live.
  // Small free motion inside a gate/bumper pocket isn't an escape route.
  const origin={x:p.x,s:p.s,a:p.a},nodes=[origin],seen=new Set();
  const poseKey=q=>[Math.round((q.x-origin.x)/.065),Math.round((q.s-origin.s)/.065),Math.round(angleDiff(q.a,origin.a)/.035)].join(',');
  seen.add(poseKey(origin));
  const escaped=q=>Math.hypot(q.x-origin.x,q.s-origin.s)>=escape||abs(angleDiff(q.a,origin.a))>=turnEscape;
  let i=0,lastTick=-1;
  const run=()=>{
   // Limit work to one small slice per game clock tick. A complicated
   // near-stop/turning pocket cannot hang a phone's render loop.
   if(trip.time===lastTick)return null;lastTick=trip.time;
   const start=performance.now(),until=i+24;
   for(;i<nodes.length&&i<until;i++){
    const from=nodes[i];
    for(const [a,d] of paths){
     for(const l of [.08,.16]){
      const q=arc(from,d,a,l);
      if(hit(q)||hit(arc(from,d,a,l*.5)))break;
      if(escaped(q))return finish(null);
      const k=poseKey(q);
      if(!seen.has(k)){seen.add(k);nodes.push(q);if(nodes.length>720)return finish(null);}
     }
    }
    if(performance.now()-start>5){i++;break;}
   }
   if(i<nodes.length)return null;
   return finish({contacts:[...relevant],nearContacts:contacts.map(z=>z.id),stoppedTraffic:traffic.length});
  };
  r78ClosureCache={case:c,key,run,value:null};return run();
 }
 function r80ProofPending(c){return !!(r78ClosureCache?.case===c&&r78ClosureCache.run);}
 function physicalClosure(p,c,review=false){return !!r78ClosureEvidence(p,c);}
 function captureCandidate(p,c){return !!r78ClosureEvidence(p,c);}
 function playerIntent(p){return !!(keys?.KeyW||keys?.KeyR||touchDrive?.gas||p.gas>.12);}
 function resumeChase(c){
  if(c.r65ReviewKind==='surrender'){
   delete c.r99CooperateAnchor;c.r99CooperateAge=0;
   audit('r99-cooperate-resumed',state,{prior:c.r65ReviewKind});
  }
  const g=frame(impoundScene);if(g){const ll=closestLane(g,impoundScene);c.policeKey=g.key;c.policeDir=g.dir;c.policeM=g.m;c.lane=ll.lane;}
  if(support&&support.role!=='r60-cross'){
   const h=frame(support);if(h){support.key=h.key;support.dir=h.dir;support.m=h.m;support.lane=closestLane(h,support).lane;}
  }
  delete c.r49Front;delete c.r49FrontTried;delete c.r56Terminal;c.r54Boxed=false;c.stage='tail';c.stopOrder=false;c.orderAge=0;c.orderLost=0;c.stop=0;c.review=0;c.reviewAge=0;c.reviewCounted=false;
  trip.flags.trapped=false;impoundOfficer.root.visible=false;impoundScene.phase='r35_tail';c.snap=false;c.footPath=null;c.footIndex=0;c.nextFootTry=0;c.r59Hold=0;c.r59Proof=null;delete c.r65ReviewKind;delete c.r61ArrivedAt;delete c.r62ArrestGesture;delete c.r83HandsSince;delete c.r83PoseReady;delete c.r83ExitStart;delete c.r83ExitRetry;delete c.r83NextSpot;delete c.r65SafeInspectDist;
  if(c.r59PriorExternal!==undefined){external=c.r59PriorExternal;delete c.r59PriorExternal;}
 }
 function resetTransient(p){if(owner!==p){owner=p;candidate=null;pass=null;trail=[];lastTrail=null;clearSupport();}}
 function pursuitStats(){
  const f=trip.flags;
  if(!f.r38Pursuit)f.r38Pursuit={cases:0,interceptions:0,escapes:0,reacquisitions:0,refusals:0,level:0,clears:0};
  return f.r38Pursuit;
 }
 function rowRisk(row){
  return Number.isFinite(row.r58Risk)?Math.max(0,row.r58Risk):r58GameRisk.event(row.code,{...row,limit:row.limit||40});
 }
 function updateLevel(){
  const x=pursuitStats(),f=trip.flags,rows=trip.infractions;
  // Calibrate the fading horizon to the measured 551 s full ring, divided
  // into its six recognizable street sections. During an active chase
  // the case exposure persists; ordinary driving gradually cools down.
  const horizon=551.175/6;
  const base=rows.reduce((sum,r)=>sum+rowRisk(r)*Math.exp(-Math.max(0,trip.time-(r.at||0))/horizon),0);
  const c=f.r35Case,engaged=c&&!c.done;
  const challenge=engaged?Math.log2(1+Math.max(0,c.r58RefusalWork||0)):0;
  const score=base+challenge;
  x.riskScore=score;x.riskPeak=Math.max(x.riskPeak||0,score);
  const old=x.level||0;x.level=r58GameRisk.level(score);x.peakLevel=Math.max(x.peakLevel||0,x.level);
  if(x.level!==old){(x.heatHistory||(x.heatHistory=[])).push({level:x.level,at:trip.time,risk:score});x.levelAt=trip.time;}
  return x;
 }
 // R64: a witnessed game pedestrian collision owns an independent
 // incident lifecycle. Ordinary sightseeing scoring and fees stay exempt.
 function pedestrianStory(){const a=trip.flags.r52Crash;return !!(a?.kind==='pedestrianHit'&&a.phase!=='resolved');}
 function r65Response(){const f=trip.flags;return !!(f.r35Case&&!f.r35Case.done||f.r38Pursuit?.pending);}
 function inIncidentConflict(p){return abs(p.x+700)<14.3&&abs(p.s-270)<17.8;}
 function r65Qualifies(row){
  if(!row||!['red','wrong','fast','hit','pedestrianHit','cyclistHit','priority','horn','parking','crosswalk','line','danger'].includes(row.code))return false;
  // Minor scenery scrapes are repairs, not a traffic challenge. Witnessed
  // contact with another vehicle or person and confirmed rule episodes are.
  return row.code==='hit'?!!row.actualImpact&&row.cause==='vehicle'||row.r92HardContact===true&&['road','fixture'].includes(row.cause):!['pedestrianHit','cyclistHit'].includes(row.code)||!!row.actualImpact;
 }
 // R86: bounded evidence trail, kept in the trip for diagnosis and test
 // export. No per-frame audit spam; no additional rendered HUD.
 function audit(event,p=state,detail={}){
  const a=trip.flags.r86Audit||(trip.flags.r86Audit=[]);
  const g=frame(p,true);
  // Capture this event's evidence as it existed at that instant. A later
  // second collision must not mutate the earlier dispatch's row list.
  const snapshot=JSON.parse(JSON.stringify(detail));
  a.push({event,t:Math.round(trip.time*100)/100,x:Math.round(p.x*100)/100,s:Math.round(p.s*100)/100,
   speed:Math.round(abs(p.v||0)*36)/10,limit:speedLimit(p),road:g?.key,dir:g?.dir,lane:g?.side,wrong:!!g?.wrong,
   guide:!!assisted,auto:!!r31Autopilot.enabled,stage:trip.flags.r35Case?.stage||null,...snapshot});
  if(a.length>240)a.shift();
 }
 function genuineRow(row){
  if(!r65Qualifies(row))return false;
  if(row.code==='fast')return Number.isFinite(row.speed+row.limit+row.exposure)&&row.speed>=row.limit*1.2-.11&&(row.exposure>=r58GameRisk.lightSpeed-1e-7||row.r92Risk?.kind==='speed'&&row.r92Risk.seconds>=R92_RULE.speedSeconds-1e-7);
  if(row.code==='wrong')return row.r92Risk?.kind==='wrong'?(row.r92Risk.seconds>=R92_RULE.wrongSeconds-1e-7||row.distance>=R92_RULE.wrongMetres-1e-7):row.distance>=r58GameRisk.wrongDistance(row.limit||40)-1e-6;
  if(row.code==='line')return row.r86Episode==='measured-line'&&row.distance>=3;
  if(row.code==='danger')return row.r86Episode==='measured-dangerous-cuts';
  if(row.code==='red')return row.r86Signal?.phase===2||recording; // older actual test fixture
  if(['parking','crosswalk'].includes(row.code))return Number.isInteger(row.r76ParkingId)||recording;
  return true;
 }
 // Only witnessed serious game impacts receive a physical response.
 function r89SeriousImpact(row){
  return !!(row?.actualImpact&&(['pedestrianHit','cyclistHit'].includes(row.code)||row.code==='hit'&&row.cause==='vehicle'&&
    (r100ActualRearEnd(row)||Number.isFinite(row.relativeSpeed??row.speed)&&(row.relativeSpeed??row.speed)>=28.8)));
 }
 // R90: use a stable, case-local impact/departure pair. An animation,
 // warning mode, or restored transient crash phase is not evidence, but
 // neither may a transient field erase a witnessed serious incident.
 function r90ImpactRows(c){const released=trip.flags.r35ReleasedAt??-Infinity;return (c?.r86Rows||[]).filter(i=>Number.isInteger(i)&&r89SeriousImpact(trip.infractions[i])&&trip.infractions[i].at>=released);}
 function r90EnsureIncident(p,c){
  const f=trip.flags,a=f.r52Crash;if(a&&!['resolved','fled'].includes(a.phase))return;
  const i=r90ImpactRows(c)[0],r=trip.infractions[i];if(!r)return;
  // A restored, verified unresolved case can recreate only its own
  // measurement anchor, never a historical or ordinary offense. Require
  // new movement after this warning rather than assuming prior departure.
  const limit=r.limit||speedLimit(p),clearance=r58GameRisk.clearance(limit);
  f.r52Crash={phase:'warning',r90ImpactRow:i,at:r.at,x:r.x,s:r.s,a:p.a,kind:r.code,
   impactX:r.impactX,impactS:r.impactS,speed:r.speed,moving:0,travel:0,lastX:p.x,lastS:p.s,
   departX:p.x,departS:p.s,clearB:inIncidentConflict(p),departureDistance:R92_RULE.departureMetres,
   departureSeconds:R92_RULE.departureSeconds};
  audit('serious-inspection-restored',p,{impactRow:i});flash('交通事故 · 请安全停车',2.6);
 }
 // R91: sustained hazardous driving owns a separate inspection case.
 // Existing minor rows and stale flags never qualify on their own. These
 // proof fields are written only by the measured physics detectors below.
 function r91IndependentDanger(r){
  if(!r||r.severity!=='major'||!genuineRow(r))return false;
  if(r.code==='fast')return r.speed>=r.limit*1.35&&r.exposure>=r58GameRisk.speedMajor-1e-7;
  if(r.code==='wrong')return r.distance>=r58GameRisk.wrongDistance(r.limit||40);
  // The physical front stop-line crossing has verified signal phase.
  return r.code==='red'&&r.r86Signal?.phase===2;
 }
 function r92MinorRow(r){return !!(r?.r92Minor&&['fast','horn','parking','crosswalk','line'].includes(r.code)&&genuineRow(r)&&!r.r92Risk);}
 function r92RiskRow(r){
  const v=r?.r92Risk;if(!v||!genuineRow(r))return false;
  if(v.kind==='speed')return r.code==='fast'&&v.seconds>=R92_RULE.speedSeconds-1e-7&&v.ratio>R92_RULE.speedRatio;
  if(v.kind==='wrong')return r.code==='wrong'&&(v.seconds>=R92_RULE.wrongSeconds-1e-7||v.distance>=R92_RULE.wrongMetres-1e-7);
  if(v.kind==='red')return r.code==='red'&&r.r86Signal?.phase===2;
  if(v.kind==='hard-contact')return r.code==='hit'&&(r.actualImpact&&r.cause==='vehicle'||r.r92HardContact)&&Number(r.relativeSpeed??r.speed)>=R92_RULE.hardImpact;
  if(v.kind==='dangerous-cuts')return r.code==='danger'&&Array.isArray(v.cuts)&&v.cuts.length>=2&&v.cuts.every(q=>Number.isFinite(q.at)&&q.brake>=2.5&&q.gap>0&&q.gap<10)&&v.cuts.at(-1).at-v.cuts[0].at<=R92_RULE.cutWindow;
  if(v.kind==='minor-count'){
   const ix=trip.infractions.indexOf(r),ids=v.rows;
   return Array.isArray(ids)&&ids.length===R92_RULE.minorCount&&new Set(ids).size===ids.length&&ids.at(-1)===ix&&ids.every(i=>Number.isInteger(i)&&i<=ix&&i>=0&&trip.infractions[i]?.r92Minor&&['fast','horn','parking','crosswalk','line'].includes(trip.infractions[i].code)&&genuineRow(trip.infractions[i])&&r.at-trip.infractions[i].at<=R92_RULE.minorWindow&&trip.infractions[i].at>=(trip.flags.r35ReleasedAt??-Infinity));
  }
  return false;
 }
 function r91RiskRow(r){
  if(r92RiskRow(r))return true;
  const v=r?.r91Risk;
  if(!v||!genuineRow(r))return false;
  if(v.kind==='repeated-danger'){
   const prior=trip.infractions[v.prior];
   return Number.isInteger(v.prior)&&prior&&prior!==r&&prior.at<=r.at&&r.at-prior.at<=24&&prior.at>=(trip.flags.r35ReleasedAt??-Infinity)&&
    r91IndependentDanger(prior)&&r91IndependentDanger(r);
  }
  if(r.code==='fast')return r.severity==='major'&&v.seconds>=3&&v.ratio>=1.35&&r.exposure>=r58GameRisk.speedMajor-1e-7;
  if(r.code==='wrong')return v.seconds>=3&&v.distance>=2*r58GameRisk.wrongDistance(r.limit||40);
  return false;
 }
 function r91RiskRows(c){const released=trip.flags.r35ReleasedAt??-Infinity;return (c?.r86Rows||[]).filter(i=>Number.isInteger(i)&&r91RiskRow(trip.infractions[i])&&trip.infractions[i].at>=released);}
 function r91RefusalEvidence(c){
  const i=c?.r91RefusalRow,rows=trip.infractions,r=rows[i],proof=r?.r91Refusal;
  if(proof?.r92){
   if(!Number.isInteger(i)||r?.code!=='refusal'||!r.r65Confirmed||!(r91RiskRows(c).includes(proof.origin)||proof.kind==='police-impact'&&r90ImpactRows(c).includes(proof.origin))||proof.origin>=i||r.at<proof.warningAt||proof.warningAt<trip.infractions[proof.origin].at)return false;
   if(proof.kind==='police-impact')return proof.impact>=R92_RULE.hardImpact&&proof.contact===true;
   if(proof.kind==='accelerate')return proof.accelSeconds>=R92_RULE.accelSeconds-1e-7&&proof.gain>=R92_RULE.accelGain&&proof.ratio>=R92_RULE.accelRatio&&proof.travel>0;
   return proof.kind==='refusal'&&proof.seconds>=R92_RULE.refusalSeconds-1e-7&&r.at-proof.warningAt>=R92_RULE.refusalSeconds-.02&&proof.travel>0;
  }
  return !!(Number.isInteger(i)&&r?.code==='refusal'&&r.r65Confirmed&&proof&&r91RiskRows(c).includes(proof.origin)&&proof.origin<i&&
    r.at>=rows[proof.origin].at&&proof.warningAt>=rows[proof.origin].at&&r.at-proof.warningAt>=4&&proof.seconds>=3&&proof.travel>=proof.required&&proof.required>=r58GameRisk.clearance(proof.limit));
 }
 function r89FlightEvidence(c){
  if(recording&&c?.r86Fixture)return true;
  if(r91RefusalEvidence(c))return true;
  const impacts=r90ImpactRows(c);if(!impacts.length)return false;
  const rows=trip.infractions,crash=trip.flags.r52Crash;
  const valid=i=>Number.isInteger(i)&&i>0&&rows[i]?.code==='hitAndRun'&&rows[i].plotEvidence&&
   Number.isFinite(rows[i].departureTravel)&&rows[i].departureTravel>rows[i].departureDistance&&
   impacts.some(k=>k<i&&rows[i].at>=rows[k].at&&rows[i].r90ImpactRow===k);
  if(valid(c.r90DepartureRow))return true;
  const linked=rows.findIndex((r,i)=>valid(i));if(linked>=0){c.r90DepartureRow=linked;return true;}
  // Migrate only a demonstrably unresolved old crash linked to this case.
  // Never promote a generic old hit-and-run or a historical ordinary fine.
  if(crash?.phase!=='fled')return false;
  const origin=impacts.find(i=>Math.abs(rows[i].at-crash.at)<.1&&Math.hypot(rows[i].x-crash.x,rows[i].s-crash.s)<.25);
  if(origin===undefined)return false;
  const i=rows.findIndex((r,i)=>i>origin&&r.code==='hitAndRun'&&r.plotEvidence&&r.at>=crash.at&&r.departureTravel>r.departureDistance);
  if(i<0)return false;
  rows[i].r90ImpactRow=origin;c.r90DepartureRow=i;return true;
 }
 function evidence(c){
  if(!c)return false;
  if(recording&&c.r86Fixture)return true;
  return r90ImpactRows(c).length>0||r91RiskRows(c).length>0;
 }
 function validateResponse(p){
  const f=trip.flags,c=f.r35Case,x=f.r38Pursuit;
  if(c&&!c.done&&!evidence(c)){
   // R85 and older saves did not link their case to a ledger row.
   // Recover only a real unresolved incident, never a risk score.
   const anchor=c.r65Origin,earliest=Math.max((f.r35ReleasedAt??-999)+.0001,trip.time-(c.age||0)-3);
   const rows=trip.infractions.map((r,i)=>({r,i})).filter(({r})=>r.at>=earliest&&
    r89SeriousImpact(r)&&
    (anchor&&Math.hypot(r.x-anchor.x,r.s-anchor.s)<5||c.r65Chasing&&r.actualImpact&&f.r52Crash?.phase==='fled'));
   if(rows.length&&anchor)c.r86Rows=rows.map(z=>z.i);
   if(!evidence(c)){
    audit('stale-case-rejected',p,{reason:c.reason});
    c.done=true;c.stage='released';c.r65Chasing=false;c.severe=false;c.r75Mode='completed';
    resetImpoundScene();clearSupport();contestPresentation(null);
   }
  }
  if(c&&!c.done&&evidence(c)&&!(recording&&c.r86Fixture)){
   const flight=r89FlightEvidence(c);
   if(c.r65Chasing&&!flight){
    // A false chase flag must not cancel the valid accident inspection.
    audit('flight-flag-rejected-inspection-retained',p,{rows:r90ImpactRows(c)});
    c.r65Chasing=false;c.refusalMarked=false;c.severe=false;c.r75Mode='inspection';
    c.spawned=false;c.stage='tail';c.r75Departed=false;delete c.r91RefusalRow;delete c.r91Order;resetImpoundScene();clearSupport();resumeChase(c);r90EnsureIncident(p,c);
   }else if(!c.r65Chasing&&flight){
    // Save may have occurred after the measured departure was recorded,
    // but before the visible pursuit transition. Resume that same case.
    r75EnterFlight(c);c.reason=c.accident?'事故后持续驶离':'未配合停车检查';r73ReleaseTraffic(p,c);
   }else if(!flight)r90EnsureIncident(p,c);
  }
  if((!c||c.done)&&x?.pending&&!evidence(x.pending)){
   audit('stale-pending-rejected',p,{reason:x.pending.reason});delete x.pending;
  }
  if(!c||c.done){
   if(f.wanted||f.trapped||f.enforcingStarted){audit('legacy-flags-cleared',p);f.wanted=false;f.trapped=false;f.enforcingStarted=false;f.policeDispatched=false;f.officerWalking=false;resetImpoundScene();clearSupport();}
   if(f.r52Crash&&f.r52Crash.phase!=='resolved'&&!x?.pending?.accident)f.r52Crash.phase='resolved';
  }
 }
 function registerOffense(row){
  if(trip.mode==='demo'||trip.ended||!genuineRow(row))return;
  const x=updateLevel();
  const serious=r89SeriousImpact(row);
  if(!serious){
   const i=trip.infractions.indexOf(row),f=trip.flags;
   if(!row.r92Risk){
    if(row.code==='red'&&row.r86Signal?.phase===2)row.r92Risk={kind:'red'};
    else if(row.code==='hit'&&(row.actualImpact&&row.cause==='vehicle'||row.r92HardContact)&&Number(row.relativeSpeed??row.speed)>=R92_RULE.hardImpact)row.r92Risk={kind:'hard-contact'};
    else if(['fast','horn','parking','crosswalk','line'].includes(row.code)){
     row.r92Minor=true;row.severity='minor';
     const ids=trip.infractions.map((r,j)=>({r,j})).filter(({r,j})=>j<=i&&r92MinorRow(r)&&r.at>=(f.r35ReleasedAt??-Infinity)&&row.at-r.at<=R92_RULE.minorWindow).map(o=>o.j).slice(-R92_RULE.minorCount);
     if(ids.length===R92_RULE.minorCount)row.r92Risk={kind:'minor-count',rows:ids};
    }
   }
   if(r92RiskRow(row)){row.severity='major';row.r92MajorAt??=trip.time;}
   if(!r91RiskRow(row)){audit('ordinary-no-dispatch',state,{code:row.code,index:i});return;}
   const c=f.r35Case&&!f.r35Case.done?f.r35Case:null,req=c||x.pending;
   const seen=x.r91Inspected||(x.r91Inspected=[]);
   if(i<0||seen.includes(i))return;
   seen.push(i);
   audit('dangerous-driving-accepted',state,{index:i,code:row.code,proof:row.r92Risk||row.r91Risk});
   if(req){if(!(req.r86Rows||[]).includes(i))(req.r86Rows||(req.r86Rows=[])).push(i);req.r91Driving=true;if(row.code==='hit'&&row.actualImpact&&row.cause==='vehicle'&&!(req.r70VehicleRows||[]).includes(i))(req.r70VehicleRows||(req.r70VehicleRows=[])).push(i);return;}
   Object.assign(f,{wanted:false,trapped:false,enforcingStarted:false,policeDispatched:false,officerWalking:false,parking:0,parkingLock:false,anchor:null});
   x.pending={reason:'危险驾驶停车检查',severe:false,at:trip.time,accident:false,r91Driving:true,rows:1,x:state.x,s:state.s,r86Rows:[i],r70VehicleRows:row.code==='hit'&&row.actualImpact&&row.cause==='vehicle'?[i]:[],r70VehicleOnly:row.code==='hit'&&row.actualImpact&&row.cause==='vehicle',r86WarnAt:trip.time};
   resetImpoundScene();clearSupport();if(r31Autopilot.enabled)r31Autopilot.takeover('请安全停车');flash('请安全停车，接受检查',2.1);
   return;
  }
  const f=trip.flags,c=f.r35Case&&!f.r35Case.done?f.r35Case:null;
  const i=trip.infractions.indexOf(row);
  const seen=x.r65Rows||(x.r65Rows=[]),fresh=!seen.includes(i);
  if(i<0)return;
  if(fresh)seen.push(i);
  else if(!c&&!x.pending){audit('duplicate-response-rejected',state,{index:i,code:row.code});return;}
  const req=c||x.pending,vehicle=row.code==='hit'&&row.cause==='vehicle';
  if(req&&fresh){
   (req.r86Rows||(req.r86Rows=[])).push(i);
   if(vehicle&&!req.r65Chasing&&!req.refusalMarked&&(!req.accident||req.r70VehicleOnly))req.r70VehicleOnly=true;
   else if(!vehicle)req.r70VehicleOnly=false;
   if(vehicle)(req.r70VehicleRows||(req.r70VehicleRows=[])).push(i);
  }
  if(fresh){
   audit('serious-impact-accepted',state,{index:i,code:row.code,source:row.personSource||row.cause,relativeSpeed:row.relativeSpeed??null,...(vehicle?{r70Decision:row.r70Decision,r100RearEnd:r100ActualRearEnd(row)}:{})});
   x.accidents=(x.accidents||0)+1;
   // Keep first unresolved incident as the departure evidence; additional
   // victims are separate rows, never reset the distance/time anchor.
   if(!f.r52Crash||f.r52Crash.phase==='resolved'){
    const limit=row.limit||speedLimit(state);
    f.r52Crash={phase:'warning',r90ImpactRow:i,at:row.at,x:row.x,s:row.s,a:state.a,impactX:row.impactX,impactS:row.impactS,speed:row.speed,kind:row.code,moving:0,travel:0,lastX:row.x,lastS:row.s,clearB:inIncidentConflict(state),departureDistance:R92_RULE.departureMetres,departureSeconds:R92_RULE.departureSeconds};
   }
  }
  if(c){
   c.accident=true;c.r65Impacts=(c.r65Impacts||0)+(fresh?1:0);if(row.code==='pedestrianHit')c.r62Pedestrian=true;
   if(fresh)c.r65Events=(c.r65Events||1)+1;
   return;
  }
  if(req){req.accident=true;req.pedestrian||=row.code==='pedestrianHit';if(fresh)req.impacts=(req.impacts||0)+1;if(fresh)req.rows=(req.rows||1)+1;return;}
  Object.assign(f,{wanted:false,trapped:false,enforcingStarted:false,policeDispatched:false,officerWalking:false,parking:0,parkingLock:false,anchor:null});
  x.pending={reason:'交通事故现场检查',severe:false,at:trip.time,accident:true,pedestrian:row.code==='pedestrianHit',impacts:1,rows:1,x:state.x,s:state.s,r70VehicleOnly:vehicle,r70VehicleRows:vehicle?[i]:[],r86Rows:[i],r86WarnAt:trip.time};
  // The actual incident owns the pending case before clearing old art.
  resetImpoundScene();clearSupport();
  if(r31Autopilot.enabled)r31Autopilot.takeover('请安全停车');flash('请安全停车',1.2);
 }
 function accidentStep(p,dt){
  const f=trip.flags,a=f.r52Crash;if(!a||a.phase==='resolved'||a.phase==='fled')return;
  const c=f.r35Case,v=abs(p.v);
  if(a.clearB&&!a.clearBExit){a.lastX=p.x;a.lastS=p.s;if(inIncidentConflict(p))return;a.clearBExit=true;a.departX=p.x;a.departS=p.s;a.travel=0;a.moving=0;return;}
  const d=Math.hypot(p.x-(a.departX??a.x),p.s-(a.departS??a.s)),step=Math.hypot(p.x-a.lastX,p.s-a.lastS);a.lastX=p.x;a.lastS=p.s;
  if(v>1.2){a.travel+=min(step,v*dt+.3);a.moving+=dt;}
  if(d>a.departureDistance&&a.travel>a.departureDistance&&a.moving>a.departureSeconds&&v>1.2&&c?.stage!=='review'){
   a.phase='fled';a.fledAt=trip.time;const x=pursuitStats();x.accidentFled=(x.accidentFled||0)+1;
   const departure=pursuitEvent('hitAndRun',2500,'肇事后离开现场');
   if(!departure?.plotEvidence){a.phase='warning';audit('departure-rejected',p,{reason:'missing-measured-departure'});return;}
   const rowIndex=trip.infractions.indexOf(departure);audit('flight-verified',p,{impactRow:a.r90ImpactRow,departureRow:rowIndex,travel:a.travel,distance:a.departureDistance});
   if(c&&!c.done){c.r90DepartureRow=rowIndex;r75EnterFlight(c);c.accident=true;c.reason='事故后持续驶离';r73ReleaseTraffic(p,c);}
   else if(x.pending){x.pending.r90DepartureRow=rowIndex;x.pending.severe=true;x.pending.r75Departed=true;x.pending.reason='事故后持续驶离';x.pending.accident=true;}
   flash('警车追来',1.2);if(typeof saveTrip==='function')saveTrip();
  }else if(v<.12&&trip.time-a.at>1.4)a.phase='waiting';
 }
 function dispatchPending(p,lot){
  const x=trip.flags.r38Pursuit,f=trip.flags;
  if(!x?.pending||f.r35Case&&!f.r35Case.done||f.impounded||trip.ended)return;
  const req=x.pending,g=frame(p);
  if(!evidence(req)){audit('dispatch-rejected',p,{reason:req.reason});delete x.pending;return;}
  delete x.pending;startCase(p,g,req.severe,req.reason,req.accident,req);
 }
 function pursuitEvent(code,amount,what){
  const row=offense(code,what,amount);updateLevel();if(typeof saveTrip==='function')saveTrip();return row;
 }
 function cars(p){
  const items=[];
  const add=(id,c)=>{if(c&&!c.pending&&!c.gone&&Number.isFinite(c.x)&&Number.isFinite(c.s)&&Number.isFinite(c.a)&&Number.isFinite(c.v)&&(!c.mesh||c.mesh.root.visible))items.push({id,c});};
  add('lead',ai);add('patrol',{x:2.17,s:p.unit??106,a:PI,v:p.unitSpeed??8.27,gone:(p.unit??106)<-32||p.s>=212||p.x<=-80});
  add('opposite',{x:2.15,s:passingS(p),a:PI,v:p.passSpeed??8,gone:!!p.passPending});
  for(let i=0;i<extraTraffic.length;i++)add('extra'+i,extraTraffic[i]);
  for(const c of loopR26.trafficCars())add(c,c);
  add('hill',hillMeetR24.current());add('r62extra',r62ExtraPose());
  for(const [i,casualty] of r62Incident.bodies(state).entries())items.push({id:'r62casualty'+i,c:{...casualty,v:0,mesh:{halfL:.55,halfW:.45}}});
  return items;
 }
 // Marked geometry, not world-axis assumptions. Loop point is the B→A
 // left lane; road centre is 2.05m to its right. North/A and B junction
 // conflicts are excluded, as are legitimate parking turns.
 function frame(p,forRules=false){
  const q=forRules?loopR26.trafficLane(p):loopR26.project(p.x,p.s,true),pedCase=!forRules&&r65Response();
  if(q&&(forRules||loopR26.branch(p)&&q.off<7.0&&!p.r27NorthTurn||pedCase&&q.off<18&&p.s>278)){
   const d=cos(angleDiff(p.a,q.heading))>=0?1:-1,side=(p.x-q.x)*cos(q.heading)+(p.s-q.s)*sin(q.heading)-2.05;
   const m=q.m,inter=m<37||m>loopR26.length-65||abs(p.x+700)<18&&p.s<296;
   const bend=abs(angleDiff(loopR26.point(m+20).a,loopR26.point(m-20).a));
   return {key:'loop',m,dir:d,a:q.heading+(d<0?PI:0),side,wrong:!inter&&abs(cos(angleDiff(p.a,q.heading)))>.65&&side*d>.8,passable:!inter&&bend<(forRules?.48:.24),lo:pedCase?3:12,hi:loopR26.length-(pedCase?3:12)};
  }
  if(loopR26.southArm(p.x,p.s)){
   const d=cos(p.a)>=0?1:-1;
   return {key:'southB',m:p.s,dir:d,a:d>0?0:PI,side:p.x+700,wrong:false,passable:false,lo:pedCase?206:214,hi:270};
  }
  // A's real zebra crossing is beyond s=218; R62's incident dispatch
  // inherited a route frame that ended *before* it. Use the existing
  // drivable approach for an actual pedestrian accident only, including
  // the northern connection and river parking apron. Ordinary red/wrong
  // way rules retain their previous scope.
  if(pedCase&&p.s>-13&&p.s<264&&(abs(p.x)<8||p.s<27&&p.x>-15&&p.x<0)){
   const d=cos(p.a)>=0?1:-1;
   if(p.s>=218||abs(p.x)>=5)return {key:'bridge',m:p.s,dir:d,a:d>0?0:PI,side:p.x,wrong:false,passable:false,lo:-12.56,hi:259.5};
  }
  if(abs(p.x)<5&&p.s>-13&&p.s<218){
   // The drivable river approach extends all the way to the physical
   // southern barricade. R55 omitted s<=29: both patrols then stopped
   // following a route and could never finish their local scene.
   const d=cos(p.a)>=0?1:-1;return {key:'bridge',m:p.s,dir:d,a:d>0?0:PI,side:p.x,wrong:p.s>29&&abs(cos(p.a))>.65&&p.x*d>.65,passable:p.s>(forRules?29:48)&&p.s<(forRules?216:184),lo:-12.56,hi:pedCase?259.5:212};
  }
  if(p.x<-17&&p.x>-129&&p.s>226.9&&p.s<237.1){
   const d=sin(p.a)>=0?1:-1,side=p.s-232.05;return {key:'city',m:-p.x,dir:d,a:d>0?PI/2:-PI/2,side,wrong:abs(sin(p.a))>.65&&side*d>.65,passable:p.x<(forRules?-17:-38)&&p.x>(forRules?-129:-111),lo:16,hi:127};
  }
  const m=-p.x;
  if(m>=145&&m<914&&abs(p.s-centerS(m))<roadSpan(m)+.2){
   const a=bearing(m),d=cos(angleDiff(p.a,a))>=0?1:-1,side=(p.s-centerS(m))/Math.hypot(1,slope(m)),wide=m>=640&&m<684;
   const inter=m>=684&&m<=720;
   const bend=abs(angleDiff(bearing(m+18),bearing(m-18)));
   return {key:'hill',m,dir:d,a:a+(d<0?PI:0),side,wrong:!inter&&abs(cos(angleDiff(p.a,a)))>.72&&side*d>(wide?.83:1.18),passable:forRules?!inter&&bend<.32:wide&&m<665&&bend<.22,lo:145,hi:911};
  }
  if(pedCase&&p.x>-145&&p.x<45&&abs(p.s-232.05)<22){
   const d=sin(p.a)>=0?1:-1;return {key:'city',m:-p.x,dir:d,a:d>0?PI/2:-PI/2,side:p.s-232.05,wrong:false,passable:false,lo:-40,hi:143};
  }
  if(pedCase&&m>=130&&m<940&&abs(p.s-centerS(m))<roadSpan(m)+22){
   const a=bearing(m),d=cos(angleDiff(p.a,a))>=0?1:-1;
   return {key:'hill',m,dir:d,a:a+(d<0?PI:0),side:p.s-centerS(m),wrong:false,passable:false,lo:135,hi:911};
  }
  return null;
 }
 function pose(f,m,lane=0){
  m=sat(m,f.lo,f.hi);const d=f.dir;
  // lane=0 legal direction, lane=1 opposite lane; continuous lateral blend.
  if(f.key==='southB')return {x:-700-2.05*d*(1-2*lane),s:m,a:d>0?0:PI};
  if(f.key==='bridge')return {x:-2.05*d*(1-2*lane),s:m,a:d>0?0:PI};
  if(f.key==='city')return {x:-m,s:232.05-2.05*d*(1-2*lane),a:d>0?PI/2:-PI/2};
  if(f.key==='loop'){const q=loopR26.point(m),w=4.1*(d>0?lane:1-lane);return {x:q.x+w*cos(q.a),s:q.s+w*sin(q.a),a:q.a+(d<0?PI:0)};}
  const own=d>0?lineS(m):downLineS(m),other=d>0?downLineS(m):lineS(m);
  return {x:-m,s:mix(own,other,lane),a:bearing(m)+(d<0?PI:0)};
 }
 function closestLane(h,p){
  let best=Infinity,lane=0;
  for(let i=0;i<=20;i++){const q=pose(h,h.m,i/20),d=Math.hypot(q.x-p.x,q.s-p.s);if(d<best){best=d;lane=i/20;}}
  return {lane,d:best};
 }
 function relative(p,c,a=p.a){const dx=c.x-p.x,ds=c.s-p.s;return {f:ds*cos(a)-dx*sin(a),l:dx*cos(a)+ds*sin(a)};}
 function sameDirection(p,c,a=p.a){return cos(angleDiff(c.a,a))>.78;}
 function opposingClear(p,list,a,dist=48){
  return !list.some(({c})=>{const z=relative(p,c,a);return cos(angleDiff(c.a,a))<-.65&&z.f>-5&&z.f<max(dist,(abs(p.v)+abs(c.v))*2.2)&&abs(z.l)<6.4;});
 }
 function speedStep(p,dt,limit,prev){
  const f=trip.flags,k=abs(p.v)*3.6,over=p.gear>0&&k>limit+.15,oldLimit=speedLimit(prev),oldK=abs(prev.v||0)*3.6;
  if(f.r73SpeedLimit!==limit){
   f.r58SpeedExposure=0;f.speedLock=false;f.r51FastMajor=false;f.r51FastRow=null;f.r73SpeedLimit=limit;f.r86SpeedTransition=null;
   if(oldLimit>limit&&oldK<=oldLimit*1.2+.1&&oldK>limit+.15&&Math.hypot(p.x-prev.x,p.s-prev.s)>.001){
    f.r86SpeedTransition={at:trip.time,limit,entry:oldK,until:trip.time+min(6,max(1.5,(oldK-limit)/3.6/1.3+1.0))};
    audit('limit-transition',p,{from:oldLimit,to:limit,entry:oldK,until:f.r86SpeedTransition.until});
   }
  }
  const transition=f.r86SpeedTransition;
  if(k<=limit*R92_RULE.speedRatio||p.gear<=0||f.r91HighLimit!==limit){f.r91HighSeconds=0;f.r91HighLimit=limit;}
  else if(!transition){if(!(f.r91HighSeconds>0))audit('r92-speed-start',p,{ratio:k/limit});f.r91HighSeconds=(f.r91HighSeconds||0)+dt;}
  if(transition){
   if(k<=limit+.15||trip.time>transition.until||k>transition.entry+.8||p.gear<=0)f.r86SpeedTransition=null;
   else if(k<=transition.entry+.8){
    if(!f.r35SpeedWarn){f.r35SpeedWarn=true;flash('前方限速，请平缓减速',1.8);}
    return;
   }
  }
  if(over&&!f.r35SpeedWarn){f.r35SpeedWarn=true;flash('请减速',1.2);}
  if(!over){
   f.r35SpeedCalm=(f.r35SpeedCalm||0)+dt;
   // Reset only after safe driving; a tiny dip below the limit is not a
   // fresh violation. This also avoids repeated deductions in one episode.
   if(f.r35SpeedCalm>=RESET_SEC){f.r35SpeedWarn=false;f.speedLock=false;f.r51FastMajor=false;f.r51FastRow=null;f.r58SpeedExposure=0;}
   return;
  }
  // The posted limit remains an immediate warning in manual play, but
  // a small, genuine speed fluctuation (under the agreed +20% threshold)
  // may not silently accumulate until a police dispatch. Only sustained
  // measured excess at or above the charge band earns score.
  if(k<limit*1.2-1e-7){f.r35SpeedCalm=(f.r35SpeedCalm||0)+dt;
   if(!f.speedLock&&f.r35SpeedCalm>=.7)f.r58SpeedExposure=0;
   if(f.r35SpeedCalm>=RESET_SEC){f.speedLock=false;f.r51FastMajor=false;f.r51FastRow=null;f.r58SpeedExposure=0;}
   return;
  }
  f.r35SpeedCalm=0;
  // Speed exposure is solely actual measured speed against the posted
  // physical road limit. A lane change or pass cannot create a speed event.
  f.r58SpeedExposure=(f.r58SpeedExposure||0)+r58GameRisk.speedDose(k,limit,dt);
  const exposure=f.r58SpeedExposure,evidence={speed:k,limit,exposure,r86Episode:'measured-speed'};
  const prior=Number.isInteger(f.r51FastRow)?trip.infractions[f.r51FastRow]:null;
  if(prior?.code==='fast'){prior.exposure=exposure;prior.r58Risk=r58GameRisk.event('fast',evidence);}
  if(exposure+1e-7>=r58GameRisk.lightSpeed&&!f.speedLock){
   f.speedLock=true;const row=offense('fast','超速',PRICES.penalties.fast,{...evidence,severity:'minor'});
   if(row)f.r51FastRow=trip.infractions.indexOf(row);
  }
  let current=Number.isInteger(f.r51FastRow)?trip.infractions[f.r51FastRow]:null;
  if((f.r91HighSeconds||0)>=R92_RULE.speedSeconds-1e-7&&k>limit*R92_RULE.speedRatio&&!f.r51FastMajor){
   f.r51FastMajor=true;f.speedLock=true;
   const proof={kind:'speed',seconds:f.r91HighSeconds,ratio:k/limit};
   if(current?.code==='fast'){
    current.r92Risk=proof;
    upgradeSpeedOffense(current,limit,evidence);
   }else{
    current=offense('fast','持续严重超速',PRICES.penalties.veryFast,{...evidence,severity:'major',r92Risk:proof});if(current)f.r51FastRow=trip.infractions.indexOf(current);
   }
   if(typeof saveTrip==='function')saveTrip();
  }
 }
 function wrongStep(p,dt,prev,lot){
  resetTransient(p);
  const f=trip.flags,k=abs(p.v)*3.6,g=frame(p,true),moving=p.gear>0&&k>4,turn=lawfulParkingTurn(p)||lawfulManualParkingTurn(p,prev)||abs(p.x+700)<18&&abs(p.s-270)<20||abs(p.x)<12&&abs(p.s-232)<16;
  f.r92ParkingTurn=turn&&!(abs(p.x+700)<18&&abs(p.s-270)<20||abs(p.x)<12&&abs(p.s-232)<16);
  // A shallow centre-line straddle is not two seconds of fully opposing travel.
  // Require the car centre beyond its roughly one-metre half-width.
  const oppositeLane=!!(g&&g.wrong&&abs(g.side)>=1.0);
  const wrong=!!(oppositeLane&&!lot&&!turn&&moving);
  const key=g?g.key+':'+g.dir:null;
  if(f.r86WrongKey!==key){f.r86WrongKey=key;f.r92LineDepth=0;f.wrongDist=0;f.r35WrongTime=0;f.wrongLock=false;f.warnWrong=false;f.r58WrongRow=null;pass=null;candidate=null;}
  // Measure only real forward travel on this same physical road. A
  // recovery step, stationary steering, route-frame transition, and
  // centre-line wobble are not sustained opposite-lane travel.
  const old=frame(prev,true),dist=old&&g&&old.key===g.key&&old.dir===g.dir&&p.r54ReliefAt!==p.time?
   max(0,(p.s-prev.s)*cos(g.a)-(p.x-prev.x)*sin(g.a)):0,list=cars(p);
  // A genuine vehicle, including a recently reviewed stationary car,
  // may be passed. Ignore density markers, police and casualty props.
  const civilian=t=>!['patrol','r62extra'].includes(t.id)&&!String(t.id).startsWith('r62casualty')&&!t.c.isPolice;
  const findTarget=(src,frame)=>list.filter(t=>civilian(t)&&sameDirection(src,t.c,frame.a)).map(t=>({...t,z:relative(src,t.c,frame.a)}))
   .filter(t=>t.z.f>1.5&&t.z.f<34&&abs(t.z.l)<2.55&&abs(src.v||p.v)>abs(t.c.v||0)+.15).sort((a,b)=>a.z.f-b.z.f)[0];
  if(!wrong){
   if(pass&&g&&g.key===pass.key&&!g.wrong){
    const target=list.find(t=>t.id===pass.id),completed=target&&relative(p,target.c,g.a).f<-4;
    if(completed){f.r35Passes=(f.r35Passes||0)+1;}
    pass=null;f.r35Passing=false;
   }else if(!g||lot||turn){pass=null;f.r35Passing=false;}
   if(g&&!g.wrong&&g.passable&&!lot&&!turn&&moving){
    const t=findTarget(p,g);
    if(t&&opposingClear(p,list,g.a))candidate={id:t.id,key:g.key,dir:g.dir,at:trip.time,gap:t.z.f};
   }
   if(!oppositeLane||lot||turn||p.gear<=0){
    f.rightTime=(f.rightTime||0)+dt;
    // Any actual return to the lawful side ends the uncharged episode.
    // Keep the existing post-charge de-duplication delay separately.
    if(!f.wrongLock){
     if(g&&old&&g.key===old.key&&!oppositeLane&&!lot&&!turn&&p.gear>0&&trip.time-(f.r92LineAt??-999)>=3&&f.r35WrongTime>=.65&&f.wrongDist>=3&&f.r92LineDepth>=1.65){
      offense('line','单次越线',PRICES.penalties.horn||500,{severity:'minor',distance:f.wrongDist,speed:k,limit:speedLimit(p),r86Episode:'measured-line'});f.r92LineAt=trip.time;
     }
     f.r92LineDepth=0;f.wrongDist=0;f.r35WrongTime=0;f.warnWrong=false;f.r58WrongRow=null;
    }
   }
   if(f.rightTime>=RESET_SEC){f.wrongLock=false;f.warnWrong=false;f.wrongDist=0;f.r35WrongTime=0;f.r58WrongRow=null;}
   return;
  }
  f.rightTime=0;
  // The lane-change boundary may be crossed on the first physics sample
  // after clearing an inspection. Re-evaluate the previous legal pose.
  if(!pass&&(!candidate||trip.time-candidate.at>3)){
   const prior=frame(prev,true),t=prior&&!prior.wrong&&prior.key===g.key&&findTarget(prev,prior);
   if(t)candidate={id:t.id,key:g.key,dir:g.dir,at:trip.time,gap:t.z.f};
  }
  if(!pass&&candidate&&candidate.key===g.key&&candidate.dir===g.dir&&trip.time-candidate.at<=3&&g.passable&&opposingClear(p,list,g.a)){
   const actual=list.find(t=>t.id===candidate.id);
   if(actual&&civilian(actual)&&sameDirection(p,actual.c,g.a)&&relative(p,actual.c,g.a).f>-10&&relative(p,actual.c,g.a).f<35){
    const closing=max(.6,abs(p.v)-max(0,actual.c.v||0)),budget=sat((max(0,candidate.gap)+10)/closing+4,8,16);
    pass={id:candidate.id,key:g.key,dir:g.dir,time:0,dist:0,budget,maxDist:sat(abs(p.v)*budget+10,28,120)};candidate=null;f.r35Passing=true;
   }
  }
  if(pass){
   pass.time+=dt;pass.dist+=dist;
   const t=list.find(t=>t.id===pass.id),z=t&&relative(p,t.c,g.a);
   // No waiver for prolonged travel against traffic, collisions or an
   // oncoming vehicle. After overtaking, return promptly to the left.
   const cleared=z&&z.f<-4;
   if(cleared&&!pass.clearAt)pass.clearAt=pass.time;
   if(g.key===pass.key&&g.dir===pass.dir&&g.passable&&pass.time<pass.budget&&pass.dist<pass.maxDist&&opposingClear(p,list,g.a,20)&&!p.contact&&(!pass.clearAt||pass.time-pass.clearAt<4)){
    f.r35Passing=true;return;
   }
   pass=null;f.r35Passing=false;
  }
  f.r35Passing=false;if(!(f.r35WrongTime>0)&&dist>.0001)audit('r92-wrong-start',p);f.wrongDist=(f.wrongDist||0)+dist;f.r35WrongTime=(f.r35WrongTime||0)+(dist>.0001?dt:0);
  if(f.wrongDist>=r58GameRisk.wrongDistance(speedLimit(p))*.25&&!f.warnWrong){f.warnWrong=true;flash('⚠ 请回左侧车道',2.6);}
  f.r92LineDepth=Math.max(f.r92LineDepth||0,Math.abs(g.side));
  const limit=speedLimit(p),proof={kind:'wrong',seconds:f.r35WrongTime,distance:f.wrongDist};
  if((f.r35WrongTime>=R92_RULE.wrongSeconds-1e-7||f.wrongDist>=R92_RULE.wrongMetres-1e-7)&&!f.wrongLock){
   f.wrongLock=true;const row=offense('wrong','持续逆向行驶',PRICES.penalties.wrong,{speed:k,limit,distance:f.wrongDist,r86Episode:'measured-wrong-distance',severity:'major',r92Risk:proof});if(row)f.r58WrongRow=trip.infractions.indexOf(row);
  }

 }
 function r92CutStep(p,dt,prev,lot){
  const f=trip.flags,g=frame(p,true),old=frame(prev,true),k=abs(p.v)*3.6;
  if(r92CutOwner!==trip){r92CutOwner=trip;r92CutPending=null;}
  if(!g||!old||g.key!==old.key||g.dir!==old.dir||lot||lawfulParkingTurn(p)||lawfulManualParkingTurn(p,prev)||!g.passable||p.gear<=0||k<12||f.r35Passing){r92CutPending=null;return;}
  const list=cars(p),pending=r92CutPending;
  if(pending){
   const car=list.find(o=>o.id===pending.id)?.c;
   if(!car||trip.time-pending.at>1.1)r92CutPending=null;
   else if(pending.v-abs(car.v)>=2.5){
    const cuts=(f.r92Cuts||[]).filter(q=>trip.time-q.at<=R92_RULE.cutWindow);cuts.push({at:trip.time,gap:pending.gap,brake:pending.v-abs(car.v)});f.r92Cuts=cuts;r92CutPending=null;
    if(cuts.length>=2){f.r92Cuts=[];offense('danger','连续变道迫使车辆减速',PRICES.penalties.veryFast,{severity:'major',speed:k,r86Episode:'measured-dangerous-cuts',r92Risk:{kind:'dangerous-cuts',cuts:cuts.slice(-2)}});}
   }
  }
  const lateral=abs((p.x-prev.x)*cos(g.a)+(p.s-prev.s)*sin(g.a));
  if(lateral<.006||pending||p.r54ReliefAt===p.time)return;
  for(const {id,c} of list){if(c.isPolice||String(id).startsWith('r62')||!Number.isFinite(c.v)||abs(c.v)<3)continue;
   const z=relative(p,c,g.a),was=relative(prev,c,old.a),same=sameDirection(p,c,g.a),gap=same?-z.f:z.f;
   if(gap>2&&gap<10&&abs(z.l)<2.45&&abs(was.l)>=2.45&&(!same||abs(c.v)>abs(p.v)+1)){
    r92CutPending={id,at:trip.time,v:abs(c.v),gap};break;
   }
  }
 }
 function trace(p){
  if(!lastTrail||Math.hypot(lastTrail.x-p.x,lastTrail.s-p.s)>.85){
   const q={x:p.x,s:p.s,a:p.a};trail.push(q);lastTrail=q;if(trail.length>320)trail.shift();
  }
 }
 function roadRules(p,dt,prev,lot,limit){resetTransient(p);validateResponse(p);trace(p);accidentStep(p,dt);wrongStep(p,dt,prev,lot);r92CutStep(p,dt,prev,lot);speedStep(p,dt,limit,prev);
  const f=trip.flags;if(trip.time>=(f.r58NextRisk||0)){f.r58NextRisk=trip.time+.25;updateLevel();}
  dispatchPending(p,lot);
 }
 function safePose(q){
  if(!q||!roadFits(q))return false;
  // Priority skips signal timing, never an actual pedestrian already
  // crossing. Give that walker room to clear without getting pushed by
  // the generic NPC collision resolution. An empty zebra is unrestricted.
  if(abs(q.x)<5.3&&q.s>215&&q.s<232&&walkers.some(w=>w.crossing&&
      Number.isFinite(w.wx+w.ws)&&abs(w.wx)<5.35&&abs(q.s-w.ws)<4.6))return false;
  const y=gradeY(-q.x)+garageDepth(-q.x,q.s);
  const casualties=r62Incident.bodies(state);
  return casualties.every(o=>fixtureContactDepth(q,o)<=1e-6)&&!r45Solid.near(q.x,q.s,y,4).some(o=>fixtureContactDepth(q,o)>1e-6);
 }
 function trafficClearPose(q,list){return !list.some(({c:o})=>{const z=relative(q,o,q.a);return carContactDepth({...q,mesh:r74PoliceSize},o)>1e-6||abs(z.f)<(o.mesh?.halfL||2.5)+2.55&&abs(z.l)<(o.mesh?.halfW||.98)+1;});}
 function show(msg,sub){
  const b=document.getElementById('impoundBanner');if(!b)return;b.hidden=false;b.dataset.stage='police';b.dataset.r35='yes';
  const c=trip.flags.r35Case;
  const cue=c?.r102Arrival&&c.r102Arrival.nearAt===undefined&&!c.r65Chasing&&c.stage!=='review'&&c.stage!=='released'?['警车正在赶来','请安全停车']:c?.stage==='review'?[c.r62ArrestGesture?'请下车接受检查':'交警检查','请稍候']:
   c?.r65Chasing&&(c.r99CooperateAge||0)>=R99_BEGINNER.cooperateSeconds&&!playerIntent(state)?['交警正在靠近','请保持停车']:c?.stage==='released'?['检查完毕','可以继续驾驶']:c?.stage==='patrol'?['巡逻搜索','暂时脱离 · 可继续驾驶']:support?.role==='r60-cross'&&c?.stage!=='search'?['前方警车','注意车辆']:c?.stage==='search'?['警笛渐远','注意路况']:c?.stage==='front-lock'||c?.stage==='checkpoint'||c?.stage==='block'||c?.stage==='terminal-close'||c?.stage==='terminal-wait'?['警车靠近','注意车辆']:c?(c.r65Chasing?['逃逸模式','请安全停车']:['交警到场','请安全停车']):['请安全停车','注意路况'];
  document.getElementById('impoundBanTitle').textContent=c?.r65Chasing&&!['review','released','patrol'].includes(c.stage)?'逃逸模式 · '+cue[0].replace(/^逃逸模式$/,'警车追来'):cue[0];
  document.getElementById('impoundBanSub').textContent=cue[1];
  document.getElementById('impoundBanFill').style.width='0%';
  contestPresentation(c);
  r36Hud.police('r38-'+(c?.stage||'pending')+':'+!!c?.severe+':'+!!c?.spawned+':'+(c?.round||1),c?.stage!=='released'&&c?.stage!=='detained');
 }
 function placePolice(q,v,dt=0){
  if(r84Pinned(impoundScene)||!r74MotionClear(state,'primary',impoundScene,q,!dt||!impoundScene.active||!impoundCar.root.visible)){impoundScene.v=0;return false;}
  const turn=dt?angleDiff(q.a,impoundScene.a)/dt:0;
  Object.assign(impoundScene,q,{v});
  impoundCar.root.visible=true;positionCar(impoundCar,q.x,q.s,q.a);r68CarMotion(impoundCar,v,turn,dt);return true;
 }
 function r92Arrived(p,c){
  if(c.r92PrimaryAt!==undefined)return;
  c.r92PrimaryAt=trip.time;r102RecordEntry(p,c);const z=relative(p,impoundScene,p.a);
  audit('r92-primary-arrived',p,{elapsed:trip.time-(c.r86WarnAt??trip.time),distance:Math.hypot(p.x-impoundScene.x,p.s-impoundScene.s),behind:z.f<0});if(z.f>=0)audit('r92-rear-space-unavailable',p,{note:'safe visible approach instead of overlap'});
 }
 function spawnPatrol(p,g,c,initial=false){
  const list=cars(p),staged=c.r102Arrival&&c.r102Arrival.entryAt===undefined,elapsed=staged?r102Elapsed(c):Infinity;
  if(staged&&elapsed<R102_ARRIVAL.entryAfter)return false;
  // Use other unobstructed, physical game lanes for incident arrival.
  if((c.r64SpawnRetry||0)>trip.time)return false;
  c.r64SpawnRetry=trip.time+.18;
  if(!g)return r65SpawnLocal(p,c,list);
  const distances=staged?(elapsed<R102_ARRIVAL.deferNearUntil?[37,33,41,30,45,52,60]:[32,28,24,20,18,14,12,38,46,55,65]):[18,22,14,26,12,30,34,40,48,56,65];
  for(const distance of distances){
   const m=sat(g.m-g.dir*distance,g.lo,g.hi),own=pose(g,m);
   // Real roadside accident vehicles can obstruct the arrival path.
   // Choose the available adjacent game lane at spawn, and hold it
   // until the stationary body is safely behind. No existing unit jumps.
   const obstructed=(c.severe||c.accident||c.r91Driving)&&g.passable&&list.some(({c:o})=>{const z=relative(own,o,g.a);return z.f>0&&z.f<38&&abs(z.l)<2.4&&abs(o.v)<2;});
   const lanes=obstructed?[1,0,.5]:[0,1,.5];
   for(const lane of lanes){
    const q=pose(g,m,lane);
    if((c.r65Chasing||staged&&elapsed<R102_ARRIVAL.deadline)&&!r84ArrivalClear(p,q))continue;
    const d=Math.hypot(q.x-p.x,q.s-p.s);
    if(d>=(staged&&elapsed<R102_ARRIVAL.deferNearUntil?28:11)&&safePose(q)&&trafficClearPose(q,list)){
     if(!placePolice(q,distance<0?0:min(18,max(staged?7:5,Math.abs(p.v)*.90))))continue;impoundScene.active=true;impoundScene.phase='r35_tail';
     c.policeM=m;c.policeKey=g.key;c.policeDir=g.dir;c.lane=lane;c.spawned=true;c.accidentBypass=lane===1;if(c.r65Chasing||staged)r84Reveal(impoundCar,p,q,staged);r92Arrived(p,c);return true;
    }
   }
  }
  return r65SpawnLocal(p,c,list);
 }
 function r65SpawnLocal(p,c,list){
  // Nearby lawful game spawn on the existing drivable surface only.
  const staged=c.r102Arrival&&c.r102Arrival.entryAt===undefined,early=staged&&r102Elapsed(c)<R102_ARRIVAL.deferNearUntil;
  const distances=staged?(early?[37,33,41,30,45,52]:[28,24,20,16,12,9,34,42,52]):[16,12,20,24,28,9,34,42,52];
  for(const f of [-1,1])for(const d of distances)for(const l of [-2.05,2.05,0,-4.1,4.1]){
   const q={x:p.x-f*d*sin(p.a)+l*cos(p.a),s:p.s+f*d*cos(p.a)+l*sin(p.a),a:p.a};
   if((c.r65Chasing||staged&&r102Elapsed(c)<R102_ARRIVAL.deadline)&&!r84ArrivalClear(p,q))continue;
   if(!safePose(q)||!trafficClearPose(q,list)||carContactDepth(q,p)>0)continue;
   // A distant generic entry near junctions must connect to the same
   // physical road/deck. Reserve the proven older local fallback for
   // obstructed scenes after the initial approach window.
   if(early){
    const deck=o=>gradeY(-o.x)+garageDepth(-o.x,o.s)+loopR26.deckOffset(o.x,o.s);
    if(abs(deck(q)-deck(p))>2.5||![.15,.30,.45,.60,.75,.90].every(t=>roadPointClear(mix(q.x,p.x,t),mix(q.s,p.s,t))))continue;
   }
   const h=frame(q);if(!placePolice(q,staged&&h&&f<0?5:0))continue;impoundScene.active=true;impoundScene.phase='r35_tail';c.spawned=true;if(c.r65Chasing||staged)r84Reveal(impoundCar,p,q,staged);if(h){c.policeKey=h.key;c.policeDir=h.dir;c.policeM=h.m;c.lane=closestLane(h,q).lane;}r92Arrived(p,c);return true;
  }return false;
 }
 function startCase(p,g,repeated,reason,accident=false,req={}){
  const f=trip.flags,x=updateLevel();x.cases=(x.cases||0)+1;
  const c={stage:'tail',age:0,roundAge:0,round:1,refusal:0,refusalMarked:false,stop:0,review:0,severe:repeated,reason:repeated?'累计高风险驾驶表现':reason||'持续逆向行驶',lane:0,policeM:g?g.m-g.dir*24:0,policeKey:g?.key||'',policeDir:g?.dir||1,siren:0,done:false,spawned:false,trailIndex:0,lost:0};
  if(accident){c.accident=true;c.r62Pedestrian=f.r52Crash?.kind==='pedestrianHit';c.reason=c.r62Pedestrian?'重大行人事故现场处理':reason;if(f.r52Crash?.phase==='fled'&&accident){c.refusalMarked=true;c.refusal=10;c.severe=true;}}
  Object.assign(c,{r65Events:req.rows||1,r65Impacts:req.impacts||0,r65Chasing:!!r89FlightEvidence(req),r65ChaseAt:trip.time,r75Mode:'inspection',r75FlightMotion:0,r75Quiet:0,r75QuietTravel:0,r65Origin:{x:req.x??p.x,s:req.s??p.s},r65Last:{x:p.x,s:p.s},r65Travel:0,r65Moving:0,r65Stopped:0});c.r62Pedestrian||=!!req.pedestrian;c.r70VehicleOnly=!!req.r70VehicleOnly;c.r70VehicleRows=req.r70VehicleRows||[];
  if(req.r76Parking)c.r76Parking=req.r76Parking;
  c.r86Rows=(req.r86Rows||[]).slice();c.r90DepartureRow=req.r90DepartureRow;c.r91RefusalRow=req.r91RefusalRow;c.r91Driving=!!req.r91Driving;c.r86WarnAt=req.r86WarnAt??trip.time;
  f.r35Case=c;audit('inspection-dispatched',p,{reason,rows:c.r86Rows,accident:!!accident,parking:c.r76Parking||null});
  if(c.r65Chasing)r75EnterFlight(c);else{c.severe=false;c.refusalMarked=false;}
  if(r31Autopilot.enabled)r31Autopilot.takeover('请安全停车');
  f.anchor=null;f.parking=0;f.parkingLock=false;f.parkingWarned=false;f.policeDispatched=false;f.officerWalking=false;
  resetImpoundScene();window._arrestSnapshotUrl='';window._captureArrestSnap=false;
  // Some measured vehicle collisions are classified by R92 as dangerous
  // driving rather than a severe incident. Stage their visual responder too,
  // without changing the case classification or its evidence/refusal paths.
  const vehicleImpact=c.r70VehicleRows.some(i=>{const row=trip.infractions[i];return row?.code==='hit'&&row.actualImpact&&row.cause==='vehicle';});
  if(accident||vehicleImpact){
   c.r102Arrival={at:Number.isFinite(f.r52Crash?.at)?f.r52Crash.at:c.r86WarnAt};
   audit('r102-accident-siren-cue',p,{elapsed:r102Elapsed(c),distance:78,entryAfter:R102_ARRIVAL.entryAfter});
  }else spawnPatrol(p,g,c,true);
  show(accident?'🚨 事故现场检查 · 警车出动':'🚨 危险驾驶 · 警车出动','请停车配合检查');
  flash('请安全停车',1.2);
  if(typeof saveTrip==='function')saveTrip();
 }
 function requestParkingCheck(p,info){
  if(!info||trip.ended||r65Response())return false;
  const f=trip.flags;
  const id=Math.max(f.r76ParkingSeq||0,...trip.infractions.map(r=>r.r76ParkingId||0))+1;
  f.r76ParkingSeq=id;
  const title=info.code==='crosswalk'?'占压斑马线违停':info.title.replace('停车提醒','违停');
  const event={id,code:info.code,title,where:namedPlace(p),x:p.x,s:p.s,at:trip.time};
  return !!offense(event.code,event.title,PRICES.penalties[event.code]||500,{severity:'minor',speed:0,r76Parking:event});
 }
 // Reuse the same physical cruiser after a parking-check refusal. The
 // existing parked-car check and fee remain untouched; only the subsequent
 // chase enters the improved moving-traffic state machine.
 function parkingPursuit(p,legacy=false){
  if(legacy||!recording){validateResponse(p);return false;}
  const f=trip.flags,x=pursuitStats(),g=frame(p),h=impoundScene.active?frame(impoundScene):null;
  const valid=!!(h&&safePose(impoundScene)&&carContactDepth(impoundScene,p)<=0);
  x.cases=(x.cases||0)+1;if(!legacy)x.refusals=(x.refusals||0)+1;
  f.wanted=false;f.trapped=false;
  if(!legacy)pursuitEvent('refusal',1500,'未配合停车检查');
  let lane=valid?closestLane(h,impoundScene).lane:0;
  const c={stage:'tail',age:0,roundAge:0,round:1,refusal:10,refusalMarked:true,stop:0,review:0,severe:true,
    reason:'未配合停车检查',lane,policeM:valid?h.m:(g?.m||0),policeKey:valid?h.key:(g?.key||''),policeDir:valid?h.dir:(g?.dir||1),done:false,spawned:valid,lost:0};
  c.r86Fixture=true;r75EnterFlight(c);f.r35Case=c;clearSupport();
  if(r31Autopilot.enabled)r31Autopilot.takeover('请安全停车');
  impoundOfficer.root.visible=false;
  if(valid){impoundScene.phase='r35_tail';impoundCar.root.visible=true;}
  else{resetImpoundScene();if(g)spawnPatrol(p,g,c,true);}
  show('🚨 警车出动','请停车配合检查');flash('🚨 请停车配合检查',2.8);
  if(typeof saveTrip==='function')saveTrip();
 }
 function loseContact(p,c){
  const x=pursuitStats();x.escapes=(x.escapes||0)+1;
  c.stage='search';resetContest(c);c.searchAge=0;if(c.r90RoadBreak)c.arcadeBreak=10;else if(c.r75Quiet>0)c.arcadeBreak=6;c.lost=0;c.stop=0;c.stopOrder=false;c.closeAge=0;c.orderLost=0;c.severe=true;c.reason=c.accident&&trip.flags.r52Crash?.phase==='fled'?'肇事后离开现场 · 追逐记录累计':'未配合检查 · 追逐记录累计';
  // A genuinely crossed game blocker followed by loss of every local
  // responder opens a short search beat. It does not award escape: the
  // stricter real separation/travel samples in r75EscapeProgress still
  // have to succeed, and no unit is removed or moved to a new position.
  if(c.r65Chasing&&trip.time-(c.r93GatePassedAt??-999)<12&&abs(p.v)>3&&r80Units(p).length>=2&&r80Units(p).every(o=>o.dist>32)){
   c.arcadeBreak=max(c.arcadeBreak||0,10.5);audit('r93-gate-search-window',p,{units:r80Units(p).length});
  }
  trip.flags.trapped=false; // retain the actual patrol; no disappearance or respawn jump
  pursuitEvent('escape',Math.min(5500,2500+(x.escapes-1)*1000),'未配合检查 · 追逐脱离');
  audit('search-enter',p,{roadBreak:!!c.r90RoadBreak,actualDistance:Math.hypot(p.x-impoundScene.x,p.s-impoundScene.s),rows:c.r86Rows||[]});
  show('警笛渐远','注意路况');
 }
 function tryRecontact(p,c,g,dt){
  c.searchAge=(c.searchAge||0)+dt;contestPresentation(c);
  const x=pursuitStats(),list=cars(p);
  const arcade=c.arcadeBreak&&c.searchAge<c.arcadeBreak;
  if(!impoundScene.active||!c.spawned){if(g)spawnPatrol(p,g,c);}
  if(g&&g.key===c.policeKey&&g.dir===c.policeDir&&impoundScene.active){
   const gap=(g.m-c.policeM)*g.dir,desired=arcade?min(impoundScene.v,7):min(g.passable?27:15,max(0,abs(p.v)+(gap-9)*.7));
   const v=toward(impoundScene.v,desired,dt*6),m=sat(c.policeM+g.dir*v*dt,g.lo,g.hi),q=pose(g,m,c.lane=toward(c.lane,0,dt*.5));
   if(safePose(q)&&trafficClearPose(q,list)&&(!support||carContactDepth(q,support)<=0)&&Math.hypot(q.x-p.x,q.s-p.s)>7){if(placePolice(q,v,dt))c.policeM=m;else impoundScene.v=0;}
  }else if(impoundScene.active&&!arcade){
   moveTrail(p,c,dt);const h=frame(impoundScene);if(g&&h&&g.key===h.key&&g.dir===h.dir){const ll=closestLane(h,impoundScene);if(ll.d<.7){c.policeKey=h.key;c.policeDir=h.dir;c.policeM=h.m;c.lane=ll.lane;}}
  }
  supportStep(p,c,g,dt,list);
  const dist=impoundScene.active?Math.hypot(p.x-impoundScene.x,p.s-impoundScene.s):Infinity;
  if((c.r90RoadBreak?c.searchAge>=2:c.searchAge>=max(4,c.arcadeBreak||0))&&(dist<(c.r90RoadBreak?22:38)||c.r62Pedestrian&&support&&Math.hypot(p.x-support.x,p.s-support.s)<(c.r90RoadBreak?22:38))&&g&&(c.r62Pedestrian||!inLot(p)&&!p.entry&&!p.leaving)){
   c.stage='tail';delete c.arcadeBreak;delete c.r90RoadBreak;resetContest(c);c.round=(c.round||1)+1;c.roundAge=0;c.lost=0;c.stop=0;c.stopOrder=false;c.closeAge=0;c.orderLost=0;x.reacquisitions=(x.reacquisitions||0)+1;
   show('🚨 再次拦截','请安全停车');flash('🚨 再次交通检查',2.8);
   if(typeof saveTrip==='function')saveTrip();
  }else show('警笛渐远','注意路况');
  return true;
 }
 // Local static footpath on the actual roadway. Find a walkable route
 // around both car bodies instead of pushing an officer into a bonnet.
 function officerPath(p,localFallback=false){
  const choice=trip.flags.r35Case?.reviewUnit,cruiser=choice==='support'&&support?support:choice==='extra'&&r62ExtraPose()?r62Extra:impoundScene;
  // Never build a city-scale walking grid from a far-off patrol.
  if(Math.hypot(cruiser.x-p.x,cruiser.s-p.s)>21)return null;
  const bodies=[p,...r77PatrolBodies(p,true).map(z=>z.q)];
  const casualties=r62Incident.bodies(state);
  const clear=(x,s)=>{
   const y=gradeY(-x)+garageDepth(-x,s);
   // A walking officer may use the narrow, physically clear pedestrian
   // shoulder. No shortcut through a shop, pole, car or road barrier.
   const shoulder=roadPointClear(x,s)||[.45,.9,1.35].some(r=>[0,1,2,3,4,5,6,7].some(i=>roadPointClear(x+r*cos(i*PI/4),s+r*sin(i*PI/4))));
   return shoulder&&casualties.every(o=>Math.hypot(x-o.x,s-o.s)>.75)&&r45Solid.walkerClear(x,y,-s,.27)&&bodies.every(b=>{const z=relative(b,{x,s},b.a);return abs(z.f)>2.78||abs(z.l)>1.28;});
  };
  const pos=(b,l,f)=>({x:b.x+l*cos(b.a)-f*sin(b.a),s:b.s+l*sin(b.a)+f*cos(b.a)});
  const starts=[-1,1].flatMap(side=>[.6,-.7,1.8,-1.8].flatMap(f=>[1.53,1.82].map(l=>pos(cruiser,side*l,f)))).filter(q=>clear(q.x,q.s));
  let ends=[...[-1,1].flatMap(side=>[-.6,.6,1.75,-1.75].map(f=>pos(p,side*1.56,f))),...[-1,1].flatMap(side=>[.55,1.5].flatMap(l=>[3.03,-3.03].map(f=>pos(p,side*l,f))))].filter(q=>clear(q.x,q.s));
  if(localFallback&&!ends.length){for(const r of [3.65,4.2,4.8,5.4])for(let j=0;j<16;j++){const q={x:p.x+r*cos(j*PI/8),s:p.s+r*sin(j*PI/8)};if(clear(q.x,q.s))ends.push(q);} }
  if(!ends.length)return null;
  if(localFallback){for(const e of ends)for(const radius of [4.5,3.6,2.3,1.1,.55])for(let j=0;j<16;j++){const q={x:e.x+radius*cos(j*PI/8),s:e.s+radius*sin(j*PI/8)};if(clear(q.x,q.s)){const n=Math.ceil(radius/.20);if(Array.from({length:n+1},(_,k)=>k/n).every(t=>clear(mix(q.x,e.x,t),mix(q.s,e.s,t)))){trip.flags.r35Case.r65SafeInspectDist=Math.max(3.65,Math.hypot(e.x-p.x,e.s-p.s)+.12);return [q,e];}}}return null;}
  if(!starts.length)return null;
  const line=(a,b)=>{const d=Math.hypot(b.x-a.x,b.s-a.s),N=max(1,Math.ceil(d/.20));for(let i=0;i<=N;i++)if(!clear(mix(a.x,b.x,i/N),mix(a.s,b.s,i/N)))return false;return true;};
  let best=null;
  // Fast direct path first; only build the walking grid when necessary.
  for(const start of starts)for(const end of ends){
   const len=Math.hypot(start.x-end.x,start.s-end.s);
   if((!best||len<best.len)&&line(start,end))best={path:[start,end],len};
  }
  if(best)return best.path;
  const grid=.45,x0=Math.floor((min(p.x,cruiser.x)-4)/grid)*grid,s0=Math.floor((min(p.s,cruiser.s)-4)/grid)*grid;
  const W=Math.ceil((abs(p.x-cruiser.x)+8)/grid)+1,H=Math.ceil((abs(p.s-cruiser.s)+8)/grid)+1;
  const nodes=new Map();
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=x0+i*grid,s=s0+j*grid;if(clear(x,s))nodes.set(j*W+i,{id:j*W+i,x,s});}
  const queue=[],prev=new Map(),origin=new Map(),goals=new Map();
  for(const q of nodes.values()){
   const st=starts.find(z=>Math.hypot(q.x-z.x,q.s-z.s)<.73&&line(z,q));
   if(st){queue.push(q.id);prev.set(q.id,null);origin.set(q.id,st);}
   const end=ends.find(z=>Math.hypot(q.x-z.x,q.s-z.s)<.73&&line(q,z));
   if(end)goals.set(q.id,end);
  }
  let hit=null;
  for(let idx=0;idx<queue.length&&hit===null;idx++){
   const id=queue[idx],q=nodes.get(id);if(goals.has(id)){hit=id;break;}
   const i=id%W,j=(id-i)/W;
   for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
    if(i+di<0||i+di>=W||j+dj<0||j+dj>=H)continue;
    const n=(j+dj)*W+i+di,r=nodes.get(n);
    if(r&&!prev.has(n)&&line(q,r)){prev.set(n,id);origin.set(n,origin.get(id));queue.push(n);}
   }
  }
  if(hit!==null){
   let path=[goals.get(hit)];for(let id=hit;id!==null;id=prev.get(id))path.push(nodes.get(id));path.push(origin.get(hit));path.reverse();
   const smooth=[path[0]];let at=0;
   while(at<path.length-1){let next=at+1;for(let i=path.length-1;i>next;i--)if(line(path[at],path[i])){next=i;break;}smooth.push(path[next]);at=next;}
   best={path:smooth};
  }
  return best?.path||null;
 }
 // Arrival and settlement are game state, not a consequence of the
 // 3D hand/citation animation finishing successfully. Test the actual
 // officer's coordinates beside/outside the player's body.
 function officerBeside(p){
  if(!impoundOfficer.root.visible||!Number.isFinite(impoundScene.offX)||!Number.isFinite(impoundScene.offS))return false;
  const z=relative(p,{x:impoundScene.offX,s:impoundScene.offS},p.a);
  return Math.hypot(z.f,z.l)<=(trip.flags.r35Case?.r65SafeInspectDist||3.65)&&(abs(z.f)>2.7||abs(z.l)>1.28);
 }
 function animateOfficer(p,c,dt){
  if(impoundOfficer.root.visible&&!Array.isArray(c.footPath)){
   if(officerBeside(p)){c.footPath=[{x:impoundScene.offX,s:impoundScene.offS}];c.footIndex=1;}
   else impoundOfficer.root.visible=false;
  }
  if(!impoundOfficer.root.visible){
   if(trip.time<(c.nextFootTry||0))return false;
   c.footPath=officerPath(p);c.footIndex=1;
   if(!c.footPath){
    const nearby=r80Units(p).filter(u=>u.dist<=21).sort((a,b)=>a.dist-b.dist);
    const next=nearby.find(u=>u.id===c.reviewUnit);
    if(nearby.length>1){
     const i=next?nearby.indexOf(next):0;c.reviewUnit=nearby[(i+1)%nearby.length].id;
     c.footPath=officerPath(p);
    }
   }
   if(!c.footPath&&c.reviewAge>2.5)c.footPath=officerPath(p,true);
   if(!c.footPath){c.nextFootTry=trip.time+1.2;return false;}
   const q=c.footPath[0];
   impoundScene.offX=q.x;impoundScene.offS=q.s;impoundScene.offPhase=0;impoundOfficer.root.position.set(q.x,gradeY(-q.x)+garageDepth(-q.x,q.s)+.03,-q.s);impoundOfficer.root.visible=true;
  }
  if(c.footIndex>=c.footPath.length){
   if(!officerBeside(p)){impoundOfficer.root.visible=false;c.footPath=null;c.nextFootTry=trip.time+.25;return false;}
   // First record the actual arrival. A failing optional gesture cannot
   // discard the arrival or postpone the result.
   if(!Number.isFinite(c.r61ArrivedAt)){
    c.r61ArrivedAt=trip.time;
    if(c.r65Chasing)audit('r99-officer-arrived',p,{kind:c.r65ReviewKind,unit:c.reviewUnit,reviewElapsed:trip.time-(c.r86ReviewAt??trip.time)});
   }
   c.review=(Number(c.review)||0)+dt;
   try{
    if(typeof impoundOfficer.enforce==='function')impoundOfficer.enforce(c.review);else impoundOfficer.walk(0,0);
    impoundOfficer.root.rotation.y=Math.atan2(impoundScene.offX-p.x,p.s-impoundScene.offS);
    if(c.r65Chasing&&c.review>=2.0){
     // Non-violent fictional arrest beat: the officer concludes the record,
     // lowers the clipboard and visibly signals the driver to leave the car.
     const t=ease(sat((c.review-2.0)/.65));
     const arm=impoundOfficer.limbs.find(l=>l.d>0);
     if(arm){arm.shoulder.rotation.x=mix(arm.shoulder.rotation.x,1.30,t);arm.shoulder.rotation.z=mix(arm.shoulder.rotation.z,.42,t);arm.elbow.rotation.x=mix(arm.elbow.rotation.x,.50,t);}
     c.r62ArrestGesture=true;show('抓捕现场','请配合检查');
    }
   }catch(e){if(!c.r61GestureWarned){c.r61GestureWarned=true;console.warn('检查动作不可用，继续结算',e);}}
   return true;
  }
  const spot=c.footPath[c.footIndex],dx=spot.x-impoundScene.offX,ds=spot.s-impoundScene.offS,dist=Math.hypot(dx,ds);
  if(dist<.08){c.footIndex++;return false;}
  const k=min(dist,1.85*dt)/dist;impoundScene.offX+=dx*k;impoundScene.offS+=ds*k;
  impoundScene.offPhase+=dt*7;impoundOfficer.root.rotation.y=Math.atan2(-dx,ds);
  impoundOfficer.root.position.set(impoundScene.offX,gradeY(-impoundScene.offX)+garageDepth(-impoundScene.offX,impoundScene.offS)+.03,-impoundScene.offS);
  try{impoundOfficer.walk(impoundScene.offPhase,1);}catch(e){if(!c.r61GestureWarned){c.r61GestureWarned=true;console.warn('检查步行动作不可用，继续靠近',e);}}
  return false;
 }
 function beginReview(p,c,kind=null,preferred=null){
  kind=kind||(c.r65Chasing?'boxed':'cooperate');
  // A quiet or temporarily wedged driver may be inspected in the ordinary
  // single-car story, but neither situation is a valid pursuit capture.
  if(c.r65Chasing&&kind!=='boxed'&&kind!=='surrender')return false;
  if(kind==='boxed'&&!captureCandidate(p,c)){resumeChase(c);return false;}
  c.r86ReviewAt=trip.time;audit('review-start',p,{kind,rows:c.r86Rows||[]});c.r65ReviewKind=kind;c.r65StopAnchor||={x:p.x,s:p.s};
  c.r66ReviewSec=r67ReviewDuration(r66ChallengeProfile(trip.infractions,c),kind);
  if(kind==='boxed'){
   if(!c.r54Boxed){c.r54Boxed=true;const x=pursuitStats();x.r54Boxed=(x.r54Boxed||0)+1;x.frontLocks=(x.frontLocks||0)+1;}
   const ev=r78ClosureEvidence(p,c);c.r59Proof={at:trip.time,x:p.x,s:p.s,a:p.a,contacts:ev.contacts,stoppedTraffic:ev.stoppedTraffic||0};
   if(c.r59PriorExternal===undefined)c.r59PriorExternal=external;
   external=true; // show the real scene, not a new scripted collision.
   flash('请等候检查',1.2);
  }
  if(kind!=='boxed')c.r59Proof={at:trip.time,x:p.x,s:p.s,a:p.a,contacts:[]};
  if(c.r59PriorExternal===undefined)c.r59PriorExternal=external;external=true;
  c.stage='review';c.reviewUnit=preferred||localPatrol(p,21)?.id||'primary';c.review=0;c.reviewAge=0;impoundScene.phase='r35_review';impoundScene.v=0;if(support)support.v=0;if(r62Extra)r62Extra.v=0;
  // No stale animation from an earlier pursuit round or restored save.
  delete c.r61ArrivedAt;delete c.r62ArrestGesture;delete c.r83HandsSince;delete c.r83PoseReady;delete c.r83ExitStart;delete c.r83ExitRetry;delete c.r83NextSpot;delete c.r65SafeInspectDist;c.footPath=null;c.footIndex=0;c.nextFootTry=0;c.snap=false;impoundOfficer.root.visible=false;
  const x=pursuitStats();if(!c.reviewCounted){c.reviewCounted=true;x.interceptions=(x.interceptions||0)+1;}
  show('🚔 正在检查',c.severe?'请等待检查结果':'请等待交警检查');
  return true;
 }
 // R49 final fictional confrontation on a clear in-game surface. The
 // already present forward car finishes its animation facing the stopped
 // player. Physical swept poses maintain a tiny bumper clearance; no
 // collision penetration, warp or remote forced steering is introduced.
 function frontClear(q,p,list,other){
  q={...q,mesh:r74PoliceSize};
  if(!safePose(q)||list.some(({c:o})=>carContactDepth(q,o)>1e-6)||carContactDepth(q,p)>1e-6||
     other&&carContactDepth(q,other)>-.025)return false;
  if(typeof r45Fixtures==='function'&&r45Fixtures(q,4).some(o=>fixtureContactDepth(q,o)>0))return false;
  return true;
 }
 // R56: stopped pursuit scenes on the original riverside dead-end.
 // Police may reposition locally at low speed; no modification to player
 // pedals, gear, velocity, steering or road mask. Two reachable targets
 // are tried, or one against a real road boundary. A failed plan leaves
 // the player free to move and retries when the nearby geometry changes.
 function terminalArea(p){return p.x>-15&&p.x<5&&p.s<30&&p.s>-13;}
 function terminalPlan(p,c){
  if(!c.r65Chasing||!c.severe||(!terminalArea(p)&&(c.r80Still||0)<3.5&&!support)||!r67LowSpeed(p.v)||!impoundScene.active||
      (c.r56Retry||0)>trip.time)return false;
  c.r56Retry=trip.time+.8;
  const all=r80Units(p),units=all.filter(z=>z.dist<36);
  if(!units.length)return false;
  const anchorKey=[Math.round(p.x/.20),Math.round(p.s/.20),Math.round(p.a/.08)].join('|');
  if(c.r83PatrolAt&&c.r83TerminalAnchor!==anchorKey){
   c.r83TerminalAnchor=anchorKey;c.r83TerminalTried=[];
  }
  const baseList=cars(p).filter(o=>o.id!=='r62extra'),localFixtures=r45Fixtures(p,38);
  const listFor=id=>[...baseList,...all.filter(z=>z.id!==id).map(z=>({id:z.id,c:z.q}))];
  const build=(z,sign,other,sideGoal=null)=>{
   const list=listFor(z.id);
   const q=z.q,aligned=cos(angleDiff(q.a,p.a))>=0?p.a:p.a+PI;
   const goal=sideGoal||{x:p.x-sign*4.87065*sin(p.a),s:p.s+sign*4.87065*cos(p.a),a:aligned};
   if(!sideGoal&&carContactDepth(p,q)>=-.012&&Math.sign(z.f)===sign&&abs(z.l)<2.65)return {id:z.id,path:[],goal:{x:q.x,s:q.s,a:q.a},sign,finished:true};
   const clear=r=>{r={...r,mesh:r74PoliceSize};return safePose(r)&&list.every(({c:o})=>carContactDepth(r,o)<=1e-6)&&carContactDepth(r,p)<=1e-6&&(!other||carContactDepth(r,other)<=-.025)&&localFixtures.every(o=>fixtureContactDepth(r,o)<=0);};
   const targetKey=[z.id,Math.round(goal.x/.25),Math.round(goal.s/.25),Math.round(goal.a/.1)].join(':');
   if(c.r83TerminalTried?.includes(targetKey)&&!sameTarget(q,goal))return null;
   function sameTarget(a,b){return Math.hypot(a.x-b.x,a.s-b.s)<.025&&abs(angleDiff(a.a,b.a))<.035;}
   if(r84Pinned(q)||!clear(goal))return null;
   // Try nearby lane-change waypoints, never crossing the player. Each
   // segment is swept before use, and will be swept again as it moves.
   const same=(a,b)=>Math.hypot(a.x-b.x,a.s-b.s)<.015&&abs(angleDiff(a.a,b.a))<.02;
   function link(a,b){
    const dist=Math.hypot(a.x-b.x,a.s-b.s),turn=angleDiff(b.a,a.a),n=max(1,Math.ceil(dist/.20),Math.ceil(abs(turn)/.075));
    for(let j=1;j<=n;j++){const t=j/n;if(!clear({x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),a:a.a+turn*t}))return false;}
    return true;
   }
   const lateral=(l,f,a=aligned)=>({x:p.x+l*cos(p.a)-f*sin(p.a),s:p.s+l*sin(p.a)+f*cos(p.a),a});
   if(same(q,goal))return {id:z.id,path:[],goal,sign,finished:true,score:0};
   if(link(q,goal))return {id:z.id,path:[goal],goal,sign,finished:false,score:Math.hypot(goal.x-q.x,goal.s-q.s)+abs(angleDiff(goal.a,q.a))*.8};
   const routes=[];
   if(sideGoal){const zGoal=relative(p,goal,p.a);routes.push([lateral(zGoal.l,z.f,q.a),goal],[lateral(zGoal.l,zGoal.f,q.a),goal]);}
   if(!sideGoal)for(const side of [-1,1])for(const offset of [3.9,3.0,2.6])for(const forward of [6.3,7.6,9.3]){
    // The first lateral leg starts beside the existing patrol, not
    // at the destination. Otherwise a patrol behind another stopped
    // car tries to cut through it diagonally and retries forever.
    routes.push([lateral(side*offset,z.f,q.a),lateral(side*offset,sign*forward,q.a),lateral(side*offset,sign*forward),lateral(0,sign*forward),goal]);
    routes.push([lateral(side*offset,sign*forward,q.a),lateral(side*offset,sign*forward),lateral(0,sign*forward),goal]);
    routes.push([lateral(side*offset,sign*forward,q.a),lateral(0,sign*forward),goal]);
   }
   let best=null,score=Infinity;
   for(const path of routes){
    let from=q,len=0,ok=true;const steps=[];
    for(const to of path){
     if(same(from,to))continue;
     if(!link(from,to)){ok=false;break;}
     len+=Math.hypot(to.x-from.x,to.s-from.s)+abs(angleDiff(to.a,from.a))*.8;steps.push(to);from=to;
    }
    if(ok&&len<score){score=len;best=steps;}
   }
   return best?{id:z.id,path:best,goal,sign,finished:!best.length,score}:null;
  };
  const picks=[];
  const otherFor=id=>null;
  for(const z of units)for(const sign of [-1,1]){
   const plan=build(z,sign,otherFor(z.id));if(plan)picks.push(plan);
  }
  // Move one visible vehicle at a time so neither crosses the other.
  // Prefer an unfinished target and preserve an actual existing contact.
  const covered=new Set(picks.filter(q=>q.finished).map(q=>q.sign));
  const free=picks.filter(q=>!q.finished&&!covered.has(q.sign));
  free.sort((a,b)=>(a.score||0)-(b.score||0));
  if(!free.length&&support&&units.some(z=>carContactDepth(p,z.q)>=-.22)){
   const key=[p.x.toFixed(2),p.s.toFixed(2),p.a.toFixed(3)].join('|');
   if(c.r78SideKey!==key){c.r78SideKey=key;c.r78SideTried=[];}
   for(const z of units.filter(z=>carContactDepth(p,z.q)<-.22).sort((a,b)=>a.dist-b.dist)){
    const aligned=cos(angleDiff(z.q.a,p.a))>=0?p.a:p.a+PI;
    for(const sign of [Math.sign(z.l)||1,-(Math.sign(z.l)||1)])for(const f of [.45,1.35,-.65,-1.55,0]){
     const mark=[z.id,sign,f].join(':');if(c.r78SideTried.includes(mark))continue;
     const l=sign*(.92+r74PoliceSize.halfW+.001);
     const goal={x:p.x+l*cos(p.a)-f*sin(p.a),s:p.s+l*sin(p.a)+f*cos(p.a),a:aligned};
     const plan=build(z,0,otherFor(z.id),goal);
     if(plan&&!plan.finished){plan.sideMark=mark;free.push(plan);}
    }
   }
   free.sort((a,b)=>(a.score||0)-(b.score||0));
  }
  // R80: a car stopped sideways or in a curved approach needs a
  // contact goal on the actual roadway, not merely along its nose axis.
  // Search radial game poses around the stationary player, using actual
  // SAT geometry, nearby fixtures and swept motion. A parked police body
  // may reposition if its old contact is not effective and another
  // vehicle could not close. No invisible obstruction or input override.
  if(!free.length&&(c.r80Still||0)>=3.5){
   const key=[Math.round(p.x/.12),Math.round(p.s/.12),Math.round(p.a/.08),...units.flatMap(z=>[z.id,z.q.x.toFixed(0),z.q.s.toFixed(0)])].join('|');
   if(c.r80LocalKey!==key){c.r80LocalKey=key;c.r80LocalTried=[];}
   const local=[],g=frame(p);
   const fixed=[...r45Solid.near(p.x,p.s,gradeY(-p.x)+garageDepth(-p.x,p.s),8),...r80StationaryTraffic(p,c)];
   const arcs=[];
   for(const d of [-1,1])for(const a of [-.619,-.31,0,.31,.619]){
    const samples=[.10,.25,.45,.65,.9,1.25].map(l=>{const n=l*d,t=n/2.97*Math.tan(a);return {x:p.x-n*sin(p.a+t*.5),s:p.s+n*cos(p.a+t*.5),a:p.a+t};});
    arcs.push(samples.filter((q,i)=>samples.slice(0,i+1).every(r=>roadFits(r)&&!fixed.some(o=>fixtureContactDepth(r,o)>1e-6))));
   }
   const outletScore=(z,goal)=>{
    const bodies=[...all.filter(o=>o.id!==z.id).map(o=>o.q),{...goal,mesh:r74PoliceSize}];
    let score=0;
    for(const path of arcs){let clear=0;for(const q of path){if(bodies.some(o=>fixtureContactDepth(q,o)>1e-6))break;clear++;}score+=clear+(clear===6?8:0);}
    return score;
   };
   for(const z of units.sort((a,b)=>a.dist-b.dist)){
    const touching=carContactDepth(p,z.q)>=-.22;
    if(touching&&(c.r80Still||0)<9)continue;
    const aligned=cos(angleDiff(z.q.a,p.a))>=0?p.a:p.a+PI;
    const headings=[z.q.a,aligned,aligned+PI/2,g?.a,g?.a==null?null:g.a+PI/2].filter(Number.isFinite);
    const oldOutlets=outletScore(z,z.q);
    for(let j=0;j<16;j++)for(let k=0;k<headings.length;k++){
     const theta=j*PI/8,angle=headings[k];let a=0,b=7.8;
     const at=d=>({x:p.x+d*cos(theta),s:p.s+d*sin(theta),a:angle});
     for(let i=0;i<14;i++){const m=(a+b)*.5;if(carContactDepth(p,{...at(m),mesh:r74PoliceSize})>0)a=m;else b=m;}
     const goal=at(b+.008),mark=[z.id,j,k].join(':');
     if(c.r80LocalTried.includes(mark)||Math.hypot(goal.x-z.q.x,goal.s-z.q.s)<.07&&abs(angleDiff(goal.a,z.q.a))<.05||!roadFits(goal))continue;
     const outlets=outletScore(z,goal);if(touching&&outlets>=oldOutlets)continue;
     const score=outlets*4+Math.hypot(goal.x-z.q.x,goal.s-z.q.s)+abs(angleDiff(goal.a,z.q.a))*.9+(touching?4:0);
     local.push({z,goal,mark,score});
    }
   }
   local.sort((a,b)=>a.score-b.score);
   // Only a few swept candidates per retry. The actual containment
   // analyzer remains the sole authority for arrest.
   let tries=0;
   for(const opt of local){
    c.r80LocalTried.push(opt.mark);
    if(!frontClear(opt.goal,p,listFor(opt.z.id),null))continue;
    const plan=build(opt.z,0,null,opt.goal);tries++;
    if(plan&&!plan.finished){free.push(plan);break;}
    if(tries>=4)break;
   }
  }
  if(!free.length)return false;
  const next=free[0];if(next.sideMark)c.r78SideTried.push(next.sideMark);
  c.r56Terminal={...next,anchor:{x:p.x,s:p.s,a:p.a},age:0};
  if(support){support.r68Entry=null;support.r65Turn=null;}
  c.stage='terminal-close';c.stopOrder=true;c.r54Boxed=false;for(const unit of all)if(unit.id!==next.id)unit.q.v=0;
  show('警车靠拢','操控有效');return true;
 }
 function terminalStep(p,c,dt){
  const f=c.r56Terminal;
  if(!f){resumeChase(c);return true;}
  if(Math.hypot(p.x-f.anchor.x,p.s-f.anchor.s)>.18||abs(angleDiff(p.a,f.anchor.a))>.08||abs(p.v)>.45||f.age>16){
   resumeChase(c);return true;
  }
  f.age+=dt;
  const q=f.id==='primary'?impoundScene:f.id==='support'?support:r62Extra,other=null;
  if(!q){resumeChase(c);return true;}
  const next=f.path[0];
  if(!next){
   if(physicalClosure(p,c)){
    c.r54Boxed=true;const x=pursuitStats();x.r54Boxed=(x.r54Boxed||0)+1;x.frontLocks=(x.frontLocks||0)+1;
    beginReview(p,c);return true;
   }
   if(r80ProofPending(c))return true;
   // Keep the completed cruiser in place; approach the other target in
   // the next plan instead of resetting both to artificial lane positions.
   if(c.r83TerminalTried&&f.goal){
    const q=f.goal;
    c.r83TerminalTried.push([f.id,Math.round(q.x/.25),Math.round(q.s/.25),Math.round(q.a/.1)].join(':'));
    if(c.r83TerminalTried.length>80)c.r83TerminalTried.shift();
   }
   delete c.r56Terminal;c.stage='terminal-wait';c.stopOrder=false;
   c.r56Retry=trip.time+.25;c.r56WaitUntil=trip.time+2.8;return true;
  }
  const dx=next.x-q.x,ds=next.s-q.s,d=Math.hypot(dx,ds),da=angleDiff(next.a,q.a);
  const speed=toward(f.r68Speed||0,min(3.1,max(.65,d*2.4)),dt*4.8);f.r68Speed=speed;
  const fraction=min(1,d>.00001?speed*dt/d:1,abs(da)>.00001?1.1*dt/abs(da):1);
  const candidate={x:q.x+dx*fraction,s:q.s+ds*fraction,a:q.a+da*fraction};
  const mid={x:mix(q.x,candidate.x,.5),s:mix(q.s,candidate.s,.5),a:q.a+da*fraction*.5};
  const list=[...cars(p).filter(o=>o.id!=='r62extra'),...r80Units(p).filter(z=>z.id!==f.id).map(z=>({id:z.id,c:z.q}))];
  if(frontClear(candidate,p,list,other)&&frontClear(mid,p,list,other)){
   let moved;
   if(f.id==='primary')moved=placePolice(candidate,d*fraction/dt,dt);
   else if(f.id==='support')moved=r68SupportPose(candidate,d*fraction/dt,dt);
   else if(r74MotionClear(p,'reinforcement',q,candidate)){const turn=angleDiff(candidate.a,q.a)/dt;Object.assign(q,candidate,{v:d*fraction/dt});positionCar(r62ExtraCar,q.x,q.s,q.a);r68CarMotion(r62ExtraCar,q.v,turn,dt);moved=true;}else q.v=0;
   if(!moved){
    f.blocked=(f.blocked||0)+dt;
    if(f.blocked>1.5)resumeChase(c);
    return true;
   }
   if(fraction>=.999999){f.path.shift();if(!f.path.length)q.v=0;}
   f.blocked=0;
  }else if((f.blocked=(f.blocked||0)+dt)>1.5){resumeChase(c);return true;}
  show('警车靠拢','仍可驾驶');return true;
 }
 function frontPlan(p,c,g){
  if(!r67HeavyEligible(trip.infractions,c)||!g||!impoundScene.active||!support||c.r49FrontTried||(c.r54NextPlan||0)>trip.time)return false;
  const boxes=r54Formation(p),fwd=boxes.front,back=boxes.rear;
  // Both opposing virtual cars must actually be present near the player.
  // Do not start an enclosure with a distant unit or a single cruiser.
  if(!fwd||!back||fwd.id===back.id||fwd.f<4.8||fwd.f>13||-back.f>27||-back.f<4.8)return false;
  c.r54NextPlan=trip.time+.25;
  const list=cars(p);
  const aligned=z=>cos(angleDiff(z.q.a,p.a))>=0?p.a:p.a+PI;
  const goal=(z,sign)=>({x:p.x-sign*4.87065*sin(p.a),s:p.s+sign*4.87065*cos(p.a),a:aligned(z)});
  // Existing bumper contacts are already real blockages. Preserve that
  // body rather than moving it away just to force a cinematic orientation.
  const touch=z=>carContactDepth(p,z.q)>=-.012;
  const frontGoal=touch(fwd)?{x:fwd.q.x,s:fwd.q.s,a:fwd.q.a}:goal(fwd,1);
  const rearGoal=touch(back)?{x:back.q.x,s:back.q.s,a:back.q.a}:goal(back,-1);
  if(!frontClear(frontGoal,p,list,back.q)||!frontClear(rearGoal,p,list,fwd.q)||carContactDepth(frontGoal,rearGoal)>0)return false;
  const make=(z,goal,other,turning)=>{
   const q=z.q;let turn=null;
   if(touch(z)||r84Pinned(q))return {id:z.id,goal,turn:goal,phase:'locked',finished:true,pinned:true};
   // The forward game unit turns only where all tested virtual poses fit.
   for(const offset of (turning?[0,-.55,.55,-1.05,1.05,-1.55,1.55]:[0,-.45,.45])){
    const q0={x:q.x+offset*cos(g.a),s:q.s+offset*sin(g.a),a:q.a};let ok=true;
    for(let j=0;j<=12&&ok;j++)if(!frontClear({...q0,a:q.a+angleDiff(goal.a,q.a)*j/12},p,list,other))ok=false;
    if(ok){turn=q0;break;}
   }
   return turn?{id:z.id,goal,turn,phase:'align',finished:false}:null;
  };
  const f=make(fwd,frontGoal,back.q,true),r=make(back,rearGoal,fwd.q,false);
  if(!f||!r)return false;
  c.r49FrontTried=true;c.r49Front={id:f.id,goal:f.goal,turn:f.turn,phase:'align',age:0,hold:0,lastGap:null,finished:false,front:f,rear:r,anchor:{x:p.x,s:p.s,a:p.a}};
  support.r68Entry=null;support.r65Turn=null;
  c.stage='front-lock';c.r54Boxed=false;trip.flags.trapped=false;
  show('🚨 警车正在围停','前后警车靠近 · 请安全停车');flash('注意警车',1.2);
  return true;
 }
 function frontStep(p,c,dt){
  const f=c.r49Front;if(!f?.front||!f?.rear){delete c.r49Front;delete c.r49FrontTried;c.stage='tail';c.stopOrder=false;trip.flags.trapped=false;return true;}
  f.age+=dt;
  const unit=id=>id==='primary'?impoundScene:support;
  // Until the actual geometry is complete the player retains input. If
  // the car moves out of the enclosure area the scene resumes the chase.
  const drift=Math.hypot(p.x-f.anchor.x,p.s-f.anchor.s),yaw=abs(angleDiff(p.a,f.anchor.a));
  if(!f.finished&&(drift>.65||yaw>.18||!unit(f.front.id)||!unit(f.rear.id)||f.age>15)){
   resumeChase(c);
   return true;
  }
  const list=cars(p);
  function advance(z,other){
   const q=unit(z.id);if(!q||z.finished)return;
   const set=(v,speed)=>{if(z.id==='primary')placePolice(v,speed,dt);else r68SupportPose(v,speed,dt);};
   const target=z.phase==='align'?z.turn:z.goal,dx=target.x-q.x,ds=target.s-q.s,dist=Math.hypot(dx,ds);
   if(z.phase==='align'&&dist<.06){z.phase='turn';return;}
   if(z.phase==='turn'){
    const da=angleDiff(z.goal.a,q.a);if(abs(da)<.001){z.phase='close';return;}
    const candidate={x:q.x,s:q.s,a:q.a+sat(da,-dt*1.55,dt*1.55)};
    if(frontClear(candidate,p,list,other))set(candidate,0);return;
   }
   if(z.phase==='close'&&dist<.0008){z.finished=true;z.phase='locked';set(q,0);return;}
   if(dist>.0000001){
    const speed=toward(z.r68Speed||0,min(z.phase==='align'?2.1:4.1,max(.75,dist*2.5)),dt*5.2);z.r68Speed=speed;
    const step=min(dist,speed*dt),k=step/dist,candidate={x:q.x+dx*k,s:q.s+ds*k,a:z.phase==='align'?q.a:z.goal.a},mid={x:(candidate.x+q.x)*.5,s:(candidate.s+q.s)*.5,a:candidate.a};
    if(frontClear(candidate,p,list,other)&&frontClear(mid,p,list,other))set(candidate,step/dt);
   }
  }
  if(!f.finished){
   const goals=[f.front,f.rear].map((z,i)=>{const sign=i===0?1:-1,q=unit(z.id);return {x:p.x-sign*4.87065*sin(p.a),s:p.s+sign*4.87065*cos(p.a),a:cos(angleDiff(q.a,p.a))>=0?p.a:p.a+PI};});
   for(const [z,goal] of [[f.front,goals[0]],[f.rear,goals[1]]]){
    if(r84Pinned(unit(z.id))||z.pinned&&carContactDepth(p,unit(z.id))>=-.012)continue;z.pinned=false;
    if(Math.hypot(goal.x-z.goal.x,goal.s-z.goal.s)>.0004||abs(angleDiff(goal.a,z.goal.a))>.001){z.goal=goal;if(z.finished){z.finished=false;z.phase='close';}}
   }
   const positions=[f.front,f.rear].map(z=>({...unit(z.id),phase:z.phase}));
   advance(f.front,unit(f.rear.id));advance(f.rear,unit(f.front.id));f.phase=f.front.phase;
   const moved=[f.front,f.rear].some((z,i)=>{
    const before=positions[i],q=unit(z.id);
    return z.phase!==before.phase||Math.hypot(q.x-before.x,q.s-before.s)>.0001||
     abs(angleDiff(q.a,before.a))>.0001;
   });
   f.noProgress=moved?0:(f.noProgress||0)+dt;
   if(f.noProgress>2.2){
    resumeChase(c);
    c.r54NextPlan=trip.time+2.5;
    terminalPlan(p,c);
    return true;
   }
   const q=unit(f.front.id),r=unit(f.rear.id),z=relative(p,q,p.a),w=relative(p,r,p.a),fd=-carContactDepth(p,q),rd=-carContactDepth(p,r);
   if(f.front.finished&&f.rear.finished&&physicalClosure(p,c)){
    f.finished=true;f.phase='locked';f.hold=0;f.lastGap=fd;f.rearGap=rd;c.r54Boxed=true;
    const x=pursuitStats();x.frontLocks=(x.frontLocks||0)+1;x.closestFrontGap=fd;x.r54Boxed=(x.r54Boxed||0)+1;x.closestRearGap=rd;
    flash('请等候检查',1.2);
   }
  }else{
   // No input or velocity lock, even during the officer animation.
   if(!physicalClosure(p,c)){resumeChase(c);return true;}
   f.hold+=dt;if(f.hold>=.65){beginReview(p,c);return true;}
  }
  show('🚨 双车围停',f.finished?'前后封堵完成 · 等待交警':'实体警车正在靠拢');
  return true;
 }
 function clearFineBanner(){const b=document.getElementById('violationBanner');if(b){b.hidden=true;b.classList.remove('show');}if(typeof vbTimer!=='undefined'&&vbTimer){clearTimeout(vbTimer);vbTimer=0;}}
 function release(p,c){
  audit('inspection-release',p,{rows:c.r86Rows||[]});
  c.done=true;c.stage='released';c.r75Mode='completed';c.r65Chasing=false;c.severe=false;contestPresentation(null);trip.flags.trapped=false;trip.flags.r35ReleasedAt=trip.time;
  const x=pursuitStats();x.clears=(x.clears||0)+1;
  if(c.accident&&trip.flags.r52Crash&&!['fled','resolved'].includes(trip.flags.r52Crash.phase)){trip.flags.r52Crash.phase='resolved';x.accidentCooperated=(x.accidentCooperated||0)+1;}
  const f=trip.flags;f.r35Passing=false;f.warnWrong=false;f.wrongLock=false;f.wrongDist=0;f.r35WrongTime=0;f.r58WrongRow=null;f.r86WrongKey=null;f.r58SpeedExposure=0;f.speedLock=false;f.r51FastMajor=false;f.r51FastRow=null;f.r35SpeedWarn=false;f.r86SpeedTransition=null;f.r91HighSeconds=0;f.r91HighLimit=null;f.r92LineDepth=0;f.r92Cuts=[];r92CutPending=null;
  f.wanted=false;f.trapped=false;f.enforcingStarted=false;f.policeDispatched=false;f.officerWalking=false;
  if(f.r38Pursuit)delete f.r38Pursuit.pending;f.r76ParkingWarning={elapsed:0,next:5,count:0,last:-999};candidate=null;pass=null;
  trip.flags.anchor=null;trip.flags.parking=0;trip.flags.parkingLock=false;
  p.gas=0;p.brake=0;keys={};resetImpoundScene();clearSupport();
  // Pause with a clear release cue; no extra fine or automatic restart.
  flash(c.r62Pedestrian?'事故现场处理完毕，请安全驾驶':'✓ 检查完毕，请继续',4);
  clearFineBanner();show('✓ 检查完毕','可以继续驾驶');
  trip.log.push({what:'交通执法 · 配合停车核查后放行',t:trip.time});if(typeof saveTrip==='function')saveTrip();
 }
 function reviewContained(p,c){
  const proof=c.r59Proof;if(!proof)return false;
  // A real departure or turn immediately cancels the inspection; only
  // the tiny numerical settling around the proven enclosure is tolerated.
  if(Math.hypot(p.x-proof.x,p.s-proof.s)>.12||abs(angleDiff(p.a,proof.a))>.045)return false;
  // Recheck actual enclosure throughout the walk/animation. A saved
  // cooperative/immobile review from an older flight is invalid, as is
  // a once-valid blockage when there is now an exit; resume driving.
  if(c.r65Chasing&&c.r65ReviewKind==='surrender')return abs(p.v)<.15&&!playerIntent(p);
  if(c.r65Chasing)return c.r65ReviewKind==='boxed'&&!!proof.contacts?.length&&captureCandidate(p,c);
  if(c.r65ReviewKind==='cooperate')return abs(p.v)<.20&&!playerIntent(p);
  if(c.r65ReviewKind==='incident-clear')return r67LowSpeed(p.v)&&!!localPatrol(p,18);
  if(c.r65ReviewKind==='immobile')return r67LowSpeed(p.v)&&r65Mobility(p).blocked;
  return r67LowSpeed(p.v)&&physicalClosure(p,c,true);
 }
 function r77CaptureReady(p,c){
  return !!(c&&trip.flags.r35Case===c&&!c.done&&c.r65Chasing&&evidence(c)&&r89FlightEvidence(c)&&c.stage==='review'&&
   ['boxed','surrender'].includes(c.r65ReviewKind)&&r67LowSpeed(p.v)&&reviewContained(p,c)&&
   c.r83PoseReady===true&&Number.isFinite(c.r83HandsSince)&&trip.time-c.r83HandsSince>=.65&&
   Number.isFinite(c.r61ArrivedAt)&&officerBeside(p)&&
   trip.time-c.r61ArrivedAt>=(c.r66ReviewSec??r66ChallengeProfile(trip.infractions,c).review));
 }
 function severeEnd(p,c){
  if(c.done||trip.ended||!r67LowSpeed(p.v)||!Number.isFinite(c.r61ArrivedAt)||!reviewContained(p,c)||!officerBeside(p))return false;
  // Mark the case done only as part of the idempotent journey commit
  // inside finalizeImpoundCase; an optional animation/UI failure cannot
  // strand an ended but invisible result.
  const pursued=!!c.r65Chasing;
  if(!pursued){
   // A completed ordinary two-car inspection records the game assessment
   // and releases the existing trip. The repair was already charged once.
   const rows=(c.r70VehicleRows||[]).map(i=>trip.infractions[i]).filter(r=>r?.code==='hit'&&r.actualImpact&&r.cause==='vehicle');
   if(rows.length){
    for(const r of rows){r.r70Decision=r70GameResponsibility(r.r70Contact);r.r70ReviewedAt=trip.time;}
    c.r65Outcome='vehicle-inspection';c.r70Decision=rows.at(-1).r70Decision;r73ReleaseTraffic(p,c);
    trip.log.push({what:'本局责任认定 · '+c.r70Decision+' · 维修费用已记录',t:trip.time});
    if(c.r59PriorExternal!==undefined)external=c.r59PriorExternal;
    release(p,c);flash(c.r70Decision+' · 可继续',2.8);return true;
   }
   c.r65Outcome='inspection';r73ReleaseTraffic(p,c);
   if(c.r59PriorExternal!==undefined)external=c.r59PriorExternal;
   release(p,c);return true;
  }
  if(!r77CaptureReady(p,c))return false;
  pursuitStats().r83CaughtAt=namedPlace(p);
  c.r65Outcome='pursued';c.r75Mode='completed';
  c.r66Result=r66ChallengeProfile(trip.infractions,c);
  if(c.accident&&trip.flags.r52Crash&&trip.flags.r52Crash.phase!=='fled'){trip.flags.r52Crash.phase='resolved';if(!pursued)pursuitStats().accidentCooperated=(pursuitStats().accidentCooperated||0)+1;}
  finalizeImpoundCase(p,namedPlace(p),'拦截完成 · 行程结束','驾驶挑战记录','行程结束',
   '追逃挑战结束，累计游戏记录已结算。',true,c);
  contestPresentation(null);clearFineBanner();
  return !!trip.ended;
 }
 function moveTrail(p,c,dt){
  // Follow actual prior vehicle samples over junctions; never jump to the
  // parallel old hill when the player is on the new return road.
  let best=-1,err=Infinity;
  for(let i=0;i<trail.length;i++){const q=trail[i],e=Math.hypot(q.x-impoundScene.x,q.s-impoundScene.s);if(e<err){best=i;err=e;}}
  if(best<0){impoundScene.v=0;return;}
  let i=min(trail.length-1,best+3),q=trail[i],dx=q.x-impoundScene.x,ds=q.s-impoundScene.s,d=Math.hypot(dx,ds);
  if(d<.01){impoundScene.v=0;return;}
  const pace=r93Pace(c),v=min(24+pace.cap*.45,max(2,abs(p.v)+3.5+pace.cap*.35)),step=min(d,v*dt),a=impoundScene.a+angleDiff(Math.atan2(-dx,ds),impoundScene.a)*min(1,dt*5);
  const z={x:impoundScene.x+dx/d*step,s:impoundScene.s+ds/d*step,a};
  const list=cars(p),n=max(1,Math.ceil(step/.55));let clear=true;
  for(let j=1;j<=n&&clear;j++){
   const u=j/n,r={x:mix(impoundScene.x,z.x,u),s:mix(impoundScene.s,z.s,u),a:impoundScene.a+angleDiff(z.a,impoundScene.a)*u};
   clear=safePose(r)&&trafficClearPose(r,list)&&(!support||carContactDepth(r,support)<=0)&&Math.hypot(r.x-p.x,r.s-p.s)>6.5;
  }
  if(clear)placePolice(z,v,dt);else impoundScene.v=0;
 }
 // R65 unified arcade outcome controller. Existing collision/patrol
 // rendering stays live: inspection cannot itself apply the brakes.
 function r65Mobility(p){
  const obstacles=[...r54CollisionCars(p).filter(q=>Math.hypot(q.x-p.x,q.s-p.s)<10),...r45Fixtures(p,8)];
  const before=obstacles.map(o=>fixtureContactDepth(p,o));
  const valid=q=>roadFits(q)&&obstacles.every((o,i)=>{const d=fixtureContactDepth(q,o);return d<=1e-6||before[i]>0&&d<before[i]-1e-6;});
  const directions=[-1,1].map(dir=>[-.619,-.31,0,.31,.619].some(steer=>[.012,.024,.048,.08].every(l=>{const d=dir*l,a=d/2.97*Math.tan(steer);return valid({x:p.x-d*sin(p.a+a*.5),s:p.s+d*cos(p.a+a*.5),a:p.a+a});})));
  return {reverse:directions[0],forward:directions[1],blocked:!directions.some(Boolean)};
 }
 function r75EnterFlight(c){
  const first=c.r75Mode!=='flight';
  if(first)audit('flight-enter',state,{reason:c.reason,rows:c.r86Rows||[],fixture:!!c.r86Fixture});
  c.r75Mode='flight';c.r65Chasing=true;c.severe=true;c.refusalMarked=true;
  if(first){c.r92FlightAt=trip.time;flash('逃逸模式 · 警车增援',2);delete c.r65StopAnchor;c.r84WaveAt=trip.time;c.r65ChaseAt=trip.time;c.r75FlightMotion=0;c.r75Quiet=0;c.r75QuietTravel=0;c.roundAge=0;}
  return first;
 }
 // Fictional challenge completion depends on sustained separation from
 // every active game patrol and actual movement; a stopped or blocked car
 // cannot win the challenge by waiting. No steering or vehicle override.
 function r75EscapeProgress(p,c,dt){
  if(!c.r65Chasing||c.done||c.stage==='review')return false;
  const last=c.r75Last||p,dist=Math.hypot(p.x-last.x,p.s-last.s);c.r75Last={x:p.x,s:p.s};
  if(abs(p.v)>1.2&&dist>.005)c.r75FlightMotion=(c.r75FlightMotion||0)+dt;
  // A junction handoff can temporarily strand the pursuing car on a
  // different route. Start measuring escape only after search begins
  // and the player is clear of the junction on a consistent road.
  const road=frame(p);
  const roadKey=road&&road.key+':'+road.dir;
  const atJunction=inIncidentConflict(p)||(abs(p.x)<11&&abs(p.s-232)<18);
  const stable=roadKey&&roadKey===c.r81EscapeRoad;
  c.r81EscapeRoad=roadKey;
  if(c.stage!=='search'||atJunction||!stable){
   c.r75Quiet=0;c.r75QuietTravel=0;return false;
  }
  const units=r77PatrolBodies(p);
  // On a real corridor change the patrol has lost the local approach.
  // Hysteresis: exit the local 28 m detection range and recontact inside 22 m. Keep the
  // original far-distance rule on uninterrupted roads. All actual units
  // must remain outside the gap while a real drive distance accumulates.
  const searchGap=c.r90RoadBreak?30:65,searchSec=c.r90RoadBreak?4.7:6.4;
  const separated=units.some(o=>o.id==='primary')&&units.every(({q})=>Math.hypot(q.x-p.x,q.s-p.s)>searchGap);
  if(separated&&abs(p.v)>1.2&&dist>.005){
   c.r75Quiet=(c.r75Quiet||0)+dt;c.r75QuietTravel=(c.r75QuietTravel||0)+dist;
  }else{c.r75Quiet=0;c.r75QuietTravel=0;}
  if(c.r75Quiet<searchSec||(c.searchAge||0)<searchSec||c.r75QuietTravel<2*r58GameRisk.clearance(speedLimit(p)))return false;
  const stats=pursuitStats();
  stats.r83Escapes=(stats.r83Escapes||0)+1;
  c.r83Alert=min(3,max((c.r83Alert||0)+1,c.r84Level||1));
  c.stage='patrol';c.stopOrder=false;c.r83PatrolAt=trip.time;
  c.r83Clean=0;c.r83Rows=trip.infractions.length;c.r83Seen=0;
  audit('patrol-enter',p,{roadBreak:!!c.r90RoadBreak,quiet:c.r75Quiet,travel:c.r75QuietTravel,searchGap,rows:c.r86Rows||[]});
  c.r75Quiet=0;c.r75QuietTravel=0;delete c.arcadeBreak;delete c.r90RoadBreak;
  trip.flags.trapped=false;
  trip.log.push({what:'暂时脱离 · 警车转入巡逻搜索',t:trip.time});
  clearFineBanner();flash('暂时脱离 · 继续驾驶',2.8);
  if(typeof saveTrip==='function')saveTrip();
  return true;
 }
 // Search units follow their own mapped road, with normal collision checks.
 // Units that reach a route end guard that approach and scan the junction.
 function r83PatrolUnits(){
  return [
   {id:'primary',unit:impoundScene.active&&impoundCar.root.visible?impoundScene:null,move:placePolice},
   {id:'support',unit:support,move:r68SupportPose},
   {id:'reinforcement',unit:r62ExtraPose(),move:(q,v,dt)=>{
    if(!r74MotionClear(state,'reinforcement',r62Extra,q))return false;
    const da=angleDiff(q.a,r62Extra.a)/max(.001,dt);
    Object.assign(r62Extra,q,{v});
    positionCar(r62ExtraCar,q.x,q.s,q.a);r68CarMotion(r62ExtraCar,v,da,dt);return true;
   }},
  ].filter(o=>o.unit);
 }
 function r83Dispatch(p,c,g,list,level=c.r83Alert||1){
  const count=r83PatrolUnits().length;
  if(count>=min(3,1+level)||(c.r83PatrolRetry||0)>trip.time)return;
  c.r83PatrolRetry=trip.time+[0,1.65,1.2,.9][level];
  const checkpoints=[
   {key:'loop',lo:12,hi:loopR26.length-12,m:loopR26.length-62,dir:-1},
   {key:'loop',lo:12,hi:loopR26.length-12,m:64,dir:1},
   {key:'hill',lo:145,hi:911,m:664,dir:-1},
   {key:'bridge',lo:-12.56,hi:212,m:169,dir:-1},
  ];
  if(g)for(const off of [90,120,150,-90,-120])checkpoints.push({...g,m:g.m+off*g.dir,dir:off<0?g.dir:-g.dir});
  const nearest=checkpoints.map(h=>{
   const q=pose(h,h.m);
   return {h,q,dist:Math.hypot(p.x-q.x,p.s-q.s)};
  })
   .filter(o=>o.h.m>o.h.lo+4&&o.h.m<o.h.hi-4&&o.dist>72&&o.dist<235).sort((a,b)=>(a.dist+(a.h.key===g?.key?0:32))-(b.dist+(b.h.key===g?.key?0:32)));
  const key=!impoundScene.active?'primary':!support?'support':'reinforcement';
  for(const {q,h} of nearest){
   if(!r84ArrivalClear(p,q)||!safePose(q)||!trafficClearPose(q,list)||!r74MotionClear(p,key,null,q,true))continue;
   const unit={...q,key:h.key,dir:h.dir,m:h.m,lane:0,sign:1,v:0,active:true,role:'patrol'};
   if(key==='primary'){
    if(!placePolice(q,0))continue;
    Object.assign(impoundScene,unit,{phase:'r83_patrol'});c.spawned=true;
   }else if(key==='support'){
    const car=makeSupport();support=unit;car.root.visible=true;positionCar(car,q.x,q.s,q.a);
   }else{
    if(!r62ExtraCar){r62ExtraCar=r68ClonePatrol();scene.add(r62ExtraCar.root);}
    r62Extra=unit;r62ExtraCar.root.visible=true;positionCar(r62ExtraCar,q.x,q.s,q.a);
   }
   r84Reveal(key==='primary'?impoundCar:key==='support'?supportCar:r62ExtraCar,p,q);return;
  }
 }
 function r83PatrolStep(p,c,dt,room=null){
  const target=room?(room.phase==='watched'?room.door:room.lastSeen):p;
  const g=frame(target),list=cars(p),level=room?.phase==='watched'?3:c.r83Alert||1;
  // Reassign distant units after the player leaves their sector. The
  // near field retains every visible body and its previous physical pose.
  const present=r83PatrolUnits(),age=trip.time-c.r83PatrolAt;
  if(age>8&&(c.r83PatrolRetry||0)<=trip.time){
   const distant=present.map(o=>({...o,dist:Math.hypot(o.unit.x-target.x,o.unit.s-target.s)}))
    .filter(o=>o.dist>230||(present.length>min(3,1+level)&&o.dist>150))
    .sort((a,b)=>b.dist-a.dist)[0];
   if(distant?.id==='reinforcement')r62ClearExtra();
   if(distant?.id==='support')clearFrontSupport();
   if(distant?.id==='primary'){r84FinishReveal(impoundCar);impoundCar.root.visible=false;impoundScene.active=false;c.spawned=false;}
  }
  // One dispatch per retry interval, including on restored trips.
  if(!r83PatrolUnits().length){
   if(!room)c.r83Alert=max(1,level);
   r83Dispatch(target,c,g,list,level);
  }else if(age>3.8)r83Dispatch(target,c,g,list,level);
  const units=r83PatrolUnits();
  const range=22+level*8;
  let seen=null;
  for(const {id,unit,move} of units){
   const h=frame(unit);
   // An optional fictional room uses the normal patrol bodies. A watched
   // doorway can hold cars only after they physically reach the approach.
   const doorDistance=room?Math.hypot(unit.x-target.x,unit.s-target.s):Infinity;
   if(room?.phase==='watched'&&doorDistance<=13&&abs((gradeY(-unit.x)+garageDepth(-unit.x,unit.s))-(gradeY(-target.x)+garageDepth(-target.x,target.s)))<1.5){
    unit.v=0;continue;
   }
   if(h&&!r84Pinned(unit,p)){
    const road=h.key+':'+h.dir;
    if(unit.r83PatrolRoad!==road){unit.r83PatrolRoad=road;unit.r83PatrolLane=closestLane(h,unit);}
    const lane=unit.r83PatrolLane;
    const v=toward(unit.v||0,min(7.5+level*.35,max(0,(h.dir>0?h.hi-h.m:h.m-h.lo)*.8)),dt*2.8);
    if(v>(room ? .001 : .04)&&lane.d<1.2){
     const q=pose(h,h.m+h.dir*v*dt,lane.lane);
     if(safePose(q)&&trafficClearPose(q,id==='reinforcement'?list.filter(o=>o.id!=='r62extra'):list)&&r74MotionClear(p,id,unit,q))move(q,v,dt);
     else unit.v=0;
    }
   }
   if(room)continue; // concealed vehicle is not an outdoor patrol target
   const dist=Math.hypot(unit.x-p.x,unit.s-p.s);
   const z=relative(unit,p,unit.a);
   if(dist>range||dist>9&&z.f<dist*.42)continue;
   const height=q=>gradeY(-q.x)+garageDepth(-q.x,q.s)+loopR26.deckOffset(q.x,q.s);
   if(abs(height(unit)-height(p))>1.5)continue;
   let visible=true;
   for(let i=1;i<8&&visible;i++){
    const x=mix(unit.x,p.x,i/8),s=mix(unit.s,p.s,i/8);
    visible=roadPointClear(x,s)&&r45Solid.walkerClear(x,height({x,s})+.9,-s,.15);
   }
   if(visible&&(!seen||dist<seen.dist))seen={id,unit,dist};
  }
  if(room){
   show(room.phase==='watched'?'入口外有巡逻车':'巡逻搜索','休息区');
   contestPresentation(null);
   return true;
  }
  if(c.r83Rows!==trip.infractions.length){c.r83Rows=trip.infractions.length;c.r83Clean=0;}
  if(seen)c.r83Clean=0;
  else if(abs(p.v)*3.6<=speedLimit(p)+.15&&!g?.wrong)c.r83Clean=(c.r83Clean||0)+dt;
  else c.r83Clean=0;
  if(c.r83Clean>=28&&level>1){c.r83Alert=level-1;c.r83Clean=0;flash('警戒降低 · 保持安全驾驶',2);}
  c.r83Seen=seen&&seen.id===c.r83SeenUnit?(c.r83Seen||0)+dt:0;
  c.r83SeenUnit=seen?.id;
  if(seen&&trip.time-c.r83PatrolAt>=4.0&&c.r83Seen>=.55){
   // Swap the jobs of identical cruisers, preserving both physical poses.
   if(seen.id!=='primary'){
    const old={x:impoundScene.x,s:impoundScene.s,a:impoundScene.a,v:impoundScene.v,active:impoundScene.active,r84Pinned:impoundScene.r84Pinned};
    const h=frame(seen.unit);
    Object.assign(impoundScene,seen.unit,{active:true,r84Pinned:seen.unit.r84Pinned});
    impoundCar.root.visible=true;r84FinishReveal(impoundCar);positionCar(impoundCar,impoundScene.x,impoundScene.s,impoundScene.a);
    Object.assign(seen.unit,old,{role:'tail'});
    const mesh=seen.id==='support'?supportCar:r62ExtraCar;
    if(old.active){mesh.root.visible=true;r84FinishReveal(mesh);positionCar(mesh,old.x,old.s,old.a);}
    else if(seen.id==='support')clearFrontSupport();
    else r62ClearExtra();
    if(h)c.lane=closestLane(h,impoundScene).lane;
   }
   if(support&&!r84Pinned(support)){support.role='tail';support.r68Entry=null;support.r65Turn=null;}
   resumeChase(c);resetContest(c);c.spawned=true;c.round++;c.roundAge=0;c.r84WaveAt=trip.time;
   c.r75Last={x:p.x,s:p.s};c.r83Seen=0;
   const stats=pursuitStats();stats.r83Rediscovered=(stats.r83Rediscovered||0)+1;
   audit('rediscovered',p,{rows:c.r86Rows||[],dist:seen.dist});
   trip.log.push({what:'巡逻车重新发现玩家 · '+namedPlace(p),t:trip.time});
   if(r31Autopilot.enabled)r31Autopilot.takeover('警车发现 · 请安全停车');
   flash('巡逻车已发现你 · 追捕继续',2.8);
   if(typeof saveTrip==='function')saveTrip();
   return true;
  }
  show('巡逻搜索','暂时脱离 · 继续驾驶');return true;
 }
 // R99: voluntary surrender is its own valid fictional outcome.
 // The R93 code only accepted physical enclosure in r65TryStop and the
 // separate optional surrender button. Sustained actual stillness without
 // accelerator intent is now recognized in *every* pursuit presentation.
 // This does not touch the trip's offence thresholds or ordinary release.
 function r99Cooperate(p,c,dt){
  if(!c?.r65Chasing||c.done||c.stage==='review'||trip.ended)return false;
  const clear=()=>{c.r99CooperateAge=0;delete c.r99CooperateAnchor;delete c.r99ResponseUnit;delete c.r99ResponseReadyAt;};
  if(abs(p.v)>.15||playerIntent(p)){clear();return false;}
  const a=c.r99CooperateAnchor;
  if(!a||Math.hypot(p.x-a.x,p.s-a.s)>.10||abs(angleDiff(p.a,a.a))>.04){
   clear();c.r99CooperateAnchor={x:p.x,s:p.s,a:p.a};return false;
  }
  c.r99CooperateAge=(c.r99CooperateAge||0)+dt;
  if(c.r99CooperateAge<R99_BEGINNER.cooperateSeconds||!evidence(c)||!r89FlightEvidence(c))return false;
  // If a physical capture is already proved, keep the established boxed
  // conclusion. Holding off the pedal is otherwise willing surrender.
  if(captureCandidate(p,c)){
   if(c.stage==='patrol')return beginReview(p,c,'boxed');
   return false;
  }
  if((c.r99ResponseReadyAt||0)>trip.time){show('交警正在靠近','请保持停车');return true;}
  // Prefer a short genuine walk from a local stopped cruiser. Once the
  // player's willing stop is confirmed, an existing responder can
  // approach immediately even while the case is in remote search.
  let unit=localPatrol(p,12);
  if(!unit){
   const wider=localPatrol(p,19),g=frame(p);
   if(r99SurrenderApproach(p,c,g,dt))return true;
   if(wider)unit=wider; // physical obstacle prevents closer arrival
   else if(c.r99CooperateAge>=R99_BEGINNER.localResponseSeconds&&r99SurrenderResponse(p,c,g)){
    show('交警正在靠近','请保持停车');return true;
   }
  }
  if(!unit){show('请等候交警','请保持停车');return false;}
  const from=c.stage;
  if(!beginReview(p,c,'surrender',unit.id))return false;
  audit('r99-cooperate-review',p,{from,unit:unit.id,still:c.r99CooperateAge,distance:unit.dist});
  return true;
 }
 // A voluntarily stopped player who has lost all local units must not be
 // stranded while a distant arcade patrol is stalled at the old scene.
 // Allocate an existing spare only through valid, non-visible game entry
 // poses. Never place it on a player or move an existing visible unit.
 function r99SurrenderResponse(p,c,g){
  if((c.r99ResponseRetry||0)>trip.time)return false;
  c.r99ResponseRetry=trip.time+.8;
  const list=cars(p),units=r80Units(p),options=[];
  let key=!impoundScene.active?'primary':!support?'support':!r62ExtraPose()?'reinforcement':null;
  if(!key){
   const distant=units.filter(o=>o.id!=='primary'&&o.dist>124).sort((a,b)=>b.dist-a.dist)[0];
   if(!distant)return false;
   key=distant.id==='extra'?'reinforcement':'support';
  }
  const add=(q,h)=>{
   const d=Math.hypot(q.x-p.x,q.s-p.s),z=relative(p,q,p.a);
   if(d<9||d>18.5||!r84ArrivalClear(p,q)||!safePose(q)||!trafficClearPose(q,list)||
      !r74MotionClear(p,key,null,q,true)||units.some(o=>carContactDepth(q,o.q)>0))return;
   // Actual connected road on the same deck, not a parallel lane through
   // a wall. The existing officer walking path still verifies its route.
   if(!Array.from({length:5},(_,i)=>(i+1)/6).every(t=>roadPointClear(mix(q.x,p.x,t),mix(q.s,p.s,t))))return;
   options.push({q,h,score:d+abs(z.l)*.3+(z.f>0?8:0)});
  };
  if(g)for(const d of [12,-12,16,-16,18,-18])for(const lane of [0,1,.5]){
   const m=g.m+g.dir*d;if(m<g.lo+2||m>g.hi-2)continue;
   add(pose(g,m,lane),{...g,m,lane});
  }
  for(const d of [12,15,18])for(const f of [-1,1])for(const l of [0,-2.05,2.05,-4.1,4.1]){
   const q={x:p.x-f*d*sin(p.a)+l*cos(p.a),s:p.s+f*d*cos(p.a)+l*sin(p.a),a:p.a};
   const h=frame(q);add(q,h?{...h,lane:closestLane(h,q).lane}:null);
  }
  options.sort((a,b)=>a.score-b.score);if(!options.length)return false;
  const {q,h}=options[0],u={...q,key:h?.key??'',dir:h?.dir??1,m:h?.m??0,lane:h?.lane??0,v:0,active:true,role:'local-surrender'};
  if(key==='primary'){
   if(!placePolice(q,0))return false;
   Object.assign(impoundScene,u,{phase:'r35_tail'});c.spawned=true;c.policeKey=u.key;c.policeDir=u.dir;c.policeM=u.m;c.lane=u.lane;
  }else if(key==='support'){
   const car=makeSupport();support=u;car.root.visible=true;positionCar(car,q.x,q.s,q.a);r68CarMotion(car,0,0,0);
  }else{
   if(!r62ExtraCar){makeSupport();r62ExtraCar=r68ClonePatrol();scene.add(r62ExtraCar.root);}
   r62Extra=u;r62ExtraCar.root.visible=true;positionCar(r62ExtraCar,q.x,q.s,q.a);r68CarMotion(r62ExtraCar,0,0,0);
  }
  r84Reveal(key==='primary'?impoundCar:key==='support'?supportCar:r62ExtraCar,p,q);
  c.r99ResponseReadyAt=trip.time+.75;c.r99ResponseUnit=key;
  audit('r99-cooperate-local-response',p,{unit:key,distance:Math.hypot(q.x-p.x,q.s-p.s)});
  return true;
 }
 // No spare arcade slot? Approach with an existing visible unit along
 // its own mapped geometry, including reverse on the same scene segment.
 // Do not use a remote clock settlement; all poses are swept and checked.
 function r99SurrenderApproach(p,c,g,dt){
  const list=cars(p),units=r80Units(p).filter(u=>u.dist<145).sort((a,b)=>a.dist-b.dist);
  const body=u=>u.id==='primary'?impoundScene:u.id==='support'?support:r62Extra;
  const key=u=>u.id==='extra'?'reinforcement':u.id;
  const mesh=u=>u.id==='primary'?impoundCar:u.id==='support'?supportCar:r62ExtraCar;
  for(const u of units){
   const at=body(u);if(!at)continue;
   const h=frame(at);if(!h||!g||h.key!==g.key)continue;
   const delta=(g.m-h.m)*h.dir;
   if(abs(delta)<9.5)continue;
   const near=closestLane(h,at);
   if(near.d>1.2)continue;
   const v=toward(abs(at.v||0),min(u.dist>30?8.2:5.5,max(.7,(abs(delta)-10)*.75)),dt*4),
    targetM=sat(h.m+h.dir*Math.sign(delta)*v*dt,h.lo,h.hi),target=pose(h,targetM,near.lane),
    travel=Math.hypot(target.x-at.x,target.s-at.s),k=min(1,max(.02,v*dt)/max(.001,travel));
   const q={x:mix(at.x,target.x,k),s:mix(at.s,target.s,k),a:at.a+angleDiff(target.a,at.a)*k},newFrame=frame(q),m=newFrame?.key===h.key?newFrame.m:targetM;
   const checked=list.filter(o=>u.id!=='extra'||o.id!=='r62extra');
   if(Math.hypot(q.x-p.x,q.s-p.s)<8.5||!safePose(q)||!trafficClearPose(q,checked)||
      !r74MotionClear(p,key(u),at,q))continue;
   delete at.r84Pinned;at.r68Entry=null;
   if(u.id==='support'){at.role='local-surrender';at.r93RejoinAt=trip.time;}
   const velocity=Math.sign(delta)*v,a=angleDiff(q.a,at.a)/max(.001,dt);
   Object.assign(at,q,{key:h.key,dir:h.dir,m,lane:near.lane,v:velocity});
   positionCar(mesh(u),q.x,q.s,q.a);r68CarMotion(mesh(u),velocity,a,dt);
   if(u.id==='primary'){c.policeKey=h.key;c.policeDir=h.dir;c.policeM=m;c.lane=near.lane;}
   if(c.r99ResponseUnit!==u.id){c.r99ResponseUnit=u.id;audit('r99-cooperate-approach',p,{unit:u.id,distance:u.dist});}
   show('请等候交警','警车正在靠近');return true;
  }
  return false;
 }
 function r83SurrenderUnit(p){
  const c=trip.flags.r35Case;
  if(!c||c.done||!c.r65Chasing||trip.ended||c.stage==='review'||abs(p.v)>.12||playerIntent(p))return null;
  return localPatrol(p,18);
 }
 function r83Surrender(p=state){
  const unit=r83SurrenderUnit(p);
  return !!unit&&beginReview(p,trip.flags.r35Case,'surrender',unit.id);
 }
 function r65MarkDeparture(p,c,code){
  if(!c.r65Chasing||!r89FlightEvidence(c)){audit('departure-rejected',p,{reason:'no-verified-flight'});return;}
  audit('departure-confirmed',p,{code,rows:c.r86Rows||[],travel:c.r65Travel||0});
  const x=pursuitStats();r75EnterFlight(c);r73ReleaseTraffic(p,c);c.r75LastDepartureAt=trip.time;
  if(code==='escape'){x.escapes=(x.escapes||0)+1;x.reacquisitions=(x.reacquisitions||0)+1;c.round=(c.round||1)+1;c.roundAge=0;}
  else x.refusals=(x.refusals||0)+1;
  const distance=c.r65Travel||0,limit=speedLimit(p),scale=Math.max(1,distance/r58GameRisk.clearance(limit));
  offense(code,code==='escape'?'再次驶离检查现场':'未配合停车检查',Math.round((code==='escape'?1800:1000)*Math.min(3,scale)),{r65Confirmed:true,severity:'major',distance,speed:abs(p.v)*3.6,limit});
  c.reason=code==='escape'?'再次驶离检查现场':'未配合停车检查';flash('警车追来',1.2);
 }
 function r65Progress(p,c,dt){
  if(!c.r65Origin)c.r65Origin={x:p.x,s:p.s};
  const last=c.r65Last||p,delta=Math.hypot(p.x-last.x,p.s-last.s);c.r65Last={x:p.x,s:p.s};
  if(abs(p.v)>.2&&delta>0){c.r65Travel=(c.r65Travel||0)+delta;c.r65Moving=(c.r65Moving||0)+dt;}
  const quiet=abs(p.v)<.15&&delta<.018;
  c.r80Still=r67LowSpeed(p.v)&&delta<.035?(c.r80Still||0)+dt:0;
  // Start the stop-hold while residual speed is at most 2 km/h, but
  // only if both movement directions are physically obstructed by the
  // existing collision bodies. Ordinary crawling never counts.
  c.r67Blocked=r67LowSpeed(p.v)&&(c.r65Chasing?captureCandidate(p,c):r65Mobility(p).blocked);
  c.r65Stopped=quiet||c.r67Blocked?(c.r65Stopped||0)+dt:0;
  const clearance=r58GameRisk.clearance(speedLimit(p));
  // Record a real encounter only after the player touches a visible
  // forward police body, or stops for the officer. Physical reverse
  // remains live while an exit exists; charge only measured departure.
  const front=r54Formation(p).front;
  if(c.r65Chasing&&front&&front.dist<12&&abs(p.v)<.3&&p.r54ContactKind==='police')c.r65StopAnchor||={x:p.x,s:p.s};
  const a=c.r65StopAnchor;
  if(a&&c.r65Chasing&&Math.hypot(p.x-a.x,p.s-a.s)>Math.min(clearance*.55,2*2.42)&&abs(p.v)>.35){
   delete c.r65StopAnchor;c.r65Travel=Math.hypot(p.x-a.x,p.s-a.s);r65MarkDeparture(p,c,'escape');
   if(c.stage==='review'||c.stage==='front-lock'||c.stage==='terminal-close'||c.stage==='terminal-wait')resumeChase(c);
  }
 }
 // R85: real accident wedge recovery. A local, visible officer must
 // respond after a stationary accident even when the driver holds a
 // pedal against the fallen actor. No manufactured flight or punishment.
 function r85IncidentUnit(p,c){
  if(!c.r62Pedestrian||!r67LowSpeed(p.v)||(c.r80Still||0)<5)return null;
  if(!r62Incident.bodies(p).some(q=>Math.hypot(q.x-p.x,q.s-p.s)<5))return null;
  return localPatrol(p,13);
 }
 function r65TryStop(p,c,g,dt){
  if(r102EarlyReview(c)||c.stage==='review'||c.r65Stopped<(c.r67Blocked?r67BlockedHold:.65))return false;
  const boxed=c.r65Chasing&&captureCandidate(p,c),blocked=!!c.r67Blocked;
  if(c.r65Chasing&&!boxed)return false;
  const willing=!playerIntent(p);
  if(!boxed&&!blocked&&!willing)return false;
  c.r65StopKind=boxed?'boxed':blocked?'immobile':'cooperate';
  const closure=boxed?r78ClosureEvidence(p,c):null;
  const frontNow=c.r65Chasing?r54Formation(p).front:null;
  const contactUnit=closure&&r77PatrolBodies(p,true).filter(z=>closure.contacts.includes(z.id)).map(z=>({...z,dist:Math.hypot(z.q.x-p.x,z.q.s-p.s)})).sort((a,b)=>a.dist-b.dist)[0];
  const unit=contactUnit||(frontNow&&frontNow.dist<=16?{id:frontNow.id,dist:frontNow.dist}:localPatrol(p,21,g));
  // Inspection uses the original responding cruiser. Never create a second
  // vehicle merely because the driver has stopped. Its officer can approach
  // from the real rear/side position as soon as the scene is reachable.
  if(!unit)return false;
  if(boxed||blocked||willing&&c.r65Stopped>=1.15)return beginReview(p,c,c.r65StopKind,unit.id);
  return false;
 }
 function r92StartRefusal(p,c,proof){
  if(c.r65Chasing||c.done)return false;
  const origin=r91RiskRows(c)[0]??(proof.kind==='police-impact'?r90ImpactRows(c)[0]:undefined);if(origin===undefined)return false;
  proof={...proof,r92:true,origin};
  const row=offense('refusal',proof.kind==='police-impact'?'拒绝检查并冲撞警车':'未配合停车检查',PRICES.penalties.refusal||1500,{severity:'major',r65Confirmed:true,r91Refusal:proof,distance:proof.travel||0,speed:abs(p.v)*3.6,limit:speedLimit(p)});
  const index=trip.infractions.indexOf(row);if(index<0)return false;c.r91RefusalRow=index;
  if(!r91RefusalEvidence(c)){audit('driving-refusal-rejected',p,{proof});return false;}
  audit('driving-refusal-confirmed',p,{index,proof});const x=pursuitStats();x.refusals=(x.refusals||0)+1;
  c.reason=proof.kind==='police-impact'?'冲撞警车后逃逸':'未配合停车检查';r75EnterFlight(c);flash('逃逸模式 · 警车增援',2.0);if(typeof saveTrip==='function')saveTrip();return true;
 }
 function r92PoliceImpact(p,impact){
  const c=trip.flags.r35Case;if(!c||c.done||c.r65Chasing||impact<R92_RULE.hardImpact||!impoundScene.active)return false;
  // Actual moving player's collision with the already responding cruiser.
  const warningAt=c.r91Order?.at??c.r92PrimaryAt??trip.time;

  return r92StartRefusal(p,c,{kind:'police-impact',warningAt,impact,contact:true,travel:0});
 }
 function r91InspectionRefusal(p,c,dt){
  if(c.r65Chasing||c.accident||c.done||!r91RiskRows(c).length)return;
  const local=localPatrol(p,40),v=abs(p.v),limit=speedLimit(p),k=v*3.6;
  if(c.r91Order&&!c.r91Order.r92)delete c.r91Order;
  if(!c.r91Order&&local){
   c.r91Order={r92:true,at:trip.time,lastX:p.x,lastS:p.s,travel:0,seconds:0,limit,accelSeconds:0,accelBase:k};
   audit('dangerous-driving-stop-order',p,{rows:r91RiskRows(c),patrolDistance:local.dist,elapsed:trip.time-(c.r86WarnAt??trip.time)});flash('交警喊话 · 请安全停车接受检查',2.4);
  }
  const a=c.r91Order;if(!a)return;
  const step=Math.hypot(p.x-a.lastX,p.s-a.lastS);a.lastX=p.x;a.lastS=p.s;
  if(v<=2/3.6||step<=0||c.stage==='review'||trip.flags.r92ParkingTurn){a.travel=0;a.seconds=0;a.accelSeconds=0;a.accelBase=k;return;}
  a.travel=(a.travel||0)+min(step,v*dt+.06);a.seconds=(a.seconds||0)+dt;
  if(p.gear>0&&p.gas>=.7){if(!(a.accelSeconds>0))a.accelBase=k;a.accelSeconds=(a.accelSeconds||0)+dt;}
  else{a.accelSeconds=0;a.accelBase=k;}
  const gain=k-(a.accelBase??k),ratio=k/Math.max(1,limit);
  if(a.accelSeconds>=R92_RULE.accelSeconds-1e-7&&gain>=R92_RULE.accelGain&&ratio>=R92_RULE.accelRatio){r92StartRefusal(p,c,{kind:'accelerate',warningAt:a.at,accelSeconds:a.accelSeconds,gain,ratio,travel:a.travel});return;}
  if(a.seconds>=R92_RULE.refusalSeconds-1e-7&&trip.time-a.at>=R92_RULE.refusalSeconds-.02){r92StartRefusal(p,c,{kind:'refusal',warningAt:a.at,seconds:a.seconds,travel:a.travel});}
 }

 function hideoutVisible(p){
  const c=trip.flags.r35Case,level=c?.r83Alert||c?.r84Level||1,range=22+min(3,level)*8;
  const height=q=>gradeY(-q.x)+garageDepth(-q.x,q.s)+loopR26.deckOffset(q.x,q.s);
  for(const {q} of r77PatrolBodies(p)){
   const d=Math.hypot(q.x-p.x,q.s-p.s),z=relative(q,p,q.a);
   if(d>range||d>9&&z.f<d*.42||abs(height(q)-height(p))>1.5)continue;
   let visible=true;
   for(let i=1;i<8&&visible;i++){
    const x=mix(q.x,p.x,i/8),s=mix(q.s,p.s,i/8);
    visible=roadPointClear(x,s)&&r45Solid.walkerClear(x,height({x,s})+.9,-s,.15);
   }
   if(visible)return true;
  }
  return false;
 }
 function hideoutBegin(p,c,q){
  if(!c?.r65Chasing||c.done)return;
  c.r83PatrolAt=trip.time;c.r83Clean=0;c.r83Seen=0;c.r83Rows=trip.infractions.length;
  c.r83Alert=max(1,c.r83Alert||c.r84Level||1);c.r99CooperateAge=0;delete c.r99CooperateAnchor;
  c.stage=q.phase==='watched'?'tail':'patrol';
 }
 function hideoutEnd(p,c,q,reason){
  if(!c?.r65Chasing||c.done)return;
  c.r99CooperateAge=0;delete c.r99CooperateAnchor;
  if(q.phase==='watched'||reason==='found'||reason==='surrender'||reason==='interrupt'){
   resumeChase(c);c.r83Alert=max(c.r83Alert||1,q.phase==='watched'?3:1);
   if(q.phase==='watched'){
    // Convert the actual waiting units back to their existing moving
    // pursuit roles at the same positions. No new bodies are teleported.
    delete impoundScene.r84Pinned;
    if(support){delete support.r84Pinned;support.role='tail';support.r68Entry=null;support.r65Turn=null;}
    if(r62Extra){delete r62Extra.r84Pinned;r62Extra.role='side';r62Extra.r93Role='side';}
   }
   audit('r106-rejoin',p,{site:q.id,witnessed:q.phase==='watched',reason});
   flash('警车追来 · 注意前方',2);
  }else{
   c.stage=q.phase==='confirm'&&q.priorStage==='search'?'search':'patrol';c.r83PatrolAt=trip.time;c.r83Seen=0;c.r83Clean=0;
  }
 }
 function hideoutPoliceStep(p,c,dt){
  r106Hideout.observe(p,c,hideoutVisible);
  const q=r106Hideout.policeTick(p,c,dt,hideoutVisible);
  if(!q)return false;
  if(q.phase==='watched'){
   c.stage='tail';
   // Preserve every real game car. An available cruiser approaches along
   // its mapped road; it waits outside the actual entrance, not inside.
   const near=r83PatrolUnits().some(({unit})=>Math.hypot(unit.x-q.door.x,unit.s-q.door.s)<=13);
   if(!near)r99SurrenderApproach(q.door,c,frame(q.door),dt);
   if(near&&!q.guard){q.guard=true;audit('r106-guard-arrived',p,{site:q.id,seconds:trip.time-q.entryAt});}
  }else c.stage='patrol';
  return r83PatrolStep(p,c,dt,q);
 }
 function policeStep(p,dt){
  const f=trip.flags,c=f.r35Case;
  if(!c){contestPresentation(null);if(support||r62Extra)clearSupport();const a=f.r52Crash;if(a&&!['resolved','fled'].includes(a.phase)&&f.r38Pursuit?.pending?.accident){show('⚠ 交通事故',a.clearB&&!a.clearBExit?'安全驶离路口后停车等候检查':'请安全停车等候检查');return true;}return false;}
  if(c.done){contestPresentation(null);if(c.stage==='released')r62ClearExtra();
   if(c.stage==='released'&&trip.time-(f.r35ReleasedAt??-999)<4){show('✓ 检查完毕','可以继续驾驶');return true;}
   const b=document.getElementById('impoundBanner');if(b?.dataset.r35==='yes'){delete b.dataset.r35;b.hidden=true;}
   return false;
  }
  if(c.r65Chasing&&support&&c.r92SupportAt===undefined){c.r92SupportAt=trip.time;audit('r92-support-arrived',p,{elapsed:trip.time-(c.r92FlightAt??trip.time),distance:Math.hypot(p.x-support.x,p.s-support.s),role:support.role});}
  f.trapped=false;resetTransient(p);c.age+=dt;c.round=c.round||1;c.roundAge=(c.roundAge||0)+dt;
  // Old saves may have mixed mode fields. A confirmed departure is the
  // only admission to the flight sequence; an ordinary stop stays single.
  if(c.r75Mode!=='flight'&&c.r65Chasing){
   const confirmed=r89FlightEvidence(c);
   if(confirmed)r75EnterFlight(c);else{c.r65Chasing=false;c.severe=false;resumeChase(c);}
  }
  if(!c.r65Chasing){c.r75Mode='inspection';c.severe=false;if(support||r62Extra)clearSupport();}
  r102MarkArrival(p,c);
  if(c.r65Chasing&&hideoutPoliceStep(p,c,dt))return true;
  if(!r102EntryPending(c)&&!r102EarlyReview(c)&&r99Cooperate(p,c,dt))return true;
  if(c.stage==='patrol')return r83PatrolStep(p,c,dt);
  if(c.r75Mode==='flight'&&c.stage!=='review'){
   const level=r84Level(c),pace=r93Pace(c);
   if(c.r93Beat!==pace.beat){c.r93Beat=pace.beat;audit('r93-chase-beat',p,{beat:pace.beat,accel:pace.accel,gap:pace.gap,level});}
   if(level!==(c.r84Level||1)){
    if(level>(c.r84Level||1))flash('警车增援 · 注意前方',2.4);
    c.r84Level=level;
   }
   const stats=pursuitStats();stats.r83ChaseSeconds=(stats.r83ChaseSeconds||0)+dt;
  }
  r65Progress(p,c,dt);
  if(c.r65Chasing&&c.stage!=='review'&&r85IncidentUnit(p,c)&&
     !captureCandidate(p,c)&&!r80ProofPending(c))r62Incident.recover(p);
  if(r75EscapeProgress(p,c,dt))return true;
  r80LocalThird(p,c,frame(p));
  if(c.stage==='search'){if(r65TryStop(p,c,frame(p),dt))return true;if(r67LowSpeed(p.v)&&r80ProofPending(c)){impoundScene.v=0;if(support)support.v=0;if(r62Extra)r62Extra.v=0;return true;}return tryRecontact(p,c,frame(p),dt);}
  // A restored in-progress case has no persisted mesh. Release any stale
  // physical lock, then recreate the patrol only at a safe roadway pose.
  if(!impoundScene.active&&c.spawned&&c.stage!=='review'){c.spawned=false;c.stage='tail';c.stop=0;c.review=0;c.reviewAge=0;c.stopOrder=false;c.closeAge=0;c.orderLost=0;f.trapped=false;c.r59Proof=null;c.r59Hold=0;delete c.r61ArrivedAt;c.footPath=null;c.footIndex=0;c.nextFootTry=0;}
  const g=frame(p),speed=abs(p.v),stopped=speed<.12;
  // Ordinary legal waiting protects a driver during the initial check, but
  // must not cancel an already active severe game pursuit or its scene phase.
  const bProtected=false; // confirmed violation already owns this game response
  if(c.stage!=='review'&&(!c.spawned||!impoundScene.active)){
   spawnPatrol(p,g,c);
   if(!c.spawned||!impoundScene.active){if(trip.time-(c.r86WarnAt??trip.time)>R92_RULE.dispatchSeconds&&!c.r92PrimaryLate){c.r92PrimaryLate=true;audit('r92-primary-deadline-missed',p);}show('🚨 请安全停车','请在安全路段停稳');return true;}
  }
  r91InspectionRefusal(p,c,dt);
  const incidentUnit=r85IncidentUnit(p,c);
  if(incidentUnit&&c.stage!=='review'){
   // Ordinary incident review is allowed after a five-second actual
   // standstill with a real responder. If the car moves, reviewContained
   // cancels immediately. An active flight still needs physical proof.
   if(!c.r65Chasing){beginReview(p,c,'incident-clear',incidentUnit.id);r62Incident.recover(p);return true;}
  }
  if(r65TryStop(p,c,g,dt))return true;
  // Recognize real containment regardless of which chase presentation
  // stage was active. Hold ONLY the already stopped patrol bodies; the
  // player's inputs and the normal physics remain completely live.
  if(c.severe&&c.stage!=='review'&&captureCandidate(p,c)){
   c.r59Hold=(c.r59Hold||0)+dt;impoundScene.v=0;if(support)support.v=0;
   if(c.r59Hold>=r67BlockedHold){beginReview(p,c);return true;}
   return true;
  }
  c.r59Hold=0;
  // The reachability proof is sliced across physics ticks. Keep the
  // actual nearby police bodies stationary while the player stays slow;
  // steering, gears and throttle remain entirely live. Otherwise the
  // patrol nudged itself each tick and the proof restarted forever.
  if(c.r65Chasing&&r67LowSpeed(p.v)&&r80ProofPending(c)&&c.stage!=='review'){
   impoundScene.v=0;if(support)support.v=0;if(r62Extra)r62Extra.v=0;return true;
  }
  if(c.stage==='front-lock')return frontStep(p,c,dt);
  // A stalled one-car formation cannot postpone the second actual
  // responder forever (for example a fuel-depleted car at the river).
  // Dispatch only on an already confirmed, stationary game pursuit.
  if(!support&&c.r65Chasing&&(c.r80Still||0)>=5&&['terminal-close','terminal-wait'].includes(c.stage)&&!r80ProofPending(c))supportStep(p,c,g,dt,cars(p));
  if(c.stage==='terminal-close')return terminalStep(p,c,dt);
  if(c.stage==='terminal-wait'){
   if(speed>.30||(!terminalArea(p)&&!support)){resumeChase(c);}
   else if(physicalClosure(p,c)){beginReview(p,c);return true;}
   else if(terminalPlan(p,c))return true;
   else if(trip.time<(c.r56WaitUntil||0)){show('警车查找位置','仍可倒车');return true;}
   else resumeChase(c);
  }
  if(c.stage==='intercept'){resumeChase(c);return true;}
  if(c.stage==='review'){
   if(c.r62Pedestrian&&(c.r80Still||0)>=5){
    // An ordinary immobile review may continue once the casualty is
    // cleared, but real vehicle displacement always cancels it.
    if(!c.r65Chasing&&c.r65ReviewKind==='immobile')c.r65ReviewKind='incident-clear';
    r62Incident.recover(p);
   }
   // If either driving space opens or the player actually moves, stop
   // the officer animation and resume the pursuit. No forced parking.
   if(!reviewContained(p,c)){
    const a=c.r59Proof,still=a&&r67LowSpeed(p.v)&&Math.hypot(p.x-a.x,p.s-a.s)<=.12&&abs(angleDiff(p.a,a.a))<=.045;
    if(c.r65Chasing&&still&&r78ClosureCache?.case===c&&r78ClosureCache.run){return true;}
    resumeChase(c);return true;}
   c.reviewAge+=dt;const near=animateOfficer(p,c,dt);
   const inspected=near&&Number.isFinite(c.r61ArrivedAt)&&trip.time-c.r61ArrivedAt>= (c.r66ReviewSec??r66ChallengeProfile(trip.infractions,c).review);
   if(near&&c.r65Chasing){
    c.r83PoseReady=r62Incident.updateArrest(p)===true;
    if(c.r83PoseReady){
     c.r83HandsSince??=trip.time;
     if(!c.snap){c.snap=true;window._captureArrestSnap=true;}
    }else{
     delete c.r83HandsSince;
     if(c.r62ArrestGesture&&c.review>4.2&&c.review>=(c.r83ExitRetry||0)+3){
      c.r83ExitRetry=c.review;
      impoundOfficer.root.visible=false;c.footPath=null;
      c.nextFootTry=trip.time+.25;
     }
    }
   }
   if(inspected)severeEnd(p,c);
   return true;
  }
  // R40 continuous distance audio handled by soundMix; no periodic burst.
  if(bProtected){c.stop=0;if(c.stopOrder){c.stopOrder=false;c.stage='tail';c.orderLost=0;delete c.r49Front;}}
  const progress=c.r58LastPose?Math.hypot(p.x-c.r58LastPose.x,p.s-c.r58LastPose.s):0;
  c.r58LastPose={x:p.x,s:p.s};
  if(speed>2.0&&(!bProtected||speed>5.6)&&Math.hypot(p.x-impoundScene.x,p.s-impoundScene.s)<48){
   c.refusal+=dt;c.r58RefusalWork=(c.r58RefusalWork||0)+r58GameRisk.refusalDose(Math.min(progress,speed*dt+.1),speedLimit(p));
  }else if(stopped&&!bProtected)c.stop+=dt;
  if(!stopped)c.stop=0;
  if((c.r58RefusalWork||0)>=1&&!c.refusalMarked&&c.r65Chasing){
   c.refusalMarked=true;c.severe=true;c.reason=c.accident?'肇事后未配合检查':'持续未配合检查';
   const x=pursuitStats();x.refusals=(x.refusals||0)+1;pursuitEvent('refusal',1500,'未配合停车检查');
   flash('🚨 请立即停车',2.8);
  }
  const tuning=r53Tune();
  if(r67HeavyEligible(trip.infractions,c)&&c.stage==='tail'&&c.roundAge>=(c.round>1?min(3,tuning.pass):tuning.pass)&&g?.passable&&support?.role!=='r60-cross')c.stage='pass';
  // On the same actual route use longitudinal coordinate + physical lane
  // blend. At route transitions follow the real breadcrumb geometry.
  if(r84Pinned(impoundScene)){impoundScene.v=0;}
  else if(g&&g.key===c.policeKey&&g.dir===c.policeDir){
   let gap=(g.m-c.policeM)*g.dir;
   const priorLane=c.lane;
   // R40 game pursuit: a close, visibly moving patrol rather than the
   // former first-wave speed handicap. Map-aware speed / safe clearances.
   const bend=g.passable?abs(angleDiff(pose(g,c.policeM+15).a,pose(g,c.policeM-15).a)):1;
   const agile=g.passable&&bend<.20;
   const pace=r93Pace(c);
   const cap=agile?(c.round>1?31:29)+pace.cap:max(17,min(27+pace.cap*.65,speed+5+pace.cap*.45));
   const boost=agile?max(0,cap-15.3):0;
   const stopGap=speed>9?speed*speed/13+speed*.38+7:10;
   const blockGap=max(20,stopGap+6);
   let desired=stopped?max(0,min(7,(gap-7.6)*1.5)):min(cap,max(0,speed+(gap-pace.gap)*(c.r65Chasing?1.18:1.10)));
   const list=cars(p);
   if(support)list.push({c:support,id:'support'});
   if(c.stage==='pass'&&(!g.passable||!opposingClear(p,list,g.a,35))){c.stage='tail';delete c.passLane;}
   if(c.stage==='pass'){
    const side=c.passLane??(c.passLane=closestLane(g,p).lane>=.5?0:1);c.lane=toward(c.lane,side,dt*(c.r65Chasing?.56:.48));desired=abs(c.lane-side)<.22?min(cap+2.5,speed+7):min(cap,speed+2);
    // A visible game rival paces alongside for a short contest window.
    // It no longer rockets out of the camera immediately after passing.
    if(abs(c.lane-side)<.18&&gap<3&&gap>-13&&!c.stopOrder){
     c.sideDuel=(c.sideDuel||0)+dt;
     if(c.sideDuel<(c.r65Chasing?4.6:5.2))desired=min(cap+2,max(0,speed+(gap+1.5)*.75));
    }
    if(gap<-blockGap||c.stopOrder&&gap<-14){c.stage='block';c.blockLane=closestLane(g,p).lane>=.5?1:0;delete c.passLane;c.sideDuel=0;}
   }
   if(c.stage==='block'){
    c.lane=toward(c.lane,c.blockLane??(g.wrong?1:0),dt*(c.r65Chasing?.34:.28));
    desired=max(0,min(cap,(gap+(c.stopOrder?18:blockGap))*.75+speed));
   }
   if(c.stage==='tail'){
    const own=pose(g,c.policeM,0);
    const obstruction=(c.severe||c.accident||c.r91Driving)&&list.some(({c:o})=>{const z=relative(own,o,g.a);return z.f>-7&&z.f<34&&abs(z.l)<2.4&&abs(o.v)<2;});
    const bypass=obstruction&&g.passable&&opposingClear(impoundScene,list,g.a,36);
    if(bypass)c.accidentBypass=true;else if(!obstruction)c.accidentBypass=false;
    const slight=agile&&gap>7.2&&gap<17&&opposingClear(p,list,g.a,28)?(g.wrong?.12:.13+.09*sin(c.roundAge*1.7)):0;
    // A small real lane response tracks the virtual rival's movement only
    // on a clear segment. Same swept body and braking gate below.
    const dynamic=c.r65Chasing&&agile&&gap>8&&gap<24&&opposingClear(p,list,g.a,35)?min(.40,closestLane(g,p).lane*.43):slight;
    c.lane=toward(c.lane,c.accidentBypass&&g.passable?1:dynamic,dt*pace.lane);
   }
   if(c.stage==='checkpoint'){desired=0;/* parked cruiser never slides sideways with the player */}
   if(c.stage==='escort'){
    // The in-game escort travels alongside the player at a matching pace;
    // if adjacent space is occupied, the actual cruiser retains its gap.
    const side=c.escortLane??(c.escortLane=closestLane(g,p).lane>=.5?0:1);
    if(g.passable&&opposingClear(p,list,g.a,25))c.lane=toward(c.lane,side,dt*.45);
    desired=min(cap,max(0,speed+(gap-6.5)*.8));
   }
   // A player who already stopped should not be left stranded for a front
   // blocking manoeuvre. Bring the cruiser slowly into actual review range.
   // Never warp it or apply a remote capture.
   if(stopped&&c.stop>.65&&c.stage!=='escort'&&!c.severe){
    if(gap>0){c.stage='tail';c.lane=toward(c.lane,0,dt*.4);desired=max(0,min(5,(gap-7)*.7));}
    else{c.stage='tail';desired=max(-3,min(0,(gap+7)*.55));}
   }
   // Extra high-speed clearance: preserve safe braking distance around
   // slower traffic instead of forcing a pass through an occupied lane.
   for(const {c:o} of list){
    const z=relative(c.accidentBypass?pose(g,c.policeM,c.lane):impoundScene,o,impoundScene.a);
    if(z.f>0&&z.f<90&&abs(z.l)<2.4){
     const ov=sameDirection(impoundScene,o,impoundScene.a)?max(0,o.v||0):0;
     desired=min(desired,sqrt(ov*ov+8.4*max(0,z.f-7)));
    }
   }
   let v=toward(impoundScene.v,desired,dt*(desired<impoundScene.v?(c.stopOrder?10.5:7.4):pace.accel)),m=sat(c.policeM+g.dir*v*dt,g.lo,g.hi),q=pose(g,m,c.lane);
   if(c.stage==='checkpoint'&&abs(v)<2.5){const angled={...q,a:impoundScene.a+sat(angleDiff(q.a+.22,impoundScene.a),-dt*.5,dt*.5)};if(safePose(angled)&&carContactDepth(angled,p)<=0&&trafficClearPose(angled,list))q=angled;}
   // The moving cruiser cannot overlap real traffic or the player.
   const pp=relative(q,p,q.a),clearPlayer=abs(pp.f)>5.8||abs(pp.l)>2.05;
   const clearTraffic=trafficClearPose(q,list);
   let swept=true;
   const displacement=Math.hypot(q.x-impoundScene.x,q.s-impoundScene.s);
   if(displacement>.65){
    const n=Math.ceil(displacement/.65);
    for(let i=1;i<n&&swept;i++){
     const u=i/n,mid={x:mix(impoundScene.x,q.x,u),s:mix(impoundScene.s,q.s,u),a:impoundScene.a+angleDiff(q.a,impoundScene.a)*u},z=relative(mid,p,mid.a);
     swept=safePose(mid)&&trafficClearPose(mid,list)&&(abs(z.f)>5.8||abs(z.l)>2.05);
    }
   }
   if(swept&&safePose(q)&&clearPlayer&&clearTraffic){if(placePolice(q,v,dt))c.policeM=m;else{impoundScene.v=0;c.lane=priorLane;}}else{impoundScene.v=0;c.lane=priorLane;}
   if(c.stage==='block'){
    const z=relative(p,impoundScene,g.a);
    const actualThreshold=c.stopOrder?max(8,min(14,stopGap*.64)):stopGap;
    if(z.f>actualThreshold&&z.f<max(35,blockGap+13)&&abs(z.l)<1.32&&abs(c.lane-(c.blockLane??(g.wrong?1:0)))<.09){c.stage='checkpoint';c.r75CheckpointAhead=true;show('🚨 前方警车拦截','实体警车正在减速');}
   }
   if(c.stage==='checkpoint'&&!bProtected&&c.r65Chasing){
    const z=relative(p,impoundScene,g.a);
    // Only a nearby actual stopped car can be held for review. The game
    // never captures a vehicle at speed from a distant front position.
    if(Math.abs(impoundScene.v)<.12)r84Park(impoundScene);
    if(z.f>0&&z.f<15&&abs(z.l)<2.8&&speed<.8){if(frontPlan(p,c,g))return true;else if(!c.severe&&!playerIntent(p))beginReview(p,c);}
    else if(z.f<-7&&speed>.35){
     // This is a real game checkpoint crossed, not a score or a timer.
     // The same visible patrol resumes its authored chase.
     const confirmed=c.r75CheckpointAhead;
     if(confirmed){delete impoundScene.r84Pinned;c.r93Breaks=(c.r93Breaks||0)+1;c.r93GatePassedAt=trip.time;audit('r93-gate-passed',p,{breaks:c.r93Breaks,role:'primary'});}
     delete c.r75CheckpointAhead;delete c.r65StopAnchor;
     resumeChase(c);resetContest(c);c.closeAge=0;
     if(confirmed&&trip.time-(c.r75LastDepartureAt??-999)>2)r65MarkDeparture(p,c,'escape');
     flash('🚨 再次交通检查',2.8);
    }
   }
  }else{
   if(c.stage==='checkpoint'||c.stage==='block'||c.stage==='pass'){c.stage=c.stopOrder?'escort':'tail';delete c.passLane;delete c.blockLane;}
   moveTrail(p,c,dt);
   const h=frame(impoundScene);
   if(g&&h&&g.key===h.key&&g.dir===h.dir){const ll=closestLane(h,impoundScene);if(ll.d<.7){c.policeKey=h.key;c.policeDir=h.dir;c.policeM=h.m;c.lane=ll.lane;}}
  }
  supportStep(p,c,g,dt,cars(p));
  if(c.r65Chasing&&support&&c.r92SupportAt===undefined){c.r92SupportAt=trip.time;audit('r92-support-arrived',p,{elapsed:trip.time-(c.r92FlightAt??trip.time),distance:Math.hypot(p.x-support.x,p.s-support.s),role:support.role});}
  if(c.r65Chasing&&c.r92SupportAt===undefined&&trip.time-(c.r92FlightAt??trip.time)>R92_RULE.backupSeconds&&!c.r92BackupLate){c.r92BackupLate=true;audit('r92-backup-deadline-missed',p);}
  r62Reinforcement(p,c,g,dt);
  const dist=Math.hypot(p.x-impoundScene.x,p.s-impoundScene.s),x=pursuitStats();
  // Accumulate local game interception pressure only from a real vehicle.
  // Narrow/busy road fallback does not wait forever for the front pose.
  const unit=localPatrol(p,28,g),near=unit&&unit.dist<15.5?unit:null;
  c.closeAge=near?min(6,(c.closeAge||0)+dt):max(0,(c.closeAge||0)-2*dt);
  const front=unit&&unit.dist<22?unit:null;
  accountContest(c,unit,speed,dt);
  // Contest pressure replaces automatic time-triggered loss of control.
  // An actual close car is still required before the game can force a stop.
  if(!bProtected&&!c.stopOrder&&contestReady(c)&&front&&r67HeavyEligible(trip.infractions,c)){
   orderStop(p,c,front);
   if(c.stage==='tail'&&support?.role!=='r60-cross')c.stage=g?.passable?'pass':'escort';
  }
  if(!bProtected&&r67HeavyEligible(trip.infractions,c)&&front&&front.z.f>0&&abs(front.z.l)<2.8&&c.refusalMarked&&
     (contestReady(c)||c.roundAge>=10&&c.stage==='checkpoint'&&speed<5&&front.dist<13)&&
     (c.stage==='checkpoint'||front.id==='support'&&support?.role==='gate'))orderStop(p,c,front);
  if(!bProtected&&c.severe&&stopped&&support&&unit&&unit.dist<17&&frontPlan(p,c,g))return true;
  if(!bProtected&&r60AccidentStory(c)&&support?.role==='r60-cross'&&stopped&&impoundScene.active&&carContactDepth(p,support)>=-.018&&Math.hypot(p.x-impoundScene.x,p.s-impoundScene.s)<25){
   if(terminalPlan(p,c))return true;
  }
  if(!bProtected&&c.severe&&r67LowSpeed(p.v)&&(c.stop>.8&&(terminalArea(p)||support)||(c.r80Still||0)>=3.5)&&(unit&&unit.dist<25||(c.r80Still||0)>=5&&r80Units(p).some(z=>z.dist<36))){
   if(physicalClosure(p,c)){c.r54Boxed=true;beginReview(p,c);return true;}
   if(terminalPlan(p,c))return true;
  }
  if(c.stopOrder){
   c.orderAge=(c.orderAge||0)+dt;c.orderLost=unit?0:(c.orderLost||0)+dt;
   if(c.orderLost>=2.2){loseContact(p,c);return true;}
   if(stopped&&unit&&unit.dist<17){
    if(frontPlan(p,c,g))return true;
    // A physically stopped player may cooperate. A driver still pressing
    // the accelerator cannot be marked captured by a timer alone.
    const requested=!!(keys?.KeyW||touchDrive?.gas||p.gas>.15);
    if(!c.severe&&!requested&&c.stop>=1.3){beginReview(p,c);return true;}
   }
  }
  // Prefer the original physical forward block, but do not allow an
  // endless tail chase when traffic, bends or short roads prevent it.
  // This stop request needs an actual close cruiser, never a distant timer.
  if(r67HeavyEligible(trip.infractions,c)&&c.stage!=='checkpoint'&&c.stage!=='intercept'&&c.stage!=='escort'&&c.roundAge>=14&&dist<12&&speed>2&&!g?.passable){
   c.stage='escort';c.escortAge=0;delete c.escortLane;flash('🚨 警车已靠近 · 请停车',2.6);
  }
  if(c.stage==='escort'){
   c.escortAge=(c.escortAge||0)+dt;
   if(dist>19&&!c.stopOrder){c.stage='tail';c.escortAge=0;}
   else if(!bProtected&&speed<.8&&dist<13&&!c.severe&&!playerIntent(p))beginReview(p,c);
  }
  if(!bProtected&&!c.severe&&!playerIntent(p)&&c.stop>=1.3&&unit&&unit.dist<12)r65TryStop(p,c,g,dt);
  else{
   c.lost=dist>(c.r65Chasing?65:62)&&!unit&&speed>3.0?(c.lost||0)+dt:0;
   // A genuine local road change can open a playable search window
   // without slowing the rear chase. Detection stays physical; no player
   // or cruiser is moved, and no search is possible on a stationary car.
   const pg=frame(impoundScene),mismatch=g&&pg&&(g.key!==pg.key||g.dir!==pg.dir);
   const roadBreak=c.r65Chasing&&dist>30&&!unit&&speed>3&&mismatch;
   const previous=c.r90LastLost||p,driveGap=Math.hypot(p.x-previous.x,p.s-previous.s);c.r90LastLost={x:p.x,s:p.s};
   if(roadBreak){c.r90LostTime=(c.r90LostTime||0)+dt;c.r90LostTravel=(c.r90LostTravel||0)+driveGap;}
   else{c.r90LostTime=0;c.r90LostTravel=0;}
   if(roadBreak&&c.r90LostTime>=1.2&&c.r90LostTravel>=r58GameRisk.clearance(speedLimit(p))){c.r90RoadBreak=true;c.r90LostTime=0;c.r90LostTravel=0;loseContact(p,c);return true;}
   if(c.lost>=2.15&&c.r65Chasing){loseContact(p,c);return true;}
   const title=c.stage==='checkpoint'?'🚨 前方警车封堵':c.stage==='pass'?'🚨 警车并行拦截':c.stopOrder?'🚨 警车围堵中':c.stage==='block'||c.stage==='escort'?'🚨 警车正在拦截':c.round>1?'🚨 再次交通检查':'🚨 警车追踪';
   show(title,'请安全停车');

  }
  return true;
 }
 function settleOutstanding(){
  const f=trip.flags,x=f.r38Pursuit,c=f.r35Case;
  if(!x||x.settlementDone||f.impounded||trip.ended||!(c&&!c.done&&c.severe||x.pending?.severe||f.wanted))return;
  x.settlementDone=true;
  pursuitEvent('unresolved',Math.min(5000,2000+500*(x.escapes||0)+500*(x.refusals||0)),'结束行程 · 未完成交通检查');
 }
 function lawfulWait(p){return !!(trip.flags.r35Case&&!trip.flags.r35Case.done||trip.time-(trip.flags.r35ReleasedAt??-999)<4);}
 function warning(p){const k=abs(p.v)*3.6,l=speedLimit(p),f=trip.flags;if(f.r35Passing)return '超车后请靠左';if(f.warnWrong)return '⚠ 请靠左';if(k>l+.15)return '请减速';return '';}
 // Retain historic album references separately from fresh-run score and
 // route progress. Never modify or delete any image/blob/favorite.
 let history={photos:{},checkins:{},entries:{},visited:[]};
 function mergeAlbum(a){
  if(!a)return;
  for(const [id,list] of Object.entries(a.photos||{}))history.photos[id]=[...new Set([...(history.photos[id]||[]),...list])];
  for(const [id,meta] of Object.entries(a.checkins||{})){
   if(meta?.key){history.entries[meta.key]=meta;if(!history.checkins[id]||(meta.at||0)>=(history.checkins[id].at||0))history.checkins[id]=meta;}
  }
  Object.assign(history.entries,a.entries||{});
  history.visited=[...new Set([...history.visited,...(a.visited||[])])];
 }
 function album(){mergeAlbum(trip?.r35Album);return history;}
 function archiveRestart(t){
  mergeAlbum(t.r35Album);
  if(t.ended||t.flags?.impounded){mergeAlbum({photos:t.photos,checkins:t.r17Checkins,visited:t.visited});
   if(typeof storage==='function')storage('r35/history',structuredClone(history)).catch(()=>{});
  }
  return structuredClone(history);
 }
 function hydrateAlbum(){
  if(typeof storage==='function')storage('r35/history').then(a=>mergeAlbum(a)).catch(()=>{});
 }
 const action=document.getElementById('r47ContestAction');
 // Tap origin is the dedicated game action, even if a steering touch
 // is already held. Dragging across it never activates it.
 action.addEventListener('touchstart',e=>{if(!action.disabled){e.preventDefault();e.stopPropagation();rally();}},{passive:false});
 action.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')e.stopPropagation();});
 action.addEventListener('click',e=>{e.stopPropagation();rally();});
 return {beginnerProfile:R99_BEGINNER,audit,hideoutVisible,hideoutBegin,hideoutEnd,r92PoliceImpact,validateResponse,activeChase,activeFlight,r83Surrender,r83SurrenderUnit,r77CaptureReady,pedestrianStory,r65Response,priorityUnits,physicalClosure,roadRules,policeStep,lawfulWait,warning,frame,pose,album,archiveRestart,hydrateAlbum,registerOffense,pursuitStats,updateLevel,rallyAvailable,settleOutstanding,supportPose,r62ExtraPose,renderSupport,r100PatrolVisualEvidence,r102IncomingPose,clearSupport,brakeDirective,parkingPursuit,requestParkingCheck};
})();
