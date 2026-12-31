'use strict';
// R28 ordinary touring limits, separate from physical corner/traffic speeds.
// The open-road reserve is not another active racing mode.
const r28Speed=(()=>{
 let signMats=new Map(),stoneMats=new Map();const signAudit=[];
 function signMaterial(k){if(!signMats.has(k))signMats.set(k,ink(canvas(256,256,(a,w,h)=>{
  a.clearRect(0,0,w,h);a.fillStyle='#f4f0df';a.beginPath();a.arc(128,128,122,0,PI*2);a.fill();
  a.strokeStyle='#bd352d';a.lineWidth=25;a.beginPath();a.arc(128,128,108,0,PI*2);a.stroke();
  a.fillStyle='#223c62';a.textAlign='center';a.textBaseline='middle';a.font='bold 107px sans-serif';a.fillText(String(k),128,133);
 }),true,{transparent:true,depthWrite:false}));return signMats.get(k);}
 function sign(g,x,s,a,k,y=gradeY(-x)-.025){
  const pole=group(g,x,y,-s,a);
  r45SolidPost(pole,0,.01,0,.055,"sign");
  rod(pole,0x9d9d92,[0,-.24,0],[0,2.75,0],.055);
  disk(pole,0x92978d,0,2.52,0,.49,.065,28);
  plane(pole,signMaterial(k),0,2.52,.085,1.0,1.0);
  signAudit.push({x,s,y,a,k,warning:false,w:1});
  return pole;
 }
 function stone(type){if(!stoneMats.has(type)){
  const warm=type==='ninen',c=canvas(512,256,(a,w,h)=>{
   // Smaller graded stone blocks, weathered variation and softer joints.
   // R87 shared 512×256 materials; retain the validated mobile budget.
   const cols=warm?24:25,rows=warm?9:13,cw=w/cols,rh=h/rows;
   a.fillStyle=warm?'#6e6254':'#39444c';a.fillRect(0,0,w,h);
   for(let r=0;r<rows;r++)for(let c=-1;c<=cols;c++){
    const x=c*cw+(warm?r%2:0)*cw*.5,y=r*rh,v=(((r+2)*97+(c+3)*61)%23),pad=.7;
    const color=warm?[155+v,140+v,118+v]:[89+v,106+v,118+v];
    const g=a.createLinearGradient(x,y,x+cw,y+rh);
    g.addColorStop(0,`rgb(${color.map(k=>k+9)})`);g.addColorStop(.53,`rgb(${color})`);g.addColorStop(1,`rgb(${color.map(k=>k-8)})`);
    a.fillStyle=g;a.fillRect(x+pad,y+pad,cw-pad*2,rh-pad*2);
    a.fillStyle='rgba(255,249,230,.11)';a.fillRect(x+pad,y+pad,cw-2*pad,.8);
    a.fillStyle='rgba(29,27,23,.11)';
    for(let j=0;j<8;j++){const dx=((j*17+(c+3)*7+r*19)%Math.max(1,Math.floor(cw-3))),dy=((j*11+r*7+(c+3)*3)%Math.max(1,Math.floor(rh-3)));a.fillRect(x+1+dx,y+1+dy,1,1);}
   }
   if(!warm){a.fillStyle='#53606a';a.fillRect(0,0,w,4);a.fillRect(0,h-4,w,4);}
  });const map=texture(c);stoneMats.set(type,material(0xffffff,{map,roughness:warm?.94:.83,metalness:0,bumpMap:map,bumpScale:.014}));
 }return stoneMats.get(type);}
 // R32: posted limits are advisory in manual mode. Only a requested
 // driver aid may command a pedal; never overwrite integrated velocity.
 const hanamikoji={lo:230,hi:280};
 const margin=.075,comfort=1.05,buffer=5,noticeM=50;
 function approachCurve(k,dist){
  const v=max(0,k/3.6-margin);
  return sqrt(v*v+2*comfort*max(0,dist-buffer));
 }
 function assistedMode(p){return !!(assisted||r31Autopilot.enabled||p.home||p.entry||p.parkAssist);}
 // The forward projection follows the actual loop lane through its
 // directed path distance. Parking approaches retain the low-speed
 // guidance separately; do not invent a different legal limit.
 let cached=null;
 function cap(p){
  // Full autopilot and the pedal stage consult the same target in the
  // same physics step; reuse it exactly, not a coarse distance cache.
  if(cached&&cached.p===p&&cached.time===p.time&&cached.x===p.x&&cached.s===p.s&&cached.a===p.a&&cached.v===p.v)return cached.target;
  let target=max(0,speedLimit(p)/3.6-margin),look=loopR26.approachLimit(p);
  if(look!=null)target=min(target,look);
  const d=-p.x,forward=sin(p.a);
  if(d>165&&d<350&&abs(p.s-centerS(d))<roadSpan(d)+.3&&!loopR26.branch(p)){
   const gap=forward>.5?hanamikoji.lo-d:forward<-.5?d-hanamikoji.hi:-1;
   if(gap>=0)target=min(target,approachCurve(20,gap));
  }
  // The hill lane bends away from a straight heading projection. When
  // full automation is following the marked route without an entry
  // request, a ray over a neighbouring forecourt is not a parking approach.
  if(target>10/3.6&&!(r31Autopilot.enabled&&!p.entry&&!p.home&&!p.parkAssist&&!inLot(p))){
   const a=p.a,v=abs(p.v);
   // Limit projections to parking actions/geographical vicinity to
   // avoid scanning the entire map every simulation tick.
   if(p.entry||p.home&&p.s<60||-p.x>LOT-28||p.s<40&&p.x>-15||places.some(b=>abs(p.x-b.x)<45&&abs(p.s-b.s)<45)){
    for(const distance of [1,4,8,14,22,34]){
     if(distance>max(8,v*v/(2*comfort)+buffer))break;
     const ahead={...p,x:p.x-distance*sin(a),s:p.s+distance*cos(a)};
     if(inLot(ahead)){target=min(target,approachCurve(10,distance));break;}
    }
   }
  }
  cached={p,time:p.time,x:p.x,s:p.s,a:p.a,v:p.v,target};
  return target;
 }
 function govern(p,c){
  if(p.gear!==1||!assistedMode(p)||trip.mode==='demo')return c;
  const target=cap(p),v=max(0,p.v),drag=.27+.003*v*v,force=touringDriveForce(p,v);
  // A bounded acceleration/comfort braking request expressed as the
  // existing throttle and brake inputs; obey harder collision/yield
  // requests from route control. The pedal actuator provides easing.
  const a=sat((target-v)*3.0,-2.8,3.0);
  const net=a+drag;
  const gas=force>1e-6?sat(net/force):0;
  c.gas=min(c.gas,gas);
  if(net<0){
   c.gas=0;
   const demand=(sqrt(2.37**2+4*5.66*(-net))-2.37)/(2*5.66);
   c.brake=max(c.brake,sat(demand));
  }
  return c;
 }
 let warningMat=null;
 function warning(g,x,s,a,k=20,y=gradeY(-x)-.025){
  const pole=sign(g,x,s,a,k,y);Object.assign(signAudit.at(-1),{warning:true,w:1.44});
  if(!warningMat)warningMat=ink(canvas(256,96,(ctx,w,h)=>{
   ctx.fillStyle='#fff8e7';ctx.fillRect(0,0,w,h);
   ctx.lineWidth=9;ctx.strokeStyle='#685d46';ctx.strokeRect(4,4,w-8,h-8);
   ctx.fillStyle='#343c42';ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('この先50m',w/2,h/2, w-14);
  }),true);
  box(pole,0x878d8b,0,1.78,0,1.44,.55,.055);
  plane(pole,warningMat,0,1.78,.085,1.39,.52);
  return pole;
 }
 let mainSigns=null;
 function update(p){
  if(!startupR20.allowed)return;
  if(!mainSigns){mainSigns=[];
   for(const [x,s,a] of [[-5.75,30,0],[5.8,182,PI],[-20,224,PI/2],[-116,240,-PI/2]]){
    const g=group();sign(g,x,s,a,40,x<-129?gradeY(-x):0);mainSigns.push({g,x,s});
   }
   for(let d of [180,385,503,617,747,854])for(let dir of [1,-1]){
    let a=bearing(d)+(dir<0?PI:0),side=dir>0?-1:1,s=centerS(d)+side*(roadSpan(d)+.76*Math.hypot(1,slope(d)));
    const g=group();sign(g,-d,s,a,40);mainSigns.push({g,x:-d,s});
   }
   for(const [d,dir,k] of [[230,1,20],[280,1,40],[280,-1,20],[230,-1,40]]){
    const a=bearing(d)+(dir<0?PI:0),s=centerS(d)+(dir>0?-1:1)*(roadSpan(d)+.76*Math.hypot(1,slope(d)));
    const g=group();sign(g,-d,s,a,k);mainSigns.push({g,x:-d,s});
   }
  }
  for(const q of mainSigns)q.g.visible=Math.hypot(p.x-q.x,p.s-q.s)<105&&!loopR26.branch(p);
 }
 return {hanamikoji,signPositions:()=>signAudit,sign,warning,noticeM,approachCurve,assistedMode,stone,cap,govern,update};
})();
