import sys,os
from PIL import Image
import numpy as np
src,dst=sys.argv[1],sys.argv[2]
for f in sorted(os.listdir(src)):
    im=Image.open(os.path.join(src,f)).convert("RGB"); a=np.asarray(im).astype(int)
    rows=(a.mean(axis=(1,2))>14)&(a.std(axis=(1,2))>8)
    # longest run of content rows (allow gaps of 4)
    best=(0,0);s=None;gap=0
    for i,r in enumerate(list(rows)+[False]*6):
        if r:
            if s is None:s=i
            gap=0;last=i
        elif s is not None:
            gap+=1
            if gap>4:
                if last-s>best[1]-best[0]:best=(s,last)
                s=None
    y0,y1=best; sub=a[y0:y1+1]
    cols=np.where((sub.mean(axis=(0,2))>14))[0]; x0,x1=cols[0],cols[-1]
    c=im.crop((x0+2,y0+2,x1-1,y1-1)); n=os.path.splitext(f)[0]+".jpg"
    c.save(os.path.join(dst,n),quality=93); print(f,im.size,"->",c.size)
