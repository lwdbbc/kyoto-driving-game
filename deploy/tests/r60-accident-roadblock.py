"""R60 fictional accident-departure cross-road encounter regression. Actual game entry + real collision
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
    rows.push({t:trip.time,x:state.x,s:state.s,v:state.v,contact:state.contact,depth:carContactDepth(state,ai),fit:roadFits(state),crash:trip.flags.r52Crash?.phase||null,stage:c?.stage||null,order:!!c?.stopOrder,gas:state.gas,brake:state.brake,askedGas:touchDrive.gas,steer:state.steer,gear:state.gear,trapped:!!trip.flags.trapped,boxed:!!c?.r54Boxed,closure:c?r35Enforcement.physicalClosure(state,c):false,reviewClosure:c?r35Enforcement.physicalClosure(state,c,true):false,officer:impoundOfficer.root.visible,main:a,dist:a?Math.hypot(a.x-state.x,a.s-state.s):null,policeDepth:a?carContactDepth(state,a):0,supportDepth:u?carContactDepth(state,u):0,support:!!u,supportCar:u?{x:u.x,s:u.s,a:u.a,v:u.v,role:u.role,forward:(u.s-state.s)*cos(state.a)-(u.x-state.x)*sin(state.a),angle:abs(angleDiff(u.a,state.a))}:null,blockAt:c?.r60BlockAt??null,reading:!!impoundOfficer.citationPad?.visible,pressure:c?.contest?.pressure??0,rows:trip.infractions.map(r=>r.code)});
    if(state.contact&&!trip.flags.r52Crash&&goal===0){} 
  }
  keys={};touchDrive.gas=false;touchDrive.axis=0;return rows;
 };}""")
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')=='1':return {}
  p.evaluate("""()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}""")
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
  return p.evaluate("r40PoliceVisual.stats()")
 setup=p.evaluate("r52Setup()")
 print('SETUP',setup,flush=True);assert setup['fit'] and setup['contact']<=0,setup
 trace=[];seen=set();pictures={};boxed_inputs=None
 for i in range(10):
  z=p.evaluate("r52Drive(2,false,0)")
  trace+=z;print('IMPACT',i,z[-1],flush=True)
  if any(r['crash'] for r in z):
   break
 assert any(r['contact'] and r['crash'] for r in trace),trace
 # The player explicitly drives further rather than waiting for inspection.
 for i in range(260):
  # Slight lateral steer to free the initial grazing contact. After that
  # drive the same real road center and let the actual patrol act.
  z=p.evaluate("r52Drive(10,false,%s,%s)"%(-.85 if i<3 else 0,54))
  if not z:break
  trace+=z;r=z[-1]
  print('DRIVE',i,round(r['t'],2),round(r['v']*3.6,1),r['crash'],r['stage'],r['dist'],r['support'],r['order'],r['officer'],flush=True)
  for key,condition in [('roadblock',r['supportCar'] and r['supportCar']['role']=='r60-cross' and r['supportCar']['forward']>10),('front_contact',r['supportCar'] and r['supportCar']['role']=='r60-cross' and r['supportDepth']>=-.018),('officer',r['officer'] and r['stage']=='review' and r['reading'])]:
   if condition and key not in seen:
    seen.add(key);pictures[key]=shot('02-'+key)
  if r['boxed'] and not boxed_inputs and not p.evaluate('!!trip.ended'):
   before=p.evaluate('({x:state.x,s:state.s,a:state.a,gear:state.gear,t:trip.time})')
   # Real keyboard shift and steering remain active; bodies are the
   # obstacle. Check that the engine receives acceleration in BOTH gears.
   p.keyboard.down('KeyW');p.keyboard.down('KeyA');p.evaluate('advance(.55)')
   forward=p.evaluate('({x:state.x,s:state.s,a:state.a,gear:state.gear,gas:state.gas,brake:state.brake,steer:state.steer,contact:state.contact,alive:!trip.ended,locked:!!trip.flags.trapped})')
   p.keyboard.up('KeyA');p.keyboard.up('KeyW');p.keyboard.press('KeyR')
   p.keyboard.down('KeyW');p.keyboard.down('KeyD');p.evaluate('advance(.75)')
   reverse=p.evaluate('({x:state.x,s:state.s,a:state.a,gear:state.gear,gas:state.gas,brake:state.brake,steer:state.steer,contact:state.contact,alive:!trip.ended,locked:!!trip.flags.trapped})')
   p.keyboard.up('KeyD');p.keyboard.up('KeyW');p.keyboard.press('KeyR')
   boxed_inputs={'before':before,'forward':forward,'reverse':reverse}
   print('BOXED INPUTS',boxed_inputs,flush=True)
   for q in (forward,reverse):
    assert q['gas']>.9 and q['brake']<.01 and q['contact'] and q['alive'] and not q['locked'],q
    assert (q['x']-before['x'])**2+(q['s']-before['s'])**2<.0025 and abs(q['a']-before['a'])<.03,q
   assert forward['gear']==1 and reverse['gear']==-1 and forward['steer']>.1 and reverse['steer']<-.1
   pictures['blocked']=shot('02-physical-inputs')
  if p.evaluate('!!trip.ended'):pictures['ending']=shot('03-ending');break
 out=p.evaluate("({stats:trip.flags.r38Pursuit,crash:trip.flags.r52Crash,case:trip.flags.r35Case,infractions:trip.infractions,ending:trip.ended,text:document.getElementById('impoundGrid').textContent})")
 result={'setup':setup,'trace':trace,'game':out,'pictures':pictures,'boxed_inputs':boxed_inputs,'errors':errs}
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 print('RESULT',seen,out,errs,flush=True)
 assert not errs and out['stats']['accidents']==1 and out['stats']['accidentFled']==1
 assert len([r for r in out['infractions'] if r['code']=='hitAndRun'])==1 and out['ending'] and out['stats']['r54Boxed']==1
 assert not out['crash'].get('clearB') or out['crash'].get('clearBExit') and out['crash']['travel']>14
 assert boxed_inputs and not any(r['trapped'] for r in trace)
 blockers=[r for r in trace if r['supportCar'] and r['supportCar']['role']=='r60-cross']
 assert blockers and blockers[0]['t']-out['crash']['fledAt']<2.0, (blockers[:1],out['crash'])
 assert blockers[0]['supportCar']['forward']>25 and 1.25<blockers[0]['supportCar']['angle']<1.9,blockers[0]
 assert any(r['supportDepth']>=-.018 and r['supportCar']['role']=='r60-cross' and r['gas']>.8 for r in blockers)
 # R61 distinguishes centimeter contact clearance from a usable driving path.
 assert any((r['closure'] or r['reviewClosure']) and r['reading'] for r in trace),trace[-1]
 ui=p.evaluate("({hidden:document.getElementById('r47Contest').hidden,metricText:document.getElementById('r47ContestDetail').textContent,modal:!document.getElementById('impoundModal').hidden,verdict:document.getElementById('impoundModal').textContent})")
 assert ui['hidden'] and not ui['metricText'] and ui['modal'] and '游戏判决' in ui['verdict'] and '违章行为统计' in ui['verdict']
 result['ui']=ui
 assert any(r['boxed'] and (r['closure'] or r['reviewClosure']) and r['askedGas'] and r['gas']>.8 and r['brake']<.01 for r in trace)
 assert any(r['stage']=='review' and abs(r['v'])<.12 and r['officer'] for r in trace)
 assert all(r['fit'] and r['policeDepth']<1e-5 and r['supportDepth']<1e-5 for r in trace)
 # A separate genuinely minor physical contact must not spawn police.
 p.evaluate("r52Setup('standard',10)")
 minor=p.evaluate("r52Drive(24,false,0)")
 minorResult=p.evaluate("({rows:trip.infractions,crash:trip.flags.r52Crash||null,pending:trip.flags.r38Pursuit?.pending||null})");print('MINOR',minorResult,flush=True)
 assert len(minorResult['rows'])==1 and minorResult['rows'][0]['severity']=='minor' and not minorResult['crash'] and not minorResult['pending']
 p.evaluate("r52Setup('standard',37,-615)");p.evaluate("r52Drive(4,false,0)")
 assert p.evaluate('!!trip.flags.r52Crash')
 for i in range(90):
  p.evaluate("r52Drive(10,true,-.85)")
  if p.evaluate('trip.flags.r35Case?.done||!!trip.ended'):break
 coop=p.evaluate("({rows:trip.infractions,crash:trip.flags.r52Crash||null,stats:trip.flags.r38Pursuit,stage:trip.flags.r35Case?.stage,ended:trip.ended})")
 print('COOPERATE',coop,flush=True)
 result.update(minor=minorResult,cooperate=coop);(D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 assert not coop['ended'] and coop['stage']=='released' and coop['stats']['accidentCooperated']==1 and all(r['code']!='hitAndRun' for r in coop['rows'])
 b.close()
