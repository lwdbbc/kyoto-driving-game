"""Real game-entry manual dynamics, deterministic empty rural straight,
then physical high-speed road/car collision and analog steering fixtures.
Only unrelated NPC progression is frozen during controlled measurements;
no engine/brake/steering/collision functions are replaced."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','r37-manual-proof'));D.mkdir(parents=True,exist_ok=True)
baseline=os.environ.get('KYOTO_BASELINE')=='1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8539/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print('ENTRY',p.evaluate('({version:KYOTO_ASSET_VERSION,context:!!context})'),flush=True)
 p.evaluate("""()=>{loopR26.updateTraffic=()=>{};driveAI=()=>{};window.r37Fixture=(x,s,a,v=0)=>{reset(false);start();setAssist(false,true);Object.assign(state,{x,s,a,v,gear:1,hand:false,engine:true,go:true,gas:0,brake:0,steer:0,clock:29,turn:true,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';keys={};touchDrive.axis=0;syncModels(0);return state;};}""")
 res={}
 # Physical engine curve with real road geometry and held W.
 p.evaluate('r37Fixture(-680,318,-PI/2)')
 p.keyboard.down('KeyW')
 res['accel']=p.evaluate("""()=>{let t=0,hit40=null,hit60=null,peak=0,bad=0,contact=0,rows=[];while(state.x<-443&&t<40){step(.05);t+=.05;let k=state.v*3.6;if(k>=40&&hit40===null)hit40=t;if(k>=60&&hit60===null)hit60=t;peak=max(peak,k);bad+=+!roadFits(state);contact+=+state.contact;if(Math.round(t*20)%20===0)rows.push([+t.toFixed(2),+k.toFixed(2),+state.x.toFixed(2)]);}return {hit40,hit60,peak,bad,contact,t,x:state.x,s:state.s,rows,infractions:trip.infractions.map(x=>x.code)};}""")
 p.keyboard.up('KeyW');print('ACCEL',res['accel'],flush=True);p.evaluate('render()');p.screenshot(path=str(D/'accel.png'))
 # Same 60 km/h initial fixture on actual road in both releases. Brake only.
 p.evaluate('r37Fixture(-525,318,-PI/2,60/3.6)')
 p.keyboard.down('KeyS')
 res['brake']=p.evaluate("""()=>{let t=0,bad=0,contact=0,rows=[];while(state.v>.025&&t<15){step(.05);t+=.05;bad+=+!roadFits(state);contact+=+state.contact;rows.push([+t.toFixed(2),+state.v.toFixed(3)]);}return {t,d:state.x+525,bad,contact,end:state.v,rows};}""")
 p.keyboard.up('KeyS');print('BRAKE',res['brake'],flush=True)
 # Analog half-turn at 60 km/h. Real contact and actual rack, quantify yaw
 # and lateral displacement in the first half second, before any road edge.
 res['steer']=p.evaluate("""()=>{let p=r37Fixture(-525,318,-PI/2,60/3.6),a=p.a,bad=0,contact=0,lat=0;touchDrive.axis=.62;let peakLat=0,maxRack=0;for(let i=0;i<10;i++){step(.05);bad+=+!roadFits(p);contact+=+p.contact;peakLat=max(peakLat,abs(p.v*p.v*Math.tan(p.steer)/2.97));maxRack=max(maxRack,abs(p.steer));}touchDrive.axis=0;return {yaw:abs(angleDiff(p.a,a)),lateral:abs(p.s-318),peakLat,maxRack,bad,contact,speed:p.v*3.6};}""");print('STEER',res['steer'],flush=True)
 # High-speed car ahead, actual motion through game step with 120ms
 # frame-sized input; the stationary AI is a real oriented body.
 res['car']=p.evaluate("""()=>{let p=r37Fixture(-500,318,-PI/2,70/3.6);Object.assign(ai,{gone:false,x:-476,s:318,a:-PI/2,v:0});keys.KeyW=true;let contact=0,bad=0,depth=-1,maxX=p.x;for(let i=0;i<20;i++){step(.12);contact+=+p.contact;bad+=+!roadFits(p);depth=max(depth,carContactDepth(p,ai));maxX=max(maxX,p.x);}keys.KeyW=false;return {contact,bad,depth,maxX,v:p.v,infractions:trip.infractions.map(i=>i.code)};}""");print('CAR',res['car'],flush=True)
 # Fast diagonal into actual road verge; bounding rectangle remains inside.
 res['road']=p.evaluate("""()=>{let p=r37Fixture(-520,318,-PI/2-.12,70/3.6);keys.KeyW=true;touchDrive.axis=.88;let contact=0,bad=0,dist=0;for(let i=0;i<40;i++){let x=p.x,s=p.s;step(.12);contact+=+p.contact;bad+=+!roadFits(p);dist+=Math.hypot(p.x-x,p.s-s);}keys.KeyW=false;touchDrive.axis=0;return {contact,bad,dist,v:p.v,infractions:trip.infractions.map(i=>i.code)};}""");print('ROAD',res['road'],flush=True)
 res['errors']=errors
 (D/'results.json').write_text(json.dumps(res,indent=2,ensure_ascii=False))
 assert not errors
 if not baseline:
  assert res['accel']['hit60'] and res['accel']['peak']>65 and not res['accel']['bad'] and not res['accel']['contact'],res['accel']
  assert 15<res['brake']['d']<35 and not res['brake']['bad'] and not res['brake']['contact'],res['brake']
  assert res['steer']['peakLat']<7 and not res['steer']['bad'] and not res['steer']['contact'],res['steer']
  assert res['car']['contact'] and res['car']['depth']<=1e-5 and not res['car']['bad'],res['car']
  assert res['road']['contact'] and not res['road']['bad'],res['road']
 b.close()
