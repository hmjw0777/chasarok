// 4장 대질 심문: 처음 심문할 때 까막이가 하는 법을 짚어 준다 (12-23 작성자 요청)
// 첫째 물음에서 진술 한 줄을 직접 캐묻게 한 뒤 새 진술 · 증거 · 신뢰의 향 · 힌트를 알려 준다. 붉은 실이 처음 나올 때도 한 번.
// 이 기기에서 한 번만 보인다 (markSeen). 어느 말이 거짓이고 어느 증거가 맞는지는 말하지 않는다. 틀은 js/stat-intro.js 의 tour()
import { tour } from './stat-intro.js';
import { markSeen, wasSeen } from './state.js';

const panel = document.getElementById('trial'), $t = s => panel.querySelector(s);
// live: () => 아직 이 심문인지 (타이틀로 나가면 안내도 거두고, 본 것으로 치지 않는다)
const once = (key, steps, live) => {
  if (wasSeen(key)) return Promise.resolve();
  return tour(steps, live).then(() => { if (live()) try { markSeen(key); } catch { /* 저장 막힘(시험) */ } });
};

// first: 먼저 캐물어 볼 진술 줄 · fresh: () => 캐물으면 새로 적히는 줄
export const trialIntro = (first, fresh, live) => once('tut_trial', [
  { title: '진술', at: () => $t('.ks-paper'), text: '과양생이 처가 하는 말이 한 줄씩 적혀. 이 가운데 거짓말을 찾아 깨뜨리면 다음 물음으로 넘어가.' },
  { title: '진술 고르기', at: () => first.querySelector('.ks-say'), act: true, text: '먼저 이 말부터 캐물어 보자. 빛나는 줄을 눌러 봐!' },
  { title: '추궁한다', at: () => $t('.ks-press'), act: true, wait: () => fresh()?.isConnected && !panel.classList.contains('talking'), text: '‘추궁한다’는 더 캐묻는 거야. 몇 번을 캐물어도 잃는 건 없어. 눌러 봐!' },
  { title: '새 진술', at: () => fresh().querySelector('.ks-say'), text: '숨어 있던 말이 새로 적혔어! 캐물으면 이렇게 새 말이 나올 때가 있어.' },
  { title: '증거를 댄다', at: () => $t('.ks-tray'), text: '아래는 그동안 모은 증거야. 누르면 무엇인지 보여. 거짓 같은 줄을 누르고 ‘증거를 댄다’를 고른 다음, 그 말과 어긋나는 증거를 누르면 돼.' },
  { title: '신뢰의 향', at: () => $t('.ks-incwrap'), text: '틀린 증거를 대면 향이 하나씩 꺾여. 다 꺾이면 심문에 실패해. 캐묻기나 힌트로는 꺾이지 않아.' },
  { title: '막힐 때', at: () => { const h = $t('.ks-hintbtn'); return h.hidden ? null : h; }, text: '막히면 ‘힌트’를 눌러. 맞는 증거가 없는 물음에서는 주사위로 넘어가는 ‘추리’ 단추가 생겨. 시간 제한은 없으니 천천히 해, 까악!' }
], live);

export const threadIntro = live => once('tut_thread', [
  { title: '붉은 실', at: () => $t('.ks-slot.active'), text: '이제 증거를 실로 이을 차례야. 빛나는 칸의 물음에 맞는 증거를 누르고 이 칸을 눌러. 끌어다 놓아도 돼. 왼쪽부터 끝까지 이으면 돼, 까악!' }
], live);
