// 출신 고르기 전 능력치 설명 연출 (12-21 작성자 요청)
// 상단 바의 힘 · 지혜 · 정성을 하나씩 밝히고 까막이가 설명한다. 새 이야기마다 (12-21 작성자 결정).
// 장면 값 statIntro: true (prologue_03) 일 때 story.js runStory 가 선택지를 띄우기 전에 부른다.
// 그림은 튜토리얼 부품(까막이 그림 · 금빛 테두리 · 손가락, js/coach.js)을 그대로 쓴다.
// 밝히고 설명하는 틀 tour() 는 4장 심문 안내(js/trial-intro.js)도 같이 쓴다 (12-23).
import { el, esc } from './ui.js';
import { sfx } from './fx.js';

const stat = k => () => document.querySelector(`#stats .stat[data-k="${k}"]`);
const STEPS = [
  { at: stat('str'), title: '힘', text: '힘은 몸으로 하는 일이야. 자물쇠를 비틀거나 몸싸움하는 판정에 더해지고, 포박 전투에서 때리는 힘과 최대 체력(40 + 힘 × 4)이 커져.' },
  { at: stat('wis'), title: '지혜', text: '지혜는 머리 쓰는 일이야. 문서를 읽고 거짓을 가려내는 판정, 전투 중 설득에 더해져. 7 이상이면 심문에서 실마리를 짚을 수 있어.' },
  { at: stat('sin'), title: '정성', text: '정성은 마음을 쏟는 일이야. 사람에게 청하고 신에게 비는 판정에 더해지고, 회복 부적이 채우는 체력과 조왕의 불씨 피해가 커져.' },
  { title: '출신 고르기', text: '판정은 능력치 + 주사위(1~10)가 목표 수 이상이면 성공이야. 출신마다 7인 능력치가 달라. 나중에 출전 준비에서 수련치로 올릴 수 있으니 마음 가는 대로 골라, 까악!' }
];

export const statIntro = () => tour(STEPS);

// 사파리는 zoom 이 걸린 요소의 자리를 zoom 으로 나눠서 알려 준다. 어느 쪽인지 한 번 재 보고 되돌린다 (휴대폰의 상단 바 · 심문 화면에 zoom 이 걸린다)
let shrunk = null;
function rectOf(t) {
  if (shrunk === null) { const d = el('div'); d.style.cssText = 'position:absolute;visibility:hidden;zoom:2;width:10px;height:1px'; document.body.appendChild(d); shrunk = d.getBoundingClientRect().width < 15; d.remove(); }
  const r = t.getBoundingClientRect();
  let z = 1;
  if (shrunk) for (let n = t; n && n !== document.body; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1;
  return { left: r.left * z, top: r.top * z, width: r.width * z, height: r.height * z };
}

// 화면을 한 곳씩 밝히며 까막이가 설명한다. 끝까지 보거나 건너뛰면 끝난다
// steps: [{ title, text, at: () => 밝힐 요소 (없으면 가운데에 안내만), act: true 면 밝힌 요소를 직접 눌러야 넘어간다, wait: () => 누른 뒤 다음 안내를 띄워도 되는지 }]
// alive: () => 아직 그 화면인지 (기다리는 사이 타이틀로 나가면 안내도 거둔다)
export function tour(steps, alive = () => true) {
  const stage = document.getElementById('stage');
  return new Promise(done => {
    const ov = el('div', 'si-ov', `<div class="si-ring" aria-hidden="true"></div>
      <div class="si-box" role="dialog" aria-live="polite"><span class="coach-crow" aria-hidden="true"></span>
        <div class="si-say"><b></b><p></p></div>
        <div class="si-nav"><span class="si-page"></span><button type="button" class="btn si-skip">건너뛰기</button><button type="button" class="btn btn-red si-next">다음</button></div></div>`);
    stage.appendChild(ov);
    const ring = ov.querySelector('.si-ring'), box = ov.querySelector('.si-box'), next = ov.querySelector('.si-next');
    let i = -1, t = null, timer = 0, at0 = 0;
    const early = () => performance.now() - at0 < 300;   // 대사를 빠르게 넘기던 손이 안내까지 넘겨 버리지 않게
    const act = () => !!(steps[i].act && t);
    const end = () => { clearInterval(timer); window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', put); ov.remove(); done(); };
    const put = () => {
      if (ov.hidden) return;
      // 휴대폰 모드에선 상자에 zoom 이 걸린다: 보이는 크기로 자리를 셈하고 left · top 은 zoom 으로 나눠 넣는다
      const z = parseFloat(getComputedStyle(box).zoom) || 1, bw = box.offsetWidth * z, bh = box.offsetHeight * z;
      const place = (l, tp) => { box.style.left = l / z + 'px'; box.style.top = tp / z + 'px'; };
      if (!t) { ring.hidden = true; return place((1280 - bw) / 2, (720 - bh) / 2); }
      // 무대(1280×720) 좌표로 바꿔 둔다 (무대는 scale 로 줄어 있다)
      const sr = stage.getBoundingClientRect(), r = rectOf(t), k = sr.width / 1280;
      const x = (r.left - sr.left) / k, y = (r.top - sr.top) / k, w = r.width / k, h = r.height / k;
      ring.hidden = false;
      Object.assign(ring.style, { left: x - 8 + 'px', top: y - 4 + 'px', width: w + 16 + 'px', height: h + 8 + 'px' });
      const under = y + h + 34;   // 아래에 자리가 없으면 위에 둔다
      place(Math.max(16, Math.min(1280 - bw - 16, x + w / 2 - bw / 2)), under + bh < 712 ? under : Math.max(8, y - 34 - bh));
    };
    const go = () => {
      i++;
      if (i >= steps.length) return end();
      const s = steps[i];
      t = s.at?.() || null;
      sfx('brush');
      box.querySelector('b').textContent = s.title;
      box.querySelector('p').innerHTML = esc(s.text);
      box.querySelector('.si-page').textContent = steps.length > 1 ? `${i + 1} / ${steps.length}` : '';
      box.querySelector('.si-skip').hidden = steps.length < 2;   // 한 장짜리 안내는 '알겠어'만
      next.textContent = i === steps.length - 1 ? '알겠어' : '다음';
      next.hidden = act();
      ring.innerHTML = act() ? '<img class="coach-point" src="assets/mascot/tut_finger.webp" alt="">' : '';
      ov.classList.toggle('free', !t);   // 밝힐 것이 없으면 화면 가운데에 안내만
      put();
      at0 = performance.now();
    };
    // 직접 눌러 보는 단계: 밝힌 요소를 눌러 주고, 이어지는 대사가 끝날 때까지 안내를 감춘다
    const press = () => {
      const s = steps[i];
      t.click();
      if (!s.wait) return go();
      ov.hidden = true;
      timer = setInterval(() => { if (!alive()) return end(); if (!s.wait()) return; clearInterval(timer); ov.hidden = false; go(); }, 120);
    };
    const onKey = e => {
      if (ov.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return end(); }
      if (['Enter', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && !early()) act() ? press() : go(); }
    };
    ov.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('.si-skip')) return end();
      if (early()) return;
      if (!act()) return go();
      const r = ring.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) press();
      else box.animate([{ translate: '0' }, { translate: '-7px' }, { translate: '7px' }, { translate: '0' }], 240);   // 다른 곳을 누르면 상자가 살짝 흔들린다
    });
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', put);
    go();
  });
}
