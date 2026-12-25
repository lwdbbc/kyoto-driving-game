#!/usr/bin/env python3
# Controlled first-frame network benchmark, not a physical iPhone test.
# CHROMIUM=/path/to/chromium python deploy/benchmark-r20.py old /path/to/R19
# CHROMIUM=/path/to/chromium python deploy/benchmark-r20.py new /path/to/staged/R20
import sys,time,threading,http.server,functools,os,json,gzip,mimetypes
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright
mode=sys.argv[1];root=Path(sys.argv[2]).resolve()
assert mode in ('old','new') and (root/'index.html').is_file()
# Same server compression on both builds. R20 versioned resources use immutable cache.
class Server(http.server.SimpleHTTPRequestHandler):
 protocol_version='HTTP/1.1'
 def log_message(self,*a): pass
 def do_GET(self):
  u=urlsplit(self.path);p=root/u.path.lstrip('/')
  if p.is_dir():p=p/'index.html'
  if not p.exists():return super().do_GET()
  ext=p.suffix.lower()
  if ext in ('.js','.css','.html','.json') and 'gzip' in self.headers.get('Accept-Encoding',''):
   d=gzip.compress(p.read_bytes(),compresslevel=5);self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(p)[0] or 'text/plain');self.send_header('Content-Encoding','gzip');self.send_header('Vary','Accept-Encoding');self.send_header('Content-Length',len(d));self.end_headers();self.wfile.write(d);return
  return super().do_GET()
 def cache_headers(self,p,u):
  if p.name=='index.html':self.send_header('Cache-Control','no-cache')
  elif mode=='new' and ('v=' in u.query or '/_releases/' in u.path):self.send_header('Cache-Control','public,max-age=31536000,immutable')
  else:self.send_header('Cache-Control','no-cache')
 def end_headers(self):
  p=root/urlsplit(self.path).path.lstrip('/')
  if p.is_dir():p=p/'index.html'
  self.cache_headers(p,urlsplit(self.path))
  super().end_headers()
class QuietServer(http.server.ThreadingHTTPServer):
 def handle_error(self,*args): pass
srv=QuietServer(('127.0.0.1',0),functools.partial(Server,directory=str(root)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
def run(browser,label,mbps,latency):
 ctx=browser.new_context(viewport={'width':852,'height':393},is_mobile=True,has_touch=True,device_scale_factor=1)
 for t in ['cold','warm']:
  page=ctx.new_page()
  session=ctx.new_cdp_session(page);session.send('Network.enable')
  session.send('Network.emulateNetworkConditions',{'offline':False,'latency':latency,'downloadThroughput':mbps*1e6/8,'uploadThroughput':mbps*1e6/8,'connectionType':'cellular4g'})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  tic=time.monotonic()
  page.goto(f'http://127.0.0.1:{srv.server_port}/#capture',wait_until='commit',timeout=120000)
  page.wait_for_function("window.kyotoBoot?.ready && document.querySelector('#loading').hidden",timeout=120000)
  # First actual start action and state confirmation.
  gas=page.locator('#footGas');box=gas.bounding_box();assert box, 'touch gas unavailable'
  page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
  page.wait_for_function('typeof state!=="undefined" && state.go',timeout=15000)
  elapsed=time.monotonic()-tic
  perf=page.evaluate("""()=>({boot:performance.now(),resources:performance.getEntriesByType('resource').map(x=>({name:x.name,transfer:x.transferSize,end:x.responseEnd,decoded:x.decodedBodySize})),issues:window.kyotoBoot.issues})""")
  print(json.dumps({'mode':mode,'profile':label,'cache':t,'seconds':round(elapsed,2),'bootMs':round(perf['boot']),'requests':len(perf['resources']),'transferBytes':sum(x['transfer'] for x in perf['resources']),'artRequests':sum('/assets/' in x['name'] for x in perf['resources']),'errors':errors,'issues':perf['issues']},ensure_ascii=False),flush=True)
  assert not errors,errors
  page.close()
  # Same browser context and HTTP cache, but a new navigation.
 ctx.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for args in [('4G',8,80),('5G',40,30)]:run(b,*args)
 b.close()
