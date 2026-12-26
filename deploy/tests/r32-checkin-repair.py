from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,threading,http.server,functools
repo=Path(__file__).resolve().parents[2]
D=Path(os.environ.get('KYOTO_PROOF_DIR',str(repo.parent/'r32-traffic-proof')));D.mkdir(exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8539),functools.partial(Handler,directory=str(repo)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errs=[];q.on('pageerror',lambda e:(errs.append(str(e)),print('PAGEERROR',e,flush=True)))
 q.goto('http://127.0.0.1:8539/#capture',wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready===true&&startupR20.allowed',timeout=120000)
 print('ENTRY',q.evaluate('({webgl:!!context,quality:qualityMode,sights:sights.length})'),flush=True)
 def setup(id,dir):
  return q.evaluate("""([id,dir])=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;setAssist(true,true);start();const b=spotBy(id),path=parkR31.calculate(b,dir,false),t=-path.far-6,l=parkR31.lane(b,t-.02,dir),r=parkR31.lane(b,t+.02,dir),z=parkR31.lane(b,t,dir);Object.assign(state,{x:z[0],s:z[1],a:Math.atan2(l[0]-r[0],r[1]-l[1]),v:0,time:12,clock:35,go:true,turn:true});trip.leg=dir<0?1:0;syncModels(0);render();return {can:canEnter(state,nearStop(state)),near:nearStop(state)?.id,road:roadFits(state)};}""",[id,dir])
 def drive(cond,n=3500):
  q.keyboard.down('w')
  val=q.evaluate("""([cond,n])=>{const test=new Function('return ('+cond+')');let hits=0,bad=0,i;for(i=0;i<n&&!test()&&!trip.ended;i++){step(.04);if(state.contact)hits++;if(!roadFits(state))bad++;if(i%8===0){updateLots(state);updatePatrol(state);}}syncModels(0);render();return {ok:test(),i,x:state.x,s:state.s,hits,bad,infractions:trip.infractions};}""",[cond,n])
  q.keyboard.up('w');assert val['ok'] and not val['hits'] and not val['bad'] and not val['infractions'];return val
 for id,dir in [('ninen',-1),('sannen',1)]:
  print('SETUP',id,dir,setup(id,dir),flush=True)
  q.keyboard.press('g');assert q.evaluate('state.entry')==id
  print('PARK',drive(f"state.v===0&&inBay(state,spotBy('{id}'))"),flush=True)
  q.keyboard.press('p');q.keyboard.press('b');q.evaluate("()=>{for(let i=0;i<85;i++)step(.04);render()}")
  assert q.evaluate("id=>tourR17.legal(spotBy(id))",id)
  q.wait_for_function("!document.getElementById('getOut').hidden",timeout=15000)
  q.keyboard.press('o');q.wait_for_function("!document.getElementById('goCheckin').disabled",timeout=25000)
  q.locator('#goCheckin').click(force=True);q.wait_for_function("!!document.querySelector('.r32-receipt')",timeout=25000)
  initial=q.evaluate("""async id=>{const m=tourR17.record(id),b=await storage(m.key);return {meta:m,bytes:b.size,count:tourR17.count(),events:trip.log.filter(o=>o.what==='照片打卡 · '+spotBy(id).name).length,ledger:trip.ledger,amount:trip.amount,receipt:document.querySelector('.r32-receipt').textContent};}""",id)
  print('CHECKIN',id,initial,flush=True);assert initial['count']==initial['events']==1 and initial['bytes']>0 and '已结算' in initial['receipt'] and initial['meta']['parkingFee']>0
  q.screenshot(path=str(D/(id+'-receipt.png')),timeout=60000)
  if id=='ninen':
   # Fault injection in this isolated browser only: delete the just-created
   # postcard blob, retaining its already valid local check-in metadata.
   q.evaluate("id=>storage(tourR17.record(id).key,null)",id)
   q.locator('#r17PanelClose').click(force=True);q.locator('#goCheckin').click(force=True)
   q.wait_for_function("!!document.getElementById('r32RepairCard')",timeout=15000)
   q.screenshot(path=str(D/'ninen-repair-offer.png'),timeout=60000)
   q.locator('#r32RepairCard').click(force=True)
   q.wait_for_function("document.querySelector('#r17TourBody h3')?.textContent.includes('已恢复')",timeout=20000)
   val=q.evaluate("""async id=>{const m=tourR17.record(id);const b=await storage(m.key);return {meta:m,bytes:b.size,count:tourR17.count(),events:trip.log.filter(o=>o.what==='照片打卡 · '+spotBy(id).name).length,ledger:trip.ledger,amount:trip.amount,receipt:document.querySelector('.r32-receipt').textContent};}""",id)
   print('REPAIRED',val,flush=True)
   assert val['meta']['at']==initial['meta']['at'] and val['meta']['key']==initial['meta']['key'] and val['count']==val['events']==1 and val['ledger']==initial['ledger'] and val['amount']==initial['amount'] and val['bytes']>0
   q.screenshot(path=str(D/'ninen-repaired.png'),timeout=60000)
  q.locator('.r18-return').click(force=True);q.wait_for_function('!showingTour')
  q.keyboard.press('b');q.keyboard.press('p');q.keyboard.press('g');assert q.evaluate('state.entry&&state.leaving')
  print('EXIT',id,drive('!state.entry'),flush=True)
 print('ERRORS',errs,flush=True);assert not errs
 b.close()
