"""R65 continuous actual contact, real physical reverse, confirmed red-light game case.
Controlled setup only: no injected offense/case. Mobile Chromium, not iPhone Safari."""
import os,json,pathlib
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
 rows.push({t:trip.time,x:state.x,s:state.s,v:state.v,contact:state.contact,fit:roadFits(state),crash:trip.flags.r52Crash?.phase||null,stage:c?.stage||null,gas:state.gas,steer:state.steer,trapped:!!trip.flags.trapped,officer:impoundOfficer.root.visible,reading:!!impoundOfficer.citationPad?.visible,gesture:!!c?.r62ArrestGesture,review:c?.review||0,main:impoundScene.active,dist:Math.hypot(impoundScene.x-state.x,impoundScene.s-state.s),support:!!u,extra:!!ex,extraDepth:ex?carContactDepth(state,ex):0,closure:c?r35Enforcement.physicalClosure(state,c,true):false,body:!!r62Incident.body(state),rows:trip.infractions.map(r=>({code:r.code,severity:r.severity,actual:r.actualImpact}))});
 }keys={};touchDrive.gas=false;touchDrive.axis=0;return rows;};
 window.r62Summary=()=>({crash:trip.flags.r52Crash,case:trip.flags.r35Case,stats:trip.flags.r38Pursuit,ending:trip.ended,rows:trip.infractions,modal:!document.getElementById('impoundModal').hidden,text:document.getElementById('impoundModal').textContent});}"""
 page.evaluate(harness)
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   page.evaluate("()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}")
   page.screenshot(path=str(D/(name+'.png')),timeout=120000)
 setup=page.evaluate("r62Setup('standard')")
 for i in range(14):
  page.evaluate('r62Drive(2,false,0)')
  if page.evaluate('!!trip.flags.r52Crash'):break
 print('FIRST',page.evaluate("({x:state.x,s:state.s,rows:trip.infractions,casualties:r62Incident.bodies(state).length,case:trip.flags.r35Case?.stage})"),flush=True)
 assert page.evaluate('trip.infractions.filter(r=>r.code==="pedestrianHit").length===1')
 # Place a second existing visible person behind the stopped car, outside
 # contact envelope. Reverse controls and game integration cause the impact.
 second=page.evaluate("""()=>{const p=state,z={x:p.x+3.55*sin(p.a),s:p.s-3.55*cos(p.a)},w=walkers[1].person.root;w.visible=true;w.position.set(z.x,gradeY(-z.x)+garageDepth(-z.x,z.s),-z.s);w.rotation.y=p.a;positionCar(player,p.x,p.s,p.a);return {z,x:p.x,s:p.s,fit:roadFits(p),near:r45NearbyPeople(p).some(o=>o.root===w)};}""")
 assert second['fit'] and second['near'];print('SECOND SETUP',second,flush=True)
 page.keyboard.press('KeyR')
 # The accelerator is held using the same input source as the existing test.
 out=page.evaluate("""()=>{const before={x:state.x,s:state.s,gear:state.gear};keys={KeyW:true};touchDrive.gas=true;for(let i=0;i<120&&!trip.ended;i++){step(.05);if(trip.infractions.filter(r=>r.code==='pedestrianHit').length>=2)break;}keys={};touchDrive.gas=false;return {before,x:state.x,s:state.s,gear:state.gear,rows:trip.infractions,casualties:r62Incident.bodies(state).length,case:trip.flags.r35Case};}""")
 print('SECOND IMPACT',out,flush=True)
 assert out['gear']==-1 and len([r for r in out['rows'] if r['code']=='pedestrianHit'])==2 and out['casualties']==2
 shot('01-two-accidents')
 trace=[]
 for i in range(120):
  row=page.evaluate("""()=>{keys={KeyS:true};touchDrive.gas=false;for(let i=0;i<10&&!trip.ended;i++)step(.05);keys={};return {t:trip.time,case:trip.flags.r35Case?.stage,officer:impoundOfficer.root.visible,arrived:trip.flags.r35Case?.r61ArrivedAt??null,ending:trip.ended,modal:!document.getElementById('impoundModal').hidden,fit:roadFits(state),trapped:!!trip.flags.trapped};}""")
  trace.append(row)
  if i%10==0:print('STOP',row,flush=True)
  if row['ending']:break
 result=page.evaluate('r62Summary()');print('MULTI RESULT',result['ending'],result['stats'],errors,flush=True)
 assert result['ending'] and result['modal'] and any(r['officer'] and r['arrived'] is not None for r in trace) and not errors
 assert sum(r['code']=='pedestrianHit' for r in result['rows'])==2 and not any(r['code']=='hitAndRun' for r in result['rows'])
 assert page.evaluate('r38ReportStats(trip).points')>=50 and trace[-1]['t']<25
 shot('02-end-two-accidents')
 # Actual A stop-line crossing under a red signal, not a direct offense call.
 page.reload(wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000);page.evaluate(harness)
 red=page.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';external=true;Object.assign(state,{x:-2.05,s:216.4,a:0,v:4,clock:0,unit:-9999,oncoming:-9999,passPending:true});Object.assign(ai,{x:9999,s:9999,d:999,v:0,gone:true,stopped:true,departing:false});driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};for(const w of walkers)w.person.root.visible=false;setTraffic(23,23);signalState.phase=2;const old={x:state.x,s:state.s,a:state.a,v:state.v};state.s=217.1;constraints(state,old);return {fit:roadFits(state),rows:trip.infractions,phase:signalState.phase};}""")
 print('RED',red,flush=True);assert red['fit'] and any(r['code']=='red' for r in red['rows'])
 redtrace=[]
 for i in range(100):
  row=page.evaluate("""()=>{keys={KeyS:true};touchDrive.gas=false;for(let i=0;i<10&&!trip.ended;i++)step(.05);keys={};return {t:trip.time,case:trip.flags.r35Case?.stage,officer:impoundOfficer.root.visible,arrived:trip.flags.r35Case?.r61ArrivedAt??null,ending:trip.ended,modal:!document.getElementById('impoundModal').hidden};}""")
  redtrace.append(row)
  if i%10==0:print('RED STOP',row,flush=True)
  if row['ending']:break
 redout=page.evaluate('r62Summary()');print('RED RESULT',redout['ending'],redout['case'],errors,flush=True)
 assert redout['ending'] and redout['modal'] and redout['case']['r65Outcome']=='inspection' and not errors
 shot('03-red-stop-end')
 (D/'results.json').write_text(json.dumps({'second':out,'trace':trace,'result':result,'red':red,'redtrace':redtrace,'redout':redout,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
