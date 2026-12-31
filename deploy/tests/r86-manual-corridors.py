"""Continuous manual pedal/steering checks on every legal road corridor, both
directions. Controlled initial pose; traffic removed only to isolate road/limit
false positives; natural signal/traffic cases are independently tested by R78.
No coordinates are set after the run starts."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.mc86=(key,from,to,lo,hi)=>{
 const dir=Math.sign(to-from),f={key,dir,lo,hi};modeChoice='standard';reset(false);start();setAssist(false,true);external=true;keys={};touchDrive.axis=0;touchDrive.gas=touchDrive.brake=false;
 Object.assign(state,{...r35Enforcement.pose(f,from,0),v:0,gear:1,hand:false,engine:true,go:true,clock:29,turn:true,unit:-9999,oncoming:-9999,passPending:true,entry:'',parked:''});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
 driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};loopR26.updateTraffic=()=>{};updateExtraTraffic=()=>{};for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
 for(const w of walkers)w.person.root.visible=false;
 positionCar(player,state.x,state.s,state.a);syncModels(0);let out=[],done=false,dist=0,minMargin=999;
 for(let i=0;i<18000&&!trip.ended;i++){
 const m=key==='loop'?loopR26.project(state.x,state.s,true).m:key==='bridge'||key==='southB'?state.s:-state.x;
 const k=abs(state.v)*3.6,lim=speedLimit(state),ahead=r35Enforcement.pose(f,m+dir*max(3.5,abs(state.v)*.9),0),ahead2=r35Enforcement.pose(f,m+dir*max(12,abs(state.v)*2.5),0);
 const a=Math.atan2(state.x-ahead.x,ahead.s-state.s);touchDrive.axis=sat(angleDiff(a,state.a)*4.5,-.96,.96);
 const target=min(key==='hill'?19:50,lim-2.5,speedLimit(ahead2)-2.5), stop=(to-m)*dir;
 if(stop<2){done=true;break;}
 keys={KeyW:k<target-.35,KeyS:k>target+.5};touchDrive.gas=keys.KeyW;touchDrive.brake=keys.KeyS;
 const x=state.x,s=state.s;step(.04);dist+=Math.hypot(state.x-x,state.s-s);
 if(i%80===0||trip.infractions.length||i===17999)out.push({i,t:trip.time,m,x:state.x,s:state.s,k:abs(state.v)*3.6,lim:speedLimit(state),guide:assisted,auto:r31Autopilot.enabled,wrong:r35Enforcement.frame(state,true)?.wrong,fit:roadFits(state),contact:state.r54ContactKind,rows:trip.infractions.map(r=>({code:r.code,where:r.where})),active:r35Enforcement.activeChase(),ended:trip.ended});
 if(trip.infractions.length||r35Enforcement.activeChase()||state.r54ContactKind)break;
 }
 keys={};touchDrive.gas=touchDrive.brake=false;touchDrive.axis=0;return {done,dist,out,audit:trip.flags.r86Audit||[],rows:trip.infractions,ended:trip.ended};};}""")
 # Stop before actual intersections, which the signal tests cover separately;
 # the main and new branches meet at both A/B. Reverse checks use the same
 # physical road and actual opposite-direction traffic lane.
 L=p.evaluate('loopR26.length')
 cases=[('bridge',32,211,12,218),('city',22,124,16,127),('hill',150,674,145,684),('hill',729,885,720,911),('loop',40,L-66,12,L-65)]
 result={}
 for key,fr,to,lo,hi in cases:
  for a,z in ((fr,to),(to,fr)):
   name=f'{key}-{a:.1f}-{z:.1f}';v=p.evaluate('a=>mc86(...a)',[key,a,z,lo,hi]);result[name]=v
   print(name,v['done'],round(v['dist'],1),v['rows'],v['out'][-1] if not v['done'] else '',flush=True)
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 for k,v in result.items():
  assert v['done'] and not v['rows'] and not v['ended'] and all(not q['active'] and not q['rows'] and not q['ended'] and not q['auto'] and not q['guide'] and q['fit'] for q in v['out']),(k,v['out'][-1])
 assert not errors,errors
 b.close()
