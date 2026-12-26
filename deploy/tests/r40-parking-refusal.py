"""R40 parking refusal uses the moving chase, with physical prior-car continuity."""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 def setup(mode):p.evaluate("""mode=>{modeChoice=mode;reset(false);start();setAssist(false,true);Object.assign(state,{x:-2.05,s:70,a:0,v:0,clock:29,turn:false,unit:-99,oncoming:-9999,passPending:true});ai.gone=true;ai.x=ai.s=9999;loopR26.updateTraffic=()=>{};driveAI=()=>{};syncModels(0);}""",mode)
 setup('standard')
 r=p.evaluate("""()=>{for(let i=0;i<600&&!trip.ended&&!trip.flags.enforcingStarted;i++)step(.05);return {t:trip.time,phase:impoundScene.phase,active:impoundScene.active,rows:trip.infractions,anchor:trip.flags.anchor,enforcing:trip.flags.enforcingStarted,ended:trip.ended,police:{x:impoundScene.x,s:impoundScene.s,a:impoundScene.a}}}""");print('PARK',r,flush=True)
 assert r['enforcing'] and r['active'] and not r['ended'] and len(r['rows'])==1,r
 p.evaluate('render()');p.screenshot(path=str(D/'park-review.png'))
 q=p.evaluate("""()=>{let prev=null,caseAt=null,jump=0,bad=0;keys.KeyW=true;for(let i=0;i<150&&!trip.ended;i++){const before={x:impoundScene.x,s:impoundScene.s};step(.05);if(!prev&&trip.flags.r35Case){caseAt={t:trip.time,case:trip.flags.r35Case,drift:Math.hypot(before.x-impoundScene.x,before.s-impoundScene.s)};prev=true;}if(prev&&impoundScene.active)bad+=+!roadFits(impoundScene);if(prev)jump=max(jump,Math.hypot(before.x-impoundScene.x,before.s-impoundScene.s));}keys.KeyW=false;return {caseAt,jump,bad,rows:trip.infractions,case:trip.flags.r35Case||null,flags:trip.flags.r38Pursuit,ended:trip.ended}}""");print('DEPART',q,flush=True);assert q['case'] and q['case']['refusalMarked'] and not q['ended'] and q['bad']==0 and q['jump']<2,q
 p.evaluate('render()');p.screenshot(path=str(D/'parking-chase.png'))
 setup('free');f=p.evaluate("""()=>{for(let i=0;i<850;i++)step(.05);return {ended:trip.ended,active:impoundScene.active,case:trip.flags.r35Case||null,rows:trip.infractions}}""");print('FREE',f,flush=True);assert not f['ended'] and not f['active'] and not f['case'] and len(f['rows'])==1 and f['rows'][0]['amount']==0,f
 (D/'results.json').write_text(json.dumps({'standard':r,'depart':q,'free':f,'errors':errs},ensure_ascii=False,indent=2));assert not errs;b.close()
