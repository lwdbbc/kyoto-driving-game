import os,json,pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r35-rule-proof'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True);errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8539/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print('ready',flush=True)
 def shot(n):p.evaluate('render()');p.screenshot(path=str(out/(n+'.png')))
 def setup(zone='20',speed=0,wrong=False):
  return p.evaluate("""([zone,speed,wrong])=>{reset(false);start();setAssist(false,true);let q;if(zone==='bridge'){q={x:wrong?2:-2,s:62,a:0};}else{let x=zone==='20'?-606:-476,r=loopR26.project(x,318);q=loopR26.point(r.m);if(wrong){q.x+=4.1*cos(q.a);q.s+=4.1*sin(q.a);}}
   Object.assign(state,q,{v:speed/3.6,clock:29,turn:true,unit:-33,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);
   return {limit:speedLimit(state),frame:r35Enforcement.frame(state),x:state.x,s:state.s,a:state.a};}""",[zone,speed,wrong])
 def speedFixture(k,seconds):
  return p.evaluate("""([kmh,seconds])=>{const prev={x:state.x,s:state.s,v:kmh/3.6};for(let i=0;i<Math.round(seconds/.05);i++){state.time+=.05;trip.time+=.05;state.v=kmh/3.6;ruleStep(state,.05,prev);}
   return {speed:kmh,limit:speedLimit(state),warning:r35Enforcement.warning(state),money:trip.amount,infractions:trip.infractions,fast:trip.flags.fast,speedLock:trip.flags.speedLock};}""",[k,seconds])
 results={}
 for lim in [20,40]:
  setup(str(lim));a=speedFixture(lim*1.2-.05,3);assert not a['infractions'],a
  b1=speedFixture(lim*1.2,1.25);assert not b1['infractions'],b1
  c=speedFixture(lim,2);assert not c['infractions'],c
  d=speedFixture(lim*1.2,1.85);assert len(d['infractions'])==1 and d['infractions'][0]['amount']==1000,d
  shot('speed-'+str(lim))
  e=speedFixture(lim*1.35,10);assert len(e['infractions'])==1,e
  f=speedFixture(lim,3.1);g=speedFixture(lim*1.2,1.85);assert len(g['infractions'])==2,g
  results['threshold'+str(lim)]=[a,b1,c,d,e,f,g];print('threshold',lim,g,flush=True)
 setup('20',20)
 p.keyboard.down('KeyW')
 physical=p.evaluate("""()=>{let speeds=[],contacts=0;for(let i=0;i<100;i++){step(.05);if(state.contact)contacts++;speeds.push(state.v*3.6);}
 return {min:speeds[0],max:max(...speeds),contacts,amount:trip.amount,infractions:trip.infractions,assisted,enabled:r31Autopilot.enabled};}""")
 p.keyboard.up('KeyW');print('physical speed',physical,flush=True);assert physical['max']>24 and not physical['contacts'] and len(physical['infractions'])==1 and not physical['enabled'] and not physical['assisted'],physical;results['physical_speed']=physical;shot('physical-speed')
 # Actual AI lead, safe opposite lane, feathered gas + actual game steering
 # axis feedback. Only initial positions/speeds are fixtures.
 setup('bridge',35)
 p.evaluate("""()=>{Object.assign(ai,{gone:false,d:75,v:2.8,x:-2,s:75,a:0,stopped:false,departing:false});positionCar(lead,-2,75,0);state.unit=-33;state.oncoming=-9999;state.passPending=true;state.clock=-1;}""")
 p.keyboard.down('KeyW')
 overtake=p.evaluate("""()=>{let stage='before',contact=0,path=[],maxSpeed=0;
 for(let i=0;i<260;i++){
  if(i>=2&&stage==='before')stage='pass';
  // Legal passing now requires a deliberate pedal lift: full manual
  // throttle can exceed the 40 km/h posted limit after R37.
  keys.KeyW=state.v<10.7;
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
 p.keyboard.up('KeyW');print('overtake',overtake,flush=True);assert overtake['passes']==1 and not overtake['infractions'] and not overtake['contact'] and overtake['x']<-1.3,overtake;results['overtake']=overtake;shot('legal-pass')
 # Physically drive on the wrong side of the new loop without continuous
 # speed forcing. Then actual brake + police approach, walk, review release.
 def wrongCase(zone,repeated=False):
  loc=setup(zone,30,True)
  if repeated:p.evaluate("trip.flags.r35LastWrong=trip.time-5;trip.flags.r35WrongCount=1")
  a=p.evaluate("""()=>{let trace=[];for(let i=0;i<160&&!trip.flags.r35Case;i++){step(.05);if(i%10===0)trace.push({x:state.x,s:state.s,v:state.v,wrong:trip.flags.warnWrong||false});}
   return {trace,x:state.x,s:state.s,v:state.v,case:trip.flags.r35Case||null,police:{x:impoundScene.x,s:impoundScene.s,phase:impoundScene.phase,road:roadFits(impoundScene)},infractions:trip.infractions};}""")
  print('wrong dispatch',zone,repeated,a,flush=True);shot(('severe' if repeated else 'ordinary')+'-dispatch')
  p.keyboard.down('KeyS')
  stopped=p.evaluate("""()=>{let trace=[],offroad=0;for(let i=0;i<580&&!trip.ended&&trip.flags.r35Case&&!trip.flags.r35Case.done;i++){step(.05);if(impoundScene.active&&!roadFits(impoundScene))offroad++;if(i%20===0)trace.push({t:trip.time,x:state.x,s:state.s,v:state.v,px:impoundScene.x,ps:impoundScene.s,stage:trip.flags.r35Case.stage,scene:impoundScene.phase,visible:impoundCar.root.visible,officer:impoundOfficer.root.visible});}
   return {trace,offroad,ended:trip.ended,case:trip.flags.r35Case,infractions:trip.infractions,money:trip.amount,v:state.v,trapped:trip.flags.trapped,officer:impoundOfficer.root.visible,modal:!document.getElementById('impoundModal').hidden};}""")
  p.keyboard.up('KeyS');assert stopped['case']['done'] and stopped['case']['review']>1.8 and not stopped['offroad'] and bool(stopped['ended'])==repeated,stopped;print('case end',zone,repeated,stopped,flush=True);shot(('severe' if repeated else 'ordinary')+'-outcome')
  return {'setup':loc,'dispatch':a,'end':stopped}
 results['ordinary']=wrongCase('20',False)
 results['severe']=wrongCase('bridge',True)
 (out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
 print('errors',errs,flush=True);(out/'errors.json').write_text(json.dumps(errs));b.close()
