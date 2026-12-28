"""R56 mobile-size Chromium regression at the actual Kamogawa southern
dead end. The controlled initial chase starts using the normal parking
refusal logic; all surrounding cars, player movement and end checks use
the entry's ordinary engine. Suppress unrelated civilian traffic for
reproducibility; do not claim iPhone Safari testing."""
import os,pathlib,json,sys
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ["KYOTO_PROOF_DIR"]);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.setup56=(startS=82,startV=10)=>{modeChoice='standard';reset(false);start();setAssist(false,true);
 qualityMode='standard';resize();external=true;
 driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};
 Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
 Object.assign(state,{x:2.05,s:startS,a:PI,v:startV,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true,go:true,hand:false,engine:true,gear:1,steer:0});
 positionCar(player,state.x,state.s,state.a);syncModels(0);r35Enforcement.parkingPursuit(state);return {fit:roadFits(state),frame:r35Enforcement.frame(state),ghosts:r45Solid.near(0,0,.15,4).filter(o=>abs(o.x)<4&&abs(o.s)<4&&['lamp','vending'].includes(o.kind)),registeredCopies:r45Solid.records.filter(o=>o.x<-140&&['lamp','vending'].includes(o.kind)).length};
 };window.snap56=()=>{const c=trip.flags.r35Case,q=window.r40SupportPolicePose?.();return {t:trip.time,x:state.x,s:state.s,a:state.a,v:state.v,gear:state.gear,gas:state.gas,brake:state.brake,steer:state.steer,fit:roadFits(state),contact:state.contact,kind:state.r54ContactKind,fixed:state.contact?r45Solid.near(state.x,state.s,gradeY(-state.x)+garageDepth(-state.x,state.s),3).filter(o=>fixtureContactDepth(state,o)>-.2).map(o=>({...o,depth:fixtureContactDepth(state,o)})):[],stage:c?.stage,closed:c?r35Enforcement.physicalClosure(state,c):false,boxed:!!c?.r54Boxed,officer:impoundOfficer.root.visible,review:c?.review,ended:trip.ended,locked:!!trip.flags.trapped,frame:r35Enforcement.frame(state)?.key,primary:impoundScene.active?{x:impoundScene.x,s:impoundScene.s,a:impoundScene.a,v:impoundScene.v,depth:carContactDepth(state,impoundScene)}:null,support:q?{x:q.x,s:q.s,a:q.a,v:q.v,depth:carContactDepth(state,q)}:null};}
 window.run56=(n,action='drive')=>{let r=[];for(let i=0;i<n&&!trip.ended;i++){keys.KeyW=action==='drive'||action==='reverse';keys.KeyS=action==='brake';if(action==='stop'){keys.KeyW=false;keys.KeyS=false;}step(.05);r.push(snap56())}return r;};}""")
 def shot(name):
  p.evaluate("""()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}""");p.screenshot(path=str(D/(name+'.png')),timeout=120000)
 def open_reverse():
  p.evaluate('setup56(6.6,0)')
  p.evaluate("run56(45,'stop');keys={};syncTouchWheel(state);updateHUD();render()")
  before=p.evaluate('snap56()')
  p.keyboard.press('KeyR');assert p.evaluate('state.gear===-1')
  cdp=p.context.new_cdp_session(p);r=p.locator('#footGas').bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  assert p.evaluate('touchDrive.gas&&keys.KeyW')
  p.evaluate('advance(1.6)');after=p.evaluate('snap56()')
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  assert p.evaluate('!touchDrive.gas&&!keys.KeyW')
  print('OPEN REVERSE',before,after,flush=True)
  assert not after['ended'] and not after['locked'] and after['gear']==-1 and after['gas']>.8 and (after['s']-before['s'])>.2,after
  assert not errors
  return {'before':before,'after':after}
 if os.getenv('KYOTO_OPEN_ONLY')=='1':
  result=open_reverse();(D/'open-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));b.close();sys.exit(0)
 setup=p.evaluate('setup56()');print('SETUP',setup,flush=True);assert not setup['ghosts'] and setup['registeredCopies']>0
 trace=[];seen=set();inputs=None
 for i in range(180):
  action='drive'
  # Keep pressure until actual boundary or blockade, then both inputs
  # will be tested once the physics says there is truly no space.
  rows=p.evaluate("run56(5,'drive')")
  if not rows:break
  trace+=rows;r=rows[-1]
  if i%8==0 or r['stage'] not in seen:print('STEP',i,json.dumps(r,ensure_ascii=False),flush=True)
  if r['stage'] not in seen:
   seen.add(r['stage'])
   if r['stage']=='review':shot('stage-'+r['stage'])
  if r['s']<9 and 'terminal' not in seen:seen.add('terminal');shot('01-terminal-open')
  if r['boxed'] and r['closed'] and not inputs and not r['ended']:
   p.keyboard.down('KeyW');p.keyboard.down('KeyA');p.evaluate('advance(.6)')
   ff=p.evaluate('snap56()')
   p.keyboard.up('KeyA');p.keyboard.up('KeyW');p.keyboard.press('KeyR');p.keyboard.down('KeyW');p.keyboard.down('KeyD');p.evaluate('advance(.65)')
   rr=p.evaluate('snap56()');p.keyboard.up('KeyW');p.keyboard.up('KeyD');p.keyboard.press('KeyR')
   inputs={'before':r,'forward':ff,'reverse':rr};print('INPUTS',inputs,flush=True);shot('02-physical-contact')
  if r['ended']:break
  if p.evaluate('!!trip.ended'):break
 out=p.evaluate('snap56()');shot('03-final')
 (D/'results.json').write_text(json.dumps({'trace':trace,'inputs':inputs,'out':out,'errors':errors},ensure_ascii=False,indent=2))
 print('FINAL',out,errors,flush=True)
 assert any(q['s']<29 and q['frame']=='bridge' for q in trace)
 assert any(q['s']<-12.45 and q['kind']=='road' for q in trace), 'real road boundary never reached'
 assert out['ended'] and out['stage']=='detained' and out['officer'] and out['review']>0
 assert inputs and not any(q['locked'] for q in trace)
 for r in [inputs['forward'],inputs['reverse']]:assert r['gas']>.8 and r['brake']<.05 and r['contact'] and not r['locked'],r
 assert all(q['fit'] and (not q['primary'] or q['primary']['depth']<1e-5) and (not q['support'] or q['support']['depth']<1e-5) for q in trace), 'penetration'
 assert not errors
 open_result=open_reverse()
 (D/'results.json').write_text(json.dumps({'setup':setup,'trace':trace,'inputs':inputs,'out':out,'open_reverse':open_result,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
