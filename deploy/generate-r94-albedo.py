"""Offline: extract the original shared UV albedo, not external images.
Requires Pillow; browser runtime does not require Python.
"""
import struct,json
from io import BytesIO
from pathlib import Path
from PIL import Image,ImageFilter
root=Path(__file__).resolve().parent.parent/'assets'/'gion'
for k in ('man','woman','business'):
 d=(root/(k+'-rig.glb')).read_bytes()
 n=struct.unpack_from('<I',d,12)[0];j=json.loads(d[20:20+n]);data=d[28+n:]
 idx=j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
 v=j['bufferViews'][j['images'][idx]['bufferView']]
 a=v.get('byteOffset',0);im=Image.open(BytesIO(data[a:a+v['byteLength']])).convert('RGB')
 im=im.filter(ImageFilter.UnsharpMask(radius=.7,percent=35,threshold=3))
 im.save(root/(k+'-r94-albedo.webp'),'WEBP',quality=87,method=6)
