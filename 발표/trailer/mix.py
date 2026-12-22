# 트레일러 소리: 배경음 + 효과음을 박자 격자에 맞춰 섞는다. 음악이 오면 MUSIC 만 바꾼다.
import subprocess, numpy as np, sys
SR=48000; BEAT=60/96; A='/home/user/chasarok/chasarok/assets/'
def load(p,af=None):
    c=['ffmpeg','-v','error','-i',p]+(['-af',af] if af else [])+['-ac','2','-ar',str(SR),'-f','f32le','-']; return np.frombuffer(subprocess.run(c,capture_output=True).stdout,'f4').reshape(-1,2).copy()
def onset(x,hop=480):
    m=x.mean(1); n=1024; k=(len(m)-n)//hop; S=np.log1p(20*np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(m,n)[::hop][:k]*np.hanning(n),axis=1))); o=np.maximum(0,np.diff(S,axis=0)).sum(1); return np.maximum(0,o-np.convolve(o,np.ones(60)/60,'same')),SR/hop
def phase(x,t0,t1,beat):   # t0~t1 사이에서 박 격자에 가장 잘 맞는 시작 자리
    o,fr=onset(x); best=(0,0)
    for s in np.arange(t0,t1,.01):
        idx=((s+np.arange(0,24)*beat)*fr).astype(int); idx=idx[idx<len(o)-2]; w=np.where(np.arange(len(idx))%4==0,1.6,1.); v=(np.maximum(o[idx],np.maximum(o[idx+1],o[idx-1]))*w).sum()/w.sum()
        if v>best[0]: best=(v,s)
    return best[1]
out=np.zeros((int(30*SR),2),'f4')
def put(x,t,g=1.,fi=.004,fo=.02,dur=None):
    x=x[:int(dur*SR)] if dur else x; x=x.copy(); a=int(fi*SR); b=int(fo*SR); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; i=int(t*SR); n=min(len(x),len(out)-i); out[i:i+n]+=x[:n]*g
S={k:load(A+f'sfx/{k}.mp3') for k in ['awaken','clang','drum','gong','hit','victory']}
b=lambda n:n*BEAT
if len(sys.argv)>2:   # 받은 음악 하나로: mix.py 나갈파일 음악 시작초
    m=load(sys.argv[2]); st=float(sys.argv[3]); put(m[int(st*SR):],0,1.0,.01,.012,b(42)); print('음악',sys.argv[2],st)
else:
    u=load(A+'bgm/under.mp3'); put(u[int(52*SR):],0,.95,1.2,1.2,b(16)+.3)
    c=load(A+'bgm/battle.mp3','atempo=%.5f'%(96/88.33)); s=phase(c,30/ (96/88.33),36/(96/88.33),BEAT); print('전투 음악 시작 자리 %.2f초'%s); put(c[int(s*SR):],b(16),1.05,.01,.012,b(26))
def noise(d,lo,hi,seed=1):
    r=np.random.default_rng(seed); n=int(d*SR); X=np.fft.rfft(r.standard_normal((n,2)),axis=0); f=np.fft.rfftfreq(n,1/SR)[:,None]; X*=np.exp(-((np.log(np.maximum(f,1))-np.log((lo*hi)**.5))/(np.log(hi/lo)/2))**2); y=np.fft.irfft(X,n,axis=0); return (y/np.abs(y).max()).astype('f4')
def whoosh(t,d=.42,g=.22,lo=300,hi=3800,seed=3):
    y=noise(d,lo,hi,seed); e=np.sin(np.linspace(0,np.pi,len(y)))**2.2; put(y*e[:,None],t,g)
put(S['drum'],b(.5)+.05,1.0); put(S['drum'],b(1.45),.75)
for w in [4,12,16,22]: whoosh(b(w)-.2,seed=w); put(S['drum'],b(w)+.1,.6)
for i in range(6): put(noise(.045,1800,5200,20+i)*np.exp(-np.linspace(0,6,int(.045*SR)))[:,None],b(8)+.06+i*.085,.30)
put(S['hit'],b(10)+.34,.75)
put(S['clang'],b(12)+.96,.95); put(S['drum'],b(12)+.98,.8)
for q in [16,18,19,20,21]: put(S['drum'],b(q),.45)
put(S['hit'],b(22)+.22,.85)
for q in [24,28,32,36]: put(S['awaken'],b(q),.62,dur=1.9); put(S['drum'],b(q),.95)
whoosh(b(26.25)+.02,.34,.34,500,5200,31); put(S['hit'],b(26.25)+.16,.6)
put(S['hit'],b(30.25)+.06,.85); put(S['drum'],b(30.25)+.06,.8)
whoosh(b(34.25),.5,.3,400,4200,37); put(S['hit'],b(34.25)+.12,.75)
fire=noise(1.1,60,900,41)*np.minimum(1,np.linspace(0,9,int(1.1*SR)))[:,None]*np.linspace(1,.35,int(1.1*SR))[:,None]; cr=np.zeros_like(fire); r=np.random.default_rng(5)
for k in range(70): i=int(r.random()*(len(cr)-900)); cr[i:i+700]+=noise(700/SR,1500,7000,100+k)[:700]*np.exp(-np.linspace(0,9,700))[:,None]*r.random()*.8
put(fire*.62+cr*.55,b(38.5),.62)
put(S['gong'],b(40),.8,dur=1.25); put(S['drum'],b(40),1.0); put(S['hit'],b(40)+.18,.5)
out[int(b(42)*SR):int(b(44)*SR)]*=np.r_[np.linspace(1,0,480),np.zeros(int(b(44)*SR)-int(b(42)*SR)-480)][:,None]
put(S['drum'],b(42),.9)
put(S['gong'],b(44),1.15,fo=.25); put(S['drum'],b(44),1.0); put(S['victory'],b(44)+.05,.0)
import wave
pk=np.abs(out).max(); out=np.tanh(out*1.15)/np.tanh(1.15*max(1,pk))*.97 if pk>1 else out
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes()); w.close(); print('최고 %.2f'%pk)
