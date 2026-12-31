"""Stopped player explicitly surrenders to the actual nearby patrol.
Mobile viewport, deterministic physics. Test initial pose only."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ['CHROMIUM_PATH'],
        args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader',
              '--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':852,'height':393},
                            is_mobile=True,has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
    page.evaluate("""()=>{
      modeChoice='standard';reset();start();setAssist(false,true);
      Object.assign(state,{x:-2.05,s:85,a:0,v:0,clock:25,unit:-9999,oncoming:-9999,passPending:true});
      Object.assign(ai,{x:9999,s:9999,d:9999,v:0,gone:true});
      driveAI=()=>{};trafficPosition=()=>{};mobilePatrol=()=>{};
      r35Enforcement.parkingPursuit(state);
      if(!impoundScene.active||!roadFits(state))throw Error('invalid approach');
      for(let i=0;i<250&&!r35Enforcement.r83SurrenderUnit(state);i++)step(.04);
      showGuidance(state,navigate(state));
    }""")
    button=page.locator('#r83Surrender')
    assert button.is_visible()
    button.tap()
    assert page.evaluate("trip.flags.r35Case.r65ReviewKind==='surrender'&&!trip.ended")
    evidence=page.evaluate("""()=>{
      let raised=false;
      for(let i=0;i<900&&!trip.ended;i++){
        step(.04);const c=trip.flags.r35Case;
        if(Number.isFinite(c.r83HandsSince)&&!trip.ended&&r62Incident.driverOutside()&&impoundOfficer.root.visible)raised=true;
      }
      return {raised,ended:trip.ended,stage:trip.flags.r35Case.stage,kind:trip.flags.r35Case.r65ReviewKind,
       records:trip.infractions.filter(r=>r.code==='impound').length};
    }""")
    assert evidence=={'raised':True,'ended':'行程结束','stage':'detained','kind':'surrender','records':1},evidence
    assert not errors,errors
    print('VOLUNTARY SURRENDER PASS',evidence,flush=True)
    browser.close()
