"""Exact R35-to-R36 parking queries: actual game browser, one runtime.
Baseline function bodies are extracted from the audited Git commit and
called only for comparison; they do not replace gameplay functions.
"""
import os, pathlib, subprocess, json
from playwright.sync_api import sync_playwright
repo=pathlib.Path(__file__).resolve().parents[2]
out=pathlib.Path(os.getenv('KYOTO_PROOF_DIR',str(repo.parent/'r36-parking-hotpath-proof')));out.mkdir(exist_ok=True)
src=subprocess.check_output(['git','show','065b5bb8fa2825e8a011a577c0c4dbe9478d7beb:places.js'],cwd=repo,text=True)
def fn(start,end):
 return src[src.index(start):src.index(end,src.index(start))]
candidate=fn('  function candidate(p,b){','  function margin(p,b){').replace('function candidate','function baselineCandidate').replace('headingDir(p,b)','parkR31.headingDir(p,b)').replace('u(p,b,dir)','parkR31.u(p,b,dir)').replace('onLane(p,b,dir)','parkR31.onLane(p,b,dir)')
near=fn('function nearStop(p) {','let trip;').replace('function nearStop','function baselineNearStop').replace('parkR31.candidate(p,b)','baselineCandidate(p,b)')
road=fn('function roadExtension(d, s) {','function garageDepth').replace('function roadExtension','function baselineRoadExtension')
conflict=fn('function parkingConflict(p,b,dir,exit,path){','function lawfulParkingYield(p){').replace('function parkingConflict','function baselineParkingConflict')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8582/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 print('ENTRY',p.evaluate('({version:KYOTO_ASSET_VERSION,context:!!context,sights:sights.length})'),flush=True)
 for f,name in zip([candidate,near,road,conflict],['baselineCandidate','baselineNearStop','baselineRoadExtension','baselineParkingConflict']):
  p.evaluate('()=>{window.'+name+'='+f+'}')
 report=p.evaluate("""()=>{
 const saved={...ai};let seed=739149;
 const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const ps=[],cs=[],lots=places.filter(b=>b.id!=='peak');
 for(const b of lots)for(const dir of [-1,1]){
  for(let i=0;i<220;i++){const t=i<8?[-65,-60,-2,0,2,65,60,2.0000001][i]:rnd()*180-90;
   const lane=parkR31.lane(b,t,dir),ang=b.id==='river'?0:b.r26?-PI/2:bearing(-lane[0]);
   ps.push({x:lane[0]+(rnd()-.5)*9,s:lane[1]+(rnd()-.5)*9,a:ang+(dir<0?PI:0)+(rnd()-.5)*1.8,v:rnd()*14,entry:''});
  }
  for(const exit of [false,true]){
   const path=parkR31.calculate(b,dir,exit);if(dir>0&&!exit)continue;
   for(let i=0;i<160;i++){const t=(exit?0:-path.far)+rnd()*path.far,q=parkR31.point(b,t,dir,exit),a=rnd()*2*PI,v=rnd()*13;
    const range=max(12,min(64,v*7.5)),along=i%5===0?range+(.5-rnd())*.02:i%5===1?rnd()*130-65:rnd()*100-50,
     lat=i%5===0?2.55+(.5-rnd())*.02:i%3===0?rnd()*8-4:rnd()*100-50;
    cs.push({b,dir,exit,path,p:{...state},car:{x:q[0]+sin(a)*along+cos(a)*lat,s:q[1]-cos(a)*along+sin(a)*lat,a,v,gone:false}});
   }
  }
 }
 // deterministic remote queries, including extent boundaries
 for(let i=0;i<1800;i++)ps.push({x:-rnd()*1040,s:rnd()*390-30,a:rnd()*2*PI,v:rnd()*15,entry:''});
 const rd=ps.map(p=>[-p.x,p.s]);
 const misses={candidate:0,near:0,road:0,conflict:0},outcome={risk:0,clear:0};
 for(const p of ps){for(const b of places)misses.candidate+=+(baselineCandidate(p,b)!==parkR31.candidate(p,b));
  misses.near+=+(baselineNearStop(p)?.id!==nearStop(p)?.id);
 }
 for(const [d,s] of rd)misses.road+=+(baselineRoadExtension(d,s)!==roadExtension(d,s));
 for(const c of cs){Object.assign(ai,c.car);const old=baselineParkingConflict(c.p,c.b,c.dir,c.exit,c.path),now=parkingConflict(c.p,c.b,c.dir,c.exit,c.path);misses.conflict+=+(old!==now);outcome[now?'risk':'clear']++;}
 function bench(which,old){let count=0,t=performance.now();
  if(which==='candidate')for(let z=0;z<8;z++)for(const p of ps)for(const b of places)count+=+(old?baselineCandidate(p,b):parkR31.candidate(p,b));
  if(which==='near')for(let z=0;z<8;z++)for(const p of ps)count+=+(!!(old?baselineNearStop(p):nearStop(p)));
  if(which==='road')for(let z=0;z<20;z++)for(const [d,s] of rd)count+=+(old?baselineRoadExtension(d,s):roadExtension(d,s));
  if(which==='conflict')for(let z=0;z<5;z++)for(const c of cs){Object.assign(ai,c.car);count+=+(old?baselineParkingConflict(c.p,c.b,c.dir,c.exit,c.path):parkingConflict(c.p,c.b,c.dir,c.exit,c.path));}
  return {ms:performance.now()-t,count};
 }
 const timing={};
 for(const which of ['candidate','near','road','conflict']){
   bench(which,true);bench(which,false);
   let old=[],now=[];
   for(let k=0;k<5;k++){let v,w;if(k%2){w=bench(which,false);v=bench(which,true);}else{v=bench(which,true);w=bench(which,false);}if(v.count!==w.count)throw Error('benchmark mismatch '+which);old.push(v.ms);now.push(w.ms);}
   const med=a=>a.sort((a,b)=>a-b)[2];const a=med(old),b=med(now);timing[which]={oldMs:a,newMs:b,reductionPct:100*(a-b)/a,old,now};
 }
 Object.assign(ai,saved);
 return {queries:{candidate:ps.length*places.length,near:ps.length,road:rd.length,conflict:cs.length},misses,outcome,timing,sights:sights.length};
 }""")
 print(json.dumps(report,indent=2),flush=True);(out/'results.json').write_text(json.dumps(report,indent=2))
 assert not any(report['misses'].values()) and report['outcome']['risk']>0 and report['outcome']['clear']>0 and not errors, (report,errors)
 b.close()
