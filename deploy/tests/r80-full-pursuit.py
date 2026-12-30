"""R80: controlled confirmed game-flight starts, then real steering/pedals,
collision roster, moving patrol NPCs and visible action/settlement. No player
teleports after initial placement or replacement of capture evidence.
Run KYOTO_LIVE=1 for separate ambient-traffic runs, never an iPhone claim.
KYOTO_CASES filters named scenes for isolation/reproduction."""
import os,json,pathlib,sys
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
LIVE=os.getenv('KYOTO_LIVE')=='1'
STRICT=os.getenv('KYOTO_ALLOW_OPEN')!='1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8798/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.init80=(route,m,dir,speed=7.5,live=false)=>{
   modeChoice='standard';reset(false);start();setAssist(false,true);external=true;window.r80Turn=null;window.r80StepPeak=0;window.r80SlowSteps=0;
   if(!live){driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};hillMeetR24.current=()=>null;loopR26.trafficCars=()=>[];updateExtraTraffic=()=>{};for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});}
   const f={key:route,dir,lo:route==='bridge'?-12.56:route==='city'?16:route==='hill'?145:route==='southB'?206:0,hi:route==='bridge'?259.5:route==='city'?143:route==='hill'?911:route==='southB'?270:loopR26.length};
   const q=r35Enforcement.pose(f,m,0);Object.assign(state,{...q,v:speed,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true,go:true,hand:false,engine:true,gear:1,steer:0,returning:true});
   if(live){state.unit=106;state.oncoming=104;state.passPending=false;}
   positionCar(player,state.x,state.s,state.a);syncModels(0);
   // Controlled confirmed game departure, not a real world driving test.
   r35Enforcement.parkingPursuit(state);
   return {fit:roadFits(state),frame:r35Enforcement.frame(state),q};
 };
 window.capture80=()=>{const c=trip.flags.r35Case,units=r74Fleet(state).filter(o=>['primary','support','reinforcement'].includes(o.key)).map(o=>({id:o.key,x:o.c.x,s:o.c.s,a:o.c.a,v:o.c.v,d:carContactDepth(state,o.c),range:Math.hypot(o.c.x-state.x,o.c.s-state.s)}));return {t:trip.time,x:state.x,s:state.s,a:state.a,v:state.v,gear:state.gear,fit:roadFits(state),contact:state.contact,kind:state.r54ContactKind,stage:c?.stage,review:c?.review,arrived:c?.r61ArrivedAt??null,proof:c?.r59Proof??null,officer:impoundOfficer.root.visible,modal:!el('impoundModal').hidden,ended:trip.ended,outcome:c?.r65Outcome,units,locked:!!trip.flags.trapped,engine:state.engine,frame:r35Enforcement.frame(state)?.key,contactCount:units.filter(u=>u.d>=-.22&&u.d<=1e-5).length,blocked:c?.r67Blocked,round:c?.round,cpuStepPeak:window.r80StepPeak,cpuSlowSteps:window.r80SlowSteps,terminal:c?.r56Terminal?{id:c.r56Terminal.id,age:c.r56Terminal.age}:null};};
 window.advance80=(route,dir,strategy,n=10,live=false)=>{let rows=[];for(let i=0;i<n&&!trip.ended;i++){
   const s=state,c=trip.flags.r35Case;let d=dir;let axis=0,goal=9.7;
   let cur=route==='bridge'||route==='southB'?s.s:route==='loop'?loopR26.project(s.x,s.s)?.m:-s.x;
   const f={key:route,dir,lo:route==='bridge'?-12.56:route==='city'?16:route==='hill'?145:route==='southB'?206:0,hi:route==='bridge'?259.5:route==='city'?143:route==='hill'?911:route==='southB'?270:loopR26.length};
   const now=trip.time;let reverse=false,stop=false;
   if(strategy==='uturn'){
    if(!window.r80Turn&&now>7)window.r80Turn={phase:'brake',a:s.a,dir};
    if(window.r80Turn){const u=window.r80Turn;if(u.phase==='brake'){stop=true;if(abs(s.v)<.15)u.phase='turn';}
     else if(u.phase==='turn'){goal=3.0;axis=1;if(abs(angleDiff(s.a,u.a))>2.65)u.phase='return';}
     if(u.phase==='return'){dir=-u.dir;f.dir=dir;goal=8.5;}
    }
   }
   if(strategy==='reverse'&&now>10&&now<18){reverse=true;}
   if(strategy==='zigzag'&&now>8&&now<22){axis=Math.sin(now*1.7)*.64;}
   if(strategy==='wait'&&now>7)stop=true;
   if(strategy==='reverse'&&now>18&&now<20)stop=true;
   if(strategy==='reverse'&&now>20)reverse=false;
   if(strategy==='hard'&&now>10)goal=16;
   if(strategy==='fuel'&&now>7){trip.fuel=0;trip.amount=0;}
   if(strategy==='parking'&&now>7)stop=true;
   if(reverse){goal=4.7;s.gear=-1;}else if(s.v>-.15)s.gear=1;
   if(strategy==='parking'&&now>7&&abs(s.v)<.08){s.gear=0;s.hand=true;}
   const look=7;
   const q=r35Enforcement.pose(f,cur+(reverse?-dir:dir)*look,0);
   const target=reverse?Math.atan2(q.x-s.x,s.s-q.s):Math.atan2(s.x-q.x,q.s-s.s);
   // When clamped at the road end, keep orientation instead of spinning.
   if(window.r80Turn?.phase!=='turn'&&Math.hypot(q.x-s.x,q.s-s.s)>1.3)axis+=sat(angleDiff(target,s.a)*4,-.98,.98)*(reverse?-1:1);
   if(now>60)stop=true;
   touchDrive.axis=sat(axis,-1,1);
   keys={KeyW:!stop&&Math.abs(s.v)<goal,KeyS:stop||Math.abs(s.v)>goal+.4};touchDrive.gas=!!keys.KeyW;touchDrive.brake=!!keys.KeyS;
   const begin=performance.now();step(.05);const ms=performance.now()-begin;window.r80StepPeak=Math.max(window.r80StepPeak,ms);if(ms>50)window.r80SlowSteps++;
   if(live&&i===n-1){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.50);r28Nature.update(state);}
   if(i===n-1||trip.ended)rows.push(capture80());
   }return rows.at(-1)||capture80();};
 }""")
 print('MAP',p.evaluate("()=>({len:loopR26.length,commerces:loopR26.commercialRanges})"),flush=True)
 cases=[
 ('river-gate','bridge',82,-1,'hard'),('river-reverse','bridge',82,-1,'reverse'),
 ('bridge-north','bridge',65,1,'hard'),('bridge-wait','bridge',95,1,'wait'),
 ('city-east','city',35,1,'hard'),('city-west','city',105,-1,'hard'),
 ('hill-west','hill',180,1,'hard'),('hill-east','hill',830,-1,'hard'),
 ('hill-wait','hill',430,1,'wait'),('peak','hill',860,1,'hard'),
 ('southB','southB',257,-1,'hard'),('southB-return','southB',224,1,'reverse'),
 ('ninen-east','loop',90,1,'hard'),('ninen-west','loop',260,-1,'hard'),
 ('sannen-east','loop',520,1,'hard'),('sannen-west','loop',690,-1,'hard'),
 ('loop-b','loop',125,-1,'reverse'),('loop-a','loop',665,1,'hard'),
 ('loop-zigzag','loop',360,1,'zigzag'),('loop-wait','loop',415,-1,'wait'),
 ('mall-east','city',48,1,'wait'),('gion-return','hill',172,-1,'reverse'),('coin-wait','hill',240,1,'wait'),
 ('garden-turn','hill',462,1,'uturn'),('bamboo-turn','hill',557,-1,'uturn'),('hachiman-wait','hill',630,1,'wait'),
 ('A-south','bridge',213,-1,'reverse'),('A-north-return','loop',795,1,'reverse'),('B-east-turn','hill',695,1,'uturn'),('B-north-turn','loop',47,-1,'uturn'),
 ('river-fuel','bridge',82,-1,'fuel'),('garden-fuel','hill',462,1,'fuel'),('ninen-park','loop',140,1,'parking'),('bamboo-park','hill',550,1,'parking'),
 ]
 results={}
 names=os.getenv('KYOTO_CASES','').split(',')
 for name,route,m,dir,strategy in cases:
  if names!=[''] and name not in names:continue
  init=p.evaluate('v=>init80(...v)',[route,m,dir,8,LIVE])
  if not init['fit']:raise AssertionError(('INVALID',name,init))
  trace=[];scene_shot=False
  for i in range(220):
   row=p.evaluate('v=>advance80(...v)',[route,dir,strategy,10,LIVE]);trace.append(row)
   if i%30==0:print('tick',name,i,round(row['t'],1),round(row['v'],2),row['stage'],row['contactCount'],row['kind'],[(u['id'],round(u['range'],1)) for u in row['units']],flush=True)
   if not scene_shot and row['stage']=='review' and row['officer'] and (name in os.getenv('KYOTO_SHOTS','').split(',')):
    p.evaluate("()=>{external=true;syncModels(0);render()}");p.screenshot(path=str(D/(name+'-scene.png')),timeout=120000);scene_shot=True
   if row['ended']:break
  out=trace[-1];results[name]={'init':init,'route':route,'strategy':strategy,'trace':trace,'out':out}
  print('RESULT', name, out['t'],out['stage'],out['ended'],out['x'],out['s'],out['v'],out['kind'],out['contactCount'],[(u['id'],round(u['range'],1),round(u['d'],2)) for u in out['units']],flush=True)
  (D/'results.json').write_text(json.dumps({'cases':results,'errors':errors},indent=1,ensure_ascii=False))
  if (os.getenv('KYOTO_SHOTS')=='1' or name in os.getenv('KYOTO_SHOTS','').split(',')) and out['stage']=='detained':
   p.evaluate("()=>{external=true;syncModels(0);render()}")
   p.screenshot(path=str(D/(name+'-end.png')),timeout=120000)
  if errors:print('ERRORS',errors,flush=True)
 b.close()
 if STRICT:
  assert not errors,errors
  for name,entry in results.items():
   out=entry['out'];trace=entry['trace']
   assert out['ended'],(name,'no conclusion',out)
   assert all(not row['locked'] for row in trace),(name,'input frozen')
   assert all(u['d']<=.00002 for row in trace for u in row['units']),(name,'patrol penetration')
   if out['stage']=='detained':
    assert out['modal'] and out['proof'] and out['proof']['contacts'] and out['officer'] and out['arrived'] is not None,(name,'settlement lacks actual officer / proof',out)
   else:assert out['outcome']=='escaped' and not out['units'],(name,'unrecognized ending',out)

