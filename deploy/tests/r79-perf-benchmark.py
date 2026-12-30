"""Actual mobile-sized Chromium WebGL/SwiftShader rendering timings, not Safari FPS.
Deterministic fixture poses and identical camera/state/time/light for all tiers.
GPU completion collected with gl.finish(); approximate throughput, not display FPS.
"""
import os,pathlib,json,time,statistics
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);out.mkdir(exist_ok=True,parents=True)
url=os.environ['KYOTO_TEST_URL']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('crash',lambda:errors.append('page crash'))
 p.goto(url,wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print('BOOT',p.evaluate('()=>({ready:window.kyotoBoot?.ready,mode:qualityMode,r:renderer.getPixelRatio(),webgl:!!context,shadow:renderer.shadowMap?.enabled,buffer:[context.drawingBufferWidth,context.drawingBufferHeight]})'),flush=True)
 p.evaluate("""()=>{window.r79BenchPlace=(loc)=>{reset(false);start();setAssist(false,true);external=true;let q=loc==='river'?{x:-2.05,s:27,a:0}:loopR26.point(loopR26.project(loc==='ninen'?-585:-702,loc==='ninen'?318:270).m);Object.assign(state,q,{v:0,go:true,r27Return:loc!=='river',r26Active:loc!=='river',clock:32,time:2,turn:loc!=='river'});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';keys={};touchDrive.axis=0;syncModels(0);applyAtmosphere('day',false);};window.r79BenchTier=(mode)=>{qualityMode=mode;high=mode!=='eco';resize()};window.r79BenchSample=(n)=>{let rows=[];for(let i=0;i<n;i++){const t=performance.now();render();const cpu=performance.now()-t;context.finish();rows.push({cpu,ms:performance.now()-t,ratio:renderer.getPixelRatio(),pixels:context.drawingBufferWidth*context.drawingBufferHeight,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geo:renderer.info.memory.geometries,texture:renderer.info.memory.textures,shadow:renderer.shadowMap.enabled,shadowRes,ctx:context.isContextLost()});}return rows;};}""")
 rows={}
 if p.evaluate("typeof r79Perf!=='undefined'"):
  # Exercise actual menu buttons and local persistence rather than only
  # setting globals in the benchmark. The deterministic fixture is removed
  # immediately after verifying caster/receiver batching.
  ui=p.evaluate("""()=>({mode:qualityMode,labels:['eco','standard','high'].map(id=>$(id).textContent.trim()),selected:document.querySelector('#standard').getAttribute('aria-pressed')})""")
  assert ui=={'mode':'standard','labels':['流畅','均衡','精美'],'selected':'true'},ui
  p.evaluate('toggleMenu(true)')
  for mode in ('eco','high','standard'):
   p.locator('#'+mode).tap(timeout=30000)
   result=p.evaluate("""()=>({mode:qualityMode,saved:localStorage.getItem(qualityKey),selected:$(qualityMode).getAttribute('aria-pressed'),shadow:renderer.shadowMap.enabled})""")
   assert result=={'mode': mode,'saved': mode,'selected':'true','shadow':mode!='eco'},result
  p.evaluate('toggleMenu(false)')
  fixture=p.evaluate("""
   ()=>{const g=group(scene);g.userData.r79StaticShadow=true;
     box(g,0x336644,0,2,0,3,4,3);
     box(g,0x224455,6,2,0,2,4,2);
     floor(g,0x998877,0,0,0,16,16);
     bake(g);
     const rows=g.children.map(o=>({cast:o.castShadow,receive:o.receiveShadow,vertices:o.geometry.attributes.position.count}));
     scene.remove(g);for(const o of g.children)o.geometry.dispose();
     return rows;}
  """)
  assert len(fixture)==2 and sum(item['cast'] for item in fixture)==1 and all(item['receive'] for item in fixture),fixture
  print('UI AND SHADOW BATCH',ui,fixture,flush=True)
 for loc in os.environ.get('KYOTO_BENCH_LOCS','river,ninen,b').split(','):
  p.evaluate('r79BenchPlace',loc)
  p.evaluate("r79BenchTier('standard')")
  # Actual scene jobs and optional assets are progressively prepared. Warm
  # 12 frames before measuring, not in sample; no artificial feature toggles.
  p.evaluate('r79BenchSample(12)')
  for mode in ('eco','standard','high'):
   p.evaluate('r79BenchTier',mode);p.evaluate('r79BenchSample(3)')
   sample=p.evaluate('r79BenchSample(5)');assert all(not o['ctx'] for o in sample),sample
   ms=statistics.median(o['ms'] for o in sample)
   info={'median_ms':round(ms,2),'median_fps_equivalent':round(1000/ms,2),'min_ms':min(o['ms'] for o in sample),'max_ms':max(o['ms'] for o in sample),'sample':sample,'pose':p.evaluate('()=>({x:state.x,s:state.s,a:state.a,cam:driverCam.position.toArray(),weather:currentAtmos})')}
   rows[loc+'-'+mode]=info; print(loc,mode,ms,sample[-1],flush=True)
   (out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
   if os.environ.get('KYOTO_SKIP_SHOTS')!='1' and loc!='b':
    p.evaluate('render()');p.screenshot(path=str(out/(loc+'-'+mode+'.png')),timeout=120000)
  if p.evaluate("typeof r79Perf!=='undefined'"):
   p.evaluate("r79BenchTier('standard')")
   p.evaluate("""()=>{let n=performance.now();for(let i=0;i<55;i++)r79Perf.observe(55,n+=55);return r79Perf.stats}""")
   sample=p.evaluate('r79BenchSample(5)');ms=statistics.median(o['ms'] for o in sample)
   rows[loc+'-standard-adaptive']={'median_ms':round(ms,2),'median_fps_equivalent':round(1000/ms,2),'sample':sample,'state':p.evaluate('r79Perf.stats')}
   print(loc,'adaptive',ms,sample[-1],flush=True)
   (out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 assert not errors,errors
 b.close()
