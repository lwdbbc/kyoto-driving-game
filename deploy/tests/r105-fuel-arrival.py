"""Software: low-fuel boundary at origin, then continuous actual trip and pump."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os
D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':666,'height':402},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("()=>{reset(false);modeChoice='standard';start();r31Autopilot.setRoute('old');r31Autopilot.setEnabled(true);trip.fuel=r104FuelEstimate(state,.00011).threshold-.02;trip.flags.r104Fuel={movingPerM:.00011,at:-Infinity};render()}")
 p.mouse.click(330,200);p.evaluate("()=>{audioStart();render()}")
 def snap():return p.evaluate("""()=>({t:trip.time,fuel:trip.fuel,amount:trip.amount,km:trip.km,warning:r104FuelWarning(state),alert:r105FuelAlert(state),banner:!el('r105FuelBanner').hidden,audio:r105FuelAudio.stats(),gear:state.gear,engine:state.engine,inside:inBay(state,spotBy('gas')),infractions:trip.infractions,end:trip.ended,ledger:trip.ledger,paused})""")
 initial=snap();assert initial['banner'] and initial['alert'],initial
 ready=p.evaluate("""()=>{let contacts=0,bad=0,i=0;for(;i<25000&&!trip.ended;i++){if(nearStop(state)?.id==='gas'&&canEnter(state,nearStop(state)))break;step(.04);contacts+=+state.contact;bad+=+!roadFits(state);}
 render();return {i,contacts,bad,x:state.x,s:state.s,fuel:trip.fuel,km:trip.km,t:trip.time,infractions:trip.infractions,context:el('contextAction').dataset.code}}""")
 print('APPROACH',ready,flush=True);assert ready['i']<25000 and not ready['contacts'] and not ready['bad'] and not ready['infractions'],ready
 p.evaluate("()=>{r31Autopilot.requestParking(state);render()}")
 parked=p.evaluate("""()=>{let i=0,bad=0,contacts=0;for(;i<4000&&!(state.gear===0&&abs(state.v)<.001&&inBay(state,spotBy('gas')));i++){step(.04);bad+=+!roadFits(state);contacts+=+state.contact;}render();return {i,bad,contacts}}""")
 at=snap();print('AT GAS',at,flush=True);assert at['inside'] and at['gear']==0 and at['fuel']>0 and not at['banner'] and not at['audio']['active'] and not parked['bad'] and not parked['contacts'],at
 if at['engine']:p.evaluate("chooseGear(state,'KeyI')")
 p.evaluate("()=>{fuelPanel();render()}")
 p.locator('[data-f="5"]').evaluate('e=>e.click()')
 p.evaluate("()=>{for(let i=0;i<170&&r104Pump;i++)step(.025);render()}")
 after=snap();print('AFTER',after,flush=True)
 assert abs(after['fuel']-at['fuel']-5)<1e-6 and at['amount']-after['amount']==900 and not p.evaluate('!!r104Pump') and not after['banner'] and not after['audio']['active'] and not after['paused'],after
 p.screenshot(path=str(D/'refuel-clear.png'),timeout=120000)
 assert not errs,errs
 (D/'arrival.json').write_text(json.dumps(dict(initial=initial,approach=ready,parked=at,after=after,errors=errs),ensure_ascii=False,indent=2))
 b.close()
