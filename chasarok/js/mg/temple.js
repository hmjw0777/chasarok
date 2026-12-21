// ① 새벽 종 (도트 · 옆모습 · 새벽): 동관음절 종각. 대사가 먼저 장단을 치면 맏이가 따라 친다 (삼 년)
// - 대사가 친 박은 아래 장단 두루마리에 먹점으로 찍힌다. 붓(세로 줄)이 먹점에 닿을 때 같은 소리를 친다: 종 Space · 목탁 J.
// - 1년 차는 먹점이 종 · 목 모양 그대로 남는다. 2년 차부터는 자리만 남고 무슨 소리였는지는 기억해야 한다.
//   2년 차엔 동생들이 사이사이 작은 목탁(회색)을 친다. 따라 치지 않는다.
// - 3년 차: 대사가 마지막 장단에 말을 실었다. 맞힌 박마다 종소리를 타고 새벽하늘에 글자가 한 자씩 새겨진다
//   "과 양 땅 에 묵 지 마 라". 놓친 박은 빈칸으로 남는다. (다음 장면에서 둘째가 이 말을 되새긴다)
import { makeCanvas, isTouch } from '../minigame.js';
import { frames } from './market.js';
import { art, artReady, cell } from './pixel.js';
import { makeHud } from './hud.js';
import { paper, seal, stroke, inkReady } from './ink.js';
// 그림: bg_temple(새벽 종각 — 범종 · 당목은 그림의 것을 오려 흔든다) · brother(삼형제: 0 목탁 · 1 합장) · cast(2 대사).
// 판 좌표 320×168, 그림은 두 배 판(640×336). 바탕 그림 좌표 = 두 배 판 좌표 + 위 12줄.
const ARTS = ['bg_temple', 'brother', 'cast'];
ARTS.forEach(n => art(n));
const BELL = [276, 176, 58, 84], LOG = [330, 222, 52, 22];     // 바탕 그림에서 범종 · 당목 자리 (x, y, w, h)

const BW = 320, BH = 168, S = 4;
const C = {
  ink: '#07060a', night: '#1c1a28', dusk: '#2f3a5c', dawn: '#6b4a62', rose: '#b9706a', glow: '#f0b358',
  hill: '#2a2838', hillL: '#3f3d52', wood: '#5c3533', woodL: '#824b33', woodD: '#2a1a16', roof: '#1e151b', roofL: '#3f3d52',
  bronze: '#7f4a26', bronzeL: '#b9701f', bronzeH: '#f0b358', bronzeD: '#4a2a1a', rope: '#a2755a', stone: '#625352', stoneL: '#7f6f68',
  paper: '#ece4d0', paperD: '#c8b89a', inkDot: '#1c1a28', grey: '#8a8078', gold: '#f0b358', red: '#b23a26', skin: '#d7a27a', robe: '#7f6f68', robeD: '#4f4744'
};
const YEARS = [
  { name: '첫해', len: 3.6, show: true, beats: [[0, 'b'], [1, 'm'], [2, 'b'], [3, 'b']] },
  { name: '이듬해', len: 4.4, show: false, beats: [[0, 'b'], [0.75, 'm'], [1.5, 'm'], [2.6, 'b'], [3.35, 'm'], [4.1, 'b']], brother: [1.1, 2.2, 3.7] },
  { name: '셋째 해', len: 4.6, show: false, beats: [[0, 'b'], [0.5, 'm'], [1.25, 'b'], [1.75, 'm'], [2.6, 'b'], [3.1, 'm'], [3.85, 'b'], [4.35, 'b']], words: ['과', '양', '땅', '에', '묵', '지', '마', '라'] }
];
const SX0 = 34, SX1 = 300, LEAD = 0.6;        // 두루마리 위 박자 자리 (도트 x)
const SCROLL_Y = 150;                          // 두루마리 가운데 줄 (사람들 발밑 아래)

export const temple = {
  info: () => ({
    title: '새벽 종',
    goal: '대사의 장단을 보고, 붓이 먹점에 닿을 때 똑같이 쳐라.',
    desc: '동관음절의 새벽. 대사가 먼저 장단을 치면, 맏이가 그대로 따라 친다. 삼 년 동안.',
    how: [
      '대사가 치는 장단을 보고 들어라. 친 박은 아래 두루마리에 먹점으로 찍힌다 (큰 점 종 · 네모 목탁).',
      '“따라 쳐라” 다음, 붓이 먹점에 닿을 때 같은 소리를 친다. 종은 Space, 목탁은 J.',
      '이듬해부터는 자리만 남는다. 무슨 소리였는지 기억하라. 동생들이 치는 회색 목탁은 따라 치지 않는다.',
      '셋째 해, 대사가 마지막 장단에 말을 실었다. 맞힌 박마다 하늘에 글자가 새겨진다.'
    ],
    keys: [['Space', '종'], ['J', '목탁']],
    grade: '맞은 박이 80% 이상이면 대성공 · 50% 이상이면 성공 (처음 하는 놀이라 판정이 넉넉하다)'
  }),

  // 예시 영상: 1년 차를 그대로 따라 치고, 3년 차로 건너뛰어 글자가 새겨지는 것을 보여 준다
  demo: {
    max: 38,
    async script(api) {
      const D = api.D;
      api.say('대사가 먼저 친다. 친 박은 두루마리에 먹점으로 남는다');
      await api.until(() => D.state === 'follow', 9);
      api.say('따라 쳐라 — 붓이 먹점에 닿을 때 같은 소리를 친다');
      api.focus([660, 520], 1.5);
      await followAll(api, D);
      api.wide();
      api.say('이듬해부터는 자리만 남는다. 무슨 소리였는지 기억하라');
      await api.until(() => D.year === 1 && D.state === 'show', 14);
      api.say('셋째 해, 대사가 마지막 장단에 말을 실었다');
      await api.until(() => D.state === 'follow', 9);
      api.say('맞힌 박마다 하늘에 글자가 새겨진다');
      await followAll(api, D);
      await api.wait(0.8);
      api.say('과양 땅에 묵지 마라 — 대사의 경고다');
      await api.wait(2.2);
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const A = artReady(...ARTS);
    const buf = document.createElement('canvas'); buf.width = BW * 2; buf.height = BH * 2;
    const b = buf.getContext('2d'); b.imageSmoothingEnabled = false; b.setTransform(2, 0, 0, 2, 0, 0);
    const hiDo = f => { b.save(); b.setTransform(1, 0, 0, 1, 0, 0); f(); b.restore(); };
    // 12-21 프레임 드랍: 그림자 흐림(shadowBlur) · 한지 무늬는 매 프레임 그리면 무겁다. 변하지 않는 상자는 한 번 그려 담아 두고 붙인다
    const kept = new Map();
    const keep = (key, w, h, fn) => {
      if (!kept.has(key)) {
        if (!inkReady()) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; }   // 그림이 덜 왔으면 이번 프레임만 쓴다
        const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); kept.set(key, c);
      }
      return kept.get(key);
    };
    // 바탕에서 범종 · 당목을 오려 둔다 (흔들 때 위에 다시 그린다)
    const crop = ([x, y, w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(art('bg_temple'), x, y, w, h, 0, 0, w, h); return c; };
    const bellImg = A ? crop(BELL) : null, logImg = A ? crop(LOG) : null, logBack = A ? crop([LOG[0], LOG[1] - LOG[3], LOG[2], LOG[3]]) : null;
    // 소리 물결이 퍼지는 자리 (판 좌표)
    const AT = A ? { bell: [152, 108], me: [206, 112], monk: [236, 114], bro: [90, 116] } : { bell: [116, 66], me: [52, 100], monk: [262, 104], bro: [180, 104] };
    const board = makeHud(ctx.root, { bars: [{ id: 'rate', label: '맞은 박' }], hint: '', sayTop: true });
    ctx.cleanups.push(() => board.remove());
    const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
    const brush = s => `${s}px "East Sea Dokdo", "ChosunGs", serif`;
    const hitWin = 0.15 * ctx.ease, okWin = 0.3 * ctx.ease;
    // 예시 영상은 1년 차와 3년 차만 (짧게)
    const years = ctx.demo ? [YEARS[0], YEARS[2]] : YEARS;

    let yi = 0, state = 'wait', t = -9, total = 0, counted = 0, clock = 0;
    let marks = [], bro = [], judged = [], sky = [], say = '', sayT = 0, bigT = 0, big = '';
    let logK = 0, bellSwing = 0, monkK = 0, broK = 0;
    const rings = [];
    const me = frames({ robe: 'paper', head: 'towel', ribbon: 'none', carry: 'none' });
    const kid2 = frames({ robe: 'stone', head: 'towel', ribbon: 'none', carry: 'none' });
    const kid3 = frames({ robe: 'indigo', head: 'towel', ribbon: 'none', carry: 'none' });
    const Y = () => years[yi];
    const xOf = (y, tt) => SX0 + ((tt + LEAD) / (y.len + LEAD + 0.4)) * (SX1 - SX0);
    const toast = (s, d = 1.6) => { say = s; sayT = d; };
    const shout = (s, d = 1.3) => { big = s; bigT = d; };

    // ---- 소리 ----
    function strikeBell(by = 'me') {
      ctx.sfx('bell'); bellSwing = 1; if (by === 'me') logK = 1;
      rings.push({ x: AT.bell[0], y: AT.bell[1], r: 6, a: 1, c: by === 'me' ? C.gold : C.paper });
    }
    function strikeMok(by) {
      ctx.sfx('mok');
      if (by === 'monk') { monkK = 1; rings.push({ x: AT.monk[0], y: AT.monk[1], r: 3, a: 0.8, c: C.paper, small: true }); }
      else if (by === 'bro') { broK = 1; rings.push({ x: AT.bro[0], y: AT.bro[1], r: 3, a: 0.7, c: C.grey, small: true }); }
      else rings.push({ x: AT.me[0], y: AT.me[1], r: 3, a: 0.9, c: C.gold, small: true });
    }

    // ---- 맏이의 손 ----
    let press = null;
    ctx.onKey(k => {
      if (k !== 'space' && k !== 'j') return;
      const type = k === 'space' ? 'b' : 'm';
      if (type === 'b') strikeBell('me'); else strikeMok('me');
      if (press) press(type);
    });

    function judge(type) {
      if (state !== 'follow' || t < -LEAD) return;
      const y = Y();
      let best = -1, bd = 9;
      y.beats.forEach(([bt], i) => { const d = Math.abs(bt - t); if (judged[i] === null && d < bd) { bd = d; best = i; } });
      if (best >= 0 && bd <= okWin) {
        const right = y.beats[best][1] === type;
        const v = right ? (bd <= hitWin ? 1 : 0.5) : 0.25;
        judged[best] = v;
        marks[best].res = right ? (bd <= hitWin ? 'perfect' : 'ok') : 'wrong';
        marks[best].shown = true;
        if (y.words && right) reveal(best, bd <= hitWin);
        if (!right) toast(y.beats[best][1] === 'b' ? '종을 칠 자리였다' : '목탁을 칠 자리였다', 1.1);
      } else {
        total = Math.max(0, total - 0.25);
        toast('엇박!', 0.6);
      }
    }
    // 3년 차: 맞힌 박의 글자가 종소리를 타고 하늘에 새겨진다
    function reveal(i, clean) { sky[i] = { a: 0, rise: 1, clean }; }

    // ---- 처음 따라 하기 ----
    ctx.tip('대사가 먼저 친다 — 보고 들어라', { at: [AT.monk[0] * S, (AT.monk[1] - 30) * S], until: () => state === 'follow' });
    ctx.tip('붓이 먹점에 닿을 때 Space(종) · J(목탁)', { at: () => [xOf(Y(), Math.max(-LEAD, t)) * S, (SCROLL_Y - 10) * S], until: () => judged.some(v => v !== null) || state !== 'follow', min: 0.5 });

    ctx.expose({
      get year() { return yi; }, get state() { return state; }, get t() { return t; }, get judged() { return judged; },
      get beats() { return Y().beats; }, get sky() { return sky; }, get rate() { return counted ? total / counted : 0; }, get yearsLen() { return years.length; },
      okWin, hitWin
    });

    // ---- 한 해 ----
    async function runYear() {
      const y = Y();
      state = 'wait'; marks = y.beats.map(([bt, k]) => ({ t: bt, k, shown: false, res: null, ink: 0 }));
      judged = y.beats.map(() => null); bro = [];
      shout(y.name, 1.3); toast(y.name === '첫해' ? '새벽이다. 대사가 종각에 섰다.' : y.words ? '삼 년째 마지막 새벽. 대사의 장단이 다르다.' : '동생들도 이제 목탁을 친다.', 2.2);
      if (yi === 1 && !ctx.demo && !ctx.intro) ctx.tip('이듬해: 무슨 소리였는지 기억하라', { at: [(SX0 + 40) * S, (SCROLL_Y - 10) * S], until: () => state === 'follow' && t > 0.3 });
      if (y.words && !ctx.demo) ctx.tip('맞힌 박마다 하늘에 글자가 새겨진다', { at: [1010, 170], until: () => state === 'done' || sky.some(Boolean), min: 1.2 });
      await ctx.wait(1500);
      // 대사가 친다
      state = 'show'; t = -LEAD;
      let i = 0;
      await ctx.loop(dt => {
        t += dt;
        while (i < y.beats.length && t >= y.beats[i][0]) {
          const [, k] = y.beats[i];
          if (k === 'b') strikeBell('monk'); else strikeMok('monk');
          marks[i].shown = true; marks[i].ink = 1; i++;
        }
        if (t > y.len + 0.3) return true;
      });
      await ctx.wait(500);
      // 2년 차부터: 먹점이 마른다 (자리만 남는다)
      if (!y.show && !ctx.intro) { for (const m of marks) { m.dry = true; m.shown = false; } toast('먹이 말랐다. 자리만 남았다 — 무슨 소리였는지 기억하라', 2.2); await ctx.wait(1100); }
      // 따라 친다
      state = 'follow'; t = -LEAD - 1.2; bro = ctx.intro ? [] : [...(y.brother || [])];   // 입문: 동생 목탁 함정 없음
      shout('따라 쳐라', 1); press = judge;
      let bi = 0, lastTick = 99;
      await ctx.loop(dt => {
        t += dt;
        if (t < -LEAD) { const k = Math.floor((t + 10) * 2); if (k !== lastTick) { lastTick = k; ctx.sfx('tick'); } }
        while (bro.length && t >= bro[0]) { bro.shift(); strikeMok('bro'); }
        while (bi < y.beats.length && t > y.beats[bi][0] + okWin) { if (judged[bi] === null) { judged[bi] = 0; marks[bi].res = 'miss'; } bi++; }
        if (t > y.len + okWin + 0.2) return true;
      });
      press = null;
      const got = judged.reduce((a, v) => a + (v || 0), 0);
      total += got; counted += y.beats.length;
      const pct = Math.round(got / y.beats.length * 100);
      toast(pct >= 80 ? '장단이 맞았다.' : pct >= 50 ? '조금 어긋났다.' : '장단이 흐트러졌다.', 1.6);
      if (y.words) {
        state = 'done';
        await ctx.wait(900);
        const full = sky.filter(Boolean).length === y.words.length;
        toast(full ? '대사: “과양 땅에서는 결코 묵어 가지 마라.”' : '대사: “…못 들었느냐. 과양 땅에서는 묵지 마라.”', 3.2);
        await ctx.wait(2600);
      } else await ctx.wait(900);
    }

    // ---- 그리기 ----
    function draw(dt) {
      clock += dt;
      logK = Math.max(0, logK - dt * 5); bellSwing = Math.max(0, bellSwing - dt * 2.2); monkK = Math.max(0, monkK - dt * 6); broK = Math.max(0, broK - dt * 6);
      sayT -= dt; bigT -= dt;
      for (const r of rings) { r.r += dt * (r.small ? 30 : 46); r.a -= dt * (r.small ? 1.6 : 0.9); }
      for (let i = rings.length - 1; i >= 0; i--) if (rings[i].a <= 0) rings.splice(i, 1);
      for (const s of sky) if (s) { s.a = Math.min(1, s.a + dt * 2.5); s.rise = Math.max(0, s.rise - dt * 1.8); }
      // 새벽하늘: 해마다 조금씩 밝아진다
      const dawn = Math.min(1, (yi + Math.max(0, Math.min(1, (t + 1) / 6))) / years.length);
      if (A) { drawArt(dawn); return; }
      const bands = [C.night, C.dusk, C.dawn, C.rose];
      for (let y = 0; y < 110; y++) {
        const k = y / 110 + dawn * 0.45, i = Math.min(bands.length - 1, Math.floor(k * bands.length * 0.9));
        b.fillStyle = bands[i]; b.fillRect(0, y, BW, 1);
        if ((y & 1) && i < bands.length - 1 && (k * bands.length * 0.9) % 1 > 0.6) { for (let x = y % 4; x < BW; x += 4) { b.fillStyle = bands[i + 1]; b.fillRect(x, y, 1, 1); } }
      }
      // 별 (새벽이 오며 사라진다)
      for (let i = 0; i < 30; i++) { if (i / 30 < dawn) continue; const x = (i * 83) % BW, y = (i * 37) % 60; b.fillStyle = (i + Math.floor(clock * 2)) % 7 ? C.paperD : C.paper; b.fillRect(x, y, 1, 1); }
      // 먼 산 · 해 뜨는 빛
      b.fillStyle = C.glow; if (dawn > 0.3) for (let x = 200; x < 320; x++) { const h = Math.round(Math.max(0, 6 - Math.abs(x - 270) / 10) * dawn); if (h) b.fillRect(x, 96 - h, 1, h); }
      for (let x = 0; x < BW; x++) {
        const h1 = 18 + Math.round(Math.sin(x * 0.03) * 6 + Math.sin(x * 0.11) * 3);
        b.fillStyle = C.hillL; b.fillRect(x, 100 - h1, 1, h1);
        const h2 = 8 + Math.round(Math.sin(x * 0.05 + 2) * 4);
        b.fillStyle = C.hill; b.fillRect(x, 104 - h2, 1, h2 + 4);
      }
      // 마당 (돌)
      b.fillStyle = C.stone; b.fillRect(0, 108, BW, 60);
      for (let i = 0; i < 60; i++) { b.fillStyle = i % 2 ? C.stoneL : C.hill; b.fillRect((i * 53) % BW, 110 + (i * 17) % 14, 3, 1); }
      // 종각: 기둥 둘 · 지붕
      b.fillStyle = C.woodD; b.fillRect(70, 34, 4, 76); b.fillRect(158, 34, 4, 76);
      b.fillStyle = C.wood; b.fillRect(71, 34, 2, 76); b.fillRect(159, 34, 2, 76);
      b.fillStyle = C.woodL; b.fillRect(66, 32, 100, 4);
      b.fillStyle = C.roof; for (let i = 0; i < 12; i++) b.fillRect(56 + i, 30 - i, 120 - i * 2, 1);
      b.fillStyle = C.roofL; b.fillRect(52, 31, 128, 2); b.fillRect(50, 30, 4, 2); b.fillRect(178, 30, 4, 2);
      // 범종 (흔들림)
      const sw = Math.round(Math.sin(clock * 30) * bellSwing * 1.4);
      const bx = 116 + sw;
      b.fillStyle = C.bronzeD; b.fillRect(bx - 1, 36, 3, 6);
      const prof = [6, 9, 11, 12, 13, 13, 13, 13, 14, 14, 14, 14, 15, 15, 15, 15, 16, 16, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20];
      prof.forEach((w, i) => {
        const y = 42 + i;
        b.fillStyle = C.bronzeD; b.fillRect(bx - w, y, w * 2, 1);
        b.fillStyle = C.bronze; b.fillRect(bx - w + 1, y, w * 2 - 3, 1);
        b.fillStyle = C.bronzeL; b.fillRect(bx - w + 3, y, 2, 1);
        if (bellSwing > 0.3) { b.fillStyle = C.bronzeH; b.fillRect(bx - w + 3, y, 1, 1); }
      });
      b.fillStyle = C.bronzeL; b.fillRect(bx - 15, 50, 30, 1); b.fillRect(bx - 18, 62, 36, 1);   // 띠
      b.fillStyle = C.bronzeD; for (let k = -2; k <= 2; k++) b.fillRect(bx + k * 6, 53, 2, 2);   // 젖꼭지 무늬
      b.fillStyle = C.bronzeL; b.fillRect(bx - 5, 64, 4, 4); b.fillStyle = C.bronzeD; b.fillRect(bx - 4, 65, 2, 2); // 당좌 (치는 자리)
      // 당목 (줄에 매단 통나무): 맏이가 줄을 당겨 친다
      const lx = 78 - Math.round((1 - logK) * 6) + Math.round(logK * 8);
      b.fillStyle = C.rope; b.fillRect(lx + 4, 36, 1, 26); b.fillRect(lx + 16, 36, 1, 26);
      b.fillStyle = C.woodD; b.fillRect(lx, 62, 22, 6); b.fillStyle = C.woodL; b.fillRect(lx + 1, 63, 20, 2);
      b.fillStyle = C.rope; b.fillRect(lx - 1, 64, 1, 1); for (let k = 0; k < 6; k++) b.fillRect(lx - 2 - k * 3, 65 + k * 5, 1, 4);   // 맏이에게 이어진 줄
      // 맏이 (종 줄을 쥐고 있다)
      const meY = 108 - 20 + (logK > 0.5 ? 1 : 0);
      b.drawImage(me.r[logK > 0.5 ? 1 : 0], 46, meY);
      // 동생 둘 (작은 목탁)
      b.drawImage(kid2.r[0], 172, 88 + (broK > 0.5 ? 1 : 0));
      b.drawImage(kid3.r[1], 188, 88);
      if (yi >= 1 || ctx.demo) { b.fillStyle = C.woodL; b.fillRect(183, 100 - (broK > 0.5 ? 2 : 0), 4, 3); b.fillStyle = C.woodD; b.fillRect(184, 101 - (broK > 0.5 ? 2 : 0), 2, 1); }
      // 대사 (앉아서 목탁을 친다)
      drawMonk(254, 86);
      // 종소리 물결
      for (const r of rings) {
        b.fillStyle = r.c; const n = Math.max(12, Math.floor(r.r * 1.6));
        for (let k = 0; k < n; k++) { if ((k + Math.floor(r.r)) % 3 === 0) continue; const a = k / n * Math.PI * 2; const x = Math.round(r.x + Math.cos(a) * r.r), y = Math.round(r.y + Math.sin(a) * r.r * 0.7); if (Math.random() < r.a) b.fillRect(x, y, 1, 1); }
      }
      // 장단 두루마리
      drawScroll();
      // 크게
      g.fillStyle = C.ink; g.fillRect(0, 0, BW * S, BH * S);
      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }

    // 그림 판: 바탕 · 범종 흔들림 · 당목 · 사람들 · 소리 물결 · 새벽 어스름 → 두루마리(한지 · 먹) → 정보판
    function drawArt(dawn) {
      hiDo(() => {
        b.drawImage(art('bg_temple'), 0, 12, 640, 336, 0, 0, 640, 336);
        // 당목: 칠 때 범종 쪽으로 밀려 나간다 (본래 자리는 바로 위 하늘로 덮는다)
        const push = Math.round(logK * 7);
        if (push) { b.drawImage(logBack, LOG[0], LOG[1] - 12); b.drawImage(logImg, LOG[0] - push, LOG[1] - 12); }
        // 범종: 맞으면 떨며 빛난다
        if (bellSwing > 0.02) {
          const sw = Math.round(Math.sin(clock * 34) * bellSwing * 2);
          b.drawImage(bellImg, BELL[0] + sw, BELL[1] - 12);
          b.save(); b.globalCompositeOperation = 'lighter'; b.globalAlpha = bellSwing * 0.22; b.drawImage(bellImg, BELL[0] + sw, BELL[1] - 12); b.restore();
        }
        // 동생 둘 (목탁, 조금 작게) · 맏이 (당목 옆) · 대사 (마당에서 목탁)
        const br = art('brother'), bw = br.naturalWidth / 2, bh = br.naturalHeight;
        for (const [x, d] of [[166, broK > 0.5 ? 1 : 0], [192, 0]]) b.drawImage(br, 0, 0, bw, bh, x - 12, 266 - 46 + d, 25, 46);
        cell(b, 'brother', 2, 1, 398 - (logK > 0.4 ? 3 : 0), 268);
        cell(b, 'cast', 8, 2, 448, 272 + (monkK > 0.4 ? 1 : 0));
        // 새벽 전 어스름 (해마다 걷힌다)
        b.fillStyle = `rgba(22,20,48,${((1 - dawn) * 0.5).toFixed(3)})`; b.fillRect(0, 0, 640, 336);
      });
      for (let i = 0; i < 30; i++) { if (i / 30 < dawn) continue; const x = (i * 83) % BW, y = (i * 37) % 44; b.fillStyle = (i + Math.floor(clock * 2)) % 7 ? C.paperD : C.paper; b.fillRect(x, y, 1, 1); }
      for (const r of rings) {
        b.fillStyle = r.c; const n = Math.max(12, Math.floor(r.r * 1.6));
        for (let k = 0; k < n; k++) { if ((k + Math.floor(r.r)) % 3 === 0) continue; const a = k / n * Math.PI * 2; const x = Math.round(r.x + Math.cos(a) * r.r), y = Math.round(r.y + Math.sin(a) * r.r * 0.7); if (Math.random() < r.a) b.fillRect(x, y, 1, 1); }
      }
      g.fillStyle = C.ink; g.fillRect(0, 0, BW * S, BH * S);
      g.drawImage(buf, 0, 0, BW * S, BH * S);
      scrollInk();
      hud();
    }
    // 장단 두루마리 (한지 · 먹점 · 도장): 판 좌표를 4배로 그린다
    function scrollInk() {
      const y = Y(), y0 = (SCROLL_Y - 12) * S, y1 = (SCROLL_Y + 14) * S, x0 = (SX0 - 12) * S, x1 = (SX1 + 10) * S, cy = SCROLL_Y * S;
      const P = 40;                                                                               // 그림자 · 굴대가 들어갈 여백
      g.drawImage(keep('scroll', x1 - x0 + P * 2, y1 - y0 + P * 2, q => {
        q.translate(P - x0, P - y0);
        q.save(); q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 14; q.shadowOffsetY = 4; q.fillStyle = '#000'; q.fillRect(x0, y0, x1 - x0, y1 - y0); q.restore();
        paper(q, x0, y0, x1 - x0, y1 - y0);
        for (const x of [x0 - 14, x1]) { q.fillStyle = '#3a2418'; q.fillRect(x, y0 - 8, 14, y1 - y0 + 16); q.fillStyle = '#6b4530'; q.fillRect(x + 3, y0 - 8, 4, y1 - y0 + 16); q.fillStyle = '#1e120c'; q.fillRect(x - 2, y0 - 12, 18, 6); q.fillRect(x - 2, y1 + 6, 18, 6); }
        stroke(q, x0 + 20, cy - 3, x1 - x0 - 40, 6, 0.12, true);                                 // 장단 줄
      }), x0 - P, y0 - P);
      if (state === 'follow' && !ctx.intro) for (const bt of y.brother || []) seal(g, 'square', '#8a8078', xOf(y, bt) * S, cy + 30, 16, 0.85);   // 동생들 목탁
      g.font = font(15); g.textAlign = 'center';
      marks.forEach(m => {
        const x = xOf(y, m.t) * S;
        if (m.shown || m.res) { seal(g, m.k === 'b' ? 'round' : 'square', '#1c1a1e', x, cy, m.k === 'b' ? 34 : 26, 0.92); g.fillStyle = '#4a3a2a'; g.fillText(m.k === 'b' ? '종' : '목', x, cy + 46); }
        else if (m.dry) seal(g, 'round', '#6a5a48', x, cy, 30, 0.22);
        if (m.res === 'perfect') seal(g, 'round', '#c0392b', x + 20, cy - 22, 22, 0.95);
        else if (m.res === 'ok') seal(g, 'round', '#d7722c', x + 20, cy - 22, 18, 0.85);
        else if (m.res === 'wrong') stroke(g, x - 24, cy - 6, 48, 12, 0.9);
        else if (m.res === 'miss') stroke(g, x - 22, cy - 4, 44, 8, 0.35);
      });
      g.textAlign = 'left';
      if (state === 'show' || state === 'follow') {                                            // 붓: 대나무 대 · 먹 묻은 끝
        const x = Math.round(xOf(y, Math.max(-LEAD, t)) * S);
        g.fillStyle = state === 'follow' ? 'rgba(178,40,30,.55)' : 'rgba(28,26,30,.35)'; g.fillRect(x - 1, y0 + 4, 3, y1 - y0 - 8);
        g.fillStyle = '#2a1c12'; g.fillRect(x - 5, y0 - 46, 10, 36); g.fillStyle = '#c8a060'; g.fillRect(x - 3, y0 - 46, 3, 36);
        g.fillStyle = '#17130f'; g.beginPath(); g.moveTo(x - 6, y0 - 10); g.lineTo(x + 6, y0 - 10); g.lineTo(x, y0 + 6); g.closePath(); g.fill();
      }
    }

    function drawMonk(x, y) {
      // 회색 장삼 · 붉은 가사 · 민머리, 왼쪽(종)을 본다. 목탁 친 순간 채가 내려온다
      const R = (xx, yy, w, h, c) => { b.fillStyle = c; b.fillRect(x + xx, y + yy, w, h); };
      R(2, 10, 14, 12, C.robeD); R(3, 10, 12, 11, C.robe); R(9, 10, 3, 12, C.red);           // 앉은 몸 · 가사
      R(5, 2, 7, 7, C.skin); R(5, 2, 7, 1, '#e8bf98'); R(6, 5, 1, 1, C.ink); R(8, 7, 2, 1, '#9a6a4a');   // 민머리 · 눈 · 입
      R(0, 16, 6, 4, C.woodL); R(1, 17, 4, 2, C.woodD);                                       // 목탁
      const up = monkK > 0.4 ? 0 : -4;
      R(4, 12 + up, 1, 6, C.woodD); R(3, 11 + up, 3, 2, C.robe);                               // 채 · 손
    }

    function drawScroll() {
      const y0 = SCROLL_Y - 12, y1 = SCROLL_Y + 14;
      b.fillStyle = C.woodD; b.fillRect(SX0 - 16, y0 - 1, 4, y1 - y0 + 2); b.fillRect(SX1 + 10, y0 - 1, 4, y1 - y0 + 2);
      b.fillStyle = C.paper; b.fillRect(SX0 - 12, y0, SX1 - SX0 + 22, y1 - y0);
      b.fillStyle = C.paperD; b.fillRect(SX0 - 12, y0, SX1 - SX0 + 22, 1); b.fillRect(SX0 - 12, y1 - 1, SX1 - SX0 + 22, 1);
      for (let x = SX0 - 10; x < SX1 + 8; x += 6) { b.fillStyle = C.paperD; b.fillRect(x, SCROLL_Y, 3, 1); }
      const y = Y();
      // 동생들 목탁 (회색, 2년 차 따라 칠 때만 보인다)
      if (state === 'follow' && !ctx.intro) for (const bt of y.brother || []) { const x = Math.round(xOf(y, bt)); b.fillStyle = C.grey; b.fillRect(x - 2, SCROLL_Y + 6, 4, 3); }
      for (const m of marks) {
        const x = Math.round(xOf(y, m.t));
        if (m.shown || m.res) {
          if (m.k === 'b') { b.fillStyle = C.inkDot; b.fillRect(x - 3, SCROLL_Y - 2, 7, 5); b.fillRect(x - 2, SCROLL_Y - 3, 5, 7); }
          else { b.fillStyle = C.inkDot; b.fillRect(x - 2, SCROLL_Y - 2, 5, 5); }
        } else if (m.dry) { b.fillStyle = C.paperD; b.fillRect(x - 3, SCROLL_Y - 3, 7, 7); b.fillStyle = C.paper; b.fillRect(x - 2, SCROLL_Y - 2, 5, 5); }
        if (m.res) {
          const col = { perfect: C.gold, ok: '#d7722c', wrong: C.red, miss: C.grey }[m.res];
          b.fillStyle = col; b.fillRect(x - 4, SCROLL_Y - 6, 9, 1); b.fillRect(x - 4, SCROLL_Y + 6, 9, 1); b.fillRect(x - 5, SCROLL_Y - 5, 1, 11); b.fillRect(x + 5, SCROLL_Y - 5, 1, 11);
        }
      }
      // 붓 (지금 박자)
      if (state === 'show' || state === 'follow') {
        const x = Math.round(xOf(y, Math.max(-LEAD, t)));
        b.fillStyle = state === 'follow' ? C.red : C.woodD; b.fillRect(x, y0 - 4, 1, y1 - y0 + 6);
        b.fillStyle = C.woodL; b.fillRect(x - 1, y0 - 8, 3, 5);
      }
    }

    // 처음 하는 사람용 치는 법 카드: 두루마리의 먹점 모양 = 누를 키. 첫 해, 처음 맞게 칠 때까지 화면 가운데 위에 둔다
    function keyGuide() {
      const touch = isTouch(), phone = document.body.classList.contains('phone');
      const w = phone ? 640 : 560, h = 132, x = phone ? 1270 - w : 640 - w / 2, y = phone ? 76 : 92;
      const P = 30;
      g.drawImage(keep('guide' + w, w + P * 2, h + P * 2, q => {
        q.save(); q.shadowColor = 'rgba(0,0,0,.45)'; q.shadowBlur = 12; q.shadowOffsetY = 3; q.fillStyle = '#000'; q.fillRect(P, P, w, h); q.restore();
        paper(q, P, P, w, h, 0.03); q.strokeStyle = '#1d1a16'; q.lineWidth = 3; q.strokeRect(P, P, w, h);
      }), x - P, y - P);
      g.font = font(16); g.textAlign = 'center'; g.fillStyle = '#5a4a3a';
      g.fillText('두루마리의 먹점 모양을 보고 친다', x + w / 2, y + 30);
      g.textAlign = 'left';
      const row = (x0, kind, size, name, key) => {   // [먹점] 이름 [키]
        seal(g, kind, '#1c1a1e', x0 + 22, y + 84, size, 0.92);
        g.fillStyle = '#1c1a1e'; g.font = font(22); g.fillText(name, x0 + 52, y + 92);
        const kx = x0 + 52 + g.measureText(name).width + 16;
        g.font = font(touch ? 17 : 19); const kw = g.measureText(key).width + 24;
        g.fillStyle = '#2a2016'; g.fillRect(kx, y + 64, kw, 40); g.fillStyle = '#f0b358'; g.fillRect(kx, y + 100, kw, 4);
        g.fillText(key, kx + 12, y + 91);
      };
      row(x + 36, 'round', 40, '종', touch ? '‘종’ 단추' : 'Space');
      row(x + w / 2 + 20, 'square', 30, '목탁', touch ? '‘목탁’ 단추' : 'J');
      g.textAlign = 'left';
    }

    // 판 내내 남는 작은 키 안내 (어렵다는 의견: 계속 띄운다). 정보판 바로 아래, 나무 쪽 빈 하늘
    let miniN = 0, miniY = null;
    function keyMini() {
      const touch = isTouch(), phone = document.body.classList.contains('phone');
      if (!(miniN++ % 30)) {   // 정보판 아래 끝을 캔버스 좌표로 (가끔만 잰다)
        const pn = ctx.root.querySelector('.hud-top'), cr = g.canvas.getBoundingClientRect();
        if (pn && cr.height) miniY = Math.round((pn.getBoundingClientRect().bottom - cr.top) * 674 / cr.height) + 10;
      }
      const y = miniY ?? (phone ? 300 : 160);
      const x = 16, h = 50;
      g.font = font(touch ? 16 : 18);
      const items = [['round', 26, '종', touch ? '‘종’ 단추' : 'Space'], ['square', 20, '목탁', touch ? '‘목탁’ 단추' : 'J']];
      let w = 20; for (const it of items) w += 34 + g.measureText(it[2]).width + 10 + g.measureText(it[3]).width + 20 + 18;
      const P = 24;
      g.drawImage(keep('mini' + Math.round(w), Math.ceil(w) + P * 2, h + P * 2, q => {
        q.save(); q.shadowColor = 'rgba(0,0,0,.4)'; q.shadowBlur = 8; q.shadowOffsetY = 2; q.fillStyle = '#000'; q.fillRect(P, P, w, h); q.restore();
        paper(q, P, P, w, h, 0.03); q.strokeStyle = '#1d1a16'; q.lineWidth = 2; q.strokeRect(P, P, w, h);
      }), x - P, y - P);
      let cx = x + 14; g.textAlign = 'left';
      for (const [kind, size, name, key] of items) {
        seal(g, kind, '#1c1a1e', cx + 14, y + h / 2, size, 0.92); cx += 34;
        g.fillStyle = '#1c1a1e'; g.fillText(name, cx, y + 32); cx += g.measureText(name).width + 10;
        const kw = g.measureText(key).width + 20;
        g.fillStyle = '#2a2016'; g.fillRect(cx, y + 9, kw, 32); g.fillStyle = '#f0b358'; g.fillRect(cx, y + 38, kw, 3);
        g.fillText(key, cx + 10, y + 31); cx += kw + 18;
      }
    }

    function hud() {
      const y = Y();
      // 정보판: 몇 해째 · 지금 할 일 · 맞은 박
      board.set({
        status: [`${y.name} 새벽 종 · 삼 년 수행`, state === 'follow' && t >= -LEAD ? 'warn' : ''],
        hint: state === 'show' ? '대사가 친다 — 보고 들어라' : state === 'follow' ? (t < -LEAD ? '셋 · 둘 · 하나… 붓이 먹점에 닿을 때 친다' : '따라 쳐라! 종은 Space · 목탁은 J') : '종은 Space · 목탁은 J',
        bars: { rate: counted ? total / counted : 0 },
        say: sayT > 0 && !ctx.demo ? say : ''
      });
      if (A && !ctx.demo && state !== 'done') {
        if (yi === 0 && !judged.some(v => v !== null)) keyGuide(); else keyMini();   // 첫 박 전엔 크게, 그 뒤로는 늘 작게
      }
      if (!A) {
        g.font = font(13); g.textAlign = 'center';
        for (const m of marks) if (m.shown || m.res) { g.fillStyle = '#4a3a2a'; g.fillText(m.k === 'b' ? '종' : '목', xOf(y, m.t) * S, (SCROLL_Y + 12) * S); }
        g.textAlign = 'left';
      }
      // 하늘 글자 (3년 차)
      if (y.words) {
        // 종각 오른쪽 빈 하늘에 한 줄로
        const n = y.words.length, gap = 64, x0 = 1236 - (n - 1) * gap;
        y.words.forEach((w, i) => {
          const s = sky[i], x = x0 + i * gap, yy = A ? 150 : 214;
          if (s) {
            g.globalAlpha = s.a; g.font = brush(66); g.textAlign = 'center';
            g.fillStyle = 'rgba(7,6,10,.55)'; g.fillText(w, x + 3, yy + 3 + s.rise * 40);
            g.fillStyle = s.clean ? '#fbe7a5' : '#e0b48a'; g.fillText(w, x, yy + s.rise * 40);
            g.globalAlpha = 1;
          } else if (state === 'done' || (state === 'follow' && judged[i] === 0)) {
            g.strokeStyle = 'rgba(236,228,208,.5)'; g.lineWidth = 2; g.strokeRect(x - 24, yy - 50, 48, 56);
          }
        });
        g.textAlign = 'left';
      }
      // 큰 글자 · 알림
      if (bigT > 0 && big) { g.globalAlpha = Math.min(1, bigT * 2); g.font = brush(64); g.textAlign = 'center'; g.fillStyle = 'rgba(7,6,10,.6)'; g.fillText(big, 643, 263); g.fillStyle = C.paper; g.fillText(big, 640, 260); g.textAlign = 'left'; g.globalAlpha = 1; }
    }

    // 프레임마다 그리기 (게임 흐름과 따로)
    let alive = true;
    ctx.loop(dt => { draw(dt); return alive ? undefined : true; });

    return (async () => {
      for (yi = 0; yi < years.length; yi++) {
        if (ctx.dead) return;
        await runYear();
      }
      alive = false;
      const rate = counted ? total / counted : 0;
      return rate >= 0.8 ? 'great' : rate >= 0.5 ? 'good' : 'fail';
    })();
  }
};

// 예시 영상 손놀림: 박자에 맞춰 같은 소리를 친다
async function followAll(api, D) {
  await api.until(() => D.state === 'follow' && D.t > -0.7, 6);
  const beats = D.beats;
  for (let i = 0; i < beats.length; i++) {
    const [bt, k] = beats[i];
    await api.until(() => D.t >= bt - 0.02, 6);
    const key = k === 'b' ? 'space' : 'j';
    api.hold(key); await api.wait(0.12); api.release(key);
  }
  await api.until(() => D.state !== 'follow', 3);
}
