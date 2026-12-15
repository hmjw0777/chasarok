// ① 새벽 종 따라 치기: 대사가 친 장단을 기억해 맏이가 따라 친다 (3년 동안)
import { el, setImage, artImage } from '../ui.js';
import { banner } from '../minigame.js';

const YEARS = [
  { name: '1년 차', len: 4, show: true, beats: [[0, 'b'], [1, 'm'], [2, 'b'], [3, 'b']] },
  { name: '2년 차', len: 4.4, show: false, beats: [[0, 'b'], [0.75, 'm'], [1.5, 'm'], [2.6, 'b'], [3.35, 'm'], [4.1, 'b']], brother: [1.1, 2.2, 3.7] },
  { name: '3년 차', len: 4.2, show: false, beats: [[0, 'b'], [0.5, 'b'], [1, 'm'], [1.5, 'b'], [2.25, 'm'], [2.75, 'm'], [3.25, 'b'], [3.9, 'b']], stopAt: 6 }
];
const LANE = 1000, LEAD = 0.6; // 레인 너비(px), 첫 박 앞 여유(초)

export const bell = {
  info: () => ({
    title: '새벽 종',
    desc: '동관음절의 새벽. 대사가 먼저 장단을 치면, 맏이가 그대로 따라 친다.',
    how: [
      '대사의 장단을 잘 듣고 본다. 종은 Space, 목탁은 J.',
      '“따라 쳐라” 다음에 같은 장단을 같은 박자에 친다. 줄이 지나가는 자리가 박자다.',
      '2년 차부터는 어느 소리였는지 직접 기억해야 한다. 동생이 사이사이 치는 목탁(회색)은 따라 치지 않는다.',
      '처음 해 보는 놀이다. 틀려도 이야기는 이어진다.'
    ],
    keys: [['Space', '종'], ['J', '목탁']],
    grade: '맞은 박이 80% 이상이면 대성공 · 50% 이상이면 성공'
  }),

  play(ctx) {
    const r = ctx.root;
    r.innerHTML = `
      <div class="mb-bg"></div>
      <div class="mb-year"></div>
      <div class="mb-who"></div>
      <div class="mb-lane"><div class="mb-cursor"></div></div>
      <div class="mb-inst"><div class="mb-bell"><span>종</span><kbd>Space</kbd></div><div class="mb-mok"><span>목탁</span><kbd>J</kbd></div></div>
      <div class="mb-score"></div>`;
    setImage(r.querySelector('.mb-bg'), 'bg_temple');
    artImage(r.querySelector('.mb-bell'), 'mg_bell'); // 정식 그림이 오면 동그라미 대신 범종·목탁
    artImage(r.querySelector('.mb-mok'), 'mg_moktak');
    const lane = r.querySelector('.mb-lane'), cursor = r.querySelector('.mb-cursor');
    const who = r.querySelector('.mb-who'), yearEl = r.querySelector('.mb-year'), scoreEl = r.querySelector('.mb-score');
    const bellEl = r.querySelector('.mb-bell'), mokEl = r.querySelector('.mb-mok');
    const hitWin = 0.15 * ctx.ease, okWin = 0.3 * ctx.ease;
    let total = 0, counted = 0, playing = null;

    const strike = k => {
      const n = k === 'b' ? bellEl : mokEl;
      n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit');
      ctx.sfx(k === 'b' ? 'bell' : 'mok');
    };
    ctx.onKey(k => {
      if (k !== 'space' && k !== 'j') return;
      const type = k === 'space' ? 'b' : 'm';
      strike(type);
      if (playing) playing.press(type);
    });

    const xOf = (y, t) => ((t + LEAD) / (y.len + LEAD + 0.4)) * LANE;
    const drawMarks = (y, reveal) => {
      lane.querySelectorAll('.mb-mark').forEach(n => n.remove());
      const marks = y.beats.map(([t, k]) => {
        const m = el('div', 'mb-mark ' + (reveal ? k : 'q'), reveal ? (k === 'b' ? '종' : '목') : '?');
        m.style.left = xOf(y, t) + 'px';
        lane.appendChild(m);
        return m;
      });
      for (const t of y.brother || []) {
        const m = el('div', 'mb-mark bro', '목');
        m.style.left = xOf(y, t) + 'px';
        lane.appendChild(m);
      }
      return marks;
    };

    async function demo(y) {
      who.textContent = '대사가 친다';
      const marks = drawMarks(y, true);
      marks.forEach(m => m.classList.add('dim'));
      let t = -LEAD, i = 0;
      await ctx.loop(dt => {
        t += dt;
        cursor.style.left = xOf(y, t) + 'px';
        while (i < y.beats.length && t >= y.beats[i][0]) { strike(y.beats[i][1]); marks[i].classList.remove('dim'); i++; }
        if (t > y.len + 0.3) return true;
      });
    }

    async function follow(y) {
      who.textContent = '따라 쳐라';
      const marks = drawMarks(y, y.show);
      const judged = y.beats.map(() => null);
      let t = -LEAD - 1.2, bi = 0, stopped = false;
      const bro = [...(y.brother || [])];
      ctx.expose({ t: () => t, judged, beats: y.beats });
      // 박자를 맞추는 동안 들어온 입력
      playing = {
        press(type) {
          if (t < -LEAD || stopped) return;
          let best = -1, bd = 9;
          y.beats.forEach(([bt], i) => { const d = Math.abs(bt - t); if (judged[i] === null && d < bd && (y.stopAt == null || i < y.stopAt)) { bd = d; best = i; } });
          if (best >= 0 && bd <= okWin) {
            const right = y.beats[best][1] === type;
            judged[best] = right ? (bd <= hitWin ? 1 : 0.5) : 0.25;
            marks[best].classList.add(right ? (bd <= hitWin ? 'perfect' : 'ok') : 'wrong');
            marks[best].textContent = y.beats[best][1] === 'b' ? '종' : '목';
          } else {
            total = Math.max(0, total - 0.25);
            banner(r, '엇박!', 500, 'small');
          }
        }
      };
      await ctx.loop(dt => {
        t += dt;
        if (t < -LEAD) { if (Math.floor((t + 10) * 2) !== Math.floor((t - dt + 10) * 2)) ctx.sfx('tick'); }
        cursor.style.left = Math.max(0, xOf(y, Math.max(-LEAD, t))) + 'px';
        while (bro.length && t >= bro[0]) { bro.shift(); ctx.sfx('mok'); }
        // 놓친 박
        while (bi < y.beats.length && t > y.beats[bi][0] + okWin) { if (judged[bi] === null && (y.stopAt == null || bi < y.stopAt)) { judged[bi] = 0; marks[bi].classList.add('miss'); } bi++; }
        if (y.stopAt != null && !stopped && t >= y.beats[y.stopAt][0] - 0.25) {
          stopped = true;
          ctx.sfx('gong');
          who.textContent = '대사가 종채를 잡아 멈추었다.';
          banner(r, '대사: “그만.”', 1600);
          marks.slice(y.stopAt).forEach(m => m.classList.add('cut'));
          return true;
        }
        if (t > y.len + okWin + 0.2) return true;
      });
      if (stopped) await ctx.wait(1500);
      playing = null;
      const n = y.stopAt ?? y.beats.length;
      const got = judged.slice(0, n).reduce((a, b) => a + (b || 0), 0);
      total += got; counted += n;
      scoreEl.textContent = `맞춘 박 ${Math.round((total / counted) * 100)}%`;
    }

    return (async () => {
      for (const y of YEARS) {
        if (ctx.dead) return;
        yearEl.textContent = y.name;
        banner(r, y.name, 1200);
        await ctx.wait(1300);
        await demo(y);
        await ctx.wait(500);
        await follow(y);
        await ctx.wait(700);
      }
      const rate = counted ? total / counted : 0;
      return rate >= 0.8 ? 'great' : rate >= 0.5 ? 'good' : 'fail';
    })();
  }
};
