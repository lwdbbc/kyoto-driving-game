"""R86 actual game physics on direct A→B (reverse loop), all posted
boundaries, handover and stale-save conditions. Browser mobile viewport;
not iPhone. Separate intentional speeding/fictional stale flags controls."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
BASE=os.getenv('KYOTO_BASELINE')=='1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.snap86=()=>({t:trip.time,x:state.x,s:state.s,a:state.a,v:abs(state.v)*3.6,limit:speedLimit(state),lane:r35Enforcement.frame(state,true),guide:assisted,auto:r31Autopilot.enabled,fit:roadFits(state),contact:state.r54ContactKind,rows:trip.infractions.map(r=>({code:r.code,where:r.where,speed:r.speed,limit:r.limit,exposure:r.exposure,distance:r.distance,actualImpact:r.actualImpact,nominal:r.nominal})),case:trip.flags.r35Case?.stage||null,active:r35Enforcement.activeChase(),flight:r35Enforcement.activeFlight(),ended:trip.ended,audit:trip.flags.r86Audit||[],warn:trip.flags.r76ParkingWarning,amount:trip.amount,fees:trip.ledger,exposure:trip.flags.r58SpeedExposure});
 window.begin86=()=>{modeChoice='standard';reset(false);start();r31Autopilot.setRoute('new');return r31Autopilot.setEnabled(true);};
 window.run86=(n=500)=>{let arr=[];for(let i=0;i<n&&!trip.ended;i++){step(.04);if(i%25===0||trip.infractions.length||!r31Autopilot.enabled){arr.push(snap86());if(trip.infractions.length||!r31Autopilot.enabled)break;}}return arr};
 window.base86=(pose)=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;keys={};touchDrive.axis=0;touchDrive.gas=touchDrive.brake=false;
  Object.assign(state,{...pose,gear:1,hand:false,engine:true,go:true,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true,entry:'',parked:''});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
  driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};loopR26.updateTraffic=()=>{};updateExtraTraffic=()=>{};for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
  for(const w of walkers)w.person.root.visible=false;
  positionCar(player,state.x,state.s,state.a);syncModels(0);return roadFits(state)};
 window.bounds86=()=>loopR26.commercialRanges.map(r=>({id:r.id,lo:r.lo,hi:r.hi}));
 window.boundary86=(m,dir,approach=true,guide=false,hold=false)=>{
  const f={key:'loop',dir,lo:0,hi:loopR26.length};
  const start=m-dir*1.1,pose=r35Enforcement.pose(f,start,0);base86({...pose,v:(approach?39:19)/3.6});let arr=[],enter=false,trigger=false,initial=speedLimit(state);
  for(let i=0;i<240&&!trip.ended;i++){
   const g=loopR26.project(state.x,state.s,true),q=r35Enforcement.pose(f,g.m+dir*max(4,abs(state.v)*.8),0);
   const a=Math.atan2(state.x-q.x,q.s-state.s);touchDrive.axis=sat(angleDiff(a,state.a)*4,-.98,.98);
   const k=abs(state.v)*3.6,lim=speedLimit(state);
   if(lim!==initial&&!enter){enter=true;if(guide)setAssist(true,true);}
   // A driver already at the 40/20 boundary releases accelerator then
   // applies normal gradual braking. Hold is a genuine sustained offence.
   const want=approach?(hold?39:enter?19:39):19;
   keys={KeyW:k<want-.35,KeyS:k>want+.6&&!hold};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;
   step(.04);if(i%5===0||trip.infractions.length||i===239){arr.push(snap86());}
   if(trip.infractions.length&&!hold)break;
  }
  keys={};touchDrive.gas=touchDrive.brake=false;touchDrive.axis=0;return {initial,enter,arr};
 };
 window.toggle86=(m,dir)=>{const f={key:'loop',dir,lo:0,hi:loopR26.length};base86({...r35Enforcement.pose(f,m-dir*2,0),v:18/3.6});let out=[];
  for(let i=0;i<200&&!trip.ended;i++){
   if([0,35,70,105,140,175].includes(i))setAssist(!assisted,true);
   const g=loopR26.project(state.x,state.s,true),q=r35Enforcement.pose(f,g.m+dir*5,0);
   touchDrive.axis=sat(angleDiff(Math.atan2(state.x-q.x,q.s-state.s),state.a)*4,-.98,.98);
   const k=abs(state.v)*3.6;keys={KeyW:k<18.3,KeyS:k>19.1};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;
   step(.04);if(i%5===0||trip.infractions.length||i===199)out.push(snap86());
  }return out;};
 window.stale86=(kind)=>{
  const f={key:'loop',dir:-1,lo:0,hi:loopR26.length},m=loopR26.commercialRanges[0].hi-30;
  base86({...r35Enforcement.pose(f,m,0),v:19/3.6});
  const t=trip.flags;
  if(kind==='legacy'){t.wanted=true;t.trapped=true;t.enforcingStarted=true;}
  if(kind==='case'){t.r35Case={stage:'tail',age:20,severe:true,refusalMarked:true,r65Chasing:true,r75Mode:'flight',done:false};}
  if(kind==='pending'){t.r38Pursuit={pending:{at:0,severe:false,reason:'stale',accident:false},cases:0};}
  if(kind==='crash'){t.r52Crash={phase:'fled',kind:'pedestrianHit',at:0,travel:50,moving:10};}
  if(kind==='finalizer'){finalizeImpoundCase(state);}
  if(kind==='parking'){t.r76ParkingWarning={count:3,last:-99,elapsed:16,next:20};}
  const out=[];for(let i=0;i<250&&!trip.ended;i++){
   const g=loopR26.project(state.x,state.s,true),q=r35Enforcement.pose(f,g.m-5,0);touchDrive.axis=sat(angleDiff(Math.atan2(state.x-q.x,q.s-state.s),state.a)*4,-.98,.98);
   keys={KeyW:abs(state.v)*3.6<18.8,KeyS:abs(state.v)*3.6>19.6};touchDrive.gas=keys.KeyW;
   step(.04);if(i%20===0||trip.infractions.length||i===249)out.push(snap86());if(trip.ended)break;
  }return out;
 };
 }""")
 result={}
 # full direct route through both commercial sections then B
 p.evaluate('begin86()');rows=[]
 for _ in range(25):
  z=p.evaluate('run86(500)');rows+=z
  if not z or z[-1]['rows'] or not z[-1]['auto'] or z[-1]['x']<-730:break
 result['direct']=rows;
 if os.getenv('KYOTO_SKIP_SHOTS')!='1':
  p.evaluate('()=>{for(let j=0;j<24;j++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);render();}}');p.screenshot(path=str(D/'A-B-direct.jpg'),type='jpeg',quality=85)
 print('DIRECT',rows[-1]['x'],rows[-1]['s'],rows[-1]['rows'],flush=True)
 # fresh browser per sequence? reset retains normal NPC controller only after direct.
 for r in p.evaluate('bounds86()'):
  for dir in (1,-1):
   for entry in (True,False):
    m=r['lo'] if (dir==1)==entry else r['hi']
    key=r['id']+str(dir)+('in' if entry else 'out')
    out=p.evaluate('([m,d,e])=>boundary86(m,d,e,false,false)',[m,dir,entry]);result[key]=out
    print(key,out['initial'],out['enter'],out['arr'][-1]['rows'],flush=True)
    if entry and dir==1 and os.getenv('KYOTO_SKIP_SHOTS')!='1':
     p.evaluate('()=>{for(let j=0;j<24;j++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);render();}}');p.screenshot(path=str(D/(key+'.jpg')),type='jpeg',quality=85)
    if entry:
     key+='-guide';out=p.evaluate('([m,d])=>boundary86(m,d,true,true,false)',[m,dir]);result[key]=out
     print(key,out['arr'][-1]['rows'],flush=True)
  for dir in (1,-1):
   for m in (r['lo'],r['hi']):
    key=r['id']+'-toggle-'+str(dir)+'-'+str(m)
    out=p.evaluate('([m,d])=>toggle86(m,d)',[m,dir]);result[key]=out
    print(key,out[-1]['rows'],flush=True)
 for k in ('legacy','case','pending','crash','parking','finalizer'):
  try:
   v=p.evaluate('stale86',k);result[k]=v;print('STALE',k,v[-1]['case'],v[-1]['active'],v[-1]['rows'],v[-1]['ended'],flush=True)
  except Exception as e:
   result[k]={'error':str(e)};print('STALE ERROR',k,str(e),flush=True)
 # Continuous actual high speed in 20 zone remains chargeable, unlike braking.
 r=p.evaluate('bounds86()[0]');result['actualOverspeed']=p.evaluate('m=>boundary86(m,1,true,false,true)',r['lo'])
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print('ERRORS',errors,flush=True)
 if not BASE:
  assert rows[-1]['x']<-730 and not any(x['rows'] or x['active'] or x['ended'] for x in rows),rows[-1]
  for k,v in result.items():
   if k in ('direct','actualOverspeed'):continue
   trace=v['arr'] if isinstance(v,dict) and 'arr'in v else v
   assert isinstance(trace,list) and trace and not any(x['rows'] or x['active'] or x['ended'] for x in trace),(k,trace[-1] if isinstance(trace,list) else trace)
  assert any(x['code']=='fast' for x in result['actualOverspeed']['arr'][-1]['rows']),result['actualOverspeed']['arr'][-1]
  assert not errors,errors
 b.close()
