"""R74: settlement badge/grade contract at the production mobile entry.
Recorded rows are seeded for rendering coverage, not claimed road incidents.
The actual end/journal/PNG renderers are exercised and no ledger row mutates.
"""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process','--no-zygote'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 p.evaluate("""()=>{
  modeChoice='standard';reset(false);start();
  window.r74Fixtures=(()=>{
   const row=(code,points,at=1,extras={})=>({code,what:code,where:at%2?'东岸街口':'二年坂 · 陶艺坡道',at,amount:200,deposit:300,points,severity:'minor',...extras});
   const horn=row('horn',5),speed=row('fast',8,2),traffic=row('red',20,3,{severity:'major'});
   const pedestrian=row('pedestrianHit',25,4,{actualImpact:true,r65Traffic:true,severity:'major'});
   const hitrun=row('hitAndRun',24,5,{plotEvidence:true,r65Traffic:true,severity:'major'});
   const scrape=row('hit',0,1,{cause:'fixture'}),phantom=row('escape',0,6,{amount:0,deposit:0});
   return [[],[horn],[horn,speed],[traffic],[pedestrian],[pedestrian,hitrun,traffic],[scrape,phantom]];
  })();
  window.r74Show=(i)=>{
   trip.infractions=JSON.parse(JSON.stringify(window.r74Fixtures[i]));
   trip.ended='本次行程结束';trip.time=40;trip.depositDeducted=trip.infractions.reduce((a,x)=>a+x.deposit,0);
   showImpoundEnding('东岸街口','本局结束','',0,'行程结束','',i>2);
   return r74VerdictData(trip);
  };
 }""")
 expected=['模范司机','惜刹车学徒','路口迷糊王','京都马路小霸王','京都交警加班王','京都交通终审大王']
 outputs=[];badges=[]
 for i in range(7):
  rank=0 if i==6 else i
  data=p.evaluate('(i)=>r74Show(i)',i)
  assert data['rank']==rank and data['name']==expected[rank],data
  card=p.locator('#impoundModal .r74-combined-verdict')
  assert card.count()==1 and card.is_visible(),i
  assert expected[rank] in card.inner_text() and '宣判' in card.inner_text()
  assert card.locator('svg[role=img]').count()==1
  badges.append(card.locator('svg').inner_html())
  bounds=p.evaluate("""()=>{
   const m=el('impoundModal'),c=m.querySelector('.r74-combined-verdict'),b=c.getBoundingClientRect(),a=m.getBoundingClientRect();
   const before=JSON.stringify(trip.infractions);r74VerdictData(trip);r53VerdictPanel(trip);
   return {fit:b.left>=a.left-1&&b.right<=a.right+1&&c.scrollWidth<=c.clientWidth+1&&m.scrollWidth<=m.clientWidth+1,
     unchanged:before===JSON.stringify(trip.infractions),width:c.clientWidth};
  }""")
  assert bounds['fit'] and bounds['unchanged'],bounds
  records=p.locator('#impoundModal .r73-event').all_inner_texts()
  assert len(records)==(1 if i==6 else len(p.evaluate('(i)=>r74Fixtures[i]',i))),records
  if i<6 and os.getenv('KYOTO_SKIP_SHOTS')!='1':
   card.scroll_into_view_if_needed();p.screenshot(path=str(D/f'grade-{i}.png'))
  outputs.append(dict(rank=data['rank'],name=data['name'],count=data['count'],types=data['types'],major=data['major'],points=data['points'],bounds=bounds,records=records))
 assert len(set(badges[:6]))==6,'badges must have distinct SVG paths'
 # Restore clean and severe endings in the ordinary travel report route,
 # validate exported canvas and preserve the original detailed receipts.
 for i in (0,5):
  p.evaluate('(i)=>{r74Show(i);el("impoundModal").hidden=true;openReport()}',i)
  card=p.locator('#journal .r74-combined-verdict')
  assert card.is_visible() and expected[i] in card.inner_text()
  png=p.evaluate("()=>{const c=reportCard();return {w:c.width,h:c.height,valid:c.toDataURL('image/png').startsWith('data:image/png;base64,')}}")
  assert png['valid'] and png['h']>=1900,png
  if os.getenv('KYOTO_SKIP_SHOTS')!='1':
   card.scroll_into_view_if_needed();p.screenshot(path=str(D/f'journal-{i}.png'))
  p.evaluate('el("journal").close()')
 # A clean player can use the actual End Trip button, not a police-only path.
 p.evaluate("""()=>{reset(false);start();trip.infractions=[];openReport()}""")
 p.locator('#endTrip').click()
 p.locator('#r104EndConfirm').wait_for(state='visible')
 p.locator('#r104EndAccept').click()
 p.locator('#impoundModal .r74-combined-verdict').wait_for(state='visible',timeout=15000)
 assert '模范司机' in p.locator('#impoundModal .r74-combined-verdict').inner_text()
 # A rich verdict renderer exception must still show the same rank and rows.
 p.evaluate("""()=>{el('journal').close();r74Show(5);r53VerdictPanel=()=>{throw Error('controlled rich renderer failure')};r61ShowCommittedEnding({where:'东岸街口',reasonTitle:'本局结束',customTitle:'行程结束'})}""")
 assert p.locator('#impoundModal .r74-combined-verdict').count()==1
 assert '京都交通终审大王' in p.locator('#impoundModal .r74-combined-verdict').inner_text()
 assert '二年坂' in p.locator('#impoundModal').inner_text()
 # No penalty grade when only cosmetic collision repair or incomplete/
 # unconfirmed chase data is recorded; it remains in the repair ledger.
 assert outputs[-1]['count']==0 and outputs[-1]['rank']==0
 assert not errors,errors
 (D/'result.json').write_text(json.dumps(outputs,ensure_ascii=False,indent=2))
 print('R74 six grades + repair-only exclusion + mobile verdict/PNG/ledger PASS',outputs,flush=True)
 b.close()
