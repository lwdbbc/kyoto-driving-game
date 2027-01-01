"""R93 targeted fictional NPC formation diagnostic: starts a controlled mid-chase
road scene, then advances real vehicle physics. Separate from natural-input chain."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
h=pathlib.Path(__file__).with_name('r80-full-pursuit.py').read_text().split(' p.evaluate("""',1)[1].split('""")',1)[0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':736,'height':286},is_mobile=True,has_touch=True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000);p.evaluate(h)
 # A controlled adjacency sample isolates the new role, not its natural
 # arrival timing. The actual third NPC is dispatched by the game from
 # an authenticated capture-mode fixture; then the test sets a valid
 # initial relative pose before it measures genuine subsequent motion.
 setup=p.evaluate("""()=>{const initial=init80('loop',350,-1,7.5,false);trip.time=25;trip.flags.r35Case.r75FlightMotion=18;
   advance80('loop',-1,'hard',1,false);
   const p=state,g=r35Enforcement.frame(p),u=r35Enforcement.r62ExtraPose(),m=g.m-g.dir*6.5,q=r35Enforcement.pose(g,m,1);
   if(!u||!g.passable||!roadFits(q)||!r74MotionClear(p,'reinforcement',null,q,true))throw Error('invalid side fixture');
   Object.assign(u,q,{m,key:g.key,dir:g.dir,lane:1,sign:1,v:abs(p.v),r93Role:'side'});delete u.r93SideSeen;
   return {initial,position:{x:u.x,s:u.s,a:u.a},p:{x:p.x,s:p.s},role:u.r93Role};}""")
 trace=[];event=None
 for _ in range(12):
  q=p.evaluate("""()=>{const z=advance80('loop',-1,'hard',10,false);return {...z,audit:trip.flags.r86Audit||[]}}""");trace.append(q)
  event=next((a for a in q['audit'] if a['event']=='r93-side-pressure'),None)
  if event:break
 assert event and not errors,(q,errors)
 unit=next(u for u in q['units'] if u['id']=='reinforcement');assert unit['v']>0 and max(u['d'] for z in trace for u in z['units'])<=.00002 and all(not z['locked'] and z['fit'] for z in trace),q
 result={'controlledInitial':setup,'trace':trace,'side':event,'errors':errors};(D/'results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print('actual side motion after controlled close setup',event,unit,flush=True);b.close()
