"""Compile shared atlas with an 8px replicated margin at each cell edge.
The three original 1024 cloth albedos and four compact civilian heads
are reused. The atlas combines them in one sampler for all skinned rigs.
"""
from pathlib import Path
from io import BytesIO
import struct,json,sys
from PIL import Image, ImageFilter,ImageOps
root=Path(__file__).resolve().parent.parent/'assets'
A=Image.new('RGB',(2048,2048),(127,118,110))
def cell(img,x,y,w):
 img=img.convert('RGB').resize((w-16,w-16),Image.Resampling.LANCZOS)
 img=img.filter(ImageFilter.UnsharpMask(radius=.62,percent=32,threshold=3))
 A.paste(img,(x+8,y+8)); z=w-16
 # Mipmap-safe 8px replicated edges.
 for a,b,box in [(x,y+8,(0,0,1,z)),(x+w-8,y+8,(z-1,0,z,z)),(x+8,y,(0,0,z,1)),(x+8,y+w-8,(0,z-1,z,z))]:
  im=img.crop(box);A.paste(im.resize((8,z) if im.width==1 else (z,8)),(a,b))
 for dx,u in [(0,0),(w-8,z-1)]:
  for dy,v in [(0,0),(w-8,z-1)]: A.paste(img.getpixel((u,v)),(x+dx,y+dy,x+dx+8,y+dy+8))
for i,k in enumerate(('man','woman','business')):cell(Image.open(root/'gion'/f'{k}-r94-albedo.webp'),(i%2)*1024,(i//2)*1024,1024)
for i,k in enumerate(('east-asian-man','southeast-asian-man','east-asian-woman','southeast-asian-woman')):
 bake_dir=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/r98-face-bakes')
 cell(Image.open(bake_dir/(k+'.png')),1024+(i%2)*512,1024+(i//2)*512,512)
A.save(root/'people'/'people-r98-atlas.webp',quality=91,method=6)
