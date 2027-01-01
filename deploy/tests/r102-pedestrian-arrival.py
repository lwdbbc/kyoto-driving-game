"""Focused A-crosswalk pedestrian incident fixture. Initial scene is isolated
and the pedestrian positioned for collision; never presented as continuous
route or physical iPhone acceptance. Actual physics creates the impact,
then normal pedal input drives the complete delayed response and outcome.
No police teleport, injected offence, or synthetic capture."""
import os,json,pathlib,sys
from playwright.sync_api import sync_playwright
D=pathlib.Path(sys.argv[1]);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':666,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' and ('shader' in m.text.lower() or 'webgl' in m.text.lower()) else None)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.locator('#help').tap();p.locator('#high').tap();p.locator('#closeSettings').tap();p.locator('#assistBtn').tap()
 p.evaluate("""()=>{window.fixture=(dir=1)=>{
  driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};loopR26.updateTraffic=()=>{};updateExtraTraffic=()=>{};hillMeetR24.update=()=>{};
  Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
  for(const w of walkers){w.person.root.visible=false;w.crossing=false;w.wx=9999;w.ws=9999;}
  const x=-2.05*dir,s=dir>0?220:244,a=dir>0?0:PI;
  Object.assign(state,{x,s,a,v:4,clock:25,unit:-9999,oncoming:-9999,passPending:true,engine:true,gear:1,go:true,hand:false,returning:true});
  const root=walkers[0].person.root;root.visible=true;root.position.set(x,.03,-(s+dir*4.3));root.rotation.y=PI/2;
  positionCar(player,x,s,a);keys={KeyW:true};touchDrive.gas=true;
  for(let i=0;i<120&&!trip.infractions.some(r=>r.code==='pedestrianHit');i++)step(.025);
  keys={};touchDrive.gas=false;
  return snapshot();
 };
 window.snapshot=()=>{const c=trip.flags.r35Case,p=state,q=impoundScene;
 return {t:trip.time,impact:trip.infractions.find(r=>r.code==='pedestrianHit')?.at,body:!!r62Incident.body(p),x:p.x,s:p.s,v:p.v,contact:p.r54ContactKind,stage:c?.stage,kind:c?.r65ReviewKind,flight:!!c?.r65Chasing,officer:impoundOfficer.root.visible,arrived:c?.r61ArrivedAt??null,arrival:c?.r102Arrival,primary:q.active,police:[q.x,q.s,q.v],distance:Math.hypot(p.x-q.x,p.s-q.s),raised:r62Incident.driverOutside(),done:!!c?.done,ended:trip.ended,crash:trip.flags.r52Crash?.phase,ledger:trip.infractions.map(r=>r.code),locked:!!trip.flags.trapped,fit:roadFits(p),audit:trip.flags.r86Audit||[],audio:r40PoliceAudio.stats(),support:!!r35Enforcement.supportPose(),extra:!!r35Enforcement.r62ExtraPose()};};
 let reversed=false;
 window.runArrival=(n,policy)=>{let result=[];for(let i=0;i<n&&!trip.ended&&!trip.flags.r35Case?.done;i++){
  const c=trip.flags.r35Case,advance=policy==='depart'&&!c?.r65Chasing;
  if(advance&&!reversed&&Math.abs(state.v)<.15){const press=k=>{window.dispatchEvent(new KeyboardEvent('keydown',{key:k.toLowerCase(),code:'Key'+k,bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:k.toLowerCase(),code:'Key'+k,bubbles:true}));};press('R');reversed=true;}
  keys={KeyW:advance&&reversed,KeyS:!advance||!reversed};touchDrive.gas=!!keys.KeyW;touchDrive.brake=!!keys.KeyS;
  step(.025);
  if(i%4===0){r40PoliceAudio.tick(state,paused,external);r35Enforcement.renderSupport(state);result.push(snapshot());}
 }return result;};}""")
 initial=p.evaluate('fixture(1)');assert initial['body'] and initial['ledger'].count('pedestrianHit')==1 and not initial['primary'],initial
 print('impact',initial,flush=True)
 policy=sys.argv[2] if len(sys.argv)>2 else 'cooperate';trace=[]
 last='';shots=[]
 for i in range(160):
  got=p.evaluate('([n,policy])=>runArrival(n,policy)',[20,policy])
  trace.extend(got);q=p.evaluate('snapshot()');tag=f"{q['stage']}-{q['primary']}-{q['officer']}"
  if tag!=last:
   print('phase',q['t'],tag,q['arrival'],q['flight'],q['distance'],q['audio']['why'],flush=True);last=tag
   if os.getenv('KYOTO_SKIP_SHOTS')!='1':
    p.evaluate('()=>{syncModels(0);render()}');p.screenshot(path=str(D/f'{q["t"]:.2f}-{tag}.jpg'),type='jpeg',quality=86,timeout=30000)
  (D/'trace.json').write_text(json.dumps({'initial':initial,'trace':trace,'final':q,'errors':errors},ensure_ascii=False))
  if q['done'] or q['ended']:break
 assert not errors,errors
 assert any(z['audio']['sources'] and any(a.get('incoming') for a in z['audio']['sources']) for z in trace)
 assert all(z['fit'] and not z['locked'] for z in trace),q
 entry=next(a for a in q['audit'] if a['event']=='r102-accident-cruiser-entry')
 near=next(a for a in q['audit'] if a['event']=='r102-accident-local-arrival')
 assert 1<=entry['elapsed']<=2.5 and entry['distance']>=28,entry
 assert 3<=near['elapsed']<=5,near
 if policy=='cooperate':assert q['stage']=='released' and not q['ended'] and not q['flight'] and any(z['officer'] for z in trace) and all(not z['support'] and not z['extra'] for z in trace),q
 else:assert q['ended'] and q['raised'] and q['flight'] and any(a['event']=='capture-end' for a in q['audit']),q
 b.close()
