"""R65 front contact and actual reverse input before enclosure.
Controlled fixture uses one existing pedestrian model, not injected offense/case.
Mobile Chromium test, not iPhone Safari."""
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
 for i in range(12):
  page.evaluate('r62Drive(2,false,0)')
  if page.evaluate('!!trip.flags.r52Crash'):break
 page.evaluate('r62Drive(14,true,0)')
 stop=None;trace=[]
 for i in range(200):
  z=page.evaluate('r62Drive(5,false,%s)'%(-1.65 if i<14 else 0));trace+=z
  if not z:break
  r=z[-1]
  front=page.evaluate("""()=>{const u=r35Enforcement.supportPose();return u?{role:u.role,d:carContactDepth(state,u),dist:Math.hypot(state.x-u.x,state.s-u.s)}:null;}""")
  if front and r['stage'] in ('terminal-close','front-lock','tail','checkpoint') and r['v']<.15 and not r['closure'] and (front['d']>=-.03 or r['stage'] in ('terminal-close','front-lock')):
   stop=r;break
 print('PRE-REVERSE',stop,trace[-3:],flush=True);assert stop and not stop['trapped']
 shot('01-before-reverse')
 page.keyboard.press('KeyR');page.keyboard.down('KeyW')
 reverse=page.evaluate("""()=>{const p={x:state.x,s:state.s,a:state.a};const rows=[];for(let i=0;i<100&&!trip.ended;i++){step(.05);rows.push({v:state.v,gear:state.gear,gas:state.gas,fit:roadFits(state),lock:!!trip.flags.trapped,stage:trip.flags.r35Case?.stage,x:state.x,s:state.s});}return {p,rows,dist:Math.hypot(state.x-p.x,state.s-p.s),ended:trip.ended,case:trip.flags.r35Case,records:trip.infractions};}""")
 page.keyboard.up('KeyW');print('REVERSE',reverse['dist'],reverse['rows'][-1],reverse['records'],flush=True)
 assert not reverse['ended'] and reverse['dist']>.30 and any(r['gear']==-1 and r['gas']>.5 and r['v']<-.2 for r in reverse['rows']) and all(r['fit'] and not r['lock'] for r in reverse['rows'])
 assert any(r['code']=='escape' and r.get('r65Confirmed') for r in reverse['records']),reverse['records']
 shot('02-reverse-in-open-space')
 # Continued motion and stopping must remain in same unified case; player
 # does not need to return to the original collision or roadblock scene.
 endtrace=[]
 for i in range(120):
  row=page.evaluate("""()=>{keys={KeyS:true};touchDrive.gas=false;for(let i=0;i<10&&!trip.ended;i++)step(.05);keys={};return {t:trip.time,stage:trip.flags.r35Case?.stage,officer:impoundOfficer.root.visible,arrived:trip.flags.r35Case?.r61ArrivedAt??null,ending:trip.ended,modal:!document.getElementById('impoundModal').hidden};}""")
  endtrace.append(row)
  if i%10==0:print('END',row,flush=True)
  if row['ending']:break
 result=page.evaluate('r62Summary()');print('RESULT',result['ending'],result['stats'],errors,flush=True)
 assert result['ending'] and result['modal'] and any(r['officer'] and r['arrived'] is not None for r in endtrace) and not errors
 shot('03-ended-after-reverse')
 (D/'results.json').write_text(json.dumps({'trace':trace,'reverse':reverse,'endtrace':endtrace,'out':result,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
