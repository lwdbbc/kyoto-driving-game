"""Controlled physical fleet fixtures on mobile-sized browser, not iPhone Safari.
Uses the actual player integrator, civilian lane controllers, patrol controller,
and rendered existing police models. Individual fixture initial poses are seeded."""
import json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process'])
 page=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 page.evaluate("""()=>{
  window.bodyBase=()=>{modeChoice='standard';reset(false);start();setAssist(false,true);qualityMode='standard';resize();external=true;keys={};touchDrive.axis=0;touchDrive.gas=touchDrive.brake=false;
   Object.assign(state,{x:-2,s:84,a:0,v:0,unit:-9999,passPending:true,oncoming:-9999,clock:29});Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});
   for(const c of extraTraffic){c.pending=true;c.mesh.root.visible=false;}
   extraTrafficOwner=state;hillMeetR24.reset(state);
   // Officer-review stationary body, intentionally NOT on priority list.
   trip.flags.r35Case={stage:'review',done:false};Object.assign(impoundScene,{x:0,s:115,a:PI/2,v:0,phase:'r35_tail',active:true});impoundCar.root.visible=true;positionCar(impoundCar,0,115,PI/2);
  };
  window.bodyDepth=(a,other)=>carContactDepth(a,other);
  window.bodyCover=()=>{const out=[];
   const stationary={x:0,s:115,a:PI/2,mesh:r74PoliceSize};
   for(const key of ['player','lead','patrol','opposite','support','reinforcement',...extraTraffic]){
    const size=key.mesh|| (key==='player'?{halfL:2.42,halfW:.92}:r74PoliceSize);
    const from={x:0,s:102,a:0,mesh:size},to={x:0,s:128,a:0,mesh:size};
    out.push({key:typeof key==='string'?key:key.kind,endpointClear:carContactDepth(to,stationary)<0,blocked:!r74MotionClear(state,key,from,to)});
   }
   return out;
  };
  window.bodyPlayer=()=>{bodyBase();Object.assign(impoundScene,{x:-2,s:100,a:PI/2});positionCar(impoundCar,-2,100,PI/2);
   Object.assign(state,{x:-2,s:89,a:0,v:12,gear:1,steer:0});let depth=-1,contacts=0;
   for(let i=0;i<120;i++){state.v=12;const prev={x:state.x,s:state.s,a:state.a,v:state.v};movePlayerStep(state,prev,.05);depth=Math.max(depth,carContactDepth(state,{...impoundScene,mesh:r74PoliceSize}));if(state.contact)contacts++;}
   const blocked=state.s;state.v=-3;for(let i=0;i<40;i++)movePlayerStep(state,{x:state.x,s:state.s,a:state.a,v:state.v},.05);
   const reversed=state.s;state.v=0;syncModels(0);return {depth,contacts,blocked,reversed};
  };
  window.bodyCivilian=kind=>{bodyBase();
   Object.assign(state,{x:-2,s:102,a:0,v:0});
   const npc=kind==='bus'?extraTraffic.find(c=>c.kind==='bus'):extraTraffic.find(c=>c.kind===kind);
   if(kind==='bus'){Object.assign(impoundScene,{x:-.45,s:120,a:PI/2});Object.assign(npc,{x:2.15,s:147,a:PI,v:6,pending:false,serviceDone:true});}
   else{Object.assign(state,{x:-41,s:230,a:PI/2});Object.assign(impoundScene,{x:-27,s:237.0,a:0});Object.assign(npc,{x:-53,s:234.4,a:-PI/2,v:6,pending:false,serviceDone:true});}
   positionCar(impoundCar,impoundScene.x,impoundScene.s,impoundScene.a);syncExtraTrafficVisual(npc,state,0,false);
   const initial={x:npc.x,s:npc.s};let depth=-1,stop=0;
   // Process the selected real controller only: other traffic has no spawn portal here.
   const spawn=trafficSpawnClear;trafficSpawnClear=()=>false;
   for(let i=0;i<360;i++){state.time+=.05;signalState.phase=0;signalState.crossPhase=0;updateExtraTraffic(state,.05);depth=Math.max(depth,carContactDepth(npc,{...impoundScene,mesh:r74PoliceSize}));if(npc.v<.01)stop++;}
   trafficSpawnClear=spawn;syncModels(0);
   const final={x:npc.x,s:npc.s};
   return {kind,depth,stop,travel:Math.hypot(final.x-initial.x,final.s-initial.s),final,police:{x:impoundScene.x,s:impoundScene.s},priority:r57PriorityUnits().length};
  };
  window.bodyPatrol=()=>{bodyBase();Object.assign(state,{x:-2,s:100,a:0,unit:145,unitSpeed:8});Object.assign(impoundScene,{x:-.43,s:120,a:PI/2});positionCar(impoundCar,2.17,120,PI/2);
   let depth=-1,stop=0;for(let i=0;i<180;i++){mobilePatrol(state,.05);depth=Math.max(depth,carContactDepth({x:2.17,s:state.unit,a:PI,mesh:r74PoliceSize},{...impoundScene,mesh:r74PoliceSize}));if(state.unitSpeed<.01)stop++;}
   updatePatrol(state);syncModels(0);return {depth,stop,s:state.unit,priority:r57PriorityUnits().length};
  };
 }""")
 def shot(name):
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   page.evaluate("()=>{syncModels(0);frames+=((24-frames%24)%24);render();}")
   page.screenshot(path=str(D/(name+'.png')),timeout=120000)
 coverage=page.evaluate('bodyBase();bodyCover()')
 print('SWEPT ALL PAIRS',coverage,flush=True)
 assert all(x['blocked'] and x['endpointClear'] for x in coverage),coverage
 player=page.evaluate('bodyPlayer()');print('PLAYER/ROADBLOCK',player,flush=True)
 assert player['contacts']>5 and player['depth']<=1e-5 and player['blocked']<100 and player['reversed']<player['blocked']-3,player
 shot('01-player-can-reverse')
 res=[]
 for kind in ['bus','taxi','truck']:
  r=page.evaluate('(k)=>bodyCivilian(k)',kind);print('CIVILIAN/REVIEW',r,flush=True)
  assert -0.10<r['depth']<=1e-5 and r['stop']>0 and r['travel']>5 and r['priority']==0,r
  res.append(r)
  page.evaluate("""kind=>{if(kind==='bus')Object.assign(state,{x:-2,s:110,a:0});else Object.assign(state,{x:-40,s:230,a:-PI/2});state.v=0;syncModels(0)}""",kind)
  shot('02-'+kind+'-blocked')
 patrol=page.evaluate('bodyPatrol()');print('POLICE/POLICE',patrol,flush=True)
 assert -0.10<patrol['depth']<=1e-5 and patrol['stop']>0 and patrol['s']>120 and patrol['priority']==0,patrol
 page.evaluate("Object.assign(state,{x:-2,s:108,a:0,v:0});syncModels(0)");shot('03-patrol-blocked')
 assert not errors,errors
 (D/'result.json').write_text(json.dumps(dict(coverage=coverage,player=player,civilian=res,patrol=patrol,errors=errors),indent=2))
 b.close()
