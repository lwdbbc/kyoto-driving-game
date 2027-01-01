import argparse, os, json, pathlib, base64, time
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
ap=argparse.ArgumentParser();ap.add_argument('--url',required=True);ap.add_argument('--out',required=True);ap.add_argument('--smoke',action='store_true');a=ap.parse_args();D=pathlib.Path(a.out);D.mkdir(parents=True,exist_ok=True)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--renderer-process-limit=2'])
 p=b.new_page(viewport={'width':402,'height':666},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
 p.add_init_script("let rnd101=123456;Math.random=()=>((rnd101=(Math.imul(1664525,rnd101)+1013904223)>>>0)/4294967296);localStorage.setItem('kyoto.graphics.quality','high')")
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)));p.on('crash',lambda:errors.append('target crash'))
 p.on('console',lambda m:errors.append(m.text[:400]) if m.type=='error' and any(k in m.text for k in ('Shader Error','GL_INVALID','INVALID_OPERATION')) else None)
 p.goto(a.url+('' if a.smoke else '#capture'),wait_until='domcontentloaded',timeout=180000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=180000)
 # Same actual portrait→forced landscape handler, not logical-size injection.
 p.locator('#forceLandscape').evaluate('e=>e.click()');p.wait_for_function('window.kyotoForceLandscape()&&kyotoLogicalSize().w>kyotoLogicalSize().h',timeout=30000)
 if a.smoke:
  p.keyboard.press('w');p.wait_for_function('state.go',timeout=15000);p.evaluate('paused=true')
  result=p.evaluate("""()=>({go:state.go,valid:!context.isContextLost(),view:[visualViewport.width,visualViewport.height],logical:kyotoLogicalSize(),canvas:[context.drawingBufferWidth,context.drawingBufferHeight],ratio:renderer.getPixelRatio(),quality:qualityMode,street:r101StreetLifeEvidence(),body:document.documentElement.classList.contains('force-landscape')})""");(D/'smoke.json').write_text(json.dumps({'result':result,'errors':errors},indent=2));print('SMOKE',result['view'],result['logical'],result['canvas'],result['ratio'],errors,flush=True);assert result['go'] and result['valid'] and result['ratio']>=1.5 and not errors;b.close();exit()
 p.evaluate("()=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;qualityMode='high';high=true;resize();applyAtmosphere('day',false);paused=true;}")
 p.evaluate("cinematicArt.update('high')")
 # Route/player and all scene data identical across staged versions; no physics change claimed.
 get="""()=>{const c=gionCrowd.stats,r=routeLife.stats,g=gionShopLife.state,m=r28Commerce.stats,stream=loopR26.streamSnapshot(state),active=routeLife.activeRigs(),patches=stream.patches.filter(z=>z.shellVisible||z.fullVisible);const actual=r97GraphicsEvidence(true);return {x:state.x,s:state.s,t:state.time,camera:driverCam.position.toArray(),aim:driverCam.quaternion.toArray(),view:[visualViewport.width,visualViewport.height],logical:kyotoLogicalSize(),ratio:actual.ratio,buffer:actual.buffer,pressure:r79Perf.pressure,budget:r97SceneBudget(),aniso:actual.asphalt?.actual,roadMap:actual.asphalt?.name,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,contextLost:context.isContextLost(),gion:{roster:gionCrowd.people.length,visible:c.visible,walkers:c.walkers,moving:c.moving,ready:c.ready,near:c.nearRigs,lite:c.farRigs,rigMissing:c.rigMissing,atlasReady:gionCrowd.compactReady?.()??null,loaded:['man-rig','woman-rig','business-rig'].map(k=>({k,near:!!gionCrowd.sharedRig(k),lite:!!gionCrowd.sharedLite(k)})),face:c.r101Fallback??null},route:{roster:routeLife.anchors.length,visible:r.visible,walkers:r.walkers,moving:r.moving,near:r.nearRigs,lite:r.farRigs,activeShops:r.activeShops,roles:r.behaviors,integrated:active.filter(o=>o.rig.integratedFace).length,ids:active.map(o=>o.a.appearance.lookID),loopIds:routeLife.anchors.filter(a=>a.region==='r28Pottery'||a.region==='r28Tea').map(a=>a.appearance.lookID)},shop:{active:g.activeShops,lit:g.litShops,windows:g.interiorWindows,solid:g.solidDisplays,ready:g.ready,atlas:g.r12AtlasReady,open:g.r101OpenSigns??0},commercial:{ninen:m.ninen,sannen:m.sannen,visitors:[m.ninenVisitors,m.sannenVisitors],registered:r28Commerce.registeredVisitors,window:m.r36WindowInteriors,door:m.r36DoorInteriors,proxy:m.r101ProxyShops??0,proxyOpenings:m.r101ProxyOpenings??0,open:m.r101OpenSigns??0,patches},queue:{...startupR20.stats},extra:typeof r101StreetLifeEvidence==='function'?r101StreetLifeEvidence():null}}"""
 setup="""([x,s,a])=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;paused=true;qualityMode='high';high=true;Object.assign(state,{x,s,a,v:0,go:true,time:60,clock:28,turn:x<-50,r26Active:x<-50,unit:-9999,oncoming:-9999,passPending:true});Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});positionCar(player,x,s,a);syncModels(0);applyAtmosphere('day',false);resize();render()}"""
 pressure="""n=>{qualityMode='standard';r79Perf.refresh();qualityMode='high';r79Perf.refresh();r79Perf.apply();let t=performance.now();for(let i=0;i<150&&r79Perf.pressure<n;i++){t+=120;r79Perf.observe(120,t)};return r79Perf.pressure}"""
 warm="""n=>{for(let i=0;i<n;i++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);gionPilot.update(true,driverCam);routeLife.update('high',driverCam,state);}render()}"""
 allrows={};
 def record(name,shot=False):
  q=p.evaluate(get);allrows[name]=q;(D/'results.json').write_text(json.dumps(allrows,indent=2));print(name,'pressure',q['pressure'],'budget',q['budget'],'ratio',q['ratio'],'gion',q['gion']['visible'],'route',q['route']['visible'],'anchors',q['commercial']['registered'],'proxy',q['commercial']['proxyOpenings'],'shops',q['shop']['active'],'queue',q['queue']['queued'],flush=True)
  if shot:
   # Same real WebGL frame readback; no HUD/zoom. Physical phone acceptance remains separate.
   uri=p.evaluate("()=>{render();context.finish();return renderer.domElement.toDataURL('image/png')}");im=Image.open(BytesIO(base64.b64decode(uri.split(',',1)[1]))).convert('RGB').resize((666,402),Image.Resampling.LANCZOS);im.save(D/(name+'.png'))
  assert not q['contextLost'] and not errors,errors
  return q
 # A sample: warm the same shared body/face plus storefront resources, snapshot early and stable.
 p.evaluate(setup,[-2.55,207.94,.0129]);p.evaluate(pressure,2);p.evaluate(warm,8);record('A-early')
 try:p.wait_for_function("['man-rig','woman-rig','business-rig'].every(k=>gionCrowd.sharedRig(k)&&gionCrowd.sharedLite(k))&&gionShopLife.state.ready&&gionShopLife.state.r12AtlasReady",timeout=150000,polling=200)
 except Exception as e:print('WARM_TIMEOUT',str(e)[:180],flush=True)
 p.evaluate(warm,16)
 for pr in (0,2,3):
  p.evaluate(pressure,pr);p.evaluate(warm,8);record('A-p'+str(pr),pr==2)
 # B-side Sannen/return commercial raw sample. Observe initial proxy before detailed jobs, then warm.
 p.evaluate(setup,[-127.53,287.42,1.4835]);p.evaluate(pressure,2);p.evaluate(warm,4);record('commercial-early',True)
 p.evaluate(warm,70)
 early_ids=set(allrows['commercial-early']['route']['loopIds'])
 for pr in (0,2,3):
  p.evaluate(pressure,pr);p.evaluate(warm,8);q=record('commercial-p'+str(pr),pr==2)
  assert len(q['route']['loopIds'])==len(set(q['route']['loopIds']));assert early_ids.issubset(set(q['route']['loopIds']))
 (D/'errors.json').write_text(json.dumps(errors));b.close();print('PASS',flush=True)
