from playwright.sync_api import sync_playwright
from pathlib import Path
import json, math, os
D=Path(os.environ.get("KYOTO_PROOF_DIR",str(Path.cwd()/"r29-proof")));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 q=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
 errs=[];q.on('pageerror',lambda e:(errs.append(str(e)),print('ERROR',e,flush=True)))
 q.goto(os.environ.get('KYOTO_TEST_URL','http://127.0.0.1:8499/#capture'),wait_until='domcontentloaded',timeout=90000)
 q.wait_for_function("window.kyotoBoot?.ready===true",timeout=120000);q.wait_for_function("startupR20.allowed",timeout=20000)
 print('ENTRY',q.evaluate("({base:document.baseURI,version:KYOTO_ASSET_VERSION,sights:sights.length,context:!!context})"),flush=True)
 cdp=q.context.new_cdp_session(q)
 def reset():
  q.evaluate("""()=>{reset(false,1);Object.assign(state,{x:-2,s:199,a:0,go:true,turn:false,clock:35});setAssist(true,true);syncModels(0);render();window.hits=0;window.points=[];window.badNpc=0;window.prevContact=false;window.contactPos=[];window.phaseBad=0;window.speedByLimit={};window.speedOver=0;}""")
 def run(cond,n=18000,touch=False):
  if touch:
   r=q.locator('#footGas').bounding_box()
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}]})
   assert q.evaluate('touchDrive.gas&&keys.KeyW')
  else:q.keyboard.down('w')
  result=q.evaluate("""([cond,n])=>{const test=new Function('return ('+cond+')');let i;for(i=0;i<n;i++){step(.04);let cap=speedLimit(state),kmh=Math.abs(state.v)*3.6;if(state.gear>0){speedByLimit[cap]=Math.max(speedByLimit[cap]||0,kmh);if(kmh>cap+.12&&(r28Speed.assistedMode(state)||cap===10))speedOver++;}if(state.contact){hits++;if(!prevContact)contactPos.push([state.x,state.s,state.a,state.v]);}prevContact=state.contact;
  if(i%8===0){updateLots(state);updatePatrol(state);for(const c of loopR26.trafficCars())if(!roadFits(c))badNpc++;if([0,1,2,3].filter(i=>loopR26.green(state,i)).length>1)phaseBad++;}
  if(i%50===0)points.push([state.x,state.s]);if(test()||trip.ended)break;}syncModels(0);return {cond:test(),i,x:state.x,s:state.s,a:state.a,v:state.v,gear:state.gear,home:state.home,branch:loopR26.branch(state),north:state.r27NorthTurn,contact:hits,contactPos,nav:navigate(state).head,infractions:trip.infractions.map(x=>[x.code,x.x,x.s]),end:trip.ended,time:trip.time,leg:trip.leg,km:trip.km,badNpc,phaseBad,speedByLimit,speedOver,r29:r29Tour.get(),traffic:loopR26.trafficStats,hill:hillMeetR24.stats,cars:loopR26.trafficCars().map(c=>({x:c.x,s:c.s,dir:c.dir,v:c.v,m:c.m,phase:c.phase}))}}""",[cond,n])
  if touch:
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   assert q.evaluate('!touchDrive.gas&&!keys.KeyW&&scrollX===0&&scrollY===0&&!document.querySelector("dialog[open]")')
  else:q.keyboard.up('w')
  print(result,flush=True);assert result['cond'] and not result['contact'] and not result['infractions'] and not result['phaseBad'] and not result['speedOver'];return result
 def shot(name):
  q.evaluate("()=>{for(let i=0;i<2;i++)render()}")
  q.screenshot(path=str(D/(name+'.png')),timeout=120000) if name in ['old-return-B','old-return-A','return-ninen','return-A'] or os.environ.get('KYOTO_ROUTE_SHOTS')=='1' else None
 def dump(name):
  data=q.evaluate("({drive:points,back:loopR26.points,old:outboundTrace.points,places:places.map(b=>({id:b.id,x:b.x,s:b.s})),final:{laps:trip.r27Laps,contact:hits,infractions:trip.infractions,km:trip.km,time:trip.time,badNpc,phaseBad,speedByLimit,speedOver,r29:r29Tour.get(),traffic:loopR26.trafficStats,hill:hillMeetR24.stats}})")
  json.dump(data,open(D/(name+'.json'),'w'));print(name,data['final'],flush=True)
 # Direct branch: genuine touch gas, no route init after A entry or teleports.
 reset();shot('A-choice')
 run("state.s>255&&state.x>-9",touch=True);shot('A-straight')
 run("state.x<-115&&state.s>280",touch=True);shot('direct-sannen')
 run("state.x<-430&&state.s>300",touch=True)
 run("state.x<-590&&state.s>310",touch=True);shot('direct-ninen')
 run("state.s<300&&state.x<-690",touch=True);shot('direct-B')
 run("-state.x>731&&state.s<277",touch=True);shot('direct-B-turned')
 run("nearStage(state)&&Math.abs(state.v)<.04",touch=True);shot('direct-C')
 dump('DIRECT')
 assert q.evaluate("r29Tour.get().outbound==='new'&&r29Tour.get().peak&&r29Tour.choice()==='old'")
 # The reverse circuit chooses the complementary original road, unless
 # the player explicitly overrides it in the route book.
 q.keyboard.press('r');run("state.reverseOK===true",4000)
 q.keyboard.press('p');q.keyboard.press('b');q.evaluate("()=>{for(let i=0;i<80;i++)step(.04);render()}")
 assert q.evaluate("tourR17.legal(spotBy('peak'))")
 q.locator('#itinerary').click()
 assert q.locator('#roadBook').evaluate("(el)=>el.open")
 q.locator('[data-r29-route="new"]').click()
 assert q.evaluate("r29Tour.choice()==='new'")
 q.locator('[data-r29-route="auto"]').click()
 assert q.evaluate("r29Tour.choice()==='old'")
 q.locator('#r29Loop').screenshot(path=str(D/'complementary-choice.png'))
 q.locator('#roadBack').click()
 q.keyboard.press('b');q.keyboard.press('p');q.keyboard.press('t')
 assert q.evaluate("state.home&&state.r29HomeRoute==='old'")
 run("-state.x<681");shot('old-return-B')
 run("-state.x<630");shot('old-return-hachiman')
 run("-state.x<135");shot('old-return-hill')
 run("state.r26Complete===true");shot('old-return-A')
 assert q.evaluate("r29Tour.get().last.full&&r29Tour.get().returnRoad==='old'&&trip.r27Laps===1")
 dump('REVERSELOOP')
 # Choose old road at the same A intersection by the actual left-turn key.
 reset()
 q.keyboard.press('a');assert q.evaluate('state.guided')
 run("state.x<-14&&state.turn===true");shot('A-left')
 run("-state.x>684");run("nearStage(state)&&Math.abs(state.v)<.04")
 q.keyboard.press('r');run("state.reverseOK===true",4000)
 q.keyboard.press('p');q.keyboard.press('b');q.evaluate("()=>{for(let i=0;i<80;i++)step(.04);render()}")
 print('PARK',q.evaluate("({legal:tourR17.legal(spotBy('peak')),leg:trip.leg,paid:trip.active?.paid,stop:state.stopTime})"),flush=True);assert q.evaluate("trip.leg===1")
 q.keyboard.press('b');q.keyboard.press('p');q.keyboard.press('t');assert q.evaluate("state.home&&state.r29HomeRoute==='new'")
 run("state.r26Active&&state.s>307");shot('return-B')
 run("state.x>-610&&state.s>310");shot('return-ninen')
 q.keyboard.press('t');assert not q.evaluate('state.home')
 run("state.x>-430&&state.s>300",touch=True);shot('return-middle')
 run("state.x>-135&&state.s>278",touch=True);shot('return-sannen')
 run("state.r26Complete===true",touch=True);shot('return-A')
 assert q.evaluate("r29Tour.get().last.full&&r29Tour.get().returnRoad==='new'&&trip.r27Laps===1")
 dump('RETURN')
 geometry=q.evaluate("""(()=>{let bad=0,total=0;for(let m=0;m<loopR26.length;m+=.35){let p=loopR26.point(m);for(let dir of [1,-1])for(let delta of [-.35,0,.35]){if(dir<0&&m<25)continue;let w=dir>0?delta:4.1+delta,q={x:p.x+w*cos(p.a),s:p.s+w*sin(p.a),a:p.a+(dir<0?PI:0)};total++;if(!roadFits(q))bad++;}}return {bad,total,length:loopR26.length,sights:sights.map(s=>s.id)}})()""");print('GEOMETRY',geometry,flush=True);assert geometry['bad']==0 and len(geometry['sights'])==10

 # Fourth arm uses a distinct fourth signal. Each phase must have one green,
 # no overlap in amber/all-red, then actual driving from reserve to north.
 reset()
 q.evaluate("()=>{Object.assign(state,{x:-702,s:234,a:0,time:4,turn:true});syncModels(0);}")
 phases=q.evaluate("(()=>{const v=[];for(let t=0;t<48;t+=.25){const p={time:t};v.push([0,1,2,3].map(d=>loopR26.aspect(p,d)));}return {greens:[0,1,2,3].map(d=>v.filter(a=>a[d]===0).length),overlaps:v.filter(a=>a.filter(x=>x===0).length>1).length};})()")
 print('FOUR SIGNAL PHASES',phases,flush=True);assert phases=={'greens':[36,36,36,36],'overlaps':0}
 shot('south-approach')
 run("state.s>279&&Math.abs(state.x+702)<4",touch=True);shot('south-north-cross')
 run("state.x>-683&&state.s>310",touch=True);shot('south-to-return')
 dump('SOUTH')
 # Reverse along existing road, past the newly two-way Hachiman approach.
 reset()
 q.evaluate("()=>{const d=750;Object.assign(state,{x:-d,s:downLineS(d),a:bearing(d)+PI,turn:true,time:2});syncModels(0);}")
 shot('east-approach')
 run("-state.x<682",touch=True);shot('B-straight-west')
 run("-state.x<630",touch=True);shot('hachiman-down')
 run("-state.x<595",touch=True);dump('WEST');print('HILL MEET',q.evaluate('hillMeetR24.stats'),flush=True)
 # Independent geometry check along both marked lanes and fourth approach.
 g=q.evaluate("(()=>{let misses=0,tests=0;for(let d=622;d<686;d+=.4)for(let dir of [1,-1]){let z=dir>0?lineS(d):downLineS(d);let a=dir>0?bearing(d):bearing(d)+PI;tests++;if(!roadFits({x:-d,s:z,a}))misses++;}for(let s=219;s<=278;s+=.25)for(let x of [-702.05,-697.95]){tests++;if(!roadFits({x,s,a:0}))misses++;}let turn=0;for(let i=0;i<360;i+=3){let a=i*PI/180;if(roadFits({x:-700+5*cos(a),s:213-5*sin(a),a}))turn++;}return {misses,tests,turn};})()")
 print('R27D EXTRA GEOMETRY',g,flush=True);assert g['misses']==0 and g['turn']==120

 # Verify manual mode can exceed the advisory 40 km/h (R32); the straight
 # central corridor starts just outside the 20 km/h commercial boundary.
 reset()
 q.evaluate("()=>{Object.assign(state,{x:-534,s:318,a:-PI/2,v:5.5,turn:true,time:55});setAssist(false,true);syncModels(0);}")
 run("state.x>-442",touch=True);print('MANUAL ADVISORY',q.evaluate('({speedByLimit,speedOver})'),flush=True)
 assert q.evaluate('speedByLimit[40]>40.5&&speedOver===0')
 q.evaluate("setAssist(true,true)")
 art=q.evaluate("({commerce:r28Commerce.stats,nature:r28Nature.stats,landmarks:r28Landmarks.stats})")
 print('ART',art,flush=True);assert art['nature']['errors']==0 and art['landmarks']['errors']==0
 print('ERRORS',errs,flush=True);assert not errs
 b.close()
