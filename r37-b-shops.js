'use strict';
// R37: eight individual merchants beside real junction B. No roads, collision
// predicates, signals, parking, traffic, route traces or pedestrian rigs changed.
// Local positive Z faces the road. All building/prop footprints are surveyed
// against roadPointClear before construction, with a conservative extra margin.
const r37BShops=(()=>{
 const specs=[
  {id:'gofuku',name:'染乃屋',kind:'呉服・和服',x:-682,s:294.6,a:0,w:8.2,d:4.8,h:5.95,wall:0xe2d5bb,frame:0x634737,tone:0x78455f,roof:'machi'},
  {id:'nail',name:'爪彩',kind:'ネイル・美甲',x:-718,s:294.6,a:0,w:7.15,d:4.2,h:3.55,wall:0xece0d8,frame:0x78656b,tone:0xb98790,roof:'flat'},
  {id:'bread',name:'朝麦',kind:'パン工房',x:-674.5,s:246.5,a:PI,w:7.65,d:4.65,h:4.25,wall:0xaf7860,frame:0x6d4834,tone:0x956846,roof:'gable'},
  {id:'flowers',name:'花こよみ',kind:'花屋',x:-718,s:246.5,a:PI,w:7.4,d:4.1,h:3.1,wall:0x8a9a7b,frame:0x4d6047,tone:0x586f4d,roof:'shed'},
  {id:'books',name:'竹紙堂',kind:'本と文具',x:-713.7,s:305.2,a:PI/2,w:7.05,d:4.85,h:6.2,wall:0x9d896f,frame:0x463a30,tone:0x465b60,roof:'tall'},
  {id:'noodle',name:'山吹庵',kind:'蕎麦・うどん',x:-686.5,s:305.6,a:-PI/2,w:7.25,d:4.20,h:3.7,wall:0x79513c,frame:0x362a23,tone:0x9b4938,roof:'low'},
  {id:'ceramic',name:'陶雨',kind:'京焼・器',x:-713.7,s:232,a:PI/2,w:7.65,d:4.25,h:4.7,wall:0xd5c9ac,frame:0x63716c,tone:0x466c83,roof:'asym'},
  {id:'pharmacy',name:'青葉薬房',kind:'薬局・生活用品',x:-686.5,s:228,a:-PI/2,w:6.85,d:4.0,h:3.85,wall:0xd4dfd4,frame:0x416a66,tone:0x39736d,roof:'step'}
 ];
 const stats={built:0,visible:0,near:0,rejected:[],footprints:[],types:[],triangles:0,detailTriangles:0,drawMeshes:0,detailMeshes:0,bufferSamples:0,roadHits:0,pagodaHits:0,walkwayPatches:0,walkwayRejected:0};
 const groups=[],detailGroups=[];
 let cursor=0,plazasReady=false,surveyed=false;
 let root=null,signMat=null,bannerMat=null,windowMat=null,lampMat=null,facadeMat=null,groundMat=null,lastPower=-1;
 const wood=0x624a36,dark=0x342b25,cream=0xe9d9b7,stone=0x988d7e;
 const hex=c=>'#'+c.toString(16).padStart(6,'0');
 function world(b,u,z){return {x:b.x+u*cos(b.a)+z*sin(b.a),s:b.s+u*sin(b.a)-z*cos(b.a)};}
 function footprint(b){
  // Bounding rectangle includes every roof eave, display prop and porch,
  // plus 0.65m extra horizontal clearance from drivable road geometry.
  const r={id:b.id,u0:-b.w*.5-.95,u1:b.w*.5+.95,z0:-b.d-.95,z1:1.35};
  let corners=[world(b,r.u0,r.z0),world(b,r.u0,r.z1),world(b,r.u1,r.z0),world(b,r.u1,r.z1)];
  let x0=min(...corners.map(p=>p.x)),x1=max(...corners.map(p=>p.x)),s0=min(...corners.map(p=>p.s)),s1=max(...corners.map(p=>p.s));
  return {...r,x0,x1,s0,s1};
 }
 function survey(){if(surveyed)return;surveyed=true;for(const b of specs)stats.footprints.push(footprint(b));}
 function safe(b){
  const r=stats.footprints.find(o=>o.id===b.id),{x0,x1,s0,s1}=r;
  // Original scenic five-storey pagoda at hill d=689 has first eave
  // radius 7*.87 =6.09m. It is NOT included in the drive mask. Preserve
  // this whole historic scenery silhouette and a small extra setback.
  const towerS=centerS(689)-29,nearX=sat(-689,x0,x1),nearS=sat(towerS,s0,s1);
  if(abs(nearX+689)<6.85&&abs(nearS-towerS)<6.85){stats.pagodaHits++;return false;}

  for(let u=r.u0;u<=r.u1+.001;u+=.34)for(let z=r.z0;z<=r.z1+.001;z+=.34){
   const p=world(b,u,z);stats.bufferSamples++;
   if(roadPointClear(p.x,p.s)){stats.roadHits++;return false;}
  }
  return true;
 }
 function init(){
  lampMat=new T.MeshStandardMaterial({color:0xffc988,emissive:0xffb76a,emissiveIntensity:.20,roughness:.70,side:T.DoubleSide});
  const make=(cv,em)=>{const map=texture(cv);return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:em,color:0xffffff,emissiveIntensity:.09,roughness:.85,side:T.DoubleSide});};
  // One shared sign atlas: different script, palette, title and typography
  // for every merchant, no fictional brand or existing external image.
  signMat=make(canvas(1024,512,(c)=>{
   specs.forEach((b,i)=>{
    c.save();c.translate(i%4*256,Math.floor(i/4)*256);c.fillStyle=hex(b.tone);c.fillRect(0,0,256,256);
    c.strokeStyle=i===1||i===7?'#fcf6ee':'#d5c19c';c.lineWidth=i===4?3:5;c.strokeRect(10,10,236,236);
    c.fillStyle=i===1?'#fff9f6':'#fff1d5';c.textAlign='center';c.textBaseline='middle';
    c.font=(i===1||i===7?'bold 66px sans-serif':'bold 72px serif');c.fillText(i===0?'呉服・和服':i===1?'ネイル・美甲':b.name,128,101,222);
    c.font='bold 40px sans-serif';c.fillText(i<2?b.name:b.kind,128,177,219);
    if(i===1){c.fillStyle='#f2d6db';for(let k=0;k<5;k++){c.beginPath();c.arc(88+k*20,45,6,0,2*PI);c.fill();}}
    c.restore();
   });
  }),0xffe4bd);
  // Distinct high-contrast vertical category boards are legible farther
  // down the road than the small two-line business fascia.
  bannerMat=make(canvas(256,256,(c)=>{
   for(let i=0;i<2;i++){const x=i*128;c.fillStyle=i?'#d9a3b1':'#2f465e';c.fillRect(x,0,128,256);
    c.strokeStyle=i?'#754f62':'#eee2c7';c.lineWidth=5;c.strokeRect(x+8,8,112,240);
    c.fillStyle=i?'#54394c':'#fff5db';c.font='bold 83px serif';c.textAlign='center';c.textBaseline='middle';
    const a=i?['美','甲']:['呉','服'];c.fillText(a[0],x+64,75,99);c.fillText(a[1],x+64,175,99);
   }
  }),0xffe7c9);
  // Original compact shop-interior atlas. All windows have different goods;
  // soft light/ceiling/perspective depth and shoppers drawn into the interior,
  // rather than creating more moving characters or sidewalk objects.
  windowMat=make(canvas(1024,512,(c)=>{
   const R=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
   const E=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*PI);c.fill();};
   const P=(a,color)=>{c.fillStyle=color;c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
   const L=(x,y,X,Y,color,w=1)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
   specs.forEach((b,i)=>{
    c.save();c.translate(i%4*256,Math.floor(i/4)*256);
    const glow=c.createRadialGradient(130,74,10,129,115,150);glow.addColorStop(0,i===1?'#f4ded4':'#d9b88c');glow.addColorStop(.66,i===7?'#a0bcb1':'#a58b6c');glow.addColorStop(1,'#514235');R(0,0,256,256,glow);
    P([[0,0],[256,0],[188,35],[67,35]],'#615244');
    P([[0,0],[67,35],[67,179],[0,256]],'#726052');P([[256,0],[188,35],[188,179],[256,256]],'#6a5948');
    P([[0,256],[67,179],[188,179],[256,256]],i===1?'#b3a6a2':'#927a5c');
    for(let k=1;k<6;k++)L(k*42,256,67+k*19,179,'#6e5d4a');
    R(67,35,121,5,'#59483b');R(65,35,4,145,'#59483b');R(188,35,4,145,'#59483b');
    L(128,5,128,39,'#695444',2);P([[117,39],[139,39],[146,54],[110,54]],'#e5cc9b');
    const woodShelf=i===1||i===7?'#e2d5c9':'#b09265';
    if(i===1){
     // Pink/ivory salon: manicure table, technician, chair and lacquer rack.
     R(86,62,88,48,'#e4cec6');for(let k=0;k<8;k++)R(91+k*10,77,7,20,['#a76b75','#b84f58','#a08eac','#d8a287'][k%4]);
     E(122,123,9,11,'#a98c77');E(122,117,10,6,'#473b35');P([[112,134],[132,134],[141,175],[103,175]],'#ddd1ca');
     R(77,164,114,9,'#f0ddda');R(82,173,6,48,'#857374');R(179,173,6,48,'#857374');
     E(104,205,16,9,'#aa8193');R(101,208,6,31,'#756b70');R(148,170,20,4,'#96656d');
    }else if(i===0){
     for(let k=0;k<3;k++){let x=86+k*41,col=['#a45767','#536d8d','#b79b68'][k];P([[x-6,66],[x-25,77],[x-25,104],[x-10,102],[x-11,156],[x+12,156],[x+10,102],[x+25,104],[x+25,77],[x+6,66]],col);R(x-12,112,24,9,'#e2c08b');for(let j=0;j<3;j++)E(x-6+j*6,131+j*5,2,2,'#f2dfbd');}
    }else{
     for(let r=0;r<3;r++){
      let y=93+r*28;R(72,y,112,4,woodShelf);
      for(let k=0;k<4;k++){let x=86+k*27,col=['#ad8262','#9caeb0','#d9b887','#748c71'][(k+r)%4];
       if(i===2){E(x,y-5,11,5,'#b57b42');for(let a=-1;a<=1;a++)L(x+a*4,y-9,x+a*4+3,y-4,'#e6bb7a');}
       if(i===3){R(x-5,y-12,10,12,'#b18b69');L(x,y-12,x,y-26,'#536a48',2);for(let j=0;j<3;j++)E(x+(j-1)*4,y-25-(j%2)*4,3,3,['#bc747f','#ead2ab','#dbb96c'][j]);}
       if(i===4){for(let j=0;j<3;j++)R(x-10+j*7,y-14-(k+j)%5,6,14+(k+j)%5,col);}
       if(i===5){P([[x-11,y-12],[x-7,y],[x+7,y],[x+11,y-12]],'#605344');E(x,y-12,11,4,'#c2a278');}
       if(i===6){P([[x-7,y-18],[x-10,y-9],[x-6,y],[x+6,y],[x+10,y-9],[x+7,y-18]],col);E(x,y-18,7,2,'#e0cba8');L(x-8,y-7,x+8,y-7,'#567b8e',2);}
       if(i===7){R(x-10,y-17,18,17,col);R(x-8,y-15,14,4,'#e9e5d8');R(x-4,y-8,7,4,'#cdd2c7');}
      }
     }
     let x=128+(i%3-1)*17;E(x,136,7,10,'#aa927a');E(x,131,8,7,'#4c3b30');P([[x-9,147],[x+9,147],[x+17,185],[x-17,185]],i%2?'#bfa893':'#7d927b');
    }
    if(i!==1){P([[64,180],[192,180],[205,190],[50,190]],woodShelf);R(50,190,155,18,'#6a5040');}
    // Subtle reflected streak painted into atlas, no transparent meshes.
    P([[5,5],[17,5],[91,256],[78,256]],'rgba(245,236,223,.10)');
    for(let k=0;k<300;k++){let x=(k*71+i*7)%256,y=(k*113+i*31)%256;R(x,y,1,1,k%2?'rgba(30,25,20,.04)':'rgba(250,238,215,.035)');}
    c.restore();
   });
  }),0xffe0bd);
  // Shared 1024×512 architectural finish atlas. Each shop has its own
  // genuine facade character: timber, plaster, glazed tile, brick or stone.
  // No new downloadable assets; one texture and one baked material per pair.
  facadeMat=make(canvas(1024,512,c=>{
   for(let i=0;i<8;i++){
    const b=specs[i],x=i%4*256,y=Math.floor(i/4)*256;
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,256,256);c.clip();
    c.fillStyle=hex(b.wall);c.fillRect(0,0,256,256);
    const wall=c.createLinearGradient(0,0,0,256);wall.addColorStop(0,'rgba(255,246,219,.16)');wall.addColorStop(.65,'rgba(255,246,219,0)');wall.addColorStop(1,'rgba(42,33,25,.20)');c.fillStyle=wall;c.fillRect(0,0,256,256);
    if(i===0||i===4){ // fine traditional vertical grain
     for(let j=0;j<16;j++){let xx=j*16;c.fillStyle=j%2?'rgba(73,47,32,.16)':'rgba(255,245,220,.14)';c.fillRect(xx,0,1.5,256);c.fillRect(xx+3,0,.8,256);}
    }else if(i===2||i===6){ // reddish brick and handmade white stone
     const h=i===2?17:32,w=i===2?34:64;c.strokeStyle=i===2?'rgba(248,208,167,.47)':'rgba(93,82,69,.22)';c.lineWidth=1.65;
     for(let r=0;r<=256/h;r++){let yy=r*h;c.beginPath();c.moveTo(0,yy);c.lineTo(256,yy);c.stroke();
      for(let xx=(r%2)*w/2;xx<256;xx+=w){c.beginPath();c.moveTo(xx,yy);c.lineTo(xx,yy+h);c.stroke();}}
    }else if(i===5||i===3){ // warm timber courses
     for(let j=0;j<256;j+=32){c.fillStyle='rgba(44,32,21,.28)';c.fillRect(0,j,256,2);c.fillStyle='rgba(252,238,208,.13)';c.fillRect(0,j+2,256,2);}
    }else{ // salon fine porcelain and pharmacy glazed lower tile
     c.strokeStyle=i===1?'rgba(135,96,105,.20)':'rgba(56,91,75,.18)';c.lineWidth=1;
     for(let k=0;k<256;k+=32){c.beginPath();c.moveTo(k,0);c.lineTo(k,256);c.moveTo(0,k);c.lineTo(256,k);c.stroke();}
    }
    for(let j=0;j<1100;j++){let xx=(j*67+i*31)%256,yy=(j*131+i*17)%256;c.fillStyle=j%3?'rgba(50,40,29,.045)':'rgba(255,250,237,.075)';c.fillRect(xx,yy,1+(j%3),1);}
    c.restore();
   }
  }),0x4b3b28);facadeMat.emissiveIntensity=.025;
  groundMat=material(0xb5ab95);
 }
 function panel(g,mat,i,x,y,z,w,h,vertical=false){
  const q=grid(g,mat,1,1,(u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z]);const uv=q.geometry.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setXY(k,(i%4+.018+.964*uv.getX(k))/4,(1-Math.floor(i/4)+.018+.964*uv.getY(k))/2);
  uv.needsUpdate=true;return q;
 }
 function categoryBanner(g,i,x,y,z,w=.75,h=1.91){
  const q=grid(g,bannerMat,1,1,(u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z]),uv=q.geometry.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setXY(k,(i+.025+.95*uv.getX(k))/2,.025+.95*uv.getY(k));
  uv.needsUpdate=true;
 }
 function roof(g,b){
  const w=b.w+.56,d=b.d+.48,h=b.h,front=.24,back=-d+.24,t=b.frame;
  if(b.roof==='flat'||b.roof==='step'){
   box(g,t,0,h+.08,-b.d*.5,w,.22,d);box(g,b.wall,0,h+.32,-b.d*.52,w-.27,.29,d-.22);
   if(b.roof==='step')box(g,t,-w*.19,h+.52,-b.d*.58,w*.53,.22,d*.64);
  }else if(b.roof==='shed'){
   grid(g,tileMat,6,2,(u,v)=>[(u-.5)*w,h+.18+.45*v,mix(front,back,v)]);box(g,t,0,h+.14,front,w,.13,.16);
  }else if(b.roof==='gable'||b.roof==='tall'){
   for(let s of [-1,1])grid(g,tileMat,7,5,(u,v)=>[s*w*.5*(1-v),h+.08+v*(b.roof==='tall'?1.05:.75),mix(front,back,u)]);
   rod(g,t,[0,h+.92,front],[0,h+.92,back],.085,.085,7);
  }else {
   const rise=b.roof==='asym'?.85:b.roof==='machi'?.67:.44;
   for(let s of [-1,1])grid(g,tileMat,8,4,(u,v)=>[(u-.5)*w*(1-.36*v),h+.06+rise*v+.08*abs(2*u-1)*(1-v),mix(s>0?front:back,-b.d*.50,v)]);
   box(g,t,0,h+.02,front,w,.13,.17);rod(g,t,[-w*.31,h+rise+.06,-b.d*.5],[w*.31,h+rise+.06,-b.d*.5],.076,.076,7);
  }
 }
 function fanAwning(g,b,x,w,base){
  for(let k=0;k<7;k++)grid(g,k%2?b.tone:cream,1,3,(u,v)=>[x-w*.5+(k+u)*w/7,base-.18*v,.12+.57*v]);
 }
 function shell(g,b,i){
  const w=b.w,h=b.h,d=b.d,f=b.frame;
  box(g,stone,0,-.10,-d/2,w+.12,.29,d+.12);
  box(g,b.wall,0,h*.5,-d/2,w,h,d);roof(g,b);
  panel(g,facadeMat,i,0,h*.50,.012,w-.035,h-.035);
  for(const side of [-1,1]){
   const q=group(g,side*(w*.5+.013),0,-d*.50,side*PI/2);
   panel(q,facadeMat,i,0,h*.5,.003,d-.035,h-.035);
  }
  // A substantial base plinth, cornice, and entry lintel give each
  // storefront depth; all of it remains within the surveyed building.
  box(g,f,0,.22,.085,w,.26,.18);
  box(g,b.id==='nail'?0xa77b88:f,0,h-.22,.09,w+.09,.15,.24);
  for(const x of [-w*.44,w*.44]){
   box(g,f,x,2.74,.155,.15,.17,.15);box(g,lampMat,x,2.62,.19,.095,.16,.09);
  }
  for(let s of [-1,1])box(g,f,s*(w*.5-.09),h*.49,.06,.13,h*.98,.13);
  // Entirely different storefront masses: corner door/display, tall shop,
  // low noren eatery, wide glass salon/pharmacy, florist lean-to.
  const door=b.id==='nail'||b.id==='pharmacy'?w*.30:b.id==='gofuku'?-w*.32:-w*.29;
  const disp=b.id==='nail'||b.id==='pharmacy'?-w*.12:w*.13;
  const dw=b.id==='gofuku'?w*.23:w*.25,ww=b.id==='flowers'?w*.56:w*.48;
  box(g,dark,door,1.22,.045,dw,2.34,.08);panel(g,windowMat,i,door,1.18,.096,dw*.77,2.08);
  box(g,dark,disp,1.43,.045,ww,2.20,.08);panel(g,windowMat,i,disp,1.43,.096,ww-.15,2.05);
  for(const x of [door-dw*.5,door+dw*.5,disp-ww*.5,disp+ww*.5])box(g,f,x,1.40,.125,.085,2.40,.12);
  box(g,f,disp,.34,.16,ww+.12,.14,.25);box(g,f,disp,2.53,.15,ww+.16,.12,.21);
  if(b.id==='gofuku'||b.id==='books'){
   for(let k=-5;k<=5;k++)box(g,f,disp+k*ww*.084,1.81,.15,.048,1.19,.063);
   box(g,f,disp,1.19,.16,ww,.08,.11);
   const up=h-.89;box(g,dark,0,up,.04,w*.76,1.17,.07);box(g,lampMat,0,up,.09,w*.74,1.07,.035);
   for(let k=-7;k<=7;k++)box(g,f,k*w*.047,up,.145,.062,1.18,.07);
  }else if(b.id==='nail'||b.id==='pharmacy'){
   for(let k=-1;k<=1;k++)box(g,b.id==='nail'?0x9a777e:0x559187,disp+k*ww*.32,1.43,.145,.054,2.16,.06);
   box(g,b.id==='nail'?0xe0c8c7:0x659b8d,0,2.79,.18,w*.94,.36,.16);
  }else if(b.id==='bread'){
   // Arched bakery casing and striped fabric awning.
   const rad=ww*.48;for(let k=0;k<10;k++){let a=PI*k/10,A=PI*(k+1)/10;rod(g,f,[disp+rad*cos(a),1.34+rad*.52*sin(a),.19],[disp+rad*cos(A),1.34+rad*.52*sin(A),.19],.052,.052,5);}
   fanAwning(g,b,disp,ww+.24,2.59);
  }else if(b.id==='flowers'){fanAwning(g,b,disp,ww+.40,2.60);}
  else if(b.id==='noodle'){for(let k=0;k<4;k++)box(g,b.tone,door+(k-1.5)*dw*.245,2.07,.23,dw*.225,.79,.045);box(g,f,0,2.75,.27,w+.15,.12,.56);oval(g,lampMat,w*.39,2.28,.32,.16,.24,.16,0,0,8);}
  else if(b.id==='ceramic'){box(g,f,disp,1.40,.15,.066,2.22,.08);box(g,0x8b9998,0,2.66,.15,w*.91,.14,.16);}
  const sy=b.id==='gofuku'?3.12:b.id==='books'?3.07:b.id==='pharmacy'?3.16:b.id==='nail'?3.10:2.98,sw=b.id==='flowers'?w*.56:b.id==='bread'?w*.71:w*.63;
  const sh=i<2?.94:.66;box(g,f,0,sy,.14,sw+.14,sh+.07,.12);panel(g,signMat,i,0,sy,.221,sw,sh);
  if(i<2){
   const side=i===0?-1:1,x=side*w*.46,cy=i===0?3.38:2.19;
   box(g,f,x,cy,.16,.87,2.02,.10);categoryBanner(g,i,x,cy,.228);
   const q=group(g,side*(w*.5+.025),0,-.47,side*PI/2);
   box(q,f,0,cy,.045,.79,1.95,.08);categoryBanner(q,i,0,cy,.10,.70,1.82);
  }
  // Approach-facing side showcase, not a featureless wall. Same shared
  // atlas means no new material/texture or character on either side.
  for(const side of [-1,1]){
   const q=group(g,side*(w*.5+.025),0,-d*.45,side*PI/2);
   const sw2=d*.68,wh=b.id==='gofuku'||b.id==='books'?1.64:1.45;
   box(q,f,0,1.52,.035,sw2+.12,wh+.14,.07);
   panel(q,windowMat,i,0,1.52,.077,sw2,wh);
   box(q,f,0,.70,.093,sw2+.17,.10,.16);
   if(b.id==='gofuku'||b.id==='books')for(let k=-2;k<=2;k++)box(q,f,k*sw2*.16,1.52,.11,.042,wh,.06);
   else box(q,f,0,1.52,.11,.06,wh,.06);
   if(h>4.15){
    const upper=h-.94;
    for(const ox of [-d*.21,d*.21]){
     box(q,f,ox,upper,.046,d*.29,1.04,.08);
     box(q,lampMat,ox,upper,.093,d*.255,.86,.025);
     box(q,f,ox,upper,.125,.063,.91,.06);
     box(q,f,ox,upper-.53,.14,d*.31,.10,.17);
    }
   }else if(b.id==='nail'||b.id==='pharmacy'){
    // distinctive canopy strips, lit glass, no obstructing sidewalk props.
    box(q,b.tone,0,2.67,.16,d*.84,.16,.28);
   }
   const y=min(h-.27,2.71),height=i<2?.68:.48;
   box(q,f,0,y,.045,sw2+.15,height+.10,.08);panel(q,signMat,i,0,y,.105,sw2,height);
  }
  // A single shared sign atlas, unique colours and words; no duplicated shop.
 }
 function prop(g,b,i){
  const w=b.w,f=b.frame;
  if(b.id==='gofuku'){
   for(let k=0;k<2;k++){
    const x=w*.16+k*.81,co=k?0x6f8494:0x9c6579;
    box(g,co,x,1.19,.26,.39,1.25,.08);box(g,co,x,1.64,.27,.83,.40,.09);box(g,0xd4b975,x,1.25,.325,.43,.16,.045);
    for(let j=0;j<3;j++)box(g,cream,x-.12+j*.12,.98+j*.15,.321,.075,.075,.02,0,0,PI/4);
   }
   for(let k=0;k<4;k++)box(g,[0x9a6955,0xc5b389,0x586f7e,0x827284][k],w*.33-.53+k*.24,.30,.36,.22,.18,.35);
  }else if(b.id==='nail'){
   box(g,0xd6acae,-w*.31,.80,.25,.65,1.10,.11);for(let k=0;k<5;k++){let x=-w*.31+(k-2)*.10;rod(g,[0xa46d82,0xd1949b,0xe1c6a6,0x786c9b,0xa86762][k],[x,.92,.34],[x,1.12,.34],.045,.04,7);box(g,dark,x,1.15,.34,.065,.07,.07);}
  }else if(b.id==='bread'){
   box(g,wood,w*.17,.52,.31,w*.40,.14,.50);
   for(let i=0;i<5;i++)oval(g,[0xc99959,0xad7841,0xe1b978][i%3],w*.17+(i-2)*.37,.65,.37,.19,.10,.15,0,0,8);
  }else if(b.id==='flowers'){
   for(let i=0;i<5;i++){
    let x=w*.16+(i-2)*.43;rod(g,0x9f8063,[x,.05,.35],[x,.36,.35],.13,.18,8);rod(g,0x4e744e,[x,.33,.35],[x,.81,.35],.015,.013,5);
    for(let k=0;k<3;k++)oval(g,[0xdaacb1,0xe1cda1,0xcfaa6c,0xa9b1cc][(i+k)%4],x+(k-1)*.065,.76+(k%2)*.09,.35,.075,.07,.065,0,0,6);
   }
  }else if(b.id==='books'){
   box(g,wood,w*.19,.61,.27,w*.39,.12,.40);
   for(let i=0;i<9;i++)box(g,[0x9b6958,0xc6ac76,0x65878a,0x675d53][i%4],w*.19+(i-4)*.25,.86+(i%3)*.025,.33,.18,.37+(i%3)*.05,.24);
  }else if(b.id==='noodle'){
   box(g,f,w*.24,.65,.32,1.85,.12,.46);
   for(let i=0;i<3;i++){let x=w*.24+(i-1)*.53;rod(g,0x48413a,[x,.71,.33],[x,.93,.33],.12,.24,10);rod(g,0xc3ad77,[x,.93,.33],[x,.957,.33],.20,.20,10);}
  }else if(b.id==='ceramic'){
   box(g,stone,w*.18,.52,.31,w*.40,.14,.53);
   for(let i=0;i<4;i++){let x=w*.18+(i-1.5)*.56,co=[0xc9d6cd,0xd0b48b,0x6b8e9c,0xe6dcc7][i];rod(g,co,[x,.59,.34],[x,.93,.34],.16,.23,9);rod(g,co,[x,.93,.34],[x,1.12,.34],.23,.11,9);rod(g,0x6d91a5,[x,.90,.34],[x,.94,.34],.235,.235,9);}
  }else{
   box(g,0x528779,-w*.34,.70,.28,.50,.95,.17);box(g,cream,-w*.34,.82,.382,.31,.30,.04);box(g,0x5c9c7d,-w*.34,.82,.412,.21,.065,.025);box(g,0x5c9c7d,-w*.34,.82,.414,.067,.21,.025);
  }
 }
 function pavement(g,b){
  // Small foundation apron only, projected to terrain slope. Road/stop
  // surfaces remain untouched; checked by the same conservative footprint.
  grid(g,groundMat,8,4,(u,v)=>{const p=world(b,(u-.5)*(b.w+.45),mix(-b.d-.2,.70,v));return [p.x,gradeY(-p.x)+.075,-p.s];});
 }
 // Ground-only stone pedestrian plazas outside the protected junction
 // envelope. Connect the actual arm shop pairs to their existing sidewalk;
 // never paint over a lane, bus bay, turning apron or the old scenic pagoda.
 function walkway(g,x0,x1,s0,s1){
  const towerS=centerS(689)-29;
  for(let x=x0;x<=x1+.001;x+=.35)for(let s=s0;s<=s1+.001;s+=.35){
   if(roadPointClear(x,s)||(abs(x+689)<6.8&&abs(s-towerS)<6.8)){stats.walkwayRejected++;return;}
  }
  grid(g,typeof sideMat!=='undefined'?sideMat:groundMat,max(2,Math.ceil((x1-x0)/1.2)),max(2,Math.ceil((s1-s0)/1.2)),(u,v)=>{
   const x=mix(x0,x1,u),s=mix(s0,s1,v);return [x,gradeY(-x)+.098,-s];
  });stats.walkwayPatches++;
 }
 function plazas(){
  const g=group(root);
  // Corners stop outside B transport pole/board footprint envelope.
  for(const a of [[-722.8,-706.3,293.55,299.4],[-693.7,-677.0,293.55,299.4],
   [-714.2,-706.3,299.4,309.6],[-693.7,-686.0,299.4,309.6],
   [-722.8,-706.3,241.0,247.65],[-714.2,-706.3,227.7,241.0],
   [-693.7,-686.0,224.9,232.9],[-679.4,-669.9,244.6,247.65]])walkway(g,...a);
  bake(g);for(const m of g.children){m.castShadow=false;m.receiveShadow=true;stats.triangles+=(m.geometry.index?.count||0)/3;stats.drawMeshes++;}
 }
 function buildNext(){
  if(!context)return;
  survey();
  if(!root){
   init();root=group(scene);root.name='R37 distinct B intersection shops';root.visible=false;
   return;
  }
  if(cursor>=specs.length){if(!plazasReady){plazas();plazasReady=true;}return;}
  // One pair per frame, with all surveyed footprints available before the
  // signal/waiting pads are placed. Build alpha/lighting atlases separately.
  const k=cursor;cursor+=2;
  const g=group(root),d=group(root);let count=0;
  for(let i=k;i<k+2;i++){
   const b=specs[i];if(!safe(b)){stats.rejected.push(b.id);continue;}
   pavement(g,b);const p=group(g,b.x,gradeY(-b.x)+.12,-b.s,b.a),q=group(d,b.x,gradeY(-b.x)+.12,-b.s,b.a);
   r45Solid.building(p,0,0,-b.d*.5+.18,b.w,b.d+.36);
   shell(p,b,i);prop(q,b,i);count++;stats.built++;stats.types.push({id:b.id,name:b.name,kind:b.kind,roof:b.roof,width:b.w,height:b.h});
  }
  if(!count){root.remove(g);root.remove(d);return;}
  bake(g);bake(d);
  let x=(specs[k].x+specs[k+1].x)*.5,s=(specs[k].s+specs[k+1].s)*.5;
  for(const m of g.children){m.castShadow=false;m.receiveShadow=true;stats.triangles+=(m.geometry.index?.count||0)/3;stats.drawMeshes++;}
  for(const m of d.children){m.castShadow=false;m.receiveShadow=true;stats.detailTriangles+=(m.geometry.index?.count||0)/3;stats.detailMeshes++;}
  groups.push({g,x,s,count});detailGroups.push({g:d,x,s,count});g.visible=d.visible=false;
 }
 function update(p){
  if(Math.hypot(p.x+700,p.s-270)<210&&!plazasReady&&r43Budget.claim('B shops'))buildNext();
  if(!root)return;
  root.visible=Math.hypot(p.x+700,p.s-270)<130;stats.visible=0;stats.near=0;
  if(!root.visible)return;
  for(const z of groups){z.g.visible=Math.hypot(p.x-z.x,p.s-z.s)<105;if(z.g.visible)stats.visible+=z.count;}
  const limit=typeof qualityMode!=='undefined'&&qualityMode==='high'?51:38;
  for(const z of detailGroups){z.g.visible=Math.hypot(p.x-z.x,p.s-z.s)<limit+(z.g.visible?5:0);if(z.g.visible)stats.near+=z.count;}
  const power=typeof streetAtmosR15!=='undefined'?streetAtmosR15.brightness():(currentAtmos==='dusk'?1:0);
  if(abs(power-lastPower)>.008){lastPower=power;signMat.emissiveIntensity=.10+.24*power;windowMat.emissiveIntensity=.11+.52*power;bannerMat.emissiveIntensity=.14+.30*power;lampMat.emissiveIntensity=.20+.85*power;}
 }
 return {survey,update,stats,get ready(){return plazasReady;},specs:()=>specs.map(b=>({...b}))};
})();
