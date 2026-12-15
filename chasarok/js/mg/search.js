// ② 대청 수색: 처가 곡하며 고개를 숙이는 틈에 수상한 곳을 살핀다
import { data } from '../state.js';
import { el, esc, setImage, artImage } from '../ui.js';
import { banner } from '../minigame.js';

export const search = {
  info: () => ({
    title: '대청 수색',
    desc: '곡하는 과양생이 처의 눈을 피해 대청을 살핀다.',
    how: [
      '살필 곳을 누르면 잠시 살핀다 (숫자 키로도 고를 수 있다).',
      '처가 보고 있을 때 살피면 눈치가 오른다. 수상한 곳일수록 많이 오른다.',
      '흐느끼는 소리가 들리면 곧 고개를 숙인다. 그 틈에 살피면 눈치가 오르지 않는다.',
      '눈치가 가득 차면 쫓겨난다. 찾은 것은 남는다.'
    ],
    keys: [['클릭', '살피기'], ['1~7', '살필 곳']],
    grade: '핵심 단서 3곳: 모두 찾으면 대성공 · 2곳 성공'
  }),

  play(ctx) {
    const p = ctx.p;
    const found = (ctx.persist.found ||= []);
    const spots = p.spots;
    const keyTotal = spots.filter(s => s.key).length;
    const inspectTime = Math.max(0.7, 1.6 - 0.08 * ctx.stat('wis')) / (ctx.easy ? 1.3 : 1);
    let time = (p.time || 60) * (ctx.easy ? 1.3 : 1);
    let sus = 0, kicked = false, finished = false;
    // 처: watch(보는 중) → sob(흐느낌, 곧 숙임) → bow(고개 숙임)
    let wife = 'bow', wifeT = 3;
    let busy = null; // { spot, t }

    const r = ctx.root;
    r.innerHTML = `
      <div class="ms-room"></div>
      <div class="ms-hud">
        <div class="ms-gauge"><span>눈치</span><div class="bar"><i></i></div></div>
        <div class="ms-time"></div>
        <div class="ms-wife"><div class="ms-face"></div><div class="ms-wstate"></div></div>
      </div>
      <div class="ms-log">대청을 둘러본다. 어디부터 살필까.</div>
      <button class="btn ms-end" type="button">수색을 마친다</button>`;
    setImage(r.querySelector('.ms-room'), p.bg || 'bg_gwayang_house');
    const facePortrait = data.config.portraits?.['과양생이 처'];
    setImage(r.querySelector('.ms-face'), facePortrait);
    const room = r.querySelector('.ms-room');
    const bar = r.querySelector('.ms-gauge i');
    const timeEl = r.querySelector('.ms-time');
    const wst = r.querySelector('.ms-wstate');
    const wbox = r.querySelector('.ms-wife');
    const logEl = r.querySelector('.ms-log');
    const log = t => { logEl.textContent = t; };

    const nodes = spots.map((s, i) => {
      const b = el('button', 'ms-spot' + (found.includes(s.id) ? ' done' : ''),
        `<span class="n">${i + 1}</span>${esc(s.name)}<i class="prog"></i>`);
      b.type = 'button';
      Object.assign(b.style, { left: s.x + '%', top: s.y + '%' });
      b.onclick = () => pick(i);
      room.appendChild(b);
      return b;
    });
    const pick = i => {
      if (busy || ctx.paused || finished) return;
      const s = spots[i];
      if (found.includes(s.id)) { log(`${s.name}: 이미 살폈다.`); return; }
      busy = { i, t: 0 };
      nodes[i].classList.add('busy');
      ctx.sfx('brush');
    };
    ctx.onKey(k => { const n = Number(k); if (n >= 1 && n <= spots.length) pick(n - 1); });
    r.querySelector('.ms-end').onclick = () => { finished = true; };

    const setWife = (st, t) => {
      wife = st; wifeT = t;
      wbox.dataset.st = st;
      wst.textContent = st === 'watch' ? '이쪽을 본다' : st === 'sob' ? '흐느낀다…' : '고개를 숙이고 곡한다';
      // 상태별 정식 그림(곁눈질·엎드려 곡함)이 있으면 바꿔 끼우고, 없으면 지금 초상 그대로
      artImage(wbox.querySelector('.ms-face'), [{ watch: 'mg_wife_watch', bow: 'mg_wife_bow' }[st], facePortrait].filter(Boolean));
      if (st === 'sob') ctx.sfx('sob');
    };
    setWife('bow', 3);

    return ctx.loop(dt => {
      time -= dt;
      wifeT -= dt;
      if (wifeT <= 0) {
        if (wife === 'bow') setWife('watch', (6 + Math.random() * 3) * (ctx.easy ? 0.8 : 1));
        else if (wife === 'watch') setWife('sob', 1.0 * ctx.ease);
        else setWife('bow', 2.5 * ctx.ease);
      }
      if (busy) {
        const s = spots[busy.i];
        busy.t += dt;
        nodes[busy.i].querySelector('.prog').style.width = Math.min(100, (busy.t / inspectTime) * 100) + '%';
        if (wife !== 'bow' && ctx.elapsed > 2) {
          sus += ((s.suspicious ? 35 : 10) / inspectTime) * dt / (ctx.easy ? 1.5 : 1);
        }
        if (busy.t >= inspectTime) {
          nodes[busy.i].classList.remove('busy');
          nodes[busy.i].classList.add('done');
          found.push(s.id);
          log(s.text);
          if (s.effects) ctx.give(s.effects);
          if (s.key) { ctx.sfx('chime'); banner(r, '핵심 단서!', 1100); }
          busy = null;
        }
      }
      sus = Math.max(0, sus - dt * 1.5);
      if (sus >= 100) { kicked = true; }
      bar.style.width = Math.min(100, sus) + '%';
      bar.parentNode.classList.toggle('hot', sus > 65);
      timeEl.textContent = `남은 시간 ${Math.max(0, Math.ceil(time))}초`;
      const keys = spots.filter(s => s.key && found.includes(s.id)).length;
      if (kicked || time <= 0 || finished || (keys >= keyTotal && !busy && spots.every(s => found.includes(s.id)))) {
        if (kicked) { log('과양생이 처: 상중인 집에서 무얼 뒤지시오! 당장 나가시오!'); ctx.sfx('bad'); }
        ctx.persist.kicked = kicked;
        return keys >= keyTotal ? (kicked ? 'good' : 'great') : keys >= keyTotal - 1 && !kicked ? 'good' : 'fail';
      }
    });
  }
};
