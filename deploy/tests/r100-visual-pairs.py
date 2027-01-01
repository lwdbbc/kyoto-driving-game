import os, json, pathlib, base64, statistics, time
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
from io import BytesIO
W=int(os.getenv('KYOTO_W','666'));H=int(os.getenv('KYOTO_H','402'))
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
locations=os.getenv('KYOTO_LOCATIONS','sample1-start,sample2-start,field,village,night').split(',')
DPR=int(os.getenv('KYOTO_DPR','3'));tier=os.getenv('KYOTO_TIER','standard')
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
setup="""([id,tier])=>{
 modeChoice='standard';reset(false);start();setAssist(false,true);external=true;
 let requested={'sample1-start':{x:-2.55,s:207.94,a:.0129},'sample1-end':{x:-6.68,s:228.34,a:1.2291},'sample2-start':{x:-127.53,s:287.42,a:1.4835},'sample2-end':{x:-225.05,s:284.89,a:1.5773}}; let z=requested[id]||(['gion','night','shadow'].includes(id)?{x:-2,s:185,a:0}:id==='bridge'?{x:-2,s:97,a:0}:id==='field'?loopR26.point(loopR26.project(-390,310).m):
 id==='mountain'?{x:-740,s:lineS(740),a:bearing(740)}:id==='village'?{x:-781,s:lineS(781),a:bearing(781)}:id==='B'?{x:-685,s:lineS(685),a:bearing(685)}:id==='peak'?{x:-925,s:272,a:PI/2}:{x:-366,s:lineS(366),a:bearing(366)});
 Object.assign(state,z,{v:0,clock:28,time:5,go:true,turn:id!=='bridge'&&!id.startsWith('sample1'),unit:-9999,oncoming:-9999,passPending:true});
 Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});
 positionCar(player,state.x,state.s,state.a);syncModels(0);applyAtmosphere(id==='night'?'dusk':id==='shadow'?'sunset':'day',false);
 qualityMode=tier==='high'?'standard':'high';r79Perf.refresh();qualityMode=tier;high=tier!=='eco';resize();
}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':W,'height':H},device_scale_factor=DPR,is_mobile=True,has_touch=True,user_agent=UA)
 p.add_init_script("let rnd95=123456;Math.random=()=>((rnd95=(Math.imul(1664525,rnd95)+1013904223)>>>0)/4294967296)")
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)));p.on('crash',lambda:errors.append('crash'))
 p.on('console',lambda m:(errors.append(m.text[:700]),print('WEBGLERROR',m.text[:700],flush=True)) if m.type=='error' and any(k in m.text for k in ('Shader Error','GL_INVALID','INVALID_OPERATION')) else None)
 p.goto(os.environ['KYOTO_TEST_URL']+'#capture',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("cinematicArt.update('standard')");p.wait_for_function('cinematicArt.stats.surfaceReady&&cinematicArt.stats.skyReady&&cinematicArt.stats.foliageReady&&(typeof r97GraphicsEvidence==="undefined"||cinematicArt.stats.roadReady)',timeout=120000)
 out={}
 for id in locations:
  p.evaluate(setup,[id,tier]);print('place',id,flush=True)
  # Warm the actual scene jobs. Before capture, allow wall-clock fades to complete.
  p.evaluate("""()=>{for(let i=0;i<36;i++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);if(typeof r95Scenery!=='undefined')r95Scenery.update(state);}render();}""")
  # Optional matched warm-village case: expose the actual distant house
  # atlas, not merely empty unloaded placeholders in a pressure fixture.
  # This is a controlled visual setup, not continuous route proof.
  if id=='village' and os.getenv('KYOTO_WARM_VILLAGES')=='1':
   p.evaluate("()=>{for(let i=0;i<36;i++){r43Budget.begin(state);r95Scenery.update(state);}}")
   p.wait_for_timeout(500)
  p.wait_for_timeout(500)
  p.evaluate("""()=>{let t=performance.now();for(let i=0;i<65&&r79Perf.pressure<2;i++){t+=120;r79Perf.observe(120,t)};for(let i=0;i<3;i++)render();context.finish()}""")
  snap=p.evaluate("""()=>({camera:driverCam.position.toArray(),aim:driverCam.quaternion.toArray(),pose:[state.x,state.s,state.a],ratio:renderer.getPixelRatio(),canvas:[context.drawingBufferWidth,context.drawingBufferHeight],viewport:[visualViewport.width,visualViewport.height],calls:renderer.info.render.calls,tris:renderer.info.render.triangles,stats:typeof r95Scenery==='undefined'?null:r95Scenery.stats,contextAA:context.getContextAttributes().antialias,shadow:renderer.shadowMap.enabled?[sun.shadow.mapSize.x,sun.shadow.camera.right]:null,actualResolution:document.getElementById('r96ResolutionInfo')?.textContent,aniso:{road:laneMat.map?.anisotropy,wall:skylineMats[0].map?.anisotropy,field:greenGround.map?.anisotropy},textures:{field:[greenGround.map?.image.width,greenGround.map?.image.height],wall:[skylineMats[0].map?.image.width,skylineMats[0].map?.image.height]},ao:(()=>{let n=0;scene.traverse(o=>{if(o.isMesh&&o.material?.aoMap)n++});return n})()})""")
  raw=p.evaluate("""()=>{let q=[];for(let i=0;i<Number(2);i++){let t=performance.now();render();context.finish();q.push({ms:performance.now()-t,ratio:renderer.getPixelRatio(),tris:renderer.info.render.triangles,calls:renderer.info.render.calls,lost:context.isContextLost()});}return q;}""")
  snap.update(capture='native game framebuffer sampled to CSS-size, no HUD; Chromium software',samples=raw,medianMs=statistics.median(x['ms'] for x in raw),night=p.evaluate("()=>({pools:nightR19.active,draws:nightR19.draws??nightR19.active,staticGlows:typeof r98GlowStats==='undefined'?null:r98GlowStats})"),graphics=p.evaluate("()=>typeof r97GraphicsEvidence==='function'?r97GraphicsEvidence(true):null"))
  snap['r100Visual']=p.evaluate("typeof r100VisualBudgetEvidence==='function'?r100VisualBudgetEvidence():null");snap['gionPaving']=p.evaluate("({ground:gionPilot.state.ground,loaded:gionPilot.state.groundLoaded??null,attempts:gionPilot.state.groundAttempts??null,road:gionPilot.state.roadMaterialLoaded??null})");out[id]=snap;(D/'results.json').write_text(json.dumps(out,indent=2))
  print('benchmark',id,snap['medianMs'],snap['ratio'],snap['calls'],snap['tris'],flush=True)
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   # Native game framebuffer, immediately copied in the same JS task.
   # No large rendered image presented as a phone screen: save CSS-size.
   uri=p.evaluate("()=>{render();context.finish();return renderer.domElement.toDataURL('image/png')}")
   im=Image.open(BytesIO(base64.b64decode(uri.split(',',1)[1]))).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
   im.save(D/(id+'.png'))
   assert im.size==(W,H) and sum(ImageStat.Stat(im).stddev)/3>3,(id,im.size)
  if os.getenv('KYOTO_RAF')=='1':
   raf=p.evaluate("""()=>new Promise(resolve=>{let rows=[],last=null;function go(t){if(last!==null){r79Perf.observe(t-last,t);rows.push({ms:t-last,ratio:renderer.getPixelRatio()});}last=t;render();context.finish();if(rows.length<16)requestAnimationFrame(go);else resolve(rows)}requestAnimationFrame(go)})""");snap['raf']=raf;snap['meanRafFps']=1000/(sum(x['ms'] for x in raf)/len(raf));(D/'results.json').write_text(json.dumps(out,indent=2))
  assert not any(o['lost'] for o in raw) and not errors,errors
 (D/'errors.json').write_text(json.dumps(errors));print('PASS',flush=True)
 if os.getenv('KYOTO_FLOOR')=='1':
  floor=p.evaluate("()=>{let t=performance.now()+10000;for(let i=0;i<65;i++){t+=120;r79Perf.observe(120,t)}return {ratio:renderer.getPixelRatio(),pressure:r79Perf.pressure,budget:r97SceneBudget(),shadow:sun.shadow.mapSize.toArray(),canvas:[context.drawingBufferWidth,context.drawingBufferHeight]}}");(D/'high-floor.json').write_text(json.dumps(floor));print('HIGHFLOOR',floor,flush=True)
 b.close()
