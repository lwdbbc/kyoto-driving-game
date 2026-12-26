"""R37 vehicle body visual regression at four fixed natural demo times.
Set KYOTO_TEST_URL to the actual game entry; set KYOTO_BASELINE=1 for exact R36.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import time,sys,json,base64,os
mode='base' if os.getenv('KYOTO_BASELINE')=='1' else 'new'
root=Path(os.getenv('KYOTO_PROOF_DIR','r37-player-visual-proof'));root.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-sandbox','--window-size=852,393'])
 page=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1')
 errors=[];shaders=[]
 page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 page.on('console',lambda m:(shaders.append(m.text),print('SHADER',m.text[:400],flush=True)) if 'THREE.WebGLProgram' in m.text else None)
 page.add_init_script("localStorage.setItem('kyoto.graphics.quality','high')")
 page.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8801/index.html#capture'),wait_until='load',timeout=120000);page.wait_for_function("document.getElementById('loading').hidden",timeout=120000)
 print('ENTRY',page.evaluate('({context:!!context,qualityMode,boot:window.kyotoBoot?.ready,queue:startupR20.stats})'),flush=True)
 page.evaluate("applyAtmosphere('day',false);$('demo').click();stopAllAudioNow();render()")
 for _ in range(40):
  ok=page.evaluate('render();gionPilot.state.coachwork===true')
  if ok:break
  time.sleep(.3)
 print('COACH',page.evaluate('({coach:gionPilot.state.coachwork,qualityMode,loaded:startupR20.stats})'),flush=True)
 page.evaluate("""()=>{window.poseAudit={samples:0,maxTravel:0,maxPitch:0,minPitch:0,maxRoll:0,minRoll:0,maxRootError:0,maxWheelYError:0,maxInnerOuter:0,maxYaw:0};
 window.auditPlayer=()=>{let a=poseAudit,p=state;a.samples++;const rx=player.shell.rotation.x,rz=player.shell.rotation.z;a.maxPitch=max(a.maxPitch,rx);a.minPitch=min(a.minPitch,rx);a.maxRoll=max(a.maxRoll,rz);a.minRoll=min(a.minRoll,rz);
 a.maxTravel=max(a.maxTravel,typeof playerVisualR37==='undefined'?1.52*abs(rx)+.87*abs(rz):playerVisualR37.travel);
 a.maxRootError=max(a.maxRootError,abs(player.root.position.x-p.x),abs(player.root.position.z+p.s));
 for(const w of player.wheels)a.maxWheelYError=max(a.maxWheelYError,abs(w.joint.position.y-.354));
 const f=player.wheels.filter(w=>w.front);a.maxInnerOuter=max(a.maxInnerOuter,abs(f[0].joint.rotation.y-f[1].joint.rotation.y));a.maxYaw=max(a.maxYaw,...f.map(w=>abs(w.joint.rotation.y)));
 };
 window.advPose=(n)=>{for(let i=0;i<n;i++){advance(.05);auditPlayer();}};}""")
 def data(name,save=True):
  info=page.evaluate("""()=>({t:state.time,x:state.x,s:state.s,a:state.a,v:state.v,steer:state.steer,gas:state.gas,brake:state.brake,errors:state.errors,pose:{pitch:player.shell.rotation.x,roll:player.shell.rotation.z,offset:player.shell.position.toArray()},wheel:player.wheels.map(w=>({x:w.joint.position.x,z:w.joint.position.z,y:w.joint.position.y,yaw:w.joint.rotation.y,spin:w.m.rotation.x})),root:player.root.position.toArray(),coach:gionPilot.state.coachwork,lights:player.brake.map(m=>m.material===lampOn),beamGrounded:playerHeadBeams.parent===player.root,audit:poseAudit,lost:context.isContextLost(),render:renderer.info.render,camera:{p:driverCam.position.toArray(),r:driverCam.rotation.toArray(),fov:driverCam.fov}})""")
  print('MOTION',name,json.dumps(info),flush=True)
  if save:
   raw=page.evaluate("render();renderer.domElement.toDataURL('image/png')")
   (root/f'{mode}-{name}.png').write_bytes(base64.b64decode(raw.split(',')[1]))
   print('CAPTURE',name,flush=True)
  return info
 evidence={}
 last=0
 for name,t in [('accelerate',1.5),('brake',22.8),('turn',48.05),('end',58.0)]:
  n=round((t-last)*20);page.evaluate(f'advPose({n});render()');last=t;evidence[name]=data(name,name!='end')
 (root/f'{mode}-times.json').write_text(json.dumps(evidence,indent=2))
 audit=evidence['end']['audit']
 assert not errors and not shaders and not evidence['end']['errors'] and not evidence['end']['lost'],evidence['end']
 assert audit['maxRootError']<1e-6 and audit['maxWheelYError']<1e-6,audit
 if mode=='new':assert audit['maxTravel']<=.043001 and audit['maxInnerOuter']>.02 and evidence['end']['beamGrounded'],audit
 print('ERRORS',errors,'SHADERS',shaders,flush=True)
 b.close()
