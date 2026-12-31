"""R90 paired image/render timing verification, deliberately not a driving test.

Uses real headless WebKit WPE or Chromium on Linux, a short mobile landscape
content area (736×286 CSS px), DPR 3 and the actual page visualViewport.
Actual rAF intervals and synchronous WebGL render cost are measured across
multiple frames; the ordinary adaptive controller observes real intervals.
This does NOT measure iPhone GPU, Safari bars/safe areas, touch latency or
natural route driving. Same camera/state scene is intentionally staged in
each build for a repeatable visual comparison, not enforcement evidence.
"""
import os,sys,json,statistics,base64
from pathlib import Path
from io import BytesIO
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright

D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
locations=os.environ.get('KYOTO_LOCATIONS','river,bridge,A,mall,gion,coin,garden,street,hachiman,B,peak,ninen,sannen').split(',')
N=int(os.environ.get('KYOTO_SAMPLE_FRAMES','18'))
bench=set(os.environ.get('KYOTO_BENCH_LOCATIONS',','.join(locations)).split(','))
canvas_only=os.environ.get('KYOTO_CANVAS_ONLY')=='1'
browser_name=os.environ.get('KYOTO_ENGINE','webkit')
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
viewport={'width':736,'height':286}
setup="""id=>{
 modeChoice='standard';reset(false);start();setAssist(false,true);external=true;
 const b=spotBy(id);
 const z=id==='bridge'?{x:-2,s:97,a:0}:id==='A'?{x:-2,s:214,a:0}:
  id==='B'?{x:-680,s:lineS(680),a:bearing(680)}:
  id==='river'?{x:-2,s:12,a:0}:id==='peak'?{x:-925,s:272,a:PI/2}:
  b.r26?loopR26.point(loopR26.project(b.x-12,loopR26.siteS(id)).m):
  {x:-b.d+10,s:lineS(b.d-10),a:bearing(b.d-10)};
 Object.assign(state,z,{v:0,clock:28,time:5,go:true,turn:id!=='river',unit:-9999,oncoming:-9999,passPending:true});
 Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});
 positionCar(player,state.x,state.s,state.a);syncModels(0);
 applyAtmosphere('day',false);
 // Same fresh quality budget at each location. No invented frame intervals.
 qualityMode='high';r79Perf.refresh();qualityMode='standard';high=true;resize();
}"""
viewport_stats="""()=>({ww:innerWidth,wh:innerHeight,vw:visualViewport.width,vh:visualViewport.height,vscale:visualViewport.scale,dpr:devicePixelRatio,
 logical:kyotoLogicalSize(),rect:[...['width','height'].map(k=>renderer.domElement.getBoundingClientRect()[k])],
 gpu:context&&context.getParameter(context.RENDERER),contextLost:context?.isContextLost(),ratio:renderer.getPixelRatio(),canvas:[context.drawingBufferWidth,context.drawingBufferHeight]})"""
measure="""n=>new Promise(resolve=>{
 const rows=[];let previous=null,i=0;
 function frame(t){
   if(previous!==null){r79Perf.observe(t-previous,t);}
   const start=performance.now();render();context.finish();const renderMs=performance.now()-start;
   if(previous!==null) rows.push({rafMs:t-previous,renderMs,ratio:renderer.getPixelRatio(),pressure:r79Perf.pressure});
   previous=t;i++;
   if(i<=n) requestAnimationFrame(frame);
   else resolve(rows);
 }requestAnimationFrame(frame);
})"""
result={'engine':browser_name,'viewportRequested':viewport,'sampleFrames':N,'benchLocations':sorted(bench),'runs':{}}
with sync_playwright() as pw:
 for tag,url in [('R87',os.environ['KYOTO_BASELINE_URL']),('R90-visual',os.environ['KYOTO_TEST_URL'])]:
  if browser_name=='webkit':
   b=pw.webkit.launch(headless=True)
  else:
   b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  p=b.new_page(viewport=viewport,device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
  p.add_init_script("let rnd90=123456;Math.random=()=>((rnd90=(Math.imul(1664525,rnd90)+1013904223)>>>0)/4294967296)")
  errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',str(e),flush=True)));p.on('crash',lambda:errors.append('page crash'))
  p.goto(url,wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  p.evaluate("cinematicArt.update('standard')")
  p.wait_for_function('cinematicArt.stats.surfaceReady',timeout=60000)
  ob={'browserVersion':b.version,'viewport':p.evaluate(viewport_stats),'scenes':{}}
  result['runs'][tag]=ob
  print('viewport',tag,ob['viewport'],flush=True)
  assert abs(ob['viewport']['vh']-viewport['height'])<=1 and abs(ob['viewport']['vw']-viewport['width'])<=1,ob
  for id in locations:
   p.evaluate(setup,id)
   print('stage',tag,id,flush=True)
   p.evaluate("""()=>{for(let i=0;i<36;i++){
      r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);
    }render();context.finish();}""")
   snap=p.evaluate("""()=>({camera:driverCam.position.toArray(),aim:driverCam.quaternion.toArray(),ratio:renderer.getPixelRatio(),canvas:[context.drawingBufferWidth,context.drawingBufferHeight],calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})""")
   # Actual page screenshot at visible viewport including HUD, NOT only canvas.
   # WebGL preserveDrawingBuffer=false: read immediately after render in
   # the same JS task. For full-page QA, temporarily present those exact
   # pixels in place of the canvas while the browser captures the HUD.
   data=p.evaluate("()=>{render();return renderer.domElement.toDataURL('image/jpeg',.94)}")
   pixels=base64.b64decode(data.split(',',1)[1]);pic=Image.open(BytesIO(pixels)).convert('RGB')
   centre=pic.crop((int(pic.width*.28),int(pic.height*.22),int(pic.width*.70),int(pic.height*.68)))
   brightness=sum(ImageStat.Stat(centre).mean)/3;variance=sum(ImageStat.Stat(centre).stddev)/3
   assert brightness>8 and variance>3,(tag,id,'black canvas',brightness,variance)
   (D/(id+'-'+tag+'-canvas.jpg')).write_bytes(pixels)
   snap.update({'canvasCenterBrightness':brightness,'canvasCenterStdDev':variance})
   if not canvas_only:
    p.evaluate("""async data=>{const q=new Image();q.id='r90FrozenCapture';
     q.style.cssText='position:fixed;inset:0;display:block;width:100%;height:100%;pointer-events:none;object-fit:fill';
     q.src=data;await q.decode();renderer.domElement.after(q); }""",data)
    p.screenshot(path=str(D/(id+'-'+tag+'-viewport.jpg')),type='jpeg',quality=85,scale='css',timeout=120000)
    p.evaluate("document.getElementById('r90FrozenCapture').remove()")
   raw=p.evaluate(measure,N) if id in bench else []
   if id in bench and not raw: raise RuntimeError('no real frame data')
   def med(k):return statistics.median(x[k] for x in raw)
   def percentile(k,q):
    z=sorted(x[k] for x in raw);return z[min(len(z)-1,int((len(z)-1)*q))]
   end=p.evaluate(viewport_stats)
   snap.update({'startViewport':ob['viewport'],'endViewport':end,'samples':raw,'renderEndRatio':end['ratio']})
   if raw:snap.update({'medianRenderMs':med('renderMs'),'medianRafMs':med('rafMs'),'p90RafMs':percentile('rafMs',.9),'meanDeliveredFps':1000/(sum(x['rafMs'] for x in raw)/len(raw))})
   ob['scenes'][id]=snap
   if raw:print(tag,id,'RAF median',round(snap['medianRafMs'],1),'render median',round(snap['medianRenderMs'],1),'fps',round(snap['meanDeliveredFps'],1),'ratio',snap['ratio'],'->',snap['renderEndRatio'],flush=True)
   else:print(tag,id,'capture only','ratio',snap['ratio'],flush=True)
   assert not end['contextLost'] and not errors,errors
   (D/'benchmark.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
  b.close()
for id in locations:
 a,z=result['runs']['R87']['scenes'][id],result['runs']['R90-visual']['scenes'][id]
 assert max(abs(x-y) for x,y in zip(a['camera']+a['aim'],z['camera']+z['aim']))<.002,(id,a['camera'],z['camera'])
print('MATCHED CAMERA',len(locations),flush=True)
