"""R93 continuous virtual-game refusal/gate/search/capture regression. Ordinary input handlers and natural traffic, no state/position writes. #capture is deterministic clock only; KYOTO_REAL_RAF=1 uses a normal URL and live WebKit clock. Neither is physical iPhone."""
import os, pathlib, json, time
from PIL import Image
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
policy='count-flight-search'
real=os.environ.get('KYOTO_REAL_RAF')=='1'
webkit=real or os.environ.get('KYOTO_WEBKIT')=='1'
with sync_playwright() as pw:
 b=pw.webkit.launch(headless=True) if webkit else pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True,**({'user_agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'} if webkit else {}))
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 if not webkit:p.locator('#help').tap();p.locator('#eco').tap();p.locator('#closeSettings').tap()
 p.locator('#assistBtn').tap()
 print('ENTRY',p.evaluate('({x:state.x,s:state.s,assisted,auto:r31Autopilot.enabled,recording,viewport:[visualViewport.width,visualViewport.height],mode:trip.mode})'),flush=True)
 p.evaluate('''()=>{const pad=el('rimPad'),box=pad.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2,id=444;
 const ev=(kind,z)=>new PointerEvent(kind,{pointerType:'mouse',pointerId:id,isPrimary:true,button:0,buttons:1,clientX:z,clientY:y,bubbles:true,cancelable:true});
 pad.dispatchEvent(ev('pointerdown',x));const held={W:false,S:false};
 const key=(k,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k.toLowerCase(),code:'Key'+k,bubbles:true,cancelable:true}));
 const drive=(axis,gas,brake)=>{pad.dispatchEvent(ev('pointermove',x-axis*max(54,min(86,kyotoLogicalSize().w*.082))));for(const [k,on] of Object.entries({W:gas,S:brake}))if(held[k]!==on){key(k,on);held[k]=on;}};
 const snap=()=>{const q=state,c=trip.flags.r35Case;return {t:trip.time,x:q.x,s:q.s,a:q.a,k:abs(q.v)*3.6,limit:speedLimit(q),assisted,auto:r31Autopilot.enabled,heading:r35Enforcement.frame(q,true),rows:trip.infractions.map(r=>({code:r.code,at:r.at,actual:!!r.actualImpact,relativeSpeed:r.relativeSpeed,where:r.where,severity:r.severity,proof:r.r92Risk||r.r91Risk,refusal:r.r91Refusal,nominal:r.nominal})),stage:c?.stage,flight:!!c?.r65Chasing,primary:impoundScene.active,police:[impoundScene.x,impoundScene.s],support:!!r35Enforcement.supportPose(),extra:!!r35Enforcement.r62ExtraPose(),officer:impoundOfficer.root.visible,raised:r62Incident.driverOutside(),ended:trip.ended,notice:el('notice').textContent,hudCue:el('impoundBanner').dataset.r58Cue,hudPulse:el('impoundBanner').dataset.r36Pulse,audit:trip.flags.r86Audit||[],contact:q.r54ContactKind,fit:roadFits(q),locked:!!trip.flags.trapped,escape:trip.flags.r38Pursuit?.r83Escapes||0,rediscovered:trip.flags.r38Pursuit?.r83Rediscovered||0,units:r74Fleet(q).filter(o=>['primary','support','reinforcement'].includes(o.key)).map(o=>({id:o.key,x:o.c.x,s:o.c.s,a:o.c.a,v:o.c.v,depth:carContactDepth(q,o.c),range:Math.hypot(o.c.x-q.x,o.c.s-q.s),role:o.c.role||o.c.r93Role})),civilian:{overlaps:(()=>{const fleet=r74Fleet(q).filter(o=>!o.c.r74Parked&&o.key!=='patrol'),rows=[];for(let i=0;i<fleet.length;i++)for(let j=i+1;j<fleet.length;j++){const a=fleet[i],b=fleet[j],d=carContactDepth(a.c,b.c);if(d>.001)rows.push({a:typeof a.key==='string'?a.key:a.c.kind,b:typeof b.key==='string'?b.key:b.c.kind,depth:d});}return rows;})(),stats:{...r99CivilianTraffic.stats},ring:loopR26.trafficCars(true).map(o=>({kind:o.kind,dir:o.dir,v:o.v,x:o.x,s:o.s,m:o.m,density:!!o.r99Density,pull:o.r99Pull||0,yielding:!!o.r99Yielding,visible:o.mesh.root.visible})),all:r74Fleet(q).filter(o=>!o.c.isPolice&&!o.c.r74Parked&&o.key!=='patrol').map(o=>({id:typeof o.key==='string'?o.key:o.c.kind,x:o.c.x,s:o.c.s,v:o.c.v,pull:o.c.r99Pull||0,yielding:!!o.c.r99Yielding,density:!!o.c.r99Density}))},audio:{context:r40PoliceAudio.stats().context,hailCount:r40PoliceAudio.stats().hailCount,hailEvents:r40PoliceAudio.stats().hailEvents}}};
 let mode='approach',lastTrace=-1,stage=null,flightAt=0,hornAt=-999,laneWrong=false;
 window.r91Manual=(policy,n,real)=>{const log=[];for(let i=0;i<n&&!trip.ended;i++){
 const q=state,c=trip.flags.r35Case,k=abs(q.v)*3.6,t=trip.time,look=max(4.5,abs(q.v)*.8);
 if(c&&!c.done&&mode==='approach')mode=policy.includes('flight')?'refuse':'stop';
 if(c?.r65Chasing&&mode==='refuse'){mode='flight';flightAt=t;}
 if(mode==='flight'&&trip.flags.r38Pursuit?.r83Rediscovered)mode='boxed';
 if(mode==='flight'&&t-flightAt>145)mode='boxed';
 let tx=-2.05,ts=q.s+look,target=policy.startsWith('speed')||policy==='minor-speed'?64:28;
 const g=r35Enforcement.frame(q,true);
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
 else{
   if(mode==='refuse')target=15;else if(mode==='flight')target=42;
   const support=r35Enforcement.supportPose(),gate=support?.role==='r60-cross'?support:null;
   if(q.s>255&&loopR26.project(q.x,q.s,true).off<12){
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
 if(t-lastTrace>=.35||stage!==c?.stage){log.push({...snap(),mode});stage=c?.stage;lastTrace=t;}
 if(c?.stage==='released'||policy==='minor'&&trip.infractions.some(r=>r.code==='parking'))break;
 }return {q:{...snap(),mode},log};};}''')
 trace=[];seen=set();last=-99;start=time.monotonic();q=None
 for i in range(4000 if real else 380):
  d=p.evaluate('([p,n,r])=>r91Manual(p,n,r)',[policy,1 if real else (80 if q and q['flight'] and q.get('stage') not in ('patrol','review','terminal-close','terminal-wait') else 250),real]);q=d['q'];trace.extend(d['log']);latest=next((a['event'] for a in reversed(q['audit']) if a['event'] in ('r93-gate-entry','r93-gate-ready','r93-gate-passed','r93-gate-rejoined','r93-third-arrived','r93-side-pressure','patrol-enter','rediscovered','capture-end')),'');tag=(q.get('stage') or 'none')+'-'+q['mode']+'-rows'+str(len(q['rows']))+('-'+latest if latest else '')
  if tag not in seen or q['t']-last>5:
   print(policy,{k:q[k] for k in ['t','x','s','k','rows','mode','flight','primary','support','officer','ended']},flush=True);last=q['t']
  if tag not in seen and os.getenv('KYOTO_SKIP_SHOTS')!='1':
   if not real:p.evaluate('render()')
   path=D/(tag+'.jpg');p.screenshot(path=str(path),type='jpeg',quality=83,timeout=30000)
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
 # R99 explicitly accepts voluntary surrender after a confirmed flight.
 # Keep the same continuous actual input telemetry; do not equate it with
 # physical boxing. Capture details are reported by the main capture test.
 stats=[z['civilian']['stats'] for z in trace]
 alloverlaps=[{**o,'t':z['t']} for z in trace for o in z['civilian']['overlaps']]
 summary={'seconds':q['t'],'samples':len(trace),'ended':q['ended'],'officer':q['officer'],'raised':q['raised'],'captureEvents':[a for a in audit if a['event']=='capture-end'],'peakUnits':max(len(z['units']) for z in trace),'peakCivilian':max(len(z['civilian']['all']) for z in trace),'peakRing':max(len(z['civilian']['ring']) for z in trace),'alerts':max(z['alerts'] for z in stats),'resumed':max(z['resumed'] for z in stats),'pullSteps':max(z['pullSteps'] for z in stats),'maxPull':max(z['maxPull'] for z in stats),'addedCars':max(z['addedCars'] for z in stats),'overlaps':alloverlaps,'errors':errors}
 (D/'traffic-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
 print('TRAFFIC SUMMARY',summary,flush=True)
 assert not alloverlaps,'real traffic body overlap'
 assert q['ended'] and q['raised'] and q['officer'] and summary['captureEvents'],q
 assert summary['alerts']>0,'no actual civilian siren reaction observed'
 p.locator('#impoundModal').wait_for(state='visible',timeout=15000)
 (D/'settlement-text.txt').write_text(p.locator('#impoundModal').inner_text(),encoding='utf8')
 if os.getenv('KYOTO_SKIP_SHOTS')!='1' and not (D/'settlement.jpg').exists():p.screenshot(path=str(D/'settlement-visible.jpg'),type='jpeg',quality=87,timeout=30000)
 print('PASS',policy,flush=True);b.close()
