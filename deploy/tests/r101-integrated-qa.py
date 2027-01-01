"""Integrated package through ordinary URL and two real RAF opt-in FPS exports.
Software Chromium iPhone-size browser, not physical iPhone. No pose writes.
Uses real menu/checkbox/touch controls; eco saved preference for faster software
startup, then selects high in actual UI. Does not use #capture for timing.
"""
import os,json,pathlib
from playwright.sync_api import sync_playwright
P=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);P.mkdir(parents=True,exist_ok=True)
url=os.environ['KYOTO_TEST_URL'].split('#')[0].rstrip('/')+'/'
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':402,'height':666},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA,accept_downloads=True)
 p=c.new_page();errors=[];p.on('pageerror',lambda x:errors.append(str(x)))
 p.add_init_script("try{localStorage.setItem('kyoto.graphics.quality','eco')}catch(e){}")
 p.goto(url,wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 assert p.evaluate("!window.kyotoQaFps&&!document.getElementById('r101QaPanel')"),'normal URL leaked QA'
 print('NORMAL_ENTRY_NO_QA',flush=True)
 p.goto(url+'?qaFPS=1',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed&&window.kyotoQaFps',timeout=120000)
 def button(selector):
  r=p.locator(selector)
  r.evaluate("e=>e.scrollIntoView({block:'nearest',inline:'nearest'})")
  q=r.evaluate("e=>{const a=e.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2;return {x,y,w:a.width,h:a.height,hit:e.contains(document.elementFromPoint(x,y)),disabled:e.disabled}}")
  assert q['hit'] and not q['disabled'],(selector,q)
  p.touchscreen.tap(q['x'],q['y'])
 def settings(id):
  # Keyboard accessibility path is a real menu handler, and avoids
  # compositor hit-testing animated startup screen under SwiftShader.
  p.evaluate("id=>{const b=document.querySelector(id);b.focus();b.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));}",id)
  p.wait_for_function("paused&&el('panel').open",timeout=60000)
 p.locator('#forceLandscape').evaluate('e=>e.click()')
 p.wait_for_function('kyotoForceLandscape()',timeout=60000)
 settings('#help')
 p.locator('#high').evaluate('e=>e.click()')
 p.wait_for_function("qualityMode==='high'")
 assert p.evaluate("kyotoLogicalSize().w===666&&kyotoLogicalSize().h===402&&renderer.getPixelRatio()>=1.5")
 # Select cruise explicitly through its existing menu before driving. This
 # is acquisition/download verification, not a manual-route or phone FPS claim.
 p.locator('#autoDriveR31').evaluate('e=>e.click()')
 p.wait_for_function('r31Autopilot.enabled&&state.go&&paused',timeout=60000)
 reports=[]
 for i in range(2):
  assert p.evaluate("el('panel').scrollTop===0&&!el('r101QaStart').disabled&&el('panel').open")
  r=p.evaluate("el('r101QaStart').getBoundingClientRect().toJSON()")
  print('FIRST_VIEW_START',i,r,flush=True)
  button('#r101QaStart')
  p.wait_for_function('!kyotoQaFps.active&&kyotoQaFps.report&&kyotoQaFps.report.acquisitionId!=='+json.dumps(reports[-1]['acquisitionId'] if reports else ''),timeout=180000,polling=1000)
  d=p.evaluate('kyotoQaFps.report');(P/f'report{i+1}-memory.json').write_text(json.dumps(d,ensure_ascii=False,indent=2))
  print('REPORT',i,d['valid'],d['meanDeliveredFps'],d['p90FrameIntervalMs'],d['renderRatioMin'],d['measuredMs'],flush=True)
  assert d['valid'] and d['measuredMs']>=10000 and d['renderRatioMin']>=1.5 and d['testedQualities']==['high'],d
  assert d['startVisualBudget']['streetLife'] and d['endVisualBudget']['mirror'] and d['endVisualBudget']['mainFrame']['calls']>1,d['endVisualBudget']
  settings('#menu')
  assert p.evaluate("!el('r101QaSave').disabled&&!el('r101QaStart').disabled")
  with p.expect_download(timeout=60000) as e:button('#r101QaSave')
  e.value.save_as(P/f'report{i+1}-download.json')
  assert json.load(open(P/f'report{i+1}-download.json'))==d
  reports.append(d)
 # diagnostic starts independently, saves actual read-only street and mirror info
 p.locator('#r101QaPanel details > summary').evaluate('e=>e.click()')
 p.locator('#r101QaDiagnostic').evaluate('e=>e.click()')
 p.wait_for_function('kyotoQaFps.diagnosticActive&&!paused')
 p.wait_for_timeout(1700)
 settings('#menu')
 with p.expect_download(timeout=60000) as e:p.locator('#r101QaPursuit').evaluate('e=>e.click()')
 e.value.save_as(P/'diagnostic.json');diag=json.load(open(P/'diagnostic.json'))
 assert diag['format']=='kyoto-mobile-qa-pursuit-v2' and diag['diagnosticSamples'] and not diag['diagnosticErrors'],diag
 assert all(s['street'] and s['mirror'] and s['draws']>1 for s in diag['diagnosticSamples']),diag
 assert not p.evaluate('kyotoQaFps.diagnosticActive')
 print('DIAGNOSTIC',len(diag['diagnosticSamples']),diag['release'],flush=True)
 assert not errors,errors
 b.close()
