from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=1,is_mobile=True,has_touch=True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('KYOTO_TEST_URL','http://127.0.0.1:8594/#capture'),wait_until='domcontentloaded',timeout=120000);p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 r=p.evaluate("""()=>{reset(false,1);Object.assign(state,{x:-702,s:234,a:0,go:true,turn:true,clock:35,time:4,v:0});setAssist(true,true);keys.KeyW=true;touchDrive.gas=true;
 let wait=0,bad=0,contact=0,conflict=0,cross=null,prev=state.s,i;
 for(i=0;i<5000&&!(state.s>279&&Math.abs(state.x+702)<4)&&!trip.ended;i++){
  step(.04);if(state.v<.15&&loopR26.waitB(state))wait++;
  contact+=+state.contact;bad+=+!roadFits(state);conflict+=+([0,1,2,3].filter(d=>loopR26.green(state,d)).length>1);
  if(prev<254&&state.s>=254)cross={time:state.time,aspect:loopR26.aspect(state,3),x:state.x,s:state.s};prev=state.s;
 }
 keys.KeyW=false;touchDrive.gas=false;return {wait,contact,bad,conflict,cross,i,x:state.x,s:state.s,errors:state.errors,infractions:trip.infractions,ok:state.s>279&&Math.abs(state.x+702)<4};}""")
 print(json.dumps(r,ensure_ascii=False),flush=True);assert r['ok'] and r['wait']>0 and r['cross']['aspect']==0 and not r['contact'] and not r['conflict'] and not r['bad'] and not r['infractions'] and not r['errors'] and not errors,r
 b.close()
