// 튜토리얼 집중 (12-21 작성자 요청): 까막이가 나와 안내한다
//  · 안내 상자와 '지금 누를 것' 말고는 화면을 조금 어둡게
//  · 까막이(가리키는 모습, 받은 그림 mascot_point 에서 흰 바탕만 뺌)가 누를 단추 옆에서 콕콕 가리킨다
// 전투 튜토리얼(장면 값 tutorial)에서 쓴다. 단추를 막는 일은 battle.js 가 그대로 한다.
import { el, esc } from './ui.js';

const CROW = 'assets/mascot/mascot_idle_cut.webp', POINT = 'assets/mascot/mascot_point_cut.webp';

// box: 명령 칸(.b-cmds) · step: { text, only } · targets: 지금 누를 단추들
export function coachStep(box, step, targets) {
  clearCoach();
  if (!step) return;
  const t = box.querySelector('.tutor');
  if (t) {
    t.classList.add('coach');
    t.innerHTML = `<span class="coach-crow" style="background-image:url(${CROW})" aria-hidden="true"></span><span class="coach-say"><b>까막이</b>${esc(step.text)}</span>`;
  }
  const live = targets.filter(b => b && !b.disabled);
  if (!(step.only || step.point) || !live.length) return;   // 가리킬 것이 없는 안내(자유 전투)는 어둡게 하지 않는다 · point: 막지 않고 가리키기만   // 마지막 단계(자유 전투)는 어둡게 하지 않는다
  document.body.classList.add('coach-on');
  live.forEach(b => b.classList.add('coach-target'));
  // 까막이 손짓: 첫 단추 오른쪽에서 왼쪽을 가리킨다 (단추가 다시 그려지면 같이 사라진다)
  const tgt = live[0], hand = el('img', 'coach-point');
  hand.src = POINT; hand.alt = ''; hand.setAttribute('aria-hidden', 'true');
  tgt.appendChild(hand);
}
export function clearCoach() {
  document.body.classList.remove('coach-on');
  document.querySelectorAll('.coach-target').forEach(b => b.classList.remove('coach-target'));
  document.querySelectorAll('.coach-point').forEach(n => n.remove());
}
