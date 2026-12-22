// 차사록 홍보 페이지: 트레일러 재생 · 극의 컷인 바꾸기
// 트레일러는 누르면 재생한다 (저절로 받지도 재생하지도 않는다: 휴대폰 데이터)
const box = document.querySelector('.film-box'), film = box.querySelector('video'), note = document.querySelector('.film-note'), NOTE = note.textContent;
function playFilm() {
  note.textContent = NOTE;
  if (!film.src) film.src = matchMedia('(max-width: 900px), (pointer: coarse)').matches ? film.dataset.small : film.dataset.wide;
  film.controls = true; box.classList.add('on');
  film.play().catch(e => { if (e.name !== 'AbortError') stopFilm(e.name !== 'NotAllowedError'); });
}
function stopFilm(failed) {
  box.classList.remove('on'); film.controls = false;
  if (failed) { film.removeAttribute('src'); film.load(); note.textContent = '영상을 불러오지 못했습니다. 연결을 확인하고 다시 눌러 주세요.'; }
}
box.querySelector('.film-play').addEventListener('click', playFilm);
document.querySelector('.btn-film').addEventListener('click', playFilm);   // 첫 화면의 단추: 자리로 내려가면서 바로 튼다
film.addEventListener('ended', () => {   // 끝나면 대표 장면으로 돌아간다
  if (document.fullscreenElement) document.exitFullscreen(); else film.webkitExitFullscreen?.();
  stopFilm(false); film.load();
});

// 극의 컷인: 이름을 누르면 그림과 문구가 바뀐다. 나머지 세 장은 이 자리에 가까워지면 미리 받는다
const tabs = [...document.querySelectorAll('.tabs [role=tab]')], cuts = document.querySelectorAll('.stage img');
const load = img => { if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } };
function pick(tab) {
  for (const t of tabs) {
    const on = t === tab, img = document.getElementById(t.dataset.cut);
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    if (on) load(img);
    img.classList.toggle('on', on); img.classList.toggle('cut', on);
  }
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => { if (t.tabIndex) pick(t); });
  t.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); const next = tabs[(i + d + tabs.length) % tabs.length]; pick(next); next.focus();
  });
});
new IntersectionObserver((es, ob) => { if (es.some(e => e.isIntersecting)) { ob.disconnect(); cuts.forEach(load); } }, { rootMargin: '600px' }).observe(document.querySelector('.stage'));
