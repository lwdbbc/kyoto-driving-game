"""R65 public entry control regression: touch landscape and accelerator.
No calls to start/reset or synthetic assignments to car/game state. Capture hash
only supplies deterministic physics time via the existing advance function."""
import os, json, pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':393,'height':852},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1');errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 start=p.evaluate('({go:state.go,x:state.x,s:state.s,v:state.v})');print('BEFORE',start,flush=True)
 assert not start['go'];button=p.locator('#forceLandscape');box=button.bounding_box();assert box
 p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
 p.wait_for_function('!document.getElementById("forceLandscapeExit").hidden && document.getElementById("footGas").getBoundingClientRect().width>10',timeout=20000)
 gas=p.locator('#footGas').bounding_box();assert gas;touch=p.context.new_cdp_session(p)
 touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':gas['x']+gas['width']/2,'y':gas['y']+gas['height']/2}]})
 p.evaluate('advance(1.5)');out=p.evaluate('({go:state.go,x:state.x,s:state.s,v:state.v,gas:state.gas,touch:touchDrive.gas,modal:document.querySelector("dialog[open]")?.id??null,case:!!trip.flags.r35Case})');touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});print('AFTER',out,errors,flush=True)
 assert out['go'] and out['gas']>.5 and out['touch'] and out['v']>.2 and not out['modal'] and not out['case'] and not errors
 (D/'entry.json').write_text(json.dumps({'before':start,'after':out,'errors':errors},ensure_ascii=False,indent=2));b.close()
