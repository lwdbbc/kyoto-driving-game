"""R49 actual game entry; controlled in-game road, continuous real
accelerator control and screenshots of actual moving scene meshes. Browser
proof only (not iPhone). No case or patrol pose overrides."""
import os,pathlib,json,math,base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ.get('KYOTO_PROOF_DIR','r45-pursuit'));D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate('window.r47LiveTraffic='+('true' if os.getenv('R47_LIVE') else 'false'));p.evaluate('window.r43NoRender='+('true' if os.getenv('R43_FAST') else 'false'))
 def setup(mode='standard',wrong=True):
  p.evaluate("""([mode,wrong])=>{modeChoice=mode;reset(false);start();setAssist(false,true);let r=loopR26.project(-680,318),q=loopR26.point(r.m);if(wrong){q.x+=4.1*cos(q.a);q.s+=4.1*sin(q.a);}Object.assign(state,q,{v:53/3.6,clock:29,turn:true,unit:-33,oncoming:-9999,passPending:true});Object.assign(ai,{gone:true,x:9999,s:9999,d:9999,v:0});if(!window.r47LiveTraffic)loopR26.updateTraffic=()=>{};positionCar(player,state.x,state.s,state.a);syncModels(0);}""",[mode,wrong])
 def advance(n=20,brake=False,correct=False):
  return p.evaluate("""([n,brake,correct])=>{let rows=[],contacts=0,bad=0,policeBad=0,supportBad=0,overlap=0,jumps=0,previous=null,peak=0;
  for(let i=0;i<n&&!trip.ended;i++){
   const g=loopR26.project(state.x,state.s,true);if(g){let z=loopR26.point(g.m+max(5,state.v*.9));if(!correct){z.x+=4.1*cos(z.a);z.s+=4.1*sin(z.a);}let want=Math.atan2(state.x-z.x,z.s-state.s);touchDrive.axis=sat(angleDiff(want,state.a)*4.5,-.98,.98);}
   if(brake){keys.KeyS=true;keys.KeyW=false;} else {const cap=correct?14.5:99;keys.KeyS=state.v>cap+.6;keys.KeyW=state.v<cap;touchDrive.gas=state.v<cap;}
   step(.05);let c=trip.flags.r35Case,a=impoundScene.active?{x:impoundScene.x,s:impoundScene.s,a:impoundScene.a,v:impoundScene.v}:null,q=window.r40SupportPolicePose?.(),r={time:trip.time,x:state.x,s:state.s,v:state.v,a:state.a,stage:c?.stage||null,level:trip.flags.r38Pursuit?.level||0,main:a,support:q?{x:q.x,s:q.s,a:q.a,v:q.v}:null,dist:a?Math.hypot(a.x-state.x,a.s-state.s):null,supportDist:q?Math.hypot(q.x-state.x,q.s-state.s):null,locked:!!trip.flags.trapped,officer:impoundOfficer.root.visible,order:!!c?.stopOrder,gas:state.gas,brake:state.brake,askedGas:!!touchDrive.gas,pressure:c?.contest?.pressure??0,round:c?.round??0,duel:c?.sideDuel??0,trafficCount:loopR26.trafficCars().length,rallyReady:!document.getElementById('r47ContestAction').disabled&&!document.getElementById('r47ContestAction').hidden,noseAngle:a?Math.abs(angleDiff(a.a,state.a)):null,mainF:a?(a.s-state.s)*cos(state.a)-(a.x-state.x)*sin(state.a):null,mainL:a?(a.x-state.x)*cos(state.a)+(a.s-state.s)*sin(state.a):null};rows.push(r);
   contacts+=+state.contact;bad+=+!roadFits(state);if(a){policeBad+=+!roadFits(a);overlap+=+(carContactDepth(state,a)>1e-6);peak=max(peak,a.v);if(previous?.main)jumps+=+(Math.hypot(a.x-previous.main.x,a.s-previous.main.s)>2.0);}if(q){supportBad+=+!roadFits(q);overlap+=+(carContactDepth(state,q)>1e-6);if(a)overlap+=+(carContactDepth(q,a)>1e-6);if(previous?.support)jumps+=+(Math.hypot(q.x-previous.support.x,q.s-previous.support.s)>2.0);} previous=r;
   if(c?.stage==='review'&&window._captureArrestSnap&&!window.r43NoRender){syncModels(0);render();}
  }keys.KeyW=keys.KeyS=false;touchDrive.gas=false;touchDrive.axis=0;return {rows,contacts,bad,policeBad,supportBad,overlap,jumps,peak,case:trip.flags.r35Case||null,stats:trip.flags.r38Pursuit||null,infractions:trip.infractions,ending:trip.ended};}""",[n,brake,correct])
 def shot(name,view='player'):
  if os.getenv('R43_FAST'):return
  if name not in ('duel-player','checkpoint-player','nose-lock-player','nose-lock-inspect','officer-inspect','ending','renewed-player'):return
  p.evaluate("""view=>{external=view!=='inside';syncModels(0);frames+=((24-frames%24)%24);render();if(view==='nose'){const a=impoundScene,x=(state.x+a.x)/2,s=(state.s+a.s)/2,y=gradeY(-x);driverCam.position.set(x+8*cos(state.a),y+4,-s-8*sin(state.a));driverCam.lookAt(V(x,y+.6,-s));sky.position.copy(driverCam.position);cinema.draw(driverCam);}else if(view==='inspect'){const a=impoundScene.active?impoundScene:state,q=window.r40SupportPolicePose?.(),x=(state.x+a.x+(q?q.x:state.x))/3,s=(state.s+a.s+(q?q.s:state.s))/3;driverCam.position.set(x+12,gradeY(-x)+27,-s+26);driverCam.lookAt(V(x,gradeY(-x)+1,-s));sky.position.copy(driverCam.position);cinema.draw(driverCam);}}""",view)
  if os.getenv('R45_RAW'):
   raw=p.evaluate("()=>{sky.position.copy(driverCam.position);cinema.draw(driverCam);return renderer.domElement.toDataURL('image/png').split(',')[1]}")
   (D/(name+'.png')).write_bytes(base64.b64decode(raw))
  else:p.screenshot(path=str(D/(name+'.png')),timeout=90000)
 setup();chunks=[];seen=set();near=False;reinforced=False;repeat=os.getenv("R47_RALLY")=="1";bypass=False;afterRepeat=False;clicked=False;opportunity=None
 for i in range(220):
  r=advance(10,correct=bypass);chunks.append(r);last=r['rows'][-1] if r['rows'] else chunks[-2]['rows'][-1];stage=last['stage'];support=last['supportDist']
  print('P',i,round(last['time'],1),round(last['x'],1),round(last['v']*3.6,1),stage,round(last['dist'],1) if last['dist'] is not None else None,round(support,1) if support is not None else None,'issues',r['bad'],r['policeBad'],r['supportBad'],r['overlap'],r['contacts'],flush=True)
  if stage and stage not in seen:
   if stage in ('checkpoint','front-lock','review'):shot(stage+'-player')
   seen.add(stage)
  if last['dist'] is not None and last['dist']<12 and stage=='tail' and not near:
   near=True;shot('tail-close','inspect')
  if stage=='pass' and last['mainF'] is not None and abs(last['mainF'])<6 and abs(last['mainL'])>2 and 'adjacent' not in seen:
   shot('adjacent','inspect');shot('adjacent-player','player');seen.add('adjacent')
  if last['stage']=='pass' and last['duel']>=2 and 'duel-player' not in seen:shot('duel-player','player');seen.add('duel-player')
  if stage=='front-lock' and last['dist'] and last['dist']<5.05 and 'nose-lock' not in seen:
   shot('nose-lock-player','player');shot('nose-lock-inspect','nose');seen.add('nose-lock')
  if last['order'] and 'brake-order' not in seen:
   shot('brake-order','player');seen.add('brake-order')
  if support is not None and support<25 and not reinforced:reinforced=True
  if stage=='checkpoint' and last['v']<8 and 'close-checkpoint' not in seen:shot('close-checkpoint');seen.add('close-checkpoint')
  if last.get('officer') and 'officer' not in seen:shot('officer-inspect','inspect');seen.add('officer')
  if r['ending']:break
  if repeat and not clicked and last['rallyReady']:
   p.evaluate('r36Hud.tick(state);render()')
   btn=p.locator('#r47ContestAction')
   if btn.is_visible():
    opportunity={'time':last['time'],'pressure':last['pressure'],'x':last['x'],'s':last['s'],'speed':last['v']*3.6}
    shot('contest-opportunity','player')
    btn.tap();clicked=True
    print('RALLY TAP',opportunity,p.evaluate("({stage:trip.flags.r35Case.stage,rallies:trip.flags.r38Pursuit.rallies,pressure:trip.flags.r35Case.contest.pressure})"),flush=True)
    assert p.evaluate("trip.flags.r35Case.stage==='search'&&trip.flags.r38Pursuit.rallies===1")
    shot('rally-search','player')
  # Follow the marked game lane after the fictional timing event, reduce
  # repeated wrong-lane offences; no position or patrol pose override.
  if repeat and clicked:bypass=True
  if os.getenv('R47_LIVE') and stage:bypass=True
  if repeat and r['stats'] and r['stats']['reacquisitions']>=1:
   if not afterRepeat:shot('renewed-chase','inspect');shot('renewed-player');afterRepeat=True;seen.add('renewed')
   if stage=='checkpoint' and last['v']<1:break
  if not repeat and stage=='review': break
  if last['x']>-150:break
 if not chunks[-1]['ending']:
  for i in range(64):
   r=advance(10,False,correct=bypass);chunks.append(r);last=r['rows'][-1] if r['rows'] else last;stage=last['stage']
   print('STOP',i,round(last['v']*3.6,1),stage,last['dist'],last['supportDist'],flush=True)
   if stage and stage not in seen:shot(stage+'-player');shot(stage+'-inspect','inspect');seen.add(stage)
   if last.get('officer') and 'officer' not in seen:shot('officer-inspect','inspect');seen.add('officer')
   if r['ending'] or r['case'] and r['case']['done']:break
 shot('ending')
 rows=[r for c in chunks for r in c['rows']]
 stop=min((r['time'] for r in rows if r['stage']=='review' and abs(r['v'])<.12),default=None)
 summary={'zeroSpeedReviewAt':stop,'continuedGasWhileBraking':any(r['askedGas'] and r['order'] and r['brake']>.85 and r['gas']<.01 for r in rows), 'stages':sorted(seen),'near':near,'reinforced':reinforced,'end':chunks[-1],'errors':errs,'metrics':{key:sum(c[key] for c in chunks) for key in ('contacts','bad','policeBad','supportBad','overlap','jumps')}}
 (D/'results.json').write_text(json.dumps({'summary':summary,'chunks':chunks},ensure_ascii=False,indent=2))
 print('RESULT',summary['stages'],summary['near'],summary['reinforced'],summary['metrics'],summary['end']['stats'],summary['end']['ending'],errs,flush=True)
 assert not errs and all(not summary['metrics'][k] for k in ('bad','policeBad','supportBad','overlap','jumps')),summary
 if not os.getenv('R47_LIVE'):assert not summary['metrics']['contacts'],summary
 if os.getenv('R47_LIVE'):assert any(r['trafficCount']>0 for r in rows),'no live route vehicles'
 if os.getenv('R47_LIVE'):
  assert 'review' in seen and summary['end']['stats']['interceptions']>=1 and summary['zeroSpeedReviewAt'] is not None,summary
 else:
  assert 'review' in seen and summary['end']['stats']['interceptions']>=1 and summary['zeroSpeedReviewAt'] is not None and near and (reinforced or repeat and any(r['support'] for r in rows)),summary
 if not repeat and not os.getenv('R47_LIVE'):assert summary['continuedGasWhileBraking'],summary
 if repeat:assert clicked and summary['end']['stats']['rallies']==1 and summary['end']['stats']['reacquisitions']>=1 and summary['end']['stats']['escapes']>=1 and afterRepeat,summary
 assert any(r['stage']=='pass' and r['duel']>=2 and r['gas']>.8 and not r['order'] for r in rows) or repeat and clicked or os.getenv('R47_LIVE'), 'no meaningful manual parallel engagement'
 if not os.getenv('R47_LIVE'):assert summary['end']['stats']['peakPressure']>=80,'pressure did not respond'
 if not repeat and not os.getenv('R47_LIVE'):
  assert summary['end']['stats']['frontLocks']==1 and 0<=summary['end']['stats']['closestFrontGap']<.15 and 'nose-lock' in seen and any(r['stage']=='front-lock' and r['dist']<5.05 and r['noseAngle']>3.05 for r in rows),summary
 print('CONTEST',{'opportunity':opportunity,'maxDuel':max(r['duel'] for r in rows),'maxPressure':max(r['pressure'] for r in rows),'rounds':max(r['round'] for r in rows),'stop':stop},flush=True)
 # Free sightseeing warns/records but cannot trigger physical pursuit.
 p.evaluate('window.r47LiveTraffic=false');setup('free')
 free=advance(180);print('FREE',free['case'],free['stats'],[r['code'] for r in free['infractions']],flush=True);assert free['case'] is None and all(r['main'] is None and r['support'] is None for r in free['rows']) and p.evaluate("document.getElementById('r47Contest').hidden")
 # Legal controlled movement below limit and correct lane.
 setup('standard',False);p.evaluate("state.v=8;keys={}")
 legal=p.evaluate("""()=>{for(let i=0;i<120;i++){keys.KeyW=state.v<8;step(.05);}keys.KeyW=false;return {case:trip.flags.r35Case||null,rows:trip.infractions};}""");print('LEGAL',legal,flush=True);assert legal=={'case':None,'rows':[]} and p.evaluate("document.getElementById('r47Contest').hidden"),legal
 b.close()
