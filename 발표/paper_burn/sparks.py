# 불티와 재 조각: 타는 가장자리에서 떨어져 불길을 타고 오른다
rg=np.random.default_rng(77); from tl import *
Tf=np.load('w/T.npy'); UV=np.load('w/UV.npy'); PT=[]; OUT=[]
def wind(n,x,y):
    i=min(max(int(y/K/2),0),gh//2-1); j=min(max(int(x/K/2),0),gw//2-1); return UV[min(n,N-1),i,j]*K*60
ys=rg.integers(0,H,(N,9000)); xs=rg.integers(0,W,(N,9000))
for n in range(N):
    t=n/FPS; R=radius(t); L=[]
    if t>.22:
        c=np.abs(Tf[ys[n],xs[n]]-R)<9; cx,cy=xs[n][c],ys[n][c]
        k=min(len(cx),rg.poisson(min(7.,1.2+len(cx)*.075)))
        for i in range(k):
            fl=rg.random()<.10*(t<2.9)
            PT.append(dict(f=fl,x=float(cx[i]),y=float(cy[i]),u=rg.normal(0,70),v=-rg.uniform(60,260),a=0.,l=rg.uniform(.45,1.25),s=rg.choice([1,2,2,3]) if not fl else rg.uniform(3,8),b=rg.uniform(.5,1.25),r=rg.uniform(0,6.28),w=rg.normal(0,7),p=rg.uniform(0,6.28),sh=rg.uniform(.45,1.,7)))
        if t<.55:
            for i in range(rg.poisson(1.1)): PT.append(dict(f=False,x=W/2+rg.normal(0,8),y=H/2+rg.normal(0,6),u=rg.normal(0,150),v=-rg.uniform(80,330),a=0.,l=rg.uniform(.3,.8),s=2,b=1.1,r=0,w=0,p=0,sh=None))
    q=[]
    for p in PT:
        w=wind(n,p['x'],p['y']); g=1/60; k=.09 if not p['f'] else .055
        p['u']+=(w[0]*.9-p['u'])*k+rg.normal(0,26); p['v']+=(w[1]*.95-75-p['v'])*k+rg.normal(0,20)
        ox,oy=p['x'],p['y']; p['x']+=p['u']*g; p['y']+=p['v']*g; p['a']+=g; e=p['a']/p['l']
        end=float(np.clip((DUR-.10-t)/.45,0,1))          # 끝나기 전에 모두 사라진다
        if e>=1 or end<=0 or not(-20<p['x']<W+20 and -20<p['y']<H+20): continue
        q.append(p)
        if p['f']:
            p['r']+=p['w']*g; a=np.linspace(0,6.283,7,endpoint=False)+p['r']; sq=.35+.65*abs(np.cos(p['p']+p['a']*6)); z=p['s']*p['sh']*(1-e**3)*min(1,end*1.5)
            L.append(('f',np.stack([p['x']+np.cos(a)*z,p['y']+np.sin(a)*z*sq],1).astype(np.float32),max(0,1-e*1.5)*p['b']*end))
        else:
            b=p['b']*(1-e)**.8*(.7+.3*np.sin(p['p']+p['a']*38))*end; L.append(('s',ox-p['u']*g*.5,oy-p['v']*g*.5,p['x'],p['y'],b,p['s'],1.25-.95*e))
    PT=q; OUT.append(L)
print('불티',sum(len(l) for l in OUT)//N,'개씩'); o=np.empty(N,dtype=object)
for i,l in enumerate(OUT): o[i]=l
np.save('w/SP.npy',o,allow_pickle=True)
