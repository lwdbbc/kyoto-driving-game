"""Use actual game state and step, compare identical R40/R41 wet/dry road
and brake frames; fixture isolates traffic only, not an iPhone test."""
import json,os,pathlib,time
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','/tmp/r41-proof'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 results={}
 for version,url in [('r40',os.environ['KYOTO_BASE_URL']),('r41',os.environ['KYOTO_TEST_URL'])]:
  p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  p.evaluate("""()=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};reset(false);start();setAssist(false,true);Object.assign(state,{x:-680,s:318,a:-PI/2,v:0,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';external=true;qualityMode='standard';resize();seasonR21.set('rain',false);applyAtmosphere('day',false);syncModels(0);render()}""")
  p.keyboard.down('KeyW')
  data=p.evaluate("""()=>{let t=0,contact=0,off=0;while(state.v*3.6<65&&t<20){step(.05);t+=.05;contact+=+!!state.contact;off+=+!roadFits(state);}render();return {t,contact,off,x:state.x,s:state.s,v:state.v,stats:typeof r41RoadFeedback==='undefined'?null:{...r41RoadFeedback.stats},context:!renderer.getContext().isContextLost(),camera:driverCam.position.toArray(),rotation:driverCam.quaternion.toArray(),calls:renderer.info.render.calls}}""")
  print(version,'rain',data,flush=True);p.screenshot(path=str(D/f'{version}-rain.png'),timeout=90000)
  p.keyboard.up('KeyW');p.keyboard.down('KeyS')
  p.evaluate("applyAtmosphere('dusk',false);for(let i=0;i<20;i++)step(.05);render()")
  brake=p.evaluate("""()=>({v:state.v,brake:state.brake,x:state.x,s:state.s,camera:driverCam.position.toArray(),stats:typeof r41RoadFeedback==='undefined'?null:{...r41RoadFeedback.stats},bright:streetAtmosR15.brightness(),calls:renderer.info.render.calls})""")
  print(version,'brake',brake,flush=True);p.screenshot(path=str(D/f'{version}-brake.png'),timeout=90000)
  p.keyboard.up('KeyS')
  p.evaluate("seasonR21.set('summer',false);applyAtmosphere('day',false);external=false;keys.KeyW=true;for(let i=0;i<30;i++)step(.05);render()")
  cockpit=p.evaluate("""()=>({v:state.v,gas:state.gas,gear:r39Sport.label(state),stats:typeof r41RoadFeedback==='undefined'?null:{...r41RoadFeedback.stats},context:!renderer.getContext().isContextLost(),camera:driverCam.position.toArray()})""")
  print(version,'cockpit',cockpit,flush=True);p.screenshot(path=str(D/f'{version}-cockpit.png'),timeout=90000)
  if version=='r41':
   assert data['stats']['spray']>15 and data['stats']['rimMotion']>.2 and brake['stats']['brakeGlow']>.25 and brake['stats']['groundTriangles']>0 and brake['stats']['headTriangles']>0 and cockpit['stats']['spray']==0,(data,brake,cockpit)
   p.evaluate("external=true;seasonR21.set('rain',false);qualityMode='eco';resize();for(let i=0;i<25;i++)step(.05);render()")
   eco=p.evaluate("({...r41RoadFeedback.stats,context:!renderer.getContext().isContextLost()})")
   print('eco',eco,flush=True);assert not eco['spray'] and eco['rimMotion']==0 and eco['context'],eco
   p.evaluate("qualityMode='standard';resize()");p.emulate_media(reduced_motion='reduce');p.evaluate("for(let i=0;i<25;i++)step(.05);render()")
   reduced=p.evaluate("({...r41RoadFeedback.stats,context:!renderer.getContext().isContextLost()})")
   assert not reduced['spray'] and reduced['rimMotion']==0 and reduced['context'],reduced
   p.emulate_media(reduced_motion='no-preference');p.evaluate("reset(false);render()")
   assert p.evaluate("r41RoadFeedback.stats.spray===0&&r41RoadFeedback.stats.rimMotion===0")
  assert not errors and data['context'] and cockpit['context'] and not data['contact'] and not data['off'],(version,errors,data)
  results[version]={'rain':data,'brake':brake,'cockpit':cockpit,'errors':errors};p.close()
 assert results['r40']['rain']['camera']==results['r41']['rain']['camera'] and results['r40']['rain']['rotation']==results['r41']['rain']['rotation'] and results['r40']['rain']['t']==results['r41']['rain']['t'],results
 (D/'results.json').write_text(json.dumps(results,indent=2));b.close()
