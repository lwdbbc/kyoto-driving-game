"""Actual entry + legitimate parking, transient route failure then recovery.
Before branch runs same test with KYOTO_BASELINE=1. Test intercepts only
the first GET of a selected config/photo; all other requests are real.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
out=Path(os.getenv('KYOTO_PROOF_DIR','r36-album-retry-proof'));out.mkdir(parents=True,exist_ok=True)
base=os.getenv('KYOTO_BASELINE')=='1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True);errs=[];q.on('pageerror',lambda e:errs.append(str(e)))
 q.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8584/#capture'),wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print('ENTRY',q.evaluate('({version:KYOTO_ASSET_VERSION,context:!!context,sights:sights.length})'),flush=True)
 hits={'photo':0,'config':0}
 def fail_once(key,route):
  hits[key]+=1
  if hits[key]==1:route.abort('failed')
  else:route.continue_()
 q.route('**/photos/gion/01.webp*',lambda route:fail_once('photo',route))
 q.route('**/photos/ninen/config.js*',lambda route:fail_once('config',route))
 q.evaluate("preloadSpotPhotos('gion')");q.wait_for_timeout(500)
 q.evaluate("preloadSpotPhotos('gion')");q.wait_for_timeout(500)
 q.evaluate("preloadSpotPhotos('gion')");q.wait_for_timeout(500)
 photo_requests=hits['photo'];print('PRELOAD_REQUESTS',photo_requests,flush=True)
 # Set up actual arrival on approach, use G and W to physically park.
 setup=q.evaluate("""()=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;setAssist(true,true);start();const b=spotBy('ninen'),dir=1,path=parkR31.calculate(b,dir,false),t=-path.far-6,l=parkR31.lane(b,t-.02,dir),r=parkR31.lane(b,t+.02,dir),z=parkR31.lane(b,t,dir);Object.assign(state,{x:z[0],s:z[1],a:Math.atan2(l[0]-r[0],r[1]-l[1]),v:0,time:12,clock:35,go:true,turn:true});syncModels(0);render();return {can:canEnter(state,nearStop(state)),near:nearStop(state)?.id,road:roadFits(state)};}""")
 assert setup['can'] and setup['near']=='ninen' and setup['road'],setup
 q.keyboard.press('g');q.keyboard.down('w')
 park=q.evaluate("""()=>{let contact=0,bad=0,i;for(i=0;i<3500&&!(state.v===0&&inBay(state,spotBy('ninen')))&&!trip.ended;i++){step(.04);contact+=+state.contact;bad+=+!roadFits(state);if(i%8===0){updateLots(state);updatePatrol(state);}}syncModels(0);render();return {i,contact,bad,ok:state.v===0&&inBay(state,spotBy('ninen'))};}""");q.keyboard.up('w');assert park['ok'] and not park['contact'] and not park['bad'],park
 q.keyboard.press('p');q.keyboard.press('b');q.evaluate('()=>{for(let i=0;i<85;i++)step(.04);render()}')
 assert q.evaluate("tourR17.legal(spotBy('ninen'))")
 opens=[]
 for turn in range(3):
  # R77's once-per-visit orange button no longer pops up after return.
  # O remains an intentional album reopen, including retry after a failure.
  if turn==0 or base:q.wait_for_function("!document.getElementById('getOut').hidden",timeout=20000)
  else:q.wait_for_function("document.getElementById('getOut').hidden",timeout=20000)
  q.keyboard.press('o')
  q.wait_for_function("!document.getElementById('goCheckin').disabled && document.getElementById('goImage').naturalWidth>0",timeout=20000)
  opens.append({'requestCount':hits['config'],'imageWidth':q.evaluate("document.getElementById('goImage').naturalWidth")})
  if turn==1:
   q.locator('#goCheckin').click(force=True);q.wait_for_function("tourR17.has('ninen')",timeout=25000);q.wait_for_function("!!document.querySelector('.r18-return')",timeout=25000)
   q.screenshot(path=str(out/'recovered-checkin.png'))
   q.locator('.r18-return').click(force=True)
  else:q.locator('#goBack').click(force=True)
  q.wait_for_function('!showingTour && !history.state?.kyotoAlbum',timeout=20000)
 result={'baseline':base,'preloadRequests':photo_requests,'albumOpens':opens,'parking':park,'summary':q.evaluate("({count:tourR17.count(),visited:[...trip.visited],fee:trip.ledger.filter(r=>r.what==='停车费').map(r=>r.amount),infractions:trip.infractions})"),'errors':errs}
 print(json.dumps(result,indent=2,ensure_ascii=False),flush=True);(out/'results.json').write_text(json.dumps(result,indent=2,ensure_ascii=False))
 assert result['summary']['count']==1 and result['summary']['fee']==[250] and not result['summary']['infractions'] and not errs,result
 if not base:assert photo_requests==2 and [x['requestCount'] for x in opens]==[1,2,2],result
 else:assert photo_requests==1 and [x['requestCount'] for x in opens]==[1,1,1],result
 b.close()
