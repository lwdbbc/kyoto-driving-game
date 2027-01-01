"""Continuous manual input (no position changes, traffic removals, or autopilot).
Deterministic browser clock, not physical iPhone. From initial game entry
via A and original uphill road toward B. Read-only map samples guide test driver.
"""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
ROAD=os.environ.get('ROAD','old')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 for id in ('#help','#eco','#closeSettings','#assistBtn'):p.locator(id).tap()
 p.evaluate('''()=>{const pad=el('rimPad'),box=pad.getBoundingClientRect(),cx=box.x+box.width/2,cy=box.y+box.height/2,id=555;
 const ev=(kind,x)=>new PointerEvent(kind,{pointerType:'mouse',pointerId:id,isPrimary:true,button:0,buttons:1,clientX:x,clientY:cy,bubbles:true,cancelable:true});pad.dispatchEvent(ev('pointerdown',cx));
 const held={W:false,S:false},key=(k,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k.toLowerCase(),code:'Key'+k,bubbles:true,cancelable:true}));
 const drive=(axis,gas,brake)=>{pad.dispatchEvent(ev('pointermove',cx-axis*max(54,min(86,kyotoLogicalSize().w*.082))));for(const [k,on] of Object.entries({W:gas,S:brake}))if(held[k]!==on){key(k,on);held[k]=on;}};
 const snap=()=>({t:trip.time,x:state.x,s:state.s,a:state.a,v:state.v*3.6,limit:speedLimit(state),rows:trip.infractions.map(x=>({code:x.code,where:x.where})),stage:trip.flags.r35Case?.stage,active:r35Enforcement.activeChase(),ended:trip.ended,fit:roadFits(state),contact:state.r54ContactKind,assisted,auto:r31Autopilot.enabled,near:r54CollisionCars(state).filter(o=>Math.hypot(o.x-state.x,o.s-state.s)<25).length,ring:loopR26.trafficCars().filter(o=>!o.pending).length,extra:typeof r99CivilianTraffic==='undefined'?null:{...r99CivilianTraffic.stats},signal:signalState.phase});
 window.r99Legal=([n,newRoad])=>{const log=[];for(let i=0;i<n&&!trip.ended;i++){
 const q=state,d=-q.x,m=roadPos(q.x,q.s),v=abs(q.v),limit=speedLimit(q);
 let plan=d>=129.5?forwardControl(q):{steer:followCurve(q,m),goal:d>=0?Math.min(7.4,r45CurvePace(z=>pose(z).a,m,1,(a,b)=>abs(a-b),10.5,1.15)):8};
 if(newRoad){
   if(loopR26.branch(q)){const t=loopR26.fullTargetR31(q);if(t){const dx=q.x-t.dest.x,ds=t.dest.s-q.s;plan={steer:Math.atan(5.94*sin(angleDiff(Math.atan2(dx,ds),q.a))/max(2.4,Math.hypot(dx,ds))),goal:t.goal};}}
   else if(q.x>-10&&q.s<255){const dx=q.x+2,ds=max(4,v*.75);plan={steer:Math.atan(5.94*sin(angleDiff(Math.atan2(dx,ds),q.a))/max(2.4,Math.hypot(dx,ds))),goal:min(9.8,sqrt(5**2+2*max(0,211-q.s)))};}
 }
 let goal=min(plan.goal,(limit-2.4)/3.6,r28Speed.cap(q),loopR26.capFor(q,20));
 let stopA=q.s<216.95&&q.s>178&&abs(q.x+2)<4&&cos(q.a)>.65&&(signalState.phase!==0||crossingBusy()||signalState.time>39.8);
 if(stopA){let gap=max(0,214.1-q.s);goal=min(goal,gap*.6,sqrt(2.2*gap));}
 const meet=hillMeetR24.cue(q);if(meet)goal=min(goal,meet.target);
 const ca=cos(q.a),sa=sin(q.a);for(const c of r54CollisionCars(q)){if(c.gone||c.pending)continue;const dx=c.x-q.x,ds=c.s-q.s,f=ds*ca-dx*sa,l=dx*ca+ds*sa;if(f<0||f>40||abs(l)>2.15)continue;const cv=max(0,(c.v||0)*cos((c.a||0)-q.a)),gap=max(0,f-(c.mesh?.halfL||2.5)-5.8);goal=min(goal,max(0,cv+(gap-max(1,v*1.35))*.45),sqrt(2.2*gap)+cv);}
 for(const w of walkers){const r=w.person.root;if(!r.visible)continue;const dx=r.position.x-q.x,ds=-r.position.z-q.s,f=ds*ca-dx*sa,l=dx*ca+ds*sa;if(f>0&&f<20&&abs(l)<1.6){const gap=max(0,f-4.7);goal=min(goal,gap*.63,sqrt(2.3*gap));}}
 const steeringLimit=sportRackLimit(q.v,.619/(1+.0132*q.v*q.v),q),raw=abs(plan.steer)<1e-4?0:Math.sign(plan.steer)*(.05+.95*pow(sat(abs(plan.steer)/steeringLimit),1/(1.22+.55*sat(v/13))));
 drive(raw,v<goal-.09,v>goal+.13||goal<.02);step(.02);
 if(i%50===0||q.contact||trip.infractions.length){log.push({...snap(),goal:goal*3.6,raw});}
 if(q.contact||trip.infractions.length||r35Enforcement.activeChase()||!roadFits(q)||(newRoad?-q.x>680:-q.x>715))break;
 }return {q:snap(),log};};
 }''')
 trace=[];q=None
 for i in range(150):
  z=p.evaluate('arg=>r99Legal(arg)',[200,ROAD=='new']);q=z['q'];trace.extend(z['log'])
  print(i,q,flush=True)
  (D/'trace.json').write_text(json.dumps({'trace':trace,'final':q,'errors':errors},ensure_ascii=False))
  if q['contact'] or q['rows'] or q['active'] or q['ended'] or not q['fit'] or q['x']<(-680 if ROAD=='new' else -715):break
 assert not errors and not q['rows'] and not q['active'] and not q['ended'] and q['fit'] and q['x']<(-680 if ROAD=='new' else -715) and all(not z['assisted'] and not z['auto'] and z['fit'] and not z['rows'] for z in trace),q
 print('MANUAL_PASS',q,flush=True)
 b.close()
