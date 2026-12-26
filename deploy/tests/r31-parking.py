from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, sys, threading, http.server, functools
repo=Path(__file__).resolve().parents[2]
out=Path(os.environ.get('KYOTO_PROOF_DIR',str(repo.parent/'r31-park-proof')));out.mkdir(exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
if not os.getenv('KYOTO_TEST_URL'):
 server=http.server.ThreadingHTTPServer(('127.0.0.1',8532),functools.partial(Handler,directory=str(repo)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errs=[];fails=[];q.on('pageerror',lambda e:(errs.append(str(e)),print('ERROR',e,flush=True)))
 q.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8532/#capture'),wait_until='domcontentloaded',timeout=120000)
 q.wait_for_function('window.kyotoBoot?.ready===true&&startupR20.allowed',timeout=120000)
 print('ENTRY',q.evaluate("({version:KYOTO_ASSET_VERSION,gl:!!context,sights:sights.length})"),flush=True)
 data=[]
 geometry=q.evaluate("""()=>places.filter(b=>b.id!=='peak').flatMap(b=>[1,-1].flatMap(dir=>[false,true].map(exit=>{const pts=parkR31.samples(b,dir,exit);return {id:b.id,dir,exit,n:pts.length,bad:pts.filter(p=>!roadFits(p)).length,bay:inBay({x:b.x,s:b.s,a:b.angle+(dir<0?PI:0)},b)}})))""")
 print('GEOMETRY',geometry,flush=True);json.dump(geometry,open(out/'geometry.json','w'))
 cdp=q.context.new_cdp_session(q)
 def drive(cond,n=2600):
  q.keyboard.down('w')
  result=q.evaluate("""([cond,n])=>{const test=new Function('return ('+cond+')');let hits=0,waits=0,bad=0,i,contactPos=[],last=[state.x,state.s];for(i=0;i<n&&!test()&&!trip.ended;i++){step(.04);if(state.contact){hits++;if(contactPos.length<5)contactPos.push([state.x,state.s,state.a,state.v])}if(state.r31ParkWait)waits++;if(!roadFits(state))bad++;if(i%8===0){updateLots(state);updatePatrol(state);}last=[state.x,state.s];}syncModels(0);return {ok:test(),i,x:state.x,s:state.s,a:state.a,v:state.v,entry:state.entry,leaving:state.leaving,contact:hits,contactPos,waits,bad,infractions:trip.infractions.map(o=>({code:o.code,x:o.x,s:o.s})),ended:trip.ended,time:trip.time,nav:navigate(state).head}}""",[cond,n])
  q.keyboard.up('w');return result
 def setup(id,dir):
  return q.evaluate("""([id,dir])=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;setAssist(true,true);start();const b=spotBy(id);const path=parkR31.calculate(b,dir,false);
  let t=-path.far-(b.id==='river'&&dir>0?0:6),l=parkR31.lane(b,t-.02,dir),r=parkR31.lane(b,t+.02,dir),z=parkR31.lane(b,t,dir);
  Object.assign(state,{x:z[0],s:z[1],a:Math.atan2(l[0]-r[0],r[1]-l[1]),v:0,time:12,clock:35,go:true,turn:id!=='river'});
  trip.leg=dir<0?1:0;syncModels(0);render();
  return {can:canEnter(state,nearStop(state)),near:nearStop(state)?.id,margin:entryMargin(state,b),x:state.x,s:state.s,a:state.a,road:roadFits(state),nav:navigate(state).head}}""",[id,dir])
 def shot(name):
  q.evaluate("render()");q.screenshot(path=str(out/(name+'.png')),timeout=60000)
 scenarios=[('mall',-1),('ninen',-1),('river',1),('river',-1),('gas',1),('gas',-1),('gion',1),('gion',-1),('coin',1),('coin',-1),('garden',1),('garden',-1),('street',1),('street',-1),('hachiman',1),('hachiman',-1),('ninen',1),('sannen',1),('sannen',-1),('mall',1),('peak',1),('peak',-1)]
 if len(sys.argv)>1: scenarios=[(id,int(di)) for id,di in (x.split(':') for x in sys.argv[1:])]
 for id,di in scenarios:
  label=f'{id}-{di}'
  row={'id':id,'dir':di}
  try:
   if id=='peak':
    # The two through-road branches merge at B before C. Both scenarios
    # start on the same genuine final approach, then drive to the reverse
    # staging point and park using the game's unchanged R controls.
    row['setup']=q.evaluate('''dir=>{reset(false);modeChoice='standard';trip.mode='standard';trip.amount=PRICES.start.standard;setAssist(true,true);start();const d=895;Object.assign(state,{x:-d,s:lineS(d),a:bearing(d),time:12,clock:35,turn:true,go:true});r29Tour.get().outbound=dir>0?'old':'new';syncModels(0);render();return {road:roadFits(state),approach:'shared B-C',routeContext:r29Tour.get().outbound}}''',di)
    row['approach']=drive('nearStage(state)&&Math.abs(state.v)<.04')
    print('PEAK APPROACH',di,row['approach'],flush=True)
    if not row['approach']['ok']:raise RuntimeError('peak staging not reached')
    q.keyboard.press('r')
    row['in']=drive('state.reverseOK===true',4000)
    print('PEAK REVERSE',di,row['in'],flush=True)
    if not row['in']['ok']:raise RuntimeError('peak reverse failed')
   else:
    row['setup']=setup(id,di);print('SETUP',label,row['setup'],flush=True)
    if not row['setup']['can'] or row['setup']['near']!=id:raise RuntimeError('G unavailable')
    q.keyboard.press('g')
    if q.evaluate('state.entry')!=id:raise RuntimeError('G did not enter')
    row['in']=drive(f"state.v===0&&inBay(state,spotBy('{id}'))")
    print('IN',label,row['in'],flush=True)
    if not row['in']['ok']:raise RuntimeError('failed to reach bay')
   q.keyboard.press('p');q.keyboard.press('b')
   q.evaluate("()=>{for(let i=0;i<85;i++)step(.04);render()}")
   row['settle']=q.evaluate("""id=>({legal:id==='gas'?inBay(state,spotBy(id))&&state.gear===0&&state.hand:tourR17.legal(spotBy(id)),paid:trip.active?.paid,stop:state.stopTime,ledger:trip.ledger,amount:trip.amount,photoCount:localSet(id).length})""",id)
   print('SETTLE',label,row['settle'],flush=True)
   if not row['settle']['legal']:raise RuntimeError('parking legal false')
   if label in ['mall--1','ninen--1','ninen-1','river-1','gion--1','sannen--1','peak-1','peak--1']:shot(label+'-parked')
   if id=='gas':
    q.keyboard.press('i');q.keyboard.press('h');q.locator('[data-f="5"]').click(force=True)
    row['gas']=q.evaluate("({filled:trip.active?.filled,ledger:trip.ledger,fuel:trip.fuel})")
    q.locator('#fuelBack').click(force=True);q.wait_for_function('!paused&&!document.getElementById("fuelBox").open',polling=100);q.keyboard.press('i');q.wait_for_function('state.engine',polling=100)
   else:
    q.wait_for_function("!document.getElementById('getOut').hidden",timeout=15000,polling=100)
    q.keyboard.press('o')
    q.wait_for_function("!document.getElementById('goCheckin').disabled",timeout=25000,polling=100)
    q.locator('#goCheckin').click(force=True)
    q.wait_for_function('id=>tourR17.has(id)',arg=id,timeout=25000,polling=100)
    row['checkin']=q.evaluate("id=>({visited:trip.visited.includes(id),checkin:tourR17.has(id),photo:trip.photos[id],count:tourR17.count()})",id)
    print('PHOTO',label,row['checkin'],flush=True)
    if label in ['mall--1','ninen--1','ninen-1','river-1','gion--1','sannen--1','peak-1','peak--1']:q.screenshot(path=str(out/(label+'-photo.png')),timeout=60000)
    q.locator('.r18-return').click(force=True);q.wait_for_function('!showingTour',polling=100)
   q.keyboard.press('b');q.keyboard.press('p')
   if id=='peak':
    q.keyboard.press('t')
    if not q.evaluate('state.home'):raise RuntimeError('T peak exit unavailable')
    row['out']=drive('-state.x<915&&Math.abs(state.s-downLineS(-state.x))<3.8')
   else:
    q.keyboard.press('g')
    if q.evaluate('!state.entry||!state.leaving'):raise RuntimeError('G exit unavailable')
    row['out']=drive('!state.entry')
   print('OUT',label,row['out'],flush=True)
   if label in ['mall--1','ninen--1','ninen-1','river-1','gion--1','sannen--1','peak-1','peak--1']:
    shot(label+'-out')
  except Exception as e:
   row['error']=str(e);print('CASE ERROR',label,str(e),flush=True)
   try:q.locator('#goBack').click(force=True,timeout=1500)
   except:pass
   try:q.locator('#fuelBack').click(force=True,timeout=1500)
   except:pass
  data.append(row);json.dump(data,open(out/'cases.json','w'),ensure_ascii=False,indent=2)
 print('ERRORS',errs,flush=True);assert not errs;assert all('error' not in row and row['in']['ok'] and row['out']['ok'] and row['settle']['legal'] and not row['in']['contact'] and not row['out']['contact'] and not row['in']['bad'] and not row['out']['bad'] and not row['in']['infractions'] and not row['out']['infractions'] and (any(x.get('amount')==900 for x in row.get('gas',{}).get('ledger',[])) or row.get('checkin',{}).get('checkin')) for row in data),data
 b.close()
