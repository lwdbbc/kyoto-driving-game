"""Continuous fictional-game input regression, no pose, traffic or case writes.
The deterministic clock is lab-only; #capture stops automatic RAF. It executes
actual normal manual input handlers and all vehicle/traffic/incident physics
from the real starting screen. Never represented as native iPhone acceptance.
"""
import pathlib,os,time,json
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
policy=os.getenv('KYOTO_POLICY','cooperate')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.locator('#help').tap();p.locator('#eco').tap();p.locator('#closeSettings').tap();p.locator('#assistBtn').tap()
 p.evaluate("""()=>{const pad=el('rimPad'),box=pad.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2,id=444;
 const ev=(kind,z)=>new PointerEvent(kind,{pointerType:'mouse',pointerId:id,isPrimary:true,button:0,buttons:1,clientX:z,clientY:y,bubbles:true,cancelable:true});
 pad.dispatchEvent(ev('pointerdown',x));
 let held={W:false,S:false};
 const key=(k,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k.toLowerCase(),code:'Key'+k,bubbles:true,cancelable:true}));
 const button=k=>{key(k,true);key(k,false);};
 const drive=(axis,gas,brake)=>{pad.dispatchEvent(ev('pointermove',x-axis*max(54,min(86,kyotoLogicalSize().w*.082))));
 for(const [k,on] of Object.entries({W:gas,S:brake}))if(held[k]!==on){key(k,on);held[k]=on;}};
 const snap=()=>{const q=state,c=trip.flags.r35Case;return {t:trip.time,x:q.x,s:q.s,a:q.a,v:q.v*3.6,gear:q.gear,assist:assisted,auto:r31Autopilot.enabled,inputs:[touchDrive.axis,!!keys.KeyW,!!keys.KeyS],clock:q.clock,contact:q.r54ContactKind,lim:speedLimit(q),rows:trip.infractions.map(r=>({code:r.code,actual:!!r.actualImpact,where:r.where,amount:r.nominal,relativeSpeed:r.relativeSpeed,departure:r.r90ImpactRow})),stage:c?.stage,flight:!!c?.r65Chasing,crash:trip.flags.r52Crash?.phase,body:!!r62Incident.body(q),police:impoundScene.active,policePos:[impoundScene.x,impoundScene.s],support:!!r35Enforcement.supportPose(),officer:impoundOfficer.root.visible,arrived:c?.r61ArrivedAt,raised:r62Incident.driverOutside(),ended:trip.ended,escape:trip.flags.r38Pursuit?.r83Escapes||0,rediscovered:trip.flags.r38Pursuit?.r83Rediscovered||0,placed:roadFits(q),notice:el('notice').textContent,audit:trip.flags.r86Audit||[]}};
 let mode='approach',phaseAt=0,hitAt=null,lastTrace=0,oldStage=null,firstImpact=null,hornAt=-999;
 window.manual90=(policy,n)=>{let log=[];for(let i=0;i<n&&!trip.ended;i++){
 const q=state,k=abs(q.v)*3.6,t=trip.time;
 if(policy==='ordinary'&&mode==='approach')mode='ordinary';
 const impact=trip.infractions.find(r=>r.code==='pedestrianHit'&&r.actualImpact);
 if(impact&&mode==='approach'){mode=policy==='cooperate'?'cooperate':'depart';hitAt=t;firstImpact={x:q.x,s:q.s,a:q.a};phaseAt=t;}
 const c=trip.flags.r35Case;
 let target=34,tx=-2.05,ts=q.s+max(5,abs(q.v)*.8),axis=0;
 let a=q.a,look=max(4.2,abs(q.v)*.70);
 if(mode==='ordinary'){
  const codes=trip.infractions.map(r=>r.code),ahead=r54CollisionCars(q).filter(o=>o.s>q.s&&abs(o.x-q.x)<2.3),gap=min(100,...ahead.map(o=>o.s-q.s));
  tx=-2.05;ts=q.s+look;
  if(!codes.includes('fast'))target=gap>26?56:gap>15?42:max(0,(gap-6)*2.6);
  else if(!codes.includes('horn')){target=26;if(t-hornAt>3&&!hasHornEmergency(q)){
    hornAt=t;window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true,cancelable:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space',bubbles:true,cancelable:true}));}}
  else target=0;
  if(c||impoundScene.active||trip.ended||codes.includes('parking'))break;
 }else if(mode==='approach'){
  const cs=r54CollisionCars(q).filter(o=>o.s>q.s&&abs(o.x-q.x)<2.25),gap=Math.min(100,...cs.map(o=>o.s-q.s));
  target=q.s<178?34:11;
  if(q.s>178&&q.s<211){
   // In this fictional test, cross the empty lane only when the normal
   // traffic bodies leave space. Do not remove or reposition the queued car.
   const opposite=r54CollisionCars(q).some(o=>o.s>q.s-8&&o.s<q.s+28&&abs(o.x-2.05)<2.15);
   tx=opposite&&q.x<0?-2.05:2.05;
   if(opposite&&q.x<0)target=min(target,max(0,(gap-7)*2));
  }else if(q.s<178&&gap<12)target=min(target,max(0,(gap-5)*2.7));
  if(q.s>204){
   tx=2.05;
   const w=walkers.filter(w=>w.crossing&&w.wx>.4&&w.wx<4.6&&w.ws>q.s+1).sort((a,b)=>a.ws-b.ws)[0];
   if(w){tx=sat(w.wx,1.0,3.2);target=16;}else target=q.s>214?0:min(9,max(3,(216-q.s)*1.2));
  }
  ts=q.s+look;
 }else if(mode==='cooperate'){target=0;drive(0,false,true);}
 else if(mode==='depart'){
  // Driver is free to use the same forward or reverse controls. Continue
  // from the actual incident, not an artificial vehicle placement.
  if(c?.r65Chasing){mode='flight';phaseAt=t;}
  else target=22;
  tx=-2.05;ts=q.s+look;
 }else if(mode==='flight'){
  // Follow existing roadway geometry only as a read-only steering target.
  // In-game driver inputs remain completely manual; the patrol AI is live.
  const g=loopR26.project(q.x,q.s,true);
  if(q.s>255&&g.off<12){
   const f={key:'loop',dir:-1,lo:12,hi:loopR26.length-12},v=r35Enforcement.pose(f,g.m-max(4.5,abs(q.v)*.9),0);tx=v.x;ts=v.s;
  }else if(q.s>244){tx=-2.05;ts=q.s+look;}
  target=c?.stage==='patrol'?34:58;
  if(q.s<258||q.x>-55)target=min(target,policy==='flight-search'?(q.s<258?42:23):18);
  if(g&&q.s>255&&g.off<12){
   const bend=abs(angleDiff(loopR26.point(g.m+9).a,loopR26.point(g.m-9).a));
   if(bend>.10)target=min(target,19+max(0,.5-bend)*24);
  }
  const ahead=r54CollisionCars(q).filter(o=>!o.isPolice).map(o=>({f:(o.s-q.s)*cos(q.a)-(o.x-q.x)*sin(q.a),l:(o.x-q.x)*cos(q.a)+(o.s-q.s)*sin(q.a),v:o.v||0,a:o.a})).filter(o=>o.f>0&&o.f<30&&abs(o.l)<2.5);
  for(const o of ahead){const same=cos(angleDiff(o.a,q.a))>.65;
   target=min(target,3.6*sqrt(max(0,(same?o.v*o.v:0)+4*max(0,o.f-8))));
  }
  if(c?.r83PatrolAt&&trip.flags.r38Pursuit?.r83Rediscovered){mode='stop';phaseAt=t;}
  if(t-hitAt>145){mode='stop';phaseAt=t;}
 }else if(mode==='stop'){target=0;drive(0,false,true);}
 if(mode!=='stop'&&mode!=='cooperate'){
  const want=Math.atan2(q.x-tx,ts-q.s);axis=sat(angleDiff(want,q.a)*3.8,-.95,.95);drive(axis,k<target-.5,k>target+.65);
 }
 // Existing physics integrator, exactly the ordinary 100 Hz substep.
 step(.01);
 if(i%12===0){r62Incident.render(state);r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.12);r28Nature.update(state);}
 if(trip.time-lastTrace>=.5||oldStage!==c?.stage){log.push({...snap(),mode});lastTrace=trip.time;oldStage=c?.stage;}
 if(mode==='cooperate'&&c?.stage==='released')break;
 if(mode==='stop'&&c?.stage!=='review'&&r35Enforcement.r83SurrenderUnit(state)&&trip.time-phaseAt>5){/* don't force outcome, keep normal inputs */}
 }return {log,q:{...snap(),mode},firstImpact};};
 window.manual90halt=()=>{drive(0,false,true);pad.dispatchEvent(ev('pointerup',x));};}""")
 trace=[];last=-99;start=time.monotonic();seen=set()
 for i in range(550):
  d=p.evaluate('([p,n])=>manual90(p,n)',[policy,300]);trace.extend(d['log']);q=d['q'];tag=q['stage'] or 'none'
  if q['t']-last>5 or tag not in seen:
   print(policy, i,{k:q[k] for k in ['t','x','s','a','v','contact','rows','mode','stage','flight','police','officer','raised','ended','escape','rediscovered']},flush=True);last=q['t'];seen.add(tag)
  (D/'progress.json').write_text(json.dumps({'trace':trace,'final':q,'errors':errors},ensure_ascii=False),encoding='utf8')
  shot_tag=tag+'-'+q['mode']+('-rediscovered' if q['rediscovered'] else '')
  if os.getenv('KYOTO_SKIP_SHOTS')!='1' and (D/(shot_tag+'.jpg')).exists()==False and (tag!='none' or q['rows']):
   try:p.evaluate('render()');p.screenshot(path=str(D/(shot_tag+'.jpg')),type='jpeg',quality=80,timeout=20000)
   except Exception as e:print('screenshot unavailable',str(e)[:100],flush=True)
  if q['ended'] or (policy=='cooperate' and tag=='released') or q['t']>240 or time.monotonic()-start>300:break
  if policy!='ordinary' and q['t']>70 and not any(x['code']=='pedestrianHit' for x in q['rows']):break
  if policy=='ordinary' and q['t']>90:break
 p.evaluate('manual90halt()')
 (D/'results.json').write_text(json.dumps({'trace':trace,'final':q,'errors':errors},ensure_ascii=False),encoding='utf8')
 if policy=='ordinary':assert {'fast','horn','parking'}.issubset({r['code'] for r in q['rows']}) and not q['police'] and not q['ended'] and not q.get('stage'),q
 if policy=='cooperate':assert q['stage']=='released' and not q['ended'] and not q['flight'] and any(z['officer'] for z in trace) and not any(z['support'] or z['flight'] for z in trace),q
 if policy.startswith('flight'):
  assert q['stage']=='detained' and q['ended'] and q['raised'] and q['officer'] and any(z['flight'] for z in trace) and any(a['event']=='capture-end' and a.get('kind')=='boxed' for a in q['audit']),q
  if policy=='flight-search':assert q['escape']>=1 and q['rediscovered']>=1 and any(z['stage']=='patrol' for z in trace),q
 assert not errors and all(not z['assist'] and not z['auto'] for z in trace),(errors,q)
 print('FINAL',policy,{k:q[k] for k in ['t','x','s','rows','mode','stage','flight','police','officer','raised','ended','escape','rediscovered']},'errors',errors,flush=True)
 b.close()
