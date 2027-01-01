"""Actual staged virtual driving with ordinary pedal/steering physics.
Scenery diagnostics only; start positions controlled and incidental traffic
isolated. Captures every actual layer fade without altering release code."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.qaFades=[];const old=r79StreamFade.set;
 r79StreamFade.set=(layer,lo,hi)=>{if(layer&&/r95-village|r28-open-highland|r79-loop-nature|r79-shop-silhouette/.test(layer.g.name))qaFades.push({name:layer.g.name,lo,hi,t:performance.now(),time:state.time,x:state.x,s:state.s});old(layer,lo,hi);};
 modeChoice='free';reset(false);start();setAssist(false,true);external=true;qualityMode='eco';high=false;resize();
 const q=loopR26.point(loopR26.project(-430,317).m);Object.assign(state,q,{v:9,gear:1,hand:false,engine:true,go:true,clock:28,turn:true,unit:-9999,oncoming:-9999,passPending:true});
 Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='demo';offense=()=>{};driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};hillMeetR24.update=()=>{};hillMeetR24.current=()=>null;loopR26.updateTraffic=()=>{};loopR26.trafficCars=()=>[];updateExtraTraffic=()=>{};for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
 syncModels(0);render();
 window.qaAdvance=()=>{for(let j=0;j<4;j++){const z=loopR26.project(state.x,state.s,true),q=loopR26.point(z.m+5.5),axis=sat(angleDiff(Math.atan2(state.x-q.x,q.s-state.s),state.a)*4,-.98,.98);touchDrive.axis=axis;touchDrive.gas=state.v<10;touchDrive.brake=state.v>10.5;keys={KeyW:touchDrive.gas,KeyS:touchDrive.brake};step(.05);}render();return {x:state.x,s:state.s,m:loopR26.project(state.x,state.s).m,v:state.v,fit:roadFits(state),contact:state.contact,stats:{...r95Scenery.stats},layers:qaFades.splice(0),lost:context.isContextLost()}};}""")
 trace=[]
 for i in range(90):
  z=p.evaluate('qaAdvance()');trace.append(z)
  if i%15==0:print(i,z['x'],z['m'],z['fit'],z['stats'],flush=True)
  if z['contact'] or z['lost']:break
 (D/'trace.json').write_text(json.dumps(trace,indent=2))
 flat=[a for z in trace for a in z['layers']];first={};last={};trans=0;maxjump=0.;partial=0
 for a in flat:
  name=a['name'];amp=max(0,a['hi']-a['lo']);partial+=0<amp<.998
  if name not in first:first[name]=amp
  if name in last and a['t']-last[name][0]<100:
   jump=abs(amp-last[name][1]);maxjump=max(maxjump,jump);trans+=1
  last[name]=(a['t'],amp)
 result={'samples':len(flat),'partialSamples':partial,'maxAlphaChangeUnder100ms':maxjump,'transitionPairs':trans,'newVillageInitial':{k:v for k,v in first.items() if k.startswith('r95-village')},'travel':abs(trace[-1]['m']-trace[0]['m']),'errors':errors,'contact':any(z['contact'] for z in trace),'lost':any(z['lost'] for z in trace)}
 (D/'result.json').write_text(json.dumps(result,indent=2));print('RESULT',result,flush=True)
 assert result['travel']>70 and not result['contact'] and not result['lost'] and not errors
 assert partial>0 and all(v<.10 for v in result['newVillageInitial'].values()),result
 b.close()
