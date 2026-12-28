"""R58 fictional game scoring: controlled telemetry feeds into actual
game rule engine, plus real engine-driven speed episode. No real-world
legal/risk conclusions. Verify invariance to slice duration, ledger idempotence,
actual distance and no score for legal driving or challenge events."""
import json,os,pathlib,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.setup58=(x=-400,v=0)=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;
 const q=loopR26.point(loopR26.project(x,318).m);Object.assign(state,q,{v,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true,go:true,hand:false,engine:true,gear:1,steer:0});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);syncModels(0);keys={};return {fit:roadFits(state),limit:speedLimit(state)}};
 window.risk58=()=>({t:trip.time,score:r35Enforcement.updateLevel().riskScore,level:trip.flags.r38Pursuit?.level,case:!!trip.flags.r35Case,rows:trip.infractions.map(r=>({code:r.code,severity:r.severity,nominal:r.nominal,risk:r.r58Risk,exposure:r.exposure,distance:r.distance,limit:r.limit,speed:r.speed})),ledger:trip.ledger.map(x=>x.due)});
 window.feed58=(v,duration,dt)=>{let n=Math.round(duration/dt);for(let i=0;i<n;i++){state.v=v/3.6;state.time+=dt;trip.time+=dt;r35Enforcement.roadRules(state,dt,{x:state.x,s:state.s},null,40);}return risk58()};
 }""")
 mathdata=p.evaluate("""()=>({light:r58GameRisk.lightSpeed,hard:r58GameRisk.hardSpeed,major:r58GameRisk.speedMajor,impactReference:r58GameRisk.impactRef,clear20:r58GameRisk.clearance(20),clear40:r58GameRisk.clearance(40),departure20:r58GameRisk.departDistance(20),departure40:r58GameRisk.departDistance(40),lowImpact:r58GameRisk.event('hit',{speed:11.5,actualImpact:true,cause:'vehicle'}),strongImpact:r58GameRisk.event('hit',{speed:37,actualImpact:true,cause:'vehicle'}),sameSpeedImpact:r58GameRisk.event('hit',{speed:37,relativeSpeed:2,actualImpact:true,cause:'vehicle'})})""")
 print('CALIBRATION',mathdata,flush=True)
 assert abs(mathdata['light']-.88)<1e-8 and mathdata['lowImpact']<1<mathdata['strongImpact'] and mathdata['sameSpeedImpact']<mathdata['lowImpact']
 traces=[]
 for dt in [.025,.05,.1]:
  result=p.evaluate("""dt=>{setup58();const legal=feed58(40,20,dt),short=feed58(62,.5,dt);feed58(40,3.2,dt);const light=feed58(48,2,dt),major=feed58(62,3.3,dt),further=feed58(62,2,dt);return {dt,legal,short,light,major,further}}""",dt)
  print('TRACE',json.dumps(result,ensure_ascii=False),flush=True)
  assert result['legal']['score']==0 and not result['legal']['rows'] and not result['short']['rows']
  assert len(result['light']['rows'])==1 and result['light']['rows'][0]['severity']=='minor' and not result['light']['case']
  assert len(result['major']['rows'])==1 and result['major']['rows'][0]['severity']=='major' and result['major']['case']
  assert result['further']['score']>result['major']['score'] and len(result['further']['rows'])==1 and result['further']['ledger']==[1000,1000]
  traces.append(result)
 assert max(x['major']['rows'][0]['exposure'] for x in traces)-min(x['major']['rows'][0]['exposure'] for x in traces)<.15
 # A long gentle excess can remain minor while an actual larger ratio
 # reaches inspection sooner; same ratio calculation respects local 20/40.
 red=p.evaluate("""()=>{setup58();offense('red','闯红灯',PRICES.penalties.red,{speed:7.2,limit:40});const first=risk58();offense('red','闯红灯',PRICES.penalties.red,{speed:7.2,limit:40});const second=risk58();setup58();offense('red','闯红灯',PRICES.penalties.red,{speed:35,limit:40});const fast=risk58();const before=fast.score;offense('refusal','挑战',1500);const after=risk58();return {first,second,fast,after,before}}""")
 print('RED',red,flush=True);assert red['first']['score']<1 and red['second']['score']>=1 and red['fast']['score']>red['second']['score'] and red['after']['score']==red['before'] and len(red['after']['rows'])==1
 # Actual movement over real road with game pedals and steering. No direct
 # speed or case assignment after initial controlled pose.
 live=p.evaluate("""()=>{setup58(-400,8);driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};
 let sampled=[],start={x:state.x,s:state.s};for(let i=0;i<180&&!trip.ended;i++){
 const g=loopR26.project(state.x,state.s,true),q=loopR26.point(g.m+Math.max(4,state.v*.9)),want=Math.atan2(state.x-q.x,q.s-state.s);
 touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);keys.KeyW=true;step(.05);
 if(i%10===0)sampled.push({t:trip.time,v:abs(state.v)*3.6,limit:speedLimit(state),risk:trip.flags.r38Pursuit?.riskScore||0,exposure:trip.flags.r58SpeedExposure||0,stage:trip.flags.r35Case?.stage||null,fit:roadFits(state)});
 }
 keys={};touchDrive.axis=0;return {start,sampled,end:{x:state.x,s:state.s},result:risk58(),ended:trip.ended}}""")
 print('LIVE',live,flush=True)
 assert math.hypot(live['end']['x']-live['start']['x'],live['end']['s']-live['start']['s'])>30
 assert all(q['fit'] for q in live['sampled']) and max(q['risk'] for q in live['sampled'])>1 and live['result']['case']
 # Use a real game lane and angle for a sustained wrong-side episode.
 # Controlled starting position only; actual steering/pedal physics supplies distance.
 wrong=p.evaluate("""()=>{setup58(-400,5);const g=r35Enforcement.frame(state),q=r35Enforcement.pose(g,g.m,1);Object.assign(state,q,{v:5,r26Active:true});const initial={x:state.x,s:state.s,wrong:r35Enforcement.frame(state)?.wrong};let samples=[],prev={x:state.x,s:state.s},distance=0;
 for(let i=0;i<130&&!trip.ended;i++){const g=r35Enforcement.frame(state);if(!g)break;const q=r35Enforcement.pose(g,g.m+g.dir*Math.max(4,state.v*.9),1),want=Math.atan2(state.x-q.x,q.s-state.s);
 touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);keys.KeyW=state.v<5.2;keys.KeyS=state.v>5.5;step(.05);
 distance+=Math.hypot(state.x-prev.x,state.s-prev.s);prev={x:state.x,s:state.s};samples.push({t:trip.time,distance,exposure:trip.flags.wrongDist||0,risk:trip.flags.r38Pursuit?.riskScore||0,record:trip.infractions.filter(r=>r.code==='wrong').length,fit:roadFits(state)});}
 keys={};touchDrive.axis=0;return {initial,samples,result:risk58()};}""")
 print('WRONG',wrong['initial'],wrong['samples'][-1],wrong['result'],flush=True)
 first=next(q for q in wrong['samples'] if q['record'])
 assert wrong['initial']['wrong'] and all(q['fit'] for q in wrong['samples']) and abs(first['exposure']-mathdata['clear40'])<.5
 assert wrong['samples'][-1]['risk']>first['risk'] and len([r for r in wrong['result']['rows'] if r['code']=='wrong'])==1
 assert not errors,errors
 (D/'results.json').write_text(json.dumps({'calibration':mathdata,'traces':traces,'red':red,'live':live,'wrong':wrong,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
