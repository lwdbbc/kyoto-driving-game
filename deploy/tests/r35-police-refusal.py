import os,json,pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r35-refusal-proof'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=browser.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True);errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8541/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print('ready',flush=True)
 def setup(zone='20',speed=30,wrong=True,mode='standard',x0=None):
  return p.evaluate("""([zone,speed,wrong,mode,x0])=>{modeChoice=mode;reset(false);start();setAssist(false,true);let q;if(zone==='bridge')q={x:wrong?2:-2,s:62,a:0};else{let x=x0??(zone==='20'?-606:-476),r=loopR26.project(x,318);q=loopR26.point(r.m);if(wrong){q.x+=4.1*cos(q.a);q.s+=4.1*sin(q.a);}}
   Object.assign(state,q,{v:speed/3.6,clock:29,turn:true,unit:-33,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);return {x:state.x,s:state.s,a:state.a,limit:speedLimit(state)};}""",[zone,speed,wrong,mode,x0])
 def shot(n,diagnostic=False):
  p.evaluate('render()')
  if diagnostic:
   p.evaluate("""()=>{if(!impoundScene.active)return;let x=(state.x+impoundScene.x)/2,s=(state.s+impoundScene.s)/2,y=gradeY(-x);driverCam.position.set(x+4,y+12,-s+20);driverCam.lookAt(V(x,y+1,-s));sky.position.copy(driverCam.position);cinema.draw(driverCam);}""")
  p.screenshot(path=str(out/(n+'.png')))
 def mode_test(mode):
  setup('20',24,False,mode)
  return p.evaluate("""()=>{let before=trip.amount;for(let i=0;i<38;i++){trip.time+=.05;state.time+=.05;ruleStep(state,.05,{...state});}return {mode:trip.mode,before,after:trip.amount,infractions:trip.infractions,warning:r35Enforcement.warning(state)};}""")
 result={}
 def driveUntil(n,mode='brake'):
  return p.evaluate("""([n,mode])=>{let trace=[],offroad=0;for(let i=0;i<n&&!trip.ended;i++){
    if(mode==='refuse'){
      // Driver continuously travels about21 km/h after the police notice,
      // using normal W pedal commands, never a stage or velocity override.
      if(state.v<5.6)keys.KeyW=true;else if(state.v>6.2)keys.KeyW=false;
      let q=loopR26.project(state.x,state.s,true);if(q){let z=loopR26.point(q.m+max(4,state.v*.7));z.x+=4.1*cos(z.a);z.s+=4.1*sin(z.a);
       let want=Math.atan2(state.x-z.x,z.s-state.s);touchDrive.axis=sat(angleDiff(want,state.a)*3.5,-.95,.95);}
    }
    step(.05);
    if(impoundScene.active&&!roadFits(impoundScene))offroad++;
    if(i%20===0)trace.push({t:trip.time,x:state.x,s:state.s,v:state.v,px:impoundScene.x,ps:impoundScene.s,phase:trip.flags.r35Case?.stage,stage:impoundScene.phase,officer:impoundOfficer.root.visible,review:trip.flags.r35Case?.review,refusal:trip.flags.r35Case?.refusal,blocked:!!trip.flags.trapped});
    if(mode==='review'&&trip.flags.r35Case?.review>.3)break;
    if(mode==='brake'&&trip.flags.r35Case?.done)break;
    if(mode==='refuse'&&trip.flags.r35Case?.stage==='checkpoint')break;
   }touchDrive.axis=0;
   return {trace,offroad,ended:trip.ended,case:trip.flags.r35Case,infractions:trip.infractions,money:trip.amount,v:state.v,x:state.x,s:state.s,trapped:trip.flags.trapped,officer:impoundOfficer.root.visible,modal:!document.getElementById('impoundModal').hidden,scene:{x:impoundScene.x,s:impoundScene.s,phase:impoundScene.phase,a:impoundScene.a,road:roadFits(impoundScene)}};}""",[n,mode])
 # Real refusal on long new branch, manual physical throttle/steering,
 # not a case flag fixture. Case begins when actual sustained wrong occurs.
 setup('20',21,True,x0=-635)
 p.keyboard.down('KeyW')
 chunks=[]
 for i in range(18):
  r=driveUntil(100,'refuse');chunks.append(r);print('refusal',i,r['case'],r['scene'],r['x'],r['s'],r['v'],r['offroad'],flush=True)
  if r['case'] and r['case']['stage'] in ('pass','block','checkpoint'):shot('refusal-'+r['case']['stage'],True)
  if r['ended'] or r['case'] and r['case']['done']:break
  if r['case'] and r['case']['stage']=='checkpoint':
   p.keyboard.up('KeyW');p.keyboard.down('KeyS');r=driveUntil(600,'review');chunks.append(r);shot('refusal-officer',True)
   r=driveUntil(300,'brake');chunks.append(r);shot('refusal-outcome');p.keyboard.up('KeyS');break
 p.keyboard.up('KeyW')
 result['refusal']=chunks
 assert any(r.get('case',{}).get('stage')=='checkpoint' for r in chunks),chunks
 assert chunks[-1]['ended'] and chunks[-1]['case']['reason']=='持续未配合检查' and chunks[-1]['case']['review']>1.8 and not any(r['offroad'] for r in chunks),chunks[-1]
 (out/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print('errors',errs,flush=True);browser.close()
