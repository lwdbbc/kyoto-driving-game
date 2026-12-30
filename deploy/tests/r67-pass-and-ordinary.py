import os,json,pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r35-rule-proof'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True);errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8539/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print('ready',flush=True)
 def shot(n):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':p.evaluate('render()');p.screenshot(path=str(out/(n+'.png')))
 def setup(zone='20',speed=0,wrong=False):
  return p.evaluate("""([zone,speed,wrong])=>{reset(false);start();setAssist(false,true);let q;if(zone==='bridge'){q={x:wrong?2:-2,s:62,a:0};}else{let x=zone==='20'?-606:-476,r=loopR26.project(x,318);q=loopR26.point(r.m);if(wrong){q.x+=4.1*cos(q.a);q.s+=4.1*sin(q.a);}}
   Object.assign(state,q,{v:speed/3.6,clock:29,turn:true,unit:-33,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);
   return {limit:speedLimit(state),frame:r35Enforcement.frame(state),x:state.x,s:state.s,a:state.a};}""",[zone,speed,wrong])
 def speedFixture(k,seconds):
  return p.evaluate("""([kmh,seconds])=>{const prev={x:state.x,s:state.s,v:kmh/3.6};for(let i=0;i<Math.round(seconds/.05);i++){state.time+=.05;trip.time+=.05;state.v=kmh/3.6;ruleStep(state,.05,prev);}
   return {speed:kmh,limit:speedLimit(state),warning:r35Enforcement.warning(state),money:trip.amount,infractions:trip.infractions,fast:trip.flags.fast,speedLock:trip.flags.speedLock};}""",[k,seconds])
 setup('bridge',35)
 p.evaluate("""()=>{Object.assign(ai,{gone:false,d:75,v:2.8,x:-2,s:75,a:0,stopped:false,departing:false});positionCar(lead,-2,75,0);state.unit=-33;state.oncoming=-9999;state.passPending=true;state.clock=-1;}""")
 p.keyboard.down('KeyW')
 overtake=p.evaluate("""()=>{let stage='before',contact=0,path=[],maxSpeed=0;
 for(let i=0;i<260;i++){
  if(i>=2&&stage==='before')stage='pass';
  // Legal passing now requires a deliberate pedal lift: full manual
  // throttle can exceed the 40 km/h posted limit after R37.
  keys.KeyW=state.v<10.72;keys.KeyS=state.v>10.9;
  if(stage==='pass'&&state.s>ai.s+6.5)stage='return';
  const x=stage==='pass'?2.0:-2.0;
  const desired=Math.atan2(state.x-x,7);
  touchDrive.axis=sat(angleDiff(desired,state.a)*4,-.98,.98);
  step(.05);if(state.contact)contact++;maxSpeed=max(maxSpeed,state.v*3.6);
  if(i%10===0)path.push({x:state.x,s:state.s,a:state.a,v:state.v,aiS:ai.s,stage,passing:trip.flags.r35Passing||false,wrong:trip.flags.warnWrong||false});
  if(stage==='return'&&state.x<-1.3&&abs(state.a)<.15)break;
 }
 touchDrive.axis=0;keys.KeyW=false;
 return {stage,contact,path,maxSpeed,passes:trip.flags.r35Passes||0,infractions:trip.infractions,case:trip.flags.r35Case||null,x:state.x,s:state.s,aiS:ai.s};}""")
 p.keyboard.up('KeyW');print('overtake',overtake,flush=True);assert overtake['maxSpeed']<40 and overtake['passes']==1 and not overtake['infractions'] and not overtake['contact'] and overtake['x']<-1.3,overtake;results={'overtake':overtake};shot('legal-pass')

 setup('40',30)
 p.evaluate("()=>{driveAI=()=>{};loopR26.updateTraffic=()=>{};trafficPosition=()=>{};for(const w of walkers)w.person.root.visible=false;qualityMode='standard';external=true;resize();}")
 trace=[];single_shot=False
 for i in range(100):
  row=p.evaluate("""i=>{for(let j=0;j<10&&!trip.ended;j++){
   const g=loopR26.project(state.x,state.s,true),q=loopR26.point(g.m+max(4,state.v*.9)),want=Math.atan2(state.x-q.x,q.s-state.s);
   touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);keys.KeyW=i<16&&state.v<49/3.6;keys.KeyS=i>=16||state.v>51/3.6;touchDrive.gas=keys.KeyW;step(.05);}
   const c=trip.flags.r35Case,u=r35Enforcement.supportPose(),ex=r35Enforcement.r62ExtraPose();keys={};touchDrive.gas=false;
   return {time:trip.time,speed:state.v*3.6,case:c?.stage,chase:!!c?.r65Chasing,heavy:c?r67HeavyEligible(trip.infractions,c):false,block:c?.r60BlockAt??null,support:u?.role??null,extra:!!ex,officer:impoundOfficer.root.visible,ending:trip.ended,rows:trip.infractions.map(r=>r.code)};
  }""",i)
  trace.append(row)
  if row['chase'] and not single_shot:single_shot=True;shot('single-patrol')
  if i%5==0:print('ORDINARY',row,flush=True)
  if row['ending']:break
 assert any(r['chase'] for r in trace) and trace[-1]['ending'] and any(r['officer'] for r in trace),trace[-5:]
 assert not any(r['heavy'] or r['block'] is not None or r['support']=='r60-cross' for r in trace),trace
 assert not any(r['support'] and r['extra'] for r in trace),trace
 assert not errs,errs
 results['ordinary']=trace
 (out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 shot('ordinary-check')
 b.close()
