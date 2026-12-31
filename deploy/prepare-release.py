#!/usr/bin/env python3
"""Build a static, immutable release layer for Nginx (no server credentials).
Run from any directory: python3 deploy/prepare-release.py /tmp/kyoto-stage
Copy _releases/<id> first, then atomically replace the entry index.html.
"""
from pathlib import Path
import argparse,hashlib,json,re,shutil,subprocess
src=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser()
parser.add_argument('output',type=Path)
a=parser.parse_args();out=a.output.resolve()
if out==src or src in out.parents:parser.error('output must be outside checkout')
out.mkdir(parents=True,exist_ok=True)
# Config files remain the authoritative photo metadata, even if replaced
# by the site owner before packaging.
catalog='// Generated from photos/*/config.js.\n'+'\n'.join(p.read_text(encoding='utf-8-sig') for p in sorted(src.glob('photos/*/config.js')))
files={}
for p in src.iterdir():
 if p.is_file() and p.suffix.lower() in ('.js','.css','.webp','.jpg','.png'):files[p.name]=p
for sub in ['lib','assets','photos','music']:
 for p in (src/sub).rglob('*'):
  if p.is_file() and not p.name.startswith('.'):files[p.relative_to(src).as_posix()]=p
data={name:p.read_bytes() for name,p in files.items()}
data['photo-catalog-r20.js']=catalog.encode('utf-8')
index=(src/'index.html').read_bytes()
h=hashlib.sha256(index)
for name,b in sorted(data.items()):h.update(name.encode()+b'\0'+hashlib.sha256(b).digest())
version=re.search(rb"\bversion='[0-9]{8}r([0-9]+)'",index)
if not version:parser.error('index.html must declare its release round')
round_number=int(version[1])
release=f'r{round_number}-'+h.hexdigest()[:16]
commit=subprocess.run(['git','-C',str(src),'rev-parse','HEAD'],capture_output=True,text=True)
commit_id=None
if commit.returncode==0:
 tracked=subprocess.run(
  ['git','-C',str(src),'status','--porcelain','--untracked-files=all','--','index.html','*.js','*.css','*.jpg','*.webp','*.png','assets','lib','music','photos'],
  capture_output=True,text=True)
 if tracked.returncode==0 and not tracked.stdout.strip():
  commit_id=commit.stdout.strip()
folder=out/'_releases'/release;folder.mkdir(parents=True,exist_ok=True)
manifest={}
for name,b in data.items():
 p=folder/name;p.parent.mkdir(parents=True,exist_ok=True)
 if p.exists() and p.read_bytes()!=b:raise RuntimeError('Immutable release conflict: '+name)
 if not p.exists():p.write_bytes(b)
 manifest[name]={'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
entry=index.decode('utf-8').replace('<head>','<head>\n    <base href="./_releases/'+release+'/">',1).encode('utf-8')
# The entry is the only file to replace when switching versions.
(out/'index.html.new').write_bytes(entry)
(out/'index.html.new').replace(out/'index.html')
(out/'release-manifest.json').write_text(json.dumps({'release':release,'round':round_number,'commit':commit_id,'file_count':len(data)+1,'files_count':len(data),'bytes':sum(x['bytes'] for x in manifest.values())+len(entry),'entry_sha256':hashlib.sha256(entry).hexdigest(),'files':manifest},indent=2,ensure_ascii=False))
print(release,len(data)+1,sum(x['bytes'] for x in manifest.values())+len(entry))
