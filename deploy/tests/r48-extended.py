"""R48 actual full-throttle wet/dry acceleration, longer turning input and reset.
Same controlled in-game road, no traffic/case overrides after initial fixture."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 q.evaluate('''()=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};window.fixture48=(wet,v=0,x=-680)=>{reset(false);start();setAssist(false,true);Object.assign(state,{x,s:318,a:-PI/2,v,gear:1,hand:false,engine:true,go:true,gas:0,brake:0,steer:0,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';keys={};touchDrive.axis=0;external=true;qualityMode='standard';resize();seasonR21.set(wet?'rain':'summer',false);applyAtmosphere('day',false);r48Grip.reset(state);syncModels(0);render();};}''')
 results={}
 for wet in (False,True):
  q.evaluate('wet=>fixture48(wet)',wet);q.keyboard.down('KeyW')
  d=q.evaluate('''()=>{let t=0,contact=0,bad=0;while(state.v*3.6<65&&t<25){step(.05);t+=.05;contact+=+state.contact;bad+=+!roadFits(state);}return {t,v:state.v*3.6,x:state.x,contact,bad};}''');q.keyboard.up('KeyW');assert d['v']>=65 and not d['bad'] and not d['contact'];results['wet' if wet else 'dry']=d
  q.evaluate('wet=>fixture48(wet,60/3.6,-525)',wet)
  turn=q.evaluate('''()=>{let hit=0,bad=0;touchDrive.axis=.82;for(let i=0;i<12;i++){step(.05);hit+=+state.contact;bad+=+!roadFits(state);}touchDrive.axis=0;render();return {x:state.x,s:state.s,a:state.a,v:state.v,hit,bad,marks:r48Grip.stats.marks,emitted:r48Grip.stats.emitted,travel:playerVisualR37.travel,load:r48Grip.stats.load};}''')
  assert not turn['hit'] and not turn['bad'] and turn['emitted']>0 and turn['travel']<=.043001,turn
  results['turn_wet' if wet else 'turn_dry']=turn
  q.evaluate('''()=>{const a=state.a,root=player.root.position;driverCam.position.copy(V(4.3,4.4,8.5).applyAxisAngle(V(0,1,0),a).add(root));driverCam.lookAt(root.clone().add(V(0,.4,1.8).applyAxisAngle(V(0,1,0),a)));sky.position.copy(driverCam.position);cinema.draw(driverCam);}''')
  q.screenshot(path=str(D/('wet-turn-extended.png' if wet else 'dry-turn-extended.png')),timeout=90000)
  q.evaluate('reset(false)');assert q.evaluate('r48Grip.stats.emitted===0&&r48Grip.stats.marks===0&&!scene.children.find(o=>o.name===\"R48 bounded tyre contact trails\").visible')
 assert results['wet']['t']>results['dry']['t'] and not errors,(results,errors)
 print(json.dumps(results,ensure_ascii=False),flush=True);(D/'extended-results.json').write_text(json.dumps(results,indent=2));b.close()
