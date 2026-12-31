"""Drive and park in Chromium against production offense detectors."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
fixture=Path(__file__).with_name('r76-lane-stop.py').read_text().split(' p.evaluate("""',1)[1].split('""")',1)[0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate(fixture)
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')=='1':return
  p.evaluate('render()')
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
 def ordinary(q):
  assert not any(q.get(k) for k in ('stage','flight','officer','primary','support','extra','ended')),q
 results={}
 for n,s in enumerate((41,49),1):
  q=p.evaluate("""s=>{setup(s);state.v=15.5;
    for(let i=0;i<110&&!trip.infractions.length;i++){keys={KeyW:true};step(.04)}
    keys={};for(let i=0;i<80;i++){keys={KeyS:true};step(.04)}keys={};
    return snapshot()}""",s)
  ordinary(q)
  assert [r['code'] for r in q['rows']]==['fast'] and q['rows'][0]['points']>0 and len(q['ledger'])==1,q
  results['speed-'+str(n)]=q
  if n==1:shot('01-speed-fine')
 p.evaluate('setup(60)')
 for n in (1,2):
  q=p.evaluate('run(380,true)')
  ordinary(q)
  assert len(q['rows'])==n and all(r['code']=='parking' and r['points']>0 for r in q['rows']) and len(q['ledger'])==n,q
  if n==1:shot('02-parking-fine')
  again=p.evaluate('run(500,true)');ordinary(again);assert len(again['ledger'])==n,again
  results['parking-'+str(n)]=q
  if n==1:
   q=p.evaluate('run(75,false)');ordinary(q)
 p.evaluate("""()=>{setup(60);for(let i=0;i<4;i++){offense('horn','非必要鸣笛',500,{speed:0});run(75,false);}}""")
 q=p.evaluate('snapshot()');ordinary(q);assert q['ledger'] and all(r['code']=='horn' for r in q['rows']),q
 results['horn']=q
 vehicle=Path(__file__).with_name('r70-collision-release.py').read_text().split(' p.evaluate("""',1)[1].split('"""',1)[0]
 p.evaluate(vehicle)
 for impact in (18,37):
  p.evaluate('window.r70Lateral=0;r52Setup("standard",%d,-535)'%impact)
  for i in range(30):
   p.evaluate('r52Drive(2,false,0)')
   if p.evaluate("trip.infractions.some(r=>r.actualImpact&&r.cause==='vehicle')"):break
  q=p.evaluate('snapshot()')
  row=next(r for r in q['rows'] if r.get('actualImpact') and r.get('cause')=='vehicle')
  if impact==18:
   ordinary(q);assert row['relativeSpeed']<28.8,q
  else:
   assert q['primary'] and not q['flight'] and not q['ended'] and row['relativeSpeed']>=28.8,q
  results['vehicle-'+str(impact)]=q
 assert not errors,errors
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 print('PASS ordinary speeding, parking, horn',list(results),flush=True)
 b.close()
