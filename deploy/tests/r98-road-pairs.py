"""Matched mobile CSS viewport road QA: staged initial location, real pedal
physics from rest to 80 km/h, no jumps during acceleration. Isolate traffic
only for the rendering comparison; this is not an enforcement or iPhone test.
No enlarged raw screenshots: output exactly 736x286 CSS pixels."""
import os,json,pathlib,base64,statistics
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
from io import BytesIO
W=int(os.getenv('KYOTO_W','666'));H=int(os.getenv('KYOTO_H','402'))
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':W,'height':H},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent=UA)
 p.add_init_script("let rand97=123456;Math.random=()=>((rand97=(Math.imul(1664525,rand97)+1013904223)>>>0)/4294967296)")
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('crash',lambda:errors.append('crash'))
 p.on('console',lambda m:(errors.append(m.text[:700]),print('WEBGLERROR',m.text[:700],flush=True)) if m.type=='error' and any(k in m.text for k in ('Shader Error','GL_INVALID','INVALID_OPERATION')) else None)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;qualityMode='high';high=true;resize();applyAtmosphere('day',false);cinematicArt.update('high');}""")
 p.wait_for_function("cinematicArt.stats.surfaceReady&&cinematicArt.stats.skyReady&&cinematicArt.stats.foliageReady&&(typeof r97GraphicsEvidence==='undefined'||cinematicArt.stats.roadReady)",timeout=90000)
 results={}
 for location in ('bridge','country'):
  print('BEGIN',location,flush=True)
  p.evaluate("""id=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;trip.mode='demo';qualityMode='high';high=true;resize();
  const pose=id==='bridge'?{x:-2.0,s:32,a:0}:loopR26.point(loopR26.project(-420,316).m);
  Object.assign(state,pose,{v:0,gear:1,hand:false,engine:true,go:true,clock:28,turn:id!=='bridge',r26Active:id!=='bridge',unit:-9999,oncoming:-9999,passPending:true});
  Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});offense=()=>{};driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};hillMeetR24.current=()=>null;
  loopR26.updateTraffic=()=>{};loopR26.trafficCars=()=>[];updateExtraTraffic=()=>{};for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
  syncModels(0);render();}""",location)
  r=p.evaluate("""id=>{let out=[],hit=0,maxV=0;
   for(let i=0;i<2500&&Math.abs(state.v)*3.6<80;i++){
    const q=id==='country'?loopR26.project(state.x,state.s,true):null;
    let steer=0;if(q){const z=loopR26.point(q.m+8),want=Math.atan2(state.x-z.x,z.s-state.s);steer=sat(angleDiff(want,state.a)*4,-.9,.9)}
    touchDrive.axis=steer;touchDrive.gas=true;touchDrive.brake=false;keys={KeyW:true};step(.01);maxV=Math.max(maxV,Math.abs(state.v)*3.6);
    hit+=+!!state.contact;if(i%80===0)out.push({t:state.time,x:state.x,s:state.s,kmh:Math.abs(state.v)*3.6,road:roadFits(state)});
    if(state.contact)break;
   }
   touchDrive.gas=false;keys={};return {trace:out,kmh:Math.abs(state.v)*3.6,hit,fit:roadFits(state),pose:[state.x,state.s,state.a],maxV};}""",location)
  print('speed',r['kmh'],r['pose'],r['fit'],r['hit'],flush=True)
  # Allow only scenery loading and real drawing at frozen, reached pose;
  # no speed/position injection. Identical view and speed for each build.
  p.evaluate("""()=>{for(let i=0;i<32;i++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);}render();}""")
  p.wait_for_timeout(950)
  # Reproduce the reported R96 final drawing-buffer ratio only in the
  # comparison fixture; mark it explicitly. R97 uses the actual controller,
  # not a direct ratio override, to exercise its 1.50 floor.
  replay=os.getenv('KYOTO_REPLAY_RATIO')
  if replay:p.evaluate("r=>renderer.setPixelRatio(r)",float(replay))
  if os.getenv('KYOTO_LOAD_PRESSURE')=='1':
   p.evaluate("()=>{let t=performance.now();for(let i=0;i<65;i++){t+=120;r79Perf.observe(120,t)}}")
  p.evaluate("()=>{render();context.finish()}")
  q=p.evaluate("""()=>{const e=context.getExtension('EXT_texture_filter_anisotropic')||context.getExtension('WEBKIT_EXT_texture_filter_anisotropic'),maxA=e?context.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT):1;
   function tex(t){if(!t)return null;const native=renderer.properties?.get(t)?.__webglTexture;let actual=null;if(native&&e&&context.isTexture(native)){const prev=context.getParameter(context.TEXTURE_BINDING_2D);try{context.bindTexture(context.TEXTURE_2D,native);actual=context.getTexParameter(context.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT);}finally{context.bindTexture(context.TEXTURE_2D,prev)}}return {width:t.image?.width,height:t.image?.height,set:t.anisotropy,actual,maxA,min:t.minFilter,repeat:t.repeat.toArray(),name:t.name}}
   const maps=roadSurfaceMats.filter(m=>m.map&&renderer.properties?.get(m.map)?.__webglTexture).map(m=>tex(m.map));
   return {camera:driverCam.position.toArray(),aim:driverCam.quaternion.toArray(),buffer:[context.drawingBufferWidth,context.drawingBufferHeight],css:[visualViewport.width,visualViewport.height],DPR:devicePixelRatio,ratio:renderer.getPixelRatio(),speed:Math.abs(state.v)*3.6,quality:qualityMode,roadMaps:maps,marking:{map:!!stripe.map,poly:stripe.polygonOffset},diagnostics:typeof r97GraphicsEvidence==='function'?r97GraphicsEvidence(true):null,errors:context.isContextLost()};}""")
  r.update(q,reportedRatioFixture=float(replay) if replay else None,controllerPressureFixture=os.getenv('KYOTO_LOAD_PRESSURE')=='1');results[location]=r;(D/'results.json').write_text(json.dumps(results,indent=2))
  # Screenshot CSS output WITH live HUD, never upscale to a bigger file.
  # Same-frame native canvas; speed is measured via physical step() and
  # preserved in results.json (image itself does not contain DOM HUD).
  uri=p.evaluate("()=>{render();context.finish();return renderer.domElement.toDataURL('image/png')}")
  im=Image.open(BytesIO(base64.b64decode(uri.split(',',1)[1]))).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
  im.save(D/(location+'-80.png'))
  assert im.size==(W,H) and sum(ImageStat.Stat(im).stddev)/3>3,(im.size,location)
  assert r['kmh']>=79 and r['fit'] and not r['hit'] and not r['errors'] and not errors,(r,errors)
  print('PASS',location,'ratio',q['ratio'],'buffer',q['buffer'],'maps',q['roadMaps'][:2],flush=True)
 (D/'errors.json').write_text(json.dumps(errors))
 b.close()
