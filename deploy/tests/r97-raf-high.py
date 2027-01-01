"""Exact same opt-in 10-second QA workflow as the owner's physical iPhone
report, but Chromium software, DPR3 inferred CSS 665x402. Same initial
bridge pose, natural auto driving and actual game RAF. NOT iPhone data."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':665,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
 p.add_init_script("let rnd96=123456;Math.random=()=>((rnd96=(Math.imul(1664525,rnd96)+1013904223)>>>0)/4294967296)")
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL']+'?qaFPS=1',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed&&window.kyotoQaFps',timeout=120000)
 p.evaluate("()=>{modeChoice='standard';reset(false);start();paused=true;setAssist(false,true);external=true;Object.assign(state,{x:-2,s:97,a:0,v:0,clock:28,time:5,go:true,unit:-9999,oncoming:-9999,passPending:true});positionCar(player,state.x,state.s,state.a);syncModels(0);applyAtmosphere('day',false);cinematicArt.update('high');qualityMode='high';high=true;resize();}")
 p.wait_for_function("cinematicArt.stats.surfaceReady&&cinematicArt.stats.skyReady&&cinematicArt.stats.foliageReady&&(typeof r97GraphicsEvidence==='undefined'||cinematicArt.stats.roadReady)",timeout=120000)
 p.evaluate("()=>{r31Autopilot.setRoute('old');r31Autopilot.setEnabled(true);paused=false;}")
 p.wait_for_timeout(6000)
 p.evaluate("""()=>{toggleMenu(true);const button=[...document.querySelectorAll('#menuExtra button')].find(b=>b.textContent==='开始10秒测试');if(!button)throw Error('QA button missing');button.click()}""")
 p.wait_for_function('window.kyotoQaFps.report!==null',timeout=180000)
 report=p.evaluate('window.kyotoQaFps.report')
 result={'engine':'Chromium software, DPR3, inferred CSS665x402','report':report,'errors':errors}
 (D/'results.json').write_text(json.dumps(result,indent=2));print('QA',report['valid'],report['meanDeliveredFps'],report['p90FrameIntervalMs'],report['renderRatioMin'],report['renderRatioMax'],flush=True)
 assert not errors,errors
 if isinstance(report.get('endGraphics'),dict):assert report['renderRatioMin']>=1.5,report
 b.close()
