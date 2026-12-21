// 🌸 서천꽃 (도트 · 옆모습, 가벼운 상호작용): 「꽃밭의 꽃감관, 뼈 위에 놓는 세 송이」
// learn (2장 서천꽃밭): ← → 로 걷다가 꽃 앞에서 Space(또는 꽃 클릭). 꽃감관이 그 꽃을 꽃 옆의 참새에게 써 보인다.
//   꽃밭 세 자리는 한 참새의 세 모습이다 — 흩어진 뼈 → (뼈살이꽃) 모인 뼈 → (살살이꽃) 숨 없는 몸 → (숨살이꽃) 날아간다.
//   셋을 다 보면 꽃감관이 '순서를 어기면' 을 보여 준다: 뼈뿐인 것에 숨부터 불면 숨이 흩어진다. 실패가 없다.
// place (결말, 행기못 가): 연못에서 나온 삼형제의 흩어진 뼈. 꽃을 집어(클릭 / ← →) 뼈 위에 놓는다(클릭 / Space).
//   맞으면 그 자리에서 뼈가 모이고 → 살이 오르고 → 숨이 돌아 일어선다. 틀리면 그 꽃의 힘이 흩어지고
//   몸이 한 번 떨리고 멎은 뒤 뼈가 다시 흩어지고 꽃이 손으로 돌아온다. 한 번에 맞히면 대성공.
import { makeCanvas, isTouch } from '../minigame.js';
import { frames, person } from './market.js';
import { test } from '../state.js';
import { art, artReady, cell, puff } from './pixel.js';
import { makeHud } from './hud.js';
import { talk } from './ink.js';

// 그림 판: 꽃밭 · 행기못 배경, 꽃은 소품 그림(흰 · 붉은 · 푸른 꽃), 꽃감관(지팡이 든 노인) · 염라 · 강림 · 참새
const ARTS_L = ['bg_flowers', 'props', 'cast', 'gangrim_side', 'birds'], ARTS_P = ['bg_pond', 'props', 'cast', 'gangrim_side'];
[...ARTS_L, ...ARTS_P].forEach(n => art(n));
const FLOWER_CELL = { bone: 9, flesh: 10, breath: 11 };
const sprites = new Map();
// 꽃 그림 (섞인 꽃은 붉은 꽃을 그 꽃 빛으로 물들인다)
function flowerSprite(f) {
  if (sprites.has(f.id)) return sprites.get(f.id);
  const im = art('props'), w = im.naturalWidth / 12, c = document.createElement('canvas'); c.width = w; c.height = im.naturalHeight;
  const q = c.getContext('2d'); q.drawImage(im, (FLOWER_CELL[f.id] ?? 10) * w, 0, w, c.height, 0, 0, w, c.height);
  if (!(f.id in FLOWER_CELL)) {
    const d = q.getImageData(0, 0, c.width, c.height), px = d.data, to = [1, 3, 5].map(i => parseInt(f.petal.slice(i, i + 2), 16));
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
      if (px[i + 3] && r > g + 40 && r > b + 30) { const l = (r + g + b) / 3 / 120; px[i] = Math.min(255, to[0] * l); px[i + 1] = Math.min(255, to[1] * l); px[i + 2] = Math.min(255, to[2] * l); }
    }
    q.putImageData(d, 0, 0);
  }
  sprites.set(f.id, c); return c;
}

// 결말 꽃 놓기의 기회: params.maxMistakes 번, 수사가 넉넉하면(params.moreIf) params.more 번 더
const tries = (p, has = test) => (p?.maxMistakes ? p.maxMistakes + (p.moreIf && has(p.moreIf) ? (p.more || 1) : 0) : 0);
// 손에 섞여 드는 다른 꽃(원전 서천꽃밭의 꽃): params.decoys 송이, 수사가 넉넉하면(params.moreIf) 섞이지 않는다
const decoyCount = (p, has = test) => (p?.decoys && !(p.moreIf && has(p.moreIf)) ? p.decoys : 0);

const BW = 320, BH = 168, S = 4;
const C = {
  ink: '#07060a', dark: '#1e151b', paper: '#e8e0d0', gold: '#f0b358', goldL: '#fbe7a5', red: '#c0392b', redL: '#ec6a4c',
  bone: '#ece4d4', boneD: '#a89e8c', beak: '#d8b060', bird: '#7a5232', birdL: '#b08050', birdD: '#4a3020',
  grass: '#3e5a3a', grassL: '#5c7a48', grassD: '#26381f', mat: '#8a7448', matD: '#5e4c2c', matL: '#b09860'
};
const FLOWERS = [
  { id: 'bone', name: '뼈살이꽃', petal: '#f4efe2', edge: '#a89e8c', mist: '#f4efe2',
    text: '흩어진 뼈를 제자리로 불러 모으는 꽃이오. 맨 먼저 놓아야 하오. 뼈가 없으면 살이 붙을 데가 없으니.',
    use: '흩어진 뼈를 제자리로 불러 모은다', guess: '이름으로 보아 뼈를 살리는 꽃인가' },
  { id: 'flesh', name: '살살이꽃', petal: '#d9655a', edge: '#7a2a24', mist: '#ec8a7a',
    text: '뼈 위에 살을 돋게 하는 꽃이오. 뼈살이꽃 다음에 놓소.',
    use: '뼈 위에 살을 돋게 한다', guess: '이름으로 보아 살을 살리는 꽃인가' },
  { id: 'breath', name: '숨살이꽃', petal: '#6d8fc7', edge: '#2e4678', mist: '#a8c4f0',
    text: '마지막에 숨을 불어넣는 꽃이오. 먼저 놓으면 숨이 깃들 몸이 없어 흩어지고 마오.',
    use: '몸에 숨을 불어넣는다', guess: '이름으로 보아 숨을 살리는 꽃인가' }
];
// 몸을 살리지 못하는 꽃 (〈이공본풀이〉 서천꽃밭의 꽃들). 놓으면 틀린 것으로 친다
const DECOYS = [
  { id: 'laugh', name: '웃음꽃', petal: '#f0c04a', edge: '#9a6a1a', mist: '#f8e08a', decoy: true,
    use: '사람을 웃게 할 뿐, 몸을 살리지는 못한다', guess: '이름으로는 몸을 살릴 꽃 같지 않다',
    fail: '웃음 같은 기운이 번졌다 사라질 뿐, 뼈는 꿈쩍도 않았다.' },
  { id: 'ruin', name: '수레멸망악심꽃', petal: '#6a3458', edge: '#2a0a1a', mist: '#9a5a7a', decoy: true,
    use: '사람을 멸하는 꽃이다. 결코 몸에 대지 마라', guess: '이름부터 불길하다',
    fail: '꽃이 검게 시들며 독한 기운이 뼈를 덮었다.' }
];
const FID = Object.fromEntries(FLOWERS.map(f => [f.id, f]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lerp = (a, z, k) => a + (z - a) * k;
const ez = k => (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k));
const hash = (x, y) => (((x * 73 + y * 151 + 17) % 97) + 97) % 97 / 97;

// 참새 뼈 (왼쪽 아래가 원점, 오른쪽을 본다, 땅에 누운 모습)
const BIRD_BONES = [[8, -5, 3, 3], [11, -4, 2, 1, 'beak'], [2, -3, 6, 1], [3, -2, 1, 2], [5, -2, 1, 2], [7, -2, 1, 1], [0, -4, 2, 1], [2, -5, 5, 1], [4, -1, 1, 1], [6, -1, 1, 1]];
// 참새 몸 (한 점씩: 살이 오를 때 점점 채운다)
const BIRD_BODY = (() => {
  const px = [];
  for (let y = -6; y <= -1; y++) for (let x = -1; x <= 12; x++) {
    const body = ((x - 5) / 5) ** 2 + ((y + 3) / 2.6) ** 2 <= 1;
    const head = ((x - 9.5) / 2) ** 2 + ((y + 4.5) / 1.8) ** 2 <= 1;
    const tail = x <= 1 && x >= -1 && y >= -4 && y <= -3;
    const beak = (x === 11 || x === 12) && y === -4;
    if (beak) px.push([x, y, C.beak]);
    else if (head) px.push([x, y, x === 10 && y === -5 ? C.birdD : C.birdD]);
    else if (body || tail) px.push([x, y, y <= -4 ? C.birdL : y === -1 ? C.birdD : C.bird]);
  }
  return px;
})();
// 사람 뼈 (머리가 왼쪽, 누운 모습, 가운데가 원점)
const MAN_BONES = [[-10, -7, 4, 4], [-6, -5, 10, 1], [-4, -7, 1, 5], [-2, -7, 1, 5], [0, -7, 1, 5], [4, -6, 2, 3], [-4, -1, 7, 1], [6, -6, 6, 1], [6, -3, 6, 1], [-4, -9, 6, 1]];

export const flowers = {
  info: s => (s.params?.mode === 'place'
    ? {
      title: '꽃 놓기',
      goal: '세 송이 꽃을 알맞은 차례로 뼈 위에 놓아라.' + (decoyCount(s.params) ? ' 쓰지 말아야 할 꽃도 섞여 있다.' : '') + (tries(s.params) === 1 ? ' 기회는 한 번뿐이다.' : tries(s.params) ? ` ${['', '한', '두', '세'][tries(s.params)] || tries(s.params)} 번 어긋나면 끝난다.` : ''),
      desc: '염라대왕: “어느 꽃부터 놓겠느냐.” 연못에서 나온 삼형제의 뼈 앞에 섰다.',
      how: [
        isTouch() ? '손에 든 꽃 중 하나를 눌러 집고, 돗자리의 뼈를 눌러 그 위에 놓는다.' : '손에 든 꽃 세 송이 중 하나를 집어(클릭, 또는 ← →) 돗자리의 뼈 위에 놓는다(클릭, 또는 Space).',
        tries(s.params) === 1
          ? '맞는 꽃이면 그 자리에서 뼈가 모이고, 살이 오르고, 숨이 돈다. 기회는 한 번뿐 — 순서가 어긋나면 몸이 버티지 못한다.'
          : tries(s.params)
          ? `맞는 꽃이면 그 자리에서 뼈가 모이고, 살이 오르고, 숨이 돈다. 순서가 어긋나면 처음부터 다시 놓는다 — 단, ${tries(s.params)}번 어긋나면 몸이 버티지 못한다.`
          : '맞는 꽃이면 그 자리에서 뼈가 모이고, 살이 오르고, 숨이 돈다. 순서가 어긋나면 꽃의 힘이 흩어지고 처음부터 다시 놓는다.',
        '서천꽃밭에서 본 참새를 떠올려라.'
      ],
      keys: [['클릭', '꽃 집기 · 놓기'], ['← →', '꽃 고르기'], ['Space', '놓기']],
      grade: '한 번에 맞게 놓으면 대성공'
    }
    : {
      title: '서천꽃밭',
      goal: '꽃 세 송이를 하나씩 살펴, 꽃감관에게 쓰임을 배워라. 실패는 없다.',
      desc: '꽃감관이 물동이를 내려놓고 꽃 사이에 섰다.',
      how: [
        '← → 로 꽃밭을 걷다가 꽃 앞에서 Space (꽃을 클릭하면 걸어가 살펴본다).',
        '꽃감관이 그 꽃을 옆의 참새에게 써 보이며 쓰임을 일러 준다. 세 송이를 다 보면 끝. 실패는 없다.'
      ],
      keys: [['← →', '걷기'], ['Space', '꽃 살피기'], ['클릭', '그 꽃으로 가서 살피기']],
      grade: ''
    }),

  demo: {
    flags: ['know_flowers'],
    max: 40,
    async script(api) {
      const D = api.D;
      if (D.mode === 'learn') {
        api.say('꽃밭을 걸어 꽃 앞에서 Space — 꽃감관이 옆의 참새에게 써 보인다');
        for (let i = 0; i < 3; i++) {
          api.focus(() => [D.me * S, 440], 1.3);
          api.hold('right');
          await api.until(() => D.near === i, 6);
          api.release('right');
          await api.tap('space', 0.12);
          api.say(['뼈살이꽃: 흩어진 뼈가 모인다', '살살이꽃: 모인 뼈에 살이 오른다', '숨살이꽃: 숨이 돌아 날아간다'][i]);
          await api.until(() => !D.busy, 5);
        }
        api.wide();
        api.say('순서를 어기면 — 뼈뿐인 것에 숨부터 불면 숨이 흩어진다');
        await api.until(() => D.result, 12);
        await api.wait(1);
        return;
      }
      api.say('꽃을 집어 뼈 위에 놓는다 — 뼈, 살, 숨의 차례로');
      for (const id of ['bone', 'flesh', 'breath']) {
        await api.until(() => !D.busy, 6);
        const t = D.tray.find(f => f.id === id);
        await api.glide(t.at[0], t.at[1], 0.5); await api.click(t.at[0], t.at[1]);
        api.say(FID[id].name + '을 집어 뼈 위로');
        await api.glide(D.matAt[0], D.matAt[1], 0.6); await api.click(D.matAt[0], D.matAt[1]);
        api.focus([D.matAt[0], D.matAt[1] - 40], 1.4);
        await api.until(() => !D.busy, 6);
        api.wide();
      }
      api.say('삼형제가 눈을 떴다');
      await api.until(() => D.result, 6);
      await api.wait(1);
    }
  },

  play(ctx) {
    return ctx.p.mode === 'place' ? place(ctx) : learn(ctx);
  }
};

// ---------- 함께 쓰는 그리기 ----------
// 휴대폰은 정보판이 1.5배라 말 상자를 그만큼 오른쪽으로 비킨다
const TALK = () => document.body.classList.contains('phone') ? [548, 16, 716] : [372, 16, 890];
function stage(ctx, BW = 320, BH = 168, S = 4, A = false) {
  const g = makeCanvas(ctx.root);
  g.imageSmoothingEnabled = false;
  const cv = g.canvas;
  // 그림 판은 판 점 하나를 그림 점 K 개로 (그림 · 사람은 그림 점, 코드로 그리는 뼈 · 기운은 판 점)
  const K = A ? S / 2 : 1;
  const buf = document.createElement('canvas'); buf.width = BW * K; buf.height = BH * K;
  const b = buf.getContext('2d'); b.imageSmoothingEnabled = false;
  if (A) b.setTransform(K, 0, 0, K, 0, 0);
  const hiDo = f => { b.save(); b.setTransform(1, 0, 0, 1, 0, 0); f(); b.restore(); };
  const puffs = new Map();
  const glowAt = (x, y, r, a = 0.55) => { b.save(); b.globalCompositeOperation = 'lighter'; const gr = b.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,214,120,${a})`); gr.addColorStop(1, 'rgba(255,214,120,0)'); b.fillStyle = gr; b.fillRect(x - r, y - r, r * 2, r * 2); b.restore(); };
  const R = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), w, h); };
  const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
  const toBuf = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW, (e.clientY - r.top) / r.height * BH]; };
  // 꽃 한 송이 (밑동이 x, y). k = 크기, glow = 금빛 테
  function flower(x, y, f, k = 1, glow = false, sway = 0) {
    if (A) {
      const sp = flowerSprite(f);
      hiDo(() => { const X = Math.round((x + sway) * K - sp.width / 2), Y = Math.round(y * K - sp.height + 2); if (glow) glowAt(X + sp.width / 2, Y + 9, 20); b.drawImage(sp, X, Y); });
      return;
    }
    const h = Math.round(12 * k), hx = Math.round(x + sway), hy = y - h;
    R(x, hy + 2, 1, h - 2, C.grassD); R(x - 2 * k, y - 5 * k, 2 * k, 1, C.grassL); R(x + 1, y - 7 * k, 2 * k, 1, C.grassL);
    const p = Math.max(2, Math.round(2.5 * k));
    if (glow) for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) R(hx - p - 1 + dx * (p + 1), hy - p - 1 + dy * (p + 1), p + 2, p + 2, C.goldL);
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1], [-0.7, -0.7], [0.7, -0.7]]) {
      const px = hx + dx * (p + 0.5) - p / 2, py = hy + dy * (p + 0.5) - p / 2;
      R(px, py, p, p, f.petal); R(px, py + p - 1, p, 1, f.edge);
    }
    R(hx - 1, hy - 1, Math.max(2, Math.round(k * 2)), Math.max(2, Math.round(k * 2)), C.gold);
  }
  // 흩어지는 / 깃드는 기운 (꽃의 색 안개)
  function mist(x, y, col, k, mode) {
    if (A) {   // 기운: 테두리 없는 작은 연기 뭉치
      if (!puffs.has(col)) { const c = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)), t = (m, a) => `rgba(${c.map(v => Math.min(255, Math.round(v * m))).join(',')},${a})`; puffs.set(col, puff(3, [t(0.75, 0.8), t(1, 0.9), t(1.15, 1)])); }
      const p = puffs.get(col);
      hiDo(() => { for (let i = 0; i < 18; i++) {
        const a = i * 2.4, r = mode === 'out' ? 4 + k * 26 : (1 - k) * 22;
        const px = x + Math.cos(a) * r * (1 + (i % 3) * 0.2), py = y + Math.sin(a) * r * 0.5 - (mode === 'out' ? k * 14 : 0);
        b.globalAlpha = mode === 'out' ? Math.max(0, 1 - k) : Math.min(1, k * 1.5);
        b.drawImage(p, Math.round(px * K) - 4, Math.round(py * K) - 4);
      } b.globalAlpha = 1; });
      return;
    }
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4, r = mode === 'out' ? 4 + k * 26 : (1 - k) * 22;
      const px = x + Math.cos(a) * r * (1 + (i % 3) * 0.2), py = y + Math.sin(a) * r * 0.5 - (mode === 'out' ? k * 14 : 0);
      b.globalAlpha = mode === 'out' ? Math.max(0, 1 - k) : Math.min(1, k * 1.5);
      R(px - 1, py - 1, 2 + (i % 2), 2, col);
    }
    b.globalAlpha = 1;
  }
  function wrap(text, w) { const out = []; let cur = ''; for (const word of text.split(' ')) { const tt = cur ? cur + ' ' + word : word; if (g.measureText(tt).width > w && cur) { out.push(cur); cur = word; } else cur = tt; } if (cur) out.push(cur); return out; }
  function talkBox(x, y, w, who, text, col = C.paper) {
    if (A) return talk(g, x, y, w, who, text, font, col === C.paper ? '#1c1a1e' : '#9a2a1c');
    g.font = font(19); const lines = wrap(text, w - 40);
    const h = 52 + lines.length * 28;
    g.fillStyle = 'rgba(12,10,16,.86)'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#6a5a48'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    g.fillStyle = C.gold; g.font = font(17); g.fillText(who, x + 20, y + 28);
    g.fillStyle = col; g.font = font(19); lines.forEach((l, i) => g.fillText(l, x + 20, y + 58 + i * 28));
    return h;
  }
  function blit() { g.fillStyle = C.ink; g.fillRect(0, 0, BW * S, BH * S); g.drawImage(buf, 0, 0, BW * S, BH * S); }
  return { g, cv, b, R, font, toBuf, flower, mist, talkBox, blit, wrap, hiDo, K, glowAt };
}

// ---------- learn: 서천꽃밭 ----------
function learn(ctx) {
  const A = artReady(...ARTS_L);
  const { g, cv, b, R, font, toBuf, flower, mist, talkBox, blit, hiDo } = stage(ctx, 320, 168, 4, A);
  const GY = A ? 132 : 116;   // 그림 판은 꽃밭 앞 흙길 위
  const BS = A ? 1 : 2;       // 참새 크기 (그림 판은 참새 그림과 같은 굵기로)
  const board = A ? makeHud(ctx.root, { hint: '' }) : null;
  if (board) ctx.cleanups.push(() => board.remove());
  // 참새 그림의 점 목록 (살이 오를 때 한 점씩 채운다): 발끝 가운데가 원점
  const SPARROW = (() => {
    if (!A) return [];
    const im = art('birds'), c = document.createElement('canvas'); c.width = 32; c.height = 26;
    const q = c.getContext('2d'); q.drawImage(im, 6 * 32, 0, 32, 26, 0, 0, 32, 26);
    const d = q.getImageData(0, 0, 32, 26).data, out = [];
    let x0 = 99, x1 = 0, y1 = 0;
    for (let y = 0; y < 26; y++) for (let x = 0; x < 32; x++) if (d[(y * 32 + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (let y = 0; y < 26; y++) for (let x = 0; x < 32; x++) { const i = (y * 32 + x) * 4; if (d[i + 3] > 40) out.push([x - Math.round((x0 + x1) / 2) + 6, y - y1 - 1, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`]); }
    return out;
  })();
  const keeper = person({ robe: 'stone', head: 'gat', ribbon: 'none', carry: 'jar' }, 0);
  const meFr = frames({ robe: 'ink', head: 'gat', ribbon: 'none', carry: 'none' });
  const BEDS = FLOWERS.map((f, i) => ({ f, x: 118 + i * 72, seen: false, anim: 0, done: false, bird: null }));
  // 각 자리의 참새: 첫째는 흩어진 뼈, 둘째는 모인 뼈, 셋째는 숨 없는 몸
  const scatter = BIRD_BONES.map(() => [Math.random() * 18 - 9, 0]);
  const field = Array.from({ length: 90 }, () => [Math.random() * BW, 100 + Math.random() * 64, ['#f0a0b8', '#f4efe2', '#a8c4f0', '#f0d070', '#d9655a'][Math.floor(Math.random() * 5)], Math.random() * 6]);
  const petals = Array.from({ length: 14 }, () => [Math.random() * BW, Math.random() * BH, 0.5 + Math.random()]);
  let me = 66, dir = 1, clock = 0, target = null, busy = null, near = -1, result = null, endT = 0;
  let line = { who: '꽃감관', text: '궁금한 꽃이 있으면 그 앞에 서 보시오. 꽃 옆의 참새에게 써 보여 드리리다.' };
  let lesson = null;   // 셋을 다 본 뒤: 순서를 어기면

  const STAND = 20;   // 강림은 꽃 왼쪽에 비켜 선다 (몸이 꽃을 가리지 않게)
  const nearBed = () => BEDS.findIndex(d => Math.abs(me - (d.x - STAND)) < 12);
  function use(i) {
    if (busy || lesson || i < 0) return;
    const d = BEDS[i];
    if (d.done) { line = { who: '꽃감관', text: d.f.text }; return; }
    busy = { i, t: 0 }; ctx.sfx('chime');
  }
  ctx.onKey(k => { if (k === 'space') use(nearBed()); });
  ctx.listen(cv, 'pointerdown', e => {
    const [x, y] = toBuf(e);
    const i = BEDS.findIndex(d => Math.abs(x - d.x - 6) < 22 && y > GY - 34 && y < GY + 14);
    if (i >= 0) target = i;
  });

  ctx.tip('← → 로 걸어 꽃 앞에서 Space — 꽃을 클릭해도 된다', { at: [BEDS[0].x * S, (GY - (A ? 30 : 34)) * S], until: () => BEDS.some(d => d.seen) || busy, min: 1 });

  ctx.expose({
    mode: 'learn',
    get me() { return me; }, get near() { return nearBed(); }, get busy() { return !!busy || (!!lesson && !result); },
    get beds() { return BEDS.map(d => ({ id: d.f.id, seen: d.seen, at: [d.x * S, (GY - 10) * S] })); }, get result() { return result; }
  });

  function drawBird(d, k) {
    b.save(); b.translate(d.x + 12, GY); b.scale(BS, BS);   // 참새는 크게
    drawBird1(d, k);
    b.restore();
  }
  function drawBird1(d, k) {
    const x = 0, y = 0;
    const id = d.f.id;
    if (id === 'bone') {       // 흩어진 뼈 → 모인 뼈
      BIRD_BONES.forEach(([bx, by, w, h, c], j) => {
        const sx = bx + scatter[j][0], sy = -h;
        R(x + lerp(sx, bx, ez(k)), y + lerp(sy, by, ez(k)), w, h, c === 'beak' ? C.boneD : (j % 3 ? C.bone : C.boneD));
      });
    } else if (id === 'flesh') {   // 모인 뼈 → 몸
      BIRD_BONES.forEach(([bx, by, w, h, c]) => R(x + bx, y + by, w, h, c === 'beak' ? C.boneD : C.bone));
      for (const [px, py, col] of (A ? SPARROW : BIRD_BODY)) if (hash(px + 20, py + 20) < k) R(x + px, y + py, 1, 1, col);
    } else {                       // 숨 없는 몸 → 날아간다
      if (k < 0.45) {
        for (const [px, py, col] of (A ? SPARROW : BIRD_BODY)) R(x + px + (k > 0.3 ? Math.round(Math.sin(clock * 40)) : 0), y + py, 1, 1, col);
        if (k > 0.2) mist(x + 6, y - 4, d.f.mist, (k - 0.2) / 0.25, 'in');
      } else {
        const q = (k - 0.45) / 0.55, fx = x + 6 + q * 70, fy = y - 4 - q * 70 + Math.sin(q * 9) * 3;
        const up = Math.floor(clock * 14) % 2;
        if (A) { b.drawImage(art('birds'), (up ? 7 : 6) * 32, 0, 32, 26, Math.round(fx) - 16, Math.round(fy) - 18, 32, 26); return; }
        R(fx - 3, fy, 7, 3, C.bird); R(fx + 3, fy - 1, 3, 3, C.birdD); R(fx + 6, fy, 2, 1, C.beak);
        if (up) R(fx - 2, fy - 4, 4, 4, C.birdL); else R(fx - 2, fy + 2, 4, 3, C.birdL);
      }
    }
  }
  function drawArt() {
    hiDo(() => b.drawImage(art('bg_flowers'), 0, 12, 640, 336, 0, 0, 640, 336));
    // 꽃감관 (지팡이 든 노인) · 순서를 보여 줄 작은 뼈 무더기
    hiDo(() => { b.fillStyle = 'rgba(40,50,20,.35)'; b.fillRect(30, GY * 2 - 1, 30, 3); cell(b, 'cast', 8, 4, 28, GY * 2 + 2); });
    if (lesson) {
      const k = lesson.t;
      b.save(); b.translate(44, GY);
      BIRD_BONES.forEach(([bx, , w, h], j) => R(bx + scatter[j][0] * 0.5, -h, w, h, j % 3 ? C.bone : C.boneD));
      b.restore();
      if (k > 1.2 && k < 2.4) flower(40, GY - 2, FID.breath, 0.8, false);
      if (k > 1.6 && k < 4.2) mist(56, GY - 6, FID.breath.mist, Math.min(1, (k - 1.6) / 2.2), 'out');
    }
    BEDS.forEach((d, i) => {
      const glow = i === near && !busy && !lesson;
      flower(d.x, GY, d.f, 1.6, glow, 0);
      const k = busy && busy.i === i ? ez((busy.t - 0.5) / 1.3) : d.done ? 1 : 0;
      drawBird(d, d.f.id === 'breath' && d.done ? 1.2 : k);
      if (busy && busy.i === i && busy.t < 0.6) mist(d.x, GY - 18, d.f.mist, busy.t / 0.6, 'out');
    });
    const walking = ctx.keys.has('left') || ctx.keys.has('right') || target != null || (busy && Math.abs(BEDS[busy.i].x - STAND - me) > 0.5);
    hiDo(() => { b.fillStyle = 'rgba(40,50,20,.35)'; b.fillRect(Math.round(me * 2) - 11, GY * 2 - 1, 22, 3); cell(b, 'gangrim_side', 6, walking ? 1 + Math.floor(clock * 8) % 4 : 0, Math.round(me * 2) - 17, GY * 2 + 2, dir < 0); });   // 그림 낱장은 오른쪽을 본다: 왼쪽으로 걸을 때만 뒤집는다
    for (const p of petals) R(p[0], p[1], 1, 1, '#f8d0d8');
  }
  function hudArt() {
    const ids = new Set(), tag = (id, o) => { ids.add(id); board.tag(id, o); };
    board.set({ status: [`서천꽃밭 — 본 꽃 ${BEDS.filter(d => d.seen).length} / 3`, ''], hint: { pc: '← → 로 걷다 꽃 앞에서 Space · 꽃을 클릭해도 된다\n꽃감관이 옆의 참새에게 써 보인다', m: '꽃 이름표를 누르면 강림이 걸어가 살펴본다\n꽃감관이 옆의 참새에게 써 보인다' } });
    BEDS.forEach((d, i) => {
      tag('n' + i, { x: d.x * 4, y: (GY + 11) * 4, text: d.f.name + (d.seen ? ' ✓' : ''), cls: d.seen ? 'dim' : '', onClick: () => { if (!busy && !lesson) target = i; } });
      if (i === near && !busy && !lesson && !d.seen && !ctx.touch) tag('k' + i, { x: d.x * 4, y: (GY - 26) * 4, key: 'Space', cls: 'pulse' });
    });
    board.tagsOnly(ids);
    talkBox(...TALK(), line.who, line.text);
  }
  function draw() {
    if (A) return drawArt();
    // 노을 하늘 · 서천의 먼 산 · 울타리 · 꽃밭
    const bands = ['#3a2f5c', '#4e3a6a', '#6e4a78', '#9a5a80', '#c87a88', '#e8a0a0'];
    bands.forEach((c, i) => R(0, i * 14, BW, 14, c));
    b.fillStyle = '#5a4a72'; b.beginPath(); b.moveTo(0, 86); b.quadraticCurveTo(70, 46, 150, 86); b.quadraticCurveTo(230, 52, 320, 86); b.lineTo(320, 90); b.lineTo(0, 90); b.fill();
    R(0, 86, BW, BH - 86, C.grass);
    for (let x = 0; x < BW; x += 9) { R(x, 84, 2, 12, '#6a5a48'); }
    R(0, 87, BW, 1, '#8a7458'); R(0, 92, BW, 1, '#8a7458');
    for (const [x, y, c, ph] of field) { const sw = Math.round(Math.sin(clock * 1.5 + ph)); R(x, y, 1, 2, C.grassD); R(x + sw - 1, y - 1, 2, 2, c); }
    for (let x = 0; x < BW; x += 3) R(x, GY + 2 + (x % 7 === 0 ? 1 : 0), 2, 1, C.grassD);
    // 꽃감관 (물동이를 진 노인) · 그의 발 앞에 순서를 보여 줄 작은 뼈 무더기
    b.drawImage(keeper, 22, GY - 20);
    if (lesson) {
      const k = lesson.t;
      b.save(); b.translate(44, GY); b.scale(2, 2);
      BIRD_BONES.forEach(([bx, , w, h], j) => R(bx + scatter[j][0] * 0.5, -h, w, h, j % 3 ? C.bone : C.boneD));
      b.restore();
      if (k > 1.2 && k < 2.4) { flower(40, GY - 2, FID.breath, 0.8, false); }
      if (k > 1.6 && k < 4.2) mist(56, GY - 6, FID.breath.mist, Math.min(1, (k - 1.6) / 2.2), 'out');
    }
    // 세 자리
    BEDS.forEach((d, i) => {
      const glow = (i === near && !busy && !lesson) && Math.floor(clock * 3) % 2;
      flower(d.x, GY, d.f, 1.6, glow, Math.sin(clock * 1.3 + i) * 0.8);
      const k = busy && busy.i === i ? ez((busy.t - 0.5) / 1.3) : d.done ? 1 : 0;
      drawBird(d, d.f.id === 'breath' && d.done ? 1.2 : k);
      if (busy && busy.i === i && busy.t < 0.6) mist(d.x, GY - 18, d.f.mist, busy.t / 0.6, 'out');
    });
    // 강림
    const walking = ctx.keys.has('left') || ctx.keys.has('right') || target != null;
    const fr = meFr[dir > 0 ? 'r' : 'l'][walking ? Math.floor(clock * 8) % 2 : 0];
    b.drawImage(fr, Math.round(me - 6), GY + 2 - 20);
    // 꽃잎
    for (const p of petals) { R(p[0], p[1], 1, 1, '#f8d0d8'); }
  }
  function hud() {
    g.fillStyle = 'rgba(12,10,16,.8)'; g.fillRect(24, 20, 620, 70);
    g.fillStyle = C.goldL; g.font = font(19); g.fillText('← → 로 걷다 꽃 앞에서 Space (꽃을 클릭해도 된다)', 40, 48);
    g.fillStyle = C.paper; g.font = font(16); g.fillText(`꽃감관이 옆의 참새에게 써 보인다 — 본 꽃 ${BEDS.filter(d => d.seen).length} / 3`, 40, 76);
    // 꽃 이름표
    g.font = font(16); g.textAlign = 'center';
    BEDS.forEach((d, i) => {
      g.fillStyle = d.seen ? C.goldL : C.paper; g.fillText(d.f.name + (d.seen ? ' ✓' : ''), (d.x + 8) * S, (GY + 14) * S);
      if (i === near && !busy && !lesson && !d.seen) { g.fillStyle = C.goldL; g.fillText('Space', d.x * S, (GY - 34) * S); }
    });
    g.textAlign = 'left';
    talkBox(180, 548, 920, line.who, line.text);
  }

  return ctx.loop(dt => {
    clock += dt;
    for (const p of petals) { p[0] += dt * 8 * p[2]; p[1] += dt * 5 * p[2]; if (p[0] > BW) p[0] -= BW; if (p[1] > BH) p[1] -= BH; }
    if (!busy && !lesson) {
      let mv = (ctx.keys.has('right') ? 1 : 0) - (ctx.keys.has('left') ? 1 : 0);
      if (mv) target = null;
      if (target != null) { const dx = BEDS[target].x - STAND - me; if (Math.abs(dx) < 2) { const t = target; target = null; use(t); } else mv = Math.sign(dx); }
      if (mv) { dir = mv; me = Math.max(52, Math.min(300, me + mv * 62 * dt)); }
    }
    near = nearBed();
    if (busy) {
      busy.t += dt;
      const d = BEDS[busy.i];
      if (Math.abs(d.x - STAND - me) > 0.5) { const dx = d.x - STAND - me; me += Math.sign(dx) * Math.min(Math.abs(dx), 62 * dt); }   // 꽃 앞 제자리로 비켜 선다
      dir = 1;   // 꽃(오른쪽)을 본다
      if (busy.t > 0.5 && !d.seen) { d.seen = true; line = { who: '꽃감관 · ' + d.f.name, text: d.f.text }; }
      if (busy.t > 2.0) { d.done = true; busy = null;
        if (BEDS.every(z => z.seen)) lesson = { t: 0 };
      }
    } else if (lesson && !result) {
      lesson.t += dt;
      if (lesson.t > 0.6 && lesson.t < 0.7) line = { who: '꽃감관', text: '순서를 어기면 어찌 되는지도 보여 드리리다.' };
      if (lesson.t > 1.8 && lesson.t < 1.9) { line = { who: '꽃감관', text: '뼈뿐인 것에 숨부터 불면, 숨이 깃들 몸이 없어 이렇게 흩어지고 마오.' }; ctx.sfx('bad'); }
      if (lesson.t > 4.4 && lesson.t < 4.5) { line = { who: '꽃감관', text: '뼈, 살, 숨 — 이 차례를 잊지 마시오. (꽃감관이 세 송이를 꺾어 건넸다)' }; ctx.sfx('chime'); }
      if (lesson.t > 7.2) result = 'great';
    }
    draw(); blit(); A ? hudArt() : hud();
    if (result) { endT += dt; if (endT > 0.8) return result; }
    return undefined;
  });
}

// ---------- place: 행기못 가, 삼형제의 뼈 ----------
function place(ctx) {
  const W = 214, H = 112, SS = 6;   // 꽃 놓기는 가까이: 6배
  const A = artReady(...ARTS_P);
  const { g, cv, b, R, font, toBuf, flower, mist, talkBox, blit, hiDo } = stage(ctx, W, H, SS, A);
  const knows = ctx.has({ flag: 'know_flowers' });
  // 그림 판: 행기못 나루(나무 덧마루) 위에 돗자리를 편다
  const GY = A ? 90 : 86, MAT = A ? [42, 110] : [58, 160], PILES = A ? [54, 76, 98] : [80, 109, 138], MID = A ? 76 : 109;
  const board = A ? makeHud(ctx.root, { hint: '' }) : null;
  if (board) ctx.cleanups.push(() => board.remove());
  // 삼형제 (검은 옷 젊은이 그림): 선 몸 · 누운 몸 · 숨 없는 창백한 몸
  const ART_BRO = A ? (() => {
    const im = art('cast'), w = im.naturalWidth / 8, hh = im.naturalHeight;
    const up = [0.0, 0.18, -0.12].map(tint => { const c = document.createElement('canvas'); c.width = w; c.height = hh; const q = c.getContext('2d'); q.drawImage(im, 6 * w, 0, w, hh, 0, 0, w, hh);
      if (tint) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = tint > 0 ? `rgba(230,220,200,${tint})` : `rgba(40,50,90,${-tint})`; q.fillRect(0, 0, w, hh); } return c; });
    const lie = up.map(c => { const d = document.createElement('canvas'); d.width = hh; d.height = w; const q = d.getContext('2d'); q.translate(0, w); q.rotate(-Math.PI / 2); q.drawImage(c, 0, 0); return d; });
    const pale = lie.map(c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const q = d.getContext('2d'); q.drawImage(c, 0, 0); const im2 = q.getImageData(0, 0, d.width, d.height); for (let i = 0; i < im2.data.length; i += 4) { const v = (im2.data[i] + im2.data[i + 1] + im2.data[i + 2]) / 3; im2.data[i] = v * 0.7 + 60; im2.data[i + 1] = v * 0.72 + 62; im2.data[i + 2] = v * 0.8 + 74; } q.putImageData(im2, 0, 0); return d; });
    return { up, lie, pale };
  })() : null;
  const kingFr = frames({ robe: 'guard', head: 'gat', ribbon: 'none', carry: 'none' });
  const meFr = frames({ robe: 'ink', head: 'gat', ribbon: 'none', carry: 'none' });
  const bro = [{ robe: 'paper', head: 'gat' }, { robe: 'indigo', head: 'gat' }, { robe: 'stone', head: 'gat' }].map(l => ({ ...l, ribbon: 'none', carry: 'none' }));
  const broFr = bro.map(l => frames(l));
  // 누운 몸 (머리가 왼쪽) · 숨이 없는 창백한 몸
  const lying = bro.map(l => { const p = person(l, 0); const c = document.createElement('canvas'); c.width = 20; c.height = 12; const x = c.getContext('2d'); x.translate(0, 12); x.rotate(-Math.PI / 2); x.drawImage(p, 0, 0); return c; });
  const pale = lying.map(c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const x = d.getContext('2d'); x.drawImage(c, 0, 0); const im = x.getImageData(0, 0, d.width, d.height); for (let i = 0; i < im.data.length; i += 4) { const v = (im.data[i] + im.data[i + 1] + im.data[i + 2]) / 3; im.data[i] = v * 0.7 + 60; im.data[i + 1] = v * 0.72 + 62; im.data[i + 2] = v * 0.8 + 70; } x.putImageData(im, 0, 0); return d; });
  const scatter = PILES.map(() => MAN_BONES.map(() => [Math.random() * 16 - 8, Math.random() * 6 - 3]));

  const nDecoy = Math.max(0, decoyCount(ctx.p, ctx.has) - (ctx.intro ? 1 : 0));   // 입문: 섞인 꽃 하나 덜
  const hideNames = nDecoy > 0 && !knows; // 섞인 꽃이 있는데 꽃밭에서 배우지 못했으면 이름도 모른다
  let tray = shuffle([...FLOWERS, ...DECOYS.slice(0, nDecoy)]).map(f => ({ f, used: false }));
  let sel = 0, held = null, mouse = [0, 0], clock = 0, vis = 0, anim = null, mistakes = 0, result = null, endT = 0, shake = 0;
  let line = { who: '염라대왕', text: nDecoy
    ? (knows ? '내 소매의 꽃이 여럿 섞여 있다. 꽃밭에서 본 것이 있다면 가려낼 수 있겠지.' : '내 소매의 꽃이 여럿 섞여 있다. 이름도 모르는 꽃들이니, 가려내는 것은 네 몫이다.')
    : knows ? '어느 꽃부터 놓겠느냐. 꽃밭에서 본 것이 있겠지.' : '꽃밭에 들르지 않았구나. 꽃마다 쓰임이 다르다. 잘 보고 놓아라.' };
  let keyPicked = false; // 화살표로 고르기 시작하면 고른 꽃의 쓰임을 보인다
  const trayX = i => MID - (tray.length - 1) * 11 + i * 22, TRAY_Y = A ? 103 : 108;
  const nameOf = f => (hideNames ? '이름 모를 꽃' : f.name);
  const avail = () => tray.map((t, i) => i).filter(i => !tray[i].used);

  function put(i) {
    if (anim || result || i == null || tray[i].used) return;
    const f = tray[i].f, need = FLOWERS[vis].id;
    tray[i].used = true; held = null;
    anim = { f, ok: f.id === need, t: 0, from: vis, i };
    ctx.sfx(anim.ok ? 'chime' : 'tick');
    const nx = avail(); if (nx.length) sel = nx.includes(sel) ? sel : nx[0];
  }
  ctx.onKey(k => {
    if (anim || result) return;
    const a = avail(); if (!a.length) return;
    if (k === 'left' || k === 'right') { keyPicked = true; const j = a.indexOf(sel); sel = a[(Math.max(0, j) + (k === 'right' ? 1 : a.length - 1)) % a.length]; held = null; }
    if (k === 'space') put(held != null ? held : sel);
  });
  const trayAt = ([x, y]) => tray.findIndex((t, i) => !t.used && Math.abs(x - trayX(i)) < 10 && y > TRAY_Y - 22);
  // 놓는 자리: 상(돗자리) 근처 어디든 — 가운데를 겨누지 않아도 된다 (꽃 줄 위쪽 전체)
  const onMat = ([x, y]) => x > MAT[0] - 30 && x < MAT[1] + 30 && y > GY - 60 && y < TRAY_Y - 22;
  ctx.listen(cv, 'pointermove', e => { mouse = toBuf(e); });
  ctx.listen(cv, 'pointerdown', e => {
    mouse = toBuf(e);
    if (anim || result) return;
    const ti = trayAt(mouse);
    if (ti >= 0) { dragFrom = held === ti ? null : ti; held = held === ti ? null : ti; sel = ti; ctx.sfx('tick'); return; }
    if (held != null && onMat(mouse)) put(held);
  });
  // 끌어다 놓기: 꽃을 누른 채 상 위에서 떼어도 놓인다
  let dragFrom = null;
  ctx.listen(cv, 'pointerup', e => { const at = toBuf(e), f = dragFrom; dragFrom = null; if (f != null && held === f && !anim && !result && onMat(at)) put(held); });

  ctx.tip({ pc: '꽃을 클릭해 집고 — ← → 로 골라도 된다', m: '아래 꽃을 눌러 집는다' }, { at: [trayX(1) * SS, (TRAY_Y - 18) * SS], until: () => held != null || anim || vis > 0, min: 1 });
  ctx.tip({ pc: '뼈 위를 클릭해 놓는다 — Space 로 놓아도 된다', m: '돗자리의 뼈 위를 눌러 놓는다' }, { at: [MID * SS, (GY - 26) * SS], until: () => anim || vis > 0 || mistakes > 0, min: 1 });

  ctx.expose({
    mode: 'place',
    get busy() { return !!anim; }, get sel() { return sel; }, get step() { return vis; }, get mistakes() { return mistakes; }, get result() { return result; },
    get tray() { return tray.map((t, i) => ({ id: t.f.id, used: t.used, at: [trayX(i) * SS, (TRAY_Y - 8) * SS] })); },
    get matAt() { return [MID * SS, (GY - 8) * SS]; }
  });

  function remainsArt(v, k, dx) {
    PILES.forEach((px, n) => {
      const x = px + dx, y = GY - 4, L = ART_BRO.lie[n], P = ART_BRO.pale[n], U = ART_BRO.up[n];
      const lieAt = (im, a = 1) => hiDo(() => { b.globalAlpha = a; b.drawImage(im, Math.round(x * 3 - im.width / 2), Math.round(y * 3 - im.height + 8)); b.globalAlpha = 1; });
      if (v === 0 || v === 1) {
        const kk = v === 0 ? ez(k) : 1;
        MAN_BONES.forEach(([bx, by, w, h], j) => boneR(x + lerp(bx + scatter[n][j][0], bx, kk), y + lerp(scatter[n][j][1] + 2 - h, by, kk), w, h, j % 3));
        if (v === 1 && k > 0) lieAt(P, ez(k));
      } else if (v === 2) {
        if (k < 0.5) { lieAt(P); lieAt(L, ez(k * 2)); }
        else { const q = ez((k - 0.5) * 2); hiDo(() => { const hgt = Math.round(lerp(L.height, U.height, q)); b.drawImage(U, Math.round(x * 3 - U.width / 2), Math.round(GY * 3 + 2 - hgt), U.width, hgt); }); }
      } else hiDo(() => cell(b, 'cast', 8, 6, Math.round(x * 3 - 16), GY * 3 + 2));
    });
  }
  // 뼈 한 토막: 그림 점으로 테 · 빛 · 그늘을 넣는다 (밋밋한 흰 네모 대신)
  function boneR(x, y, w, h, tone) {
    hiDo(() => {
      const X = Math.round(x * 3), Y = Math.round(y * 3), Wd = w * 3, Hd = h * 3;
      b.fillStyle = '#4a4238'; b.fillRect(X - 1, Y - 1, Wd + 2, Hd + 2);
      b.fillStyle = tone ? '#e6dccb' : '#c9bda6'; b.fillRect(X, Y, Wd, Hd);
      b.fillStyle = '#f8f2e6'; b.fillRect(X, Y, Wd, 1); if (Hd > 4) b.fillRect(X, Y, 1, Hd);
      b.fillStyle = '#9a8e7a'; b.fillRect(X, Y + Hd - 1, Wd, 1);
      if (Wd > 9) { b.fillStyle = tone ? '#e6dccb' : '#c9bda6'; b.fillRect(X - 1, Y - 1, 2, 2); b.fillRect(X + Wd - 1, Y - 1, 2, 2); b.fillRect(X - 1, Y + Hd - 1, 2, 2); b.fillRect(X + Wd - 1, Y + Hd - 1, 2, 2); }   // 뼈마디
    });
  }
  // 짚 돗자리: 세로 짚 가닥 · 가로 묶음 · 가장자리 단 (윷판 멍석과 같은 결)
  let matC = null;
  function matArt(x0, x1, y0, y1) {
    if (!matC) {
      const PAL = [[120, 90, 54], [150, 112, 70], [163, 125, 79], [176, 138, 87], [196, 157, 102], [210, 172, 110], [224, 187, 128]];
      const w = (x1 - x0) * 3, hh = (y1 - y0) * 3;
      matC = document.createElement('canvas'); matC.width = w; matC.height = hh;
      const q = matC.getContext('2d'), im = q.createImageData(w, hh), d = im.data;
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
        const si = x >> 1, n = ((si * 2654435761) >>> 0) % 4;
        let v = 3 + n - 1 + ((x & 1) ? -1 : 0);
        if (y % 9 < 1) v -= 2;
        if (x < 2 || x >= w - 2 || y < 2 || y >= hh - 2) v = 0;
        const c = PAL[Math.max(0, Math.min(6, v))], i = (y * w + x) * 4;
        d[i] = c[0] * 0.8; d[i + 1] = c[1] * 0.8; d[i + 2] = c[2] * 0.86; d[i + 3] = 255;   // 달밤이라 조금 어둡고 푸르게
      }
      q.putImageData(im, 0, 0);
    }
    hiDo(() => { b.fillStyle = 'rgba(10,12,20,.5)'; b.fillRect(x0 * 3 + 3, y1 * 3, (x1 - x0) * 3, 4); b.drawImage(matC, x0 * 3, y0 * 3); });
  }
  function remains(v, k, dx) {
    if (A) return remainsArt(v, k, dx);
    // v: 0 흩어진 뼈 · 1 모인 뼈 · 2 숨 없는 몸 · 3 일어섰다. k: 다음 모습으로 가는 정도
    PILES.forEach((px, n) => {
      const x = px + dx, y = GY - 4;
      if (v === 0 || v === 1) {
        const kk = v === 0 ? ez(k) : 1;
        MAN_BONES.forEach(([bx, by, w, h], j) => R(x + lerp(bx + scatter[n][j][0], bx, kk), y + lerp(scatter[n][j][1] + 2 - h, by, kk), w, h, j % 3 ? C.bone : C.boneD));
        if (v === 1 && k > 0) { b.globalAlpha = ez(k); b.drawImage(pale[n], x - 10, y - 10); b.globalAlpha = 1; }
      } else if (v === 2) {
        if (k < 0.5) { b.drawImage(pale[n], x - 10, y - 10); b.globalAlpha = ez(k * 2); b.drawImage(lying[n], x - 10, y - 10); b.globalAlpha = 1; }
        else { const q = ez((k - 0.5) * 2); const fr = broFr[n].r[0]; b.drawImage(fr, Math.round(x - 6), Math.round(lerp(y - 10, GY - 20, q) + (1 - q) * 6), 12, Math.round(lerp(12, 20, q))); }
      } else {
        b.drawImage(broFr[n].r[0], Math.round(x - 6), GY - 20);
      }
    });
  }
  function drawArtPlace() {
    hiDo(() => { b.drawImage(art('bg_pond'), 0, 12, 640, 336, 0, 0, 642, 336); });
    matArt(MAT[0], MAT[1], GY - 12, GY + 3);
    if (held != null && onMat(mouse) && !anim) hiDo(() => { b.strokeStyle = 'rgba(251,231,165,.9)'; b.lineWidth = 2; b.strokeRect(MAT[0] * 3 - 3, (GY - 12) * 3 - 3, (MAT[1] - MAT[0]) * 3 + 6, 15 * 3 + 6); });
    // 염라 (왼쪽 물가) · 강림 (나루 끝)
    hiDo(() => { b.fillStyle = 'rgba(10,12,20,.45)'; b.fillRect(26, GY * 3 - 1, 30, 3); cell(b, 'cast', 8, 5, 22, GY * 3 + 2); cell(b, 'gangrim_side', 6, 0, 336, GY * 3 + 2, true); });   // 왼쪽(돗자리 · 염라)을 본다
    const dx = shake > 0 ? Math.round(Math.sin(clock * 60) * 1.5) : 0;
    if (anim && anim.ok) remains(anim.from, ez((anim.t - 0.5) / 1.2), dx);
    else if (anim && !anim.ok && anim.from > 0 && anim.t > 1.8) remains(0, 1 - ez((anim.t - 1.8) / 0.8), dx);
    else remains(vis, 0, dx);
    if (anim) {
      const f = anim.f, k = Math.min(1, anim.t / 0.5);
      if (anim.t < 0.6) flower(lerp(trayX(anim.i), MID, ez(k)), lerp(TRAY_Y, GY - 18, ez(k)) - Math.sin(k * Math.PI) * 20, f, 1.2, true);
      if (anim.ok && anim.t > 0.4 && anim.t < 1.6) PILES.forEach(px => mist(px, GY - 8, f.mist, (anim.t - 0.4) / 1.2, 'in'));
      if (!anim.ok && anim.t > 0.5 && anim.t < 1.8) PILES.forEach(px => mist(px, GY - 8, f.mist, (anim.t - 0.5) / 1.3, 'out'));
    }
    tray.forEach((t, i) => { if (t.used || held === i) return; flower(trayX(i), TRAY_Y, t.f, 1.1, keyPicked && i === sel && !anim && Math.floor(clock * 3) % 2); });   // 꽃을 고르기 전엔 아무 꽃도 반짝이지 않는다 (첫 꽃이 정답처럼 보이던 것)
    if (held != null && !anim) flower(mouse[0], mouse[1] + 8, tray[held].f, 1.1, true);
  }
  function hudArt() {
    const ids = new Set(), tag = (id, o) => { ids.add(id); board.tag(id, o); };
    const maxM = tries(ctx.p, ctx.has) ? tries(ctx.p, ctx.has) + (ctx.easy ? 1 : 0) : 0;
    board.set({ status: [`놓은 꽃 ${vis} / 3` + (maxM ? `  ·  어긋남 ${mistakes} / ${maxM}` : ''), mistakes ? 'warn' : ''],
      hint: { pc: '꽃을 집어(클릭 · ← →) 뼈 위에 놓는다(클릭 · Space)', m: '아래 꽃을 눌러 집고, 돗자리의 뼈를 눌러 놓는다' } });
    talkBox(...TALK(), line.who, line.text, anim && !anim.ok && anim.t > 1.2 ? C.redL : C.paper);
    const one = document.body.classList.contains('phone');   // 휴대폰: 이름표가 겹치니 고른 꽃 하나만 (꽃 그림을 바로 누른다)
    tray.forEach((t, i) => { if (!t.used && (!one || i === held || (held == null && i === sel && keyPicked))) tag('t' + i, { x: trayX(i) * SS, y: 652, text: nameOf(t.f), cls: (keyPicked && i === sel) || i === held ? '' : 'dim', onClick: () => { if (anim || result) return; held = held === i ? null : i; sel = i; ctx.sfx('tick'); } }); });
    const hov = trayAt(mouse);
    const fi = anim || result ? -1 : held != null ? held : hov >= 0 ? hov : keyPicked ? sel : -1;
    if (fi >= 0 && !tray[fi].used) {
      const f = tray[fi].f, txt = knows ? `${f.name} — ${f.use} (꽃감관의 말)` : hideNames ? '이름도 쓰임도 알 수 없는 꽃이다 — 꽃밭에서 보았더라면…' : `${f.name} — ${f.guess}`;
      tag('use', { x: Math.min(1280 - 330, Math.max(330, MID * SS + 420)), y: 600, text: txt });
    }
    if (held != null && !anim && ctx.touch) tag('put', { x: MID * SS, y: (GY - 22) * SS, text: '뼈 위를 눌러 놓는다', cls: 'pulse', onClick: () => put(held) });
    board.tagsOnly(ids);
  }
  function draw() {
    if (A) return drawArtPlace();
    // 밤 하늘 · 달 · 행기못
    for (let y = 0; y < 56; y++) R(0, y, W, 1, y < 20 ? '#141a2e' : y < 40 ? '#1a2238' : '#22304a');
    for (let i = 0; i < 24; i++) R((i * 53) % W, (i * 29) % 44, 1, 1, i % 4 ? '#5a6a8a' : '#c8d0e8');
    b.fillStyle = '#f4ecd0'; b.beginPath(); b.arc(188, 16, 7, 0, 7); b.fill();
    b.fillStyle = '#1c2a3a'; b.beginPath(); b.ellipse(107, 60, 104, 10, 0, 0, 7); b.fill();
    b.fillStyle = '#2c4058'; b.beginPath(); b.ellipse(107, 58, 96, 6, 0, 0, 7); b.fill();
    for (let i = 0; i < 4; i++) R(182 + Math.sin(clock + i) * 2, 55 + i * 2, 9 - i * 2, 1, '#d8d0b8');
    R(0, 68, W, H - 68, '#2a2a24');
    for (let x = 4; x < W; x += 11) { R(x, 64 - (x % 3), 1, 8, '#4a5a3a'); R(x + 2, 66, 1, 6, '#3a4a2e'); }
    // 돗자리
    R(MAT[0], GY - 14, MAT[1] - MAT[0], 18, C.mat);
    for (let y = GY - 13; y < GY + 4; y += 3) R(MAT[0], y, MAT[1] - MAT[0], 1, C.matD);
    R(MAT[0], GY - 14, MAT[1] - MAT[0], 1, C.matL);
    // 집은 꽃을 들고 돗자리 위에 있으면 테두리
    if (held != null && onMat(mouse) && !anim) { R(MAT[0] - 2, GY - 16, MAT[1] - MAT[0] + 4, 1, C.goldL); R(MAT[0] - 2, GY + 5, MAT[1] - MAT[0] + 4, 1, C.goldL); }
    // 염라 · 강림
    b.drawImage(kingFr.r[0], 26, GY - 20);
    b.drawImage(meFr.l[0], 178, GY - 20);
    // 삼형제
    const dx = shake > 0 ? Math.round(Math.sin(clock * 60) * 1.5) : 0;
    if (anim && anim.ok) remains(anim.from, ez((anim.t - 0.5) / 1.2), dx);
    else if (anim && !anim.ok && anim.from > 0 && anim.t > 1.8) remains(0, 1 - ez((anim.t - 1.8) / 0.8), dx);
    else remains(vis, 0, dx);
    // 꽃이 날아가 내려앉고, 기운이 깃들거나 흩어진다
    if (anim) {
      const f = anim.f, k = Math.min(1, anim.t / 0.5);
      if (anim.t < 0.6) flower(lerp(trayX(anim.i), MID, ez(k)), lerp(TRAY_Y, GY - 18, ez(k)) - Math.sin(k * Math.PI) * 20, f, 1.2, true);
      if (anim.ok && anim.t > 0.4 && anim.t < 1.6) PILES.forEach(px => mist(px, GY - 8, f.mist, (anim.t - 0.4) / 1.2, 'in'));
      if (!anim.ok && anim.t > 0.5 && anim.t < 1.8) PILES.forEach(px => mist(px, GY - 8, f.mist, (anim.t - 0.5) / 1.3, 'out'));
    }
    // 손에 든 꽃
    if (tray.some(t => !t.used)) R(trayX(0) - 15, TRAY_Y - 21, (tray.length - 1) * 22 + 30, 25, 'rgba(12,10,16,.55)');
    tray.forEach((t, i) => {
      if (t.used) return;
      if (held === i) return;
      const on = keyPicked && i === sel && !anim;
      flower(trayX(i), TRAY_Y, t.f, 1.1, on && Math.floor(clock * 3) % 2);
    });
    if (held != null && !anim) flower(mouse[0], mouse[1] + 8, tray[held].f, 1.1, true);
  }
  function hud() {
    const h = talkBox(24, 18, 860, line.who, line.text, anim && !anim.ok && anim.t > 1.2 ? C.redL : C.paper);
    g.fillStyle = 'rgba(12,10,16,.75)'; g.fillRect(24, 18 + h + 6, 860, 34);
    g.fillStyle = C.goldL; g.font = font(15);
    g.fillText('꽃을 집어(클릭 · ← →) 뼈 위에 놓는다(클릭 · Space) — 놓은 꽃 ' + vis + ' / 3', 40, 18 + h + 29);
    // 손의 꽃 이름
    g.font = font(15); g.textAlign = 'center';
    tray.forEach((t, i) => { if (!t.used) { g.fillStyle = (keyPicked && i === sel) || i === held ? C.goldL : C.paper; g.fillText(nameOf(t.f), trayX(i) * SS, 668); } });
    // 고르는 꽃의 쓰임: 마우스를 올리거나 집거나 화살표로 고를 때만 (꽃밭에서 배웠으면 꽃감관의 말, 아니면 이름으로 짐작)
    const hov = trayAt(mouse);
    const fi = anim || result ? -1 : held != null ? held : hov >= 0 ? hov : keyPicked ? sel : -1;
    if (fi >= 0 && !tray[fi].used) {
      const f = tray[fi].f, txt = knows ? `${f.name} — ${f.use} (꽃감관의 말)` : hideNames ? '이름도 쓰임도 알 수 없는 꽃이다 — 꽃밭에서 보았더라면…' : `${f.name} — ${f.guess}`;
      g.font = font(16); const w = g.measureText(txt).width + 28, cx = MID * SS;
      g.fillStyle = 'rgba(12,10,16,.82)'; g.fillRect(cx - w / 2, 596, w, 32);
      g.fillStyle = C.goldL; g.fillText(txt, cx, 618);
    }
    g.textAlign = 'left';
  }

  return ctx.loop(dt => {
    clock += dt; shake -= dt;
    if (anim) {
      anim.t += dt;
      if (anim.ok && anim.t > 1.8) {
        vis++; anim = null;
        line = vis === 1 ? { who: '염라대왕', text: '뼈가 제자리를 찾았다. 다음.' }
          : vis === 2 ? { who: '염라대왕', text: '살이 올랐다. 그러나 아직 숨이 없다.' }
          : { who: '염라대왕', text: '……되었다.' };
        if (vis === 3) { result = mistakes ? 'good' : 'great'; ctx.sfx('success'); }
      } else if (!anim.ok) {
        if (anim.t > 1.3 && !anim.shook) { anim.shook = true; shake = 0.5; ctx.sfx('bad');
          line = { who: '', text: anim.f.decoy ? anim.f.fail : '삼형제의 몸이 한 번 떨리더니 멎었다… ' + (anim.f.id === 'breath' ? '숨이 깃들 몸이 없어 흩어졌다.' : '살이 붙을 뼈가 모이지 않았다.') }; }
        if (anim.t > 2.7) {
          mistakes++; vis = 0; anim = null; tray = tray.map(t => ({ ...t, used: false })); sel = 0;
          // 결말에서는 정해진 횟수만큼 어긋나면 끝 (장면 params 에서 정한다, 없으면 몇 번이든 다시)
          const maxM = tries(ctx.p, ctx.has) ? tries(ctx.p, ctx.has) + (ctx.easy ? 1 : 0) : 0; // '쉽게'면 한 번 더
          if (maxM && mistakes >= maxM) { result = 'fail'; ctx.sfx('fail'); line = { who: '염라대왕', text: '……여기까지다. 몸이 더는 버티지 못한다.' }; }
          else line = { who: '염라대왕', text: maxM && mistakes === maxM - 1
            ? '서두르지 마라. 순서가 어긋나면 혼이 깃들 자리가 없다. 한 번만 더 놓아 보아라 — 또 어긋나면 몸이 버티지 못한다.'
            : '서두르지 마라. 순서가 어긋나면 혼이 깃들 자리가 없다. 다시 놓아라.' };
        }
      }
    }
    draw(); blit(); A ? hudArt() : hud();
    if (result) { endT += dt; if (endT > 2.4) return result; }
    return undefined;
  });
}
