"""R38 fictional game pursuit. Actual physics on a clear controlled loop-road
fixture; only traffic spawn is frozen and the initial pose set. No stage,
violation, amount or patrol-position overrides."""
import os,json,pathlib,base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','r38-pursuit-proof'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,has_touch=True,is_mobile=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);let r=loopR26.project(-680,318),q=loopR26.point(r.m);q.x+=4.1*cos(q.a);q.s+=4.1*sin(q.a);Object.assign(state,q,{v:55/3.6,clock:29,turn:true,unit:-33,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});loopR26.updateTraffic=()=>{};positionCar(player,state.x,state.s,state.a);}""")
 def snap(name,inspection=False):
  p.evaluate("""(inspect)=>{syncModels(0);render();if(inspect&&impoundScene.active){let x=(state.x+impoundScene.x)/2,s=(state.s+impoundScene.s)/2,y=gradeY(-x);driverCam.position.set(x+3,y+16,-s+22);driverCam.lookAt(V(x,y+1,-s));sky.position.copy(driverCam.position);cinema.draw(driverCam);}}""",inspection)
  p.screenshot(path=str(D/(name+'.png')))
 def advance(n,brake=False):
  return p.evaluate("""([n,brake])=>{let rows=[],bad=0,overlap=0,contacts=0,policeBad=0,maxPolice=0,phaseChanges=[];for(let i=0;i<n&&!trip.ended;i++){
  const prev=trip.flags.r35Case?.stage;
  if(brake){keys.KeyW=false;keys.KeyS=true;touchDrive.axis=0;}else{
   if(state.v<15.05)keys.KeyW=true;else if(state.v>15.5)keys.KeyW=false;
   const q=loopR26.project(state.x,state.s,true);if(q){let z=loopR26.point(q.m+max(5,state.v*.85));z.x+=4.1*cos(z.a);z.s+=4.1*sin(z.a);const want=Math.atan2(state.x-z.x,z.s-state.s);touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);}
  }
  step(.05);if(window._captureArrestSnap&&trip.flags.r35Case?.stage==='review'){syncModels(0);render();}bad+=+!roadFits(state);contacts+=+state.contact;if(impoundScene.active){policeBad+=+!roadFits(impoundScene);overlap+=+(carContactDepth(state,impoundScene)>1e-5);maxPolice=max(maxPolice,abs(impoundScene.v));}
  let stage=trip.flags.r35Case?.stage;if(stage!==prev)phaseChanges.push({t:trip.time,from:prev,to:stage,x:state.x});
  if(i%10===0||stage!==prev)rows.push({time:trip.time,x:state.x,s:state.s,v:state.v,px:impoundScene.x,ps:impoundScene.s,pv:impoundScene.v,stage:stage||null,gap:Math.hypot(state.x-impoundScene.x,state.s-impoundScene.s)});
  if(stage!==prev&&['search','tail','checkpoint','review','released','detained'].includes(stage))break;
 }keys.KeyW=keys.KeyS=false;touchDrive.axis=0;return {rows,bad,policeBad,overlap,contacts,maxPolice,phaseChanges,case:trip.flags.r35Case||null,stats:trip.flags.r38Pursuit||null,infractions:trip.infractions,ledger:trip.ledger,ended:trip.ended,x:state.x,v:state.v,amount:trip.amount,deposit:trip.depositDeducted};}""",[n,brake])
 chunks=[]; seen=set()
 for k in range(26):
  r=advance(100);chunks.append(r);st=(r['case'] or {}).get('stage')
  print('DRIVE',k,round(r['x'],2),round(r['v']*3.6,2),st,r['stats'],r['phaseChanges'],r['bad'],r['policeBad'],r['contacts'],flush=True)
  if st and (st not in seen or st=='tail' and (r['stats'] or {}).get('reacquisitions')):snap(st+'-'+str(k),st!='search');seen.add(st)
  if (r['stats'] or {}).get('reacquisitions',0)>=1 and (r['case'] or {}).get('roundAge',0)>=4 and st in ('tail','pass','block','checkpoint'):break
  if r['ended']:break
 # Player complies after the second pursuit starts; real braking and officer path.
 for k in range(15):
  if chunks[-1]['ended'] or (chunks[-1]['case'] or {}).get('done'):break
  r=advance(100,True);chunks.append(r);st=(r['case'] or {}).get('stage')
  print('STOP',k,round(r['x'],2),round(r['v']*3.6,2),st,r['stats'],r['phaseChanges'],r['bad'],r['policeBad'],r['contacts'],flush=True)
  if st and st not in seen:snap(st+'-stop',st not in ('detained','released','search'));seen.add(st)
 end=chunks[-1];snap('final')
 if end['ended']:
  tally=p.evaluate('r38ReportStats(trip)')
  assert tally['total']==5 and tally['major']==4 and tally['totalPenalty']==14200 and tally['cash']==10000 and tally['deposit']==4200 and tally['points']==96 and tally['baseScore']==4,tally
  p.locator('#impoundGrid .r38-summary').scroll_into_view_if_needed()
  p.screenshot(path=str(D/'settlement-scroll.png'))
  assert p.evaluate("!document.getElementById('impoundSnapImg').hidden")
  data=p.evaluate("reportCard().toDataURL('image/png')")
  (D/'actual-report.png').write_bytes(base64.b64decode(data.split(',')[1]))
  end['report']=tally
 out={'chunks':chunks,'errors':errors,'end':end,'seen':sorted(seen)}
 (D/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 print('END',end['stats'],[(x['code'],x.get('severity'),x.get('nominal'),x['amount'],x['deposit']) for x in end['infractions']],end['ended'],errors,flush=True)
 assert not errors and not any(r['bad'] or r['policeBad'] or r['overlap'] or r['contacts'] for r in chunks),out
 assert end['stats']['escapes']>=1 and end['stats']['reacquisitions']>=1 and end['stats']['interceptions']>=1 and end['ended'],out
 assert end['case']['review']>1.8 and max(r['maxPolice'] for r in chunks)*3.6>56
 assert {'wrong','escape','refusal','impound'}<=set(x['code'] for x in end['infractions']),out
 assert all(x.get('nominal')==x['amount']+x['deposit'] for x in end['infractions']),out
 b.close()
