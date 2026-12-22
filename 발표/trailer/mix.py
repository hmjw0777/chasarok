# 트레일러 소리: 받은 음악(Suno trailer_1)을 원래 빠르기 그대로 박자 자리에서 잘라 잇고, 효과음을 화면 박자에 맞춰 얹는다.
# 쓰는 법: python3 mix.py 나갈파일.wav 음악.wav   (불씨 · 오랏줄 · 일갈 · 적패지 소리는 게임의 assets/sfx 것을 쓴다)
#  음악 대신 _m.npy(앞서 잘라 이은 음악, 맨 끝 줄이 저장한다)를 주면 음악은 그대로 두고 효과음만 다시 얹는다
import subprocess, numpy as np, sys, wave
SR=48000; BEAT=60/132; A='/home/user/chasarok/chasarok/assets/'
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').reshape(-1,2).astype(float).copy()
b=lambda n:n*BEAT
N=int(30*SR); music=np.zeros((N,2)); fx=np.zeros((N,2))
def put(dst,x,t,g=1.,fi=.004,fo=.02,dur=None):
    x=x[:int(dur*SR)] if dur else x; x=x.copy(); a=max(1,int(fi*SR)); z=max(1,int(fo*SR)); x[:a]*=np.linspace(0,1,a)[:,None]; x[-z:]*=(np.cos(np.linspace(0,np.pi/2,z))**1.3)[:,None]
    i=int(round(t*SR)); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i); dst[i:i+n]+=x[:n]*g
# (놓을 박, 음악 속 타격 자리(초), 당기는 ms). 잇는 자리는 모두 새 타격 바로 앞이다.
# 첫 북만 제때 치고 뒤는 40ms쯤 늦게 치는 연주라, 둘째 줄(여덟째 칸)부터 당겨 화면 박자에 맞춘다
CUTS=[(0,.42,0),(4,2.279,-14),(22,22.265,-24),(30,38.65,2),(34,40.47,-6)]; END=54
CUT=not sys.argv[2].endswith('.npy'); M=load(sys.argv[2]) if CUT else None; PRE=.014   # 타격 14ms 앞에서 자른다
at=[b(q)-PRE+.006+o/1000 for q,_,o in CUTS]+[b(END)]
for k,(q,src,o) in enumerate(CUTS if CUT else []): put(music,M[int((src-PRE)*SR):],at[k],1.,.008,.010,at[k+1]-at[k]+.008)
if CUT: put(music,M[int((51.365-PRE)*SR):],b(57)-PRE+.006,1.12,.006,.5)
else: music=np.load(sys.argv[2]).astype(float)
S={k:load(A+f'sfx/{k}.mp3') for k in ['awaken','clang','drum','gong','hit','fire','ember','rope','shout_in','shout','seal_open','seal']}
def noise(d,lo,hi,seed=1):
    r=np.random.default_rng(seed); n=int(d*SR); X=np.fft.rfft(r.standard_normal((n,2)),axis=0); f=np.fft.rfftfreq(n,1/SR)[:,None]; X*=np.exp(-((np.log(np.maximum(f,1))-np.log((lo*hi)**.5))/(np.log(hi/lo)/2))**2); y=np.fft.irfft(X,n,axis=0); return y/np.abs(y).max()
def whoosh(t,d=.42,g=.22,lo=300,hi=3800,seed=3): y=noise(d,lo,hi,seed); put(fx,y*(np.sin(np.linspace(0,np.pi,len(y)))**2.2)[:,None],t,g)
for w in [6,16,22,30]: whoosh(b(w)-.2,g=.2,seed=w)                                                    # 붓질
for i in range(8): put(fx,noise(.045,1800,5200,20+i)*np.exp(-np.linspace(0,6,int(.045*SR)))[:,None],b(12)+.04+i*.095,.26)   # 구르는 주사위
put(fx,S['hit'],b(14)+.05,.62)                                                                          # 성공 도장
put(fx,S['clang'],b(19)-.01,.8); put(fx,S['drum'],b(19),.6)                                             # 거짓말에 증거를 댄다
whoosh(b(31)-.16,.26,.3,500,5200,31); put(fx,S['hit'],b(31),.8); put(fx,S['hit'],b(30)+1.44,.34)      # 첫 공격 · 되받는 넋
for q in [34,38,42,46]: put(fx,S['awaken'],b(q),.42,dur=1.1,fo=.45)                                     # 기술 컷인
put(fx,S['ember'],b(46)+.12,.75)
put(fx,S['rope'],b(36.5)-.02,1.15); put(fx,S['hit'],b(36.5)+.06,.5)
# 사령의 일갈: 이름이 찍힐 때 한 번 치고, 숨이 차오르다가, 파동이 터지는 순간 고함 (shout_in 은 1.35초짜리라 가운데 조용한 0.3초를 건너뛴다)
cut=lambda n,a,z:S[n][int(a*SR):int(z*SR)]; ride=lambda n,ts,gs:S[n]*np.interp(np.arange(len(S[n]))/SR,ts,gs)[:,None]   # ride: 소리 안에서 크기를 바꾼다
put(fx,cut('shout_in',.31,.62),b(38)+.42,.8,.01,.09); put(fx,cut('shout_in',.80,1.40),b(40.5)-.55,1.2,.09,.03); put(fx,S['shout'],b(40.5)+.004,.82,.001,.40,1.02)
# 적패지: 종이가 펼쳐지다 이름이 찍히고(파일의 0.335초), 사슬이 감기다 화면이 튀는 순간 철컥 잠긴다(0.372초). 감기는 소리는 음악에 묻혀 거의 두 배로 키운다
put(fx,ride('seal_open',[0,.30,.33],[.9,.9,.7]),b(42)+.11,1.,.004,.35,1.0); put(fx,ride('seal',[0,.33,.365],[1.9,1.9,1.]),b(44.5)+.04-.372,1.,.004,.30,1.05)
put(fx,S['fire'],b(48.5)-.02,1.5,fo=.4)
put(fx,S['gong'],b(50),.5,dur=1.7,fo=.5); put(fx,S['drum'],b(50),.7)
put(fx,S['drum'],b(54),1.0)                                                                             # 뚝
# 불이 번지는 동안 음악을 조금 눌러 '화르륵'이 들리게 한다
duck=np.ones(N); i,j=int(b(48.5)*SR),int(b(50)*SR); duck[i:j]=.72; k=int(.03*SR); duck=np.convolve(np.pad(duck,k,mode='edge'),np.ones(2*k+1)/(2*k+1),'valid')
if CUT: music*=duck[:N,None]
# 멈추는 자리: 음악은 54박에서 끊고(짧게 사그라듦) 57박까지 비운다
i=int((b(54)-.012)*SR); n=int(.03*SR)
if CUT: music[i:i+n]*=np.linspace(1,0,n)[:,None]; music[i+n:int((b(57)-PRE)*SR)]=0
out=music*.86+fx*.9; pk=np.abs(out).max()
thr=.8; m=np.abs(out)>thr; out[m]=np.sign(out[m])*(thr+(1-thr)*np.tanh((np.abs(out[m])-thr)/(1-thr)))   # 튀는 끝만 부드럽게 누른다
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out*.97,-1,1)*32767).astype('<i2').tobytes()); w.close(); print('섞기 전 최고 %.2f · 눌린 표본 %.3f%%'%(pk,100*m.mean()))
np.save('/tmp/claude-0/s/300147864268/scratchpad/tr/_m.npy',music.astype('f4')); np.save('/tmp/claude-0/s/300147864268/scratchpad/tr/_f.npy',fx.astype('f4'))
