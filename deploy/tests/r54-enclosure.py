"""R54 real in-game physical front/rear enclosure. Actual game entry + real collision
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
    rows.push({t:trip.time,x:state.x,s:state.s,v:state.v,contact:state.contact,depth:carContactDepth(state,ai),fit:roadFits(state),crash:trip.flags.r52Crash?.phase||null,stage:c?.stage||null,order:!!c?.stopOrder,gas:state.gas,brake:state.brake,askedGas:touchDrive.gas,officer:impoundOfficer.root.visible,main:a,dist:a?Math.hypot(a.x-state.x,a.s-state.s):null,policeDepth:a?carContactDepth(state,a):0,supportDepth:u?carContactDepth(state,u):0,support:!!u,pressure:c?.contest?.pressure??0,boxed:!!c?.r54Boxed,trapped:!!trip.flags.trapped,frontGap:c?.r49Front?.lastGap??null,rearGap:c?.r49Front?.rearGap??null,frontPhase:c?.r49Front?.front?.phase||null,rearPhase:c?.r49Front?.rear?.phase||null,rows:trip.infractions.map(r=>r.code)});
    if(state.contact&&!trip.flags.r52Crash&&goal===0){} 
  }
  keys={};touchDrive.gas=false;touchDrive.axis=0;return rows;
 };}""")
 def shot(name):
  p.evaluate("""()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}""")
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
  return p.evaluate("r40PoliceVisual.stats()")

 setup=p.evaluate("r52Setup()")
 assert setup['fit'] and setup['contact']<=0,setup
 trace=[];levels=[];shots=[];pursuit=[];finalShots=set();blocked=None
 for i in range(10):
  z=p.evaluate("r52Drive(2,false,0)");trace+=z
  if any(r['crash'] for r in z):break
 assert any(r['contact'] and r['crash'] for r in trace)
 for i in range(220):
  z=p.evaluate("r52Drive(8,false,%s,%s)"%(-.85 if i<3 else 0,54 if i<16 else 44))
  if not z:break
  trace+=z;r=z[-1]
  info=p.evaluate("""()=>{let c=trip.flags.r35Case;return {heat:trip.flags.r38Pursuit?.level||0,round:c?.round||0,ready:r35Enforcement.rallyAvailable(c),phase:c?.stage,pressure:c?.contest?.pressure||0,btn:!document.querySelector('#r47ContestAction').hidden,done:!!trip.ended,rows:trip.infractions.map(q=>q.code)}}""")
  if not levels or levels[-1]!=info['heat']:levels.append(info['heat']);print('LEVEL',r['t'],info,flush=True)
  if info['ready'] and len(shots)<2:
   before=info
   shot('challenge-ready-'+str(len(shots)+1))
   # Actual dedicated UI click, no call to rally() or assignment of case fields.
   p.locator('#r47ContestAction').click(timeout=15000)
   after=p.evaluate("""()=>({heat:trip.flags.r38Pursuit.level,round:trip.flags.r35Case.round,stage:trip.flags.r35Case.stage,escapes:trip.flags.r38Pursuit.escapes,rallies:trip.flags.r38Pursuit.rallies})""")
   assert after['stage']=='search' and after['rallies']==len(shots)+1,after
   print('ACTUAL BUTTON',before,after,flush=True);shots.append(after)
   shot('challenge-wave-'+str(len(shots)))
  if i%10==0:print('STEP',i,r['t'],r['stage'],r['dist'],r['v']*3.6,info,'boxed',r['boxed'],r['frontPhase'],r['rearPhase'],r['frontGap'],r['rearGap'],flush=True)
  if info['round']>len(pursuit) and info['phase'] not in ('search',None):
   pursuit.append(info['round']);shot('recontact-round-'+str(info['round']))
  if info['done']:
   shot('level5-verdict');break
  if len(shots)==2 and info['round']>=3 and info['phase'] not in ('search',None): 
   if 'live' not in finalShots:shot('level5-live');finalShots.add('live')
   if r['stage']=='front-lock' and 'plan' not in finalShots:shot('enclosure-forming');finalShots.add('plan')
   if r['boxed'] and 'stop' not in finalShots:
    shot('level5-stop');finalShots.add('stop')
    # Test all directional controls only after both physical bodies arrive.
    before=p.evaluate("""()=>({x:state.x,s:state.s,a:state.a,t:state.time,gear:state.gear,front:trip.flags.r35Case.r49Front.lastGap,rear:trip.flags.r35Case.r49Front.rearGap})""")
    p.keyboard.down('KeyW');p.keyboard.down('KeyA');p.evaluate('advance(.35)');p.keyboard.up('KeyA');p.keyboard.up('KeyW')
    p.keyboard.press('KeyR');p.keyboard.down('KeyW');p.keyboard.down('KeyD');p.evaluate('advance(.35)');p.keyboard.up('KeyD');p.keyboard.up('KeyW')
    after=p.evaluate("""()=>({x:state.x,s:state.s,a:state.a,t:state.time,gear:state.gear,trapped:trip.flags.trapped})""")
    blocked={'before':before,'after':after}
    print('ENCLOSURE INPUT',blocked,flush=True)
    assert abs(before['x']-after['x'])<.01 and abs(before['s']-after['s'])<.01 and abs(before['a']-after['a'])<.01 and after['t']>before['t']+.2,blocked
   if r['stage']=='review' and r['officer'] and p.evaluate('trip.flags.r35Case.reviewAge>3.2') and 'officer' not in finalShots:shot('level5-officer');finalShots.add('officer')
 result=p.evaluate("""()=>({case:trip.flags.r35Case,stats:trip.flags.r38Pursuit,rows:trip.infractions,challenge:trip.flags.r54ChallengeEvents||[],ended:trip.ended})""")
 (D/'wave-results.json').write_text(json.dumps({'levels':levels,'clicks':shots,'rounds':pursuit,'result':result,'trace':trace,'blocked':blocked,'errors':errs},ensure_ascii=False,indent=2))
 print('WAVE RESULT',levels,shots,pursuit,result['stats'],errs,flush=True)
 assert len(shots)==2 and shots[1]['heat']==5 and result['stats']['reacquisitions']>=2 and result['case']['round']>=3 and result['ended'] and result['stats']['r54Boxed']>=1 and blocked
 assert not [r for r in result['rows'] if r['code'] in ['escape','refusal','unresolved']] and len([r for r in result['challenge'] if r['code']=='escape'])==2 and not errs
 assert all(r['fit'] and r['policeDepth']<1e-5 and r['supportDepth']<1e-5 for r in trace)
 assert not any(r['trapped'] and not r['boxed'] for r in trace)
 b.close()
