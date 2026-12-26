from playwright.sync_api import sync_playwright
from pathlib import Path
import os, json, math
D=Path(os.environ.get("KYOTO_PROOF_DIR","r29-controls"));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errs=[];q.on('pageerror',lambda e:errs.append(str(e)))
 q.goto(os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:8522/#capture'),wait_until='domcontentloaded',timeout=90000)
 q.wait_for_function("window.kyotoBoot?.ready===true",timeout=120000);q.wait_for_function("startupR20.allowed",timeout=20000)
 q.evaluate("()=>{reset(false,1);Object.assign(state,{x:-6.12,s:13,a:0,gear:0,hand:true,go:true,clock:35});setAssist(true,true);syncModels(0);render();}")
 cdp=q.context.new_cdp_session(q);r=q.locator('#rimPad').bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']/2
 baseline=q.evaluate("()=>{const r=document.getElementById('view').getBoundingClientRect(),v=visualViewport;return [r.x,r.y,r.width,r.height,scrollX,scrollY,v.offsetLeft,v.offsetTop,v.scale]}")
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]});assert q.evaluate('touchDrive.wheel')
 drift=0;menus=0;lost=0;peak=0
 # 60 seconds of game physics with actual single-contact browser touch events,
 # including moves outside the originating pad. Not an iPhone Safari bench.
 for i in range(60):
  x=max(4,min(848,cx+(150 if i%2 else -75))); y=max(4,min(389,cy-35 if i%3==0 else cy))
  cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y}]})
  a=q.evaluate("""()=>{for(let i=0;i<25;i++)step(.04);const r=document.getElementById('view').getBoundingClientRect(),v=visualViewport;return {pos:[r.x,r.y,r.width,r.height,scrollX,scrollY,v.offsetLeft,v.offsetTop,v.scale],wheel:touchDrive.wheel,axis:touchDrive.axis,menu:!!document.querySelector('dialog[open]')}}""")
  drift=max(drift,*[abs(x-y) for x,y in zip(a['pos'],baseline)]);menus+=int(a['menu']);lost+=int(not a['wheel']);peak=max(peak,abs(a['axis']))
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 result={'moves':60,'physicsSeconds':60,'maxDrift':drift,'menus':menus,'lost':lost,'peakAxis':peak,'released':q.evaluate('!touchDrive.wheel&&touchDrive.axis===0&&!phoneGestureActive()')}
 print('STEERING',result,flush=True);assert drift==0 and menus==0 and lost==0 and peak>.75 and result['released']
 # Explicit route-menu choice persists across the existing save/restore.
 q.locator('#itinerary').click();q.locator('[data-r29-route="old"]').click()
 q.locator('#r29Loop').screenshot(path=str(D/'route-book.png'))
 q.locator('#roadBack').click()
 out=q.evaluate("async()=>{const saved=await saveTrip(true);loadTrip(saved);await albumsReady;return {choice:r29Tour.get().choice,old:r29Tour.choice(),photos:sights.map(b=>[b.id,(albums[b.id]||[]).length]),history:archivedSites.map(b=>[b.id,(albums[b.id]||[]).length]),lap:trip.r27Laps||0}}")
 print('RESTORE',out,flush=True);assert out['choice']=='old' and len(out['photos'])==10 and len(out['history'])==4 and all(x[1]>0 for x in out['photos']+out['history']) and out['lap']==0
 # Logic check: same-road return is not a complete complementary circuit.
 result=q.evaluate("""()=>{const t=newTrip('standard'),p={r26Complete:false};let r=r29Tour.get(t);Object.assign(r,{seenA:true,outbound:'new',peak:true,returnRoad:'new'});r29Tour.complete(p,t);return {full:r.last.full,laps:t.r27Laps||0,arrived:r.arrived}}""")
 print('SAME ROAD COUNT',result,flush=True);assert result=={'full':False,'laps':0,'arrived':True}
 print('ERRORS',errs,flush=True);assert not errs
 b.close()
