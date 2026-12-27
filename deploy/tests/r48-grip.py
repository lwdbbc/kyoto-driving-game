"""Real game entry: compare R47/R48 dry and wet steering/braking on the
same controlled empty game road, actual engine/coach/steering controls.
Only unrelated traffic is frozen. Normal viewport and fixed-look evidence.
This is Chromium, not real iPhone or real vehicle performance."""
import os,pathlib,json,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 all_results={}
 for ver,url in [('r47',os.environ['KYOTO_BASE_URL']),('r48',os.environ['KYOTO_TEST_URL'])]:
  q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.on('crash',lambda:errors.append('page crash'))
  q.goto(url,wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  q.evaluate("""()=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};window.r48Fixture=(wet,v=0,aid=false)=>{reset(false);start();setAssist(aid,true);Object.assign(state,{x:-525,s:318,a:-PI/2,v,gear:1,hand:false,engine:true,go:true,gas:0,brake:0,steer:0,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';keys={};touchDrive.axis=0;external=true;qualityMode='standard';resize();seasonR21.set(wet?'rain':'summer',false);applyAtmosphere('day',false);if(typeof r48Grip!=='undefined')r48Grip.reset(state);syncModels(0);render();return state;};}""")
  # Ensure same authorized detailed vehicle asset is ready for visual compares.
  q.evaluate('r48Fixture(false,0)')
  for i in range(32):
   q.wait_for_timeout(150);q.evaluate('render()')
   if q.evaluate('gionPilot.state.coachwork'):break
  assert q.evaluate('gionPilot.state.coachwork'),(ver,'coach asset not loaded')
  def shot(label,inspect=False):
   data=q.evaluate("""inspect=>{render();if(inspect){const a=state.a,root=player.root.position;
      driverCam.position.copy(V(4.3,4.4,8.5).applyAxisAngle(V(0,1,0),a).add(root));
      driverCam.lookAt(root.clone().add(V(0,.4,1.8).applyAxisAngle(V(0,1,0),a)));sky.position.copy(driverCam.position);cinema.draw(driverCam);}
      const r=document.getElementById('meter').getBoundingClientRect(),x=typeof r48Grip==='undefined'?null:{...r48Grip.stats};
      const mark=scene.children.find(o=>o.name==='R48 bounded tyre contact trails');
      return {x:state.x,s:state.s,v:state.v,a:state.a,pitch:player.shell.rotation.x,roll:player.shell.rotation.z,travel:playerVisualR37.travel,cam:driverCam.position.toArray(),quat:driverCam.quaternion.toArray(),fov:driverCam.fov,rect:[r.x,r.y,r.width,r.height],grip:x,mark:mark?.visible??false,draws:renderer.info.render.calls,tri:renderer.info.render.triangles,ctx:!context.isContextLost(),hud:document.querySelector('.r48-load')?.innerText||null};}""",inspect)
   q.screenshot(path=str(D/f'{ver}-{label}.png'),timeout=90000)
   print(ver,label,data,flush=True);assert data['ctx']
   return data
  results={}
  for wet in (False,True):
   prefix='wet' if wet else 'dry'
   q.evaluate('wet=>r48Fixture(wet,60/3.6)',wet)
   q.keyboard.down('KeyS')
   a=q.evaluate("""()=>{let contact=0,bad=0,t=0;for(let i=0;i<16;i++){step(.05);t+=.05;contact+=+state.contact;bad+=+!roadFits(state);}return {t,contact,bad,v:state.v,x:state.x};}""")
   mid=shot(prefix+'-braking');assert not a['contact'] and not a['bad']
   a2=q.evaluate("""()=>{let t=.8,contact=0,bad=0;while(state.v>.025&&t<15){step(.05);t+=.05;contact+=+state.contact;bad+=+!roadFits(state);}return {t,distance:state.x+525,contact,bad,v:state.v};}""")
   q.keyboard.up('KeyS');end=shot(prefix+'-stop',True);assert not a2['contact'] and not a2['bad'] and a2['v']<.05
   q.evaluate('wet=>r48Fixture(wet,60/3.6)',wet)
   steer=q.evaluate("""()=>{let start=state.a,lat=0,contact=0,bad=0;touchDrive.axis=.82;
     for(let i=0;i<10;i++){step(.05);contact+=+state.contact;bad+=+!roadFits(state);lat=Math.max(lat,Math.abs(state.v*state.v*Math.tan(state.steer)/2.97));}
     touchDrive.axis=0;return {yaw:Math.abs(angleDiff(state.a,start)),lateral:Math.abs(state.s-318),peakLat:lat,v:state.v,contact,bad};}""")
   turning=shot(prefix+'-turn',True);assert not steer['bad'] and not steer['contact'] and turning['travel']<=.043001
   results[prefix]={'brake':a2,'mid':mid,'end':end,'steering':steer,'turn':turning}
  # Wet assisted braking must use original controller; low-detail and
  # reduced-motion modes suppress only the decorative trails, not physics.
  q.evaluate('r48Fixture(true,30/3.6,true)');q.keyboard.down('KeyS')
  assist=q.evaluate("""()=>{let t=0;while(state.v>.025&&t<10){step(.05);t+=.05;}return {t,x:state.x,s:state.s,v:state.v};}""");q.keyboard.up('KeyS')
  results['assisted']=assist
  if ver=='r48':
   assert results['dry']['mid']['grip']['emitted']>0 and results['dry']['mid']['mark'],results['dry']
   assert results['wet']['mid']['grip']['wet'] and results['wet']['mid']['grip']['grip']<.98,results['wet']
   assert results['dry']['mid']['grip']['triangles']<=256
   q.evaluate('r48Fixture(false,60/3.6)');q.keyboard.down('KeyS');q.evaluate('for(let i=0;i<16;i++)step(.05)');q.keyboard.up('KeyS');q.evaluate('render()')
   q.emulate_media(reduced_motion='reduce');q.evaluate('render()');assert q.evaluate("!scene.children.find(o=>o.name==='R48 bounded tyre contact trails').visible")
   q.emulate_media(reduced_motion='no-preference');q.evaluate("qualityMode='eco';resize();render()");assert q.evaluate("!scene.children.find(o=>o.name==='R48 bounded tyre contact trails').visible")
  assert not errors,(ver,errors)
  all_results[ver]=results;q.close()
 a=all_results['r47'];c=all_results['r48']
 # Exact dry trajectory and assisted stop preserved, wet has measured effect.
 assert a['dry']['brake']==c['dry']['brake'] and a['dry']['steering']==c['dry']['steering'],(a['dry'],c['dry'])
 for k in ['x','s','v','a','cam','quat','fov']:assert a['dry']['mid'][k]==c['dry']['mid'][k],k
 assert a['assisted']==c['assisted'],(a['assisted'],c['assisted'])
 assert c['wet']['brake']['distance']>a['wet']['brake']['distance']*1.07
 assert c['wet']['steering']['peakLat']<a['wet']['steering']['peakLat']*.95
 print('SUMMARY',json.dumps({v:{k:{'brake':d[k]['brake'],'steering':d[k]['steering']} for k in ('dry','wet')} for v,d in all_results.items()},ensure_ascii=False),flush=True)
 (D/'results.json').write_text(json.dumps(all_results,ensure_ascii=False,indent=2));b.close()
