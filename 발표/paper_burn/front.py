import ctypes; from util import *
lib=ctypes.CDLL('./fmm.so'); P=ctypes.POINTER(ctypes.c_float)
s=np.exp(.10*noise(W,H,360,101)+.20*noise(W,H,150,102)+.27*noise(W,H,62,103)+.26*noise(W,H,26,104)+.2*noise(W,H,11,105)).astype(np.float32); s/=np.median(s)
T=np.zeros((H,W),np.float32); s=np.ascontiguousarray(s)
lib.march(s.ctypes.data_as(P),T.ctypes.data_as(P),W,H,W//2,H//2,ctypes.c_float(1.3)); 
print('가장 늦게 타는 곳',T.max(),'위 가운데',T[0,W//2],'왼쪽 가운데',T[H//2,0],'모서리',T[0,0],T[0,-1],T[-1,0],T[-1,-1]); np.save('w/T.npy',T)
v=np.zeros((H,W,3),np.float32); 
for k,r in enumerate(np.linspace(.03,1,16)): v[np.abs(T/T.max()-r)<.0035]=(1,.6,.1)
save('w/front.png',v+T[...,None]/T.max()*.4)
