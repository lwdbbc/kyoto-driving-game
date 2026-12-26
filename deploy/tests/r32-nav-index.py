"""Browser exact route-projection comparison and browser CPU microbenchmark."""
import os,json,http.server,functools,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
if not os.getenv('KYOTO_TEST_URL'):
 class Handler(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
 server=http.server.ThreadingHTTPServer(('127.0.0.1',8536),functools.partial(Handler,directory=str(Path(__file__).resolve().parents[2])));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8536/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 result=p.evaluate('''()=>{
  function brute(trace,x,s){const pts=trace.points;let nearest=0,err=Infinity;
   for(let i=0;i<pts.length;i++){const v=pts[i],dx=v.x-x,ds=v.s-s,r=dx*dx+ds*ds;if(r<err){err=r;nearest=i;}}
   let result,dist=Infinity;
   for(let i=max(0,nearest-1);i<min(pts.length-1,nearest+1);i++){const a=pts[i],b=pts[i+1],dx=b.x-a.x,ds=b.s-a.s;
    let t=sat(((x-a.x)*dx+(s-a.s)*ds)/(dx*dx+ds*ds||1)),off=Math.hypot(x-a.x-dx*t,s-a.s-ds*t);
    if(off<dist){result={m:mix(a.m,b.m,t),index:i,off,heading:Math.atan2(-dx,ds)};dist=off;}}
   return result;
  }
  const traces=[outboundTrace,inboundTrace,oldInboundTrace,oldDownTrace],queries=[];
  let seed=92;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(const trace of traces){
   for(let i=0;i<1800;i++){let j=Math.floor(rand()*(trace.points.length-1)),a=trace.points[j],z=trace.points[j+1];let x=(a.x+z.x)/2,s=(a.s+z.s)/2;if(i%4!==0){x+=(rand()-.5)*90;s+=(rand()-.5)*90;}queries.push([trace,x,s]);}
   for(let i=0;i<200;i++)queries.push([trace,rand()*1450-1150,rand()*720-180]);
  }
  let mismatches=0; for(const q of queries){const a=projectTrace(...q),c=brute(...q);if(JSON.stringify(a)!==JSON.stringify(c))mismatches++;}
  let sum=0;function bench(fn){const start=performance.now();for(let t=0;t<3;t++)for(const q of queries)sum+=fn(...q).m;return performance.now()-start;}
  bench(brute);bench(projectTrace);let old=[],next=[];for(let i=0;i<5;i++){old.push(bench(brute));next.push(bench(projectTrace));}
  old.sort((a,b)=>a-b);next.sort((a,b)=>a-b);return {queries:queries.length,mismatches,oldMs:old[2],newMs:next[2],speedup:old[2]/next[2],checksum:sum};
 }''')
 print(json.dumps(result),flush=True);print('page errors',errors,flush=True)
 assert result['mismatches']==0 and not errors
 b.close()
