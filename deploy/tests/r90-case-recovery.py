"""Narrow legacy-state migration unit, NOT a full-drive test.
The controlled R85 collision establishes a real ledger row, then represents
one stale persisted chase boolean without a measured departure. R89 wrongly
clears the entire serious accident; R90 retains single-car inspection.
Natural player-route evidence is in r90-continuous-manual and
r90-webkit-natural separately.
"""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
fixture=pathlib.Path(__file__).with_name('r85-pedestrian-wedge.py').read_text().split(' p.evaluate("""',1)[1].split('""")',1)[0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate(fixture);initial=p.evaluate('setup85(1)');assert initial['case'] and initial['rows']==['pedestrianHit'],initial
 result=p.evaluate("""()=>{const c=trip.flags.r35Case,prev={done:c.done,stage:c.stage,rows:c.r86Rows,phase:trip.flags.r52Crash.phase};
 // Represent the inconsistent persisted boolean, without changing a pose.
 c.r65Chasing=true;c.r75Mode='flight';r35Enforcement.validateResponse(state);
 return {prev,after:{done:c.done,stage:c.stage,chase:c.r65Chasing,rows:c.r86Rows,crash:trip.flags.r52Crash.phase,ledger:trip.infractions.map(r=>r.code)},audit:trip.flags.r86Audit};}""")
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(result,flush=True)
 if os.getenv('KYOTO_BASELINE')=='1':assert result['after']['done'] and result['after']['stage']=='released',result
 else:assert not result['after']['done'] and result['after']['stage']=='tail' and not result['after']['chase'] and result['after']['ledger']==['pedestrianHit'],result
 b.close()
