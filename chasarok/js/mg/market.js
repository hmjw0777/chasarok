// ③ 장터 인파 추적 (도트 · 3/4 내려다보기 · 마우스): 해 질 녘 장터, 사람들 사이로 옥단을 눈으로 쫓는다
// 마우스가 강림의 시선이다. 시선이 옥단에게서 떨어지면 '놓침'이 차오른다.
// 천막 뒤로 지나가면 가려진다 → 나올 자리를 지켜본다. 장사꾼과 말할 때 계속 보고 있으면 말이 들린다(단서).
// 비슷한 차림의 여인들이 섞이고, 마지막엔 바람에 등롱이 꺼진다. 다시 켜졌을 때 옥단을 짚어야 한다.
// 옥단의 표: 갈옷 · 붉은 댕기 · 물허벅. 닮은 여인은 셋 중 둘만 맞는다.
import { makeCanvas } from '../minigame.js';
import { paletteLUT, lightPass } from './pixel.js';

const BW = 320, BH = 168, S = 4;
const LANES = [50, 77, 116, 152];          // 가로 길 (77 은 가운데 천막 뒤로 난 길: 지나가면 가려진다)
const GAPS = [22, 112, 208, 298];          // 세로 길
const EDGE = [-12, 332];
const ISLANDS = [[34, 100], [124, 196], [220, 286]];   // 가운데 천막 (지붕 56~82, 판대 92~98)
const FRONT = [[38, 104], [146, 226], [250, 322]];     // 앞쪽 천막 (지붕 136~ : 아래 길이 가려진다)
const TOPS = [[30, 92, 'r'], [104, 196, 'w'], [212, 292, 'n']];   // 뒤쪽 가게 줄
const inX = (x, rs) => rs.some(([a, b]) => x > a + 2 && x < b - 2);
const hiddenAt = (x, y) => (y > 62 && y < 85 && inX(x, ISLANDS)) || (y > 138 && inX(x, FRONT));

const C = {
  ink: '#07060a', dark: '#1e151b', shade: '#5c3533', stone: '#625352', stoneL: '#7f6f68', mortar: '#3f3d52',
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

// 옥단 = 갈옷 + 붉은 댕기 + 물허벅. 닮은 여인은 셋 중 둘만 맞는다
const OKDAN = { robe: 'galot', head: 'bun', ribbon: 'red', carry: 'jar' };
const DECOYS = [
  { robe: 'galot', head: 'bun', ribbon: 'red', carry: 'basket' },
  { robe: 'indigo', head: 'bun', ribbon: 'red', carry: 'jar' },
  { robe: 'galot', head: 'bun', ribbon: 'blue', carry: 'jar' },
  { robe: 'paper', head: 'bun', ribbon: 'red', carry: 'jar' },
  { robe: 'galot', head: 'bun', ribbon: 'none', carry: 'jar' }
];
const MISS = { robe: '갈옷이 아니다', ribbon: '붉은 댕기가 아니다', carry: '물허벅이 아니다' };

// 구간: 옥단이 걷는 길 (점 · 'talk' 는 장사꾼과 말하는 자리)
const PHASES = [
  { name: '해 질 녘 장터', amb: 0.95, lamps: false, crowd: 12, decoys: 0, speed: 21, start: [-10, 116],
    path: [[22, 116], [22, 50], [150, 50], ['talk', 0, 150, 40], [208, 50], [208, 77], [112, 77], [112, 116], [240, 116]] },
  { name: '등롱이 켜진다', amb: 0.44, lamps: true, crowd: 22, decoys: 3, speed: 24, start: [240, 116],
    path: [[298, 116], [298, 152], [112, 152], [112, 116], [66, 116], ['talk', 1, 66, 96], [22, 116], [22, 77], [112, 77], [112, 50], [260, 50]],
    twin: { at: 7, path: [[60, 77], [112, 77], [112, 116], [180, 116], [208, 116], [208, 152]] } },   // 천막 뒤에서 같이 나와 갈라진다
  { name: '바람 부는 장터', amb: 0.38, lamps: true, crowd: 26, decoys: 5, speed: 27, start: [260, 50],
    path: [[298, 50], [298, 77], [208, 77], [208, 116], [252, 116], ['talk', 2, 252, 96], ['wind']] }
];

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

// 길 그물 (사람이 오가는 점과 이웃)
function buildGraph() {
  const nodes = [], key = (x, y) => x + ',' + y, idx = {};
  const add = (x, y) => { const k = key(x, y); if (idx[k] == null) { idx[k] = nodes.length; nodes.push({ x, y, nb: [] }); } return idx[k]; };
  const link = (a, b) => { nodes[a].nb.push(b); nodes[b].nb.push(a); };
  for (const y of LANES) {
    const xs = y === 77 ? GAPS : [EDGE[0], ...GAPS, EDGE[1]];
    for (let i = 1; i < xs.length; i++) link(add(xs[i - 1], y), add(xs[i], y));
  }
  for (const x of GAPS) for (let i = 1; i < LANES.length; i++) link(add(x, LANES[i - 1]), add(x, LANES[i]));
  return nodes;
}

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const CROWD_LOOKS = () => {
  const robe = pick(['paper', 'paper', 'indigo', 'stone', 'galot', 'indigo']);
  const man = Math.random() < 0.45;
  return man ? { robe, head: pick(['gat', 'towel', 'gat']), ribbon: 'none', carry: pick(['none', 'jige', 'none', 'basket']) }
             : { robe: robe === 'galot' ? 'stone' : robe, head: pick(['towel', 'bun']), ribbon: 'none', carry: pick(['basket', 'none', 'basket']) };
};

export const market = {
  info: () => ({
    title: '장터 인파 추적',
    goal: '옥단에게서 눈을 떼지 말고, 등롱이 다시 켜지면 옥단을 짚어라.',
    desc: '해 질 녘 장터. 사람들 사이로 물허벅을 진 옥단이 지나간다. 놓치지 마라.',
    how: [
      '마우스가 강림의 눈이다. 옥단 위에 눈을 올려 두고 따라가라. 눈이 떨어지면 ‘놓침’이 차오른다.',
      '천막 뒤로 들어가면 가려진다. 나올 자리를 지켜보라. 장사꾼과 말할 때 계속 보고 있으면 말이 들린다.',
      '옥단은 갈옷 · 붉은 댕기 · 물허벅. 닮은 여인이 섞인다. 바람에 등롱이 꺼졌다 켜지면, 옥단을 클릭해 짚어라.'
    ],
    keys: [['마우스', '눈으로 쫓기'], ['클릭', '옥단 짚기 (마지막)'], ['방향키', '눈 옮기기'], ['Space', '눈이 닿은 사람 짚기']],
    grade: '말을 두 번 이상 엿듣고 한 번에 짚으면 대성공 · 끝까지 놓치지 않고 짚으면 성공'
  }),

  // 예시 영상: 눈으로 쫓기 → 엿듣기 → 천막 뒤 → (마지막 구간으로 건너뛰어) 바람 · 짚기
  demo: {
    flags: [],
    max: 28,
    async script(api) {
      const D = api.D;
      let gx = 560, gy = 420;
      const aim = (x, y, k) => { gx += (x - gx) * k; gy += (y - gy) * k; api.move(gx, gy); };
      const onHer = (k = 0.3) => aim(D.ok.x * S, (D.ok.y - 10) * S, k);
      const follow = (cond, s) => api.until(() => { onHer(); return cond(); }, s);
      // 앞길은 줄이고 걸음은 조금 빠르게 (영상 길이 때문)
      Object.assign(D.ok, { x: 70, y: 50, sp: 28 }); D.ok.path.splice(0, 2);
      api.move(gx, gy);
      api.say('마우스가 강림의 눈이다. 옥단 위에 올려 두라');
      api.follow(2);
      await api.until(() => { onHer(0.08); return false; }, 1.8);
      api.say('눈을 떼면 오른쪽 위 ‘놓침’이 차오른다');
      await follow(() => D.talk, 6);
      api.say('장사꾼과 말할 때 계속 보고 있으면 말이 들린다');
      await follow(() => D.talk && D.talk.rev >= LINES[D.talk.i].length, 5);
      if (D.talk) D.talk.t = Math.min(D.talk.t, 1);
      await follow(() => !D.talk, 2);
      api.say('다 들으면 왼쪽 위 ‘엿들은 말’ 칸이 찬다');
      await follow(() => D.hidden(), 6);
      api.say('천막 뒤로 숨었다 — 나올 자리를 지켜보라');
      const ex = D.ok.path[0] || [112, 77];
      await api.glide((ex[0] + 8) * S, (ex[1] - 10) * S, 0.6); gx = (ex[0] + 8) * S; gy = (ex[1] - 10) * S;
      await api.until(() => !D.hidden(), 5);
      api.say('나왔다. 다시 눈을 올려 두라');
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
      await api.click(D.ok.x * S, (D.ok.y - 14) * S);
      if (D.pickSt?.open) { await api.wait(0.6); await api.click(D.ok.x * S, (D.ok.y - 15) * S); }
      api.say('찾았다! 두 번 엿듣고 한 번에 짚으면 대성공');
      await api.wait(2.5);
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const cv = g.canvas;
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d', { willReadFrequently: true }); b.imageSmoothingEnabled = false;
    const lut = paletteLUT();
    const okCard = person(OKDAN, 0);
    const nodes = buildGraph();
    const nodeAt = (x, y) => nodes.findIndex(n => n.x === x && n.y === y);

    const wis = ctx.stat('wis');
    const R = (12 + wis * 0.4) * (ctx.easy ? 1.3 : 1);     // 눈이 닿는 폭 (판 도트)
    const heard = ctx.persist.heard ||= [false, false, false];
    let pi = ctx.persist.phase || 0, P;
    let ok, people, merchants, lamps, loss, t, msg = '', msgT = 0, talk = null, wind = null, pickSt = null, ending = null;
    let gaze = null, hintHide = false, heartT = 0, lampOn = 0, amb = 1, onT = 0, tipTalk = false, tipPick = false;
    const say = (s, d = 2.2) => { msg = s; msgT = d; };

    // ---- 무대 (가게 · 등롱 · 장사꾼) ----
    const ground = document.createElement('canvas'); ground.width = BW; ground.height = BH;
    (() => {
      const q = ground.getContext('2d');
      q.fillStyle = C.earth; q.fillRect(0, 0, BW, BH);
      for (let i = 0; i < 900; i++) { q.fillStyle = Math.random() < 0.5 ? C.earthL : C.earthD; q.fillRect(Math.random() * BW | 0, Math.random() * BH | 0, 1, 1); }
      for (const y of [50, 116, 152]) for (let x = 0; x < BW; x += 3) { if (Math.random() < 0.5) { q.fillStyle = C.earthL; q.fillRect(x, y - 3 + (Math.random() * 6 | 0), 2, 1); } }
      // 뒤 돌담 + 하늘
      q.fillStyle = C.redD; q.fillRect(0, 0, BW, 5);
      q.fillStyle = C.stone; q.fillRect(0, 5, BW, 13);
      for (let y = 5; y < 18; y += 4) for (let x = (y % 8 ? 0 : 3); x < BW; x += 7) { q.fillStyle = C.mortar; q.fillRect(x, y, 1, 4); q.fillRect(x, y, 7, 1); }
      for (let x = 0; x < BW; x += 2) { q.fillStyle = C.stoneL; if (Math.random() < 0.3) q.fillRect(x, 6 + (Math.random() * 10 | 0), 2, 1); }
      // 뒤쪽 가게 줄
      for (const [a, z, col] of TOPS) stall(q, a, z, 18, 34, 42, col);
    })();
    function stall(q, a, z, top, roofB, base, col) {
      const cols = { r: [C.red, C.paper], w: [C.paper, C.stoneL], n: [C.indigo, C.indigoL], s: [C.straw, C.strawD] }[col];
      q.fillStyle = C.earthD; q.fillRect(a + 2, roofB, 2, base - roofB); q.fillRect(z - 4, roofB, 2, base - roofB);
      for (let x = a; x < z; x++) { q.fillStyle = Math.floor((x - a) / 6) % 2 ? cols[1] : cols[0]; q.fillRect(x, top, 1, roofB - top); }
      q.fillStyle = C.dark; q.fillRect(a, roofB - 1, z - a, 1);
      for (let x = a; x < z; x += 3) { q.fillStyle = cols[0]; q.fillRect(x, roofB, 2, 1); }
      q.fillStyle = C.earthD; q.fillRect(a + 3, base - 6, z - a - 6, 6); q.fillStyle = C.earthL; q.fillRect(a + 3, base - 6, z - a - 6, 1);
      for (let x = a + 6; x < z - 6; x += 5) { q.fillStyle = pick([C.paper, C.amber, C.strawD, C.indigoL, C.jarL]); q.fillRect(x, base - 8, 3, 2); }
    }
    const islandImg = ISLANDS.map(([a, z], i) => { const c = document.createElement('canvas'); c.width = BW; c.height = BH; stall(c.getContext('2d'), a, z, 56, 82, 98, ['s', 'r', 'n'][i]); return c; });
    const frontImg = FRONT.map(([a, z], i) => { const c = document.createElement('canvas'); c.width = BW; c.height = BH; const q = c.getContext('2d');
      const cols = [[C.paper, C.stoneL], [C.indigo, C.indigoL], [C.red, C.paper]][i];
      for (let x = a; x < z; x++) { q.fillStyle = Math.floor((x - a) / 7) % 2 ? cols[1] : cols[0]; q.fillRect(x, 138, 1, 40); }
      q.fillStyle = C.dark; q.fillRect(a, 137, z - a, 1); for (let x = a; x < z; x += 3) { q.fillStyle = cols[0]; q.fillRect(x, 136, 2, 1); }
      return c; });
    const lampPos = [...TOPS.flatMap(([a, z]) => [[a + 4, 36], [z - 5, 36]]), ...ISLANDS.flatMap(([a, z]) => [[a + 4, 84], [z - 5, 84]]), ...FRONT.map(([a, z]) => [(a + z) / 2, 134])];
    const lampOrder = lampPos.map((_, i) => i).sort(() => Math.random() - 0.5);

    const MLOOK = { robe: 'apron', head: 'towel', ribbon: 'none', carry: 'none' };
    const mfr = frames(MLOOK);
    merchants = [[150, 40, 'r'], [66, 96, 'r'], [252, 96, 'l'], [60, 40, 'l'], [250, 40, 'r'], [160, 96, 'l']];

    // ---- 사람들 ----
    function walker(look, at) {
      const n = at ?? Math.floor(Math.random() * nodes.length);
      return { look, fr: frames(look), x: nodes[n].x, y: nodes[n].y, node: n, prev: -1, to: n, ox: rnd(-5, 5), oy: rnd(-3, 3), sp: rnd(12, 22), wait: rnd(0, 2), face: 'r', anim: Math.random(), path: null };
    }
    function stepWalker(w, dt) {
      if (w.wait > 0) { w.wait -= dt; return; }
      let tx, ty;
      if (w.path) { if (!w.path.length) { w.path = null; return; } [tx, ty] = w.path[0]; }
      else { const n = nodes[w.to]; tx = n.x + w.ox; ty = n.y + (n.y === 77 ? Math.min(w.oy, 2) : w.oy); }
      const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy), s = w.sp * dt;
      if (Math.abs(dx) > 0.3) w.face = dx > 0 ? 'r' : 'l';
      w.anim += dt * w.sp / 6;
      if (d <= s) {
        w.x = tx; w.y = ty;
        if (w.path) { w.path.shift(); return; }
        const nb = nodes[w.to].nb.filter(k => k !== w.node);
        w.node = w.to; w.to = pick(nb.length ? nb : nodes[w.to].nb);
        if (Math.random() < 0.25) w.wait = rnd(0.5, 2.5);
      } else { w.x += dx / d * s; w.y += dy / d * s; }
    }

    function startPhase(i) {
      P = PHASES[i]; pi = i; ctx.persist.phase = i;
      ok = ok && i > 0 ? ok : walker(OKDAN);
      Object.assign(ok, { x: P.start[0], y: P.start[1], ox: 0, oy: 0, sp: P.speed * (ctx.easy ? 0.85 : 1), wait: 0, path: P.path.map(p => p.slice()), step: 0 });
      people = (people || []).filter(p => p.decoy == null).slice(0, P.crowd);
      while (people.length < P.crowd) people.push(walker(CROWD_LOOKS()));
      DECOYS.slice(0, P.decoys).forEach((l, k) => people.push(Object.assign(walker(l), { decoy: k })));
      talk = null; wind = null; t = 0;
      if (P.lamps) lampOn = Math.min(lampOn, 0); else lampOn = -1;
      say(i === 0 ? '마우스로 옥단을 눈으로 쫓아라. 눈이 떨어지면 놓친다.' : i === 1 ? '등롱이 켜진다. 닮은 차림이 섞였다 — 갈옷 · 붉은 댕기 · 물허벅.' : '바람이 거세진다. 옥단의 차림을 잊지 마라.', 3);
    }
    loss = 0;
    startPhase(pi);
    // 처음 따라 하기: 첫 말풍선은 바로, 나머지는 그 일이 처음 벌어질 때 띄운다
    ctx.tip('옥단이다 — 마우스를 올려 두라', { at: () => [Math.max(40, ok.x) * S, (ok.y - 22) * S], until: () => onT > 1 });

    // ---- 옥단이 걷는 길 ----
    function stepOkdan(dt) {
      const head = ok.path[0];
      if (!head) return 'done';
      if (head[0] === 'talk') {
        if (!talk) { talk = { i: head[1], t: 5.5 * (ctx.easy ? 1.2 : 1), rev: heard[head[1]] ? LINES[head[1]].length : 0, mx: head[2], my: head[3] }; ok.face = head[2] >= ok.x ? 'r' : 'l';
          if (pi === 0) say('옥단이 장사꾼과 말을 나눈다. 계속 보고 있으면 들린다.', 2.4);
          if (!tipTalk) { tipTalk = true; ctx.tip('눈을 떼지 말라 — 말이 들린다', { at: () => [ok.x * S, (ok.y - 22) * S], until: () => !talk || talk.rev >= LINES[talk.i].length, min: 0 }); } }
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
        if (P.twin && ok.step === P.twin.at) {   // 천막 뒤에 닮은 여인을 미리 세워 둔다: 같이 나와서 갈라진다
          const d = people.find(p => p.decoy === 0);
          if (d) Object.assign(d, { x: P.twin.path[0][0], y: P.twin.path[0][1], path: P.twin.path.slice(1).map(p => p.slice()), wait: 0, sp: ok.sp, oy: 0, ox: 0 });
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
      const n = dx && dy ? 0.707 : 1;   // 대각선도 같은 빠르기
      if (!gaze) gaze = center(ok);
      gaze = [Math.max(0, Math.min(BW, gaze[0] + dx * n * GAZE_SP * dt)), Math.max(20, Math.min(BH, gaze[1] + dy * n * GAZE_SP * dt))];
    }
    cv.style.cursor = 'none';

    const center = w => [w.x, w.y - 10];
    const gazeOn = w => gaze && Math.hypot(gaze[0] - center(w)[0], gaze[1] - center(w)[1]) < R;

    function choose(x, y) {
      const all = [ok, ...people].filter(w => Math.abs(w.x - x) < 6 && y > w.y - 20 && y < w.y + 1).sort((a, c) => c.y - a.y);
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
      // 옥단 둘레에 닮은 여인들을 세운다. 옥단도 그 자리 중 하나로 간다
      const cx = Math.max(60, Math.min(260, ok.x));
      const cand = [];
      for (const y of [50, 116]) for (let x = 14; x < 310; x += 8) cand.push([x, y]);
      for (const x of GAPS) for (const y of [77, 96]) cand.push([x, y]);
      const spots = [];
      cand.filter(([x, y]) => !hiddenAt(x, y) && Math.abs(x - cx) < 80).sort(() => Math.random() - 0.5)
        .forEach(c => { if (spots.length < 6 && spots.every(o => Math.hypot(o[0] - c[0], (o[1] - c[1]) * 1.4) > 18)) spots.push(c); });
      spots.sort(() => Math.random() - 0.5);
      const ds = people.filter(p => p.decoy != null);
      [ok, ...ds].forEach((w, k) => { const s = spots[k % spots.length]; Object.assign(w, { x: s[0] + rnd(-3, 3), y: s[1] + rnd(-2, 2), path: null, wait: 99, face: Math.random() < 0.5 ? 'l' : 'r' }); });
      people.forEach(p => { if (p.decoy != null) return; p.wait = 99;   // 줄 세운 자리를 가리지 않게 비켜 세운다
        for (const o of spots) if (Math.abs(p.x - o[0]) < 12 && Math.abs(p.y - o[1]) < 14) p.x += p.x < o[0] ? -14 : 14; });
    }

    ctx.expose({
      get ok() { return ok; }, get loss() { return loss; }, get phase() { return pi; }, get heard() { return heard; }, get talk() { return talk; },
      get pickSt() { return pickSt; }, get people() { return people; }, get wind() { return wind; }, R,
      get gaze() { return gaze; }, setGaze(x, y) { gaze = x == null ? null : [x, y]; }, follow() { gaze = center(ok); }, choose, setLoss(v) { loss = v; },
      hidden: () => hiddenAt(ok.x, ok.y), skipTo(i) { startPhase(i); }
    });

    if (ctx.touch && !gaze) gaze = [Math.max(16, center(ok)[0]), center(ok)[1]];   // 옥단이 화면 밖에서 들어와도 눈은 화면 안에
    return ctx.loop(dt => {
      t += dt; msgT -= dt;
      moveGaze(dt);
      if (ending) {
        ending.t -= dt;
        if (ending.walk) { ok.wait = 0; ok.path = ok.path?.length ? ok.path : [[340, ok.y]]; ok.sp = 30; stepWalker(ok, dt); }
        draw(); return ending.t <= 0 ? ending.res : undefined;
      }
      for (const p of people) stepWalker(p, dt);

      if (pickSt) {
        if (pickSt.open) { pickSt.t -= dt; if (pickSt.t <= 0) { pickSt.t = 0; choose(-99, -99); pickSt.tries++; if (pickSt.tries >= 2) { pickSt.open = false; ending = { t: 2, res: 'fail' }; say('머뭇거리는 사이 옥단을 놓쳤다.', 2); } else { pickSt.t = 6 * ctx.ease; say('서둘러라! 한 번 더.', 1.6); } } }
        amb = 0.44; draw(); return;
      }
      if (wind) {
        wind.t += dt;
        amb = wind.t < 0.6 ? 0.38 - wind.t * 0.5 : wind.t < 3.4 ? 0.06 : 0.44;
        if (wind.t > 0.6 && !wind.shuf) { wind.shuf = true; shuffleInDark(); }
        if (wind.t >= 3.4) { pickSt = { open: true, t: 7 * ctx.ease, tries: 0 }; ctx.sfx('alert'); say('등롱이 다시 켜졌다. 옥단은 누구인가? 클릭해 짚어라!', 7);
          if (!tipPick) { tipPick = true; ctx.tip('이 차림을 찾아 클릭하라', { at: [185, 562], until: () => !pickSt?.open, min: 0 }); } }
        draw(); return;
      }

      const r = stepOkdan(dt);
      if (r === 'wind') startWind();
      else if (r === 'done') { if (pi < 2) startPhase(pi + 1); }

      // 놓침: 보이면 눈이 닿아야, 가려지면 나올 자리 근처만 보고 있어도 된다
      const hid = hiddenAt(ok.x, ok.y);
      if (hid && !hintHide && pi === 0) { hintHide = true; say('천막 뒤로 들어갔다. 어디서 나올지 지켜보라.', 2.4);
        ctx.tip('여기로 나온다 — 지켜보라', { at: () => { const n = ok.path?.[0]; return n && typeof n[0] === 'number' ? [n[0] * S, (n[1] - 12) * S] : [ok.x * S, (ok.y - 12) * S]; }, until: () => !hiddenAt(ok.x, ok.y), min: 0 }); }
      if (gazeOn(ok)) onT += dt;
      const on = gazeOn(ok), near = gaze && Math.hypot(gaze[0] - ok.x, gaze[1] - ok.y + 10) < R * 2.6;
      let gain = on && !hid ? -32 : hid ? (near ? 4 : 24) : 26;   // 눈을 떼면 약 4초 만에 놓친다
      if (pi === 0 && t < 3) gain = Math.min(gain, 0);
      if (gain > 0) gain /= ctx.ease;
      loss = Math.max(0, Math.min(100, loss + gain * dt));
      if (talk && on && !hid) talk.rev = Math.min(LINES[talk.i].length, talk.rev + dt * LINES[talk.i].length / 3.3);
      if (loss > 60) { heartT -= dt; if (heartT <= 0) { heartT = 0.8; ctx.sfx('heart'); } }
      if (loss >= 100) { ending = { t: 2, res: 'fail' }; ctx.sfx('fail'); say('인파 속에서 옥단을 놓쳤다.', 2.2); }
      if (P.lamps && lampOn < lampPos.length) lampOn = Math.min(lampPos.length, Math.max(0, lampOn) + dt * 8);
      amb += ((P.amb) - amb) * Math.min(1, dt * 1.5);
      draw();
    });

    // ---------- 그리기 ----------
    function draw() {
      b.drawImage(ground, 0, 0);
      const ents = [];
      merchants.forEach(([x, y, f]) => ents.push({ y, d: () => b.drawImage(mfr[f][0], Math.round(x - 6), Math.round(y - 19)) }));
      for (const w of [ok, ...people]) {
        const fr = w.fr[w.face][(w.wait > 0 || (w === ok && talk)) ? 0 : Math.floor(w.anim) % 2];
        ents.push({ y: w.y, d: () => { b.fillStyle = C.shade; b.fillRect(Math.round(w.x - 4), Math.round(w.y), 8, 1); b.drawImage(fr, Math.round(w.x - 6), Math.round(w.y - 19 - (Math.floor(w.anim) % 2 && !w.wait ? 1 : 0))); } });
      }
      ISLANDS.forEach((_, i) => ents.push({ y: 98, d: () => b.drawImage(islandImg[i], 0, 0) }));
      FRONT.forEach((_, i) => ents.push({ y: 200, d: () => b.drawImage(frontImg[i], 0, 0) }));
      ents.sort((a, c) => a.y - c.y).forEach(e => e.d());

      // 빛
      const lights = [], lit = P.lamps && !(wind && wind.t > 0.3 && wind.t < 3.4);
      const flick = 0.92 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.03;
      lampPos.forEach(([x, y], k) => { if (lit && lampOrder.indexOf(k) < lampOn) lights.push({ x, y: y + 6, r: 44, i: 0.8 * flick, warm: 1, sq: 1.1 }); });
      if (wind && wind.t >= 0.6 && wind.t < 3.4) lights.push({ x: 300, y: 0, r: 120, i: 0.12, warm: 0 });   // 달빛 한 줄기
      lightPass(b, BW, BH, lights, lut, amb);
      lampPos.forEach(([x, y], k) => {
        const on = lit && lampOrder.indexOf(k) < lampOn;
        b.fillStyle = C.ink; b.fillRect(x, y - 2, 1, 2);
        b.fillStyle = on ? C.flame : C.redD; b.fillRect(x - 1, y, 3, 4);
        if (on) { b.fillStyle = C.flameW; b.fillRect(x, y + 1, 1, 2); }
      });

      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }

    function hud() {
      const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
      // 강림의 눈: 둘레를 살짝 어둡게
      if (gaze && !pickSt) {
        const gx = gaze[0] * S, gy = gaze[1] * S, rr = R * S;
        const grd = g.createRadialGradient(gx, gy, rr * 0.9, gx, gy, rr * 4.5);
        grd.addColorStop(0, 'rgba(7,6,10,0)'); grd.addColorStop(1, 'rgba(7,6,10,.38)');
        g.fillStyle = grd; g.fillRect(0, 0, 1280, 672);
      }
      if (gaze) {
        const gx = gaze[0] * S, gy = gaze[1] * S, rr = pickSt ? 10 : R * S;
        g.strokeStyle = 'rgba(236,228,208,.85)'; g.lineWidth = 2;
        g.beginPath(); g.arc(gx, gy, rr, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(236,228,208,.85)'; g.fillRect(gx - 2, gy - 2, 4, 4);
      }
      // 말
      if (talk) {
        const line = LINES[talk.i], n = Math.floor(talk.rev);
        const text = '옥단: “' + line.slice(0, n) + line.slice(n).replace(/[^\s…]/g, '·') + '”';
        g.font = font(19);
        const w = g.measureText(text).width + 36, x = Math.max(20, Math.min(1260 - w, ok.x * S - w / 2)), y = Math.max(96, ok.y * S - 128);
        g.fillStyle = 'rgba(7,6,10,.86)'; g.fillRect(x, y, w, 40);
        g.fillStyle = n >= line.length ? '#fcd47c' : '#ece4d0'; g.fillText(text, x + 18, y + 27);
      }
      // 구간 · 엿들은 말
      g.fillStyle = 'rgba(7,6,10,.7)'; g.fillRect(20, 20, 300, 76);
      g.fillStyle = '#ece4d0'; g.font = font(20); g.fillText(`${pi + 1} / 3 · ${P.name}`, 36, 50);
      g.font = font(16); g.fillText('엿들은 말', 36, 80);
      heard.forEach((h, i) => { g.fillStyle = h ? '#f0b358' : '#2a2838'; g.fillRect(124 + i * 26, 67, 18, 18); });
      // 놓침
      g.fillStyle = 'rgba(7,6,10,.7)'; g.fillRect(900, 20, 360, 50);
      g.fillStyle = '#ece4d0'; g.font = font(18); g.fillText('놓침', 918, 52);
      g.fillStyle = '#2a2838'; g.fillRect(976, 36, 266, 18);
      g.fillStyle = loss > 70 ? '#b23a26' : loss > 40 ? '#d7722c' : '#7f6f68'; g.fillRect(976, 36, 266 * loss / 100, 18);
      // 옥단의 표
      g.fillStyle = 'rgba(7,6,10,.78)'; g.fillRect(20, 560, 330, 96);
      g.drawImage(okCard, 34, 568, 48, 80);
      g.fillStyle = '#ece4d0'; g.font = font(17); g.fillText('옥단', 98, 592);
      g.font = font(16); g.fillText('갈옷 · 붉은 댕기 · 물허벅', 98, 622);
      // 고르기
      if (pickSt?.open) {
        g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(1000, 600, 260, 56);
        g.fillStyle = '#ece4d0'; g.font = font(18); g.fillText(`남은 시간 ${Math.ceil(pickSt.t)}초`, 1020, 634);
        if (pickSt.wrong) { const w = pickSt.wrong; g.strokeStyle = '#b23a26'; g.lineWidth = 3; g.strokeRect(w.x * S - 26, (w.y - 21) * S, 52, 88); }
      }
      if (msgT > 0 && msg && !ctx.demo) {   // 예시 영상에서는 자막이 대신한다
        g.font = font(21); const w = g.measureText(msg).width + 50;
        const my = pickSt || ending ? 606 : 110;   // 고를 때는 줄 선 사람들을 가리지 않게 아래로
        g.fillStyle = 'rgba(107,31,36,.92)'; g.fillRect(640 - w / 2, my, w, 46);
        g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText(msg, 640, my + 31); g.textAlign = 'left';
      }
    }
  }
};
