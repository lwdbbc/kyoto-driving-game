#!/usr/bin/env python3
"""Developer-only R85 owner photograph import. Never run on web server.
Inspect/validate first; explicit --apply changes active album catalogs.
No network. Keeps old files and historical album IDs. Original game
Ninen-zaka CC0 photograph is the one retained default; existing third-
party attribution/license material remains available in archive credits.
"""
import argparse, collections, io, json, re, unicodedata, zipfile
from pathlib import Path, PurePosixPath
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent
NAMES={
 'river':('鸭川河畔','鸭川'),
 'mall':('四条河原町','四条河原町B1','四条'),
 'gion':('八坂神社祇园','八坂神社','祇园'),
 'coin':('花见小路','花見小路','花间小路','格子町'),
 'garden':('青枫庭院','清风庭院'),
 'street':('竹影小径',),
 'hachiman':('八幡神社',),
 'peak':('清水寺东山观景台','清水寺','东山观景台','东山眺望台'),
 'ninen':('二年坂三年坂',),
 'sannen':('高台寺',),
}
DISPLAY={'river':'鸭川河畔','mall':'四条河原町','gion':'八坂神社 · 祇园','coin':'花见小路','garden':'青枫庭院','street':'竹影小径','hachiman':'八幡神社','peak':'清水寺 · 东山观景台','ninen':'二年坂·三年坂','sannen':'高台寺'}
def norm(s):
 return re.sub(r'[\s·・、,，()（）_\-]+','',unicodedata.normalize('NFKC',s)).casefold()
def natural(s):
 return [int(t) if t.isdigit() else t.casefold() for t in re.split(r'(\d+)',s)]
parser=argparse.ArgumentParser()
parser.add_argument('zip',type=Path);parser.add_argument('--apply',action='store_true')
a=parser.parse_args()
album=collections.defaultdict(list)
with zipfile.ZipFile(a.zip,metadata_encoding='utf-8') as z:
 for f in z.infolist():
  path=PurePosixPath(f.filename.replace('\\','/'))
  if path.is_absolute() or '..' in path.parts:raise ValueError('Unsafe ZIP path: '+str(path))
  if f.is_dir() or path.suffix.lower()!='.webp' or any(part.startswith('.') or part=='__MACOSX' for part in path.parts):continue
  matches={key for key,aliases in NAMES.items() if any(norm(parent) in {norm(n) for n in aliases} for parent in path.parts[:-1])}
  if len(matches)!=1:raise ValueError('Confirm folder mapping first: '+str(path))
  if f.file_size>15*1024*1024:raise ValueError('Unexpected large image: '+str(path))
  key=matches.pop()
  data=z.read(f)
  with Image.open(io.BytesIO(data)) as im:
   if im.format!='WEBP':raise ValueError('Not WebP: '+str(path))
   if getattr(im,'is_animated',False):raise ValueError('Unexpected animation: '+str(path))
   im.verify()
  album[key].append((str(path),data))
counts={key:len(album[key]) for key in NAMES}
print(json.dumps(counts,ensure_ascii=False,indent=2))
if sum(counts.values())!=71 or any(not n for n in counts.values()) or counts['river']!=8 or counts['ninen']!=4 or counts['sannen']!=7:
 raise ValueError('Owner request requires 71 images across ten sights; river=8, Ninen/Sannen=4, Kodai-ji=7. Do not guess or import partial archive.')
# Keep exactly one existing actual CC0 photo, no CC-BY attribution
# removal and no false assertion that it is the owner's own camera image.
original=ROOT/'photos/ninen/r76-real-01.webp'
if not original.is_file():raise ValueError('Missing retained CC0 Ninen-zaka photo')
if not a.apply:print('Validation only. Re-run --apply after checking counts and contact sheet.');raise SystemExit(0)
for key,entries in album.items():
 folder=ROOT/'photos'/key
 rows=[]
 for i,(name,data) in enumerate(sorted(entries,key=lambda t:natural(t[0])),1):
  file=f'r85-user-{i:02}.webp'
  (folder/file).write_bytes(data)
  rows.append({'file':file,'title':DISPLAY[key]+f' · {i:02}','info':'实拍照片','seconds':6})
 if key=='ninen':rows.append({'file':'r76-real-01.webp','title':'二年坂·三年坂 · 原有实拍','info':'实拍照片','seconds':6})
 (folder/'config.js').write_text('kyotoPhotos.'+key+' = '+json.dumps(rows,ensure_ascii=False,indent=2)+';\n')
print('Imported 71 owner photographs, plus one retained CC0 original; 72 active album entries.')
