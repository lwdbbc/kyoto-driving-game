"""Chromium replay of a controlled arrival on an existing road.
The test exposes private functions through the browser request handler.
Nothing is installed in the shipped game. R93 updates the deliberate
arrival duration while retaining R84 reveal, collision, parking and mix tests."""
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

proof = Path(os.environ['KYOTO_PROOF_DIR'])
proof.mkdir(parents=True, exist_ok=True)
old_harness = Path(__file__).with_name('r80-full-pursuit.py').read_text()
setup = old_harness.split(' p.evaluate("""', 1)[1].split('""")', 1)[0]

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ['CHROMIUM_PATH'], headless=True,
        args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
              '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
    )
    page = browser.new_page(viewport={'width': 852, 'height': 393},
                            device_scale_factor=1, is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def instrument(route):
        response = route.fetch()
        original = response.text()
        insertion = """
        window.probe84={
          level:r84Level, arrivalClear:r84ArrivalClear, dispatch:r60Roadblock,
          arrive:r60ParkedBlock, move:r68SupportPose, cars,
          reveal:()=>r84Reveals.get(supportCar.root)?.layer.interval.hi.value,
          render:renderSupport,
        };
        """
        pointer = ' return {audit,r92PoliceImpact,validateResponse,activeChase,activeFlight,r83Surrender,'
        assert pointer in original
        route.fulfill(response=response, body=original.replace(pointer, insertion + pointer, 1))

    page.route('**/r35-enforcement.js*', instrument)
    page.goto(os.environ['KYOTO_TEST_URL'], wait_until='domcontentloaded', timeout=120000)
    page.wait_for_function('window.kyotoBoot?.ready && startupR20.allowed', timeout=120000)
    page.evaluate(setup)
    rows = page.evaluate("""()=>{
      return [0,24,55].map(age=>{
        init80('hill',255,1,10);
        const p=state,c=trip.flags.r35Case,g=r35Enforcement.frame(p),probe=window.probe84;
        c.r75FlightMotion=12;trip.time=age;
        const checkpoint=m=>r35Enforcement.pose(g,g.m+g.dir*m);
        const near=probe.arrivalClear(p,checkpoint(20)),far=probe.arrivalClear(p,checkpoint(105));
        const created=probe.dispatch(p,c,g,probe.cars(p));
        if(!created)return {age,near,far,created,g};
        const initial=r35Enforcement.supportPose(),distance=Math.hypot(p.x-initial.x,p.s-initial.s);
        const duration=initial.r68Entry.duration,opacity=[probe.reveal()],positions=[];
        for(let i=0;i<140;i++){
          trip.time+=.05;probe.arrive(p,c,g,.05,probe.cars(p));probe.render(p);
          const unit=r35Enforcement.supportPose();
          positions.push([unit.x,unit.s,unit.a]);
          if(i===15 || i===40)opacity.push(probe.reveal());
        }
        const parked=r35Enforcement.supportPose();
        const offset=probe.move({...parked,x:parked.x+.04},.1,.05);
        const held=r35Enforcement.supportPose();
        const changes=Math.max(...positions.slice(-12).map(([x,s,a])=>Math.hypot(x-held.x,s-held.s,a-held.a)));
        const travel=Math.hypot(parked.x-initial.x,parked.s-initial.s);
        const level=probe.level(c);
        return {age,level,near,far,created,distance,opacity,travel,
          duration,side:parked.lane,pinned:held.r84Pinned,velocity:held.v,offset,changes};
      });
    }""")
    print('ARRIVALS', json.dumps(rows, ensure_ascii=False), flush=True)
    assert [row['level'] for row in rows] == [1, 2, 3], rows
    # R93 intentionally shortens these authored scene animations only.
    for row, ceiling in zip(rows, [5.0, 4.1, 3.25]):
        assert 2.7 < row['duration'] < ceiling, row
    for row in rows:
        assert row['created'] and row['far'] and not row['near'], row
        assert row['distance'] >= 87.5 and row['travel'] > 10, row
        assert row['opacity'][0] < .05 < row['opacity'][1] < row['opacity'][2], row
        assert row['opacity'][2] == 1 and row['pinned'] and row['velocity'] == 0, row
        assert not row['offset'] and row['changes'] == 0, row
    assert min(rows[0]['side'], 1 - rows[0]['side']) < min(rows[2]['side'], 1 - rows[2]['side']), rows

    page.evaluate("""()=>{positionCar(player,state.x,state.s,state.a);external=true;
      syncModels(0);frames+=((24-frames%24)%24);render()}""")
    box = page.evaluate('r40PoliceVisual.stats().previewBox')
    print('MIRROR', box, flush=True)
    assert box and box['w'] <= 146 and box['y'] + box['h'] <= 110, box
    if os.getenv('KYOTO_SKIP_SHOTS') != '1':
        page.screenshot(path=str(proof / 'Kyoto-R84-Mirror.png'), timeout=120000)

    # Gesture unlocks the actual AudioContext in capture mode.
    page.locator('#menu').tap()
    page.wait_for_function("ac?.state==='running'")
    page.locator('#closeSettings').tap()
    page.evaluate("""()=>{Object.assign(impoundScene,{active:true,x:state.x,s:state.s+9,phase:'r35_tail'});
      ensureBgmAudio().volume=.47;bgmWanted=false;
      trip.flags.r35Case.spawned=true;trip.flags.r35Case.stage='tail';
      external=true;soundMix(state,false,true)}""")
    page.wait_for_function('r40PoliceAudio.stats().localHailPlaying', timeout=15000)
    outside = page.evaluate('r40PoliceAudio.stats()')
    page.evaluate('()=>{external=false;soundMix(state,false,false)}')
    inside = page.evaluate('r40PoliceAudio.stats()')
    assert inside['radioBand'] == [370, 2650], inside
    assert inside['cabinCutoff'] == 2400 and outside['cabinCutoff'] > 18000
    assert 0 < inside['totalTarget'] < outside['totalTarget'] <= .062
    assert inside['sources'][0]['cutoff'] < outside['sources'][0]['cutoff']
    assert inside['bgmVolume'] == outside['bgmVolume'] == .47
    # Controlled mixer-only diagnostic: three known independent virtual
    # source poses. This does not count as full driving chain evidence.
    page.evaluate("""()=>{window.r40SupportPolicePose=()=>({x:state.x+5,s:state.s+3,v:3,active:true});
      r35Enforcement.r62ExtraPose=()=>({x:state.x-5,s:state.s-3,v:3});
      trip.flags.r35Case.r65Chasing=true;external=true;soundMix(state,false,true)}""")
    page.wait_for_timeout(500)
    triple=page.evaluate('r40PoliceAudio.stats()')
    assert triple['voices']==3 and triple['totalTarget']<=.0620001 and triple['bgmVolume']==.47,triple
    assert {q['id'] for q in triple['sources']}=={'primary','support','reinforcement'},triple
    assert not errors, errors
    (proof / 'results.json').write_text(json.dumps(
        {'arrivals': rows, 'mirror': box, 'outside': outside, 'inside': inside, 'triple': triple, 'errors': errors},
        ensure_ascii=False, indent=2))
    print('PRESENTATION PASS', outside['totalTarget'], inside['totalTarget'], flush=True)
    browser.close()
