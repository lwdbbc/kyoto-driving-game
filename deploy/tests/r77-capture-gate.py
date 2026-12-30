"""Controlled actual game collision, measured departure, open-road stop and
review safeguards. Mobile Chromium (not iPhone). Collision actor initial
poses are harness fixtures; normal player motion/rules, pursuit, and actual
police poses remain live. Separate seeded stale-state and fuel cases are
explicitly distinguished from the ordinary driving samples."""
import os,pathlib,json,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
source=pathlib.Path(__file__).with_name('r70-collision-release.py').read_text()
harness=source.split(' p.evaluate("""',1)[1].split('""")',1)[0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate(harness)
 p.evaluate("""()=>{window.snap77=()=>{const c=trip.flags.r35Case,units=r74Fleet(state).filter(o=>['primary','support','reinforcement'].includes(o.key));
 return {t:trip.time,x:state.x,s:state.s,v:state.v,a:state.a,gear:state.gear,engine:state.engine,flight:!!c?.r65Chasing,stage:c?.stage,kind:c?.r65ReviewKind,proof:c?.r59Proof,closure:!!(c&&r35Enforcement.physicalClosure(state,c,true)),officer:impoundOfficer.root.visible,arrived:c?.r61ArrivedAt,gesture:!!c?.r62ArrestGesture,ended:trip.ended,outcome:c?.r65Outcome,modal:!document.getElementById('impoundModal').hidden,rows:trip.infractions,review:c?.review,units:units.map(o=>({id:o.key,x:o.c.x,s:o.c.s,d:carContactDepth(state,o.c)}))};}
 }""")
 def snap():return p.evaluate('snap77()')
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   p.evaluate("()=>{external=true;syncModels(0);render()}")
   p.screenshot(path=str(D/(name+'.png')),timeout=120000)
 def enter():
  p.evaluate('window.r70Lateral=1.72;r52Setup("standard",37,-535)')
  for i in range(15):
   p.evaluate('r52Drive(2,false,0)')
   if p.evaluate('!!trip.flags.r52Crash'):break
  assert p.evaluate('!!trip.flags.r52Crash')
  for i in range(100):
   p.evaluate('r52Drive(4,false,%s,54)'%(-1.65 if i<17 else 0))
   if snap()['flight']:break
  q=snap()
  assert q['flight'] and not q['ended'] and not q['closure'] and len(q['units'])==1,q
  return q
 # The old bug reviewed a quiet driver with only one cruiser and an open
 # travel envelope. Keep every individual step sample before the review.
 first=enter()
 trace=[];openstop=None
 for i in range(30):
  p.evaluate('r52Drive(2,true,0)');q=snap();trace.append(q)
  if q['stage']=='review' and not q['closure']:
   raise AssertionError('premature pursuit review in open roadway '+str(q))
  assert not q['ended'],q
  if abs(q['v'])<.15 and not q['closure']:
   openstop=q;break
 assert openstop,trace
 # Remain stopped in open space longer than the old cooperate threshold:
 # proximity + throttle release must never start a chased inspection.
 for i in range(18):
  p.evaluate('r52Drive(2,true,0)');q=snap();trace.append(q)
  assert not q['ended'] and not q['closure'] and q['stage']!='review',q
 openstop=q;shot('00-open-lane-not-captured')
 # Test actual reverse input while no patrol enclosure exists. No teleports
 # or control overrides: change normal gear state and apply game pedal.
 p.evaluate("""()=>{state.gear=-1;keys={};touchDrive.axis=0;touchDrive.gas=false}""")
 for i in range(60):
  q=p.evaluate("""()=>{keys={KeyW:true};touchDrive.gas=true;step(.05);keys={};touchDrive.gas=false;return snap77()}""")
  trace.append(q)
  assert not q['ended'],q
  if q['stage']=='review':assert q['closure'] and q['kind']=='boxed',q
  if math.hypot(q['x']-openstop['x'],q['s']-openstop['s'])>1.2 and q['v']<-.2:break
 assert math.hypot(q['x']-openstop['x'],q['s']-openstop['s'])>1.2 and q['v']<-.2,q
 print('open stop -> actual reverse',openstop['t'],q['v'],math.hypot(q['x']-openstop['x'],q['s']-openstop['s']),flush=True);shot('01-open-lane-reverse')
 # An attempt to commit from any unboxed controller path is rejected by
 # the central finalizer too. Real saved older review fields are invalidated.
 p.evaluate("""()=>{const c=trip.flags.r35Case;finalizeImpoundCase(state,namedPlace(state),'回归检验','','','',true,c)}""")
 assert not snap()['ended'],snap()
 p.evaluate("""()=>{const c=trip.flags.r35Case;c.stage='review';c.r65ReviewKind='cooperate';c.r59Proof={x:state.x,s:state.s,a:state.a,contacts:[]};c.r61ArrivedAt=trip.time-10;r35Enforcement.policeStep(state,.05)}""")
 q=snap();assert q['stage']!='review' and not q['ended'],q
 results={'first':first,'openstop':openstop,'trace':trace,'guard':q}
 # Make a fresh real flight, force only the resource counters to a
 # depleted state, and verify no auto generic trip ending before enclosure.
 enter()
 p.evaluate("""()=>{trip.amount=0;trip.fuel=0;state.engine=true}""")
 p.evaluate('r52Drive(10,true,0)')
 q=snap();assert not q['engine'] and not q['ended'] and not q['closure'],q
 assert p.evaluate('roadsideRescue()') is False
 assert not snap()['ended'],snap()
 results['flightFuel']=q
 p.evaluate('window.r70Lateral=0;r52Setup("standard",0,-535)')
 p.evaluate("""()=>{trip.amount=0;trip.fuel=0;state.engine=true}""")
 p.evaluate('r52Drive(2,true,0)')
 q=snap();assert '燃油耗尽' in q['ended'] and not q['modal'],q
 results['ordinaryFuel']=q
 print('fuel distinction',results['flightFuel']['ended'],q['ended'],flush=True)
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 assert not errs,errs
 b.close()
