"""R38 actual game entry: center transient visual checks, touch/menu,
legacy/free settlement calculations, journey history and exported PNG.
The multiple-event report screenshot uses an explicit test fixture and
does not imply iPhone or physical pursuit gameplay verification."""
import base64,json,os,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r38-hud-proof'));D.mkdir(parents=True,exist_ok=True)
URL=os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8538/#capture')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 errors=[];res={}
 def page(w,h):
  p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(URL,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
  if w<h:
   r=p.locator('#forceLandscape').bounding_box();p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);p.wait_for_function("document.documentElement.classList.contains('force-landscape')")
  return p
 def setup(p):
  p.evaluate("()=>{reset(false);start();setAssist(false,true);Object.assign(state,{x:-2,s:62,a:0,v:0,clock:29,turn:true});positionCar(player,state.x,state.s,state.a);syncModels(0);render();}")
 def visible(p,id):
  return p.evaluate("""id=>{let e=document.getElementById(id),s=getComputedStyle(e),r=e.getBoundingClientRect();return {pulse:e.dataset.r36Pulse||'',visible:!e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.01,opacity:s.opacity,rect:[r.x,r.y,r.width,r.height],pointer:s.pointerEvents,text:e.textContent}}""",id)
 def centered(a,w,h):
  x,y,W,H=a['rect'];assert a['visible'] and a['pointer']=='none' and abs(x+W/2-w/2)<12 and abs(y+H/2-h/2)<12,(a,w,h)
 p=page(852,393);setup(p);p.screenshot(path=str(D/'normal-driving.png'))
 # Actual rule path: brief speed warning and generic non-traffic notices.
 p.evaluate("()=>{state.v=45/3.6;updateHUD();const prev={x:state.x,s:state.s,v:state.v};ruleStep(state,.05,prev);r36Hud.tick(state)}")
 a=visible(p,'notice');centered(a,852,393);p.screenshot(path=str(D/'speed-warning.png'));p.wait_for_timeout(3100);c=visible(p,'notice');assert not c['visible'];res['speedWarning']=[a,c]
 p.evaluate("()=>{flash('已到达景点 · 停车观光',2.5);r36Hud.tick(state)}")
 a=visible(p,'notice');assert a['visible'] and a['rect'][0]>620,a;res['ordinaryNotice']=a
 # Actual charge/alert path for a traffic violation. Test no pointer capture
 # while visible, including a touch that begins at the steering pad.
 p.evaluate("()=>{state.v=0;offense('red','闯红灯',PRICES.penalties.red);r36Hud.tick(state)}")
 a=visible(p,'violationBanner');centered(a,852,393);p.screenshot(path=str(D/'red-warning.png'),animations='disabled')
 cdp=p.context.new_cdp_session(p);r=p.locator('#rimPad').bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']/2
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]})
 cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':cx+75,'y':cy}]})
 assert p.evaluate('touchDrive.wheel && !document.getElementById("panel").open')
 cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 assert p.evaluate('!touchDrive.wheel')
 p.wait_for_timeout(3100);c=visible(p,'violationBanner');assert not c['visible'];res['fine']=[a,c]
 # Test police presentation hooks (actual HUD and live DOM, not simulated
 # interception). The identical stage may be called every animation frame.
 p.evaluate("""()=>{const e=document.getElementById('impoundBanner');e.hidden=false;e.dataset.stage='police';document.getElementById('impoundBanTitle').textContent='🚨 警车正在追逐';document.getElementById('impoundBanSub').textContent='请减速，靠左停车';trip.flags.r38Pursuit={level:2};r36Hud.police('r38-tail:2',true);r36Hud.tick(state)}""")
 a=visible(p,'impoundBanner');centered(a,852,393);p.screenshot(path=str(D/'police-warning.png'))
 p.wait_for_timeout(3050);p.evaluate("()=>{r36Hud.police('r38-tail:2',true);r36Hud.tick(state)}")
 c=visible(p,'impoundBanner');assert c['visible'] and c['pulse']=='icon' and c['rect'][0]>620 and c['rect'][3]<=32,c
 p.screenshot(path=str(D/'police-edge.png'));res['police']=[a,c]
 # Explicit settlement fixture: mixed legacy/new rows, cash + guarantee
 # deposit, four serious events, two separate pursuit episodes.
 stats=p.evaluate("""()=>{const t=newTrip('standard');t.infractions=[
 {code:'red',what:'闯红灯',where:'B 十字路口',at:28,amount:3000,deposit:0},
 {code:'wrong',what:'逆向行驶',where:'二年坂',at:35,amount:1200,deposit:0,severity:'major',points:15,nominal:1200},
 {code:'fast',what:'超速',where:'鸭川大道',at:45,amount:1000,deposit:0,severity:'minor',points:8,nominal:1000},
 {code:'refusal',what:'未配合停车检查',where:'B 十字路口',at:58,amount:2500,deposit:500,severity:'major',points:16,nominal:3000},
 {code:'escape',what:'摆脱后重新追踪',where:'东山',at:81,amount:0,deposit:1000,severity:'major',points:22,nominal:1000}
 ];t.flags.r38Pursuit={interceptions:2,escapes:1,reacquisitions:1,refusals:1,level:3,clears:1};
 let left=10000;t.ledger=t.infractions.map(r=>({what:r.what,where:r.where,amount:r.amount,deposit:r.deposit,at:r.at,left:left-=r.amount}));t.amount=2300;t.depositDeducted=1500;t.km=1.74;t.time=100;t.ended='本次旅行已结束';trip=t;
 const a=r38ReportStats(t),free=newTrip('free');free.infractions=[{code:'red',amount:0,deposit:0,severity:'major',nominal:3000,points:20}];
 const clean=newTrip('standard');clean.r27Laps=1;clean.ended='本次旅行已结束';
 const fresh=newTrip('standard'),pending=newTrip('standard');pending.infractions=[{code:'unresolved',severity:'major',points:20,amount:2000,deposit:500,nominal:2500}];
 return {a,pending:r38ReportStats(pending),free:r38ReportStats(free),clean:r38ReportStats(clean),fresh:r38ReportStats(fresh),civil:grades(t).civil};
 }""")
 a=stats['a'];assert (a['total'],a['major'],a['cash'],a['deposit'],a['totalPenalty'],a['points'])==(5,4,7700,1500,9200,81),stats
 assert stats['free']['totalPenalty']==0 and stats['free']['nominal']==3000 and stats['free']['major']==1
 assert stats['clean']['cleanBonus']==10 and stats['clean']['drivingScore']==110 and stats['fresh']['cleanBonus']==0
 assert stats['civil']==19
 assert stats['pending']['counts']['unresolved']==1 and stats['pending']['major']==1 and stats['pending']['totalPenalty']==2500
 res['settlement']=stats
 p.evaluate('openReport()');p.wait_for_timeout(100);assert p.locator('#savePNG').is_visible();p.screenshot(path=str(D/'ending-overview.png'))
 p.evaluate("journalTab('traffic')");p.wait_for_timeout(100);p.screenshot(path=str(D/'traffic-rows.png'))
 assert p.locator('#logContent tbody tr').count()==5
 assert '¥9,200' in p.locator('.r38-summary').inner_text() and '81 分' in p.locator('.r38-summary').inner_text()
 assert '严重违规' in p.locator('.r38-summary').inner_text()
 p.locator('#logContent').evaluate('(e)=>e.scrollTop=e.scrollHeight')
 p.screenshot(path=str(D/'traffic-history.png'))
 data=p.evaluate("reportCard().toDataURL('image/png')");(D/'report-card.png').write_bytes(base64.b64decode(data.split(',')[1]))
 # Existing ending grid receives the contract HTML. This verifies the
 # insertion API and styling; root owns the actual ending flow.
 p.evaluate("""()=>{document.getElementById('journal').close();const m=document.getElementById('impoundModal');m.hidden=false;m.dataset.r35='yes';document.getElementById('impoundGrid').innerHTML=r38EndingSummary(trip,'最终交通结算');}""")
 p.screenshot(path=str(D/'impound-summary.png'));p.close()
 for w,h in [(667,375),(393,852)]:
  q=page(w,h);setup(q)
  q.evaluate("()=>{offense('wrong','逆向行驶',PRICES.penalties.wrong);r36Hud.tick(state)}")
  a=visible(q,'violationBanner');centered(a,w,h);q.screenshot(path=str(D/f'warning-{w}x{h}.png'));res[f'warning-{w}x{h}']=a
  # tap the deliberate menu button while the transient remains live
  r=q.locator('#menu').bounding_box();q.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);assert q.evaluate("document.getElementById('panel').open")
  r=q.locator('#closeSettings').bounding_box();q.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2);assert not q.evaluate("document.getElementById('panel').open")
  q.close()
 res['errors']=errors;print('RESULT',json.dumps(res,ensure_ascii=False),flush=True);(D/'results.json').write_text(json.dumps(res,ensure_ascii=False,indent=2));assert not errors;b.close()
