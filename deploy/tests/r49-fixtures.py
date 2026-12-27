"""Actual game-world vending footprint and pedestrian clearance samples.
No artificial NPC teleport; explicit geometry path probes are labelled."""
import json,os,pathlib,math,base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];q.on('pageerror',lambda e:errs.append(str(e)))
 q.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 q.evaluate("""()=>{reset(false);start();setAssist(false,true);qualityMode='standard';resize();trip.mode='free';Object.assign(state,{x:-2.05,s:178,a:0,v:0,clock:29,turn:true,go:true});syncModels(0);render();}""")
 sites=[('gion',-2.05,178,0),('ninen',-590,318,-math.pi/2),('sannen',-115,286,-math.pi/2),('B',-700,270,-math.pi/2)]
 out=[]
 for label,x,s,a in sites:
  q.evaluate("""([x,s,a])=>{Object.assign(state,{x,s,a,v:0,gear:0,hand:true});state.time+=1;syncModels(0);render();}""",[x,s,a])
  for _ in range(10):
   q.evaluate('state.time+=.18;setTraffic(state.time,state.clock);render()')
  data=q.evaluate("""()=>{const fixtures=r45Solid.records.filter(o=>o.kind==='vending'),people=[];
   const add=(r)=>{if(!r||!r.visible||r.parent?.visible===false)return;const v=V().setFromMatrixPosition(r.matrixWorld);r.updateWorldMatrix(true,false);v.setFromMatrixPosition(r.matrixWorld);if(Math.hypot(v.x-state.x,v.z+state.s)<110)people.push({x:v.x,y:v.y,z:v.z});};
   for(const r of walkers)add(r.person.root);for(const r of idlePeople)add(r.m.root);for(const r of lotWalkers)add(r.root);
   for(const r of bridgeStrollers)add(r.m.root);for(const r of riverBankStrollers)add(r.m.root);
   if(typeof routeLife!=='undefined')for(const r of routeLife.activeRigs())add(r.rig.g);
   if(typeof gionCrowd!=='undefined')for(const r of gionCrowd.people)add(r.node?.g);
   const hits=[];for(const p of people)for(const o of fixtures){if(Math.abs(p.y-o.y)<1.45&&r45Solid.pointDepth(p.x,-p.z,o,.22)>1e-5)hits.push({p,o});}
   return {near:fixtures.filter(o=>Math.hypot(o.x-state.x,o.s-state.s)<100),total:fixtures.length,people:people.length,hits,stats:{...r45Solid.stats}};}""")
  print(label,'vending',data['total'],'near',len(data['near']),'people',data['people'],'hits',len(data['hits']),flush=True)
  if label=='B':
   raw=q.evaluate("()=>{external=true;syncModels(0);render();sky.position.copy(driverCam.position);cinema.draw(driverCam);return renderer.domElement.toDataURL('image/png').split(',')[1]}")
   (D/'B-scene.png').write_bytes(base64.b64decode(raw))
  out.append({'label':label,**data})
  assert not data['hits'],(label,data['hits'])
 # actual registered locations: machine center rejected, a safe point
 # outside it found, and an explicit crossing segment cannot traverse it.
 probes=q.evaluate("""()=>{const fs=r45Solid.records.filter(o=>o.kind==='vending'),result=[];
 for(const o of fs){const a=o.a,x=o.x,z=-o.s,y=o.y,r=.38,
  A={x:x-(o.w/2+.48)*cos(a),z:z+(o.w/2+.48)*sin(a)},B={x:x+(o.w/2+.48)*cos(a),z:z-(o.w/2+.48)*sin(a)};
  const center=r45Solid.walkerClear(x,y,z,r),corrected=r45Solid.safeWalker(x,y,z,x,z,r);
  const both=r45Solid.walkerClear(A.x,y,A.z,r)&&r45Solid.walkerClear(B.x,y,B.z,r);
  const swept=both?r45Solid.sweptWalker(B.x,y,B.z,A,r):null;
  result.push({x,z,w:o.w,d:o.d,center,corrected:corrected?{clear:r45Solid.walkerClear(corrected.x,y,corrected.z,r),distance:Math.hypot(corrected.x-x,corrected.z-z)}:null,both,swept});
 }return result;}""")
 assert probes and all(not v['center'] for v in probes) and all(not v['swept'] for v in probes if v['both']),probes
 assert any(v['both'] for v in probes),probes
 print('PROBES',len(probes),'sweep',sum(x['both'] for x in probes),'corrected',sum(bool(x['corrected']) for x in probes),flush=True)
 (D/'fixtures.json').write_text(json.dumps({'sites':out,'probes':probes,'errors':errs},ensure_ascii=False,indent=2));assert not errs
 b.close()
