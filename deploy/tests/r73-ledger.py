"""R73: end-modal and travel-report UI fixture, mobile-sized Chromium.
Seed recorded event history to isolate rendering; this is not a driving or
iPhone acceptance test. The production result, journal and fallback renderers
must show each event separately with its original place and assessed outcome.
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
  trip.infractions=[
   {code:'hit',what:'碰撞维修',where:'东岸街口',x:-4,s:231,at:2,cause:'vehicle',actualImpact:true,r65Traffic:true,r70Decision:'本车追尾责任',amount:1000,deposit:0,nominal:1000,points:6,severity:'minor'},
   {code:'fast',what:'超速',where:'二年坂 · 陶艺坡道',x:-590,s:318,at:5,amount:200,deposit:300,nominal:500,points:8,severity:'minor'},
   {code:'red',what:'十字路口闯红灯',where:'B 十字路口',x:-700,s:269,at:1,amount:500,deposit:0,nominal:500,points:10,severity:'minor'},
   {code:'wrong',what:'逆向行驶',where:'三年坂 · 茶屋塔影',x:-115,s:286,at:6,amount:0,deposit:600,nominal:600,points:15,severity:'major'},
   {code:'fast',what:'超速',where:'竹影小径',x:-550,s:180,at:8,amount:300,deposit:0,nominal:300,points:8,severity:'minor'},
   {code:'hit',what:'碰撞维修',where:'鸭川河畔',x:-4,s:50,at:9,cause:'fixture',amount:100,deposit:0,nominal:100,points:0,severity:'minor'},
   {code:'pedestrianHit',what:'重大行人事故',where:'格子町',x:-285,s:180,at:12,actualImpact:true,r65Traffic:true,amount:0,deposit:2500,nominal:2500,points:25,severity:'major'},
   {code:'escape',what:'挑战脱离追逐',where:'祇园',at:13,amount:0,deposit:0,nominal:0},
   {code:'hitAndRun',what:'事故后持续驶离',where:'青枫庭院',at:14,plotEvidence:true,r65Traffic:true,amount:0,deposit:2800,nominal:2800,points:24,severity:'major'},
   {code:'impound',what:'本局车辆停驶处置费用',where:'清水寺 · 东山观景台',at:20,amount:0,deposit:1200,nominal:1200,points:0,category:'disposition'}
  ];
  const end={where:'清水寺 · 东山观景台',reasonTitle:'本局结束',reasonDesc:'',fee:1200,customTitle:'行程结束',customDesc:'',isWanted:true};
  trip.ended='行程结束';trip.time=20;trip.depositDeducted=7400;
  state.x=-850;state.s=240;state.v=0;
  window.r73EndFixture=end;
  showImpoundEnding(end.where,end.reasonTitle,end.reasonDesc,end.fee,end.customTitle,end.customDesc,end.isWanted);
 }""")
 expected=[
  ('闯红灯','B 十字路口','余额扣除 ¥500','扣 10 分'),
  ('本车追尾责任','A 十字路口','余额扣除 ¥1,000','扣 6 分'),
  ('超速','二年坂','余额扣除 ¥200 · 保证金扣除 ¥300','扣 8 分'),
  ('逆向行驶','三年坂','保证金扣除 ¥600','扣 15 分'),
  ('超速','竹影小径','余额扣除 ¥300','扣 8 分'),
  ('车辆剐蹭路边设施','鸭川河畔','余额扣除 ¥100','不扣分'),
  ('撞行人','格子町','保证金扣除 ¥2,500','扣 25 分'),
  ('肇事逃逸','青枫庭院','保证金扣除 ¥2,800','扣 24 分'),
  ('本局车辆停驶处置费用','清水寺','保证金扣除 ¥1,200','不扣分')
 ]
 def verify(selector):
  rows=p.locator(selector).all_inner_texts()
  assert len(rows)==len(expected),(rows,expected)
  for row,items in zip(rows,expected):
   assert all(q in row for q in items),(row,items)
  return rows
 modal=verify('#impoundModal .r73-event')
 assert p.locator('#impoundModal').is_visible()
 layout=p.evaluate("""()=>{
  const modal=el('impoundModal'),rr=modal.getBoundingClientRect();
  return {width:modal.clientWidth,horizontal:modal.scrollWidth-modal.clientWidth,vertical:modal.scrollHeight-modal.clientHeight,fit:[...modal.querySelectorAll('.r73-event')].every(x=>{const r=x.getBoundingClientRect();return r.left>=rr.left-1&&r.right<=rr.right+1&&x.scrollWidth<=x.clientWidth+1})};
 }""")
 assert layout['vertical']>0 and layout['horizontal']<=1 and layout['fit'],layout
 p.locator('#impoundModal .r73-events>b').scroll_into_view_if_needed()
 p.screenshot(path=str(D/'00-ending-header.png'))
 p.locator('#impoundModal .r73-event').nth(3).scroll_into_view_if_needed()
 p.screenshot(path=str(D/'01-individual-traffic-ending.png'))
 p.locator('#impoundModal .r73-event').nth(8).scroll_into_view_if_needed()
 p.screenshot(path=str(D/'03-ending-severe-events.png'))
 p.evaluate("()=>{el('impoundModal').hidden=true;openReport()}")
 report=verify('#journal .r73-event')
 p.locator('#journal .r73-event').nth(5).scroll_into_view_if_needed()
 p.screenshot(path=str(D/'02-journal-traffic-ending.png'))
 p.evaluate("journalTab('traffic')")
 traffic=p.locator('#journal table tbody tr').all_inner_texts()
 assert len(traffic)==len(expected) and all('A 十字路口' in row for row in traffic if '追尾' in row)
 # Reuse the production PNG renderer; verify expanded dimensions and no null image.
 png=p.evaluate("()=>{const c=reportCard();return {w:c.width,h:c.height,valid:c.toDataURL('image/png').startsWith('data:image/png;base64,')}}")
 assert png['valid'] and png['h']>2100,png
 # Same individual rows retain their original incident location when the rich
 # result builder throws; fallback is visible and does not charge again.
 p.evaluate("()=>{el('journal').close();r53VerdictPanel=()=>{throw Error('R73 test summary unavailable')};r61ShowCommittedEnding(window.r73EndFixture)}")
 fallback=p.locator('#impoundModal').inner_text()
 for row in ['本车追尾责任','A 十字路口','二年坂','保证金扣除 ¥600','青枫庭院','肇事逃逸','清水寺']:
  assert row in fallback,row
 assert p.locator('#impoundModal').is_visible() and not errors,errors
 out=dict(modal=modal,journal=report,traffic=traffic,layout=layout,png=png,fallback=fallback,errors=errors)
 (D/'result.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 print('R73 UI PASS',layout,png,flush=True)
 b.close()
