# 한 장씩 그리기: 첫 화면(표지) 위에 종이를 덮고, 타는 가장자리 · 불꽃 · 불티 · 연기를 얹는다
import sys,os; from util import *
from tl import *
K=3; C=np.array
T=np.load('w/T.npy'); cover=lin(load('cover.png')); paper=lin(load('paper.png')); char=lin(load('char.png')) if os.path.exists('char.png') else None
rag=T+7*noise(W,H,30,201)+4.2*noise(W,H,12,202)+1.7*noise(W,H,5,203)+.8*noise(W,H,2.4,204)      # 부스러진 테두리
gy,gx=np.gradient(cv2.GaussianBlur(T,(0,0),5)); gm=np.sqrt(gx*gx+gy*gy)+1e-3; nx,ny=(gx/gm).astype(np.float32),(gy/gm).astype(np.float32)
wid=np.clip(1+.24*noise(W,H,140,211)+.2*noise(W,H,40,212),.55,1.8).astype(np.float32)
det=np.clip(1+.5*noise(W,H,3.2,221)+.45*noise(W,H,8,222)+.3*noise(W,H,22,223),.15,3).astype(np.float32)
ash=sstep(1.1,2.3,noise(W,H,7,224)+.6*noise(W,H,2.6,225)).astype(np.float32)
speck=(noise(W,H,4.2,231)+.6*noise(W,H,11,232)).astype(np.float32)
fl=[noise(W,H,34,300+i)*.7+noise(W,H,11,500+i)*.5 for i in range(28)]           # 불씨가 일렁이는 결
TH=np.load('w/TH.npy',mmap_mode='r'); SM=np.load('w/SM.npy',mmap_mode='r'); SP=np.load('w/SP.npy',allow_pickle=True) if os.path.exists('w/SP.npy') else None
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
up=lambda a,m=cv2.INTER_CUBIC: cv2.resize(np.asarray(a,np.float32),(W,H),interpolation=m)
def blur(a,s,k): h=cv2.resize(a,(W//k,H//k),interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(h,(0,0),s/k),(W,H),interpolation=cv2.INTER_LINEAR)
def draw(n):
    t=n/FPS; R=radius(t)
    if n==0: return dis(paper)
    d=(rag-R).astype(np.float32); u=d/(1+(wid-1)*sstep(.5,1.5,t)); A=np.clip(d*.75+.5,0,1)                          # A: 종이가 남은 자리
    f=t/.13; i=int(f); f-=i; f=f*f*(3-2*f); q=fl[i%28]*(1-f)+fl[(i+1)%28]*f
    # 종이: 누렇게 익고 → 갈색 → 까맣게
    ap=sstep(0,.22,t); b1=sstep(185,46,u)*ap; b2=sstep(92,30,u+4.5*(det-1))*ap; b3=sstep(46,15,u+4*(det-1))*sstep(.06,.34,t); lum=paper.mean(2,keepdims=True)/.35
    P=paper*(1-b1[...,None]*C([.36,.60,.82],np.float32)); P=P*(1-b2[...,None])+C([.070,.026,.0085],np.float32)*(.5+.6*lum)*det[...,None]**.6*b2[...,None]
    ch=(C([.0070,.0056,.0050],np.float32)*det[...,None]**1.2+ash[...,None]*.030) if char is None else char
    P=P*(1-b3[...,None])+ch*b3[...,None]
    curl=np.exp(-np.maximum(u,0)/30)*(d>0); P*=(1+.75*curl*(nx*-.45+ny*-.89))[...,None]     # 말려 올라간 결
    # 구멍 속 첫 화면: 종이 그림자가 드리운다
    a4=cv2.resize(A,(W//4,H//4),interpolation=cv2.INTER_AREA); sh=cv2.warpAffine(a4,np.float32([[1,0,1.5],[0,1,5]]),(W//4,H//4),borderMode=cv2.BORDER_REPLICATE)
    s1=cv2.resize(cv2.GaussianBlur(sh,(0,0),4),(W,H)); s2=cv2.resize(cv2.GaussianBlur(a4,(0,0),22),(W,H)); CV=cover*(1-s1[...,None]*C([.56,.63,.70],np.float32))*(1-s2[...,None]*C([.38,.46,.54],np.float32))
    base=CV*(1-A[...,None])+P*A[...,None]
    th=up(TH[n]); sm=np.clip(up(SM[n],cv2.INTER_LINEAR),0,1)
    # 불씨: 가장자리의 달아오른 줄 + 까맣게 탄 자리에 남은 불씨
    on=sstep(.10,.42,t); hot=np.exp(-((d-1.2)/3.0)**2)*np.clip(.62+.85*q,.05,2.4)*1.35+np.exp(-np.maximum(d,0)/8)*(d>0)*np.clip(.10+.5*q,0,1.6)*.6
    hot=(hot+sstep(1.75,2.6,speck+.75*q)*sstep(40,5,u)*(d>0)*1.1)*on
    if t<.5: hot+=np.exp(-(((XX-W/2)/11)**2+((YY-H/2)/9)**2))*sstep(0,.07,t)*sstep(.5,.3,t)*1.5
    # 불꽃: 붉은 가장자리 → 주황 → 노란 속
    fr=sstep(.07,1.0,th); E=np.dstack([3.4*fr**1.05,1.28*fr**1.75,.17*fr**3.4]); oc=sstep(.09,.42,th)[...,None]; base=base*(1-oc*C([.12,.58,.93],np.float32))*(1-.55*sstep(.4,.95,th))[...,None]
    sa=((1-np.exp(-np.maximum(sm-.10,0)*.62))*.40)[...,None]; base=base*(1-sa)+C([.050,.042,.037],np.float32)*sa
    E=E+hot[...,None]*C([2.7,.50,.035],np.float32)
    if SP is not None: fk,fm,g=spark(n); base=base*(1-fm)+fk; E=E+g
    g1=blur(np.minimum(E,3),6,2); g2=blur(np.minimum(E,3),26,4); g3=blur(np.minimum(E,3),120,8)
    base=base*(1+g3*C([.95,.50,.18],np.float32)); E=E+.20*g1+.15*g2+.055*g3
    out=1-(1-np.clip(base,0,1))*np.exp(-E); return dis(out)
def spark(n):
    im=np.zeros((H,W,3),np.float32); fk=np.zeros((H,W,3),np.float32); fm=np.zeros((H,W,1),np.float32)
    for p in SP[n]:
        if p[0]=='s':
            _,x0,y0,x1,y1,b,w,c=p; cv2.line(im,(int(x0*16),int(y0*16)),(int(x1*16),int(y1*16)),(float(b*3.6),float(b*c),float(b*c*.16)),int(w),cv2.LINE_AA,4)
        else:
            _,pts,g=p; q=(pts*16).astype(np.int32); cv2.fillPoly(fk,[q],(.010+.0*g,.008,.007),cv2.LINE_AA,4); cv2.fillPoly(fm,[q],1.,cv2.LINE_AA,4)
            if g>.02: cv2.fillPoly(im,[q],(float(1.7*g),float(.30*g),float(.02*g)),cv2.LINE_AA,4)
    if fm.ndim==2: fm=fm[...,None]
    return fk,fm,cv2.GaussianBlur(im,(0,0),.75)*1.3
if __name__=='__main__':
    for n in map(int,sys.argv[1:]): save(f'w/f{n:03d}.png',draw(n))
