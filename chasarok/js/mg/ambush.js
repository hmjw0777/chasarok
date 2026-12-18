// ⑧ 행차 매복 (도트 · 옆모습 · 밤 · 포트리스식): 고갯마루에서 오랏줄을 던져 염라의 가마를 묶는다
// 가마꾼이 교대하는 동안 가마가 길에 내려앉아 있다. 그 사이에 각도(↑↓)와 힘(Space 를 눌렀다 뗀다)으로 던진다.
// 판마다 가마 자리 · 바람 · 장애물(소나무 · 깃발 · 바위 · 늘어진 가지 · 창끝)이 달라진다. 오랏줄은 세 번.
// 빗나간 줄의 길은 점선으로 남는다. 그걸 보고 고쳐 던진다.
import { makeCanvas } from '../minigame.js';
import { paletteLUT, lightPass } from './pixel.js';
import { frames } from './market.js';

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
      '↑ ↓ 로 던질 각도를 정하고, Space 를 누르고 있다가 떼면 그 힘으로 오랏줄을 던진다.',
      '바람(위쪽 화살표)이 줄을 민다. 소나무 · 깃발 · 바위 · 늘어진 가지에 걸리면 빗나간다.',
      '오랏줄은 세 번. 빗나간 줄의 길은 점선으로 남는다. 보고 고쳐 던져라. 교대가 끝나기 전에 가마를 묶어야 한다.'
    ],
    keys: [['↑ ↓', '각도'], ['Space (누르고 있다가 떼기)', '힘 · 던지기']],
    grade: '첫 줄에 묶으면 대성공 · 세 줄 안에 묶으면 성공'
  }),

  // 예시 영상: 각도를 맞추고 힘을 모아 던진다 → 한 번 빗나가고(점선) → 고쳐 던져 묶는다
  demo: {
    flags: [],
    max: 28,
    async script(api) {
      const D = api.D;
      // 한 각도에서 맞는 힘의 구간들 [시작, 끝]
      const runsAt = a => {
        const runs = []; let st = null;
        for (let p = 0.2; p <= 1.0001; p += 0.005) {
          const h = D.simulate(a, p, D.wind).hit;
          if (h && st == null) st = p;
          if (!h && st != null) { runs.push([st, p - 0.005]); st = null; }
        }
        if (st != null) runs.push([st, 1]);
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
    function solvable() { let n = 0; for (let a = 12; a <= 78; a += 4) for (let p = 0.3; p <= 1; p += 0.04) if (simulate(a, p, wind).hit) n++; return n; }   // 맞는 (각도, 힘) 조합 수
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

    let ang = 45, pow = 0, charging = false, shots = 3, shot = null, ghosts = [], t = 0, timeLeft = WINDOW, msg = '', msgT = 0, ending = null, first = true;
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
      shot = { res: simulate(ang, p, wind, true), t: 0, p };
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
    ctx.tip('↑ ↓ 로 던질 각도를 정하라', { at: () => [HAND[0] * S + 40, HAND[1] * S - 30], until: () => ang !== 45 || shots < 3 });
    ctx.tip('Space 를 누르고 있다가 떼라', { at: [250, 618], until: () => shots < 3 || !!ending });
    ctx.tip('바람을 보라. 줄이 옆으로 밀린다', { at: [660, 52], until: () => ghosts.length > 0 || !!ending, min: 1.5 });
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

    // ---------- 그리기 ----------
    function draw() {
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
