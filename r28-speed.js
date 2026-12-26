'use strict';
// R28 ordinary touring limits, separate from physical corner/traffic speeds.
// The open-road reserve is not another active racing mode.
const r28Speed=(()=>{
 let signMats=new Map(),stoneMats=new Map();
 function signMaterial(k){if(!signMats.has(k))signMats.set(k,ink(canvas(256,256,(a,w,h)=>{
  a.clearRect(0,0,w,h);a.fillStyle='#f4f0df';a.beginPath();a.arc(128,128,122,0,PI*2);a.fill();
  a.strokeStyle='#bd352d';a.lineWidth=25;a.beginPath();a.arc(128,128,108,0,PI*2);a.stroke();
  a.fillStyle='#223c62';a.textAlign='center';a.textBaseline='middle';a.font='bold 107px sans-serif';a.fillText(String(k),128,133);
 }),true,{transparent:true,depthWrite:false}));return signMats.get(k);}
 function sign(g,x,s,a,k,y=gradeY(-x)){
  const pole=group(g,x,y,-s,a);
  rod(pole,0x9d9d92,[0,.01,0],[0,2.75,0],.055);
  disk(pole,0x92978d,0,2.52,0,.49,.065,28);
  plane(pole,signMaterial(k),0,2.52,.047,1.0,1.0);
  return pole;
 }
 function stone(type){if(!stoneMats.has(type)){
  const warm=type==='ninen',c=canvas(512,256,(a,w,h)=>{
   const cols=warm?14:21,rows=warm?8:5,cw=w/cols,rh=h/rows;
   a.fillStyle=warm?'#59524a':'#373e3c';a.fillRect(0,0,w,h);
   for(let r=0;r<rows;r++)for(let c=-1;c<=cols;c++){
    let x=c*cw+(r%2)*cw*.5,y=r*rh,v=(((r+2)*97+(c+3)*61)%29);
    a.fillStyle=warm?`rgb(${152+v},${140+v},${122+v})`:`rgb(${83+v},${89+v},${87+v})`;
    a.fillRect(x+1,y+1,cw-2,rh-2);a.fillStyle='rgba(255,252,240,.23)';a.fillRect(x+2,y+2,cw-4,1.3);
    a.fillStyle='rgba(22,25,23,.16)';for(let j=0;j<8;j++)a.fillRect(x+3+((j*17+c*7+r*19)%Math.max(5,cw-5)+cw)%cw,y+3+(j*11)%Math.max(4,rh-5),1.5,1);
   }
   if(!warm){a.fillStyle='#69574a';a.fillRect(0,0,w,4);a.fillRect(0,h-4,w,4);}
  });stoneMats.set(type,ink(c));
 }return stoneMats.get(type);}
 // Every driving mode observes the posted current limit. The look-ahead
 // governor brakes in advance of a 20 zone instead of a sudden speed cut.
 function cap(p){
  let cap=speedLimit(p)/3.6,look=loopR26.approachLimit(p);if(look!=null)cap=min(cap,look);
  // Keep the existing 10 km/h car parks legal at their entrance, without
  // lowering the posted 40 km/h main road. Anticipate the actual footprint.
  if(cap>10/3.6){
   const a=p.a,v=abs(p.v),lookM=max(.55,v*.12+.35);
   const ahead={...p,x:p.x-lookM*sin(a),s:p.s+lookM*cos(a)};
   if(inLot(ahead))cap=min(cap,10/3.6);
  }
  return cap;
 }
 let mainSigns=null;
 function update(p){
  if(!startupR20.allowed)return;
  if(!mainSigns){mainSigns=[];
   for(const [x,s,a] of [[-5.75,30,0],[5.8,182,PI],[-20,224,PI/2],[-116,240,-PI/2]]){
    const g=group();sign(g,x,s,a,40,x<-129?gradeY(-x):0);mainSigns.push({g,x,s});
   }
   for(let d of [180,275,385,503,617,747,854])for(let dir of [1,-1]){
    let a=bearing(d)+(dir<0?PI:0),side=dir>0?-1:1,s=centerS(d)+side*(roadSpan(d)+1.4);
    const g=group();sign(g,-d,s,a,40);mainSigns.push({g,x:-d,s});
   }
  }
  for(const q of mainSigns)q.g.visible=Math.hypot(p.x-q.x,p.s-q.s)<105&&!loopR26.branch(p);
 }
 return {sign,stone,cap,update};
})();
