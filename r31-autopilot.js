'use strict';
// Full touring assist. Generates pedals/steering only; never changes pose,
// collision handling, fines, motion limits, or parking geometry.
const r31Autopilot=(()=>{
 let enabled=false,returningMode=false,waitingForTraffic=false,route='old',phase='off',goalKm=null,alignCache=null,status='关闭 · 触碰方向盘、油门或刹车即接管',stalled=0;
 const box=()=>document.getElementById('autoDriveR31');
 function syncUI(){
  if(box())box().checked=enabled;
  const s=document.getElementById('autoStatusR31');if(s)s.textContent=enabled&&paused?'游戏已暂停 · 继续驾驶即恢复原巡游；取消勾选则手动接管':status;
  const r=document.getElementById('r31OutboundRoute');if(r){r.value=route;r.disabled=enabled;}
  const b=document.getElementById('assistBtn');
  if(b){
   b.classList.toggle('auto-on',enabled);b.classList.toggle('on',enabled||assisted);
   b.lastElementChild.textContent=enabled?'自动开':assisted?'辅助开':'辅助关';
   b.setAttribute('aria-pressed',String(enabled||assisted));
   b.title=enabled?'退出自动驾驶，切为完全手动；V 切换半辅助':'切换半辅助驾驶 V';
   b.setAttribute('aria-label',b.title);
  }
 }
 function reset(){enabled=false;returningMode=false;waitingForTraffic=false;route='old';phase='off';goalKm=null;alignCache=null;stalled=0;status='关闭 · 触碰方向盘、油门或刹车即接管';syncUI();}
 function show(msg){status=msg;syncUI();lastHUD='';}
 function takeover(msg='已手动接管 · 自动和半辅助均已关闭',reason='handed'){
  if(!enabled)return false;
  enabled=false;returningMode=false;waitingForTraffic=false;stalled=0;phase=reason;goalKm=null;alignCache=null;
  const p=state;p.home=false;p.guided=false;p.parkAssist=false;p.returning=false;
  p.gas=0;p.brake=0;
  // Semi-assist explicitly re-enabled by V/menu only; no hidden route steering.
  setAssist(false,true);
  show(msg);flash(msg,2.8);return true;
 }
 function setRoute(value){if(!enabled)route=value==='new'?'new':'old';syncUI();}
 function reject(msg){show(msg);flash(msg,3);return false;}
  function northDeparture(p){
  // The second circuit can start only on the actual northbound approach.
  // A south-facing parked car is not an eligible departure orientation.
  return p.x>=-4.2&&p.x<=-.6&&p.s>=-3&&p.s<223&&cos(p.a)>.72&&roadFits(p);
 }
 function readyDrive(p){return p.gear===1&&!p.hand&&p.engine&&!p.entry&&!p.leaving&&!p.parkAssist&&!trip.ended&&!p.finish&&!trip.flags?.trapped;}
 function alignedReturn(p){
  // Check the same exact existing route alignment, throttled only while
  // showing the idle readiness hint. Activation rechecks current position.
  const choice=r29Tour.choice();
  if(!alignCache||alignCache.p!==p||alignCache.choice!==choice||Math.hypot(p.x-alignCache.x,p.s-alignCache.s)>.18||abs(angleDiff(p.a,alignCache.a))>.05){
   alignCache={p,x:p.x,s:p.s,a:p.a,choice,result:homeAlignment(p)};
  }
  return alignCache.result.match.best<=4?alignCache.result.pref:null;
 }
 function setEnabled(on){
  if(!on){takeover('自动驾驶已关闭 · 请手动驾驶');syncUI();return false;}
  const p=state;
  if(enabled)return true;
  if(trip.ended||p.finish||trip.flags?.trapped||p.entry||p.leaving||p.parkAssist||p.gear!==1||p.hand||!p.engine)
   return reject('请先结束停车／脱困操作，启动发动机、松手刹并挂 D 挡');
  if(p.v<-.01)return reject('请先停稳并挂 D 挡');
  const tour=r29Tour.get(),newCircuit=tour.arrived&&northDeparture(p);
  if(newCircuit){
   // Only leg marker resets; photos, visited stops, money, lap history and
   // the R29 record stay intact until actual northbound A crossing.
   trip.leg=0;p.home=false;p.reverseOK=false;p.commitCross=false;
   p.r26Complete=false;p.r26Active=false;p.r27Return=false;p.r27NorthTurn=false;p.r29HomeRoute=null;
  }else if(tour.arrived&&abs(p.x)<15&&p.s<45&&!p.home){
   return reject('本圈完成 · 请手动安全掉头并对齐北向车道，再开启新一圈');
  }else if(tour.peak&&!p.home){
   activateHome(p);
   if(!p.home)return reject('已到清水寺，请先安全泊车／掉头对齐返程车道，再开启自动驾驶');
  }
  // While a real outbound excursion is underway, do not steer a driver
  // who has turned the car around back toward C unexpectedly.
  if(tour.seenA&&!tour.peak&&!tour.arrived&&!p.home&&!loopR26.southArm(p.x,p.s)){
   if(loopR26.branch(p)){const t=loopR26.fullTargetR31(p);if(t&&t.dir>0&&!t.north)return reject('当前朝向起点 · 请手动安全掉头，对齐清水寺去程车道');}
   else if(p.x<-15&&oldDown(p)||abs(p.x)<6&&p.s<216&&cos(p.a)<.4)return reject('请先对齐去程方向，再开启自动驾驶');
  }
  if(inLot(p)&&!p.home&&p.s>15&&p.x<-8)return reject('请先手动驶离停车区域并对齐车道');
  if(p.x<-15&&p.s<238&&!p.home&&!loopR26.branch(p))route='old';
  if(loopR26.branch(p)&&!p.home)route='new';
  if(auto){auto=false;if(trip.mode==='demo')trip.mode='free';}
  start();setAssist(false,true);p.guided=false;p.returning=false;p.parkAssist=false;
  enabled=true;returningMode=!!p.home;phase='running';goalKm=null;stalled=0;show('自动准备起步');return true;
 }
 function beforeStep(p){
  if(!enabled)return;
  if(keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD||touchDrive.wheel||touchDrive.gas||touchDrive.brake)
   takeover();
  else if(returningMode&&!p.home)takeover('返程路线已变更 · 请重新开启自动驾驶');
  else if(p.entry||p.leaving||p.parkAssist||p.gear!==1||p.hand||!p.engine||trip.flags?.trapped)
   takeover('自动驾驶已交接 · 停车／车辆操作由你控制');
 }
 function steerTo(p,q){let dx=p.x-q.x,ds=q.s-p.s;return Math.atan(5.94*sin(angleDiff(Math.atan2(dx,ds),p.a))/max(2.4,Math.hypot(dx,ds)));}
 function profile(p,goal){
  const ca=cos(p.a),sa=sin(p.a);let why='';waitingForTraffic=false;
  function lower(to,msg){if(to<goal-.05){goal=max(0,to);why=msg;}}
  function vehicle(c){
   if(!c||c.gone||c.pending||!Number.isFinite(c.x)||!Number.isFinite(c.s))return;
   const dx=c.x-p.x,ds=c.s-p.s,f=ds*ca-dx*sa,l=dx*ca+ds*sa;
   if(f<0||f>44||abs(l)>((c.mesh?.halfW||.96)+1.04))return;
   const speed=max(0,(c.v??0)*cos((c.a??p.a)-p.a)),gap=max(0,f-(c.mesh?.halfL||2.5)-5.2);
   // NPCs can brake sharply at queues; reserve static stopping distance even
   // when the car is moving, and a 1.25s time headway for following.
   if(f<24&&speed<.6)waitingForTraffic=true;
   lower(min(max(0,speed+(gap-max(1,p.v*1.25))*.52),sqrt(2.4*gap)), '前车／会车让行');
  }
  vehicle(ai);vehicle({x:2.15,s:passingS(p),a:PI,v:p.passSpeed??8});vehicle({x:2.17,s:p.unit??106,a:PI,v:p.unitSpeed??8.27});
  for(const c of extraTraffic)if(c.mesh.root.visible)vehicle(c);
  for(const c of loopR26.trafficCars())vehicle(c);
  const meeting=hillMeetR24.current();if(meeting)vehicle(meeting);
  function person(root){if(!root||!root.visible)return;const h=root.position,dx=h.x-p.x,ds=-h.z-p.s,f=ds*ca-dx*sa,l=dx*ca+ds*sa;
   if(f>0&&f<19&&abs(l)<1.43){if(f<9)waitingForTraffic=true;const gap=max(0,f-4.7);lower(min(gap*.7,sqrt(2.7*gap)), '行人／自行车让行');}}
  for(const w of walkers)person(w.person.root);
  if(typeof bikeList!=='undefined')for(const b of bikeList)person(b.root);
  const meet=hillMeetR24.cue(p);if(meet)lower(meet.target,'窄路会车让行');
  lower(loopR26.capFor(p,goal),'路口信号／交通让行');
  lower(r28Speed.cap(p),'渐进限速');
  if(p.s>185&&p.s<216.95&&abs(p.x+2)<4&&cos(p.a)>.65&&(signalState.phase!==0||crossingBusy()||signalState.time>39.8)){
   let gap=max(0,214.1-p.s);lower(min(sqrt(2.8*gap),gap*.85),'A 路口红灯／行人让行');}
  return {goal:max(0,goal),why};
 }
 function control(p,dt){
  let plan,arrival='',arrivalPhase='';
  const d=-p.x;
  if(p.home){
   const c={};plan=homeDrive(p,c,0,true)||{goal:0,steer:0};
   if(p.hi>activeHomeRoute(p).length-95&&p.s<13.3){arrival='已返抵鸭川 · 自动驾驶已关闭，请泊车';arrivalPhase='river';}
  }else if(loopR26.southArm(p.x,p.s)&&cos(p.a)>.5&&!loopR26.branch(p)){
   const q={x:-702.1,s:p.s+4};let gap=max(0,251-p.s);
   plan={steer:steerTo(p,q),goal:min(3,gap*.6,sqrt(2.8*gap))};
   if(gap<.2){arrival='B 南侧预留支路 · 请手动选择安全行驶方向';arrivalPhase='branch';}
  }else if(loopR26.branch(p)){
   const t=loopR26.fullTargetR31(p);
   if(t?.north)p.r27NorthTurn=true;
   plan=t?{goal:t.goal,steer:steerTo(p,t.dest)}:{goal:0,steer:0};
  }else if(p.x<=-129.5){
   plan=forwardControl(p);
   if(d>LOT+21.85&&p.s>259&&p.s<283){arrival='已到清水寺 · 自动驾驶已关闭；V 开启倒车辅助，再 R 换挡泊车／掉头';arrivalPhase='summit';}
  }else if(route==='new'&&p.x>-10&&p.s<246){
   plan={steer:steerTo(p,{x:-2,s:p.s+max(4,p.v*.75)}),goal:p.s>192?4.5:10.4};
  }else{
   const q=roadPos(p.x,p.s);
   plan={steer:followCurve(p,q),goal:q<191?10.4:q<202?6.5:q<239?3.8:p.x<-98?5.04:8.1};
   if(q>197&&q<231){p.indicator=1;p.turnStart=0;} else p.indicator=0;
  }
  if(arrival){plan.goal=0;if(abs(p.v)<.08){takeover(arrival,arrivalPhase);return {gas:0,brake:.8,steer:0};}}
  const r=profile(p,plan.goal);plan.goal=r.goal;goalKm=max(0,plan.goal*3.6);
  if(p.contact&&abs(p.v)<.15&&plan.goal>.5)stalled+=dt;else stalled=max(0,stalled-dt*.5);
  if(stalled>1.8){takeover('自动驾驶检测到障碍 · 已停止，请手动脱困','blocked');return {gas:0,brake:.9,steer:0};}
  const label=plan.goal<.18&&(loopR26.waitB(p)||loopR26.waitA(p))?'路口红灯等待':r.why||(plan.goal<.18?'等待前方通行':'沿当前路线行驶');
  if(status!==label){status=label;lastHUD='';} // menu updates when reopened; no per-frame DOM write
  return pedal(p,plan);
 }
 // R33 compact UI model. UI never changes steering/gear by itself.
 function view(p){
  const tour=r29Tour.get(),stopped=abs(p.v)<.08,nearPeak=p.x<-LOT+1&&p.s>250&&p.s<285;
  const routeName=r29Tour.name(p.home?p.r29HomeRoute:(tour.outbound&&!tour.arrived?tour.outbound:route));
  const result=(kind,title,detail,action,label)=>({kind,title,detail,action,label});
  if(enabled){
   const waiting=goalKm!==null&&goalKm<.7&&abs(p.v)<.18;
   const destination=p.home?(tour.arrived?'鸭川终点':'A 起点'): 'C 清水寺';
   return result(waiting?'wait':'run', (waiting?'巡游等待':'自动巡游')+' · '+destination,
    (p.home?'返程':'去程')+' '+routeName+' · '+status+(waiting||goalKm===null?'':' · 目标 '+Math.round(goalKm)+'km/h'),'pause','暂停游戏');
  }
  if(trip.ended||p.finish)return result('off','巡游结束','行程记录已保留','none','已结束');
  if(tour.arrived&&abs(p.x)<15&&p.s<45){
   if(northDeparture(p)&&readyDrive(p))return result('arrived','本圈已完成','已对齐北向车道，可选择下一圈','settings','下一圈');
   return result('arrived','本圈已完成 · 鸭川','手动泊车或安全掉头，对齐北向车道','none','手动操作');
  }
  if(tour.peak&&nearPeak){
   const ret=r29Tour.name(r29Tour.choice());
   if(!stopped)return result('handover','清水寺 · 手动泊车','停稳后再操作挡位，禁止自动倒车','none','手动泊车');
   const readyRoute=readyDrive(p)&&alignedReturn(p);
   if(readyRoute)return result('ready','返程已就绪','返程：'+r29Tour.name(readyRoute)+' · 点按后才自动行驶','resume','自动返程');
   if(p.reverseOK||p.hand||p.gear===0){
    if(p.gear<0)return result('handover','倒车已入位','挂 P 并拉手刹，驻车 3 秒','none','手动驻车');
    if(p.gear===0&&!p.hand)return result('handover','清水寺 · 驻车','B 拉手刹；需返程时松手刹、挂 D','none','手动驻车');
    if(p.gear===0&&p.hand)return result('handover','清水寺 · 已停车',p.stopTime>=3?'可看相册；返程 B 松手刹、P 挂 D':'保持 P / 手刹，驻车 3 秒','none','手动驻车');
    if(p.hand)return result('handover','清水寺 · 驻车','B 松手刹；P 切换 D 挡','none','手动操作');
    return result('handover','清水寺 · 准备返程','手动对齐返程车道：'+ret,'none','手动对齐');
   }
   if(p.gear<0)return result('handover','清水寺 · 倒车中',p.parkAssist?'轻按油门，辅助倒入停车位；S 停稳':'手动缓慢倒车，保持车身安全','none','手动泊车');
   if(nearStage(p)&&!assisted)return result('handover','已到 C · 自动已关闭','先开启倒车辅助，再按 R 换挡','assist','倒车辅助');
   return result('handover','清水寺 · 手动泊车',nearStage(p)?'R 换倒挡，轻按油门倒车入位':'安全停车或手动掉头，对齐返程车道','none','手动泊车');
  }
  if(phase==='branch'&&loopR26.southArm(p.x,p.s))return result('handover','B 支路 · 自动已关闭','手动选择安全方向，驶回主路再开启','none','手动选路');
  if(phase==='blocked'&&p.contact)return result('handover','前方受阻 · 自动已关闭','先手动安全脱困，再恢复自动巡游','none','手动脱困');
  if(phase==='handed'||phase==='blocked'||phase==='branch'||phase==='summit'){
   return result('handover','手动接管 · 自动关闭',status,readyDrive(p)?'resume':'none',readyDrive(p)?'继续巡游':'手动操作');
  }
  return result('off','自动巡游可选','路线自选，开启后自动驾驶；手动随时接管','settings','巡游设置');
 }
 function action(p){
  const q=view(p);
  if(q.action==='none')return;
  if(q.action==='resume'){setEnabled(true);return;}
  if(q.action==='assist'){setAssist(true);return;}
  if(q.action==='settings'||q.action==='pause'){
   toggleMenu(true);
   const item=box();if(item){item.scrollIntoView({block:'center',behavior:'auto'});item.focus({preventScroll:true});}
  }
 }
 function lawfulWait(p){return enabled&&waitingForTraffic&&p.gear===1&&!p.hand&&abs(p.v)<.1;}
 return {lawfulWait,get enabled(){return enabled;},get status(){return status;},get route(){return route;},view,action,setRoute,setEnabled,takeover,control,beforeStep,reset,syncUI};
})();
