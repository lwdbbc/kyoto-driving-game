"""Opt-in phone QA export via real menu button; non-physical Chromium."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':665,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA,accept_downloads=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL']+'?qaFPS=1',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed&&window.kyotoQaFps',timeout=120000)
 p.locator('#help').evaluate('e=>e.click()')
 btn=p.locator('#menuExtra button').filter(has_text='保存驾驶检查日志')
 assert btn.count()==1 and p.locator('#impoundModal button').filter(has_text='保存驾驶检查日志').count()==1
 with p.expect_download(timeout=60000) as event:btn.evaluate('e=>e.click()')
 out=D/'export.json';event.value.save_as(out)
 q=json.loads(out.read_text());assert q['format']=='kyoto-mobile-qa-pursuit-v1' and not q['ended'] and not errors
 print('EXPORT',q['release'],q['stage'],q['flight'],len(q['audit']),flush=True)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 assert not p.locator('button').filter(has_text='保存驾驶检查日志').count() and not errors
 b.close()
