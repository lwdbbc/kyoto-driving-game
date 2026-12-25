'use strict';
// R27: approved V1. Old R26 independent Gion loop is retired. The original
// outbound carriageway remains; after the summit the return turns at B and
// reaches the SAME initial intersection A from its northern approach.
const loopR26=(()=>{
 const B=700, roadS=318, returnS=286, half=6.6, leftEdge=-2.45,rightEdge=6.55,laneSeparation=4.1, ids=['ninen','sannen'],sites={ninen:590,sannen:115};
 const siteS=id=>id==='ninen'?roadS:returnS;
 const points=[],zones=[],nodes=new Map(),lots=new Map(),lamps=[];
 function add(x,s){let a=points.at(-1);if(a&&Math.hypot(x-a.x,s-a.s)<.001)return;points.push({x,s,m:a?a.m+Math.hypot(x-a.x,s-a.s):0});}
 function line(x,s){let a=points.at(-1),n=Math.ceil(Math.hypot(x-a.x,s-a.s)/.6);for(let i=1;i<=n;i++)add(mix(a.x,x,i/n),mix(a.s,s,i/n));}
 function curve(b,c,d){let a=points.at(-1),n=Math.ceil((Math.hypot(a.x-b[0],a.s-b[1])+Math.hypot(b[0]-c[0],b[1]-c[1])+Math.hypot(c[0]-d[0],c[1]-d[1]))/.6);for(let i=1;i<=n;i++){let t=i/n,q=1-t;add(q*q*q*a.x+3*q*q*t*b[0]+3*q*t*t*c[0]+t*t*t*d[0],q*q*q*a.s+3*q*q*t*b[1]+3*q*t*t*c[1]+t*t*t*d[1]);}}
 // Guide coordinates are the LEFT travel lane, not the road center.
 // The right lane is 4.1m across. Keep the old x endpoints, shorten
 // north excursions, and move the two independent bays toward B and A.
 add(-714,hillS(714)+.7);
 curve([-707,hillS(714)+.7],[-702,276],[-702,284]);
 line(-702,305);curve([-702,313],[-696,318],[-687,318]);
 line(-435,318);curve([-365,318],[-240,286],[-170,286]);
 line(-35,286);curve([-12,286],[2.15,276],[2.15,259]);
 line(2.15,232);line(2.15,207);
 const length=points.at(-1).m,returnM=0;
 const buckets=new Map(),key=(x,s)=>Math.floor(x/20)+':'+Math.floor(s/20);
 for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];for(let x=Math.floor((min(a.x,b.x)-half-2)/20);x<=Math.floor((max(a.x,b.x)+half+2)/20);x++)for(let s=Math.floor((min(a.s,b.s)-half-2)/20);s<=Math.floor((max(a.s,b.s)+half+2)/20);s++){let k=x+':'+s;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i);}}
 function point(m){m=sat(m,0,length);let l=0,r=points.length-1;while(r-l>1){let i=(l+r)>>1;if(points[i].m<=m)l=i;else r=i;}const a=points[l],b=points[r],t=(m-a.m)/(b.m-a.m||1);return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),a:Math.atan2(a.x-b.x,b.s-a.s)};}
 function project(x,s,local=false){let best=null,near=buckets.get(key(x,s)),indices=local?(near||[]):near||Array.from({length:points.length-1},(_,i)=>i);for(let i of indices){let a=points[i],b=points[i+1],dx=b.x-a.x,ds=b.s-a.s,t=sat(((x-a.x)*dx+(s-a.s)*ds)/(dx*dx+ds*ds||1)),X=a.x+t*dx,S=a.s+t*ds,off=Math.hypot(x-X,s-S);if(!best||off<best.off)best={m:mix(a.m,b.m,t),index:i,x:X,s:S,off,heading:Math.atan2(-dx,ds)};}return best;}
 function lotContains(x,s){return ids.some(id=>abs(x+sites[id])<19.8&&s>=siteS(id)-.1&&s<siteS(id)+16);}
 function lotAt(p){return ids.filter(id=>p.s>siteS(id)+2.6&&p.s<siteS(id)+16).map(spotBy).find(b=>abs(p.x-b.x)<19.8)||null;}
 const lateral=(q,x,s)=>(x-q.x)*cos(q.heading)+(s-q.s)*sin(q.heading);
 function inLane(q,x,s){if(!q||q.off>half+.2)return false;let z=lateral(q,x,s);return z>leftEdge&&z<rightEdge;}
 function tApron(x,s){return x>-716&&x<-684&&s>265.1&&s<275.5||x>-707&&x<-693&&s>=270&&s<291;}
 function road(x,s){const q=project(x,s,true);return lotContains(x,s)||tApron(x,s)||inLane(q,x,s);}
 function branch(p){let q=project(p.x,p.s,true);return !!p.r26Active||inLane(q,p.x,p.s)&&q.m>15&&p.s>max(264,centerS(-p.x)+10)||lotContains(p.x,p.s);}
 function junction(){return false;} // no selectable Gion fork
 function toggle(){return false;} // existing T button enables homeDrive
 function stage(p){if(p.s<270&&abs(p.x)<10)return 'A · 东岸十字路口';if(-p.x>B-35&&p.s<305)return 'B · 丁字路口返程';if(p.x<-365)return '二年坂 · 新回程';if(p.x<-60)return '三年坂 · 新回程';return '返回起点十字路口';}
 function trace(){return {points,length,turn:0,lot:length,curves:[],stations:ids.map(id=>({b:spotBy(id),m:project(-sites[id],siteS(id)).m}))};}
 function frame(p){const q=project(p.x,p.s);return {...q,trace:trace(),back:false,loop:true,left:length-q.m,turn:0};}
 function tick(p){
  if(trip.mode==='demo')return;
  if(p.r27BMovement!=null&&(p.x<-719||p.x>-682||p.s>294||p.s<258))p.r27BMovement=null;
  const q=project(p.x,p.s,true);
  if(!p.r26Complete&&trip.leg===1&&q&&inLane(q,p.x,p.s)&&q.m>12&&q.m<length-22&&p.s>max(268,centerS(-p.x)+10)){p.r26Active=true;p.r27Return=true;}
  if(p.r26Active&&q&&inLane(q,p.x,p.s)&&p.s<232.5&&abs(p.x)<5&&p.r27Return&&!p.r26Complete&&cos(p.a)<-.5){
   p.r26Active=false;p.r26Complete=true;trip.r27Laps=(trip.r27Laps||0)+1;
   trip.log.push({what:'完成环线 · 清水寺经二年坂、三年坂回到开头十字路口',t:trip.time});flash('✓ 环线完成 · 已返回起点十字路口',5);
  }
 }
 // Three exclusive movement phases, amber and all-red clearance.
 const phase=p=>((p.time%36)+36)%36;
 const movement=v=>v===true?1:v===false?0:Number(v);
 function aspect(p,dir){let t=phase(p),k=movement(dir),begin=[0,12,24][k],dt=t-begin;
  // The phase schedule is exclusive; additionally keep other entries red
  // while an already-authorized player or NPC still clears the conflict box.
  if(p.r27BMovement!=null&&p.r27BMovement!==k)return 2;
  if(k!==2&&cars.some(c=>!c.pending&&c.dir<0&&(c.phase==='turn'&&c.n<35||c.phase==='lane'&&c.commitNorth&&c.m<northM+8)))return 2;
  return dt>=0&&dt<9?0:dt>=9&&dt<10?1:2;
 }
 const green=(p,dir)=>aspect(p,dir)===0;
 const northStop=289.1, northLine=286;
 function bApproach(p){
  let d=-p.x,down=sin(p.a)<-.5;
  if(p.gear<=0)return null;
  if(abs(p.x+698)<7&&cos(p.a)<-.65&&p.s>=northLine&&p.s<320)return {dir:2,down:2,gap:p.s-northStop};
  return !branch(p)&&abs(p.s-centerS(d))<5.0&&(down?d>=713&&d<755:d>=650&&d<=689)?{dir:down?1:0,down,gap:down?d-716.1:686.0-d}:null;
 }
 function waitB(p){const a=bApproach(p);return !!a&&a.gap<5&&!green(p,a.dir);}
 function waitA(p){return p.r26Active&&abs(p.x)<4.7&&p.s>=240&&p.s<280&&signalState.phase!==0;}
 function frontA(p){
  if(!(p.r26Active||p.r26Complete&&p.home)||Math.abs(p.x)>5||p.s<210||p.s>335||cos(p.a)>-.65)return null;
  let cars=[{x:2.17,s:p.unit??106,a:PI,v:0},{x:2.15,s:passingS(p),a:PI,v:0}];
  if(typeof extraTraffic!=='undefined')cars.push(...extraTraffic.filter(c=>c.mesh.root.visible&&!c.pending));
  let nearest=null;
  for(let c of cars){let gap=p.s-c.s-(2.5+(c.mesh?.halfL||2.5));if(Math.abs(c.x-p.x)<2.25&&gap>=-1&&gap<35&&(!nearest||gap<nearest.gap))nearest={gap,v:cos(c.a)<-.5?max(0,c.v||0):0};}
  return nearest;
 }
 function waitQueue(p){const f=frontA(p);return !!f&&f.gap<14&&f.v<2.0;}
 function waitTraffic(p){const q=project(p.x,p.s,true),g=trafficGap(p,q);return branch(p)&&!!g&&g.gap<14&&g.v<2;}
 function routeSpeed(q){
  if(!q)return 5.2;let p=point(q.m);
  if(q.m<30||p.x<-685&&p.s<318||p.x>-42)return 3.25;
  // Short designated scenic approaches. Central clear connector can
  // sustain 30 km/h, avoiding a long 20 km/h empty stretch.
  if(ids.some(id=>abs(p.x+sites[id])<48))return 5.25;
  return 8.0;
 }
 function limit(p){const q=project(p.x,p.s,true);if(!branch(p)&&!(q&&q.off<7&&p.s>max(264,centerS(-p.x)+10)))return null;return routeSpeed(q)<5?20:routeSpeed(q)<6?20:30;}
 function capFor(p,target){
  let a=bApproach(p);if(a&&!green(p,a.dir)){let gap=max(0,a.gap);target=min(target,sqrt(3.4*gap),gap*.85);}
  if(waitA(p)){let gap=max(0,p.s-249);target=min(target,sqrt(3.4*gap),gap*.85);}
  const f=frontA(p);if(f){let gap=max(0,f.gap-3.5);target=min(target,f.v+gap*.54,sqrt(3.4*gap)+f.v);if(f.gap<3.7)target=0;}
  const q=project(p.x,p.s,true);
  if(branch(p)&&q&&q.m>20&&p.s>centerS(-p.x)+9&&!p.entry&&!lotAt(p)){
   target=min(target,routeSpeed(q));
   const g=trafficGap(p,q);if(g){let gap=max(0,g.gap-4);target=min(target,g.v+gap*.48,sqrt(3.2*gap)+g.v);if(g.gap<3.8)target=0;}
  }
  return target;
 }
 function control(p,c,manual){if(!assisted&&!p.home)return;let goal=capFor(p,16);if(goal<15){let z=pedal(p,{goal,steer:c.steer});c.gas=min(c.gas,z.gas);c.brake=max(c.brake,z.brake);}}
 function violation(p,prev){if(trip.mode==='demo'||trip.ended)return;
  const d=-p.x,pd=-prev.x;
  const dir=abs(p.s-centerS(d))<5&&pd<689&&d>=689?0:abs(p.s-centerS(d))<5&&pd>713&&d<=713?1:abs(p.x+698)<7&&prev.s>northLine&&p.s<=northLine?2:-1;
  const wasRed=dir>=0&&aspect(p,dir)===2;
  if(dir>=0)p.r27BMovement=dir;
  if(wasRed){
   const token='B'+Math.floor(p.time/36)+':'+dir;if(trip.flags.r27Red!==token){trip.flags.r27Red=token;offense('red','丁字路口闯红灯',PRICES.penalties.red);error('丁字路口 · 红灯越线');}
  }
  if(p.r26Active&&prev.s>246&&p.s<=246&&abs(p.x)<5&&signalState.phase===2){incident('red');error('起点十字路口 · 红灯越线');}
 }
 function nav(p,make){const f=frame(p),b=spotBy(p.entry)||bayAt(p)||inLot(p),q=point(f.m+11),turn=angleDiff(q.a,f.heading);
  if(b?.r26)return navParking(p,b,make);
  if(p.hand)return make('park','手刹已拉起','按 B 松开手刹','B');if(!p.gear)return make('park','当前为 P 挡','按 P 切回前进挡','P');if(!p.engine)return make('park','发动机已关闭','按 I 点火','I');
  const bc=bApproach(p);if(bc?.dir===2){if(!green(p,2))return make('stop','B 丁字路口 · 回程来车红灯','停在停止线前 · 禁止逆行八幡','S');return make('bendR','B 丁字路口 · 右转清水寺','双向回程来车 · 禁止逆行八幡','W');}
  const prox=project(p.x,p.s,true),against=prox&&abs(angleDiff(p.a,prox.heading))>PI/2;
  if(against)return make('straight','双向路 · 前往 B 丁字路口','请靠左行驶 · B 右转清水寺','W',stage(p));
  if(waitA(p))return make('stop','A 十字路口 · 红灯停车','绿灯直行到原起点','S');if(waitQueue(p))return make('stop','A 十字路口 · 跟车等候','与前车保持距离','S');
  return make(abs(turn)>.24?(turn>0?'bendL':'bendR'):'straight',p.s<280&&abs(p.x)<8?'A 十字路口 · 即将完成环线':'沿蓝色新回程 · '+stage(p),(p.home?'按住 W · 可接管':'T 启用返程引导')+' · 剩余 '+metres(f.left),p.home?'W':'T',stage(p));
 }
 for(let m=0;m<length;m+=36)zones.push({lo:m,hi:min(length,m+36),mid:point(m+18)});
 function strip(g,z,lo,hi,mat,h=0){return grid(g,mat,max(1,Math.ceil((hi-lo)/1.2)),1,(u,v)=>{let p=point(mix(lo,hi,u)),w=mix(z[0],z[1],v),x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);return [x,gradeY(-x)+h,-s];});}
 function sign(g,p,txt,side=1){const w=side<0?-4.5:8.6,x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);siteBoard(g,x,gradeY(-x)+.05,-s,p.a,txt,5.2,'#176579','#fff8d8');}
 let base,hardware;
 function createBase(){
  base=group();
  // Low, continuous supporting ground between old road and new path. Avoid
  // layering across existing carriageways; road geometry uses same grade.
  grid(base,greenGround,100,15,(u,v)=>{let x=mix(-740,16,u),s=mix(278,351,v);return [x,gradeY(-x)-.20,-s];});
  grid(base,greenGround,30,24,(u,v)=>{let x=mix(-736,-673,u),s=mix(247,340,v);return [x,gradeY(-x)-.12,-s];});
  // Flat, visibly T-shaped junction pad and three continuous approaches.
  grid(base,laneMat,28,8,(u,v)=>{let x=mix(-716,-684,u),s=mix(265.1,275.5,v);return [x,gradeY(-x)+.041,-s];});
  grid(base,laneMat,12,16,(u,v)=>{let x=mix(-707,-693,u),s=mix(270,291,v);return [x,gradeY(-x)+.041,-s];});
  strip(base,[leftEdge,rightEdge],0,length,laneMat,.032);
  strip(base,[-23,leftEdge],15,length-44,greenGround,-.12);strip(base,[rightEdge,24],15,length-44,greenGround,-.12);
  bake(base);
 }
 function createHardware(){
  hardware=group();
  const yellow=unlit(0xffe0a1);
  const approaches=[
   {dir:0,stopX:-689,stopS:centerS(689),a:bearing(689),headX:-706,headS:265.8,txt:'清水寺　直進'},
   {dir:1,stopX:-713,stopS:centerS(713),a:bearing(713)+PI,headX:-694,headS:274.9,txt:'二年坂　三年坂　左折'},
   {dir:2,stopX:-700,stopS:northLine,a:PI,headX:-694.5,headS:273.8,txt:'清水寺　右折'}
  ];
  for(const a of approaches){
   const node=group(hardware,a.headX,gradeY(-a.headX),-a.headS,a.a);
   rod(node,0x696a62,[0,0,0],[0,4.2,0],.10);
   // Main head is easy to read: green, amber, red. A lower synchronized
   // head is visible below the iPhone HUD.
   rod(node,0x696a62,[0,4.1,0],[2.3,4.1,0],.08);
   box(node,0x232e31,2.3,4.1,0,1.74,.58,.22);
   box(node,0x232e31,0,2.4,.01,.53,1.28,.25);
   const list=[];
   for(let i=0;i<3;i++){const m=unlit(0x29332e);disk(node,m,1.76+i*.54,4.1,.14,.205,.03,12);disk(node,m,0,2.81-i*.39,.17,.16,.03,12);list.push(m);}
   lamps.push({dir:a.dir,list});
   // Project pavement markings onto the actual grade. Zebra crossings
   // sit between the individual approach stop line and the conflict area.
   const ca=cos(a.a),sa=sin(a.a);
   function mark(lat,fwd,w,d,mat){grid(hardware,mat,2,2,(u,v)=>{let l=lat+(u-.5)*w,z=fwd+(v-.5)*d,x=a.stopX+l*ca-z*sa,ss=a.stopS+l*sa+z*ca;return [x,gradeY(-x)+.085,-ss];});}
   mark(a.dir===2?-2.05:0,0,a.dir===2?4.1:5.8,.24,signalWhite);
   for(let i=0;i<8;i++)mark(-2.75+i*.78,3.1,.42,1.85,signalWhite);
   const sx=a.stopX-6.15*cos(a.a),ss=a.stopS-6.15*sin(a.a);siteBoard(hardware,sx,gradeY(-sx)+.05,-ss,a.a,a.txt,3.85,'#176579','#fff8d8');
  }
  const d=660,s=centerS(d);for(let k of [0,12,24]){let dd=d+k,q={x:-dd,s:lineS(dd),a:bearing(dd)};let o=group(hardware,q.x,gradeY(dd)+.04,-q.s,q.a);floor(o,signalWhite,0,.02,.35,.16,1.4);for(let side of [-1,1]){let z=floor(o,signalWhite,side*.23,.025,-.32,.13,.75);z.rotation.y=side*.6;}}
  sign(hardware,{x:-654,s:lineS(654),a:bearing(654)},'八幡神社先　一方通行',-1);
  sign(hardware,{x:-875,s:lineS(875),a:bearing(875)},'清水寺　P　直進',-1);
  sign(hardware,{x:-915,s:hillS(915),a:bearing(915)+PI},'帰路　二年坂　三年坂',1);
 }
 function createZone(z){let g=group(),{lo,hi}=z;
  strip(g,[leftEdge,rightEdge],lo,hi,laneMat,.044);
  // White center divider on the real lane boundary, two solid edge
  // lines. Blue guidance is an additional short dashed left-lane cue.
  for(let k=max(lo,22);k<hi;k+=5)strip(g,[1.99,2.11],k,min(hi,k+2.6),signalWhite,.062);
  for(const edge of [leftEdge+.16,rightEdge-.16])strip(g,[edge-.045,edge+.045],max(lo,20),hi,signalWhite,.061);
  for(let k=max(lo,23);k<hi;k+=9)strip(g,[-.08,.08],k,min(hi,k+4),unlit(0x62b3d2),.067);
  for(let side of [-1,1]){
   for(let k=lo;k<hi;k+=5){let end=min(hi,k+5),p=point((k+end)/2);if(side<0&&ids.some(id=>abs(p.x+sites[id])<20&&abs(p.s-siteS(id))<2))continue;
     // no curb/surface obstruction at shared T and A.
     if(k<15||p.s<264&&abs(p.x)<9)continue;
     strip(g,side<0?[leftEdge-1.35,leftEdge]:[rightEdge,rightEdge+1.35],k,end,sideMat,.085);
    }
   if(lo>20)strip(g,side<0?[leftEdge-10,leftEdge-1.35]:[rightEdge+1.35,rightEdge+10],lo,hi,greenGround,-.08);
  }
  for(let t=max(lo+6,23);t<hi-2;t+=15){let p=point(t);if(p.s<267&&abs(p.x)<9)continue;let o=group(g,p.x,gradeY(-p.x)+.064,-p.s,p.a);floor(o,unlit(0xb3dce8),0,.003,.4,.18,1.65);for(let side of [-1,1]){let q=floor(o,unlit(0xb3dce8),side*.24,.004,-.36,.15,.80);q.rotation.y=side*.6;}
   let ox=p.x+laneSeparation*cos(p.a),os=p.s+laneSeparation*sin(p.a),reverseArrow=group(g,ox,gradeY(-ox)+.064,-os,p.a+PI);floor(reverseArrow,signalWhite,0,.004,.35,.14,1.45);for(let side of [-1,1]){let z=floor(reverseArrow,signalWhite,side*.22,.006,-.33,.14,.72);z.rotation.y=side*.6;}
   if(t>17&&Math.floor(t/15)%3===0){let x=p.x+8.3*cos(p.a),s=p.s+8.3*sin(p.a);lamp(g,x,gradeY(-x),-s,2.6,false);nightR19.register(x,gradeY(-x)+.04,-s,4.8,4.4,0,0);}
  }
  if(lo<36)sign(g,point(25),'二年坂　三年坂　帰路');
  if(lo>length-120&&lo<length-75)sign(g,point(lo+12),'起点交差点　直進');
  if(Math.floor(lo/36)%4===2&&lo>70&&lo<length-120)sign(g,point(lo+12),stage({x:point(lo+12).x,s:point(lo+12).s}));
  bake(g);nodes.set(z,g);
 }
 function makeLot(b){const g=group();grid(g,laneMat,24,4,(u,v)=>{let x=b.x+mix(-19.8,19.8,u),s=mix(siteS(b.id),siteS(b.id)+16,v);return [x,gradeY(-x)+.055,-s];});bayOutline(g,b);siteBoard(g,b.x-6,gradeY(b.d)+.05,-b.s-3,-PI/2,'P　'+b.name,4.8);bake(g);lots.set(b.id,g);}
 // The same 3D traffic body/physics hooks as the accepted R24/R23
 // fleet, with actual independent left-hand lanes in the new corridor.
 const cars=[],trafficStats={spawned:0,passed:0,stops:0,northTurns:0,minClearance:Infinity};
 let owner=null,spawned=false;
 const northM=project(-702,northStop).m;
 function npcPose(m,dir){let q=point(m);if(dir>0)return q;return {x:q.x+laneSeparation*cos(q.a),s:q.s+laneSeparation*sin(q.a),a:q.a+PI};}
 const northPath=[];let n0=npcPose(northM,-1);
 function pushNorth(x,s){let last=northPath.at(-1);northPath.push({x,s,m:last?last.m+Math.hypot(x-last.x,s-last.s):0});}
 pushNorth(n0.x,n0.s);
 for(let j=1;j<=60;j++){let t=j/60,u=1-t;pushNorth(u*u*u*n0.x+3*u*u*t*(-697.9)+3*u*t*t*(-706)+t*t*t*(-716),u*u*u*n0.s+3*u*u*t*276+3*u*t*t*lineS(716)+t*t*t*lineS(716));}
 for(let d=716.5;d<850;d+=.5)pushNorth(-d,lineS(d));
 function northPoint(m){let i=1;while(i<northPath.length-1&&northPath[i].m<m)i++;let a=northPath[i-1],b=northPath[i],t=sat((m-a.m)/(b.m-a.m||1));return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),a:Math.atan2(a.x-b.x,b.s-a.s)};}
 function createCar(dir){let mesh=dir>0?buildKyotoTaxi():buildKeiTruck(),kind=dir>0?'taxi':'truck';trafficArt.registerHill(mesh);return {mesh,kind,dir,m:dir>0?115:length-65,v:dir>0?6.5:6.4,pending:false,signalSide:0,serial:1,commitNorth:false,turned:false,met:false,phase:'lane'};}
 function trafficCars(){return cars.filter(c=>!c.pending&&c.mesh.root.visible);}
 function trafficGap(p,q){
  if(!q)return null;let best=null;
  for(const c of cars){if(c.pending||c.phase!=='lane')continue;let dx=c.x-p.x,ds=c.s-p.s,along=ds*cos(p.a)-dx*sin(p.a),lat=dx*cos(p.a)+ds*sin(p.a);
   if(along>0&&along<42&&abs(lat)<2.05){let gap=along-2.5-c.mesh.halfL,v=abs(angleDiff(c.a,p.a))<.8?c.v:0;if(!best||gap<best.gap)best={gap,v};}
  }
  return best;
 }
 function updateTraffic(p,dt){
  if(owner!==p){owner=p;spawned=false;for(const c of cars){c.pending=true;c.mesh.root.visible=false;}Object.assign(trafficStats,{spawned:0,passed:0,stops:0,northTurns:0,minClearance:Infinity});}
  if(!spawned&&p.go&&(branch(p)||trip.leg===1&&-p.x>700&&-p.x<758&&sin(p.a)<-.5)){
   spawned=true;
   for(let dir of [1,-1]){let idx=dir>0?0:1,c=cars[idx];if(!c){c=createCar(dir);cars[idx]=c;}else Object.assign(c,{dir,m:dir>0?115:length-65,v:6.2,pending:false,signalSide:0,phase:'lane',commitNorth:false,turned:false,met:false,stopped:false});
    Object.assign(c,npcPose(c.m,c.dir));if(dir>0){c.pending=true;c.phase='spawn';c.mesh.root.visible=false;}else trafficStats.spawned++;
   }
  }
  for(const c of cars){
   if(c.pending&&c.phase==='spawn'&&branch(p)){
    const f=project(p.x,p.s,true);
    if(f&&f.m<length-130){const m=f.m+65,pt=npcPose(m,1);
     // Start around the next bend only when the driver has entered. The
     // car is then a real visible leader, not always far out of view.
     if(Math.hypot(p.x-pt.x,p.s-pt.s)>46){Object.assign(c,pt,{m,v:5.5,phase:'lane',pending:false,commitNorth:false,met:false,stopped:false,signalSide:0});trafficStats.spawned++;}
    }
   }
   if(c.pending&&c.phase!=='spawn'&&spawned&&branch(p)){
    const m=c.dir>0?45:length-65,q=npcPose(m,c.dir);
    if(Math.hypot(p.x-q.x,p.s-q.s)>128&&cars.every(o=>o===c||o.pending||Math.hypot(o.x-q.x,o.s-q.s)>18)){
     Object.assign(c,q,{m,v:5,phase:'lane',pending:false,commitNorth:false,met:false,stopped:false,signalSide:0});trafficStats.spawned++;
    }
   }
   if(c.pending)continue;
   let want=0,q,next,prevV=c.v,oldM=c.m,oldN=c.n,oldPhase=c.phase;
   if(c.phase==='lane'){
    let f=point(c.m);want=min(c.dir>0?7.0:7.5,routeSpeed({m:c.m}));
    if(c.dir<0){
     const gap=c.m-northM;
     if(!c.commitNorth&&!green(p,2))want=min(want,max(0,gap*.8),sqrt(3.4*max(0,gap)));
     if(green(p,2)&&gap<12)c.commitNorth=true;
     if(c.commitNorth&&gap<.25){c.phase='turn';c.n=0;c.signalSide=2;trafficStats.northTurns++;}
    }else if(c.m>length-110){
     want=min(want,3.8);
     if(f.s>249&&f.s<280&&signalState.phase!==0)want=min(want,max(0,(f.s-249)*.82),sqrt(3.4*max(0,f.s-249)));
     const old=[{x:2.17,s:p.unit??106,a:PI,v:0},{x:2.15,s:passingS(p),a:PI,v:0},...extraTraffic.filter(o=>o.mesh.root.visible&&!o.pending)];
     for(let o of old){let gap=c.s-o.s-2.5-c.mesh.halfL;if(abs(c.x-o.x)<2.1&&gap>-1&&gap<33)want=min(want,max(0,(gap-4)*.6)+(o.v||0));}
    }
    // Actual player obstacle, not a scripted pass. Stop if the player
    // invades the lane; normal opposing lanes give ~2m clearance.
    let dx=p.x-c.x,ds=p.s-c.s,along=ds*cos(c.a)-dx*sin(c.a),lat=dx*cos(c.a)+ds*sin(c.a);
    if(along>0&&along<35&&abs(lat)<2.2)want=min(want,max(0,(along-8)*.7),sqrt(3.2*max(0,along-8)));
    if(c.dir<0&&abs(along)<9&&abs(lat)>2){trafficStats.minClearance=min(trafficStats.minClearance,abs(lat)-(.98+c.mesh.halfW));}
    if(c.dir<0&&!c.met&&along<-4&&Math.hypot(dx,ds)<19){c.met=true;trafficStats.passed++;}
    c.v=toward(c.v,want,dt*(want<c.v?4.5:1.8));
    next=sat(c.m+c.dir*c.v*dt,c.dir<0?northM:0,length);
    q=npcPose(next,c.dir);c.m=next;
    if(c.dir>0&&c.m>=length-.05)c.phase='leaveA';
   }else if(c.phase==='turn'){
    want=2.8;c.v=toward(c.v,want,dt*1.5);c.n=min(northPath.at(-1).m,c.n+c.v*dt);q=northPoint(c.n);if(c.n>26)c.signalSide=0;
    if(c.n>=northPath.at(-1).m-.05){c.phase='end';c.v=0;}
   }else if(c.phase==='leaveA'){c.v=3.6;q={x:2.15,s:c.s-c.v*dt,a:PI};if(c.s<70)c.phase='end';}
   else{c.v=0;if(Math.hypot(c.x-p.x,c.s-p.s)>95){c.pending=true;c.mesh.root.visible=false;}continue;}
   if(q){
    let dx=p.x-q.x,ds=p.s-q.s;
    if(abs(ds*cos(q.a)-dx*sin(q.a))<2.45+c.mesh.halfL&&abs(dx*cos(q.a)+ds*sin(q.a))<1.0+c.mesh.halfW){c.v=0;c.m=oldM;c.n=oldN;c.phase=oldPhase;}else Object.assign(c,q);
   }
   if(!c.stopped&&c.v<.07&&prevV>.15)trafficStats.stops++;c.stopped=c.v<.07;
   syncExtraTrafficVisual(c,p,dt,c.v<prevV-.025||c.v<.07);
  }
 }
 function update(p){
  let near=zones.filter(z=>Math.hypot(p.x-z.mid.x,p.s-z.mid.s)<105);
  if(startupR20.allowed){if(near.length&&!base)createBase();if(base)base.visible=near.length>0;
   if(Math.abs(p.x+B)<115&&!hardware)createHardware();
   if(hardware)hardware.visible=Math.abs(p.x+B)<145||p.x<-640;
   for(const a of lamps)for(let i=0;i<3;i++)a.list[i].color.set(i===aspect(p,a.dir)?[0x26e78c,0xffbd38,0xff3433][i]:0x29332e);
   const pending=near.filter(z=>!nodes.has(z)).sort((a,b)=>Math.hypot(p.x-a.mid.x,p.s-a.mid.s)-Math.hypot(p.x-b.mid.x,p.s-b.mid.s))[0];if(pending)createZone(pending);
   for(let id of ids){let b=spotBy(id);if(!lots.has(id)&&Math.hypot(p.x-b.x,p.s-b.s)<102)makeLot(b);}
  }
  for(let [z,g] of nodes)g.visible=near.includes(z);
  for(let [id,g] of lots){let b=spotBy(id);g.visible=Math.hypot(p.x-b.x,p.s-b.s)<107;}
 }
 function overview(){
  return '<svg viewBox="0 0 600 225" width="100%" role="img" aria-label="原去程橙色、新回程蓝色，B 丁字路口至清水寺短段双向" style="background:#f1f5ec;border-radius:10px;display:block"><path d="M35 180V151H440H566" stroke="#cd8439" stroke-width="6" fill="none"/><path d="M566 161H440V42H35V151" stroke="#3988a7" stroke-width="6" fill="none"/><g font-size="12" fill="#254748"><text x="20" y="143">A 起点</text><text x="90" y="143">四条</text><text x="158" y="143">祇园</text><text x="335" y="143">八幡</text><text x="415" y="137">B 丁字灯</text><text x="512" y="143">C 清水寺</text><text x="468" y="184">短段双向</text><text x="310" y="31">二年坂</text><text x="104" y="31">三年坂</text><text x="110" y="67" fill="#347aa3">← 新回程，回到 A</text><text x="300" y="180">八幡→B 单行</text></g><circle cx="35" cy="151" r="6" fill="#244e56"/><circle cx="440" cy="151" r="6" fill="#244e56"/><circle cx="566" cy="151" r="6" fill="#cd8439"/></svg><small>橙去程 · 蓝回程 · 非比例路线示意。第27轮修正 · 新回程双向。</small>';
 }
 return {B,roadS,returnS,siteS,ids,sites,routeSpeed,limit,trafficCars,updateTraffic,trafficStats,road,lotContains,lotAt,project,point,points,length,returnM,branch,junction,toggle,frame,stage,tick,control,nav,update,overview,green,aspect,bApproach,waitB,waitA,waitQueue,waitTraffic,capFor,violation};
})();
