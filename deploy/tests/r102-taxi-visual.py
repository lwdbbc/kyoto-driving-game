import sys,os,json,pathlib,base64,time
from playwright.sync_api import sync_playwright
from PIL import Image
D=pathlib.Path(sys.argv[1]);D.mkdir(exist_ok=True,parents=True)
url=sys.argv[2]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process','--disable-crash-reporter','--no-zygote'])
 q=b.new_page(viewport={'width':666,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 q.add_init_script("let seed=7654332;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)")
 errors=[];q.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',e,flush=True)))
 q.on('console',lambda m: (errors.append(m.text),print('GL ERROR',m.text,flush=True)) if m.type=='error' and ('THREE.WebGLProgram' in m.text or 'GL_INVALID' in m.text) else None)
 q.goto(url+'#capture',wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 q.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;qualityMode='high';high=true;resize();seasonR21.set('summer',false);applyAtmosphere('day',false);const loc=loopR26.point(450);Object.assign(state,{...loc,go:true,r26Active:true,v:0,clock:29,turn:false,unit:-9999,oncoming:-9999,passPending:true});Object.assign(ai,{x:-2,s:116,d:116,v:0,gone:false});positionCar(player,state.x,state.s,state.a);for(const c of extraTraffic)c.pending=true;syncModels(0);loopR26.updateTraffic(state,.05);window.taxi=loopR26.trafficCars(true).find(c=>c.kind==='taxi');if(!taxi)throw Error('No actual ring taxi');window.troot=taxi.mesh.root;player.root.visible=false;render();renderer.setPixelRatio(1.5);renderer.setSize(666,402,false)}""")
 out={}
 def shot(name,angle,mode='high',load=True):
  q.evaluate("""a=>{player.root.visible=false;troot.visible=true;positionCar(taxi.mesh,taxi.x,taxi.s,taxi.a);driverCam.position.copy(troot.position.clone().add(V(...a.angle)));driverCam.lookAt(troot.position.clone().add(V(0,.8,0)));driverCam.fov=52;driverCam.updateProjectionMatrix();sky.position.copy(driverCam.position);trafficArt.update(a.mode,driverCam);}""", {'angle':angle,'mode':mode})
  data=q.evaluate("""()=>{let s=performance.now();renderer.render(scene,driverCam);context.finish();return {camera:driverCam.position.toArray(),quaternion:driverCam.quaternion.toArray(),fov:driverCam.fov,ratio:renderer.getPixelRatio(),buffer:[context.drawingBufferWidth,context.drawingBufferHeight],calls:renderer.info.render.calls,tris:renderer.info.render.triangles,traffic:{...trafficArt.state},taxi:{x:taxi.x,s:taxi.s,a:taxi.a,children:troot.children.length,plateProfile:trafficArt.state.taxis?.find(t=>t.source==='ring'),activeBrake:trafficArt.state.brakeActive,tailStrips:(()=>{let k=0;function r(o){if(!o.visible)return;if(o.isMesh&&o.geometry.attributes.position.count===15&&(o.material===redLens||o.material===lampOn))k++;for(const c of o.children)r(c)}r(troot);return k})(),meshes:(()=>{let n=0,t=0;function f(o,vis=true){if(!vis||!o.visible)return;if(o.isMesh){n++;t+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}for(const c of o.children)f(c)}f(troot);return {n,t}})()},elapsedMs:performance.now()-s,context:!context.isContextLost(),image:renderer.domElement.toDataURL("image/png").split(",")[1]}}""")
  (D/(name+'.png')).write_bytes(base64.b64decode(data.pop('image')));out[name]=data
  (D/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print(name,data['calls'],data['tris'],data['taxi'],data['traffic']['activeKinds'],flush=True)
 for i in range(90):
  q.evaluate("render()")
  if q.evaluate('trafficArt.state.loaded>=5'):break
  q.wait_for_timeout(200)
 print("loaded",q.evaluate("()=>({...trafficArt.state})"),flush=True)
 assert q.evaluate('trafficArt.state.loaded>=5')
 for mode in ['standard','high']:
  for n,angle in [('front',[-4.5,2.2,-4.2]),('rear',[4.5,2.2,4.2])]:
   shot(mode+'-'+n,angle,mode)
 q.evaluate("()=>{applyAtmosphere('dusk',false);streetAtmosR15.tick(state.time+10,driverCam)}")
 shot('high-dusk',[-4.5,2.2,-4.2])
 q.evaluate("()=>{for(const m of taxi.mesh.brakeLamps)m.material=lampOn}")
 shot('high-dusk-brake',[-4.5,2.2,-4.2])
 q.evaluate("()=>{for(const m of taxi.mesh.brakeLamps)m.material=redLens}")
 shot('fallback-restored',[-4.5,2.2,-4.2],'eco')
 shot('standard-reentry',[-4.5,2.2,-4.2],'standard')
 motion=q.evaluate("""()=>{const from={x:taxi.x,s:taxi.s,m:taxi.m,v:taxi.v,halfL:taxi.mesh.halfL,halfW:taxi.mesh.halfW,spin:taxi.mesh.wheels.map(w=>w.rotation.x)};let rows=[];for(let i=0;i<80;i++){state.time+=.05;loopR26.updateTraffic(state,.05);if(i%20===0){const q=taxi;rows.push({x:q.x,s:q.s,v:q.v,m:q.m,visible:q.mesh.root.visible,signal:q.signalSide,wheel:q.mesh.wheels[0].rotation.x,clear:carContactDepth(state,taxi)});}}return {from,rows,to:{x:taxi.x,s:taxi.s,m:taxi.m,v:taxi.v,halfL:taxi.mesh.halfL,halfW:taxi.mesh.halfW,spin:taxi.mesh.wheels.map(w=>w.rotation.x)}}}""")
 (D/'motion.json').write_text(json.dumps(motion,indent=2));print('motion',motion,flush=True)
 print('errors',errors,flush=True);(D/'errors.json').write_text(json.dumps(errors));assert not errors
 b.close()
