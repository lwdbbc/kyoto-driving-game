"""Actual R45/R46 entry, identical real physics trace and same test camera.
No iPhone FPS or real vehicle certification; captures actual canvas."""
import os,json,pathlib,base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 results={}
 for version,url in [('r45',os.environ['KYOTO_BASE_URL']),('r46',os.environ['KYOTO_TEST_URL'])]:
  q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.on('crash',lambda:errors.append('page crash'))
  q.goto(url,wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  q.evaluate("""()=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};reset(false);start();setAssist(false,true);Object.assign(state,{x:-680,s:318,a:-PI/2,v:0,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';external=true;qualityMode='standard';resize();seasonR21.set('summer',false);applyAtmosphere('day',false);syncModels(0);render()}""")
  for i in range(24):
   q.wait_for_timeout(250);q.evaluate('render()')
   if q.evaluate('gionPilot.state.coachwork'):break
  assert q.evaluate('gionPilot.state.coachwork'),(version,'coach not loaded',errors)
  def shot(label,offset=None):
   data=q.evaluate("""offset=>{render();if(offset){const angle=state.a,root=player.root.position;
     driverCam.position.copy(V(...offset).applyAxisAngle(V(0,1,0),angle).add(root));driverCam.lookAt(root.clone().add(V(0,.77,0)));sky.position.copy(driverCam.position);cinema.draw(driverCam);}
     const fit=typeof r46Coach==='undefined'?null:{...r46Coach.stats};
     const ret={x:state.x,s:state.s,v:state.v,a:state.a,cam:driverCam.position.toArray(),quat:driverCam.quaternion.toArray(),fov:driverCam.fov,coach:gionPilot.state.coachwork,fit,ctx:!context.isContextLost(),calls:renderer.info.render.calls,tri:renderer.info.render.triangles,body:player.shell.children.filter(m=>m.name&&m.name.includes('R46')).map(m=>m.name),wheelRot:player.wheels.map(w=>w.m.rotation.x),calipers:player.wheels.map(w=>w.joint.children.find(g=>g.name==='R46 fixed brake caliper')?.rotation.x??null),image:renderer.domElement.toDataURL('image/png').split(',')[1]};return ret;}""",offset)
   (D/f'{version}-{label}.png').write_bytes(base64.b64decode(data.pop('image')))
   print(version,label,{k:v for k,v in data.items() if k not in ('body','wheelRot','calipers','quat','cam')},flush=True)
   return data
  rear=shot('rear-standard',[3.8,2.5,5.7])
  front=shot('front-standard',[-3.8,2.2,-5.7])
  q.evaluate("qualityMode='high';resize();render()")
  high=shot('rear-high',[3.8,2.5,5.7])
  q.evaluate("qualityMode='standard';resize();seasonR21.set('rain',false);applyAtmosphere('dusk',false);render()")
  q.keyboard.down('KeyW')
  accel=q.evaluate("""()=>{let t=0,contact=0,off=0;while(state.v*3.6<65&&t<25){step(.05);t+=.05;contact+=+state.contact;off+=+!roadFits(state);}return {t,contact,off,speed:state.v*3.6}}""")
  q.keyboard.up('KeyW')
  wet=shot('moving-wet')
  q.keyboard.down('KeyS');q.evaluate('for(let i=0;i<12;i++)step(.05)');q.keyboard.up('KeyS')
  brake=shot('brake-wet',[3.8,2.5,5.7])
  q.evaluate("qualityMode='eco';resize();render()")
  eco=shot('eco')
  assert not errors and accel['contact']==0 and accel['off']==0 and all(x['ctx'] for x in [rear,front,high,wet,brake,eco]),(version,errors,accel)
  if version=='r46':
   assert rear['fit']['paintMode']=='standard-dry' and high['fit']['paintMode']=='high-dry', (rear,high)
   assert wet['fit']['wet'] and brake['fit']['braking'] and brake['fit']['night'] and rear['fit']['triangles']<2500, (wet,brake)
   assert all(x==0 for x in wet['calipers']) and any(abs(x)>1 for x in wet['wheelRot']),wet
   assert not eco['coach'] and q.evaluate('gionPilot.state.coach46===null'),eco
  results[version]={'rear':rear,'front':front,'high':high,'wet':wet,'brake':brake,'eco':eco,'accel':accel,'errors':errors}
  q.close()
 for label in ['rear','front','high','wet','brake','eco']:
  a,c=results['r45'][label],results['r46'][label]
  for key in ['x','s','v','a','cam','quat','fov']:
   assert a[key]==c[key],(label,key,a[key],c[key])
 assert results['r45']['accel']==results['r46']['accel'],results
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));b.close()
