"""R78 mobile Chromium: actual gate closure, reverse/stop beside patrol,
and open reverse space. Controlled confirmed-flight start (existing
parking-refusal entry); unrelated traffic held only for determinism.
Actual player driving, patrol movement, collision and settlement. Not iPhone."""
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


 # Both chase runs use this real road's usual physics; no new vehicle
 # poses or collision geometry are injected after the start. The existing
 # parking-refusal entry is a controlled confirmed-flight fixture.
 results={}
 def frame():return p.evaluate("""()=>{const c=trip.flags.r35Case;return {...snap56(),arrived:c?.r61ArrivedAt??null,proof:c?.r59Proof??null,modal:!document.getElementById('impoundModal').hidden,gesture:!!c?.r62ArrestGesture,supportRole:r35Enforcement.supportPose()?.role??null}}""")
 for scenario in ['drive-to-gate','reverse-after-gate']:
  setup=p.evaluate('setup56()')
  assert setup['fit']
  trace=[];reversed=False;rest=False;officerArrived=False;sideSeen=False
  for i in range(250):
   if scenario=='reverse-after-gate' and not reversed and trace and trace[-1]['s']<-12.4 and trace[-1]['v']<.1:
    p.evaluate("keys={};touchDrive.gas=false;state.gear=-1;touchDrive.axis=-.25")
    reversed=True
   # Match the reported stop beside a patrol: release the pedal after
   # the actual reverse reaches its bumper, not an injected arrest state.
   if reversed and trace and trace[-1]['kind']=='police' and abs(trace[-1]['v'])<.12:
    rest=True
   action='stop' if rest else 'reverse' if reversed else 'drive'
   rows=p.evaluate("run56(5,%r)"%action);trace+=rows
   if not rows:break
   r=frame();officerArrived|=r['arrived'] is not None and r['officer'];sideSeen|=r['supportRole']=='terminal-assist'
   if i%15==0 or r['stage']=='review' and not any(o['stage']=='review' for o in trace[:-len(rows)]):
    print(scenario,i,json.dumps(r,ensure_ascii=False),flush=True)
   if r['ended']:break
  out=frame();print(scenario,'OUT',out,flush=True)
  results[scenario]={'trace':trace,'out':out}
  (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
  if not out['ended']:continue
  assert out['stage']=='detained' and out['officer'] and out['review']>=2 and out['modal'] and out['arrived'] is not None and officerArrived and out['proof']['contacts']
  assert not any(q['locked'] for q in trace) and all(q['fit'] and (not q['primary'] or q['primary']['depth']<=1e-5) and (not q['support'] or q['support']['depth']<=1e-5) for q in trace)
  assert any(r['kind']=='road' and r['s']<-12.45 for r in trace)
  if scenario=='reverse-after-gate':
   assert any(q['gear']==-1 and q['v']<-.08 for q in trace) and rest and sideSeen and out['support']
   assert out['support']['depth']>=-.22 and out['primary']['depth']>=-.22
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':shot(scenario+'-end')
 # Genuine open reverse space: do not end simply because the patrol is
 # visible and the player stops near the start. Use the native touch pedal.
 results['open_reverse']=open_reverse()
 # All actual game cases need closure and officer arrival before ending.
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 assert not errors,errors
 assert all(results[k]['out']['ended'] for k in ['drive-to-gate','reverse-after-gate']),'settlement missing'
 b.close()
