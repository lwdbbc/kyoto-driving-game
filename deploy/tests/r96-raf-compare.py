import os,json,statistics,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
 p.add_init_script("let rnd96=123456;Math.random=()=>((rnd96=(Math.imul(1664525,rnd96)+1013904223)>>>0)/4294967296)")
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("()=>{modeChoice='standard';reset(false);start();paused=true;setAssist(false,true);external=true;Object.assign(state,{x:-2,s:97,a:0,v:0,clock:28,time:5,go:true,unit:-9999,oncoming:-9999,passPending:true});positionCar(player,state.x,state.s,state.a);syncModels(0);applyAtmosphere('day',false);cinematicArt.update('standard');qualityMode='standard';high=true;resize();}")
 p.wait_for_function('cinematicArt.stats.surfaceReady&&cinematicArt.stats.skyReady&&cinematicArt.stats.foliageReady',timeout=120000)
 p.evaluate("()=>{r31Autopilot.setRoute('old');r31Autopilot.setEnabled(true);paused=false;}")
 # Warmup before measurement, no scene or speed injection after initial pose.
 p.wait_for_timeout(8000)
 rows=p.evaluate("""()=>new Promise(resolve=>{let a=[],last=null,start=performance.now(),count=0,orig=render;render=function(...args){let z=orig.apply(this,args);count++;return z;};function frame(t){if(count>0){if(last!==null)a.push({ms:t-last,ratio:renderer.getPixelRatio(),pressure:r79Perf.pressure,canvas:[context.drawingBufferWidth,context.drawingBufferHeight],s:state.s,x:state.x,v:state.v});last=t;}count=0;if(t-start<20000&&a.length<400)requestAnimationFrame(frame);else{render=orig;resolve(a);}}requestAnimationFrame(frame)})""")
 result={'engine':'Chromium software','raf':rows,'errors':errors}
 if rows:result.update(meanFps=1000/statistics.mean(x['ms'] for x in rows),medianRafMs=statistics.median(x['ms'] for x in rows),p90RafMs=sorted(x['ms'] for x in rows)[int((len(rows)-1)*.9)])
 (D/'results.json').write_text(json.dumps(result,indent=2));print(result,flush=True);b.close()
