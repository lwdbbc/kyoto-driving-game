"""R37 fixed follow camera diagnostic: same car pose, velocity fixtures.
Speed-dependent optical angle only; no new camera motion. Browser, not iPhone.
"""
import json,os,pathlib,math
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r37-camera'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8617/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);let q=loopR26.project(-470,318);let z=loopR26.point(q.m);Object.assign(state,z,{gear:1,go:true,v:0,turn:true,clock:29});syncModels(0);external=true;render()}""")
 def sample(k,aid):
  return p.evaluate("""([k,aid])=>{setAssist(aid,true);state.v=k/3.6;const goal=r37ViewFov(state,true);driverCam.fov=goal;driverCam.updateProjectionMatrix();render();return {k,aid,goal,actual:driverCam.fov,base:baseFov,oldGoal:baseFov+sat(Math.abs(state.v)/14)*2.8,player:player.root.position.toArray(),cam:driverCam.position.toArray(),rotation:driverCam.quaternion.toArray(),geometry:roadFits(state)};}""",[k,aid])
 data=[]
 for k,aid in [(40,False),(60,False),(72,False),(72,True)]:
  r=sample(k,aid);data.append(r);print(r,flush=True);p.screenshot(path=str(D/f'{k}-{aid}.png'))
 assert abs(data[0]['goal']-data[0]['oldGoal'])<1e-8 and data[2]['goal']>data[2]['oldGoal']+.8 and data[2]['goal']<=data[2]['oldGoal']+1.8 and abs(data[3]['goal']-data[3]['oldGoal'])<1e-8
 for r in data:
  assert r['geometry'] and max(abs(a-c) for a,c in zip(data[0]['cam'],r['cam']))<1e-6 and max(abs(a-c) for a,c in zip(data[0]['rotation'],r['rotation']))<1e-6,r
 assert not errs,errs;(D/'results.json').write_text(json.dumps({'rows':data,'pageErrors':errs},indent=2));b.close()
