"""R54 independent driver/challenge/fee accounting, actual game report entry.
Controlled historical rows reproduce user screenshot; challenge API verifies
no charges or offense rows. Parent drives full physical pursuit separately."""
import json, os, pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ["KYOTO_PROOF_DIR"]);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ["KYOTO_TEST_URL"]+"#capture",wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{window.r54Reset=()=>{if(document.querySelector('#journal').open)document.querySelector('#journal').close();hideImpoundUI();modeChoice='standard';reset(false);start();setAssist(false,true);external=true;qualityMode='standard';resize();const q=loopR26.point(loopR26.project(-400,318).m);Object.assign(state,q,{v:0,clock:29,time:1,turn:true,unit:-9999,oncoming:-9999,passPending:true});syncModels(0);render()};window.r54Snap=()=>JSON.stringify({balance:trip.amount,deposit:trip.depositDeducted,ledger:trip.ledger,infractions:trip.infractions});}""")
 results={}
 p.evaluate("""()=>{r54Reset();const spec=[['escape','摆脱追逐',2500,22,'major'],['fast','超速',2000,14,'major'],['refusal','拒绝停车检查',1500,16,'major'],['impound','严重违规停驶',8000,35,'major'],['hit','碰撞维修',3000,12,'minor']];let balance=10000;trip.infractions=spec.map(([code,what,nominal,points,severity],i)=>{const amount=Math.min(balance,nominal),deposit=nominal-amount;balance-=amount;return {code,what,nominal,points,severity,amount,deposit,at:i+1,where:'截图历史行程'}});trip.ledger=trip.infractions.map((x,i)=>({what:x.what,amount:x.amount,deposit:x.deposit,due:x.nominal,at:i+1,where:x.where,token:'event/'+i,left:0}));trip.amount=0;trip.depositDeducted=7000;Object.assign(r35Enforcement.pursuitStats(),{escapes:1,refusals:1,activeSeconds:25,level:5,duels:1,peakPressure:100,interceptions:1,reacquisitions:1});trip.ended='行程中止';showImpoundEnding('截图历史行程','车辆费用','挑战结束',8000,'行程中止','游戏记录',true);render()}""")
 before=p.evaluate("r54Snap()")
 v=p.evaluate("r38ReportStats(trip)");ver=p.evaluate("r53Verdict(trip)");results['historical']={'report':v,'plot':ver}
 assert v['total']==1 and v['major']==1 and v['points']==14 and v['totalPenalty']==17000 and v['categories']['challenge']==2,v
 assert ver['actions']==0 and ver['days']==0 and not ver['cases'],ver
 assert p.evaluate("(()=>{r53Verdict(trip);r53VerdictPanel(trip);r38EndingSummary(trip);reportCard();return r54Snap()})()")==before
 modal=p.locator('#impoundModal');p.wait_for_selector('#impoundModal',state='visible')
 p.screenshot(path=str(D/'historical-overview.png'),timeout=120000)
 modal.evaluate("(el)=>el.scrollTop=el.querySelector('.r54-summary').offsetTop-8")
 p.screenshot(path=str(D/'historical-separated-score.png'),timeout=120000)
 modal.evaluate("(el)=>el.scrollTop=[...el.querySelectorAll('.r54-summary .r54-group-title')].at(-1).offsetTop-110")
 p.screenshot(path=str(D/'historical-fees.png'),timeout=120000)
 p.evaluate("r54Reset()");before=p.evaluate("r54Snap()")
 p.evaluate("offense('escape','对抗挑战',2500);offense('refusal','停车检查挑战',1500);offense('unresolved','检查挑战',2000)")
 assert p.evaluate("r54Snap()") == before
 v=p.evaluate("r38ReportStats(trip)");ver=p.evaluate("r53Verdict(trip)");results['challenge_only']={'report':v,'plot':ver}
 assert v['total']==0 and v['points']==0 and v['totalPenalty']==0 and v['categories']['challenge']==3 and len(v['events'])==3 and ver['actions']==0 and ver['days']==0
 p.evaluate("trip.ended='挑战结束';openReport();journalTab('overview');render()");p.screenshot(path=str(D/'challenge-only.png'),timeout=120000)
 p.evaluate("""()=>{r54Reset();offense('hit','交通事故 · 车辆碰撞',3000,{actualImpact:true,impactX:state.x+.5,impactS:state.s+.5,cause:'vehicle',speed:37});Object.assign(trip.flags.r52Crash,{phase:'fled',travel:17,moving:2.5});offense('hitAndRun','肇事后离开现场',2500);finalizeImpoundCase(state,namedPlace(state),'事故剧情','实际事故后持续驶离','行程中止','实体检查结案',true);render()}""")
 ver=p.evaluate("r53Verdict(trip)");v=p.evaluate("r38ReportStats(trip)");results['actual_plot_fixture']={'report':v,'plot':ver}
 assert ver['actions']==2 and ver['level']==4 and ver['days']==5 and v['points']==0 and v['totalPenalty']==11500,(ver,v)
 p.screenshot(path=str(D/'actual-plot-fixture.png'),timeout=120000)
 assert not errors,errors
 (D/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('PASS: historical accounting unchanged; challenge alone no offense, fees or points; evidenced accident remains game plot.',flush=True);b.close()
