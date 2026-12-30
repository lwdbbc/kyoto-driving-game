"""R68 same controlled incident scene: record actual NPC meshes and compare presentation pacing.
Controlled fixture uses one existing pedestrian model, not injected offense/case.
Mobile Chromium test, not iPhone Safari."""
import os,json,pathlib,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 harness="""()=>{window.r62Setup=(mode='standard',speed=30)=>{modeChoice=mode;reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;
 const r=loopR26.project(-680,318),q=loopR26.point(r.m),z=loopR26.point(r.m+4.1);
 const lateral=.90;z.x+=lateral*cos(z.a);z.s+=lateral*sin(z.a);
 Object.assign(state,q,{v:speed/3.6,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true});
 Object.assign(ai,{x:9999,s:9999,d:999,v:0,gone:true,stopped:true,departing:false});
 driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};
 for(const w of walkers)w.person.root.visible=false;const root=walkers[0].person.root;root.visible=true;
 root.position.set(z.x,gradeY(-z.x)+garageDepth(-z.x,z.s),-z.s);root.rotation.y=z.a+PI/2;
 positionCar(player,state.x,state.s,state.a);syncModels(0);keys={};
 return {p:q,ped:z,fit:roadFits(state),near:r45NearbyPeople(state).find(o=>o.root===root)!=null};
 };window.r62Drive=(n,brake=false,goal=0,cap=54)=>{let rows=[];
 for(let i=0;i<n&&!trip.ended;i++){
 let g=loopR26.project(state.x,state.s,true);if(!g)break;let z=loopR26.point(g.m+max(4,state.v*.9));z.x+=goal*cos(z.a);z.s+=goal*sin(z.a);
 const want=Math.atan2(state.x-z.x,z.s-state.s);touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);
 keys.KeyW=!brake&&state.v<cap/3.6;keys.KeyS=brake||state.v>(cap+2)/3.6;touchDrive.gas=keys.KeyW;step(.05);
 const c=trip.flags.r35Case,u=r35Enforcement.supportPose(),ex=r35Enforcement.r62ExtraPose();
 const fleet=r74Fleet(state,true);let fleetDepth=-1;for(let i=0;i<fleet.length;i++)for(let j=i+1;j<fleet.length;j++)fleetDepth=max(fleetDepth,carContactDepth(fleet[i].c,fleet[j].c));
 rows.push({fleetDepth,t:trip.time,x:state.x,s:state.s,v:state.v,contact:state.contact,fit:roadFits(state),crash:trip.flags.r52Crash?.phase||null,stage:c?.stage||null,gas:state.gas,steer:state.steer,trapped:!!trip.flags.trapped,officer:impoundOfficer.root.visible,reading:!!impoundOfficer.citationPad?.visible,gesture:!!c?.r62ArrestGesture,review:c?.review||0,main:impoundScene.active,dist:Math.hypot(impoundScene.x-state.x,impoundScene.s-state.s),support:!!u,extra:!!ex,primaryPose:{x:impoundScene.x,s:impoundScene.s,a:impoundScene.a,v:impoundScene.v},supportPose:u?{x:u.x,s:u.s,a:u.a,v:u.v,role:u.role}:null,extraPose:ex?{x:ex.x,s:ex.s,a:ex.a,v:ex.v}:null,extraDepth:ex?carContactDepth(state,ex):0,closure:c?r35Enforcement.physicalClosure(state,c,true):false,body:!!r62Incident.body(state),rows:trip.infractions.map(r=>({code:r.code,severity:r.severity,actual:r.actualImpact}))});
 }keys={};touchDrive.gas=false;touchDrive.axis=0;return rows;};
 window.r62Summary=()=>({crash:trip.flags.r52Crash,case:trip.flags.r35Case,stats:trip.flags.r38Pursuit,ending:trip.ended,rows:trip.infractions,modal:!document.getElementById('impoundModal').hidden,text:document.getElementById('impoundModal').textContent});}"""
 page.evaluate(harness)
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   page.evaluate("()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}")
   page.screenshot(path=str(D/(name+'.png')),timeout=120000)
 setup=page.evaluate("r62Setup('free')");print('SETUP',setup,flush=True);assert setup['fit'] and setup['near']
 rows=[];seen=set()
 for i in range(15):
  z=page.evaluate('r62Drive(2,false,0)');rows+=z
  if z[-1]['body']:break
 print('IMPACT',rows[-1],flush=True)
 assert rows[-1]['body'] and rows[-1]['crash'] and rows[-1]['rows'][0]=={'code':'pedestrianHit','severity':'major','actual':True}
 # Wait momentarily with no gas so the stumble animation is visible.
 rows+=page.evaluate('r62Drive(%s,true,0)'%(1 if os.getenv('KYOTO_IMMEDIATE')=='1' else 14));shot('01-incident')
 assert any(r['main'] for r in rows),rows[-1]
 assert all(not r['support'] and not r['extra'] for r in rows if r['crash']!='fled')
 for i in range(280):
  z=page.evaluate('r62Drive(10,false,%s)'%(-1.65 if i<7 else 0));rows+=z
  if not z:break
  r=z[-1]
  print('DRIVE',i,round(r['t'],2),round(r['v']*3.6,1),r['crash'],r['stage'],r['main'],r['support'],r['extra'],r['officer'],flush=True)
  for key,ok in [('reinforcement',r['extra'] and r['support']),('front-rear-motion',r['stage'] in ('terminal-close','front-lock') and r['primaryPose']['v']>.4),('inspection',r['reading'] and r['closure'] and r['gesture'] and r['review']>2.55)]:
   if ok and key not in seen:
    seen.add(key);shot('02-'+key)
    if key=='inspection' and os.getenv('KYOTO_SKIP_SHOTS')!='1':
     print('driver visible',page.evaluate('r62Incident.driverOutside()'),flush=True)
  if page.evaluate('!!trip.ended'):shot('03-ending');break
 out=page.evaluate('r62Summary()')
 (D/'results.json').write_text(json.dumps({'setup':setup,'rows':rows,'out':out,'errors':errors},ensure_ascii=False,indent=2))
 print('RESULT',out['ending'],out['crash'],out['stats'],errors,flush=True)
 assert max(r['fleetDepth'] for r in rows)<=1e-5, max(r['fleetDepth'] for r in rows)
 assert not errors and out['crash']['phase']=='fled' and out['ending'] and out['modal']
 assert rows[-1]['t']<35, 'stationary chase took too long to conclude'
 # Measure actual mesh/collision-body change, not the recorded v field.
 if os.getenv('KYOTO_IMMEDIATE')=='1':
  crossing=[r['supportPose'] for r in rows if r['supportPose'] and r['supportPose']['role']=='r60-cross']
  travel=[math.hypot(a['x']-b['x'],a['s']-b['s']) for a,b in zip(crossing,crossing[1:])]
  assert len(travel)>0 and sum(travel)>1.0 and max(travel)<.65, 'front game car should visibly roll in rather than teleport'
  assert any(r['stage'] in ('terminal-close','front-lock') for r in rows) and any(r['closure'] and r['officer'] for r in rows)
  first=lambda pred:next(r['t'] for r in rows if pred(r))
  fled=first(lambda r:r['crash']=='fled')
  support_at=first(lambda r:r['support'])
  extra_at=first(lambda r:r['extra'])
  low=first(lambda r:r['crash']=='fled' and abs(r['v'])<=2/3.6 and r['t']>fled+.25)
  closure=first(lambda r:r['closure'])
  active=sum(.05 for r in rows if r['crash']=='fled' and abs(r['v'])>2/3.6)
  print('R69 PACING',{'firstResponse':first(lambda r:r['main']),'supportAt':support_at,'extraAt':extra_at,'movingSec':active,'lowToClosure':closure-low,'ending':rows[-1]['t']},flush=True)
  assert extra_at>support_at and active>2.9 and closure-low<8.5, 'staged virtual arrivals must improve actual play window without prolonged waiting'


 assert page.evaluate('r38ReportStats(trip).points')>=49
 assert any(r['support'] for r in rows) and any(r['reading'] for r in rows)
 if os.getenv('KYOTO_IMMEDIATE')=='1': assert any(r['extra'] and r['support'] for r in rows)
 assert sum(r['code']=='pedestrianHit' for r in out['rows'])==1 and sum(r['code']=='hitAndRun' for r in out['rows'])==1
 assert all(r['amount']==0 and r['deposit']==0 for r in out['rows'])
 assert '抓捕完成' in out['text'] and '重大行人事故' in out['text'] and any(r['gesture'] for r in rows) and all(r['fit'] and not r['trapped'] and r['extraDepth']<=1e-5 for r in rows)
 if os.getenv('KYOTO_ONLY_PURSUIT')=='1': b.close();raise SystemExit(0)
 # Cooperative major accident: real patrol approaches, then officer handles
 # the scene without inventing a hit-and-run. Actual pedestrian accidents also respond in free mode.
 page.reload(wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000);page.evaluate(harness)
 print('COOP SETUP',page.evaluate('r62Setup()'),flush=True)
 for _ in range(12):
  page.evaluate('r62Drive(2,false,0)')
  if page.evaluate('!!trip.flags.r52Crash'):break
 for _ in range(100):
  page.evaluate('r62Drive(10,true,0)')
  if page.evaluate('trip.flags.r35Case?.done||!!trip.ended'):break
 coop=page.evaluate('r62Summary()')
 print('COOPERATE',coop.get('crash'),(coop.get('case') or {}).get('stage'),coop.get('ending'),flush=True)
 assert coop['crash']['phase']=='resolved' and coop['case']['stage']=='released' and not coop['ending'] and coop['case']['r65Outcome']=='inspection' and not any(r['code']=='hitAndRun' for r in coop['rows'])
 page.reload(wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000);page.evaluate(harness)
 print('FREE SETUP',page.evaluate("r62Setup('free')"),flush=True)
 for _ in range(12):
  page.evaluate('r62Drive(2,false,0)')
  if page.evaluate('trip.infractions.length>0'):break
 page.evaluate('r62Drive(60,true,0)')
 free=page.evaluate('r62Summary()')
 print('FREE',free.get('case'),free['rows'],flush=True)
 assert free.get('case') and sum(r['code']=='pedestrianHit' for r in free['rows'])==1 and all(r['amount']==0 and r['deposit']==0 for r in free['rows'])
 page.evaluate("()=>{modeChoice='free';reset(false);start();setAssist(false,true);Object.assign(state,{x:-2.05,s:51,a:0,v:5,unit:-9999,oncoming:-9999,passPending:true});Object.assign(ai,{x:9999,s:9999,v:0,gone:true});driveAI=()=>{};trafficPosition=()=>{};loopR26.updateTraffic=()=>{};keys={};for(let i=0;i<90;i++)step(1/60);keys={};}")
 peace=page.evaluate('r62Summary()')
 assert not peace.get('case') and not peace['ending'] and not any(r['code']=='pedestrianHit' for r in peace['rows']),peace
 (D/'results.json').write_text(json.dumps({'setup':setup,'rows':rows,'out':out,'cooperate':coop,'free':free,'ordinaryFree':peace,'errors':errors},ensure_ascii=False,indent=2))
 assert not errors
 b.close()
