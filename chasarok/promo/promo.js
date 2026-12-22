// 차사록 홍보 페이지: 트레일러는 누르면 재생한다 (저절로 받지도 재생하지도 않는다: 휴대폰 데이터)
const box = document.querySelector('.film-box'), film = box.querySelector('video'), miss = box.querySelector('.film-miss');
function playFilm() {
  miss.hidden = true;
  if (!film.src) film.src = matchMedia('(max-width: 900px), (pointer: coarse)').matches ? film.dataset.small : film.dataset.wide;
  film.controls = true; box.classList.add('on');
  film.play().catch(e => { if (e.name !== 'AbortError') stopFilm(e.name !== 'NotAllowedError'); });
}
function stopFilm(failed) {
  box.classList.remove('on'); film.controls = false; miss.hidden = !failed;
  if (failed) film.removeAttribute('src');
}
box.querySelector('.film-play').addEventListener('click', playFilm);
document.querySelector('.btn-film').addEventListener('click', playFilm);   // 첫 화면의 단추: 자리로 내려가면서 바로 튼다
film.addEventListener('ended', () => { if (document.fullscreenElement) document.exitFullscreen(); stopFilm(false); film.load(); });   // 끝나면 대표 장면으로
