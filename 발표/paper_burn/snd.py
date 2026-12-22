# 종이가 타는 소리: 작성자가 Suno 로 받아 확정한 불 소리를 이어 붙인다. 불이 커지는 만큼 울림이 커지고, 타는 내내 타닥거린다
import wave,numpy as np,sys
SR=48000; D=5.0; n=int(D*SR); t=np.arange(n)/SR
def rd(f):
    w=wave.open(f); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,w.getnchannels()).astype(np.float64)/32768; assert w.getframerate()==SR; return a if a.shape[1]==2 else np.repeat(a,2,1)
def hp(a,fc): F=np.fft.rfft(a,axis=0); q=np.fft.rfftfreq(len(a),1/SR); return np.fft.irfft(F*(1/np.sqrt(1+(fc/np.maximum(q,1))**4))[:,None],len(a),axis=0)
import os; M=os.environ['SND']+'/'; out=np.zeros((n,2)); B=rd(M+'fireB.wav')
def put(a,at,g,fi=.01,fo=.05):
    a=a.copy(); k=int(fi*SR); a[:k]*=np.linspace(0,1,k)[:,None]**.5; k=int(fo*SR); a[-k:]*=np.linspace(1,0,k)[:,None]**1.5; i=int(at*SR); m=min(len(a),n-i); out[i:i+m]+=a[:m]*g
put(rd(M+'out_fire.wav'),0,.95,.003,.3)                            # 누르자마자 확 붙는다 (게임의 fire)
put(rd(M+'out_ember.wav'),1.50,.86,.06,.3)                         # 타닥타닥 (게임의 ember)
put(hp(B[int(3.22*SR):int(6.1*SR)],160),2.02,3.5,.25,.5)           # 장작이 타닥거리는 구간. 작게 녹음돼 있어 키운다
put(B[int(6.12*SR):int(9.85*SR)],1.02,.40,.4,.4)                   # 불이 커지며 낮게 울린다
out*=np.interp(t,[0,.5,1.2,2.0,3.3,3.9,4.5,4.95,5],[.90,.90,.92,1,1,.85,.40,0,0])[:,None]; out=hp(out,45)
g=float(sys.argv[1]) if len(sys.argv)>1 else 1.; out*=g; print('꼭대기',round(np.abs(out).max(),3)); m=out.mean(1)
F=np.fft.rfft(m); q=np.fft.rfftfreq(n,1/SR); F[(q<2500)|(q>12000)]=0; h=np.fft.irfft(F,n); k=int(.002*SR); e=np.sqrt(np.convolve(h*h,np.ones(k)/k,'same')); w2=int(.05*SR); base=np.array([np.median(e[max(0,i-w2):i+w2]) for i in range(0,n,k)]); ee=e[::k][:len(base)]; pk=(ee>base*3.2)&(ee>.004); on=pk&~np.r_[False,pk[:-1]]; s=SR//4
print('0.25초마다 타닥 수',' '.join(str(on[i//k:(i+s)//k].sum()) for i in range(0,n-s+1,s))); print('0.25초마다 크기  ',' '.join(f'{20*np.log10(np.sqrt((m[i:i+s]**2).mean())+1e-6):.0f}' for i in range(0,n-s+1,s)))
w=wave.open('burn_raw.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes()); w.close()
