"""Controlled mobile-size Chromium game physics test (not actual iPhone Safari)."""
import os,json,math,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 print('boot',flush=True)
 p.evaluate("""()=>{window.snapshot=()=>{const c=trip.flags.r35Case;return {t:trip.time,x:state.x,s:state.s,v:state.v,warning:{...trip.flags.r76ParkingWarning},notice:document.getElementById('notice').textContent,pulse:document.getElementById('notice').dataset.r36Pulse,stage:c?.stage,flight:!!c?.r65Chasing,officer:impoundOfficer.root.visible,primary:impoundScene.active,support:!!r35Enforcement.supportPose(),extra:!!r35Enforcement.r62ExtraPose(),rows:trip.infractions,amount:trip.amount,ledger:trip.ledger,ended:trip.ended,reason:c?.r65Outcome}};
 window.setup=(s=60,mode='standard')=>{modeChoice=mode;reset(false);start();setAssist(false,true);qualityMode='standard';external=true;resize();keys={};touchDrive.axis=0;touchDrive.gas=touchDrive.brake=false;
  Object.assign(state,{x:-2.05,s,a:0,v:0,clock:8,turn:false,unit:-9999,oncoming:-9999,passPending:true,gear:1,hand:false,entry:'',parked:''});
  Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};loopR26.updateTraffic=()=>{};updateExtraTraffic=()=>{};for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
  Object.assign(signalState,{phase:0,crossPhase:2,walk:false});positionCar(player,state.x,state.s,state.a);syncModels(0);return snapshot();};
 window.run=(n,brake=true)=>{for(let i=0;i<n&&!trip.ended;i++){keys={KeyW:!brake&&state.v<3.6,KeyS:brake||state.v>4.1};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;step(.05);r36Hud.tick(state);}keys={};touchDrive.gas=touchDrive.brake=false;return snapshot();};
 }""")
 def run(n,brake=True): return p.evaluate('run(%d,%s)'%(n,str(brake).lower()))
 def shot(name,refresh=True):
  if os.getenv('KYOTO_SKIP_SHOTS')=='1':return
  if refresh:p.evaluate("()=>{external=true;syncModels(0);render()}")
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
 def quiet(q):return not q['primary'] and not q['support'] and not q['extra'] and not q['flight']
 results={}
 p.evaluate('setup(60)')
 q=run(100);print('five second boundary',q['t'],q['warning'],q['notice'],flush=True)
 assert q['warning']['count']==0 and quiet(q) and not q['rows'],q
 shot('01-five-seconds-no-notice')
 q=run(1);assert q['warning']['count']==1 and q['notice']=='请尽快驶离车道' and quiet(q) and not q['rows'],q
 assert p.locator('#notice').evaluate("n=>getComputedStyle(n).visibility==='visible'&&getComputedStyle(n).opacity==='1'")
 shot('02-first-text-reminder',False)
 # Warnings accumulate over illegal stationary stretches. Moving once
 # resets the current five-second grace, not the accumulated warnings.
 q=run(55,False);q=run(40);assert q['warning']['count']==1 and quiet(q),q
 q=run(100);assert q['warning']['count']==2 and quiet(q) and not q['rows'],q
 shot('03-second-text-reminder',False)
 while q['warning']['count']<3:
  q=run(1)
  assert quiet(q) and not q['rows'],q
 assert q['notice']=='请驶往安全停车处',q
 assert p.locator('#notice').evaluate("n=>getComputedStyle(n).visibility==='visible'&&getComputedStyle(n).opacity==='1'")
 shot('04-third-reminder-before-police',False)
 stops=[];trace=[]
 for fine in range(1,5):
  seen=False
  for i in range(250):
   q=run(10);trace.append(q)
   assert not q['flight'] and not q['support'] and not q['extra'],q
   if q['officer'] and q['primary'] and not seen:
    seen=True
    if fine==1:shot('05-single-patrol-officer-review')
   if len(q['rows'])==fine and q['stage'] in ('released','parking-ended'):break
  print('fine',fine,q['stage'],q['t'],q['rows'][-1:] if q['rows'] else [],flush=True)
  assert seen and len(q['rows'])==fine and q['rows'][-1]['r76ParkingId']==fine and q['rows'][-1]['amount']==500,q
  assert q['amount']==10000-500*fine and len(q['ledger'])==fine,q
  assert bool(q['ended'])==(fine==4),q
  stops.append(q)
  if fine<4:
   before=q['s']; q=run(55,False)
   assert q['s']-before>1 and not q['ended'],q
   if fine==1:shot('06-resume-same-journey')
   q=run(50,True)
   # Let four-second completed-inspection cue finish, then start next stop.
   for i in range(200):
    q=run(10)
    if q['stage']=='tail' and q['primary']:break
   assert q['stage']=='tail' and not q['flight'],q
 assert len(stops[-1]['rows'])==4 and stops[-1]['reason']=='parking-limit' and not stops[-1]['primary']
 p.evaluate('openReport()')
 txt=p.locator('#journal').inner_text()
 assert '多次车道违停 · 行程结束' in txt and '本局综合判决' in txt and '禁停路段违停' in txt,txt
 shot('07-fourth-fine-report')
 results['ordinary']={'stops':stops,'trace':trace}

 # Legitimate stops: a red light, a physically present stopped lead vehicle,
 # and no movement. The stationary poses are
 # controlled; actual step/rule checks and game HUD remain in use.
 p.evaluate("()=>{document.getElementById('journal').close();paused=false;setup(210);signalState.phase=2}")
 q=run(450);assert quiet(q) and not q['rows'] and q['warning']['count']==0,q
 results['red']=q;print('red wait clear',q['warning'],flush=True)
 p.evaluate("()=>{setup(90);Object.assign(ai,{gone:false,x:-2.05,s:100,a:0,v:0,d:100,stopped:true});positionCar(lead,ai.x,ai.s,ai.a)}")
 q=run(450);assert quiet(q) and not q['rows'] and q['warning']['count']==0,q
 results['queue']=q;print('queue wait clear',q['warning'],flush=True)

 # Actual R75 inspection/flight state is never routed into the warning
 # controller. A seeded major event is used only to enter that existing
 # state machine. The next physics steps start a real single response.
 p.evaluate("()=>{setup(90);offense('red','闯红灯',3000,{severity:'major',speed:55,limit:40})}")
 q=run(100);assert q['warning']['count']==0 and len(q['rows'])==1 and q['rows'][0]['severity']=='major' and q['stage'] not in (None,'released'),q
 results['major']=q;print('major check separate',q['stage'],q['rows'],flush=True)
 # Actual departure from a pending ordinary parking check retains only the
 # original parking charge while the confirmed flight uses R75, not more
 # R76 warning text. The player moves in a scripted game lane, not teleports.
 p.evaluate('setup(60)')
 q=run(352);assert q['primary'] and q['stage']=='tail' and not q['rows'],q
 for _ in range(50):
  q=run(10,False)
  if q['flight']:break
 assert q['flight'] and q['warning']['count']==0,q
 before=q['rows'];assert len([r for r in before if 'r76ParkingId' in r])==1,q
 for _ in range(8):
  q=run(10,True)
  assert q['warning']['count']==0 and len([r for r in q['rows'] if 'r76ParkingId' in r])==1,q
 results['flight']=q;print('flight bypasses reminder',q['stage'],q['rows'],flush=True)
 # Free sightseeing retains its zero-fee game behavior. Four completed
 # checks add nominal events but are not four paid parking fines.
 p.evaluate("setup(60,'free')")
 for count in range(1,5):
  for _ in range(250):
   q=run(10)
   if len(q['rows'])==count and q['stage']=='released':break
  assert q['stage']=='released' and not q['ended'] and len(q['rows'])==count,q
  assert all(r['amount']==0 and r['deposit']==0 for r in q['rows']) and not q['ledger'],q
  assert not q['flight'] and not q['support'] and not q['extra'],q
  run(55,False);run(50)
 results['free']=q;print('free-four-checks',q['stage'],q['ended'],flush=True)
 assert not errors,errors
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 b.close()
