// ③ 장터 인파 추적 (그림 판 · 3/4 내려다보기 · 마우스): 해 질 녘 제주 오일장, 사람들 사이로 옥단을 눈으로 쫓는다
// 마우스가 강림의 시선이다. 시선이 옥단에게서 떨어지면 '놓침'이 차오른다.
// 닮은 여인이 뒤따르다 네거리에서 갈라진다 → 차림으로 가려 쫓는다. 장사꾼과 말할 때 계속 보고 있으면 말이 들린다(단서).
// 비슷한 차림의 여인들이 섞이고, 마지막엔 바람에 등롱이 꺼진다. 다시 켜졌을 때 옥단을 짚어야 한다.
// 옥단의 표: 갈옷 · 붉은 댕기 · 물허벅. 닮은 여인은 셋 중 둘만 맞는다.
// 그림: assets/mg/bg_market(바탕) · villagers(0 = 옥단, 4 = 앉은 장사꾼) · decoys(닮은 여인 셋). 판 좌표는 320×168, 그림은 두 배 판(640×336)에 그린다.
import { makeCanvas } from '../minigame.js';
import { art, artReady, cell, shadePass } from './pixel.js';
import { makeHud } from './hud.js';

const BW = 320, BH = 168, S = 4;
const ARTS = ['bg_market', 'villagers', 'decoys'];
ARTS.forEach(n => art(n));
// 바탕 그림(1280×720 로 늘린 좌표)에서 잰 자리 → 판 좌표 (바탕 위 12줄은 잘라 낸다)
const P2 = (x, y) => [x / 4, y / 4 - 6];
// 길 그물: 그림 속 모랫길을 잇는 점
//  모랫길에만 둔다: 차일 밑(평상 · 좌판) · 돌담 · 화면 밖으로 지나가는 길은 없앴다 (작성자 지적: 돌담을 넘고 차일 위에 겹쳐 보임)
//  들고 나는 곳은 왼쪽 아래 큰길(E1)과 왼쪽 위 골목(E4) 둘뿐
const NODE = {
  E1: [-40, 690], A: [110, 645], B: [290, 565], C: [500, 470], D: [690, 410], T: [560, 300], U: [470, 200], V: [360, 130],
  F: [860, 335], G: [900, 255], H: [1000, 150], E4: [270, -40], K: [1000, 520]
};
const LINKS = 'E1-A A-B B-C C-D D-T T-U U-V V-E4 D-F F-G G-H D-K'.split(' ');
const N = k => P2(...NODE[k]);
// 흰 차일 (밑으로 지나가면 가려진다). 꼭짓점은 바탕 그림 좌표, base 는 앞뒤를 가르는 줄
const CANOPY = [
  { poly: [[85, 240], [265, 170], [378, 212], [190, 312]], base: 312 },
  { poly: [[945, 220], [1055, 180], [1235, 245], [1120, 300]], base: 300 }
].map(c => ({ poly: c.poly.map(p => P2(...p)), base: P2(0, c.base)[1] }));
const inPoly = (x, y, poly) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
const BODY = 14;                                  // 발에서 몸 가운데까지 (판 도트)
const canopyAt = (x, y) => CANOPY.find(c => y < c.base + 1 && inPoly(x, y - BODY, c.poly));
const hiddenAt = (x, y) => !!canopyAt(x, y);
// 차일 아래 가장자리의 높이 (x 에서): 차일 밑 사람은 이보다 아래(다리)만 보인다
const edgeBelow = (c, x) => { let m = -1e9; c.poly.forEach((p, i) => { const q = c.poly[(i + 1) % c.poly.length]; if ((p[0] - x) * (q[0] - x) <= 0 && p[0] !== q[0]) m = Math.max(m, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])); }); return m; };
// 장사꾼 (앉은 그림). 앞 셋은 옥단이 말을 거는 자리
const MERCH = [[640, 300, 'l'], [930, 400, 'l'], [230, 590, 'r'], [760, 530, 'r'], [420, 640, 'r'], [1150, 395, 'l']].map(([x, y, f]) => [...P2(x, y), f]);
// 등롱 (차일 기둥 · 덕장 기둥)
const LAMPS = [[190, 318], [378, 214], [88, 244], [945, 226], [1120, 304], [1238, 248], [592, 44], [822, 44], [330, 292], [490, 290], [212, 668], [350, 620], [782, 580], [940, 512]].map(p => P2(...p));

const C = {
  ink: '#07060a', dark: '#1e151b', shade: 'rgba(30,21,27,.35)', stone: '#625352', stoneL: '#7f6f68', mortar: '#3f3d52',
  earth: '#985a3a', earthL: '#a2755a', earthD: '#824b33', galot: '#824b33', galotD: '#5c3533',
  red: '#b23a26', redD: '#6b1f24', paper: '#c8c1c4', indigo: '#2f3a5c', indigoL: '#4f5f8a',
  straw: '#f0b358', strawD: '#4a3a22', skin: '#d7722c', skinL: '#f0b358', hair: '#1c1a28', jar: '#7f361b', jarL: '#b9511f',
  flame: '#fcd47c', flameW: '#fbe7a5', amber: '#d7722c'
};

const LINES = [
  '마님은 요새 밤마다 연못 쪽 창을 꼭 닫으라 하셔…',
  '꽃이 우는 소리… 나한테만 들리는 걸까.',
  '구슬 세 알 얘기는… 아무한테도 하면 안 된댔는데.'
];
const HEARD = ['연못 쪽 창', '꽃이 우는 소리', '구슬 세 알'];

// 옥단 = 갈옷 + 붉은 댕기 + 물허벅. 닮은 여인은 셋 중 둘만 맞는다 (sp: 그림 [시트, 칸 수, 칸])
const OKDAN = { robe: 'galot', head: 'bun', ribbon: 'red', carry: 'jar', sp: ['villagers', 8, 0] };
// 난이도 완화: 댕기만 다른 여인(그림 칸 0)은 판 크기에서 댕기가 몇 점뿐이라 옥단과 거의 구별이 안 된다 → 쓰지 않는다.
// 남은 둘은 한눈에 갈린다: 바구니를 든 여인(물허벅 없음) · 흰옷 여인(갈옷 아님)
const DECOYS = [
  { robe: 'galot', head: 'bun', ribbon: 'red', carry: 'basket', sp: ['decoys', 4, 1] },
  { robe: 'paper', head: 'bun', ribbon: 'red', carry: 'jar', sp: ['decoys', 4, 2] }
];
const MISS = { robe: '갈옷이 아니다', ribbon: '붉은 댕기가 아니다', carry: '물허벅이 아니다' };
// 장터 사람들 (마을 사람 그림 1 · 2 · 3 · 5 · 6 · 7)
const CROWD = [
  { robe: 'paper', head: 'towel', ribbon: 'none', carry: 'jar', sp: ['villagers', 8, 1] },
  { robe: 'paper', head: 'gat', ribbon: 'none', carry: 'none', sp: ['villagers', 8, 2] },
  { robe: 'stone', head: 'gat', ribbon: 'none', carry: 'none', sp: ['villagers', 8, 3] },
  { robe: 'ink', head: 'towel', ribbon: 'none', carry: 'basket', sp: ['villagers', 8, 5] },
  { robe: 'paper', head: 'bun', ribbon: 'none', carry: 'none', sp: ['villagers', 8, 6] },
  { robe: 'paper', head: 'bun', ribbon: 'none', carry: 'basket', sp: ['villagers', 8, 7] }
];

// 구간: 옥단이 걷는 길 (점 이름 · ['talk', 말 번호, 장사꾼 번호] · ['wind'])
const PHASES = [
  { name: '해 질 녘 장터', amb: 0.95, lamps: false, crowd: 12, decoys: 0, speed: 21, start: 'E1',
    path: ['A', 'B', 'C', 'D', 'T', ['talk', 0, 0], 'D', 'F', 'G', 'H', 'G'] },
  { name: '등롱이 켜진다', amb: 0.44, lamps: true, crowd: 14, decoys: 1, speed: 22, start: 'G',
    path: ['F', ['talk', 1, 1], 'D', 'T', 'U', 'V', 'U', 'T', 'D', 'C', 'B'],
    // 옥단이 골목 어귀(U)에 이르면 닮은 여인이 왼쪽 위 골목에서 내려와 옥단 뒤를 바짝 따른다. 네거리(D)에서 둘이 갈라진다
    twin: { at: 4, from: 'E4', path: ['V', 'U', 'T', 'D', 'F', 'G', 'H'] } },
  { name: '바람 부는 장터', amb: 0.38, lamps: true, crowd: 15, decoys: 2, speed: 24, start: 'B',
    path: [['talk', 2, 2], 'C', 'D', ['wind']] }
];
const toPath = p => p.map(n => (typeof n === 'string' ? N(n) : n.slice()));

// ---- 사람 그림 (12 × 20, 오른쪽을 본다) ----
export function person(look, frame) {
  const c = document.createElement('canvas'); c.width = 12; c.height = 20;
  const g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const robe = { galot: [C.galot, C.galotD], indigo: [C.indigo, C.ink], paper: [C.paper, C.stoneL], stone: [C.stone, C.mortar], apron: [C.paper, C.stoneL], ink: [C.hair, C.ink], guard: [C.redD, C.ink] }[look.robe];
  // 등짐 (등은 왼쪽)
  if (look.carry === 'jar') { R(0, 10, 5, 5, C.straw); R(0, 14, 5, 1, C.strawD); R(1, 6, 3, 1, C.jarL); R(0, 7, 5, 3, C.jar); R(1, 7, 1, 2, C.jarL); R(1, 5, 2, 1, C.jar); }
  if (look.carry === 'basket') { R(0, 8, 5, 6, C.straw); R(0, 8, 5, 1, C.strawD); R(1, 10, 3, 1, C.strawD); R(0, 13, 5, 1, C.strawD); }
  if (look.carry === 'jige') { R(1, 3, 1, 14, C.earthD); R(3, 3, 1, 14, C.earthD); R(0, 5, 5, 5, C.strawD); }
  // 다리
  const lg = frame ? [[5, 17, 2, 3], [8, 17, 2, 2]] : [[6, 17, 2, 2], [7, 17, 2, 3]];
  lg.forEach(([x, y, w, h]) => R(x, y, w, h, C.paper));
  // 옷
  R(4, 8, 6, 7, robe[0]); R(3, 13, 8, 4, robe[0]); R(4, 8, 1, 9, robe[1]); R(3, 16, 8, 1, robe[1]);
  R(8, 10, 2, 4, robe[1]); R(9, 13, 1, 1, C.skin);     // 팔 · 손
  if (look.robe === 'apron') R(6, 10, 4, 6, C.stoneL);
  // 머리
  R(5, 2, 5, 5, C.skin); R(9, 3, 1, 2, C.skinL); R(8, 4, 1, 1, C.ink);
  R(5, 1, 5, 2, C.hair); R(5, 2, 2, 4, C.hair);
  if (look.head === 'bun') R(3, 2, 3, 3, C.hair);
  if (look.head === 'towel') { R(4, 1, 6, 2, C.paper); R(4, 3, 2, 3, C.paper); }
  if (look.head === 'gat') { R(5, 0, 5, 2, C.ink); R(2, 2, 11, 1, C.ink); }
  if (look.ribbon === 'red') { R(2, 4, 2, 1, C.red); R(1, 5, 2, 2, C.red); }
  if (look.ribbon === 'blue') { R(2, 4, 2, 1, C.indigoL); R(1, 5, 2, 2, C.indigoL); }
  return c;
}
export function flip(c) { const f = document.createElement('canvas'); f.width = c.width; f.height = c.height; const g = f.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return f; }
export function frames(look) { const a = person(look, 0), b = person(look, 1); return { r: [a, b], l: [flip(a), flip(b)] }; }

// 길을 따라 왼쪽 아래 큰길(E1)로 나가는 길 (끝날 때 옥단이 떠난다: 돌담 · 좌판을 가로지르지 않게)
function routeOut(w) {
  const nodes = buildGraph(), near = nodes.reduce((b, n, i) => (Math.hypot(n.x - w.x, n.y - w.y) < Math.hypot(nodes[b].x - w.x, nodes[b].y - w.y) ? i : b), 0);
  const goal = nodes.findIndex(n => n.k === 'E1'), prev = new Map([[near, -1]]), q = [near];
  while (q.length) { const i = q.shift(); if (i === goal) break; for (const j of nodes[i].nb) if (!prev.has(j)) { prev.set(j, i); q.push(j); } }
  const out = []; for (let i = goal; i >= 0; i = prev.get(i)) out.unshift([nodes[i].x, nodes[i].y]);
  return out;
}
// 길 그물 (사람이 오가는 점과 이웃)
function buildGraph() {
  const keys = Object.keys(NODE), nodes = keys.map(k => { const [x, y] = N(k); return { k, x, y, nb: [], edge: k[0] === 'E' }; });
  for (const l of LINKS) { const [a, b] = l.split('-').map(k => keys.indexOf(k)); nodes[a].nb.push(b); nodes[b].nb.push(a); }
  return nodes;
}

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

export const market = {
  info: () => ({
    title: '장터 인파 추적',
    goal: '옥단에게서 눈을 떼지 말고, 등롱이 다시 켜지면 옥단을 짚어라.',
    desc: '해 질 녘 장터. 사람들 사이로 물허벅을 진 옥단이 지나간다. 놓치지 마라.',
    how: [
      '마우스가 강림의 눈이다. 옥단 위에 눈을 올려 두고 따라가라. 눈이 떨어지면 ‘놓침’이 차오른다.',
      '밤이 되면 닮은 여인이 옥단 뒤를 바짝 따르다 갈림길에서 갈라진다. 차림을 보고 진짜를 쫓아라. 장사꾼과 말할 때 계속 보고 있으면 말이 들린다.',
      '옥단은 갈옷 · 붉은 댕기 · 물허벅. 닮은 여인이 섞인다. 바람에 등롱이 꺼졌다 켜지면, 옥단을 클릭해 짚어라.'
    ],
    keys: [['마우스', '눈으로 쫓기'], ['클릭', '옥단 짚기 (마지막)'], ['방향키', '눈 옮기기'], ['Space', '눈이 닿은 사람 짚기']],
    grade: '말을 두 번 이상 엿듣고 한 번에 짚으면 대성공 · 끝까지 놓치지 않고 짚으면 성공'
  }),

  // 예시 영상: 눈으로 쫓기 → 엿듣기 → (마지막 구간으로 건너뛰어) 바람 · 짚기
  demo: {
    flags: [],
    max: 30,
    async script(api) {
      const D = api.D;
      let gx = 560, gy = 420;
      const aim = (x, y, k) => { gx += (x - gx) * k; gy += (y - gy) * k; api.move(gx, gy); };
      const onHer = (k = 0.3) => aim(D.ok.x * S, (D.ok.y - BODY) * S, k);
      const follow = (cond, s) => api.until(() => { onHer(); return cond(); }, s);
      // 앞길은 줄이고 걸음은 조금 빠르게 (영상 길이 때문)
      const [bx, by] = N('C'); Object.assign(D.ok, { x: bx, y: by, sp: 30 }); D.ok.path.splice(0, 3);
      api.move(gx, gy);
      api.say('마우스가 강림의 눈이다. 옥단 위에 올려 두라');
      api.follow(2);
      await api.until(() => { onHer(0.08); return false; }, 1.8);
      api.say('눈을 떼면 ‘놓침’이 차오른다');
      await follow(() => D.talk, 6);
      api.say('장사꾼과 말할 때 계속 보고 있으면 말이 들린다');
      await follow(() => D.talk && D.talk.rev >= LINES[D.talk.i].length, 5);
      if (D.talk) D.talk.t = Math.min(D.talk.t, 1);
      await follow(() => !D.talk, 2);
      api.say('다 들으면 ‘엿들은 말’ 칸이 찬다');
      await follow(() => false, 1.2);
      // 마지막 구간으로 건너뛴다
      D.skipTo(2);
      api.say('밤이 되면 닮은 차림의 여인들이 섞인다');
      api.follow(1.5);
      await follow(() => false, 2);
      D.ok.path = [['wind']];
      api.say('마지막엔 바람에 등롱이 꺼진다');
      await api.until(() => D.pickSt?.open, 5);
      api.say('갈옷 · 붉은 댕기 · 물허벅 — 진짜 옥단을 클릭하라');
      api.follow(2);
      await api.wait(0.9);
      await api.click(D.ok.x * S, (D.ok.y - BODY) * S);
      if (D.pickSt?.open) { await api.wait(0.6); await api.click(D.ok.x * S, (D.ok.y - BODY) * S); }
      api.say('찾았다! 두 번 엿듣고 한 번에 짚으면 대성공');
      await api.wait(2.5);
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const cv = g.canvas;
    const A = artReady(...ARTS);
    const hb = document.createElement('canvas'); hb.width = BW * 2; hb.height = BH * 2;
    const h = hb.getContext('2d'); h.imageSmoothingEnabled = false;
    const nodes = buildGraph();

    const wis = ctx.stat('wis');
    const R = (14 + wis * 0.4) * (ctx.easy ? 1.3 : 1);     // 눈이 닿는 폭 (판 도트)
    const heard = ctx.persist.heard ||= [false, false, false];
    let pi = ctx.persist.phase || 0, P;
    let ok, people, lampOn, loss, t, msg = '', msgT = 0, talk = null, wind = null, pickSt = null, ending = null;
    let gaze = null, hintHide = false, heartT = 0, amb = 1, onT = 0, tipTalk = false, tipPick = false;
    const say = (s, d = 2.2) => { msg = s; msgT = d; };
    const lampOrder = LAMPS.map((_, i) => i).sort(() => Math.random() - 0.5);

    // 그림이 없을 때: 코드 그림 사람 (두 배로 키워 그린다)
    const codeFr = new Map();
    const codeSprite = look => { if (!codeFr.has(look)) codeFr.set(look, frames(look)); return codeFr.get(look); };
    // 차일만 오려 낸 그림 (사람 위에 덮는다)
    // 프레임 드랍 대책: 640×336 전체 대신 차일이 있는 네모만 오려 둔다
    const canopyImg = CANOPY.map(c => {
      const xs = c.poly.map(p => p[0] * 2), ys = c.poly.map(p => p[1] * 2);
      const x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), x1 = Math.ceil(Math.max(...xs)), y1 = Math.ceil(Math.max(...ys));
      const cc = document.createElement('canvas'); cc.width = x1 - x0; cc.height = y1 - y0;
      const q = cc.getContext('2d'); q.imageSmoothingEnabled = false; q.translate(-x0, -y0);
      q.beginPath(); c.poly.forEach(([x, y], i) => (i ? q.lineTo(x * 2, y * 2) : q.moveTo(x * 2, y * 2))); q.closePath(); q.clip();
      if (A) q.drawImage(art('bg_market'), 0, 12, 640, 336, 0, 0, 640, 336);
      else { q.fillStyle = '#e8dfc8'; q.fillRect(0, 0, 640, 336); }
      return { c: cc, x: x0, y: y0 };
    });
    // 옥단의 표 (정보판 카드)
    const cardImg = (() => {
      const c = document.createElement('canvas');
      if (A) { const im = art('villagers'), w = im.naturalWidth / 8; c.width = w; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0, w, c.height, 0, 0, w, c.height); }
      else { const p = person(OKDAN, 0); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); }
      return c.toDataURL();
    })();
    const board = makeHud(ctx.root, {
      bars: [{ id: 'loss', label: '놓침' }], timer: true, hint: { pc: '마우스(눈)를 옥단 위에 올려 두라', m: '방향 패드로 강림의 눈길을 옥단에게 옮겨 두라' },
      clues: { title: '엿들은 말', n: 3 },
      card: { img: cardImg, title: '옥단', text: '갈옷 · 붉은 댕기 · 물허벅' }
    });
    ctx.cleanups.push(() => board.remove());

    // ---- 사람들 ----
    function walker(look, at) {
      const free = nodes.map((n, i) => i).filter(i => !nodes[i].edge);
      const n = at ?? pick(free);
      return { look, x: nodes[n].x, y: nodes[n].y, node: n, prev: -1, to: n, ox: rnd(-5, 5), oy: rnd(-3, 3), sp: rnd(12, 22), wait: rnd(0, 2), face: Math.random() < 0.5 ? 'l' : 'r', anim: Math.random(), path: null };
    }
    function stepWalker(w, dt) {
      if (w.wait > 0) { w.wait -= dt; return; }
      let tx, ty;
      if (w.path) { if (!w.path.length) { w.path = null; return; } [tx, ty] = w.path[0]; }
      else { const n = nodes[w.to]; tx = n.x + w.ox; ty = n.y + w.oy; }
      const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy), s = w.sp * dt;
      if (Math.abs(dx) > 0.3) w.face = dx > 0 ? 'r' : 'l';
      w.anim += dt * w.sp / 6;
      if (d <= s) {
        w.x = tx; w.y = ty;
        if (w.path) { w.path.shift(); return; }
        const nb = nodes[w.to].nb.filter(k => k !== w.node);
        w.node = w.to; w.to = pick(nb.length ? nb : nodes[w.to].nb);
        if (nodes[w.node].edge) { const j = pick(nodes.map((n, i) => i).filter(i => !nodes[i].edge)); Object.assign(w, { x: nodes[j].x, y: nodes[j].y, node: j, to: pick(nodes[j].nb) }); }   // 장터 밖으로 나가면 다른 데서 새로 들어온다
        if (Math.random() < 0.25) w.wait = rnd(0.5, 2.5);
      } else { w.x += dx / d * s; w.y += dy / d * s; }
    }

    function startPhase(i) {
      P = PHASES[i]; pi = i; ctx.persist.phase = i;
      ok = ok && i > 0 ? ok : walker(OKDAN);
      const [sx, sy] = N(P.start);
      Object.assign(ok, { x: sx, y: sy, ox: 0, oy: 0, sp: P.speed * (ctx.easy ? 0.85 : 1), wait: 0, path: toPath(P.path), step: 0 });
      people = (people || []).filter(p => p.decoy == null).slice(0, P.crowd);
      while (people.length < P.crowd) people.push(walker(pick(CROWD)));
      DECOYS.slice(0, P.decoys).forEach((l, k) => people.push(Object.assign(walker(l), { decoy: k })));
      talk = null; wind = null; t = 0;
      lampOn = P.lamps ? 0 : -1;
      say(i === 0 ? '마우스로 옥단을 눈으로 쫓아라. 눈이 떨어지면 놓친다.' : i === 1 ? '등롱이 켜진다. 닮은 여인이 섞였다 — 갈옷에 물허벅을 진 사람이 옥단이다.' : '바람이 거세진다. 옥단의 차림을 잊지 마라.', 3);
    }
    loss = 0;
    startPhase(pi);
    // 처음 따라 하기: 첫 말풍선은 바로, 나머지는 그 일이 처음 벌어질 때 띄운다
    ctx.tip('옥단이다 — 마우스를 올려 두라', { at: () => [Math.max(40, ok.x) * S, (ok.y - 32) * S], until: () => onT > 1 });

    // 숨은 옥단이 나올 자리: 앞길에서 처음으로 가려지지 않은 점
    const exitPoint = () => (ok.path || []).find(n => typeof n[0] === 'number' && !hiddenAt(n[0], n[1])) || [ok.x, ok.y];

    // ---- 옥단이 걷는 길 ----
    function stepOkdan(dt) {
      const head = ok.path[0];
      if (!head) return 'done';
      if (head[0] === 'talk') {
        const [mx, my] = MERCH[head[2]];
        if (!talk) { talk = { i: head[1], t: 5.5 * (ctx.easy ? 1.2 : 1), rev: heard[head[1]] ? LINES[head[1]].length : 0, mx, my }; ok.face = mx >= ok.x ? 'r' : 'l';
          if (pi === 0) say('옥단이 장사꾼과 말을 나눈다. 계속 보고 있으면 들린다.', 2.4);
          tipTalk = true; }   // 말풍선을 가리던 안내는 뺐다 (아래 자막이 '계속 보고 있으면 들린다'를 이미 알려 준다)
        talk.t -= dt;
        if (talk.t <= 0) {
          if (talk.rev >= LINES[talk.i].length && !heard[talk.i]) { heard[talk.i] = true; ctx.sfx('chime'); }
          talk = null; ok.path.shift();
        }
        return;
      }
      if (head[0] === 'wind') return 'wind';
      const before = ok.path.length;
      stepWalker(ok, dt);
      if (ok.path && ok.path.length < before) {
        ok.step++;
        if (P.twin && ok.step === P.twin.at) {   // 차일 밑에 닮은 여인을 미리 세워 둔다: 같이 있다가 엇갈려 나온다
          const d = people.find(p => p.decoy === 0);
          const tp = toPath(P.twin.path);
          const [fx, fy] = N(P.twin.from);
          if (d) Object.assign(d, { x: fx, y: fy, path: tp, wait: 0, sp: ok.sp * 1.15, oy: 0, ox: 0 });
          if (d) say('닮은 여인이 골목에서 내려와 옥단 뒤를 따른다. 갈림길에서 놓치지 마라!', 2.6);
        }
      }
      if (!ok.path || !ok.path.length) return 'done';
    }

    // ---- 마우스 ----
    const toBuf = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width / S, (e.clientY - r.top) / r.height * cv.height / S]; };
    // 휴대폰: 손가락으로 끌면 손이 옥단을 가린다 → 왼쪽 패드(상하좌우)로 눈을 옮기고, 마지막엔 '짚기' 단추나 옥단을 눌러 짚는다
    if (!ctx.touch) {
      cv.addEventListener('pointermove', e => { gaze = toBuf(e); });
      cv.addEventListener('pointerleave', () => { gaze = null; });
    }
    cv.addEventListener('pointerdown', e => { if (ctx.touch && !pickSt?.open) return; gaze = toBuf(e); if (pickSt?.open) choose(gaze[0], gaze[1]); });
    ctx.onKey(k => { if (k === 'space' && pickSt?.open && gaze) choose(gaze[0], gaze[1]); });
    const GAZE_SP = 92;   // 방향 키 · 패드로 눈을 옮기는 빠르기 (판 도트 / 초)
    function moveGaze(dt) {
      const k = ctx.keys, dx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), dy = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0);
      if (!dx && !dy) return;
      if (!gaze) gaze = center(ok);
      // 휴대폰 방향 패드: 민 만큼만 빨라진다 (살짝 = 사람 걸음쯤 → 끝까지 = 키보드와 같은 빠르기). 8방향 고정 빠르기라 미세 조절이 어렵던 것 (12-21 작성자 지적)
      const st = ctx.stick;
      if (ctx.touch && st && (st.x || st.y)) {
        const m = Math.min(1, Math.hypot(st.x, st.y)), c = Math.max(0, (m - 0.355) / 0.645), sp = 14 + (GAZE_SP - 14) * c * c;
        gaze = [Math.max(0, Math.min(BW, gaze[0] + st.x / m * sp * dt)), Math.max(8, Math.min(BH, gaze[1] + st.y / m * sp * dt))];
        return;
      }
      const n = dx && dy ? 0.707 : 1;   // 대각선도 같은 빠르기
      gaze = [Math.max(0, Math.min(BW, gaze[0] + dx * n * GAZE_SP * dt)), Math.max(8, Math.min(BH, gaze[1] + dy * n * GAZE_SP * dt))];
    }
    cv.style.cursor = 'none';

    const center = w => [w.x, w.y - BODY];
    const gazeOn = w => gaze && Math.hypot(gaze[0] - center(w)[0], gaze[1] - center(w)[1]) < R;

    function choose(x, y) {
      const all = [ok, ...people].filter(w => Math.abs(w.x - x) < 8 && y > w.y - 29 && y < w.y + 1).sort((a, c) => c.y - a.y);
      const w = all[0];
      if (!w) return;
      if (w === ok) {
        pickSt.open = false; ctx.sfx('success');
        const n = heard.filter(Boolean).length;
        const res = pickSt.tries === 0 && n >= 2 ? 'great' : 'good';
        ending = { t: 3, res, walk: true };
        say(`찾았다. 옥단이 장터를 빠져나가 연못 쪽으로 간다… (엿들은 말 ${n} / 3)`, 3);
        ctx.persist.phase = 0;
        return;
      }
      pickSt.tries++; pickSt.wrong = w;
      const why = Object.keys(MISS).find(k => w.look[k] !== OKDAN[k]);
      ctx.sfx('bad');
      if (pickSt.tries >= 2) { pickSt.open = false; ending = { t: 2, res: 'fail' }; say(`아니다 — ${MISS[why] || '옥단이 아니다'}. 옥단을 놓쳤다.`, 2.2); }
      else say(`아니다 — ${MISS[why] || '옥단이 아니다'}. 한 번 더.`, 2);
    }

    // ---- 바람: 등롱이 꺼지고, 어둠 속에서 사람들이 섞인다 ----
    function startWind() {
      wind = { t: 0 }; ctx.sfx('whoosh'); say('바람이 분다! 등롱이 꺼진다!', 1.6);
    }
    function shuffleInDark() {
      // 옥단 둘레의 길 위에 닮은 여인들을 세운다. 옥단도 그 자리 중 하나로 간다
      const cx = Math.max(60, Math.min(260, ok.x));
      const cand = [];
      for (const l of LINKS) {
        const [a, b] = l.split('-').map(N);
        for (let k = 0.1; k < 0.95; k += 0.12) cand.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      }
      const spots = [];
      cand.filter(([x, y]) => x > 12 && x < 308 && y > 34 && y < 160 && !hiddenAt(x, y) && Math.abs(x - cx) < 90).sort(() => Math.random() - 0.5)
        .forEach(c => { if (spots.length < 6 && spots.every(o => Math.hypot(o[0] - c[0], (o[1] - c[1]) * 1.4) > 20)) spots.push(c); });
      spots.sort(() => Math.random() - 0.5);
      const ds = people.filter(p => p.decoy != null);
      [ok, ...ds].forEach((w, k) => { const s = spots[k % spots.length]; Object.assign(w, { x: s[0] + rnd(-2, 2), y: s[1] + rnd(-1, 1), path: null, wait: 99, face: Math.random() < 0.5 ? 'l' : 'r' }); });
      people.forEach(p => { if (p.decoy != null) return; p.wait = 99;   // 줄 세운 자리를 가리지 않게 비켜 세운다
        for (const o of spots) if (Math.abs(p.x - o[0]) < 16 && Math.abs(p.y - o[1]) < 18) p.x += p.x < o[0] ? -18 : 18; });
    }

    ctx.expose({
      get ok() { return ok; }, get loss() { return loss; }, get phase() { return pi; }, get heard() { return heard; }, get talk() { return talk; },
      get pickSt() { return pickSt; }, get people() { return people; }, get wind() { return wind; }, R,
      get gaze() { return gaze; }, setGaze(x, y) { gaze = x == null ? null : [x, y]; }, follow() { gaze = center(ok); }, choose, setLoss(v) { loss = v; },
      hidden: () => hiddenAt(ok.x, ok.y), exit: exitPoint, skipTo(i) { startPhase(i); }
    });

    if (ctx.touch && !gaze) gaze = [Math.max(16, center(ok)[0]), Math.max(8, center(ok)[1])];   // 옥단이 화면 밖에서 들어와도 눈은 화면 안에
    return ctx.loop(dt => {
      t += dt; msgT -= dt;
      moveGaze(dt);
      if (ending) {
        ending.t -= dt;
        if (ending.walk) { ok.wait = 0; if (!ok.path?.length || ok.path.some(p => typeof p[0] !== 'number')) ok.path = routeOut(ok); ok.sp = 30; stepWalker(ok, dt); }
        draw(); return ending.t <= 0 ? ending.res : undefined;
      }
      for (const p of people) stepWalker(p, dt);

      if (pickSt) {
        if (pickSt.open) { pickSt.t -= dt; if (pickSt.t <= 0) { pickSt.t = 0; choose(-99, -99); pickSt.tries++; if (pickSt.tries >= 2) { pickSt.open = false; ending = { t: 2, res: 'fail' }; say('머뭇거리는 사이 옥단을 놓쳤다.', 2); } else { pickSt.t = 8 * ctx.ease; say('서둘러라! 한 번 더.', 1.6); } } }
        amb = 0.44; draw(); return;
      }
      if (wind) {
        wind.t += dt;
        amb = wind.t < 0.6 ? 0.38 - wind.t * 0.5 : wind.t < 3.4 ? 0.06 : 0.44;
        if (wind.t > 0.6 && !wind.shuf) { wind.shuf = true; shuffleInDark(); }
        if (wind.t >= 3.4) { pickSt = { open: true, t: 10 * ctx.ease, tries: 0 }; ctx.sfx('alert'); say('등롱이 다시 켜졌다. 옥단은 누구인가? 클릭해 짚어라!', 7);
          if (!tipPick) { tipPick = true; ctx.tip('이 차림을 찾아 클릭하라', { at: [1150, 586], until: () => !pickSt?.open, min: 0 }); } }
        draw(); return;
      }

      const r = stepOkdan(dt);
      if (r === 'wind') startWind();
      else if (r === 'done') { if (pi < 2) startPhase(pi + 1); }

      // 놓침: 보이면 눈이 닿아야, 가려지면 나올 자리 근처만 보고 있어도 된다
      const hid = hiddenAt(ok.x, ok.y);
      if (hid && !hintHide && pi === 0) { hintHide = true; say('흰 차일 밑으로 들어갔다. 어디서 나올지 지켜보라.', 2.4);
        ctx.tip('여기로 나온다 — 지켜보라', { at: () => { const e = exitPoint(); return [e[0] * S, (e[1] - 30) * S]; }, until: () => !hiddenAt(ok.x, ok.y), min: 0 }); }
      if (gazeOn(ok)) onT += dt;
      const on = gazeOn(ok), ex = exitPoint();
      const near = gaze && Math.min(Math.hypot(gaze[0] - ok.x, gaze[1] - ok.y + BODY), Math.hypot(gaze[0] - ex[0], gaze[1] - ex[1] + BODY)) < R * 2.6;
      let gain = on && !hid ? -36 : hid ? (near ? 3 : 18) : 18;   // 눈을 떼면 약 5.5초 만에 놓친다 (완화: 4초 → 5.5초)
      if (pi === 0 && t < 3) gain = Math.min(gain, 0);
      if (gain > 0) gain /= ctx.ease;
      loss = Math.max(0, Math.min(100, loss + gain * dt));
      if (talk && on && !hid) talk.rev = Math.min(LINES[talk.i].length, talk.rev + dt * LINES[talk.i].length / 3.3);
      if (loss > 60) { heartT -= dt; if (heartT <= 0) { heartT = 0.8; ctx.sfx('heart'); } }
      if (loss >= 100) { ending = { t: 2, res: 'fail' }; ctx.sfx('fail'); say('인파 속에서 옥단을 놓쳤다.', 2.2); }
      if (P.lamps && lampOn < LAMPS.length) lampOn = Math.min(LAMPS.length, lampOn + dt * 8);
      amb += ((P.amb) - amb) * Math.min(1, dt * 1.5);
      draw();
    });

    // ---------- 그리기 (두 배 판) ----------
    function sprite(w, x, y, bob) {
      const flip = w.face === 'l';
      if (A) { const [sh, n, i] = w.look.sp; cell(h, sh, n, i, x * 2 - art(sh).naturalWidth / n / 2, y * 2 - bob, flip); return; }
      const f = codeSprite(w.look)[flip ? 'l' : 'r'][0];
      h.drawImage(f, Math.round(x * 2 - 12), Math.round(y * 2 - 40 - bob), 24, 40);
    }
    function draw() {
      if (A) h.drawImage(art('bg_market'), 0, 12, 640, 336, 0, 0, 640, 336);
      else { h.fillStyle = C.earth; h.fillRect(0, 0, 640, 336); }
      const ents = [];
      MERCH.forEach(([x, y, f]) => ents.push({ y, d: () => A ? cell(h, 'villagers', 8, 4, x * 2 - 19, y * 2, f === 'l') : h.drawImage(codeSprite({ robe: 'apron', head: 'towel', ribbon: 'none', carry: 'none' })[f][0], x * 2 - 12, y * 2 - 40, 24, 40) }));
      for (const w of [ok, ...people]) {
        const still = w.wait > 0 || (w === ok && talk);
        const bob = !still && Math.floor(w.anim) % 2 ? 2 : 0;
        ents.push({ y: w.y, d: () => {
          h.fillStyle = C.shade; h.beginPath(); h.ellipse(Math.round(w.x * 2), Math.round(w.y * 2), 9, 3, 0, 0, Math.PI * 2); h.fill();
          const cn = canopyAt(w.x, w.y);
          if (!cn) return sprite(w, w.x, w.y, bob);
          // 차일 밑: 위에서 내려다보면 머리 · 몸은 천에 가리고 다리만 보인다
          h.save(); h.beginPath(); h.rect(0, Math.round(edgeBelow(cn, w.x) * 2), 640, 336); h.clip(); sprite(w, w.x, w.y, bob); h.restore();
        } });
      }
      CANOPY.forEach((c, i) => ents.push({ y: c.base, d: () => h.drawImage(canopyImg[i].c, canopyImg[i].x, canopyImg[i].y) }));
      ents.sort((a, c) => a.y - c.y).forEach(e => e.d());

      // 빛 (등롱 · 달빛)
      const lights = [], lit = P.lamps && !(wind && wind.t > 0.3 && wind.t < 3.4);
      const flick = 0.92 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.03;
      LAMPS.forEach(([x, y], k) => { if (lit && lampOrder.indexOf(k) < lampOn) lights.push({ x: x * 2, y: y * 2 + 12, r: 96, i: 0.8 * flick, warm: 1, sq: 1.1 }); });
      if (wind && wind.t >= 0.6 && wind.t < 3.4) lights.push({ x: 600, y: 0, r: 240, i: 0.12, warm: 0 });   // 달빛 한 줄기
      shadePass(h, 640, 336, lights, amb);
      LAMPS.forEach(([x, y], k) => {
        const on = lit && lampOrder.indexOf(k) < lampOn, X = Math.round(x * 2), Y = Math.round(y * 2);
        h.fillStyle = C.ink; h.fillRect(X, Y - 4, 1, 4);
        h.fillStyle = on ? C.flame : C.redD; h.fillRect(X - 2, Y, 5, 7);
        if (on) { h.fillStyle = C.flameW; h.fillRect(X - 1, Y + 2, 3, 3); }
      });

      // 강림의 눈: 둘레를 살짝 어둡게 (프레임 드랍 대책: 1280 화면 대신 반 해상도 버퍼에 칠한다)
      if (gaze && !pickSt) {
        const gx = gaze[0] * 2, gy = gaze[1] * 2, rr = R * 2;
        const grd = h.createRadialGradient(gx, gy, rr * 0.9, gx, gy, rr * 4.5);
        grd.addColorStop(0, 'rgba(7,6,10,0)'); grd.addColorStop(1, 'rgba(7,6,10,.38)');
        h.fillStyle = grd; h.fillRect(0, 0, 640, 336);
      }
      g.drawImage(hb, 0, 0, BW * S, BH * S);
      hud();
    }

    function hud() {
      const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
      if (gaze) {
        const gx = gaze[0] * S, gy = gaze[1] * S, rr = pickSt ? 10 : R * S;
        g.strokeStyle = 'rgba(236,228,208,.85)'; g.lineWidth = 2;
        g.beginPath(); g.arc(gx, gy, rr, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(236,228,208,.85)'; g.fillRect(gx - 2, gy - 2, 4, 4);
      }
      // 말 (옥단 머리 위)
      if (talk) {
        const line = LINES[talk.i], n = Math.floor(talk.rev);
        const text = '옥단: “' + line.slice(0, n) + line.slice(n).replace(/[^\s…]/g, '·') + '”';
        g.font = font(19);
        // 머리 위로 한 뼘 띄우고 꼬리로 옥단을 가리킨다 (얼굴 · 몸을 가리지 않게)
        const hx = ok.x * S, hy = (ok.y - 30) * S - 6;
        const w = g.measureText(text).width + 36, x = Math.max(20, Math.min(1260 - w, hx - w / 2)), y = Math.max(150, hy - 70);
        g.fillStyle = 'rgba(236,228,208,.96)'; g.fillRect(x, y, w, 40); g.strokeStyle = '#1d1a16'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, 38);
        if (y + 40 < hy) { const tx = Math.max(x + 16, Math.min(x + w - 16, hx)); g.beginPath(); g.moveTo(tx - 9, y + 39); g.lineTo(hx, hy); g.lineTo(tx + 9, y + 39); g.closePath(); g.fillStyle = 'rgba(236,228,208,.96)'; g.fill(); g.beginPath(); g.moveTo(tx - 9, y + 40); g.lineTo(hx, hy); g.lineTo(tx + 9, y + 40); g.stroke(); }
        g.fillStyle = n >= line.length ? '#a3291b' : '#1d1a16'; g.fillText(text, x + 18, y + 27);
      }
      // 고르다 틀린 사람
      if (pickSt?.open && pickSt.wrong) { const w = pickSt.wrong; g.strokeStyle = '#b23a26'; g.lineWidth = 3; g.strokeRect(w.x * S - 34, (w.y - 30) * S, 68, 124); }
      // 정보판 (구간 · 놓침 · 엿들은 말 · 고를 시간 · 자막)
      board.set({
        status: pickSt?.open ? ['옥단은 누구인가 — 클릭해 짚어라', 'warn'] : [`${pi + 1} / 3 · ${P.name}`, loss > 70 ? 'warn' : ''],
        bars: { loss: loss / 100 }, time: pickSt?.open ? pickSt.t : null,
        clues: heard.map((v, i) => (v ? HEARD[i] : null)),
        say: msgT > 0 && !ctx.demo ? msg : ''
      });
    }
  }
};
