"""Mobile-equivalent native WebKit/Chromium canvas dimensions and real rAF.
A repeatable staged scene (not a physical iPhone and not an enforcement test)."""
import os,json,pathlib,base64,statistics
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
from io import BytesIO
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
engine=os.getenv('KYOTO_ENGINE','webkit')
with sync_playwright() as pw:
 b=pw.webkit.launch(headless=True) if engine=='webkit' else pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
 p.add_init_script("let rnd96=123456;Math.random=()=>((rnd96=(Math.imul(1664525,rnd96)+1013904223)>>>0)/4294967296)")
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)));p.on('crash',lambda:errors.append('crash'))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{modeChoice='standard';reset(false);start();paused=true;setAssist(false,true);external=true;Object.assign(state,{x:-2,s:97,a:0,v:0,clock:28,time:5,go:true,unit:-9999,oncoming:-9999,passPending:true});positionCar(player,state.x,state.s,state.a);syncModels(0);applyAtmosphere('day',false);cinematicArt.update('standard')}""")
 p.wait_for_function('cinematicArt.stats.surfaceReady&&cinematicArt.stats.skyReady&&cinematicArt.stats.foliageReady',timeout=90000)
 results={'engine':engine,'vp':p.evaluate('[visualViewport.width,visualViewport.height,devicePixelRatio]'),'tiers':{}}
 for tier in ('eco','standard','high'):
  p.evaluate("""tier=>{qualityMode=tier;high=tier!=='eco';resize();for(let i=0;i<2;i++)render();context.finish()}""",tier)
  row=p.evaluate("""()=>({ratio:renderer.getPixelRatio(),dpr:devicePixelRatio,canvas:[context.drawingBufferWidth,context.drawingBufferHeight],logical:kyotoLogicalSize(),driverCam:driverCam.position.toArray(),heading:driverCam.quaternion.toArray(),aa:context.getContextAttributes().antialias,shadow:renderer.shadowMap.enabled?[sun.shadow.mapSize.x,sun.shadow.camera.right]:null,aniso:laneMat.map?.anisotropy,menu:document.getElementById('r96ResolutionInfo')?.textContent,errors:context.isContextLost()})""")
  results['tiers'][tier]=row;print(tier,row,flush=True);(D/'results.json').write_text(json.dumps(results,indent=2))
  if tier=='high' and os.getenv('KYOTO_SKIP_SHOTS')!='1':
   data=p.evaluate("()=>{render();return renderer.domElement.toDataURL('image/jpeg',.94)}")
   pix=base64.b64decode(data.split(',')[1]);pic=Image.open(BytesIO(pix)).convert('RGB');assert sum(ImageStat.Stat(pic).stddev)/3>3
   (D/'high-native.jpg').write_bytes(pix)
 # Ordinary game tick/RAF, real auto driving on the same starting bridge segment.
 p.evaluate("()=>{qualityMode='standard';high=true;resize();r31Autopilot.setRoute('old');r31Autopilot.setEnabled(true);paused=false;}")
 rows=p.evaluate("""()=>new Promise(resolve=>{let a=[],last=null,start=performance.now(),count=0,orig=render;render=function(...args){let z=orig.apply(this,args);count++;return z;};function frame(t){if(count>0){if(last!==null)a.push({ms:t-last,ratio:renderer.getPixelRatio(),pressure:r79Perf.pressure,canvas:[context.drawingBufferWidth,context.drawingBufferHeight],s:state.s,x:state.x,v:state.v});last=t;}count=0;if(t-start<12000&&a.length<240)requestAnimationFrame(frame);else{render=orig;resolve(a);}}requestAnimationFrame(frame)})""")
 results['raf']=rows;results['meanFps']=1000/(sum(x['ms'] for x in rows)/len(rows));results['medianRafMs']=statistics.median(x['ms'] for x in rows);results['p90RafMs']=sorted(x['ms'] for x in rows)[int((len(rows)-1)*.9)];results['errors']=errors
 (D/'results.json').write_text(json.dumps(results,indent=2));print('RAF',results['meanFps'],results['medianRafMs'],results['p90RafMs'],flush=True)
 assert rows and not errors and not any(x['errors'] for x in results['tiers'].values())
 b.close()
