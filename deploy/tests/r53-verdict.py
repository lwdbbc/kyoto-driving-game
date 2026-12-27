"""R53 verdict/ledger UI regression. Opens actual game and uses offense() and
normal ending or impound-case entrypoints on independent controlled records.
It does not purport to reproduce the physical pursuit; that is covered by
the driving and accident tests. Mobile Chromium, not iPhone Safari."""
import json, os, pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ["KYOTO_PROOF_DIR"]); D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ["KYOTO_TEST_URL"],wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r53FixtureReset=(mode='standard')=>{if(document.querySelector('#journal').open)document.querySelector('#journal').close();hideImpoundUI();modeChoice=mode;reset(false);start();setAssist(false,true);external=true;qualityMode='standard';resize();const q=loopR26.point(loopR26.project(-400,318).m);Object.assign(state,q,{v:0,clock:29,time:1,turn:true,unit:-9999,oncoming:-9999,passPending:true});syncModels(0);render()};window.r53FixtureEvent=(code,amount,detail={})=>{trip.time+=5;offense(code,({parking:'违规停车',horn:'无故鸣笛',red:'闯红灯',fast:'危险超速',hit:'交通事故 · 车辆碰撞',hitAndRun:'肇事后离开现场',escape:'未配合检查 · 追逐脱离',refusal:'拒绝停车检查'})[code]||'其他交通记录',amount,detail);};window.r53Snapshot=()=>JSON.stringify({balance:trip.amount,deposit:trip.depositDeducted,ledger:trip.ledger,infractions:trip.infractions});window.r53TestView=()=>{openReport();journalTab('overview');render();};}""")
 results=[]
 def setup(events=(),mode='standard'):
  p.evaluate("m=>r53FixtureReset(m)",mode)
  for code,amount,detail in events:p.evaluate("([code,amount,detail])=>r53FixtureEvent(code,amount,detail)",[code,amount,detail])
 def capture(name,level,impound=False,free=False):
  # End using application's normal result or actual terminal disposal code.
  if impound:p.evaluate("finalizeImpoundCase(state,namedPlace(state),'交通案件','已记录的危险行为','行程中止','依据交通事件作出裁定',true)")
  else:p.evaluate("result('旅行结束');r53TestView()")
  v=p.evaluate("r53Verdict(trip)")
  print(name,v['level'],v['sanction'],v['actions'],v['dispositions'],v['points'],flush=True)
  assert v['level']==level and v['free']==free,(name,v)
  before=p.evaluate("r53Snapshot()")
  assert p.evaluate("(()=>{r53Verdict(trip);r53VerdictPanel(trip);r38EndingSummary(trip);reportCard();return r53Snapshot()})()")==before
  ledger=p.evaluate("({paid:trip.ledger.filter(x=>x.token?.startsWith('event/')||x.token?.startsWith('upgrade/')).reduce((n,x)=>n+(x.amount||0)+(x.deposit||0),0),rows:trip.infractions.reduce((n,x)=>n+(x.amount||0)+(x.deposit||0),0)})")
  assert ledger['paid']==ledger['rows']==v['actionCash']+v['dispositionCash'],(name,ledger,v)
  selector='#impoundModal' if impound else '#journal'
  p.wait_for_selector(selector,state='visible')
  assert p.locator(selector+' .r53-verdict').count()==1
  rect=p.locator(selector+' .r53-conclusion').bounding_box()
  assert rect and rect['y']>=0 and rect['y']+rect['height']<=393, (name,rect)
  p.screenshot(path=str(D/(name+'.png')),timeout=120000)
  if impound:
   # Real CDP single-finger swipe scrolls the ending UI, not the page.
   assert p.locator('#violationBanner').is_hidden() and p.locator('#impoundBanner').is_hidden()
   btn=p.locator('#impoundRestartBtn').bounding_box()
   assert btn and 0<=btn['y'] and btn['y']+btn['height']<=393,(name,btn)
   sess=p.context.new_cdp_session(p)
   def swipe():
    sess.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':415,'y':276,'id':1}]})
    for y in range(261,98,-17):
     sess.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':415,'y':y,'id':1}]})
     p.wait_for_timeout(20)
    sess.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    p.wait_for_timeout(350)
   for _ in range(5):swipe()
   scroll=p.locator(selector).evaluate("(el)=>({top:el.scrollTop,height:el.scrollHeight,client:el.clientHeight})")
   print('TOUCH',name,scroll,flush=True);assert scroll['top']>0,(name,scroll)
   # The final settlement is reachable by subsequent natural swipes.
   p.screenshot(path=str(D/(name+'-settlement.png')),timeout=120000)
   assert p.evaluate('scrollX===0&&scrollY===0') and p.locator('#impoundReportBtn').is_visible()
  if not impound and name=='3-cooperated':
   p.locator('#logContent').evaluate('(el)=>el.scrollTop=el.querySelector(".r53-facts").offsetTop-20')
   p.screenshot(path=str(D/(name+'-evidence.png')),timeout=120000)
  results.append({'name':name,'verdict':v,'ledger':ledger,'conclusionRect':rect})
 setup();capture('0-clean',0)
 setup([('parking',500,{}),('horn',1000,{})]);capture('1-minor',1)
 setup([('red',3000,{'speed':12})]);capture('2-normal',2)
 setup([('fast',2000,{'severity':'major','speed':62})]);capture('3-danger',3)
 setup([('hit',3000,{'cause':'vehicle','speed':37}),('hitAndRun',2500,{})]);capture('4-severe',4,True)
 setup([('hit',3000,{'cause':'vehicle','speed':37}),('hitAndRun',2500,{}),('escape',2500,{}),('refusal',1500,{})]);capture('5-extreme',5,True)
 setup([('hit',3000,{'cause':'vehicle','speed':37})]);p.evaluate("Object.assign(r35Enforcement.pursuitStats(),{accidents:1,accidentCooperated:1,clears:1});delete trip.flags.r38Pursuit.pending");capture('3-cooperated',3)
 setup([('hitAndRun',2500,{})],mode='free');capture('4-free',4,False,True)
 # Impound is a result, not an additional behavioral count or sentence basis.
 assert all(v['verdict']['actions']==sum(g['count'] for g in v['verdict']['cases']) for v in results)
 assert not errors,errors
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('PASS',len(results),'game verdict panels; ledger unchanged, no JS errors',flush=True);b.close()
