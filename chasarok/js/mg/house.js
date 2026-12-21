// ② 대청 수색 (도트 · 앞모습 · 해 질 녘): 곡하는 과양생이 처의 눈길을 읽고, 숨긴 것을 손으로 드러낸다
// - 살필 곳에 이름표는 없다. 처는 곡을 하면서도 숨긴 것 쪽을 힐끔 본다(눈동자 · 머리가 돌아간다).
// - 손(마우스)이 숨긴 것에 가까워지면 곡소리가 커지고 떨린다. 뜨겁다/차갑다를 처의 반응으로 읽는다.
// - 물건은 처가 엎드려 곡할 때만 만진다(누른 채 끌기). 보고 있을 때 만지면 눈치가 오른다.
// - 발견은 손 밑에서: 은그릇을 기울이면 밑바닥 문양(⑥ 명부전과 같은 문양)이 한 점씩 드러나고,
//   문지방 진흙을 긁어내면 연못 물풀이 나오고, 눈물을 훔치는 소매를 지켜보면 보송한 소매 끝이 보인다.
import { makeCanvas } from '../minigame.js';
import { paletteLUT, lightPass, art, artReady, cell, shadePass } from './pixel.js';
import { crest, crestArt, MARK } from './registry.js';
import { paper } from './ink.js';
import { makeHud } from './hud.js';

const BW = 320, BH = 168, S = 4, FY = 152;   // 처가 앉은 바닥 줄
const WX = 160;                              // 처의 가운데
const C = {
  ink: '#07060a', dark: '#100f19', wall: '#3f3d52', wallL: '#625352', beam: '#5c3533', beamL: '#824b33', beamD: '#1e151b',
  floor: '#985a3a', floorD: '#824b33', floorL: '#a2755a', paper: '#c8c1c4', paperD: '#7f6f68', hemp: '#a2755a',
  skin: '#e0b48a', hair: '#100f19', silver: '#c8c1c4', silverD: '#7f6f68', red: '#b23a26', redD: '#6b1f24',
  gold: '#f0b358', flame: '#fcd47c', flameW: '#fbe7a5', mud: '#5c3533', mudL: '#824b33', weed: '#2f3a5c', ash: '#625352',
  silk: '#2f3a5c', silkL: '#4f5f8a', ember: '#d7722c'
};
// 살필 곳 (도트 좌표의 네모). worry = 처가 마음 쓰는 곳(눈길 · 곡소리가 반응한다)
const SPOTS_OLD = [
  { id: 'bowl', name: '은그릇', r: [88, 126, 30, 18], key: true, worry: true, kind: 'tilt' },
  { id: 'door', name: '뒷문 문지방', r: [282, 122, 36, 16], key: true, worry: true, kind: 'scrub' },
  { id: 'silk', name: '장롱 틈', r: [228, 92, 30, 18], worry: true, kind: 'hold' },
  { id: 'cert', name: '홍패', r: [110, 20, 100, 26], kind: 'hold' },
  { id: 'tablet', name: '위패 상', r: [134, 50, 52, 26], kind: 'hold' },
  { id: 'stove', name: '부엌 아궁이', r: [6, 88, 44, 40], kind: 'hold' },
  { id: 'sleeve', name: '과양생이 처', r: [WX - 26, FY - 70, 52, 70], key: true, kind: 'watch' }
];
// 그림 판(assets/mg/bg_house · cast · props): 같은 판 좌표(320×168)로, 바탕 그림 속 실제 자리에 맞춘 살필 곳
const ARTS = ['bg_house', 'cast', 'props'];
const FYA = 140;                               // 그림 판에서 처가 앉은 줄 (제상 바로 앞)
ARTS.forEach(n => art(n));                     // 미리 받아 둔다
// Gemini 그림 (2026-12-18): 확대 그림 3장 · 방 소품 4칸 · 진흙 덩이. 없으면 코드 그림으로 그린다
const HART = ['house_bowl', 'house_bowl_base', 'house_door', 'house_sleeve', 'house_props', 'house_mud'];
HART.forEach(n => art(n));
const SPOTS_ART = [
  { id: 'bowl', name: '은그릇', r: [100, 98, 22, 14], key: true, worry: true, kind: 'tilt' },
  { id: 'door', name: '뒷문 문지방', r: [288, 128, 32, 16], key: true, worry: true, kind: 'scrub' },
  { id: 'silk', name: '반닫이 틈', r: [202, 94, 34, 28], worry: true, kind: 'hold' },
  { id: 'cert', name: '홍패', r: [128, 52, 66, 14], kind: 'hold' },
  { id: 'tablet', name: '위패 상', r: [136, 92, 48, 22], kind: 'hold' },
  { id: 'stove', name: '부엌 아궁이', r: [14, 92, 30, 30], kind: 'hold' },
  { id: 'sleeve', name: '과양생이 처', r: [WX - 14, FYA - 24, 30, 26], key: true, kind: 'watch' }
];
let SPOTS = SPOTS_OLD;
const center = s => [s.r[0] + s.r[2] / 2, s.r[1] + s.r[3] / 2];
const inside = (s, x, y) => x >= s.r[0] && x <= s.r[0] + s.r[2] && y >= s.r[1] && y <= s.r[1] + s.r[3];

export const house = {
  info: () => ({
    title: '대청 수색',
    goal: '처가 엎드려 곡할 때만 손을 움직여 숨긴 것을 찾아라.',
    desc: '과양생이 처가 곡을 한다. 곡소리 사이로, 그녀의 눈길이 자꾸 어딘가로 간다.',
    how: [
      '마우스가 강림의 손이다. 처의 눈길(힐끔 보는 곳)과 곡소리를 읽어라. 손이 숨긴 것에 다가가면 곡소리가 커지고 떨린다.',
      '처가 어깨를 들썩이며 흐느끼면 곧 엎드려 곡한다. 그 틈에 물건을 눌러 끌어 단서를 찾아라(기울이기 · 긁기). 보고 있을 때 찾으면 눈치가 오른다.',
      '곡하는 처도 살필 거리다. 처가 소매로 눈가를 훔칠 때 손을 그녀 위에 올려 지켜보라 (보고 있을 때 해도 된다).',
      '눈치가 가득 차면 쫓겨난다. 찾은 것은 남는다.'
    ],
    keys: [['마우스', '손 옮기기 · 살피기'], ['누른 채 끌기', '단서 찾기'], ['Enter', '수색을 마친다']],
    grade: '핵심 단서 3가지: 모두 찾으면 대성공 · 2가지 성공'
  }),

  // 예시 영상: 엎드린 틈에 은그릇 → 보고 있을 땐 멈춤 → 소매 지켜보기 → 다시 엎드리면 문지방
  demo: {
    flags: [],
    max: 28,
    async script(api) {
      const D = () => api.D, has = id => D().found.includes(id);
      const at = id => center(D().SPOTS.find(s => s.id === id)).map(v => v * S);   // 살필 곳의 화면 좌표
      // 누른 채 좌우로 끌기 (done() 이 참이 되면 손을 뗀다)
      const rub = async (x, y, dx, sec, done) => {
        api.down();
        for (let i = 0, d = 1; i < 30 && !done(); i++, d = -d) await api.glide(x + dx * d, y, sec);
        api.up();
      };
      api.say('마우스가 강림의 손이다 — 처가 엎드려 곡한다');
      api.follow(1.8);
      await api.glide(...at('bowl'), 0.8);
      api.say('엎드려 곡할 때 — 은그릇을 눌러 끌어 기울인다');
      await rub(...at('bowl'), 40, 0.28, () => has('bowl') || D().wife !== 'bow');
      if (has('bowl')) api.say('그릇 밑바닥에 문양이 한 점씩 드러났다');
      await api.glide(900, 300, 0.7);
      await api.until(() => D().wife === 'watch', 6);
      api.say('처가 이쪽을 본다 — 손을 떼고 기다린다');
      await api.until(() => D().glance || D().wipe > 0, 4);
      if (D().glance && !(D().wipe > 0)) {
        api.say('처가 힐끔 보는 곳에 무언가 숨겼다');
        await api.until(() => D().wipe > 0, 5);
      }
      api.say('소매로 눈가를 훔칠 때 — 처 위에 손을 올린다');
      await api.glide(...at('sleeve'), 0.3);
      await api.until(() => has('sleeve'), 3);
      if (has('sleeve')) api.say('눈물을 훔친 소매가 보송하다 — 거짓 곡이다');
      await api.glide(1100, 440, 0.8);
      await api.until(() => D().wife === 'sob', 8);
      api.say('어깨를 들썩이면 곧 엎드린다 — 그때를 노린다');
      await api.until(() => D().wife === 'bow', 3);
      await api.glide(...at('door'), 0.3);
      api.say('문지방 진흙은 좌우로 문질러 긁어낸다');
      await rub(...at('door'), 50, 0.18, () => has('door') || D().wife !== 'bow');
      if (has('door')) api.say('진흙 속에 연못 물풀 — 핵심 단서 셋을 찾았다');
      await api.wait(3);
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const cv = g.canvas;
    cv.style.cursor = 'none';   // 강림의 손이 커서를 대신한다
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const lo = buf.getContext('2d', { willReadFrequently: true }); lo.imageSmoothingEnabled = false;
    let b = lo;                                          // 지금 칠하는 판 (그림 판이면 잠깐 hi 로 바뀐다)
    // 그림 판: 두 배 판(640×336, 한 칸 = 화면 2픽셀)에 Gemini 그림을 깔고 코드는 판 좌표 그대로 그린다. 그림이 없으면 예전 코드 그림
    const A = artReady(...ARTS);
    SPOTS = A ? SPOTS_ART : SPOTS_OLD;
    const HEAD = A ? { eye: 124, wail: 148, tip: 114 } : { eye: FY - 56, wail: FY - 76, tip: FY - 66 };
    const hb = document.createElement('canvas'); hb.width = BW * 2; hb.height = BH * 2;
    const hi = hb.getContext('2d'); hi.imageSmoothingEnabled = false;
    const lut = paletteLUT();
    const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;

    const texts = Object.fromEntries((ctx.p.spots || []).map(s => [s.id, s]));
    const found = (ctx.persist.found ||= []);
    const keyTotal = SPOTS.filter(s => s.key).length;
    const wis = ctx.stat('wis');
    let time = (ctx.p.time || 60) * (ctx.easy ? 1.3 : 1);
    let sus = 0, t = 0, ending = null, msg = '', msgT = 0;
    let hand = [70, 150], over = null, hold = null;      // hold: { s, prog, moved }
    let wife = 'bow', wifeT = 3, glance = null, glanceT = 2.5, wail = 0;
    let wipe = 0, wipeCD = 2, watched = ctx.persist.watched || 0, thought = false;   // 눈물 훔치기(보고 있는 동안) · 지켜봄 고리
    let inset = null;                                    // { id, t } 드러난 것을 크게 보여 준다
    const prog = ctx.persist.prog ||= {};                // 반쯤 한 손질은 다시 해도 남는다
    const mark = crest(MARK, 0), markArt = crestArt(MARK, 0);
    const markPx = []; for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) if (mark.getContext('2d').getImageData(x, y, 1, 1).data[3]) markPx.push([x, y]);
    markPx.sort((a, c) => ((a[0] * 7 + a[1] * 13) % 17) - ((c[0] * 7 + c[1] * 13) % 17));   // 한 점씩 고르게 드러나게
    const mud = []; for (let i = 0; i < 46; i++) mud.push([Math.random(), Math.random(), 0.3 + Math.random() * 0.7]);
    const say = (s, d = 2.6) => { msg = s; msgT = d; };
    const worryLeft = () => SPOTS.filter(s => s.worry && !found.includes(s.id));
    say('조문하는 척, 대청을 둘러본다. 곡소리에 귀를 기울여라.', 3);

    // ---- 손 (마우스) ----
    const toBuf = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW, (e.clientY - r.top) / r.height * BH]; };
    const spotAt = (x, y) => SPOTS.find(s => !found.includes(s.id) && inside(s, x, y)) || SPOTS.find(s => inside(s, x, y));
    cv.addEventListener('pointermove', e => {
      const p = toBuf(e);
      if (hold && hold.s.kind !== 'hold') hold.moved += Math.hypot(p[0] - hand[0], p[1] - hand[1]);
      hand = p; over = spotAt(...p);
    });
    cv.addEventListener('pointerdown', e => {
      if (ending || ctx.paused) return;
      const p = toBuf(e); hand = p;
      const s = spotAt(...p);
      if (!s || s.kind === 'watch') return;
      if (found.includes(s.id)) { say(`${s.name}: 이미 살폈다.`, 1.4); return; }
      cv.setPointerCapture?.(e.pointerId);
      hold = { s, moved: 0 }; ctx.sfx('brush');
    });
    const release = () => { hold = null; };
    cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
    ctx.onKey(k => { if (k === 'enter' && !ending) finish(); });
    const names = { bowl: '은그릇 밑 문양', door: '문지방의 연못 진흙', sleeve: '젖지 않은 소매' };
    const board = makeHud(ctx.root, {
      bars: [{ id: 'sus', label: '눈치' }], timer: true, hint: '처의 눈길과 곡소리가 숨긴 곳을 알려 준다',
      clues: { title: '핵심 단서', n: SPOTS.filter(s => s.key).length },
      end: { label: '수색을 마친다', key: 'Enter', onClick: () => { if (!ending && !ctx.paused) finish(); } }
    });
    ctx.cleanups.push(() => board.remove());

    function reveal(s) {
      hold = null;
      if (found.includes(s.id)) return;
      found.push(s.id);
      const tx = texts[s.id];
      if (tx?.effects) ctx.give(tx.effects);
      if (s.key) { ctx.sfx('chime'); inset = { id: s.id, t: 3.4 }; } else ctx.sfx('brush');
      say(tx?.text || s.name, s.key ? 3.4 : 2.6);
      if (s.worry) wail = 1;   // 들킨 것 같아 곡소리가 확 커진다
      if (SPOTS.filter(x => x.key).every(x => found.includes(x.id))) ending = { t: 3.6, res: 'auto' };
    }
    function finish(kicked) {
      if (ending && ending.res !== 'auto') return;
      ending = { t: kicked ? 2.6 : 0.8, kicked };
      if (kicked) { ctx.sfx('bad'); say('과양생이 처: 상중인 집에서 무얼 뒤지시오! 당장 나가시오!', 2.6); }
    }
    const grade = kicked => {
      ctx.persist.kicked = kicked;
      const keys = SPOTS.filter(s => s.key && found.includes(s.id)).length;
      return keys >= keyTotal ? (kicked ? 'good' : 'great') : keys >= keyTotal - 1 && !kicked ? 'good' : 'fail';
    };

    ctx.expose({
      get wife() { return wife; }, get wipe() { return wipe; }, get watched() { return watched; }, get sus() { return sus; }, get glance() { return glance; }, get wail() { return wail; }, get hold() { return hold; },
      get time() { return time; }, found, SPOTS, center,
      setHand(x, y) { hand = [x, y]; over = spotAt(x, y); }, grab(id) { const s = SPOTS.find(x => x.id === id); hold = { s, moved: 0 }; }, move(d) { if (hold) hold.moved += d; }, release,
      peek(id, p) { if (p == null) inset = { id, t: 99 }; else { prog[id] = p; hold = { s: SPOTS.find(x => x.id === id), moved: 0 }; } }   // 시험용: 확대 그림 보기
    });

    // 처음 따라 하기
    ctx.tip('처가 엎드릴 때 그릇을 눌러 끌어라', { at: [center(SPOTS[0])[0] * S, center(SPOTS[0])[1] * S - 28], until: () => !!hold || found.length > 0 });
    ctx.tip('처가 이쪽을 볼 땐 손을 떼고 기다려라', { at: [WX * S, HEAD.tip * S], until: () => wife === 'sob' || (wife === 'watch' && wipe > 0) || found.includes('sleeve') });
    ctx.tip('눈물을 훔칠 때 처 위에 손을 올려라', { at: [WX * S, HEAD.tip * S], until: () => watched > 0 || found.includes('sleeve') });
    ctx.tip('문지방 진흙은 좌우로 문질러라', { at: [center(SPOTS[1])[0] * S, center(SPOTS[1])[1] * S - 24], until: () => (prog.door || 0) > 0 || found.includes('door') });

    return ctx.loop(dt => {
      t += dt; msgT -= dt;
      if (inset) { inset.t -= dt; if (inset.t <= 0) inset = null; }
      if (ending) {
        ending.t -= dt; draw();
        return ending.t <= 0 ? grade(!!ending.kicked) : undefined;
      }
      time -= dt;

      // 처: watch(보는 중) → sob(흐느끼며 소매로 눈물을 훔침, 곧 숙임) → bow(엎드려 곡)
      wifeT -= dt;
      if (wifeT <= 0) {
        if (wife === 'bow') { wife = 'watch'; wifeT = (6 + Math.random() * 3) * (ctx.easy ? 0.8 : 1); glanceT = 1.2 + Math.random(); wipeCD = 1.2 + Math.random() * 1.8; }
        else if (wife === 'watch') { wife = 'sob'; wifeT = 1.1 * ctx.ease; wipe = 0; glance = null; ctx.sfx('sob'); }
        else { wife = 'bow'; wifeT = 2.6 * ctx.ease; glance = null; }
      }
      // 힐끔: 보고 있을 때 가끔 숨긴 곳 쪽으로 눈을 돌린다
      // 눈물 훔치기: 보고 있는 동안 한두 번, 소매로 눈가를 훔친다 (그동안은 힐끔 보지 않는다)
      if (wife === 'watch') {
        if (wipe > 0) { wipe -= dt; if (wipe <= 0) wipeCD = 2.8 + Math.random() * 1.5; }
        else if ((wipeCD -= dt) <= 0 && wifeT > 1.8) { wipe = 1.6 * (ctx.easy ? 1.3 : 1); glance = null; ctx.sfx('sob'); }
      }
      if (wife === 'watch' && wipe <= 0) {
        glanceT -= dt;
        if (glance) { glance.t -= dt; if (glance.t <= 0) { glance = null; glanceT = 1.6 + Math.random() * 1.4; } }
        else if (glanceT <= 0) {
          const w = worryLeft();
          if (w.length) {
            const keys = w.filter(s => s.key), pool = keys.length && Math.random() < 0.7 ? keys : w;   // 핵심 쪽을 더 자주 본다
            glance = { s: pool[Math.floor(Math.random() * pool.length)], t: (0.9 + 0.06 * wis) * (ctx.easy ? 1.3 : 1) };
          }
          else glanceT = 3;
        }
      }
      // 곡소리: 손이 숨긴 것에 다가갈수록 커지고 떨린다 (처가 손을 볼 수 있을 때만)
      let near = 0;
      for (const s of worryLeft()) { const [cx, cy] = center(s); near = Math.max(near, 1 - Math.hypot(cx - hand[0], (cy - hand[1]) * 1.2) / 80); }
      near = Math.max(0, near);
      const target = wife === 'watch' ? (wipe > 0 ? 0.25 : near) : wife === 'sob' ? 0.3 : 0.15;
      wail += (target - wail) * Math.min(1, dt * 4);

      // 눈물 훔치기를 지켜보기 (소매)
      // 처를 지켜보기: 손을 처 위에 두면 '지켜봄' 고리. 눈물을 훔치는 동안에만 차오른다
      if (over?.id === 'sleeve' && !found.includes('sleeve')) {
        if (!thought) { thought = true; say('강림: (곡소리는 저리 큰데… 눈가가 말라 있었지.)', 3); }
        if (wife === 'watch' && wipe > 0) {
          watched = Math.min(1, watched + dt / (1.0 / (1 + wis * 0.05)));
          ctx.persist.watched = watched;
          if (watched >= 1) reveal(SPOTS.find(s => s.id === 'sleeve'));
        }
      }
      // 만지기
      if (hold) {
        const s = hold.s, need = s.kind === 'tilt' ? 60 : s.kind === 'scrub' ? 170 : 0.7;
        const gain = s.kind === 'hold' ? dt / need : hold.moved / need;
        hold.moved = 0;
        prog[s.id] = Math.min(1, (prog[s.id] || 0) + gain * (1 + wis * 0.04));
        if (wife !== 'bow' && t > 2) {
          sus += (s.worry ? 42 : 18) * (wife === 'sob' ? 0.3 : 1) * dt / (ctx.intro ? 3 : 1);   // 입문: 눈치 오르는 속도 ⅓
          if (wife === 'watch' && Math.random() < dt * 2) say('과양생이 처: …무얼 하시오?', 1.2);
        }
        if (prog[s.id] >= 1) reveal(s);
      }
      // 숨긴 곳 위에 손을 오래 두고 있으면 처가 손을 노려본다
      if (wife === 'watch' && near > 0.78 && t > 2) sus += 5 * dt;
      sus = Math.max(0, sus - dt * 2);
      if (sus >= 100) finish(true);
      else if (time <= 0) { say('해가 졌다. 더는 머물 핑계가 없다.', 2); finish(); }
      draw();
    });

    // ---------- 그리기 ----------
    function draw() {
      if (A) return drawArt();
      room();
      const lights = [{ x: WX, y: 40, r: 130, i: 1.0, warm: 1 }, { x: 28, y: 104, r: 46, i: 0.7, warm: 1 }, { x: 300, y: 112, r: 52, i: 0.75 }, { x: 104, y: 132, r: 30, i: 0.45, warm: 1 }];
      lightPass(b, BW, BH, lights, lut, 0.3);
      // 등잔 불꽃 · 손 (빛 계산 뒤에 그려 또렷하게)
      b.fillStyle = C.flame; b.fillRect(WX, 37, 1, 3); b.fillStyle = C.flameW; b.fillRect(WX, 36, 1, 1);
      drawHand();
      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }

    // ---------- 그림 판 ----------
    function drawArt() {
      hi.setTransform(1, 0, 0, 1, 0, 0);
      hi.drawImage(art('bg_house'), 0, 12, 640, 336, 0, 0, 640, 336);   // 바탕(640×360)의 위 12줄은 서까래라 자른다
      artProps(); artBowl(); artWife();
      shadePass(hi, 640, 336, [
        { x: 320, y: 200, r: 240, i: 0.7, warm: 1 },              // 제상 촛불
        { x: 62, y: 222, r: 96, i: 0.5, warm: 1 },                // 부엌 불씨
        { x: 612, y: 230, r: 120, i: 0.42 }                       // 뒷문 저녁 빛
      ], 0.55);
      b = hi; hi.setTransform(1, 0, 0, 1, Math.round(hand[0]) * 1, Math.round(hand[1]) * 1); drawHand();   // 손은 그림과 같은 굵기(한 칸 = 화면 2픽셀) hi.setTransform(1, 0, 0, 1, 0, 0); b = lo;
      g.drawImage(hb, 0, 0, BW * S, BH * S);
      hud();
    }
    function H(c, x, y, w, h) { hi.fillStyle = c; hi.fillRect(Math.round(x), Math.round(y), w, h); }   // 두 배 판 좌표 (return 뒤라 함수 선언으로)
    // ---- 그림 판 소품 (임시 네모 대신 윤곽 · 빛 · 그늘을 넣은 낱장. 한 번만 만든다) ----
    function pix(w, h, fn) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const q = c.getContext('2d'), im = q.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const col = fn(x, y); if (!col) continue; const i = (y * w + x) * 4, v = parseInt(col.slice(1), 16); d[i] = v >> 16; d[i + 1] = (v >> 8) & 255; d[i + 2] = v & 255; d[i + 3] = 255; }
      q.putImageData(im, 0, 0); return c;
    }
    function nz2(x, y) { return (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100 / 100; }
    var PROP;
    function makeProps() {
      // 홍패: 나무 액자 · 한지 · 세로 글줄 · 붉은 도장
      const cert = k => pix(32, 22, (x, y) => {
        if (y < 2) return x === 15 || x === 16 ? '#3a2418' : null;                       // 거는 끈
        const yy = y - 2;
        if (x === 0 || x === 31 || yy === 0 || yy === 19) return '#1e120c';
        if (x === 1 || yy === 1) return '#7a5234';
        if (x === 30 || yy === 18) return '#3a2418';
        if (x < 3 || x > 28 || yy < 3 || yy > 16) return '#5a3a22';
        if (x >= 5 && x <= 8 && yy >= 11 && yy <= 14) return x === 5 || yy === 14 ? '#7a1c12' : '#b23a26';   // 도장
        const col = (x - 11) % 4 === 0 && x >= 11 && x <= 26, len = 4 + Math.floor(nz2(x, k) * 9);
        if (col && yy >= 4 && yy < 4 + len && nz2(x, yy + k) > 0.18) return '#3a2e26';
        return yy < 6 ? '#e8dcc0' : nz2(x, yy) < 0.08 ? '#cbbd9e' : '#dfd2b4';
      });
      // 위패: 둥근 머리 · 옻칠 몸 · 가운데 흰 글자판 · 받침
      const tablet = hh => pix(11, hh + 4, (x, y) => {
        if (y >= hh) return y === hh ? '#7a5234' : y === hh + 3 ? '#140c08' : '#3a2418';   // 받침
        if (x === 0 || x === 10) return null;
        const top = y < 3 && (x - 5) ** 2 + (3 - y) ** 2 * 3 > 16; if (top) return null;
        if (x === 1 || x === 9 || y === 0 && x !== 5) return '#140c08';
        if (x >= 4 && x <= 6 && y >= 3 && y <= hh - 3) return x === 5 && y % 2 === 1 && y > 3 ? '#4a3a2a' : '#e2d6bc';
        return x === 2 ? '#5a3a22' : '#2a1810';
      });
      // 반닫이 틈에 삐져나온 쪽빛 비단 자락 (주름 · 윤)
      const silk = pix(10, 15, (x, y) => {
        const w = Math.round(3 + y * 0.35), cx = 4 + Math.round(Math.sin(y * 0.5));
        if (Math.abs(x - cx) > w / 2 + 0.5) return null;
        if (Math.abs(x - cx) > w / 2 - 0.5) return '#141c34';
        const band = (x + y * 0.6) % 5; return band < 1 ? '#8fa0c8' : band < 2.2 ? '#4f5f8a' : band < 4 ? '#2f3a5c' : '#1e2a4a';
      });
      // 문지방 진흙 덩이 (위는 마른 빛, 아래는 그늘)
      const clump = s => pix(9, 7, (x, y) => {
        const r = 3.2 + nz2(x + s, y) * 1.1; if ((x - 4) ** 2 / (r * r) + (y - 3.5) ** 2 / ((r * 0.75) ** 2) > 1) return null;
        return y <= 1 ? '#8a6a48' : y >= 5 ? '#3a2416' : nz2(x * 3 + s, y) < 0.2 ? '#4a3020' : '#6a4a30';
      });
      PROP = { certs: [0, 1, 2].map(k => cert(k * 7)), tab: { 14: tablet(14), 18: tablet(18) }, silk, clumps: [0, 1, 2, 3].map(k => clump(k * 11)) };
    }
    // 시트의 i 번째 칸을 투명한 둘레를 잘라 낸 낱장으로 (한 번만)
    function trim(name, n, i) {
      const im = art(name), w = im.naturalWidth / n, h = im.naturalHeight;
      const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d');
      q.drawImage(im, i * w, 0, w, h, 0, 0, w, h);
      const d = q.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x1 < 0) return c;
      const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0); return o;
    }
    var GP;
    function gemProps() {
      if (GP !== undefined) return GP;
      if (!artReady('house_props', 'house_mud')) return null;
      return (GP = { cert: trim('house_props', 4, 0), tab: trim('house_props', 4, 1), silk: trim('house_props', 4, 2), mud: [trim('house_mud', 3, 0), trim('house_mud', 3, 2)] });
    }
    function artProps() {
      const gp = gemProps();
      if (gp) {   // Gemini 소품: 자리 · 크기는 예전 코드 소품과 같게 맞춘다
        for (let i = 0; i < 3; i++) hi.drawImage(gp.cert, 263 + i * 40, 103, 34, 26);
        hi.drawImage(gp.tab, 300, 214 - 30, 40, 30);
        if (!found.includes('silk')) hi.drawImage(gp.silk, 427, 206, 18, 13);
        const scraped = prog.door || 0;
        mud.forEach(([u, v, a], k) => { if (a > scraped) hi.drawImage(gp.mud[k % 2], 582 + Math.floor(u * 48), 268 + Math.floor(v * 10), 13, 9); });
        if (found.includes('stove')) H(C.paperD, 62, 222, 2, 6);
        return;
      }
      if (!PROP) makeProps();
      for (let i = 0; i < 3; i++) hi.drawImage(PROP.certs[i], 264 + i * 40, 106);          // 홍패 세 장 (병풍 위 돌벽)
      for (const [x, hh] of [[303, 14], [315, 18], [327, 14]]) hi.drawImage(PROP.tab[hh], x, 214 - hh);   // 위패 셋 (가운데가 맏이)
      if (!found.includes('silk')) hi.drawImage(PROP.silk, 431, 205);                       // 반닫이 틈의 비단 자락
      const scraped = prog.door || 0;                                                        // 뒷문 문지방 진흙 (긁을수록 걷힌다)
      mud.forEach(([u, v, a], k) => { if (a > scraped) hi.drawImage(PROP.clumps[k % 4], 584 + Math.floor(u * 48), 270 + Math.floor(v * 10)); });
      if (found.includes('stove')) H(C.paperD, 62, 222, 2, 6);
    }
    function artBowl() {
      // 은그릇 (작은 상 위). 끌면 기운다
      const tl = hold?.s.id === 'bowl' ? Math.min(1, (prog.bowl || 0) + 0.3) : 0;
      hi.save(); hi.translate(222, 220); hi.rotate(-tl * 0.35); hi.translate(0, -tl * 6);
      cell(hi, 'props', 12, 0, -15, 2); hi.restore();
    }
    function artWife() {
      const x = WX * 2 - 16, y = FYA * 2;
      if (wife === 'bow') { cell(hi, 'cast', 8, 1, x, y - (Math.sin(t * 9) > 0.5 ? 1 : 0)); return; }
      const dy = wife === 'sob' && Math.sin(t * 16) > 0 ? -2 : 0, top = y - 65 + dy;
      cell(hi, 'cast', 8, 0, x, y + dy);
      if (wife === 'watch' && wipe > 0) {
        // 소매로 눈가를 훔친다
        H('#efe8dc', x + 12, top + 30, 15, 6); H(C.paperD, x + 12, top + 35, 15, 1); H('#efe8dc', x + 22, top + 36, 6, 12);
      } else if (wife === 'watch') {
        // 눈을 뜨고 본다. 힐끔 볼 때는 눈동자가 그쪽으로 몰린다
        const look = glance ? center(glance.s) : wail > 0.55 ? hand : null;
        const gx = look ? Math.max(-1, Math.min(1, Math.round((look[0] - WX) / 30))) : 0;
        for (const ex of [x + 16, x + 21]) { H(C.paper, ex, top + 32, 3, 2); H(C.ink, ex + 1 + gx, top + 32, 1, 2); }
      }
    }

    function room() {
      // 뒤 벽 · 기둥 · 들보
      b.fillStyle = C.wall; b.fillRect(0, 0, BW, BH);
      for (let x = 0; x < BW; x += 2) { b.fillStyle = x % 6 ? C.wall : C.wallL; b.fillRect(x, 14, 1, 80); }
      b.fillStyle = C.beam; b.fillRect(0, 8, BW, 6); b.fillStyle = C.beamL; b.fillRect(0, 8, BW, 1);
      for (const x of [56, 264]) { b.fillStyle = C.beam; b.fillRect(x, 8, 6, 120); b.fillStyle = C.beamL; b.fillRect(x, 8, 1, 120); }
      // 마루 (널빤지)
      b.fillStyle = C.floor; b.fillRect(0, 94, BW, BH - 94);
      for (let y = 98; y < BH; y += 7) { b.fillStyle = C.floorD; b.fillRect(0, y, BW, 1); }
      for (let x = 0; x < BW; x += 40) { b.fillStyle = C.floorL; b.fillRect(x + ((x / 40) % 2) * 20, 95, 1, BH); }
      // 부엌 (왼쪽 문 너머 아궁이 불씨)
      b.fillStyle = C.dark; b.fillRect(6, 30, 44, 98);
      b.fillStyle = C.beamD; b.fillRect(10, 100, 36, 24);
      b.fillStyle = C.ink; b.fillRect(20, 110, 16, 10);
      b.fillStyle = C.ember; b.fillRect(23, 116, 2, 2); b.fillRect(29, 117, 3, 1); b.fillStyle = C.ash; b.fillRect(21, 119, 14, 1);
      if (found.includes('stove')) { b.fillStyle = C.paperD; b.fillRect(26, 114, 1, 4); }
      // 홍패 세 장
      for (let i = 0; i < 3; i++) {
        const x = 116 + i * 32;
        b.fillStyle = C.beamD; b.fillRect(x, 22, 26, 22); b.fillStyle = C.paper; b.fillRect(x + 2, 24, 22, 18);
        for (let y = 27; y < 40; y += 3) { b.fillStyle = C.paperD; b.fillRect(x + 5, y, 16, 1); }
        b.fillStyle = C.red; b.fillRect(x + 17, 37, 3, 3);
      }
      // 제사상 · 위패 셋 · 등잔
      b.fillStyle = C.beam; b.fillRect(134, 68, 52, 4); b.fillStyle = C.beamD; b.fillRect(136, 72, 3, 22); b.fillRect(181, 72, 3, 22);
      for (let i = 0; i < 3; i++) { const x = 138 + i * 16; if (i === 1) continue; b.fillStyle = C.beamD; b.fillRect(x + 4, 52, 8, 16); b.fillStyle = C.paper; b.fillRect(x + 6, 54, 4, 12); }
      b.fillStyle = C.beamD; b.fillRect(155, 54, 10, 14); b.fillStyle = C.paper; b.fillRect(158, 56, 4, 10);
      b.fillStyle = C.beamD; b.fillRect(WX - 1, 40, 3, 12); b.fillStyle = C.beamL; b.fillRect(WX - 3, 40, 7, 1);
      // 장롱 (비단 자락이 문틈에)
      b.fillStyle = C.beam; b.fillRect(226, 48, 36, 80); b.fillStyle = C.beamD; b.fillRect(243, 52, 2, 72);
      b.fillStyle = C.beamL; b.fillRect(226, 48, 36, 2);
      for (const y of [70, 104]) { b.fillStyle = C.gold; b.fillRect(240, y, 2, 2); b.fillRect(246, y, 2, 2); }
      if (!found.includes('silk')) { b.fillStyle = C.silk; b.fillRect(244, 96, 5, 8); b.fillStyle = C.silkL; b.fillRect(245, 97, 2, 6); }
      // 뒷문 (오른쪽) · 문지방 진흙
      b.fillStyle = C.beamD; b.fillRect(284, 40, 32, 88);
      b.fillStyle = '#2f3a5c'; b.fillRect(288, 44, 24, 82); b.fillStyle = '#4f5f8a'; b.fillRect(288, 44, 24, 30);   // 문 밖 저녁 하늘
      b.fillStyle = '#1c1a28'; b.fillRect(288, 96, 24, 30);
      b.fillStyle = C.beamL; b.fillRect(282, 128, 36, 6); b.fillStyle = C.beam; b.fillRect(282, 132, 36, 2);
      const scraped = prog.door || 0;
      mud.forEach(([u, v, a]) => { if (a > scraped) { b.fillStyle = a > 0.65 ? C.mud : '#4a3a22'; b.fillRect(283 + Math.floor(u * 32), 124 + Math.floor(v * 7), 3, 2); } });
      // 소반 · 은그릇
      b.fillStyle = C.beamL; b.fillRect(88, 136, 30, 2); b.fillStyle = C.beam; b.fillRect(88, 138, 30, 2); b.fillStyle = C.beamD; b.fillRect(91, 140, 3, 6); b.fillRect(112, 140, 3, 6);
      const tl = hold?.s.id === 'bowl' ? Math.round(Math.min(1, (prog.bowl || 0) + 0.3) * 4) : 0;
      b.fillStyle = C.silverD; b.fillRect(95, 129 - tl, 16, 7); b.fillRect(99, 136 - tl, 8, 1);
      b.fillStyle = C.silver; b.fillRect(94, 128 - tl, 18, 2); b.fillRect(96, 130 - tl, 14, 2);
      b.fillStyle = '#fbe7a5'; b.fillRect(97, 130 - tl, 4, 1);
      // 과양생이 처
      drawWife();
    }

    function drawWife() {
      const x = WX; let y = FY;
      const R = (c, xx, yy, w, h) => { b.fillStyle = c; b.fillRect(Math.round(xx), Math.round(yy), w, h); };
      if (wife === 'bow') {
        // 엎드려 곡한다: 둥근 등이 들썩이고, 머리는 바닥 가까이
        const sh = Math.sin(t * 9) > 0.5 ? 1 : 0;
        R(C.paperD, x - 30, y - 22, 60, 22); R(C.paper, x - 28, y - 30 - sh, 56, 22); R(C.paper, x - 22, y - 36 - sh, 44, 8);
        R(C.paperD, x - 22, y - 36 - sh, 44, 1); for (let i = -20; i < 22; i += 6) R(C.paperD, x + i, y - 32 - sh, 1, 10);
        R(C.hemp, x - 24, y - 26 - sh, 48, 2);
        R(C.paper, x - 30, y - 6, 14, 6); R(C.paper, x + 16, y - 6, 14, 6); R(C.skin, x - 18, y - 4, 4, 3); R(C.skin, x + 14, y - 4, 4, 3);
        R(C.hair, x - 8, y - 16, 16, 10); R(C.hemp, x - 9, y - 14, 18, 2);
        return;
      }
      // 무릎 꿇고 앉은 몸 (삼베 상복). 흐느낄 때(엎드리기 직전)는 어깨가 들썩인다
      if (wife === 'sob' && Math.sin(t * 16) > 0) y -= 1;
      R(C.paperD, x - 30, y - 18, 60, 18); R(C.paper, x - 28, y - 22, 56, 18);
      for (let i = -24; i < 26; i += 7) R(C.paperD, x + i, y - 20, 1, 16);
      R(C.paper, x - 16, y - 46, 32, 26); R(C.paperD, x - 16, y - 46, 1, 26); R(C.paperD, x + 15, y - 46, 1, 26);
      R(C.paperD, x, y - 44, 1, 12);   // 옷깃
      R(C.hemp, x - 16, y - 34, 32, 2);   // 삼베 띠
      // 고개 (힐끔 볼 때 그쪽으로 돈다)
      let gx = 0;
      const look = glance ? center(glance.s) : wail > 0.55 ? hand : null;
      if (look) gx = Math.max(-1, Math.min(1, Math.round((look[0] - x) / 30)));
      const hx = x - 7 + gx * 2;
      R(C.hair, hx - 2, y - 68, 18, 6); R(C.hair, hx - 2, y - 62, 3, 12); R(C.hair, hx + 13, y - 62, 3, 12); R(C.hair, hx + 3, y - 71, 8, 3);
      R(C.skin, hx + 1, y - 62, 12, 14); R(C.skin, hx + 4, y - 48, 6, 2);
      R(C.hemp, hx - 3, y - 65, 20, 2);   // 수질 (짚 머리띠)
      // 눈 (흰자 + 눈동자: 힐끔 보면 눈동자가 한쪽으로 몰린다) · 입
      for (const ex of [hx + 3, hx + 8]) { R(C.paper, ex, y - 57, 3, 2); R(C.ink, ex + 1 + gx, y - 57, 1, 2); }
      R(C.ink, hx + 3, y - 59, 3, 1); R(C.ink, hx + 8, y - 59, 3, 1);
      const open = wail > 0.5 && Math.sin(t * 7) > -0.3 ? 3 : 1;
      R(C.redD, hx + 5, y - 52, 4, open);
      if (wife === 'watch' && wipe > 0) {
        // 소매로 눈물을 훔친다 (오른팔을 들어 눈가를 가림)
        R(C.paper, hx + 6, y - 60, 16, 8); R(C.paperD, hx + 6, y - 53, 16, 1); R(C.paper, x + 10, y - 52, 8, 18);
        R(C.paper, x - 20, y - 30, 16, 7);
      } else {
        // 두 손을 무릎에 모았다
        R(C.paper, x - 20, y - 30, 40, 8); R(C.paperD, x - 20, y - 23, 40, 1); R(C.skin, x - 4, y - 28, 8, 4);
      }
    }

    function drawHand() {
      const [x, y] = hand.map(Math.round);
      const grip = !!hold, hot = over && !found.includes(over.id);
      const H = (c, xx, yy, w, h) => { b.fillStyle = c; b.fillRect(x + xx, y + yy, w, h); };
      // 강림의 손 (검은 소맷부리 + 살빛 손가락)
      H(C.ink, -1, -1, 7, 8);
      H(C.skin, 0, 0, 5, 6);
      if (grip) { H(C.skin, 0, -1, 5, 1); H(C.paperD, 1, 2, 3, 1); }
      else { H(C.skin, 1, -3, 1, 3); H(C.skin, 3, -3, 1, 3); }
      H(C.dark, -1, 6, 7, 3);
      if (hot && !grip) { b.fillStyle = C.gold; b.fillRect(x - 2, y + 9, 9, 1); }
    }

    function hud() {
      // 처의 시선 (힐끔): 눈에서 그곳으로 흐린 점선
      if (glance) {
        const [tx, ty] = center(glance.s);
        g.save(); g.globalAlpha = 0.6 * Math.min(1, glance.t * 3); g.strokeStyle = '#f0b358'; g.lineWidth = 3; g.setLineDash([4, 10]);
        g.beginPath(); g.moveTo(WX * S, HEAD.eye * S); g.lineTo(tx * S, ty * S); g.stroke();
        g.setLineDash([]); g.beginPath(); g.arc(tx * S, ty * S, 18 + Math.sin(t * 10) * 3, 0, Math.PI * 2); g.stroke(); g.restore();
      }
      // 곡소리 (손이 다가가면 커지고 떨린다)
      {
        const big = wife === 'bow' ? 0.35 : wail;
        const sz = Math.round(16 + big * 16), sh = big > 0.45 ? (Math.random() - 0.5) * big * 8 : 0;
        const word = wife === 'sob' ? '흐윽… 흐으윽…' : wipe > 0 && wife === 'watch' ? '흑… (소매로 눈가를 훔친다)' : wife === 'bow' ? '아이고… 아이고…' : big > 0.7 ? '아이고오—! 아이고오—!' : big > 0.4 ? '아이고— 아이고—' : '아이고…';
        g.font = font(sz); g.textAlign = 'center';
        g.fillStyle = 'rgba(7,6,10,.6)'; const w = g.measureText(word).width + 26; g.fillRect(WX * S - w / 2 + sh, HEAD.wail * S - sz - 6, w, sz + 18);
        g.fillStyle = big > 0.7 ? '#f0b358' : '#ece4d0'; g.fillText(word, WX * S + sh, HEAD.wail * S + 2);
        g.textAlign = 'left';
      }
      // 지켜봄 고리 (처 위에 손을 두었을 때)
      if (over?.id === 'sleeve' && !found.includes('sleeve') && !ending) {
        const cx = hand[0] * S + 4, cy = hand[1] * S + 60, live = wife === 'watch' && wipe > 0;
        g.lineWidth = 5; g.strokeStyle = 'rgba(42,40,56,.9)'; g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = live ? '#f0b358' : '#7f6f68'; g.beginPath(); g.arc(cx, cy, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * watched); g.stroke();
        g.font = font(15); const lb = live ? '지켜본다…' : '지금은 아니다', lw = g.measureText(lb).width + 14;
        const lx = cx + 22 + lw > g.canvas.width - 8 ? cx - 22 - lw : cx + 22;   // 12-21: 오른쪽 끝에서 잘리지 않게 손 왼쪽으로
        g.fillStyle = 'rgba(7,6,10,.85)'; g.fillRect(lx, cy - 13, lw, 26);
        g.fillStyle = live ? '#f0b358' : '#c8c1c4'; g.fillText(lb, lx + 7, cy + 6);
      }
      // 손이 닿은 곳 이름
      if (over && !ending) {
        const lbl = found.includes(over.id) ? `${over.name} (살핌)` : over.kind === 'watch' ? '과양생이 처를 지켜본다' : over.name;
        g.font = font(16); const w = g.measureText(lbl).width + 18;
        const lx = hand[0] * S + 30 + w > g.canvas.width - 8 ? hand[0] * S - 12 - w : hand[0] * S + 30;   // 12-21: 오른쪽 끝에서 잘리지 않게 손 왼쪽으로
        g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(lx, hand[1] * S - 34, w, 28);
        g.fillStyle = '#ece4d0'; g.fillText(lbl, lx + 9, hand[1] * S - 14);
      }
      // 상태 · 눈치 · 시간 · 단서 · 자막은 공통 정보판(hud.js)이 맡는다
      board.set({
        status: wife === 'watch' ? (wipe > 0 ? ['처가 눈가를 훔친다 — 처를 지켜보라', 'hot'] : ['처가 이쪽을 본다 — 지금은 들킨다', 'warn'])
          : wife === 'sob' ? ['어깨를 들썩인다 — 곧 엎드린다', 'hot'] : ['처가 엎드려 곡한다 — 단서를 찾아라', 'calm'],
        bars: { sus: sus / 100 }, time,
        clues: SPOTS.filter(s => s.key).map(s => (found.includes(s.id) ? names[s.id] : null)),
        say: msgT > 0 && !ctx.demo ? msg : ''
      });
      if (hold) {
        const s = hold.s, how = s.kind === 'tilt' ? '끌어서 기울인다' : s.kind === 'scrub' ? '좌우로 문질러 긁어낸다' : '살펴본다';
        const txt = `${how}  ${Math.round((prog[s.id] || 0) * 100)}%`;
        g.font = font(16); const w = g.measureText(txt).width + 18;
        g.fillStyle = 'rgba(107,31,36,.9)'; g.fillRect(hand[0] * S + 30, hand[1] * S + 4, w, 28);
        g.fillStyle = '#ece4d0'; g.fillText(txt, hand[0] * S + 39, hand[1] * S + 24);
      }
      // 손 밑 가까이 보기 (만지는 동안 · 드러난 뒤)
      const id = inset?.id || (hold && (hold.s.id === 'bowl' || hold.s.id === 'door') ? hold.s.id : null);
      if (id) closeUp(id, inset ? 1 : (prog[id] || 0));
    }

    // Gemini 확대 그림. 은그릇 바닥 문양은 명부 판과 같아야 하므로 코드가 얹는다 · 진흙은 덩이 그림을 덮었다가 긁은 만큼 걷는다
    function gemClose(id, p, VX, VY, VW, VH) {
      g.imageSmoothingEnabled = false;
      if (id === 'bowl') {
        // 기울이기 (12-20 바꿈): 그릇을 기울여 엎으면 바깥 밑바닥(굽 안)이 드러나고, 등잔 빛이 지나간 자리에 새긴 문양이 보인다.
        // 문양은 명부 판과 같아야 하므로 코드가 얹는다(house_bowl_base 그림의 굽 안은 비워 두었다).
        const k = Math.min(1, p), tip = Math.min(1, k / 0.35), rev = Math.max(0, (k - 0.35) / 0.65);
        g.fillStyle = '#efe6d2'; g.fillRect(VX, VY, VW, VH);
        if (tip < 1) {   // 바로 놓인 그릇이 기울며 사라진다
          const cx = VX + VW * 0.5, cy = VY + VH * 0.555;
          g.save(); g.globalAlpha = 1 - tip; g.translate(cx, cy); g.rotate(-0.5 * tip);
          g.drawImage(art('house_bowl'), -VW * 0.5 * 1.08, -VH * 0.555 * 1.08, VW * 1.08, VH * 1.08); g.restore();
        }
        if (tip > 0) {   // 엎은 그릇: 굽 안이 보인다
          g.save(); g.globalAlpha = tip; g.imageSmoothingEnabled = true;
          g.drawImage(art('house_bowl_base'), 181, 228, 400, 301, VX, VY, VW, VH);
          const fx = VX + VW * 0.524, fy = VY + VH * 0.49, cs = VW * 0.1;   // 굽 안 가운데 · 문양 크기
          if (rev > 0) {
            g.save(); g.translate(fx, fy); g.rotate(0.7); g.scale(0.78, 1);   // 굽 바닥면이 오른쪽 아래를 향해 눌린 모양
            g.beginPath(); g.arc(0, 0, cs * 1.15, 0, 7); g.clip();
            const band = cs * 0.7, bx = -cs - band + (2 * cs + band * 2) * rev;   // 빛 띠 (왼쪽 → 오른쪽)
            g.save(); g.beginPath(); g.rect(-cs, -cs, Math.max(0, bx + band * 0.4 + cs), cs * 2); g.clip();
            g.imageSmoothingEnabled = false; g.globalAlpha = tip * 0.85; g.drawImage(markArt, -cs, -cs, cs * 2, cs * 2); g.restore();
            if (rev < 1) {
              const gr = g.createLinearGradient(bx - band, 0, bx + band, 0);
              gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(0.5, 'rgba(255,240,200,.6)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
              g.globalCompositeOperation = 'lighter'; g.fillStyle = gr;
              g.fillRect(bx - band, -cs * 1.3, band * 2, cs * 2.6); g.globalCompositeOperation = 'source-over';
            }
            g.restore();
          }
          g.restore();
        }
      } else if (id === 'door') {
        g.drawImage(art('house_door'), VX, VY, VW, VH);
        const gp = gemProps();
        mud.forEach(([u, v, a], k) => {
          if (a <= p) return;
          const m = gp.mud[k % 2], sc = 1.1 + a * 0.6, w = m.width * sc, h = m.height * sc;
          g.drawImage(m, VX + u * (VW - 20) - w / 2 + 10, VY + v * (VH - 16) - h / 2 + 8, w, h);
        });
      } else g.drawImage(art('house_sleeve'), VX, VY, VW, VH);
    }

    // 드러난 것을 크게: 한지 액자 안에 그린 그림 (임시 도형 대신)
    function closeUp(id, p) {
      const X = 920, Y = 130, W = 320, H = 300, cx = X + W / 2;
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 4; g.fillStyle = '#000'; g.fillRect(X, Y, W, H); g.restore();
      paper(g, X, Y, W, H, 0.03); g.strokeStyle = '#1d1a16'; g.lineWidth = 3; g.strokeRect(X, Y, W, H);
      const VX = X + 18, VY = Y + 18, VW = W - 36, VH = 214;                                  // 그림 칸
      g.save(); g.beginPath(); g.rect(VX, VY, VW, VH); g.clip();
      if (artReady('house_bowl', 'house_bowl_base', 'house_door', 'house_sleeve', 'house_mud')) gemClose(id, p, VX, VY, VW, VH);
      else if (id === 'bowl') {
        // 은그릇 속: 테두리 금속 빛 · 안쪽 그늘 · 바닥에 문양이 가운데부터 드러난다
        g.fillStyle = '#2a2420'; g.fillRect(VX, VY, VW, VH);
        const cy = VY + VH / 2 + 4, rx = 128, ry = 30 + p * 68;
        let gr = g.createLinearGradient(cx - rx, 0, cx + rx, 0); gr.addColorStop(0, '#6e767c'); gr.addColorStop(0.3, '#e8eef0'); gr.addColorStop(0.55, '#a8b0b6'); gr.addColorStop(1, '#5a6268');
        g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry + 10, 0, 0, 7); g.fill();
        gr = g.createRadialGradient(cx - 30, cy - ry * 0.5, 10, cx, cy, rx); gr.addColorStop(0, '#dfe5e8'); gr.addColorStop(0.6, '#9aa2a8'); gr.addColorStop(1, '#4a5258');
        g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy + 4, rx - 12, ry, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, rx - 4, ry + 6, 0, Math.PI * 1.08, Math.PI * 1.55); g.stroke();
        const k = Math.max(0, (p - 0.15) / 0.85);
        if (k > 0) {   // 문양: 은그릇 밑바닥에 찍힌 붉은 도장 무늬 (명부의 문양과 같은 그림)
          const sz = 128, sy = ry / 98;
          g.save(); g.translate(cx, cy + 4); g.scale(1, sy);
          g.beginPath(); g.arc(0, 0, sz * 0.75 * k, 0, 7); g.clip();
          g.imageSmoothingEnabled = false; g.globalAlpha = 0.95; g.drawImage(markArt, -sz / 2, -sz / 2, sz, sz); g.restore();
        }
      } else if (id === 'door') {
        // 뒷문 문지방: 나뭇결 · 마른 진흙 덩이 · 진흙을 걷으면 연못 물풀과 개구리밥
        let gr = g.createLinearGradient(0, VY, 0, VY + VH); gr.addColorStop(0, '#7a5638'); gr.addColorStop(1, '#4a3020');
        g.fillStyle = gr; g.fillRect(VX, VY, VW, VH);
        g.strokeStyle = 'rgba(30,18,10,.45)'; g.lineWidth = 1.5;
        for (let i = 0; i < 9; i++) { const y = VY + 14 + i * 24; g.beginPath(); g.moveTo(VX, y); for (let x = 0; x <= VW; x += 16) g.lineTo(VX + x, y + Math.sin(x * 0.05 + i) * 3); g.stroke(); }
        // 물풀: 줄기에 어긋나게 붙은 잎
        const weed = (x0, y0, len, bend, sw) => {
          g.strokeStyle = '#2e4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0);
          const pts = []; for (let t = 0; t <= 1.001; t += 0.1) { const x = x0 + Math.sin(t * 2.4 + sw) * bend * t, y = y0 - len * t; pts.push([x, y]); g.lineTo(x, y); } g.stroke();
          pts.forEach(([x, y], i) => { if (i % 2 || !i) return; const s2 = i % 4 ? 1 : -1; g.fillStyle = i % 4 ? '#5e8a4a' : '#4a7040'; g.beginPath(); g.ellipse(x + s2 * 7, y + 2, 8, 3, s2 * -0.6, 0, 7); g.fill(); });
        };
        weed(VX + 60, VY + VH - 10, 150, 30, 0); weed(VX + 140, VY + VH - 6, 170, -24, 1.4); weed(VX + 220, VY + VH - 12, 140, 26, 2.6);
        for (let i = 0; i < 14; i++) { const x = VX + 20 + nz2(i, 3) * (VW - 40), y = VY + 20 + nz2(i, 9) * (VH - 40); g.fillStyle = '#8aae5a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = '#b8d080'; g.fillRect(x - 2, y - 2, 2, 2); }
        // 마른 진흙 (긁은 만큼 걷힌다): 덩이마다 위는 밝고 아래는 그늘, 갈라진 금
        mud.forEach(([u, v, a]) => {
          if (a <= p) return;
          const x = VX + 10 + u * (VW - 20), y = VY + 10 + v * (VH - 20), r = 20 + a * 14;
          g.fillStyle = '#5a3a24'; g.beginPath(); g.ellipse(x, y + 3, r, r * 0.7, 0, 0, 7); g.fill();
          g.fillStyle = a > 0.65 ? '#7a5636' : '#6a4a2e'; g.beginPath(); g.ellipse(x, y, r * 0.92, r * 0.62, 0, 0, 7); g.fill();
          g.fillStyle = 'rgba(200,170,120,.35)'; g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.18, 0, 0, 7); g.fill();
          g.strokeStyle = 'rgba(40,24,14,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - r * 0.5, y); g.lineTo(x, y + r * 0.15); g.lineTo(x + r * 0.4, y - r * 0.2); g.stroke();
        });
      } else if (id === 'sleeve') {
        // 상복 소매 끝: 굵은 삼베 올 · 주름 그늘 · 감친 솔기. 젖은 얼룩이 없다
        g.fillStyle = '#d8ccb0'; g.fillRect(VX, VY, VW, VH);
        for (let y = VY; y < VY + VH; y += 4) { g.fillStyle = 'rgba(120,100,70,.22)'; g.fillRect(VX, y, VW, 1.5); }
        for (let x = VX; x < VX + VW; x += 4) { g.fillStyle = 'rgba(120,100,70,.16)'; g.fillRect(x, VY, 1.5, VH); }
        for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(90,70,40,.25)'; g.fillRect(VX + nz2(i, 5) * VW, VY + nz2(i, 7) * VH, 6, 1.5); }   // 올 굵기 차이
        for (const fx of [0.3, 0.62, 0.85]) { const gr = g.createLinearGradient(VX + VW * fx - 18, 0, VX + VW * fx + 18, 0); gr.addColorStop(0, 'rgba(60,45,25,0)'); gr.addColorStop(0.5, 'rgba(60,45,25,.28)'); gr.addColorStop(1, 'rgba(255,250,230,.18)'); g.fillStyle = gr; g.fillRect(VX + VW * fx - 18, VY, 36, VH); }
        g.fillStyle = '#b8a888'; g.fillRect(VX, VY + VH - 34, VW, 6);
        g.strokeStyle = '#6a5a40'; g.lineWidth = 1.5; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(VX, VY + VH - 40); g.lineTo(VX + VW, VY + VH - 40); g.stroke(); g.setLineDash([]);
      }
      g.restore();
      g.strokeStyle = '#1d1a16'; g.lineWidth = 2; g.strokeRect(VX, VY, VW, VH);
      g.font = font(16); g.textAlign = 'center';
      const cap = id === 'bowl' ? (p >= 1 ? ['바다 건너 큰 집안의 문양 — 기억해 두자', '#a3291b'] : ['그릇을 기울인다…', '#4a443c'])
        : id === 'door' ? (p >= 1 ? ['진흙 속에 연못 물풀 — 밤마다 연못에?', '#a3291b'] : ['진흙을 긁어낸다…', '#4a443c'])
        : ['눈물을 훔친 소매 끝이 보송하다', '#a3291b'];
      g.fillStyle = cap[1]; g.fillText(cap[0], cx, Y + H - 38);
      g.textAlign = 'left';
    }
  }
};
