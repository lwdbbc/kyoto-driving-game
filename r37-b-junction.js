'use strict';
// R37: B crossroads traffic engineering. This module owns only visible
// traffic furniture. The existing loopR26 road mask, four signal phases,
// legal stop lines and vehicle planner are the sole driving authorities.
const r37BJunction=(()=>{
 const stats={footprints:[],boards:[],heads:[],buildFailures:[],crossings:[],waitAreas:[],pedestrianHeads:[],approachMarks:[],plazas:[],pedestrianAspect:2,fixtureMeshes:0,fixtureTriangles:0,cornerFurniture:[],r52Corners:[]};
 // Ground plane coordinates; outside the commercial plots and bus bay.
 const layouts=[
  {pole:[-706.0,263.0],arm:4.8,board:[-682.8,266.6],rows:[['up','清水寺','直行'],['right','二年坂・三年坂／高台寺','右转'],['left','転回所','预留支线']]},
  {pole:[-687.6,279.0],arm:5.7,board:[-723.2,277.9],rows:[['up','八幡神社・A','直行'],['left','二年坂・三年坂／高台寺','左转'],['right','転回所','预留支线']]},
  {pole:[-691.3,281.1],arm:5.3,board:[-690.2,291.3],rows:[['right','清水寺','右转'],['left','八幡神社・A','左转'],['up','転回所','预留支线']]},
  {pole:[-706.2,260.7],arm:4.5,board:[-707.4,249.4],rows:[['up','二年坂・三年坂／高台寺','直行'],['left','清水寺','左转'],['right','八幡神社・A','右转']]}
 ];
 function world(x,s,a,l,z){return {x:x+l*cos(a)-z*sin(a),s:s+l*sin(a)+z*cos(a)};}
 function rectClear(x,s,a,w,d){
  const n=Math.ceil(w/.15),m=Math.ceil(d/.15);
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const q=world(x,s,a,mix(-w/2,w/2,i/n),mix(-d/2,d/2,j/m));if(roadPointClear(q.x,q.s))return false;}
  return true;
 }
 function groundClear(x,s,r){return rectClear(x,s,0,r*2,r*2);}
 function place(x,s,a,isBoard){
  // Only move outward from the lane. B commercial frontage begins outside
  // the audited junction envelope; never extend into the north/south shops.
  for(let i=0;i<=6;i++){
   const q=world(x,s,a,-i*.28,0);
   if(q.s<248.2||q.s>292.7)continue;
   if(isBoard?groundClear(q.x,q.s,.55)&&rectClear(q.x,q.s,a,4.45,.65):groundClear(q.x,q.s,.72))return {...q,shift:i*.28};
  }
  return null;
 }
 function paintedBoard(rows){
  const cv=canvas(960,520,(c,w,h)=>{
   c.fillStyle='#124c81';c.fillRect(0,0,w,h);c.strokeStyle='#fffdf3';c.lineWidth=9;c.strokeRect(16,16,w-32,h-32);
   c.fillStyle='#ecf3fc';c.font='bold 52px sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillText('東山口 B',54,62);
   c.textAlign='right';c.font='34px sans-serif';c.fillText('四向路口',w-52,62);
   c.strokeStyle='#cee0f1';c.lineWidth=3;c.beginPath();c.moveTo(49,104);c.lineTo(w-49,104);c.stroke();
   for(let i=0;i<rows.length;i++){
    const [direction,jp,zh]=rows[i],y=172+i*123;
    // Vector turn arrows remain readable even if a system lacks arrow glyphs.
    c.fillStyle='#fff';c.strokeStyle='#fff';c.lineCap='round';c.lineJoin='round';c.lineWidth=15;c.beginPath();
    if(direction==='up'){c.moveTo(103,y+35);c.lineTo(103,y-29);c.stroke();c.beginPath();c.moveTo(80,y-8);c.lineTo(103,y-38);c.lineTo(126,y-8);c.closePath();c.fill();}
    else{
     const dir=direction==='left'?-1:1;
     c.moveTo(103-dir*25,y+32);c.lineTo(103-dir*25,y+4);c.quadraticCurveTo(103-dir*25,y-16,103,y-16);c.lineTo(103+dir*37,y-16);c.stroke();
     c.beginPath();c.moveTo(103+dir*18,y-39);c.lineTo(103+dir*48,y-16);c.lineTo(103+dir*18,y+7);c.closePath();c.fill();
    }
    c.textAlign='left';c.font='bold 75px sans-serif';c.fillText(jp,188,y-9,700);
    c.font='42px sans-serif';c.fillStyle='#dbe9fb';c.fillText(zh,191,y+39,700);
    if(i<2){c.strokeStyle='#8eb4d4';c.lineWidth=2;c.beginPath();c.moveTo(180,y+63);c.lineTo(w-51,y+63);c.stroke();}
   }
  });
  return new T.MeshBasicMaterial({map:texture(cv),toneMapped:false,side:T.FrontSide});
 }
 function island(parent,p,r){
   const g=group(parent,p.x,gradeY(-p.x)+.02,-p.s);
   box(g,0x8a8d88,0,.09,0,r*2,.18,r*2);
   box(g,0xc7c2b6,0,.19,0,r*1.88,.035,r*1.88);
   // Low amber edge reflectors, entirely on the audited island.
   for(const side of [-1,1]){
     box(g,0x454e50,side*r*.7,.34,r*.69,.10,.42,.10);
     box(g,unlit(0xe7b65a),side*r*.7,.51,r*.69,.105,.09,.105);
   }
   bake(g);return g;
 }
 function build(parent,a,lamps){
  const l=layouts[a.dir],pole=place(...l.pole,a.a,false),board=place(...l.board,a.a,true);
  if(!pole){stats.buildFailures.push('signal '+a.dir);return false;}
  // Each signal has a protected foundation outside the road and a high
  // mast arm. Exactly one vehicle head per approach, controlled by B.
  island(parent,pole,.70);
  const n=group(parent,pole.x,gradeY(-pole.x)+.18,-pole.s,a.a),arm=l.arm+pole.shift;
  r45SolidPost(n,0,0,0,.11,"signal");
  rod(n,0x737d80,[0,0,0],[0,4.85,0],.11);
  rod(n,0x68777c,[0,4.65,0],[arm,4.65,0],.075);
  rod(n,0x68777c,[0,4.76,0],[1.05,4.65,0],.045);
  const steel=0x242e32;
  box(n,steel,arm,4.61,0,1.94,.69,.30);
  const list=[];
  for(let i=0;i<3;i++){
    const m=unlit(0x29332e),x=arm-.60+i*.60;
    disk(n,m,x,4.61,.18,.226,.04,14);
    box(n,steel,x,4.89,.27,.47,.09,.33);
    list.push(m);
  }
  bake(n);
  lamps.push({dir:a.dir,list});
  stats.footprints.push({type:'pole',dir:a.dir,x:pole.x,s:pole.s,r:.70});
  const main=world(pole.x,pole.s,a.a,arm,0);stats.heads.push({dir:a.dir,...main,height:4.79,vehicleHeadCount:1});
  if(board){
   island(parent,board,.53);
   const g=group(parent,board.x,gradeY(-board.x)+.17,-board.s,a.a);
   r45SolidPost(g,0,0,-.17,.095,"sign");
   rod(g,0x7e898a,[0,0,-.17],[0,4.47,-.17],.095);
   box(g,0x59666d,0,3.62,0,3.20,1.72,.13);
   plane(g,paintedBoard(l.rows),0,3.62,.08,3.12,1.64);
   // Give the rear the usual unlettered grey sign face; the actual driver
   // direction reads the front and no contradictory mirrored text.
   box(g,0x849094,0,3.62,-.081,3.16,1.68,.025);
   bake(g);
   stats.footprints.push({type:'signpole',dir:a.dir,x:board.x,s:board.s,r:.53});
   stats.boards.push({dir:a.dir,x:board.x,s:board.s,a:a.a,w:4.45,d:.65,rows:l.rows});
  }else stats.buildFailures.push('board '+a.dir);
  return true;
 }
 // R38: the old crossing paint stopped in the road and the east
 // diagonal aimed toward the north arm. Survey each actual arm instead.
 // All new waiting pads, railings and signal supports live outside the
 // immutable drive mask and eight previously approved commercial plots.
 let padMat,tactileMat,roadWord,redPed,greenPed,walkBoard,stopBoard,walkPanels=[],crossingRoot,vehicleTimers=[];
 const overlaps=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.s0<b.s1&&a.s1>b.s0;
 function bounds(x,s,a,w,d){
  const c=[world(x,s,a,-w/2,-d/2),world(x,s,a,-w/2,d/2),world(x,s,a,w/2,-d/2),world(x,s,a,w/2,d/2)];
  return {x0:min(...c.map(q=>q.x)),x1:max(...c.map(q=>q.x)),s0:min(...c.map(q=>q.s)),s1:max(...c.map(q=>q.s))};
 }
 function outsideShop(b){
  const shops=typeof r37BShops!=='undefined'?r37BShops.stats.footprints:[];
  if(shops.some(o=>overlaps(b,o)))return false;
  const towerS=centerS(689)-29;
  return !(abs(sat(-689,b.x0,b.x1)+689)<6.85&&abs(sat(towerS,b.s0,b.s1)-towerS)<6.85);
 }
 function fitWaiting(x,s,a,w,d){
  const b=bounds(x,s,a,w,d);
  if(!outsideShop(b)||!rectClear(x,s,a,w+.15,d+.15))return false;
  if(stats.footprints.some(o=>overlaps(b,{x0:o.x-o.r-.2,x1:o.x+o.r+.2,s0:o.s-o.r-.2,s1:o.s+o.r+.2})))return false;
  if(stats.boards.some(o=>overlaps(b,bounds(o.x,o.s,o.a,o.w+.12,o.d+.12))))return false;
  return !stats.waitAreas.some(o=>overlaps(b,o));
 }
 function crossingMats(){
  padMat=new T.MeshLambertMaterial({map:texture(canvas(128,128,(c,w,h)=>{
   c.fillStyle='#b2a79a';c.fillRect(0,0,w,h);c.strokeStyle='#8d8477';c.lineWidth=2;
   for(let y=0;y<=128;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(128,y);c.stroke();
    for(let x=y%64===0?0:32;x<128;x+=64){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+32);c.stroke();}}
   for(let i=0;i<64;i++){c.fillStyle=i%2?'rgba(240,229,208,.24)':'rgba(92,77,59,.12)';c.fillRect((29*i)%128,(37*i)%128,5,2);}
  })),side:T.DoubleSide});
  tactileMat=new T.MeshLambertMaterial({map:texture(canvas(128,128,(c,w,h)=>{
   c.fillStyle='#c6a231';c.fillRect(0,0,w,h);c.strokeStyle='#957b29';c.lineWidth=2;
   for(let i=0;i<5;i++)for(let j=0;j<5;j++){let x=14+i*25,y=14+j*25;c.fillStyle='#ead17a';c.beginPath();c.arc(x,y,5.9,0,PI*2);c.fill();c.stroke();}
  })),side:T.DoubleSide});
  roadWord=unlit(0xf5efd7,{map:texture(canvas(128,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#fff';c.font='bold 102px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('徐',64,62,111);c.fillText('行',64,189,111);})),transparent:true,depthWrite:false,alphaTest:.12});
  function icon(walking){
   const cv=canvas(96,96,(c,w,h)=>{
    // Japanese pedestrian pictogram with a black surround, legible even
    // in phone-sized normal driving views (no text or tiny glyph reliance).
    c.clearRect(0,0,w,h);c.fillStyle='#fff';c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.arc(walking?55:48,15,8,0,PI*2);c.fill();
    c.strokeStyle='#fff';c.lineWidth=10;c.beginPath();
    if(walking){c.moveTo(49,28);c.lineTo(43,51);c.moveTo(49,30);c.lineTo(65,45);c.lineTo(75,40);c.moveTo(49,30);c.lineTo(33,43);c.lineTo(23,37);c.moveTo(43,51);c.lineTo(29,79);c.lineTo(17,79);c.moveTo(43,51);c.lineTo(58,67);c.lineTo(70,79);}
    else{c.moveTo(48,30);c.lineTo(48,56);c.moveTo(36,32);c.lineTo(36,53);c.moveTo(60,32);c.lineTo(60,53);c.moveTo(48,55);c.lineTo(41,81);c.moveTo(48,55);c.lineTo(55,81);}
    c.stroke();
   });
   return texture(cv);
  }
  redPed=unlit(0xff433f,{map:icon(false),transparent:true,alphaTest:.18,toneMapped:false,depthWrite:true});
  greenPed=unlit(0x092d22,{map:icon(true),transparent:true,alphaTest:.18,toneMapped:false,depthWrite:true});
  function panel(text,background){
   return unlit(0xffffff,{map:texture(canvas(384,100,(c,w,h)=>{c.fillStyle=background;c.fillRect(0,0,w,h);c.strokeStyle='#dde4d8';c.lineWidth=4;c.strokeRect(3,3,w-6,h-6);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='bold 57px sans-serif';c.fillText(text,w/2,h/2,w-18);})),toneMapped:false});
  }
  stopBoard=panel('歩行者 待機','#653b35');walkBoard=panel('歩行者 横断','#205848');
 }
 function markHeight(x,s){
  const q=loopR26.project(x,s,true);
  return q&&q.off<6.6&&q.m>=12?.168:.137;
 }
 function roadRect(parent,x,s,a,w,d,mat){
  for(let l=-w/2;l<=w/2+.001;l+=.15)for(let f=-d/2;f<=d/2+.001;f+=.15){const q=world(x,s,a,l,f);if(!roadPointClear(q.x,q.s))return false;}
  const corners=[world(x,s,a,-w/2,-d/2),world(x,s,a,-w/2,d/2),world(x,s,a,w/2,-d/2),world(x,s,a,w/2,d/2)];
  if(corners.some(q=>!roadPointClear(q.x,q.s)))return false;
  grid(parent,mat,2,4,(u,v)=>{const q=world(x,s,a,(u-.5)*w,(v-.5)*d);return [q.x,gradeY(-q.x)+markHeight(q.x,q.s),-q.s];});return true;
 }
 function floorRect(g,x,s,a,w,d,mat,h){
  grid(g,mat,2,3,(u,v)=>{const q=world(x,s,a,(u-.5)*w,(v-.5)*d);return [q.x,gradeY(-q.x)+h,-q.s];});
 }
 function* plaza(g,x0,x1,s0,s1){
  let accepted=0;const pos=[],uv=[],idx=[];
  // Ground-only, sloped 0.8m tiles: clear the actual curb outline and
  // leave historic pagoda, storefronts, road and bus bay untouched.
  let row=0;
  for(let x=x0;x<x1-.01;x+=.8){for(let s=s0;s<s1-.01;s+=.8){
   const w=min(.8,x1-x),d=min(.8,s1-s),X=x+w/2,S=s+d/2,b={x0:x-.04,x1:x+w+.04,s0:s-.04,s1:s+d+.04};
   if(!outsideShop(b)||!rectClear(X,S,0,w+.08,d+.08))continue;
   const i=pos.length/3;for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){const xx=x+u*w,ss=s+v*d;pos.push(xx,gradeY(-xx)+.125,-ss);uv.push(u,v);}idx.push(i,i+1,i+3,i,i+3,i+2);accepted++;
  }
   // The rectangle surveys are CPU-intensive. Yield every two tile
   // rows without exposing the incomplete plaza or changing geometry.
   if(++row%2===0)yield;
  }
  if(accepted){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mesh(g,geo,padMat);}
  stats.plazas.push({x0,x1,s0,s1,tiles:accepted});
 }
 function endPoint(a,front,side){
  let found=0;
  // Center scan over the zebra, but ensure each strip is independently
  // entirely on asphalt. Do not blindly extend into another arm.
  for(let l=0;l<=9.8;l+=.1){
   const q=world(a.stopX,a.stopS,a.markA,l*side,front);
   if(!roadPointClear(q.x,q.s))break;found=l;
  }
  return found;
 }
 function waitingPlace(g,a,end,side){
  let q=null;
  find:for(let extra of [1.08,1.34,1.62,1.92,2.25,2.65,3.1,3.6,4.1])for(let f of [2.35,1.45,3.25,.55,4.15,-.35,5.05,-1.25,5.95]){
   const r=world(a.stopX,a.stopS,a.markA,side*(end+extra),f);
   if(fitWaiting(r.x,r.s,a.markA,1.7,2.6)){q={...r,fwd:f,lat:side*(end+extra)};break find;}
  }
  if(!q){stats.buildFailures.push('pedestrian waiting area '+a.dir+'/'+side);return;}
  const {x,s}=q,b=bounds(x,s,a.markA,1.7,2.6);
  stats.waitAreas.push({dir:a.dir,side,x,s,a:a.markA,w:1.7,d:2.6,...b});
  floorRect(g,x,s,a.markA,1.7,2.6,padMat,.177);
  const t=world(x,s,a.markA,side*-.30,0);
  floorRect(g,t.x,t.s,a.markA,.78,2.25,tactileMat,.194);
  // Tactile curb ramp and rail leave the road-facing side open. All
  // support geometry is contained in the surveyed pad rectangle.
  const k=group(g,x,gradeY(-x)+.178,-s,a.markA);
  const metal=0x596164,dark=0x3f4945;
  box(k,0xc8c0ae,side*.76,.06,0,.13,.12,2.52);
  for(let f of [-.91,.91]){
   rod(k,metal,[side*.71,.08,f],[side*.71,.84,f],.049,.049,7);
   box(k,unlit(0xffd17a),side*.71,.75,f,.13,.09,.14);
  }
  rod(k,metal,[side*.71,.84,-.91],[side*.71,.84,.91],.045,.045,7);
  rod(k,metal,[side*.71,.43,-.91],[side*.71,.43,.91],.032,.032,7);
  // Pole faces across the respective zebra. Walking and standing icons
  // use one shared dynamic material each; no additional light sources.
  const p=world(x,s,a.markA,side*.60,-.70),heading=a.markA-side*PI/2;
  const h=group(g,p.x,gradeY(-p.x)+.18,-p.s,heading);
  r45SolidPost(h,0,0,0,.079,"signal");
  rod(h,0x697475,[0,0,0],[0,2.67,0],.079,.079,8);
  box(h,dark,0,2.18,0,.64,1.27,.22);
  box(h,0x182523,0,2.46,.127,.52,.52,.035);
  box(h,0x182523,0,1.91,.127,.52,.52,.035);
  plane(h,redPed,0,2.46,.153,.48,.48);
  plane(h,greenPed,0,1.91,.153,.48,.48);
  for(let y of [2.73,2.18])box(h,dark,0,y,.20,.62,.10,.21);
  box(h,0xf1d078,0,1.15,.11,.25,.28,.12);
  disk(h,unlit(0xf3eac7),0,1.17,.18,.064,.025,9);
  // Elevated crossing luminaire, points onto the waiting pad. The R19
  // lightweight night pool naturally switches with the existing mood.
  rod(h,metal,[0,2.65,0],[0,3.42,0],.055,.055,8);
  box(h,0x677171,0,3.40,.09,.50,.16,.37);
  box(h,unlit(0xffdfa2),0,3.31,.09,.44,.035,.30);
  nightR19.register(x,gradeY(-x)+.213,-s,4.0,4.4,0,0);
  stats.pedestrianHeads.push({dir:a.dir,side,x:p.x,s:p.s,a:heading,phase:2});
 }
 function* cornerFurniture(g){
  const corners=[[-713.5,286.7],[-686.7,286.4],[-713.5,255.6],[-686.7,257.9]];
  const colors=[[0x718c61,0x8da26a,0xc8aeb8],[0x56764d,0x7a975d,0xd3bd8c],[0x45644e,0x829c62,0xd0c29b],[0x647f56,0x92a06f,0xcd956d]];
  for(let i=0;i<corners.length;i++){
   yield;let q=null;const [cx,cs]=corners[i],a=i<2?0:PI;
   fit:for(let dx of [0,-1.4,1.4,-2.8,2.8])for(let ds of [0,1.3,-1.3,2.6,-2.6]){
    const x=cx+dx,s=cs+ds,b=bounds(x,s,a,2.55,2.55);
    if(fitWaiting(x,s,a,2.55,2.55)&&!stats.cornerFurniture.some(o=>overlaps(o,b))){q={x,s,a,...b};break fit;}
   }
   if(!q)continue;
   stats.cornerFurniture.push({corner:i,...q,w:2.55,d:2.55});
   const p=group(g,q.x,gradeY(-q.x)+.145,-q.s,q.a);
   const [leaf1,leaf2,flower]=colors[i];
   // Low planted box, seating, two small reflectors rather than any
   // tall object obstructing the intersection sight triangle.
   box(p,0x817a6c,0,.23,-.55,2.32,.46,.95);
   box(p,0x4f4c41,0,.479,-.55,2.16,.045,.79);
   for(let j=0;j<7;j++){
    const x=(j-3)*.26,z=-.58+.20*(j%2);
    oval(p,j%2?leaf1:leaf2,x,.60+(j%3)*.041,z,.34,.27,.34,0,0,7);
    if(j%3!==1)oval(p,flower,x+.035,.785,z+.07,.15,.10,.14,0,0,6);
   }
   for(let x of [-.82,.82])box(p,0x5b625f,x,.27,.60,.10,.52,.50);
   box(p,0x745c43,0,.58,.60,1.95,.14,.61);
   for(let j=0;j<3;j++)box(p,0x9b7b54,0,.67,.60+(j-1)*.185,1.98,.04,.16);
   for(let x of [-1.02,1.02])box(p,unlit(0xe2b760),x,.48,-.10,.105,.08,.12);
  }
 }
 // Four distinct Kyoto-style public spaces outside the sight triangle.
 // The actual road survey, shop footprint, traffic furniture and crossing
 // waiting pads decide whether a feature fits. Nothing can move a road.
 function* r52Corners(g){
  const layouts=[
   {kind:'tourist information',x:-720,s:287.8,a:0,w:4.4,d:3.3},
   {kind:'maple rest garden',x:-680,s:285.9,a:0,w:4.5,d:4.0},
   {kind:'covered seating',x:-720.2,s:255.9,a:PI,w:4.6,d:3.4},
   {kind:'stone flower garden',x:-680.9,s:256.9,a:PI,w:4.6,d:3.8}
  ];
  for(let i=0;i<layouts.length;i++){
   yield;const b=layouts[i];let q=null;
   fit:for(const dx of [0,-1.5,1.5,-3,3])for(const ds of [0,-1.2,1.2,-2.4,2.4]){
    const x=b.x+dx,s=b.s+ds,o=bounds(x,s,b.a,b.w,b.d);
    if(Math.hypot(x+700,s-270)<17||!fitWaiting(x,s,b.a,b.w,b.d)||stats.cornerFurniture.some(j=>overlaps(o,j))||stats.r52Corners.some(j=>overlaps(o,j)))continue;
    q={...b,x,s,...o};break fit;
   }
   if(!q)continue;stats.r52Corners.push(q);
   const p=group(g,q.x,gradeY(-q.x)+.15,-q.s,q.a);
   const wood=0x75563a,base=0xa49a88,leaf=0x61834e,light=unlit(0xffd399);
   box(p,base,0,.09,0,q.w-.15,.18,q.d-.15);
   if(i===0||i===2){
    // A compact Japanese timber visitor booth / open rest shelter, with
    // actual posts registered for pedestrian and vehicle collision.
    const w=q.w-.5,d=q.d-.45;
    for(const x of [-w*.42,w*.42])for(const z of [-d*.38,d*.38]){
     rod(p,wood,[x,.16,z],[x,2.37,z],.085,.085,7);r45SolidPost(p,x,0,z,.11,'post');
    }
    for(const side of [-1,1])grid(p,tileMat,4,2,(u,v)=>[(u-.5)*(w+.35),2.42+.60*v,side*(d/2+.18)*(1-v)]);
    box(p,wood,0,2.38,0,w+.24,.12,d+.22);
    box(p,light,0,2.27,.10,.40,.13,.39);
    if(i===0){
     box(p,0x484336,0,1.60,-d*.35,w*.57,1.2,.15);
     const cv=canvas(256,128,(c,w,h)=>{c.fillStyle='#efe8cf';c.fillRect(0,0,w,h);c.fillStyle='#4c5d4b';c.font='bold 28px serif';c.textAlign='center';c.fillText('観光案内',128,36);c.strokeStyle='#897f60';c.lineWidth=8;c.beginPath();c.moveTo(29,98);c.lineTo(100,65);c.lineTo(155,98);c.lineTo(221,64);c.stroke();});
     plane(p,unlit(0xffffff,{map:texture(cv)}),0,1.60,-d*.35+.087,w*.54,1.13);
     r45Solid.fixture(p,0,0,-d*.35,w*.57,.20,'tour board');
    }else{
     for(let x of [-w*.27,w*.27])box(p,wood,x,.42,-d*.35,w*.40,.12,.48);
     r45Solid.fixture(p,0,0,-d*.35,w*.95,.55,'bench');
    }
   }else{
    // Fully contained low stone garden, decorative lantern and maple
    // or ornamental flower shape. Simple baked meshes, no shadow pass.
    const w=q.w-.35,d=q.d-.35;
    box(p,0x817b6b,0,.28,0,w,.42,d);
    box(p,0x4b4935,0,.51,0,w-.22,.08,d-.22);
    r45Solid.fixture(p,0,0,0,w,d,'garden');
    rod(p,0x785b42,[0,.48,-.18],[0,2.45,-.12],.13,.065,8);
    for(let k=0;k<5;k++){const a=k*2.39996,rad=.53+(k%2)*.20,x=sin(a)*rad,z=cos(a)*rad;
     rod(p,0x785b42,[0,1.55,-.12],[x,2.16,z],.052,.032,6);
     oval(p,i===1?[0x9f603b,0xbd7846,0x9b8051][k%3]:[0x456e49,0x65945c,0x769b6b][k%3],x,2.17+(k%3)*.20,z,1.0,.65,.95,0,0,7);
    }
    for(let k=0;k<7;k++){const x= (k%4-1.5)*.68,z=k<4?-.85:.87;
     oval(p,leaf,x,.64,z,.51,.25,.39,0,0,7);
     oval(p,i===1?0xdab583:0xd39fb4,x,.81,z,.24,.15,.24,0,0,6);
    }
    box(p,0x9c9080,w*.35,.66,-d*.31,.34,.27,.34);
    box(p,light,w*.35,.88,-d*.31,.21,.17,.21);
    box(p,0x6b6357,w*.35,1.02,-d*.31,.37,.12,.37);
   }
   nightR19.register(q.x,gradeY(-q.x)+.36,-q.s,5,4,0,0);
  }
 }
 function* crossingJobs(parent,approaches){
  if(crossingRoot)return;
  crossingMats();crossingRoot=group(parent);crossingRoot.name='R38 B accessible crossing public realm';
  const solid=group(crossingRoot),signals=group(crossingRoot);
  for(const b of [[-725,-706.9,276.3,293.55],[-693.0,-675.0,276.3,293.55],[-725,-704.7,247.65,264.65],[-695.1,-674.5,247.65,264.65]])yield* plaza(solid,...b);
  for(const input of approaches){
   yield;const a={...input,markA:input.dir===0?PI/2:input.a};
   // A thin stop bar, with its leading stop geometry exactly on the
   // existing rule boundary; east approach now perpendicular to B pad.
   const z=world(a.stopX,a.stopS,a.markA,-2.05,0);
   if(!roadRect(solid,z.x,z.s,a.markA,3.9,.36,stripe))stats.buildFailures.push('stop line '+a.dir);
   const lo=endPoint(a,2.35,-1),hi=endPoint(a,2.35,1);
   let n=0;
   const total=lo+hi-.7,cols=Math.floor(total/.7);
   for(let j=0;j<cols;j++){
    const lat=-lo+.35+.35+j*.7,point=world(a.stopX,a.stopS,a.markA,lat,2.35);
    if(roadRect(solid,point.x,point.s,a.markA,.51,2.15,stripe))n++;
   }
   stats.crossings.push({dir:a.dir,stopX:a.stopX,stopS:a.stopS,heading:a.markA,roadWidth:lo+hi,stripes:n});
   waitingPlace(solid,a,lo,-1);waitingPlace(solid,a,hi,1);
   // One readable advance warning in each actual left lane. No lane
   // arrows or centre lines are redrawn or changed.
   const d=a.dir===0?680:724,q=a.dir<2?{x:-d,s:a.dir===0?lineS(d):downLineS(d),a:bearing(d)+(a.dir===1?PI:0)}:a.dir===2?{x:-697.90,s:303,a:PI}:{x:-702.15,s:246,a:0};
   if(roadRect(solid,q.x,q.s,q.a,1.35,2.66,roadWord))stats.approachMarks.push({dir:a.dir,...q});
   // Reuse existing mast position, one discreet vehicle-facing plate
   // under the high head to explain the new ALL-RED walk interval.
   const original=stats.heads.find(z=>z.dir===a.dir);
   if(original){
    const n=group(signals,original.x,gradeY(-original.x)+.18,-original.s,input.a);
    box(n,0x354143,0,4.0,.18,1.94,.55,.10);
    const cv=canvas(192,64),map=texture(cv),mat=unlit(0xffffff,{map,toneMapped:false});
    plane(n,mat,0,4.0,.24,1.84,.46);
    vehicleTimers.push({dir:a.dir,cv,map,last:''});
   }
  }
  yield* cornerFurniture(solid);yield* r52Corners(solid);
  yield;
  // Bake static materials, including the two shared pedestrian icon mats.
  // Retain only four small status plates as separate updateable meshes.
  bake(solid);
  for(const m of solid.children){m.castShadow=false;m.receiveShadow=true;stats.fixtureMeshes++;stats.fixtureTriangles+=(m.geometry.index?.count||0)/3;}
 }
 function buildCrossings(parent,approaches){for(const _ of crossingJobs(parent,approaches)){} }
 function updateCrossings(p,aspect){
  if(!crossingRoot)return;
  const walk=aspect===0;
  // A tiny texture per existing mast, refreshed only on a whole-second change.
  for(const v of vehicleTimers){
   const a=loopR26.aspect(p,v.dir),mode=loopR26.signalAuditB(p).kind,time=loopR26.signalRemainingB(p,v.dir),key=a+':'+mode+':'+time;
   if(v.last===key)continue;v.last=key;
   const c=v.cv.getContext('2d');c.fillStyle='#17262c';c.fillRect(0,0,192,64);
   c.strokeStyle='#68777b';c.lineWidth=3;c.strokeRect(2,2,188,60);
   c.fillStyle=['#48f6b0','#ffc348','#ff746c'][a];c.textAlign='center';c.textBaseline='middle';
   c.font='bold 36px sans-serif';c.fillText(mode==='priority'?'YIELD':['GO','WAIT','STOP'][a],time==null?96:57,33);
   if(time!=null){c.font='bold 46px monospace';c.fillText(String(time).padStart(2,'0'),148,33);}v.map.needsUpdate=true;
  }
  // Both icons have a faint unlit inactive state; the green icon is
  // never active if a vehicle movement can legally be green.
  redPed.color.set(walk?0x10251d:0xff433f);
  greenPed.color.set(walk?0x30f3a8:0x092d22);
  if(stats.pedestrianAspect!==aspect){
   for(const m of walkPanels)m.material=walk?walkBoard:stopBoard;
   for(const h of stats.pedestrianHeads)h.phase=aspect;
   stats.pedestrianAspect=aspect;
  }
 }
 let bMat=null;
 function pavement(){
  if(bMat)return bMat;
  // Keep the familiar asphalt texture but avoid repeated roughness-map
  // glints at this small conflict area. Weather still controls road tint,
  // wetness and illumination through the existing registry.
  bMat=laneMat.clone();
  if(context){bMat.roughnessMap=null;bMat.normalScale?.set(.36,.36);bMat.roughness=.93;bMat.metalness=.015;bMat.envMapIntensity=.18;registerEnvMat(bMat);roadSurfaceMats.push(bMat);cinematicArt.registerSurface(bMat,'asphalt',1,1);}
  return bMat;
 }
 function reserveBoard(parent){
  const x=-714.4,s=222.4,a=PI;
  // The former sign stood inside the playable U-turn apron. The whole
  // replacement panel, including support, is now outside it.
  if(!rectClear(x,s,a,4.55,.65)||!groundClear(x,s,.55)){stats.buildFailures.push('reserve sign');return false;}
  const g=group(parent,x,gradeY(-x)+.06,-s,a);
  r45SolidPost(g,0,0,-.17,.08,"sign");
  rod(g,0x7e898a,[0,-.28,-.17],[0,2.9,-.17],.08);
  box(g,0x59666d,0,2.53,0,4.50,.93,.13);
  plane(g,new T.MeshBasicMaterial({map:texture(canvas(840,180,c=>{c.fillStyle='#124c81';c.fillRect(0,0,840,180);c.strokeStyle='#fff';c.lineWidth=6;c.strokeRect(8,8,824,164);c.fillStyle='#fff';c.font='bold 58px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('転回所　｜　预留支线',420,90);})),toneMapped:false}),0,2.53,.08,4.4,.84);
  stats.reserve={x,s,a,w:4.55,d:.65,r:.55};stats.footprints.push({type:'reserve',dir:'reserve',x,s,r:.55});
  return true;
 }
 return {build,stats,rectClear,pavement,reserveBoard,buildCrossings,crossingJobs,updateCrossings};
})();
