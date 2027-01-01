"""R100: QA trace export at actual entry; no forced gameplay state. Software only."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':666,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA,accept_downloads=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL']+'?qaFPS=1',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed&&window.kyotoQaFps',timeout=120000)
 # Use the real keyboard-accessible menu handler rather than asking
 # the very slow software compositor for a stable touch frame.
 def menu(selector):
  p.evaluate("id=>{const b=document.querySelector(id);if(!b||b.disabled)throw Error('menu unavailable');b.focus();b.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));}",selector)
  p.wait_for_function("paused&&el('panel').open",timeout=60000)
 menu('#help')
 p.locator('#closeSettings').evaluate('e=>e.click()')
 p.evaluate("()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w',bubbles:true}));}")
 p.wait_for_function('state.go&&!paused',timeout=60000)
 menu('#menu')
 start=p.locator('#menuExtra button').filter(has_text='开始驾驶诊断（不用于帧率测量）')
 assert start.count()==1
 start.evaluate('e=>e.click()')
 p.wait_for_function('!paused')
 p.wait_for_timeout(1800)
 menu('#menu')
 export=p.locator('#menuExtra button').filter(has_text='保存驾驶检查日志')
 with p.expect_download(timeout=60000) as event:export.evaluate('e=>e.click()')
 out=D/'export.json';event.value.save_as(out);q=json.loads(out.read_text())
 assert q['format']=='kyoto-mobile-qa-pursuit-v2' and not q['ended'] and not errors,q
 assert len(q['diagnosticSamples'])>=1 and not q['diagnosticErrors'],q
 assert all('patrolVisual' in s and 'pressure' in s and 'frameInfo' in s for s in q['diagnosticSamples']),q
 assert start.count()==1
 print('EXPORT',q['release'],len(q['diagnosticSamples']),q['patrolVisual'],flush=True)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 assert not p.locator('button').filter(has_text='开始驾驶诊断').count() and not p.locator('button').filter(has_text='保存驾驶检查日志').count() and not errors
 b.close()
