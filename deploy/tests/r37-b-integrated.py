"""R37 B junction: verify both real modules share no road or physical footprint.
Uses browser entry, fixed B inspection camera and existing signal logic.
"""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r37-b-integrated'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8620/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-700,s:270,a:PI/2,go:true,gear:1,engine:true,hand:false,turn:true,time:1,clock:1});syncModels(0);for(let i=0;i<12;i++)render()}""")
 result=p.evaluate("""()=>{let sh=r37BShops.stats,j=r37BJunction.stats;let conflicts=[],buildings=sh.footprints;for(let o of j.footprints)for(let r of buildings){if(o.x+o.r>r.x0&&o.x-o.r<r.x1&&o.s+o.r>r.s0&&o.s-o.r<r.s1)conflicts.push({facility:o,shop:r.id});}let shopOverlap=[];for(let i=0;i<buildings.length;i++)for(let k=i+1;k<buildings.length;k++){const a=buildings[i],b=buildings[k];if(Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>.01&&Math.min(a.s1,b.s1)-Math.max(a.s0,b.s0)>.01)shopOverlap.push([a.id,b.id]);}const phases=Array.from({length:96},(_,i)=>Array.from({length:4},(_,dir)=>loopR26.aspect({time:i*.5},dir)));return {shops:sh,junction:j,conflicts,shopOverlap,signalConflicts:phases.filter(v=>v.filter(x=>x===0).length>1).length,greenDirections:[0,1,2,3].map(d=>phases.some(r=>r[d]===0)),sights:sights.length,gl:!!context};}""")
 print(json.dumps(result,ensure_ascii=False),flush=True);(D/'geometry.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
 assert result['shops']['built']==8 and not result['shops']['roadHits'] and not result['shops']['rejected'],result
 assert len(result['junction']['heads'])==4 and len(result['junction']['boards'])==4 and not result['junction']['buildFailures'],result
 assert not result['conflicts'] and not result['shopOverlap'] and not result['signalConflicts'] and all(result['greenDirections']) and result['sights']==10 and result['gl'],result
 # Fixed inspection camera, deliberately shows all junction arms.
 p.evaluate("""()=>{const y=gradeY(700);driverCam.position.set(-674,y+37,-235);driverCam.lookAt(V(-700,y,-271));driverCam.fov=57;driverCam.updateProjectionMatrix();sky.position.copy(driverCam.position);cinema.draw(driverCam)}""");p.screenshot(path=str(D/'combined-inspection.png'))
 # Three real approach-facing third-person shots; no changed street physics.
 for d in [0,1,2,3]:
  r=p.evaluate("""d=>{reset(false);start();setAssist(false,true);let h=d===0?665:738;let a=d===0?bearing(h):bearing(h)+PI;let q=d<2?{x:-h,s:d===0?lineS(h):downLineS(h),a}:d===2?{x:-697.9,s:307,a:PI}:{x:-702.2,s:234,a:0};Object.assign(state,{...q,go:true,turn:true,v:0,gear:1,engine:true,hand:false,time:d*12+1});syncModels(0);for(let i=0;i<2;i++)render();return roadFits(state);}""",d)
  assert r;p.screenshot(path=str(D/f'combined-approach-{d}.png'))
 assert not errs,errs;print('ERRORS',errs,flush=True);b.close()
