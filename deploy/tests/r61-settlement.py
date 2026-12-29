"""R61 real B-intersection positioning, open reverse, contact jitter and
independent result commit on the game entry. Only the poses and deliberately
failing optional animation/summary/audio/save functions are test fixtures;
physics, review proof, charge and DOM result must be produced by the game.
Edge cases in controlled Chromium are not iPhone Safari acceptance.
"""
import os,pathlib,json,sys
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 warnings=[];p.on('console',lambda e:warnings.append(e.text) if e.type=='warning' and ('R61-FIXTURE' in e.text or '结算' in e.text) else None)
 def inject(route):
  r=route.fetch()
  src=r.text()
  hook="""window.r61Fixture=(p,closed)=>{const c=trip.flags.r35Case;
   clearSupport();
   const q={x:p.x,s:p.s+3.38065,a:Math.PI/2},r={x:p.x,s:p.s-4.87065,a:0};
   if(!safePose(q)||!safePose(r)||carContactDepth(p,q)>0||carContactDepth(p,r)>0)throw Error('fixture roadway/contact invalid');
   impoundScene.active=true;placePolice(q,0);c.spawned=true;const h=frame(q);if(h){c.policeM=h.m;c.policeKey=h.key;c.policeDir=h.dir;c.lane=closestLane(h,q).lane;}
   c.stage='checkpoint';
   if(closed){const car=makeSupport(),g=frame(r);support={...r,active:true,v:0,key:g?.key||'southB',dir:g?.dir||1,m:g?.m||r.s,lane:0,role:'tail'};car.root.visible=true;positionCar(car,r.x,r.s,r.a);c.stage='pass';}
   return {front:carContactDepth(p,q),rear:carContactDepth(p,r),closure:physicalClosure(p,c),fit:roadFits(p),frontFit:roadFits(q),rearFit:roadFits(r)};
  };window.r61Gap=()=>{const q={x:impoundScene.x,s:impoundScene.s+.065,a:impoundScene.a};if(!safePose(q))throw Error('invalid gap');placePolice(q,0);return physicalClosure(state,trip.flags.r35Case);};"""
  assert 'return {activeChase,priorityUnits' in src
  route.fulfill(response=r,body=src.replace('return {activeChase,priorityUnits',hook+'return {activeChase,priorityUnits',1))
 p.route('**/r35-enforcement.js?*',inject)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.setup61=(closed)=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;
 driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};
 Object.assign(state,{x:-698.3,s:262.4,a:0,v:0,clock:13,turn:true,unit:-9999,oncoming:-9999,passPending:true,go:true,hand:false,engine:true,gear:1,steer:0});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);syncModels(0);keys={};touchDrive.gas=false;r35Enforcement.parkingPursuit(state);step(.05);return r61Fixture(state,closed)};
 window.snap61=()=>{const c=trip.flags.r35Case,u=window.r40SupportPolicePose?.(),q=impoundScene.active?impoundScene:null;return {t:trip.time,x:state.x,s:state.s,a:state.a,v:state.v,gas:state.gas,brake:state.brake,stage:c?.stage,done:!!c?.done,ended:trip.ended,closure:c?r35Enforcement.physicalClosure(state,c):false,proof:c?.r59Proof,arrived:c?.r61ArrivedAt,locked:!!trip.flags.trapped,officer:impoundOfficer.root.visible,offX:impoundScene.offX,offS:impoundScene.offS,review:c?.review,modal:!document.getElementById('impoundModal').hidden,main:q?{x:q.x,s:q.s,a:q.a,v:q.v,depth:carContactDepth(state,q)}:null,support:u?{x:u.x,s:u.s,a:u.a,v:u.v,depth:carContactDepth(state,u)}:null,rows:trip.infractions.map(r=>r.code),fees:trip.ledger.filter(r=>r.token==='event/impound').length,amount:trip.amount,deposit:trip.depositDeducted}};
 window.run61=(n,drive=false,until='')=>{let rows=[];for(let i=0;i<n&&!trip.ended;i++){keys.KeyW=drive;step(.025);const q=snap61();rows.push(q);if(until==='review'&&q.stage==='review'||until==='arrival'&&Number.isFinite(q.arrived))break;}keys={};return rows};
 window._orig61={enforce:impoundOfficer.enforce,walk:impoundOfficer.walk,summary:r53VerdictPanel,siren:playPoliceSiren,save:saveTrip};
 }""")
 out={}
 if os.getenv('KYOTO_REALTIME_ONLY')=='1':
  # No #capture mode or manual stepping after setup: actual RAF tick,
  # frame rendering, DOM visibility and game-time progress.
  assert p.evaluate('!recording'), 'live regression requires URL without #capture'
  fixture=p.evaluate('setup61(true)');assert fixture['closure'],fixture
  before=p.evaluate('({frames,t:trip.time})')
  p.wait_for_function("trip.flags.r35Case?.stage==='review' && Number.isFinite(trip.flags.r35Case.r61ArrivedAt)",timeout=120000)
  arrived=p.evaluate('snap61()');print('LIVE ARRIVED',arrived,flush=True)
  if os.getenv('KYOTO_LIVE_FAULTS')=='1':
   assert not p.evaluate('r61Gap()')
   p.evaluate("""()=>{impoundOfficer.enforce=()=>{throw Error('R61-FIXTURE realtime gesture')};r53VerdictPanel=()=>{throw Error('R61-FIXTURE realtime summary')};}""")
  p.wait_for_function("!!trip.ended && !document.getElementById('impoundModal').hidden",timeout=120000)
  p.locator('#impoundModal').wait_for(state='visible')
  after=p.evaluate('snap61()');frame_end=p.evaluate('({frames,t:trip.time})')
  content=p.locator('#impoundModal').inner_text()
  assert frame_end['frames']>before['frames']+10 and after['t']>=arrived['arrived']+3.4, (before,frame_end,arrived,after)
  assert after['rows'].count('impound')==after['fees']==1 and '游戏判决' in content and '违章行为统计' in content and '本局处罚结果' in content,after
  p.screenshot(path=str(D/'live-result.png'),timeout=120000)
  # The ended state must remain on screen and not charge repeatedly.
  p.wait_for_timeout(1000);again=p.evaluate('snap61()')
  assert not errors and again['rows']==after['rows'] and again['fees']==1 and again['modal'],(again,errors)
  out.update(fixture=fixture,before=before,arrived=arrived,after=after,frame_end=frame_end,again=again,content=content,errors=errors,warnings=warnings)
  (D/'live-results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print('LIVE PASS',after,frame_end,flush=True)
  b.close();sys.exit(0)
 # Genuine front-only contact leaves a clear rear path; no ending.
 setup=p.evaluate('setup61(false)');assert setup['fit'] and setup['frontFit'] and not setup['closure'],setup
 before=p.evaluate('snap61()')
 p.keyboard.press('KeyR');p.keyboard.down('KeyW');p.evaluate('advance(1.6)');p.keyboard.up('KeyW')
 after=p.evaluate('snap61()')
 assert not after['ended'] and not after['locked'] and before['s']-after['s']>.25,after
 out['open_reverse']={'start':before,'end':after};print('OPEN',after,flush=True)
 # Break enclosure during real review, and actually drive away.
 setup=p.evaluate('setup61(true)');assert setup['closure'],setup
 rows=p.evaluate("run61(200,false,'review')");assert rows[-1]['stage']=='review',rows[-1]
 p.evaluate('r35Enforcement.clearSupport()')
 before=p.evaluate('snap61()')
 p.keyboard.press('KeyR');p.keyboard.down('KeyW');p.evaluate('advance(1.6)');p.keyboard.up('KeyW')
 after=p.evaluate('snap61()')
 assert not after['ended'] and not after['locked'] and before['s']-after['s']>.25,after
 out['released_review']={'start':before,'end':after};print('CANCEL',after,flush=True)
 # Real review and officer arrival, then introduce a measured 6.5cm
 # front contact clearance, stale visual path, and optional helper errors.
 setup=p.evaluate('setup61(true)');assert setup['closure'],setup
 rows=p.evaluate("run61(600,true,'arrival')")
 arrived=rows[-1];assert arrived['stage']=='review' and arrived['officer'] and 'arrived' in arrived,arrived
 assert not p.evaluate('r61Gap()'), 'strict R60 contact must become false to reproduce flicker'
 p.evaluate("""()=>{const c=trip.flags.r35Case;c.footPath=null;
   impoundOfficer.enforce=()=>{throw Error('R61-FIXTURE gesture')};
   r53VerdictPanel=()=>{throw Error('R61-FIXTURE summary')};
   playPoliceSiren=()=>{throw Error('R61-FIXTURE audio')};
   saveTrip=()=>{throw Error('R61-FIXTURE store')};
 }""")
 fault_rows=p.evaluate('run61(320,true)')
 final=p.evaluate('snap61()')
 content=p.locator('#impoundModal').inner_text() if p.locator('#impoundModal').is_visible() else ''
 print('FAULT FINAL',final,content,warnings,errors,flush=True)
 assert not errors,errors
 assert final['ended'] and final['modal'] and final['done'] and final['officer'] and not final['locked'],final
 assert final['t']-arrived['t']>=3.4 and final['t']-arrived['t']<4.5,(arrived,final)
 assert all(not r['locked'] for r in fault_rows)
 assert final['rows'].count('impound')==1 and final['fees']==1,final
 assert '游戏判决' in content and '违章行为统计' in content and '本局处罚结果' in content
 assert all(any(x in w for w in warnings) for x in ['gesture','summary','audio','store']),warnings
 # Calling the handler again must not recharge or add another disposition.
 p.evaluate("finalizeImpoundCase(state,'B','本局结算','驾驶记录','行程中止','',true,trip.flags.r35Case)")
 again=p.evaluate('snap61()')
 assert again['rows']==final['rows'] and again['fees']==1 and again['amount']==final['amount'] and again['deposit']==final['deposit'],(final,again)
 out['faults']={'arrived':arrived,'trace':fault_rows,'final':final,'again':again,'content':content}
 # Nonfault normal result must still display the full detailed panel.
 p.evaluate("""()=>{impoundOfficer.enforce=_orig61.enforce;impoundOfficer.walk=_orig61.walk;r53VerdictPanel=_orig61.summary;playPoliceSiren=_orig61.siren;saveTrip=_orig61.save;}""")
 fixture=p.evaluate('setup61(true)');assert fixture['closure'],fixture
 normal=p.evaluate('run61(600,true)')[-1]
 content2=p.locator('#impoundModal').inner_text()
 assert normal['ended'] and normal['modal'] and normal['rows'].count('impound')==1,normal
 assert '游戏判决' in content2 and '违章行为统计' in content2 and '本局处罚结果' in content2 and '非现实处罚' in content2
 assert not errors,errors
 out['normal']={'final':normal,'content':content2}
 # Even BEFORE review, one hard contact plus a 6.5cm opposing clearance
 # with neither full steering arc passable must not create an endless
 # interception stage. The driver can creep but cannot leave the enclosure.
 fixture=p.evaluate('setup61(true)');assert fixture['closure'],fixture
 assert not p.evaluate('r61Gap()')
 smallgap=p.evaluate('run61(800,false)')[-1]
 assert smallgap['ended'] and smallgap['modal'] and smallgap['rows'].count('impound')==1,smallgap
 out['initial_small_gap']=smallgap;out['warnings']=warnings;out['errors']=errors
 (D/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 print('PASS',normal,flush=True)
 if os.getenv('KYOTO_SKIP_SHOTS')!='1':
  p.evaluate("external=true;syncModels(0);frames+=((24-frames%24)%24);render()");p.screenshot(path=str(D/'result.png'),timeout=120000)
 b.close()
