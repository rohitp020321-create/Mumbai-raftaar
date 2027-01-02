# hdr.py: read a Radiance .hdr (RLE) into a float32 array, and a quick filmic preview
import numpy as np, re
def read(path):
    b=open(path,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); m=re.match(rb'-Y (\d+) \+X (\d+)',b[i:j]); h,w=int(m[1]),int(m[2]); p=j+1
    out=np.zeros((h,w,4),np.uint8); a=np.frombuffer(b,np.uint8)
    if not(a[p]==2 and a[p+1]==2): return dec(a[p:p+h*w*4].reshape(h,w,4))
    for y in range(h):
        p+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(a[p]); p+=1
                if n>128: out[y,x:x+n-128,c]=a[p]; p+=1; x+=n-128
                else: out[y,x:x+n,c]=a[p:p+n]; p+=n; x+=n
    return dec(out)
def dec(o):
    e=o[...,3:4].astype(np.int32)
    return np.where(e>0,np.ldexp(o[...,:3].astype(np.float32)+.5,e-136),0).astype(np.float32)
def aces(x):
    x=np.maximum(x,0)*.6
    return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
def show(x,exp=1.): return (np.clip(aces(x*exp),0,1)**(1/2.2)*255+.5).astype(np.uint8)
