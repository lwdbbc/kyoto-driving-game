'use strict';
// R28: two original commercial districts on the actual R27 return corridor.
// New static geometry is built with the same 36m zones and baked by loopR26.
// Moving shoppers are registered with routeLife's shared, bounded skin pool.
const r28Commerce=(()=>{
 const stats={ninen:0,sannen:0,potteryDisplays:0,teaTerraces:0,ninenVisitors:0,sannenVisitors:0,towers:0,zones:0};
 const built=new Set(),registered=new Set(),photoMats={},nearAreas=[{name:'ninen',x:-590,s:318},{name:'sannen',x:-115,s:286}];
 const left=-2.45,right=6.55,frontL=-5.45,frontR=9.55,shopPitch=7.6;
 let lampAmber,lampRed,photo,stoneWarm,stoneDark,originalWarm,originalDark,stockBound=false,lastSeason='',shopSigns=null;
 const clay=0xbd8b5a,woodGold=0x735136,woodDark=0x342722,woodRed=0x773c33,iron=0x403b39,white=0xf3e7c9,blue=0x344f77;
 function init(){
  if(lampAmber)return;
  shopSigns={
   pottery:['京 焼','染 付','陶 房','茶 器','花 器','窯 元','器 処','釉 薬','土の器','工 房'].map((name,i)=>label(name,i%3===0?'#634b31':i%3===1?'#e6d5b6':'#56676b',i%3===1?'#563e27':'#fff1d7',192,70,44,'serif')),
   tea:['茶 房','甘 味','和菓子','抹 茶','茶の湯','焙じ茶','小 茶 屋','お 団 子','茶 寮','京 菓 子'].map((name,i)=>label(name,['#7e3c31','#262e2a','#574235','#ddd0a8'][i%4],i%4===3?'#4c3529':'#fff0d7',192,70,42,'serif'))
  };
  lampAmber=new T.MeshStandardMaterial({color:0xe6ba81,emissive:0xffb555,emissiveIntensity:.33,roughness:.78});
  lampRed=new T.MeshStandardMaterial({color:0xc55a35,emissive:0xe9a245,emissiveIntensity:.14,roughness:.83});
  photo=new T.MeshStandardMaterial({color:0x8d6b4d,roughness:.85,emissive:0xffdcc0,emissiveIntensity:.045,side:T.DoubleSide});
  // Individually laid stone setts; alpha-free, one local paint texture,
  // deterministic colors; no random calls and no external downloads.
  function stone(warm){
   const cs=warm?['#b6a28c','#a99680','#c0b09a','#b9a58d','#d0bca0','#a5927b']:['#79766e','#8d8880','#686b67','#a39b8b','#777d76','#858178'];
   const cv=canvas(256,128,(a,W,H)=>{
    a.fillStyle=warm?'#928173':'#595b58';a.fillRect(0,0,W,H);
    for(let row=0;row<4;row++)for(let c=-1;c<6;c++){
     const x=c*53+(row%2)*26,y=row*32,col=cs[((c+1)+row*3)%cs.length];
     a.fillStyle=col;a.fillRect(x+1,y+1,50,29);
     a.strokeStyle=warm?'rgba(248,231,200,.28)':'rgba(225,227,219,.23)';a.strokeRect(x+2,y+2,48,27);
     for(let r=0;r<9;r++){const hx=x+4+((r*37+row*13)%43),hy=y+4+((r*19+c*3+20)%22);a.fillStyle='rgba(25,20,13,.065)';a.fillRect(hx,hy,1.5,1.5);}
    }
   });
   const map=texture(cv,2.8,1);
   const mat=new T.MeshStandardMaterial({map,color:0xffffff,roughness:.98,metalness:0,side:T.DoubleSide});
   return [mat,map];
  }
  [stoneWarm,originalWarm]=stone(true);[stoneDark,originalDark]=stone(false);
 }
 function area(q){return nearAreas.find(a=>Math.abs(q.x-a.x)<54&&Math.abs(q.s-a.s)<5);}
 function coord(q,l){const x=q.x+l*Math.cos(q.a),s=q.s+l*Math.sin(q.a);return {x,s,y:gradeY(-x)+.10};}
 function safeLeft(q,a,margin=0){return Math.abs(q.x-a.x)>=20+margin;}
 function faceGroup(g,q,l,side){
  const e=coord(q,l);
  return group(g,e.x,e.y,-e.s,q.a+(side<0?PI/2:-PI/2));
 }
 function stonePath(g,lo,hi,side,a){
  // Ground-level visual paving only: excludes road and parking entrance.
  // Existing sidewalk width is 1.35m; stone apron extends to front wall.
  const a0=side<0?left-.08:right+.08,a1=side<0?frontL-.03:frontR+.03;
  const material=a.name==='ninen'?stoneWarm:stoneDark;
  grid(g,material,Math.max(1,Math.ceil((hi-lo)/1.1)),2,(u,v)=>{
   const q=loopR26.point(mix(lo,hi,u)),e=coord(q,mix(a0,a1,v));
   return [e.x,gradeY(-e.x)+.098,-e.s];
  });
 }
 // Hip roofs with broad upturned eaves, ridge caps and charcoal roof tile
 // texture shared with the accepted streets (seasonR21 also changes it).
 function roofHip(g,y,w,d,rise,edgeMat=tileMat){
  for(let side of [-1,1]){
   grid(g,edgeMat,8,4,(u,v)=>[(u-.5)*w*(1-.55*v),y+rise*v+.145*Math.pow(Math.abs(2*u-1),4)*(1-v),side*d*.5*(1-.68*v)]);
   grid(g,edgeMat,8,4,(u,v)=>[side*w*.5*(1-.55*v),y+rise*v+.145*Math.pow(Math.abs(2*u-1),4)*(1-v),(u-.5)*d*(1-.68*v)]);
  }
  box(g,iron,0,y+rise-.01,0,w*.47,.10,d*.34);
  rod(g,iron,[-w*.22,y+rise+.065,0],[w*.22,y+rise+.065,0],.10,.10,6);
 }
 function plate(g,x,y,z,r,col=white){
  disk(g,col,x,y,z,r,.06,10);
  ring(g,blue,x,y,z+.04,r*.73,.015,0,0,10);
 }
 function storefrontPhoto(g,x,y,z,w,h,id){
  // The already-present merchant-display atlas is used only inside the
  // physical glass/display opening. This is not a printed whole building.
  const m=grid(g,photo,1,1,(u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z]);
  const uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++){
   uv.setXY(i,(id%4+.014+.972*uv.getX(i))/4,(1-Math.floor(id/4)+.014+.972*uv.getY(i))/2);
  }uv.needsUpdate=true;
 }
 function porcelain(g,x,y,z,r,h,col){
  rod(g,col,[x,y,z],[x,y+h*.13,z],r*.5,r*.72,7);
  rod(g,col,[x,y+h*.13,z],[x,y+h*.63,z],r*.72,r,8);
  rod(g,col,[x,y+h*.63,z],[x,y+h*.91,z],r,r*.46,8);
  rod(g,col,[x,y+h*.91,z],[x,y+h,z],r*.46,r*.57,8);
  rod(g,blue,[x,y+h*.32,z],[x,y+h*.36,z],r*.90,r*.94,8);
 }
 function shelfCeramics(g,w,k){
  const pos=w*.14,span=w*.47;
  // Waist level traditional shopfront shelves and fired pottery, entirely
  // on the apron and in front of the real display opening.
  box(g,woodGold,pos,.48,.26,span,.15,.46);
  box(g,woodGold,pos,.95,.22,span,.08,.38);
  for(let i=0;i<5;i++){
   const u=pos-span*.42+i*span*.21,co=[white,0xb9c9c8,clay,0x5b8b8b,0xd5c2a0][(i+k)%5];
   porcelain(g,u,.56,.28,.13+.018*((k+i)%3),.32+.055*((k+i*2)%3),co);
   const radius=.12+.018*((k+i)%3);
   rod(g,co,[u,1.00,.26],[u,1.11,.26],radius*.64,radius,8);
   rod(g,blue,[u,1.09,.26],[u,1.12,.26],radius,radius,8);
  }
  porcelain(g,w*.43,.06,.27,.27,.67,k%2?clay:0xb3c9c2);
  // Oversized plates and double rim visually read as pottery at road distance.
  plate(g,pos-.32,1.58,.38,.29,k%2?0xc7d9d5:white);
  plate(g,pos+.38,1.58,.38,.23,0xb3c9c9);
  stats.potteryDisplays++;
 }
 function parasol(g,x,z,col){
  rod(g,woodGold,[x,.10,z],[x,2.50,z],.035,.035,6);
  const canopy=mesh(g,new T.ConeGeometry(.83,.31,12),col,x,2.28,z);
  // twelve ribs implied by a restrained striped triangular cap, not text.
  for(let i=0;i<12;i++){
   const a=i*PI/6;rod(g,woodDark,[x,2.43,z],[x+.83*cos(a),2.14,z+.83*sin(a)],.012,.012,4);
  }
  oval(g,woodDark,x,2.49,z,.06,.075,.06,0,0,6);
 }
 function bonsai(g,x,y,z,color){
  rod(g,clay,[x,y,z],[x,y+.24,z],.17,.21,7);
  rod(g,woodGold,[x,y+.23,z],[x+.025,y+.69,z],.032,.026,6);
  oval(g,color,x+.04,y+.69,z,.29,.22,.25,0,0,8);
  if(typeof leaves!=='undefined')for(let i=0;i<2;i++)
   plane(g,leaves[(i+2)%leaves.length],x,y+.73,z,.75,.68,i*PI/2);
 }
 function ninen(g,w,k){
  const variant=k%6,h=[4.3,5.15,3.38,4.96,5.6,3.75][variant],beam=[0x795239,0x514237,woodGold,0x77543e,0x45362d,0x8b6e4c][variant];
  const wall=[0xddcdb3,0xbca98d,0xb89472,0xe4dfc9,0xa69780,0xcab699][variant];
  const d=4.65;
  box(g,0x9d8d78,0,-.17,-d/2,w,.34,d);
  box(g,wall,0,h*.5,-d/2,w,h,d);
  // Distinct pale plaster gables, low traditional merchant roof.
  box(g,beam,0,2.90,.03,w,.19,.16);
  box(g,beam,0,h-.05,.025,w,.17,.17);
  const roof=group(g,0,0,-d/2);roofHip(roof,h+.02,w+.34,d+.30,[.66,.95,.45,.82,1.03,.55][variant]);
  // Roof centered over the main house body, with only shallow eaves.
  // Main facade supports plus side-door (behind shade, no flat x-wall).
  const door=-w*.30,ww=w*.55;
  box(g,woodDark,door,1.23,.027,w*.24,2.32,.06);
  box(g,beam,door-.5,1.23,.085,.08,2.32,.10);
  box(g,beam,door+.5,1.23,.085,.08,2.32,.10);
  for(let i=-3;i<=3;i++)box(g,0x9f805b,door+i*.13,1.12,.087,.045,2.01,.055);
  const display=w*.12;
  box(g,woodDark,display,1.32,.025,ww,2.08,.08);
  storefrontPhoto(g,display,1.42,.08,ww-.16,1.89,1);
  for(let i=-2;i<=2;i++)box(g,beam,display+i*ww/4,1.37,.12,.045,2.03,.06);
  box(g,beam,display,2.43,.115,ww,.09,.11);
  for(let s of [-1,1])box(g,beam,s*(w*.5-.07),h*.5,.05,.10,h,.16);
  // Half-height pale bamboo casement above the pottery window.
  if(h>4.15){
   const upper=3.54+(h-4.3)*.40,uh=min(1.3,h-upper-.25);
   box(g,beam,display,upper,.045,ww*.91,uh,.06);
   box(g,variant===4?0x55463b:0x8b7a60,display,upper,.084,ww*.82,uh-.05,.04);
   const slats=variant===1?9:variant===4?16:11;
   for(let i=0;i<slats;i++)box(g,beam,display+((i+.5)/slats-.5)*ww*.83,upper,.12,.045,uh-.07,.04);
   if(variant===1||variant===4)for(let i=0;i<3;i++)box(g,beam,display,upper+(i-1)*uh*.30,.15,ww*.83,.045,.05);
  }
  if(variant===0||variant===3||variant===5){
   const cloth=[0x736247,0x4c6971,0xa46c51][variant%3];
   for(let j=-1;j<=1;j++)box(g,cloth,door+j*.35,2.13,.22,.33,.70,.05);
  }
  const signMat=shopSigns.pottery[k%shopSigns.pottery.length];
  box(g,beam,display,2.62,.12,w*.40,.31,.08);
  plane(g,signMat,display,2.62,.17,w*.37,.27);
  if(variant===2||variant===5){box(g,beam,door-.42,.10,.56,1.18,.20,.38);porcelain(g,door-.55,.20,.55,.20,.57,clay);}

  // Clay-cream roof overhang, broad but safely behind sidewalk edge.
  box(g,tileMat,0,2.71,.29,w+.12,.12,.70,0,-.10);
  shelfCeramics(g,w,k);
  if(k%2===0)bonsai(g,-w*.42,.05,.40,0x778060);
  // Ceramic insignia instead of place-name lettering.
  plate(g,door,2.82,.23,.26,white);
 }
 function sannen(g,w,k){
  const variant=k%6,h=[5.2,6.1,5.6,6.5,4.9,5.8][variant],beam=k%2?woodRed:woodDark,d=4.65;
  box(g,0x8a7965,0,-.17,-d/2,w,.34,d);
  box(g,[0x3f2924,0x4f382c,0x634137][k%3],0,h*.5,-d/2,w,h,d);
  const roof=group(g,0,0,-d/2);roofHip(roof,h+.03,w+.50,d+.42,[.77,1.12,.91,1.2,.55,.89][variant]);
  for(let s of [-1,1])box(g,beam,s*(w*.5-.08),h*.5,.075,.14,h,.18);
  box(g,beam,0,3.08,.11,w,.23,.20);
  box(g,woodRed,0,3.34,.14,w,.13,.18);
  box(g,beam,0,h-.065,.05,w,.21,.18);
  // Tall illuminated shoji and deep dark slats, with a two-story veranda.
  const upperY=min(h-.80,4.24+(k%3)*.16),upperH=min(h-upperY-.08,1.63+(k%3)*.13);
  box(g,lampAmber,0,upperY,.07,w*.78,upperH,.065);
  const rails=variant===1?12:variant===3?21:17;for(let i=0;i<rails;i++)box(g,woodDark,((i+.5)/rails-.5)*w*.75,upperY,.13,.075,upperH+.08,.07);
  box(g,beam,0,upperY+.20,.16,w*.78,.075,.10);
  box(g,beam,0,3.65,.235,w*.86,.12,.22);
  for(let i=-7;i<=7;i++)box(g,woodRed,i*w*.06,3.48,.19,.045,.33,.07);
  const door=-w*.27,ww=w*.49,display=w*.13;
  box(g,0x221c1b,door,1.29,.03,w*.27,2.38,.07);
  box(g,woodDark,display,1.37,.036,ww,2.24,.08);
  storefrontPhoto(g,display,1.42,.08,ww-.13,1.99,k%3===0?0:k%3===1?2:6);
  for(let i=-2;i<=2;i++)box(g,beam,display+i*ww*.22,1.38,.13,.05,2.19,.07);
  const col=[0x812e2b,0x414962,0x9d3931,0x554f43,0x99775b,0x563038][variant];
  box(g,beam,display,2.66,.17,w*.43,.31,.08);plane(g,shopSigns.tea[k%shopSigns.tea.length],display,2.66,.22,w*.40,.27);
  // Three separated cloth noren panels and a layered eave. No location text.
  for(let i=-1;i<=1;i++)box(g,col,door+i*.47,2.11,.24,.445,.94,.042);
  box(g,woodDark,0,2.73,.34,w+.15,.16,.89,0,-.10);
  box(g,tileMat,0,2.82,.34,w+.20,.11,.94,0,-.10);
  for(let j=0;j<(k%2?2:3);j++){
   const x=w*.11+j*.61;
   rod(g,beam,[x,2.74,.45],[x,2.50,.45],.022,.022,5);
   oval(g,(j+k)%3===0?lampAmber:lampRed,x,2.24,.48,.20,.29,.18,0,0,10);
   rod(g,woodDark,[x,2.49,.48],[x,2.53,.48],.12,.12,7);
   rod(g,woodDark,[x,1.94,.48],[x,1.98,.48],.10,.10,7);
  }
  // A real red tea parasol and low tea bench/tables, no extension into the
  // driveable lane or curb-side pedestrian path.
  if(k%2===0){
   parasol(g,display,.28,k%4===0?0xb34235:0x99362e);
   box(g,woodDark,display,.51,.27,1.18,.10,.35);
   box(g,0xb43d31,display,.58,.27,1.12,.045,.32);
   for(let ss of [-1,1])box(g,woodRed,display+ss*.45,.27,.27,.09,.45,.31);
   stats.teaTerraces++;
  }else{
   box(g,woodDark,display,.67,.24,1.1,.095,.36);
   rod(g,white,[display-.20,.72,.24],[display-.20,.88,.24],.09,.085,8);
   rod(g,0x494737,[display+.16,.72,.24],[display+.16,.87,.24],.12,.10,8);
   bonsai(g,w*.42,.06,.32,0x6d7c53);
  }
 }
 function pagoda(g,mid){
  // A small five-tier silhouette behind the commercial frontage. Cultural
  // scenery only, not a fictitious signed sight or navigation destination.
  const x=coord(mid,17.6),tower=group(g,x.x,x.y,-x.s,mid.a-PI/2);tower.scale.y=1.22;
  const foundation=5.65;
  box(tower,0x9a8c77,0,.19,0,foundation,.38,foundation);
  let y=.38;
  for(let tier=0;tier<5;tier++){
   const w=4.65-tier*.48,h=tier===0?2.68:1.87-tier*.09;
   box(tower,[0x5e342b,0x694135,0x4f2e29][tier%3],0,y+h*.5,0,w*.75,h,w*.75);
   for(let side of [-1,1]){
    box(tower,0xe8d8b8,0,y+h*.57,side*w*.38,w*.46,h*.57,.08);
    box(tower,0xe8d8b8,side*w*.38,y+h*.57,0,.08,h*.57,w*.46);
    for(let j=-2;j<=2;j++){
     box(tower,woodRed,j*w*.119,y+h*.57,side*w*.40,.07,h*.59,.07);
     box(tower,woodRed,side*w*.40,y+h*.57,j*w*.119,.07,h*.59,.07);
    }
    for(let ss of [-1,1])box(tower,woodDark,ss*w*.34,y+h*.49,side*w*.34,.12,h,.12);
   }
   roofHip(tower,y+h,w+.62,w+.62,.54);
   y+=h+.48;
  }
  rod(tower,0x45453b,[0,y-.18,0],[0,y+1.34,0],.065,.025,7);
  for(let k=0;k<7;k++)rod(tower,0x555247,[0,y+.055+k*.135,0],[0,y+.10+k*.135,0],.17-k*.012,.17-k*.012,8);
  oval(tower,0x745f44,0,y+1.40,0,.09,.13,.09,0,0,8);
  stats.towers++;
 }
 function registerPeople(lo,hi,side){
  if(typeof routeLife==='undefined'||!routeLife.registerLoopVisitor)return;
  // Deterministic, non-repeating registration (zone may be rebuilt later).
  // Positions run longitudinally on the 1.35m existing sidewalk: l=-3.08
  // or l=7.18, +/-1.45m movement parallel to lane, never into a parking mouth.
  const step=4.05;for(let j=Math.max(1,Math.ceil((lo-.95)/step));j*step+.95<hi;j++){
   const m=j*step+.95,q=loopR26.point(m),a=area(q);if(!a)continue;
   if(side<0&&!safeLeft(q,a,3.0))continue;
   const key=a.name+':'+side+':'+j;
   if(registered.has(key))continue;registered.add(key);
   const lateral=side<0?left-.67:right+.67,e=coord(q,lateral);
   // routeLife expects world-z as negative s and local walking direction.
   // Follow the tangent, never a path from the shop across the road.
   const dx=-Math.sin(q.a),dz=-Math.cos(q.a);
   routeLife.registerLoopVisitor(e.x,e.y,-e.s,dx,dz,a.name==='ninen'?'r28Pottery':'r28Tea',(a.name==='ninen'?[1,1,0,3,0]:[2,3,0,2,1])[j%5],j*2+(side>0?1:0));
   if(a.name==='ninen')stats.ninenVisitors++;else stats.sannenVisitors++;
  }
 }
 function build(g,z,lo=z.lo,hi=z.hi){
  if(built.has(z)||!context)return;built.add(z);init();stats.zones++;
  // Footway paving uses exact curve and grade, one material stripe per
  // 3m cell, and leaves both lot entrances clear. No roadway mesh added.
  for(const side of [-1,1]){
   for(let m=lo;m<hi-.025;m+=3){const end=Math.min(hi,m+3),q=loopR26.point((m+end)*.5),a=area(q);
    if(a&&(side>0||safeLeft(q,a,2.0)))stonePath(g,m,end,side,a);}
   // Global longitudinal centers: neighboring zones don't duplicate shops.
   for(let j=Math.max(0,Math.ceil((lo-2.35)/shopPitch));j*shopPitch+2.35<hi;j++){
    const m=j*shopPitch+2.35,q=loopR26.point(m),a=area(q);if(!a)continue;
    const w=6.85+(j%4)*.14;
    if(side<0&&!safeLeft(q,a,w*.5+.3))continue;
    const p=faceGroup(g,q,side<0?frontL:frontR,side);
    if(a.name==='ninen'){
     ninen(p,w,j+(side>0?2:0));stats.ninen++;
    }else{
     sannen(p,w,j+(side>0?1:0));stats.sannen++;
    }
   }
   registerPeople(lo,hi,side);
  }
  const q=loopR26.project(-115,286);
  if(q&&q.m>=lo&&q.m<hi)pagoda(g,loopR26.point(q.m+54));
 }
 function update(p,dt){
  if(!lampAmber)return;
  if(!stockBound&&typeof gionShopLife!=='undefined'){
   const map=gionShopLife.sharedStockMaterial?.()?.map;
   if(map){photo.map=map;photo.emissiveMap=map;photo.color.setHex(0xffffff);photo.needsUpdate=true;stockBound=true;}
  }
  const power=typeof streetAtmosR15!=='undefined'?streetAtmosR15.brightness():(currentAtmos==='dusk'?1:currentAtmos==='sunset'?.4:0);
  lampAmber.emissiveIntensity=.24+power*.94;lampRed.emissiveIntensity=.08+power*.79;photo.emissiveIntensity=.07+power*.28;
  if(typeof seasonR21!=='undefined'&&seasonR21.id!==lastSeason){
   lastSeason=seasonR21.id;seasonR21.surface?.(stoneWarm,originalWarm,.40);seasonR21.surface?.(stoneDark,originalDark,.39);
  }
 }
 return {build,update,stats,get registeredVisitors(){return registered.size;}};
})();
