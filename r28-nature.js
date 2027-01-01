'use strict';
// R28: non-commercial connective scenery. All scenery geometry starts >=8m
// beyond both road edges; no road/collision/traffic changes. Reuse shared
// seasonal leaves and environment maps, with one lazy mesh batch per zone.
const r28Nature=(()=>{
 const oldNodes=new Map(),stats={returnZones:0,oldZones:0,paddies:0,groves:0,streams:0,activeOld:0,errors:0};
 let mats=null,lastSeason='',lastAtmos='';
 const hash=(a,b=0)=>{const n=Math.sin(a*17.531+b*63.207)*43758.5453;return n-Math.floor(n);};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const clip=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const smooth=v=>{v=clip(v);return v*v*(3-2*v);};
 function init(){
  if(mats)return;
  // Shallow paddy and irrigation water: low-frequency colour reflections
  // plus fine, directionally stretched ripples. The existing environment
  // capture is reused for sky/season/time response.
  const waterMap=texture(canvas(256,256,(a,w,h)=>{
   const im=a.createImageData(w,h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const t=(y*w+x)*4,r=Math.sin(y*.29+.85*Math.sin(x*.041))*.48+Math.sin(y*.79+x*.04)*.22+(hash(x,y)-.5)*.37;
    im.data[t]=Math.round(144+r*28);im.data[t+1]=Math.round(173+r*28);im.data[t+2]=Math.round(174+r*29);im.data[t+3]=255;
   }a.putImageData(im,0,0);
  }),2,2);
  const natural=(c,params={})=>material(c,{roughness:.94,metalness:0,side:T.DoubleSide,...params});
  mats={
   meadow:r95Scenery.worldMat("grass",0xffffff,12),levee:r95Scenery.worldMat("soil",0xffffff,4),soil:r95Scenery.worldMat("soil",0xffffff,7),gravel:natural(0xa69b85),
   ridge1:r95Scenery.worldMat("forest",0xffffff,19),ridge2:r95Scenery.worldMat("forest",0xffffff,25),ridge3:r95Scenery.worldMat("forest",0xffffff,32),
   rice:natural(0x8eb845,{vertexColors:true}),
   reeds:natural(0xa9b57a,{vertexColors:true}),
   // Small rice paddies use baked soft ripples instead of a full
   // PBR/specular/env-map shader on every distant parcel. The river
   // retains its own moving reflection shader.
   paddy:context?new T.MeshLambertMaterial({color:0xb8c5bd,map:waterMap,side:T.DoubleSide}):natural(0xb8c5bd,{map:waterMap}),
   stream:registerEnvMat(natural(0xa2c4c8,{map:waterMap,roughness:.17,metalness:.30,envMap:context?environment:null,envMapIntensity:context?.90:0}))
  };
 }
 function sync(){
  init();
  const s=typeof seasonR21!=='undefined'?seasonR21.id:'spring',a=typeof currentAtmos!=='undefined'?currentAtmos:'day';
  if(s===lastSeason&&a===lastAtmos)return;lastSeason=s;lastAtmos=a;
  const palettes={
   spring:[0xa3b88a,0x7e9957,0x8a755e,0x759c42,0x99b3b0,0x85aeb2,0x9cb46c,0x628367,0x4f715a,0x74917e],
   summer:[0x86a267,0x65894c,0x796b4a,0x70aa39,0x96b5a9,0x78a4a5,0x91ac63,0x4d7558,0x446452,0x6e8b75],
   autumn:[0xb7ac82,0xa69253,0x9d8865,0xd6ad4a,0xb7b7a5,0x8aabad,0xc1b477,0x8b8b62,0x69785b,0x8d9481],
   winter:[0xb7c0b4,0xb3b3a3,0xa09784,0xb1a487,0xbfcdd0,0xa8c2cb,0xb6b6a0,0x9dafa7,0x7c9491,0xa1b6b8],
   rain:[0x809b6c,0x708f52,0x746b55,0x81ad46,0x92a8a8,0x82a6ad,0x9db071,0x607c65,0x536e61,0x81958f]
  },p=palettes[s]||palettes.spring;
  ['meadow','levee','soil','rice','paddy','stream','reeds','ridge1','ridge2','ridge3'].forEach((k,i)=>{mats[k].color.setHex(p[i]);if(mats[k].userData.r95WorldUV)mats[k].color.lerp(new T.Color(0xffffff),.57);});
 }
 // w denotes distance from the physical edge, not the left-lane path.
 // Positive offsets are right of the return path; negative offsets left.
 function loc(mode,m,w){
  if(mode==='loop'){
   const p=loopR26.point(m),lat=w<0?-2.45+w:6.55+w;
   const x=p.x+lat*Math.cos(p.a),s=p.s+lat*Math.sin(p.a);
   return {x,s,y:gradeY(-x)};
  }
  const x=-m,s=centerS(m)+Math.sign(w)*(roadSpan(m)+Math.abs(w));
  return {x,s,y:gradeY(m)};
 }
 function permitted(mode,m){
  if(mode==='old')return typeof r28OpenHill==='function'&&r28OpenHill(m);
  const p=loopR26.point(m);
  if(typeof r31Stops!=='undefined'&&r31Stops.clearRange(m))return false;
  // Gion/A, junction B, and the two real commercial bays retain previous
  // architecture, kerbs and open junction sight lines.
  if(p.x>-48||p.x<-665||m<35||m>loopR26.length-69)return false;
  return !loopR26.ids.some(id=>Math.abs(p.x+loopR26.sites[id])<54);
 }
 function safe(mode,m,w){
  if(Math.abs(w)<8.45||!permitted(mode,m))return false;
  const p=loc(mode,m,w),d=-p.x;
  if(mode==='loop'){
   // Don't intrude on the earlier outbound road or its real parking
   // lots. Preserve a wider reserve on its landscape-facing shoulder.
   if(d>=130&&d<920&&Math.abs(p.s-centerS(d))<roadSpan(d)+9.1)return false;
   for(const b of lineLots||[])if(Math.abs(p.x-b.x)<26&&Math.abs(p.s-b.s)<22)return false;
  }else{
   const q=loopR26.project(p.x,p.s);
   if(q&&q.off<15.1)return false;
   // No secondary scenery inside any of the existing landmark grounds.
   for(const b of lineLots||[])if(Math.abs(p.x-b.x)<25&&Math.abs(p.s-b.s)<27)return false;
  }
  return true;
 }
 function rectangleSafe(mode,m0,m1,w0,w1){
  for(const m of [m0,(m0+m1)/2,m1])for(const w of [w0,(w0+w1)/2,w1])
   if(!safe(mode,m,w))return false;
  return true;
 }
 function patch(g,mode,m0,m1,w0,w1,mat,yFn,mu=5,wv=2){
  return grid(g,mat,mu,wv,(u,v)=>{const m=lerp(m0,m1,u),w=lerp(w0,w1,v),p=loc(mode,m,w);return [p.x,yFn(p,m,w,u,v),-p.s];});
 }
 const cropBuffer=()=>({p:[],uv:[],c:[]});
 function triangle(buf,A,B,C,tone){
  buf.p.push(...A,...B,...C);buf.uv.push(0,0,1,0,.45,1);
  const c=[tone*.94,tone,tone*.89];for(let i=0;i<3;i++)buf.c.push(...c);
 }
 function tuft(buf,p,height,seed,width=.055,blades=5){
  for(let i=0;i<blades;i++){
   const a=i*2.399+hash(seed,i)*.34,dx=Math.cos(a),dz=Math.sin(a),h=height*(.78+.42*hash(seed,i+5));
   const w=width*(.7+.55*hash(seed,i+9)),fat=h*(.18+.16*hash(seed,i+13));
   const A=[p.x-dz*w,p.y,-p.s-dx*w],B=[p.x+dz*w,p.y,-p.s+dx*w],C=[p.x+dx*fat,p.y+h,-p.s+dz*fat];
   triangle(buf,A,B,C,.67+.33*hash(seed,i+21));
  }
 }
 function flush(g,b,m){if(!b.p.length)return;const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));geo.computeVertexNormals();mesh(g,geo,m);
 }
 function paddy(g,mode,m0,m1,w0,w1,buf,far=false){
  if(m1-m0<8||!rectangleSafe(mode,m0,m1,w0,w1))return false;
  const wa=Math.min(w0,w1),wb=Math.max(w0,w1),edge=.70;
  let h=-Infinity;
  for(const m of [m0,(m0+m1)/2,m1])for(const w of [wa,wb])h=Math.max(h,loc(mode,m,w).y);
  // Level each rice parcel independently so the water is genuinely flat
  // and steps naturally with the graded road. Low earth steps back-fill
  // the land to the retaining levees even on gently sloping sections.
  const level=h+.025,top=level+.18;
  const wall=(mA,mB,wA,wB,outer)=>patch(g,mode,mA,mB,wA,wB,mats.soil,(p,m,w,u,v)=>lerp(p.y-.05,top,outer(u,v)),4,2);
  wall(m0,m0+edge,wa,wb,(u)=>u);wall(m1-edge,m1,wa,wb,(u)=>1-u);
  wall(m0+edge,m1-edge,wa,wa+edge,(u,v)=>v);wall(m0+edge,m1-edge,wb-edge,wb,(u,v)=>1-v);
  // Four separate earthen rim strips leave a recessed, genuinely
  // horizontal flooded bed. The supporting ground is below the water.
  for(const [a,b,c,d] of [
   [m0+edge*.60,m0+edge*1.12,wa+edge*.60,wb-edge*.60],
   [m1-edge*1.12,m1-edge*.60,wa+edge*.60,wb-edge*.60],
   [m0+edge*1.12,m1-edge*1.12,wa+edge*.60,wa+edge*1.12],
   [m0+edge*1.12,m1-edge*1.12,wb-edge*1.12,wb-edge*.60]
  ])patch(g,mode,a,b,c,d,mats.levee,()=>top+.008,1,1);
  const wy=level+.006;
  patch(g,mode,m0+edge*1.10,m1-edge*1.10,wa+edge*1.10,wb-edge*1.10,mats.paddy,()=>wy,5,2);
  const step=far?1.60:.91;
  for(let m=m0+1.2;m<m1-1.05;m+=step)for(let w=wa+1.25;w<wb-1.10;w+=step){
   const id=Math.floor(m*10+w*111),rr=hash(id,14);
   if(rr<.025)continue;
   const p=loc(mode,m+(hash(id,7)-.5)*.15,w+(hash(id,9)-.5)*.16);
   p.y=wy+.014;
   tuft(buf,p,(far?.29:.39)+rr*.13,id,far?.065:.050,far?2:3);
  }
  stats.paddies++;return true;
 }
 function stream(g,mode,m0,m1,side,buf){
  // A narrow meandering farm stream with reeds and gently sloping banks.
  // Water and banks share the same continuous curve across zone seams.
  const ctr=m=>side*(42.5+2.2*Math.sin(m*.037)+Math.sin(m*.093));
  const ok=[m0,(m0+m1)/2,m1].every(m=>safe(mode,m,ctr(m)-4.1)&&safe(mode,m,ctr(m)+4.1));
  if(!ok)return;
  const width=m=>2.05+.45*Math.sin(m*.055);
  function bank(s){
   return grid(g,mats.gravel,Math.ceil((m1-m0)/2),1,(u,v)=>{
    const m=lerp(m0,m1,u),w=ctr(m)+s*(width(m)+v*1.5),p=loc(mode,m,w);
    return [p.x,p.y+lerp(-.055,.20,v),-p.s];
   });
  }
  bank(-1);bank(1);
  grid(g,mats.stream,Math.ceil((m1-m0)/2),2,(u,v)=>{
   const m=lerp(m0,m1,u),w=ctr(m)+lerp(-width(m),width(m),v),p=loc(mode,m,w);
   return [p.x,p.y+.012,-p.s];
  });
  for(let m=m0+.8;m<m1;m+=1.85)for(const s of [-1,1]){
   if(hash(m,s)<.27)continue;const p=loc(mode,m,ctr(m)+s*(width(m)+.51));p.y+=.17;
   tuft(buf,p,.56+hash(m,s+5)*.34,m+s*.13,.07,4);
  }
  stats.streams++;
 }
 function treeAt(g,p,h,id){
  r45SolidPost(g,p.x,p.y,-p.s,h*.037,"tree");
  const shiftX=(hash(id,1)-.5)*.52,shiftZ=(hash(id,3)-.5)*.48,Z=-p.s;
  rod(g,barkMat,[p.x,p.y,Z],[p.x+shiftX*.5,p.y+h*.46,Z+shiftZ*.5],h*.037,h*.021,7);
  rod(g,barkMat,[p.x+shiftX*.5,p.y+h*.43,Z+shiftZ*.5],[p.x+shiftX,p.y+h*.78,Z+shiftZ],h*.021,h*.010,6);
  const kind=hash(id,8),leaf = kind>.83?leaves[5]:kind>.64?leaves[3]:kind>.48?leaves[4]:leaves[Math.floor(hash(id,4)*3)];
  for(let i=0;i<6;i++){
   const k=i/6,t=i*2.399+hash(id,i+4),r=h*(.31-.19*k),
      x=p.x+shiftX+Math.cos(t)*r,z=Z+shiftZ+Math.sin(t)*r,y=p.y+h*(.51+.35*k);
   if(i<3)rod(g,barkMat,[p.x+shiftX*.45,p.y+h*.47,Z+shiftZ*.45],[x,y,z],h*.012,h*.005,5);
   const b=mesh(g,leafBoughGeo,leaf,x,y,z),scale=h*(.43-.11*k);
   b.scale.set(scale,scale*.80,scale);b.rotation.set(.12,t,.08);
  }
  stats.groves++;
 }
 function relief(m,w){
  const d=Math.abs(w),u=smooth((d-50)/33);
  return u*Math.max(2,8.0+2.6*Math.sin(m*.027)+1.9*Math.sin(m*.062+1.3)+.8*Math.sin(m*.141)) + smooth((d-81)/20)*(9+4.1*Math.sin(m*.019+1.4));
 }
 function slopes(g,mode,m0,m1,side){
  // Soft terraced mountain silhouettes are intentionally distant. Their
  // varying ridgelines use continuous world-route coordinates, without
  // a flat billboard wall beside the traffic.
  const bands=[[47,61,mats.ridge1],[61,80,mats.ridge2],[80,110,mats.ridge3]];
  for(const [a,b,mat] of bands){
   const wa=side*a,wb=side*b;
   if(!rectangleSafe(mode,m0,m1,wa,wb))continue;
   patch(g,mode,m0,m1,wa,wb,mat,(p,m,w)=>p.y-.07+relief(m,w),7,3);
  }
  const offset=side*52;
  for(let m=m0+3;m<m1-2;m+=6.9){
   // Clusters with clear gaps preserve long road-side views.
   if(hash(Math.floor(m/8),side)<.31)continue;
   const w=offset+side*(hash(m,side)*11),id=m*2+side;
   if(!safe(mode,m,w))continue;
   const p=loc(mode,m,w);p.y+=relief(m,w);
   treeAt(g,p,4.8+hash(id,2)*3.6,id);
   if(hash(id,6)>.57&&safe(mode,m+1.9,w+side*2.8)){
    const q=loc(mode,m+1.9,w+side*2.8);q.y+=relief(m+1.9,w+side*2.8);treeAt(g,q,4.3+hash(id,7)*2.5,id+1.6);
   }
  }
 }
 function sceneStrip(g,mode,lo,hi){
  sync();const rice=cropBuffer(),reeds=cropBuffer();
  // Global 14m cells make matching land boundaries at lazy 36m chunks.
  // Split at chunk/landmark limits; short slivers remain grass.
  let begin=lo;
  while(begin<hi-.1){
   const end=Math.min(hi,Math.floor(begin/14+1.00001)*14);
   if(end-begin>.10)for(const side of [-1,1]){
    // Broad open grassy foreground from the untouched reserve to the
    // first fields. No trunks, retaining walls, shops or people here.
    for(const [a,b] of [[8.6,12.0],[12,28],[28,40],[40,48]]){
     const wa=side*a,wb=side*b;if(rectangleSafe(mode,begin,end,wa,wb))
      patch(g,mode,begin,end,wa,wb,mats.meadow,p=>p.y-.06,3,2);
    }
    paddy(g,mode,begin+.16,end-.16,side*12.4,side*25.8,rice,false);
    if(hash(Math.floor(begin/14),side)>.12)
     paddy(g,mode,begin+.16,end-.16,side*26.7,side*39.8,rice,true);
    stream(g,mode,begin,end,side,reeds);
    slopes(g,mode,begin,end,side);
   }
   if(end<=begin+.00001)break;begin=end;
  }
  flush(g,rice,mats.rice);flush(g,reeds,mats.reeds);
 }
 function build(g,z,lo,hi){
  try{const n=stats.paddies+stats.groves+stats.streams;sceneStrip(g,'loop',lo,hi);if(stats.paddies+stats.groves+stats.streams>n)stats.returnZones++;}catch(e){stats.errors++;console.warn('R28 optional countryside',e);}
 }
 function update(p){
  if(!p)return;sync();
  const allow=typeof startupR20==='undefined'||startupR20.allowed;
  const d=-p.x,onOld=d>=130&&d<920&&Math.abs(p.s-centerS(d))<26;
  const candidates=[];
  if(onOld&&typeof r28OpenHill==='function'){
   const k0=Math.max(5,Math.floor((d-84)/36)),k1=Math.min(25,Math.floor((d+84)/36));
   for(let k=k0;k<=k1;k++){const lo=k*36,hi=Math.min(920,lo+36);
    if(Array.from({length:7},(_,i)=>lo+(hi-lo)*i/6).some(r28OpenHill))candidates.push(k);
   }
   const next=candidates.filter(k=>!oldNodes.has(k)).sort((a,b)=>Math.abs(d-a*36-18)-Math.abs(d-b*36-18))[0];
   if(allow&&next!=null&&r43Budget.claim('countryside')){
    const g=group();g.name='r28-open-highland-'+next;
    try{sceneStrip(g,'old',next*36,Math.min(920,next*36+36));bake(g);oldNodes.set(next,{g,fade:r79StreamFade.prepare(g),created:performance.now()});stats.oldZones++;}
    catch(e){scene.remove(g);oldNodes.set(next,null);stats.errors++;console.warn('R28 optional highland',e);}
   }
  }
  stats.activeOld=0;for(const [k,n] of oldNodes)if(n){const dist=Math.hypot(d-(k*36+18),p.s-centerS(k*36+18));const alpha=smooth((128-dist)/48)*smooth((performance.now()-n.created)/650);r79StreamFade.set(n.fade,0,alpha);if(n.g.visible)stats.activeOld++;}
  r95Scenery.update(p);
 }
 return {build,update,stats,reliefAt:relief};
})();
