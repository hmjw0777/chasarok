// ⑪ 지붕 위 추격 (도트 · 가로 달리기): 「바닷가 지붕길, 붉은 종이를 쫓아」
// 적패지를 문 까마귀를 해 지기 전에 쫓아 붙잡는다. 시간이 곧 결과다(해가 내려가는 막대).
// 1) 달리기: 저절로 달린다. Space 로 틈 · 항아리를 넘고, ↓ 로 빨랫줄 · 낮게 나는 까마귀를 피한다.
// 2) 갈림 지붕(두 번): 까마귀가 팽나무 뒤로 사라진다. "종이는 바람을 탄다" — 굴뚝 연기 · 빨래 · 갈매기가
//    위로 오르면 ↑ 언덕 지붕, 눕고 처지면 ↓ 바닷가 담장. 틀린 길은 막혀서 시간을 잃는다.
//    백정 단서(S1: 종이가 무겁게 바람을 타고 날았다)가 있으면 까마귀가 팽나무에 들기 전 기우는 쪽이 끝까지 보인다.
// 3) 해녀 집 찾기: 바닷가 초가 세 채. 마우스를 대면 마당이 크게 보이고, 클릭해 그 지붕으로 건너뛴다.
//    해녀 집 = 돌담에 테왁 · 망사리, 지붕에 까마귀 떼, 돌 던지는 아이.
//    우물가 단서(S2)가 있으면 테왁이, 아이들 단서(S3)가 있으면 아이와 까마귀 떼가 반짝인다.
// 4) 낚아채기: 지붕 위에서 ← → 로 다니다 까마귀가 낮게 지날 때 Space 로 뛰어 종이를 잡는다. 떼까마귀는 ↓ 로 피한다.
import { makeCanvas } from '../minigame.js';
import { frames, person } from './market.js';

const BW = 320, BH = 168, S = 4;
const PX = 64;                      // 달리는 강림의 화면 x
const Y = { main: 112, up: 92, low: 130 };
const V = 82;                       // 달리는 빠르기 (도트/초)
const C = {
  ink: '#07060a', dark: '#1e151b', thatch: '#b98a52', thatchD: '#7a5532', thatchL: '#dcb070', rope: '#5a3e24',
  stone: '#4f4648', stoneL: '#6e6466', stoneD: '#2c2628', tree: '#26402e', treeL: '#3d5e3f', treeD: '#16261b',
  sea: '#3f5f82', seaL: '#7fa0c0', seaD: '#2c4462', sun: '#ffd27a', sunL: '#fff0c0', hill: '#5a4a5e', hillD: '#3e3346',
  red: '#c0392b', redL: '#ec6a4c', paper: '#e8e0d0', gold: '#f0b358', goldL: '#fbe7a5', smoke: '#cfc6c2',
  orange: '#ee7a2a', net: '#8a6a44', grey: '#9a9490', crow: '#141018', crowL: '#3a3240'
};

export const roof = {
  info: () => ({
    title: '지붕 위 추격',
    desc: '적패지를 문 까마귀가 바닷가 초가지붕 위로 달아난다. 해 지기 전에 붙잡아라.',
    how: [
      '강림은 저절로 달린다. Space 로 지붕 틈 · 항아리를 뛰어넘고, ↓ 로 빨랫대 · 낮게 나는 까마귀를 피한다.',
      '갈림 지붕의 팽나무 앞에서 강림이 멈춰 선다. 종이는 바람을 탄다 — 연기 · 빨래 · 갈매기가 오르면 ↑, 눕고 처지면 ↓ (길을 클릭해도 된다). 고르는 동안에도 해는 기운다.',
      '바닷가에서 까마귀는 적패지를 해녀 집 지붕에 붙이려 한다. 초가 세 채 중 해녀 집을 클릭해 먼저 건너가라. 마우스를 대면 마당이 크게 보인다.',
      '해녀 집 지붕에 오르면 까마귀가 종이를 붙이려 내려온다. ← → 로 다니다 종이가 반짝일 때 Space 로 뛰어 낚아챈다.'
    ],
    keys: [['Space', '뛰기 · 낚아채기'], ['↓', '몸 낮추기 · 아래 길'], ['↑', '위 길'], ['클릭', '갈림길 고르기'], ['← →', '지붕 위에서 움직이기'], ['마우스', '해녀 집 고르기']],
    grade: '해가 기울어 새댁의 열이 오르기 전에 잡으면 대성공 · 해 지기 전에 잡으면 성공'
  }),

  // 예시 영상: 짧은 길 — 틈을 넘고, 빨랫줄을 숙여 피하고, 바람을 읽어 갈림길을 고르고, 해녀 집을 찾아 종이를 잡는다
  demo: {
    max: 40,
    async script(api) {
      const D = api.D;
      api.say('강림은 저절로 달린다. 틈 · 항아리는 Space, 빨랫대 · 까마귀는 ↓');
      const t0 = Date.now();
      while (D.state === 'run' && Date.now() - t0 < 30000) {
        const n = D.next;
        if (D.fork && !D.fork.chosen) {
          api.say(D.fork.wind === 'up' ? '연기와 빨래가 위로 오른다 — 종이도 위로. ↑' : '연기가 눕고 빨래가 처진다 — 종이도 아래로. ↓');
          api.focus([PX * S + 300, 300], 1.4);
          await api.wait(1.2);
          await api.tap(D.fork.wind === 'up' ? 'up' : 'down', 0.15);
          api.wide();
          await api.wait(0.6);
          continue;
        }
        if (n && n.dist < 16 && n.dist > 0) {
          if (n.kind === 'gap' || n.kind === 'jar') await api.tap('space', 0.1);
          else { api.hold('down'); await api.until(() => !D.next || D.next.kind !== n.kind || D.next.dist < -6 || D.next.dist > 40, 2); api.release('down'); }
        }
        await api.wait(0.04);
      }
      await api.until(() => D.state === 'house', 6);
      api.say('까마귀가 적패지를 해녀 집 지붕에 붙이려 한다 — 먼저 건너가자');
      for (const h of D.houses) { await api.glide(h.at[0], h.at[1], 0.6); await api.wait(0.7); }
      const right = D.houses.find(h => h.right);
      api.say('테왁 · 망사리, 까마귀 떼, 돌 던지는 아이 — 해녀 집이다');
      await api.glide(right.at[0], right.at[1], 0.5); await api.wait(0.5); await api.click(right.at[0], right.at[1]);
      await api.until(() => D.state === 'grab', 4);
      api.say('까마귀가 붙이려 내려올 때 밑에서 Space!');
      api.focus(() => [D.me * S, 320], 1.4);
      const t1 = Date.now();
      let held = null;
      while (D.state === 'grab' && !D.result && Date.now() - t1 < 12000) {
        const k = D.crowX + 9 - D.me;
        const want = Math.abs(k) > 4 ? (k > 0 ? 'right' : 'left') : null;
        if (want !== held) { if (held) api.release(held); if (want) api.hold(want); held = want; }
        if (D.catchable) await api.tap('space', 0.1);
        await api.wait(0.03);
      }
      if (held) api.release(held);
      api.wide();
      await api.wait(1.5);
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const cv = g.canvas;
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d'); b.imageSmoothingEnabled = false;
    const font = s => `700 ${s}px "Nanum Myeongjo", serif`;
    const brush = s => `${s}px "Nanum Brush Script", "Nanum Myeongjo", serif`;
    const R = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), w, h); };
    const ease = ctx.demo ? 1.8 : (ctx.ease || 1);
    const clue = id => ctx.demo || ctx.has({ clue: id });
    const hasS1 = clue('S1'), hasS2 = clue('S2'), hasS3 = clue('S3');

    // ---- 시간 (해) ----
    const T_GREAT = ctx.demo ? 99 : (ctx.easy ? 60 : 53), T_END = ctx.demo ? 99 : (ctx.easy ? 84 : 74);

    // ---- 길 만들기 ----
    const FORKS = (ctx.demo ? [620] : [900, 2050]).map(x => ({ x, len: 560, wind: Math.random() < 0.5 ? 'up' : 'down', chosen: null }));
    const HX = ctx.demo ? 1350 : 3050;
    const obs = [];
    const rnd = (a, z) => a + Math.random() * (z - a);
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const inFork = x => FORKS.find(f => x >= f.x && x <= f.x + f.len);
    const quiet = x => FORKS.some(f => (x > f.x - 300 && x < f.x + 50) || (x > f.x + f.len - 140 && x < f.x + f.len + 50)) || x > HX - 120;
    (function build() {
      let x = ctx.demo ? 160 : 230;
      while (x < HX) {
        const f = inFork(x);
        if (!quiet(x)) {
          const late = x > (FORKS[0].x + FORKS[0].len);
          if (f) {
            for (const lane of ['up', 'low']) {
              const k = lane === 'up' ? pick(['gap', 'crow', 'line', 'crow']) : pick(['jar', 'line', 'jar']);
              obs.push({ x: x + rnd(-20, 20), kind: k, lane });
            }
          } else obs.push({ x, kind: pick(late ? ['gap', 'jar', 'line', 'crow', 'crow'] : ['gap', 'jar', 'line', 'gap']), lane: 'main' });
        }
        x += rnd(ctx.demo ? 120 : 105, ctx.demo ? 170 : 175) * (ctx.easy ? 1.25 : 1);
      }
      // 틀린 길 끝의 막힘
      for (const f of FORKS) obs.push({ x: f.x + f.len - 90, kind: 'wall', lane: f.wind === 'up' ? 'low' : 'up' });
    })();

    // ---- 상태 ----
    let state = 'run', t = 0, pos = 0, jy = 0, vy = 0, stun = 0, inv = 0, duck = false, clock = 0, blocked = 0;
    let say = '', sayT = 0, big = '', bigT = 0, flash = 0, result = null, endT = 0;
    let firstJump = false, firstDuck = false, hitKind = '';
    const hintSeen = { gap: 0, jar: 0, line: 0, crow: 0 };
    const toast = (s, d = 1.8) => { say = s; sayT = d; };
    const shout = (s, d = 1.2) => { big = s; bigT = d; };
    const laneOf = x => { const f = inFork(x); return f ? (f.chosen || 'up') : 'main'; };
    const groundAt = x => {
      const f = FORKS.find(z => x >= z.x - 1 && x <= z.x + z.len + 40);
      if (!f) return Y.main;
      const ly = Y[f.chosen || 'up'];
      if (x < f.x + 36) return Y.main + (ly - Y.main) * Math.max(0, (x - f.x) / 36);
      if (x > f.x + f.len) return ly + (Y.main - ly) * Math.min(1, (x - f.x - f.len) / 40);
      return ly;
    };
    const forkAhead = () => FORKS.find(f => pos > f.x - 260 && pos < f.x + 4 && !f.chosen);
    const STOP = 30;                                       // 팽나무 앞 몇 도트에서 멈춰 서나
    const forkStop = () => FORKS.find(f => !f.chosen && pos >= f.x - STOP - 0.5);

    // 해녀 집 (세 채 중 하나)
    const kinds = ['haenyeo', 'laundry', 'fisher'].sort(() => Math.random() - 0.5);
    const HOUSES = kinds.map((k, i) => ({ k, cx: 128 + i * 72, wrong: false }));
    let hoverH = -1, leap = null, perchH = -1, houseT = 0, landed = false;
    const GY = 90;
    const VX = HX - PX, EDGE = 70;                         // 마을 화면의 왼쪽 끝 (달리던 카메라가 멈추는 자리) · 마지막 지붕 끝
    let runCrow = [200, 36];                                         // 초가 지붕 위 발 높이
    const HC = () => HOUSES.find(h => h.k === 'haenyeo').cx;
    // 지붕 위 낚아채기
    let me = 160, crow = { x: -30, y: 30, phase: 'high', t: 0, lowY: 0, dir: 1, tx: 0 }, flock = [], flockT = 4, misses = 0;
    // 사람들
    const meFr = frames({ robe: 'ink', head: 'gat', ribbon: 'none', carry: 'none' });
    const kid = person({ robe: 'indigo', head: 'bun', ribbon: 'none', carry: 'none' }, 1);
    const oldman = person({ robe: 'stone', head: 'gat', ribbon: 'none', carry: 'none' }, 0);
    const woman = person({ robe: 'indigo', head: 'bun', ribbon: 'none', carry: 'basket' }, 0);

    // ---- 손 ----
    const toBuf = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW, (e.clientY - r.top) / r.height * BH]; };
    const houseAt = ([x, y]) => HOUSES.findIndex(h => Math.abs(x - h.cx) < 32 && y > 64 && y < 150);
    ctx.listen(cv, 'pointermove', e => { if (state === 'house') hoverH = houseAt(toBuf(e)); });
    ctx.listen(cv, 'pointerdown', e => {
      if (state === 'run') { const f = forkStop(); if (f) chooseFork(f, toBuf(e)[1] < Y.main - 4 ? 'up' : 'low'); return; }
      if (state === 'house' && !leap) { const i = houseAt(toBuf(e)); if (i >= 0 && !HOUSES[i].wrong && stun <= 0 && i !== perchH) chooseHouse(i); } });

    ctx.onKey(k => {
      if (state === 'run') {
        const f = forkAhead();
        if (f && pos > f.x - 200 && (k === 'up' || k === 'down')) { chooseFork(f, k === 'up' ? 'up' : 'low'); return; }
        if (k === 'space' && jy === 0 && stun <= 0) { vy = 150; firstJump = true; ctx.sfx('whoosh'); }
      } else if (state === 'grab') {
        if (k === 'space' && jy === 0 && stun <= 0) { vy = 150; ctx.sfx('whoosh'); }
      }
    });

    function chooseFork(f, lane) {
      f.chosen = lane; ctx.sfx('tick');
      toast(lane === 'up' ? '↑ 언덕 지붕으로!' : '↓ 바닷가 담장으로!', 1.2);
    }
    function chooseHouse(i) {
      const h = HOUSES[i];
      void h;
      leap = { i, t: 0, from: perchH < 0 ? [PX, Y.main] : [HOUSES[perchH].cx, GY] };
      ctx.sfx('whoosh');
    }

    ctx.tip('Space 로 틈 · 항아리를 넘고, ↓ 로 빨랫줄 · 까마귀를 피하라', { at: [PX * S + 300, (Y.main + 20) * S], until: () => (firstJump && firstDuck) || state !== 'run' || t > 14 || !!forkStop(), min: 1 });

    const view = () => ({
      get state() { return state; }, get t() { return t; }, get pos() { return pos; },
      get next() { const lane = laneOf(pos); const o = obs.filter(z => !z.hit && z.lane === lane && z.x > pos - 8).sort((a, c) => a.x - c.x)[0]; return o ? { kind: o.kind, dist: o.x - pos } : null; },
      get fork() { const f = forkAhead(); return f && pos > f.x - 200 ? { wind: f.wind, chosen: f.chosen, stopped: !!forkStop() } : null; },
      get houses() { return HOUSES.map(h => ({ right: h.k === 'haenyeo', wrong: h.wrong, at: [h.cx * S, 112 * S] })); },
      get me() { return me; }, get crowX() { return crow.x; }, get low() { return crow.phase === 'low' || crow.phase === 'dive'; },
      get catchable() { return catchable(); }, get result() { return result; }, get flock() { return flock.length; },
      get great() { return T_GREAT; }, get end() { return T_END; }
    });
    ctx.expose(view());

    // ---- 낚아채기 판정 ----
    const handAt = () => [me, GY - 18 - jy];
    function catchable() {
      if (state !== 'grab' || crow.phase !== 'low') return false;
      // 지금 뛰면 0.2초 뒤 손이 종이 높이를 지날 때 종이가 머리 위에 있는가
      const fx = crow.x + 9 + crow.dir * 30 * 0.2;
      return jy === 0 && Math.abs(fx - me) < 8 * ease;
    }

    // ---- 그리기 ----
    function sky(camX) {
      // 해: 시간이 갈수록 내려가고 붉어진다
      const k = Math.min(1, t / T_END);
      const top = k < 0.6 ? '#e8a978' : '#b8607a', mid = k < 0.6 ? '#f3c98e' : '#e08a6a';
      for (let y = 0; y < 70; y++) { b.fillStyle = y < 30 ? top : mid; b.fillRect(0, y, BW, 1); }
      const sy = 12 + k * 52, sx = 250;
      b.fillStyle = C.sunL; b.beginPath(); b.arc(sx, sy, 9, 0, 7); b.fill(); b.fillStyle = C.sun; b.beginPath(); b.arc(sx, sy, 7, 0, 7); b.fill();
      // 오름
      const p1 = -(camX * 0.08) % 320;
      for (let i = -1; i < 3; i++) { const x = p1 + i * 320; b.fillStyle = C.hill; b.beginPath(); b.moveTo(x, 66); b.quadraticCurveTo(x + 70, 30, x + 150, 66); b.fill(); b.fillStyle = C.hillD; b.beginPath(); b.moveTo(x + 170, 66); b.quadraticCurveTo(x + 230, 44, x + 300, 66); b.fill(); }
      // 바다
      R(0, 64, BW, 14, C.sea); R(0, 64, BW, 1, C.seaL);
      for (let i = 0; i < 26; i++) R(((i * 47 - camX * 0.2) % 340 + 340) % 340 - 10, 66 + (i * 5) % 11, 4, 1, i % 3 ? C.seaL : '#c8d8e8');
      R(0, 78, BW, BH - 78, '#3a2f36');
      // 먼 마을 지붕 줄 (반쯤 느리게 흐른다)
      const P2 = 54, o2 = camX * 0.5;
      for (let i = -1; i < BW / P2 + 2; i++) {
        const x = i * P2 - (o2 % P2), top = 84 + ((i + Math.floor(o2 / P2)) % 3 === 0 ? 2 : 0);
        b.fillStyle = '#7a5a48'; b.beginPath(); b.ellipse(x + 24, top + 6, 24, 7, 0, Math.PI, 0); b.fill();
        R(x + 1, top + 6, 46, 4, '#5e4438'); R(x + 4, top + 10, 40, 14, '#4a3c42'); R(x + 20, top + 14, 6, 10, '#2c2228');
        if ((i + Math.floor(o2 / P2)) % 4 === 1) { b.fillStyle = '#2e3a2e'; b.beginPath(); b.ellipse(x + 50, top - 2, 10, 9, 0, 0, 7); b.fill(); }
      }
    }
    function thatch(x0, x1, top, bottom = BH) {
      R(x0, top + 3, x1 - x0, bottom - top - 3, C.stone);
      for (let y = top + 8; y < bottom; y += 6) for (let x = x0 + ((y / 6) % 2) * 4; x < x1; x += 8) R(x, y, 7, 1, C.stoneD);
      R(x0 + 2, top, x1 - x0 - 4, 2, C.thatchL); R(x0, top + 2, x1 - x0, 6, C.thatch); R(x0, top + 8, x1 - x0, 2, C.thatchD);
      for (let x = x0 + 5; x < x1 - 2; x += 9) R(x, top + 1, 1, 8, C.rope);
      R(x0, top + 5, x1 - x0, 1, C.rope);
    }
    function crowSpr(x, y, flap, paper = false, glow = false) {
      x = Math.round(x); y = Math.round(y);
      R(x - 4, y, 8, 3, C.crow); R(x + 3, y - 1, 3, 3, C.crow); R(x + 6, y, 2, 1, '#6a5a3a'); R(x - 6, y + 1, 2, 1, C.crow);
      if (flap) { R(x - 2, y - 4, 4, 4, C.crowL); R(x - 1, y - 5, 2, 1, C.crow); } else { R(x - 2, y + 2, 5, 3, C.crowL); }
      R(x + 4, y, 1, 1, C.redL);
      if (paper) {
        if (glow) { R(x + 6, y - 1, 6, 8, C.goldL); }
        R(x + 7, y, 4, 6, C.red); R(x + 8, y + 1, 1, 4, C.paper);
      }
    }
    function swoopCrow(x, y, flap) {
      x = Math.round(x); y = Math.round(y);
      for (let i = 0; i < 3; i++) R(x + 8 + i * 5, y + 1 + (i % 2) * 2, 3, 1, 'rgba(240,230,210,.7)');   // 날아드는 바람 줄
      R(x - 4, y, 9, 3, C.crow); R(x - 7, y, 3, 3, C.crow); R(x - 9, y + 1, 2, 1, '#e0a030');            // 몸 · 머리 · 부리 (왼쪽)
      R(x - 6, y, 1, 1, C.redL); R(x + 5, y + 1, 3, 1, C.crow);                                             // 눈 · 꼬리
      if (flap) { R(x - 2, y - 5, 5, 5, C.crowL); R(x - 1, y - 6, 3, 1, C.crow); }                        // 날개 위로
      else { R(x - 3, y + 2, 7, 4, C.crowL); R(x - 2, y + 6, 5, 1, C.crow); }                              // 날개 아래로
    }
    function runner(x, groundY) {
      const fr = meFr.r[Math.floor(clock * 10) % 2];
      if (stun > 0 && hitKind !== 'line' && Math.floor(clock * 14) % 2) return;
      if (duck && jy === 0) b.drawImage(fr, 0, 0, 12, 20, x - 7, groundY - 12, 14, 12);
      else b.drawImage(jy > 0 ? meFr.r[1] : fr, x - 6, Math.round(groundY - 20 - jy));
      if (stun > 0 && hitKind === 'line') { const sw = Math.round(Math.sin(clock * 12) * 1); R(x - 7 + sw, groundY - 22, 13, 9, C.paper); R(x - 7 + sw, groundY - 15, 13, 1, C.ink); R(x + 4 + sw, groundY - 14, 4, 5, C.paper); }
    }

    function drawRun() {
      const camX = pos - PX;
      sky(camX);
      // 갈림 지붕 앞의 바람 표시 (연기 · 빨래 · 갈매기)
      for (const f of FORKS) {
        const sx = f.x + 150 - camX;
        if (sx < -160 || sx > 420) continue;
        const up = f.wind === 'up', glow = hasS1 && Math.floor(clock * 3) % 2;
        // 굴뚝 연기 (뒤 지붕)
        R(sx, 72, 5, 10, C.stone); R(sx - 1, 71, 7, 2, C.stoneL);
        for (let i = 0; i < 14; i++) {
          const k = ((clock * 0.6 + i / 14) % 1);
          const px = up ? sx + 2 + Math.sin(k * 6 + i) * 2 : sx + 4 + k * 40;
          const py = up ? 70 - k * 46 : 70 + k * 6 - Math.sin(k * 3) * 3;
          b.globalAlpha = 0.9 - k * 0.6; R(px - 2, py - 2, 4 + Math.floor(k * 4), 4, glow ? C.goldL : '#7a6e76'); R(px - 1, py - 1, 2 + Math.floor(k * 3), 2, glow ? C.goldL : '#a89ca2'); b.globalAlpha = 1;
        }
        // 빨랫줄 (뒤쪽)
        // 먼 마당의 빨래 (작고 흐리게 — 지붕 위 빨랫줄 장애물과 다르다)
        const lx = f.x + 66 - camX;
        R(lx, 80, 1, 14, '#5e4438'); R(lx + 30, 80, 1, 14, '#5e4438'); R(lx, 81, 31, 1, '#2c2228');
        for (let i = 0; i < 3; i++) {
          const cx = lx + 4 + i * 9, w = Math.sin(clock * 9 + i) > 0 ? 1 : 0;
          if (up) R(cx, 76 - w, 6, 5, glow ? C.goldL : (i % 2 ? '#c8c0b8' : '#8aa0b8'));
          else R(cx + w, 82, 5, 9, glow ? C.goldL : (i % 2 ? '#c8c0b8' : '#8aa0b8'));
        }
        // 갈매기
        for (let i = 0; i < 3; i++) {
          const gx = sx - 70 + i * 22 + Math.sin(clock * 2 + i) * 4, gy = up ? 22 + i * 5 : 60 + (i % 2) * 3;
          const wc = glow ? C.goldL : C.crowL, fl = Math.floor(clock * 6 + i) % 2; R(gx, gy - fl, 3, 1, wc); R(gx + 3, gy + 1, 2, 1, wc); R(gx + 5, gy - fl, 3, 1, wc); R(gx + 3, gy, 2, 1, C.paper);
        }
      }
      // 지붕길
      const lane = laneOf(pos);
      for (let wx = Math.floor(camX / 4) * 4 - 4; wx < camX + BW + 4; wx += 4) {
        const f = FORKS.find(z => wx >= z.x && wx <= z.x + z.len + 40);
        const sx = wx - camX;
        if (wx >= VX + EDGE) continue;
        if (!f) { thatchCol(sx, Y.main); continue; }
        const into = wx - f.x, out = wx - f.x - f.len;
        const k = into < 36 ? into / 36 : out > 0 ? 1 - out / 40 : 1;
        thatchCol(sx, Y.main + (Y.up - Y.main) * k, f.chosen === 'low');
        wallCol(sx, Y.main + (Y.low - Y.main) * k, f.chosen === 'up');
      }
      // 장애물
      for (const o of obs) {
        const sx = o.x - camX; if (sx < -30 || sx > BW + 30) continue;
        const gy = o.lane === 'main' ? Y.main : Y[o.lane];
        const f = inFork(o.x);
        const faded = f && f.chosen && f.chosen !== o.lane;
        if (faded) b.globalAlpha = 0.35;
        if (o.kind === 'gap') { R(sx - 11, gy - 1, 22, BH - gy + 1, C.dark); R(sx - 11, gy - 1, 1, 12, C.thatchD); R(sx + 10, gy - 1, 1, 12, C.thatchD); }
        if (o.kind === 'jar') { R(sx - 3, gy - 7, 7, 7, '#7f361b'); R(sx - 2, gy - 8, 5, 1, '#b9511f'); R(sx - 2, gy - 6, 1, 4, '#b9511f'); }
        if (o.kind === 'line') {
          for (const px of [sx - 16, sx + 15]) { R(px, gy - 32, 2, 32, '#8a6a2a'); R(px, gy - 32, 2, 1, '#c8a050'); for (let y = gy - 28; y < gy; y += 7) R(px, y, 2, 1, '#5a4218'); }
          R(sx - 16, gy - 29, 33, 2, C.ink);
          for (let i = 0; i < 3; i++) {
            const sw = Math.round(Math.sin(clock * 7 + i * 1.7 + o.x) * 2), cx = sx - 13 + i * 10;
            const col = i === 1 ? '#b23a26' : i === 0 ? C.paper : '#2f3a5c';
            R(cx + sw, gy - 27, 8, 13, col); R(cx + sw, gy - 27, 8, 1, C.ink); R(cx + sw + 1, gy - 15 + (i % 2), 6, 1, col);
          }
        }
        if (o.kind === 'crow') swoopCrow(sx - (o.fly || 0), gy - 21 + Math.sin(clock * 10 + o.x) * 1, Math.floor(clock * 12 + o.x) % 2);
        if (o.kind === 'wall') { R(sx, gy - 34, 26, 34, C.treeD); R(sx - 8, gy - 48, 42, 20, C.tree); R(sx - 4, gy - 52, 34, 6, C.treeL); }
        b.globalAlpha = 1;
      }
      // 적패지 까마귀: 앞서 난다. 갈림길에선 팽나무 뒤로 숨는다
      const fa = FORKS.find(f => pos > f.x - 300 && pos < f.x + f.len);
      let cx = PX + 150 - Math.min(60, t * 0.6) + Math.sin(clock * 1.3) * 10, cy = 34 + Math.sin(clock * 2.2) * 6, show = true;
      if (fa) {
        const hideAt = hasS1 ? fa.x - 12 : fa.x - 150;
        const tilt = fa.wind === 'up' ? -1 : 1;
        if (pos < fa.x) {
          const k = Math.min(1, Math.max(0, (pos - (fa.x - 300)) / 240));
          const treeX = fa.x + 20 - camX;
          cx = cx + (treeX - cx) * k;
          cy = 40 + tilt * k * 10;
          if (pos > hideAt) show = false;
          if (hasS1 && forkStop() === fa) { const q = (clock * 0.7) % 1; cx = treeX + 14 + q * 34; cy = 38 + tilt * q * 26; show = q > 0.25; }
        } else {
          const right = fa.wind === 'up' ? 'up' : 'low';
          cy = right === 'up' ? 30 : 70;
          show = pos > fa.x + 60;
        }
      }
      if (camX + BW > VX + EDGE) { b.save(); b.translate(Math.round(VX - camX), 0); village(); b.restore(); }
      runCrow = [cx, cy];
      if (show) crowSpr(cx, cy, Math.floor(clock * 10) % 2, true);
      // 팽나무 (갈림길 앞, 앞쪽에 그려 까마귀를 가린다)
      for (const f of FORKS) {
        const sx = f.x + 20 - camX; if (sx < -60 || sx > BW + 60) continue;
        R(sx - 3, 40, 7, 70, '#3a2a20');
        b.fillStyle = C.treeD; b.beginPath(); b.ellipse(sx, 38, 40, 30, 0, 0, 7); b.fill();
        b.fillStyle = C.tree; b.beginPath(); b.ellipse(sx - 6, 32, 32, 22, 0, 0, 7); b.fill();
        b.fillStyle = C.treeL; for (let i = 0; i < 14; i++) R(sx - 28 + (i * 13) % 52, 18 + (i * 7) % 28, 4, 3, C.treeL);
      }
      const wxp = Math.round(pos), up = ((wxp % 76) + 76) % 76;
      runner(PX, groundAt(pos) - (laneOf(pos) === 'low' ? 0 : Math.round(3 * (1 - ((up - 38) / 38) ** 2))));
    }
    function thatchCol(sx, top, faded) {
      if (faded) b.globalAlpha = 0.45;
      const wx = Math.round(sx + pos - PX), u = ((wx % 76) + 76) % 76;
      const dome = Math.round(3 * (1 - ((u - 38) / 38) ** 2));   // 한 채마다 가운데가 볼록
      const t0 = top - dome;
      R(sx, t0 + 12, 4, BH - t0, C.stone);                        // 벽
      R(sx, t0 + 12, 4, 3, C.stoneD);                             // 처마 그늘
      if (u > 30 && u < 42) R(sx, t0 + 22, 4, BH, C.dark);        // 문
      R(sx, t0, 4, 2, C.thatchL); R(sx, t0 + 2, 4, 8, C.thatch); R(sx, t0 + 10, 4, 2, C.thatchD);
      if (u % 8 < 4) R(sx + 1, t0 + 1, 1, 10, C.rope);            // 줄 그물
      R(sx, t0 + 4, 4, 1, C.rope); R(sx, t0 + 8, 4, 1, C.rope);
      if (u < 4 || u > 72) R(sx, t0 + 2, 4, 10, C.thatchD);       // 집 사이 골
      b.globalAlpha = 1;
    }
    function wallCol(sx, top, faded) {
      if (faded) b.globalAlpha = 0.45;
      R(sx, top, 4, BH - top, C.stoneD); R(sx, top - 3, 4, 4, ((Math.floor((sx + pos) / 4)) % 2) ? C.stoneL : C.stone);
      b.globalAlpha = 1;
    }

    function crowInHouse() {
      // 고르는 동안: 세 지붕 위를 돌다가 차츰 해녀 집 지붕으로 내려가 앉는다
      const hc = HC(), a = clock * 1.4;
      if (houseT < 3.5) { const ring = [200 + Math.cos(a) * 80, 36 + Math.sin(a * 2) * 8], k = Math.min(1, houseT / 1.2);
        return [runCrow[0] + (ring[0] - runCrow[0]) * k, runCrow[1] + (ring[1] - runCrow[1]) * k, false]; }
      const k = Math.min(1, (houseT - 3.5) / 5.5);
      if (k >= 1) return [hc + 8, GY - 8, true];
      return [200 + (hc + 8 - 200) * k + Math.cos(a) * 80 * (1 - k), 36 + (GY - 8 - 36) * k + Math.sin(a * 2) * 8 * (1 - k), false];
    }
    function drawHouses() {
      sky(VX);
      // 달려온 지붕길의 마지막 지붕 (강림이 여기 멈춰 섰다)
      for (let sx = -4; sx < EDGE; sx += 4) thatchCol(sx, Y.main);
      village();
      people();
    }
    // 바닷가 마을: 초가 세 채 (달리기 화면에선 오른쪽에서 다가온다)
    function village() {
      R(EDGE, 140, BW, 28, '#6a5a48');
      for (let i = 0; i < HOUSES.length; i++) {
        const h = HOUSES[i], x0 = h.cx - 30, x1 = h.cx + 30;
        const hov = state === 'house' && i === hoverH && !h.wrong && i !== perchH;
        if (h.wrong) b.globalAlpha = 0.6;
        thatch(x0, x1, GY, 140);
        R(h.cx - 5, 118, 10, 22, C.dark);   // 문
        for (let x = x0 - 4; x < x1 + 4; x += 6) R(x, 136, 5, 5, (x / 6) % 2 ? C.stoneL : C.stone);
        const glowOn = Math.floor(clock * 3) % 2;
        if (h.k === 'haenyeo') {
          const tg = hasS2 && glowOn;
          for (const dx of [-22, -12]) { if (tg) R(h.cx + dx - 1, 127, 7, 7, C.goldL); R(h.cx + dx, 128, 5, 5, C.orange); R(h.cx + dx + 1, 129, 3, 1, C.paper); R(h.cx + dx + 1, 133, 3, 4, C.net); R(h.cx + dx + 1, 134, 1, 1, C.dark); R(h.cx + dx + 3, 135, 1, 1, C.dark); }
          const kg = hasS3 && glowOn;
          if (kg) R(h.cx + 16, 124, 11, 17, C.goldL);
          b.drawImage(kid, 0, 0, 12, 20, h.cx + 17, 126, 9, 15);
          const sk = (clock * 1.2) % 1; R(h.cx + 20 - sk * 14, 120 - Math.sin(sk * Math.PI) * 26, 2, 2, C.grey);
          // 지붕의 까마귀 떼 (강림이 올라서면 날아오른다)
          if (state !== 'grab') for (let j = 0; j < 6; j++) { if (hasS3 && glowOn) R(x0 + 4 + j * 9, GY - 6, 9, 6, C.goldL); crowSpr(x0 + 8 + j * 9, GY - 4 + (j % 2), Math.floor(clock * 6 + j) % 4 === 0); }
        } else if (h.k === 'laundry') {
          R(h.cx + 10, 118, 1, 20, C.rope); R(h.cx + 28, 118, 1, 20, C.rope); R(h.cx + 10, 119, 19, 1, C.ink);
          R(h.cx + 12, 120, 6, 9, C.paper); R(h.cx + 20, 120, 6, 8, '#9ab0c8');
          b.drawImage(woman, h.cx - 26, 118);
          for (let j = 0; j < 2; j++) crowSpr(x0 + 16 + j * 22, GY - 4, Math.floor(clock * 5 + j) % 4 === 0);
        } else {
          for (let y = 124; y < 136; y += 2) for (let x = h.cx - 26; x < h.cx - 8; x += 2) R(x + (y % 4 ? 1 : 0), y, 1, 1, C.grey);
          b.drawImage(oldman, h.cx + 14, 118);
          for (let j = 0; j < 3; j++) crowSpr(x0 + 10 + j * 16, GY - 4 + (j % 2), Math.floor(clock * 5 + j) % 4 === 0);
        }
        b.globalAlpha = 1;
        if (hov) { const c = C.goldL; R(x0 - 2, GY - 8, x1 - x0 + 4, 1, c); R(x0 - 2, 143, x1 - x0 + 4, 1, c); R(x0 - 2, GY - 8, 1, 62, c); R(x1 + 2, GY - 8, 1, 62, c); }
      }
    }
    function people() {
      // 떼까마귀
      for (const f of flock) swoopCrow(f.x, f.y, Math.floor(clock * 14 + f.x) % 2);
      // 적패지 까마귀
      if (state === 'house') { const [x, y, sit] = crowInHouse(); crowSpr(x, y, sit ? Math.floor(clock * 3) % 4 === 0 : Math.floor(clock * 10) % 2, true, sit && Math.floor(clock * 4) % 2); }
      else crowSpr(crow.x, crow.y, Math.floor(clock * (crow.phase === 'low' ? 6 : 12)) % 2, true, catchable() && Math.floor(clock * 8) % 2);
      // 강림
      if (leap) {
        const [fx, fy] = leap.from, h = HOUSES[leap.i], k = Math.min(1, leap.t / 0.7);
        const x = fx + (h.cx - fx) * k, y = fy + (GY - fy) * k - Math.sin(k * Math.PI) * 26;
        b.drawImage(meFr.r[1], Math.round(x - 6), Math.round(y - 20));
      } else if (state === 'house') {
        const [x, y] = perchH < 0 ? [PX, Y.main] : [HOUSES[perchH].cx, GY];
        b.drawImage(meFr.r[Math.floor(clock * 2) % 2], x - 6, y - 20);
      } else {
        const fr = meFr[crow.x + 9 < me ? 'l' : 'r'];
        if (!(stun > 0 && Math.floor(clock * 14) % 2)) {
          if (duck && jy === 0) b.drawImage(fr[0], 0, 0, 12, 20, me - 7, GY - 12, 14, 12);
          else b.drawImage(fr[(ctx.keys.has('left') || ctx.keys.has('right')) ? Math.floor(clock * 10) % 2 : 0], Math.round(me - 6), Math.round(GY - 20 - jy));
        }
      }
    }

    // ---- 큰 화면 글자 ----
    function wrapText(text, w) { const out = []; let cur = ''; for (const word of text.split(' ')) { const tt = cur ? cur + ' ' + word : word; if (g.measureText(tt).width > w && cur) { out.push(cur); cur = word; } else cur = tt; } if (cur) out.push(cur); return out; }
    function hud() {
      // 해 막대
      const x = 700, y = 22, w = 540;
      g.fillStyle = 'rgba(7,6,10,.7)'; g.fillRect(x - 14, y - 8, w + 28, 62);
      g.fillStyle = '#5a4a3a'; g.fillRect(x, y + 14, w, 12);
      const k = Math.min(1, t / T_END);
      g.fillStyle = k * T_END < T_GREAT ? C.gold : C.red; g.fillRect(x, y + 14, w * k, 12);
      g.fillStyle = C.paper; g.fillRect(x + w * T_GREAT / T_END - 1, y + 8, 3, 24);
      g.font = font(14); g.fillStyle = C.paper; g.textAlign = 'left';
      g.fillText('해가 기운다', x, y + 6);
      g.textAlign = 'center'; g.fillText('새댁의 열이 오른다', x + w * T_GREAT / T_END, y + 46);
      g.textAlign = 'right'; g.fillText('해 진다', x + w, y + 46); g.textAlign = 'left';
      // 갈림 지붕 안내
      const f = forkAhead();
      const st = state === 'run' && forkStop();
      // 처음 두 번은 다가오는 장애물 위에 글쇠 표시
      if (state === 'run') for (const o of obs) {
        if (o.hit || o.kind === 'wall' || o.lane !== laneOf(pos)) continue;
        const d = o.x - (o.fly || 0) - pos;
        if (d < 8 || d > 110) { if (d < 8 && o.hinted === 1) o.hinted = 2; continue; }
        if (!o.hinted) { if (hintSeen[o.kind] >= 2) continue; o.hinted = 1; hintSeen[o.kind]++; }
        if (o.hinted !== 1) continue;
        const gy = o.lane === 'main' ? Y.main : Y[o.lane];
        const kx = (o.x - (o.fly || 0) - (pos - PX)) * S, ky = (gy - 44) * S;
        const lab = o.kind === 'gap' || o.kind === 'jar' ? 'Space' : '↓';
        g.font = font(22); const w = g.measureText(lab).width + 24;
        g.fillStyle = 'rgba(236,228,208,.95)'; g.fillRect(kx - w / 2, ky - 26, w, 34);
        g.strokeStyle = C.ink; g.lineWidth = 2; g.strokeRect(kx - w / 2, ky - 26, w, 34);
        g.fillStyle = '#7a1c12'; g.textAlign = 'center'; g.fillText(lab, kx, ky - 2); g.textAlign = 'left';
      }
      if (st) {
        const ax = (st.x + 110 - (pos - PX)) * S, pul = Math.sin(clock * 6) * 4;
        for (const [lane, y, lab] of [['up', (Y.up + 18) * S, '↑ 언덕 지붕'], ['low', (Y.low + 14) * S, '↓ 바닷가 담장']]) {
          g.font = font(26); const w = g.measureText(lab).width + 34;
          g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(ax - w / 2, y - 30 + (lane === 'up' ? -pul : pul), w, 42);
          g.strokeStyle = C.goldL; g.lineWidth = 3; g.strokeRect(ax - w / 2, y - 30 + (lane === 'up' ? -pul : pul), w, 42);
          g.fillStyle = C.goldL; g.textAlign = 'center'; g.fillText(lab, ax, y + (lane === 'up' ? -pul : pul)); g.textAlign = 'left';
        }
      }
      if (state === 'run' && f && pos > f.x - 220) {
        const by = 96, bx = 24, bw = 660, mid = bx + bw / 2;
        g.fillStyle = 'rgba(7,6,10,.85)'; g.fillRect(bx, by, bw, hasS1 ? 108 : 84);
        g.fillStyle = C.goldL; g.font = font(21); g.textAlign = 'center';
        g.fillText(st ? '갈림 지붕 — 종이는 어느 길로 갔나? (해는 계속 기운다)' : '갈림 지붕이 다가온다 — 팽나무 앞에서 멈춰 선다', mid, by + 32);
        g.fillStyle = C.paper; g.font = font(15);
        g.fillText('종이는 바람을 탄다 — 오른쪽 하늘의 연기 · 빨래 · 갈매기가 오르면 ↑, 눕고 처지면 ↓', mid, by + 60);
        if (hasS1) { g.fillStyle = '#f3c98e'; g.fillText('백정: “이상하게 무겁게 날더이다, 바람 따라” — 종이가 기우는 쪽을 끝까지 보라', mid, by + 88); }
        g.textAlign = 'left';
      }
      if (state === 'house') {
        g.fillStyle = 'rgba(7,6,10,.82)'; g.fillRect(24, 22, 620, 96 + (hasS2 ? 26 : 0) + (hasS3 ? 26 : 0) + (landed ? 26 : 0));
        g.fillStyle = C.goldL; g.font = font(20); g.fillText('까마귀가 적패지를 해녀 집 지붕에 붙이려 한다!', 40, 52);
        g.font = font(16); g.fillStyle = C.paper; g.fillText('해녀 집을 클릭해 그 지붕으로 먼저 건너가라 (마우스를 대면 마당이 보인다)', 40, 80);
        g.font = font(15); let yy = 106;
        if (landed) { g.fillStyle = C.redL; g.fillText('까마귀가 해녀 집 지붕에 내려앉았다 — 서둘러라!', 40, yy); yy += 26; g.fillStyle = C.paper; }
        if (hasS2) { g.fillText('우물가 아낙: “해녀네 지붕에 붉은 종이가” — 테왁 · 망사리를 보라', 40, yy); yy += 26; }
        if (hasS3) { g.fillText('아이들: “까마귀가 잔뜩, 이모 아들이 돌을 던져요”', 40, yy); yy += 26; }
        if (!hasS2 && !hasS3) g.fillText('해녀네 마당에는 무엇이 걸려 있을까', 40, yy);
        // 돋보기: 마우스를 댄 집의 마당
        if (hoverH >= 0) {
          const h = HOUSES[hoverH];
          const mx = h.cx > 230 ? 40 : 860, my = 140, mw = 380, mh = 338;   // 오른쪽 집을 볼 땐 왼쪽에 띄워 가리지 않는다
          g.fillStyle = 'rgba(7,6,10,.88)'; g.fillRect(mx - 10, my - 34, mw + 20, mh + 46);
          g.drawImage(buf, h.cx - 36, 80, 72, 64, mx, my, mw, mh);
          g.strokeStyle = C.goldL; g.lineWidth = 2; g.strokeRect(mx, my, mw, mh);
          g.fillStyle = C.goldL; g.font = font(16); g.fillText(['첫째', '둘째', '셋째'][hoverH] + ' 집 마당' + (h.wrong ? ' — 아니었다' : ''), mx, my - 12);
        }
      }
      if (state === 'grab') {
        g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(24, 22, 640, 76);
        g.fillStyle = C.goldL; g.font = font(19); g.fillText('해녀 집 지붕 위 — 까마귀가 종이를 붙이려 내려온다', 40, 50);
        g.fillStyle = C.paper; g.font = font(16); g.fillText('← → 로 다니다 낮게 내려온 종이가 반짝이면 Space! (떼까마귀는 ↓)', 40, 80);
      }
      if (bigT > 0 && big) { g.globalAlpha = Math.min(1, bigT * 2); g.font = brush(76); g.textAlign = 'center'; g.fillStyle = 'rgba(7,6,10,.6)'; g.fillText(big, 643, 343); g.fillStyle = C.goldL; g.fillText(big, 640, 340); g.textAlign = 'left'; g.globalAlpha = 1; }
      if (sayT > 0 && say) {
        g.font = font(18); const lines = wrapText(say, 760); const w2 = Math.min(800, Math.max(...lines.map(l => g.measureText(l).width)) + 40);
        g.fillStyle = 'rgba(28,26,40,.9)'; g.fillRect(640 - w2 / 2, 590, w2, 18 + lines.length * 26);
        g.fillStyle = C.paper; g.textAlign = 'center'; lines.forEach((l, i) => g.fillText(l, 640, 614 + i * 26)); g.textAlign = 'left';
      }
      if (flash > 0) { g.fillStyle = `rgba(178,40,30,${flash * 0.35})`; g.fillRect(0, 0, 1280, 674); }
    }

    // ---- 한 프레임 ----
    function step(dt) {
      clock += dt; sayT -= dt; bigT -= dt; flash = Math.max(0, flash - dt * 2);
      if (!result) t += dt;
      stun -= dt; inv -= dt;
      // 뛰기
      if (jy > 0 || vy > 0) { vy -= 420 * dt; jy = Math.max(0, jy + vy * dt); if (jy === 0) vy = 0; }
      duck = ctx.keys.has('down') && jy === 0;
      if (duck) firstDuck = true;

      if (state === 'run') {
        // 막다른 팽나무: 멈춰 서 있다가 기어올라 넘는다
        if (blocked > 0) { blocked -= dt; if (blocked <= 0) { vy = 175; ctx.sfx('whoosh'); } }
        const fs = forkStop();
        if (fs && pos > fs.x - STOP) pos = fs.x - STOP;
        const sp = (fs || blocked > 0 ? 0 : stun > 0 ? 18 : V) * Math.max(0.45, Math.min(1, (HX - pos) / 50));   // 마지막 지붕 끝에 다다르면 걸음을 늦춘다
        pos = Math.min(HX, pos + sp * dt);

        const lane = laneOf(pos);
        // 날아오는 까마귀
        for (const o of obs) if (o.kind === 'crow' && o.x - pos < 120 && o.x - pos > -20) o.fly = (o.fly || 0) + 24 * dt;
        // 부딪힘
        for (const o of obs) {
          if (o.hit || o.lane !== lane) continue;
          const ox = o.x - (o.fly || 0), dx = ox - pos;
          if (Math.abs(dx) > 7) continue;
          let hit = false, why = '';
          if (o.kind === 'gap' && jy < 1 && Math.abs(dx) < 6) { hit = true; why = '틈에 발이 빠졌다!'; }
          if (o.kind === 'jar' && jy < 7 && Math.abs(dx) < 4) { hit = true; why = '항아리에 걸렸다!'; }
          if (o.kind === 'line' && !duck && Math.abs(dx) < 5) { hit = true; why = '빨랫대 천이 얼굴을 휘감았다! (↓ 로 숙여라)'; }
          if (o.kind === 'crow' && !duck && Math.abs(dx) < 5) { hit = true; why = '까마귀가 얼굴을 쳤다! (↓ 로 숙여라)'; }
          if (o.kind === 'wall' && dx < 4 && dx > -2) {
            o.hit = true; blocked = 3.0 / ease; inv = 4; flash = 1; ctx.sfx('bad');
            toast('막혔다! 종이는 저쪽 길로 갔다 — ' + (o.lane === 'up' ? '연기가 눕고 빨래가 처졌었다' : '연기와 빨래가 위로 올랐었다'), 2.8);
            continue;
          }
          if (hit && inv <= 0) { o.hit = true; hitKind = o.kind; stun = 1.2 / ease; inv = 1.2; flash = 0.7; ctx.sfx('hit'); toast(why, 1.4); }
          else if (hit) o.hit = true;
        }
        if (pos >= HX) { pos = HX; state = 'house'; houseT = 0; toast('강림: “까마귀가 바닷가 지붕으로 내려간다 — 해녀 집에 붙이려는구나!”', 3); ctx.sfx('tick'); }
      } else if (state === 'house') {
        houseT += dt;
        if (!landed && houseT >= 9) { landed = true; ctx.sfx('bad'); toast('까마귀가 해녀 집 지붕에 내려앉았다 — 종이를 붙이기 전에!', 2.2); }
        if (leap) {
          leap.t += dt;
          if (leap.t >= 0.75) {
            const h = HOUSES[leap.i]; leap = null; perchH = HOUSES.indexOf(h);
            if (h.k === 'haenyeo') {
              const [x, y] = crowInHouse();
              state = 'grab'; me = h.cx - 14; crow = { x, y, phase: 'high', t: ctx.demo ? 0.3 : 0.8, dir: x < h.cx ? 1 : -1 };
              shout('해녀 집 지붕!', 1.1); ctx.sfx('success'); flockT = 1.2;
              toast(landed ? '강림이 올라서자 까마귀가 종이를 문 채 날아올랐다!' : '먼저 건너왔다! 까마귀 떼가 날아오른다', 1.8);
            }
            else {
              h.wrong = true; stun = 1.6 / ease; flash = 0.8; ctx.sfx('bad');
              toast((h.k === 'laundry' ? '여기가 아니다 — 빨래만 널렸고 테왁이 없다.' : '여기가 아니다 — 고기잡이 그물이지, 테왁 · 망사리가 아니다.') + ' 까마귀는 다른 지붕으로 내려간다!', 2.8);
              houseT = Math.max(houseT, 4.5);
            }
          }
        }
      } else if (state === 'grab') {
        // 강림 움직이기
        const mv = (ctx.keys.has('right') ? 1 : 0) - (ctx.keys.has('left') ? 1 : 0);
        const hc = HC();
        if (stun <= 0) me = Math.max(hc - 25, Math.min(hc + 25, me + mv * 60 * dt));
        // 종이 까마귀: 높이 돌다가 → 내리꽂아 → 낮게 가로질러 → 다시 오른다
        crow.t -= dt;
        if (crow.phase === 'high') {
          crow.x += crow.dir * 50 * dt; crow.y += (30 + Math.sin(clock * 3) * 4 - crow.y) * Math.min(1, dt * 4);
          if (crow.x < hc - 60) crow.dir = 1; if (crow.x > hc + 50) crow.dir = -1;
          if (crow.t <= 0 && crow.x > hc - 40 && crow.x < hc + 30) { crow.phase = 'dive'; crow.t = 0.5; crow.lowY = GY - 38 + Math.random() * 4; }   // 낮게 = 강림 머리 바로 위
        } else if (crow.phase === 'dive') {
          crow.x += crow.dir * 30 * dt; crow.y += (crow.lowY - crow.y) * Math.min(1, dt * 8);
          if (crow.t <= 0) { crow.phase = 'low'; crow.t = (1.5 + Math.random() * 0.5) * (ctx.easy ? 1.3 : 1); }
        } else if (crow.phase === 'low') {
          crow.x += crow.dir * 30 * dt; crow.y = crow.lowY + Math.sin(clock * 6) * 1.5;
          if (crow.x + 9 < hc - 28) crow.dir = 1; if (crow.x + 9 > hc + 28) crow.dir = -1;
          if (crow.t <= 0) { crow.phase = 'high'; crow.t = 1.0 + Math.random() * 0.8; }
        }
        // 손이 종이에 닿았나
        if (jy > 0) {
          const [hx, hy] = handAt();
          if (Math.abs(hx - crow.x - 9) < 7 * ease && Math.abs(hy - crow.y - 3) < 7 * ease) {
            result = t <= T_GREAT ? 'great' : 'good'; ctx.sfx('victory'); shout('낚아챘다!', 1.8);
            toast(result === 'great' ? '새댁의 열이 오르기 전에 적패지를 되찾았다!' : '해가 지기 전에 적패지를 되찾았다.', 2.4);
          }
        }
        // 떼까마귀가 가로질러 온다 → ↓
        flockT -= dt;
        if (flockT <= 0) { flock.push({ x: 336, y: GY - 21, hit: false }); flockT = 2.8 + Math.random() * 2; }
        for (const f of flock) {
          f.x -= 120 * dt;
          if (!f.hit && Math.abs(f.x - me) < 6 && !duck && inv <= 0) { f.hit = true; stun = 0.8 / ease; inv = 1; flash = 0.6; ctx.sfx('hit'); toast('떼까마귀가 덮쳤다! (↓ 로 숙여라)', 1.3); }
        }
        flock = flock.filter(f => f.x > -20);
      }
      // 빗나간 뛰기 세기 (안내 끝)
      if (state === 'grab' && jy === 0 && vy === 0 && lastJump && !result) { misses++; lastJump = false; }
      if (jy > 0) lastJump = true;
      if (!result && t >= T_END) { result = 'fail'; ctx.sfx('bad'); shout('해가 졌다…', 2); toast('까마귀가 해녀 집 지붕에 먼저 내려앉았다.', 2.4); }
      if (result) endT += dt;
    }
    let lastJump = false;

    function draw() {
      if (state === 'run') drawRun(); else drawHouses();
      g.fillStyle = C.ink; g.fillRect(0, 0, BW * S, BH * S);
      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }

    return ctx.loop(dt => {
      step(dt); draw();
      if (result && endT > 2.6) return result;
      return undefined;
    });
  }
};
