// 공통 화면 도구: 이미지, 대사 출력, 알림, 판정 연출, 상태 표시줄
import { data, state, maxHp, karmaTier, karmaName } from './state.js';
import { sfx } from './fx.js';

export const $ = sel => document.querySelector(sel);
export const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
export const show = (node, on = true) => { node.hidden = !on; };
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 무대 크기 맞추기 ----------
export function fitStage() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  $('#stage').style.transform = `translate(-50%, -50%) scale(${s})`;
}

// ---------- 이미지 (없으면 자리표시) ----------
const imgCache = new Map();
// 같은 이름의 그림을 확장자 순서대로 찾는다: 실제 그림(.png 등)이 있으면 그것을, 없으면 임시 데모 그림(.svg)
export function imageCandidates(name) {
  if (!name) return [];
  const paths = data.config.assetPaths;
  const prefix = name.split('_')[0];
  const base = (paths[prefix] || 'assets/') + name;
  return (data.config.assetExt || ['png']).map(ext => `${base}.${ext}`);
}
async function resolveImage(name) {
  for (const url of imageCandidates(name)) if (await probe(url)) return url;
  return null;
}
function probe(url) {
  if (!imgCache.has(url)) {
    imgCache.set(url, new Promise(res => {
      const img = new Image();
      img.onload = () => res(true);
      img.onerror = () => res(false);
      img.src = url;
    }));
  }
  return imgCache.get(url);
}
// name 은 이름 하나 또는 배열(앞에서부터 처음 찾은 그림). 하나도 없으면 자리표시
export async function setImage(node, name) {
  const key = [].concat(name || []).flat().join('|');
  node.classList.remove('img-missing');
  node.style.backgroundImage = '';
  node.dataset.name = key;
  if (!key) return;
  node.classList.add('img-box');
  const r = await resolveAny(name);
  if (node.dataset.name !== key) return; // 그사이 다른 이미지로 바뀜
  if (r) node.style.backgroundImage = `url("${r.url}")`;
  else node.classList.add('img-missing');
}

// 캔버스에 그릴 그림: 찾으면 Image 를 채워 준다 (못 찾으면 비어 있는 Image)
// 이름을 배열로 주면 앞에서부터 처음 찾은 그림을 쓴다 (새 그림 → 옛 그림 순서)
export function loadImage(name) {
  const img = new Image();
  resolveAny(name).then(r => { if (r) { img.src = r.url; img.dataset.name = r.name; } });
  return img;
}
// 그림이 다 불러와져 그릴 수 있는지 (없거나 아직이면 false → 도형으로 대신 그린다)
export const ready = img => !!(img && img.complete && img.naturalWidth);
// 캔버스에 비율을 지켜 그린다: 가운데 x, 발밑 y, 높이 h 기준. flip 이면 좌우를 뒤집는다
export function drawFit(g, img, cx, bottom, h, flip = false) {
  if (!ready(img)) return false;
  const w = h * img.naturalWidth / img.naturalHeight;
  if (flip) { g.save(); g.translate(cx, 0); g.scale(-1, 1); g.drawImage(img, -w / 2, bottom - h, w, h); g.restore(); }
  else g.drawImage(img, cx - w / 2, bottom - h, w, h);
  return true;
}
async function resolveAny(names) {
  for (const n of [].concat(names || []).flat()) { const url = await resolveImage(n); if (url) return { url, name: n }; }
  return null;
}
// 정식 그림이 있을 때만 입히는 그림: 없으면 아무것도 바꾸지 않아 지금 모양이 그대로 남는다.
// 찾으면 배경으로 깔고 has-art 클래스를 붙인다 (CSS 가 글자·테두리를 숨기는 데 쓴다)
export async function artImage(node, names) {
  const key = [].concat(names || []).flat().join('|');
  node.dataset.art = key;
  const r = await resolveAny(names);
  if (!r || node.dataset.art !== key) return false;
  node.style.backgroundImage = `url("${r.url}")`;
  node.dataset.artName = r.name; // 실제로 찾은 그림 이름 (대신 쓴 옛 그림인지 CSS 가 구분)
  node.classList.add('has-art');
  return true;
}

export function setBg(name) { if (name && $('#bg').dataset.name !== name) setImage($('#bg'), name); }

export function setPortrait(speaker) {
  const p = $('#portrait');
  const name = speaker ? data.config.portraits[speaker] : null;
  if (!name) { p.classList.add('hidden-portrait'); return; }
  const wasHidden = p.classList.contains('hidden-portrait');
  p.classList.remove('hidden-portrait');
  if (p.dataset.name !== name || wasHidden) {
    if (p.dataset.name !== name) setImage(p, name);
    p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); // 새 인물이 등장할 때
  }
}

// ---------- 화면 전환 ----------
export async function fade(fn) {
  const f = $('#fade');
  f.classList.add('on');
  await wait(350);
  await fn();
  f.classList.remove('on');
}

// 빨리 넘기기: on = 버튼 상태, seenScene = 지금 장면을 전에 본 적이 있는가
export const fast = { on: false, seenScene: false };

// 타이틀로 돌아가면 id가 바뀌고, 그 전에 시작된 흐름은 더 진행하지 않는다
export const session = { id: 0 };

// ---------- 대사 ----------
let typing = null;
// 대사 한 줄을 출력하고 클릭을 기다린다
export function say(line) {
  const sid = session.id;
  const box = $('#dialog'), text = $('#text'), speaker = $('#speaker');
  show(box);
  speaker.textContent = line.speaker || '';
  text.classList.toggle('narration', !line.speaker);
  setPortrait(line.speaker);
  const full = line.text;
  text.textContent = '';
  return new Promise(resolve => {
    let i = 0, done = false;
    const finish = () => { done = true; clearInterval(typing); text.textContent = full; };
    typing = setInterval(() => { i++; text.textContent = full.slice(0, i); if (i >= full.length) finish(); }, 22);
    if (fast.on && fast.seenScene) { finish(); setTimeout(() => { if (sid === session.id && fast.on) onClick(); }, 140); }
    const detach = () => { box.removeEventListener('click', onClick); window.removeEventListener('keydown', onKey); };
    let resolved = false;
    const onClick = () => {
      if (resolved) return;
      if (sid !== session.id) { detach(); return; } // 버려진 흐름
      if (!done) { finish(); return; }
      resolved = true;
      detach();
      resolve();
    };
    const onKey = e => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (!$('#notebook').hidden || !$('#dice').hidden) return; // 다른 창이 열려 있을 때는 무시
      e.preventDefault(); onClick();
    };
    box.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
  });
}

export function hideDialog() { show($('#dialog'), false); }

// ---------- 선택지 ----------
export function choose(options) {
  const box = $('#choices');
  box.innerHTML = '';
  show(box);
  return new Promise(resolve => {
    // 숫자 키 1~9로도 고를 수 있다
    const onKey = e => {
      const n = Number(e.key);
      if (!n || n > options.length || box.hidden || !$('#dice').hidden || !$('#notebook').hidden) return;
      pick(n - 1);
    };
    const pick = idx => { window.removeEventListener('keydown', onKey); sfx('brush'); show(box, false); resolve(idx); };
    options.forEach((o, idx) => {
      const b = el('button', 'choice', `<span class="num">${idx + 1}</span>` + esc(o.label) + (o.tag ? `<span class="check ${o.tagKind || ''}">(${esc(o.tag)})</span>` : ''));
      b.type = 'button';
      b.onclick = () => pick(idx);
      box.appendChild(b);
    });
    window.addEventListener('keydown', onKey);
  });
}

// ---------- 알림 ----------
export function toast(text, bad = false) {
  const isClue = text.startsWith('단서');
  const t = el('div', 'toast' + (bad ? ' bad' : '') + (isClue ? ' clue' : ''), esc(text));
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 3100);
}
export function toastAll(notes) {
  notes.forEach((n, i) => setTimeout(() => {
    toast(n.text, n.bad);
    if (n.text.startsWith('단서')) sfx('chime');
    else if (n.text.startsWith('기술')) sfx('clang');
    else if (n.bad) sfx('bad');
  }, i * 250));
}

// ---------- 판정 연출 ----------
export function showRoll({ statName, statValue, roll, dc, success, title }) {
  const o = $('#dice');
  o.innerHTML = `
    <div class="sheet">
      <div>${esc(title || '판정')}</div>
      <div class="dice-face rolling">?</div>
      <div class="dice-calc" style="visibility:hidden">주사위 ${roll} + ${esc(statName)} ${statValue} = <b>${roll + statValue}</b> &nbsp;/&nbsp; 목표 ${dc}</div>
      <div class="dice-result ${success ? 'ok' : 'ng'}" style="visibility:hidden">${success ? '성공' : '실패'}</div>
      <button class="btn" type="button" style="visibility:hidden">계속</button>
    </div>`;
  show(o);
  const face = o.querySelector('.dice-face');
  const spin = setInterval(() => { face.textContent = 1 + Math.floor(Math.random() * 10); }, 60);
  sfx('dice');
  return new Promise(resolve => {
    setTimeout(() => {
      clearInterval(spin);
      sfx(success ? 'success' : 'fail');
      face.classList.remove('rolling');
      face.textContent = roll;
      o.querySelectorAll('.dice-calc, .dice-result, .btn').forEach(n => (n.style.visibility = 'visible'));
      o.querySelector('.btn').onclick = () => { show(o, false); resolve(); };
    }, 700);
  });
}

// ---------- 상단 표시줄 ----------
export function renderTop(chapter) {
  show($('#topbar'));
  if (chapter !== undefined) $('#chapter').textContent = chapter || '';
  if (!state) return;
  const n = data.config.statNames;
  const k = state.karma, kt = karmaTier();
  $('#stats').innerHTML = `
    <span class="stat">${n.str}<b>${state.stats.str}</b></span>
    <span class="stat">${n.wis}<b>${state.stats.wis}</b></span>
    <span class="stat">${n.sin}<b>${state.stats.sin}</b></span>
    <span class="stat ${kt.id === 'high' ? 'karma-pos' : kt.id === 'low' ? 'karma-neg' : ''}" title="${esc(kt.desc || '')}">${esc(karmaName())}<b>${k > 0 ? '+' : ''}${k}</b><small class="karma-tier">${esc(kt.name)}</small></span>
    <span class="stat">체력<b>${state.hp}/${maxHp()}</b></span>
    <span class="stat">부적<b>${Object.values(state.items).reduce((a, b) => a + b, 0)}</b></span>
    <span class="stat">수련<b>${state.xp || 0}</b></span>
    <span class="stat">엽전<b>${state.coin || 0}</b></span>`;
}

export function hideAllPanels() {
  ['#choices', '#dialog', '#hub', '#battle', '#trial', '#prep', '#minigame', '#notebook', '#dice', '#ending'].forEach(s => show($(s), false));
}
