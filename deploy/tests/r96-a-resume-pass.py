# R96: current ordinary-collision flow begins at single-car tail, not historical R52 crash warning.
import os,json,math,pathlib
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
results={}
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000);print('ready',flush=True)
 p.evaluate("""()=>{window.snap=()=>{const c=trip.flags.r35Case,n=window.npc;return {t:trip.time,x:state.x,s:state.s,v:state.v,contact:state.contact,npc:{x:n.x,s:n.s,v:n.v,phase:n.phase,d:n.d,m:n.m,held:r72HoldTraffic(state,n),resume:r72MayResume(state,n),depth:carContactDepth(state,n)},officer:impoundOfficer.root.visible,stage:c?.stage,done:c?.done,ended:trip.ended,crash:trip.flags.r52Crash?.phase,rows:trip.infractions.map(r=>({code:r.code,what:r.what,where:r.where})),signal:signalState.phase,cross:signalState.crossPhase,busy:crossingBusy(),walkers:walkers.map(w=>({x:w.wx,s:w.ws,c:w.crossing,side:w.side,vis:w.person.root.visible,goal:-w.z})),priority:signalState.priority,clock:state.clock}};
 window.base=()=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;keys={};touchDrive.axis=0;touchDrive.gas=touchDrive.brake=false;};
 window.run=(n,brake)=>{for(let i=0;i<n&&!trip.ended;i++){keys={KeyW:!brake&&state.v<4.3,KeyS:brake||state.v>4.8};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;step(.05);}keys={};touchDrive.gas=touchDrive.brake=false;return snap();};
 window.setup=(kind)=>{base();Object.assign(state,{v:0,clock:8,turn:false,unit:-9999,oncoming:-9999,passPending:true,gear:1});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};if(kind==='lead'){Object.assign(ai,pose(216.5),{d:216.5,gone:false,v:0,stopped:true,departing:false});Object.assign(state,pose(210.8),{v:4.3});window.npc=ai;loopR26.updateTraffic=()=>{};updateExtraTraffic=()=>{};}
 else if(kind==='ring'){Object.assign(state,loopR26.point(loopR26.length-190),{r26Active:true,v:0});loopR26.updateTraffic(state,.05);loopR26.updateTraffic(state,.05);const c=loopR26.trafficCars().find(c=>c.dir===1&&c.kind!=='bus');if(!c)throw Error('ring missing');const q=loopR26.project(2.15,249.25);Object.assign(c,loopR26.point(q.m),{m:q.m,dir:1,v:0,phase:'lane',pending:false});syncExtraTrafficVisual(c,state,0,true);Object.assign(state,loopR26.point(q.m-(2.42+c.mesh.halfL+.8)),{v:4.3});syncExtraTrafficVisual(c,state,0,true);window.npc=c;for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}updateExtraTraffic=()=>{};}
 syncModels(0);return snap();};
 }""")
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')=='1':return
  p.evaluate("()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}");p.screenshot(path=str(D/(name+'.png')),timeout=120000)
 kind=os.environ.get('KIND','lead')
 if kind in ('lead','ring'):
  print('setup',p.evaluate('setup('+json.dumps(kind)+')'),flush=True)
  for i in range(20):
   r=p.evaluate('run(2,false)')
   if r['rows']:break
  assert r['stage']=='tail' and r['rows'][0]['what']=='追尾碰撞' and 'A' in r['rows'][0]['where'],r
  impact=r;print('impact',r,flush=True);seen=False;trace=[]
  for i in range(80):
   r=p.evaluate('run(10,true)');trace.append(r)
   if r['stage']=='review' and r['officer'] and not seen:seen=True;shot(kind+'-01-officer-review')
   if r['stage']=='released':break
  assert seen and r['stage']=='released' and r['npc']['resume'] and not r['ended'],r
  release=r
  for i in range(80):
   r=p.evaluate('run(10,true)');trace.append(r)
   d=math.hypot(r['npc']['x']-release['npc']['x'],r['npc']['s']-release['npc']['s'])
   if d>7 and r['npc']['x']<9000:break
   if r['ended']:break
  assert d>7 and r['npc']['x']<9000 and not r['ended'] and len(r['rows'])==1 and r['npc']['depth']<0,r
  print('front leaves',kind,'after release',r['t']-release['t'],'travel',d,flush=True)
  shot(kind+'-02-front-driving-away')
  # Follow slowly after the front car has released the lane; no unsignalled crossing.
  move=p.evaluate('run(55,false)');dp=math.hypot(move['x']-release['x'],move['s']-release['s'])
  print('player resumes',dp,move['rows'],move['ended'],flush=True)
  assert dp>4 and not move['ended'] and len(move['rows'])==1,move
  shot(kind+'-03-player-resumes')
  # Keep both actors driving, until the *same* NPC has exited the junction.
  exit=move
  for _ in range(12):
   if (kind=='lead' and (exit['npc']['x']<=-17 or exit['npc']['x']>9000)) or (kind=='ring' and exit['npc']['s']<220):break
   exit=p.evaluate('run(10,false)')
  assert not exit['ended'] and len(exit['rows'])==1 and ((kind=='lead' and (exit['npc']['x']<=-17 or exit['npc']['x']>9000)) or (kind=='ring' and exit['npc']['s']<220)),exit
  print('cleared A',kind,exit['npc'],flush=True)
  shot(kind+'-04-cleared-junction')
  results.update(impact=impact,release=release,front=r,player=move,exit=exit,npcTravel=d,playerTravel=dp,trace=trace)
 else:
  p.evaluate("""()=>{base();Object.assign(state,{x:-2,s:169,a:0,v:7.1,clock:28,unit:-9999,oncoming:-9999,passPending:true,gear:1,turn:false});Object.assign(ai,pose(184),{d:184,gone:false,v:0,stopped:true,departing:false});positionCar(lead,ai.x,ai.s,ai.a);
   driveAI=()=>{state.clock+=.05;setTraffic(state.time,state.clock)};trafficPosition=()=>{};mobilePatrol=()=>{};updateExtraTraffic=()=>{};loopR26.updateTraffic=()=>{};hillMeetR24.update=()=>{};for(const c of extraTraffic){c.pending=true;c.mesh.root.visible=false;}
  }""")
  over=p.evaluate("""()=>{let stage='approach',path=[],maxSpeed=0,contact=0;
   for(let i=0;i<240&&!trip.ended;i++){
    if(i>=6&&stage==='approach')stage='pass';
    if(stage==='pass'&&state.s>ai.s+6.2)stage='return';
    const x=stage==='pass'?2.0:-2.0,steer=Math.atan2(state.x-x,7.5);
    touchDrive.axis=sat(angleDiff(steer,state.a)*4,-.98,.98);
    keys={KeyW:state.v<9.15,KeyS:state.v>9.45};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;
    step(.05);maxSpeed=max(maxSpeed,abs(state.v)*3.6);if(state.contact)contact++;
    if(i%10===0)path.push({x:state.x,s:state.s,speed:abs(state.v)*3.6,limit:speedLimit(state),stage,passing:trip.flags.r35Passing||false,rows:trip.infractions.map(r=>r.code)});
    if(stage==='return'&&state.x<-1.35&&abs(state.a)<.2)break;
   }
   touchDrive.axis=0;keys={};touchDrive.gas=touchDrive.brake=false;
   return {stage,path,maxSpeed,contact,passes:trip.flags.r35Passes||0,rows:trip.infractions,case:trip.flags.r35Case||null,x:state.x,s:state.s,limit:speedLimit(state),ended:trip.ended};
  }""")
  print('overtake',over,flush=True)
  assert over['stage']=='return' and over['x']<-1.35 and over['passes']==1 and not over['contact'] and not over['rows'] and not over['case'] and over['maxSpeed']<40,over
  shot('04-legal-pass-restored-lane')
  results['overtake']=over
  # Actual unverified opposing-lane motion, and measured speed above a posted limit, still count.
  checks=p.evaluate("""()=>{let out=[];for(const kind of ['wrong','fast']){
   base();Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});Object.assign(state,{x:kind==='wrong'?2:-2,s:80,a:0,v:kind==='wrong'?7.5:14,clock:-1,unit:-9999,oncoming:-9999,passPending:true,gear:1,turn:false});
   for(let i=0;i<85&&!trip.ended;i++){keys={KeyW:state.v<(kind==='wrong'?7.8:13.6),KeyS:state.v>(kind==='wrong'?8.2:14.2)};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;step(.05);}
   out.push({kind,rows:trip.infractions.map(r=>({code:r.code,speed:r.speed,limit:r.limit,where:r.where})),s:state.s});
   }return out}""")
  print('actual offenses',checks,flush=True)
  assert any(r['code']=='wrong' for r in checks[0]['rows']) and any(r['code']=='fast' and r['speed']>r['limit'] for r in checks[1]['rows']),checks
  results['checks']=checks
 assert not errors,errors
 (D/(kind+'-results.json')).write_text(json.dumps(results,ensure_ascii=False,indent=2))
 b.close()
