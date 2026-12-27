'use strict';
// R37: B crossroads traffic engineering. This module owns only visible
// traffic furniture. The existing loopR26 road mask, four signal phases,
// legal stop lines and vehicle planner are the sole driving authorities.
const r37BJunction=(()=>{
 const stats={footprints:[],boards:[],heads:[],buildFailures:[],crossings:[],waitAreas:[],pedestrianHeads:[],approachMarks:[],plazas:[],pedestrianAspect:2,fixtureMeshes:0,fixtureTriangles:0,cornerFurniture:[]};
 // Ground plane coordinates; outside the commercial plots and bus bay.
 const layouts=[
  {pole:[-706.0,263.0],arm:4.8,board:[-682.8,266.6],rows:[['up','清水寺','直行'],['right','二年坂・三年坂','右转'],['left','転回所','预留支线']]},
  {pole:[-687.6,279.0],arm:5.7,board:[-723.2,277.9],rows:[['up','八幡神社・A','直行'],['left','二年坂・三年坂','左转'],['right','転回所','预留支线']]},
  {pole:[-691.3,281.1],arm:5.3,board:[-690.2,291.3],rows:[['right','清水寺','右转'],['left','八幡神社・A','左转'],['up','転回所','预留支线']]},
  {pole:[-706.2,260.7],arm:4.5,board:[-707.4,249.4],rows:[['up','二年坂・三年坂','直行'],['left','清水寺','左转'],['right','八幡神社・A','右转']]}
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
  // mast arm. The three existing dynamic material slots still drive both
  // the overhead and lower head; no fifth timer/phase.
  island(parent,pole,.70);
  const n=group(parent,pole.x,gradeY(-pole.x)+.18,-pole.s,a.a),arm=l.arm+pole.shift;
  r45SolidPost(n,0,0,0,.11,"signal");
  rod(n,0x737d80,[0,0,0],[0,4.85,0],.11);
  rod(n,0x68777c,[0,4.65,0],[arm,4.65,0],.075);
  rod(n,0x68777c,[0,4.76,0],[1.05,4.65,0],.045);
  const steel=0x242e32;
  box(n,steel,arm,4.61,0,1.94,.69,.30);
  box(n,steel,0,2.58,.03,.62,1.40,.30);
  const list=[];
  for(let i=0;i<3;i++){
    const m=unlit(0x29332e),x=arm-.60+i*.60,y=3.02-i*.44;
    disk(n,m,x,4.61,.18,.226,.04,14);disk(n,m,0,y,.22,.183,.04,12);
    box(n,steel,x,4.89,.27,.47,.09,.33);box(n,steel,0,y+.20,.28,.40,.07,.26);
    list.push(m);
  }
  bake(n);
  lamps.push({dir:a.dir,list});
  stats.footprints.push({type:'pole',dir:a.dir,x:pole.x,s:pole.s,r:.70});
  const main=world(pole.x,pole.s,a.a,arm,0);stats.heads.push({dir:a.dir,...main,height:4.79});
  if(board){
   island(parent,board,.53);
   const g=group(parent,board.x,gradeY(-board.x)+.17,-board.s,a.a);
   r45SolidPost(g,0,0,-.17,.095,"sign");
   rod(g,0x7e898a,[0,0,-.17],[0,3.85,-.17],.095);
   box(g,0x59666d,0,3.10,0,4.39,2.35,.13);
   plane(g,paintedBoard(l.rows),0,3.10,.08,4.28,2.24);
   // Give the rear the usual unlettered grey sign face; the actual driver
   // direction reads the front and no contradictory mirrored text.
   box(g,0x849094,0,3.10,-.081,4.32,2.29,.025);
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
 let padMat,tactileMat,roadWord,redPed,greenPed,walkBoard,stopBoard,walkPanels=[],crossingRoot;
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
   c.fillStyle='#96918b';c.fillRect(0,0,w,h);c.strokeStyle='#777671';c.lineWidth=3;
   for(let y=0;y<=128;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(128,y);c.stroke();
    for(let x=y%64===0?0:32;x<128;x+=64){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+32);c.stroke();}}
   for(let i=0;i<24;i++){c.fillStyle='rgba(224,218,205,.18)';c.fillRect((29*i)%128,(37*i)%128,9,3);}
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
 function plaza(g,x0,x1,s0,s1){
  let accepted=0;const pos=[],uv=[],idx=[];
  // Ground-only, sloped 0.8m tiles: clear the actual curb outline and
  // leave historic pagoda, storefronts, road and bus bay untouched.
  for(let x=x0;x<x1-.01;x+=.8)for(let s=s0;s<s1-.01;s+=.8){
   const w=min(.8,x1-x),d=min(.8,s1-s),X=x+w/2,S=s+d/2,b={x0:x-.04,x1:x+w+.04,s0:s-.04,s1:s+d+.04};
   if(!outsideShop(b)||!rectClear(X,S,0,w+.08,d+.08))continue;
   const i=pos.length/3;for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){const xx=x+u*w,ss=s+v*d;pos.push(xx,gradeY(-xx)+.125,-ss);uv.push(u,v);}idx.push(i,i+1,i+3,i,i+3,i+2);accepted++;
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
 function cornerFurniture(g){
  const corners=[[-713.5,286.7],[-686.7,286.4],[-713.5,255.6],[-686.7,257.9]];
  const colors=[[0x718c61,0x8da26a,0xc8aeb8],[0x56764d,0x7a975d,0xd3bd8c],[0x45644e,0x829c62,0xd0c29b],[0x647f56,0x92a06f,0xcd956d]];
  for(let i=0;i<corners.length;i++){
   let q=null;const [cx,cs]=corners[i],a=i<2?0:PI;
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
 function buildCrossings(parent,approaches){
  if(crossingRoot)return;
  crossingMats();crossingRoot=group(parent);crossingRoot.name='R38 B accessible crossing public realm';
  const solid=group(crossingRoot),signals=group(crossingRoot);
  for(const b of [[-716,-707,276.3,293.55],[-692.5,-681.5,276.3,293.55],[-716,-705,247.65,264.65],[-695,-684,247.65,264.65]])plaza(solid,...b);
  for(const input of approaches){
   const a={...input,markA:input.dir===0?PI/2:input.a};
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
    const plate=plane(n,stopBoard,0,4.0,.24,1.84,.46);walkPanels.push(plate);
   }
  }
  cornerFurniture(solid);
  // Bake static materials, including the two shared pedestrian icon mats.
  // Retain only four small status plates as separate updateable meshes.
  bake(solid);
  for(const m of solid.children){m.castShadow=false;m.receiveShadow=true;stats.fixtureMeshes++;stats.fixtureTriangles+=(m.geometry.index?.count||0)/3;}
 }
 function updateCrossings(p,aspect){
  if(!crossingRoot)return;
  const walk=aspect===0;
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
  if(context){bMat.roughnessMap=null;bMat.normalScale?.set(.36,.36);bMat.roughness=.93;bMat.metalness=.015;bMat.envMapIntensity=.18;registerEnvMat(bMat);roadSurfaceMats.push(bMat);}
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
 return {build,stats,rectClear,pavement,reserveBoard,buildCrossings,updateCrossings};
})();
