"""R36: verify user-facing Chinese copy in the running game, including old saves.
This is a browser test with deterministic UI state, not a real iPhone test.
"""
import json,os,pathlib,re
from playwright.sync_api import sync_playwright
O=pathlib.Path(os.getenv('KYOTO_PROOF_DIR','r36-copy-audit'));O.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True)
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8608/#capture'),wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed',timeout=120000)
 results={}; forbidden=re.compile('模拟|罚款|扣车|拘留')
 def audit(name,visibleOnly=False):
  # Include inactive menu/dialog DOM and accessibility labels; exclude source
  # scripts/styles and never inspect user-provided photos or captions.
  text=p.evaluate('''visible=>{let v=[];for(const e of document.querySelectorAll('body *')){if(e.closest('script,style,template'))continue;if(visible&&(!e.getClientRects().length||getComputedStyle(e).visibility==='hidden'))continue;for(const n of e.childNodes)if(n.nodeType===3)v.push(n.textContent);for(const a of ['aria-label','title','alt'])if(e.hasAttribute(a))v.push(e.getAttribute(a));}return v.join('\\n');}''',visibleOnly)
  bad=sorted(set(forbidden.findall(text)));results[name]={'forbidden':bad,'length':len(text)};assert not bad,(name,bad,[x for x in text.splitlines() if forbidden.search(x)][:10]);print(name,len(text),flush=True)
 audit('initial DOM');p.evaluate('reset(false);start();setAssist(false,true);render()');audit('driving');
 p.evaluate('toggleMenu(true)');audit('menu');p.evaluate('toggleMenu(false)');
 p.evaluate("()=>{let r=loopR26.project(-606,318);let q=loopR26.point(r.m);Object.assign(state,q,{v:24/3.6,go:true,gear:1});for(let i=0;i<38;i++){trip.time+=.05;state.time+=.05;ruleStep(state,.05,{...state});}render();}")
 audit('overspeed threshold');p.screenshot(path=str(O/'warning.png'))
 p.evaluate("()=>{showImpoundEnding('二年坂','禁停','未驶离禁停区',6000,'','',false);}");audit('parking outcome');p.evaluate('hideImpoundUI()')
 p.evaluate("()=>{showImpoundEnding('二年坂','未停车','未配合检查',6000,'','',true);}");audit('pursuit outcome');p.evaluate('hideImpoundUI()')
 # Legacy data preserved semantically even when old UI phrases are rewritten.
 migrated=p.evaluate("""()=>{const d=saveSnapshot();d.trip.ended='游戏模拟 · 严重交通违规处置';d.trip.infractions=[{code:'impound',what:'严重交通违规 · 模拟扣车拘留',at:7,where:'鸭川',amount:1200,deposit:0}];d.trip.ledger=[{what:'逃逸截停扣车处置费',where:'鸭川',amount:6000,deposit:0,due:6000,at:8,left:2800,token:'event/impound'}];d.trip.photos={river:['old.jpg']};d.trip.visited=['river'];d.trip.amount=2800;loadTrip(d);return {ended:trip.ended,infractions:trip.infractions,ledger:trip.ledger,photos:trip.photos,visited:trip.visited,amount:trip.amount};}""")
 assert migrated['amount']==2800 and migrated['photos']=={'river':['old.jpg']} and migrated['visited']==['river'] and migrated['infractions'][0]['code']=='impound' and migrated['infractions'][0]['amount']==1200 and migrated['ledger'][0]['token']=='event/impound' and migrated['ledger'][0]['amount']==6000,migrated
 assert not forbidden.search(json.dumps(migrated,ensure_ascii=False)), migrated
 p.evaluate("journalTab('traffic')");audit('legacy traffic');p.evaluate("journalTab('money')");audit('legacy wallet');
 results['migration']=migrated;results['pageErrors']=errs;assert not errs,errs
 (O/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print(json.dumps(results,ensure_ascii=False),flush=True);b.close()
