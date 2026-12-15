// ⑨' 마지막 포박 줄다리기: 염라의 몸짓을 읽고 버티거나 당긴다 (보스전의 끝에 한 번)
import { data } from '../state.js';
import { loadImage, ready, drawFit } from '../ui.js';
import { makeCanvas, banner } from '../minigame.js';

const MOVES = {
  pull: { name: '어깨를 뒤로 젖힌다', tip: '버텨라! (← / A 누르고 있기)', color: '#a8382a' },
  slack: { name: '숨을 몰아쉰다', tip: '지금 당겨라! (→ / D 연타)', color: '#4f7a3a' },
  shake: { name: '줄을 좌우로 턴다', tip: '← → 를 번갈아 눌러 균형을 잡아라', color: '#b08a3e' }
};
const STAGE_LINES = ['염라대왕: 이승의 사령 따위가!', '염라대왕: ……제법이구나.', '염라대왕: 하하하! 좋다, 끝까지 당겨 보아라!'];

export const tug = {
  info: () => ({
    title: '마지막 포박',
    desc: '오랏줄이 염라대왕의 몸을 감았다. 이제 힘으로 끌어와야 한다.',
    how: [
      '가운데 매듭을 강림 쪽 끝까지 끌어오면 이긴다.',
      '염라가 어깨를 젖히면 크게 당긴다: ← 를 누르고 버텨라. 이때 당기면 손이 미끄러진다.',
      '숨을 몰아쉬면 틈이다: → 를 연타해 끌어와라.',
      '줄을 털면 ← → 를 번갈아 눌러 균형을 잡는다. 몸짓은 미리 보인다.'
    ],
    keys: [['→ / D', '당기기 (연타)'], ['← / A', '버티기 (누르고 있기)']],
    grade: '30초 안에 끌어오면 대성공 · 40초 안에 성공'
  }),

  play(ctx) {
    const g = makeCanvas(ctx.root);
    // 줄 당기는 정식 그림(mg_*_pull)이 오면 그것을, 없으면 지금 초상
    const imgs = {
      y: loadImage(['mg_yeomra_pull', data.enemies.yeomra?.image || 'char_yeomra']),
      k: loadImage(['mg_gangrim_pull', data.config.portraits?.['강림'] || 'char_gangrim'])
    };
    const posed = img => img.dataset.name?.startsWith('mg_');
    const mult = 1.2 * (1 + 0.05 * ctx.stat('str')) * (ctx.easy ? 1.3 : 1);
    const limit = 40;
    let pos = 0;          // 0 → 100 이면 강림 승리
    let move = null, phase = 'count', phT = 2.2, stage = 0, lastMove = '', lastKey = '', time = 0, flashT = 0, shownStage = -1;
    let line = STAGE_LINES[0], lineT = 0;

    ctx.expose({ get pos() { return pos; }, get phase() { return phase; }, get move() { return move; }, get time() { return time; } });
    const tele = () => 0.6 * ctx.ease;
    const dur = () => [2.2, 1.8, 1.4][stage];
    const nextMove = () => {
      const pool = Object.keys(MOVES).filter(m => m !== lastMove);
      lastMove = pool[Math.floor(Math.random() * pool.length)];
      return lastMove;
    };

    ctx.onKey(k => {
      if (phase === 'count' || phase === 'end') return;
      if (k === 'right') {
        if (phase === 'act' && move === 'pull') { pos -= 3; flashT = 0.15; ctx.sfx('bad'); }
        else if (phase === 'act' && move === 'slack') { pos += 3.2 * mult; ctx.sfx('rope'); }
        else if (phase === 'act' && move === 'shake') { pos += lastKey === 'left' ? 1.7 * mult : -1.5; }
        else pos += 1.4 * mult;
      }
      if (k === 'left' && phase === 'act' && move === 'shake') pos += lastKey === 'right' ? 1.7 * mult : -1.5;
      if (k === 'left' || k === 'right') lastKey = k;
    });

    return ctx.loop(dt => {
      phT -= dt;
      if (phase !== 'count') time += dt;
      lineT -= dt;
      // 단계
      stage = pos >= 70 ? 2 : pos >= 35 ? 1 : 0;
      if (stage !== shownStage && phase !== 'count') { shownStage = stage; line = STAGE_LINES[stage]; lineT = 2.2; }
      if (phase === 'count' && phT <= 0) { phase = 'rest'; phT = 0.8; banner(ctx.root, '당겨라!', 800); shownStage = 0; lineT = 2.2; }
      else if (phase === 'rest' && phT <= 0) { phase = 'tell'; move = nextMove(); phT = tele(); ctx.sfx('tick'); }
      else if (phase === 'tell' && phT <= 0) { phase = 'act'; phT = dur(); ctx.sfx(move === 'pull' ? 'drum' : 'whoosh'); }
      else if (phase === 'act' && phT <= 0) { phase = 'rest'; phT = 0.8; move = null; }
      // 염라의 힘
      if (phase === 'rest' || phase === 'tell') pos -= 5 * dt;
      if (phase === 'act' && move === 'pull') pos -= (ctx.keys.has('left') && !ctx.keys.has('right') ? 3 : 26) * dt;
      if (phase === 'act' && move === 'shake') pos -= 4 * dt;
      pos = Math.max(-100, Math.min(100, pos));
      flashT -= dt;
      draw();
      if (pos >= 100) { phase = 'end'; ctx.sfx('victory'); return time <= 30 ? 'great' : 'good'; }
      if (time >= limit || pos <= -100) { phase = 'end'; ctx.sfx('fail'); return 'fail'; }
    });

    function draw() {
      g.fillStyle = '#3a2d26'; g.fillRect(0, 0, 1280, 674);
      g.fillStyle = '#5a4234'; g.fillRect(0, 470, 1280, 204);
      // 인물
      const pull = phase === 'act' && move === 'pull';
      const yx = 900 + (pull ? 18 : 0) + (move === 'shake' && phase === 'act' ? Math.sin(performance.now() / 40) * 10 : 0);
      if (posed(imgs.k)) { const lean = Math.max(0, Math.min(1, (pos + 100) / 200)); drawFit(g, imgs.k, 190 - lean * 20, 500, 380); }
      else if (ready(imgs.k)) g.drawImage(imgs.k, 40, 140, 300, 340);
      else { g.fillStyle = '#2c3e5c'; g.fillRect(120, 220, 120, 250); }
      if (posed(imgs.y)) drawFit(g, imgs.y, yx + 170, 500, 420);
      else if (ready(imgs.y)) g.drawImage(imgs.y, yx, 90, 340, 400);
      else { g.fillStyle = '#6e1f18'; g.fillRect(yx + 80, 160, 180, 320); }
      // 줄
      const knotX = 640 - pos * 3;
      const wob = move === 'shake' && phase === 'act' ? Math.sin(performance.now() / 35) * 14 : 0;
      g.strokeStyle = '#a8382a'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(260, 330); g.quadraticCurveTo(knotX, 340 + wob, 1000, 300); g.stroke();
      g.fillStyle = '#f3d99a'; g.beginPath(); g.arc(knotX, 336 + wob / 2, 16, 0, 7); g.fill();
      // 눈금
      g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(240, 560, 800, 26);
      g.fillStyle = '#2c3e5c'; g.fillRect(640, 560, Math.max(0, pos) * 4, 26);
      g.fillStyle = '#a8382a'; g.fillRect(640 + Math.min(0, pos) * 4, 560, Math.max(0, -pos) * 4, 26);
      g.fillStyle = '#1d1a16'; g.fillRect(638, 554, 4, 38);
      g.font = '18px "Nanum Myeongjo", serif'; g.fillStyle = '#efe6d2';
      g.fillText('강림 쪽 끝', 240, 615); g.fillText('염라 쪽', 970, 615);
      // 몸짓 알림
      if (phase === 'tell' || phase === 'act') {
        const m = MOVES[move];
        g.fillStyle = phase === 'tell' ? 'rgba(239,230,210,.85)' : m.color;
        g.fillRect(820, 40, 420, 86);
        g.fillStyle = phase === 'tell' ? '#1d1a16' : '#efe6d2';
        g.font = 'bold 24px "Nanum Myeongjo", serif'; g.fillText(`염라가 ${m.name}`, 838, 76);
        g.font = '19px "Nanum Myeongjo", serif'; g.fillText(phase === 'tell' ? '곧 온다…' : m.tip, 838, 108);
      }
      if (phase === 'count') {
        g.fillStyle = '#efe6d2'; g.font = 'bold 72px "Nanum Myeongjo", serif'; g.textAlign = 'center';
        g.fillText(String(Math.ceil(phT)), 640, 260); g.textAlign = 'left';
      }
      // 대사·시간
      if (lineT > 0) { g.fillStyle = 'rgba(20,16,12,.8)'; g.fillRect(40, 40, 560, 50); g.fillStyle = '#efe6d2'; g.font = '21px "Nanum Myeongjo", serif'; g.fillText(line, 60, 73); }
      g.fillStyle = '#efe6d2'; g.font = '20px "Nanum Myeongjo", serif';
      g.fillText(`${stage + 1}단계 · 남은 시간 ${Math.max(0, Math.ceil(limit - time))}초`, 520, 650);
      if (flashT > 0) { g.fillStyle = 'rgba(168,56,42,.3)'; g.fillRect(0, 0, 1280, 674); g.fillStyle = '#efe6d2'; g.fillText('손이 미끄러졌다!', 560, 200); }
    }
  }
};
