'use strict';
// R27: approved V1. Old R26 independent Gion loop is retired. The original
// outbound carriageway remains; after the summit the return turns at B and
// reaches the SAME initial intersection A from its northern approach.
const loopR26=(()=>{
 const B=700, roadS=390, returnS=roadS, half=4.15, ids=['ninen','sannen'],sites={ninen:485,sannen:245};
 const points=[],zones=[],nodes=new Map(),lots=new Map(),lamps=[];
 function add(x,s){let a=points.at(-1);if(a&&Math.hypot(x-a.x,s-a.s)<.001)return;points.push({x,s,m:a?a.m+Math.hypot(x-a.x,s-a.s):0});}
 function line(x,s){let a=points.at(-1),n=Math.ceil(Math.hypot(x-a.x,s-a.s)/.6);for(let i=1;i<=n;i++)add(mix(a.x,x,i/n),mix(a.s,s,i/n));}
 function curve(b,c,d){let a=points.at(-1),n=Math.ceil((Math.hypot(a.x-b[0],a.s-b[1])+Math.hypot(b[0]-c[0],b[1]-c[1])+Math.hypot(c[0]-d[0],c[1]-d[1]))/.6);for(let i=1;i<=n;i++){let t=i/n,q=1-t;add(q*q*q*a.x+3*q*q*t*b[0]+3*q*t*t*c[0]+t*t*t*d[0],q*q*q*a.s+3*q*q*t*b[1]+3*q*t*t*c[1]+t*t*t*d[1]);}}
 add(-712,hillS(712)+.7);
 curve([-705,hillS(712)+.7],[-700,hillS(B)+5],[-700,hillS(B)+13]);
 line(-700,372);curve([-700,384],[-694,390],[-682,390]);
 line(-40,390);curve([-15,390],[2.15,372],[2.15,347]);
 line(2.15,232);line(2.15,207);
 const length=points.at(-1).m,returnM=0;
 const buckets=new Map(),key=(x,s)=>Math.floor(x/20)+':'+Math.floor(s/20);
 for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];for(let x=Math.floor((min(a.x,b.x)-half-2)/20);x<=Math.floor((max(a.x,b.x)+half+2)/20);x++)for(let s=Math.floor((min(a.s,b.s)-half-2)/20);s<=Math.floor((max(a.s,b.s)+half+2)/20);s++){let k=x+':'+s;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i);}}
 function point(m){m=sat(m,0,length);let l=0,r=points.length-1;while(r-l>1){let i=(l+r)>>1;if(points[i].m<=m)l=i;else r=i;}const a=points[l],b=points[r],t=(m-a.m)/(b.m-a.m||1);return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),a:Math.atan2(a.x-b.x,b.s-a.s)};}
 function project(x,s,local=false){let best=null,near=buckets.get(key(x,s)),indices=local?(near||[]):near||Array.from({length:points.length-1},(_,i)=>i);for(let i of indices){let a=points[i],b=points[i+1],dx=b.x-a.x,ds=b.s-a.s,t=sat(((x-a.x)*dx+(s-a.s)*ds)/(dx*dx+ds*ds||1)),X=a.x+t*dx,S=a.s+t*ds,off=Math.hypot(x-X,s-S);if(!best||off<best.off)best={m:mix(a.m,b.m,t),index:i,x:X,s:S,off,heading:Math.atan2(-dx,ds)};}return best;}
 function lotContains(x,s){return ids.some(id=>abs(x+sites[id])<19.8&&s>=roadS-0.1&&s<roadS+16);}
 function lotAt(p){return lotContains(p.x,p.s)&&p.s>roadS+3.8?ids.map(spotBy).find(b=>abs(p.x-b.x)<20):null;}
 function road(x,s){const q=project(x,s,true);return lotContains(x,s)||!!q&&q.off<half;}
 function branch(p){let q=project(p.x,p.s,true);return !!p.r26Active||!!q&&q.off<half&&q.m>14&&p.s>max(264,centerS(-p.x)+12)||lotContains(p.x,p.s);}
 function junction(){return false;} // no selectable Gion fork
 function toggle(){return false;} // existing T button enables homeDrive
 function stage(p){if(p.s<270&&abs(p.x)<10)return 'A · 东岸十字路口';if(-p.x>B-35&&p.s<360)return 'B · 丁字路口返程';if(p.x<-365)return '二年坂 · 新回程';if(p.x<-60)return '三年坂 · 新回程';return '返回起点十字路口';}
 function trace(){return {points,length,turn:0,lot:length,curves:[],stations:ids.map(id=>({b:spotBy(id),m:project(-sites[id],roadS).m}))};}
 function frame(p){const q=project(p.x,p.s);return {...q,trace:trace(),back:false,loop:true,left:length-q.m,turn:0};}
 function tick(p){
  if(trip.mode==='demo')return;
  const q=project(p.x,p.s,true);
  if(!p.r26Complete&&trip.leg===1&&q&&q.off<half&&q.m>12&&q.m<length-22&&p.s>max(268,centerS(-p.x)+10)){p.r26Active=true;p.r27Return=true;}
  if(p.r26Active&&q&&q.off<half&&p.s<232.5&&abs(p.x)<5&&p.r27Return&&!p.r26Complete&&cos(p.a)<-.5){
   p.r26Active=false;p.r26Complete=true;trip.r27Laps=(trip.r27Laps||0)+1;
   trip.log.push({what:'完成环线 · 清水寺经二年坂、三年坂回到开头十字路口',t:trip.time});flash('✓ 环线完成 · 已返回起点十字路口',5);
  }
 }
 const phase=(p)=>((p.time%26)+26)%26;
 const aspect=(p,down)=>{let t=phase(p);return down?(t>=13&&t<23?0:t>=23&&t<24?1:2):(t<10?0:t<11?1:2);};
 const green=(p,down)=>aspect(p,down)===0;
 // Stops are outside the car's turning envelope (front bumper stops
 // before the painted line). The two directional signal phases are separate.
 function bApproach(p){let d=-p.x,down=sin(p.a)<-.5;return !branch(p)&&abs(p.s-centerS(d))<4.3&&p.gear>0&&(down?d>=712&&d<753:d>=655&&d<=692)?{down,gap:down?d-715:689-d}:null;}
 function waitB(p){const a=bApproach(p);return !!a&&a.gap<5&&!green(p,a.down);}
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
 function capFor(p,target){
  let a=bApproach(p);if(a&&!green(p,a.down)){let gap=max(0,a.gap);target=min(target,sqrt(3.4*gap),gap*.85);}
  if(waitA(p)){let gap=max(0,p.s-249);target=min(target,sqrt(3.4*gap),gap*.85);}
  const f=frontA(p);if(f){let gap=max(0,f.gap-3.5);target=min(target,f.v+gap*.54,sqrt(3.4*gap)+f.v);if(f.gap<3.7)target=0;}
  return target;
 }
 function control(p,c,manual){if(!assisted&&!p.home)return;let goal=capFor(p,16);if(goal<15){let z=pedal(p,{goal,steer:c.steer});c.gas=min(c.gas,z.gas);c.brake=max(c.brake,z.brake);}}
 function violation(p,prev){if(trip.mode==='demo'||trip.ended)return;
  const d=-p.x,pd=-prev.x;
  if(abs(p.s-centerS(d))<4&&((pd<692&&d>=692&&aspect(p,false)===2)||(pd>712&&d<=712&&aspect(p,true)===2))){
   const token='B'+Math.floor(p.time/26);if(trip.flags.r27Red!==token){trip.flags.r27Red=token;offense('red','丁字路口闯红灯',PRICES.penalties.red);error('丁字路口 · 红灯越线');}
  }
  if(p.r26Active&&prev.s>246&&p.s<=246&&abs(p.x)<5&&signalState.phase===2){incident('red');error('起点十字路口 · 红灯越线');}
 }
 function nav(p,make){const f=frame(p),b=spotBy(p.entry)||bayAt(p)||inLot(p),q=point(f.m+11),turn=angleDiff(q.a,f.heading);
  if(b?.r26)return navParking(p,b,make);
  if(p.hand)return make('park','手刹已拉起','按 B 松开手刹','B');if(!p.gear)return make('park','当前为 P 挡','按 P 切回前进挡','P');if(!p.engine)return make('park','发动机已关闭','按 I 点火','I');
  if(waitA(p))return make('stop','A 十字路口 · 红灯停车','绿灯直行到原起点','S');if(waitQueue(p))return make('stop','A 十字路口 · 跟车等候','与前车保持距离','S');
  return make(abs(turn)>.24?(turn>0?'bendL':'bendR'):'straight',p.s<280&&abs(p.x)<8?'A 十字路口 · 即将完成环线':'沿蓝色新回程 · '+stage(p),(p.home?'按住 W · 可接管':'T 启用返程引导')+' · 剩余 '+metres(f.left),p.home?'W':'T',stage(p));
 }
 for(let m=0;m<length;m+=36)zones.push({lo:m,hi:min(length,m+36),mid:point(m+18)});
 function strip(g,z,lo,hi,mat,h=0){return grid(g,mat,max(1,Math.ceil((hi-lo)/1.2)),1,(u,v)=>{let p=point(mix(lo,hi,u)),w=mix(z[0],z[1],v),x=p.x+w*cos(p.a),s=p.s+w*sin(p.a);return [x,gradeY(-x)+h,-s];});}
 function sign(g,p,txt,side=1){const x=p.x+side*6*cos(p.a),s=p.s+side*6*sin(p.a);siteBoard(g,x,gradeY(-x)+.05,-s,p.a,txt,5.2,'#176579','#fff8d8');}
 let base,hardware;
 function createBase(){
  base=group();
  // Low, continuous supporting ground between old road and new path. Avoid
  // layering across existing carriageways; road geometry uses same grade.
  grid(base,greenGround,100,15,(u,v)=>{let x=mix(-740,16,u),s=mix(325,420,v);return [x,gradeY(-x)-.20,-s];});
  grid(base,greenGround,30,24,(u,v)=>{let x=mix(-736,-673,u),s=mix(247,340,v);return [x,gradeY(-x)-.12,-s];});
  strip(base,[-half,half],0,length,laneMat,.032);
  strip(base,[-28,-half],15,145,greenGround,-.12);strip(base,[half,28],15,145,greenGround,-.12);
  bake(base);
 }
 function createHardware(){
  hardware=group();
  for(let down of [false,true]){
   let d=down?712:692,signalD=down?693:707,s=centerS(signalD),a=bearing(signalD)+(down?PI:0),y=gradeY(signalD);
   let node=group(hardware,-signalD,y,-s,a);
   // physical red/yellow/green signal head, left-side pole, stop line
   rod(node,0x696a62,[-3.7,0,0],[-3.7,4.35,0],.11);rod(node,0x696a62,[-3.7,4.25,0],[0,4.25,0],.09);
   box(node,0x232e31,.0,4.15,0,1.88,.61,.23);
   const list=[];for(let i=0;i<3;i++){const m=unlit(0x29332e);disk(node,m,-.6+i*.6,4.15,.14,.23,.03,12);list.push(m);}
   // Duplicate low roadside head shares the same phase and remains visible
   // below the mobile HUD when the overhead head is high in the windshield.
   box(node,0x232e31,-3.7,2.45,.03,.52,1.22,.24);
   for(let i=0;i<3;i++)disk(node,list[i],-3.7,2.83-i*.37,.17,.165,.025,12);
   lamps.push({down,list});
   const stop=group(hardware,-d,gradeY(d),-centerS(d),bearing(d)+(down?PI:0));floor(stop,signalWhite,0,.055,0,5.1,.20);
   sign(hardware,{x:-d-3,s,a},down?'二年坂　三年坂　左折':'清水寺　直進',-1);
  }
  const d=660,s=centerS(d);for(let k of [0,12,24]){let dd=d+k,q={x:-dd,s:lineS(dd),a:bearing(dd)};let o=group(hardware,q.x,gradeY(dd)+.04,-q.s,q.a);floor(o,signalWhite,0,.02,.35,.16,1.4);for(let side of [-1,1]){let z=floor(o,signalWhite,side*.23,.025,-.32,.13,.75);z.rotation.y=side*.6;}}
  sign(hardware,{x:-654,s:lineS(654),a:bearing(654)},'八幡神社先　一方通行',-1);
  sign(hardware,{x:-875,s:lineS(875),a:bearing(875)},'清水寺　P　直進',-1);
  sign(hardware,{x:-915,s:hillS(915),a:bearing(915)+PI},'帰路　二年坂　三年坂',1);
 }
 function createZone(z){let g=group(),{lo,hi}=z;
  strip(g,[-half,half],lo,hi,laneMat,.044);
  strip(g,[-.08,.08],lo,hi,unlit(0x62b3d2),.057);
  for(let side of [-1,1]){
   for(let k=lo;k<hi;k+=5){let end=min(hi,k+5),p=point((k+end)/2);if(side<0&&ids.some(id=>abs(p.x+sites[id])<20)&&abs(p.s-roadS)<2)continue;
     // no curb/surface obstruction at shared T and A.
     if(k<15||p.s<264&&abs(p.x)<9)continue;
     strip(g,[side*half,side*6],k,end,sideMat,.085);
    }
   if(lo>20)strip(g,[side*6,side*12],lo,hi,greenGround,-.08);
  }
  for(let t=lo+6;t<hi-2;t+=15){let p=point(t);if(p.s<267&&abs(p.x)<9)continue;let o=group(g,p.x,gradeY(-p.x)+.064,-p.s,p.a);floor(o,unlit(0xb3dce8),0,.003,.4,.18,1.65);for(let side of [-1,1]){let q=floor(o,unlit(0xb3dce8),side*.24,.004,-.36,.15,.80);q.rotation.y=side*.6;}
   if(t>17&&Math.floor(t/15)%3===0){let x=p.x+6.4*cos(p.a),s=p.s+6.4*sin(p.a);lamp(g,x,gradeY(-x),-s,2.6,false);nightR19.register(x,gradeY(-x)+.04,-s,4.8,4.4,0,0);}
  }
  if(lo<36)sign(g,point(25),'二年坂　三年坂　帰路');
  if(lo>length-120&&lo<length-75)sign(g,point(lo+12),'起点交差点　直進');
  if(Math.floor(lo/36)%4===2&&lo>70&&lo<length-120)sign(g,point(lo+12),stage({x:point(lo+12).x,s:point(lo+12).s}));
  bake(g);nodes.set(z,g);
 }
 function makeLot(b){const g=group();grid(g,laneMat,24,4,(u,v)=>{let x=b.x+mix(-19.8,19.8,u),s=mix(roadS,roadS+16,v);return [x,gradeY(-x)+.055,-s];});bayOutline(g,b);siteBoard(g,b.x-6,gradeY(b.d)+.05,-b.s-3,-PI/2,'P　'+b.name,4.8);bake(g);lots.set(b.id,g);}
 function update(p){
  let near=zones.filter(z=>Math.hypot(p.x-z.mid.x,p.s-z.mid.s)<105);
  if(startupR20.allowed){if(near.length&&!base)createBase();if(base)base.visible=near.length>0;
   if(Math.abs(p.x+B)<115&&!hardware)createHardware();
   if(hardware)hardware.visible=Math.abs(p.x+B)<145||p.x<-640;
   for(const a of lamps)for(let i=0;i<3;i++)a.list[i].color.set(i===aspect(p,a.down)?[0x26e78c,0xffbd38,0xff3433][i]:0x29332e);
   const pending=near.filter(z=>!nodes.has(z)).sort((a,b)=>Math.hypot(p.x-a.mid.x,p.s-a.mid.s)-Math.hypot(p.x-b.mid.x,p.s-b.mid.s))[0];if(pending)createZone(pending);
   for(let id of ids){let b=spotBy(id);if(!lots.has(id)&&Math.hypot(p.x-b.x,p.s-b.s)<102)makeLot(b);}
  }
  for(let [z,g] of nodes)g.visible=near.includes(z);
  for(let [id,g] of lots){let b=spotBy(id);g.visible=Math.hypot(p.x-b.x,p.s-b.s)<107;}
 }
 function overview(){
  return '<svg viewBox="0 0 600 225" width="100%" role="img" aria-label="原去程橙色、新回程蓝色，B 丁字路口至清水寺短段双向" style="background:#f1f5ec;border-radius:10px;display:block"><path d="M35 180V151H440H566" stroke="#cd8439" stroke-width="6" fill="none"/><path d="M566 161H440V42H35V151" stroke="#3988a7" stroke-width="6" fill="none"/><g font-size="12" fill="#254748"><text x="20" y="143">A 起点</text><text x="90" y="143">四条</text><text x="158" y="143">祇园</text><text x="335" y="143">八幡</text><text x="415" y="137">B 丁字灯</text><text x="512" y="143">C 清水寺</text><text x="468" y="184">短段双向</text><text x="310" y="31">二年坂</text><text x="104" y="31">三年坂</text><text x="110" y="67" fill="#347aa3">← 新回程，回到 A</text><text x="300" y="180">八幡→B 单行</text></g><circle cx="35" cy="151" r="6" fill="#244e56"/><circle cx="440" cy="151" r="6" fill="#244e56"/><circle cx="566" cy="151" r="6" fill="#cd8439"/></svg><small>橙去程 · 蓝回程 · 非比例路线示意。第27轮路线骨架。</small>';
 }
 return {B,roadS,returnS,ids,sites,road,lotContains,lotAt,project,point,points,length,returnM,branch,junction,toggle,frame,stage,tick,control,nav,update,overview,green,aspect,bApproach,waitB,waitA,waitQueue,capFor,violation};
})();
