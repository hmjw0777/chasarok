// 도트 판 공통 도구: 밤 색 묶음 · 불빛 (장터 · 대청 · 명부전 · 매복 · 포박 판이 같이 쓴다)
// ================= 밤 도트: 색 묶음 · 빛 =================
// 참고 그림(밤 골목 · 서고 · 횃불 행렬 예시)에서 뽑아 다듬은 24색.
// 그늘은 푸른 기 도는 먹, 빛은 호박·주황, 강조는 주홍, 저승 하늘은 검붉은색.
export const NIGHT = [
  '#07060a', '#100f19', '#1c1a28', '#2a2838', '#3f3d52',   // 밤 그늘 (푸른 먹)
  '#1e151b', '#5c3533',                                    // 따뜻한 그늘
  '#625352', '#7f6f68',                                    // 현무암 · 달빛 받은 돌
  '#7f361b', '#b9511f', '#d7722c', '#f0b358', '#fcd47c', '#fbe7a5',   // 불빛 (어두운 데서 밝은 데로)
  '#824b33', '#985a3a', '#a2755a',                         // 갈옷 · 나무 · 흙
  '#6b1f24', '#b23a26',                                    // 저승 하늘 · 주홍
  '#c8c1c4',                                               // 한지 · 물빛 반짝임
  '#2f3a5c', '#4f5f8a',                                    // 쪽빛 · 밤 물
  '#4a3a22'                                                // 그늘진 볏짚 · 마른 풀
];

// 아무 색이나 가장 가까운 묶음 색으로 바꾸는 표 (빨강·초록·파랑 각 5비트 → 색)
export function paletteLUT(hexes = NIGHT) {
  const cols = hexes.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const lut = new Uint32Array(32768);
  for (let k = 0; k < 32768; k++) {
    const r = ((k >> 10) & 31) * 8 + 4, g = ((k >> 5) & 31) * 8 + 4, b = (k & 31) * 8 + 4;
    let best = 0, bd = 1e9;
    cols.forEach(([cr, cg, cb], i) => {
      const dr = r - cr, dg = g - cg, db = b - cb;
      const dd = 3 * dr * dr + 4 * dg * dg + 2 * db * db;
      if (dd < bd) { bd = dd; best = i; }
    });
    const [cr, cg, cb] = cols[best];
    lut[k] = (255 << 24) | (cb << 16) | (cg << 8) | cr;   // ImageData 를 32비트로 볼 때의 순서
  }
  return lut;
}

// 4×4 바둑 무늬 문턱 (빛이 단계로 끊기는 경계를 점무늬로 섞는다)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.47);
const STEPS = [[0.2, 0.2], [0.4, 0.36], [0.62, 0.56], [0.86, 0.78], [1.05, 1], [9, 1.12]];

// 다 그린 판에 어둠을 깔고 불빛만 밝힌 뒤 묶음 색으로 맞춘다.
// lights: [{ x, y, r, i, warm, sq }]  sq 는 세로를 얼마나 눌러 납작한 빛으로 할지 (1.4 면 옆으로 퍼진 빛)
export function lightPass(g, w, h, lights, lut, ambient = 0.28) {
  const img = g.getImageData(0, 0, w, h);
  const px = img.data, out = new Uint32Array(px.buffer);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let L = ambient, W = 0;
      for (const l of lights) {
        const dx = x - l.x, dy = (y - l.y) * (l.sq || 1);
        const dd = dx * dx + dy * dy;
        if (dd >= l.r * l.r) continue;
        let t = 1 - Math.sqrt(dd) / l.r; t *= t;
        L += l.i * t; W += (l.warm || 0) * t;
      }
      L += BAYER[(y & 3) * 4 + (x & 3)] * 0.16;
      let q = 1;
      for (const [lim, v] of STEPS) if (L < lim) { q = v; break; }
      W = Math.min(1, W);
      const i = (y * w + x) * 4;
      let r = px[i] * q * (1 + 0.26 * W), gg = px[i + 1] * q * (1 + 0.06 * W), b = px[i + 2] * q * (1 - 0.3 * W);
      if (q < 0.4) { r *= 0.85; b = b * 1.3 + 6; gg *= 0.95; }    // 어두운 데는 달빛처럼 푸르게
      r = r > 255 ? 255 : r; gg = gg > 255 ? 255 : gg; b = b > 255 ? 255 : b;
      out[y * w + x] = lut[((r >> 3) << 10) | ((gg >> 3) << 5) | (b >> 3)];
    }
  }
  g.putImageData(img, 0, 0);
}

// ================= 그림 판: 그림 파일 · 그림자 =================
// Gemini 그림(assets/mg)을 불러 둔다. 모듈을 읽을 때 미리 받아 두므로, 판이 열릴 때는 대개 다 와 있다.
const ART = new Map();
export function art(name) {
  if (!ART.has(name)) { const im = new Image(); im.src = `assets/mg/${name}.png`; ART.set(name, im); }
  return ART.get(name);
}
export const artReady = (...names) => names.every(n => { const im = art(n); return im.complete && im.naturalWidth > 0; });
// 같은 크기 칸 n 개로 된 시트에서 i 번째 칸을 (x, 아래 y) 에 그린다. flip 이면 좌우를 뒤집는다
export function cell(g, name, n, i, x, bottom, flip = false) {
  const im = art(name), w = im.naturalWidth / n, h = im.naturalHeight;
  if (!flip) { g.drawImage(im, i * w, 0, w, h, Math.round(x), Math.round(bottom - h), w, h); return; }
  g.save(); g.translate(Math.round(x) + w, Math.round(bottom - h)); g.scale(-1, 1);
  g.drawImage(im, i * w, 0, w, h, 0, 0, w, h); g.restore();
}

// 그림 판용 불빛: 색은 그대로 두고, 성긴 판(cell 픽셀)에 어둠과 따뜻한 빛을 계산해 부드럽게 늘여 얹는다.
// 묶음 색으로 바꾸는 lightPass 는 Gemini 그림의 색을 뭉개므로 그림 판에서는 이것을 쓴다.
const shadeBuf = new Map();
export function shadePass(g, w, h, lights, ambient = 0.5, cellPx = 8) {
  const lw = Math.ceil(w / cellPx) + 1, lh = Math.ceil(h / cellPx) + 1, key = lw + 'x' + lh;
  if (!shadeBuf.has(key)) { const c = document.createElement('canvas'); c.width = lw; c.height = lh; shadeBuf.set(key, [c, c.getContext('2d'), new ImageData(lw, lh)]); }
  const [c, cg, img] = shadeBuf.get(key), out = new Uint32Array(img.data.buffer);
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
    let L = ambient, W = 0;
    const px = x * cellPx, py = y * cellPx;
    for (const l of lights) {
      const dx = px - l.x, dy = (py - l.y) * (l.sq || 1), dd = dx * dx + dy * dy;
      if (dd >= l.r * l.r) continue;
      let t = 1 - Math.sqrt(dd) / l.r; t *= t;
      L += l.i * t; W += (l.warm || 0) * t;
    }
    // 어두우면 푸른 먹을 덮고, 밝으면 호박빛을 살짝 얹는다
    out[y * lw + x] = L < 1 ? ((Math.round((1 - L) * 0.85 * 255) << 24) | (26 << 16) | (10 << 8) | 8)
      : ((Math.round(Math.min(1, W) * Math.min(0.3, L - 1) * 200) << 24) | (100 << 16) | (190 << 8) | 250);
  }
  cg.putImageData(img, 0, 0);
  const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  g.drawImage(c, 0, 0, lw * cellPx, lh * cellPx);
  g.imageSmoothingEnabled = sm;
}

// 글자 그림 → 도트 캔버스. rows: 같은 길이의 줄들, pal: { 글자: '#색' } (pal 에 없는 글자는 빈칸)
// 코드로 그리는 소품도 윤곽 · 그늘 · 빛을 갖춘 도트로 만들어 Gemini 그림 옆에서 튀지 않게 한다.
export function dots(rows, pal) {
  const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
  const q = c.getContext('2d');
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = pal[r[x]]; if (col) { q.fillStyle = col; q.fillRect(x, y, 1, 1); } } });
  return c;
}
// 연기 · 김 · 먼지 뭉치 (반지름 r 도트): 테두리 선 없이 가장자리를 체크 무늬로 성기게 해 도트로 흐려진다.
// tones: [그늘, 몸, 빛]
export function puff(r, tones) {
  const n = r * 2 + 2, c = document.createElement('canvas'); c.width = n; c.height = n;
  const q = c.getContext('2d');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x - r - 0.5, dy = y - r - 0.5, d = Math.hypot(dx, dy);
    if (d >= r) continue;
    if (d > r - 1.6 && (x + y) % 2) continue;
    q.fillStyle = (dx + dy) < -r * 0.45 ? tones[2] : (dx * 0.6 + dy) > r * 0.4 ? tones[0] : tones[1];
    q.fillRect(x, y, 1, 1);
  }
  return c;
}
