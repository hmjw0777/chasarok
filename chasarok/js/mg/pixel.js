// 도트 그림 도구: 글자 지도 → 작은 캔버스. 미니게임 도트 판에서 같이 쓴다
// 색은 게임 색으로 묶어 둔다: 먹 · 한지 · 주홍 · 쪽빛 · 금 · 현무암 · 갈옷
export const PAL = {
  k: '#14110e', K: '#2b2620', x: '#3a3530',              // 먹 (윤곽 · 그늘 · 사람 그림자)
  h: '#1c1a1f', r: '#b23a26', s: '#e0b48a',              // 머리카락 · 주홍 댕기 · 살빛
  g: '#9a5b2c', G: '#6e3d1c',                            // 갈옷 (감물 들인 제주 옷)
  b: '#c9a45a', B: '#8e6c30',                            // 대바구니 (물구덕)
  j: '#7b4a2e', J: '#a8714a',                            // 질그릇 (물허벅 · 항아리)
  w: '#ece4d0',                                          // 한지 · 버선
  y: '#c89b52', Y: '#8f6a33',                            // 누렁개
  t: '#d8b25a', T: '#9c7a32',                            // 볏짚
  o: '#4a453f', O: '#6b645b',                            // 현무암
  n: '#2f4a6e', N: '#4f73a0'                             // 쪽빛 천
};

export function sprite(rows, pal = PAL) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const col = pal[r[x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  });
  return c;
}

export function flipped(c) {
  const f = document.createElement('canvas');
  f.width = c.width; f.height = c.height;
  const g = f.getContext('2d');
  g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
  return f;
}

// 두 칸짜리 바둑 무늬 (도트 그늘 · 화면 가장자리 조임에 쓴다)
export function checker(g, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 2;
  const p = c.getContext('2d');
  p.fillStyle = color; p.fillRect(0, 0, 1, 1); p.fillRect(1, 1, 1, 1);
  return g.createPattern(c, 'repeat');
}
