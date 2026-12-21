// ⑨' 마지막 포박 (도트 · 옆모습 · 밤): 오랏줄의 팽팽함을 지키며 염라대왕을 끌어온다
// Space 하나: 누르고 있으면 감고, 떼면 풀어 준다. 바늘이 금빛 칸에 있을 때만 염라가 끌려온다.
// 너무 느슨하면 염라가 팔을 빼내고(풀림), 너무 팽팽하면 올이 터진다(끊어짐). 규칙은 줄의 모양이 보여 준다.
// 염라의 몸짓(젖히기 · 숨 고르기 · 비틀기)은 글이 아니라 몸으로 미리 보인다.
// 대성공은 빨리가 아니라 '욕심 없이': 한 번도 빨간 칸까지 당기지 않고 끌어오면.
import { makeCanvas, isTouch } from '../minigame.js';
import { paletteLUT, lightPass, art, artReady, cell, shadePass } from './pixel.js';
import { makeHud } from './hud.js';
import { paper, talk } from './ink.js';
import { keep, text } from './keep.js';

// 그림 판: 들판 · 돌담 배경(밤을 씌운다) · 염라 · 귀졸 · 이원사자 · 강림
const ARTS = ['bg_tug', 'cast', 'gangrim_side'];
ARTS.forEach(n => art(n));
const HINT = { pc: 'Space 를 누르고 있으면 감고, 떼면 풀어 준다', m: '‘감기’를 누르고 있으면 감고, 떼면 풀어 준다' };

const BW = 320, BH = 168, S = 4, ROAD = 134;
const C = {
  sky: '#1c1a28', skyR: '#6b1f24', hill: '#100f19', hillL: '#2a2838', road: '#625352', roadD: '#3f3d52',
  ink: '#07060a', ink2: '#1c1a28', skin: '#a2755a', skinL: '#d7a27a', blue: '#2f3a5c', blueL: '#4f5f8a',
  red: '#b23a26', redD: '#6b1f24', gold: '#f0b358', goldL: '#fcd47c', paper: '#c8c1c4', wood: '#5c3533',
  rope: '#b9511f', ropeL: '#d7722c', dust: '#7f6f68', flame: '#fcd47c'
};
const MOVES = ['heave', 'breathe', 'twist'];
const LINES = ['이 줄 하나로 나를 끌고 가겠다고?', '……제법이구나, 사령.', '하하하! 좋다, 끝까지 당겨 보아라!'];

export const tug = {
  info: () => ({
    title: '마지막 포박',
    goal: '바늘을 금빛 칸에 붙들어 두고 염라대왕을 끌어와라.',
    desc: '오랏줄이 염라대왕의 몸을 감았다. 이제 줄을 지켜 끌어와야 한다.',
    how: [
      isTouch() ? '‘감기’ 단추(또는 화면)를 누르고 있으면 줄을 감고, 떼면 풀어 준다.' : 'Space 를 누르고 있으면 줄을 감고, 떼면 풀어 준다. (마우스 단추를 누르고 있어도 된다)',
      '아래 바늘이 금빛 칸에 있을 때만 염라가 끌려온다. 너무 느슨하면 줄이 처져 팔을 빼내고, 너무 팽팽하면 올이 터진다. 한 번 터진 올은 다시 붙지 않는다.',
      '염라의 몸을 보라. 뒤로 젖히면 놓아 주고, 숨을 고르면 감고, 비틀면 짧게 끊어 눌러라.'
    ],
    keys: isTouch() ? [['‘감기’ (누르고 있기)', '감기'], ['떼기', '풀어 주기']] : [['Space (누르고 있기)', '감기'], ['떼기', '풀어 주기']],
    grade: '한 번도 빨간 칸까지 당기지 않고 끌어오면 대성공 · 끌어오면 성공'
  }),

  demo: {
    flags: [],
    max: 28,
    async script(api) {
      const D = api.D;
      let on = false;
      const press = v => { if (v === on) return; on = v; v ? api.hold('space') : api.release('space'); };
      const step = () => api.wait(1 / 30);
      api.say('바늘이 금빛 칸에 있어야 염라가 끌려온다');
      await api.until(() => D.start <= 1, 4);
      api.say('Space 를 누르고 있으면 줄을 감는다');
      await api.until(() => D.start <= 0, 2);
      D.setMove('none', 'rest', 4.2);   // 예시: 첫 몸짓을 조금 늦춰 빨간 칸 보기를 다 보여 준다

      // 욕심을 내면: 오래 감으면 빨간 칸
      press(true);
      await api.until(() => D.T >= 91, 3);
      api.say('너무 오래 감으면 빨간 칸 — 올이 터진다');
      await api.wait(0.25);
      press(false);
      await api.until(() => D.T <= 62, 3);
      api.say('떼면 풀어 준다. 누르고 떼며 금빛에 두라');

      // 좋은 손: 몸짓을 미리 보고 손을 쓴다
      const CAP = { heave: '뒤로 젖힌다 — 놓아 준다', breathe: '숨을 고른다 — 감아 준다', twist: '몸을 비튼다 — 짧게 끊어 누른다' };
      let seen = null, quiet = 0, lastCap = 0, tellT = 0, filler = 0, prev = performance.now();
      for (;;) {
        const now = performance.now(), dt = Math.min(0.1, (now - prev) / 1000); prev = now;
        const [g0, g1] = D.gold, mid = (g0 + g1) / 2;
        const m = D.phase === 'rest' ? 'none' : D.move;
        let target = mid;
        if (m === 'heave') target = D.phase === 'tell' ? g0 + 4 : mid - 3;     // 젖히기 전에 미리 늦춰 둔다
        if (m === 'breathe') target = D.phase === 'tell' ? g1 - 4 : mid + 3;   // 숨 고르기 전에 미리 감아 둔다
        if (m === 'twist' && D.phase === 'act') {
          // 비틀기: 길게 누르지 않고 짧게 끊어 누른다
          if (D.T < mid) { press(true); await api.wait(0.1); press(false); await api.wait(0.05); } else { press(false); await step(); }
          continue;
        }
        if (D.T < target - 3) press(true); else if (D.T > target + 3) press(false);
        // 자막: 예고가 보이면 바로 알려 준다
        lastCap += dt;
        tellT = D.phase === 'tell' ? tellT + dt : 0;   // 예고가 잠깐 바뀌는 순간(마지막 몸부림)에 자막이 깜빡이지 않게
        if (D.phase === 'tell' && tellT > 0.15 && seen !== D.move) { seen = D.move; api.say(CAP[D.move]); lastCap = 0; quiet = 0; }
        // 몸짓 사이 쉬는 동안: 바늘을 금빛에 두는 까닭을 번갈아 일러 준다
        if (D.phase === 'rest') {
          seen = null; quiet += dt;
          if (quiet > 0.8 && lastCap > 2.5) { api.say(['금빛에 있는 동안 한 걸음씩 끌려온다', '쉴 때도 줄은 흔들린다. 늘 맞춰 눌러라'][filler++ % 2]); lastCap = -99; }
        }
        if (D.ending) { press(false); api.say('염라대왕을 끌어왔다!'); return; }
        await step();
      }
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d', { willReadFrequently: true }); b.imageSmoothingEnabled = false;
    const lut = paletteLUT();
    const A = artReady(...ARTS);
    const board = A ? makeHud(ctx.root, { sayTop: true, hint: '', bars: [{ id: 'dist', label: '끌어옴', plain: true }] }) : null;
    if (board) ctx.cleanups.push(() => board.remove());
    const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;

    // ---- 앞에서 한 일 ----
    const blessed = ctx.has({ flag: 'jowang_blessed' });   // 조왕할망의 복: 금빛 칸이 넓다
    const iwon = ctx.has({ flag: 'iwon_ally' });            // 이원사자: 끊어지려는 줄을 한 번 잡아 준다
    const ambushed = ctx.has({ flag: 'ambush_great' });     // 매복 대성공: 이미 단단히 묶여 가깝게 시작
    // 금빛 칸은 단계마다 좁아진다 (가운데 53). 조왕할망의 복 · 쉽게 하기면 넓다
    const widthBonus = (blessed ? 8 : 0) + (ctx.easy ? 8 : 0);
    // 금빛 칸은 목표 폭으로 0.8초쯤에 걸쳐 스르르 좁아진다 (순간이동하지 않게)
    const goldOf = st => { const w = [34, 27, 21][st] + widthBonus; return [53 - w / 2, 53 + w / 2]; };
    let goldTo = goldOf(0), GOLD = goldTo.slice();
    const setGold = st => { goldTo = goldOf(st); };
    // 갑자기 당겨지거나 늦춰지는 힘: 바늘을 한 번에 옮기지 않고 짧은 시간에 걸쳐 쓸어 옮긴다
    let kick = 0, kickV = 0;
    const jolt = (amount, secs) => { kick += amount; kickV = Math.abs(kick) / secs; };
    const RED = ctx.easy ? 90 : 80;   // 12-21 작성자 요청: 보통은 '팽팽' 칸을 줄이고 '올이 터진다' 칸을 넓힌다 (80~100)
    const pullK = (1 + 0.05 * ctx.stat('str')) * (ctx.easy ? 1.25 : 1);
    const helps = [];
    if (ambushed) helps.push('매복의 기습: 가깝게 시작한다');
    if (blessed) helps.push('조왕할망의 복: 금빛 칸이 넓다');
    if (iwon) helps.push('이원사자: 끊어질 때 한 번 잡아 준다');

    let T = 53, dist = ambushed ? 74 : 100, slip = 0, fray = 0, greedy = false, iwonLeft = iwon, iwonT = 0;
    let actDur = 2, tellDur = 1;
    let move = 'none', phase = 'rest', phT = 1.6, stage = 0, shownStage = -1, t = 0, start = 2.2, redTime = 0, queue = [], finale = false;
    let msg = '', msgT = 0, line = '', lineT = 0, ending = null, holdPtr = false;
    const sparks = [], puffs = [];
    const say = (s, d = 2) => { msg = s; msgT = d; };

    // 마우스 · 터치로도 누르고 있기
    const cv = g.canvas;
    const down = () => { holdPtr = true; }, up = () => { holdPtr = false; };
    ctx.listen(cv, 'pointerdown', down); ctx.listen(window, 'pointerup', up);

    ctx.expose({
      get T() { return T; }, get dist() { return dist; }, get slip() { return slip; }, get fray() { return fray; },
      get move() { return move; }, get phase() { return phase; }, get greedy() { return greedy; }, get iwonLeft() { return iwonLeft; },
      get gold() { return GOLD; }, get start() { return start; }, get stage() { return stage; }, get ending() { return ending; },
      set T(v) { T = v; }, set dist(v) { dist = v; }, set fray(v) { fray = v; }, set slip(v) { slip = v; },
      setMove(m, p = 'act', d = 2) { move = m; phase = p; phT = d; }
    });

    const holding = () => ctx.keys.has('space') || holdPtr;

    // 처음 따라 하기 (바늘 · 금빛 칸 · 염라의 몸)
    let heldAcc = 0, goldAcc = 0, bodyTipShown = false, bodyTell = false;
    const gaugeAt = v => 240 + 800 * v / 100;
    ctx.tip({ pc: 'Space 를 누르고 있으면 줄을 감는다', m: '‘감기’를 누르고 있으면 줄을 감는다' }, { at: () => [gaugeAt(T), 584], until: () => heldAcc >= 0.5 });
    ctx.tip('바늘을 금빛 칸에 붙들어 두라', { at: () => [gaugeAt((GOLD[0] + GOLD[1]) / 2), 584], until: () => goldAcc >= 1.2 });
    ctx.tip('염라의 몸을 보라. 몸짓을 먼저 보인다', {
      at: () => { bodyTipShown = true; return [(118 + dist * 1.5) * 4, (ROAD - 58) * 4]; },
      until: () => bodyTell && phase !== 'tell', min: 1.5
    });

    return ctx.loop(dt => {
      t += dt; msgT -= dt; lineT -= dt; iwonT -= dt;
      if (ending) { ending.t -= dt; draw(); if (ending.t <= 0) return ending.res; return; }
      if (start > 0) { start -= dt; if (start <= 0) { say('줄을 지켜라!', 1.2); ctx.sfx('drum'); } draw(); return; }

      // 단계와 대사: 단계가 오를수록 금빛 칸이 좁아지고 몸짓이 빨라진다
      stage = dist < 34 ? 2 : dist < 67 ? 1 : 0;
      if (stage !== shownStage) { shownStage = stage; setGold(stage); line = LINES[stage]; lineT = 2.6; if (stage) say('금빛 칸이 좁아졌다!', 1.4); }

      // 염라의 몸짓: 쉼 → 예고(몸이 먼저 움직인다) → 몸짓
      //  1단계: 젖히기 · 숨 고르기만, 예고가 길다 / 2단계: 비틀기가 더해진다 / 3단계: 젖힌 뒤 곧바로 숨 고르기(속임수)
      //  끝 무렵: 마지막 몸부림 (긴 예고 → 크게 젖히기 → 숨 고르기)
      if (!finale && dist < 13) { finale = true; queue = [['heave', 2.4, 1.3], ['breathe', 1.8, 0.4]]; phase = 'rest'; phT = 0; line = '이놈…!'; lineT = 2; say('마지막 몸부림이다!', 1.6); }
      phT -= dt;
      if (phT <= 0) {
        if (phase === 'rest') {
          let next = queue.shift();
          if (!next) {
            const pool = stage === 0 ? ['heave', 'breathe'] : ['heave', 'breathe', 'twist'];
            const m = pool[Math.floor(Math.random() * pool.length)];
            next = [m, [2, 1.7, 1.45][stage], [1.0, 0.8, 0.6][stage]];
            if (stage === 2 && m === 'heave' && Math.random() < 0.5) queue.push(['breathe', 1.3, 0.25]);   // 속임수
          }
          [move, actDur, tellDur] = next;
          phase = 'tell'; phT = tellDur * ctx.ease;
        } else if (phase === 'tell') {
          phase = 'act'; phT = actDur; ctx.sfx(move === 'heave' ? 'drum' : move === 'twist' ? 'whoosh' : 'tick');
          // 몸짓이 시작되는 순간 줄이 확 당겨지거나(젖히기) 확 늦춰진다(숨 고르기): 예고를 보고 미리 손을 써야 한다
          if (move === 'heave') jolt(finale ? 28 : 22, 0.3);
          if (move === 'breathe') jolt(-18, 0.3);
        }
        else { phase = 'rest'; move = 'none'; phT = queue.length ? 0.05 : [2.2, 1.6, 1.1][stage] * (0.8 + Math.random() * 0.4); }
      }

      // 팽팽함 (낚시 릴처럼): 누르면 오르고 떼면 내려간다. 가만히 두면 어느 쪽으로든 흘러가니 늘 조절해야 한다.
      //  쉬는 동안에도 염라는 줄을 살살 당기고 늦춘다(흔들림) — 단계가 오를수록 크다.
      //  어떤 몸짓에도 '가만히 두면 멈추는' 자리가 없게 한다 (누르든 떼든 바늘은 늘 움직인다)
      const drift = (Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1) * 0.6) * [7, 12, 17][stage];
      let F = drift;
      if (phase === 'act') {
        if (move === 'heave') F = 20 + (finale ? 6 : 0) + drift * 0.5;   // 감으면 금방 빨간 칸, 놓으면 천천히 처진다 → 살짝살짝 감는다
        if (move === 'breathe') F = -20 + drift * 0.5;                   // 놓으면 금방 처진다 → 거의 감고 있되 가끔 놓는다
        if (move === 'twist') F = Math.sin(t * 2 * Math.PI / 1.3) * 48;
      }
      T += ((holding() ? 46 : -40) + F) * dt;
      if (kick) { const d = Math.sign(kick) * Math.min(Math.abs(kick), kickV * dt); T += d; kick -= d; }
      for (let i = 0; i < 2; i++) GOLD[i] += (goldTo[i] - GOLD[i]) * Math.min(1, 4 * dt);
      T = Math.max(0, Math.min(100, T));

      // 판정
      const inGold = T >= GOLD[0] && T <= GOLD[1];
      if (holding()) heldAcc += dt;
      if (heldAcc >= 0.5 && inGold) goldAcc += dt;
      if (bodyTipShown && phase === 'tell') bodyTell = true;
      if (inGold) dist -= 4.2 * pullK * (phase === 'act' && move === 'breathe' ? 2 : 1) * dt;
      if (T < GOLD[0]) { slip += (T < GOLD[0] - 10 ? 34 : 14) * dt; dist = Math.min(100, dist + 3 * dt); }   // 처지면 뒷걸음질
      else slip = Math.max(0, slip - 15 * dt);
      if (T >= RED) {
        redTime += dt;
        if (!greedy && redTime > 0.3) { greedy = true; say('욕심을 냈다! 올이 터진다', 1.4); }   // 스치는 건 봐준다
        fray += 40 * dt;
        if (Math.random() < dt * 30) sparks.push({ x: 0, y: 0, vx: (Math.random() - 0.5) * 30, vy: -Math.random() * 30 - 10, life: 0.5 });
      } // 한 번 터진 올은 다시 붙지 않는다 (올 터짐은 줄지 않는다 · 작성자 결정)
      if (T > GOLD[1] && T < RED && Math.random() < dt * 4) ctx.sfx('tick');

      // 이원사자가 한 번 잡아 준다
      if (fray >= 100 && iwonLeft) { iwonLeft = false; fray = 30; kick = 0; jolt(55 - T, 0.4); iwonT = 2; say('이원사자가 뒤에서 줄 끝을 잡아 주었다!', 2.2); ctx.sfx('chime'); ctx.cutin({ who: '이원사자', tag: '구원', line: '놓지 마라, 강림! 뒤는 내가 잡았다. 딱 한 번이다, 떡값으로.' }); }

      if (dist <= 0) { ending = { t: 2.4, res: greedy ? 'good' : 'great' }; ctx.sfx('victory'); say(greedy ? '염라대왕을 끌어왔다!' : '욕심 없는 손으로, 염라대왕을 끌어왔다!', 2.6); }
      else if (fray >= 100) { ending = { t: 2.4, res: 'fail' }; ctx.sfx('fail'); say('오랏줄이 끊어졌다!', 2.6); }
      else if (slip >= 100) { ending = { t: 2.4, res: 'fail' }; ctx.sfx('fail'); say('염라대왕이 팔을 빼내 줄을 풀었다!', 2.6); }

      // 입김 · 불티
      if (phase !== 'rest' && move === 'breathe' && Math.random() < dt * 6) puffs.push({ life: 1 });
      for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 80 * dt; p.life -= dt; }
      for (const p of puffs) p.life -= dt * 0.9;
      while (sparks.length && sparks[0].life <= 0) sparks.shift();
      while (puffs.length && puffs[0].life <= 0) puffs.shift();
      draw();
    });

    // ================= 그림 판 =================
    // 낮 들판 그림에 밤을 씌우고 횃불만 밝힌다. 강림 · 염라 · 귀졸 · 이원사자는 그림 낱장
    var hb, h;
    function drawArt() {
      if (!hb) { hb = document.createElement('canvas'); hb.width = 640; hb.height = 336; h = hb.getContext('2d'); h.imageSmoothingEnabled = false; }
      const RY = ROAD * 2;   // 발 디딘 줄 (hi)
      h.drawImage(art('bg_tug'), 0, 12, 640, 336, 0, 0, 640, 336);
      h.fillStyle = 'rgba(20,22,58,.42)'; h.fillRect(0, 0, 640, 336);
      const red = h.createLinearGradient(0, 0, 0, 90); red.addColorStop(0, 'rgba(120,30,36,.45)'); red.addColorStop(1, 'rgba(120,30,36,0)');
      h.fillStyle = red; h.fillRect(0, 0, 640, 90);   // 서쪽 하늘에 남은 붉은 빛
      const lights = [{ x: 600, y: 10, r: 260, i: 0.2, warm: 0 }];
      // 뒤에서 지켜보는 귀졸
      for (const gx of [566, 604]) cell(h, 'cast', 8, 7, gx, RY - 14, false);
      const torches = [52, 320, 610];
      for (const tx of torches) { h.fillStyle = '#3a2418'; h.fillRect(tx, RY - 66, 2, 66); h.fillStyle = '#5a3a24'; h.fillRect(tx - 2, RY - 68, 6, 3); lights.push({ x: tx, y: RY - 72, r: 100, i: 1.05, warm: 1 }); }

      const gx = 128, yx = Math.round((118 + dist * 1.5) * 2);
      const pose = phase === 'rest' ? 'none' : move;
      const k = phase === 'tell' ? 0.5 : phase === 'act' ? 1 : 0;
      const lean = Math.round(2 + (T / 100) * 6);
      // 그림자
      h.fillStyle = 'rgba(8,8,14,.4)'; h.fillRect(gx - 14, RY - 2, 30, 4); h.fillRect(yx - 16, RY - 2, 34, 4);
      if (iwonT > 0) cell(h, 'cast', 8, 6, gx - 50, RY + 1, true);
      // 강림: 낮게 버틴다 (팽팽할수록 뒤로)
      cell(h, 'gangrim_side', 6, 5, gx - 17 - lean, RY + 1, false);   // 오른쪽(염라)을 본다
      const hx = gx + 12 - lean, hy = RY - 30;
      // 염라: 젖히기(뒤로 기운다) · 숨 고르기(어깨가 내려앉는다) · 비틀기(흔든다)
      let rot = 0, dy = 0, sx = 0;
      if (pose === 'heave') rot = 0.14 * k;
      if (pose === 'breathe') dy = Math.round(4 * k);
      if (pose === 'twist') sx = Math.round(Math.sin(t * 12) * 3 * k);
      h.save(); h.translate(yx + sx, RY + 1); h.rotate(rot); cell(h, 'cast', 8, 5, -16, dy, false); 
      // 몸에 감긴 오랏줄 (풀림이 클수록 고리가 준다)
      const loops = slip > 66 ? 1 : slip > 33 ? 2 : 3;
      for (let i = 0; i < loops; i++) { h.fillStyle = '#7a3014'; h.fillRect(-15, -44 + i * 9 + dy, 31, 3); h.fillStyle = '#d7722c'; h.fillRect(-15, -44 + i * 9 + dy, 31, 1); }
      if (slip > 50) { const len = slip > 80 ? 22 : 12; h.fillStyle = '#c0602a'; for (let i = 0; i < len; i++) h.fillRect(16 + Math.round(Math.sin(i * 0.4 + t * 3) * 2), -44 + i + dy, 2, 1); }   // 풀려 늘어진 줄 끝
      h.restore();
      const ex = Math.round(yx + sx - 14 + Math.sin(rot) * -44), ey = Math.round(RY - 40 + dy + (pose === 'twist' ? -6 * k : 0));
      if (pose === 'heave' && phase === 'act') for (let i = 0; i < 6; i++) { h.fillStyle = 'rgba(150,130,110,.7)'; h.fillRect(yx + 12 + ((t * 80 + i * 13) % 28), RY - 2 - (i % 3) * 2, 3, 2); }

      shadePass(h, 640, 336, lights, 0.42);

      // ---- 빛 위에: 불꽃 · 줄 · 불티 · 입김 ----
      for (const tx of torches) { const f = Math.floor(t * 10 + tx) % 3; h.fillStyle = '#f08030'; h.fillRect(tx - 3, RY - 76 - f, 8, 8 + f); h.fillStyle = '#fcd47c'; h.fillRect(tx - 1, RY - 74 - f, 4, 6); h.fillStyle = '#fff4c8'; h.fillRect(tx, RY - 72, 2, 3); }
      const sag = Math.min(34, (Math.max(0, (GOLD[0] + 4 - T)) * 0.9 + 2) * 2);
      const jit = T > GOLD[1] ? (Math.random() - 0.5) * (T >= RED ? 5 : 2.5) : 0;
      const col = T >= RED ? '#fcd47c' : T > GOLD[1] ? '#e08a3c' : '#c0602a';
      const n = Math.max(16, Math.round((ex - hx) / 6)), pts = [];
      for (let i = 0; i <= n; i++) { const u = i / n; pts.push([hx + (ex - hx) * u, hy + (ey - hy) * u + Math.sin(u * Math.PI) * sag + (i % 2 ? jit : -jit)]); }
      const line = (dy, w, c) => { h.strokeStyle = c; h.lineWidth = w; h.beginPath(); pts.forEach(([x, y], i) => i ? h.lineTo(x, y + dy) : h.moveTo(x, y + dy)); h.stroke(); };
      line(2, 2, 'rgba(20,10,6,.7)'); line(0, 3, col); line(-1, 1, 'rgba(255,230,170,.45)');
      const mx = (hx + ex) / 2, my = (hy + ey) / 2 + sag;
      for (const p of sparks) { h.fillStyle = p.life > 0.25 ? '#fcd47c' : '#e08a3c'; h.fillRect(Math.round(mx + p.x * 2), Math.round(my + p.y * 2), 2, 2); }
      for (const p of puffs) { h.globalAlpha = p.life * 0.7; h.fillStyle = '#e8e2d8'; h.fillRect(Math.round(yx - 22 - (1 - p.life) * 12), Math.round(RY - 92 - (1 - p.life) * 16), 4, 2); h.globalAlpha = 1; }
      g.drawImage(hb, 0, 0, BW * S, BH * S);
      hudArt(yx);
    }

    function hudArt(yx) {
      board.set({
        status: [`끌어온 거리 ${Math.round(100 - Math.max(0, dist))} / 100`, slip > 66 || fray > 66 ? 'warn' : ''],
        bars: { dist: 1 - Math.max(0, dist) / 100 },
        hint: helps.length ? { pc: HINT.pc + '\n' + helps.join(' · '), m: HINT.m + '\n' + helps.join(' · ') } : HINT,
        say: msgT > 0 && msg && !ctx.demo ? msg : ''
      });
      // 팽팽함 띠: 한지 띠 위에 칸 · 바늘 (규칙이 여기 다 있다)
      const X = 240, Y = 590, W = 800, H = 24, at = v => X + W * v / 100;
      // 한지 판은 한 번만 그려 둔다 (프레임 드랍 대책, js/mg/keep.js)
      g.drawImage(keep('tugPanel', W + 52, 100, q => { paper(q, 2, 2, W + 48, 96, 0.03); q.strokeStyle = '#1d1a16'; q.lineWidth = 3; q.strokeRect(2, 2, W + 48, 96); }), X - 26, Y - 42);
      g.fillStyle = '#8a8478'; g.fillRect(X, Y, W, H);
      g.fillStyle = '#d6a440'; g.fillRect(at(GOLD[0]), Y, at(GOLD[1]) - at(GOLD[0]), H);
      g.fillStyle = '#b8683a'; g.fillRect(at(GOLD[1]), Y, at(RED) - at(GOLD[1]), H);
      g.fillStyle = '#a3291b'; g.fillRect(at(RED), Y, at(100) - at(RED), H);
      g.strokeStyle = '#1d1a16'; g.lineWidth = 2; g.strokeRect(X, Y, W, H);
      for (const v of [GOLD[0], GOLD[1], RED]) { g.fillStyle = '#1d1a16'; g.fillRect(at(v) - 1, Y, 2, H); }
      text(g, '느슨 — 팔을 빼낸다', (X + at(GOLD[0])) / 2, Y - 12, font(15), '#4a443c', 'center');
      text(g, '여기서 끌려온다', (at(GOLD[0]) + at(GOLD[1])) / 2, Y - 12, font(15), '#7a4a08', 'center');
      text(g, '팽팽', (at(GOLD[1]) + at(RED)) / 2, Y - 12, font(15), '#8a3c14', 'center');
      text(g, '올이 터진다', (at(RED) + at(100)) / 2, Y - 12, font(15), '#a3291b', 'center');
      const nx = at(T);
      g.fillStyle = '#17130f'; g.fillRect(nx - 2, Y - 6, 5, H + 12);
      g.beginPath(); g.moveTo(nx - 9, Y - 9); g.lineTo(nx + 10, Y - 9); g.lineTo(nx + 0.5, Y + 2); g.fill();
      text(g, holding() ? '감는 중 · 떼면 풀어 준다' : isTouch() ? '풀어 주는 중 · ‘감기’를 누르면 감는다' : '풀어 주는 중 · Space 를 누르면 감는다', X + W / 2, Y + 46, font(14), holding() ? '#7a4a08' : '#4a443c', 'center');
      g.textAlign = 'left';
      // 풀림 · 올 터짐: 띠 바로 아래 양 끝 (예전 자리). 바늘을 보며 함께 본다
      const mini = (label, v, x, c) => {
        g.font = font(14); text(g, label, x, Y + 46, g.font, v > 0.66 ? '#a3291b' : '#4a443c');
        const lx = x + g.measureText(label).width + 10, lw = 150;
        g.fillStyle = '#d9cdb2'; g.fillRect(lx, Y + 36, lw, 12); g.fillStyle = c; g.fillRect(lx, Y + 36, Math.round(lw * Math.min(1, v)), 12);
        g.strokeStyle = '#1d1a16'; g.lineWidth = 1.5; g.strokeRect(lx, Y + 36, lw, 12);
      };
      mini('풀림', slip / 100, X, '#7f6f68'); mini('올 터짐', fray / 100, X + W - 222, '#a3291b');
      // 염라의 말: 머리 위 한지 말풍선
      if (lineT > 0 && line) {
        g.font = font(19); const w = Math.min(520, g.measureText(line).width + 44);
        const bx = Math.max(380, Math.min(1260 - w, yx * 2 - w / 2)), by = 150;
        g.drawImage(keep('tugTalk|' + font(19) + (document.fonts?.check?.(font(19), line + '염라대왕') ? '' : '|대체') + '|' + w + '|' + line, w + 4, 240, q => talk(q, 2, 2, w, '염라대왕', line, font, '#1c1a1e')), bx - 2, by - 2);   // 말풍선도 한 번만 그린다
      }
      if (start > 0) {
        g.font = font(64); g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = 'rgba(15,12,10,.85)';
        g.strokeText(String(Math.ceil(start)), 640, 260); g.fillStyle = '#f2ead6'; g.fillText(String(Math.ceil(start)), 640, 260); g.textAlign = 'left';
      }
    }
    // ================= 그리기 =================
    function R(x, y, w, h, c) { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), w, h); }

    // 강림: 갓 · 쪽빛 도포 · 오른쪽(염라)을 보고 뒤로 버틴다
    function gangrim(x, lean) {
      const y = ROAD, l = Math.round(lean);
      R(x - 6, y - 2, 6, 2, C.ink); R(x + 4, y - 2, 6, 2, C.ink);                 // 신
      R(x - 5, y - 14, 4, 12, C.blue); R(x + 4, y - 14, 4, 12, C.blue);           // 다리 (벌려 버팀)
      R(x - 5 - l, y - 30, 12, 17, C.blue); R(x - 4 - l, y - 30, 3, 17, C.blueL); // 도포
      R(x - 5 - l, y - 19, 12, 2, C.red);                                         // 띠
      R(x - 3 - l, y - 37, 7, 7, C.skin); R(x + 2 - l, y - 35, 1, 1, C.ink);      // 얼굴 · 눈
      R(x - 9 - l, y - 39, 15, 2, C.ink); R(x - 4 - l, y - 44, 6, 5, C.ink);      // 갓
      R(x + 3 - l, y - 27, 9, 3, C.blueL); R(x + 10 - l, y - 27, 3, 3, C.skin);   // 앞팔 · 손 (줄)
      R(x + 1 - l, y - 23, 9, 3, C.blue); R(x + 9 - l, y - 23, 3, 3, C.skin);
      return [x + 12 - l, y - 25];
    }

    // 염라대왕: 면류관 · 붉은 곤룡포 · 금띠. 몸짓에 따라 자세가 바뀐다
    function yeomra(x, pose, k) {
      const y = ROAD;
      let lean = 0, drop = 0, sway = 0, armUp = 0;
      if (pose === 'heave') lean = 5 * k;                    // 상체를 뒤로(오른쪽) 젖힌다
      if (pose === 'breathe') drop = 3 * k;                  // 어깨가 내려앉는다
      if (pose === 'twist') { sway = Math.round(Math.sin(t * 12) * 2 * k); armUp = 3 * k; }
      const bx = x + Math.round(lean) + sway, by = y + Math.round(drop);
      R(x - 8, y - 2, 7, 2, C.ink); R(x + 3, y - 2, 7, 2, C.ink);                       // 신
      R(x - 9, y - 18, 19, 16, C.redD);                                                // 치맛자락
      R(bx - 9, by - 40, 19, 23, C.red); R(bx + 6, by - 40, 4, 23, C.redD);            // 곤룡포 몸통
      R(bx - 9, by - 22, 19, 3, C.gold);                                               // 금띠
      R(bx - 3, by - 36, 7, 6, C.gold); R(bx - 1, by - 34, 3, 2, C.redD);              // 가슴 보(용 무늬)
      R(bx - 13, by - 38 - armUp, 5, 14, C.red); R(bx - 14, by - 26 - armUp, 4, 4, C.skin);  // 소매 · 손 (줄 잡음)
      R(bx - 4, by - 49, 9, 9, C.skinL); R(bx - 3, by - 46, 1, 1, C.ink);               // 얼굴 · 눈
      R(bx - 4, by - 42, 9, 4, C.ink); R(bx - 2, by - 38, 5, 3, C.ink);                // 수염
      R(bx - 8, by - 53, 17, 2, C.ink); R(bx - 3, by - 56, 8, 3, C.ink);               // 면류관 판 · 관
      for (let i = 0; i < 4; i++) R(bx - 8 + i * 2, by - 51 + (i % 2), 1, 3, C.gold);  // 앞 구슬 끈
      // 몸에 감긴 오랏줄: 풀림이 클수록 고리가 줄고, 팔 하나가 빠져나온다
      const loops = slip > 66 ? 1 : slip > 33 ? 2 : 3;
      for (let i = 0; i < loops; i++) R(bx - 10, by - 36 + i * 6, 21, 2, C.rope);
      if (slip > 50) { R(bx + 9, by - 44 - (slip > 80 ? 6 : 2), 4, 12, C.red); R(bx + 10, by - 48 - (slip > 80 ? 6 : 2), 3, 4, C.skinL); }
      return [bx - 12, by - 26 - armUp];
    }

    function iwonFig(x) {
      const y = ROAD;
      R(x - 4, y - 30, 9, 28, C.ink2); R(x - 3, y - 37, 7, 7, C.paper); R(x - 7, y - 40, 15, 2, C.ink); R(x - 3, y - 44, 7, 4, C.ink);
      R(x + 5, y - 24, 10, 3, C.ink2);
    }

    function draw() {
      if (A) return drawArt();
      // 하늘 · 산 · 길
      for (let y = 0; y < 80; y++) { b.fillStyle = y < 18 ? C.skyR : C.sky; b.fillRect(0, y, BW, 1); }
      b.fillStyle = C.hillL; for (let x = 0; x < BW; x++) b.fillRect(x, 58 + Math.sin(x * 0.03) * 8, 1, 90);
      b.fillStyle = C.hill; for (let x = 0; x < BW; x++) b.fillRect(x, 86 + Math.sin(x * 0.05 + 2) * 5, 1, 90);
      R(0, ROAD, BW, BH - ROAD, C.road); R(0, ROAD + 6, BW, 2, C.roadD);
      const lights = [{ x: 300, y: 10, r: 160, i: 0.16, warm: 0 }];
      for (const tx of [26, 160, 296]) { R(tx, ROAD - 34, 1, 34, C.wood); lights.push({ x: tx, y: ROAD - 36, r: 52, i: 1, warm: 1 }); }
      // 귀졸 그림자 (뒤에서 지켜본다)
      for (const gx of [214, 236, 300]) { R(gx - 3, ROAD - 22, 7, 20, C.ink2); R(gx - 2, ROAD - 27, 5, 5, C.ink2); R(gx + 4, ROAD - 40, 1, 36, C.wood); }

      // 위치: 거리 100 → 염라가 멀리, 0 → 강림 바로 앞
      const gx = 64, yx = Math.round(118 + dist * 1.5);
      const pose = phase === 'rest' ? 'none' : move;
      const k = phase === 'tell' ? 0.5 : phase === 'act' ? 1 : 0;   // 예고는 반만, 몸짓은 다
      const lean = 2 + (T / 100) * 4;
      if (iwonT > 0) iwonFig(gx - 18);
      const [hx, hy] = gangrim(gx, lean);
      const [ex, ey] = yeomra(yx, pose, k);
      // 흙먼지 (젖히기)
      if (pose === 'heave' && phase === 'act') for (let i = 0; i < 5; i++) R(yx + 6 + ((t * 40 + i * 7) % 14), ROAD - 2 - (i % 3), 2, 1, C.dust);

      lightPass(b, BW, BH, lights, lut, 0.42);

      // ---- 빛 위에: 줄 · 불꽃 · 불티 · 입김 ----
      for (const tx of [26, 160, 296]) { R(tx - 1, ROAD - 37, 3, 3, C.flame); }
      const sag = Math.max(0, (GOLD[0] + 4 - T)) * 0.9 + 2;          // 느슨할수록 처진다
      const jit = T > GOLD[1] ? (Math.random() - 0.5) * (T >= RED ? 3 : 1.5) : 0;   // 팽팽할수록 떤다
      const col = T >= RED ? C.goldL : T > GOLD[1] ? C.ropeL : C.rope;
      const n = Math.max(8, Math.round((ex - hx) / 2));
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = hx + (ex - hx) * u, y = hy + (ey - hy) * u + Math.sin(u * Math.PI) * sag + (i % 2 ? jit : -jit);
        R(x, y, 2, 1, col);
      }
      const mx = (hx + ex) / 2, my = (hy + ey) / 2 + sag;
      for (const p of sparks) R(mx + p.x, my + p.y, 1, 1, p.life > 0.25 ? C.goldL : C.ropeL);
      for (const p of puffs) R(yx - 9 - (1 - p.life) * 6, ROAD - 46 - (1 - p.life) * 8, 2, 1, C.paper);

      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }

    function hud() {
      // 끌어온 거리
      g.fillStyle = 'rgba(7,6,10,.78)'; g.fillRect(340, 14, 600, 46);
      g.fillStyle = '#ece4d0'; g.font = font(16); g.fillText('끌어온 거리', 356, 43);
      g.fillStyle = '#2a2838'; g.fillRect(470, 30, 450, 14);
      g.fillStyle = '#f0b358'; g.fillRect(470, 30, 450 * (1 - Math.max(0, dist) / 100), 14);
      // 앞에서 한 일
      helps.forEach((h, i) => { g.font = font(14); const w = g.measureText(h).width + 24; g.fillStyle = 'rgba(47,58,92,.88)'; g.fillRect(20, 14 + i * 32, w, 26); g.fillStyle = '#ece4d0'; g.fillText(h, 32, 32 + i * 32); });

      // 팽팽함 띠 (규칙이 여기 다 있다)
      const X = 240, Y = 590, W = 800, H = 26, at = v => X + W * v / 100;
      g.fillStyle = 'rgba(7,6,10,.82)'; g.fillRect(X - 20, Y - 40, W + 40, 100);
      g.fillStyle = '#3f3d52'; g.fillRect(X, Y, W, H);                                   // 느슨
      g.fillStyle = '#c99232'; g.fillRect(at(GOLD[0]), Y, at(GOLD[1]) - at(GOLD[0]), H); // 금빛
      g.fillStyle = '#7f361b'; g.fillRect(at(GOLD[1]), Y, at(RED) - at(GOLD[1]), H);   // 팽팽
      g.fillStyle = '#b23a26'; g.fillRect(at(RED), Y, at(100) - at(RED), H);            // 끊어진다
      g.font = font(14); g.fillStyle = '#c8c1c4'; g.textAlign = 'center';
      g.fillText('느슨 — 팔을 빼낸다', (X + at(GOLD[0])) / 2, Y - 10);
      g.fillStyle = '#fcd47c'; g.fillText('여기서 끌려온다', (at(GOLD[0]) + at(GOLD[1])) / 2, Y - 10);
      g.fillStyle = '#d7722c'; g.fillText('팽팽', (at(GOLD[1]) + at(RED)) / 2, Y - 10);
      g.fillStyle = '#ff8a6a'; g.fillText('올이 터진다', (at(RED) + at(100)) / 2, Y - 10);
      g.textAlign = 'left';
      const nx = at(T);
      g.fillStyle = '#ece4d0'; g.fillRect(nx - 3, Y - 6, 6, H + 12);
      g.beginPath(); g.moveTo(nx - 9, Y - 8); g.lineTo(nx + 9, Y - 8); g.lineTo(nx, Y + 2); g.fill();
      // 풀림 · 올 터짐
      g.font = font(14);
      const mini = (label, v, x, c) => { g.fillStyle = '#c8c1c4'; g.fillText(label, x, Y + 50); g.fillStyle = '#2a2838'; g.fillRect(x + 70, Y + 40, 160, 10); g.fillStyle = c; g.fillRect(x + 70, Y + 40, 160 * Math.min(1, v / 100), 10); };
      mini('풀림', slip, X, '#7f6f68'); mini('올 터짐', fray, X + 560, '#b23a26');
      g.fillStyle = holding() ? '#fcd47c' : '#7f6f68'; g.textAlign = 'center';
      g.fillText(holding() ? '감는 중 (떼면 풀어 준다)' : '풀어 주는 중 (Space 를 누르면 감는다)', X + W / 2, Y + 50); g.textAlign = 'left';

      if (lineT > 0 && line) { g.font = font(19); const w = g.measureText(line).width + 40; g.fillStyle = 'rgba(107,31,36,.9)'; g.fillRect(1260 - w, 74, w, 40); g.fillStyle = '#ece4d0'; g.fillText(line, 1280 - w, 100); g.font = font(13); g.fillText('염라대왕', 1270 - w, 70); }
      if (start > 0) { g.fillStyle = '#ece4d0'; g.font = font(64); g.textAlign = 'center'; g.fillText(String(Math.ceil(start)), 640, 260); g.textAlign = 'left'; }
      if (msgT > 0 && msg && !ctx.demo) {   // 예시 영상에서는 자막이 대신한다
        g.font = font(22); const w = g.measureText(msg).width + 50;
        g.fillStyle = 'rgba(107,31,36,.92)'; g.fillRect(640 - w / 2, 130, w, 46);
        g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText(msg, 640, 161); g.textAlign = 'left';
      }
    }
  }
};
