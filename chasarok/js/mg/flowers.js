// 🌸 서천꽃 (도트 · 옆모습, 가벼운 상호작용): 「꽃밭의 꽃감관, 뼈 위에 놓는 세 송이」
// learn (2장 서천꽃밭): ← → 로 걷다가 꽃 앞에서 Space(또는 꽃 클릭). 꽃감관이 그 꽃을 꽃 옆의 참새에게 써 보인다.
//   꽃밭 세 자리는 한 참새의 세 모습이다 — 흩어진 뼈 → (뼈살이꽃) 모인 뼈 → (살살이꽃) 숨 없는 몸 → (숨살이꽃) 날아간다.
//   셋을 다 보면 꽃감관이 '순서를 어기면' 을 보여 준다: 뼈뿐인 것에 숨부터 불면 숨이 흩어진다. 실패가 없다.
// place (결말, 행기못 가): 연못에서 나온 삼형제의 흩어진 뼈. 꽃을 집어(클릭 / ← →) 뼈 위에 놓는다(클릭 / Space).
//   맞으면 그 자리에서 뼈가 모이고 → 살이 오르고 → 숨이 돌아 일어선다. 틀리면 그 꽃의 힘이 흩어지고
//   몸이 한 번 떨리고 멎은 뒤 뼈가 다시 흩어지고 꽃이 손으로 돌아온다. 한 번에 맞히면 대성공.
import { makeCanvas } from '../minigame.js';
import { frames, person } from './market.js';
import { test } from '../state.js';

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
        '손에 든 꽃 세 송이 중 하나를 집어(클릭, 또는 ← →) 돗자리의 뼈 위에 놓는다(클릭, 또는 Space).',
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
function stage(ctx, BW = 320, BH = 168, S = 4) {
  const g = makeCanvas(ctx.root);
  g.imageSmoothingEnabled = false;
  const cv = g.canvas;
  const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
  const b = buf.getContext('2d'); b.imageSmoothingEnabled = false;
  const R = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), w, h); };
  const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
  const toBuf = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW, (e.clientY - r.top) / r.height * BH]; };
  // 꽃 한 송이 (밑동이 x, y). k = 크기, glow = 금빛 테
  function flower(x, y, f, k = 1, glow = false, sway = 0) {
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
    g.font = font(19); const lines = wrap(text, w - 40);
    const h = 52 + lines.length * 28;
    g.fillStyle = 'rgba(12,10,16,.86)'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#6a5a48'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    g.fillStyle = C.gold; g.font = font(17); g.fillText(who, x + 20, y + 28);
    g.fillStyle = col; g.font = font(19); lines.forEach((l, i) => g.fillText(l, x + 20, y + 58 + i * 28));
    return h;
  }
  function blit() { g.fillStyle = C.ink; g.fillRect(0, 0, BW * S, BH * S); g.drawImage(buf, 0, 0, BW * S, BH * S); }
  return { g, cv, b, R, font, toBuf, flower, mist, talkBox, blit, wrap };
}

// ---------- learn: 서천꽃밭 ----------
function learn(ctx) {
  const { g, cv, b, R, font, toBuf, flower, mist, talkBox, blit } = stage(ctx);
  const GY = 116;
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

  const nearBed = () => BEDS.findIndex(d => Math.abs(me - (d.x - 12)) < 9);   // 강림은 꽃 왼쪽에 선다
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

  ctx.tip('← → 로 걸어 꽃 앞에서 Space — 꽃을 클릭해도 된다', { at: [BEDS[0].x * S, (GY - 34) * S], until: () => BEDS.some(d => d.seen) || busy, min: 1 });

  ctx.expose({
    mode: 'learn',
    get me() { return me; }, get near() { return nearBed(); }, get busy() { return !!busy || (!!lesson && !result); },
    get beds() { return BEDS.map(d => ({ id: d.f.id, seen: d.seen, at: [d.x * S, (GY - 10) * S] })); }, get result() { return result; }
  });

  function drawBird(d, k) {
    b.save(); b.translate(d.x + 12, GY); b.scale(2, 2);   // 참새는 두 배로 크게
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
      for (const [px, py, col] of BIRD_BODY) if (hash(px, py) < k) R(x + px, y + py, 1, 1, col);
    } else {                       // 숨 없는 몸 → 날아간다
      if (k < 0.45) {
        for (const [px, py, col] of BIRD_BODY) R(x + px + (k > 0.3 ? Math.round(Math.sin(clock * 40)) : 0), y + py, 1, 1, col);
        if (k > 0.2) mist(x + 6, y - 4, d.f.mist, (k - 0.2) / 0.25, 'in');
      } else {
        const q = (k - 0.45) / 0.55, fx = x + 6 + q * 70, fy = y - 4 - q * 70 + Math.sin(q * 9) * 3;
        const up = Math.floor(clock * 14) % 2;
        R(fx - 3, fy, 7, 3, C.bird); R(fx + 3, fy - 1, 3, 3, C.birdD); R(fx + 6, fy, 2, 1, C.beak);
        if (up) R(fx - 2, fy - 4, 4, 4, C.birdL); else R(fx - 2, fy + 2, 4, 3, C.birdL);
      }
    }
  }
  function draw() {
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
      if (target != null) { const dx = BEDS[target].x - 12 - me; if (Math.abs(dx) < 2) { const t = target; target = null; use(t); } else mv = Math.sign(dx); }
      if (mv) { dir = mv; me = Math.max(52, Math.min(300, me + mv * 62 * dt)); }
    }
    near = nearBed();
    if (busy) {
      busy.t += dt;
      const d = BEDS[busy.i];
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
    draw(); blit(); hud();
    if (result) { endT += dt; if (endT > 0.8) return result; }
    return undefined;
  });
}

// ---------- place: 행기못 가, 삼형제의 뼈 ----------
function place(ctx) {
  const W = 214, H = 112, SS = 6;   // 꽃 놓기는 가까이: 6배
  const { g, cv, b, R, font, toBuf, flower, mist, talkBox, blit } = stage(ctx, W, H, SS);
  const knows = ctx.has({ flag: 'know_flowers' });
  const GY = 86, MAT = [58, 160], PILES = [80, 109, 138], MID = 109;
  const kingFr = frames({ robe: 'guard', head: 'gat', ribbon: 'none', carry: 'none' });
  const meFr = frames({ robe: 'ink', head: 'gat', ribbon: 'none', carry: 'none' });
  const bro = [{ robe: 'paper', head: 'gat' }, { robe: 'indigo', head: 'gat' }, { robe: 'stone', head: 'gat' }].map(l => ({ ...l, ribbon: 'none', carry: 'none' }));
  const broFr = bro.map(l => frames(l));
  // 누운 몸 (머리가 왼쪽) · 숨이 없는 창백한 몸
  const lying = bro.map(l => { const p = person(l, 0); const c = document.createElement('canvas'); c.width = 20; c.height = 12; const x = c.getContext('2d'); x.translate(0, 12); x.rotate(-Math.PI / 2); x.drawImage(p, 0, 0); return c; });
  const pale = lying.map(c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const x = d.getContext('2d'); x.drawImage(c, 0, 0); const im = x.getImageData(0, 0, d.width, d.height); for (let i = 0; i < im.data.length; i += 4) { const v = (im.data[i] + im.data[i + 1] + im.data[i + 2]) / 3; im.data[i] = v * 0.7 + 60; im.data[i + 1] = v * 0.72 + 62; im.data[i + 2] = v * 0.8 + 70; } x.putImageData(im, 0, 0); return d; });
  const scatter = PILES.map(() => MAN_BONES.map(() => [Math.random() * 16 - 8, Math.random() * 6 - 3]));

  const nDecoy = decoyCount(ctx.p, ctx.has);
  const hideNames = nDecoy > 0 && !knows; // 섞인 꽃이 있는데 꽃밭에서 배우지 못했으면 이름도 모른다
  let tray = shuffle([...FLOWERS, ...DECOYS.slice(0, nDecoy)]).map(f => ({ f, used: false }));
  let sel = 0, held = null, mouse = [0, 0], clock = 0, vis = 0, anim = null, mistakes = 0, result = null, endT = 0, shake = 0;
  let line = { who: '염라대왕', text: nDecoy
    ? (knows ? '내 소매의 꽃이 여럿 섞여 있다. 꽃밭에서 본 것이 있다면 가려낼 수 있겠지.' : '내 소매의 꽃이 여럿 섞여 있다. 이름도 모르는 꽃들이니, 가려내는 것은 네 몫이다.')
    : knows ? '어느 꽃부터 놓겠느냐. 꽃밭에서 본 것이 있겠지.' : '꽃밭에 들르지 않았구나. 꽃마다 쓰임이 다르다. 잘 보고 놓아라.' };
  let keyPicked = false; // 화살표로 고르기 시작하면 고른 꽃의 쓰임을 보인다
  const trayX = i => MID - (tray.length - 1) * 11 + i * 22, TRAY_Y = 108;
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
  const onMat = ([x, y]) => x > MAT[0] - 6 && x < MAT[1] + 6 && y > GY - 30 && y < GY + 8;
  ctx.listen(cv, 'pointermove', e => { mouse = toBuf(e); });
  ctx.listen(cv, 'pointerdown', e => {
    mouse = toBuf(e);
    if (anim || result) return;
    const ti = trayAt(mouse);
    if (ti >= 0) { held = held === ti ? null : ti; sel = ti; ctx.sfx('tick'); return; }
    if (held != null && onMat(mouse)) put(held);
  });

  ctx.tip('꽃을 클릭해 집고 — ← → 로 골라도 된다', { at: [trayX(1) * SS, (TRAY_Y - 18) * SS], until: () => held != null || anim || vis > 0, min: 1 });
  ctx.tip('뼈 위를 클릭해 놓는다 — Space 로 놓아도 된다', { at: [MID * SS, (GY - 26) * SS], until: () => anim || vis > 0 || mistakes > 0, min: 1 });

  ctx.expose({
    mode: 'place',
    get busy() { return !!anim; }, get sel() { return sel; }, get step() { return vis; }, get mistakes() { return mistakes; }, get result() { return result; },
    get tray() { return tray.map((t, i) => ({ id: t.f.id, used: t.used, at: [trayX(i) * SS, (TRAY_Y - 8) * SS] })); },
    get matAt() { return [MID * SS, (GY - 8) * SS]; }
  });

  function remains(v, k, dx) {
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
  function draw() {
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
      const on = i === sel && !anim;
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
    tray.forEach((t, i) => { if (!t.used) { g.fillStyle = i === sel || i === held ? C.goldL : C.paper; g.fillText(nameOf(t.f), trayX(i) * SS, 668); } });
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
    draw(); blit(); hud();
    if (result) { endT += dt; if (endT > 2.4) return result; }
    return undefined;
  });
}
