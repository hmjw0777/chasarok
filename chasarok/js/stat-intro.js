// 출신 고르기 전 능력치 설명 연출 (12-21 작성자 요청)
// 상단 바의 힘 · 지혜 · 정성을 하나씩 밝히고 까막이가 설명한다. 이 기기에서 처음 한 번만.
// 장면 값 statIntro: true (prologue_03) 일 때 story.js runStory 가 선택지를 띄우기 전에 부른다.
// 그림은 튜토리얼 부품(까막이 그림 · 금빛 테두리, js/coach.js)을 그대로 쓴다.
import { el, esc } from './ui.js';
import { sfx } from './fx.js';
import { markSeen, wasSeen } from './state.js';

const SEEN = '__stat_intro';
const STEPS = [
  { k: 'str', title: '힘', text: '힘은 몸으로 하는 일이야. 자물쇠를 비틀거나 몸싸움하는 판정에 더해지고, 포박 전투에서 때리는 힘과 최대 체력(40 + 힘 × 4)이 커져.' },
  { k: 'wis', title: '지혜', text: '지혜는 머리 쓰는 일이야. 문서를 읽고 거짓을 가려내는 판정, 전투 중 설득에 더해져. 7 이상이면 심문에서 실마리를 짚을 수 있어.' },
  { k: 'sin', title: '정성', text: '정성은 마음을 쏟는 일이야. 사람에게 청하고 신에게 비는 판정에 더해지고, 회복 부적이 채우는 체력과 조왕의 불씨 피해가 커져.' },
  { k: null, title: '출신 고르기', text: '판정은 능력치 + 주사위(1~10)가 목표 수 이상이면 성공이야. 출신마다 7인 능력치가 달라. 나중에 출전 준비에서 수련치로 올릴 수 있으니 마음 가는 대로 골라, 까악!' }
];

export function statIntro() {
  if (wasSeen(SEEN)) return Promise.resolve();
  const stage = document.getElementById('stage');
  return new Promise(done => {
    const ov = el('div', 'si-ov', `<div class="si-ring" aria-hidden="true"></div>
      <div class="si-box" role="dialog" aria-live="polite"><span class="coach-crow" aria-hidden="true"></span>
        <div class="si-say"><b></b><p></p></div>
        <div class="si-nav"><span class="si-page"></span><button type="button" class="btn si-skip">건너뛰기</button><button type="button" class="btn btn-red si-next">다음</button></div></div>`);
    stage.appendChild(ov);
    const ring = ov.querySelector('.si-ring'), box = ov.querySelector('.si-box');
    let i = -1;
    const end = () => { window.removeEventListener('keydown', onKey, true); ov.remove(); markSeen(SEEN); done(); };
    const go = () => {
      i++;
      if (i >= STEPS.length) return end();
      const s = STEPS[i];
      sfx('brush');
      box.querySelector('b').textContent = s.title;
      box.querySelector('p').innerHTML = esc(s.text);
      box.querySelector('.si-page').textContent = `${i + 1} / ${STEPS.length}`;
      ov.querySelector('.si-next').textContent = i === STEPS.length - 1 ? '알겠어' : '다음';
      const t = s.k && document.querySelector(`#stats .stat[data-k="${s.k}"]`);
      ov.classList.toggle('free', !t);   // 마지막: 밝힐 것 없이 화면 가운데에 안내만
      // 휴대폰 모드에선 상자에 zoom 이 걸린다: 보이는 크기로 자리를 셈하고 left · top 은 zoom 으로 나눠 넣는다
      const z = parseFloat(getComputedStyle(box).zoom) || 1, bw = box.offsetWidth * z, bh = box.offsetHeight * z;
      const place = (l, tp) => { box.style.left = l / z + 'px'; box.style.top = tp / z + 'px'; };
      if (!t) { ring.hidden = true; return place((1280 - bw) / 2, (720 - bh) / 2); }
      // 무대(1280×720) 좌표로 바꿔 둔다 (무대는 scale 로 줄어 있다)
      const sr = stage.getBoundingClientRect(), r = t.getBoundingClientRect(), k = sr.width / 1280;
      const x = (r.left - sr.left) / k, y = (r.top - sr.top) / k, w = r.width / k, h = r.height / k;
      ring.hidden = false;
      Object.assign(ring.style, { left: x - 8 + 'px', top: y - 4 + 'px', width: w + 16 + 'px', height: h + 8 + 'px' });
      place(Math.max(16, Math.min(1280 - bw - 16, x + w / 2 - bw / 2)), y + h + 34);
    };
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return end(); }
      if (['Enter', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); go(); }
    };
    ov.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('.si-skip')) return end();
      go();
    });
    window.addEventListener('keydown', onKey, true);
    go();
  });
}
