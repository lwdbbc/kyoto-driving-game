'use strict';
// R35/R38 game traffic rules and fictional pursuit state machine. No velocity clamp.
// The previous parking enforcement stays independent. Only a genuine
// moving-traffic case uses this module's reusable police car/officer.
const r35Enforcement=(()=>{
 const FAST_SEC=1.8,RESET_SEC=3,WRONG_SEC=1.8,WRONG_M=8,PASS_SEC=9,PASS_M=85;
 let owner=null,candidate=null,pass=null,trail=[],lastTrail=null;
 function resetTransient(p){if(owner!==p){owner=p;candidate=null;pass=null;trail=[];lastTrail=null;}}
 function pursuitStats(){
  const f=trip.flags;
  if(!f.r38Pursuit)f.r38Pursuit={cases:0,interceptions:0,escapes:0,reacquisitions:0,refusals:0,level:0,clears:0};
  return f.r38Pursuit;
 }
 function majorRow(r){return r.severity? r.severity==='major': ['red','wrong','pedestrianHit','cyclistHit','refusal','escape','impound','unresolved'].includes(r.code)||r.code==='fast'&&((r.nominal??((r.amount||0)+(r.deposit||0)))>=PRICES.penalties.veryFast);}
 function updateLevel(){
  const x=pursuitStats(),major=trip.infractions.filter(r=>majorRow(r)&&r.code!=='impound').length;
  x.level=Math.min(5,Math.max(x.level||0,major?major+(x.escapes||0)+(x.refusals||0?1:0):0));return x;
 }
 function registerOffense(row){
  // Only actual recorded violations create a case. A warning alone never does.
  if(row.severity!=='major'||!['red','wrong','fast','pedestrianHit','cyclistHit'].includes(row.code))return;
  const f=trip.flags,x=updateLevel(),active=f.r35Case&&!f.r35Case.done;
  const prior=trip.infractions.filter(r=>r!==row&&majorRow(r)&&['red','wrong','fast','pedestrianHit','cyclistHit'].includes(r.code)).length;
  const severe=prior>0||row.code==='wrong'&&trip.time-(f.r35LastWrong??-999)<120||['pedestrianHit','cyclistHit'].includes(row.code);
  if(active){if(severe){f.r35Case.severe=true;f.r35Case.reason='累计严重违规';}return;}
  if(!f.wanted&&!f.trapped&&!f.impounded&&!f.enforcingStarted)x.pending={reason:row.what,severe,at:trip.time};
 }
 function dispatchPending(p,lot){
  const x=trip.flags.r38Pursuit,f=trip.flags;
  if(!x?.pending||f.r35Case&&!f.r35Case.done||f.wanted||f.trapped||f.impounded||f.enforcingStarted||lot||p.entry||p.leaving)return;
  const g=frame(p);if(g){const req=x.pending;delete x.pending;startCase(p,g,req.severe,req.reason);}
 }
 function pursuitEvent(code,amount,what){
  offense(code,what,amount);updateLevel();if(typeof saveTrip==='function')saveTrip();
 }
 function cars(p){
  const items=[];
  const add=(id,c)=>{if(c&&!c.pending&&!c.gone&&Number.isFinite(c.x)&&Number.isFinite(c.s)&&Number.isFinite(c.a)&&Number.isFinite(c.v)&&(!c.mesh||c.mesh.root.visible))items.push({id,c});};
  add('lead',ai);add('patrol',{x:2.17,s:p.unit??106,a:PI,v:p.unitSpeed??8.27,gone:(p.unit??106)<-32});
  add('opposite',{x:2.15,s:passingS(p),a:PI,v:p.passSpeed??8,gone:!!p.passPending});
  for(let i=0;i<extraTraffic.length;i++)add('extra'+i,extraTraffic[i]);
  for(const c of loopR26.trafficCars())add(c,c);
  add('hill',hillMeetR24.current());return items;
 }
 // Marked geometry, not world-axis assumptions. Loop point is the B→A
 // left lane; road centre is 2.05m to its right. North/A and B junction
 // conflicts are excluded, as are legitimate parking turns.
 function frame(p){
  const q=loopR26.project(p.x,p.s,true);
  if(loopR26.branch(p)&&q&&q.off<7.0&&!p.r27NorthTurn){
   const d=cos(angleDiff(p.a,q.heading))>=0?1:-1,side=(p.x-q.x)*cos(q.heading)+(p.s-q.s)*sin(q.heading)-2.05;
   const m=q.m,inter=m<37||m>loopR26.length-65||abs(p.x+700)<18&&p.s<296;
   const bend=abs(angleDiff(loopR26.point(m+20).a,loopR26.point(m-20).a));
   return {key:'loop',m,dir:d,a:q.heading+(d<0?PI:0),side,wrong:!inter&&abs(cos(angleDiff(p.a,q.heading)))>.65&&side*d>.8,passable:!inter&&bend<.24,lo:12,hi:loopR26.length-12};
  }
  if(loopR26.southArm(p.x,p.s))return null;
  if(abs(p.x)<5&&p.s>29&&p.s<218){
   const d=cos(p.a)>=0?1:-1;return {key:'bridge',m:p.s,dir:d,a:d>0?0:PI,side:p.x,wrong:abs(cos(p.a))>.65&&p.x*d>.65,passable:p.s>48&&p.s<184,lo:5,hi:212};
  }
  if(p.x<-17&&p.x>-129&&p.s>226.9&&p.s<237.1){
   const d=sin(p.a)>=0?1:-1,side=p.s-232.05;return {key:'city',m:-p.x,dir:d,a:d>0?PI/2:-PI/2,side,wrong:abs(sin(p.a))>.65&&side*d>.65,passable:p.x<-38&&p.x>-111,lo:16,hi:127};
  }
  const m=-p.x;
  if(m>=145&&m<914&&abs(p.s-centerS(m))<roadSpan(m)+.2){
   const a=bearing(m),d=cos(angleDiff(p.a,a))>=0?1:-1,side=(p.s-centerS(m))/Math.hypot(1,slope(m)),wide=m>=640&&m<684;
   const inter=m>=684&&m<=720;
   const bend=abs(angleDiff(bearing(m+18),bearing(m-18)));
   return {key:'hill',m,dir:d,a:a+(d<0?PI:0),side,wrong:!inter&&abs(cos(angleDiff(p.a,a)))>.72&&side*d>(wide?.83:1.18),passable:wide&&m<665&&bend<.22,lo:145,hi:911};
  }
  return null;
 }
 function pose(f,m,lane=0){
  m=sat(m,f.lo,f.hi);const d=f.dir;
  // lane=0 legal direction, lane=1 opposite lane; continuous lateral blend.
  if(f.key==='bridge')return {x:-2.05*d*(1-2*lane),s:m,a:d>0?0:PI};
  if(f.key==='city')return {x:-m,s:232.05-2.05*d*(1-2*lane),a:d>0?PI/2:-PI/2};
  if(f.key==='loop'){const q=loopR26.point(m),w=4.1*(d>0?lane:1-lane);return {x:q.x+w*cos(q.a),s:q.s+w*sin(q.a),a:q.a+(d<0?PI:0)};}
  const own=d>0?lineS(m):downLineS(m),other=d>0?downLineS(m):lineS(m);
  return {x:-m,s:mix(own,other,lane),a:bearing(m)+(d<0?PI:0)};
 }
 function relative(p,c,a=p.a){const dx=c.x-p.x,ds=c.s-p.s;return {f:ds*cos(a)-dx*sin(a),l:dx*cos(a)+ds*sin(a)};}
 function sameDirection(p,c,a=p.a){return cos(angleDiff(c.a,a))>.78;}
 function opposingClear(p,list,a,dist=48){
  return !list.some(({c})=>{const z=relative(p,c,a);return cos(angleDiff(c.a,a))<-.65&&z.f>-5&&z.f<max(dist,(abs(p.v)+abs(c.v))*2.2)&&abs(z.l)<6.4;});
 }
 function speedStep(p,dt,limit){
  const f=trip.flags,k=abs(p.v)*3.6;
  const over=p.gear>0&&k>limit+.15,chargeable=p.gear>0&&k+1e-6>=limit*1.2;
  if(over&&!f.r35SpeedWarn){f.r35SpeedWarn=true;flash('⚠ 请减速 · 限 '+limit+' km/h',2.8);}
  if(!over){f.r35SpeedCalm=(f.r35SpeedCalm||0)+dt;if(f.r35SpeedCalm>=RESET_SEC){f.r35SpeedWarn=false;f.speedLock=false;}}
  else f.r35SpeedCalm=0;
  if(chargeable){
   f.fast=(f.fast||0)+dt;
   if(f.fast+1e-6>=FAST_SEC&&!f.speedLock&&trip.time>=(f.r35FastAgain??0)){
    f.speedLock=true;f.r35FastAgain=trip.time+8;
    offense('fast','超速 · 限 '+limit,k>=limit*1.5?PRICES.penalties.veryFast:PRICES.penalties.fast);
   }
  }else f.fast=0;
 }
 function wrongStep(p,dt,prev,lot){
  resetTransient(p);
  const f=trip.flags,k=abs(p.v)*3.6,g=frame(p),moving=p.gear>0&&k>4,turn=lawfulParkingTurn(p)||p.r27NorthTurn;
  const wrong=!!(g&&g.wrong&&!lot&&!turn&&moving);
  const dist=Math.hypot(p.x-prev.x,p.s-prev.s);
  if(!wrong){
   if(pass&&g&&g.key===pass.key&&!g.wrong){
    const target=cars(p).find(t=>t.id===pass.id);
    const completed=target&&relative(p,target.c,g.a).f<-4;
    if(completed){f.r35Passes=(f.r35Passes||0)+1;flash('已回左侧车道',2);}
    pass=null;f.r35Passing=false;
   }else if(!g||lot||turn){pass=null;f.r35Passing=false;}
   if(g&&!g.wrong&&g.passable&&!lot&&!turn&&moving){
    const list=cars(p);
    const t=list.find(({c})=>{const z=relative(p,c,g.a);return sameDirection(p,c,g.a)&&z.f>4.0&&z.f<32&&abs(z.l)<2.35&&p.v>=c.v+.18;});
    if(t&&opposingClear(p,list,g.a))candidate={id:t.id,key:g.key,dir:g.dir,at:trip.time};
   }
   // Standing in the wrong lane is not the end of an episode. Only
   // actual return to the correct lane or a legal turn/lot re-arms it.
   if(!g||!g.wrong||lot||turn)f.rightTime=(f.rightTime||0)+dt;
   if(f.rightTime>=RESET_SEC){f.wrongLock=false;f.warnWrong=false;f.wrongDist=0;f.r35WrongTime=0;}
   return;
  }
  f.rightTime=0;
  const list=cars(p);
  if(!pass&&candidate&&candidate.key===g.key&&candidate.dir===g.dir&&trip.time-candidate.at<=2.5&&g.passable&&opposingClear(p,list,g.a)){
   const actual=list.find(t=>t.id===candidate.id);
   if(actual&&sameDirection(p,actual.c,g.a)&&relative(p,actual.c,g.a).f>-9&&relative(p,actual.c,g.a).f<34){
    pass={id:candidate.id,key:g.key,dir:g.dir,time:0,dist:0};candidate=null;f.r35Passing=true;
    flash('超车后请靠左',2);
   }
  }
  if(pass){
   pass.time+=dt;pass.dist+=dist;
   if(g.key===pass.key&&g.dir===pass.dir&&g.passable&&pass.time<PASS_SEC&&pass.dist<PASS_M&&opposingClear(p,list,g.a,20)&&!p.contact){
    f.r35Passing=true;return;
   }
   pass=null;f.r35Passing=false;
  }
  f.r35Passing=false;f.wrongDist=(f.wrongDist||0)+dist;f.r35WrongTime=(f.r35WrongTime||0)+dt;
  if((f.wrongDist>=1.8||f.r35WrongTime>=.5)&&!f.warnWrong){f.warnWrong=true;flash('⚠ 请回左侧车道',2.6);}
  if((f.wrongDist>=WRONG_M&&f.r35WrongTime>=WRONG_SEC||f.r35WrongTime>=4)&&!f.wrongLock){
   f.wrongLock=true;offense('wrong','逆向行驶',PRICES.penalties.wrong);
   const repeated=trip.time-(f.r35LastWrong??-999)<120;
   f.r35LastWrong=trip.time;f.r35WrongCount=(f.r35WrongCount||0)+1;
   // registerOffense owns dispatch and merges multiple major incidents.
   if(repeated&&f.r35Case&&!f.r35Case.done){f.r35Case.severe=true;f.r35Case.reason='重复逆向行驶';}
  }
 }
 function trace(p){
  if(!lastTrail||Math.hypot(lastTrail.x-p.x,lastTrail.s-p.s)>.85){
   const q={x:p.x,s:p.s,a:p.a};trail.push(q);lastTrail=q;if(trail.length>220)trail.shift();
  }
 }
 function roadRules(p,dt,prev,lot,limit){resetTransient(p);trace(p);speedStep(p,dt,limit);wrongStep(p,dt,prev,lot);dispatchPending(p,lot);}
 function safePose(q){return q&&roadFits(q);}
 function trafficClearPose(q,list){return !list.some(({c:o})=>{const z=relative(q,o,q.a);return abs(z.f)<(o.mesh?.halfL||2.5)+2.55&&abs(z.l)<(o.mesh?.halfW||.98)+1;});}
 function show(msg,sub){
  const b=document.getElementById('impoundBanner');if(!b)return;b.hidden=false;b.dataset.stage='police';b.dataset.r35='yes';
  document.getElementById('impoundBanTitle').textContent=msg;
  document.getElementById('impoundBanSub').textContent=sub;
  document.getElementById('impoundBanFill').style.width='100%';
  const c=trip.flags.r35Case;
  r36Hud.police('r38-'+(c?.stage||'pending')+':'+!!c?.severe+':'+!!c?.spawned+':'+(c?.round||1),c?.stage!=='released'&&c?.stage!=='detained');
 }
 function placePolice(q,v,dt=0){
  Object.assign(impoundScene,q,{v});
  impoundCar.root.visible=true;positionCar(impoundCar,q.x,q.s,q.a);moveCar(impoundCar,v,0,v<.5,0,dt);
 }
 function spawnPatrol(p,g,c,initial=false){
  const list=cars(p);
  for(const distance of [32,28,23,18,13]){
   const m=sat(g.m-g.dir*distance,g.lo,g.hi),q=pose(g,m);
   if(Math.hypot(q.x-p.x,q.s-p.s)>=9&&safePose(q)&&trafficClearPose(q,list)){
    placePolice(q,initial?min(8,Math.abs(p.v)):min(10,Math.abs(p.v)));impoundScene.active=true;impoundScene.phase='r35_tail';
    c.policeM=m;c.policeKey=g.key;c.policeDir=g.dir;c.lane=0;c.spawned=true;return true;
   }
  }
  return false;
 }
 function startCase(p,g,repeated,reason){
  const f=trip.flags,x=updateLevel();x.cases=(x.cases||0)+1;
  const c={stage:'tail',age:0,roundAge:0,round:1,refusal:0,refusalMarked:false,stop:0,review:0,severe:repeated,reason:repeated?'累计严重违规':reason||'持续逆向行驶',lane:0,policeM:g.m-g.dir*24,policeKey:g.key,policeDir:g.dir,siren:0,done:false,spawned:false,trailIndex:0,lost:0};
  f.r35Case=c;
  if(r31Autopilot.enabled)r31Autopilot.takeover('请安全停车');
  f.anchor=null;f.parking=0;f.parkingLock=false;f.parkingWarned=false;f.policeDispatched=false;f.officerWalking=false;
  resetImpoundScene();window._arrestSnapshotUrl='';window._captureArrestSnap=false;
  spawnPatrol(p,g,c,true);
  show('🚨 警车出动','交通检查 · 警戒 '+x.level+'/5');
  flash('🚨 请停车配合检查',2.8);
  if(typeof saveTrip==='function')saveTrip();
 }
 function loseContact(p,c){
  const x=pursuitStats();x.escapes=(x.escapes||0)+1;
  c.stage='search';c.searchAge=0;c.spawned=false;c.lost=0;c.stop=0;c.severe=true;c.reason='未配合检查 · 追逐记录累计';
  trip.flags.trapped=false;resetImpoundScene();
  pursuitEvent('escape',Math.min(5500,2500+(x.escapes-1)*1000),'未配合检查 · 追逐脱离');
  show('⚠ 警戒未解除','已记录脱离 '+x.escapes+' 次 · 警戒 '+x.level+'/5');
 }
 function tryRecontact(p,c,g,dt){
  const x=pursuitStats();c.searchAge=(c.searchAge||0)+dt;
  if(c.searchAge>=8&&g&&!inLot(p)&&!p.entry&&!p.leaving&&spawnPatrol(p,g,c)){
   c.stage='tail';c.round=(c.round||1)+1;c.roundAge=0;c.lost=0;c.stop=0;c.siren=0;x.reacquisitions=(x.reacquisitions||0)+1;
   show('🚨 再次拦截','第 '+c.round+' 轮检查 · 警戒 '+x.level+'/5');flash('🚨 再次交通检查',2.8);
   if(typeof saveTrip==='function')saveTrip();return true;
  }
  show('⚠ 警戒未解除','待再次交通检查 · 警戒 '+x.level+'/5');return true;
 }
 // Local static footpath on the actual roadway. Find a walkable route
 // around both car bodies instead of pushing an officer into a bonnet.
 function officerPath(p){
  const cruiser=impoundScene;
  const clear=(x,s)=>roadPointClear(x,s)&&[p,cruiser].every(b=>{const z=relative(b,{x,s},b.a);return abs(z.f)>2.86||abs(z.l)>1.43;});
  const window=b=>[-1,1].map(side=>({x:b.x+side*1.77*cos(b.a)-.6*sin(b.a),s:b.s+.6*cos(b.a)+side*1.77*sin(b.a)})).filter(q=>clear(q.x,q.s));
  const starts=window(cruiser),ends=window(p),grid=.40;
  const x0=Math.floor((min(p.x,cruiser.x)-4)/grid)*grid,s0=Math.floor((min(p.s,cruiser.s)-4)/grid)*grid;
  const W=Math.ceil((abs(p.x-cruiser.x)+8)/grid)+1,H=Math.ceil((abs(p.s-cruiser.s)+8)/grid)+1;
  const nodes=new Map();
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=x0+i*grid,s=s0+j*grid;if(clear(x,s))nodes.set(j*W+i,{id:j*W+i,x,s});}
  const line=(a,b)=>{const d=Math.hypot(b.x-a.x,b.s-a.s),N=max(1,Math.ceil(d/.18));for(let i=0;i<=N;i++)if(!clear(mix(a.x,b.x,i/N),mix(a.s,b.s,i/N)))return false;return true;};
  let best=null;
  for(const start of starts)for(const end of ends){
   const startNodes=[...nodes.values()].filter(q=>Math.hypot(q.x-start.x,q.s-start.s)<.65&&line(start,q));
   const goals=new Set([...nodes.values()].filter(q=>Math.hypot(q.x-end.x,q.s-end.s)<.65&&line(q,end)).map(q=>q.id));
   const queue=startNodes.map(q=>q.id),prev=new Map(queue.map(id=>[id,null]));let hit=null;
   for(let idx=0;idx<queue.length&&hit===null;idx++){
    const id=queue[idx],q=nodes.get(id);if(goals.has(id)){hit=id;break;}
    const i=id%W,j=(id-i)/W;
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
     if(i+di<0||i+di>=W||j+dj<0||j+dj>=H)continue;
     const n=(j+dj)*W+i+di,r=nodes.get(n);
     if(r&&!prev.has(n)&&line(q,r)){prev.set(n,id);queue.push(n);}
    }
   }
   if(hit===null)continue;
   let path=[end];for(let id=hit;id!==null;id=prev.get(id))path.push(nodes.get(id));path.push(start);path.reverse();
   // Smooth only clear line-of-sight segments.
   const smooth=[path[0]];let at=0;
   while(at<path.length-1){let next=at+1;for(let i=path.length-1;i>next;i--)if(line(path[at],path[i])){next=i;break;}smooth.push(path[next]);at=next;}
   const len=smooth.slice(1).reduce((v,q,i)=>v+Math.hypot(q.x-smooth[i].x,q.s-smooth[i].s),0);
   if(!best||len<best.len)best={path:smooth,len};
  }
  return best?.path||null;
 }
 function animateOfficer(p,c,dt){
  if(!impoundOfficer.root.visible){
   if(trip.time<(c.nextFootTry||0))return false;
   c.footPath=officerPath(p);c.footIndex=1;
   if(!c.footPath){c.nextFootTry=trip.time+1.2;return false;}
   const q=c.footPath[0];
   impoundScene.offX=q.x;impoundScene.offS=q.s;impoundScene.offPhase=0;impoundOfficer.root.visible=true;
  }
  if(c.footIndex>=c.footPath.length){
   c.review+=dt;impoundOfficer.walk(0,0);impoundOfficer.root.rotation.y=Math.atan2(impoundScene.offX-p.x,p.s-impoundScene.offS);
   return true;
  }
  const spot=c.footPath[c.footIndex],dx=spot.x-impoundScene.offX,ds=spot.s-impoundScene.offS,dist=Math.hypot(dx,ds);
  if(dist<.08){c.footIndex++;return false;}
  const k=min(dist,1.85*dt)/dist;impoundScene.offX+=dx*k;impoundScene.offS+=ds*k;
  impoundScene.offPhase+=dt*7;impoundOfficer.walk(impoundScene.offPhase,1);impoundOfficer.root.rotation.y=Math.atan2(-dx,ds);
  impoundOfficer.root.position.set(impoundScene.offX,gradeY(-impoundScene.offX)+garageDepth(-impoundScene.offX,impoundScene.offS)+.03,-impoundScene.offS);
  return false;
 }
 function beginReview(p,c){
  c.stage='review';c.review=0;c.reviewAge=0;impoundScene.phase='r35_review';impoundScene.v=0;
  const x=pursuitStats();if(!c.reviewCounted){c.reviewCounted=true;x.interceptions=(x.interceptions||0)+1;}
  fSafeHold(p);show('🚔 正在检查',c.severe?'请等待检查结果':'请等待交警检查');
 }
 function fSafeHold(p){trip.flags.trapped=true;p.gas=0;keys={};}
 function clearFineBanner(){const b=document.getElementById('violationBanner');if(b){b.hidden=true;b.classList.remove('show');}if(typeof vbTimer!=='undefined'&&vbTimer){clearTimeout(vbTimer);vbTimer=0;}}
 function release(p,c){
  c.done=true;c.stage='released';trip.flags.trapped=false;trip.flags.r35ReleasedAt=trip.time;
  const x=pursuitStats();x.clears=(x.clears||0)+1;
  trip.flags.r35Passing=false;trip.flags.warnWrong=false;trip.flags.wrongLock=true;
  trip.flags.anchor=null;trip.flags.parking=0;trip.flags.parkingLock=false;
  p.gas=0;p.brake=0;keys={};resetImpoundScene();
  // Pause with a clear release cue; no extra fine or automatic restart.
  flash('✓ 检查完毕，请继续',4);
  clearFineBanner();show('✓ 检查完毕','可以继续驾驶');
  trip.log.push({what:'交通执法 · 配合停车核查后放行',t:trip.time});if(typeof saveTrip==='function')saveTrip();
 }
 function severeEnd(p,c){
  c.done=true;c.stage='detained';clearFineBanner();
  finalizeImpoundCase(p,namedPlace(p),'严重交通违规','重复逆向或拒停','行程中止',
   '因'+c.reason+'，本次行程结束，车辆暂停使用。可重新出发，收藏照片保留。',true);
  // Do not hand the new-route officer back to the old hill-only animation.
  impoundScene.phase='r35_detained';const mod=document.getElementById('impoundModal');if(mod)mod.dataset.r35='yes';
 }
 function moveTrail(p,c,dt){
  // Follow actual prior vehicle samples over junctions; never jump to the
  // parallel old hill when the player is on the new return road.
  let best=-1,err=Infinity;
  for(let i=0;i<trail.length;i++){const q=trail[i],e=Math.hypot(q.x-impoundScene.x,q.s-impoundScene.s);if(e<err){best=i;err=e;}}
  if(best<0)return;
  let i=min(trail.length-1,best+3),q=trail[i],dx=q.x-impoundScene.x,ds=q.s-impoundScene.s,d=Math.hypot(dx,ds);
  if(d<.01)return;
  const v=min(10.8,max(2,abs(p.v)+2)),step=min(d,v*dt),a=impoundScene.a+angleDiff(Math.atan2(-dx,ds),impoundScene.a)*min(1,dt*5);
  const z={x:impoundScene.x+dx/d*step,s:impoundScene.s+ds/d*step,a};
  if(safePose(z)&&trafficClearPose(z,cars(p))&&Math.hypot(z.x-p.x,z.s-p.s)>6.5)placePolice(z,v,dt);
 }
 function policeStep(p,dt){
  const f=trip.flags,c=f.r35Case;
  if(!c)return false;
  if(c.done){
   if(c.stage==='released'&&trip.time-(f.r35ReleasedAt??-999)<4){show('✓ 检查完毕','可以继续驾驶');return true;}
   const b=document.getElementById('impoundBanner');if(b?.dataset.r35==='yes'){delete b.dataset.r35;b.hidden=true;}
   return false;
  }
  resetTransient(p);c.age+=dt;c.round=c.round||1;c.roundAge=(c.roundAge||0)+dt;
  if(c.stage==='search')return tryRecontact(p,c,frame(p),dt);
  // A restored in-progress case has no persisted mesh. Release any stale
  // physical lock, then recreate the patrol only at a safe roadway pose.
  if(!impoundScene.active&&c.spawned){c.spawned=false;c.stage='tail';c.stop=0;c.review=0;c.reviewAge=0;f.trapped=false;}
  const g=frame(p),speed=abs(p.v),stopped=speed<.12;
  if(!c.spawned||!impoundScene.active){
   if(g)spawnPatrol(p,g,c);
   if(!c.spawned||!impoundScene.active){show('🚨 请安全停车','请在安全路段停稳');return true;}
  }
  if(c.stage==='intercept'){
   fSafeHold(p);impoundScene.v=0;show('🚨 请停稳','请等待交警');
   if(stopped)beginReview(p,c);return true;
  }
  if(c.stage==='review'){
   c.reviewAge+=dt;fSafeHold(p);const near=animateOfficer(p,c,dt);
   if(!c.snap&&near&&c.review>.25){c.snap=true;window._captureArrestSnap=true;}
   if((near&&c.review>1.8)||c.reviewAge>22){
    if(c.severe)severeEnd(p,c);else release(p,c);
   }return true;
  }
  c.siren-=dt;if(c.siren<=0){c.siren=2.6;if(typeof playPoliceSiren==='function'&&!recording)playPoliceSiren(1,.8);}
  if(speed>2.0)c.refusal+=dt;else if(stopped)c.stop+=dt;
  if(!stopped)c.stop=0;
  if(c.refusal>=10&&!c.refusalMarked){
   c.refusalMarked=true;c.severe=true;c.reason='持续未配合检查';
   const x=pursuitStats();x.refusals=(x.refusals||0)+1;pursuitEvent('refusal',1500,'未配合停车检查');
   flash('🚨 请立即停车',2.8);
  }
  if(c.severe&&c.stage==='tail'&&c.roundAge>=(c.round>1?4:18)&&g?.passable)c.stage='pass';
  // On the same actual route use longitudinal coordinate + physical lane
  // blend. At route transitions follow the real breadcrumb geometry.
  if(g&&g.key===c.policeKey&&g.dir===c.policeDir){
   let gap=(g.m-c.policeM)*g.dir;
   // R37: the player can now reach ~76 km/h. On a clear, sufficiently
   // straight and passable carriageway, the cruiser may use a bounded
   // higher pursuit speed. Below the original engine range (45 km/h),
   // the R35 targets and all pursuit decisions are exactly unchanged.
   const bend=speed>12.5&&g.passable?abs(angleDiff(pose(g,c.policeM+15).a,pose(g,c.policeM-15).a)):0;
   const boost=g.passable?11.5*ease(sat((speed-12.5)/6.5))*(1-ease(sat((bend-.08)/.12))):0;
   // A faster vehicle needs real stopping room before a front intercept.
   // The original low-speed spacing is retained exactly.
   const stopGap=speed>12.5?speed*speed/16+speed*.33+6:9;
   const blockGap=speed>12.5?max(19,stopGap+2):19;
   let desired=stopped?max(0,min(7,(gap-7)*1.5)):min(13.7+boost,max(0,speed+(gap-12)*.72));
   // First game pursuit wave leaves room for a genuine separation. Later
   // waves increase challenge; loss is based on measured scene distance.
   if(c.stage==='tail'&&c.round===1&&c.roundAge<14&&speed>12.5)desired=min(desired,10.8);
   const list=cars(p);
   if(c.stage==='pass'&&(!g.passable||!opposingClear(p,list,g.a,35))){c.stage='tail';}
   if(c.stage==='pass'){
    const side=g.wrong?0:1;c.lane=toward(c.lane,side,dt*.65);desired=abs(c.lane-side)<.28?15.3+boost:min(12.5+boost,speed+2);
    if(gap<-(speed>12.5?blockGap:17))c.stage='block';
   }
   if(c.stage==='block'){
    c.lane=toward(c.lane,g.wrong?1:0,dt*.72);
    desired=max(0,min(12+boost,(gap+blockGap)*1.1+speed));
   }
   if(c.stage==='tail')c.lane=toward(c.lane,0,dt*.7);
   if(c.stage==='checkpoint'){desired=0;c.lane=toward(c.lane,g.wrong?1:0,dt*.4);}
   // A player who already stopped should not be left stranded for a front
   // blocking manoeuvre. Bring the cruiser slowly into actual review range.
   // Never warp it or apply a remote capture.
   if(stopped&&c.stop>.65){
    if(gap>0){c.stage='tail';c.lane=toward(c.lane,0,dt*.4);desired=max(0,min(5,(gap-7)*.7));}
    else{c.stage='checkpoint';desired=max(-3,min(0,(gap+7)*.55));}
   }
   // Extra high-speed clearance: preserve safe braking distance around
   // slower traffic instead of forcing a pass through an occupied lane.
   if(boost>0||impoundScene.v>15.3)for(const {c:o} of list){
    const z=relative(impoundScene,o,impoundScene.a);
    if(z.f>0&&z.f<90&&abs(z.l)<2.4){
     const ov=sameDirection(impoundScene,o,impoundScene.a)?max(0,o.v||0):0;
     desired=min(desired,sqrt(ov*ov+8.4*max(0,z.f-7)));
    }
   }
   let v=toward(impoundScene.v,desired,dt*5),m=sat(c.policeM+g.dir*v*dt,g.lo,g.hi),q=pose(g,m,c.lane);
   // The moving cruiser cannot overlap real traffic or the player.
   const pp=relative(q,p,q.a),clearPlayer=abs(pp.f)>5.8||abs(pp.l)>2.05;
   const clearTraffic=trafficClearPose(q,list);
   let swept=true;
   const displacement=Math.hypot(q.x-impoundScene.x,q.s-impoundScene.s);
   if(v>15.3&&displacement>.65){
    const n=Math.ceil(displacement/.65);
    for(let i=1;i<n&&swept;i++){
     const u=i/n,mid={x:mix(impoundScene.x,q.x,u),s:mix(impoundScene.s,q.s,u),a:impoundScene.a+angleDiff(q.a,impoundScene.a)*u},z=relative(mid,p,mid.a);
     swept=safePose(mid)&&trafficClearPose(mid,list)&&(abs(z.f)>5.8||abs(z.l)>2.05);
    }
   }
   if(swept&&safePose(q)&&clearPlayer&&clearTraffic){c.policeM=m;placePolice(q,v,dt);}else impoundScene.v=0;
   if(c.stage==='block'){
    const z=relative(p,impoundScene,g.a);
    if(z.f>stopGap&&z.f<(speed>12.5?max(26,blockGap+8):26)&&abs(z.l)<1.65){c.stage='checkpoint';show('🚨 前方警车拦截','请安全减速停车');}
   }
   if(c.stage==='checkpoint'){
    const z=relative(p,impoundScene,g.a);
    // Only a nearby actual stopped car can be held for review. The game
    // never captures a vehicle at speed from a distant front position.
    if(z.f>0&&z.f<12&&abs(z.l)<2.1&&speed<.8){c.stage='intercept';fSafeHold(p);}
    else if(z.f<-7){c.stage='tail';c.roundAge=0;}
   }
  }else{
   if(c.stage==='checkpoint'||c.stage==='block'||c.stage==='pass')c.stage='tail';
   moveTrail(p,c,dt);
   const h=frame(impoundScene);
   if(g&&h&&g.key===h.key&&g.dir===h.dir){c.policeKey=h.key;c.policeDir=h.dir;c.policeM=h.m;c.lane=0;}
  }
  const dist=Math.hypot(p.x-impoundScene.x,p.s-impoundScene.s),x=pursuitStats();
  if(c.stage==='intercept'){fSafeHold(p);show('🚨 请停稳','请等待交警');if(stopped)beginReview(p,c);}
  else if(c.stop>=1.3&&dist<9.5)beginReview(p,c);
  else{
   c.lost=dist>55&&speed>3.0?(c.lost||0)+dt:0;
   if(c.lost>=2.5){loseContact(p,c);return true;}
   const title=c.stage==='checkpoint'?'🚨 前方警车拦截':c.stage==='pass'||c.stage==='block'?'🚨 警车正在拦截':c.round>1?'🚨 再次交通检查':'🚨 警车追踪';
   show(title,'警戒 '+x.level+'/5 · 第 '+c.round+' 轮 · 请停车配合');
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
 function warning(p){const k=abs(p.v)*3.6,l=speedLimit(p),f=trip.flags;if(f.r35Passing)return '超车后请靠左';if(f.warnWrong)return '⚠ 请靠左';if(k>l+.15)return k+1e-6>=l*1.2?'⚠ 超速，请减速':'⚠ 请减速 · 限 '+l+' km/h';return '';}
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
  if(t.flags?.impounded){mergeAlbum({photos:t.photos,checkins:t.r17Checkins,visited:t.visited});
   if(typeof storage==='function')storage('r35/history',structuredClone(history)).catch(()=>{});
  }
  return structuredClone(history);
 }
 function hydrateAlbum(){
  if(typeof storage==='function')storage('r35/history').then(a=>mergeAlbum(a)).catch(()=>{});
 }
 return {roadRules,policeStep,lawfulWait,warning,frame,pose,album,archiveRestart,hydrateAlbum,registerOffense,pursuitStats,updateLevel,settleOutstanding};
})();
