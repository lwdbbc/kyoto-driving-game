"""Fresh synthetic saved albums representing R84; real R85 boot migration.
Never reads a user's private browser data. Uses the final packaged game.
"""
import os,json,pathlib
from playwright.sync_api import sync_playwright
D=pathlib.Path(os.environ['KYOTO_PROOF_DIR']);D.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True)
 errors=[];requests=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:requests.append(r.url) if '/photos/' in r.url and 'r85-user-' in r.url else None)
 def boot():
  p.goto(os.environ['KYOTO_TEST_URL'],wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
 boot()
 p.evaluate("""async()=>{await albumsReady;
   const blob=new Blob(['test only'],{type:'image/webp'});
   for(const id of sights.map(b=>b.id)){
    await storage('photos/'+id,[{file:'old.webp',title:'旧版照片',src:location.origin+'/photos/'+id+'/old.webp',seconds:6},{file:'private-test.webp',title:'自定义测试',blob,seconds:5}]);
    await storage('r85-owner-albums-v1/'+id,false);
   }
   await storage('photos/fushimi',[{file:'history.webp',title:'历史记录保留',blob,seconds:5}]);
 }""")
 stats=[]
 for i in range(2):
  p.reload(wait_until='domcontentloaded',timeout=120000)
  p.wait_for_function('window.kyotoBoot?.ready&&startupR20.allowed',timeout=120000)
  data=p.evaluate("""async()=>{await albumsReady;return {sites:await Promise.all(sights.map(async b=>({id:b.id,name:b.name,n:albums[b.id].length,files:albums[b.id].map(r=>r.file),backup:(await storage('r85-prior-album/'+b.id))?.map(r=>({title:r.title,blob:!!r.blob}))}))),archive:albums.fushimi.map(r=>r.title)};}""")
  assert len(data['sites'])==10 and sum(s['n'] for s in data['sites'])==72,data
  assert all(s.get('backup') and s['backup'][-1]['blob'] and s['backup'][-1]['title']=='自定义测试' and not any(x=='old.webp' or x=='private-test.webp' for x in s['files']) for s in data['sites']),data
  assert data['archive']==['历史记录保留'],data
  assert not requests,requests
  stats.append(data)
 assert stats[0]==stats[1] and not errors,errors
 (D/'results.json').write_text(json.dumps(stats,ensure_ascii=False,indent=2))
 print('R85 owner migration: 10 sites, 72 images, retained local backups/history, repeat boot no duplication, no new image requests',flush=True)
 b.close()
