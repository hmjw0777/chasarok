# 전체를 m 조각으로 나눠 k 번째 조각을 그린다. python3 chunk.py k m
import sys,subprocess,cv2; cv2.setNumThreads(1)
import comp; from comp import *
k,m=int(sys.argv[1]),int(sys.argv[2]); a,b=N*k//m,N*(k+1)//m
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264rgb','-qp','0','-preset','ultrafast','-threads','1',f'w/c{k}.mkv'],stdin=subprocess.PIPE)
for n in range(a,b): p.stdin.write((np.clip(draw(n),0,1)*255+.5).astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); print(k,a,b)
