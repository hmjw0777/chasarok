// 4장 대질 심문: 처음 심문할 때 까막이가 하는 법을 보여 준다 (12-23 작성자 요청)
// 난이도를 해치지 않게 사건과 상관없는 예시(생선을 훔쳐 먹은 고양이)로만 보여 준다. 진짜 진술과 증거는 짚어 주지 않는다 (12-23 작성자 결정).
// 심문 화면을 잠깐 빌려 예시를 직접 눌러 보게 하고, 끝나면 되돌린다. 이 기기에서 한 번만 보인다 (markSeen). 틀은 js/stat-intro.js 의 tour()
import { el } from './ui.js';
import { sfx } from './fx.js';
import { tour } from './stat-intro.js';
import { markSeen, wasSeen } from './state.js';

const $t = s => document.querySelector('#trial ' + s);
const once = async (key, run) => { if (wasSeen(key)) return; await run(); try { markSeen(key); } catch { /* 저장 막힘(시험) */ } };

export const trialIntro = () => once('tut_trial', async () => {
  const paper = $t('.ks-lines'), what = $t('.ks-do'), hint = $t('.ks-hintbtn'), her = $t('.ks-fig.left'), real = $t('.ks-tray');
  const line = (text, cls = '') => { const d = el('div', 'ks-line ks-st ' + cls, `<span class="ks-who">고양이</span><span class="ks-say"><span class="ks-ph">${text}</span></span>`); paper.appendChild(d); sfx('brush'); return d; };
  const mine = el('div', 'ks-tray', ['낡은 방울', '비늘 묻은 앞발', '털실 뭉치'].map(n => `<button type="button" class="ev">${n}</button>`).join(''));
  Object.assign(mine.style, { minHeight: real.offsetHeight + 'px', alignContent: 'flex-start' });   // 진짜 증거 칸과 높이를 맞춘다 (예시가 끝날 때 공초지가 튀지 않게)
  real.hidden = true; real.after(mine); her.style.visibility = 'hidden';
  hint.hidden = false; hint.textContent = '힌트 (0 / 2)';
  $t('.ks-round').textContent = '까막이의 심문 연습';
  const first = line('나는 어제 온종일 낮잠만 잤다냥.'), card = mine.children[1];
  line('밥그릇도 그대로 남아 있다냥.');
  let lie = null;
  const pick = d => { d.classList.add('picked'); what.innerHTML = '<div class="ks-acts"><button type="button" class="btn ks-press">추궁한다</button><button type="button" class="btn btn-red ks-show">증거를 댄다</button></div>'; };
  const press = () => { first.classList.remove('picked'); first.classList.add('pressed'); what.textContent = ''; lie = line('생선은 냄새도 맡기 싫다냥!', 'fresh'); };
  const show = () => { what.textContent = '댈 증거 카드를 아래에서 누르시오.'; };
  const break_ = () => { sfx('clang'); what.textContent = ''; lie.classList.replace('picked', 'done'); lie.querySelector('.ks-ph').classList.add('struck'); lie.querySelector('.ks-say').classList.add('broken'); lie.querySelector('.ks-say').insertAdjacentHTML('beforeend', '<em class="ks-seal">비늘 묻은 앞발</em>'); };
  await tour([
    { title: '심문 연습', at: () => $t('.ks-paper'), text: '심문은 처음이지? 사건과 상관없는 이야기로 먼저 해 보자. 고양이가 생선을 훔쳐 먹고 시치미를 떼고 있어. 여기 적힌 말 가운데 거짓말을 찾아 깨뜨리면 돼.' },
    { title: '말 고르기', at: () => first.querySelector('.ks-say'), act: () => pick(first), text: '빛나는 말을 눌러 봐!' },
    { title: '추궁한다', at: () => $t('.ks-press'), act: press, text: '더 캐묻는 거야. 몇 번을 캐물어도 잃는 건 없고, 숨어 있던 말이 나올 때도 있어. 눌러 봐!' },
    { title: '수상한 말', at: () => lie.querySelector('.ks-say'), act: () => pick(lie), text: '새 말이 나왔지? 생선이 싫다니 수상한데… 이 말을 눌러 봐.' },
    { title: '증거를 댄다', at: () => $t('.ks-show'), act: show, text: '이번에는 거짓말을 깨뜨려 보자. 눌러 봐!' },
    { title: '어긋나는 증거', at: () => card, act: break_, text: '모아 둔 증거에서 그 말과 어긋나는 것을 골라. 생선이 싫다면서 앞발에는 비늘이 묻어 있네!' },
    { title: '신뢰의 향', at: () => $t('.ks-incwrap'), text: '거짓말이 깨졌어! 틀린 증거를 대면 이 향이 하나씩 꺾이고, 다 꺾이면 심문에 실패해. 캐묻기나 힌트로는 꺾이지 않아.' },
    { title: '막힐 때', at: () => hint, text: '막히면 ‘힌트’를 눌러. 맞는 증거가 없으면 주사위로 넘기는 ‘추리’ 단추가 생겨. 연습은 끝! 진짜 심문에서는 거짓말을 직접 찾아 봐, 까악!' }
  ]);
  mine.remove(); real.hidden = false; her.style.visibility = ''; hint.hidden = true; paper.innerHTML = ''; what.textContent = '';
});

export const threadIntro = () => once('tut_thread', () => tour([
  { title: '붉은 실', at: () => $t('.ks-slot.active'), text: '이제 증거를 실로 이을 차례야. 빛나는 칸의 물음에 맞는 증거를 누르고 이 칸을 눌러. 끌어다 놓아도 돼. 왼쪽부터 끝까지 이으면 돼, 까악!' }
]));
