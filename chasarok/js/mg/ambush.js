// ⑧ 행차 매복: 횃불을 피해 바위 사이를 옮겨 가다, 가마꾼이 교대하는 틈에 뛰쳐나간다
import { makeCanvas, banner } from '../minigame.js';
import { loadImage, ready, drawFit } from '../ui.js';

const GROUND = 540;
const ROCKS = [140, 400, 660, 900];
const GUARDS = [ // 횃불 빛이 땅을 쓰는 구간
  { x: 330, amp: 210, w: 2.1, ph: 0, base: 400 },
  { x: 820, amp: 190, w: 1.6, ph: 1.7, base: 700 }
];

export const ambush = {
  info: s => ({
    title: '행차 매복',
    desc: '고갯마루 바위 뒤에 숨어 염라의 가마에 다가간다.',
    how: [
      '← → 로 다음 바위로 옮겨 간다. 옮겨 가는 동안에는 몸이 드러난다.',
      '횃불 빛(노란 띠)이 쓸고 지나가는 순간을 피해 움직여라. 두 번 걸리면 들킨다.',
      '마지막 바위에서, 가마가 내려앉고 가마꾼이 교대하는 틈에 Space 로 뛰쳐나간다.',
      '틈이 오기 전에 뛰쳐나가면 들킨다.'
    ],
    keys: [['← →', '바위 옮기기'], ['Space', '뛰쳐나가기']],
    grade: '한 번도 걸리지 않고 틈이 열린 직후에 뛰면 대성공 · 틈 안에 뛰면 성공'
  }),

  play(ctx) {
    const g = makeCanvas(ctx.root);
    // 정식 그림: 각각 있으면 쓰고, 없으면 지금 도형. 강림은 전투 그림(char_gangrim_battle)을 줄여 쓴다
    const art = { bg: loadImage('bg_pass'), kago: loadImage('mg_palanquin'), bearer: loadImage('mg_bearer'), guard: loadImage('mg_guard_torch'),
      rock: loadImage('mg_rock'), me: loadImage('char_gangrim_battle') };
    const hint = ctx.has(ctx.p.hintIf || { flag: 'iwon_ally' });
    const moveT = 0.75 / (1 + 0.05 * ctx.stat('str'));
    const gapLen = 2 * ctx.ease;
    const greatWin = 1 * ctx.ease;
    let at = 0, from = 0, prog = 1, caught = 0, inv = 0, t = 0, msg = '', msgT = 0, result = null, dash = 0, flashT = 0;
    // 가마: carry(지고 감) → gap(교대 틈)
    let cycle = 'carry', cyT = 6;
    const say = (m, s = 1.6) => { msg = m; msgT = s; };
    ctx.expose({ get at() { return at; }, get prog() { return prog; }, get cycle() { return cycle; }, get cyT() { return cyT; }, get t() { return t; }, get caught() { return caught; }, ROCKS, GUARDS });
    if (hint) say('이원사자: “고개를 넘을 때 가마꾼이 바뀐다.” 아래 막대를 보아라.', 3);

    ctx.onKey(k => {
      if (result || dash) return;
      if (prog < 1) return;
      if (k === 'right' && at < ROCKS.length - 1) { from = at; at++; prog = 0; ctx.sfx('brush'); }
      else if (k === 'left' && at > 0) { from = at; at--; prog = 0; ctx.sfx('brush'); }
      else if (k === 'space') {
        if (at !== ROCKS.length - 1) { say('아직 가마가 멀다.'); return; }
        if (cycle === 'gap') { dash = 0.01; result = caught === 0 && cyT > gapLen - greatWin ? 'great' : 'good'; ctx.sfx('whoosh'); }
        else { result = 'fail'; dash = 0.01; say('귀졸: 바위 뒤에 누가 있다!'); ctx.sfx('alert'); }
      }
    });

    return ctx.loop(dt => {
      t += dt;
      cyT -= dt;
      if (cyT <= 0) {
        if (cycle === 'carry') { cycle = 'gap'; cyT = gapLen; ctx.sfx('gong'); }
        else { cycle = 'carry'; cyT = 5 + Math.random() * 2; }
      }
      if (prog < 1) prog = Math.min(1, prog + dt / moveT);
      inv -= dt;
      const px = prog < 1 ? ROCKS[from] + (ROCKS[at] - ROCKS[from]) * prog : ROCKS[at];
      const exposed = prog < 1;
      const beams = GUARDS.map(b => b.base + Math.sin(t * b.w + b.ph) * b.amp);
      if (exposed && inv <= 0 && t > 3 && !dash && beams.some(c => Math.abs(c - px) < 60 / (ctx.easy ? 1.4 : 1))) {
        caught++; inv = 1.4; at = from; prog = 1; ctx.sfx('alert'); flashT = 0.4;
        if (caught >= 2) { result = 'fail'; say('귀졸: 거기 누구냐! 매복이다!'); dash = 0.01; }
        else say('귀졸: …방금 무언가 움직였나? (한 번 더 걸리면 들킨다)', 2);
      }
      if (dash) { dash += dt; if (dash > 1.3) return result; }
      msgT -= dt;
      flashT -= dt;
      draw(px, exposed, beams);
    });

    function draw(px, exposed, beams) {
      // 하늘과 고개
      if (ready(art.bg)) { g.drawImage(art.bg, 0, 0, 1280, 720); g.fillStyle = 'rgba(14,12,10,.35)'; g.fillRect(0, 0, 1280, 674); }
      else {
        g.fillStyle = '#5a5146'; g.fillRect(0, 0, 1280, 674);
        g.fillStyle = '#7a6d5c'; g.beginPath(); g.moveTo(0, 400); g.quadraticCurveTo(640, 250, 1280, 380); g.lineTo(1280, 674); g.lineTo(0, 674); g.fill();
        g.fillStyle = '#9b8b72'; g.fillRect(0, GROUND, 1280, 134);
      }
      // 행렬과 가마
      const lowered = cycle === 'gap';
      const kx = 1110, ky = lowered ? 470 : 430 + Math.sin(performance.now() / 180) * 4;
      const bearers = lowered ? [kx - 150, kx + 150] : [kx - 95, kx + 95];
      if (!drawFit(g, art.kago, kx, ky + 30, 130)) {
        g.fillStyle = '#6e1f18'; g.fillRect(kx - 70, ky - 80, 140, 100);
        g.fillStyle = '#b08a3e'; g.fillRect(kx - 80, ky - 92, 160, 16); g.fillRect(kx - 110, ky + 10, 220, 8);
      }
      g.fillStyle = '#1d1a16';
      for (const bx of bearers) {
        // 교대 중에는 가마꾼이 가마 바깥을 보고 쉰다 (그림을 좌우로 뒤집음)
        if (drawFit(g, art.bearer, bx, GROUND, 104, lowered && bx < kx)) continue;
        g.beginPath(); g.arc(bx, GROUND - 60, 14, 0, 7); g.fill(); g.fillRect(bx - 10, GROUND - 48, 20, 48);
      }
      g.font = '18px "Nanum Myeongjo", serif'; g.fillStyle = '#efe6d2';
      g.fillText(lowered ? '가마꾼 교대 중!' : '염라대왕의 가마', kx - 64, ky - 104);
      // 귀졸과 횃불 빛
      GUARDS.forEach((b, i) => {
        if (!drawFit(g, art.guard, b.x, 360, 110)) {
          g.fillStyle = '#2c2620'; g.beginPath(); g.arc(b.x, 300, 14, 0, 7); g.fill(); g.fillRect(b.x - 11, 312, 22, 46);
          g.fillStyle = '#e8a33a'; g.beginPath(); g.arc(b.x + 16, 296, 7, 0, 7); g.fill();
        }
        g.fillStyle = 'rgba(243,200,90,.28)';
        g.beginPath(); g.moveTo(b.x + 16, 296); g.lineTo(beams[i] - 60, GROUND + 20); g.lineTo(beams[i] + 60, GROUND + 20); g.fill();
        g.fillStyle = 'rgba(243,200,90,.55)'; g.fillRect(beams[i] - 60, GROUND, 120, 14);
      });
      // 바위
      ROCKS.forEach((x, i) => {
        if (!drawFit(g, art.rock, x, GROUND + 4, 104)) { g.fillStyle = '#3e3a35'; g.beginPath(); g.ellipse(x, GROUND - 40, 70, 58, 0, Math.PI, 0); g.fill(); g.fillRect(x - 70, GROUND - 40, 140, 40); }
        if (i === ROCKS.length - 1) { g.fillStyle = '#efe6d2'; g.font = '15px "Nanum Myeongjo", serif'; g.fillText('마지막 바위', x - 38, GROUND + 30); }
      });
      // 강림
      const y = dash ? GROUND - 40 - Math.sin(Math.min(1, dash) * Math.PI) * 60 : exposed ? GROUND - 46 : GROUND - 30;
      const x = dash ? px + (1110 - px) * Math.min(1, dash / 0.8) : px;
      g.globalAlpha = inv > 0 ? 0.5 + Math.sin(performance.now() / 50) * 0.3 : 1;
      if (ready(art.me)) {
        // 숨어 있을 때는 바위 뒤로 몸을 낮추고 흐리게, 움직이거나 뛰쳐나갈 때는 다 드러난다
        if (!(exposed || dash)) g.globalAlpha *= 0.6;
        const mh = exposed || dash ? 96 : 70;
        drawFit(g, art.me, x, y + 26, mh);
      } else {
        g.fillStyle = exposed || dash ? '#2c3e5c' : 'rgba(44,62,92,.55)';
        g.beginPath(); g.arc(x, y - 22, 12, 0, 7); g.fill(); g.fillRect(x - 10, y - 10, 20, 36);
      }
      g.globalAlpha = 1;
      if (flashT > 0) { g.fillStyle = 'rgba(168,56,42,.25)'; g.fillRect(0, 0, 1280, 674); }
      // HUD
      g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(20, 20, 300, 50);
      g.fillStyle = '#1d1a16'; g.font = '19px "Nanum Myeongjo", serif';
      g.fillText(`걸린 횟수 ${'●'.repeat(caught)}${'○'.repeat(2 - caught)}  (두 번이면 들킨다)`, 32, 52);
      if (hint) {
        const total = cycle === 'carry' ? null : gapLen;
        g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(380, 610, 520, 44);
        g.fillStyle = '#1d1a16'; g.fillText(cycle === 'carry' ? '교대까지' : '틈!', 392, 640);
        g.fillStyle = '#b9ad94'; g.fillRect(480, 622, 400, 20);
        g.fillStyle = cycle === 'carry' ? '#b08a3e' : '#4f7a3a';
        g.fillRect(480, 622, 400 * (cycle === 'carry' ? 1 - Math.min(1, cyT / 7) : cyT / total), 20);
      }
      if (msgT > 0) {
        g.fillStyle = 'rgba(20,16,12,.85)'; g.fillRect(240, 90, 800, 50);
        g.fillStyle = '#efe6d2'; g.font = '20px "Nanum Myeongjo", serif'; g.textAlign = 'center'; g.fillText(msg, 640, 122); g.textAlign = 'left';
      }
    }
  }
};
