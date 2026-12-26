"""Fictional game patrol follows a faster manual player on a controlled
empty rural lane. Actual vehicle/police/rule physics, no stage overrides.
Traffic spawning alone is frozen for the clear-road fixture."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','r37-patrol-speed-proof'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:8544/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);let r=loopR26.project(-680,318),q=loopR26.point(r.m);q.x+=4.1*cos(q.a);q.s+=4.1*sin(q.a);Object.assign(state,q,{v:55/3.6,clock:29,turn:true,unit:-33,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});loopR26.updateTraffic=()=>{};positionCar(player,state.x,state.s,state.a);}""")
 def chunk(n,brake=False):
  return p.evaluate("""([n,brake])=>{let rows=[],roadBad=0,policeBad=0,collision=0,high=0,maxPolice=0,minGap=999,overlap=0;for(let i=0;i<n&&!trip.ended;i++){
   const c=trip.flags.r35Case;if(brake){keys.KeyW=false;keys.KeyS=true;touchDrive.axis=0;}else{
    if(state.v<15.05)keys.KeyW=true;else if(state.v>15.5)keys.KeyW=false;
    const q=loopR26.project(state.x,state.s,true);if(q){let z=loopR26.point(q.m+max(5,state.v*.85));z.x+=4.1*cos(z.a);z.s+=4.1*sin(z.a);const want=Math.atan2(state.x-z.x,z.s-state.s);touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);}
   }
   step(.05);roadBad+=+!roadFits(state);collision+=+state.contact;
   if(impoundScene.active){high+=+(state.v>12.5);policeBad+=+!roadFits(impoundScene);maxPolice=max(maxPolice,abs(impoundScene.v));minGap=min(minGap,Math.hypot(state.x-impoundScene.x,state.s-impoundScene.s));overlap+=+(carContactDepth(state,impoundScene)>1e-5);}
   if(i%10===0||trip.flags.r35Case?.stage==='intercept')rows.push({time:trip.time,x:state.x,s:state.s,v:state.v,px:impoundScene.x,ps:impoundScene.s,pv:impoundScene.v,case:trip.flags.r35Case?.stage,gap:Math.hypot(state.x-impoundScene.x,state.s-impoundScene.s),refusal:trip.flags.r35Case?.refusal});
   if(!brake&&trip.flags.r35Case?.stage==='intercept')break;
   if(c?.done)break;
  }keys.KeyS=false;keys.KeyW=false;touchDrive.axis=0;return {rows,roadBad,policeBad,collision,high,maxPolice,minGap,overlap,case:trip.flags.r35Case||null,ended:trip.ended,infractions:trip.infractions,v:state.v,x:state.x};}""",[n,brake])
 chunks=[]
 for n in range(8):
  r=chunk(100);chunks.append(r);print('HIGH',n,r['x'],r['v'],r['maxPolice'],r['case'],r['roadBad'],r['policeBad'],r['overlap'],flush=True)
  if r['case'] and r['case']['stage'] in ['pass','block','intercept']:
   p.evaluate("""()=>{render();let x=(state.x+impoundScene.x)/2,s=(state.s+impoundScene.s)/2,y=gradeY(-x);driverCam.position.set(x+3,y+16,-s+22);driverCam.lookAt(V(x,y+1,-s));sky.position.copy(driverCam.position);cinema.draw(driverCam);}""")
   p.screenshot(path=str(D/f"{r['case']['stage']}.png"))
  if r['ended'] or r['case'] and r['case']['stage']=='intercept':break
 if chunks[-1]['case'] and chunks[-1]['case']['stage']=='intercept':
  r=chunk(650,True);chunks.append(r);print('OUTCOME',r['case'],r['ended'],flush=True)
  p.evaluate('render()');p.screenshot(path=str(D/'outcome.png'))
 result={'chunks':chunks,'maxPoliceKmh':max(c['maxPolice']*3.6 for c in chunks),'highSeconds':sum(c['high'] for c in chunks)*.05,'errors':errors}
 (D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 print('SUMMARY',result['maxPoliceKmh'],result['highSeconds'],errors,flush=True)
 assert not errors and not any(c['roadBad'] or c['policeBad'] or c['overlap'] or c['collision'] for c in chunks),result
 assert result['maxPoliceKmh']>56 and result['highSeconds']>10,result
 # This reproducible clear-road fixture reaches a physical front intercept.
 # Other occupied stretches can legitimately keep the cruiser following.
 assert any(c.get('case',{}).get('stage')=='intercept' for c in chunks) and chunks[-1]['ended'] and chunks[-1]['case']['review']>1.8,result
 assert not any(i['code']=='hit' for i in chunks[-1]['infractions']),result
 b.close()
