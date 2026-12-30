"""R71 actual game entry: same pose/speed camera and actual physics input.
Mobile-sized Chromium; not iPhone hardware performance."""
import os, json, math, pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 output={}
 for key,url in [('before',os.environ['KYOTO_BASE_URL']),('after',os.environ['KYOTO_TEST_URL'])]:
  errors=[]
  p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  p.evaluate("""()=>{window.r71Setup=(v=70/3.6)=>{reset(false);start();setAssist(false,true);
    const a=loopR26.project(-400,318),q=loopR26.point(a.m+12);
    Object.assign(state,q,{v,clock:29,turn:true,gear:1,hand:false,engine:true,go:true,gas:0,brake:0,steer:0,unit:-999,oncoming:-9999,passPending:true});
    Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
    trip.mode='free';keys={};touchDrive.axis=0;external=true;qualityMode='standard';resize();seasonR21.set('summer',false);applyAtmosphere('day',false);loopR26.updateTraffic=()=>{};driveAI=()=>{};trafficPosition=()=>{};syncModels(0);lastFrameDt=.12;
    r39Sport.update(state,sportManual(state,false),.05);
    return {x:state.x,s:state.s,a:state.a,v:state.v,limit:speedLimit(state)};
  };window.r71State=()=>({x:state.x,s:state.s,a:state.a,v:state.v,km:trip.km,fit:roadFits(state),fov:driverCam.fov,cam:driverCam.position.toArray(),quat:driverCam.quaternion.toArray(),weight:r50Camera.stats.weight,reason:r50Camera.stats.reason,draws:renderer.info.render.calls,tri:renderer.info.render.triangles,ctx:!context.isContextLost(),pitch:playerVisualR37.pitch,roll:playerVisualR37.roll,travel:playerVisualR37.travel,wing:document.getElementById('r39-motion').style.opacity,phase:r39Sport.stats?.phase??0,updates:r39Sport.stats?.updates??0,gear:r39Sport.label(state)})}""")
  def shot(n):
   if os.getenv('KYOTO_SKIP_SHOTS')!='1':p.screenshot(path=str(D/(key+'-'+n+'.png')),timeout=120000)
  p.evaluate("r71Setup();r50Camera.set('classic',false);for(let i=0;i<3;i++)render()")
  classic=p.evaluate("r71State()");shot('classic')
  p.evaluate("r50Camera.set('sport',false);for(let i=0;i<14;i++)render()")
  sport=p.evaluate("r71State()");shot('sport')
  assert classic['fit'] and sport['fit'] and sport['weight']>.99 and sport['reason']=='sport'
  # Actual input, same starting pose; sampled cumulative distance moves
  # the edge texture. Steering and pedal commands are identical.
  p.evaluate("r71Setup(55/3.6);r50Camera.set('sport',false)")
  trace=p.evaluate("""()=>{const rows=[];for(let i=0;i<80&&!trip.ended;i++){
   const g=loopR26.project(state.x,state.s,true),q=loopR26.point(g.m+max(5,state.v*.85));
   const goal=Math.atan2(state.x-q.x,q.s-state.s);
   touchDrive.axis=sat(angleDiff(goal,state.a)*4.5,-.98,.98);
   keys={KeyW:i<44,KeyS:i>=44};touchDrive.gas=i<44;touchDrive.brake=i>=44;
   step(.05);r39Sport.view(state);
   rows.push({...r71State(),contact:state.contact,steer:state.steer,gas:state.gas,brake:state.brake,engine:state.engine,ended:trip.ended});
  }keys={};touchDrive.gas=touchDrive.brake=false;return rows;}""")
  assert len(trace)==80 and all(r['fit'] and r['ctx'] and not r['contact'] and not r['ended'] and r['travel']<=.043001 for r in trace)
  # Render actual resulting braking pose, rather than a canned visual.
  p.evaluate("for(let i=0;i<2;i++)render()");shot('braking')
  # Original clean view on assistance, reverse, reduced-motion and eco.
  clean={}
  for case,setup in [('assisted',"r71Setup();setAssist(true,true);r39Sport.update(state,false,.05)"),
    ('reverse',"r71Setup();state.gear=-1;state.v=-2;r39Sport.update(state,false,.05)"),
    ('eco',"r71Setup();qualityMode='eco';resize()"),
    ('junction',"r71Setup();Object.assign(state,{x:-702,s:275,a:0,v:3,gear:1});syncModels(0)")]:
   clean[case]=p.evaluate(setup+";render();r71State()")
   assert clean[case]['wing']=='0' and clean[case]['ctx']
  p.emulate_media(reduced_motion='reduce')
  clean['reduced']=p.evaluate("r71Setup();r50Camera.set('sport',false);for(let i=0;i<3;i++)render();r71State()")
  assert clean['reduced']['wing']=='0' and clean['reduced']['ctx']
  assert not errors,errors
  output[key]={'classic':classic,'sport':sport,'trace':trace,'clean':clean,'errors':errors}
  print(key,'classic',classic,'sport',sport,'maxPitch',max(abs(x['pitch']) for x in trace),'maxTravel',max(x['travel'] for x in trace),'phaseUpdates',trace[-1]['updates'],flush=True)
  p.close()
 before,after=output['before'],output['after']
 for v in ['classic','sport']:
  assert before[v]['cam']==after[v]['cam'] and before[v]['quat']==after[v]['quat']
 assert abs(before['classic']['fov']-after['classic']['fov'])<.05
 assert after['sport']['fov']>before['sport']['fov']+.8
 assert after['trace'][-1]['updates']>10 and len({r['phase'] for r in after['trace']})>10
 for a,c in zip(before['trace'],after['trace']):
  assert all(abs(a[k]-c[k])<1e-8 for k in ['x','s','a','v','steer','km']), (a,c)
 (D/'results.json').write_text(json.dumps(output,ensure_ascii=False,indent=2))
 print('PASS: actual trajectories identical, moving edge texture, classic unchanged, sport lens stronger, suspension travel bounded',flush=True)
 b.close()
