# 전투 연출 그림(Gemini)을 투명 webp 로 만든다.
# 실행: python tools/cut-fx.py <ink|light|color> <원본> <저장 이름.webp> [긴 변 픽셀=900] [표시 지우기: x,y,r]
#   ink   : 흰 바탕 위 먹 그림. 흰 바탕을 빼며 먹의 옅고 짙음을 투명도로 바꾼다(번짐 · 마른 붓 결이 그대로 남는다).
#   light : 검은 바탕 위 불 · 빛 그림. 밝기를 투명도로 바꾼다(어떤 바탕 위에서도 불빛 그대로 보인다).
#   color : 흰 바탕 위 채색 그림(오랏줄 · 부적 · 적패지). tools/cut-white.py 로 처리한다.
#   x,y,r : Gemini 표시(✦) 자리. 그 둘레 색으로 덮는다.
import sys
import numpy as np
from PIL import Image

mode, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
long_side = int(sys.argv[4]) if len(sys.argv) > 4 else 900
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
h, w, _ = im.shape

if len(sys.argv) > 5:  # 표시 지우기
    x0, y0, r0 = map(int, sys.argv[5].split(','))
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot(xx - x0, yy - y0)
    ring = im[(d > r0 + 2) & (d < r0 + 8)]
    im[d <= r0] = np.median(ring, axis=0)

if mode == 'ink':
    # c = a·먹색 + (1-a)·흰색, 먹색은 거의 검정 → a = 1 - 가장 밝은 채널이 아니라 각 채널의 어두운 정도 중 큰 값
    dark = (255 - im) / 255
    a = dark.max(axis=2)
    a = np.clip((a - 0.035) / 0.965, 0, 1)          # 종이 잡티는 완전히 투명하게
    col = 255 - (255 - im) / np.maximum(a, 1e-3)[..., None]
    col = np.clip(col, 0, 255)
elif mode == 'light':
    a = im.max(axis=2) / 255
    a = np.clip((a - 0.03) / 0.97, 0, 1)            # 바탕의 옅은 잡광은 지운다
    col = np.clip(im / np.maximum(im.max(axis=2, keepdims=True) / 255, 1e-3), 0, 255)
else:
    raise SystemExit('color 는 tools/cut-white.py 를 쓴다')

rgba = np.dstack([col, a * 255]).astype(np.uint8)
img = Image.fromarray(rgba, 'RGBA')
bb = Image.fromarray((a > 0.03).astype(np.uint8) * 255).getbbox()
img = img.crop((max(0, bb[0] - 8), max(0, bb[1] - 8), min(w, bb[2] + 8), min(h, bb[3] + 8)))
s = long_side / max(img.size)
if s < 1:
    img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
img.save(out, quality=86, method=6)
print(out, img.size)
