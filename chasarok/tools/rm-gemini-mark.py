# Gemini 그림 오른쪽 아래의 표시(✦)를 찾아 둘레 색으로 메운다. 그림 파일을 제자리에서 고친다.
# 실행: python tools/rm-gemini-mark.py <그림.webp> ...   (pip install opencv-python-headless 필요)
# 1024×576 · 1280×720 · 1600×900 은 표시 자리를 알고 있고, 그 둘레에서 모양을 맞춰 정확한 자리를 찾는다.
# 다른 크기의 그림은 GUESS 에 (중심 x, 중심 y, 크기)를 더한다. 투명 바탕(배경 뺀 인물)은 대개 표시가 이미 잘려 나가 있다.
import sys, numpy as np, cv2
from PIL import Image
import os
T = np.asarray(Image.open(os.path.join(os.path.dirname(__file__), 'gemini-mark.png'))).astype(np.float32) / 255
GUESS = {(1024,576):(978,530,31), (1152,864):(1030,745,40), (1024,1024):(903,903,45), (1280,720):(1261,684,38), (1600,900):(1527,827,37), (1344,756):(1224,636,62)}
def locate(g, cx, cy, s0):
    best=(-1,)
    for s in range(int(s0*0.8), int(s0*1.25)+1):
        t = cv2.resize(T, (s, s), interpolation=cv2.INTER_AREA)
        x0, y0 = max(0, cx - s//2 - 25), max(0, cy - s//2 - 25)
        reg = g[y0:y0+s+50, x0:x0+s+50]
        if reg.shape[0] < s or reg.shape[1] < s: continue
        hp = reg - cv2.GaussianBlur(reg, (0,0), 5)
        r = cv2.matchTemplate(np.ascontiguousarray(hp), t, cv2.TM_CCOEFF_NORMED)
        _, mv, _, ml = cv2.minMaxLoc(r)
        if mv > best[0]: best = (mv, s, x0+ml[0], y0+ml[1])
    return best
def fix(src, dst):
    pil = Image.open(src).convert('RGB'); im = np.asarray(pil).copy()
    h, w = im.shape[:2]
    cx, cy, s0 = GUESS[(w, h)]
    sc, s, x, y = locate(im.astype(np.float32).mean(2), cx, cy, s0)
    if sc < 0.6: s = s0 if (w,h)!=(1024,576) else 31; x, y = cx - s//2, cy - s//2   # 같은 크기 그림은 표시 자리가 같다
    t = cv2.resize(T, (s, s), interpolation=cv2.INTER_AREA)
    m = np.zeros((h, w), np.uint8)
    sub = (t > t.max()*0.08).astype(np.uint8)*255
    hh, ww = min(s, h-y), min(s, w-x)
    m[y:y+hh, x:x+ww] = sub[:hh, :ww]
    m = cv2.dilate(m, np.ones((3,3),np.uint8), iterations=2)
    out = cv2.inpaint(im[..., ::-1], m, 4, cv2.INPAINT_TELEA)[..., ::-1]
    Image.fromarray(out).save(dst, quality=90, method=6)
    return round(sc,2), s, (x+s//2, y+s//2)
for f in sys.argv[1:]:
    print(f, fix(f, f))  # 제자리에 덮어쓴다
