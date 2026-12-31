"""iPhone-size high-quality Chromium route/memory diagnostic.
Controlled starting pose on B junction. Existing game physics and police AI.
Steering follows the game's route trace; it does not move player directly.
Not an iPhone Safari/OS process-termination test.
"""
import os,pathlib,json,time
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':667,'height':375},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('crash',lambda:errors.append('page crash'))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 # Manual real vehicle control follows the center of the new return road.
 # Pursuit uses existing built-in case initiation, not a fabricated officer.
 p.evaluate("""()=>{window.r61Setup=(chase,segmentStart=null)=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='high';high=true;resize();external=true;
  Object.assign(state,{x:-702.05,s:254.5,a:0,v:5,go:true,clock:13,turn:true,unit:-9999,oncoming:-9999,passPending:true,hand:false,engine:true,gear:1,steer:0,r27Return:true,r26Active:false});
  if(segmentStart!==null){const q=loopR26.point(loopR26.project(segmentStart,286).m);Object.assign(state,q,{r26Active:true,v:5});}
  Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});positionCar(player,state.x,state.s,state.a);syncModels(0);keys={};
  if(chase)r35Enforcement.parkingPursuit(state);
  return {fit:roadFits(state),case:!!trip.flags.r35Case};
 };
 window.r61Driver=(count,pace,active)=>{let contacts=0,caseTime=0,fitMiss=0;
  for(let i=0;i<count&&!trip.ended&&state.s>=225;i++){
   const h=loopR26.project(state.x,state.s),target=loopR26.point(h.m+max(5,state.v*.95));
   const want=Math.atan2(state.x-target.x,target.s-state.s);
   touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);
   // Road-trace pacing; no autopilot override, no player pose rewrites.
   const bend=abs(angleDiff(loopR26.point(h.m+14).a,loopR26.point(h.m-3).a));
   const goal=min(pace,bend>.24?4.8:pace, state.s<290&&state.x<-690?4.4:pace, state.x>-40?5.4:pace);
   touchDrive.gas=state.v<goal-.15;keys.KeyW=touchDrive.gas;keys.KeyS=state.v>goal+.35;step(.05);
   contacts+=+state.contact;caseTime+=+r35Enforcement.activeChase()*.05;fitMiss+=!roadFits(state);
  }
  keys={};touchDrive.gas=false;touchDrive.axis=0;
  return {contacts,caseTime,fitMiss};
 };
 window.r61Profile=()=>{const t=performance.now(),calls0=renderer.info.memory.geometries;render();const p=state;return {t:p.time,x:p.x,s:p.s,a:p.a,v:p.v,ended:trip.ended,case:!!r35Enforcement.activeChase(),ctx:!context.isContextLost(),stage:trip.flags.r35Case?.stage||null,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures,ratio:renderer.getPixelRatio(),pixels:context.drawingBufferWidth*context.drawingBufferHeight,shops:r37BShops.stats.built,budget:{...r43Budget.stats},memory:{...r49Memory.stats},visual:r40PoliceVisual.stats(),ms:performance.now()-t};};
 }""")
 def run_segment(tag,start):
  rows=[];setup=p.evaluate("r61Setup(true,%s)"%("null" if start is None else start));print('SETUP',tag,setup,flush=True);assert setup['fit'] and setup['case'],setup
  stalled=0
  for i in range(40):
   c=p.evaluate("r61Driver(120,12.0,true)")
   d=p.evaluate("r61Profile()");rows.append({**d,**c});print(tag,i,round(d['t'],1),round(d['x'],1),round(d['s'],1),round(d['v'],1),d['case'],d['ended'],d['geo'],d['tex'],d['ratio'],round(d['ms']),c,flush=True)
   (D/(tag+'-rows.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2))
   assert d['ctx'] and not errors,errors
   stalled=stalled+1 if abs(d['v'])<.1 else 0
   if d['ended'] or d['s']<225 or stalled>=6:break
  result={'setup':setup,'rows':len(rows),'errors':errors,'reachedA':d['s']<225,'activeChaseSeconds':sum(x['caseTime'] for x in rows),'final':d}
  print('SEGMENT END',tag,result,flush=True);return result
 main=run_segment('B-main',None)
 if os.getenv('KYOTO_REQUIRE_B_TO_A')=='1':
  assert main['reachedA'] and not main['final']['ended'] and main['final']['case'] and main['final']['ctx'],main
 final=run_segment('A-approach',main['final']['x']) if not main['reachedA'] else None
 (D/'summary.json').write_text(json.dumps({'B-main':main,'A-approach':final},ensure_ascii=False,indent=2))
 assert not errors,errors
 if os.getenv('R61_PATCHED')=='1':
  assert main['activeChaseSeconds']>50 and main['final']['memory']['chaseFrames']>0
  assert main['final']['memory']['geoFreed']>0 and main['final']['memory']['texFreed']>0
  for tag in ('B-main','A-approach') if final else ('B-main',):
   rows=json.loads((D/(tag+'-rows.json')).read_text())
   assert all(x['ratio']<=1.15001 and x['budget']['maxInFrame']<=1 for x in rows if x['case'])
 b.close()
