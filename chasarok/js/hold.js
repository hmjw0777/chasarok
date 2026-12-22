// 꾹 누르면 설명만 (12-22 작성자 결정) — 전투의 기술 · 부적 단추
//  · 손가락: 짧게 누르면 지금처럼 바로 쓴다. 꾹 누르면 그 순간 설명이 뜨고, 손을 떼도 쓰지 않는다 (설명은 그대로 남는다). 단추 밖으로 밀어내면 취소
//  · 마우스 · 펜은 올리면 바로, 키보드는 초점이 가면 보인다
//  · 기력이 모자라 눌리지 않는(disabled) 단추도 설명은 볼 수 있다: touch 신호는 눌리지 않는 단추에도 온다
import { screenMode } from './ui.js';

const HOLD = 450;   // 이만큼(ms) 누르고 있으면 '꾹'. 보통 짧게 누르기는 0.2초 안쪽
const SLIP = 20;    // 단추 가장자리를 눌러 손가락이 이만큼(화면 px) 밖으로 흔들려도 누른 것으로 친다

// show: 설명을 보여 주는 함수
export function holdToRead(btn, show) {
  let timer = 0, t0 = 0, x0 = 0, y0 = 0, x = 0, y = 0;
  const at = e => { x = e.changedTouches[0].clientX; y = e.changedTouches[0].clientY; };
  // 아직 단추 위인가. 휴대폰은 전투 띠에 zoom 이 걸려 있고 사파리는 getBoundingClientRect 를 그만큼 다르게 돌려주므로, 좌표 셈 대신 손가락 아래에 무엇이 있는지로 본다
  const onBtn = () => btn.isConnected && (Math.hypot(x - x0, y - y0) < SLIP || btn.contains(document.elementFromPoint(x, y)));
  btn.onpointerenter = e => { if (e.pointerType !== 'touch') show(); };
  btn.onfocus = show;
  // 아이폰은 꾹 누르면 글자 고르기용 돋보기가 뜬다(minigame.js noLoupe 와 같은 까닭) → 터치의 기본 동작을 막고, 짧게 누른 '누름'(click)은 손을 뗄 때 직접 만든다
  btn.addEventListener('touchstart', e => {
    e.preventDefault(); clearTimeout(timer);
    at(e); x0 = x; y0 = y; t0 = e.timeStamp;
    timer = setTimeout(() => { if (onBtn()) show(); }, HOLD);
  }, { passive: false });
  btn.addEventListener('touchmove', at, { passive: true });
  btn.addEventListener('touchend', e => { clearTimeout(timer); at(e); if (e.timeStamp - t0 < HOLD && onBtn()) btn.click(); });   // 시각은 신호가 생긴 때(timeStamp)로 잰다: 화면이 버벅여도 짧은 누름을 꾹으로 잘못 보지 않게
  btn.addEventListener('touchcancel', () => clearTimeout(timer));
}

// 고르기 창을 열었을 때 처음 보이는 한 줄. what: '기술' · '부적'
export const readHint = what => what + (screenMode.touch ? '을 꾹 누르면' : '에 손을 올리면') + ' 설명이 보인다';
