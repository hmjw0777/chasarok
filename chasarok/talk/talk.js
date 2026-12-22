// 차사록 발표자료. 모듈 · fetch 를 쓰지 않는다 → 파일을 바로 열어도(인터넷 없이) 움직인다.
(function () {
  'use strict';
  var D = window.TALK, deck = document.getElementById('deck'), S = [].slice.call(document.querySelectorAll('.slide')), $ = function (q, r) { return (r || document).querySelector(q); };
  var cur = -1, step = 0, t0 = 0;

  // ── 수치 채우기 (numbers.js) ──
  [].forEach.call(document.querySelectorAll('[data-n]'), function (e) { e.textContent = D.n[e.dataset.n]; });
  var man = function (n) { return Math.round(n / 1e4).toLocaleString('ko-KR'); }, top = Math.max.apply(null, D.films.map(function (f) { return f[2]; }));
  var total = D.films.reduce(function (a, f) { return a + f[2]; }, 0), hero = $('.why .hero i');
  hero.textContent = man(total);
  $('.bars').innerHTML = D.films.map(function (f) { return '<div class="bar" style="--w:' + Math.round(f[2] / top * 1180) + 'px"><p>' + f[0] + ' <em>' + f[1] + '</em></p><div class="rope"></div><strong>' + man(f[2]) + '만</strong></div>'; }).join('');
  var most = Math.max.apply(null, D.days.map(function (d) { return d[1]; }));
  $('#sum').textContent = D.days.reduce(function (a, d) { return a + d[1]; }, 0) + '번';
  $('#days').innerHTML = D.days.map(function (d, k) { return '<div class="day' + (d[1] === most ? ' top' : '') + '" style="--h:' + (d[1] / most * 86).toFixed(1) + '%;--k:' + k + '"><b>' + d[1] + '</b><i></i><span>' + d[0] + '일</span></div>'; }).join('');

  // ── 관객 수가 올라가는 숫자 ──
  function count() {
    var b = performance.now() + 400, id = ++count.id;   // 두 강림이 걷힌 뒤에 올라간다
    (function f(n) { if (id !== count.id) return; var k = Math.max(0, Math.min(1, (n - b) / 1300)), e = 1 - Math.pow(1 - k, 3); hero.textContent = man(total * e); if (k < 1) requestAnimationFrame(f); })(b);
  }
  count.id = 0;

  // ── 트레일러 ──
  var film = $('#trailer'), tplay = $('#tplay');
  function roll() { tplay.hidden = true; var p = film.play(); if (p) p.catch(function () { if (S[cur].contains(film)) tplay.hidden = false; }); }
  // 트레일러 끝에는 영상 속에 큰 QR 이 뜬다. 그동안만 구석 QR 을 숨긴다 (두 개가 같이 보이지 않게)
  function bigqr() { $('#qr').classList.toggle('bigon', S[cur].contains(film) && film.currentTime >= +film.dataset.bigqr); }
  film.addEventListener('timeupdate', bigqr); film.addEventListener('seeked', bigqr);
  tplay.onclick = roll; film.addEventListener('ended', function () { if (S[cur].contains(film)) go(cur + 1); });

  // ── 첫 장의 종이: 누르면 가운데부터 타고, 뒤에 있던 첫 화면이 드러난다 ──
  var paper = $('#paper') || document.createElement('div'), burn = $('#burn') || document.createElement('video'), BURNT = 4.4, lit = 0, seen = 0, still = 0, dim = 0;
  function sheet(on) { clearInterval(dim); lit = 0; paper.className = on ? '' : 'gone'; deck.classList.toggle('onpaper', on); if (on) { burn.pause(); burn.volume = 1; burn.muted = false; if (burn.currentTime) burn.currentTime = 0; } }
  function light() {
    sheet(true); lit = Date.now(); seen = still = 0; if (!t0) t0 = lit - (+S[0].dataset.head || 0) * 1000;
    var p = burn.play(); if (p) p.catch(function () { if (!lit) return; burn.muted = true; var q = burn.play(); if (q) q.catch(function () { if (lit) sheet(false); }); });
  }
  function hurry() { sheet(false); dim = setInterval(function () { var v = burn.volume - .1; if (v > 0) burn.volume = v; else { clearInterval(dim); burn.pause(); } }, 30); }   // 타는 중에 또 누르면 곧바로 첫 화면. 소리는 줄이며 끈다
  burn.addEventListener('timeupdate', function () { if (lit && burn.currentTime >= BURNT) sheet(false); });
  // 영상이 막히거나 1초쯤 멈추면 종이를 걷는다. 첫 화면은 언제나 나와야 한다
  setInterval(function () { if (!lit) return; if (burn.currentTime > seen) { seen = burn.currentTime; still = 0; } else if (++still > (seen ? 6 : 10)) sheet(false); }, 150);
  paper.onclick = next;

  // ── 장 넘기기 ──
  function steps(s) { return +s.dataset.steps || 0; }
  function paint() {
    var s = S[cur]; for (var k = 1; k <= 3; k++) s.classList.toggle('s' + k, step >= k);
    $('#num').textContent = (cur + 1) + ' / ' + S.length; $('#bar').style.width = ((cur + (steps(s) ? step / (steps(s) + 1) : 0) + 1) / S.length * 100) + '%';
    if (step && s.classList.contains('why')) count();   // 관객 수는 두 강림을 보여 준 다음(한 번 누른 뒤)에 올라간다
    deck.classList.toggle('indark', s.classList.contains('dark')); if (s.contains(paper)) sheet(!step); else { lit = 0; deck.classList.remove('onpaper'); }
    var a = $('aside', s); $('#note p').innerHTML = a ? a.innerHTML.trim().replace(/〔다음〕/g, '<i>다음</i>') : ''; $('#goal').textContent = s.dataset.end ? '· 이 장은 ' + s.dataset.end + ' 까지' : '';
  }
  function go(n, st) {
    n = Math.max(0, Math.min(S.length - 1, n)); if (n === cur) return;
    if (cur >= 0) { S[cur].classList.remove('on'); [].forEach.call(S[cur].querySelectorAll('video'), function (v) { v.pause(); }); if (!t0 && n > cur) t0 = Date.now() - (+S[cur].dataset.head || 0) * 1000; }
    cur = n; step = st || 0; var s = S[n]; s.classList.add('on'); paint();
    deck.classList.toggle('infilm', s.contains(film)); var q = $('#qr'); q.classList.toggle('off', s.dataset.qr === 'off'); q.classList.toggle('only', s.dataset.qr === 'only');
    [].forEach.call(s.querySelectorAll('video'), function (v) { if (v === burn) return; try { v.currentTime = 0; } catch (e) { /* 아직 못 읽음 */ } if (v === film) roll(); else { var p = v.play(); if (p) p.catch(function () { /* 저절로 재생이 막힘: 첫 장면만 보인다 */ }); } });
    bigqr();
    try { history.replaceState(null, '', '#' + (n + 1)); } catch (e) { /* 파일로 연 경우 */ }
  }
  function next() {
    if (lit && burn.currentTime < BURNT - .4) { if (Date.now() - lit > 800) hurry(); return; }   // 잘못 두 번 누른 것은 넘긴다
    if (step < steps(S[cur])) { step++; paint(); if (S[cur].contains(paper)) light(); } else go(cur + 1);
  }
  function prev() { if (step > 0) { step--; paint(); } else if (cur > 0) go(cur - 1, steps(S[cur - 1])); }
  function note() { var n = $('#note'); n.hidden = !n.hidden; }
  function full() { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); }
  var act = { prev: prev, next: next, note: note, full: full };
  $('#ctl').addEventListener('click', function (e) { var a = e.target.dataset.a; if (a) { act[a](); e.target.blur(); } });
  // 리모컨은 PageDown · PageUp 을 보낸다. 시작 단추(F5)는 새로 고침 대신 전체 화면으로 쓴다
  var keys = { ArrowRight: next, ArrowDown: next, PageDown: next, ' ': next, Enter: next, ArrowLeft: prev, ArrowUp: prev, PageUp: prev, Backspace: prev, Home: function () { go(0); }, End: function () { go(S.length - 1); }, F5: full, KeyN: note, KeyF: full, KeyT: function () { t0 = Date.now(); } };
  addEventListener('keydown', function (e) { if (e.ctrlKey || e.metaKey || e.altKey) return; var f = keys[e.key] || keys[e.code]; if (f) { e.preventDefault(); if (!e.repeat) f(); } });

  setInterval(function () { var s = t0 ? Math.floor((Date.now() - t0) / 1000) : 0; $('#clock').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }, 250);
  var idle; function wake() { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(function () { if (document.fullscreenElement) document.body.classList.add('idle'); }, 1800); }
  addEventListener('mousemove', wake); document.addEventListener('fullscreenchange', wake);
  // 구석 QR(29칸)은 한 칸을 4픽셀로 하되 실제 화면의 픽셀에 딱 맞춘다. 칸이 고르지 않으면 휴대폰이 잘 못 읽는다
  function fit() { var s = Math.min(innerWidth / 1920, innerHeight / 1080), p = s * (window.devicePixelRatio || 1); deck.style.setProperty('--s', s); deck.style.setProperty('--qr', 29 * Math.max(1, Math.round(4 * p)) / p + 'px'); }
  addEventListener('resize', fit); fit();
  go(Math.max(1, Math.min(S.length, parseInt(location.hash.slice(1), 10) || 1)) - 1);
})();
