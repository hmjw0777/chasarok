// ⑤ 일흔여덟 갈래 길: 신들에게 들은 ‘저승길 규칙’으로 길의 표시를 읽어 고른다
import { el, esc, artImage } from '../ui.js';
import { banner } from '../minigame.js';

const RULES = [
  { id: 'ash', good: true, text: '재가 날려 가는 쪽이 망자가 간 길이다.', from: '강림의 사령 감' },
  { id: 'foot', good: false, text: '산 사람의 발자국을 따라가면 이승으로 되돌아간다.', from: '큰부인' },
  { id: 'cry', good: false, text: '우는 소리가 나는 길엔 잡귀가 붙는다.', from: '조왕할망', if: { flag: 'jowang_blessed' }, hidden: '조왕할망께 정성을 다했다면 알았을 규칙' },
  { id: 'thread', good: true, text: '붉은 실이 걸린 길은 안전하다.', from: '문전신', if: { flag: 'munjeon_guide' }, hidden: '문전신께 정성을 다했다면 알았을 규칙' },
  { id: 'needle', good: false, text: '옷깃 바늘이 가리키는 길은 집으로 돌아가는 길이다.', from: '큰부인', if: { flag: 'wife_bond' }, hidden: '큰부인과 마음을 나눴다면 알았을 규칙' }
];
const SIGN = { ash: '재가 날려 간다', foot: '사람 발자국', cry: '우는 소리', thread: '붉은 실', needle: '바늘이 가리킨다' };
const FLAVOR = ['흰 꽃이 피었다', '노란 꽃이 피었다', '돌탑이 있다', '바람이 분다', '물소리가 난다', '까마귀 깃털'];
// 길 표시 그림 (assets/mg/mg_sign_*.png). 있으면 글자 옆에 작은 그림이 붙는다
const ICON = { ash: 'ash', foot: 'foot', cry: 'cry', thread: 'thread', needle: 'needle',
  '흰 꽃이 피었다': 'flower_white', '노란 꽃이 피었다': 'flower_yellow', '돌탑이 있다': 'cairn',
  '바람이 분다': 'wind', '물소리가 난다': 'water', '까마귀 깃털': 'feather' };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const forks = {
  info: () => ({
    title: '일흔여덟 갈래 길',
    desc: '해도 달도 없는 저승길. 갈림길마다 길 세 갈래가 있다.',
    how: [
      '길마다 보이는 표시를 읽고, 왼쪽 ‘저승길 규칙’에 맞는 길을 고른다.',
      '신들께 정성을 다했다면 규칙을 더 많이 알고 있다.',
      '틀린 길로 들면 잡귀가 붙어 체력이 깎이고, 같은 갈림길로 돌아온다.',
      '갈림길 다섯을 지나면 저승 문에 닿는다.'
    ],
    keys: [['클릭', '길 고르기'], ['1~3', '길 고르기']],
    grade: '틀림 0~1번 대성공 · 2~3번 성공 · 4번 이상 실패 (그래도 길은 지난다)'
  }),

  play(ctx) {
    const total = ctx.p.forks || 5;
    const known = RULES.filter(r => !r.if || ctx.has(r.if));
    const hasNeedle = ctx.has({ flag: 'wife_bond' });
    const hasThread = ctx.has({ flag: 'munjeon_guide' }) || true; // 실은 늘 걸려 있지만, 뜻을 아는 것은 문전신의 길잡이를 받은 이뿐
    const wisHint = ctx.stat('wis') >= 7;
    let n = 0, wrong = 0, busy = false;
    const r = ctx.root;
    r.innerHTML = `
      <div class="mf-bg"></div>
      <div class="mf-rules sheet"><h3>저승길 규칙</h3>${RULES.map(rule => known.includes(rule)
        ? `<p><b>${esc(rule.text)}</b><br><small>— ${esc(rule.from)}</small></p>`
        : `<p class="unk">???<br><small>${esc(rule.hidden)}</small></p>`).join('')}</div>
      <div class="mf-head"></div>
      <div class="mf-paths"></div>
      <div class="mf-msg"></div>`;
    artImage(r.querySelector('.mf-bg'), ['bg_forks', 'bg_underworld_road']); // 세 갈래 길 그림이 오면 그것으로
    const head = r.querySelector('.mf-head'), paths = r.querySelector('.mf-paths'), msg = r.querySelector('.mf-msg');
    let cur = null, finish;
    const done = new Promise(res => (finish = res));

    const make = () => {
      const right = Math.floor(Math.random() * 3);
      const bads = shuffle(['foot', 'cry', ...(hasNeedle ? ['needle'] : [])]);
      const list = [0, 1, 2].map(i => {
        const signs = [];
        if (i === right) {
          signs.push('ash');
          if (hasThread && Math.random() < 0.5) signs.push('thread');
        } else {
          signs.push(bads.pop() || 'foot');
          if (Math.random() < 0.55) signs.push('ash');
        }
        if (Math.random() < 0.7) signs.push(pickOne(FLAVOR));
        return shuffle(signs);
      });
      // 바늘은 한 길만 가리킨다
      let needleSeen = false;
      for (const s of list) { const k = s.indexOf('needle'); if (k >= 0) { if (needleSeen) s.splice(k, 1); needleSeen = true; } }
      return { right, list };
    };

    const render = () => {
      cur = make();
      head.textContent = `갈림길 ${n + 1} / ${total} · 틀린 길 ${wrong}번`;
      paths.innerHTML = '';
      const hintIdx = wisHint ? [0, 1, 2].find(i => i !== cur.right) : -1;
      cur.list.forEach((signs, i) => {
        const b = el('button', 'mf-path', `<div class="mf-n">${i + 1}</div><div class="mf-road"></div>${signs.map(s =>
          `<div class="mf-sign ${SIGN[s] ? 's-' + s : 'flavor'}"><i class="mf-ico" data-ico="${ICON[s] || ''}"></i>${esc(SIGN[s] || s)}</div>`).join('')}${i === hintIdx ? '<div class="mf-hint">(강림: 저 길은 어쩐지 서늘하다…)</div>' : ''}`);
        b.type = 'button';
        b.onclick = () => choose(i);
        b.querySelectorAll('.mf-ico').forEach(ic => ic.dataset.ico && artImage(ic, 'mg_sign_' + ic.dataset.ico));
        paths.appendChild(b);
      });
    };
    const choose = i => {
      if (busy || ctx.paused) return;
      busy = true;
      const b = paths.children[i];
      if (i === cur.right) {
        b.classList.add('ok'); ctx.sfx('brush');
        n++;
        msg.textContent = '발밑이 단단하다. 맞는 길이다.';
        setTimeout(() => {
          busy = false;
          if (n >= total) finish(wrong <= 1 ? 'great' : wrong <= 3 ? 'good' : 'fail');
          else { banner(r, `갈림길 ${n + 1}`, 900); render(); }
        }, 700);
      } else {
        b.classList.add('ng'); ctx.sfx('hit');
        wrong++;
        ctx.give({ hp: -(ctx.p.damage ?? 6) });
        msg.textContent = '잡귀가 들러붙었다! 안개 속을 헤매다 같은 갈림길로 돌아왔다.';
        setTimeout(() => { busy = false; render(); }, 1100);
      }
    };
    ctx.onKey(k => { const v = Number(k); if (v >= 1 && v <= 3) choose(v - 1); });
    render();
    return done;
  }
};
