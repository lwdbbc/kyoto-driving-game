"""Actual browser boot, controlled transient or repeated HTTP failure of a local JS.
No real-network bypass: only the local test server route is intercepted.
"""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
url=os.environ['KYOTO_TEST_URL'];assert url.startswith('http://127.0.0.1:')
results={}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for tag in ['clean','transient','permanent']:
  q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  errors=[];requested=[];q.on('pageerror',lambda e:errors.append(str(e)))
  q.on('request',lambda r:requested.append(r.url))
  def fail(route):
   if tag=='permanent' or 'bootretry=1' not in route.request.url:route.abort('failed')
   else:route.continue_()
  if tag!='clean':q.route('**/crowd-appearance-r12.js?*',fail)
  q.goto(url,wait_until='domcontentloaded',timeout=120000)
  q.wait_for_function('window.kyotoBoot?.ready || window.kyotoBoot?.failed',timeout=120000)
  if tag=='permanent':
   s=q.evaluate("()=>({boot:window.kyotoBoot,text:document.querySelector('#bootDetail').textContent,visible:!document.querySelector('#error').hidden})")
   assert s['boot']['failed'] and not s['boot']['ready'] and s['visible'] and s['boot']['scriptLoads']['failed']==1 and s['boot']['scriptLoads']['retries']==1,s
   assert not any('/drive.js?' in u for u in requested),requested
  else:
   q.wait_for_function('startupR20.allowed',timeout=120000);q.locator('#footGas').tap();q.wait_for_function('state.go',timeout=20000)
   s=q.evaluate("()=>({boot:window.kyotoBoot,driving:state.go,loading:document.querySelector('#loading').hidden,resources:performance.getEntriesByType('resource').map(x=>x.name).filter(x=>x.includes('road-')),mobileMap:startupR20.url('assets/gion/road-color.jpg'),issues:window.kyotoBoot.issues,context:!!context&&!context.isContextLost()})")
   assert s['boot']['ready'] and not s['boot']['failed'] and s['loading'] and s['driving'] and s['context'],s
   assert s['boot']['scriptLoads']['loaded']==s['boot']['scriptLoads']['total'] and s['boot']['scriptLoads']['failed']==0,s
   if tag=='transient':assert s['boot']['scriptLoads']['retries']==1,s
   else:assert s['boot']['scriptLoads']['retries']==0,s
   assert 'road-color-mobile.webp' in s['mobileMap'],s
  assert not errors,errors
  results[tag]=s;print(tag,json.dumps(s,ensure_ascii=False),flush=True);q.close()
 b.close()
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
