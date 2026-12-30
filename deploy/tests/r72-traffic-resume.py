"""R72 drive real game NPC collision, inspection, actual NPC resume and
driver forward continuation; physical lane legality regardless of tour flags.
Controlled initial actor positions; real controller/physics. Not iPhone Safari."""
import json,os,pathlib,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r72Base=()=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;keys={};touchDrive.axis=0;touchDrive.gas=touchDrive.brake=false;for(const w of walkers)w.person.root.visible=false;};
 window.r72Lane=(m,dir)=>{const z=loopR26.point(m);return dir>0?z:{x:z.x+4.1*cos(z.a),s:z.s+4.1*sin(z.a),a:z.a+PI}};
 window.r72Snapshot=()=>{const c=trip.flags.r35Case,n=window.r72Npc;return {t:trip.time,x:state.x,s:state.s,v:state.v,contact:state.contact,fit:roadFits(state),npc:n?{x:n.x,s:n.s,v:n.v,phase:n.phase??'lead',d:n.d,m:n.m,held:r72HoldTraffic(state,n),resume:r72MayResume(state,n),depth:carContactDepth(state,n)}:null,officer:impoundOfficer.root.visible,review:c?.review,stage:c?.stage,done:c?.done,ended:trip.ended,crash:trip.flags.r52Crash?.phase,rows:trip.infractions,modal:!document.getElementById('impoundModal').hidden,engine:state.engine,flags:{active:state.r26Active,north:state.r27NorthTurn,home:state.home}}};
 window.r72Run=(n,brake,dir=-1,cap=20,branch=true)=>{let data=[];for(let i=0;i<n&&!trip.ended;i++){if(branch){const g=loopR26.project(state.x,state.s,true),q=r72Lane(g.m+dir*max(4,abs(state.v)*.85),dir);touchDrive.axis=sat(angleDiff(Math.atan2(state.x-q.x,q.s-state.s),state.a)*4.5,-.98,.98)}else touchDrive.axis=0;
 keys={KeyW:!brake&&state.v<cap/3.6,KeyS:brake||state.v>(cap+2)/3.6};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;step(.05);data.push(r72Snapshot());}keys={};touchDrive.gas=touchDrive.brake=false;return data;};
 window.r72SetupLoop=()=>{r72Base();const m=loopR26.project(-400,318).m,q=r72Lane(m,-1);Object.assign(state,q,{v:18/3.6,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true,gear:1});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});driveAI=()=>{};trafficPosition=()=>{};updateExtraTraffic=()=>{};hillMeetR24.update=()=>{};
 loopR26.updateTraffic(state,.05);const c=loopR26.trafficCars().find(c=>c.dir===-1&&c.kind!=='bus');if(!c)throw Error('real loop car not visible');const m2=m-(2.42+c.mesh.halfL+.65);Object.assign(c,r72Lane(m2,-1),{m:m2,v:0,phase:'lane',pending:false,dir:-1});syncExtraTrafficVisual(c,state,0,true);window.r72Npc=c;syncModels(0);return r72Snapshot();};
 }""")
 def shot(n):
  if os.getenv('KYOTO_SKIP_SHOTS')=='1':return
  p.evaluate("()=>{external=true;syncModels(0);frames+=((24-frames%24)%24);render();}")
  p.screenshot(path=str(D/(n+'.png')),timeout=120000)
 setup=p.evaluate('r72SetupLoop()');print('SETUP',setup['npc'],setup['fit'],flush=True);assert setup['fit'] and setup['npc']['depth']<0
 trace=[]
 for _ in range(20):
  trace+=p.evaluate('r72Run(2,false,-1,20)')
  if trace[-1]['crash']:break
 assert trace[-1]['crash'] and trace[-1]['rows'][0]['actualImpact'] and trace[-1]['rows'][0]['cause']=='vehicle',trace[-1]
 impact=trace[-1];print('IMPACT',impact,flush=True)
 seen=False;reviewshot=False
 for _ in range(100):
  trace+=p.evaluate('r72Run(10,true,-1,20)')
  q=trace[-1]
  if q['officer'] and q['stage']=='review' and not reviewshot:seen=True;reviewshot=True;shot('01-officer-and-NPC-held')
  if q['stage']=='released' or q['ended']:break
 q=trace[-1];print('RELEASE',q,flush=True)
 assert seen and not q['ended'] and not q['modal'] and q['stage']=='released' and q['npc']['resume'],q
 held=[r for r in trace if r['npc']['held']]
 assert len(held)>5 and max(abs(r['npc']['v']) for r in held[1:])<.01
 # Keep the player stationary. The same visible vehicle, not a replacement,
 # must move away on its actual lane once the officer has released the case.
 move=p.evaluate('r72Run(80,true,-1,20)')
 d=math.hypot(move[-1]['npc']['x']-q['npc']['x'],move[-1]['npc']['s']-q['npc']['s'])
 print('NPC FORWARD AFTER RELEASE',d,move[-1]['npc'],flush=True)
 assert d>4 and move[-1]['npc']['v']>1 and not move[-1]['ended'] and all(r['npc']['depth']<=1e-5 for r in move)
 shot('02-NPC-moving-away')
 continued=p.evaluate('r72Run(60,false,-1,20)')
 distance=math.hypot(continued[-1]['x']-q['x'],continued[-1]['s']-q['s'])
 print('PLAYER CONTINUES',distance,continued[-1]['v'],len(continued[-1]['rows']),flush=True)
 assert distance>2 and not continued[-1]['ended'] and len(continued[-1]['rows'])==1
 shot('03-player-forward')
 results={'impact':impact,'released':q,'npcTravel':d,'playerTravel':distance,'trace':trace,'continued':continued}
 # Four physical legal lanes with navigation flags deliberately inconsistent.
 routes=p.evaluate("""()=>{const out=[];for(const name of ['loop-B-A','loop-A-B','old-A-B','old-B-A']){
 r72Base();Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});loopR26.updateTraffic=()=>{};driveAI=()=>{};trafficPosition=()=>{};updateExtraTraffic=()=>{};hillMeetR24.update=()=>{};
 const loop=name.startsWith('loop'),dir=name.endsWith('B-A')?(loop?1:-1):(loop?-1:1);
 const m=loop?loopR26.project(-585,318).m:430;
 let q=loop?r72Lane(m,dir):{x:-m,s:dir>0?lineS(m):downLineS(m),a:bearing(m)+(dir<0?PI:0)};
 Object.assign(state,q,{v:3,clock:29,turn:true,gear:1,unit:-9999,oncoming:-9999,passPending:true,r26Active:!loop,r27NorthTurn:!loop,home:false});
 const limit=speedLimit(state),frame=r35Enforcement.frame(state,true),x0=state.x,s0=state.s;
 for(let i=0;i<90&&!trip.ended;i++){
  let z;if(loop){const g=loopR26.project(state.x,state.s,true);z=r72Lane(g.m+dir*4,dir)}else{const d=-state.x+dir*4;z={x:-d,s:dir>0?lineS(d):downLineS(d)};}
  touchDrive.axis=sat(angleDiff(Math.atan2(state.x-z.x,z.s-state.s),state.a)*4,-.98,.98);
  keys={KeyW:state.v<4,KeyS:state.v>4.5};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;step(.05);
 }
 keys={};touchDrive.gas=touchDrive.brake=false;
 out.push({name,limit,frame,dist:Math.hypot(state.x-x0,state.s-s0),fit:roadFits(state),rows:trip.infractions,ended:trip.ended});
 }return out}""")
 print('LEGAL PHYSICAL ROUTES',routes,flush=True)
 assert all(r['fit'] and r['dist']>10 and not r['rows'] and not r['ended'] and not r['frame']['wrong'] for r in routes),routes
 assert all(r['limit']==(20 if r['name'].startswith('loop') else 40) for r in routes),routes
 results['routes']=routes
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 assert not errors,errors
 b.close()
