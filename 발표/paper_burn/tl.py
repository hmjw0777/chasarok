# 시간표: 누르는 순간이 0초
import numpy as np
FPS=60; DUR=4.4; N=int(DUR*FPS)
W0=46.; T0=.40; TM=float(np.load('w/T.npy').max()); TEND=3.72; PW=1.62; V0=62.
def radius(t):
    if t<T0: return -W0*(1-t/T0)
    s=t-T0; L=TEND-T0; return V0*s+(TM-V0*L)*(s/L)**PW
BUOY,VORT,COOLM,COOLA=.44,.32,.955,.0165
if __name__=='__main__': print([(round(float(t),1),round(radius(t))) for t in np.arange(0,4.41,.4)])
