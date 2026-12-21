// ⑧ 행차 매복 (도트 · 옆모습 · 밤 · 포트리스식): 고갯마루에서 오랏줄을 던져 염라의 가마를 묶는다
// 가마꾼이 교대하는 동안 가마가 길에 내려앉아 있다. 그 사이에 각도(↑↓)와 힘(Space 를 눌렀다 뗀다)으로 던진다.
// 판마다 가마 자리 · 바람 · 장애물(소나무 · 깃발 · 바위 · 늘어진 가지 · 창끝)이 달라진다. 오랏줄은 세 번.
// 빗나간 줄의 길은 점선으로 남는다. 그걸 보고 고쳐 던진다.
import { makeCanvas, isTouch } from '../minigame.js';
import { paletteLUT, lightPass, art, artReady, cell, shadePass } from './pixel.js';
import { frames } from './market.js';
import { makeHud } from './hud.js';
import { paper, stroke } from './ink.js';

// 그림 판: 고갯마루 · 길 배경(낮 그림에 밤을 씌운다) · 검은 옷 사령(귀졸 · 가마꾼) · 강림
const ARTS = ['bg_ambush', 'cast', 'gangrim_side'];
ARTS.forEach(n => art(n));

const BW = 320, BH = 168, S = 4;
const ROAD = 132, HAND = [30, 66];
const G = 60, VMAX = 128, WIND_A = 16;
const C = {
  sky: '#1c1a28', skyR: '#6b1f24', hill: '#100f19', hillL: '#2a2838', road: '#625352', roadD: '#3f3d52', ridge: '#1e151b',
  reed: '#4a3a22', reedL: '#824b33', ink: '#07060a', red: '#b23a26', redD: '#6b1f24', gold: '#f0b358', paper: '#c8c1c4',
  wood: '#5c3533', woodL: '#824b33', pine: '#2f3a5c', pineL: '#4f5f8a', rock: '#625352', rockL: '#7f6f68', flame: '#fcd47c', flameW: '#fbe7a5'
};
const groundY = x => x < 52 ? 70 : x < 124 ? 70 + (x - 52) / 72 * (ROAD - 70) : ROAD;   // 고갯마루 → 비탈 → 길
const rnd = (a, b) => a + Math.random() * (b - a);

export const ambush = {
  info: () => ({
    title: '행차 매복',
    goal: '각도와 힘을 맞춰, 교대가 끝나기 전에 오랏줄로 가마를 묶어라.',
    desc: '고갯마루 갈대숲. 가마꾼이 교대하는 동안, 염라의 가마가 길에 내려앉았다.',
    how: [
      isTouch() ? '▲ ▼ 로 던질 각도를 정하고, ‘던지기’를 누르고 있다가 떼면 그 힘으로 오랏줄을 던진다.' : '↑ ↓ 로 던질 각도를 정하고, Space 를 누르고 있다가 떼면 그 힘으로 오랏줄을 던진다.',
      '바람(오른쪽 위 화살표)이 줄을 민다. 소나무 · 깃발 · 바위 · 늘어진 가지에 걸리면 빗나간다.',
      '오랏줄은 세 번. 빗나간 줄의 길은 점선으로 남는다. 보고 고쳐 던져라. 교대가 끝나기 전에 가마를 묶어야 한다.'
    ],
    keys: isTouch() ? [['▲ ▼', '각도'], ['‘던지기’ (누르고 있다가 떼기)', '힘 · 던지기']] : [['↑ ↓', '각도'], ['Space (누르고 있다가 떼기)', '힘 · 던지기']],
    grade: '첫 줄에 묶으면 대성공 · 세 줄 안에 묶으면 성공'
  }),

  // 예시 영상: 각도를 맞추고 힘을 모아 던진다 → 한 번 빗나가고(점선) → 고쳐 던져 묶는다
  demo: {
    flags: [],
    max: 28,
    async script(api) {
      const D = api.D;
      // 한 각도에서 맞는 힘의 구간들 [시작, 끝]
      // 12-21 프레임 드랍: 각도 고르기가 한 번에 궤적 5천여 번을 계산해 느린 기기에서 화면이 1초 넘게 멈췄다 → 간격 0.01 · 각도마다 저장
      const RUNS = new Map();
      const runsAt = a => {
        const key = a + '|' + D.wind;
        if (RUNS.has(key)) return RUNS.get(key);
        const runs = []; let st = null;
        for (let p = 0.2; p <= 1.0001; p += 0.01) {
          const h = D.simulate(a, p, D.wind).hit;
          if (h && st == null) st = p;
          if (!h && st != null) { runs.push([st, p - 0.01]); st = null; }
        }
        if (st != null) runs.push([st, 1]);
        RUNS.set(key, runs);
        return runs;
      };
      const widest = a => runsAt(a).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0] || null;
      // 지금 각도에서 가깝고, 힘 구간이 넉넉한 각도
      const pickAngle = from => {
        let best = null;
        for (let a = 14; a <= 76; a += 2) {
          const r = widest(a); if (!r) continue;
          const score = (r[1] - r[0]) * 100 - Math.abs(a - from) * 0.4;
          if (!best || score > best.score) best = { a, score };
        }
        return best ? best.a : from;
      };
      const aimTo = async target => {
        const k = target > D.ang ? 'up' : 'down';
        if (Math.abs(target - D.ang) < 0.6) return;
        api.hold(k);
        await api.until(() => k === 'up' ? D.ang >= target : D.ang <= target, 4);
        api.release(k);
      };
      const chargeTo = async target => {
        api.hold('space');
        await api.until(() => D.pow >= target, 3);
        api.release('space');   // keyup → 던진다
        api.wide();             // 줄이 날아가는 길을 다 보여 준다
      };

      api.say('가마꾼이 교대하는 틈에 오랏줄을 던진다');
      await api.wait(1.6);

      // 첫 줄: 각도는 맞지만 힘이 모자라 빗나간다
      const a1 = pickAngle(D.ang);
      api.say('↑ ↓ 를 누르고 있으면 던질 각도가 바뀐다');
      api.focus([300, 360], 1.7);
      await aimTo(a1);
      await api.wait(0.6);
      const r1 = widest(D.ang);
      let p1 = r1 ? r1[0] - 0.12 : 0.45;
      for (let i = 0; i < 20 && (D.simulate(D.ang, p1, D.wind).hit || D.simulate(D.ang, p1 + 0.012, D.wind).hit); i++) p1 -= 0.03;
      p1 = Math.max(0.2, p1);
      api.say('Space 를 누르고 있으면 힘이 차오르고, 떼면 던진다');
      api.focus([360, 480], 1.5);
      await chargeTo(p1);
      const s1 = D.shot;
      await api.until(() => D.shot !== s1, 5);
      api.wide();
      api.say(`${s1?.res?.what || '길바닥'}에 걸렸다. 지난 길은 점선으로 남는다`);
      await api.wait(1.4);
      api.say(D.wind ? '위쪽 화살표는 바람. 바람이 줄을 민다' : '위쪽은 바람. 지금은 잔잔하다');
      await api.until(() => !D.shot, 3);
      await api.wait(1.0);

      // 둘째 줄: 바뀐 바람에 맞춰 고쳐 던진다
      const a2 = pickAngle(D.ang);
      api.say('점선과 바람을 보고 각도 · 힘을 고친다');
      await aimTo(a2);
      await api.wait(0.4);
      let r2 = widest(D.ang);
      for (let i = 0; i < 6 && !r2; i++) { await api.tap(i % 2 ? 'up' : 'down', 0.05 * (i + 1)); r2 = widest(D.ang); }
      const p2 = r2 ? r2[0] + Math.min(0.03, (r2[1] - r2[0]) / 2) : 0.6;
      api.say('힘을 알맞게 모았다가 떼라');
      await chargeTo(p2);
      const s2 = D.shot;
      await api.until(() => !s2?.res || s2.t >= s2.res.path.length, 5);
      api.say(s2?.res?.hit ? '묶었다! 교대가 끝나기 전에 가마를 묶어라' : '빗나가도 줄은 세 번. 점선을 보고 고쳐라');
      await api.wait(1.8);
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d', { willReadFrequently: true }); b.imageSmoothingEnabled = false;
    const lut = paletteLUT();
    const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
    const hint = ctx.has(ctx.p.hintIf || { flag: 'iwon_ally' });
    const windK = 1 - Math.min(0.3, ctx.stat('str') * 0.03);        // 힘이 셀수록 바람을 덜 탄다
    const WINDOW = (hint ? 70 : 55) * (ctx.easy ? 1.3 : 1);          // 교대가 끝날 때까지
    const guideLen = ctx.easy ? 46 : 26;
    const A = artReady(...ARTS);
    const board = A ? makeHud(ctx.root, { right: true, hint: '', bars: [{ id: 'time', label: '교대', low: true }] }) : null;
    if (board) ctx.cleanups.push(() => board.remove());

    const guardFr = frames({ robe: 'guard', head: 'gat', ribbon: 'none', carry: 'none' });
    const bearerFr = frames({ robe: 'stone', head: 'towel', ribbon: 'none', carry: 'none' });
    const meFr = frames({ robe: 'ink', head: 'gat', ribbon: 'none', carry: 'none' });

    // ---- 판 만들기: 가마 자리 · 바람 · 장애물. 풀 수 있는 판만 쓴다 ----
    let kx, wind, obs;
    const kagoBox = () => [kx - 15, ROAD - 26, kx + 15, ROAD];
    function hitObs(x, y) { for (const o of obs) for (const [a, c, z, d] of o.boxes) if (x > a && x < z && y > c && y < d) return o; return null; }
    function simulate(ang, pow, w, keep) {
      const r = ang * Math.PI / 180, v = VMAX * pow;
      let x = HAND[0], y = HAND[1], vx = Math.cos(r) * v, vy = -Math.sin(r) * v;
      const path = [];
      for (let i = 0; i < 1200; i++) {
        const dt = 1 / 120;
        vx += w * WIND_A * windK * dt; vy += G * dt; x += vx * dt; y += vy * dt;
        if (keep && i % 3 === 0) path.push([x, y]);
        const [a, c, z, d] = kagoBox();
        if (x > a && x < z && y > c && y < d) return { hit: true, path, x, y };
        const o = hitObs(x, y); if (o) return { hit: false, what: o.name, path, x, y };
        if (y >= groundY(x)) return { hit: false, what: x < 124 ? '비탈' : '길바닥', path, x, y };
        if (x > BW + 6 || x < -6 || y > BH + 4) return { hit: false, what: '허공', path, x, y };
      }
      return { hit: false, what: '허공', path, x, y };
    }
    function solvable() { let n = 0; for (let a = 12; a <= 78; a += 4) for (let p = 0.3; p <= 1; p += 0.04) if (simulate(a, p, wind).hit && ++n > 40) return n; return n; }   // 맞는 (각도, 힘) 조합 수 (40을 넘으면 더 셀 필요 없다)
    function makeRound() {
      for (let tries = 0; tries < 60; tries++) {
        kx = Math.round(rnd(196, 292));
        wind = Math.round(rnd(-1, 1) * 10) / 10;
        obs = [];
        const pool = ['pine', 'banner', 'rock', 'branch', 'spears'].sort(() => Math.random() - 0.5).slice(0, 2 + (Math.random() < 0.5 ? 1 : 0));
        for (const type of pool) {
          if (type === 'pine') { const x = Math.round(rnd(110, kx - 40)), gy = groundY(x), top = gy - rnd(44, 62); obs.push({ type, name: '소나무', x, gy, top, boxes: [[x - 2, top + 10, x + 2, gy], [x - 13, top, x + 13, top + 14]] }); }
          if (type === 'banner') { const x = Math.round(rnd(130, kx - 24)), top = ROAD - rnd(60, 82); obs.push({ type, name: '깃발', x, top, boxes: [[x - 1, top, x + 1, ROAD], [x + 1, top, x + 12, top + 15]] }); }
          if (type === 'rock') { const x = Math.round(rnd(66, 112)), gy = groundY(x), h = rnd(14, 24); obs.push({ type, name: '바위', x, gy, h, boxes: [[x - 10, gy - h, x + 10, gy + 2]] }); }
          if (type === 'branch') { const x = Math.round(rnd(120, kx - 10)), low = rnd(26, 44); obs.push({ type, name: '늘어진 가지', x, low, boxes: [[x - 22, 0, x + 22, low]] }); }
          if (type === 'spears') { const x = kx - 24; obs.push({ type, name: '귀졸의 창끝', x, boxes: [[x - 2, ROAD - 44, x + 2, ROAD], [x + 46, ROAD - 44, x + 50, ROAD]] }); }
        }
        const n = solvable();
        if (n >= (ctx.easy ? 5 : 3) && n <= 40) return;   // 너무 쉬운 판 · 못 푸는 판은 버린다
      }
      obs = obs.filter(o => o.type !== 'branch');   // 그래도 안 되면 가지를 치운다
    }
    makeRound();

    let lastPow = null, ang = 45, pow = 0, charging = false, shots = ctx.intro ? 4 : 3, shot = null, ghosts = [], t = 0, timeLeft = WINDOW, msg = '', msgT = 0, ending = null, first = true;
    const say = (s, d = 2.2) => { msg = s; msgT = d; };
    say(hint ? '이원사자 말대로다. 가마꾼이 바뀌는 동안 가마가 내려앉았다!' : '가마가 길에 내려앉았다. 가마꾼이 바뀌는 지금이 틈이다!', 3);

    ctx.onKey(k => {
      if (ending || shot) return;
      if (k === 'space') { charging = true; pow = 0; }
    });
    const keyUp = e => { if (e.code === 'Space' && charging && !shot && !ending) throwRope(); };
    ctx.listen(window, 'keyup', keyUp);
    function throwRope() {
      charging = false;
      const p = Math.max(0.15, pow);
      shot = { res: simulate(ang, p, wind, true), t: 0, p }; lastPow = p;
      shots--; ctx.sfx('rope');
    }
    function land() {
      const { res } = shot;
      if (res.hit) {
        ctx.sfx('success');
        ending = { t: 2.4, res: first ? 'great' : 'good' };
        say(first ? '단번에! 오랏줄이 가마 기둥을 휘감았다!' : '오랏줄이 가마 기둥을 휘감았다!', 2.6);
        return;
      }
      first = false; ctx.sfx('bad');
      ghosts.push(res.path);
      if (shots <= 0) { ending = { t: 2.4, res: 'fail' }; ctx.sfx('alert'); say(`줄이 ${res.what}에 걸렸다. 귀졸들이 고갯마루를 올려다본다!`, 2.6); return; }
      wind = Math.max(-1, Math.min(1, Math.round((wind + rnd(-0.3, 0.3)) * 10) / 10));
      say(`${res.what}에 걸렸다! 줄을 거둬들인다. (남은 줄 ${shots}) · 바람이 바뀌었다`, 2.4);
      shot = { back: 0.9 };
    }

    ctx.expose({
      get ang() { return ang; }, get pow() { return pow; }, get shots() { return shots; }, get kx() { return kx; }, get wind() { return wind; }, get obs() { return obs; },
      get shot() { return shot; }, simulate, fire(a, p) { ang = a; pow = p; throwRope(); }, solvable, remake() { makeRound(); }
    });

    // 처음 따라 하기
    ctx.tip({ pc: '↑ ↓ 로 던질 각도를 정하라', m: '▲ ▼ 로 던질 각도를 정하라' }, { at: () => A ? [340, 250] : [HAND[0] * S + 40, HAND[1] * S - 30], until: () => ang !== 45 || shots < 3 });
    ctx.tip({ pc: 'Space 를 누르고 있다가 떼라', m: '‘던지기’를 누르고 있다가 떼라' }, { at: A ? [340, 250] : [250, 618], until: () => shots < 3 || !!ending });
    ctx.tip('바람을 보라. 줄이 옆으로 밀린다', { at: A ? [590, 84] : [660, 52], until: () => ghosts.length > 0 || !!ending, min: 1.5 });
    ctx.tip('점선을 보고 고쳐 던져라', { at: null, until: () => shots < 2 || !!ending });

    return ctx.loop(dt => {
      t += dt; msgT -= dt;
      if (ending) { ending.t -= dt; draw(); if (ending.t <= 0) return ending.res; return; }
      timeLeft -= dt;
      if (timeLeft <= 0) { ending = { t: 2.4, res: 'fail' }; ctx.sfx('alert'); say('가마꾼 교대가 끝났다. 행렬이 다시 움직인다…', 2.6); draw(); return; }
      if (!shot) {
        const k = ctx.keys;
        if (k.has('up')) ang = Math.min(80, ang + 30 * dt);
        if (k.has('down')) ang = Math.max(10, ang - 30 * dt);
        if (charging) pow = Math.min(1, pow + dt * 0.55);
      } else if (shot.back != null) {
        shot.back -= dt; if (shot.back <= 0) shot = null;
      } else {
        shot.t += dt * 120 / 3;   // 경로 점(3틱마다 하나)을 실제 속도로 따라간다
        if (shot.t >= shot.res.path.length) land();
      }
      draw();
    });

    // ================= 그림 판 =================
    // 낮 그림(고갯마루 · 길)에 밤을 씌우고 횃불만 밝힌다. 장애물 · 가마는 그림 점으로 윤곽 · 빛 · 그늘을 넣어 만든다
    var hb, h, OBS_SPR, KAGO;
    function nz(x, y) { return (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100 / 100; }
    function pixCanvas(w, hh, fn) {
      const c = document.createElement('canvas'); c.width = w; c.height = hh;
      const q = c.getContext('2d'), im = q.createImageData(w, hh), d = im.data;
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const col = fn(x, y); if (!col) continue; const i = (y * w + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; }
      q.putImageData(im, 0, 0); return c;
    }
    function hex(s) { return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); }
    // 잎 뭉치 (타원, 가장자리가 들쭉날쭉): 위는 밝고 아래는 어둡다. 테두리 한 점은 짙게
    function padsFn(pads, pal) {
      const inside = (x, y) => pads.some(([cx, cy, rx, ry]) => { const a = Math.atan2(y - cy, x - cx), k = 1 + (nz(Math.round(a * 6), cx) - 0.5) * 0.35; return ((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 <= 1; });
      return (x, y) => {
        if (!inside(x, y)) return null;
        if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) return pal[0];
        const up = !inside(x, y - 2), dn = !inside(x, y + 2), r = nz(x, y);
        return up ? pal[r < 0.5 ? 4 : 3] : dn ? pal[1] : pal[r < 0.18 ? 3 : r < 0.6 ? 2 : r < 0.85 ? 1 : 3];
      };
    }
    var PINE, BARK, ROCK, flagK = 0;
    function initArt() { PINE = ['#101a10', '#1e3020', '#2e4a2c', '#4a6a3a', '#6a8a4a'].map(hex), BARK = ['#24160e', '#3a2418', '#5a3a24', '#7a5234'].map(hex);
      ROCK = ['#1e201a', '#3a3e36', '#565a4e', '#72766a', '#8e927e'].map(hex); }
    function pineSpr(hh) {   // 소나무: 휜 줄기 + 층층이 납작한 잎 뭉치(아래로 갈수록 넓다)
      const w = 64, n = Math.max(2, Math.round(hh / 34)), pads = [], tx = y => 32 + Math.round(Math.sin(y / hh * 3.2) * 5);
      for (let i = 0; i < n; i++) { const y = 8 + i * (hh * 0.5 / n), side = i % 2 ? 1 : -1, rw = 12 + i * 5; pads.push([tx(y) + side * (i ? 7 : 0), y, rw, 6 + i]); }
      const fol = padsFn(pads, PINE), fy = 8 + hh * 0.5 + 8;
      return pixCanvas(w, hh, (x, y) => {
        const f = y < fy ? fol(x, y) : null; if (f) return f;
        const cx = tx(y), half = y > hh - 6 ? 3 : 2;
        if (y > 6 && Math.abs(x - cx) <= half) return Math.abs(x - cx) === half ? BARK[0] : x < cx ? BARK[3] : nz(x, y >> 1) < 0.3 ? BARK[1] : BARK[2];
        return null;
      });
    }
    function bannerSpr(hh, k) {   // 깃발: 나무 장대 + 붉은 천(물결) + 금빛 둥근 표
      const RED = ['#3a0c08', '#6b1f24', '#9a2a1e', '#c0402c'].map(hex), POLE = ['#24160e', '#5a3a24', '#8a6040'].map(hex), GOLD = hex('#e0b050');
      return pixCanvas(28, hh, (x, y) => {
        if (x <= 2) return x === 0 ? POLE[0] : x === 1 ? POLE[2] : POLE[1];
        const wy = Math.round(Math.sin((x + k) * 0.5) * 1.5), fy = y - 2 - wy;
        if (x < 26 && fy >= 0 && fy < 30) {
          if (fy === 0 || fy === 29 || x === 25) return RED[0];
          if (Math.hypot(x - 13, fy - 14) < 5) return Math.hypot(x - 13, fy - 14) > 3.6 ? RED[0] : GOLD;
          const fold = Math.sin((x + k) * 0.5); return fold > 0.4 ? RED[3] : fold < -0.4 ? RED[1] : RED[2];
        }
        return null;
      });
    }
    function rockSpr(hh) {
      const pads = [[22, hh * 0.58, 21, hh * 0.44], [16, hh * 0.42, 13, hh * 0.38]];
      const ins = (x, y) => pads.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
      return pixCanvas(44, hh, (x, y) => {
        if (!ins(x, y)) return null;
        if (!ins(x - 1, y) || !ins(x + 1, y) || !ins(x, y - 1) || !ins(x, y + 1)) return ROCK[0];
        const lit = (22 - x) * 0.6 + (hh * 0.5 - y), crack = (x * 3 + y * 5) % 23 === 0;
        return crack ? ROCK[1] : lit > 14 ? ROCK[4] : lit > 4 ? ROCK[3] : lit > -8 ? ROCK[2] : ROCK[1];
      });
    }
    function branchSpr(low) {   // 늘어진 소나무 가지: 위에서 비스듬히 내려온 가지 끝에 납작한 솔잎 뭉치
      const hh = low * 2, by = hh - 9, pads = [[30, by - 18, 22, 6], [60, by - 8, 26, 7], [40, by, 24, 7]], fol = padsFn(pads, PINE);
      return pixCanvas(96, hh, (x, y) => {
        const f = fol(x, y); if (f) return f;
        const cx = 70 - y * (24 / hh);   // 가지 (위 → 아래로 비스듬히)
        if (Math.abs(x - cx) <= 2 && y < by) return Math.abs(x - cx) === 2 ? BARK[0] : x < cx ? BARK[3] : BARK[2];
        return null;
      });
    }
    function kagoSpr() {   // 가마: 지붕(금 테) · 붉은 옻칠 몸 · 창살 창 · 메는 채
      const RED = ['#2a0a08', '#5a1a14', '#8a2a1e', '#b23a26'].map(hex), ROOF = ['#140a08', '#3a1a14', '#5a2a1e'].map(hex), GOLD = ['#8a5a20', '#e0b050'].map(hex), PAPER = ['#a89878', '#d8ccb0'].map(hex), WOOD = ['#24160e', '#5a3a24', '#8a6040'].map(hex);
      return pixCanvas(64, 56, (x, y) => {
        if (y >= 44 && y <= 47) return y === 44 ? WOOD[2] : y === 47 ? WOOD[0] : WOOD[1];   // 채
        if (y < 2) return x >= 30 && x <= 33 ? GOLD[1] : null;
        if (y < 12) { const ins = 6 - Math.floor((y - 2) * 0.6); if (x < ins || x > 63 - ins) return null; if (y === 11) return GOLD[1]; return x === ins || x === 63 - ins || y === 2 ? ROOF[0] : y < 5 ? ROOF[2] : ROOF[1]; }
        if (y < 52 && x >= 8 && x <= 55) {
          if (x === 8 || x === 55 || y === 51) return RED[0];
          if (x >= 20 && x <= 43 && y >= 17 && y <= 38) { if (x === 20 || x === 43 || y === 17 || y === 38) return WOOD[0]; return (x - 20) % 6 === 0 || (y - 17) % 6 === 0 ? WOOD[1] : PAPER[y < 22 ? 0 : 1]; }
          if ((x === 10 || x === 53) && (y === 14 || y === 48)) return GOLD[1];
          return x < 12 ? RED[3] : x > 50 ? RED[1] : nz(x >> 1, y >> 2) < 0.15 ? RED[3] : RED[2];
        }
        return null;
      });
    }
    function obsSpr(o) {
      const key = o.type + (o.top ?? '') + (o.low ?? '') + (o.h ?? '');
      if (!OBS_SPR.has(key)) OBS_SPR.set(key, o.type === 'pine' ? pineSpr(Math.round((o.gy - o.top) * 2) + 2) : o.type === 'rock' ? rockSpr(Math.round(o.h * 2) + 4) : o.type === 'branch' ? branchSpr(o.low) : null);
      return OBS_SPR.get(key);
    }
    function drawArt() {
      if (!hb) { hb = document.createElement('canvas'); hb.width = 640; hb.height = 336; h = hb.getContext('2d'); h.imageSmoothingEnabled = false; initArt(); OBS_SPR = new Map(); KAGO = kagoSpr(); }
      h.drawImage(art('bg_ambush'), 0, 12, 640, 336, 0, 0, 640, 336);
      h.fillStyle = 'rgba(20,24,60,.35)'; h.fillRect(0, 0, 640, 336);   // 밤빛
      const lights = [{ x: 600, y: 10, r: 260, i: 0.22, warm: 0 }];
      for (const o of obs) {
        if (o.type === 'pine') h.drawImage(obsSpr(o), o.x * 2 - 32, Math.round(o.top * 2) - 2);
        if (o.type === 'rock') h.drawImage(obsSpr(o), o.x * 2 - 22, Math.round((o.gy - o.h) * 2) - 2);
        if (o.type === 'branch') h.drawImage(obsSpr(o), o.x * 2 - 48, 0);
        if (o.type === 'banner') { flagK = Math.floor(t * 6); const bh = Math.round((ROAD - o.top) * 2), bk = bh + '|' + (flagK % 12); if (!OBS_SPR.has(bk)) OBS_SPR.set(bk, bannerSpr(bh, (flagK % 12) * 4 * Math.PI / 12)); h.drawImage(OBS_SPR.get(bk), o.x * 2 - 1, Math.round(o.top * 2)); }
        if (o.type === 'spears') for (const sx of [o.x, o.x + 48]) cell(h, 'cast', 8, 7, sx * 2 - 16, ROAD * 2 + 2, sx > kx);
      }
      // 가마 · 쉬는 가마꾼 · 횃불
      const x = kx - 20;
      h.fillStyle = 'rgba(10,8,12,.45)'; h.fillRect(kx * 2 - 34, ROAD * 2 - 2, 68, 4);
      h.drawImage(KAGO, kx * 2 - 32, ROAD * 2 - 54);
      cell(h, 'cast', 8, 6, (x - 22) * 2 - 4, ROAD * 2 + 2, false);
      cell(h, 'cast', 8, 6, (x + 48) * 2 + Math.round(Math.sin(t) * 6), ROAD * 2 + 2, true);
      const torches = [x - 30, x + 64].filter(tx => tx >= 124 && tx < BW);
      for (const tx of torches) { h.fillStyle = '#3a2418'; h.fillRect(tx * 2, ROAD * 2 - 52, 2, 52); h.fillStyle = '#5a3a24'; h.fillRect(tx * 2 - 2, ROAD * 2 - 54, 6, 3); lights.push({ x: tx * 2, y: ROAD * 2 - 58, r: 96, i: 1.1, warm: 1 }); }
      lights.push({ x: kx * 2, y: ROAD * 2 - 28, r: 56, i: 0.5, warm: 1 });
      // 강림 (고갯마루 갈대숲에 몸을 낮췄다)
      lights.push({ x: HAND[0] * 2, y: HAND[1] * 2, r: 60, i: 0.35, warm: 0 });
      cell(h, 'gangrim_side', 6, charging || shot ? 0 : 5, HAND[0] * 2 - 30, 142, false);   // 그림 낱장은 뒤집지 않으면 오른쪽(가마 쪽)을 본다
      for (let rx = 0; rx < 112; rx += 2) { const hh = 14 + ((rx * 37) % 11), sw = Math.round(Math.sin(t * 2 + rx * 0.2) * 2); h.fillStyle = rx % 6 ? '#5a4a2a' : '#8a7040'; h.fillRect(rx + sw, 142 - hh, 1, hh); h.fillStyle = '#c0a060'; h.fillRect(rx + sw + (sw > 0 ? 1 : -1), 142 - hh, 1, 3); }
      shadePass(h, 640, 336, lights, 0.42);
      // 빛 위에: 불꽃 · 지난 줄 · 날아가는 줄 · 조준
      for (const tx of torches) { const f = Math.floor(t * 10) % 3; h.fillStyle = '#f08030'; h.fillRect(tx * 2 - 3, ROAD * 2 - 62 - f, 8, 8 + f); h.fillStyle = '#fcd47c'; h.fillRect(tx * 2 - 1, ROAD * 2 - 60 - f, 4, 6); h.fillStyle = '#fff4c8'; h.fillRect(tx * 2, ROAD * 2 - 58, 2, 3); }
      for (const gp of ghosts) { h.fillStyle = 'rgba(200,193,196,.75)'; gp.forEach(([px, py], i) => { if (i % 3 === 0) h.fillRect(Math.round(px * 2), Math.round(py * 2), 2, 2); }); }
      if (shot && shot.res) {
        const n = Math.min(shot.res.path.length, Math.floor(shot.t));
        h.fillStyle = '#c8a060'; for (let i = 1; i < n; i++) { const [px, py] = shot.res.path[i]; h.fillRect(Math.round(px * 2), Math.round(py * 2), 2, 2); }
        if (n > 0) { const [px, py] = shot.res.path[n - 1]; h.fillStyle = '#f0b358'; h.fillRect(Math.round(px * 2) - 3, Math.round(py * 2) - 3, 6, 6); h.fillStyle = '#5a3a24'; h.fillRect(Math.round(px * 2) - 1, Math.round(py * 2) - 1, 2, 2); }
      }
      if (!shot && !ending) {
        const r = ang * Math.PI / 180;
        h.fillStyle = '#f0b358';
        for (let d = 6; d < guideLen; d += 2) h.fillRect(Math.round((HAND[0] + Math.cos(r) * d) * 2), Math.round((HAND[1] - Math.sin(r) * d) * 2), 2, 2);
      }
      g.drawImage(hb, 0, 0, BW * S, BH * S);
      hudArt();
    }
    function hudArt() {
      board.set({
        status: [`오랏줄 ${shots} / ${ctx.intro ? 4 : 3}  ·  각도 ${Math.round(ang)}°`, shots <= 1 ? 'warn' : ''],
        bars: { time: Math.max(0, timeLeft) / WINDOW },
        hint: (charging ? '떼면 던진다' : { pc: '↑ ↓ 로 각도 · Space 를 누르고 있다가 떼면 던진다', m: '▲ ▼ 로 각도 · ‘던지기’를 누르고 있다가 떼면 던진다' }),
        say: msgT > 0 && msg && !ctx.demo ? msg : ''
      });
      // 바람: 한지 띠 위에 붓 화살표
      const bx = 470, by = 14;
      paper(g, bx, by, 240, 54, 0.04); g.strokeStyle = '#1d1a16'; g.lineWidth = 3; g.strokeRect(bx, by, 240, 54);
      g.fillStyle = '#1c1a1e'; g.font = font(17); g.fillText('바람', bx + 14, by + 34);
      if (wind) {
        const dir = Math.sign(wind), len = 20 + Math.abs(wind) * 110, cx = bx + 140;
        g.save(); g.translate(cx, by + 27); g.scale(dir, 1);
        stroke(g, -len / 2, -9, len, 18, 0.95, true);
        g.fillStyle = '#17130f'; g.beginPath(); g.moveTo(len / 2 + 14, 0); g.lineTo(len / 2 - 4, -13); g.lineTo(len / 2 - 4, 13); g.fill();
        g.restore();
      } else { g.fillStyle = '#5a5048'; g.fillText('잔잔함', bx + 112, by + 34); }
      // 힘 눈금: 강림 바로 아래 한지 띠. 누르고 있는 동안 고르게 차고, 지난번 던진 힘은 붉은 금으로 남는다
      const mx = 24, my = 296, mw = 300, mh = 58, bx0 = mx + 56, bw0 = mw - 76;
      paper(g, mx, my, mw, mh, 0.04); g.strokeStyle = '#1d1a16'; g.lineWidth = 3; g.strokeRect(mx, my, mw, mh);
      g.fillStyle = '#1c1a1e'; g.font = font(18); g.fillText('힘', mx + 16, my + 37);
      g.fillStyle = '#d9cdb2'; g.fillRect(bx0, my + 20, bw0, 20);
      g.fillStyle = '#c46a24'; g.fillRect(bx0, my + 20, Math.round(bw0 * (charging ? pow : shot ? shot.p : 0)), 20);
      g.fillStyle = 'rgba(29,26,22,.35)'; for (let i = 1; i < 4; i++) g.fillRect(bx0 + Math.round(bw0 * i / 4) - 1, my + 20, 2, 20);   // 4칸 눈금
      g.strokeStyle = '#1d1a16'; g.lineWidth = 2; g.strokeRect(bx0, my + 20, bw0, 20);
      if (lastPow != null) { const lx = bx0 + Math.round(bw0 * lastPow); g.fillStyle = '#a3291b'; g.fillRect(lx - 2, my + 12, 4, 36); g.font = font(12); g.textAlign = 'center'; g.fillText('지난 힘', lx, my + 11); g.textAlign = 'left'; }
      if (ghosts.length) board.tag('legend', { x: 900, y: 40, text: '점선 = 지난 줄', cls: 'dim' });
    }
    // ---------- 그리기 ----------
    function draw() {
      if (A) return drawArt();
      for (let y = 0; y < 70; y++) { b.fillStyle = y < 16 ? C.skyR : C.sky; b.fillRect(0, y, BW, 1); }
      b.fillStyle = C.hillL; for (let x = 0; x < BW; x++) b.fillRect(x, 44 + Math.sin(x * 0.03) * 8 + Math.sin(x * 0.11) * 3, 1, 90);
      b.fillStyle = C.hill; for (let x = 0; x < BW; x++) b.fillRect(x, 74 + Math.sin(x * 0.05 + 2) * 6, 1, 90);
      for (let x = 0; x < BW; x++) { const gy = Math.round(groundY(x)); b.fillStyle = x < 124 ? C.ridge : C.road; b.fillRect(x, gy, 1, BH - gy); if (x >= 124) { b.fillStyle = C.roadD; b.fillRect(x, gy + 6, 1, 2); } }
      const lights = [{ x: 300, y: 8, r: 150, i: 0.14, warm: 0 }];
      for (const o of obs) {
        if (o.type === 'pine') { b.fillStyle = C.wood; b.fillRect(o.x - 2, o.top + 10, 4, o.gy - o.top - 10); b.fillStyle = C.pine; b.fillRect(o.x - 13, o.top + 3, 26, 9); b.fillRect(o.x - 9, o.top, 18, 14); b.fillStyle = C.pineL; b.fillRect(o.x - 7, o.top + 1, 6, 2); b.fillRect(o.x + 3, o.top + 4, 7, 2); }
        if (o.type === 'banner') { b.fillStyle = C.wood; b.fillRect(o.x - 1, o.top, 2, ROAD - o.top); b.fillStyle = C.red; b.fillRect(o.x + 1, o.top + Math.round(Math.sin(t * 3)), 11, 15); b.fillStyle = C.gold; b.fillRect(o.x + 5, o.top + 5, 3, 3); }
        if (o.type === 'rock') { b.fillStyle = C.rock; b.fillRect(o.x - 10, o.gy - o.h, 20, o.h + 2); b.fillStyle = C.rockL; b.fillRect(o.x - 8, o.gy - o.h, 9, 2); }
        if (o.type === 'branch') { b.fillStyle = C.wood; b.fillRect(o.x - 24, 0, 48, 3); for (let i = -20; i <= 20; i += 5) { b.fillStyle = C.pine; b.fillRect(o.x + i, 3, 4, o.low - 3 - Math.abs(i) * 0.4); } }
        if (o.type === 'spears') for (const sx of [o.x, o.x + 48]) { b.drawImage(guardFr.l[0], sx - 6, ROAD - 19); b.fillStyle = C.wood; b.fillRect(sx, ROAD - 44, 1, 30); b.fillStyle = C.paper; b.fillRect(sx - 1, ROAD - 46, 3, 3); }
      }
      // 가마 (내려앉음) + 쉬는 가마꾼 + 횃불
      const x = kx - 20, y0 = ROAD - 26;
      b.fillStyle = C.wood; b.fillRect(x - 10, ROAD - 3, 60, 1);
      b.fillStyle = C.redD; b.fillRect(x + 6, y0 + 6, 28, 20);
      b.fillStyle = C.red; b.fillRect(x + 4, y0 + 2, 32, 4); b.fillRect(x + 2, y0 + 4, 36, 2);
      b.fillStyle = C.gold; b.fillRect(x + 18, y0, 4, 2);
      b.fillStyle = C.paper; b.fillRect(x + 12, y0 + 8, 16, 14); b.fillStyle = C.rockL; for (let i = 0; i < 16; i += 3) b.fillRect(x + 12 + i, y0 + 8, 1, 14);
      b.drawImage(bearerFr.r[0], x - 22, ROAD - 19); b.drawImage(bearerFr.l[Math.floor(t * 2) % 2], x + 48 + Math.round(Math.sin(t) * 3), ROAD - 19);
      const torches = [x - 30, x + 64].filter(tx => tx >= 124 && tx < BW);
      for (const tx of torches) { b.fillStyle = C.wood; b.fillRect(tx, ROAD - 26, 1, 26); lights.push({ x: tx, y: ROAD - 28, r: 40, i: 1, warm: 1 }); }
      lights.push({ x: kx, y: ROAD - 14, r: 26, i: 0.5, warm: 1 });
      // 강림 (고갯마루 갈대숲)
      b.drawImage(meFr.r[0], HAND[0] - 10, 70 - 19);
      for (let rx = 0; rx < 56; rx += 2) { const h = 8 + ((rx * 37) % 7), sw = Math.round(Math.sin(t * 2 + rx * 0.4)); b.fillStyle = rx % 6 ? C.reed : C.reedL; b.fillRect(rx + sw, 70 - h, 1, h); }
      lightPass(b, BW, BH, lights, lut, 0.3);
      // ---- 빛 위에 덧그리기: 불꽃 · 지난 줄 · 날아가는 줄 · 조준 ----
      for (const tx of torches) { b.fillStyle = C.flame; b.fillRect(tx - 1, ROAD - 29, 3, 3); b.fillStyle = C.flameW; b.fillRect(tx, ROAD - 30, 1, 2); }
      for (const gp of ghosts) { b.fillStyle = '#7f6f68'; gp.forEach(([px, py], i) => { if (i % 2 === 0) b.fillRect(Math.round(px), Math.round(py), 1, 1); }); }
      if (shot && shot.res) {
        const n = Math.min(shot.res.path.length, Math.floor(shot.t));
        b.fillStyle = C.gold; for (let i = 0; i < n; i++) { const [px, py] = shot.res.path[i]; b.fillRect(Math.round(px), Math.round(py), 1, 1); }
        if (n > 0) { const [px, py] = shot.res.path[n - 1]; b.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3); }
      }
      if (!shot && !ending) {
        const r = ang * Math.PI / 180;
        b.fillStyle = C.gold;
        for (let d = 6; d < guideLen; d += 3) b.fillRect(Math.round(HAND[0] + Math.cos(r) * d), Math.round(HAND[1] - Math.sin(r) * d), 1, 1);
      }
      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }

    function hud() {
      // 바람
      g.fillStyle = 'rgba(7,6,10,.75)'; g.fillRect(500, 16, 280, 52);
      g.fillStyle = '#ece4d0'; g.font = font(17); g.fillText('바람', 516, 48);
      const cx = 660, len = Math.abs(wind) * 90;
      g.fillStyle = '#2a2838'; g.fillRect(570, 38, 180, 4);
      if (wind) {
        const dir = Math.sign(wind);
        g.fillStyle = '#f0b358'; g.fillRect(dir > 0 ? cx : cx - len, 34, len, 12);
        g.beginPath(); g.moveTo(cx + dir * (len + 14), 40); g.lineTo(cx + dir * len, 28); g.lineTo(cx + dir * len, 52); g.fill();
      } else { g.fillStyle = '#7f6f68'; g.fillText('잔잔함', 630, 48); }
      // 교대 시간 · 남은 줄
      g.fillStyle = 'rgba(7,6,10,.75)'; g.fillRect(900, 16, 360, 84);
      g.fillStyle = '#ece4d0'; g.font = font(16); g.fillText('가마꾼 교대', 916, 44);
      g.fillStyle = '#2a2838'; g.fillRect(1030, 30, 214, 16);
      g.fillStyle = timeLeft / WINDOW < 0.25 ? '#b23a26' : '#7f6f68'; g.fillRect(1030, 30, 214 * Math.max(0, timeLeft) / WINDOW, 16);
      g.fillText('오랏줄', 916, 82);
      for (let i = 0; i < 3; i++) { g.strokeStyle = i < shots ? '#f0b358' : '#3f3d52'; g.lineWidth = 4; g.beginPath(); g.arc(1046 + i * 34, 76, 11, 0, Math.PI * 2); g.stroke(); }
      // 각도 · 힘
      g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(20, 560, 420, 96);
      g.fillStyle = '#ece4d0'; g.font = font(18); g.fillText(`각도 ${Math.round(ang)}°`, 40, 594);
      g.font = font(14); g.fillStyle = '#7f6f68'; g.fillText('↑ ↓', 160, 594);
      g.fillStyle = '#ece4d0'; g.font = font(18); g.fillText('힘', 40, 634);
      g.fillStyle = '#2a2838'; g.fillRect(80, 618, 340, 20);
      g.fillStyle = '#f0b358'; g.fillRect(80, 618, 340 * pow, 20);
      if (ghosts.length) { g.fillStyle = '#7f6f68'; g.font = font(13); g.fillText('점선 = 지난 줄', 330, 594); }
      if (!shot && !ending) { g.font = font(14); g.fillStyle = '#c8c1c4'; g.fillText(charging ? '떼면 던진다' : 'Space 를 누르고 있다가 떼기', 80, 652); }
      if (msgT > 0 && msg && !ctx.demo) {   // 예시 영상에서는 자막이 대신한다
        g.font = font(20); const w = g.measureText(msg).width + 50;
        g.fillStyle = 'rgba(107,31,36,.92)'; g.fillRect(640 - w / 2, 120, w, 44);
        g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText(msg, 640, 149); g.textAlign = 'left';
      }
    }
  }
};
