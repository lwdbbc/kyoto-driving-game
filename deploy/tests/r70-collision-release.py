"""Controlled actual game collision and inspection/release, not iPhone Safari."""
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
   const lateral=window.r70Lateral??0;
   z.x+=lateral*cos(z.a);z.s+=lateral*sin(z.a);
   Object.assign(state,q,{v:speed/3.6,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true});
   Object.assign(ai,z,{d:999,v:0,gone:false,stopped:true,departing:false});
   driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};for(const w of walkers)w.person.root.visible=false;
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
    rows.push({t:trip.time,x:state.x,s:state.s,v:state.v,contact:state.contact,depth:carContactDepth(state,ai),fit:roadFits(state),crash:trip.flags.r52Crash?.phase||null,stage:c?.stage||null,order:!!c?.stopOrder,gas:state.gas,brake:state.brake,askedGas:touchDrive.gas,officer:impoundOfficer.root.visible,reading:!!impoundOfficer.citationPad?.visible,main:a,dist:a?Math.hypot(a.x-state.x,a.s-state.s):null,policeDepth:a?carContactDepth(state,a):0,supportDepth:u?carContactDepth(state,u):0,support:!!u,extra:!!r35Enforcement.r62ExtraPose(),flight:!!c?.r65Chasing,pressure:c?.contest?.pressure??0,rows:trip.infractions.map(r=>r.code)});
    if(state.contact&&!trip.flags.r52Crash&&goal===0){} 
  }
  keys={};touchDrive.gas=false;touchDrive.axis=0;return rows;
 };}""")
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')=='1':return
  p.evaluate("""()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}""")
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
  return p.evaluate("r40PoliceVisual.stats()")

 def status():
  return p.evaluate("""()=>({rows:trip.infractions,crash:trip.flags.r52Crash||null,case:trip.flags.r35Case||null,stage:trip.flags.r35Case?.stage,ended:trip.ended,engine:state.engine,officer:impoundOfficer.root.visible,police:impoundScene.active,modal:!document.getElementById('impoundModal').hidden,amount:trip.amount,ledger:trip.ledger,log:trip.log,notice:document.getElementById('notice').textContent})""")
 results={}
 for name,speed,lateral in [('rear-end',18,0),('offset-rear-end',30,1.72)]:
  p.evaluate('x=>window.r70Lateral=x',lateral);setup=p.evaluate('r52Setup("standard",%s)'%speed)
  assert setup['fit'] and setup['contact']<=0
  for _ in range(30):
   rows=p.evaluate('r52Drive(2,false,0,35)')
   if status()['crash']:break
  q=status();print('CONTACT',name,q['rows'],flush=True)
  assert q['crash'] and q['rows'][0]['actualImpact'] and q['rows'][0]['cause']=='vehicle'
  before=q['amount'];recorded=q['rows'][0]['amount']+q['rows'][0]['deposit']
  seen_officer=False;seen_police=False;seen_read=False
  for _ in range(100):
   rows=p.evaluate('r52Drive(10,true,0)')
   if not rows:break
   assert all(not r['support'] and not r['extra'] and not r['flight'] for r in rows),rows
   if any(r['officer'] for r in rows):seen_officer=True
   if any(r['main'] for r in rows):seen_police=True
   if any(r['officer'] and r['reading'] for r in rows) and not seen_read:
    seen_read=True;shot(name+'-officer')
   q=status()
   if q['stage']=='released' or q['ended']:break
  q=status();print('REVIEW',name,q['stage'],q['ended'],q['rows'],q['notice'],flush=True)
  assert seen_officer and seen_police and seen_read and not q['ended'] and not q['modal'] and not q['police'] and q['engine'] and q['stage']=='released' and q['crash']['phase']=='resolved', q
  assert q['rows'][0]['r70Decision'] and q['rows'][0]['r70ReviewedAt']>0 and q['amount']==before and len(q['rows'])==1 and q['ledger'][0]['amount']+q['ledger'][0]['deposit']==recorded
  if name=='rear-end':assert q['rows'][0]['r70Decision']=='本车追尾责任',q
  shot(name+'-released')
  text=p.evaluate("()=>{openReport();journalTab('traffic');return document.getElementById('logContent').textContent;}")
  assert q['rows'][0]['r70Decision'] in text,text
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   p.evaluate("()=>document.getElementById('logContent').querySelector('tbody tr')?.scrollIntoView({block:'center'})")
   p.screenshot(path=str(D/(name+'-responsibility-log.png')),timeout=120000)
  p.evaluate("document.getElementById('journal').close()")
  p.wait_for_function('!paused',timeout=10000)

  moved=p.evaluate("""()=>{const at={x:state.x,s:state.s};state.gear=-1;keys={KeyW:true};touchDrive.gas=true;for(let i=0;i<40;i++)step(.05);keys={};touchDrive.gas=false;return {distance:Math.hypot(state.x-at.x,state.s-at.s),v:state.v,active:r35Enforcement.activeChase(),ended:trip.ended}}""")
  print('CONTINUED',moved,flush=True);assert moved['distance']>.3 and not moved['active'] and not moved['ended']
  results[name]={'status':q,'continued':moved}
 # Live registered fixture and road-edge collision, without fabricating an offence.
 p.evaluate('r52Setup("standard",18)')
 fixture=p.evaluate("""()=>{let candidates=[];for(const o of r45Solid.records){if(Math.abs(o.y-(gradeY(-o.x)+garageDepth(-o.x,o.s)))>1)continue;
 for(let ai=0;ai<24;ai++){const a=ai*Math.PI/12,extent=o.w>0&&o.d>0?(Math.abs(Math.cos(a-o.a))*o.d+Math.abs(Math.sin(a-o.a))*o.w)/2:o.r,front=2.42+extent;
 if(!Number.isFinite(front))continue;const pose=f=>({x:o.x+sin(a)*f,s:o.s-cos(a)*f,a}),near=pose(front-.20),start=pose(front+1);
 if(!roadFits(start)||!roadFits(near)||fixtureContactDepth(start,o)>0||fixtureContactDepth(near,o)<.05)continue;
 if(r45Solid.near(start.x,start.s,gradeY(-start.x)+garageDepth(-start.x,start.s),5).some(c=>c!==o&&fixtureContactDepth(start,c)>0))continue;
 candidates.push({o,start});break;}}
 return candidates.find(q=>q.o.w>0&&q.o.d>0&&q.o.kind!=='building')||candidates[0]||null;}""")
 print('FIXTURE',fixture,flush=True);assert fixture
 p.evaluate("""q=>{reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;Object.assign(state,q.start,{v:3,go:true,gear:1,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};for(const w of walkers)w.person.root.visible=false;positionCar(player,state.x,state.s,state.a);syncModels(0)}""",fixture)
 for i in range(25):
  p.evaluate("""()=>{keys={KeyW:true};touchDrive.gas=true;step(.05);keys={};touchDrive.gas=false;}""")
  if status()['rows']:break
 q=status();print('FIXTURE CONTACT',q,flush=True);assert len(q['rows'])==1 and q['rows'][0]['code']=='hit' and not q['rows'][0].get('actualImpact') and not q['crash'] and not q['case'] and not q['police'] and not q['ended']
 assert q['rows'][0]['amount']+q['rows'][0]['deposit']>0
 shot('fixture-repair-only')
 p.evaluate("""()=>{keys={KeyS:true};for(let i=0;i<160;i++)step(.05);keys={}}""");q2=status();assert not q2['case'] and not q2['police'] and not q2['ended']
 results['fixture']={'fixture':fixture,'status':q,'after':q2}

 # Actual road-envelope contact (no traffic body in requested path).
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);const q=loopR26.point(loopR26.project(-680,318).m);let edgeStart=null;for(let a=0;a<PI*2;a+=PI/12){const y={...q,a};if(!roadFits(y))continue;let bad=null;for(let d=.2;d<7;d+=.2){const z={x:y.x-d*sin(a),s:y.s+d*cos(a),a};if(!roadFits(z)){bad=d;break;}}if(bad&&bad>1.3){edgeStart={...y};break;}}if(!edgeStart)throw Error('no road-edge test pose');Object.assign(state,edgeStart,{v:4,go:true,gear:1,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};for(const w of walkers)w.person.root.visible=false;positionCar(player,state.x,state.s,state.a);syncModels(0)}""")
 for _ in range(80):
  p.evaluate("""()=>{keys={KeyW:true};touchDrive.gas=true;step(.05);keys={};touchDrive.gas=false}""")
  if status()['rows']:break
 q=status();print('ROAD EDGE',q['rows'],q['police'],flush=True);assert len(q['rows'])==1 and not q['rows'][0].get('actualImpact') and not q['case'] and not q['police'] and not q['ended']
 results['road-edge']=q
 # Serious actual vehicle-incident departure still owns the original
 # pursuit case and finishes with an actual inspection and settlement.
 p.evaluate('window.r70Lateral=1.72;r52Setup("standard",37)')
 for _ in range(15):
  p.evaluate('r52Drive(2,false,0)')
  if status()['crash']:break
 assert status()['crash']
 for i in range(75):
  p.evaluate('r52Drive(10,false,%s,54)'%(-1.65 if i<7 else 0))
  q=status()
  if q['crash']['phase']=='fled':break
 assert q['crash']['phase']=='fled' and any(r['code']=='hitAndRun' and r.get('plotEvidence') for r in q['rows'])
 for _ in range(100):
  p.evaluate('r52Drive(10,true,0)')
  q=status()
  if q['ended']:break
 print('VEHICLE DEPARTURE',q['stage'],q['ended'],q['modal'],flush=True)
 # R77: this fixture merely applies brakes after departure; it does not
 # guarantee a physical police enclosure. A stationary open-lane player
 # must not automatically be captured. If the actual patrols do enclose
 # the car, a completed boxed review is still a valid pursued result.
 if q['ended']:
  assert q['modal'] and q['stage']=='detained' and q['case']['r65Outcome']=='pursued' and q['case']['r65ReviewKind']=='boxed' and q['case']['r59Proof']['contacts'],q
 else:
  assert not q['modal'] and not (q['stage']=='review' and q['case']['r65ReviewKind']!='boxed'),q
  # R80: the original 50-second brake window can land during an
  # actual boxed review rather than before it. Exercise the accelerator
  # against that live enclosure for the rest of the officer animation.
  # An open lane still MUST permit meaningful actual driving.
  p.evaluate("window.r80ResumeAt={x:state.x,s:state.s}")
  for _ in range(30):
   p.evaluate('r52Drive(10,false,0)')
   q=status()
   continued=p.evaluate("()=>({distance:Math.hypot(state.x-r80ResumeAt.x,state.s-r80ResumeAt.s),v:state.v,ended:trip.ended,closed:!!r35Enforcement.physicalClosure(state,trip.flags.r35Case),trapped:!!trip.flags.trapped,officer:impoundOfficer.root.visible,arrived:trip.flags.r35Case?.r61ArrivedAt??null})")
   assert not continued['trapped'],continued
   if q['ended'] or continued['distance']>.3:break
  print('VEHICLE DEPARTURE live input/result',continued,flush=True)
  if q['ended']:
   assert q['modal'] and q['stage']=='detained' and q['case']['r65Outcome']=='pursued' and q['case']['r65ReviewKind']=='boxed' and q['case']['r59Proof']['contacts'] and continued['officer'] and continued['arrived'] is not None,q
  else:assert continued['distance']>.3 and not continued['ended'],continued
  q['continued']=continued
 results['vehicle-departure']=q
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 assert not errs,errs
 b.close()
