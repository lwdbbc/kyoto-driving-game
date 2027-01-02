"""Fictional optional room scenario boundary test, not physical iPhone.
Each branch starts at a checked existing parking footprint with a QA-only
confirmed pursuit fixture. After entry, ordinary UI and physics/patrol
steps run continuously; no writes to car positions to force a result.
The unmodified full-route and continuous natural chase scripts are separate.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':666,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.locator('#help').evaluate('e=>e.click()');p.locator('#high').evaluate('e=>e.click()');p.locator('#closeSettings').evaluate('e=>e.click()')
 def snap():
  return p.evaluate("""()=>{const q=r106Hideout.active(),c=trip.flags.r35Case,b=el('r106HideEntrance'),r=b.getBoundingClientRect(),near=q?.door;
   return {t:trip.time,phase:q?.phase,room:q&&{...q},entry:!b.hidden,hit:!b.hidden&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
    fuel:trip.fuel,amount:trip.amount,caseStage:c?.stage,alert:c?.r83Alert,flight:r35Enforcement.activeFlight(),rows:trip.infractions.length,ledger:trip.ledger,
    end:trip.ended,engine:state.engine,hand:state.hand,gear:state.gear,parked:bayAt(state)?.id,fit:roadFits(state),
    units:r74Fleet(state).filter(o=>['primary','support','reinforcement'].includes(o.key)).map(({key,c})=>({key,x:c.x,s:c.s,a:c.a,v:c.v,doorDistance:near?Math.hypot(c.x-near.x,c.s-near.s):null,depth:carContactDepth(c,state)})),
    used:trip.flags.r106Hideouts,audit:(trip.flags.r86Audit||[]).filter(a=>a.event.includes('r106')),ratio:typeof renderer.getPixelRatio==='function'?renderer.getPixelRatio():null}}""")
 def shot(name):
  if os.getenv('KYOTO_SHOTS')=='1':
   # Warm the *real* authored scenario after the documented pose fixture;
   # render finished scenery instead of a transient placeholder.
   for _ in range(3):
    p.evaluate("()=>{r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);render()}")
   p.screenshot(path=str(D/(name+'.png')),scale='css',timeout=120000)
 def click(id):
  loc=p.locator(id)
  reach=loc.evaluate('e=>{const r=e.getBoundingClientRect();return !e.hidden&&!e.disabled&&r.width&&r.height&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
  assert reach,(id,snap());loc.evaluate('e=>e.click()');p.evaluate('render()')
 def step(sec):
  return p.evaluate("""sec=>{let i=0; for(;i<Math.ceil(sec*100)&&!trip.ended;i++){ step(.01);if(i%20===0){r62Incident.render(state);r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);}} render();return i/100;}""",sec)
 def setup(site,kind):
  init=p.evaluate("""([site,kind])=>{
    reset(false);modeChoice='standard';start();setAssist(false,true);r31Autopilot.takeover();resetPhoneInput();keys={};external=true;
    const b=spotBy(site),dir=1,h=parkR31.calculate(b,dir,false),door=parkR31.point(b,-h.far,dir,false);
    Object.assign(state,{x:b.x,s:b.s,a:b.angle,v:0,gas:0,brake:0,gear:0,engine:false,hand:true,entry:'',leaving:false,stopTime:3});
    trip.fuel=12;trip.amount=10000;
    if(!roadFits(state)||!inBay(state,b))throw Error('invalid initial player bay');
    if(kind!=='normal'){
      if(window.r106Admission){
       trip=structuredClone(window.r106Admission);trip.fuel=12;trip.flags.r106Hideouts={};trip.active=null;trip.latch=null;
      }else r35Enforcement.parkingPursuit(state,false);
      r35Enforcement.clearSupport();
      const c=trip.flags.r35Case;c.r83Alert=3;c.stage=kind==='watched'?'tail':'patrol';c.r83PatrolAt=trip.time;c.r83Rows=trip.infractions.length;
      let picked=null;
      // QA start only: select a real collision-free road pose, verified
      // against the actual arcade sight function for this fixture.
      const origins=kind==='watched'?[16,18,21,24,27,30]:kind==='walker'?[53,56,60,65,70,75,80]:kind==='early'?[46,47,48,49,50,51,52,53]:[92,100,110,120,130,145,160];
      outer:for(const delta of origins)for(const sgn of [1,-1])for(const hd of [0,Math.PI]){
       const d=(kind==='early'?b.d:-door[0])+delta*sgn;if(d<22||d>650)continue;
       const q={x:-d,s:d<129?(hd===0?230:234.1):hd===0?lineS(d):downLineS(d),a:bearing(d)+hd,v:kind==='early'?8:0};
       if(!roadFits(q)||carContactDepth(q,state)>0||r54CollisionCars(state).some(o=>!o.isPolice&&carContactDepth(q,o)>0))continue;
       Object.assign(impoundScene,q,{active:true,phase:'r35_tail'});impoundCar.root.visible=true;positionCar(impoundCar,q.x,q.s,q.a);
       delete impoundScene.r84Pinned;delete impoundScene.r83PatrolRoad;
       const seen=r35Enforcement.hideoutVisible(state);
       if(seen!==(kind==='watched'))continue;
       if(kind==='watched'&&Math.hypot(q.x-door[0],q.s-door[1])<=13)continue;
       if((kind==='walker'||kind==='early')&&Math.cos(angleDiff(q.a,Math.atan2(q.x-door[0],door[1]-q.s)))<.85)continue;
       picked={...q,seen};break outer;
      }
      if(!picked)throw Error('no valid patrol fixture '+kind);
      const g=r35Enforcement.frame(impoundScene);Object.assign(c,{spawned:true,policeKey:g.key,policeDir:g.dir,policeM:g.m,lane:0});
    }
    syncModels(0);render();return {site,kind,bay:{x:b.x,s:b.s,a:b.angle},door,visible:r35Enforcement.hideoutVisible(state)}
  }""",[site,kind]);print('SETUP',init,flush=True);return init
 results={}
 # Show both authentic existing game entrances in normal visitation mode.
 for site in ('mall','gas'):
  init=setup(site,'normal');before=snap();assert before['entry'] and before['hit'] and not before['flight']
  shot(site+'-entrance');click('#r106HideEntrance');assert snap()['phase']=='visit',(snap(),errors)
  click('#r106RoomWalk')
  if site=='gas':
   p.wait_for_function("showingTour&&el('goImage').naturalWidth>0",timeout=60000)
   assert not p.evaluate('!!r106Hideout.active()') and p.evaluate("el('goSpot').textContent.includes('东山给油所')")
   p.evaluate("el('goBack').click()");p.wait_for_function("!showingTour&&!window.kyotoAlbumBackPending",timeout=20000)
  else:
   step(1);assert snap()['room']['walk'];click('#r106RoomWalk');click('#r106RoomExit')
  after=snap();assert not after.get('phase') and after['rows']==before['rows'] and not after['flight']
  results[site+'-normal']={ 'init':init,'before':before,'after':after}
 if os.getenv('KYOTO_NATURAL')=='1':
  p.evaluate("()=>{reset(false);start();setAssist(false,true);r31Autopilot.takeover();render()}")
  source=(Path(__file__).parent/'r99-voluntary-surrender.py').read_text()
  harness=source.split(" p.evaluate('''",1)[1].split("''')",1)[0]
  p.evaluate(harness)
  admission=[]
  for _ in range(140):
   q=p.evaluate("r91Manual('count-flight-stop',150,false)");admission+=q['log']
   if q['q']['flight']:break
  assert q['q']['flight'] and len(q['q']['rows'])>=4 and not q['q']['ended'],q['q']
  p.evaluate("window.r106Admission=structuredClone(trip)")
  (D/'natural-admission.json').write_text(json.dumps({'trace':admission,'final':q['q']},ensure_ascii=False))
 # Unseen entry, actual time confirmation and fuel pump, search reduction.
 init=setup('mall','unseen');before=snap();assert not init['visible']
 click('#r106HideEntrance');assert snap()['phase']=='confirm';step(3.8);assert snap()['phase']=='confirm';step(.3)
 hidden=snap();assert hidden['phase']=='hidden' and not hidden['end']
 click('#r106RoomFuel');click('#fuelChoices [data-f="5"]');step(2.5);shot('hidden-refuel');step(1.55);pumped=snap()
 assert abs(pumped['fuel']-17)<.001 and pumped['amount']==hidden['amount']-900 and pumped['rows']==hidden['rows'],pumped
 assert not p.evaluate('paused') and p.evaluate('el("fuelReceipt").textContent.includes("4.00")')
 click('#fuelBack');step(24.2);reduced=snap()
 assert reduced['room']['alertLowered'] and reduced['alert']==hidden['alert']-1 and reduced['rows']==hidden['rows'] and not reduced['end'],reduced
 click('#r106RoomExit');exit=snap();assert not exit.get('phase') and not exit['entry'] and exit['flight'] and exit['engine']
 results['unseen']={'init':init,'start':before,'confirmed':hidden,'pumped':pumped,'reduced':reduced,'exit':exit}
 if os.getenv("KYOTO_NATURAL")=="1":
  # Both rooms can confirm shelter; no public second fueling station
  # exists for normal B1 tourism. A second immediate entry is refused.
  init=setup('gas','unseen');click('#r106HideEntrance');step(4.1)
  gasHidden=snap();assert gasHidden['phase']=='hidden',gasHidden
  click('#r106RoomExit');gasExit=snap();assert not gasExit['entry'] and gasExit['used']['gas']['uses']==1 and gasExit['used']['gas']['cooldownUntil']-gasExit['t']>=89.99
  results['gas-hidden']={'init':init,'confirmed':gasHidden,'cooldown':gasExit}
  # Confirmation may still fail if a real moving game patrol sees the car.
  # The fixture starts just outside visibility; no further pose writes.
  init=setup('gas','early');assert not init['visible'];click('#r106HideEntrance');step(4.1)
  early=snap();assert early['phase']=='watched',early
  assert any(a['event']=='r106-witnessed' for a in early['audit']) and not any(a['event']=='r106-confirmed' for a in early['audit']),early
  results['early-witness']={'init':init,'state':early}
 # Watched bay entry: wait on the real outdoor approach, exit to chase.
 init=setup('gas','watched');assert init['visible'];click('#r106HideEntrance');assert snap()['phase']=='watched'
 for _ in range(15):
  step(1);watch=snap()
  if any(u['doorDistance']<=13 and abs(u['v'])<.01 for u in watch['units']):break
 print('WATCH',watch,flush=True)
 assert watch['phase']=='watched' and any(u['doorDistance']<=13 and abs(u['v'])<.01 for u in watch['units']),watch
 assert not watch['end'];step(.1);watch=snap();assert any(a['event']=='r106-guard-arrived' for a in watch['audit']),watch;shot('watched-door')
 click('#r106RoomExit');exit=snap()
 assert exit['caseStage']=='tail' and exit['flight'] and exit['engine'] and not exit.get('phase')
 results['watched']={'init':init,'guard':watch,'exit':exit}
 # Unseen garage entry followed by exposure at the doorway. No state
 # edits after the valid initial scene; actual patrol must see the avatar.
 init=setup('mall','walker');assert not init['visible'];click('#r106HideEntrance');step(4.1)
 confirmed=snap();assert confirmed['phase']=='hidden',confirmed
 click('#r106RoomWalk')
 for _ in range(30):
  step(.5);found=snap()
  if not found.get('phase'):break
 print('WALKER',found,flush=True)
 assert not found.get('phase') and any(a['event']=='r106-walker-found' for a in found['audit']),found
 shot('walker-found')
 # Continue the exact existing capture path from the discovered room.
 captured=None
 for _ in range(30):
  step(1);captured=snap()
  if captured['end']:break
 print('AFTER_FIND',captured,flush=True)
 if not captured['end']:raise AssertionError(('discovery deadlock',captured))
 assert any(a['event']=='capture-end' for a in p.evaluate("trip.flags.r86Audit||[]")),captured
 results['walker']={'init':init,'confirmed':confirmed,'found':found,'captured':captured}
 assert not errors,errors
 (D/'hideout.json').write_text(json.dumps({'results':results,'errors':errors},ensure_ascii=False,indent=2))
 b.close()
