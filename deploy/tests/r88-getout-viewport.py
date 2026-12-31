"""Reproduce the conflicting R87 prompt and test R88 with restricted mobile viewports."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

D=Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
baseline=os.getenv('KYOTO_R88_BASELINE')=='1'
engine=os.getenv('KYOTO_BROWSER_ENGINE','chromium')
with sync_playwright() as pw:
    options={'executable_path':os.getenv('CHROMIUM_PATH','/tmp/chromium'),
             'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']} if engine=='chromium' else {}
    browser=getattr(pw,engine).launch(**options)
    results=[]
    for w,h in ([(390,648)] if baseline else [(390,648),(736,286)]):
        p=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,
                           user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
        errors=[];p.on('pageerror',lambda error:errors.append(str(error)))
        p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
        p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
        if w<h:
            r=p.locator('#forceLandscape').bounding_box();p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
            p.wait_for_function("document.documentElement.classList.contains('force-landscape')")
        prepare="""id=>{modeChoice='standard';reset(false);start();setAssist(false,true);
          const b=spotBy(id);Object.assign(state,{x:b.x,s:b.s,a:b.angle,v:0,gear:0,hand:true,engine:true,reverseOK:id==='peak',clock:29});
          trip.mode='standard';visitStep(state,3);
          positionCar(player,state.x,state.s,state.a);syncModels(0);render();
          if(!tourR17.legal(b))throw Error('Fixture did not settle '+id);
          return {name:b.name,fee:trip.ledger[0].amount,time:trip.time,photos:albums[id].length};
        }"""
        measure="""()=>{const b=el('getOut'),r=b.getBoundingClientRect(),v=window.visualViewport;
          const visible=!b.hidden&&getComputedStyle(b).display!=='none'&&r.width>0&&r.height>0;
          const shown=n=>!!n&&!n.hidden&&getComputedStyle(n).visibility==='visible'&&getComputedStyle(n).display!=='none'&&n.getClientRects().length;
          const overlaps=['rimPad','pedalPair','menu','guide','notice','violationBanner','impoundBanner','sideStop','spotBar','driverBar','forceLandscapeExit'].filter(id=>{
            const n=el(id);if(!shown(n))return false;const t=n.getBoundingClientRect();
            return Math.min(r.right,t.right)-Math.max(r.left,t.left)>1&&Math.min(r.bottom,t.bottom)-Math.max(r.top,t.top)>1;
          });
          const hit=[.18,.5,.82].every(f=>b.contains(document.elementFromPoint(r.left+r.width*f,r.top+r.height*.5))&&b.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*f)));
          return {visible,head:el('cue').textContent,detail:el('road').textContent,hint:/可下车|点「下车」/.test(el('cue').textContent+el('road').textContent),
            fits:r.left>=v.offsetLeft&&r.top>=v.offsetTop&&r.right<=v.offsetLeft+v.width&&r.bottom<=v.offsetTop+v.height,
            width:r.width,height:r.height,hit,overlaps,viewport:[v.width,v.height]};
        }"""
        # R87 had two guards. An unresolved police response suppressed the
        # button while the paid-stop fallback still advertised it.
        p.evaluate(prepare,'gion')
        p.evaluate("()=>{trip.flags.r35Case={stage:'review',done:false};updateHUD()}")
        if baseline:p.wait_for_timeout(200)
        blocked=p.evaluate(measure)
        print('BLOCKED',w,h,blocked,flush=True)
        assert not blocked['visible'] and blocked['hint']==baseline,blocked
        if baseline:break
        p.evaluate("()=>{trip.flags.r35Case.done=true;updateHUD()}")
        assert p.evaluate(measure)['visible'] and p.evaluate(measure)['hint']
        p.evaluate("()=>{openKeys(true);updateHUD()}")
        assert not p.evaluate(measure)['visible'] and not p.evaluate(measure)['hint']
        p.evaluate("()=>{openKeys(false);paused=true;updateHUD()}")
        assert not p.evaluate(measure)['visible'] and not p.evaluate(measure)['hint']
        p.evaluate("()=>{paused=false;updateHUD()}")
        assert p.evaluate(measure)['visible'] and p.evaluate(measure)['hint']
        cases=[]
        for id in ('river','mall','gion','coin','garden','street','hachiman','peak','ninen','sannen'):
            d=p.evaluate(prepare,id);m=p.evaluate(measure)
            assert m['visible'] and m['hint'] and m['fits'] and min(m['width'],m['height'])>=44 and m['hit'] and not m['overlaps'],(id,m)
            p.screenshot(path=str(D/f'{id}-{w}x{h}.png'),timeout=120000)
            p.locator('#getOut').tap()
            p.wait_for_function("showingTour&&el('goImage').complete&&el('goImage').naturalWidth>0",timeout=12000)
            assert not p.evaluate(measure)['hint']
            p.locator('#goPause').tap()
            p.locator('#goDots [data-idx="0"]').tap()
            p.wait_for_function("el('goImage').complete&&el('goImage').naturalWidth>0&&el('goBusy').hidden")
            assert f'1 / {d["photos"]}' in p.locator('#goPage').text_content()
            p.locator('#goBack').tap()
            p.wait_for_function("!showingTour&&!window.kyotoAlbumBackPending")
            assert p.evaluate(measure)['visible'] and p.evaluate(measure)['hint']
            assert p.evaluate('trip.ledger.length===1')
            cases.append(dict(id=id,**d,geometry=m))
            print('PASS',w,h,id,d['photos'],flush=True)
        assert sum(c['photos'] for c in cases)==72 and not errors,errors
        results.append(dict(viewport=[w,h],cases=cases,blocked=blocked))
        (D/'results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
        p.close()
    browser.close()
