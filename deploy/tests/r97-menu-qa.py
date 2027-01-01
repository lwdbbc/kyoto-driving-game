"""Actual render and read-only B-junction settings menu evidence in mobile-equivalent software WebGL."""
from pathlib import Path
import json,os
from playwright.sync_api import sync_playwright
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':665,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{modeChoice='standard';reset(false);start();qualityMode='high';high=true;resize();Object.assign(state,{x:-690,s:lineS(690),a:bearing(690),v:0});syncModels(0);cinematicArt.update('high');render();}""")
 p.wait_for_function('cinematicArt.stats.roadReady&&cinematicArt.stats.surfaceReady',timeout=90000)
 p.evaluate('()=>{render();context.finish();toggleMenu(true);r96ResolutionInfo(true);}')
 q=p.evaluate("""()=>({g:r97GraphicsEvidence(true),text:document.getElementById('r96ResolutionInfo').textContent,bounds:document.getElementById('r96ResolutionInfo').getBoundingClientRect().toJSON(),panel:document.getElementById('panel').getBoundingClientRect().toJSON()})""")
 assert q['g']['ratio']==1.5 and q['g']['asphalt']['actual']==8 and q['bounds']['bottom']<q['panel']['bottom'],q
 (D/'results.json').write_text(json.dumps(q,indent=2));print(q['text'],flush=True)
 p.screenshot(path=str(D/'menu.png'),scale='css',timeout=90000);assert not errors,errors
 b.close()
