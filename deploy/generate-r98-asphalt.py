from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
rng=np.random.default_rng(9801);N=1024
def band(sigma):
    x=gaussian_filter(rng.standard_normal((N,N)).astype(np.float32),sigma,mode='wrap')
    return x/max(x.std(),1e-6)
macro=band(22);mid=band(3.1);fine=band(.8);grain=band(.36)
# Low contrast at long distance, crisp irregular aggregate in the foreground.
grain=np.clip(grain,-2.5,2.5);stone=np.tanh(fine*.8)
highlight=(fine>1.2)*np.clip(grain+1,0,2)*3.0
light=np.roll(stone,1,axis=1)-np.roll(stone,-1,axis=1)
# More even dark aggregate with stronger mid-scale granularity. Larger
# blotches are subdued, while small warm quartz faces survive mipmapping.
base=73+1.6*macro+4.4*mid+8.9*stone+3.9*grain+highlight+3.1*light
rgb=np.clip(np.stack([base*.995,base+1,base+2],axis=2),0,255).astype('uint8')
p=Path(__file__).resolve().parent.parent/'assets/cinematic/road-r97.webp'
Image.fromarray(rgb,'RGB').save(p,lossless=True,method=6)
print(p,p.stat().st_size)
