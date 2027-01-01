"""R85 controlled A intersection pedestrian impact + real responding patrol
at reproducing initial rear position. No injected offense or outcome.
Drive actual pedals after stage setup; record visible officer/casualty/outcome.
R92: cooperate really presses brake before casualty clearance; departure now
qualifies after measured 3m, so an officer need not arrive first in flight.
Desktop Chromium mobile viewport, not iPhone."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']); D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True)
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.setup85=(dir=1)=>{
  modeChoice='standard';reset(false);start();setAssist(false,true);external=true;
  driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};loopR26.updateTraffic=()=>{};updateExtraTraffic=()=>{};hillMeetR24.update=()=>{};
  Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
  for(const w of walkers){w.person.root.visible=false;w.crossing=false;w.wx=9999;w.ws=9999;}
  const x=-2.05*dir,s=dir>0?220:244,a=dir>0?0:PI;
  Object.assign(state,{x,s,a,v:4,clock:25,unit:-9999,oncoming:-9999,passPending:true,engine:true,gear:1,go:true,hand:false,returning:true});
  const root=walkers[0].person.root;root.visible=true;root.position.set(x,.03,-(s+dir*4.3));root.rotation.y=PI/2;
  positionCar(player,x,s,a);keys={KeyW:true};touchDrive.gas=true;
  for(let i=0;i<120&&!trip.infractions.some(r=>r.code==='pedestrianHit');i++)step(.025);
  keys={};touchDrive.gas=false;
  return {fit:roadFits(state),body:r62Incident.body(state),rows:trip.infractions.map(r=>r.code),case:!!trip.flags.r35Case,player:{x:state.x,s:state.s,a:state.a},patrol:impoundScene.active};
 };
 window.wedge85=()=>{
  // Reproduce the real-device close rear patrol from the actual dispatched
  // vehicle. The game collision roster stays live before and after setup.
  const c=trip.flags.r35Case,p=state;
  if(!c||!impoundScene.active)throw Error('missing actual responding patrol');
  const gap=2.42+r74PoliceSize.halfL+.03;
  Object.assign(impoundScene,{x:p.x+gap*sin(p.a),s:p.s-gap*cos(p.a),a:p.a,v:0});
  positionCar(impoundCar,impoundScene.x,impoundScene.s,impoundScene.a);impoundCar.root.visible=true;
  return carContactDepth(p,r74Fleet(p).find(o=>o.key==='primary').c);
 };
 window.snap85=()=>{const c=trip.flags.r35Case,p=state;
  return {t:trip.time,x:p.x,s:p.s,v:p.v,contact:p.r54ContactKind,stage:c?.stage,kind:c?.r65ReviewKind,still:c?.r80Still,flight:!!c?.r65Chasing,body:!!r62Incident.body(p),officer:impoundOfficer.root.visible,arrived:c?.r61ArrivedAt??null,review:c?.review,raised:r62Incident.driverOutside(),done:!!c?.done,ended:trip.ended,modal:!el('impoundModal').hidden,crash:trip.flags.r52Crash?.phase,ledger:trip.infractions.map(r=>r.code),locked:!!trip.flags.trapped,fit:roadFits(p)};
 };
 window.run85=(n=10,control='gas')=>{for(let i=0;i<n&&!trip.ended&&!trip.flags.r35Case?.done;i++){
  keys={KeyW:control==='gas'||control==='reverse',KeyS:control==='stop'};touchDrive.gas=!!keys.KeyW;touchDrive.brake=!!keys.KeyS;
  if(control==='reverse'&&Math.abs(state.v)<.15)state.gear=-1;
  step(.05);
 }return snap85()};
 }""")
 def shot(n):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   p.evaluate("()=>{external=true;syncModels(0);render()}")
   p.screenshot(path=str(D/(n+'.png')),timeout=120000)
 results={}
 for direction,policy in [(1,'depart'),(-1,'depart'),(1,'cooperate'),(-1,'cooperate')]:
  tag=str(direction)+'-'+policy
  initial=p.evaluate('setup85(%s)'%direction);print('IMPACT',direction,initial,flush=True)
  assert initial['fit'] and initial['body'] and initial['rows'].count('pedestrianHit')==1 and initial['patrol']
  print('rear contact',p.evaluate('wedge85()'),flush=True)
  shot('A-impact-'+tag)
  trace=[];seen=False;cleared=False
  for i in range(110):
   q=p.evaluate("run85(10,'%s')"%('stop' if policy=='cooperate' and (seen or i>=4) else 'gas'));trace.append(q)
   if i%5==0:print('STATE',direction,i,q,flush=True)
   if q['officer'] and not seen:seen=True;shot('A-officer-'+tag)
   if not q['body'] and not cleared:cleared=True;shot('A-clear-'+tag)
   if q['done'] or q['ended'] or q['flight']:break
  shot('A-final-'+tag)
  results[tag]={'initial':initial,'trace':trace}
  # If the scene genuinely frees the driver and they depart, confirmed
  # flight is allowed; otherwise the ordinary inspection must finish.
  if policy=='cooperate':
   assert q['done'] and q['stage']=='released' and q['crash']=='resolved' and not q['flight'] and not q['ended'],q
   assert any(x['arrived'] is not None for x in trace),trace
  else:
   assert q['flight'] and not q['ended'],q
   assert abs(q['s']-initial['player']['s'])>3,q
  if policy=='cooperate':assert seen,q
  assert cleared and all(r['fit'] and not r['locked'] for r in trace) and q['ledger'].count('pedestrianHit')==1,q
  assert not errs,errs
 # Open reverse path: no artificial rear placement, actual initial patrol
 # remains at its normal dispatch pose. No early capture while space exists.
 initial=p.evaluate('setup85(1)');assert initial['body'] and initial['patrol']
 reverse=[]
 for _ in range(20):
  q=p.evaluate("run85(4,'reverse')");reverse.append(q)
  if initial['player']['s']-q['s']>1.2 and q['v']<-.15:break
 assert initial['player']['s']-q['s']>1.2 and q['v']<-.15 and not q['ended'] and not q['locked'],q
 shot('A-open-reverse')
 results['open-reverse']={'initial':initial,'trace':reverse}
 assert not errs,errs
 (D/'results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
 b.close()
