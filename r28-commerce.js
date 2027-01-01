'use strict';
// R28: two original commercial districts on the actual R27 return corridor.
// New static geometry is built with the same 36m zones and baked by loopR26.
// Moving shoppers are registered with routeLife's shared, bounded skin pool.
const r28Commerce=(()=>{
 const stats={ninen:0,sannen:0,potteryDisplays:0,teaTerraces:0,ninenVisitors:0,sannenVisitors:0,towers:0,zones:0,shopTypes:{ninen:{},sannen:{}},shopFronts:[],r32DetailZones:0,r32DetailShops:0,r32ActiveZones:0,r32ActiveShops:0,r32DetailTriangles:0,r36WindowInteriors:0,r36DoorInteriors:0,r36InteriorTypes:{},r101ProxyShops:0,r101ProxyOpenings:0,r101OpenSigns:0};
 const built=new Set(),registered=new Set(),registeredHot=new Set(),photoMats={},nearDetail=new Map(),facadeMats=new Map(),nearAreas=[{name:'ninen',x:-590,s:318},{name:'sannen',x:-115,s:286}];
 const left=-2.45,right=6.55,frontL=-5.45,frontR=9.55,shopPitch=7.6;
 let lampAmber,lampRed,photo,interior,plasterMap,timberMap,clothMap,stoneWarm,stoneDark,originalWarm,originalDark,stockBound=false,lastSeason='',goodsSigns=new Map(),stockFallback=null,interiorFallback=null,openSign=null;
 const clay=0xbd8b5a,woodGold=0x735136,woodDark=0x342722,woodRed=0x773c33,iron=0x403b39,white=0xf3e7c9,blue=0x344f77;
 function init(){
  if(lampAmber)return;
  lampAmber=new T.MeshStandardMaterial({color:0xe6ba81,emissive:0xffb555,emissiveIntensity:.33,roughness:.78});
  lampRed=new T.MeshStandardMaterial({color:0xc55a35,emissive:0xe9a245,emissiveIntensity:.14,roughness:.83});
  photo=new T.MeshStandardMaterial({color:0x8d6b4d,roughness:.85,emissive:0xffdcc0,emissiveIntensity:.045,side:T.DoubleSide});
  // Individually laid stone setts; alpha-free, one local paint texture,
  // deterministic colors; no random calls and no external downloads.
  function stone(warm){
   const cs=warm?['#bea98c','#b3a387','#d2bfa1','#c2b397','#ddc6a0','#b0a083']:['#7c8991','#82919a','#697780','#a2adb0','#788992','#87939d'];
   const cv=canvas(256,128,(a,W,H)=>{
    a.fillStyle=warm?'#928173':'#43505a';a.fillRect(0,0,W,H);
    for(let row=0;row<4;row++)for(let c=-1;c<6;c++){
     const x=c*53+(warm?row%2:0)*26,y=row*32,col=cs[((c+1)+row*3)%cs.length];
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
  // Shared deterministic material maps: no per-shop image downloads or random
  // state changes. Large walls now have real timber/plaster surface variation,
  // and cloth folds read at driving distance instead of plastic slabs.
  function surface(kind,W=128,H=128){
   return texture(canvas(W,H,(c,w,h)=>{
    const im=c.createImageData(w,h);let o=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const noise=((x*73+y*151+x*y*11)%29)-14;
     let v=kind==='wood'?211+12*sin((x+2*sin(y*.09))*.31)+8*sin(x*1.77+y*.03)+noise*.38:
       kind==='cloth'?224+12*cos(x*.40)+5*cos(y*.24)+noise*.32:226+noise*.58+3*sin(x*.81)*cos(y*.53);
     if(kind==='wood'&&x%31<2)v-=24;
     if(kind==='cloth'&&y<3)v-=18;
     im.data[o++]=v;im.data[o++]=v;im.data[o++]=v;im.data[o++]=255;
    }
    c.putImageData(im,0,0);
   }),kind==='cloth'?1:2.5,kind==='cloth'?1:1.6);
  }
  plasterMap=surface('plaster');timberMap=surface('wood');clothMap=surface('cloth',96,64);
  interior=interior||makeInteriorAtlas();
  const stock=sharedStockFallback();photo.map=photo.emissiveMap=stock;photo.color.setHex(0xffffff);photo.needsUpdate=true;

 }
 function facadeMat(kind){
  if(!facadeMats.has(kind))facadeMats.set(kind,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,map:kind==='wood'?timberMap:kind==='cloth'?clothMap:plasterMap,roughness:kind==='wood'?.76:.94,metalness:.01,side:T.DoubleSide}));return facadeMats.get(kind);
 }
 function tinted(m,color,clone=false){
  // One material per surface family. The existing bake() preserves vertex
  // colors and merges all differently tinted walls/cloth in the zone into
  // a single mesh instead of one draw per color. Never mutate shared cube.
  if(clone)m.geometry=m.geometry.clone();
  const c=new T.Color(color),a=new Float32Array(m.geometry.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3){a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b;}
  m.geometry.setAttribute('color',new T.BufferAttribute(a,3));return m;
 }
 function busClear(m,pad=0){return typeof r31Stops!=='undefined'&&r31Stops.clearRange&&[m-pad,m,m+pad].some(t=>r31Stops.clearRange(t));}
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
 // R36: original painted interiors for formerly black display openings,
 // one alpha-free atlas and one shared material; the R12 photographic stock
 // panels remain unchanged. Merchandise/person silhouettes are interior art,
 // not additional live pedestrian rigs or geometry in the sidewalk.
 const interiorKeys=['pottery','textile','fan','sweets','tea','noodle','pickle','craft','book','inn','incense','sake','cafe'];
 function makeInteriorAtlas(){
  const W=256,H=192;
  const cv=canvas(W*4,H*4,(c)=>{
   function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
   function poly(p,col){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();}
   function ellipse(x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*PI);c.fillStyle=col;c.fill();}
   function line(x,y,X,Y,col,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=width;c.stroke();}
   function person(x,y,k,staff=false){
    // Back/three-quarter silhouettes at a physically appropriate depth,
    // partially occluded by counter or products, not faces or mannequins.
    const shirt=['#786b58','#596f67','#87544b','#b6a083','#526374'][k%5];
    ellipse(x,y-23,6.3,7.8,'#a9977b');ellipse(x-.7,y-26,6.6,5.5,'#332e27');
    poly([[x-5,y-16],[x-13,y-9],[x-10,y+17],[x+10,y+17],[x+12,y-9],[x+5,y-16]],shirt);
    poly([[x-12,y-8],[x-17,y+4],[x-14,y+6],[x-7,y-1]],'#746853');
    poly([[x+11,y-7],[x+15,y+7],[x+12,y+8],[x+6,y]],shirt);
    if(staff)poly([[x-7,y-10],[x+8,y-9],[x+10,y+18],[x-9,y+18]],'#b6a288');
   }
   function goods(key,x,y,k){
    const cols=['#c2b58a','#7f9b97','#ab7050','#b99d77','#6f7c98'],co=cols[k%5];
    if(key==='pottery'||key==='tea'||key==='noodle'||key==='cafe'){
      ellipse(x,y+1,9,2,'#352b22');poly([[x-7,y-13],[x-10,y-7],[x-7,y],[x+7,y],[x+10,y-7],[x+7,y-13]],co);ellipse(x,y-13,7,2.4,'#e0ccb0');line(x-7,y-5,x+7,y-5,'#586f77',1.8);
    }else if(key==='fan'){
      c.beginPath();c.moveTo(x,y);c.arc(x,y,15,-PI*.84,-PI*.16);c.closePath();c.fillStyle=co;c.fill();
      for(let j=0;j<5;j++){let a=-PI*.84+j*PI*.17;line(x,y,x+14*cos(a),y+14*sin(a),'#e1c49a',.7);}
    }else if(key==='textile'){
      rect(x-8,y-17,16,17,co);for(let j=0;j<4;j++)line(x-7,y-14+j*4,x+7,y-15+j*4,'#e8d4ba',.7);
    }else if(key==='craft'){
      poly([[x-8,y],[x-11,y-14],[x+11,y-14],[x+8,y]],'#98804f');for(let j=0;j<5;j++)line(x-8+j*4,y-13,x-6+j*3,y,'#b8a069',.9);ellipse(x,y-14,11,2.6,'#655332');
    }else if(key==='book'){
      for(let j=0;j<3;j++){let h=13+((k+j*3)%5)*2;rect(x-10+j*7,y-h,6,h,cols[(k+j)%5]);rect(x-9+j*7,y-h+3,4,2,'#cfb992');}
    }else if(key==='sake'||key==='pickle'){
      rect(x-6,y-14,12,14,key==='sake'?'#52644c':'#9c7556');rect(x-3,y-20,6,6,'#bba678');rect(x-5,y-9,10,6,'#dad0ae');
    }else if(key==='sweets'){
      rect(x-11,y-3,22,4,'#8a633e');for(let j=0;j<3;j++)ellipse(x-7+j*7,y-6,3.4,3.1,cols[(k+j)%5]);
    }else {
      rect(x-9,y-12,18,12,co);rect(x-7,y-10,14,3,'#ddc8a9');line(x-3,y-13,x-3,y-22,'#a58d64',1.3);
    }
   }
   for(let k=0;k<interiorKeys.length;k++){
    const key=interiorKeys[k];c.save();c.translate(k%4*W,Math.floor(k/4)*H);
    const eat=['tea','noodle','cafe','inn'].includes(key);
    // Receding ceiling/walls/floor with converging boards and dark jambs.
    let glow=c.createRadialGradient(126,66,9,126,83,160);
    glow.addColorStop(0,'#d2ae7b');glow.addColorStop(.55,'#8e7455');glow.addColorStop(1,'#362c24');rect(0,0,W,H,glow);
    poly([[0,0],[W,0],[185,28],[67,28]],'#493e31');
    poly([[0,0],[67,28],[67,134],[0,H]],'#64513e');
    poly([[W,0],[185,28],[185,134],[W,H]],'#594a37');
    poly([[0,H],[67,134],[185,134],[W,H]],eat?'#8e7b5c':'#735c43');
    for(let i=1;i<6;i++){let x=i*W/6;line(x,H,92+(x/W)*72,134,'#584937',1);}
    for(let i=1;i<4;i++)line(50-i*13,134+i*13,205+i*13,134+i*13,'#66543a',.7);
    rect(65,28,4,107,'#483a29');rect(183,28,4,107,'#483a29');rect(67,28,118,5,'#493b29');
    // Cloth or shoji rear transom and hanging warm pendant.
    rect(82,39,92,24,eat?'#b7a985':'#8d795d');
    for(let i=0;i<=6;i++)line(82+i*15.3,39,82+i*15.3,63,'#6c5137',1.5);
    line(82,51,174,51,'#6c5137',1.2);
    line(128,9,128,34,'#67513a',2);
    let lamp=c.createRadialGradient(128,43,4,128,43,66);lamp.addColorStop(0,'rgba(255,223,147,.49)');lamp.addColorStop(1,'rgba(255,190,87,0)');rect(57,0,142,113,lamp);
    poly([[118,37],[138,37],[143,49],[113,49]],'#e2c18b');ellipse(128,49,15,2.5,'#e4d5ad');
    if(eat){
     person(107,94,k,true);person(155,109,k+2);
     // Tea/inn/café seating and countertop stay distinct from shop shelving.
     poly([[74,105],[175,105],[192,114],[63,114]],'#c19b68');rect(66,114,122,25,'#6b4f37');
     for(let i=0;i<4;i++){goods(key,85+i*29,105,k+i);rect(78+i*29,145,17,6,'#72543a');rect(80+i*29,151,2,19,'#4c3928');rect(91+i*29,151,2,19,'#4c3928');}
    }else{
     // Type-specific products on physically receding shelves. Customers
     // are seen behind the cashier counter; silhouette depth is baked in.
     for(let r=0;r<3;r++){let y=82+r*21;rect(73,y,108,3,'#594331');for(let i=0;i<4;i++)goods(key,86+i*27,y,k+i+r);}
     person(109,127,k,false);person(162,112,k+3,true);
     poly([[65,134],[187,134],[206,148],[49,148]],'#9e7850');rect(50,148,155,13,'#62452e');
     for(let i=0;i<3;i++)goods(key,65+i*24,134,k+i+1);
    }
    // Fine grain and optical vignette; no perfectly flat cartoon blocks.
    for(let i=0;i<850;i++){let x=(i*71+k*17)%W,y=(i*113+k*13)%H;rect(x,y,1.1,1.1,i%2?'rgba(15,10,5,.055)':'rgba(249,231,195,.04)');}
    let shade=c.createLinearGradient(0,0,W,0);shade.addColorStop(0,'rgba(20,17,13,.60)');shade.addColorStop(.23,'rgba(20,17,13,0)');shade.addColorStop(.77,'rgba(20,17,13,0)');shade.addColorStop(1,'rgba(20,17,13,.60)');rect(0,0,W,H,shade);
    // Reflected soft diagonal sky streak kept in texture, not transparent 3D.
    poly([[8,8],[25,8],[94,H],[79,H]],'rgba(232,224,203,.085)');poly([[30,8],[36,8],[105,H],[99,H]],'rgba(232,224,203,.055)');
    rect(0,0,W,4,'#3b3026');rect(0,H-5,W,5,'#423226');c.restore();
   }
  });
  const map=texture(cv);
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffe0ba,emissiveIntensity:.15,color:0xffffff,roughness:.86,metalness:0,side:T.DoubleSide});
 }
 // Use the existing authored R36 interiors as a deterministic no-network
 // fallback for the original 4×2 merchant / 2×2 customer-photo UV layouts.
 // The photographic maps replace them when their actual decode succeeds.
 function fallbackAtlas(keys,cols,rows){
  interior=interior||makeInteriorAtlas();const src=interior.map.image,cw=src.width/4,ch=src.height/4;
  return texture(canvas(Math.round(cw*cols),Math.round(ch*rows),(c,w,h)=>{for(let i=0;i<keys.length;i++){const id=interiorKeys.indexOf(keys[i]);c.drawImage(src,(id%4)*cw,Math.floor(id/4)*ch,cw,ch,(i%cols)*w/cols,Math.floor(i/cols)*h/rows,w/cols,h/rows);}}));
 }
 function sharedStockFallback(){return stockFallback||(stockFallback=fallbackAtlas(["tea","pottery","noodle","textile","pottery","tea","sweets","sake"],4,2));}
 function sharedInteriorFallback(){return interiorFallback||(interiorFallback=fallbackAtlas(["tea","noodle","pottery","textile"],2,2));}
 function openBadge(g,x,y,z){
  if(!openSign){const map=texture(canvas(80,128,(a,w,h)=>{a.fillStyle="#3d3226";a.fillRect(0,0,w,h);a.fillStyle="#f3d8a1";a.fillRect(4,4,w-8,h-8);a.fillStyle="#584326";a.textAlign="center";a.font="bold 34px serif";["営","業","中"].forEach((c,i)=>a.fillText(c,w/2,36+i*32));}));openSign=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffdbac,emissiveIntensity:.22,roughness:.85,side:T.DoubleSide});}
  plane(g,openSign,x,y,z,.25,.40);stats.r101OpenSigns++;
 }
 function interiorPanel(g,x,y,z,w,h,type,door=false,countFull=true){
  const id=interiorKeys.indexOf(type);if(id<0||!interior)return;
  const m=grid(g,interior,1,1,(u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z]);
  const uv=m.geometry.attributes.uv,lo=door?.30:.018,hi=door?.70:.982;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(id%4+mix(lo,hi,uv.getX(i)))/4,(3-Math.floor(id/4)+.018+.964*uv.getY(i))/4);
  uv.needsUpdate=true;
  if(countFull){stats[door?'r36DoorInteriors':'r36WindowInteriors']++;stats.r36InteriorTypes[type]=(stats.r36InteriorTypes[type]||0)+1;}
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
 // R30: actual retail types, not renamed copies. Each plan changes the
 // shop opening, awning, upper massing, sign shape, and physical merchandise.
 const types={
  pottery:{name:'清水焼',color:0x435d74,ink:'#fff3d9',stock:1,form:'market',goods:'pottery'},
  textile:{name:'京友禅',color:0x684565,ink:'#fff0ce',stock:3,form:'glass',goods:'textile'},
  fan:{name:'京扇子',color:0x9d603c,ink:'#fff3d9',stock:-1,form:'market',goods:'fan'},
  sweets:{name:'京和菓子',color:0x844b49,ink:'#fff0d2',stock:6,form:'glass',goods:'sweets'},
  tea:{name:'宇治茶',color:0x425b37,ink:'#ffefc0',stock:0,form:'terrace',goods:'tea'},
  noodle:{name:'蕎麦処',color:0x3f5661,ink:'#fff2cf',stock:2,form:'eatery',goods:'noodle'},
  pickle:{name:'京漬物',color:0x856736,ink:'#fff4cb',stock:-1,form:'market',goods:'pickle'},
  craft:{name:'竹細工',color:0x8b7951,ink:'#fff9e3',stock:-1,form:'workshop',goods:'craft'},
  book:{name:'古書堂',color:0x42534e,ink:'#ffebbf',stock:-1,form:'workshop',goods:'book'},
  inn:{name:'町家宿',color:0x57362a,ink:'#ffebc7',stock:-1,form:'inn',goods:'inn'},
  incense:{name:'香彩堂',color:0x6d5141,ink:'#fff3d9',stock:-1,form:'glass',goods:'incense'},
  sake:{name:'京地酒',color:0x634736,ink:'#fff3d9',stock:7,form:'market',goods:'sake'},
  cafe:{name:'町家珈琲',color:0x4d493d,ink:'#fff0cf',stock:-1,form:'terrace',goods:'cafe'}
 };
 const mixes={
  ninen:['pottery','textile','craft','sweets','fan','pottery','pickle','book','noodle','pottery','incense','sake','tea'],
  sannen:['tea','sweets','inn','noodle','tea','cafe','fan','textile','sake','tea','incense','pickle','book']
 };
 function shopMat(t,k,vertical=false){
  const id=t.name+':'+(k%3)+':'+vertical;
  if(!goodsSigns.has(id)){
   const bg=k%3===1?'#ead5a9':'#'+t.color.toString(16).padStart(6,'0');
   goodsSigns.set(id,label(t.name,bg,k%3===1?'#392c21':t.ink,vertical?88:224,vertical?224:70,vertical?32:42,'serif',vertical));
  }
  return goodsSigns.get(id);
 }
 function caseShelf(g,x,w,y=.62){box(g,woodGold,x,y,.24,w,.11,.42);box(g,woodDark,x,y-.29,.24,w*.97,.48,.34);}
 function crate(g,x,y,z,w,c){box(g,woodGold,x,y,z,w,.17,.37);for(let j=0;j<4;j++)oval(g,c,x+(j-1.5)*w*.21,y+.14,z,.17,.12,.17,0,0,8);}
 function goods(g,w,k,t,x,span){
  const key=t.goods;
  if(key==='pottery'){shelfCeramics(g,w,k);return;}
  if(key==='inn'){
   // Traditional entrance garden, stone plinth and tall lanterns.
   for(let a of [-1,1]){bonsai(g,a*w*.37,.05,.45,0x647b50);box(g,iron,a*w*.31,.24,.34,.36,.47,.34);box(g,lampAmber,a*w*.31,.60,.34,.28,.30,.27);}
   return;
  }
  if(key==='tea'||key==='cafe'){
   parasol(g,x,.24,key==='tea'?0xb34235:0x7d8260);
   box(g,woodDark,x,.50,.26,span*.84,.09,.40);
   box(g,key==='tea'?0xb43d31:0xd5bb92,x,.57,.26,span*.79,.06,.36);
   for(let a of [-1,1])box(g,woodRed,x+a*span*.31,.26,.25,.11,.44,.29);
   for(let i=0;i<3;i++)rod(g,i%2?white:0x54735d,[x+(i-1)*.48,.56,.37],[x+(i-1)*.48,.75,.37],.12,.14,8);
   stats.teaTerraces++;return;
  }
  if(key==='textile'){
   // Broad hanging kimono silhouettes with contrasting obi and fabric rolls.
   for(let i=0;i<3;i++){
    const u=x+(i-1)*span*.30,col=[0xa95457,0x315677,0xcfa978,0x6c8969][(i+k)%4];
    box(g,col,u,1.65,.28,.43,1.18,.09);
    box(g,col,u,2.06,.28,.86,.39,.10);
    box(g,0xd7b86c,u,1.73,.345,.45,.19,.07);
    for(let j=0;j<3;j++)box(g,white,u-.14+j*.14,1.33+j*.16,.342,.075,.075,.025,0,0,PI/4);
   }
   caseShelf(g,x,span,.54);
   for(let i=0;i<5;i++)box(g,[0x415b6c,0xa95a4a,white,0x6f8062][i%4],x+(i-2)*span*.17,.66,.28,.31,.13,.31);
   return;
  }
  if(key==='fan'){
   caseShelf(g,x,span,.67);box(g,woodGold,x,1.33,.16,span,.10,.32);
   for(let i=0;i<4;i++){
    const u=x+(i-1.5)*span*.22,mat=[0xb9544d,0xe6cd9b,0x426c86,0x819155][i];
    grid(g,mat,8,1,(a,b)=>{const d=(a-.5)*2.0,r=.045+b*.48;return [u+sin(d)*r,1.04+cos(d)*r,.39];});
    for(let j=-2;j<=2;j++)rod(g,woodGold,[u,1.04,.402],[u+sin(j*.4)*.49,1.04+cos(j*.4)*.49,.402],.012,.012,5);
    rod(g,woodDark,[u,.83,.39],[u,1.06,.39],.023,.02,6);
   }
   return;
  }
  if(key==='craft'){
   caseShelf(g,x,span,.48);
   for(let i=0;i<4;i++){const u=x+(i-1.5)*span*.23;rod(g,0xac8d55,[u,.58,.26],[u,.91,.26],.17,.30,10);ring(g,woodGold,u,.93,.26,.275,.025,PI/2,0,12);}
   for(let i=0;i<5;i++)rod(g,0xc4a46b,[x-.48+i*.21,1.12,.31],[x-.48+i*.21+(i-2)*.09,2.09,.31],.045,.027,7);
   return;
  }
  if(key==='noodle'){
   caseShelf(g,x,span,.55);
   for(let i=0;i<3;i++){const u=x+(i-1)*span*.29;rod(g,0x302c2a,[u,.61,.30],[u,.81,.30],.13,.23,12);rod(g,0xd3ab70,[u,.81,.30],[u,.84,.30],.20,.20,11);rod(g,0x74915d,[u-.04,.84,.30],[u+.06,.88,.30],.10,.08,7);}
   box(g,woodGold,x,1.48,.24,span,.55,.10);plane(g,shopMat(t,k),x,1.48,.305,span*.92,.43);
   return;
  }
  caseShelf(g,x,span,.56);
  box(g,woodGold,x,1.18,.22,span,.07,.40);
  if(key==='pickle'){
   for(let row=0;row<2;row++)for(let i=0;i<3;i++)crate(g,x+(i-1)*span*.30,.72+row*.62,.25,span*.26,[0xd2b047,0x667b46,0x9a4e4c][(i+row)%3]);
  }else if(key==='sake'){
   for(let row=0;row<2;row++)for(let i=0;i<5;i++){const u=x+(i-2)*span*.17,y=.63+row*.60;rod(g,i%2?0x445337:0x60402e,[u,y,.27],[u,y+.36,.27],.10,.10,9);rod(g,white,[u,y+.09,.27],[u,y+.21,.27],.105,.105,9);rod(g,0x6d5937,[u,y+.36,.27],[u,y+.46,.27],.048,.048,8);}
  }else if(key==='sweets'){
   for(let r=0;r<2;r++)for(let i=0;i<4;i++){const u=x+(i-1.5)*span*.22,y=.65+r*.61;box(g,0x9d5d40,u,y,.22,.34,.065,.29);for(let j=0;j<3;j++)oval(g,[0xdca49e,0xe8d6b4,0x749063][(i+j+r)%3],u+(j-1)*.10,y+.10,.25,.078,.075,.10,0,0,6);}
  }else if(key==='book'){
   for(let r=0;r<2;r++)for(let i=0;i<8;i++){const u=x+(i-3.5)*span*.112,co=[0x9b5344,0xa9935d,0x31565c,0x605143][(i+r)%4];box(g,co,u,.80+r*.62,.23,.16,.37+(i%3)*.06,.26);box(g,white,u,.87+r*.62,.369,.105,.045,.018);}
  }else{
   for(let r=0;r<2;r++)for(let i=0;i<5;i++){const u=x+(i-2)*span*.17,y=.64+r*.61;box(g,[0xc0a66e,0x82634c,0xb68c82][i%3],u,y+.09,.23,.25,.16,.32);box(g,white,u,y+.18,.23,.19,.018,.12);}
   for(let j=0;j<5;j++)rod(g,0xb7905b,[x-.36+j*.18,1.28,.28],[x-.36+j*.18+.06,1.78,.28],.016,.009,5);
  }
 }
 function shopLayout(k,district,j,side){
  const n=district==='ninen',mix=mixes[district],type=mix[((j+(side>0?5:0))%mix.length+mix.length)%mix.length],t=types[type];
  const v=k%6,form=t.form,beam=n?[0x795239,0x514237,woodGold,0x77543e,0x45362d,0x8b6e4c][v]:(v%2?woodRed:woodDark);
  const wall=n?[0xddcdb3,0xbca98d,0xb89472,0xe4dfc9,0xa69780,0xcab699][v]:[0x54382d,0x422b25,0x836653,0x574036][v%4];
  const h=form==='market'?(n?3.3:4.35)+(v%3)*.29:form==='inn'?6.35:form==='workshop'?3.75+(v%2)*.6:form==='terrace'?4.65+(v%2)*.72:4.55+(v%3)*.51+(n?0:.45);
  return {n,type,t,v,form,beam,wall,h};
 }
 function shop(g,w,k,district,j,side,m){
  const {n,type,t,v,form,beam,wall,h}=shopLayout(k,district,j,side);
  r45Solid.building(g,0,0,-2.125,w,5.05);
  const d=4.65,door=form==='inn'?0:-w*.30,display=form==='inn'?0:w*.13,span=w*(form==='inn'?.72:form==='market'?.59:.49);
  box(g,0x9d8d78,0,-.17,-d/2,w,.34,d);tinted(box(g,facadeMat(n?'plaster':'wood'),0,h*.5,-d/2,w,h,d),wall,true);
  for(let a of [-1,1])box(g,beam,a*(w*.5-.07),h*.5,.05,.10,h,.16);
  const roof=group(g,0,0,-d/2);
  if(form==='workshop'){ // Gabled workshop set off by tall plaster triangle.
   for(let i=0;i<2;i++)grid(roof,tileMat,5,3,(u,v)=>[(i?1:-1)*(w*.5+.20)*(1-v),h+.10+.90*v,(u-.5)*(d+.36)]);
   box(roof,iron,0,h+1.02,0,.14,.12,d+.38);
  }else roofHip(roof,h+.03,w+.42,d+.38,form==='inn'?1.13:.53+(v%4)*.15);
  box(g,beam,0,2.84,.08,w,.16,.18);
  // District identity: Ninen-zaka light lime stucco with a ceramic-tile
  // apron and workshop indigo accents; Sannen-zaka dark cedar machiya
  // with a long vermilion eave and paper-screen upper stories. All trim
  // is recessed against the registered building footprint.
  if(n){
   for(let i=0;i<8;i++)box(g,[0x708999,0x9d7959,0x83928b,0xd2c0a2][(i+v)%4],(i-3.5)*w*.114,.24,.065,w*.111,.27,.04);
   if(form==='workshop')box(g,0x3d5469,0,h-.30,.06,w*.74,.19,.07);
  }else{
   box(g,0x794137,0,2.97,.06,w*.92,.075,.09);
   box(g,0x382a25,0,3.14,.15,w*.95,.09,.18);
  }
  if(h>4.4){
   const up=h-.82,uh=1.06;
   if(form==='inn'){box(g,lampAmber,0,up,.07,w*.80,uh,.07);for(let i=0;i<18;i++)box(g,beam,(i/17-.5)*w*.80,up,.14,.048,uh,.07);}
   else{for(let k of [-1,1]){const u=k*w*.24;box(g,n?0x8b8372:lampAmber,u,up,.07,w*.34,uh,.07);for(let i=0;i<(form==='glass'?3:7);i++)box(g,beam,u+(i/((form==='glass'?3:7)-1)-.5)*w*.31,up,.14,.06,uh,.08);box(g,beam,u,up,.15,w*.34,.07,.10);}}
   if(!n)box(g,woodRed,0,up-.69,.17,w*.87,.12,.27);
  }
  box(g,woodDark,door,1.25,.03,form==='inn'?w*.45:w*.25,2.33,.07);
  // Narrow viewed-through entry glazing, kept behind existing jamb/lattice/noren.
  const entryW=(form==='inn'?w*.45:w*.25)*.72;
  interiorPanel(g,door,1.13,.078,entryW,1.97,type,true);
  box(g,beam,door,.15,.097,entryW+.08,.085,.045);
  box(g,beam,door,2.12,.097,entryW+.08,.085,.045);
  openBadge(g,door+entryW*.42,1.43,.145);
  if(form!=='workshop')box(g,beam,door,1.14,.104,.052,1.91,.048);
  if(form!=='inn'){
   box(g,woodDark,display,1.37,.034,span,2.20,.08);
   if(t.stock>=0)storefrontPhoto(g,display,1.38,.08,span-.15,2.02,t.stock);
   else interiorPanel(g,display,1.38,.08,span-.15,2.02,type);
   if(form==='glass'){for(let i of [-1,0,1])box(g,beam,display+i*span*.47,1.36,.13,.065,2.23,.07);box(g,beam,display,1.24,.14,span,.09,.08);}
   else if(form==='workshop'){for(let a of [-1,1]){box(g,beam,display+a*span*.46,1.39,.12,.13,2.21,.10);box(g,wall,display+a*span*.53,1.33,.17,.29,2.22,.12);}}
   else if(form==='eatery'){for(let i=-3;i<=3;i++)box(g,beam,display+i*span*.14,1.82,.13,.048,1.24,.06);}
  }
  const cloth=t.color;
  if(form==='market'){ // Wide fabric canopy and open display, not standard window.
   box(g,cloth,display,2.55,.27,span+.12,.095,.62,0,-.16);
   box(g,cloth,display,2.45,.55,span+.12,.19,.08);
   for(let j=0;j<5;j++)box(g,white,display+(j-2)*span*.19,2.46,.595,.035,.18,.02);
  }else if(form==='inn'||form==='eatery'||form==='terrace'){
   const width=form==='inn'?w*.48:w*.28;
   for(let i=0;i<3;i++){const center=door+(i-1)*width/3,xx=width/3-.045;tinted(grid(g,facadeMat('cloth'),7,3,(u,v)=>[center+(u-.5)*xx,2.55-.86*v+.022*cos(2*PI*u)*v,.22+.035*sin(2*PI*u)*(1-.25*v)]),cloth);}
   box(g,beam,0,2.72,.31,w+.10,.12,.69,0,-.10);box(g,tileMat,0,2.81,.31,w+.15,.10,.72,0,-.10);
  }else if(form==='glass'){
   box(g,beam,display,2.57,.12,span+.12,.23,.12);box(g,tileMat,display,2.8,.22,span+.32,.12,.49,0,-.12);
  }else{
   box(g,beam,0,2.57,.19,w*.88,.13,.40);
   for(let i=0;i<4;i++)box(g,beam,door+(i-1.5)*.27,1.23,.13,.06,2.26,.07);
  }
  if(form==='inn'){ // Vertical sign on a post, large open entry court.
   box(g,beam,-w*.36,2.35,.30,.64,1.45,.13);plane(g,shopMat(t,k,true),-w*.36,2.35,.39,.56,1.33);
  }else if(form==='workshop'){
   box(g,beam,door,2.34,.26,.65,1.12,.10);plane(g,shopMat(t,k,true),door,2.34,.33,.51,1.01);
  }else{
   const sx=form==='market'?0:display,sw=form==='market'?w*.61:w*.42;
   box(g,beam,sx,3.02,.12,sw,.43,.10);plane(g,shopMat(t,k),sx,3.02,.19,sw-.10,.35);
  }
  if(!n||form==='eatery'||form==='inn'){
   for(let i=0;i<(form==='inn'?2:1);i++){
    const u=form==='inn'?(i?1:-1)*w*.24:door+.67;
    oval(g,form==='inn'?lampAmber:lampRed,u,2.33,.48,.20,.27,.18,0,0,10);
    rod(g,beam,[u,2.56,.48],[u,2.62,.48],.10,.10,7);
   }
  }
  goods(g,w,k,t,display,span*.89);
  if(form==='market'&&k%2===0)bonsai(g,-w*.43,.05,.40,0x778060);
  stats.shopTypes[district][type]=(stats.shopTypes[district][type]||0)+1;
  stats.shopFronts.push({district,type,form,m,side,width:w});
 }
 // R32 near facade layer: original 3D window relief, hooks, miniature
 // objects and grounded displays built as one baked batch per 36m zone.
 // Objects remain inside each frontage apron; no road, sidewalk or bay paint.
 function frontDetail(g,w,k,district,j,side){
  const n=district==='ninen',key=mixes[district][((j+(side>0?5:0))%mixes[district].length+mixes[district].length)%mixes[district].length], t=types[key],f=t.form;
  const door=f==='inn'?0:-w*.30,display=f==='inn'?0:w*.13,span=w*(f==='inn'?.72:f==='market'?.59:.49);
  const frame=n?woodGold:woodDark;
  // Recessed sill and masonry plinth are present on all doorways; the geometry
  // sits behind the accepted sidewalk edge at local z <= .70.
  box(g,n?0x9d8c72:0x74685a,0,.085,.22,w*.94,.16,.42);
  const dw=f==='inn'?w*.45:w*.25;
  for(let i of [-1,1])box(g,frame,door+i*dw*.5,1.20,.12,.09,2.30,.14);
  box(g,frame,door,2.43,.14,dw+.15,.14,.17);
  for(let i=0;i<4;i++)box(g,n?0x8a7157:0x614739,-w*.35+i*w*.23,2.72,.40,.06,.22,.25);
  // Ninen: shopfront mineral and craft details; Sannen: lanterned wood lattice.
  if(f==='glass'||f==='workshop'||f==='market'){
   box(g,frame,display,.30,.17,span+.18,.13,.27);
   if(key==='textile'||key==='sweets'||key==='incense'){
    const hs=[1.10,1.78],glass=0x937d61;
    for(let h of hs)box(g,frame,display,h,.16,span,.05,.09);
    // A pale reflected streak on the physical glazing, not a fake flat storefront.
    for(let i=0;i<2;i++)box(g,glass,display+span*(i-.5)*.65,1.92,.17,.035,.64,.014,0,0,-.21);
   }
   if(n&&key==='pottery'){
    // Four small kiln stamps, lower storage pottery, and rustic tray.
    const x=-w*.42;box(g,woodGold,x,.13,.32,.65,.20,.42);
    porcelain(g,x-.13,.24,.34,.13,.32,white);porcelain(g,x+.17,.24,.34,.11,.27,clay);
    for(let a=0;a<3;a++)box(g,0xa79a7a,display+(a-1)*.4,2.39,.22,.13,.17,.035);
   }
  }else{
   // Tea/inn/restaurant entries acquire timber lattice sidelights with
   // warm shoji panels (not painted symbols or fake geometry in traffic).
   const xx=f==='inn'?w*.33:w*.43;
   box(g,lampAmber,xx,1.47,.095,.43,1.44,.08);
   for(let i=0;i<3;i++)box(g,frame,xx+(i-1)*.15,1.47,.15,.04,1.44,.07);
   for(let i=0;i<4;i++)box(g,frame,xx,.93+i*.36,.15,.44,.045,.07);
   const x=f==='inn'?-w*.43:door-.47;
   box(g,iron,x,.72,.34,.09,1.14,.09);
   box(g,frame,x,.84,.35,.40,.53,.10,0,-.10);
   plane(g,shopMat(t,k,true),x,.84,.414,.31,.44,0,-.10);
  }
  // Discrete location-specific apron detail with alternating palette and form.
  const x=(k%2?-1:1)*w*.44;
  if(k%3===0&&f!=='inn'&&key!=='pottery')bonsai(g,x,.06,.37,n?0x849171:0x5c754f);
  if(k%3===1&&f!=='inn'){
   // Narrow cedar product crate and attached paper labels.
   box(g,woodGold,x,.24,.35,.40,.34,.42);
   for(let i=0;i<3;i++)box(g,white,x+(.12*i-.12),.25,.572,.085,.12,.012);
  }
  if(!n&&k%3===2&&f!=='inn'){
   rod(g,woodRed,[x,.13,.27],[x,.82,.27],.055,.055,6);
   oval(g,lampRed,x,.92,.27,.13,.18,.13,0,0,8);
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
   if(side<0&&(!safeLeft(q,a,3.0)||busClear(m,2.3)))continue;
   const key=a.name+':'+side+':'+j;
   if(registered.has(key))continue;registered.add(key);
   const lateral=side<0?left-.67:right+.67,e=coord(q,lateral);
   // routeLife expects world-z as negative s and local walking direction.
   // Follow the tangent, never a path from the shop across the road.
   const dx=-Math.sin(q.a),dz=-Math.cos(q.a);
   routeLife.registerLoopVisitor(e.x,e.y,-e.s,dx,dz,a.name==='ninen'?'r28Pottery':'r28Tea',(a.name==='ninen'?[1,1,0,3,0]:[2,3,0,2,1])[j%5],j*2+(side>0?1:0),{face:q.a+(side<0?PI/2:-PI/2),identityKey:key});
   if(a.name==='ninen')stats.ninenVisitors++;else stats.sannenVisitors++;
  }
  // Second, independent frontage lane on the real 2.9m stone apron.
  // Keep the old walking lane and original registration intact. These
  // narrower steps/visits are clustered near a sight, not ordinary road.
  const hotStep=5.45;for(let j=Math.max(1,Math.ceil((lo-2.7)/hotStep));j*hotStep+2.7<hi;j++){
   const m=j*hotStep+2.7,q=loopR26.point(m),a=area(q);if(!a)continue;
   if(side<0&&(!safeLeft(q,a,2.5)||busClear(m,2.5)))continue;
   const key=a.name+':hot:'+side+':'+j;if(registeredHot.has(key))continue;
   const lateral=side<0?left-1.76:right+1.76,e=coord(q,lateral);
   const dx=-Math.sin(q.a),dz=-Math.cos(q.a);
   if([-1,0,1].some(t=>{
     const x=e.x+dx*t*.68,z=-e.s+dz*t*.68;
     return roadPointClear(x,-z)||!r45Solid.walkerClear(x,e.y,z,.34);
   }))continue;
   const profiles=[32,25,34,4,10,13,35,15,33,5,12,36,19,20];
   routeLife.registerLoopVisitor(e.x,e.y,-e.s,dx,dz,a.name==='ninen'?'r28Pottery':'r28Tea',j%4,j*2+(side>0?1:0),{site:a.name,profile:profiles[(j+(side>0?5:0))%profiles.length],face:q.a+(side<0?PI/2:-PI/2),identityKey:key});
   registeredHot.add(key);
   const count=a.name==='ninen'?'r102NinenVisitors':'r102SannenVisitors';
   stats[count]=(stats[count]||0)+1;
  }
 }
 // R79: shared placement records drive both the distant silhouettes and
 // original detailed facades. No speculative buildings, shifted entrances
 // or duplicate registration: dimensions/offsets are precisely those of
 // the existing authored physical scene.
 function shopSpots(lo,hi,fn){
  for(const side of [-1,1])for(let j=Math.max(0,Math.ceil((lo-2.35)/shopPitch));j*shopPitch+2.35<hi;j++){
   const m=j*shopPitch+2.35,q=loopR26.point(m),a=area(q);if(!a)continue;
   const w=6.85+(j%4)*.14;
   if(side<0&&(!safeLeft(q,a,w*.5+.3)||busClear(m,w*.5+.3)))continue;
   const district=a.name,k=j+(side>0?(district==='ninen'?2:1):0);
   fn({m,q,w,district,k,j,side});
  }
 }
 function proxyRoof(g,h,w,d,form,v){
  // Same roof silhouette as the detailed shop, with only the large
  // planes/ridge instead of tile relief, furniture or repeated lattice.
  const roof=group(g,0,0,-d/2),mat=0x514b46;
  if(form==='workshop'){
   for(let side of [-1,1])grid(roof,mat,1,1,(u,t)=>[side*(w*.5+.20)*(1-t),h+.10+.90*t,(u-.5)*(d+.36)]);
   box(roof,0x403b39,0,h+1.02,0,.14,.12,d+.38);return;
  }
  const W=w+.42,D=d+.38,y=h+.03,rise=form==='inn'?1.13:.53+(v%4)*.15;
  for(let side of [-1,1]){
   grid(roof,mat,2,1,(u,t)=>[(u-.5)*W*(1-.55*t),y+rise*t+.145*Math.pow(Math.abs(2*u-1),4)*(1-t),side*D*.5*(1-.68*t)]);
   grid(roof,mat,2,1,(u,t)=>[side*W*.5*(1-.55*t),y+rise*t+.145*Math.pow(Math.abs(2*u-1),4)*(1-t),(u-.5)*D*(1-.68*t)]);
  }
  box(roof,0x403b39,0,y+rise-.01,0,W*.47,.10,D*.34);
 }
 function proxy(g,z,lo=z.lo,hi=z.hi){
  if(!context)return 0;init();let count=0;
  // Register the exact same deterministic sidewalk identities at the
  // silhouette stage instead of waiting for expensive detailed facades.
  // registerPeople de-duplicates by district/side/index when full arrives.
  for(const side of [-1,1])registerPeople(lo,hi,side);
  shopSpots(lo,hi,({q,w,district,k,j,side})=>{
   const p=faceGroup(g,q,side<0?frontL:frontR,side),{n,type,t,v,form,beam,wall,h}=shopLayout(k,district,j,side),d=4.65;
   // Wall/roof outlines and big openings preserve the rhythm, heights,
   // broad chromatic identity and street profile of the original row.
   box(p,0x9d8d78,0,-.17,-d/2,w,.34,d);
   box(p,wall,0,h*.5,-d/2,w,h,d);proxyRoof(p,h,w,d,form,v);
   box(p,beam,0,2.84,.08,w,.16,.18);
   const door=form==='inn'?0:-w*.30,display=form==='inn'?0:w*.13,span=w*(form==='inn'?.72:form==='market'?.59:.49);
   box(p,woodDark,door,1.25,.03,form==='inn'?w*.45:w*.25,2.33,.07);
   // A cheap baked facade should still present an open, stocked shop.
   // Two textured openings share the existing R36 atlas/material, not
   // extra detailed geometry or new downloads for distant shops.
   const ew=(form==='inn'?w*.45:w*.25)*.72;
   interiorPanel(p,door,1.13,.078,ew,1.97,type,true,false);stats.r101ProxyOpenings++;
   openBadge(p,door+ew*.42,1.43,.145);
   if(form!=='inn'){box(p,n?0x806f57:0x71573f,display,1.37,.04,span,2.20,.08);interiorPanel(p,display,1.38,.09,span-.15,2.02,type,false,false);stats.r101ProxyOpenings++;}
   stats.r101ProxyShops++;
   if(h>4.4)box(p,n?0x7a6a56:0xa98a5f,0,h-.82,.07,w*.82,1.06,.07);
   if(form==='market')box(p,t.color,display,2.55,.27,span+.12,.095,.62,0,-.16);
   else if(form==='inn'||form==='eatery'||form==='terrace')box(p,beam,0,2.72,.31,w+.10,.12,.69,0,-.10);
   count++;
  });
  // Keep Sannen's recognisable tiered roof on the horizon, in the same
  // location/scale and with the same silhouette as the near ornament.
  const q=loopR26.project(-115,286);
  if(q&&q.m>=lo&&q.m<hi){
   const mid=loopR26.point(q.m+54),e=coord(mid,17.6),g2=group(g,e.x,e.y,-e.s,mid.a-PI/2);g2.scale.y=1.22;
   box(g2,0x9a8c77,0,.19,0,5.65,.38,5.65);let y=.38;
   for(let tier=0;tier<5;tier++){
    const w=4.65-tier*.48,h=tier===0?2.68:1.87-tier*.09;
    box(g2,[0x5e342b,0x694135,0x4f2e29][tier%3],0,y+h*.5,0,w*.75,h,w*.75);
    // four broad planes reproduce the taper and cap without 8x4 roof meshes
    for(let side of [-1,1]){
     grid(g2,0x514b46,2,1,(u,v)=>[(u-.5)*(w+.62)*(1-.55*v),y+h+.54*v+.145*Math.pow(Math.abs(2*u-1),4)*(1-v),side*(w+.62)*.5*(1-.68*v)]);
     grid(g2,0x514b46,2,1,(u,v)=>[side*(w+.62)*.5*(1-.55*v),y+h+.54*v+.145*Math.pow(Math.abs(2*u-1),4)*(1-v),(u-.5)*(w+.62)*(1-.68*v)]);
    }
    y+=h+.48;
   }
   rod(g2,0x45453b,[0,y-.18,0],[0,y+1.34,0],.065,.025,5);count++;
  }
  return count;
 }
 // Expensive storefronts are constructed one at a time while the
 // already-drawn silhouette remains on screen. The completed batch is
 // compacted only once; the near-detail and pavement bakes are separate
 // jobs. No partially constructed fascia is ever attached visibly.
 function prepareBuild(g,z,lo=z.lo,hi=z.hi,shopLayer=g){
  if(built.has(z)||!context)return [];
  built.add(z);init();stats.zones++;
  let detail=null,detailCount=0;const jobs=[];
  jobs.push(()=>{
   for(const side of [-1,1]){
    for(let m=lo;m<hi-.025;m+=3){const end=Math.min(hi,m+3),q=loopR26.point((m+end)*.5),a=area(q);
     if(a&&(side>0||safeLeft(q,a,2.0)&&!busClear((m+end)*.5,1.5)))stonePath(g,m,end,side,a);}
    registerPeople(lo,hi,side);
   }
  });
  shopSpots(lo,hi,({q,w,district,k,j,side,m})=>jobs.push(()=>{
   const p=faceGroup(shopLayer,q,side<0?frontL:frontR,side);
   if(!detail){detail=group(scene);detail.visible=false;}
   frontDetail(faceGroup(detail,q,side<0?frontL:frontR,side),w,k,district,j,side);detailCount++;
   shop(p,w,k,district,j,side,m);stats[district]++;
  }));
  const q=loopR26.project(-115,286);
  if(q&&q.m>=lo&&q.m<hi)jobs.push(()=>pagoda(shopLayer,loopR26.point(q.m+54)));
  jobs.push(()=>{
   if(!detail)return;
   bake(detail);detail.visible=false;detail.name='r79-commercial-near-detail-'+z.lo;
   for(const child of detail.children){child.castShadow=false;child.receiveShadow=true;stats.r32DetailTriangles+=(child.geometry?.index?.count||0)/3;}
   nearDetail.set(z,{g:detail,count:detailCount,fade:r79StreamFade.prepare(detail)});stats.r32DetailZones++;stats.r32DetailShops+=detailCount;
  });
  return jobs;
 }
 // Retained for tooling and diagnostic callers; the runtime always runs
 // prepareBuild() work in separate frames through the common budget.
 function build(g,z,lo=z.lo,hi=z.hi,shopLayer=g){
  for(const job of prepareBuild(g,z,lo,hi,shopLayer))job();
 }
 function update(p,dt){
  if(!lampAmber)return;
  stats.r32ActiveZones=0;stats.r32ActiveShops=0;const budget=typeof r97SceneBudget==='function'?r97SceneBudget():0;const maxDist=typeof qualityMode!=='undefined'&&qualityMode==='high'&&budget===0?46:budget>=2?25:32;
  for(const [z,d] of nearDetail){const dist=Math.hypot(p.x-z.mid.x,p.s-z.mid.s),alpha=(z.full?ease(z.reveal):0)*ease((maxDist+11-dist)/19);
   r79StreamFade.set(d.fade,0,alpha);if(d.g.visible){stats.r32ActiveZones++;stats.r32ActiveShops+=d.count;}}
  if(!stockBound&&typeof gionShopLife!=='undefined'){
   const map=gionShopLife.sharedStockMaterial?.()?.map;
   if(map&&gionShopLife.state.stockReady){photo.map=map;photo.emissiveMap=map;photo.color.setHex(0xffffff);photo.needsUpdate=true;stockBound=true;}
  }
  const power=typeof streetAtmosR15!=='undefined'?streetAtmosR15.brightness():(currentAtmos==='dusk'?1:currentAtmos==='sunset'?.4:0);
  lampAmber.emissiveIntensity=.24+power*.94;lampRed.emissiveIntensity=.08+power*.79;photo.emissiveIntensity=.20+power*.40;interior.emissiveIntensity=.30+power*.58;if(openSign)openSign.emissiveIntensity=.22+power*.45;
  if(typeof seasonR21!=='undefined'&&seasonR21.id!==lastSeason){
   lastSeason=seasonR21.id;seasonR21.surface?.(stoneWarm,originalWarm,.40);seasonR21.surface?.(stoneDark,originalDark,.39);
  }
 }
 return {build,prepareBuild,proxy,update,stats,sharedStockFallback,sharedInteriorFallback,get registeredVisitors(){return registered.size;},get registeredHotVisitors(){return registeredHot.size;}};
})();
