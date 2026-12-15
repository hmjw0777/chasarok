// 🌸 서천꽃: 2장 꽃밭에서 꽃을 눌러 익히고(learn), 결말에서 순서대로 놓는다(place)
import { data } from '../state.js';
import { el, esc, setImage, artImage } from '../ui.js';
import { banner } from '../minigame.js';

const FLOWERS = [
  { id: 'bone', name: '뼈살이꽃', color: '#f4efe2', text: '흩어진 뼈를 제자리로 불러 모으는 꽃이오. 맨 먼저 놓아야 하오. 뼈가 없으면 살이 붙을 데가 없으니.' },
  { id: 'flesh', name: '살살이꽃', color: '#d9655a', text: '뼈 위에 살을 돋게 하는 꽃이오. 뼈살이꽃 다음에 놓소.' },
  { id: 'breath', name: '숨살이꽃', color: '#6d8fc7', text: '마지막에 숨을 불어넣는 꽃이오. 먼저 놓으면 숨이 깃들 몸이 없어 흩어지고 마오.' }
];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const flowerSvg = c => `<svg viewBox="0 0 80 80" width="90" height="90"><g fill="${c}" stroke="#1d1a16" stroke-width="2">${[0, 72, 144, 216, 288].map(a =>
  `<ellipse cx="40" cy="22" rx="11" ry="18" transform="rotate(${a} 40 40)"/>`).join('')}</g><circle cx="40" cy="40" r="8" fill="#e0b84a" stroke="#1d1a16" stroke-width="2"/></svg>`;
// 꽃 그림: 정식 그림(assets/mg/mg_flower_<id>.png)이 오면 그것을, 없으면 위 SVG 꽃
const flowerPic = f => `<span class="mfl-pic" data-f="${f.id}">${flowerSvg(f.color)}</span>`;
const dressFlowers = node => node.querySelectorAll('.mfl-pic:not([data-art])').forEach(p => artImage(p, 'mg_flower_' + p.dataset.f));

export const flowers = {
  info: s => (s.params?.mode === 'place'
    ? { title: '꽃 놓기', desc: '염라대왕: “어느 꽃부터 놓겠느냐.”', how: ['세 송이 꽃을 뼈 위에 하나씩 놓는다. 놓는 순서가 중요하다.', '서천꽃밭에서 들은 이야기를 떠올려라.'], keys: [['클릭', '꽃 놓기'], ['1~3', '꽃 놓기']], grade: '한 번에 맞게 놓으면 대성공' }
    : { title: '서천꽃밭', desc: '꽃감관이 물동이를 내려놓고 꽃 사이에 섰다.', how: ['꽃을 하나씩 눌러 보면 꽃감관이 그 쓰임을 일러 준다.', '세 송이를 다 들었으면 꽃밭을 나선다.'], keys: [['클릭', '꽃 살피기']], grade: '' }),

  play(ctx) {
    return ctx.p.mode === 'place' ? place(ctx) : learn(ctx);
  }
};

function learn(ctx) {
  const r = ctx.root;
  r.innerHTML = `<div class="mfl-bg"></div><div class="mfl-row"></div><div class="mfl-talk sheet"><b>꽃감관</b><p>궁금한 꽃이 있으면 눌러 보시오.</p></div>`;
  setImage(r.querySelector('.mfl-bg'), 'bg_flowerfield');
  const row = r.querySelector('.mfl-row'), talk = r.querySelector('.mfl-talk p');
  const heard = new Set();
  return new Promise(res => {
    FLOWERS.forEach(f => {
      const b = el('button', 'mfl-flower', `${flowerPic(f)}<span>${esc(f.name)}</span>`);
      b.type = 'button';
      b.onclick = () => {
        talk.textContent = f.text;
        b.classList.add('seen');
        heard.add(f.id);
        ctx.sfx('chime');
        if (heard.size === FLOWERS.length && !r.querySelector('.mfl-go')) {
          const go = el('button', 'btn btn-red mfl-go', '꽃밭에서 들은 것을 새기고 일어선다');
          go.type = 'button';
          go.onclick = () => res('great');
          r.appendChild(go);
        }
      };
      row.appendChild(b);
    });
    dressFlowers(row);
  });
}

function place(ctx) {
  const r = ctx.root;
  const knows = ctx.has({ flag: 'know_flowers' });
  r.innerHTML = `<div class="mfl-bg"></div>
    <div class="mfl-bones sheet"><div class="mfl-remains"></div><div class="mfl-slots">${[1, 2, 3].map(i => `<div class="mfl-slot">${i}</div>`).join('')}</div><p>연못에서 나온 세 사람의 뼈</p></div>
    <div class="mfl-row"></div><div class="mfl-talk sheet"><b>염라대왕</b><p></p></div>`;
  setImage(r.querySelector('.mfl-bg'), 'bg_pond');
  artImage(r.querySelector('.mfl-remains'), 'mg_bones'); // 뼈 그림이 오면 꽃 놓는 자리 뒤에 깔린다
  const row = r.querySelector('.mfl-row'), talk = r.querySelector('.mfl-talk p'), slots = [...r.querySelectorAll('.mfl-slot')];
  talk.textContent = knows ? '어느 꽃부터 놓겠느냐. 꽃밭에서 들은 것이 있겠지.' : '꽃밭에 들르지 않았구나. 일러 주마. 뼈를 살리고, 살을 붙이고, 마지막에 숨을 불어넣는다.';
  let step = 0, mistakes = 0;
  return new Promise(res => {
    const order = shuffle([...FLOWERS]);
    const buttons = order.map((f, i) => {
      const b = el('button', 'mfl-flower', `${flowerPic(f)}<span><span class="num">${i + 1}</span>${esc(f.name)}</span>`);
      b.type = 'button';
      b.onclick = () => pick(f, b);
      row.appendChild(b);
      return b;
    });
    dressFlowers(row);
    const pick = (f, b) => {
      if (b.disabled || ctx.paused) return;
      if (f.id === FLOWERS[step].id) {
        b.disabled = true;
        slots[step].innerHTML = flowerPic(f);
        dressFlowers(slots[step]);
        slots[step].classList.add('on');
        ctx.sfx('chime');
        step++;
        if (step === 3) { talk.textContent = '……되었다.'; setTimeout(() => res(mistakes ? 'good' : 'great'), 900); }
      } else {
        mistakes++;
        ctx.sfx('bad');
        banner(r, '삼형제의 몸이 한 번 떨리더니 멎었다…', 1600);
        talk.textContent = data.config.flowerRetryLine || '서두르지 마라. 순서가 어긋나면 혼이 깃들 자리가 없다. 다시 놓아라.';
        step = 0;
        slots.forEach(s => { s.classList.remove('on'); s.textContent = s === slots[0] ? '1' : s === slots[1] ? '2' : '3'; });
        buttons.forEach(x => (x.disabled = false));
      }
    };
    ctx.onKey(k => { const n = Number(k); if (n >= 1 && n <= 3) buttons[n - 1].click(); });
  });
}
