import numpy as np, cv2
W,H=1920,1080
def noise(w,h,cell,seed):
    """부드러운 무작위 결 (평균 0, 표준편차 1)"""
    r=np.random.default_rng(seed); gw,gh=int(np.ceil(w/cell))+4,int(np.ceil(h/cell))+4
    g=r.standard_normal((gh,gw)).astype(np.float32); big=cv2.resize(g,(int(gw*cell),int(gh*cell)),interpolation=cv2.INTER_CUBIC)
    o=int(cell*1.5); n=big[o:o+h,o:o+w]; return (n-n.mean())/(n.std()+1e-9)
def sstep(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def lin(a): return np.power(np.clip(a,0,1),2.2,dtype=np.float32)
def dis(a): return np.power(np.clip(a,0,1),1/2.2,dtype=np.float32)
def load(f):
    im=cv2.imread(f,cv2.IMREAD_COLOR)[:,:,::-1].astype(np.float32)/255; return im
def save(f,a): cv2.imwrite(f,(np.clip(a,0,1)*255+.5).astype(np.uint8)[:,:,::-1])
