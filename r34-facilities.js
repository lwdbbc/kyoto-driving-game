'use strict';
// R34 public amenities behind the two existing return-route parking lots.
// All solid objects begin OUTSIDE loopR26.lotContains(), never affect the
// old drive mask, traffic, parking paths or number of sightseeing sites.
const r34Facilities=(()=>{
 const nodes=new Map(),building=new Map(),failed=new Set(),signMats=[],footprints=[],stats={built:0,active:0,drawMeshes:0,triangles:0,lightPools:0,errors:0,sites:{}};
 let lampMat=null,lastPower=-1,basicSigns=new Map();
 const inkDark=0x3b332a,timber=0x664b35,white=0xf3e7cf,stone=0x908a7c,red=0x8e4035,blue=0x355d70,green=0x4c6657;
 function grade(x){return gradeY(-x);}
 function markFoot(b,name,x0,x1,s0,s1){
  // Conservative world-space rectangles for QA; all solids must be >=16.2m
  // beyond the route reference line, whose drivable lot ends at +16m.
  footprints.push({id:b.id,name,x0:b.x+x0,x1:b.x+x1,s0:loopR26.siteS(b.id)+s0,s1:loopR26.siteS(b.id)+s1});
 }
 function setGround(g,b,x0,x1,s0,s1,col,h){
  const z=loopR26.siteS(b.id);
  grid(g,col,Math.max(1,Math.ceil((x1-x0)/1.4)),Math.max(1,Math.ceil((s1-s0)/1.3)),(u,v)=>{
   const x=b.x+mix(x0,x1,u),s=z+mix(s0,s1,v),height=typeof h==='function'?h(v):h;
   return [x,grade(x)+height,-s];
  });
 }
 function at(g,b,dx,s,ry=0,h=.16){
  const x=b.x+dx;return group(g,x,grade(x)+h,-(loopR26.siteS(b.id)+s),ry);
 }
 function signMaterial(cv,glow=false){
  const map=texture(cv);
  const m=new T.MeshStandardMaterial({map,color:0xffffff,side:T.DoubleSide,roughness:.85,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.045});
  if(glow)signMats.push(m);return m;
 }
 function plaque(key,text,bg='#234d48',fg='#fff1d6',sub=''){
  if(basicSigns.has(key))return basicSigns.get(key);
  const cv=canvas(/info|vendor/.test(key)?1024:512,148,(a,w,h)=>{
   a.fillStyle=bg;a.fillRect(0,0,w,h);a.strokeStyle='#d6bd83';a.lineWidth=4;a.strokeRect(7,7,w-14,h-14);
   a.fillStyle=fg;a.textAlign='center';a.textBaseline='middle';
   a.font='bold '+(sub?54:70)+'px sans-serif';a.fillText(text,w/2,sub?52:76,w-25);
   if(sub){a.font='bold 31px sans-serif';a.fillText(sub,w/2,109,w-30);}
  });
  const mat=signMaterial(cv,true);basicSigns.set(key,mat);return mat;
 }
 function mapPanel(b,ninen){
  const key=b.id+'map';if(basicSigns.has(key))return basicSigns.get(key);
  const cv=canvas(768,448,(a,w,h)=>{
   a.fillStyle='#f4e9d1';a.fillRect(0,0,w,h);a.fillStyle=ninen?'#33586c':'#73473b';a.fillRect(0,0,w,76);
   a.fillStyle='#fff5da';a.textAlign='center';a.font='bold 39px sans-serif';a.fillText((ninen?'二年坂·三年坂':'高台寺')+'　観光案内',w/2,53);
   // Actual in-game routing, schematic only; not a claim of real-world
   // tourist routes, opening hours or live availability.
   const route=(pts,col)=>{a.strokeStyle=col;a.lineWidth=14;a.lineCap='round';a.lineJoin='round';a.beginPath();pts.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));a.stroke();};
   // Real topology: A→B original (gold), A↔B new (teal), one shared
   // bidirectional B-C terminal branch. Return from C must pass B again.
   route([[75,220],[75,145],[555,145],[555,220]],'#cda976');
   route([[75,220],[75,315],[555,315],[555,220]],'#688d81');
   route([[555,220],[692,220]],'#718b91');
   const points=[[75,220,'A 起点',75,249],[315,145,'八幡神社',315,125],[555,220,'B',555,201],[692,220,'清水寺 C',692,249],[438,315,'二年坂·三年坂',438,351],[215,315,'高台寺',215,351]];
   for(const [x,y,t,tx,ty] of points){
    const here=t===b.name;a.fillStyle=here?'#a84438':'#41645b';a.beginPath();a.arc(x,y,here?15:9,0,Math.PI*2);a.fill();a.fillStyle=here?'#a84438':'#2e403a';a.font='bold 25px sans-serif';
    a.fillText(t,tx,ty,140);
    if(here){a.fillStyle='#a84438';a.font='bold 27px sans-serif';a.fillText('現在地 P',x,y-23,155);}
   }
   a.fillStyle='#937445';a.font='20px sans-serif';a.fillText('原ルート',259,170);
   a.fillStyle='#426e64';a.fillText('新ルート（双方向）',347,285);
   a.font='bold 25px sans-serif';a.fillStyle='#35584d';a.fillText('駐車区画 → 休憩・案内 → 散策',w/2,410);
   a.font='16px sans-serif';a.fillText('ゲーム内案内図 / NOT TO SCALE',w/2,436);
  });
  const mat=signMaterial(cv,false);basicSigns.set(key,mat);return mat;
 }
 function postSign(g,b,dx,s,ry){
  markFoot(b,'P-wayfinding',dx-.35,dx+.35,s-.35,s+.35);
  const o=at(g,b,dx,s,ry);
  box(o,stone,0,.12,0,.47,.24,.47);
  r45SolidPost(o,0,0,0,.235,"sign");
  rod(o,timber,[0,.24,0],[0,3.12,0],.095,.085,8);
  box(o,inkDark,0,2.55,0,2.65,.95,.12);
  const m=plaque(b.id+'p','P　駐車場','#285c67','#fff6d9',b.name+'　¥'+b.rate+'/回');
  // Front for approaching cars, the back is a genuine second sign face.
  plane(o,m,0,2.55,.067,2.56,.86);
  plane(o,m,0,2.55,-.067,2.56,.86,PI);
  box(o,inkDark,0,1.92,0,2.20,.34,.09);
  const dir=plaque(b.id+'walk','観光案内','#eee2c6','#4a5845','駐車後は徒歩で');
  plane(o,dir,0,1.92,.055,2.11,.31);plane(o,dir,0,1.92,-.055,2.11,.31,PI);
 }
 function lantern(g,x,y,z,shape='wood'){
  r45SolidPost(g,x,y,z,shape==='stone'?.25:.15,'lamp');
  if(shape==='stone'){
   box(g,0x888477,x,y+.17,z,.52,.34,.52);
   box(g,0x9a9585,x,y+.57,z,.18,.68,.18);
   box(g,0x928c7d,x,y+.94,z,.42,.12,.42);
   box(g,lampMat,x,y+1.12,z,.31,.34,.31);
   for(const q of [-1,1])for(const r of [-1,1])box(g,stone,x+q*.18,y+1.13,z+r*.18,.055,.39,.055);
   box(g,0x64685d,x,y+1.36,z,.49,.12,.49);
   mesh(g,new T.ConeGeometry(.34,.22,4),stone,x,y+1.53,z).rotation.y=PI/4;
  }else{
   box(g,stone,x,y+.09,z,.30,.18,.30);
   rod(g,timber,[x,y+.18,z],[x,y+1.83,z],.061,.061,7);
   box(g,inkDark,x,y+1.90,z,.39,.12,.37);
   box(g,lampMat,x,y+2.12,z,.30,.36,.30);
   for(const q of [-1,1])for(const r of [-1,1])box(g,timber,x+q*.17,y+2.12,z+r*.17,.04,.40,.04);
   mesh(g,new T.ConeGeometry(.31,.25,4),inkDark,x,y+2.43,z).rotation.y=PI/4;
  }
 }
 function tiledRoof(g,w,d,y,rise,col){
  // Low-polygon actual gable and tiles; dark ridge and visible eave lip.
  for(const side of [-1,1]){
   grid(g,tileMat,12,5,(u,v)=>[(u-.5)*w,y+rise*(1-v)+.06*Math.pow(Math.abs(2*u-1),3)*v,side*v*d*.5]);
   box(g,col,0,y-.02,side*d*.50,w,.13,.18);
   for(let i=-7;i<=7;i++){
    const x=i*w/15;
    rod(g,col,[x,y+rise+.035,0],[x,y+.055,side*d*.50],.036,.042,6);
   }
  }
  rod(g,col,[-w*.49,y+rise+.075,0],[w*.49,y+rise+.075,0],.105,.105,8);
 }
 function bench(g,x,y,z,wood=timber,back=true,w=1.72){
  r45Solid.fixture(g,x,y,z,w,.50,"bench");
  for(let k=0;k<3;k++)box(g,wood,x,y+.46,z+(k-1)*.13,w,.075,.11);
  for(const d of [-1,1]){
   box(g,inkDark,x+d*w*.37,y+.23,z,.09,.46,.36);
   if(back)box(g,inkDark,x+d*w*.37,y+.68,z-.19,.06,.66,.06);
  }
  if(back)for(let i=0;i<2;i++)box(g,wood,x,y+.77+i*.105,z-.17,w,.075,.045);
 }
 function planter(g,x,z,col=0x6d8061){
  r45Solid.fixture(g,x,0,z,.76,.70,"planter");
  box(g,stone,x,.18,z,.76,.36,.70);
  box(g,0x514137,x,.37,z,.67,.06,.62);
  for(let k=0;k<5;k++)oval(g,col,x+(k%2-.5)*.40,.53+(k%3)*.075,z+(k%3-1)*.16,.21,.17,.21,0,0,6);
 }
 function pavilion(g,b,ninen){
  const w=7.8,d=4.1;
  // Gently graded foundation, open face toward the parking apron.
  markFoot(b,'visitor-pavilion',-4.2,4.2,19.25,25.3);
  const q=at(g,b,0,22.3);
  box(q,ninen?stone:0x746354,0,-.01,0,w+.22,.36,d+.15);
  box(q,ninen?0xb2a895:0x9a7c59,0,.17,0,w,.09,d);
  for(const x of [-3.65,3.65])for(const z of [-1.85,1.85]){
   box(q,ninen?timber:inkDark,x,1.62,z,.17,2.91,.17);
   box(q,stone,x,.30,z,.31,.25,.31);r45SolidPost(q,x,0,z,.22,"shelter post");
  }
  // Rear wall and side lattice establish a shelter, not a carport.
  box(q,ninen?white:0x6d4639,0,1.48,-1.93,w-.45,2.46,.14);
  r45Solid.fixture(q,0,0,-1.93,w-.45,.14,"wall");
  for(const side of [-1,1]){
   box(q,ninen?white:0x8a5b46,side*3.62,.72,-.9,.14,1.0,1.8);
   r45Solid.fixture(q,side*3.62,0,-.9,.14,1.8,"wall");
   for(let i=0;i<7;i++)box(q,ninen?timber:inkDark,side*3.62,1.77,-1.74+i*.26,.075,1.12,.065);
   box(q,inkDark,side*3.62,2.36,-.91,.13,.12,1.8);
  }
  for(const z of [-1.92,1.92])box(q,ninen?timber:inkDark,0,2.98,z,w+.06,.19,.18);
  tiledRoof(q,w+.74,d+.70,3.06,.73,ninen?0x484e4c:0x3e3731);
  // Kōsatsu-style large placard, approachable from both sides; not a
  // real-world address or claimed live map.
  box(q,inkDark,0,2.76,2.09,6.58,.66,.15);
  plane(q,plaque(b.id+'info',b.name+'　観光案内',ninen?'#31596b':'#694137','#fff2d5',ninen?'NINENZAKA · SANNENZAKA':'KODAIJI  ·  REST & INFO'),0,2.76,2.18,6.46,.58);
  box(q,timber,0,1.57,-1.77,3.9,2.10,.10);
  plane(q,mapPanel(b,ninen),0,1.57,-1.70,3.72,1.94);
  bench(q,-2.42,.18,-.65,ninen?0x907754:0x9c5540,true,1.6);
  bench(q,2.42,.18,-.65,ninen?0x907754:0x9c5540,true,1.6);
  for(const x of [-2.8,2.8]){box(q,lampMat,x,2.75,1.58,.28,.18,.28);box(q,inkDark,x,2.89,1.58,.31,.10,.31);}
  if(ninen){
   for(const x of [-3.1,3.1]){
    // Large visible blue/ivory pottery motif, distinct from tea terrace.
    rod(q,0xbccace,[x,.21,1.08],[x,.42,1.08],.20,.34,10);
    rod(q,0xe9e0c9,[x,.42,1.08],[x,.76,1.08],.34,.38,10);
    rod(q,blue,[x,.56,1.08],[x,.61,1.08],.36,.37,10);
    rod(q,0xe9e0c9,[x,.76,1.08],[x,.95,1.08],.38,.17,10);
    rod(q,blue,[x,.95,1.08],[x,1.02,1.08],.17,.20,10);
   }
  }else{
   // Red lattice trim and a simple tea-district resting table.
   for(let x=-3.1;x<=3.1;x+=.52)box(q,red,x,2.96,2.12,.18,.24,.12);
   box(q,timber,0,.87,.70,1.30,.11,.68);
   for(const x of [-.45,.45])box(q,inkDark,x,.50,.70,.12,.72,.46);
   bench(q,0,.18,1.42,0x9a5440,false,1.22);
  }
 }
 function publicWC(g,b){
  markFoot(b,'wc-facade',6.5,14.7,20.65,26.4);
  const q=at(g,b,10.6,23.55),w=6.1,d=3.85;
  r45Solid.building(q,0,0,0,w+.26,d+.26);
  box(q,0x9b9687,0,.02,0,w+.26,.34,d+.26);
  box(q,0xeee3cd,0,1.57,0,w,2.80,d);
  box(q,0x746b59,0,.46,d*.5+.015,w,.54,.08);
  for(const x of [-2.9,-.98,.98,2.9])box(q,timber,x,1.55,d*.5+.07,.14,2.78,.15);
  for(const x of [-1.95,0,1.95]){
   box(q,inkDark,x,1.23,d*.5+.08,1.32,1.93,.095);
   for(let i=0;i<5;i++)box(q,timber,x+(i-2)*.21,1.25,d*.5+.14,.045,1.79,.05);
   const signs=[['男','MEN'],['♿','ACCESS'],['女','WOMEN']],i=Math.round(x/1.95)+1;
   plane(q,plaque('wc-'+i,signs[i][0],'#3b6669','#fff4d9',signs[i][1]),x,2.37,d*.5+.14,1.06,.40);
  }
  tiledRoof(q,w+.6,d+.74,3.02,.59,0x444945);
  box(q,inkDark,0,2.82,d*.5+.26,4.0,.44,.11);
  plane(q,plaque('wc','お手洗い','#31576a','#f9f4d7','WC'),0,2.82,d*.5+.322,3.90,.39);
  for(const x of [-2.7,2.7]){box(q,lampMat,x,2.50,d*.5+.23,.22,.29,.15);}
 }
 function bike(g,x,z,col,ry=0){
  const p=group(g,x,0,z,ry),r=.33;
  for(const u of [-.66,.66]){
   ring(p,0x292d2c,u,r,0,r,.032,0,0,18);
   ring(p,0xb4bab6,u,r,0,r*.86,.012,0,0,16);
   for(let i=0;i<6;i++){const a=i*PI/3;rod(p,0xa8aaa7,[u,r,0],[u+.27*cos(a),r+.27*sin(a),0],.006,.006,5);}
  }
  const A=[-.66,r,0],B=[-.09,.50,0],C=[-.25,.91,0],D=[.43,.83,0],E=[.66,r,0];
  for(const [a,b] of [[A,B],[A,C],[B,C],[C,D],[B,D],[D,E]])rod(p,col,a,b,.021,.021,6);
  rod(p,0x9ba49f,[.43,.83,0],[.51,1.04,0],.018,.018,6);
  rod(p,0x9ba49f,[.51,1.04,-.20],[.51,1.04,.20],.018,.018,6);
  box(p,0x292b2a,-.24,.94,0,.23,.055,.12);
 }
 function bicycleArea(g,b,ninen){
  markFoot(b,'bicycle-racks',-17.15,-7.7,18.6,23.2);
  const q=at(g,b,-12.6,20.7);
  // Low metal U-stands, parked bicycles, and an identifiable parking sign.
  for(let i=0;i<4;i++){
   const x=(i-1.5)*1.6;
   for(const z of [-.38,.38])rod(q,0x7a827c,[x,0,z],[x,.54,z],.036,.036,6);
   rod(q,0x7a827c,[x,.54,-.38],[x,.54,.38],.036,.036,6);
   if(i<3)bike(q,x-.28,.03,[0x466e83,0x76534a,0x617854][i],PI/2+.13*i);
  }
  rod(q,timber,[-3.75,0,-1.28],[-3.75,1.85,-1.28],.065,.055,7);
  plane(q,plaque('bicycle','駐輪場','#244b53','#fff2d9','BICYCLE'),-3.75,1.66,-1.24,1.70,.54);
  bench(q,2.35,0,-1.25,ninen?0x927a5c:0x91563c,true,1.3);
 }
 function recycle(g,b,dx,s){
  markFoot(b,'sort-bins',dx-1.45,dx+1.45,s-.5,s+.55);
  const q=at(g,b,dx,s);
  for(let i=0;i<3;i++){
   const x=(i-1)*.76,col=[0x54715f,0x546c8a,0x8c8c78][i];
   box(q,0x373c38,x,.11,0,.62,.22,.49);
   box(q,col,x,.52,0,.58,.69,.45);
   box(q,0x27372e,x,.78,.24,.41,.13,.036);
   box(q,col,x,.93,0,.61,.11,.48);
   const txt=['ごみ','びん','缶'][i],m=plaque('bin'+i,txt,'#e9e3cf','#415148');
   plane(q,m,x,.52,.24,.47,.20);
  }
 }
 function vending(g,b){
  markFoot(b,'vending-shelter',7.2,14.2,20.4,25.3);
  const q=at(g,b,10.6,22.8);
  box(q,0x9d8b72,0,.03,0,6.10,.34,3.90);
  box(q,0x6e4a38,0,1.42,-1.66,5.8,2.45,.11);
  r45Solid.fixture(q,0,0,-1.66,5.8,.11,"wall");
  for(const x of [-2.83,2.83])for(const z of [-1.63,1.63]){box(q,inkDark,x,1.53,z,.14,2.75,.14);r45SolidPost(q,x,0,z,.11,"shelter post");}
  tiledRoof(q,6.48,4.08,2.95,.55,inkDark);
  box(q,inkDark,0,2.66,1.78,5.4,.54,.13);
  plane(q,plaque('vendor','自動販売機','#6e4034','#fff4d6','飲み物 · DRINKS'),0,2.66,1.86,5.28,.48);
  for(const x of [-.78,.78]){
   const co=x<0?0xc4beaa:0x57705d;
   r45Solid.fixture(q,x,0,-.38,1.05,.66,'vending');
   box(q,co,x,1.18,-.38,1.04,1.98,.64);
   box(q,0x2f3737,x,1.42,-.045,.86,1.05,.032);
   for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    const c=[0x86b06e,0xf2dd9b,0x7b95ad,0xd17c69,0xe5e5d6][(i+j)%5];
    box(q,c,x+(i-2)*.15,1.1+j*.30,-.021,.101,.20,.040);
   }
   box(q,inkDark,x,.51,-.019,.62,.23,.03);
   box(q,lampMat,x,2.08,-.02,.84,.10,.035);
  }
  bench(q,-2.16,.19,.63,red,true,1.12);
  planter(q,2.25,.8,0x687b5a);
 }
 function parasolRest(g,b){
  markFoot(b,'red-parasol-rest',-16.9,-7.75,19.25,23.6);
  const q=at(g,b,-12.3,21.25);
  rod(q,timber,[0,0,0],[0,2.69,0],.045,.045,7);
  mesh(q,new T.ConeGeometry(1.38,.39,20),0xb4493e,0,2.57,0);
  for(let i=0;i<10;i++){const a=i*PI/5;rod(q,0x8e3d35,[0,2.74,0],[1.37*cos(a),2.39,1.37*sin(a)],.013,.013,5);}
  box(q,0x754d37,0,.86,0,1.27,.10,.76);
  box(q,timber,0,.45,0,.13,.85,.15);
  bench(q,0,0,.91,red,false,1.26);bench(q,0,0,-.91,red,true,1.26);
  planter(q,-2.15,.45,0x617b54);planter(q,2.15,.45,0x617b54);
  rod(q,timber,[-3.1,0,-1.0],[-3.1,1.9,-1.0],.058,.058,7);
  plane(q,plaque('rest','休憩所','#75483e','#fff3cf','REST AREA'),-3.1,1.65,-.96,1.85,.54);
 }
 function build(b){
  if(nodes.has(b.id)||failed.has(b.id)||!context)return;
  const ninen=b.id==='ninen',g=group(scene);building.set(b.id,g);g.name='r34-facilities-'+b.id;
  if(!lampMat)lampMat=new T.MeshStandardMaterial({color:0xf4d8a0,emissive:0xffc66a,emissiveIntensity:.09,roughness:.77});
  // Real public space beyond the driveable apron, a short pedestrian
  // ramp, central break in the low curb and a marked walkway (no barrier).
  setGround(g,b,-18.4,18.4,16.23,27.4,ninen?0xa9a093:0x9f8872,.16);
  setGround(g,b,-1.8,1.8,15.85,16.65,ninen?0xb3aa9b:0xb5a28d,v=>mix(.058,.16,v));
  for(const [a,c] of [[-18.35,-1.9],[1.9,18.35]]){
   markFoot(b,'rear-pedestrian-curb',a,c,16.30,16.72);
   setGround(g,b,a,c,16.30,16.72,0xc0b5a4,.235);
  }
  // Physical low retaining edge at rear (far outside driving limits).
  setGround(g,b,-18.6,18.6,27.37,27.70,0x8a8579,.25);
  for(let j=-17;j<18;j+=1.5){
   const x=b.x+j;box(g,0x9f9380,x,grade(x)-.035,-(loopR26.siteS(b.id)+27.52),1.48,.50,.24);
  }
  markFoot(b,'rear-retaining-edge',-18.6,18.6,27.35,27.75);
  // Score-only pavement lines, separated from the actual yellow bay.
  for(let x=-1.5;x<=1.5;x+=.6)setGround(g,b,x-.17,x+.17,16.62,18.03,0xf0dfba,.175);
  const guide=at(g,b,0,17.9,0,.18);floor(guide,plaque('walk','歩行者','#ddd0b5','#4e5849','WALK'),0,.002,0,2.30,.80);
  postSign(g,b,-15.5,17.4,PI/2);postSign(g,b,15.5,17.4,-PI/2);
  pavilion(g,b,ninen);
  if(ninen){publicWC(g,b);bicycleArea(g,b,true);recycle(g,b,6.1,18.8);}
  else{parasolRest(g,b);vending(g,b);recycle(g,b,6.2,18.8);}
  // A few low lanterns and two night ground pools; no new real lights or
  // shadow maps. Each site remains a single bounded static material batch.
  for(const x of [-5.4,5.4]){
   markFoot(b,'lantern',x-.35,x+.35,18.1,18.9);
   const p=at(g,b,x,18.5);lantern(p,0,0,0,ninen?'stone':'wood');
  }
  bake(g);let triangles=0,meshes=0;
  for(const o of g.children)if(o.isMesh){o.castShadow=false;o.receiveShadow=true;meshes++;triangles+=(o.geometry.index?.count||0)/3;}
  nodes.set(b.id,g);building.delete(b.id);stats.built++;stats.drawMeshes+=meshes;stats.triangles+=triangles;
  for(const x of [-5.4,5.4]){const wx=b.x+x,ws=loopR26.siteS(b.id)+18.5;if(typeof nightR19!=='undefined'){nightR19.register(wx,grade(wx)+.185,-ws,4.25,4.00,0,incline(-wx));stats.lightPools++;}}
  stats.sites[b.id]={drawMeshes:meshes,triangles,rate:b.rate,publicFacilities:ninen?['info','shelter','wc-display','bicycle-racks','recycle','benches','parking-signs']:['info','rest-pavilion','parasol-seating','drinks-vending-display','recycle','benches','parking-signs']};
 }
 function update(p){
  if(!context||!startupR20.allowed)return;
  stats.active=0;
  for(const id of ['ninen','sannen']){
   const b=spotBy(id),dist=Math.hypot(p.x-b.x,p.s-b.s);let g=nodes.get(id);
   if(dist<100&&!g&&!failed.has(id)&&r43Budget.claim('site facilities')){
    try{build(b);g=nodes.get(id);}catch(e){
     // Never retry partial geometry every frame. Preserve a minimal road-
     // visible P sign outside the driving apron if the plaza cannot build.
     const partial=building.get(id);if(partial){scene.remove(partial);partial.clear();building.delete(id);}
     failed.add(id);stats.errors++;console.warn('R34 facilities fallback',id,e);
     for(let i=footprints.length-1;i>=0;i--)if(footprints[i].id===id)footprints.splice(i,1);
     const fallback=group(scene),x=b.x-13,s=loopR26.siteS(id)+17.7;
     siteBoard(fallback,x,grade(x)+.16,-s,0,'P　'+b.name+'　¥'+b.rate,4.8);
     nodes.set(id,fallback);g=fallback;stats.sites[id]={fallback:true};
    }
   }
   if(g){g.visible=dist<(g.visible?108:95);if(g.visible)stats.active++;}
  }
  if(lampMat){
   const power=typeof streetAtmosR15!=='undefined'?streetAtmosR15.brightness():(currentAtmos==='dusk'?1:0);
   if(abs(lastPower-power)>.008){lastPower=power;lampMat.emissiveIntensity=.10+power*1.70;for(const m of signMats)m.emissiveIntensity=.045+power*.46;}
  }
 }
 return {update,stats,footprints};
})();
