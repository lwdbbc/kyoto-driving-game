'use strict';
// R37: B crossroads traffic engineering. This module owns only visible
// traffic furniture. The existing loopR26 road mask, four signal phases,
// legal stop lines and vehicle planner are the sole driving authorities.
const r37BJunction=(()=>{
 const stats={footprints:[],boards:[],heads:[],buildFailures:[]};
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
   return g;
 }
 function build(parent,a,lamps){
  const l=layouts[a.dir],pole=place(...l.pole,a.a,false),board=place(...l.board,a.a,true);
  if(!pole){stats.buildFailures.push('signal '+a.dir);return false;}
  // Each signal has a protected foundation outside the road and a high
  // mast arm. The three existing dynamic material slots still drive both
  // the overhead and lower head; no fifth timer/phase.
  island(parent,pole,.70);
  const n=group(parent,pole.x,gradeY(-pole.x)+.18,-pole.s,a.a),arm=l.arm+pole.shift;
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
  lamps.push({dir:a.dir,list});
  stats.footprints.push({type:'pole',dir:a.dir,x:pole.x,s:pole.s,r:.70});
  const main=world(pole.x,pole.s,a.a,arm,0);stats.heads.push({dir:a.dir,...main,height:4.79});
  if(board){
   island(parent,board,.53);
   const g=group(parent,board.x,gradeY(-board.x)+.17,-board.s,a.a);
   rod(g,0x7e898a,[0,0,-.17],[0,3.85,-.17],.095);
   box(g,0x59666d,0,3.10,0,4.39,2.35,.13);
   plane(g,paintedBoard(l.rows),0,3.10,.08,4.28,2.24);
   // Give the rear the usual unlettered grey sign face; the actual driver
   // direction reads the front and no contradictory mirrored text.
   box(g,0x849094,0,3.10,-.081,4.32,2.29,.025);
   stats.footprints.push({type:'signpole',dir:a.dir,x:board.x,s:board.s,r:.53});
   stats.boards.push({dir:a.dir,x:board.x,s:board.s,a:a.a,w:4.45,d:.65,rows:l.rows});
  }else stats.buildFailures.push('board '+a.dir);
  return true;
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
  rod(g,0x7e898a,[0,0,-.17],[0,2.9,-.17],.08);
  box(g,0x59666d,0,2.53,0,4.50,.93,.13);
  plane(g,new T.MeshBasicMaterial({map:texture(canvas(840,180,c=>{c.fillStyle='#124c81';c.fillRect(0,0,840,180);c.strokeStyle='#fff';c.lineWidth=6;c.strokeRect(8,8,824,164);c.fillStyle='#fff';c.font='bold 58px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('転回所　｜　预留支线',420,90);})),toneMapped:false}),0,2.53,.08,4.4,.84);
  stats.reserve={x,s,a,w:4.55,d:.65,r:.55};stats.footprints.push({type:'reserve',dir:'reserve',x,s,r:.55});
  return true;
 }
 return {build,stats,rectClear,pavement,reserveBoard};
})();
