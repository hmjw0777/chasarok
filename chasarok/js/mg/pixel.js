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
