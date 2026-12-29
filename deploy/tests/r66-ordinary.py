"""R66 pedal-driven ordinary game speed episode and graded fictional consequence.
Controlled starting pose, no injected offense/case. Mobile Chromium only."""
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
 setup=page.evaluate("r62Setup('standard',30)")
 page.evaluate("()=>{for(const w of walkers)w.person.root.visible=false;}")
 assert setup['fit']
 trace=[];seen=set()
 for i in range(180):
  z=page.evaluate('r62Drive(10,false,0,49)');trace+=z
  if not z:break
  r=z[-1]
  c=page.evaluate("()=>{const c=trip.flags.r35Case,u=r35Enforcement.supportPose();return {r66:c?r66ChallengeProfile(trip.infractions,c):null,blockAt:c?.r60BlockAt??null,chaseAt:c?.r65ChaseAt??null,extraAt:c?.r62ReinforcedAt??null,role:u?.role??null,angle:u?Math.abs(angleDiff(u.a,state.a)):null};}")
  if c['role']=='r60-cross' and 'block' not in seen:
   seen.add('block');shot('01-arcade-roadblock')
  if r['officer'] and 'officer' not in seen:
   seen.add('officer');shot('02-inspection')
  if i%5==0:print('TRACE',round(r['t'],2),round(r['v']*3.6,1),r['stage'],c,flush=True)
  if page.evaluate('!!trip.ended'):shot('03-result');break
 out=page.evaluate('r62Summary()')
 print('RESULT',out['ending'],out['rows'],out['case'].get('r66Result'),errors,flush=True)
 assert not errors and out['ending'] and out['modal'] and out['case']['r66Result']['chased']
 assert any(r['code']=='fast' for r in out['rows']) and any(r['code']=='refusal' and r.get('r65Confirmed') for r in out['rows'])
 assert any(r['officer'] for r in trace) and 'block' in seen and 'officer' in seen
 assert out['case']['r60BlockAt']-out['case']['r65ChaseAt']+0.051 >= out['case']['r66Result']['crossDelay']
 assert next(r for r in out['rows'] if r['code']=='impound')['nominal']==out['case']['r66Result']['fee']
 (D/'results.json').write_text(json.dumps({'trace':trace,'out':out,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
