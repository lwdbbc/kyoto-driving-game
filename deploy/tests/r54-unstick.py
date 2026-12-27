"""Controlled physical obstacles on the real game map; no manufactured
collider and no route or vehicle teleport after driving begins.
Chromium mobile-sized browser; does not claim iPhone validation.
"""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r54Setup=(x,s,a,t=0,v=0)=>{modeChoice='standard';reset(false);start();setAssist(false,true);Object.assign(state,{x,s,a,v,gear:1,hand:false,engine:true,go:true,clock:29,turn:true,time:t,unit:-999,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});trip.mode='free';keys={};touchDrive.axis=0;syncModels(0);external=true;qualityMode='standard';resize();return state};}""")
 # Use an actual existing along-route sign (known collision audit region),
 # and survey a square-on approach to its registered solid footprint.
 p.evaluate("r54Setup(-640,lineS(640),bearing(640),4,0)")
 for i in range(10):p.evaluate('render()')
 survey=p.evaluate("""()=>{for(const o of r45Solid.records.filter(o=>o.kind==='sign'&&o.x<-500&&o.x>-710)){
  for(let j=0;j<24;j++){
   const a=j*Math.PI/12,f=2.42+o.r,q={x:o.x+Math.sin(a)*(f+1),s:o.s-Math.cos(a)*(f+1),a};
   const near={x:o.x+Math.sin(a)*(f-.12),s:o.s-Math.cos(a)*(f-.12),a};
   if(!vacant(q,state)||!roadFits(near)||fixtureContactDepth(near,o)<.05||inLot(q))continue;
   return {start:q,fixture:o};
  }
 }return null}""")
 assert survey,survey
 p.evaluate("q=>{r54Setup(q.start.x,q.start.s,q.start.a,4,1.7);loopR26.updateTraffic=()=>{};driveAI=()=>{};keys.KeyW=true;}",survey)
 wait=p.evaluate("""()=>{let contacts=0,unsafe=0,prev=null;for(let i=0;i<180;i++){step(.025);if(state.contact)contacts++;if(!roadFits(state))unsafe++;
   if(state.stuckReady){prev={x:state.x,s:state.s,a:state.a};keys.KeyW=false;syncModels(0);render();break;}}
 return {contacts,unsafe,prev,ready:state.stuckReady,kind:state.r54ContactKind,blockTime:state.blockTime,t:state.time};}""")
 print('STATIC CONTACT',wait,flush=True);assert wait['contacts'] and not wait['unsafe'] and wait['ready'],wait
 p.screenshot(path=str(D/'route-sign-contact-ready.png'),timeout=90000)
 auto=p.evaluate("""()=>{const before={...state},n=state.r54Recoveries||0;keys.KeyW=true;let unsafe=0;for(let i=0;i<170;i++){step(.025);if(!roadFits(state))unsafe++;if((state.r54Recoveries||0)>n)break;}keys.KeyW=false;syncModels(0);render();
 return {recovered:(state.r54Recoveries||0)>n,automatic:state.r54AutoRelief,dist:Math.hypot(state.x-before.x,state.s-before.s),unsafe,x:state.x,s:state.s,a:state.a,clear:vacant(state,state)};}""")
 print('AUTO',auto,flush=True);assert auto['recovered'] and auto['automatic'] and .20<auto['dist']<1.85 and not auto['unsafe'] and auto['clear'],auto
 p.screenshot(path=str(D/'route-sign-after-clearance.png'),timeout=90000)
 reverse=p.evaluate("""()=>{let before={x:state.x,s:state.s};shift(state);keys.KeyW=true;let unsafe=0;for(let i=0;i<50;i++){step(.025);if(!roadFits(state))unsafe++;}keys.KeyW=false;syncModels(0);render();return {distance:Math.hypot(state.x-before.x,state.s-before.s),v:state.v,gear:state.gear,unsafe};}""")
 print('REVERSAL',reverse,flush=True);assert reverse['distance']>.22 and reverse['gear']==-1 and not reverse['unsafe'],reverse
 # B shoulder: a perpendicular road-edge contact must allow a real reverse,
 # even when the contact is sliding and therefore not a mechanical jam.
 q=p.evaluate("""()=>{for(let s=250;s<=295;s+=.15){const q={x:-675,s,a:0},f=d=>({x:q.x,s:q.s+d,a:q.a});if(vacant(q,state)&&roadFits(f(-1.2))&&!roadFits(f(.8)))return q;}return null}""")
 assert q,q
 p.evaluate("q=>{r54Setup(q.x,q.s,q.a,4,1.5);keys.KeyW=true;}",q)
 bcontact=p.evaluate("""()=>{let contacts=0,bad=0;for(let i=0;i<85;i++){step(.025);contacts+=state.contact?1:0;bad+=!roadFits(state)?1:0;}keys.KeyW=false;keys.KeyS=true;for(let i=0;i<80&&abs(state.v)>.05;i++)step(.025);keys.KeyS=false;shift(state);let q={x:state.x,s:state.s};keys.KeyW=true;for(let i=0;i<60;i++){step(.025);bad+=!roadFits(state)?1:0;}keys.KeyW=false;return {contacts,bad,retreat:Math.hypot(state.x-q.x,state.s-q.s)};}""")
 print('B EDGE',bcontact,flush=True);assert bcontact['contacts'] and not bcontact['bad'] and bcontact['retreat']>.4,bcontact
 # Waiting at an actual red light is not treated as a mechanical jam.
 legal=p.evaluate("""()=>{r54Setup(-686,lineS(686),bearing(686),11,0);setAssist(true,true);let count=0;for(let i=0;i<180;i++){step(.025);if(state.stuckReady)count++;}return {count,recoveries:state.r54Recoveries||0,rows:trip.infractions.length};}""")
 print('LEGAL WAIT',legal,flush=True);assert not legal['count'] and not legal['recoveries'] and not legal['rows']
 # Exercise the existing button against a real car on the road. The
 # NPC is deliberately stopped at a valid fixture pose. No fake collider.
 p.evaluate("""()=>{r54Setup(-675,lineS(675),bearing(675),3,1.8);const d=5.8;Object.assign(ai,{gone:false,x:state.x-Math.sin(state.a)*d,s:state.s+Math.cos(state.a)*d,a:state.a,d:675+d,v:0});lead.root.visible=true;syncModels(0);keys.KeyW=true;}""")
 car=p.evaluate("""()=>{let unsafe=0,contacts=0;for(let i=0;i<200;i++){step(.025);if(carContactDepth(state,ai)>1e-6)unsafe++;if(state.contact)contacts++;if(state.stuckReady)break;}keys.KeyW=false;const q={x:state.x,s:state.s};render();return {unsafe,contacts,ready:state.stuckReady,kind:state.r54ContactKind,recoveries:state.r54Recoveries||0,q}}""")
 print('NPC CONTACT',car,flush=True);assert car['contacts'] and car['ready'] and car['kind']=='vehicle' and not car['unsafe'] and not car['recoveries'],car
 # Actual visible recovery button must work in a non-police game.
 p.locator('#unstick').click(timeout=10000)
 manual=p.evaluate("""q=>({dist:Math.hypot(state.x-q.x,state.s-q.s),fit:roadFits(state),depth:carContactDepth(state,ai),ready:state.stuckReady,recoveries:state.r54Recoveries||0,auto:state.r54AutoRelief})""",car['q'])
 print('MANUAL',manual,flush=True);assert manual['dist']>.2 and manual['dist']<2 and manual['fit'] and manual['depth']<0 and not manual['ready'] and manual['recoveries']==1 and not manual['auto'],manual
 p.evaluate('render()');p.screenshot(path=str(D/'NPC-contact-recovered.png'),timeout=90000)
 # Ensure an active game pursuit is not bypassable by calling recovery.
 guard=p.evaluate("""()=>{state.stuckReady=true;trip.flags.r35Case={done:false,stage:'front-lock',stopOrder:true};trip.flags.trapped=true;const q={x:state.x,s:state.s},result=recoverCar(state);syncTouchWheel(state);return {result,dist:Math.hypot(state.x-q.x,state.s-q.s),hidden:document.getElementById('unstick').hidden};}""")
 print('POLICE GUARD',guard,flush=True);assert not guard['result'] and not guard['dist'] and guard['hidden']
 (D/'results.json').write_text(json.dumps({'survey':survey,'contact':wait,'automatic':auto,'reverse':reverse,'BEdge':bcontact,'legalWait':legal,'vehicleContact':car,'manual':manual,'guard':guard,'errors':errors},ensure_ascii=False,indent=2))
 assert not errors,errors
 print('PASS',errors,flush=True);b.close()
