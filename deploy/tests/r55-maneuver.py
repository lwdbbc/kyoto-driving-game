"""R55 pre-enclosure input regression. Actual game entry + real collision
solver with one existing lead NPC parked as a reproducible roadside obstacle.
The fixture pose and initial player position are controlled, not the crash,
offense, police pose, state transitions, steering, or interception.
iPhone-sized Chromium is not iPhone Safari."""
import os,pathlib,json
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ["KYOTO_PROOF_DIR"]);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r52Setup=(mode='standard',speed=37,startX=-680)=>{modeChoice=mode;reset(false);start();setAssist(false,true);
   qualityMode='standard';resize();external=true;
   // Existing lead NPC at a controlled pose slightly outside the player's
   // lane. The normal collision solver sees its real body.
   const r=loopR26.project(startX,318),q=loopR26.point(r.m),z=loopR26.point(r.m+6.2);
   const lateral=1.72;
   z.x+=lateral*cos(z.a);z.s+=lateral*sin(z.a);
   Object.assign(state,q,{v:speed/3.6,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true});
   Object.assign(ai,z,{d:999,v:0,gone:false,stopped:true,departing:false});
   driveAI=()=>{};loopR26.updateTraffic=()=>{};
   positionCar(player,state.x,state.s,state.a);syncModels(0);keys={};
   return {player:{x:state.x,s:state.s,a:state.a,v:state.v},npc:{x:ai.x,s:ai.s,a:ai.a},fit:roadFits(state)&&roadFits(ai),contact:carContactDepth(state,ai)};
 };window.r52Drive=(n,brake=false,goal=0,cap=99)=>{let rows=[];
  for(let i=0;i<n&&!trip.ended;i++){
    let g=loopR26.project(state.x,state.s,true);if(!g)break;let z=loopR26.point(g.m+max(4,state.v*.9));
    z.x+=goal*cos(z.a);z.s+=goal*sin(z.a);
    const want=Math.atan2(state.x-z.x,z.s-state.s);
    touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);
    keys.KeyW=!brake&&state.v<cap/3.6;keys.KeyS=brake||state.v>(cap+2)/3.6;touchDrive.gas=keys.KeyW;step(.05);
    const c=trip.flags.r35Case,a=impoundScene.active?{x:impoundScene.x,s:impoundScene.s,a:impoundScene.a,v:impoundScene.v}:null,u=window.r40SupportPolicePose?.();
    rows.push({t:trip.time,x:state.x,s:state.s,v:state.v,contact:state.contact,depth:carContactDepth(state,ai),fit:roadFits(state),crash:trip.flags.r52Crash?.phase||null,stage:c?.stage||null,order:!!c?.stopOrder,gas:state.gas,brake:state.brake,askedGas:touchDrive.gas,steer:state.steer,gear:state.gear,trapped:!!trip.flags.trapped,boxed:!!c?.r54Boxed,closure:c?r35Enforcement.physicalClosure(state,c):false,officer:impoundOfficer.root.visible,main:a,dist:a?Math.hypot(a.x-state.x,a.s-state.s):null,policeDepth:a?carContactDepth(state,a):0,supportDepth:u?carContactDepth(state,u):0,support:!!u,pressure:c?.contest?.pressure??0,rows:trip.infractions.map(r=>r.code)});
    if(state.contact&&!trip.flags.r52Crash&&goal===0){} 
  }
  keys={};touchDrive.gas=false;touchDrive.axis=0;return rows;
 };}""")
 def shot(name):
  p.evaluate("""()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}""")
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
  return p.evaluate("r40PoliceVisual.stats()")

 setup=p.evaluate("r52Setup()")
 trace=[];stop=None
 for i in range(10):
  z=p.evaluate('r52Drive(2,false,0)');trace+=z
  if any(r['crash'] for r in z):break
 assert any(r['crash'] for r in trace)
 for i in range(150):
  z=p.evaluate("r52Drive(8,false,%s,%s)"%(-.85 if i<4 else 0,54 if i<20 else 99));trace+=z
  if z and z[-1]['stage']=='front-lock' and not z[-1]['boxed'] and abs(z[-1]['v'])<.12:
   stop=z[-1];break
 assert stop and not stop['trapped'],stop
 shot('01-front-obstacle-before-reverse')
 # User can shift and reverse away from the open gap; actual control
 # events, not a forced movement or relocation. Leave chase active.
 p.keyboard.press('KeyR');p.keyboard.down('KeyW');p.keyboard.down('KeyA')
 reverse=p.evaluate("""()=>{let q={x:state.x,s:state.s,a:state.a},rows=[];for(let i=0;i<70&&!trip.ended;i++){step(.04);rows.push({v:state.v,gas:state.gas,brake:state.brake,gear:state.gear,steer:state.steer,a:state.a,x:state.x,s:state.s,fit:roadFits(state),stage:trip.flags.r35Case?.stage,closed:trip.flags.r35Case?.r54Boxed,locked:!!trip.flags.trapped})}
 return {q,rows,d:Math.hypot(state.x-q.x,state.s-q.s),yaw:Math.abs(angleDiff(state.a,q.a)),ended:trip.ended};}""")
 p.keyboard.up('KeyA');p.keyboard.up('KeyW');shot('02-real-reverse-and-steering')
 print('REVERSE',reverse['d'],reverse['yaw'],reverse['rows'][-1],flush=True)
 assert not reverse['ended'] and reverse['d']>.35 and reverse['yaw']>.04 and any(q['v']<-.25 and q['gear']==-1 for q in reverse['rows']) and all(q['fit'] and not q['locked'] for q in reverse['rows']),reverse
 # Controlled fixture only: select a legal wide intersection/forecourt
 # arc on the game map and start a live chase through the existing game
 # state machine. Actual gear, steering and movement remain unmodified.
 # A 180° maneuver is tested with the same real control integrator.
 setupTurn=p.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);
  driveAI=()=>{};loopR26.updateTraffic=()=>{};Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
  let result=null;
  for(let x=-712;x<=-685&&!result;x+=.5)for(let s=250;s<=285&&!result;s+=.5)for(const a of [0,PI/2,PI,-PI/2])for(const turn of [-1,1]){
   const q={x,s,a};if(!roadFits(q)||!r35Enforcement.frame({...q,turn:true}))continue;
   let z={...q},valid=true;for(let j=0;j<90;j++){const da=turn*.036,d=da*2.97/Math.tan(turn*.59);z={x:z.x-d*sin(z.a+da*.5),s:z.s+d*cos(z.a+da*.5),a:z.a+da};if(!roadFits(z)||r45Fixtures(z,4).some(o=>fixtureContactDepth(z,o)>0)){valid=false;break;}}
   if(valid)result={q,turn};
  }
  if(!result)return null;Object.assign(state,result.q,{v:0,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true,go:true,hand:false,engine:true,gear:1,steer:0});
  positionCar(player,state.x,state.s,state.a);syncModels(0);r35Enforcement.parkingPursuit(state);return result;}""")
 print('TURN FIXTURE',setupTurn,flush=True)
 assert setupTurn
 shot('03-turn-start')
 key='KeyA' if setupTurn['turn']>0 else 'KeyD';p.keyboard.down(key);p.evaluate('advance(.65)');p.keyboard.down('KeyW')
 turned=p.evaluate("""turn=>{const q={x:state.x,s:state.s,a:state.a};let rows=[],stall=0,shifts=0;
 for(let i=0;i<950&&!trip.ended;i++){
  const sign=turn*state.gear;keys.KeyA=sign>0;keys.KeyD=sign<0;
  if(abs(state.v)>2.2)keys.KeyW=false;else if(abs(state.v)<1.7)keys.KeyW=true;
  step(.04);stall=state.contact&&abs(state.v)<.15?stall+1:0;
  if(stall>=12&&shifts<8){if(shift(state)){shifts++;stall=0;}}
  rows.push({x:state.x,s:state.s,a:state.a,v:state.v,gear:state.gear,steer:state.steer,contact:state.contact,fit:roadFits(state),locked:!!trip.flags.trapped});if(abs(state.a-q.a)>3.10)break;
 }
 keys={};return {q,rows,shifts,yaw:abs(state.a-q.a),ended:trip.ended,stage:trip.flags.r35Case?.stage};}""",setupTurn['turn'])
 p.keyboard.up(key);p.keyboard.up('KeyW');shot('04-turn-end')
 print('TURN',turned['yaw'],turned['rows'][-1],turned['stage'],flush=True)
 (D/'results.json').write_text(json.dumps({'stop':stop,'reverse':reverse,'turnSetup':setupTurn,'turn':turned,'errors':errs},ensure_ascii=False,indent=2))
 assert turned['yaw']>3.08 and not turned['ended'] and all(r['fit'] and not r['locked'] for r in turned['rows']) and not errs
 b.close()
