// 소리 설정 창: 전체 · 배경음악 · 효과음 음량과 소리 끄기 (상단 '소리' 단추 · 타이틀 '소리' 메뉴)
// 생김새는 게임 안 확인창(.confirm-box)과 같은 한지 창을 쓴다. 값은 기기에 저장된다 (fx.js vol).
import { vol, setVolume, sound, setMuted, sfx } from './fx.js';
import { levelRowHtml, bindLevelRow } from './difficulty.js';

const ROWS = [['master', '전체 음량'], ['bgm', '배경음악'], ['sfx', '효과음']];

export function openSoundSettings(onChange = () => {}, { onReset } = {}) {   // onReset: 타이틀에서만 '회차 초기화' 단추를 보인다
  if (document.querySelector('.snd-ov')) return;
  const o = document.createElement('div');
  o.className = 'confirm-ov snd-ov';
  o.innerHTML = `<div class="confirm-box snd-box" role="dialog" aria-modal="true" aria-label="설정">
    <div class="confirm-seal" aria-hidden="true">音</div>
    <h3>설정</h3>
    <div class="snd-rows">${levelRowHtml()}${ROWS.map(([k, name]) => `
      <label class="snd-row"><span>${name}</span>
        <input type="range" min="0" max="100" step="5" data-k="${k}" value="${Math.round(vol[k] * 100)}">
        <b>${Math.round(vol[k] * 100)}</b></label>`).join('')}
      <label class="snd-row snd-mute"><input type="checkbox" ${sound.muted ? 'checked' : ''}><span>소리 끄기</span></label>
    </div>
    <div class="confirm-btns">${onReset ? '<button type="button" class="btn snd-reset" data-a="reset">회차 초기화</button>' : ''}<button type="button" class="btn btn-red" data-a="close">닫기</button></div>
  </div>`;
  const box = o.querySelector('.snd-box'), mute = o.querySelector('.snd-mute input');
  const sync = () => box.classList.toggle('muted', sound.muted);
  sync(); bindLevelRow(box);
  let tickAt = 0;
  o.querySelectorAll('input[type=range]').forEach(r => {
    r.oninput = () => {
      setVolume(r.dataset.k, r.value / 100);
      r.nextElementSibling.textContent = r.value;
      // 효과음 · 전체는 움직일 때 작은 소리로 크기를 들려준다
      if (r.dataset.k !== 'bgm' && performance.now() - tickAt > 120) { tickAt = performance.now(); sfx('tick'); }
    };
  });
  mute.onchange = () => { setMuted(mute.checked); sync(); onChange(); if (!mute.checked) sfx('brush'); };
  const close = () => { window.removeEventListener('keydown', onKey, true); o.classList.add('out'); setTimeout(() => o.remove(), 160); sfx('brush'); };
  const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  o.addEventListener('click', e => {
    if (e.target.closest('[data-a=reset]')) { close(); setTimeout(onReset, 170); return; }   // 설정 창을 닫고 두 번 묻는다
    if (e.target === o || e.target.closest('[data-a=close]')) close();
  });
  window.addEventListener('keydown', onKey, true);
  (document.querySelector('#stage') || document.body).appendChild(o);
  o.querySelector('[data-a=close]').focus({ preventScroll: true });
}
