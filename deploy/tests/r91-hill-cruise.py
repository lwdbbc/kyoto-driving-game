"""Real game start menu, actual auto cruise along road; no traffic/position writes.
#capture uses same step and controls deterministically, normal URL uses RAF.
"""
import os,time,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(exist_ok=True,parents=True)
url=os.environ.get('KYOTO_TEST_URL','http://localhost:8911/#capture');real='#capture' not in url
route=os.environ.get('ROAD','old')
with sync_playwright() as pw:
 b=(pw.webkit.launch(headless=True) if real else pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']))
 p=b.new_page(viewport={'width':736,'height':286},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url,wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 (p.locator('#help').click() if real else p.locator('#help').tap());
 if not real:p.locator('#eco').tap()
 p.locator('#r31OutboundRoute').select_option(route)
 p.locator('#autoDriveR31').check();(p.locator('#resume').click() if real else p.locator('#resume').tap())
 assert p.evaluate('state.go&&r31Autopilot.enabled&&!paused')
 p.evaluate("""()=>{window.snap91=()=>{const q=state,d=-q.x,ca=cos(q.a),sa=sin(q.a),meet=hillMeetR24.cue(q),ring=loopR26.trafficLane(q),com=ring&&loopR26.commerceAt(ring.m),cars=r54CollisionCars(q).filter(c=>!c.gone&&!c.pending&&!c.isPolice).map(c=>({x:c.x,s:c.s,a:c.a,v:c.v*3.6,f:(c.s-q.s)*ca-(c.x-q.x)*sa,l:(c.x-q.x)*ca+(c.s-q.s)*sa})).filter(c=>c.f>0&&c.f<50&&abs(c.l)<8);
 return {t:trip.time,d,s:q.s,a:q.a,k:abs(q.v)*3.6,l:speedLimit(q),auto:r31Autopilot.enabled,status:r31Autopilot.status,assist:assisted,digit:el('digit').textContent,contact:q.contact,fit:roadFits(q),r28:r28Speed.cap(q)*3.6,hill:hillSpeed(d)*3.6,fwd:forwardControl(q).goal*3.6,roadcap:loopR26.capFor(q,40/3.6-.075)*3.6,curve:[abs(angleDiff(bearing(d+3),bearing(d-3))),abs(angleDiff(bearing(d+10),bearing(d)))],ring:ring?ring.m:null,com:com?.id,cars,meet,gas:q.gas,brake:q.brake,rows:trip.infractions,ended:trip.ended,bSig:loopR26.waitB(q),grade:incline(d)}}}""")
 trace=[];shots=[];sections=set();last=None
 start=time.monotonic()
 for i in range(10000):
  if real:
   p.wait_for_timeout(120);samples=[p.evaluate('snap91()')]
  else:
   samples=p.evaluate("""()=>{let a=[];window.shots91??=new Set();for(let i=0;i<125;i++){step(.04);if(i%5===0)a.push(snap91());
 const d=-state.x,sp=state.v*3.6,limit=speedLimit(state);
 const key=d>305&&d<340?'gas':d>450&&d<498?'aftergas':d>610&&d<661?'bapproach':d>232&&d<267?'flower':d>380&&d<407?'aftermeet':d>530&&d<572?'aftermeet2':'';
 if(key&&sp>=limit-.65&&!shots91.has(key+Math.floor(d/4))){shots91.add(key+Math.floor(d/4));break}
if(state.contact||!roadFits(state)||trip.ended||(!r31Autopilot.enabled)||-state.x>740)break}render();a.push(snap91());return a}""")
  trace+=samples;last=samples[-1]
  if i%5==0 or not real:print('state',i, {k:last[k] for k in ['t','d','s','k','l','status','hill','r28','roadcap','meet','gas','brake','cars']},flush=True)
  if real:
   # actual display sampled on actual running page; do not pause or write pose
   d=last['d'];zone='beforegas' if 285<=d<325 else 'gas' if 325<=d<355 else 'aftergas' if 355<=d<495 else 'bapproach' if 495<=d<685 else 'B' if 685<=d<730 else 'bridge' if d<10 and 55<last['s']<170 else 'hana' if 235<=d<267 else None
   if zone and last['k']>=last['l']-.8:
    key=f'{zone}-{int(d)//10}'
    if key not in sections:
     sections.add(key);name=f'{i:04}-{zone}-{last["k"]:.1f}.jpg';p.screenshot(path=str(D/name),type='jpeg',quality=87,timeout=120000);shots.append({'file':name,'state':last})
  else:
   d=last['d'];zone='gasbefore' if 285<=d<330 else 'gasafter' if 330<=d<495 else 'bapproach' if 495<=d<685 else 'B' if 685<=d<730 else 'hana' if 230<=d<280 else None
   if zone and (int(d)//10 not in sections or last['k']>=last['l']-.65) and not os.getenv('NOSHOTS'):
    sections.add(int(d)//10);name=f'{i:04}-{zone}-{last["k"]:.1f}.jpg';p.screenshot(path=str(D/name),type='jpeg',quality=87,timeout=120000);shots.append({'file':name,'state':last})
  if i%10==0 or not real:(D/'trace.json').write_text(json.dumps({'trace':trace,'shots':shots,'errors':errors},ensure_ascii=False))
  if last['ended'] or last['contact'] or not last['fit'] or not last['auto'] or last['d']>740 or time.monotonic()-start>740:break
 (D/'trace.json').write_text(json.dumps({'trace':trace,'shots':shots,'errors':errors},ensure_ascii=False))
 print('RESULT',last,'errors',errors,flush=True)
 assert last['d']>740 and not errors and all(not x['contact'] and x['fit'] and not x['rows'] for x in trace),last
 for lo,hi,limit in [(310,337,40),(453,498,40),(613,661,40),(235,267,20)]:
  xs=[x['k'] for x in trace if lo<=x['d']<=hi and x['l']==limit]
  assert xs and max(xs)>=limit-.8,(lo,hi,xs)
 b.close()
