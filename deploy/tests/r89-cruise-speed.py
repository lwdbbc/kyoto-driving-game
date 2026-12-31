"""Unobstructed fixture segments use real automatic steering, pedals and rules."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 result=p.evaluate("""()=>{const out={};
 for(const [id,section,d] of [['bridge','bridge',43],['hanamikoji','hill',212],['ninen','loop',637],['sannen','loop',165]]){
  modeChoice='standard';reset(false);start();external=true;
  driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};loopR26.updateTraffic=()=>{};loopR26.trafficCars=()=>[];
  updateExtraTraffic=()=>{};hillMeetR24.update=()=>{};hillMeetR24.current=()=>null;r45NearbyPeople=()=>[];
  for(const o of extraTraffic){o.pending=true;o.mesh.root.visible=false;}
  Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});
  const z=section==='bridge'?{x:-2,s:d,a:0}:section==='hill'?{x:-d,s:lineS(d),a:bearing(d)}:
    loopR26.point(loopR26.project(-d,loopR26.siteS(id)).m);
  Object.assign(state,z,{v:0,gear:1,hand:false,clock:29,turn:section!=='bridge',unit:-9999,oncoming:-9999,passPending:true});
  positionCar(player,state.x,state.s,state.a);syncModels(0);
  if(!r31Autopilot.setEnabled(true))throw Error('could not enable '+id);
  const samples=[];let collisions=0,bad=0,maxOver=-100;
  for(let i=0;i<450;i++){
   if(section==='bridge'&&state.s>151||section==='hill'&&-state.x>282||id==='ninen'&&state.x> -554||id==='sannen'&&state.x>-84)break;
   step(.04);
   const speed=abs(state.v)*3.6,limit=speedLimit(state);
   maxOver=max(maxOver,speed-limit);collisions+=+!!state.contact;bad+=+!roadFits(state);
   if(i%5===0)samples.push({t:trip.time,x:state.x,s:state.s,speed,limit});
  }
  out[id]={samples,rows:trip.infractions,collisions,bad,maxOver,engaged:r31Autopilot.enabled};
 }
 return out;}""")
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 for id,case in result.items():
  speeds={limit:max((r['speed'] for r in case['samples'] if r['limit']==limit),default=0) for limit in (20,40)}
  print(id,speeds,'over',case['maxOver'],'contact',case['collisions'],'out',case['bad'],'rows',case['rows'],flush=True)
  assert not case['rows'] and not case['collisions'] and not case['bad'] and case['engaged'],case
  assert case['maxOver']<=.05,case['maxOver']
  assert speeds[40]>=39.5 if id=='bridge' else speeds[20]>=19.5,(id,speeds)
 assert not errors,errors
 b.close()
