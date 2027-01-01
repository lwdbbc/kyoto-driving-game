"""R100 continuous virtual-game patrol visual regression using R99 manual journey. High quality, CSS 736×286, DPR 3 Chromium mobile-equivalent viewport with actual GPU draw-call instrumentation and screenshots. Normal menu/input handlers, natural traffic, no state/position writes. #capture steps the game clock deterministically; NOT a physical iPhone or real-device FPS test."""
import os, pathlib, json, time
from PIL import Image
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
policy=os.environ.get('KYOTO_POLICY','count-flight-stop')
real=os.environ.get('KYOTO_REAL_RAF')=='1'
webkit=real or os.environ.get('KYOTO_WEBKIT')=='1'
with sync_playwright() as pw:
 b=pw.webkit.launch(headless=True) if webkit else pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m: errors.append(m.text) if m.type=='error' and ('shader' in m.text.lower() or 'webgl' in m.text.lower()) else None)
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.locator('#help').tap();p.locator('#high').tap();p.locator('#closeSettings').tap()
 p.locator('#assistBtn').tap()
 print('ENTRY',p.evaluate('({x:state.x,s:state.s,assisted,auto:r31Autopilot.enabled,recording,viewport:[visualViewport.width,visualViewport.height],mode:trip.mode})'),flush=True)
 p.evaluate('''()=>{const pad=el('rimPad'),box=pad.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2,id=444;
 const ev=(kind,z)=>new PointerEvent(kind,{pointerType:'mouse',pointerId:id,isPrimary:true,button:0,buttons:1,clientX:z,clientY:y,bubbles:true,cancelable:true});
 pad.dispatchEvent(ev('pointerdown',x));const held={W:false,S:false};
 const key=(k,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k.toLowerCase(),code:'Key'+k,bubbles:true,cancelable:true}));
 const drive=(axis,gas,brake)=>{pad.dispatchEvent(ev('pointermove',x-axis*max(54,min(86,kyotoLogicalSize().w*.082))));for(const [k,on] of Object.entries({W:gas,S:brake}))if(held[k]!==on){key(k,on);held[k]=on;}};
 const snap=()=>{const q=state,c=trip.flags.r35Case;return {t:trip.time,x:q.x,s:q.s,a:q.a,k:abs(q.v)*3.6,limit:speedLimit(q),assisted,auto:r31Autopilot.enabled,heading:r35Enforcement.frame(q,true),rows:trip.infractions.map(r=>({code:r.code,at:r.at,actual:!!r.actualImpact,relativeSpeed:r.relativeSpeed,where:r.where,severity:r.severity,proof:r.r92Risk||r.r91Risk,refusal:r.r91Refusal,nominal:r.nominal})),stage:c?.stage,flight:!!c?.r65Chasing,reviewKind:c?.r65ReviewKind,cooperateAge:c?.r99CooperateAge,driverGas:q.gas,driverBrake:q.brake,primary:impoundScene.active,police:[impoundScene.x,impoundScene.s],support:!!r35Enforcement.supportPose(),extra:!!r35Enforcement.r62ExtraPose(),officer:impoundOfficer.root.visible,raised:r62Incident.driverOutside(),poseReady:c?.r83PoseReady===true,ended:trip.ended,notice:el('notice').textContent,hudCue:el('impoundBanner').dataset.r58Cue,hudPulse:el('impoundBanner').dataset.r36Pulse,audit:trip.flags.r86Audit||[],contact:q.r54ContactKind,fit:roadFits(q),locked:!!trip.flags.trapped,escape:trip.flags.r38Pursuit?.r83Escapes||0,rediscovered:trip.flags.r38Pursuit?.r83Rediscovered||0,units:r74Fleet(q).filter(o=>['primary','support','reinforcement'].includes(o.key)).map(o=>({id:o.key,x:o.c.x,s:o.c.s,a:o.c.a,v:o.c.v,depth:carContactDepth(q,o.c),range:Math.hypot(o.c.x-q.x,o.c.s-q.s),role:o.c.role||o.c.r93Role})),audio:{context:r40PoliceAudio.stats().context,hailCount:r40PoliceAudio.stats().hailCount,hailEvents:r40PoliceAudio.stats().hailEvents}}};
 let mode='approach',lastTrace=-1,stage=null,flightAt=0,hornAt=-999,laneWrong=false,breakawayAt=null,turn=null;
 window.r91Manual=(policy,n,real)=>{const log=[];for(let i=0;i<n&&!trip.ended;i++){
 const q=state,c=trip.flags.r35Case,k=abs(q.v)*3.6,t=trip.time,look=max(4.5,abs(q.v)*.8);
 if(c&&!c.done&&mode==='approach')mode=policy.includes('flight')?'refuse':'stop';
 if(c?.r65Chasing&&mode==='refuse'){mode='flight';flightAt=t;}
 if(mode==='flight'&&policy==='count-flight-stop'&&t-flightAt>=2.5)mode='stop';
 if(mode==='flight'&&policy==='count-flight-patrol-stop'&&c?.stage==='patrol')mode='stop';
 if(mode==='flight'&&policy==='count-flight-rediscover-stop'&&trip.flags.r38Pursuit?.r83Rediscovered)mode='stop';
 if(mode==='flight'&&policy==='count-flight-physical-box'&&trip.flags.r38Pursuit?.r83Rediscovered)mode='physical-box';
 if(mode==='flight'&&policy==='count-flight-resume'&&t-flightAt>=2.5)mode='stop';
 if(mode==='stop'&&policy==='count-flight-resume'&&c?.stage==='review'&&impoundOfficer.root.visible&&breakawayAt===null){breakawayAt=t;mode='depart';}
 if(mode==='depart'&&t-breakawayAt>2.5)mode='stop';
 if(mode==='flight'&&t-flightAt>155)mode='stop';
 let tx=-2.05,ts=q.s+look,target=policy.startsWith('speed')||policy==='minor-speed'?64:28;
 const g=r35Enforcement.frame(q,true);
 const turnDelta=turn?angleDiff(q.a,turn.a):0;
 if(policy==='count-flight-turn'&&mode==='flight'&&!turn&&q.x<-34&&q.x>-58&&g?.key==='loop'&&g.dir===-1&&
    r35Enforcement.supportPose()?.role==='r60-cross'&&r54CollisionCars(q).filter(o=>!o.isPolice).every(o=>Math.hypot(o.x-q.x,o.s-q.s)>14)){
   turn={phase:'forward',a:q.a,at:t,doneAt:null};mode='turn';
 }
 if(mode==='turn'){
   // The fictional road scene only; exercise ordinary steering and gear
   // handlers continuously without writing any car position or state.
   if(turn.phase==='forward'){
    drive(-.99,k<7.8,k>8.5);
    if(turnDelta<-.99||q.s>285.2){turn.phase='brakeR';}
   }else if(turn.phase==='brakeR'){
    drive(0,false,true);if(abs(q.v)<.18){key('R',true);key('R',false);turn.phase='reverse';}
   }else if(turn.phase==='reverse'){
    drive(.99,k<5.5,k>6.3);
    if(turnDelta<-2.25||q.s<280.6){turn.phase='brakeD';}
   }else if(turn.phase==='brakeD'){
    drive(0,false,true);if(abs(q.v)<.18){key('R',true);key('R',false);turn.phase='finish';}
   }else if(turn.phase==='finish'){
    drive(-.99,k<8,k>9);
    if(g?.key==='loop'&&g.dir===1&&abs(angleDiff(q.a,turn.a+Math.PI))<.82){turn.phase='done';turn.doneAt=t;mode='turn-drive';}
   }
   if(t-turn.at>24){turn.failed=true;mode='stop';}
 }
 if(mode==='turn-drive'){
  if(trip.flags.r86Audit?.some(a=>a.event==='r99-front-reallocated')&&t-turn.doneAt>4||t-turn.doneAt>25)mode='stop';
 }

 if((policy.startsWith('wrong')||policy.startsWith('repeat'))&&mode==='approach'&&q.s>35&&q.s<(policy.startsWith('repeat')?196:177)){
   const first=trip.infractions.find(r=>r.code==='wrong'),repeating=policy.startsWith('repeat')&&!!first,recover=repeating&&t-first.at<5.2;
   const cars=r54CollisionCars(q),oncoming=cars.filter(o=>abs(o.x-2.05)<2.1&&o.s>q.s-4&&o.s<q.s+(repeating?55:74)),lead=cars.some(o=>abs(o.x+2.05)<2.1&&o.s>q.s&&o.s<q.s+36);
   if(recover){laneWrong=false;target=12;}else if(!laneWrong&&!oncoming.length&&!lead)laneWrong=true;
   if(repeating&&!laneWrong)target=12;
   if(laneWrong&&oncoming.some(o=>o.s-q.s<27))laneWrong=false;
   if(laneWrong)tx=2.05;
 }
 if(mode==='approach'){
   target=q.s>16?15:25;
   if(q.s>18&&trip.infractions.filter(r=>r.code==='horn').length<3&&t-hornAt>3&&!hasHornEmergency(q)){
      hornAt=t;key('Space',true);key('Space',false);window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space',bubbles:true}));}
   if(policy==='minor'&&trip.infractions.some(r=>r.code==='horn'))target=0;
 }
 if(policy==='minor-speed'&&trip.infractions.some(r=>r.code==='fast'))mode='minor-stop';
 if(mode==='stop'||mode==='boxed'||mode==='minor-stop'){drive(0,false,true);}
 else if(mode==='physical-box'){
   // Keep the player's real accelerator input held throughout; use the
   // brake to let the NPC scene close, then press the pedal against an
   // observed actual police contact. No artificial position/velocity.
   const ahead=r74Fleet(q).some(({c})=>c.isPolice&&carContactDepth(q,c)>-.08&&((c.s-q.s)*cos(q.a)-(c.x-q.x)*sin(q.a))>2);
   const touching=q.contact&&q.r54ContactKind==='police';
   drive(0,true,!(touching||ahead));
 }
 else if(mode==='turn'){}
 else{
   if(mode==='refuse')target=15;else if(mode==='flight')target=42;else if(mode==='depart')target=12;else if(mode==='turn-drive')target=19;
   const support=r35Enforcement.supportPose(),gate=support?.role==='r60-cross'?support:null;
   if(mode==='turn-drive'&&q.s>215){
    const h=loopR26.project(q.x,q.s,true),f={key:'loop',dir:1,lo:12,hi:loopR26.length-12},v=r35Enforcement.pose(f,h.m+look,0);tx=v.x;ts=v.s;target=19;
   }else if(q.s>255&&loopR26.project(q.x,q.s,true).off<12){
    const h=loopR26.project(q.x,q.s,true),f={key:'loop',dir:-1,lo:12,hi:loopR26.length-12},v=r35Enforcement.pose(f,h.m-look,0);tx=v.x;ts=v.s;
    const bend=abs(angleDiff(loopR26.point(h.m+9).a,loopR26.point(h.m-9).a));
    target=mode==='refuse'?15:mode==='flight'?c?.stage==='patrol'?34:50:26;
    if(q.x>-55)target=min(target,23);if(bend>.10)target=min(target,19+max(0,.5-bend)*24);
    // Choose a clear virtual lane only when a true body is ahead.
    if(gate&&Math.hypot(q.x-gate.x,q.s-gate.s)<32&&g?.key==='loop'){
     const z=(gate.x-v.x)*cos(v.a)+(gate.s-v.s)*sin(v.a);
     const other=r35Enforcement.pose(f,h.m-look,1);
     if(abs(z)<2.4&&r54CollisionCars(q).filter(o=>!o.isPolice).every(o=>Math.hypot(o.x-other.x,o.s-other.s)>12)){tx=other.x;ts=other.s;target=min(target,18);}
    }
   }else if(q.s>178&&q.s<255){
    target=min(target,mode==='flight'?(q.s>240?38:24):17);
    const gap=min(100,...r54CollisionCars(q).filter(o=>!o.isPolice&&o.s>q.s&&abs(o.x-q.x)<2.3).map(o=>o.s-q.s));
    const opposing=r54CollisionCars(q).some(o=>!o.isPolice&&o.s>q.s-5&&o.s<q.s+22&&abs(o.x-2.05)<2.15);
    if(q.s<222&&gap<18&&!opposing)tx=2.05;
    if(q.s>225)tx=-2.05;
   }
   if(gate&&q.s<255){const d=gate.s-q.s;if(d>-13&&d<34){
     const choice=gate.x<0?2.05:-2.05;
     if(r54CollisionCars(q).filter(o=>!o.isPolice).every(o=>abs(o.x-choice)>2.05||o.s<q.s-4||o.s>q.s+25))tx=choice;
     target=min(target,22);
   }}
   // Live civilian bodies remain in the loop; user input is not patched.
   const ahead=r54CollisionCars(q).filter(o=>!o.isPolice).map(o=>({f:(o.s-q.s)*cos(q.a)-(o.x-q.x)*sin(q.a),l:(o.x-tx)*cos(q.a)+(o.s-ts)*sin(q.a),v:o.v||0,same:cos(angleDiff(o.a,q.a))>.65})).filter(o=>o.f>0&&o.f<45&&abs(o.l)<2.1);
   for(const o of ahead)target=min(target,3.6*sqrt(max(0,(o.same?o.v*o.v:0)+4.8*max(0,o.f-7))));
   if(q.s>209&&q.s<244&&walkers.some(w=>w.crossing&&abs(w.wx-tx)<1.55&&w.ws>q.s&&w.ws<q.s+7))target=0;
   const want=Math.atan2(q.x-tx,ts-q.s),axis=sat(angleDiff(want,q.a)*3.8,-.95,.95);drive(axis,k<target-.5,k>target+.65);
 }
 if(!real){step(.01);if(i%12===0){r62Incident.render(state);r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.12);r28Nature.update(state);}}
 if(t-lastTrace>=.35||stage!==c?.stage){log.push({...snap(),mode,turn:turn?{...turn}:null});stage=c?.stage;lastTrace=t;}
 if(c?.stage==='released'||policy==='minor'&&trip.infractions.some(r=>r.code==='parking'))break;
 }return {q:{...snap(),mode,turn:turn?{...turn}:null},log};};}''')
 trace=[];seen=set();last=-99;start=time.monotonic();q=None
 for i in range(4000 if real else 380):
  d=p.evaluate('([p,n,r])=>r91Manual(p,n,r)',[policy,1 if real else (40 if q and q.get('stage')=='review' else 80 if q and q['flight'] and q.get('stage') not in ('patrol','review','terminal-close','terminal-wait') else 250),real]);q=d['q'];trace.extend(d['log']);latest=next((a['event'] for a in reversed(q['audit']) if a['event'] in ('r93-gate-entry','r93-gate-ready','r93-gate-passed','r93-gate-rejoined','r93-third-arrived','r93-side-pressure','patrol-enter','rediscovered','capture-end')),'');tag=(q.get('stage') or 'none')+'-'+q['mode']+'-rows'+str(len(q['rows']))+('-'+latest if latest else '')+('-hands-up' if q.get('poseReady') and not q['ended'] else '-driver-exit' if q['raised'] and not q['ended'] else '-officer' if q['officer'] and not q['ended'] else '')
  if tag not in seen or q['t']-last>5:
   print(policy,{k:q[k] for k in ['t','x','s','k','rows','mode','flight','primary','support','officer','ended']},flush=True);last=q['t']
  # Persist actual game result before costly screenshot readback. A compositor
  # error must not erase the terminal event or be silently counted as a pass.
  (D/'results.json').write_text(json.dumps({'trace':trace,'final':q,'errors':errors},ensure_ascii=False),encoding='utf8')
  if tag not in seen and os.getenv('KYOTO_SKIP_SHOTS')!='1' and (os.getenv('KYOTO_SELECTED_SHOTS','1')!='1' or q['raised'] or q['officer'] or q['ended'] or latest in ('r93-gate-ready','r93-gate-passed','r93-gate-rejoined')):
   if not real:
    p.evaluate('''()=>{window.r100Draws={};const old=T.Mesh.prototype.onBeforeRender;
    T.Mesh.prototype.onBeforeRender=function(r,c,cam,geo,mat,...rest){let a=this;while(a&&!a.userData?.r98PoliceVisual)a=a.parent;if(a){const k=a.uuid+':'+(cam===driverCam?'main':'aux');r100Draws[k]=(r100Draws[k]||0)+1;}old?.call(this,r,c,cam,geo,mat,...rest);};
    render();T.Mesh.prototype.onBeforeRender=old;}''')
    visual=p.evaluate('''()=>({t:trip.time,quality:qualityMode,pressure:r79Perf.pressure,buffer:[renderer.domElement.width,renderer.domElement.height],slots:r35Enforcement.r100PatrolVisualEvidence(),draws:r100Draws})''')
    with (D/'patrol-draw.jsonl').open('a') as f:f.write(json.dumps(visual)+'\n')
   path=D/(tag+'.jpg')
   try:p.screenshot(path=str(path),type='jpeg',quality=83,timeout=30000)
   except Exception as error:
    (D/'capture-error.txt').write_text(str(error));raise
   # Preserve a captured black/compositor transition rather than using it
   # as evidence of the visible patrol. A separate later frame is saved.
   if real:
    with Image.open(path) as im:
     pix=list(im.convert('RGB').crop((int(im.width*.28),int(im.height*.25),int(im.width*.72),int(im.height*.65))).resize((64,32)).getdata())
     black=sum(max(rgb)<12 for rgb in pix)/len(pix)>.88
    if black:
     print('BLACK_CAPTURE',tag,'retaining original; retry after normal RAF',flush=True);p.wait_for_timeout(250);p.screenshot(path=str(D/(tag+'-retry.jpg')),type='jpeg',quality=83,timeout=30000)
   if q['ended']:
    p.wait_for_timeout(800);p.screenshot(path=str(D/'settlement.jpg'),type='jpeg',quality=83,timeout=30000)
  seen.add(tag)
  (D/'results.json').write_text(json.dumps({'trace':trace,'final':q,'errors':errors},ensure_ascii=False),encoding='utf8')
  if real:p.wait_for_timeout(120)
  if q['ended'] or q.get('stage')=='released' or q['t']>240 or time.monotonic()-start>480 or policy=='minor' and any(r['code']=='parking' for r in q['rows']) or policy=='minor-speed' and q['k']<.3 and any(r['code']=='fast' for r in q['rows']):break
 assert not errors,errors
 assert trace and all(not z['assisted'] and not z['auto'] for z in trace)
 refusal=next((r for r in q['rows'] if r.get('refusal')),None)
 assert refusal and refusal['refusal']['kind']=='refusal' and 9.99<=refusal['refusal']['seconds']<=10.15,refusal
 assert all(not z['locked'] and z['fit'] for z in trace), 'unsafe input or roadway'
 assert all(u['depth']<=.00002 for z in trace for u in z['units']), 'police body penetration'
 audit=q['audit'];events={a['event'] for a in audit};print('EVENTS',[(a['event'],a['t']) for a in audit if a['event'].startswith('r93') or a['event'] in ('flight-enter','patrol-enter','rediscovered','capture-end')],flush=True)
 capture_kind='boxed' if policy=='count-flight-physical-box' else 'surrender'
 assert q['ended'] and q['raised'] and q['officer'] and any(a['event']=='capture-end' and a.get('kind')==capture_kind for a in audit),q
 required=['flight-enter','capture-end'] if policy=='count-flight-physical-box' else ['flight-enter','r99-cooperate-review','capture-end']
 times=[next(a['t'] for a in audit if a['event']==name) for name in required];assert times==sorted(times),times
 if policy=='count-flight-patrol-stop':assert q['escape'] and 'patrol-enter' in events,q
 if policy=='count-flight-physical-box':
  assert q['escape'] and q['rediscovered'] and max(len(z['units']) for z in trace)>=3,q
  assert any(z['mode']=='physical-box' and z['contact']=='police' and z['driverGas']>.12 for z in trace),q
  assert not any(a['event']=='r99-cooperate-review' for a in audit),q
 if policy=='count-flight-rediscover-stop':
  assert q['escape'] and q['rediscovered'] and max(len(z['units']) for z in trace)>=3,q
  required=['flight-enter','r93-gate-entry','r93-gate-ready','r93-gate-passed','r93-gate-rejoined','search-enter','patrol-enter','rediscovered','capture-end']
  times=[next(a['t'] for a in audit if a['event']==name) for name in required];assert times==sorted(times),times
 if policy=='count-flight-turn':
  assert q['turn'] and q['turn'].get('doneAt') and not q['turn'].get('failed'),q['turn']
  assert 'r99-gate-route-change' in events and 'r99-front-reallocated' in events,q
 if policy=='count-flight-resume':
  assert 'r99-cooperate-resumed' in events and sum(a['event']=='r99-cooperate-review' for a in audit)>=2,q
 assert not any(z['locked'] for z in trace)
 p.locator('#impoundModal').wait_for(state='visible',timeout=15000)
 (D/'settlement-text.txt').write_text(p.locator('#impoundModal').inner_text(),encoding='utf8')
 if os.getenv('KYOTO_SKIP_SHOTS')!='1' and not (D/'settlement.jpg').exists():p.screenshot(path=str(D/'settlement-visible.jpg'),type='jpeg',quality=87,timeout=30000)
 if not real and os.getenv('KYOTO_SKIP_SHOTS')!='1':
  visual=[json.loads(x) for x in (D/'patrol-draw.jsonl').read_text().splitlines()]
  active=[(f,u) for f in visual for u in f['slots'] if u['active']]
  assert active and all(u['rootVisible'] and u['inScene'] and u['visibleBodyMeshes']==u['bodyMeshes'] and not u['foreignVariants'] and not u.get('nestedVariants',0) and not u['zeroDraws'] for f,u in active)
  assert all(u['fade']==1 for f,u in active if u['distance']<45)
  assert all(f['draws'].get(u['uuid']+':main',0)>=u['frustumBodyMeshes'] for f,u in active if u['frustumBodyMeshes'])
  assert any(f['draws'].get(u['uuid']+':aux',0)>0 for f,u in active)
  print('PATROL_VISUAL_PASS',len(visual),len(active),max(sum(u['active'] for u in f['slots']) for f in visual),flush=True)
 print('PASS',policy,flush=True);b.close()
