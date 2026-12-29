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
 # Controlled parked traffic bodies at the front and rear, preventing both
 # directions without changing police state, gears, pedals or player pose.
 blocked=page.evaluate("""()=>{const p=state,n=extraTraffic[0];updateExtraTraffic=()=>{};const place=(o,sign)=>{const h=2.42+(o.mesh?.halfL??2.45)+.0005;Object.assign(o,{x:p.x-sign*h*sin(p.a),s:p.s+sign*h*cos(p.a),a:p.a,v:0,gone:false,stopped:true,pending:false});if(o.mesh?.root){o.mesh.root.visible=true;positionCar(o.mesh,o.x,o.s,o.a);}};place(ai,1);place(n,-1);return {front:carContactDepth(p,ai),rear:carContactDepth(p,n),fit:roadFits(p),cars:r54CollisionCars(p).length};}""")
 print('BLOCKED FIXTURE',blocked,flush=True);assert blocked['fit'] and blocked['front']<=0 and blocked['rear']<=0

 # Controlled residual velocity input into the policy while keeping real
 # physical obstacle geometry in place. This isolates the clock threshold;
 # the ordinary R65 immobility test separately runs the actual physics.
 low=page.evaluate("""()=>{const c=trip.flags.r35Case;const sample=[];
   keys={KeyW:true};touchDrive.gas=true;state.gas=1;
   // Open a real reverse exit: low speed must not start a blocked hold.
   extraTraffic[0].gone=true;extraTraffic[0].pending=true;extraTraffic[0].mesh.root.visible=false;state.v=1.8/3.6;
   for(let i=0;i<8;i++){trip.time+=.05;r35Enforcement.policeStep(state,.05);}
   const open={blocked:c.r67Blocked,time:c.r65Stopped,stage:c.stage};
   extraTraffic[0].gone=false;extraTraffic[0].pending=false;extraTraffic[0].mesh.root.visible=true;
   // Above 2 km/h cannot start the blocked timer even at the fixture.
   state.v=2.1/3.6;
   trip.time+=.05;r35Enforcement.policeStep(state,.05);
   const fast={blocked:c.r67Blocked,time:c.r65Stopped};
   // At 1.8 km/h with closed physical movement directions start counting.
   for(let i=0;i<9&&!trip.ended;i++){state.v=1.8/3.6;trip.time+=.05;r35Enforcement.policeStep(state,.05);sample.push({blocked:c.r67Blocked,time:c.r65Stopped,stage:c.stage,kind:c.r65ReviewKind});}
   keys={};touchDrive.gas=false;
   return {open,fast,sample};
 }""")
 print('LOW-SPEED',low,flush=True)
 assert not low['open']['blocked'] and low['open']['time']==0 and low['open']['stage']!='review'
 assert not low['fast']['blocked'] and low['fast']['time']==0
 assert any(r['blocked'] and r['time']>=.35 for r in low['sample'])
 assert any(r['stage']=='review' and r['kind']=='immobile' for r in low['sample'])
 assert not errors,errors
 (D/'results.json').write_text(json.dumps({'fixture':blocked,'low':low,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
