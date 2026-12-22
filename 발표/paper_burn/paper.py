# 임시 종이: 게임의 한지(Gemini)에 누런빛 · 얼룩 · 접힌 자국을 입힌다. Gemini 그림을 받으면 paper.png 를 그 그림으로 바꾼다
from util import *
import os; h=load(os.environ['REPO']+'/chasarok/assets/ui/ui_hanji.webp'); t=np.tile(h,(2,2,1))[:H,:W]
L=t.mean(2); base=cv2.GaussianBlur(L,(0,0),40); d=(L/base-1)                      # 섬유 결만
y,x=np.mgrid[0:H,0:W].astype(np.float32); ex=np.minimum(x,W-1-x)/W; ey=np.minimum(y,H-1-y)/H
edge=np.exp(-ex/.05)+np.exp(-ey/.08)
low=.55*noise(W,H,520,3)+.35*noise(W,H,210,4)+.22*noise(W,H,80,5)
age=np.clip(.42+.13*low+.30*edge,0,1)[...,None]
c=(1-age)*np.array([232,206,150],np.float32)/255+age*np.array([176,134,76],np.float32)/255
g=.6*noise(W,H,5,6)+.5*noise(W,H,2.2,7)
c=c*(1+np.clip(d*4.2,-.35,.2)+.012*g)[...,None]
# 물 얼룩: 테두리만 조금 짙다
n=noise(W,H,430,11)*.8+noise(W,H,120,12)*.22
for lv,a,s in ((1.05,.07,.09),(-1.15,.05,.08)):
    ring=np.exp(-((n-lv)/s)**2)*a*np.clip(.5+.7*noise(W,H,90,13),0,1)+sstep(lv,lv+np.sign(lv)*.6,n)*a*.35; c*=1-ring[...,None]*np.array([.55,.8,1.],np.float32)
# 접힌 자국: 한쪽은 밝고 한쪽은 어둡다
def fold(p,q,amp): 
    r=p+2.2*noise(W,H,60,int(q)); return amp*(np.exp(-((r-2)/2.2)**2)-1.15*np.exp(-((r+2)/2.6)**2)-.35*np.exp(-(r/16)**2))
f=fold(x-W*.5,21,.055)+fold(y-H*.5,22,.05)+fold(x-W*.25,23,.03)+fold(x-W*.75,24,.03)
w=noise(W,H,150,31)*.6+noise(W,H,60,32)*.4; gx=cv2.Sobel(w,cv2.CV_32F,1,0,ksize=5); gy=cv2.Sobel(w,cv2.CV_32F,0,1,ksize=5); s=(gx+gy); s/=s.std(); f+=.012*np.clip(s,-3,3)
c*=(1+f)[...,None]; save('paper.png',c)
