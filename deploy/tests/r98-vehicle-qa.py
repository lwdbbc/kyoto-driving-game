import os,json,pathlib,statistics,base64,time
from playwright.sync_api import sync_playwright
from PIL import Image
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process','--disable-crash-reporter','--no-zygote'])
 q=b.new_page(viewport={'width':666,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 q.add_init_script("let seed=7654332;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)")
 chosen=os.getenv('KYOTO_ONLY_SCENES','').split(',') if os.getenv('KYOTO_ONLY_SCENES') else []
 mintraffic=int(os.getenv('KYOTO_MIN_TRAFFIC','5'))
 errors=[];q.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',e,flush=True)))
 q.goto(os.environ['KYOTO_TEST_URL']+'#capture',wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 q.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;qualityMode='high';high=true;resize();seasonR21.set('summer',false);applyAtmosphere('day',false);Object.assign(state,{x:-2,s:106,a:0,v:0,clock:29,turn:false,unit:-9999,oncoming:-9999,passPending:true});Object.assign(ai,{x:-2,s:116,d:116,v:0,gone:false});positionCar(player,state.x,state.s,state.a);positionCar(opposite,2,116,PI);positionCar(lead,ai.x,ai.s,0);for(const c of extraTraffic)c.pending=true;syncModels(0);positionCar(opposite,2,116,PI);render();}""")
 for i in range(45):
  q.evaluate('render()')
  if q.evaluate(f'gionPilot.state.coachwork&&trafficArt.state.loaded>={mintraffic}'):break
  q.wait_for_timeout(200)
 print("loaded",q.evaluate("()=>({coach:gionPilot.state.coachwork,traffic:trafficArt.state})"),flush=True)
 assert q.evaluate(f'gionPilot.state.coachwork&&trafficArt.state.loaded>={mintraffic}')
 q.evaluate("renderer.setPixelRatio(1.5);renderer.setSize(666,402,false)");print('buffer set',flush=True)
 out={}
 def shot(name, code):
  if chosen and name not in chosen:return
  print("start",name,flush=True);q.evaluate(code)
  if os.getenv('KYOTO_BASE_PROOF_DIR'):
   ref=pathlib.Path(os.environ['KYOTO_BASE_PROOF_DIR'])/'results.json';match=None
   for retry in range(120):
    try:match=json.loads(ref.read_text()).get(name)
    except:pass
    if match:break
    time.sleep(1)
   assert match,('missing baseline camera',name)
   q.evaluate("""a=>{driverCam.position.fromArray(a.camera);driverCam.quaternion.fromArray(a.quaternion);driverCam.fov=a.fov;driverCam.updateProjectionMatrix();sky.position.copy(driverCam.position);}""",match)
  print("camera",name,flush=True)
  data=q.evaluate("""()=>{let t=[];for(let i=0;i<1;i++){let s=performance.now();renderer.render(scene,driverCam);context.finish();t.push(performance.now()-s);}return {camera:driverCam.position.toArray(),quaternion:driverCam.quaternion.toArray(),fov:driverCam.fov,ratio:renderer.getPixelRatio(),buffer:[context.drawingBufferWidth,context.drawingBufferHeight],calls:renderer.info.render.calls,tris:renderer.info.render.triangles,traffic:trafficArt.state,coach:gionPilot.state.coachwork,coachStats:gionPilot.state.coach46,paint:(()=>{let row=null;player.shell.traverse(o=>{const m=o.material;if(m?.name==='green_coachwork')row={color:m.color.getHexString(),colorMap:!!m.map,roughnessMap:!!m.roughnessMap,metalnessMap:!!m.metalnessMap,roughness:m.roughness,metalness:m.metalness,coat:m.clearcoat,coatRough:m.clearcoatRoughness,env:m.envMapIntensity,normal:m.normalScale?.toArray()};});return row;})(),samples:t,context:!context.isContextLost(),image:renderer.domElement.toDataURL("image/png").split(",")[1]}}""")
  data['medianMs']=statistics.median(data['samples']);raw=D/(name+'-raw.png');raw.write_bytes(base64.b64decode(data.pop('image')));im=Image.open(raw).convert('RGB');im.resize((666,402),Image.Resampling.LANCZOS).save(D/(name+'.png'));out[name]=data
  print(name,data['medianMs'],data['calls'],data['tris'],data['ratio'],flush=True)
  (D/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 def camera(target,offset,at=.8):
   return f"driverCam.position.copy({target}.position.clone().add(V({','.join(map(str,offset))})));driverCam.lookAt({target}.position.clone().add(V(0,{at},0)));sky.position.copy(driverCam.position);"
 # Default chase camera: actual normal render plus actual frame evidence.
 shot('driver-view',"()=>{}")
 shot('player-rear',"()=>{"+camera('player.root',[3.9,2.4,5.4])+"}")
 shot('player-side',"()=>{"+camera('player.root',[5.4,1.9,-1.7])+"}")
 shot('player-front',"()=>{"+camera('player.root',[-3.9,2.2,-5.4])+"}")
 # Traffic in close real game environment. Avoid arbitrary altered mesh geometry;
 # fixture controls camera pose, not vehicle visual contents.
 shot('traffic-front',"()=>{lead.root.visible=true;opposite.root.visible=true;"+camera('opposite.root',[4,2.2,5.4])+"trafficArt.update('standard',driverCam);}")
 shot('traffic-rear',"()=>{"+camera('lead.root',[4,2.0,5.6])+"trafficArt.update('standard',driverCam);}")
 # Police model, physically placed as controlled chase visual fixture.
 shot('police-day',"()=>{impoundCar.root.visible=true;positionCar(impoundCar,-2,99,PI);if(typeof r98VehicleFinish!=='undefined')r98VehicleFinish.updatePolice();"+camera('impoundCar.root',[4,2.2,5.4])+"}")
 shot('police-night',"()=>{applyAtmosphere('dusk',false);streetAtmosR15.tick(state.time+10,driverCam);impoundCar.root.visible=true;positionCar(impoundCar,-2,99,PI);if(typeof r98VehicleFinish!=='undefined')r98VehicleFinish.updatePolice();"+camera('impoundCar.root',[4,2.2,5.4])+"}")
 print('errors',errors,flush=True);assert not errors
 b.close()
