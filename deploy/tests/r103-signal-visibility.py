"""R103 finite sight ray & actual framebuffer captures. Controlled initial poses / seeded scene; NOT native iPhone or continuous driving. Run with output dir and local HTTP URL; KYOTO_BASELINE=1 records baseline without clearance assertion."""
import os,json,pathlib,sys,base64
from playwright.sync_api import sync_playwright
D=pathlib.Path(sys.argv[1]);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--single-process','--no-zygote'])
 p=b.new_page(viewport={'width':666,'height':402},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
 p.add_init_script("let seed=7654332;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)")
 p.set_default_timeout(180000)
 errors=[];p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
 p.goto(sys.argv[2]+'#capture',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=180000)
 p.evaluate("""()=>{modeChoice='standard';reset(false);start();setAssist(false,true);external=true;qualityMode='high';high=true;resize();seasonR21.set('summer',false);applyAtmosphere('day',false);renderer.setPixelRatio(1.5);renderer.setSize(666,402,false);window.pose=(j,d,dist,out=true)=>{let x,s,a;if(j==='A'){a=d*Math.PI/2;x=dist*Math.sin(a)-2.15*Math.cos(a);s=232-dist*Math.cos(a)-2.15*Math.sin(a)}else if(d===0){let m=689-dist;x=-m;s=lineS(m);a=bearing(m)}else if(d===1){let m=713+dist;x=-m;s=downLineS(m);a=bearing(m)+Math.PI}else if(d===2){let m=Math.max(0,loopR26.project(-702,291).m+dist);let q=loopR26.point(m);x=q.x+4.1*Math.cos(q.a);s=q.s+4.1*Math.sin(q.a);a=q.a+Math.PI}else{x=-702.15;s=254-dist;a=0}external=out;Object.assign(state,{x,s,a,v:4,go:true,clock:9,time:45,turn:j==='B'||d===3,r26Active:j==='B',home:false,gear:1,hand:false,engine:true});positionCar(player,x,s,a);syncModels(0);setTraffic(45,9);return {x,s,a};};window.warm=(j,d)=>{pose(j,d,18);for(let i=0;i<(j==="B"?180:48);i++){r43Budget.begin(state);loopR26.update(state);r28Commerce.update(state,.2);r28Nature.update(state);r28Landmarks.update(state);};render();};window.audit=(j,d,dist,out=true)=>{let pos=pose(j,d,dist,out);render();scene.updateMatrixWorld(true);driverCam.updateMatrixWorld(true);let targets=[];if(j==='A'){for(let k=0;k<3;k++){const m=lights[d*3+k].lamp;let v=m.getWorldPosition(new T.Vector3());v.add(new T.Vector3(0,0,.024).applyAxisAngle(new T.Vector3(0,1,0),pos.a));targets.push(v)}}else{let h=r37BJunction.stats.heads.find(z=>z.dir===d);if(!h)return {missing:true,pos};let a=[bearing(689),bearing(713)+PI,PI,0][d];for(let k=0;k<3;k++){const x=(k-1)*.60;targets.push(new T.Vector3(h.x+x*Math.cos(a)+.206*Math.sin(a),gradeY(-r37BJunction.stats.footprints.find(z=>z.type==='pole'&&z.dir===d).x)+4.79,-h.s-x*Math.sin(a)+.206*Math.cos(a)))}}let meshes=[];scene.traverseVisible(o=>{if(o.isMesh&&o.geometry&&o.material&&!o.material.transparent&&o!==sky&&o.parent!==sky)meshes.push(o)});const eye=driverCam.position.clone(),ray=new T.Raycaster();let res=targets.map(v=>{let n=v.clone().project(driverCam),vec=v.clone().sub(eye),distance=vec.length();ray.set(eye,vec.normalize());ray.near=.05;ray.far=distance-.10;let hits=ray.intersectObjects(meshes,false).slice(0,2).map(h=>{let chain=[],o=h.object;while(o&&o!==scene){chain.push({name:o.name,id:o.id,xyz:o.position.toArray(),block:blocks.find(b=>b.g===o)?{x:blocks.find(b=>b.g===o).x,z:blocks.find(b=>b.g===o).z}:null,hill:hillParts.find(b=>b.g===o)?.d});o=o.parent}let b=new T.Box3().setFromObject(h.object);return {d:h.distance,point:h.point.toArray(),bounds:[b.min.toArray(),b.max.toArray()],chain,mat:[h.object.material.type,h.object.material.color?.getHexString(),!!h.object.material.map]}});return {world:v.toArray(),ndc:n.toArray(),dist:distance,hits}});return {pos,eye:eye.toArray(),view:driverCam.quaternion.toArray(),fov:driverCam.fov,heads:j==='B'?r37BJunction.stats.heads:undefined,road:roadPointClear(pos.x,pos.s),res,stats:j==='B'?{heads:r37BJunction.stats.heads.length,crossings:r37BJunction.stats.crossings.length,shops:r37BShops.stats.built,fixtures:r37BJunction.stats.fixtureMeshes}:null,image:renderer.domElement.toDataURL("image/png").split(",")[1]}}}""")
 out={}
 for j in 'AB':
  print('WARM',j,flush=True);p.evaluate('j=>warm(j,0)',j)
  for d in range(4):
   for dist in (([22,30] if d==2 else ([22,40,65] if d==0 else [22,40])) if j=='A' else ([12,18] if d==2 else [16,30])):
    k=f'{j}{d}-{dist}'
    a=p.evaluate('a=>audit(...a)',[j,d,dist,True]);png=a.pop('image',None);out[k]=a
    print(k,'road',a.get('road'),'target',[(round(r['ndc'][0],2),round(r['ndc'][1],2),[ (h['chain'][0]['id'],[round(x,2) for x in h['point']],h['mat'],h['chain'][1]['name'] if len(h['chain'])>1 else '') for h in r['hits']]) for r in a.get('res',[])],flush=True)
    
    (D/(k+'.png')).write_bytes(base64.b64decode(png))
    (D/'audit.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 assert not errors,errors
 if os.getenv('KYOTO_BASELINE')!='1':
  assert all(v['road'] and len(v['res'])==3 and all(not r['hits'] and abs(r['ndc'][0])<1 and abs(r['ndc'][1])<1 for r in v['res']) for v in out.values()),out
 print('ERRORS',errors,flush=True);b.close()
