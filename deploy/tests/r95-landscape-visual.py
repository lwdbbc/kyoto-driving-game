import os, json, pathlib, base64, statistics, time
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
from io import BytesIO
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
locations=os.getenv('KYOTO_LOCATIONS','bridge,field,mountain,village').split(',')
setup="""id=>{
 modeChoice='standard';reset(false);start();setAssist(false,true);external=true;
 let z=id==='bridge'?{x:-2,s:97,a:0}:id==='field'?loopR26.point(loopR26.project(-390,310).m):
 id==='mountain'?{x:-740,s:lineS(740),a:bearing(740)}:id==='village'?{x:-781,s:lineS(781),a:bearing(781)}:id==='peak'?{x:-925,s:272,a:PI/2}:{x:-366,s:lineS(366),a:bearing(366)};
 Object.assign(state,z,{v:0,clock:28,time:5,go:true,turn:id!=='bridge',unit:-9999,oncoming:-9999,passPending:true});
 Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});
 positionCar(player,state.x,state.s,state.a);syncModels(0);applyAtmosphere('day',false);
 qualityMode='high';r79Perf.refresh();qualityMode='standard';high=true;resize();
}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True)
 p.add_init_script("let rnd95=123456;Math.random=()=>((rnd95=(Math.imul(1664525,rnd95)+1013904223)>>>0)/4294967296)")
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)));p.on('crash',lambda:errors.append('crash'))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("cinematicArt.update('standard')");p.wait_for_function('cinematicArt.stats.surfaceReady&&cinematicArt.stats.skyReady&&cinematicArt.stats.foliageReady',timeout=60000)
 out={}
 for id in locations:
  p.evaluate(setup,id);print('place',id,flush=True)
  # Warm the actual scene jobs. Before capture, allow wall-clock fades to complete.
  p.evaluate("""()=>{for(let i=0;i<36;i++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);if(typeof r95Scenery!=='undefined')r95Scenery.update(state);}render();}""")
  p.wait_for_timeout(1000)
  p.evaluate("""()=>{for(let i=0;i<8;i++)render();context.finish()}""")
  snap=p.evaluate("""()=>({camera:driverCam.position.toArray(),aim:driverCam.quaternion.toArray(),pose:[state.x,state.s,state.a],ratio:renderer.getPixelRatio(),canvas:[context.drawingBufferWidth,context.drawingBufferHeight],viewport:[visualViewport.width,visualViewport.height],calls:renderer.info.render.calls,tris:renderer.info.render.triangles,stats:typeof r95Scenery==='undefined'?null:r95Scenery.stats})""")
  raw=p.evaluate("""()=>{let q=[];for(let i=0;i<12;i++){let t=performance.now();render();context.finish();q.push({ms:performance.now()-t,ratio:renderer.getPixelRatio(),tris:renderer.info.render.triangles,calls:renderer.info.render.calls,lost:context.isContextLost()});}return q;}""")
  snap.update(samples=raw,medianMs=statistics.median(x['ms'] for x in raw))
  out[id]=snap;(D/'results.json').write_text(json.dumps(out,indent=2))
  print('benchmark',id,snap['medianMs'],snap['ratio'],snap['calls'],snap['tris'],flush=True)
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   data=p.evaluate("()=>{render();return renderer.domElement.toDataURL('image/jpeg',.95)}")
   pixels=base64.b64decode(data.split(',',1)[1]);im=Image.open(BytesIO(pixels)).convert('RGB')
   assert sum(ImageStat.Stat(im).stddev)/3>3
   (D/(id+'.jpg')).write_bytes(pixels)
  assert not any(o['lost'] for o in raw) and not errors,errors
 (D/'errors.json').write_text(json.dumps(errors));print('PASS',flush=True)
 b.close()
