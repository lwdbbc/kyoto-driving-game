"""Browser memory residence/real route sampling, not iPhone OS kill proof.
Same initial route, Apple mobile UA, actual game physics, normal high quality
and actual WebGL render samples. New outbound passes Ninen before B."""
import os,pathlib,json,math,base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 all_results={}
 for version,url in ([('r49',os.environ['KYOTO_TEST_URL'])] if os.getenv('R49_NEW_ONLY') else [('r48',os.environ['KYOTO_BASE_URL']),('r49',os.environ['KYOTO_TEST_URL'])]):
  q=b.new_page(viewport={'width':667,'height':375},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
  errs=[];q.on('pageerror',lambda e:errs.append(str(e)));q.on('crash',lambda:errs.append('page crash'))
  q.goto(url,wait_until='domcontentloaded',timeout=120000);q.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  q.evaluate("reset(false);qualityMode='high';high=true;resize();toggleMenu(true)")
  q.locator('#r31OutboundRoute').select_option('new');q.locator('#autoDriveR31').check();q.locator('#resume').click()
  rows=[]; captures=set()
  def drive(label):
   for i in range(180):
    d=q.evaluate("""()=>{let n=0,hit=0,tooFast=0;while(r31Autopilot.enabled&&!trip.ended&&n<360){step(.05);n++;hit+=+state.contact;tooFast+=+(state.v*3.6>speedLimit(state)+.02);if(Math.hypot(state.x+700,state.s-270)<330&&n>=58)break;}
      const t=performance.now();render();const p=state;return {t:p.time,x:p.x,s:p.s,v:p.v,hit,tooFast,errors:p.errors,infractions:trip.infractions.length,enabled:r31Autopilot.enabled,tour:r29Tour.get(),ctx:!context.isContextLost(),geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures,tri:renderer.info.render.triangles,calls:renderer.info.render.calls,ratio:renderer.getPixelRatio(),pixels:context.drawingBufferWidth*context.drawingBufferHeight,shops:r37BShops.stats.built,heads:r37BJunction.stats.heads.length,budget:r43Budget.stats,decoded:startupR20.textureBudget,memory:typeof r49Memory==='undefined'?null:{...r49Memory.stats},ms:performance.now()-t};}""")
    rows.append({'leg':label,**d})
    assert d['ctx'] and not d['hit'] and not d['tooFast'] and not d['errors'] and not d['infractions'],(version,d)
    if i%6==0:print(version,label,i,round(d['x'],1),round(d['s'],1),round(d['t'],1),'geo',d['geo'],'tex',d['tex'],'ratio',d['ratio'],'shops',d['shops'],'mem',d['memory'],flush=True)
    if abs(d['x']+700)<18 and abs(d['s']-270)<16 and d['shops']==8 and label not in captures:
     captures.add(label);buf=q.evaluate("()=>{sky.position.copy(driverCam.position);cinema.draw(driverCam);return renderer.domElement.toDataURL('image/png').split(',')[1]}");(D/f'{version}-{label}-B.png').write_bytes(base64.b64decode(buf))
    if i%4==0 or not d['enabled']:(D/f'{version}-rows.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
    if not d['enabled']:break
   assert not d['enabled'],d
   return d
  d=drive('new-out');assert d['tour']['peak'] and d['shops']==8 and d['heads']==4,d
  # Existing actual parking and optional departure, no case/teleport override.
  q.keyboard.press('KeyV');q.keyboard.press('KeyR');q.keyboard.down('KeyW')
  parking=q.evaluate("""()=>{let contact=0;for(let i=0;i<2200&&!state.reverseOK;i++){step(.05);contact+=+state.contact;}return {ok:state.reverseOK,contact,errors:state.errors};}""");q.keyboard.up('KeyW')
  assert parking['ok'] and not parking['contact'] and not parking['errors'],parking
  q.keyboard.press('KeyP');q.keyboard.press('KeyB');q.evaluate('advance(3.1);render()')
  assert q.evaluate("!document.getElementById('getOut').hidden&&document.getElementById('sideStop').innerText.includes('重新启动离场')")
  q.locator('#contextAction[data-code=Y]').click()
  d=drive('new-back');assert d['tour']['last']['full'] and d['tour']['circuits']==1,d
  assert not errs,(version,errs)
  zone=[x for x in rows if math.hypot(x['x']+700,x['s']-270)<200]
  last=d['memory']
  summary={'renders':len(rows),'nearB':len(zone),'peakGeo':max(x['geo'] for x in zone),'peakTex':max(x['tex'] for x in zone),'peakPixels':max(x['pixels'] for x in zone),'ratios':sorted(set(x['ratio'] for x in zone)),'lastMemory':last,'lastDecode':d['decoded'],'time':d['t'],'captures':sorted(captures),'errors':errs}
  if version=='r49':
   assert last['geoFreed']>0 and last['texFreed']>0 and last['geoReused']>0,summary
   assert d['decoded']['worldOriginal']>=d['decoded']['worldBudget'] and d['decoded']['worldImages']>0,summary
  print('SUMMARY',version,summary,flush=True);all_results[version]=summary;q.close()
 if os.getenv('R49_NEW_ONLY'):
  old=json.loads((D/'r48-rows.json').read_text());new=json.loads((D/'r49-rows.json').read_text())
  cutoff=old[-1]['t']
  def app(rows):return [x for x in rows if x['leg']=='new-out' and x['t']<=cutoff+0.01 and math.hypot(x['x']+700,x['s']-270)<200]
  a,c=app(old),app(new)
  assert a and c
  all_results['priorApproach']={'note':'R48 intentionally stopped after the B approach benchmark; not an iPhone crash test', 'cutoff':cutoff,'r48':{'samples':len(a),'peakGeo':max(x['geo'] for x in a),'peakTex':max(x['tex'] for x in a),'peakPixels':max(x['pixels'] for x in a)},'r49':{'samples':len(c),'peakGeo':max(x['geo'] for x in c),'peakTex':max(x['tex'] for x in c),'peakPixels':max(x['pixels'] for x in c)}}
  assert all_results['priorApproach']['r49']['peakPixels']<all_results['priorApproach']['r48']['peakPixels'],all_results
 else:assert all_results['r49']['peakPixels']<all_results['r48']['peakPixels'],all_results
 (D/'summary.json').write_text(json.dumps(all_results,ensure_ascii=False,indent=2));b.close()
