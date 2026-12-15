// ④ 주막 윷놀이 (짧은 판): 말 2개씩, 먼저 말 1개를 내보내면 이긴다
import { el, esc, artImage } from '../ui.js';
import { banner } from '../minigame.js';

const S = 84;
const POS = { C: [210, 210], a1: [350, 70], a2: [280, 140], b1: [70, 70], b2: [140, 140], a3: [280, 280], a4: [350, 350], o0: [420, 420] };
for (let i = 1; i < 20; i++) {
  POS['o' + i] = i < 5 ? [420, 420 - i * S] : i < 10 ? [420 - (i - 5) * S, 0] : i < 15 ? [0, (i - 10) * S] : [(i - 15) * S, 420];
}
const OUT = Array.from({ length: 19 }, (_, i) => 'o' + (i + 1));
function seqFrom(n) {
  if (n === 'home') return [...OUT, 'FIN'];
  if (n === 'o5') return ['a1', 'a2', 'C', 'a3', 'a4', 'FIN'];
  if (n === 'o10') return ['b1', 'b2', 'C', 'a3', 'a4', 'FIN'];
  if (n[0] === 'o') return [...OUT.slice(Number(n.slice(1))), 'FIN'];
  const diag = { a1: ['a2', 'C'], a2: ['C'], b1: ['b2', 'C'], b2: ['C'], C: [], a3: [], a4: [] }[n];
  const tail = n === 'a3' ? ['a4', 'FIN'] : n === 'a4' ? ['FIN'] : ['a3', 'a4', 'FIN'];
  return [...diag, ...tail];
}
const dest = (n, steps) => { const s = seqFrom(n); return s[Math.min(steps, s.length) - 1]; };
const left = n => (n === 'home' ? 20 : n === 'FIN' ? 0 : seqFrom(n).length);
const THROWS = [['도', 1, 0.2], ['개', 2, 0.33], ['걸', 3, 0.3], ['윷', 4, 0.12], ['모', 5, 0.05]];
const GOSSIP = [
  '노인: 허허, 잡혔구먼! 과양 댁 하녀 옥단이는 해 질 녘마다 물허벅을 이고 연못가로 간다더라. 뭘 그리 울고 오는지.',
  '노인: 말이 잡히는 건 한순간이지. 과양 영감은 요새 밤마다 술독에 빠져, 누가 무얼 물어도 입을 꾹 다문다지.',
  '노인: 업고 가다 잡히면 둘 다 돌아가는 법이여.',
  '노인: 옛날엔 이 주막에 바다 건너 손님들도 꽤 들렀지. 요샌 통 없어.',
  '노인: 윷은 손목이야, 손목. 힘으로 던지면 낙이 난다니까.'
];

export const yut = {
  info: () => ({
    title: '주막 윷놀이',
    desc: '노인 둘이 윷판을 벌였다. 한 판 끼어 볼까.',
    how: [
      'Space 로 힘 막대를 멈춰 윷을 던진다. 가운데에 가까울수록 ‘낙’이 줄어든다.',
      '윷·모가 나오거나 상대 말을 잡으면 한 번 더 던진다. 내 말끼리 만나면 업고 간다.',
      '모서리에 딱 멈추면 다음엔 지름길로 간다.',
      '말 2개 중 먼저 1개를 내보내면 이긴다. 말을 잡고 잡힐 때마다 노인들의 수다가 들린다.'
    ],
    keys: [['Space', '던지기'], ['1 / 2', '움직일 말']],
    grade: '이기면 엽전 4냥'
  }),

  play(ctx) {
    const r = ctx.root;
    r.innerHTML = `
      <div class="my-wrap">
        <div class="my-board"><div class="my-mat"></div><div class="my-lines"></div></div>
        <div class="my-side sheet">
          <div class="my-turn"></div>
          <div class="my-gauge"><i></i><b></b></div>
          <div class="my-throw"></div>
          <div class="my-sticks"></div>
          <div class="my-pick"></div>
          <div class="my-log"></div>
        </div>
      </div>`;
    const board = r.querySelector('.my-board');
    artImage(r.querySelector('.my-mat'), 'mg_mat'); // 멍석 그림이 오면 판 밑에 깔린다
    const sticksEl = r.querySelector('.my-sticks');
    // 윷가락 그림(mg_yut_flat·mg_yut_round)이 있으면 던진 결과를 네 가락으로 보여 준다. 없으면 글자만
    const showSticks = res => {
      sticksEl.innerHTML = '';
      if (!res[1]) return; // 낙
      const flat = res[1] === 5 ? 0 : res[1];
      const order = [0, 1, 2, 3].map(i => (i < flat ? 'flat' : 'round')).sort(() => Math.random() - 0.5);
      for (const k of order) { const st = el('i', 'my-stick'); st.style.transform = `rotate(${(Math.random() * 16 - 8).toFixed(1)}deg)`; sticksEl.appendChild(st); artImage(st, 'mg_yut_' + k); }
    };
    for (const [id, [x, y]] of Object.entries(POS)) {
      const big = ['o0', 'o5', 'o10', 'o15', 'C'].includes(id);
      const d = el('div', 'my-node' + (big ? ' big' : ''));
      d.style.left = x + 'px'; d.style.top = y + 'px';
      board.appendChild(d);
    }
    const turnEl = r.querySelector('.my-turn'), throwEl = r.querySelector('.my-throw'), pickEl = r.querySelector('.my-pick'), logEl = r.querySelector('.my-log');
    const gauge = r.querySelector('.my-gauge b');
    const pieces = { me: ['home', 'home'], ai: ['home', 'home'] };
    let gossipI = 0, gaugeV = 0, gaugeOn = false, gaugeRes = null, pickRes = null;
    const log = t => { const p = el('p', '', esc(t)); logEl.prepend(p); while (logEl.children.length > 4) logEl.lastChild.remove(); };

    const tokens = {};
    const drawPieces = () => {
      board.querySelectorAll('.my-tok').forEach(t => t.remove());
      for (const side of ['me', 'ai']) {
        const groups = {};
        pieces[side].forEach((n, i) => { (groups[n] ||= []).push(i); });
        Object.entries(groups).forEach(([n, idx]) => {
          if (n === 'FIN') return;
          const t = el('div', `my-tok ${side}`, idx.map(i => i + 1).join('+'));
          if (n === 'home') { t.classList.add('home'); t.style.left = (side === 'me' ? 470 : 470) + 'px'; t.style.top = (side === 'me' ? 470 : -40) + (idx[0] * 0) + 'px'; t.textContent = `${side === 'me' ? '내' : '노인'} 말 ${idx.length}`; }
          else { const [x, y] = POS[n]; t.style.left = x + (side === 'me' ? -9 : 9) + 'px'; t.style.top = y + (side === 'me' ? -9 : 9) + 'px'; }
          board.appendChild(t);
        });
      }
      void tokens;
    };

    const roll = (center = 0.5) => {
      const nak = 0.25 * (1 - center) * (ctx.easy ? 0.5 : 1);
      if (Math.random() < nak) return ['낙', 0];
      let x = Math.random();
      for (const [n, s, p] of THROWS) { if ((x -= p) < 0) return [n, s]; }
      return ['개', 2];
    };
    const options = side => {
      const seen = new Set();
      return pieces[side].map((n, i) => ({ i, n })).filter(o => o.n !== 'FIN' && !seen.has(o.n) && seen.add(o.n));
    };
    const doMove = (side, from, steps) => {
      const to = dest(from, steps);
      const other = side === 'me' ? 'ai' : 'me';
      pieces[side] = pieces[side].map(n => (n === from ? to : n));
      let captured = false;
      if (to !== 'FIN' && pieces[other].includes(to)) {
        pieces[other] = pieces[other].map(n => (n === to ? 'home' : n));
        captured = true;
        ctx.sfx('clang');
        log(`${side === 'me' ? '강림' : '노인'}이 말을 잡았다!`);
        const gtxt = GOSSIP[gossipI++ % GOSSIP.length];
        banner(r, gtxt, 3800, 'gossip');
        log(gtxt);
      } else ctx.sfx('mok');
      drawPieces();
      return captured;
    };

    const waitGauge = () => new Promise(res => { gaugeOn = true; gaugeRes = res; });
    ctx.onKey(k => {
      if (k === 'space' && gaugeOn) { gaugeOn = false; const c = 1 - Math.abs(gaugeV - 0.5) * 2; gaugeRes(c); }
      if ((k === '1' || k === '2') && pickRes) { const b = pickEl.querySelectorAll('button')[Number(k) - 1]; if (b) b.click(); }
    });
    // 힘 막대 움직이기
    ctx.loop(dt => {
      if (gaugeOn) { gaugeV = (gaugeV + dt * 0.9) % 2; }
      const v = gaugeV > 1 ? 2 - gaugeV : gaugeV;
      gauge.style.left = v * 100 + '%';
      if (ctx.dead) return true;
    });

    const turn = async side => {
      let again = true;
      while (again) {
        again = false;
        turnEl.textContent = side === 'me' ? '강림의 차례 — Space 로 던진다' : '노인의 차례';
        let res;
        if (side === 'me') { const c = await waitGauge(); const g = gaugeV > 1 ? 2 - gaugeV : gaugeV; res = roll(1 - Math.abs(g - 0.5) * 2); void c; }
        else { await ctx.wait(700); res = roll(0.6 + Math.random() * 0.4); }
        ctx.sfx('dice');
        throwEl.textContent = res[0];
        showSticks(res);
        log(`${side === 'me' ? '강림' : '노인'}: ${res[0]}${res[1] ? '' : '! (무효)'}`);
        if (!res[1]) { await ctx.wait(600); continue; }
        if (res[1] >= 4) again = true;
        const opts = options(side);
        let pick;
        if (opts.length === 1) pick = opts[0];
        else if (side === 'me') {
          pickEl.innerHTML = '';
          pick = await new Promise(res2 => {
            opts.forEach((o, k) => {
              const to = dest(o.n, res[1]);
              const b = el('button', 'btn', `${k + 1}. 말 ${o.i + 1} → ${to === 'FIN' ? '나간다!' : o.n === 'home' ? '판에 올린다' : '앞으로'}`);
              b.type = 'button';
              b.onclick = () => { pickEl.innerHTML = ''; pickRes = null; res2(o); };
              pickEl.appendChild(b);
            });
            pickRes = res2;
          });
        } else {
          const score = o => { const to = dest(o.n, res[1]); return (to === 'FIN' ? 1000 : 0) + (pieces.me.includes(to) ? 200 : 0) + (left(o.n) - left(to)) * 3 - left(to); };
          pick = opts.sort((a, b) => score(b) - score(a))[0];
          await ctx.wait(500);
        }
        if (doMove(side, pick.n, res[1])) again = true;
        if (pieces[side].includes('FIN')) return true;
        await ctx.wait(400);
      }
      return false;
    };

    drawPieces();
    return (async () => {
      while (!ctx.dead) {
        if (await turn('me')) { turnEl.textContent = '강림이 이겼다!'; ctx.sfx('victory'); await ctx.wait(1200); return 'great'; }
        if (ctx.dead) return;
        if (await turn('ai')) { turnEl.textContent = '노인이 이겼다.'; await ctx.wait(1200); return 'fail'; }
      }
    })();
  }
};
