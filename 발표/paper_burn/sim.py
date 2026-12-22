# 불꽃 계산: 타는 가장자리에서 뜨거운 공기가 솟고, 소용돌이치며 식는다. 화면의 1/3 크기로 계산한다
import time,sys; from util import *
from tl import *
K=3; gw,gh=W//K,H//K; px,py=64,36; GW,GH=gw+2*px,gh+2*py
T=np.load('w/T.npy'); Ts=cv2.resize(T,(gw,gh),interpolation=cv2.INTER_AREA); Ts=cv2.copyMakeBorder(Ts,py,py,px,px,cv2.BORDER_CONSTANT,value=1e6)
X,Y=np.meshgrid(np.arange(GW,dtype=np.float32),np.arange(GH,dtype=np.float32))
kx=np.fft.rfftfreq(GW)*2*np.pi; ky=np.fft.fftfreq(GH)*2*np.pi; k2=(kx[None]**2+ky[:,None]**2); k2[0,0]=1
def project(u,v):
    U,V=np.fft.rfft2(u),np.fft.rfft2(v); D=(1j*kx[None]*U+1j*ky[:,None]*V)/-k2
    return np.fft.irfft2(U-1j*kx[None]*D,s=(GH,GW)).astype(np.float32),np.fft.irfft2(V-1j*ky[:,None]*D,s=(GH,GW)).astype(np.float32)
def adv(a,u,v,m=cv2.INTER_CUBIC): return cv2.remap(a,X-u,Y-v,m,borderMode=cv2.BORDER_REPLICATE)
class Flick:   # 시간에 따라 바뀌는 결
    def __init__(s,cell,period,seed,n=80): s.a=[noise(GW,GH,cell,seed*1000+i) for i in range(n)]; s.p=period
    def at(s,t): f=t/s.p; i=int(f); f-=i; f=f*f*(3-2*f); n=len(s.a); q=s.a[i%n]*(1-f)+s.a[(i+1)%n]*f; return q/np.sqrt((1-f)**2+f**2)
fa,fb=Flick(32,.24,1,30),Flick(11,.09,2,70); ca,cb=Flick(46,.22,3,30),Flick(17,.10,4,60)
damp=np.minimum(np.minimum(X,GW-1-X)/px,np.minimum(Y,GH-1-Y)/py); damp=np.clip(damp*1.2,0,1)**.25
u=np.zeros((GH,GW),np.float32); v=u.copy(); th=u.copy(); sm=u.copy(); 
TH=np.zeros((N,gh,gw),np.float16); SM=np.zeros((N,gh,gw),np.float16); UV=np.zeros((N,gh//2,gw//2,2),np.float16); t0=time.time()
for n in range(N):
    t=n/FPS; R=radius(t); d=Ts-R      # d<0 이면 이미 탔다
    band=sstep(-14,-2,d)*sstep(20,3,d)*(n>1); fl=sstep(-.15,1.25,.85*fa.at(t)+.5*fb.at(t)); src=band*(.06+1.02*fl)
    if t<.62: src=np.maximum(src,.95*np.exp(-(((X-GW/2)/5)**2+((Y-GH/2)/4)**2))*min(1,t/.1)*sstep(.62,.40,t))     # 처음 붙는 불
    th=np.maximum(th,src); sm=np.maximum(sm,band*.8)
    # 솟는 힘 · 흔들리는 바람 · 소용돌이
    v-=BUOY*th; p=ca.at(t)*46*.055+cb.at(t)*17*.05; w=np.clip(th*1.6,0,1); u+=np.gradient(p,axis=0).astype(np.float32)*w; v-=np.gradient(p,axis=1).astype(np.float32)*w
    om=np.gradient(v,axis=1)-np.gradient(u,axis=0); a=np.abs(om); gx=np.gradient(a,axis=1); gy=np.gradient(a,axis=0); m=np.sqrt(gx*gx+gy*gy)+1e-4
    u+=(VORT*gy/m*om).astype(np.float32); v-=(VORT*gx/m*om).astype(np.float32)
    u*=damp*.985; v*=damp*.985; u,v=project(u,v); u,v=adv(u,u,v),adv(v,u,v)
    th=np.clip(adv(th,u,v),0,1.4); th=np.maximum(th*COOLM-COOLA,0); sm=np.clip(adv(sm,u,v,cv2.INTER_LINEAR),0,1)*.982
    s=np.s_[py:py+gh,px:px+gw]; TH[n]=th[s]; SM[n]=sm[s]; UV[n,...,0]=cv2.resize(u[s],(gw//2,gh//2)); UV[n,...,1]=cv2.resize(v[s],(gw//2,gh//2))
print(f'{time.time()-t0:.1f}초, 가장 빠른 속도 {np.abs(UV).max()*K:.0f}px/장, 뜨거운 곳 {[(n,round(float((TH[n]>.3).mean()*100),1)) for n in range(0,N,30)]}'); np.save('w/TH.npy',TH); np.save('w/SM.npy',SM); np.save('w/UV.npy',UV)
exec(open('sparks.py').read())
