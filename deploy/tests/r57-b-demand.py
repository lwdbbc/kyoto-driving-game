"""Actual mobile-sized browser game: four B approaches, shared signal
display/controller, emergency priority, pedestrian protection and clearance.
Controlled start positions and controlled emergency unit fixture; no iPhone claim.
"""
import os,pathlib,json
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r57Pose=(d,dist=0)=>{
  if(d===0){let n=686-dist;return {x:-n,s:lineS(n),a:bearing(n)}}
  if(d===1){let n=716.1+dist;return {x:-n,s:downLineS(n),a:bearing(n)+PI}}
  if(d===2)return {x:-697.9,s:289.1+dist,a:PI};
  return {x:-702.15,s:251-dist,a:0};
 };
 window.r57Setup=(dir,t=0,dist=0)=>{modeChoice='standard';reset(false);start();setAssist(false,true);Object.assign(state,r57Pose(dir,dist),{v:0,gear:1,hand:false,engine:true,go:true,clock:29,turn:true,time:t,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='standard';keys={};touchDrive.axis=0;syncModels(0);return state;};
 window.r57Signal=()=>({aspect:[0,1,2,3].map(d=>loopR26.aspect(state,d)),walk:loopR26.pedestrianAspect(state),...loopR26.signalAuditB(state)});
 }""")
 # Load actual B junction scene, then independently test all four approaches
 # with normal vehicle physics.
 p.evaluate("r57Setup(0,0,11);external=true;qualityMode='standard';resize();syncModels(0)")
 for i in range(45):
  v=p.evaluate("render();({heads:r37BJunction.stats.heads.length,shops:r37BShops.stats.built})")
  if v['heads']==4 and v['shops']==8:break
 assert v['heads']==4 and v['shops']==8,v
 heads=p.evaluate("r37BJunction.stats.heads");assert all(h['vehicleHeadCount']==1 for h in heads),heads
 # Demand controller fixture checks: previous arm just entered green;
 # arriving vehicle must receive its turn once the minimum current green
 # plus yellow/clearance has expired. No other empty arm consumes a slot.
 timing=p.evaluate("""()=>{let out=[],conflicts=0,walkOverlap=0;
 for(let d=0;d<4;d++){
  let q={...r57Pose((d+1)%4,0),gear:1,v:0,time:0};
  let initial=loopR26.aspect(q,(d+1)%4);Object.assign(q,r57Pose(d,0));let first=null,ph=[];
  for(let i=1;i<160;i++){
   q.time=i*.05;const a=[0,1,2,3].map(j=>loopR26.aspect(q,j)),w=loopR26.pedestrianAspect(q);
   conflicts+=+(a.filter(x=>x!==2).length>1);walkOverlap+=+(w===0&&a.some(x=>x!==2));
   const k=loopR26.signalAuditB(q).kind;if(ph.at(-1)?.kind!==k)ph.push({kind:k,t:q.time});
   if(a[d]===0){first=q.time;break}
  }out.push({d,initial,first,ph});
 }return {out,conflicts,walkOverlap}}""")
 print('DEMAND SWITCH',timing,flush=True);assert all(z['initial']==0 and z['first'] is not None and z['first']<=4.15 for z in timing['out']) and not timing['conflicts'] and not timing['walkOverlap'],timing
 # WALK has ten seconds, then two all red. Driver arrives nearly
 # immediately after walk starts; countdown not fabricated, priority
 # can interrupt and does not grant a new pedestrian phase while active.
 ped=p.evaluate("""()=>{let q={x:-500,s:270,a:0,gear:1,v:0,time:0};loopR26.aspect(q,0);q.time=12.1;
 const before=loopR26.pedestrianAspect(q);Object.assign(q,r57Pose(0));let first=null,walk=0,conflict=0,ph=[];
 for(let i=0;i<270;i++){q.time=12.15+i*.05;const a=[0,1,2,3].map(j=>loopR26.aspect(q,j)),w=loopR26.pedestrianAspect(q);
 const k=loopR26.signalAuditB(q).kind;if(ph.at(-1)?.kind!==k)ph.push({kind:k,t:q.time});
 walk+=+(w===0)*.05;conflict+=+(w===0&&a.some(x=>x!==2));if(a[0]===0){first=q.time-12.1;break}}
 return {before,first,walk,conflict,ph}}""")
 print('WALK CLEARANCE',ped,flush=True);assert ped['before']==0 and ped['first'] is not None and 11.95<=ped['first']<=12.2 and not ped['conflict'],ped
 # Priority uses the actual emergency unit pose; an upstream stationary
 # unit misses the box and does not seize the signals. Controlled fixture
 # deliberately uses the same public contract as the real chase module.
 priority=p.evaluate("""()=>{const old=r35Enforcement.priorityUnits;let units=[];r35Enforcement.priorityUnits=()=>units;
 try{const q={...r57Pose(0),gear:1,v:0,time:0};
 const normal=loopR26.canEnterB(q,0);units=[{x:-680,s:270,a:PI/2,v:0}];q.time=.1;
 const stationary=loopR26.canEnterB(q,0);units[0].v=4;q.time=.2;
 const during={...loopR26.signalAuditB(q),aspects:[0,1,2,3].map(d=>loopR26.aspect(q,d)),walk:loopR26.pedestrianAspect(q),can:loopR26.canEnterB(q,0)};
 units=[];q.time=.3;const clearance=loopR26.signalAuditB(q).kind;q.time=1.35;const restored=loopR26.canEnterB(q,0);
 return {normal,stationary,during,clearance,restored};}finally{r35Enforcement.priorityUnits=old;}}""")
 print('PRIORITY',priority,flush=True);assert priority['normal'] and priority['stationary'] and priority['during']['priority'] and priority['during']['aspects']==[2]*4 and priority['during']['walk']==2 and not priority['during']['can'] and priority['clearance']=='clear' and priority['restored'],priority
 # Each physical approach starts with a controlled prior phase, then
 # proceeds under the real driver pedals, steering and collision system.
 runs=[]
 for d in range(4):
  res=p.evaluate("""d=>{r57Setup((d+1)%4,0,0);loopR26.aspect(state,(d+1)%4);Object.assign(state,r57Pose(d,8),{time:.05,v:0,r27BMovement:null});external=true;syncModels(0);
  const waitStart=state.time;let first=null,entry=null,blocked=0,contacts=0,bad=0,conflict=0,trace=[],i;
  const done=()=>d===0?state.x<-724:d===1?state.x>-676:d===2?state.s<246:state.s>299;
  function target(){let n=-state.x;if(d===0)return {x:state.x-5,s:lineS(n+5)};if(d===1)return{x:state.x+5,s:downLineS(n-5)};return d===2?{x:-697.9,s:state.s-5}:{x:-702.15,s:state.s+5};}
  const crossed=()=>d===0?state.x<=-689:d===1?state.x>=-713:d===2?state.s<=286:state.s>=254;
  for(i=0;i<1600&&!done()&&!trip.ended;i++){
   const approach=loopR26.bApproach(state),permit=loopR26.canEnterB(state,d),before=loopR26.aspect(state,d);
   if(permit&&first===null)first=state.time-waitStart;
   const z=target(),want=Math.atan2(state.x-z.x,z.s-state.s);touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.92,.92);
   const v=approach&&!permit&&!crossed()?Math.min(4.6,Math.sqrt(2.8*Math.max(0,approach.gap)),Math.max(0,approach.gap)*.8):4.6;
   keys.KeyW=state.v<v-.15;keys.KeyS=state.v>v+.15;
   if(approach&&!permit&&state.v<.15&&approach.gap<12)blocked++;
   step(.05);
   const now=loopR26.signalAuditB(state);if(trace.at(-1)?.kind!==now.kind||trace.at(-1)?.dir!==now.dir)trace.push({kind:now.kind,dir:now.dir,t:state.time,x:state.x,s:state.s});
   if(crossed()&&entry===null)entry={t:state.time,signal:before,x:state.x,s:state.s};
   contacts+=+state.contact;bad+=+!roadFits(state);conflict+=+([0,1,2,3].filter(q=>loopR26.green(state,q)).length>1);
  }touchDrive.axis=0;keys={};return {d,first,blocked:blocked*.05,entry,contacts,bad,conflict,trace,t:state.time,x:state.x,s:state.s,done:done(),rows:trip.infractions,ended:trip.ended};}""",d)
  print('DRIVE',res,flush=True);runs.append(res)
  assert res['done'] and res['first'] is not None and res['entry']['signal']!=2 and not res['contacts'] and not res['bad'] and not res['rows'] and not res['conflict'] and not res['ended'],res
  p.evaluate("""d=>{r57Setup(d,0,6);loopR26.aspect(state,d);external=true;syncModels(0);render()}""",d)
  p.screenshot(path=str(D/f'B-approach-{d}.png'),timeout=90000)
 # Visually check the former second vehicle head is gone in the real scene.
 # The red/green plates remain derived from one authority.
 p.evaluate("r57Setup(1,0,0);loopR26.aspect(state,1);Object.assign(state,r57Pose(0,6),{time:.05});external=true;syncModels(0);render()")
 p.screenshot(path=str(D/'B-west-red.png'),timeout=90000)
 assert not errors,errors
 (D/'results.json').write_text(json.dumps({'heads':heads,'timing':timing,'ped':ped,'priority':priority,'runs':runs,'errors':errors},ensure_ascii=False,indent=2));print('PASS',errors,flush=True)
 b.close()
