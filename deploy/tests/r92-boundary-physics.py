"""Targeted controlled initial game scenes for exact boundary/impact validation.
Not used as evidence of full-start continuous driving. Real collider and pedal
physics are executed after setup; no fabricated offense or chase state.
"""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
r70=pathlib.Path(__file__).with_name('r70-collision-release.py').read_text()
fixture=r70.split(' p.evaluate("""',1)[1].split('""")',1)[0]
solid_pose=r70.split('fixture=p.evaluate("""',1)[1].split('""")',1)[0]
base=pathlib.Path(__file__).with_name('r78-manual-evidence.py').read_text().split('    p.evaluate("""',1)[1].split('""")',1)[0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate(fixture);p.evaluate(base)
 def snap():return p.evaluate("""()=>({t:trip.time,stage:trip.flags.r35Case?.stage,flight:!!trip.flags.r35Case?.r65Chasing,primary:impoundScene.active,support:!!r35Enforcement.supportPose(),officer:impoundOfficer.root.visible,ended:trip.ended,rows:trip.infractions,audit:trip.flags.r86Audit||[],report:r38ReportStats(trip)})""")
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')=='1':return
  p.evaluate('render()');p.screenshot(path=str(D/(name+'.jpg')),type='jpeg',quality=84)
 result={}
 for speed in [5,18,37]:
  p.evaluate('window.r70Lateral=0;r52Setup("standard",%d,-535)'%speed)
  # Actual approach to a stationary body, no subsequent pose overwrite.
  for _ in range(30):
   p.evaluate('r52Drive(2,false,0,%d)'%speed)
   if snap()['rows']:break
  q=snap();row=next(r for r in q['rows'] if r['code']=='hit');assert row['actualImpact'] and row['cause']=='vehicle',q
  print('VEHICLE',speed,row['relativeSpeed'],q['stage'],q['primary'],flush=True)
  result['vehicle-'+str(speed)]={'impact':q}
  if speed==5:assert row['relativeSpeed']<14.4 and not q['primary'] and not q['stage'],q
  else:
   assert row['relativeSpeed']>=14.4 and q['primary'] and not q['flight'],q
   shot('vehicle-'+str(speed)+'-inspection')
   for _ in range(130):
    p.evaluate('r52Drive(5,true,0)');q=snap()
    if q['stage']=='released' or q['ended']:break
   assert q['stage']=='released' and not q['ended'] and not q['flight'] and q['rows'][0].get('r70ReviewedAt') is not None,q
   result['vehicle-'+str(speed)]['released']=q
 # Existing registered solid: two actual impacts, slow repair vs hard inspection.
 p.evaluate('r52Setup(\"standard\",18)');solid=p.evaluate(solid_pose);assert solid
 for velocity in [2.4,6.0]:
  p.evaluate('''([q,v])=>{base78({...q.start,v,turn:true},29);positionCar(player,state.x,state.s,state.a);syncModels(0)}''',[solid,velocity])
  for _ in range(40):
   p.evaluate('''()=>{keys={KeyW:true};touchDrive.gas=true;step(.025);keys={};touchDrive.gas=false}''')
   if snap()['rows']:break
  q=snap();r=next(r for r in q['rows'] if r['code']=='hit');print('SOLID',velocity,r.get('r92ImpactNormal'),q['stage'],flush=True)
  assert not r.get('actualImpact') and r['cause']=='fixture',q
  if velocity==2.4:assert not r.get('r92HardContact') and not q['primary'],q
  else:assert r.get('r92HardContact') and r['r92Risk']['kind']=='hard-contact' and q['primary'] and not q['flight'],q
  result['solid-'+str(velocity)]=q
 # Same opposing-lane geometry, 52km/h creates 20m before 2sec.
 p.evaluate('base78({x:2.05,s:62,a:0,v:52/3.6},29)')
 p.evaluate("""()=>{for(let i=0;i<60&&!trip.flags.r35Case;i++)ped78(52/3.6,{x:2.05,s:state.s+9});end78()}""")
 q=snap();r=next(r for r in q['rows'] if r['code']=='wrong');assert r['r92Risk']['distance']>=20 and r['r92Risk']['seconds']<2 and q['primary'],q;result['wrong-distance']=q
 # Controlled fixed red signal, actual nose crossing (same boundary as R78).
 p.evaluate('base78({x:2.15,s:247.8,a:PI,v:1.15},7)')
 p.evaluate("""()=>{for(let i=0;i<95&&!trip.flags.r35Case;i++)ped78(1.25);end78()}""")
 q=snap();r=next(r for r in q['rows'] if r['code']=='red');assert r['r92Risk']['kind']=='red' and q['primary'] and not q['flight'],q;result['red']=q
 print('RED',q['t'],q['stage'],flush=True)
 # A genuine wrong-way case, then controlled close collision initial pose
 # against its actual following patrol. No synthetic offense/flight flag.
 p.evaluate('base78({x:2.05,s:62,a:0,v:4.7},29)')
 p.evaluate("""()=>{for(let i=0;i<80&&!trip.flags.r35Case;i++)ped78(4.7,{x:2.05,s:state.s+5});end78()}""")
 q=snap();assert q['primary'] and not q['flight'],q
 setup=p.evaluate("""()=>{const c=trip.flags.r35Case,o=impoundScene,d=6.2,pose={x:o.x-d*sin(o.a),s:o.s+d*cos(o.a),a:o.a};if(!roadFits(pose))return null;Object.assign(state,pose,{gear:-1,v:-5,hand:false,engine:true});positionCar(player,state.x,state.s,state.a);return {pose,police:[o.x,o.s],fit:roadFits(state)}}""");assert setup,setup
 for _ in range(40):
  p.evaluate("""()=>{keys={KeyW:true};touchDrive.gas=true;step(.025);keys={};touchDrive.gas=false}""")
  q=snap()
  if q['flight']:break
 assert q['flight'] and any(r.get('r91Refusal',{}).get('kind')=='police-impact' for r in q['rows']),q
 result['patrol-impact']={'setup':setup,'final':q};print('PATROL IMPACT',q['t'],flush=True)
 assert not errors,errors
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print('PASS targeted actual collider and boundary tests',flush=True);b.close()
