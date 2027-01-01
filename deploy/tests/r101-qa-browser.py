"""Actual game URL in Chromium mobile emulation; never physical iPhone.
Only ordinary settings/QA click and touch input handlers (no pose writes).
Uses compact controls and original accessible menu entry during software
GPU contention. Captures the browser's actual downloaded JSON."""
import os,sys,pathlib,json
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR'])
D.mkdir(parents=True,exist_ok=True)
mode=sys.argv[1] if len(sys.argv)>1 else 'forced'
UA="Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1"
url=os.environ['KYOTO_TEST_URL'].rstrip('/')+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':402,'height':666} if mode=='forced' else {'width':666,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA,accept_downloads=True)
 p=ctx.new_page()
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('JSERR',str(e),flush=True)))
 # A saved low-quality preference speeds software boot; choose real high
 # button after game enters actual menu. Sampling remains 1.5x high.
 p.add_init_script("try{if(!localStorage.getItem('kyoto.graphics.quality'))localStorage.setItem('kyoto.graphics.quality','eco')}catch{}")
 p.goto(url+'?qaFPS=1',wait_until='domcontentloaded',timeout=180000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed&&window.kyotoQaFps',timeout=180000)
 print('BOOTED',flush=True)
 def click(id):
  p.locator(id).evaluate('e=>e.click()')
 def point(id):
  d=p.evaluate("""id=>{const b=document.querySelector(id);const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,e=document.elementFromPoint(x,y);return{x,y,hit:b.contains(e),rect:r.toJSON(),target:e?.outerHTML.slice(0,150)};}""",id)
  assert d['hit'],(id,d)
  return d
 def touch(id):
  d=point(id);p.touchscreen.tap(d['x'],d['y']);return d
 def menu(id):
  # Accessibility path uses the real onkeydown of the normal menu, not
  # toggleMenu() directly; actual QA buttons additionally get touch taps.
  p.evaluate("id=>{const b=document.querySelector(id);b.focus();b.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));}",id)
  p.wait_for_function("paused&&el('panel').open",timeout=60000)
 def snap():
  return p.evaluate("""()=>({viewport:[visualViewport.width,visualViewport.height],logical:kyotoLogicalSize(),forced:kyotoForceLandscape(),go:state.go,paused,active:kyotoQaFps.active,diagnostic:kyotoQaFps.diagnosticActive,report:kyotoQaFps.report?{id:kyotoQaFps.report.acquisitionId,valid:kyotoQaFps.report.valid,reason:kyotoQaFps.report.reason}:null,startDisabled:el('r101QaStart').disabled,saveDisabled:el('r101QaSave').disabled,panel:el('panel').getBoundingClientRect().toJSON(),startBox:el('r101QaStart').getBoundingClientRect().toJSON(),saveBox:el('r101QaSave').getBoundingClientRect().toJSON(),ratioBox:el('r96ResolutionInfo').getBoundingClientRect().toJSON(),status:el('r101QaStatus').textContent,panelScroll:[el('panel').scrollTop,el('panel').scrollHeight,el('panel').clientHeight]})""")
 if mode=='forced':
  click('#forceLandscape')
  p.wait_for_function('kyotoForceLandscape()',timeout=60000)
  print('FORCED',p.evaluate('kyotoLogicalSize()'),flush=True)
 menu('#help');click('#high')
 p.wait_for_function("qualityMode==='high'",timeout=60000)
 initial=snap();initial['startHit']=point('#r101QaStart');initial['saveHit']=point('#r101QaSave')
 print('INITIAL',initial,flush=True)
 (D/'initial.json').write_text(json.dumps(initial,ensure_ascii=False,indent=2))
 assert not initial['startDisabled'] and initial['saveDisabled'] and initial['panelScroll'][0]==0,initial
 # User may choose cruise explicitly in normal game settings; QA does not
 # toggle assist. In the software test this keeps the car moving even if
 # slow rendering makes the next touch command arrive late.
 if os.getenv('QA_CRUISE','1')=='1':
  click('#autoDriveR31')
  p.wait_for_function('state.go&&paused&&r31Autopilot.enabled',timeout=60000)
  click('#r101QaPanel summary');click('#r101QaDiagnostic')
  p.wait_for_function('kyotoQaFps.diagnosticActive&&!paused',timeout=60000)
  menu('#menu')
 startHit=touch('#r101QaStart')
 print('START_TAP',startHit,flush=True)
 p.wait_for_function("(!paused&&kyotoQaFps.active)||(kyotoQaFps.report&&!kyotoQaFps.active)",timeout=60000,polling=500)
 started=snap();print('STARTED',started,flush=True)
 p.wait_for_function('kyotoQaFps.report&&!kyotoQaFps.active',timeout=180000,polling=1000)
 r=p.evaluate('kyotoQaFps.report')
 (D/'report-memory.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
 print('REPORT',r['valid'],r['reason'],r['measuredMs'],r['meanDeliveredFps'],r['renderRatioMin'],r['routeStart'],r['routeEnd'],flush=True)
 assert r['valid'] and r['format']=='kyoto-mobile-qa-fps-v2' and r['measuredMs']>=10000 and r['renderRatioMin']>=1.5 and r['testedQualities']==['high'],r
 assert r['meanDeliveredFps'] is not None and r['p90FrameIntervalMs'] is not None
 assert all(k in r['routeStart'] and k in r['routeEnd'] for k in ('x','s','heading','speedKmh'))
 menu('#menu')
 done=snap();done['saveHit']=point('#r101QaSave')
 print('DONE',done,flush=True)
 assert not done['startDisabled'] and not done['saveDisabled'] and not done['diagnostic'] and done['report']['valid']
 with p.expect_download(timeout=60000) as ev:touch('#r101QaSave')
 filename=ev.value.suggested_filename;ev.value.save_as(D/'download.json')
 downloaded=json.loads((D/'download.json').read_text())
 assert downloaded==r and filename.startswith('Kyoto-FPS-'),filename
 print('DOWNLOADED',filename,flush=True)
 ctx.grant_permissions(['clipboard-read','clipboard-write'])
 touch('#r101QaCopy')
 try:
  p.wait_for_function("el('r101QaStatus').textContent.includes('已复制')||!el('r101QaPanel').querySelector('textarea').hidden",timeout=30000)
  copied=p.evaluate('navigator.clipboard.readText()')
  assert json.loads(copied)==r
 except Exception:
  fallback=p.locator('#r101QaPanel textarea').input_value();assert json.loads(fallback)==r
 print('COPY_OK',flush=True)
 (D/'controls.json').write_text(json.dumps({'initial':initial,'started':started,'done':done,'filename':filename,'copy':True,'errors':errors},ensure_ascii=False,indent=2))
 if os.getenv('QA_SKIP_SHOTS')!='1':
  try:p.screenshot(path=str(D/'report-menu.png'),scale='css',timeout=20000)
  except Exception as e:print('SCREENSHOT_UNAVAILABLE',str(e)[:180],flush=True)
 assert not errors,errors
 b.close()
