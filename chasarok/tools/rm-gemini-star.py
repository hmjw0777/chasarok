# Gemini 반짝이 표시(✦, 1344×756 그림 오른쪽 아래)를 모양대로 찾아 둘레 색으로 메운다 (도트 그림용 · 무늬를 덜 번지게)
# 실행: python tools/rm-gemini-star.py <원본> <저장.png>   (opencv-python-headless 필요)
import sys, numpy as np, cv2
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).copy()
cx, cy, R = 1224, 636, 38
g = im.astype(np.float32).mean(2); med = cv2.medianBlur(im, 31).astype(np.float32).mean(2)
yy, xx = np.mgrid[0:im.shape[0], 0:im.shape[1]]
star = (np.abs(xx - cx) ** 0.5 + np.abs(yy - cy) ** 0.5) <= R ** 0.5
m = (star & (np.abs(g - med) > 4)).astype(np.uint8) * 255
m = cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=3)
Image.fromarray(cv2.inpaint(im[..., ::-1], m, 6, cv2.INPAINT_TELEA)[..., ::-1]).save(sys.argv[2])
