"""Exercise the actual graphics controller with injected measured intervals
to check response/caps, not to claim phone performance. Read back GPU sampler
state only after real scene draws, exactly as the in-game menu does."""
import os,pathlib,json
from playwright.sync_api import sync_playwright
W=int(os.getenv('KYOTO_W','736'));H=int(os.getenv('KYOTO_H','286'))
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':W,'height':H},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{modeChoice='standard';reset(false);start();qualityMode='high';high=true;resize();Object.assign(state,{x:-2,s:97,a:0,v:0});syncModels(0);cinematicArt.update('high');render();}""")
 p.wait_for_function('cinematicArt.stats.roadReady&&cinematicArt.stats.surfaceReady',timeout=90000)
 p.evaluate("()=>{render();context.finish();r96ResolutionInfo(true);}")
 before=p.evaluate("()=>({graphics:r97GraphicsEvidence(true),menu:document.getElementById('r96ResolutionInfo').textContent})")
 print('before',before,flush=True)
 # Inject controller intervals only. Each render remains real, including GL
 # texture uploads; drive state and gameplay are not changed by observation.
 seq=p.evaluate("""()=>{let t=performance.now(),out=[];for(let i=0;i<58;i++){t+=120;r79Perf.observe(120,t);if(i%5===4){render();context.finish();out.push(r97GraphicsEvidence(true));}}return out;}""")
 print('pressure',[(x['pressure'],x['buffer'],x['asphalt']) for x in seq],flush=True)
 assert before['graphics']['deviceDpr']==3 and before['graphics']['ratio']<=1.65
 assert seq[-1]['pressure']==3 and 1.50<=seq[-1]['ratio']<before['graphics']['ratio']
 for row in [before['graphics'],*seq]:
  assert row['ratio']>=1.50,row
  v=row['asphalt'];assert v and v['name']=='r97-asphalt-1024' and v['width']==1024 and v['height']==1024 and v['set']==min(8,v['hardwareMax']) and v['actual']==v['set'],row
 # Demonstrate slow recovery and no profile change; high pressure never
 # toggles off the road sample anisotropy.
 recovery=p.evaluate("""()=>{let t=performance.now()+4000;for(let i=0;i<600;i++){t+=16.7;r79Perf.observe(16.7,t);}render();context.finish();r96ResolutionInfo(true);return r97GraphicsEvidence(true)}""")
 print('recovery',recovery,flush=True)
 bzone=p.evaluate("()=>{Object.assign(state,{x:-690,s:lineS(690),a:bearing(690)});syncModels(0);r43ApproachBudget(state);render();context.finish();return r97GraphicsEvidence(true)}")
 assert bzone['ratio']>=1.5 and bzone['sceneBudget']>=1 and bzone['asphalt']['actual']==before['graphics']['asphalt']['actual'],bzone
 print('B zone',bzone,flush=True)
 assert recovery['quality']=='high' and recovery['ratio']>=seq[-1]['ratio'] and recovery['asphalt']['actual']==before['graphics']['asphalt']['actual']
 assert not errors,errors
 p.evaluate("toggleMenu(true);r96ResolutionInfo(true)");p.screenshot(path=str(D/'menu.png'),scale='css',timeout=120000)
 (D/'results.json').write_text(json.dumps({'before':before,'pressure':seq,'recovery':recovery,'B':bzone,'errors':errors},indent=2))
 b.close()
