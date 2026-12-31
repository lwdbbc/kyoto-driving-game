"""Mobile-size Chromium: actual contact, ordinary response, and an
authored separation fixture for the alternate chase outcome. Fixture sets
only the patrol's starting pose, then advances normal physics and rules.
Not a real iPhone test, nor a claim about open-world escape frequency."""
import os, pathlib, json
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
source=pathlib.Path(__file__).with_name('r70-collision-release.py').read_text()
harness=source.split(' p.evaluate("""',1)[1].split('""")',1)[0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate(harness)
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   p.evaluate("()=>{external=true;syncModels(0);render()}");p.screenshot(path=str(D/(name+'.png')),timeout=120000)
 def snapshot():
  return p.evaluate("""()=>({t:trip.time,x:state.x,s:state.s,v:state.v,mode:trip.flags.r35Case?.r75Mode,stage:trip.flags.r35Case?.stage,flight:!!trip.flags.r35Case?.r65Chasing,crash:trip.flags.r52Crash?.phase,police:impoundScene.active,support:!!r35Enforcement.supportPose(),extra:!!r35Enforcement.r62ExtraPose(),quiet:trip.flags.r35Case?.r75Quiet||0,gesture:!!trip.flags.r35Case?.r62ArrestGesture,officer:impoundOfficer.root.visible,rows:trip.infractions,ended:trip.ended,outcome:trip.flags.r35Case?.r65Outcome,impounded:!!trip.flags.impounded})""")
 # Actual two-vehicle collision with repeated *recorded* traffic violations
 # in the same case; no multi-car response until a measured departure.
 p.evaluate('window.r70Lateral=0;r52Setup("standard",18)')
 for _ in range(15):
  p.evaluate('r52Drive(2,false,0)')
  if snapshot()['crash']:break
 assert snapshot()['crash']
 p.evaluate("()=>{offense('red','闯红灯',1000,{severity:'major',speed:30,limit:40});offense('wrong','逆向行驶',1000,{severity:'major',speed:30,limit:40,distance:20})}")
 ordinary=[]
 for i in range(100):
  samples=p.evaluate('r52Drive(10,true,0)');q=snapshot();ordinary.append(q)
  assert all(not r['flight'] and not r['support'] and not r['extra'] for r in samples)
  assert not q['flight'] and not q['support'] and not q['extra'] and not q['gesture']
  if q['stage']=='released':break
 assert q['outcome']=='vehicle-inspection' and not q['ended'] and not q['impounded'] and q['rows'][0]['r70Decision'],q
 print('ordinary/repeated record',q['outcome'],q['t'],flush=True)
 # An actual collision and actual driven separation start the flight.
 p.evaluate('window.r70Lateral=1.72;r52Setup("standard",37,-535)')
 for _ in range(15):
  p.evaluate('r52Drive(2,false,0)')
  if snapshot()['crash']:break
 assert snapshot()['crash'],snapshot()
 # Hold the passing line until the stopped vehicle is fully behind.
 # Returning early pins the player against the stationary collision fixture.
 for i in range(100):
  p.evaluate('r52Drive(4,false,%s,54)'%(-2.45 if i<32 else 0))
  q=snapshot()
  if q['flight']:break
 assert q['flight'] and q['crash']=='fled' and not q['support'] and not q['extra'],q
 print('natural flight admission',q['t'],q['rows'],flush=True)
 # Controlled separated game scene: reposition only already-existing
 # primary in a genuine road lane behind, maintaining real collision body.
 # The alternate ending is reached via live driving, not setting its timer.
 fixture=p.evaluate("""()=>{const g=r35Enforcement.frame(state),c=trip.flags.r35Case;
  for(const d of [145,125,110,95,85]){const m=g.m-g.dir*d;if(m<g.lo||m>g.hi)continue;const z=r35Enforcement.pose(g,m,0);
   if(!roadFits(z)||Math.hypot(z.x-state.x,z.s-state.s)<85||!r74MotionClear(state,'primary',null,z,true))continue;
   Object.assign(impoundScene,z,{v:0,active:true});positionCar(impoundCar,z.x,z.s,z.a);
   c.policeM=m;c.policeKey=g.key;c.policeDir=g.dir;c.lane=0;
   return {player:{x:state.x,s:state.s},police:z,range:Math.hypot(z.x-state.x,z.s-state.s)};}
  return null;}""")
 assert fixture,fixture
 # Use normal road trace inputs and actual vehicle integration. Stop wait
 # alone, even while distant, must not advance the escape meter.
 p.evaluate('r52Drive(40,true,0)');stopped=snapshot();assert not stopped['ended']
 print('stopped separation',stopped['quiet'],stopped['stage'],flush=True)
 # If the stop brought patrol back into range, author a new separated
 # starting pose for the second independent branch.
 p.evaluate("""()=>{const g=r35Enforcement.frame(state),c=trip.flags.r35Case,m=g.m-g.dir*125,z=r35Enforcement.pose(g,m,0);
 if(!roadFits(z)||!r74MotionClear(state,'primary',null,z,true))throw Error('separation fixture invalid');Object.assign(impoundScene,z,{v:0,active:true});positionCar(impoundCar,z.x,z.s,z.a);c.policeM=m;c.policeKey=g.key;c.policeDir=g.dir;c.lane=0;}""")
 trace=[]
 for i in range(160):
  p.evaluate('r52Drive(10,false,0,65)');q=snapshot();trace.append(q)
  if i%5==0:print('separation',q['t'],q['stage'],q['quiet'],q['v'],flush=True)
  if q['ended']:break
 assert q['outcome']=='escaped' and q['ended'] and not q['impounded'] and not q['police'] and not q['support'] and not q['extra'],q
 assert any(r['code']=='hitAndRun' and r.get('plotEvidence') for r in q['rows']) and not any(r['code']=='impound' for r in q['rows'])
 p.evaluate("openReport()")
 text=p.locator('#journal').inner_text()
 assert '成功脱离' in text and '本局综合判决' in text and '肇事' in text,text
 shot('escape-success')
 assert not errors,errors
 (D/'results.json').write_text(json.dumps({'ordinary':ordinary,'fixture':fixture,'stopped':stopped,'trace':trace,'result':q,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
