// ④ 주막 윷놀이 (도트 · 주막 마당): 「주막 윷판, 노인들의 입」
// - 짧은 판: 말 2개씩, 둘 다 먼저 내보내면 이긴다. 윷 · 모 · 잡기는 한 번 더.
// - 던지기: Space 를 누르고 있으면 손목 표시가 오간다. 가운데일 때 떼면 '낙'(윷가락이 멍석 밖으로)이 줄어든다.
// - 말 고르기: 말에 마우스를 대면 갈 길과 닿을 자리가 보인다. 클릭해 옮긴다. 모서리에 서면 지름길 · 바깥길을 고른다.
// - 반전: 노인 말을 잡거나 윷 · 모를 던지면 노인이 놀라 소문을 흘린다 → '귀띔' (한 판에 하나, 이기면 하나 더). 1장 수사 장소의 주사위 목표 수가 2 내려간다.
//   이기면 진 노인이 한 마디 더 해 준다. (귀띔은 아직 가 보지 않은 곳부터)
//   (잡기만으로는 말이 적어 열 판 중 한 판꼴로만 나와서, 윷 · 모에도 흘리게 했다)
import { makeCanvas, isTouch } from '../minigame.js';
import { frames } from './market.js';
import { state, test } from '../state.js';
import { art, artReady, cell, dots } from './pixel.js';
import { makeHud } from './hud.js';
import { keep, text } from './keep.js';
import { paper } from './ink.js';

// 그림 판: 주막 마당 배경 · 마을 사람 · 강림. 윷판은 마당 멍석 위에 원근으로 숯 선을 그어 둔다.
const ARTS = ['bg_yut', 'villagers', 'gangrim_side'];
ARTS.forEach(n => art(n));

const BW = 320, BH = 168, S = 4;
const C = {
  ink: '#07060a', sky: '#d9b98a', wall: '#625352', wallL: '#7f6f68', wallD: '#3a302e', thatch: '#a2755a', thatchD: '#6b4a32', thatchL: '#c9a06a',
  earth: '#9a7a58', earthL: '#b5946c', earthD: '#6f5640', straw: '#c8a25a', strawD: '#9a7838', strawL: '#e0c27a',
  line: '#4a2e1c', node: '#2a1a12', gold: '#f0b358', goldL: '#fbe7a5', red: '#b23a26', redL: '#e06a4a', cream: '#ece4d0', creamD: '#a89a84',
  flat: '#ecd7a2', flatD: '#b89a62', round: '#6a3e24', roundL: '#94603a', paper: '#ece4d0', shadow: 'rgba(7,6,10,.35)'
};

// ---- 윷판 (0~420 좌표 → 도트) ----
const P = { C: [210, 210], a1: [350, 70], a2: [280, 140], b1: [70, 70], b2: [140, 140], a3: [280, 280], a4: [350, 350], o0: [420, 420] };
for (let i = 1; i < 20; i++) P['o' + i] = i < 5 ? [420, 420 - i * 84] : i < 10 ? [420 - (i - 5) * 84, 0] : i < 15 ? [0, (i - 10) * 84] : [(i - 15) * 84, 420];
const BX = 20, BY = 22, BS = 122;
const NODE0 = id => [Math.round(BX + P[id][0] / 420 * BS), Math.round(BY + P[id][1] / 420 * BS)];
// 원근 멍석: (a 가로 0~1, t 깊이 0 먼 쪽~1 앞쪽) → 그림 점 (640×336). 사영 변환이라 곧은 줄은 곧게 남는다
const MP = { y0: 214, y1: 326, cx: 320, W: 340, k: 0.307 };
const MK = (MP.y1 - MP.y0) / (1 - 1 / (1 + MP.k)), MYH = MP.y1 - MK;
const sOf = t => 1 / (1 + MP.k * (1 - t));
const proj = (a, t) => [MP.cx + (a - 0.5) * MP.W * sOf(t), MYH + MK * sOf(t)];
const BA = [0.08, 0.72], BT = [0.08, 0.78];   // 판이 멍석에서 차지하는 자리 (오른쪽 띠는 대기 말 · 나간 말 자리)
const boardAT = id => [BA[0] + BA[1] * P[id][0] / 420, BT[0] + BT[1] * P[id][1] / 420];
const half = ([x, y]) => [x / 2, y / 2];
// 말: 강림은 현무암 돌(붉은 실), 노인은 흰 조개 — 배경 마당 한켠에 놓인 돌 · 조개와 같은 것
const STONE = ['....oooooo....', '..oodmmmlloo..', '.odmmmmmmllmo.', 'odmmmdmmmmlmmo', 'orrrrrrrrrrrro', 'odmmmmmmdmmmdo', '.oddmmmmmmmdo.', '..ooddddddoo..', '....oooooo....'];
const SHELL = ['....oooooo....', '..oowlwlwloo..', '.owlwlwlwlwlo.', 'owlwlwlwlwlwlo', 'olwlwlwlwlwlwo', 'owlwlwlwlwlwlo', '.omlwlwlwlwmo.', '..oommmmmmoo..', '....ommmmo....', '.....oooo.....'];
const STONE_P = { o: '#141218', d: '#33343a', m: '#4d4f56', l: '#7d8086', r: '#b23a26' };
const SHELL_P = { o: '#6e5e4c', l: '#d8cfbd', w: '#fbf6ea', m: '#b8a98e' };
// 윷가락 (길이 26 · 굵기 6): 둥근 등 / 평평한 배(X 표)
const STK_P = { o: '#4a2e18', d: '#8a5a30', m: '#b07a44', l: '#d6a062', f: '#ecd39c', x: '#6a4020' };
function stickRows(flat) {
  const inner = (flat ? ['f', 'f', 'f', 'f'] : ['l', 'm', 'm', 'd']).map(c => Array(24).fill(c));
  if (flat) for (const c of [5, 11, 17]) { inner[0][c - 1] = inner[0][c + 2] = 'x'; inner[1][c] = inner[1][c + 1] = 'x'; inner[2][c] = inner[2][c + 1] = 'x'; inner[3][c - 1] = inner[3][c + 2] = 'x'; }
  return ['.' + 'o'.repeat(24) + '.', ...inner.map(r => 'o' + r.join('') + 'o'), '.' + 'o'.repeat(24) + '.'];
}
const transpose = rows => rows[0].split('').map((_, x) => rows.map(r => r[x]).join(''));
const OUT = Array.from({ length: 19 }, (_, i) => 'o' + (i + 1));
function seq(n, route) {
  if (n === 'home') return [...OUT, 'FIN'];
  if (route === 'outer' && (n === 'o5' || n === 'o10')) return [...OUT.slice(Number(n.slice(1))), 'FIN'];
  if (n === 'o5') return ['a1', 'a2', 'C', 'a3', 'a4', 'FIN'];
  if (n === 'o10') return ['b1', 'b2', 'C', 'a3', 'a4', 'FIN'];
  if (n[0] === 'o') return [...OUT.slice(Number(n.slice(1))), 'FIN'];
  const diag = { a1: ['a2', 'C'], a2: ['C'], b1: ['b2', 'C'], b2: ['C'], C: [], a3: [], a4: [] }[n];
  const tail = n === 'a3' ? ['a4', 'FIN'] : n === 'a4' ? ['FIN'] : ['a3', 'a4', 'FIN'];
  return [...diag, ...tail];
}
const routesOf = n => (n === 'o5' || n === 'o10' ? ['short', 'outer'] : ['def']);
const pathOf = (n, steps, route) => { const s = seq(n, route); return s.slice(0, Math.min(steps, s.length)); };
const leftOf = n => (n === 'home' ? 20 : n === 'FIN' ? 0 : Math.min(...routesOf(n).map(r => seq(n, r).length)));
const THROWS = [['도', 1, 0.2], ['개', 2, 0.34], ['걸', 3, 0.29], ['윷', 4, 0.12], ['모', 5, 0.05]];

// ---- 노인들의 입 ----
// place: 1장 수사 허브의 장소 id. 이미 다녀온 곳의 귀띔은 건너뛴다.
const RUMORS = [
  { flag: 'gossip_maid', place: 'maid', label: '물통가의 하녀 · 정성 판정 −2', text: '옥단이 말이라? 해 질 녘마다 물허벅 지고 연못가 가서 울고 온다. 겁 많은 아이니, 다정하게 달래면 다 털어놓을 거우다.' },
  { flag: 'gossip_tavern', place: 'tavern', label: '길목 주막 · 지혜 판정 −2', text: '여기 주모는 탁배기 한 사발만 시키면, 묻지도 않은 말까지 술술 한다게.' },
  { flag: 'gossip_grave', place: 'grave', label: '세 아들의 무덤 · 정성 판정 −2', text: '무덤 지키는 산지기 영감? 술 한 잔 올리고 예를 갖추는 사람한텐 입이 헤퍼지주.' },
  { flag: 'gossip_pond', place: 'pond', label: '주천강 연못 · 지혜 판정 −2', text: '연못가 아이들은 엿 한 가락이면 뭐든 다 불어. 그 연못 얘기라면 애들이 제일 잘 알주.' },
  { flag: 'gossip_husband', place: 'husband', label: '과양생이 · 정성 판정 −2', if: { cycle: 1 }, text: '과양 영감은 요새 밤마다 술독이여. 곰방대에 불이나 붙여 주고 곁에 앉아 있으면 모를까.' }
];
const GLOAT = [
  '허허, 잡혔네! 윷은 손목이라니까.',
  '말이 잡히는 건 한순간이주.',
  '업고 가다 잡히면 둘 다 돌아가는 법이여.',
  '옛날엔 이 주막에 바다 건너 손님들도 꽤 들렀주. 비단옷에 은그릇 든 도련님들도. 요샌 통 없어.'
];

export const yutpan = {
  info: () => ({
    title: '주막 윷놀이',
    goal: '말 둘을 먼저 내보내라. 노인 말을 잡으면 소문이 새어 나온다.',
    desc: '주막 마당에서 노인 둘이 윷판을 벌였다. 한 판 끼어들면 고을 소문도 들을 수 있다.',
    how: [
      'Space 를 누르고 있으면 손목 표시가 오간다. 가운데에 가까울수록 ‘낙’(윷가락이 멍석 밖으로)이 줄고, 한가운데에서 떼면 판에 쓸모 있는 수(지름길 · 업기 · 잡기 · 나가기)가 나오기 쉽다.',
      isTouch() ? '말을 누르면 갈 길과 닿을 자리가 보인다. 이름표(또는 말)를 한 번 더 눌러 옮긴다. 모서리에 서면 지름길과 바깥길 중에 고른다.'
        : '말에 마우스를 대면 갈 길이 보인다. 클릭해 옮긴다. 모서리에 서면 지름길과 바깥길 중에 고른다.',
      '윷 · 모가 나오거나 상대 말을 잡으면 한 번 더 던진다. 내 말끼리 만나면 업고 간다.',
      '노인 말을 잡거나 윷 · 모를 던지면 노인이 놀라 소문을 흘린다. 그 귀띔으로 1장 수사 장소의 주사위 목표 수가 2 내려간다.'
    ],
    keys: isTouch() ? [['Space', '누르고 있다가 떼서 던지기'], ['손가락', '말 고르기 · 이름표로 옮기기']] : [['Space', '누르고 있다가 떼서 던지기'], ['마우스', '말 고르기 · 옮기기']],
    grade: '말 둘을 먼저 모두 내보내면 이긴다 (엽전 4냥 · 진 노인이 한 마디 더 한다)'
  }),

  // 예시 영상: 던지기 → 말 고르기 → 노인 말을 잡자 소문이 나온다
  demo: {
    max: 34,
    async script(api) {
      const D = api.D;
      api.say('Space 를 누르고 있다가, 손목 표시가 가운데일 때 뗀다');
      await api.until(() => D.state === 'aim', 6);
      api.hold('space');
      await api.until(() => Math.abs(D.meter - 0.5) < 0.05 && D.meterDir > 0, 4);
      api.release('space');
      await api.until(() => D.state === 'ai' || D.turn === 'ai', 6);
      api.say('노인 차례. 노인 말이 판에 올랐다');
      await api.until(() => D.state === 'aim' && D.turn === 'me', 10);
      api.say('다시 던진다 — 이번엔 ‘개’');
      api.hold('space');
      await api.until(() => Math.abs(D.meter - 0.5) < 0.06 && D.meterDir > 0, 4);
      api.release('space');
      await api.until(() => D.state === 'pick', 6);
      api.focus([300, 400], 1.6);
      const a = D.optAt('o3');
      api.say('말에 마우스를 대면 갈 길이 보인다');
      if (a) await api.glide(a.src[0], a.src[1], 0.7);
      await api.wait(1.3);
      const h = D.optAt('home');
      api.say('판에 새로 올리면 노인 말을 잡는다!');
      if (h) { await api.glide(h.src[0], h.src[1], 0.7); await api.wait(1); await api.click(h.dst[0], h.dst[1]); }
      api.wide();
      await api.until(() => D.bubble, 4);
      api.say('잡힌 노인이 약이 올라 소문을 흘린다 — 귀띔');
      await api.wait(2.6);
      api.say('귀띔이 쌓이면 수사 장소의 주사위가 쉬워진다');
      await api.wait(2.4);
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const cv = g.canvas;
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d'); b.imageSmoothingEnabled = false;
    const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
    const brush = s => `${s}px "East Sea Dokdo", "ChosunGs", serif`;
    const R = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(x, y, w, h); };

    const pieces = { me: ['home', 'home'], ai: ['home', 'home'] };
    const A = artReady(...ARTS);
    const NODE = A ? id => half(proj(...boardAT(id))) : NODE0;
    const TRAY = A ? { me: [0.855, 0.905, 0.955].map(a => half(proj(a, 0.93))), ai: [0.855, 0.905, 0.955].map(a => half(proj(a, 0.06))) }
      : { me: [[156, 146], [165, 146], [174, 146]], ai: [[156, 16], [165, 16], [174, 16]] };
    // 나간 말 자리 (그림 판은 오른쪽 띠, 강림 것은 앞쪽 · 노인 것은 안쪽)
    const FINXY = side => (A ? half(proj(0.905, side === 'me' ? 0.72 : 0.32)) : side === 'me' ? [BX + BS + 9, BY + BS + 8] : [BX + BS + 9, BY - 6]);
    const board = A ? makeHud(ctx.root, { hint: '', sayTop: true, clues: { title: '들은 귀띔', n: 2 } }) : null;
    if (board) ctx.cleanups.push(() => board.remove());
    const meFr = frames({ robe: 'ink', head: 'gat', ribbon: 'none', carry: 'none' });
    const old1 = frames({ robe: 'paper', head: 'towel', ribbon: 'none', carry: 'none' });
    const old2 = frames({ robe: 'stone', head: 'gat', ribbon: 'none', carry: 'none' });
    const jumo = frames({ robe: 'apron', head: 'bun', ribbon: 'none', carry: 'none' });

    let mode = 'wait', turn = 'me', clock = 0, meter = 0, meterDir = 1, aiming = false, released = null;
    let throwT = 0, thrower = 'me', result = null, bigT = 0, big = '', say = '', sayT = 0;
    let opts = [], hover = null, sel = null, chooseRes = null, anim = null, bubble = null, winner = null;
    let flip = null;          // 판을 엎은 뒤: 말이 흩어진다
    let hand = [-99, -99], firstThrow = false, firstMove = false, caught = false, catchTip = false;
    const heard = [];         // 이번 판에 들은 귀띔
    const waits = [];
    const until = cond => new Promise(r => waits.push({ cond, r }));
    const toast = (s, d = 1.6) => { say = s; sayT = d; };
    const shout = (s, d = 1.2) => { big = s; bigT = d; };
    // 예시 영상은 정해진 윷으로 (걸 → 노인 개 → 개: 잡기)
    const rig = ctx.demo ? [['걸', 3], ['개', 2], ['개', 2]] : [];

    // ---- 귀띔 ----
    const hub = () => state.hubs?.ch1_hub || { visited: [] };
    // 한 판에 귀띔은 판 중에 하나, 이기면 하나 더 (두 판 해야 다 듣는다)
    function nextRumor(win = false) {
      if (!win && heard.length >= 1) return null;
      return RUMORS.find(r => !heard.includes(r) && !state.flags.includes(r.flag) && !hub().visited.includes(r.place) && (!r.if || test(r.if)))
        || (ctx.demo ? RUMORS[heard.length % RUMORS.length] : null);
    }
    function tell(r, who = 0, pre = '') {
      heard.push(r);
      ctx.give({ flag: r.flag });
      bubble = { text: pre + r.text, label: r.label, who, t: 6.5, rumor: true };
      ctx.sfx('heart');
    }

    // ---- 손 ----
    const toBuf = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW, (e.clientY - r.top) / r.height * BH]; };
    ctx.listen(cv, 'pointermove', e => { hand = toBuf(e); });
    ctx.listen(cv, 'pointerdown', e => { hand = toBuf(e); click(); });
    const near = (p, d = 6) => p && Math.hypot(p[0] - hand[0], (p[1] - hand[1]) * (A ? 1.5 : 1)) <= d;   // 그림 판은 원근으로 세로가 좁다
    function click() {
      if (mode !== 'pick' || !chooseRes) return;   // 고를 것이 하나뿐이면 저절로 옮겨 간다
      // 닿을 자리를 바로 누르면 그리로
      const shown = opts.filter(o => o === hover || (sel && o.n === sel));
      const d = shown.find(o => near(o.dst, 6)) || opts.find(o => near(o.dst, 5) && opts.filter(x => x.n === o.n).length === 1);
      if (d) return choose(d);
      const src = opts.find(o => near(o.src, 6));
      if (!src) return;
      const mine = opts.filter(o => o.n === src.n);
      // 휴대폰은 손가락이 말을 가려 갈 길을 미리 못 보므로, 처음 누르면 고르기만 하고 한 번 더 누르면 옮긴다
      if (mine.length === 1 && (!ctx.touch || sel === src.n)) return choose(mine[0]);
      sel = src.n; ctx.sfx('tick');
      toast(mine.length > 1 ? '지름길과 바깥길 — 닿을 자리를 눌러 고른다' : '닿을 자리 이름표를 누르면 옮긴다', 2);
    }
    function choose(o) { if (!chooseRes) return; const r = chooseRes; chooseRes = null; sel = null; hover = null; r(o); }

    // ---- 처음 따라 하기 ----
    ctx.tip('Space 를 누르고 있다가, 손목 표시가 한가운데일 때 떼라 — 쓸모 있는 수가 나오기 쉽다', { at: A ? [210, 340] : [990 + 0, 548], until: () => firstThrow });
    ctx.tip({ pc: '말에 마우스를 대면 갈 길이 보인다 — 클릭해 옮겨라', m: '말을 누르면 갈 길이 보인다 — 이름표를 눌러 옮겨라' }, { at: () => (opts[0] ? [opts[0].src[0] * S, opts[0].src[1] * S - 14] : [600, 600]), until: () => firstMove || (firstThrow && mode !== 'pick' && opts.length <= 1 && !anim), min: 0.6 });

    ctx.expose({
      get state() { return mode; }, get turn() { return turn; }, get meter() { return meter; }, get meterDir() { return meterDir; },
      get opts() { return opts.map(o => ({ n: o.n, to: o.to, capture: o.capture, src: [o.src[0] * S, o.src[1] * S], dst: [o.dst[0] * S, o.dst[1] * S] })); },
      optAt(n) { const o = opts.find(x => x.n === n); return o && { src: [o.src[0] * S, o.src[1] * S], dst: [o.dst[0] * S, o.dst[1] * S] }; },
      get pieces() { return pieces; }, get bubble() { return bubble && bubble.rumor ? bubble.text : null; }, get heard() { return heard.map(r => r.flag); },
      get winner() { return winner; }, get result() { return result; },
      // 시험용: 지금 고를 수 있는 것을 고른다 (모의 플레이)
      pick(i) { if (opts[i]) choose(opts[i]); }, setMeter(v) { meter = v; }
    });

    // ---- 던지기 ----
    function roll(c) {
      const nak = 0.36 * Math.pow(1 - c, 1.4) * (ctx.easy ? 0.5 : 1);
      if (Math.random() < nak) return ['낙', 0];
      let x = Math.random();
      for (const [n, s, p] of THROWS) if ((x -= p) < 0) return [n, s];
      return ['개', 2];
    }
    // 한가운데에서 떼면(손목이 좋다) 도 · 개 · 걸 가운데 지금 판에 쓸모 있는 수가 나온다:
    //  모서리 · 한가운데(지름길 들머리)에 서기, 내 말 업기, 노인 말 잡기, 나가기. 쓸모 있는 수가 없으면 보통대로 던진다.
    //  (윷 · 모는 한 번 더 던지기라 고르지 않는다: 가운데만 맞추면 끝없이 던지게 되므로)
    const GOOD = ctx.intro ? 0.7 : 0.85, FAVOR_P = 0.5;   // 입문: 한가운데 범위 2배 · 노린 수 확률은 같게
    function favor() {
      let best = null;
      for (const [name, s] of THROWS.slice(0, 3)) {
        for (const o of options('me', s)) {
          const v = (o.to === 'FIN' ? 100 : 0) + (o.capture ? 80 + 120 * (pieces.ai.filter(x => x === o.to).length - 1) : 0)
            + (o.stack ? 50 : 0) + (['o5', 'o10', 'C'].includes(o.to) ? 40 : 0) + Math.random();
          if (v >= 1 && (!best || v > best.v)) best = { v, r: [name, s] };
        }
      }
      return best && best.r;
    }
    async function throwSticks(side) {
      let c;
      if (side === 'me') {
        mode = 'aim'; meter = 0; meterDir = 1; released = null;
        c = await new Promise(r => { released = r; });
        firstThrow = true;
      } else {
        mode = 'ai'; await ctx.wait(ctx.demo ? 500 : 420);
        c = 0.3 + Math.random() * 0.6;   // 노인도 가끔 낙을 낸다
      }
      // 한가운데에서 떼도 노린 수는 절반만 나온다 (12-21 작성자 '윷놀이 확률 적당선 너프': 늘 한가운데면 열에 여덟을 이겼다)
      const aimed = side === 'me' && !rig.length && c >= GOOD && Math.random() < FAVOR_P ? favor() : null;
      result = rig.length ? rig.shift() : aimed || roll(c);
      thrower = side; throwT = 0; mode = 'throwing'; ctx.sfx('dice');
      await until(() => throwT >= 1);
      if (!result[1]) { shout('낙!', 1.1); toast(side === 'me' ? '윷가락이 멍석 밖으로 튀었다 — 무효' : '노인의 윷가락이 튀었다 — 무효', 1.4); ctx.sfx('bad'); }
      else { shout(result[0] + '!', 1.1); if (aimed) toast('손목이 좋다! 노린 수가 나왔다', 1.4); else if (side === 'me' && c > GOOD) toast('손목이 좋다!', 1); }
      await ctx.wait(650);
      // 윷 · 모를 던지면 노인이 놀라 무심코 한 마디
      if (side === 'me' && result[1] >= 4 && !ctx.demo) {
        const r = nextRumor();
        if (r) { tell(r, Math.random() < 0.5 ? 0 : 1, result[0] === '모' ? '허, 모라니! …' : '윷이라? 손목 한번 좋수다. …'); await ctx.wait(1400); }
      }
      return result;
    }

    // ---- 고를 수 있는 수 ----
    function options(side, steps) {
      const other = side === 'me' ? 'ai' : 'me';
      const seen = new Set(), out = [];
      pieces[side].forEach((n, i) => {
        if (n === 'FIN' || seen.has(n)) return; seen.add(n);
        let idx = pieces[side].map((m, k) => (m === n ? k : -1)).filter(k => k >= 0);
        if (n === 'home') idx = idx.slice(0, 1);   // 판에는 한 번에 말 하나만 올린다
        const srcXY = n === 'home' ? TRAY[side][idx[0]] : NODE(n);
        for (const route of routesOf(n)) {
          const path = pathOf(n, steps, route), to = path[path.length - 1];
          if (out.some(o => o.n === n && o.to === to)) continue;
          const dst = to === 'FIN' ? (A ? FINXY(side) : [BX + BS + 8, BY + BS + 6]) : NODE(to);
          out.push({ n, idx, route, path, to, src: srcXY, dst, capture: to !== 'FIN' && pieces[other].includes(to), stack: to !== 'FIN' && pieces[side].includes(to) && to !== n });
        }
      });
      return out;
    }
    function aiChoose(list, steps) {
      const reach = to => { // 강림 말이 다음 던지기로 닿을 수 있는 자리인가
        for (const n of new Set(pieces.me)) { if (n === 'FIN') continue; for (const r of routesOf(n)) for (let s = 1; s <= 3; s++) { const p = pathOf(n, s, r); if (p[p.length - 1] === to) return true; } }
        return false;
      };
      // 12-21 작성자 요청: 업기(내 말 위에 얹기)를 조금 더 좋아하고(15→25), 한 말만 먼저 내보내는 수는 덜 고른다 (뒤처진 말을 움직이면 +10)
      const rearLeft = Math.max(...list.map(o => leftOf(o.n)));
      const score = o => (o.to === 'FIN' ? 1000 : 0) + (o.capture ? 300 : 0) + (leftOf(o.n) - leftOf(o.to)) * 4 - leftOf(o.to) + (o.stack ? 25 : 0) + (leftOf(o.n) === rearLeft ? 10 : 0) - (o.to !== 'FIN' && reach(o.to) ? 25 : 0) + Math.random() * 6;
      void steps;
      // 노인도 가끔 헛수를 둔다 — 다만 모서리에 선 말이 지름길을 버리고 바깥길로 도는 수는 빼고 고른다
      // (12-21 작성자 지적: "지름길에 들어갔는데 지름길 사용 안 함 — 대놓고 봐주는 느낌")
      if (Math.random() < (ctx.easy ? 0.25 : 0.12)) { const fair = list.filter(o => o.route !== 'outer'); const pool = fair.length ? fair : list; return pool[Math.floor(Math.random() * pool.length)]; }
      return [...list].sort((a, b) => score(b) - score(a))[0];
    }

    // ---- 옮기기 ----
    async function move(side, o) {
      const other = side === 'me' ? 'ai' : 'me';
      anim = { side, o, k: 0, t: 0, n: o.idx.length };
      await until(() => anim.k >= o.path.length);
      anim = null;
      pieces[side] = pieces[side].map((n, i) => (o.idx.includes(i) ? o.to : n));
      if (side === 'me') firstMove = true;
      if (o.to === 'FIN') { ctx.sfx('success'); shout(side === 'me' ? '나간다!' : '노인 말이 나갔다', 1.3); return false; }
      if (pieces[other].includes(o.to)) {
        const n = pieces[other].filter(x => x === o.to).length;
        // 숨은 연출: 노인이 업고 가던 말 둘을 한꺼번에 잡히면 약이 올라 판을 엎는다 → 그대로 강림의 승리
        if (side === 'me' && n >= 2 && !ctx.demo) {
          caught = true; flip = { t: 0 };
          ctx.sfx('clang'); setTimeout(() => ctx.sfx('bad'), 180);
          cv.animate?.([{ transform: 'translate(0,0)' }, { transform: 'translate(-9px,4px) rotate(-.6deg)' }, { transform: 'translate(8px,-3px) rotate(.5deg)' }, { transform: 'translate(-5px,2px)' }, { transform: 'translate(0,0)' }], { duration: 520, easing: 'ease-out' });
          bubble = { text: '에잇, 업은 말을 통째로?! 이딴 판 안 혀!', who: 0, t: 2.6 };
          shout('판이 엎어졌다!', 2);
          await ctx.wait(2300);
          return 'flip';
        }
        pieces[other] = pieces[other].map(x => (x === o.to ? 'home' : x));
        ctx.sfx('clang'); shout(n > 1 ? '업은 말째 잡았다!' : '잡았다!', 1.2);
        if (side === 'me') {
          caught = true;
          const r = nextRumor();
          if (r) tell(r, Math.random() < 0.5 ? 0 : 1);
          else bubble = { text: heard.length ? '에잇, 또 잡혔네! 이번 판엔 입 다물쿠다.' : '에잇, 잡혔네! …더 해 줄 얘기도 없어.', who: 0, t: 3.2 };
          await ctx.wait(1400);
        } else {
          bubble = { text: GLOAT[Math.floor(Math.random() * GLOAT.length)], who: Math.random() < 0.5 ? 0 : 1, t: 3.6 };
          await ctx.wait(900);
        }
        return true;
      }
      if (o.stack) { toast(side === 'me' ? '말을 업었다 — 함께 간다' : '노인이 말을 업었다', 1.2); ctx.sfx('mok'); }
      return false;
    }

    async function playTurn(side) {
      turn = side;
      let again = true;
      while (again && !ctx.dead) {
        again = false;
        const [, steps] = await throwSticks(side);
        if (!steps) continue;
        if (steps >= 4) again = true;
        opts = options(side, steps);
        let o;
        if (side === 'me') {
          mode = 'pick';
          const only = new Set(opts.map(x => x.n)).size === 1 && opts.length === 1;
          if (only && !ctx.demo) { hover = opts[0]; await ctx.wait(450); o = opts[0]; }
          else o = await new Promise(r => { chooseRes = r; });
        } else {
          mode = 'ai'; await ctx.wait(ctx.demo ? 350 : 300);
          o = aiChoose(opts, steps); hover = o; await ctx.wait(ctx.demo ? 350 : 450);
        }
        mode = 'anim'; opts = [];
        const mv = await move(side, o);
        if (mv === 'flip') return true;
        if (mv) again = true;
        hover = null;
        if (pieces[side].every(n => n === 'FIN')) return true;
        await ctx.wait(300);
      }
      return false;
    }

    // ---- 그리기 ----
    function line(x0, y0, x1, y1, c) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= n; i++) R(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, c);
    }
    function token(x, y, side, n = 1, ghost = false) {
      for (let k = n - 1; k >= 0; k--) {
        const ox = x - 3 - k, oy = y - 3 - k * 2;
        if (ghost) { b.globalAlpha = 0.45; }
        R(ox, oy + 1, 7, 5, C.ink); R(ox + 1, oy, 5, 7, C.ink);
        const [c1, c2] = side === 'me' ? [C.red, C.redL] : [C.cream, '#ffffff'];
        R(ox + 1, oy + 1, 5, 5, c1); R(ox + 2, oy + 1, 2, 1, c2); R(ox + 1, oy + 2, 1, 2, c2);
        if (side === 'me') R(ox + 3, oy + 3, 1, 1, C.gold); else R(ox + 3, oy + 3, 1, 1, C.creamD);
        b.globalAlpha = 1;
      }
    }
    function stick(x, y, flat, vert = false) {
      if (vert) { R(x, y, 4, 22, C.ink); R(x + 1, y + 1, 2, 20, flat ? C.flat : C.round); return; }
      R(x, y, 24, 5, C.ink);
      R(x + 1, y + 1, 22, 3, flat ? C.flat : C.round);
      if (flat) { for (const k of [6, 11, 16]) { R(x + k, y + 1, 1, 1, C.line); R(x + k + 1, y + 2, 1, 1, C.line); R(x + k, y + 3, 1, 1, C.line); R(x + k + 2, y + 1, 1, 1, C.line); R(x + k + 2, y + 3, 1, 1, C.line); } }
      else { R(x + 2, y + 1, 18, 1, C.roundL); }
    }
    const MAT = [196, 78, 104, 38];   // 윷 던지는 작은 멍석
    function stickLayout() {
      const r = result || ['도', 1];
      const flatN = r[1] === 5 ? 0 : r[1];
      const seed = (r[0].charCodeAt(0) + (thrower === 'me' ? 3 : 7)) % 4;
      return [0, 1, 2, 3].map(i => {
        const flat = ((i + seed) % 4) < flatN;
        const off = !r[1] && i === 2;   // 낙: 한 가락이 멍석 밖으로
        return { flat, off, jx: (i * 5 + seed * 3) % 7 - 3, x: off ? 292 : MAT[0] + 10 + (i % 2) * 44 + ((i * 7) % 9), y: off ? 124 : MAT[1] + 6 + i * 7 + ((i * 3) % 4) };
      });
    }

    function draw(dt) {
      update(dt);
      if (A) return drawArt();
      drawOld();
    }
    function update(dt) {
      clock += dt; bigT -= dt; sayT -= dt;
      if (bubble) { bubble.t -= dt; if (bubble.t <= 0) bubble = null; }
      // 손목 표시
      if (mode === 'aim') {
        if (ctx.keys.has('space')) {
          aiming = true;
          meter += meterDir * dt * (ctx.intro ? 0.575 : ctx.easy ? 0.8 : 1.15);   // 입문: 게이지 속도 ½
          if (meter > 1) { meter = 1; meterDir = -1; } if (meter < 0) { meter = 0; meterDir = 1; }
        } else if (aiming) {
          aiming = false;
          if (released) { const r = released; released = null; r(1 - Math.abs(meter - 0.5) * 2); }
        }
      }
      if (mode === 'throwing') throwT = Math.min(1, throwT + dt * 1.25);
      if (flip) flip.t += dt;
      if (anim) { anim.t += dt; if (anim.t > 0.13) { anim.t = 0; anim.k++; if (anim.k <= anim.o.path.length) ctx.sfx('mok'); } }
      // 손 → 마우스가 가리키는 수
      if (mode === 'pick') hover = opts.find(o => near(o.src, 6)) || opts.find(o => near(o.dst, 5)) || (sel ? opts.find(o => o.n === sel) : null);
      for (let i = waits.length - 1; i >= 0; i--) if (waits[i].cond()) { waits[i].r(); waits.splice(i, 1); }
    }
    function drawOld() {
      // 하늘 · 돌담 · 초가
      R(0, 0, BW, BH, C.sky);
      for (let y = 0; y < 30; y++) { b.fillStyle = y < 10 ? '#e4c79a' : y < 20 ? '#d9b98a' : '#cfae80'; b.fillRect(0, y, BW, 1); }
      for (let x = 0; x < BW; x += 7) for (let y = 22; y < 40; y += 5) { R(x + ((y / 5) % 2) * 3, y, 6, 4, (x + y) % 3 ? C.wall : C.wallL); R(x + ((y / 5) % 2) * 3, y + 3, 6, 1, C.wallD); }
      // 주막 초가 (오른쪽 위)
      for (let i = 0; i < 12; i++) R(262 - i, 6 + i, 60 + i * 2, 1, i % 3 ? C.thatch : C.thatchD);
      R(250, 18, 70, 3, C.thatchL); R(272, 21, 4, 20, C.thatchD); R(306, 21, 4, 20, C.thatchD); R(278, 24, 24, 17, C.wallD); R(282, 28, 16, 13, '#2a1a16');
      // 마당 흙
      R(0, 40, BW, BH - 40, C.earth);
      for (let i = 0; i < 90; i++) R((i * 61) % BW, 42 + (i * 29) % 124, 2, 1, i % 3 ? C.earthD : C.earthL);
      // 큰 멍석 (윷판)
      R(BX - 12, BY - 12, BS + 24, BS + 24, C.strawD);
      R(BX - 11, BY - 11, BS + 22, BS + 22, C.straw);
      for (let y = BY - 11; y < BY + BS + 11; y += 2) for (let x = BX - 11 + (y % 4 ? 0 : 2); x < BX + BS + 11; x += 4) R(x, y, 2, 1, C.strawL);
      // 판 줄
      const c = (a, z) => { const p = NODE(a), q = NODE(z); line(p[0], p[1], q[0], q[1], C.line); };
      c('o0', 'o5'); c('o5', 'o10'); c('o10', 'o15'); c('o15', 'o0'); c('o5', 'o15'); c('o10', 'o0');
      // 자리
      for (const id of Object.keys(P)) {
        const [x, y] = NODE(id), bigN = ['o0', 'o5', 'o10', 'o15', 'C'].includes(id);
        if (bigN) { R(x - 3, y - 3, 7, 7, C.node); R(x - 2, y - 2, 5, 5, C.strawL); R(x - 1, y - 1, 3, 3, C.node); }
        else { R(x - 2, y - 2, 5, 5, C.node); R(x - 1, y - 1, 3, 3, C.strawL); }
      }
      // 고르는 수: 갈 길 · 닿을 자리
      const showOpts = mode === 'pick' ? opts.filter(o => o === hover || (hover && o.n === hover.n) || (sel && o.n === sel)) : hover && (mode === 'ai' || mode === 'anim') ? [hover] : [];
      const pulse = 0.5 + 0.5 * Math.sin(clock * 8);
      for (const o of showOpts) {
        for (const id of o.path.slice(0, -1)) { if (id === 'FIN') continue; const [x, y] = NODE(id); R(x - 2, y - 2, 5, 5, C.ink); R(x - 1, y - 1, 3, 3, turn === 'me' ? C.gold : C.cream); }
        const [x, y] = o.dst, rr = 5 + Math.round(pulse);
        const col = o.capture ? C.red : turn === 'me' ? C.gold : C.cream;
        R(x - rr, y - rr, rr * 2 + 1, 1, col); R(x - rr, y + rr, rr * 2 + 1, 1, col); R(x - rr, y - rr, 1, rr * 2 + 1, col); R(x + rr, y - rr, 1, rr * 2 + 1, col);
      }
      // 판 위의 말
      for (const side of ['ai', 'me']) {
        const groups = {};
        pieces[side].forEach((n, i) => { if (anim && anim.side === side && anim.o.idx.includes(i)) return; (groups[n] ||= []).push(i); });
        for (const [n, idx] of Object.entries(groups)) {
          if (n === 'FIN') continue;
          if (n === 'home') { for (const i of idx) token(...TRAY[side][i], side); continue; }
          const [x, y] = NODE(n); token(x + (side === 'me' ? -1 : 1), y + (side === 'me' ? 0 : -1), side, idx.length);
        }
      }
      // 나간 말
      for (const side of ['me', 'ai']) pieces[side].forEach(n => { if (n === 'FIN') { const [x, y] = side === 'me' ? [BX + BS + 9, BY + BS + 8] : [BX + BS + 9, BY - 6]; token(x, y, side); } });
      // 움직이는 말
      if (anim) {
        const o = anim.o, k = Math.min(anim.k, o.path.length);
        const from = k === 0 ? o.src : (o.path[k - 1] === 'FIN' ? o.dst : NODE(o.path[k - 1]));
        const to = k >= o.path.length ? from : (o.path[k] === 'FIN' ? o.dst : NODE(o.path[k]));
        const f = Math.min(1, anim.t / 0.13), hop = Math.round(Math.sin(f * Math.PI) * 4);
        token(Math.round(from[0] + (to[0] - from[0]) * f), Math.round(from[1] + (to[1] - from[1]) * f) - hop, anim.side, anim.n);
      }

      // 사람들: 노인 둘 (멍석 건너), 주모, 강림
      const tap = Math.floor(clock * 2) % 2;
      b.drawImage(old1.l[thrower === 'ai' && mode === 'throwing' && throwT < 0.3 ? 1 : 0], 232, 52);
      b.drawImage(old2.l[tap && bubble ? 1 : 0], 256, 54);
      R(240, 64, 2, 1, C.thatchD); R(242, 63, 1, 1, '#c8c0b0');  // 곰방대 연기 자리
      b.drawImage(jumo.l[Math.floor(clock * 0.7) % 2], 300, 28);
      b.drawImage(meFr.r[thrower === 'me' && (mode === 'throwing' && throwT < 0.3 || aiming) ? 1 : 0], 178, 122);
      // 작은 멍석 · 윷가락
      R(MAT[0], MAT[1], MAT[2], MAT[3], C.strawD); R(MAT[0] + 1, MAT[1] + 1, MAT[2] - 2, MAT[3] - 2, C.straw);
      for (let y = MAT[1] + 2; y < MAT[1] + MAT[3] - 1; y += 3) R(MAT[0] + 2, y, MAT[2] - 4, 1, C.strawL);
      if (mode === 'throwing' && throwT < 0.75) {
        // 날아가는 윷가락: 던진 손에서 포물선, 빙글빙글
        const k = throwT / 0.75, sx = thrower === 'me' ? 190 : 238, sy = thrower === 'me' ? 120 : 62;
        for (let i = 0; i < 4; i++) {
          const tx = MAT[0] + 14 + i * 20, ty = MAT[1] + 14;
          const x = sx + (tx - sx) * k, y = sy + (ty - sy) * k - Math.sin(k * Math.PI) * 34;
          const spin = Math.floor(clock * 18 + i) % 2;
          stick(Math.round(x) - (spin ? 2 : 12), Math.round(y), (i + Math.floor(clock * 12)) % 2 === 0, !!spin);
        }
      } else if (result && (mode === 'throwing' || mode === 'pick' || mode === 'anim' || mode === 'ai' || mode === 'aim')) {
        b.globalAlpha = mode === 'aim' ? 0.45 : 1;
        for (const s of stickLayout()) stick(s.x, s.y, s.flat);
        b.globalAlpha = 1;
      }

      g.fillStyle = C.ink; g.fillRect(0, 0, BW * S, BH * S);
      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }

    // ================= 그림 판 =================
    let hb, h, base, SPR;
    function hash(a, b) { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return (n ^ (n >>> 16)) >>> 0; }
    function buildArt() {
      hb = document.createElement('canvas'); hb.width = 640; hb.height = 336;
      h = hb.getContext('2d'); h.imageSmoothingEnabled = false;
      base = document.createElement('canvas'); base.width = 640; base.height = 336;
      const q = base.getContext('2d'); q.imageSmoothingEnabled = false;
      const bg = art('bg_yut');
      q.drawImage(bg, 0, 12, 640, 336, 0, 0, 640, 336);
      // 배경에 놓인 윷가락은 맨흙으로 덮는다 (던진 윷이 떨어질 자리)
      for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
        q.save(); q.translate(124 + tx * 88, 238 + ty * 44); q.scale(tx ? -1 : 1, ty ? -1 : 1);
        q.drawImage(bg, 84, 282, 44, 22, 0, 0, 44, 22); q.restore();
      }
      // 멍석 그림자
      const corner = [proj(0, 0), proj(1, 0), proj(1, 1), proj(0, 1)];
      q.fillStyle = 'rgba(70,44,22,.38)'; q.beginPath(); corner.forEach(([x, y], i) => (i ? q.lineTo : q.moveTo).call(q, x + 2, y + 3)); q.fill();
      // 멍석: 짚 가닥(원근으로 모인다) · 가로 묶음 · 가장자리 · 옆 술. 색은 배경 멍석에서 뽑았다
      const PAL = [[150, 112, 70], [163, 125, 79], [176, 138, 87], [185, 145, 91], [196, 157, 102], [210, 172, 110], [218, 180, 118], [224, 187, 128]];
      const img = q.getImageData(0, 0, 640, 336), d = img.data;
      for (let y = MP.y0; y <= MP.y1; y++) {
        const sc = (y + 0.5 - MYH) / MK, t = 1 - (1 / sc - 1) / MP.k, hw = MP.W * sc / 2;
        for (let x = Math.floor(MP.cx - hw - 4); x <= Math.ceil(MP.cx + hw + 4); x++) {
          const a = (x + 0.5 - MP.cx) / (MP.W * sc) + 0.5;
          let v = -1;
          if (a >= 0 && a <= 1 && t >= 0 && t <= 1) {
            const si = Math.floor(a * 170), sf = a * 170 - si, n = hash(si, Math.floor(t * 40));
            v = 3 + (n % 4) - 1 + (sf < 0.3 ? -2 : sf > 0.72 ? 1 : 0);
            if ((t * 24) % 1 < 0.12) v -= 2;                     // 가로 묶음
            v += Math.round(t * 1.2 - 0.4);                       // 앞쪽이 조금 밝다
            const e = Math.min(a, 1 - a, t * 1.3, (1 - t) * 1.3);
            if (e < 0.01) v = 0; else if (e < 0.02) v -= 2;       // 가장자리 단
          } else if (t > 0.02 && t < 0.98 && ((a < 0 && a > -0.016) || (a > 1 && a < 1.016)) && Math.floor(t * 70) % 2 === 0) v = 2;   // 옆 술
          if (v < 0) continue;
          const c = PAL[Math.max(0, Math.min(7, v))], i = (y * 640 + x) * 4;
          d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
        }
      }
      q.putImageData(img, 0, 0);
      // 숯으로 그은 윷판 줄 · 자리 고리
      q.imageSmoothingEnabled = true; q.lineCap = 'round';
      const seg = (a, z) => {
        const p0 = proj(...boardAT(a)), p1 = proj(...boardAT(z));
        q.strokeStyle = 'rgba(70,44,26,.35)'; q.lineWidth = 2.4; q.beginPath(); q.moveTo(...p0); q.lineTo(...p1); q.stroke();
        q.strokeStyle = 'rgba(52,32,18,.85)'; q.lineWidth = 1.1; q.beginPath(); q.moveTo(p0[0] + 0.3, p0[1]); q.lineTo(p1[0] + 0.3, p1[1]); q.stroke();
      };
      seg('o0', 'o5'); seg('o5', 'o10'); seg('o10', 'o15'); seg('o15', 'o0'); seg('o5', 'o15'); seg('o10', 'o0');
      for (const id of Object.keys(P)) {
        const at = boardAT(id), [x, y] = proj(...at), sc = sOf(at[1]), big = ['o0', 'o5', 'o10', 'o15', 'C'].includes(id);
        const rx = (big ? 8 : 5.6) * sc, ry = (big ? 4.6 : 3.3) * sc;
        q.fillStyle = 'rgb(226,192,134)'; q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, 7); q.fill();
        q.strokeStyle = 'rgba(52,32,18,.9)'; q.lineWidth = 1.5; q.stroke();
        if (big) { q.lineWidth = 1; q.beginPath(); q.ellipse(x, y, rx * 0.55, ry * 0.55, 0, 0, 7); q.stroke(); }
      }
      SPR = {
        me: dots(STONE, STONE_P), ai: dots(SHELL, SHELL_P),
        round: dots(stickRows(false), STK_P), flat: dots(stickRows(true), STK_P),
        roundV: dots(transpose(stickRows(false)), STK_P), flatV: dots(transpose(stickRows(true)), STK_P)
      };
    }
    // 말 (판 좌표 → 그림 점). n 개 업으면 위로 쌓는다
    function pieceArt(lx, ly, side, n = 1, alpha = 1) {
      const sp = SPR[side], x = Math.round(lx * 2 - sp.width / 2), y = Math.round(ly * 2 - sp.height + 2);
      h.globalAlpha = alpha * 0.4; h.fillStyle = '#2a1a0e'; h.fillRect(x + 1, y + sp.height - 1, sp.width - 1, 2); h.globalAlpha = alpha;
      for (let k = 0; k < n; k++) h.drawImage(sp, x - k, y - k * 5);
      h.globalAlpha = 1;
    }
    function ringArt(lx, ly, rx, ry, col, w = 1.6) {
      h.imageSmoothingEnabled = true;
      h.strokeStyle = 'rgba(20,14,10,.7)'; h.lineWidth = w + 1.6; h.beginPath(); h.ellipse(lx * 2, ly * 2, rx, ry, 0, 0, 7); h.stroke();
      h.strokeStyle = col; h.lineWidth = w; h.stroke();
      h.imageSmoothingEnabled = false;
    }
    // 윷가락이 떨어지는 마당 자리 (그림 점)
    const TZ = [[90, 241], [124, 248], [94, 256], [128, 264]], NAK = [146, 220];
    const HAND = { me: [84, 222], ai: [512, 226] };

    function drawArt() {
      if (!hb) buildArt();
      h.drawImage(base, 0, 0);
      const pulse = 0.5 + 0.5 * Math.sin(clock * 8);
      // 고르는 수: 갈 길 · 닿을 자리
      const showOpts = mode === 'pick' ? opts.filter(o => o === hover || (hover && o.n === hover.n) || (sel && o.n === sel)) : hover && (mode === 'ai' || mode === 'anim') ? [hover] : [];
      const gold = turn === 'me' ? '#f0b358' : '#ece4d0';
      for (const o of showOpts) {
        for (const id of o.path.slice(0, -1)) { if (id === 'FIN') continue; const [x, y] = NODE(id), sc = sOf(boardAT(id)[1]); ringArt(x, y, 6 * sc, 3.6 * sc, gold, 1.4); }
        const sc = o.to === 'FIN' ? 1 : sOf(boardAT(o.to)[1]);
        ringArt(o.dst[0], o.dst[1], (8.5 + pulse * 1.5) * sc, (5 + pulse) * sc, o.capture ? '#e0503a' : gold, 2);
      }
      // 판 위의 말 (먼 쪽부터 그려 앞 말이 위에 온다)
      const list = [];
      for (const side of ['ai', 'me']) {
        const groups = {};
        pieces[side].forEach((n, i) => { if (anim && anim.side === side && anim.o.idx.includes(i)) return; (groups[n] ||= []).push(i); });
        for (const [n, idx] of Object.entries(groups)) {
          if (n === 'home') { for (const i of idx) list.push([...TRAY[side][i], side, 1]); continue; }
          if (n === 'FIN') { const [x, y] = FINXY(side); list.push([x, y, side, idx.length]); continue; }
          const [x, y] = NODE(n); list.push([x + (side === 'me' ? -2 : 2), y + (side === 'me' ? 0.5 : -0.5), side, idx.length]);
        }
      }
      if (anim) {
        const o = anim.o, k = Math.min(anim.k, o.path.length);
        const from = k === 0 ? o.src : (o.path[k - 1] === 'FIN' ? o.dst : NODE(o.path[k - 1]));
        const to = k >= o.path.length ? from : (o.path[k] === 'FIN' ? o.dst : NODE(o.path[k]));
        const f = Math.min(1, anim.t / 0.13), hop = Math.sin(f * Math.PI) * 3;
        list.push([from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f - hop, anim.side, anim.n, true]);
      }
      if (flip) {   // 판을 엎으면 말이 튀어 흩어진다
        const k = Math.min(flip.t, 1.2);
        list.forEach((p, i) => { const dir = ((i * 37) % 11) / 5 - 1; p[0] += dir * 70 * k; p[1] += -46 * k + 70 * k * k + ((i * 13) % 7); p[3] = 1; });
      }
      list.sort((p, q) => (p[4] ? 1 : 0) - (q[4] ? 1 : 0) || p[1] - q[1]).forEach(([x, y, side, n]) => pieceArt(x, y, side, n));

      // 사람들: 노인 둘 (평상 앞), 주모 (툇마루 앞), 강림 (멍석 왼쪽)
      const sh = (x, y, w) => { h.fillStyle = 'rgba(50,32,16,.3)'; h.fillRect(x - w / 2, y - 1, w, 3); h.fillRect(x - w / 2 + 3, y + 2, w - 6, 1); };
      const aiThrow = thrower === 'ai' && mode === 'throwing' && throwT < 0.3;
      const talk = bubble ? Math.floor(clock * 4) % 2 : 0;
      sh(472, 205, 22); cell(h, 'villagers', 8, 1, 453, 206 - (Math.floor(clock * 0.7) % 2));
      sh(519, 276, 26); cell(h, 'villagers', 8, 2, 500, 277 - (aiThrow ? 3 : bubble && bubble.who === 0 ? talk : 0), true);
      sh(567, 280, 26); cell(h, 'villagers', 8, 3, 548, 281 - (bubble && bubble.who === 1 ? talk : 0), true);
      const crouch = thrower === 'me' && ((mode === 'throwing' && throwT < 0.3) || aiming);
      sh(68, 262, 28); cell(h, 'gangrim_side', 6, crouch ? 5 : 0, 50, 263, false);   // 오른쪽(윷판)을 본다
      // 윷가락
      if (mode === 'throwing' && throwT < 0.75) {
        const k = throwT / 0.75, [sx, sy] = HAND[thrower];
        for (let i = 0; i < 4; i++) {
          const [tx, ty] = TZ[i], x = sx + (tx - sx) * k, y = sy + (ty - sy) * k - Math.sin(k * Math.PI) * (thrower === 'me' ? 46 : 70);
          const spin = Math.floor(clock * 18 + i) % 2, fl = (i + Math.floor(clock * 12)) % 2 === 0;
          h.drawImage(SPR[(fl ? 'flat' : 'round') + (spin ? 'V' : '')], Math.round(x) - (spin ? 3 : 13), Math.round(y));
        }
      } else if (result && ['throwing', 'pick', 'anim', 'ai', 'aim'].includes(mode)) {
        h.globalAlpha = mode === 'aim' ? 0.4 : 1;
        stickLayout().forEach((st, i) => {
          const [x, y] = st.off ? NAK : TZ[i];
          h.fillStyle = 'rgba(50,32,16,.3)'; h.fillRect(x + 1, y + 5, 25, 2);
          h.drawImage(SPR[st.flat ? 'flat' : 'round'], x + st.jx, y);
        });
        h.globalAlpha = 1;
      }
      g.drawImage(hb, 0, 0, BW * S, BH * S);
      hudArt();
    }

    function hudArt() {
      const msg = winner ? (winner === 'me' ? '강림이 이겼다!' : '노인이 이겼다.') : mode === 'aim' ? '강림의 차례 — 던져라' : mode === 'pick' ? '강림의 차례 — 말을 옮겨라' : turn === 'me' ? '강림의 차례' : '노인의 차례';
      const hint = mode === 'aim' ? { pc: 'Space 를 누르고 있다가 손목 표시가 가운데일 때 뗀다\n가운데일수록 윷가락이 멍석 밖으로 덜 튄다', m: '‘던지기’ 단추를 누르고 있다가 손목 표시가 가운데일 때 뗀다\n가운데일수록 윷가락이 멍석 밖으로 덜 튄다' }
        : mode === 'pick' ? { pc: '말에 마우스를 대면 갈 길이 보인다 · 클릭해 옮긴다\n윷 · 모 · 잡기는 한 번 더 던진다', m: '말을 누르면 갈 길이 보인다 · 이름표를 눌러 옮긴다\n윷 · 모 · 잡기는 한 번 더 던진다' }
        : '말 둘을 먼저 모두 내보내면 이긴다 · 노인 말을 잡거나 윷 · 모를 던지면 노인이 소문을 흘린다';
      board.set({ status: [msg, winner ? (winner === 'me' ? 'hot' : 'warn') : turn === 'me' ? 'hot' : 'calm'], hint, clues: [0, 1].map(i => (heard[i] ? heard[i].label.split(' · ')[0] : null)), say: sayT > 0 && say && !ctx.demo ? say : '' });
      const ids = new Set();
      const tag = (id, o) => { ids.add(id); board.tag(id, o); };
      // 손목 표시 (강림 머리 위)
      if (mode === 'aim' || (mode === 'throwing' && thrower === 'me' && throwT < 0.4)) {
        const x = 40, y = 352, w = 340, hh = 18;
        // 한지 판 · 칸은 한 번만 그려 둔다 (프레임 드랍 대책, js/mg/keep.js)
        g.drawImage(keep('yutMeter', w + 28, hh + 24, q => {
          paper(q, 2, 2, w + 24, hh + 20, 0.05);
          q.strokeStyle = '#1d1a16'; q.lineWidth = 2; q.strokeRect(2, 2, w + 24, hh + 20);
          q.fillStyle = 'rgba(90,60,30,.28)'; q.fillRect(14, 12, w, hh);
          q.fillStyle = 'rgba(163,41,27,.38)'; q.fillRect(14 + w * 0.4, 12, w * 0.2, hh);
          q.fillStyle = 'rgba(163,41,27,.8)'; q.fillRect(14 + w * 0.47, 12, w * 0.06, hh);
        }), x - 14, y - 12);
        g.fillStyle = '#17130f'; g.fillRect(x + meter * w - 3, y - 5, 6, hh + 10);
        const holding = ctx.keys.has('space');
        tag('meter', { x: x + w + 96, y: y + hh / 2, key: holding ? null : 'Space', text: holding ? '가운데에서 떼라!' : { pc: '누르고 있어라', m: '‘던지기’를 누르고 있어라' } });
      }
      // 판 글자: 출발 · 나가는 곳 (멍석 위 숯 글씨)
      const [sx, sy] = proj(BA[0] + BA[1], BT[0] + BT[1]);
      text(g, '출발 · 나가는 곳', sx * 2 - 70, sy * 2 + 38, brush(30), 'rgba(52,32,18,.8)', 'center');
      // 고르는 수 이름표 (누르면 옮긴다)
      if (mode === 'pick') {
        const fork = sel || (hover && opts.filter(z => z.n === hover.n).length > 1 ? hover.n : null);
        const shown = fork ? opts.filter(z => z.n === fork) : hover ? [hover] : [];
        shown.forEach((o, i) => {
          const lab = o.to === 'FIN' ? '나간다!' : o.capture ? '잡는다!' : o.stack ? '업는다' : o.route === 'short' ? '지름길' : o.route === 'outer' ? '바깥길' : o.n === 'home' ? '판에 올린다' : '여기로';
          tag('dst' + i, { x: o.dst[0] * S, y: o.dst[1] * S - 34, text: lab, cls: o.capture ? 'warn' : '', onClick: () => choose(o) });
        });
      }
      board.tagsOnly(ids);
      // 노인의 말
      if (bubble) {
        g.font = font(18);
        const lines = wrap(bubble.text, 500);
        const w = 540, hh = 26 + lines.length * 28 + (bubble.label ? 34 : 0), bx = 1262 - w, by = 410 - hh;
        g.globalAlpha = Math.min(1, bubble.t * 2);
        // 말풍선은 한 번만 그려 두고 붙인다 (한지 · 글자를 매 프레임 그리면 느린 PC에서 끊긴다)
        g.drawImage(keep('yutBubble|' + font(18) + (document.fonts?.check?.(font(18), bubble.text + (bubble.label || '') + '노인→귀띔') ? '' : '|대체') + '|' + bubble.who + '|' + bubble.text + '|' + (bubble.label || ''), w + 4, hh + 26, q => {
          q.translate(2 - bx, 2 - by);
        paper(q, bx, by, w, hh);
        q.strokeStyle = '#1d1a16'; q.lineWidth = 3; q.strokeRect(bx, by, w, hh);
        const tx = bubble.who ? 1134 : 1038;
        q.fillStyle = '#e9dfc8'; q.beginPath(); q.moveTo(tx - 12, by + hh - 1); q.lineTo(tx, by + hh + 20); q.lineTo(tx + 12, by + hh - 1); q.fill();
        q.beginPath(); q.moveTo(tx - 12, by + hh); q.lineTo(tx, by + hh + 20); q.lineTo(tx + 12, by + hh); q.stroke();
        q.fillStyle = '#7a1c12'; q.font = font(15); q.fillText('노인', bx + 16, by + 22);
        q.fillStyle = '#1c1a28'; q.font = font(18);
        lines.forEach((l, i) => q.fillText(l, bx + 16, by + 48 + i * 28));
        if (bubble.label) { q.fillStyle = '#7a1c12'; q.font = font(16); q.fillText('→ 귀띔: ' + bubble.label, bx + 16, by + hh - 14); }
        }), bx - 2, by - 2);
        g.globalAlpha = 1;
      }
      if (bigT > 0 && big) { g.globalAlpha = Math.min(1, bigT * 2); text(g, big, 263, 457, brush(78), 'rgba(7,6,10,.6)', 'center'); text(g, big, 260, 454, brush(78), '#fbe7a5', 'center'); g.globalAlpha = 1; }
    }

    function wrap(text, w) {
      const out = []; let cur = '';
      for (const word of text.split(' ')) { const t = cur ? cur + ' ' + word : word; if (g.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t; }
      if (cur) out.push(cur); return out;
    }
    function hud() {
      // 차례
      g.fillStyle = 'rgba(7,6,10,.72)'; g.fillRect(660, 172, 600, 40);
      g.font = font(19); g.fillStyle = turn === 'me' ? C.gold : C.paper; g.textAlign = 'left';
      const msg = winner ? (winner === 'me' ? '강림이 이겼다!' : '노인이 이겼다.') :
        mode === 'aim' ? '강림의 차례 — Space 를 누르고 있다가 떼라' : mode === 'pick' ? '말을 골라 옮겨라 (마우스)' : turn === 'me' ? '강림의 차례' : '노인의 차례';
      g.fillText(msg, 676, 199);
      // 판 글자
      g.font = font(14); g.fillStyle = '#3a2414'; g.textAlign = 'center';
      g.fillText('출발 · 나가는 곳', NODE('o0')[0] * S - 10, (BY + BS + 14) * S - 2);
      g.textAlign = 'left';
      g.fillStyle = C.paper; g.font = font(14);
      g.fillText('말 둘을 먼저 모두 내보내면 이긴다', 28, 662);
      // 손목 표시
      if (mode === 'aim' || (mode === 'throwing' && thrower === 'me' && throwT < 0.4)) {
        const x = 780, y = 560, w = 420, h = 26;
        g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(x - 12, y - 36, w + 24, h + 52);
        g.fillStyle = '#5a4a3a'; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(240,179,88,.55)'; g.fillRect(x + w * 0.4, y, w * 0.2, h);
        g.fillStyle = 'rgba(240,179,88,.9)'; g.fillRect(x + w * 0.47, y, w * 0.06, h);
        g.fillStyle = C.paper; g.fillRect(x + meter * w - 3, y - 6, 6, h + 12);
        g.font = font(15); g.fillStyle = C.paper;
        g.fillText(ctx.keys.has('space') ? '손목 — 가운데에서 떼라!' : 'Space 를 누르고 있어라', x, y - 12);
        g.textAlign = 'right'; g.fillStyle = C.creamD; g.fillText('가운데일수록 낙이 준다', x + w, y + h + 20); g.textAlign = 'left';
      }
      // 고르는 수 설명 (마우스 아래)
      const fork = sel || (mode === 'pick' && hover && opts.filter(z => z.n === hover.n).length > 1 ? hover.n : null);
      if (mode === 'pick' && hover && !fork) {
        const [x, y] = [hover.dst[0] * S, hover.dst[1] * S];
        const lab = hover.to === 'FIN' ? '나간다!' : hover.capture ? '잡는다!' : hover.stack ? '업는다' : hover.route === 'short' ? '지름길' : hover.route === 'outer' ? '바깥길' : hover.n === 'home' ? '판에 올린다' : '여기로';
        g.font = font(16); const w = g.measureText(lab).width + 18;
        g.fillStyle = hover.capture ? 'rgba(178,58,38,.95)' : 'rgba(28,26,40,.9)'; g.fillRect(x - w / 2, y - 52, w, 28);
        g.fillStyle = C.paper; g.textAlign = 'center'; g.fillText(lab, x, y - 32); g.textAlign = 'left';
      }
      if (mode === 'pick' && fork) for (const o of opts.filter(z => z.n === fork)) {
        const [x, y] = [o.dst[0] * S, o.dst[1] * S], lab = o.to === 'FIN' ? '나간다' : o.route === 'short' ? '지름길' : '바깥길';
        g.font = font(14); g.fillStyle = 'rgba(28,26,40,.9)'; const w = g.measureText(lab).width + 14; g.fillRect(x - w / 2, y + 22, w, 24); g.fillStyle = C.goldL; g.textAlign = 'center'; g.fillText(lab, x, y + 39); g.textAlign = 'left';
      }
      // 들은 귀띔
      g.fillStyle = 'rgba(7,6,10,.7)'; g.fillRect(940, 16, 324, 34 + Math.max(1, heard.length) * 26);
      g.font = font(16); g.fillStyle = C.gold; g.fillText('들은 귀띔', 954, 40);
      g.font = font(14);
      if (!heard.length) { g.fillStyle = C.creamD; g.fillText('말을 잡거나 윷 · 모가 나오면 흘린다', 954, 66); }
      heard.forEach((r, i) => { g.fillStyle = C.paper; g.fillText('· ' + r.label, 954, 66 + i * 26); });
      // 노인의 말 (말풍선)
      if (bubble) {
        g.font = font(18);
        const lines = wrap(bubble.text, 520);
        const bx = 690, by = 236, w = 560, h = 30 + lines.length * 28 + (bubble.label ? 34 : 0);
        g.globalAlpha = Math.min(1, bubble.t * 2);
        g.fillStyle = 'rgba(236,228,208,.97)'; g.fillRect(bx, by, w, h);
        g.strokeStyle = '#3a2414'; g.lineWidth = 3; g.strokeRect(bx, by, w, h);
        g.fillStyle = 'rgba(236,228,208,.97)'; g.beginPath(); g.moveTo(bx + (bubble.who ? 300 : 210), by); g.lineTo(bx + (bubble.who ? 320 : 230), by - 22); g.lineTo(bx + (bubble.who ? 330 : 240), by); g.fill();
        g.fillStyle = '#7a1c12'; g.font = font(15); g.fillText('노인', bx + 16, by + 22);
        g.fillStyle = '#1c1a28'; g.font = font(18);
        lines.forEach((l, i) => g.fillText(l, bx + 16, by + 50 + i * 28));
        if (bubble.label) { g.fillStyle = '#7a1c12'; g.font = font(16); g.fillText('→ 귀띔: ' + bubble.label, bx + 16, by + h - 14); }
        g.globalAlpha = 1;
      }
      // 크게 · 알림
      if (bigT > 0 && big) { g.globalAlpha = Math.min(1, bigT * 2); g.font = brush(72); g.textAlign = 'center'; g.fillStyle = 'rgba(7,6,10,.6)'; g.fillText(big, 987, 380); g.fillStyle = C.goldL; g.fillText(big, 984, 377); g.textAlign = 'left'; g.globalAlpha = 1; }
      if (sayT > 0 && say && !ctx.demo) {
        g.font = font(17); const w = g.measureText(say).width + 36;
        g.fillStyle = 'rgba(28,26,40,.9)'; g.fillRect(984 - w / 2, 486, w, 36);
        g.fillStyle = C.paper; g.textAlign = 'center'; g.fillText(say, 984, 510); g.textAlign = 'left';
      }
    }

    let alive = true;
    ctx.loop(dt => { draw(dt); return alive ? undefined : true; });

    return (async () => {
      toast('노인: “사령님도 한 판 하시겠소?”', 2.2);
      await ctx.wait(900);
      while (!ctx.dead) {
        if (await playTurn('me')) { winner = 'me'; break; }
        if (ctx.dead) return;
        if (!catchTip && !caught && !ctx.demo && !heard.length && pieces.ai.some(n => n !== 'home' && n !== 'FIN')) {
          const t0 = clock;
          ctx.tip('노인 말을 잡거나 윷 · 모를 던지면 노인이 소문을 흘린다', { at: [1100, 96], until: () => caught || winner || heard.length || clock - t0 > 7, min: 1.5 });
          catchTip = true; // 한 번만
        }
        if (await playTurn('ai')) { winner = 'ai'; break; }
      }
      if (ctx.dead) return;
      mode = 'over';
      if (winner === 'me') {
        ctx.sfx('victory');
        const r = nextRumor(true);
        await ctx.wait(700);
        if (r) { tell(r, 1, flip ? '허허, 저 양반 성질하고는. 판은 엎어도 진 건 진 거우다. …' : ''); await ctx.wait(3600); } else await ctx.wait(1200);
      } else { bubble = { text: '허허, 이번엔 내가 이겼수다. 윷은 손목이라니까.', who: 0, t: 3 }; await ctx.wait(2600); }
      alive = false;
      return winner === 'me' ? 'great' : 'fail';
    })();
  }
};
