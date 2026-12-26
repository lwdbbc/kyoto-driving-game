"""R35: actual game entry and deterministic physical collision tick fixtures.
Static case uses real manual step() with held W; NPC cases fix ai at a known
location to isolate geometry, then feed the same requested bicycle-motion
increment through game constraints(). No physics code is mocked.
"""
import json,os,pathlib,base64
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r35-scrape-proof'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True)
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8576/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 baseline=os.getenv('KYOTO_BASELINE')=='1'
 if baseline:
  # Inject the measurement function only; R34 physics never calls it.
  src=(pathlib.Path(__file__).resolve().parents[2]/'drive.js').read_text()
  metric=src[src.index('function carContactDepth('):src.index('// Accept only a safe pose')]
  p.evaluate('()=>{window.carContactDepth='+metric+'}')
 print('ENTRY',p.evaluate('({version:KYOTO_ASSET_VERSION,wrapped:!!context,sights:sights.length})'),flush=True)
 if os.getenv('KYOTO_SCRAPE_SCREEN')=='1':p.evaluate('window.__scrapeScreen=true')
 scenarios=p.evaluate("""()=>{
 const position=(x,s,a,v)=>{reset(false);setAssist(false,true);Object.assign(state,{x,s,a,v,gear:1,hand:false,engine:true,go:true,gas:.75,brake:0,unit:-20,finish:false});Object.assign(ai,{x:100,s:1000,a:0,v:0});return state;};
 const results={};
 // Force a legitimate pose parallel to an existing left bridge curb.
 let q=position(-3.4,63,.12,2.8);while(roadFits({...q,x:q.x-.002}))q.x-=.002;
 let x=q.x,s=q.s,contacts=0,bad=0,minV=999;keys.KeyW=true;
 for(let i=0;i<65;i++){step(.04);contacts+=+q.contact;bad+=+!roadFits(q);minV=min(minV,abs(q.v));}
 keys.KeyW=false;results.roadSide={advance:q.s-s,lateral:q.x-x,contacts,bad,minV,v:q.v,errors:q.errors,infractions:trip.infractions.map(i=>i.code)};
 // An NPC fixed on the bridge, with a real oriented car-body contact. Use
 // game constraints, with the same per-tick proposal as step's integrator.
 function vehicle(name,heading,front=false,reverse=false){
  const q=position(-2.2,113,heading,reverse?-2.8:2.8);
  Object.assign(ai,{x:0,s:front?119:114.9,a:0,v:0});
  if(front){q.x=0;q.a=0;while(carContactDepth(q,ai)<-.006)q.s+=.002;}
  else{while(carContactDepth(q,ai)<-.006)q.x+=.002;}
  const initial={x:q.x,s:q.s,a:q.a};let contacts=0,badRoad=0,badCar=0,worst=-1;
  for(let i=0;i<70;i++){
   const prev={x:q.x,s:q.s,a:q.a,v:q.v};
   q.v=reverse?-2.8:2.8;q.x-=q.v*sin(q.a)*.04;q.s+=q.v*cos(q.a)*.04;
   constraints(q,prev);contacts+=+q.contact;badRoad+=+!roadFits(q);
   const depth=carContactDepth(q,ai);worst=max(depth,worst);badCar+=+(depth>1e-5);
  }
  results[name]={advance:q.s-initial.s,lateral:q.x-initial.x,contacts,badRoad,badCar,worst,v:q.v,errors:q.errors};
 }
 vehicle('carSide',-.12);
 // NPC's own movement has created a shallow 2cm side overlap. Old
 // rollback locks the player despite a safe outward escape being available.
 q=position(-1.86,113,0,2.8);Object.assign(ai,{x:0,s:116,a:0,v:0});
 const pinS=q.s,pinX=q.x,initialDepth=carContactDepth(q,ai);
 let pinContacts=0,increased=0,roadBad=0,lastDepth=initialDepth;
 for(let i=0;i<80;i++){
   const prev={x:q.x,s:q.s,a:q.a,v:q.v};
   q.v=2.8;q.s+=.112;constraints(q,prev);
   const depth=carContactDepth(q,ai);pinContacts+=+q.contact;
   increased+=+(depth>max(lastDepth,0)+1e-5);lastDepth=depth;roadBad+=+!roadFits(q);
 }
 results.npcPin={advance:q.s-pinS,lateral:q.x-pinX,contacts:pinContacts,initialDepth,endDepth:lastDepth,increased,roadBad};
 // Fixed, labeled QA inspection angle, same world coordinates on both
 // releases. Actual game scene, not composited vehicles or mock artwork.
 if(window.__scrapeScreen){
   syncModels(0);render();render();
   const y=player.root.position.y;driverCam.position.set(11,y+11,-118);
   driverCam.lookAt(V(-.3,y+.7,-118));driverCam.fov=57;driverCam.updateProjectionMatrix();sky.position.copy(driverCam.position);cinema.draw(driverCam);
   results.pinImage=renderer.domElement.toDataURL('image/png');
 }
 vehicle('carFront',0,true);
 // Head-on stop followed by reverse separation; no ghosting.
 q=state;const start=q.s;let reverseBad=0;
 for(let i=0;i<50;i++){const prev={x:q.x,s:q.s,a:q.a,v:q.v};q.v=-2.8;q.s-=.112;constraints(q,prev);reverseBad+=+(!roadFits(q)||carContactDepth(q,ai)>1e-5);}
 results.reverseEscape={distance:start-q.s,bad:reverseBad};
 return results;
 }""")
 if 'pinImage' in scenarios:(out/'pin-end.png').write_bytes(base64.b64decode(scenarios.pop('pinImage').split(',')[1]))
 print(json.dumps(scenarios,ensure_ascii=False,indent=2),flush=True)
 (out/'results.json').write_text(json.dumps(scenarios,ensure_ascii=False,indent=2))
 if baseline:
  assert not errs,errs
  b.close()
  raise SystemExit(0)
 assert scenarios['roadSide']['contacts']>0 and scenarios['roadSide']['advance']>5 and not scenarios['roadSide']['bad'],scenarios
 assert scenarios['carSide']['contacts']>0 and scenarios['carSide']['advance']>5 and not scenarios['carSide']['badRoad'] and not scenarios['carSide']['badCar'],scenarios
 assert scenarios['npcPin']['advance']>5 and scenarios['npcPin']['endDepth']<0 and not scenarios['npcPin']['increased'] and not scenarios['npcPin']['roadBad'],scenarios
 assert scenarios['carFront']['contacts']>0 and scenarios['carFront']['advance']<.02 and not scenarios['carFront']['badCar'],scenarios
 assert scenarios['reverseEscape']['distance']>5 and not scenarios['reverseEscape']['bad'],scenarios
 assert not errs,errs
 b.close()
