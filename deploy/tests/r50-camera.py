"""R50 normal/sport same-position actual screenshots and drive regression.
Browser Apple UA at mobile viewport (not iPhone native performance).
"""
import os, json, math, pathlib, base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR'])
D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('crash',lambda:errs.append('crash'))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 # Original test route, standard quality, same fixed start and game speed.
 p.evaluate("""()=>{window.r50TestSetup=(v=60/3.6)=>{
    reset(false);start();setAssist(false,true);
    const a=loopR26.project(-400,318),q=loopR26.point(a.m+12);
    Object.assign(state,q,{v,clock:29,turn:true,gear:1,hand:false,engine:true,go:true,gas:0,brake:0,steer:0,unit:-999,oncoming:-9999,passPending:true});
    Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
    trip.mode='free';keys={};touchDrive.axis=0;external=true;
    qualityMode='standard';resize();seasonR21.set('summer',false);applyAtmosphere('day',false);
    loopR26.updateTraffic=()=>{};driveAI=()=>{};syncModels(0);lastFrameDt=.12;
    return {x:state.x,s:state.s,a:state.a,v:state.v,limit:speedLimit(state)};
   };return r50TestSetup()}""")
 assert p.evaluate("r50Camera.mode==='classic'"),'new client defaults to old view'
 # User menu control, not hidden function.
 p.evaluate('toggleMenu(true)')
 p.locator('#r50ExteriorCamera').select_option('classic')
 p.screenshot(path=str(D/'menu.png'),timeout=90000)
 p.locator('#resume').click()
 p.evaluate('r50TestSetup()')
 def render_shot(name,n):
  d=p.evaluate("""n=>{for(let i=0;i<n;i++)render(); const o=player.root.position,m=r50Camera.stats;
   return {x:state.x,s:state.s,a:state.a,v:state.v,fov:driverCam.fov,cam:driverCam.position.toArray(),quat:driverCam.quaternion.toArray(),height:driverCam.position.y-o.y,distance:Math.hypot(driverCam.position.x-o.x,driverCam.position.z-o.z),mode:m.mode,weight:m.weight,reason:m.reason,draws:renderer.info.render.calls,tri:renderer.info.render.triangles,context:!context.isContextLost(),extraPasses:m.extraPasses}}""",n)
  # draw immediately before reading the drawing buffer (render() may leave it cleared).
  # Also retain true CSS screenshot including HUD for phone layout proof.
  d.pop('raw',None);p.screenshot(path=str(D/(name+'.png')),timeout=90000)
  print(name,d,flush=True);assert d['context'];return d
 classic=render_shot('classic-same-position',2)
 assert abs(classic['height']-3.22)<.01 and abs(classic['distance']-5.15)<.02
 p.evaluate('toggleMenu(true)');p.locator('#r50ExteriorCamera').select_option('sport');p.locator('#resume').click()
 assert p.evaluate("localStorage.getItem('kyoto.camera.exterior.r50')==='sport'")
 sport=render_shot('sport-same-position',11)
 assert sport['reason']=='sport' and sport['weight']>.99 and abs(sport['distance']-6.65)<.05 and sport['height']<2.3,(classic,sport)
 assert p.evaluate('r50Camera.stats.extraPasses===0')
 assert [classic[k] for k in ('x','s','a','v')]==[sport[k] for k in ('x','s','a','v')]
 # No new render state/physics effect under identical actual input.
 trajectories={}
 for m in ('classic','sport'):
  p.evaluate("m=>{r50Camera.set(m,false);r50TestSetup(8);external=true}",m)
  p.keyboard.down('KeyW')
  r=p.evaluate("""()=>{let contact=0,bad=0;for(let j=0;j<80;j++){step(.05);contact+=+state.contact;bad+=+!roadFits(state);}syncModels(0);return {x:state.x,s:state.s,a:state.a,v:state.v,steer:state.steer,contact,bad,errors:state.errors}}""")
  p.keyboard.up('KeyW');trajectories[m]=r
 assert trajectories['classic']==trajectories['sport'] and not trajectories['sport']['contact'] and not trajectories['sport']['bad'],trajectories
 # Sport auto returns to original camera in restricted locations, inside
 # and reversing. Set controlled views; no claim these are driven routes.
 p.evaluate("r50Camera.set('sport',false);r50TestSetup();Object.assign(state,{x:-702,s:275,a:0,v:3,gear:1});syncModels(0)")
 junction=render_shot('junction-fallback',1);assert junction['reason']=='junction' and junction['weight']==0 and abs(junction['height']-3.22)<.01
 p.evaluate("r50TestSetup();state.gear=-1;state.v=0;syncModels(0)")
 reverse=render_shot('reverse-fallback',1);assert reverse['reason']=='parking' and reverse['weight']==0
 p.evaluate("r50TestSetup();cameraToggle();syncModels(0)")
 inside=render_shot('cabin-unchanged',1);assert p.evaluate('!external') and abs(inside['height']-1.221)<.01
 p.evaluate("cameraToggle();r50TestSetup();state.gear=1;syncModels(0)")
 # Selected low view cannot enter a real following car's world position.
 follower=p.evaluate("""()=>{const old=ai;ai={...old,gone:false,x:state.x+6.65*sin(state.a),s:state.s-6.65*cos(state.a),a:state.a};render();const s={...r50Camera.stats};ai=old;return s;}""")
 assert follower['reason']=='vehicle' and follower['weight']==0,follower
 # Preference persists after a true reload and old C toggle still works.
 p.reload(wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 assert p.evaluate("r50Camera.mode==='sport'&&document.getElementById('r50ExteriorCamera').value==='sport'")
 assert not errs,errs
 (D/'results.json').write_text(json.dumps({'classic':classic,'sport':sport,'junction':junction,'reverse':reverse,'inside':inside,'follower':follower,'trajectories':trajectories,'errors':errs},ensure_ascii=False,indent=2))
 print('PASS',trajectories,errs,flush=True);b.close()
