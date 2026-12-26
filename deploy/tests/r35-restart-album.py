import os,pathlib,json
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r35-restart-proof'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True);errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8542/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 p.evaluate("""async()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:2,s:62,a:0,v:30/3.6,clock:29,turn:true,unit:-33,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});
  trip.flags.r35LastWrong=trip.time-5;trip.flags.r35WrongCount=1;
  // Synthetic test-only prior postcard on isolated localhost database.
  const key='r17/postcard/r35-proof/river';await storage(key,new Blob(['test historical postcard bytes'],{type:'image/png'}));
  trip.photos.river=['fixture.jpg'];trip.visited=['river'];trip.r17Checkins.river={id:'river',key,title:'history fixture',at:123,journeyAt:10,parkingFee:200};favs=['river'];await storage('favorites',favs);
  positionCar(player,state.x,state.s,state.a);for(let i=0;i<40;i++)step(.05);render();}""")
 p.keyboard.down('KeyS')
 p.evaluate("""()=>{for(let i=0;i<500&&!(trip.flags.r35Case?.review>.3)&&!trip.ended;i++)step(.05);render();}""")
 p.screenshot(path=str(out/'officer.png'))
 p.evaluate("""()=>{for(let i=0;i<300&&!trip.ended;i++)step(.05);render();}""");p.keyboard.up('KeyS')
 assert p.evaluate("trip.ended && trip.flags.r35Case.review>1.8 && !document.getElementById('impoundModal').hidden")
 p.screenshot(path=str(out/'modal.png'))
 before=p.evaluate("""()=>{const m=document.getElementById('impoundModal'),r=document.getElementById('impoundRestartBtn').getBoundingClientRect();return {scroll:m.scrollTop,height:m.clientHeight,scrollHeight:m.scrollHeight,button:[r.x,r.y,r.width,r.height],modal:m.getBoundingClientRect().toJSON(),snap:!document.getElementById('impoundSnapImg').hidden}}""")
 if before['button'][1]+before['button'][3]>393 or before['button'][1]<0:
  cdp=p.context.new_cdp_session(p);m=before['modal'];x=m['x']+m['width']/2;y=m['y']+m['height']-20
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  for i in range(1,7):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-i*28}]})
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  p.wait_for_timeout(200)
 after=p.evaluate("""()=>{const m=document.getElementById('impoundModal'),r=document.getElementById('impoundRestartBtn').getBoundingClientRect();return {scroll:m.scrollTop,button:[r.x,r.y,r.width,r.height],modal:m.getBoundingClientRect().toJSON()}}""")
 print('layout',before,after,flush=True)
 assert after['button'][1]>=0 and after['button'][1]+after['button'][3]<=393
 p.screenshot(path=str(out/'restart-ready.png'));p.locator('#impoundRestartBtn').tap()
 data=p.evaluate("""async()=>{const r=await tourR17.read('river'),h=await storage('r35/history'),saved=await storage('favorites');return {ended:trip.ended,go:state.go,money:trip.amount,visits:trip.visited,checkins:tourR17.count(),history:r35Enforcement.album(),storedHistory:h,favorites:saved,blobBytes:r.blob?.size||0,blobText:await r.blob?.text(),modal:document.getElementById('impoundModal').hidden};}""")
 print('restart',data,flush=True);assert data['ended']=='' and data['go']==False and data['money']==10000 and data['checkins']==0 and data['visits']==[] and data['favorites']==['river'] and data['blobText']=='test historical postcard bytes' and data['storedHistory']['checkins']['river']['key']=='r17/postcard/r35-proof/river' and data['modal']
 p.evaluate('render()');p.screenshot(path=str(out/'restarted.png'))
 (out/'results.json').write_text(json.dumps({'before':before,'after':after,'restart':data,'errors':errs},ensure_ascii=False,indent=2));print('errors',errs,flush=True);assert not errs;b.close()
