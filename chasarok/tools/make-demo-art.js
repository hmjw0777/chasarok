// 임시 데모 그림 생성기 (수묵·민화풍 SVG)
// 실행: node tools/make-demo-art.js  →  assets/ 아래에 .svg 파일을 만든다.
// 실제 그림(.png)을 같은 이름으로 넣으면 게임은 .png를 먼저 쓴다. 이 파일들은 지우지 않아도 된다.
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'assets');
const W = 1280, H = 720;
const INK = '#1f1b16';

// ---------- 도구 ----------
function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const f = n => Math.round(n * 10) / 10;

function defs(seed, sky) {
  return `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${sky.map((c, i) => `<stop offset="${i / (sky.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>
  <filter id="ink" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="inkSoft" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="${seed + 7}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="30" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2.5"/></filter>
  <filter id="mist" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>
  <filter id="blur4"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${seed + 3}"/><feColorMatrix values="0 0 0 0 0.28  0 0 0 0 0.22  0 0 0 0 0.14  0.55 0 0 0 -0.16"/></filter>
  <radialGradient id="vig" cx="50%" cy="50%" r="72%"><stop offset="55%" stop-color="#140e08" stop-opacity="0"/><stop offset="100%" stop-color="#140e08" stop-opacity="0.5"/></radialGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#ffd58a" stop-opacity=".85"/><stop offset=".4" stop-color="#ffab4a" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient>
  <radialGradient id="glowWhite"><stop offset="0" stop-color="#fffbe9" stop-opacity=".95"/><stop offset=".5" stop-color="#fff1c4" stop-opacity=".4"/><stop offset="1" stop-color="#fff1c4" stop-opacity="0"/></radialGradient>
  <radialGradient id="glowRed"><stop offset="0" stop-color="#ff6a4a" stop-opacity=".6"/><stop offset="1" stop-color="#7a0f08" stop-opacity="0"/></radialGradient>
</defs>`;
}

function scene(seed, sky, body, { vignette = 0.9 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
${defs(seed, sky)}
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${body}
<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".9"/>
<rect width="${W}" height="${H}" fill="url(#vig)" opacity="${vignette}"/>
</svg>`;
}

function canvas(seed, w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
${defs(seed, ['#000', '#000'])}
${body}
</svg>`;
}

// 산 능선 한 겹
function ridge(r, y, amp, color, opacity, filter = 'inkSoft') {
  const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6, k1 = 0.003 + r() * 0.004, k2 = 0.009 + r() * 0.01;
  let d = `M -60 ${H + 20} L -60 ${f(y)}`;
  for (let x = -60; x <= W + 60; x += 24) {
    const v = Math.sin(x * k1 + p1) * 0.6 + Math.sin(x * k2 + p2) * 0.3 + Math.sin(x * 0.031 + p3) * 0.1;
    d += ` L ${x} ${f(y - amp * (0.5 + 0.5 * v))}`;
  }
  d += ` L ${W + 60} ${H + 20} Z`;
  return `<path d="${d}" fill="${color}" opacity="${opacity}" filter="url(#${filter})"/>`;
}
function mountains(r, layers) { return layers.map(([y, amp, c, o]) => ridge(r, y, amp, c, o)).join('\n'); }
function mistBand(y, h, o = 0.55, color = '#f3ecdc') { return `<rect x="-100" y="${y}" width="${W + 200}" height="${h}" fill="${color}" opacity="${o}" filter="url(#mist)"/>`; }
function ground(y, color, o = 1) { return `<rect x="-20" y="${y}" width="${W + 40}" height="${H - y + 20}" fill="${color}" opacity="${o}" filter="url(#ink)"/>`; }

// 기와 전각
function hall(x, y, w, h, wood = '#5b3d2b') {
  const roofH = h * 0.38, bt = y - h + roofH;
  let s = `<g filter="url(#ink)">`;
  s += `<rect x="${x + w * 0.08}" y="${y - 14}" width="${w * 0.84}" height="16" fill="#6e665a"/>`;
  s += `<rect x="${x + w * 0.12}" y="${bt}" width="${w * 0.76}" height="${y - bt - 14}" fill="${wood}"/>`;
  const cols = 5;
  for (let i = 0; i <= cols; i++) s += `<rect x="${x + w * 0.12 + (w * 0.76 - 14) * i / cols}" y="${bt}" width="14" height="${y - bt - 14}" fill="#2a1c14"/>`;
  for (let i = 0; i < cols; i++) s += `<rect x="${x + w * 0.12 + 18 + (w * 0.76 - 14) * i / cols}" y="${bt + 14}" width="${(w * 0.76) / cols - 22}" height="${(y - bt) * 0.55}" fill="#b89a6c" opacity=".55"/>`;
  s += `<path d="M ${x - w * 0.12} ${bt + 12} Q ${x + w * 0.04} ${bt - 4} ${x + w * 0.16} ${bt - roofH * 0.72} L ${x + w * 0.84} ${bt - roofH * 0.72} Q ${x + w * 0.96} ${bt - 4} ${x + w * 1.12} ${bt + 12} Q ${x + w * 0.5} ${bt - 8} ${x - w * 0.12} ${bt + 12} Z" fill="${INK}"/>`;
  s += `<path d="M ${x + w * 0.14} ${bt - roofH * 0.72} L ${x + w * 0.86} ${bt - roofH * 0.72}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`;
  s += `</g>`;
  return s;
}

// 초가집 (현무암 벽)
function house(r, x, y, w, h) {
  const top = y - h * 0.55;
  let s = `<g filter="url(#ink)">`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="${y - top}" fill="#4b4843"/>`;
  for (let i = 0; i < 40; i++) s += `<ellipse cx="${f(x + r() * w)}" cy="${f(top + r() * (y - top))}" rx="${f(6 + r() * 10)}" ry="${f(4 + r() * 6)}" fill="#2b2926" opacity=".7"/>`;
  s += `<rect x="${x + w * 0.42}" y="${top + (y - top) * 0.25}" width="${w * 0.16}" height="${(y - top) * 0.75}" fill="#2a1c14"/>`;
  s += `<path d="M ${x - 18} ${top + 8} Q ${x + w / 2} ${top - h * 0.65} ${x + w + 18} ${top + 8} Z" fill="#b29660"/>`;
  for (let i = 1; i < 6; i++) s += `<path d="M ${x - 10 + (w + 20) * i / 6} ${top + 6} Q ${x + w / 2} ${top - h * 0.5} ${x + w / 2} ${top - h * 0.32}" stroke="#5c4a2a" stroke-width="2.5" fill="none" opacity=".6"/>`;
  s += `<path d="M ${x - 6} ${top - h * 0.05} Q ${x + w / 2} ${top - h * 0.55} ${x + w + 6} ${top - h * 0.05}" stroke="#5c4a2a" stroke-width="2.5" fill="none" opacity=".6"/>`;
  s += `</g>`;
  return s;
}

// 현무암 돌담
function stoneWall(r, x1, x2, y, h) {
  let s = `<g filter="url(#ink)">`;
  for (let row = 0; row < h / 14; row++) {
    for (let x = x1; x < x2; x += 22 + r() * 10) {
      s += `<ellipse cx="${f(x)}" cy="${f(y - row * 14 - 7)}" rx="${f(11 + r() * 6)}" ry="${f(7 + r() * 3)}" fill="${r() < 0.5 ? '#2c2925' : '#3c3833'}"/>`;
    }
  }
  return s + `</g>`;
}

function lantern(x, y, s = 1) {
  return `<circle cx="${x}" cy="${y}" r="${90 * s}" fill="url(#glow)"/>
  <g filter="url(#ink)"><line x1="${x}" y1="${y - 40 * s}" x2="${x}" y2="${y - 22 * s}" stroke="${INK}" stroke-width="3"/>
  <rect x="${x - 14 * s}" y="${y - 22 * s}" width="${28 * s}" height="${42 * s}" rx="${10 * s}" fill="#c4452c"/>
  <rect x="${x - 15 * s}" y="${y - 25 * s}" width="${30 * s}" height="${6 * s}" fill="${INK}"/><rect x="${x - 15 * s}" y="${y + 18 * s}" width="${30 * s}" height="${6 * s}" fill="${INK}"/></g>`;
}

function deadTree(r, x, y, len, ang, wdt, depth) {
  if (depth <= 0 || len < 8) return '';
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  let s = `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${INK}" stroke-width="${f(wdt)}" stroke-linecap="round"/>`;
  const n = 2 + (r() < 0.4 ? 1 : 0);
  for (let i = 0; i < n; i++) s += deadTree(r, x2, y2, len * (0.6 + r() * 0.2), ang + (r() - 0.5) * 1.3, wdt * 0.65, depth - 1);
  return s;
}
function tree(r, x, y, h) { return `<g filter="url(#ink)">${deadTree(r, x, y, h, -Math.PI / 2 + (r() - 0.5) * 0.3, h / 9, 6)}</g>`; }

function mound(x, y, rad) {
  return `<g filter="url(#ink)">
  <path d="M ${x - rad * 1.6} ${y + 10} L ${x - rad * 1.4} ${y - rad * 0.3} L ${x + rad * 1.4} ${y - rad * 0.3} L ${x + rad * 1.6} ${y + 10} Z" fill="none" stroke="#2c2925" stroke-width="14" stroke-dasharray="18 6"/>
  <path d="M ${x - rad} ${y} Q ${x} ${y - rad * 1.15} ${x + rad} ${y} Z" fill="#6a7448"/>
  <path d="M ${x - rad * 0.6} ${y - rad * 0.25} Q ${x} ${y - rad * 0.85} ${x + rad * 0.6} ${y - rad * 0.25}" stroke="#8d955f" stroke-width="3" fill="none"/></g>`;
}

function grass(r, x1, x2, y, n, color = '#8a7d55') {
  let s = `<g filter="url(#ink)" stroke="${color}" stroke-linecap="round" fill="none">`;
  for (let i = 0; i < n; i++) {
    const x = x1 + r() * (x2 - x1), h = 30 + r() * 60, lean = (r() - 0.3) * 40;
    s += `<path d="M ${f(x)} ${y} Q ${f(x + lean * 0.3)} ${f(y - h * 0.6)} ${f(x + lean)} ${f(y - h)}" stroke-width="${f(1.5 + r() * 2)}"/>`;
  }
  return s + `</g>`;
}

function lotus(x, y, s = 1) {
  let g = `<g filter="url(#ink)" transform="translate(${x} ${y}) scale(${s})">`;
  g += `<ellipse cx="0" cy="14" rx="46" ry="10" fill="#3e5a3c" opacity=".9"/>`;
  for (const a of [-60, -30, 0, 30, 60]) g += `<ellipse cx="0" cy="-16" rx="10" ry="24" fill="#e19a96" stroke="#a54a4a" stroke-width="1.5" transform="rotate(${a} 0 6)"/>`;
  g += `<circle cx="0" cy="-2" r="6" fill="#d8b04c"/></g>`;
  return g;
}

function figure(x, y, s = 1, { color = INK, hat = true, rope = false } = {}) {
  return `<g filter="url(#ink)" transform="translate(${x} ${y}) scale(${s})">
  <path d="M -16 -70 L 16 -70 L 26 0 L -26 0 Z" fill="${color}"/>
  <circle cx="0" cy="-80" r="10" fill="${color}"/>
  ${hat ? `<ellipse cx="0" cy="-88" rx="22" ry="4" fill="${INK}"/><rect x="-8" y="-102" width="16" height="14" fill="${INK}"/>` : ''}
  ${rope ? `<circle cx="18" cy="-36" r="9" fill="none" stroke="#b8392a" stroke-width="3"/>` : ''}
  </g>`;
}

function banner(x, y, h, color = '#9b2c20') {
  return `<g filter="url(#ink)"><line x1="${x}" y1="${y}" x2="${x}" y2="${y - h}" stroke="${INK}" stroke-width="5"/>
  <path d="M ${x} ${y - h} L ${x + 46} ${y - h + 8} Q ${x + 38} ${y - h + 50} ${x + 50} ${y - h + 96} L ${x} ${y - h + 88} Z" fill="${color}"/></g>`;
}

function gate(x, y, w, h) {
  let s = `<g filter="url(#ink)">`;
  s += `<rect x="${x - 30}" y="${y - h}" width="34" height="${h}" fill="#7a2418"/><rect x="${x + w - 4}" y="${y - h}" width="34" height="${h}" fill="#7a2418"/>`;
  s += `<rect x="${x + 4}" y="${y - h + 40}" width="${w / 2 - 6}" height="${h - 40}" fill="#24160f"/><rect x="${x + w / 2 + 2}" y="${y - h + 40}" width="${w / 2 - 6}" height="${h - 40}" fill="#24160f"/>`;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    s += `<circle cx="${x + 30 + j * (w / 2 - 50) / 3}" cy="${y - h + 90 + i * (h - 130) / 5}" r="5" fill="#b08a3e"/>`;
    s += `<circle cx="${x + w / 2 + 28 + j * (w / 2 - 50) / 3}" cy="${y - h + 90 + i * (h - 130) / 5}" r="5" fill="#b08a3e"/>`;
  }
  s += `<path d="M ${x - 90} ${y - h + 20} Q ${x + w / 2} ${y - h - 40} ${x + w + 90} ${y - h + 20} L ${x + w + 50} ${y - h - 30} L ${x - 50} ${y - h - 30} Z" fill="${INK}"/>`;
  return s + `</g>`;
}

function torch(x, y) {
  return `<circle cx="${x}" cy="${y - 70}" r="110" fill="url(#glow)"/>
  <g filter="url(#ink)"><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 60}" stroke="${INK}" stroke-width="8"/>
  <path d="M ${x - 14} ${y - 62} Q ${x} ${y - 120} ${x + 14} ${y - 62} Z" fill="#e8742c"/><path d="M ${x - 6} ${y - 62} Q ${x} ${y - 95} ${x + 6} ${y - 62} Z" fill="#ffd27a"/></g>`;
}

function rain(r, n, color = '#d8d4cc') {
  let s = `<g stroke="${color}" stroke-width="1.5" opacity=".45">`;
  for (let i = 0; i < n; i++) { const x = r() * (W + 200) - 100, y = r() * H; s += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 14)}" y2="${f(y + 40)}"/>`; }
  return s + `</g>`;
}

function scrolls(r, n, y1, y2) {
  let s = `<g filter="url(#ink)">`;
  for (let i = 0; i < n; i++) s += `<rect x="${f(r() * W)}" y="${f(y1 + r() * (y2 - y1))}" width="${f(40 + r() * 30)}" height="${f(14 + r() * 8)}" fill="#ece3cc" stroke="#6e6250" stroke-width="1.5" transform="rotate(${f((r() - 0.5) * 70)} ${f(r() * W)} ${f(y1 + r() * (y2 - y1))})"/>`;
  return s + `</g>`;
}

function crow(x, y, s = 1) {
  return `<g filter="url(#ink)" transform="translate(${x} ${y}) scale(${s})"><path d="M 0 0 Q -40 -30 -90 -12 Q -50 -10 -20 8 Q -10 18 0 10 Q 10 18 20 8 Q 50 -10 90 -12 Q 40 -30 0 0 Z" fill="${INK}"/><path d="M 0 -2 L 12 -8 L 4 2 Z" fill="${INK}"/></g>`;
}

// ---------- 배경 ----------
const backgrounds = {
  bg_gwanah: s => { const r = rng(s); return scene(s, ['#e7dcc2', '#d9c7a2'], `
    ${mountains(r, [[330, 120, '#9a9486', .5], [400, 90, '#6d675c', .6]])}${mistBand(360, 120)}
    ${ground(520, '#b9a780')}${hall(300, 560, 680, 330)}
    ${stoneWall(r, -20, 260, 610, 56)}${stoneWall(r, 1020, 1300, 610, 56)}
    ${scrolls(rng(s + 1), 6, 600, 680)}`); },
  bg_gwayang_house: s => { const r = rng(s); return scene(s, ['#ead9b8', '#cfb38a'], `
    ${mountains(r, [[300, 110, '#a29a88', .45], [380, 80, '#7a7264', .55]])}${mistBand(340, 120)}
    ${ground(500, '#a99670')}${house(r, 330, 600, 560, 330)}${stoneWall(r, -20, 300, 640, 70)}${stoneWall(r, 920, 1300, 640, 70)}
    ${grass(r, 0, W, 700, 70)}`); },
  bg_grave: s => { const r = rng(s); return scene(s, ['#e6c79b', '#9a7a62'], `
    ${mountains(r, [[330, 140, '#7e6e62', .5], [420, 70, '#5c5048', .6]])}${mistBand(380, 140, .5, '#f1dfc3')}
    ${ground(500, '#8d8a5c')}${mound(400, 560, 110)}${mound(640, 545, 110)}${mound(880, 560, 110)}
    ${grass(r, 0, W, 720, 140, '#c9b98a')}`); },
  bg_pond: s => { const r = rng(s); return scene(s, ['#cfc6b4', '#8d8f88'], `
    <circle cx="980" cy="160" r="46" fill="#f6efd9" opacity=".85" filter="url(#blur4)"/>
    ${mountains(r, [[320, 120, '#6c6e6a', .5], [410, 80, '#4b4e4c', .6]])}${mistBand(380, 140, .6, '#e9e6dc')}
    ${ground(470, '#6f7462')}
    <ellipse cx="640" cy="585" rx="470" ry="105" fill="#1f2a2e" filter="url(#ink)"/>
    <ellipse cx="640" cy="575" rx="420" ry="80" fill="#2f3f44" opacity=".8" filter="url(#inkSoft)"/>
    ${lotus(520, 575, 1.1)}${lotus(650, 590, 1.25)}${lotus(780, 572, 1.05)}
    ${mistBand(540, 80, .35, '#dfe3df')}${grass(r, 0, 260, 720, 40, '#4e5a3c')}${grass(r, 1020, W, 720, 40, '#4e5a3c')}`); },
  bg_tavern: s => { const r = rng(s); return scene(s, ['#e3b98a', '#7d5a48'], `
    ${mountains(r, [[320, 110, '#7a5e50', .5]])}${mistBand(360, 120, .45, '#f0d4ae')}
    ${ground(480, '#8c7150')}${house(r, 280, 600, 520, 300)}
    <g filter="url(#ink)">${[880, 940, 1000, 1060].map((x, i) => `<ellipse cx="${x}" cy="${612 - (i % 2) * 6}" rx="30" ry="40" fill="#5a3b26"/><ellipse cx="${x}" cy="${576 - (i % 2) * 6}" rx="18" ry="6" fill="#2a1a10"/>`).join('')}
    <rect x="120" y="610" width="200" height="16" fill="#4a3322"/><rect x="130" y="626" width="10" height="40" fill="#4a3322"/><rect x="300" y="626" width="10" height="40" fill="#4a3322"/></g>
    ${lantern(830, 300, 1.2)}`); },
  bg_alley: s => { const r = rng(s); return scene(s, ['#2f3340', '#15161c'], `
    <circle cx="1040" cy="120" r="40" fill="#e9e4cf" opacity=".8" filter="url(#blur4)"/>
    ${stoneWall(r, -20, 520, 720, 330)}${stoneWall(r, 760, 1300, 720, 330)}
    <path d="M 520 720 L 600 390 L 680 390 L 760 720 Z" fill="#3a3a40" filter="url(#ink)"/>
    ${lantern(640, 330, 1)}
    <rect width="${W}" height="${H}" fill="#0b0c12" opacity=".25"/>`); },
  bg_underworld_road: s => { const r = rng(s); return scene(s, ['#6e3a2e', '#2a1714'], `
    ${mountains(r, [[350, 150, '#3a1f1a', .6], [430, 90, '#241411', .75]])}${mistBand(400, 160, .35, '#c98c7a')}
    ${ground(500, '#3b2a24')}
    <path d="M 560 720 Q 600 560 630 500 L 650 500 Q 690 560 760 720 Z" fill="#7d6a5c" opacity=".6" filter="url(#inkSoft)"/>
    ${tree(r, 220, 620, 130)}${tree(r, 1020, 640, 150)}${tree(r, 420, 540, 70)}${tree(r, 880, 550, 80)}
    ${mistBand(560, 120, .3, '#d8b6a6')}`); },
  bg_underworld_gate: s => { const r = rng(s); return scene(s, ['#4a1d18', '#120a09'], `
    <circle cx="640" cy="300" r="380" fill="url(#glowRed)"/>
    ${mountains(r, [[360, 120, '#2a1210', .7]])}
    ${ground(560, '#1e1210')}${gate(440, 600, 400, 470)}
    ${lantern(330, 330, 1.3)}${lantern(950, 330, 1.3)}
    ${mistBand(560, 120, .35, '#a46a5c')}`); },
  bg_procession: s => { const r = rng(s); return scene(s, ['#6a2b22', '#1d0f0d'], `
    ${mountains(r, [[330, 160, '#3a1813', .6], [420, 110, '#251110', .75]])}${mistBand(420, 140, .35, '#b57a68')}
    ${ground(540, '#2a1814')}
    ${[160, 300, 980, 1120].map(x => banner(x, 600, 260)).join('')}
    <g filter="url(#ink)"><rect x="520" y="400" width="240" height="170" fill="#5e1a12"/><path d="M 490 410 Q 640 330 790 410 Z" fill="${INK}"/><rect x="430" y="555" width="420" height="12" fill="${INK}"/><rect x="600" y="440" width="80" height="100" fill="#c9a24c" opacity=".6"/></g>
    ${[360, 410, 870, 920].map(x => figure(x, 640, 1.3, { color: '#1a0e0c', hat: false })).join('')}
    ${mistBand(600, 100, .3, '#9a5c4c')}`); },
  bg_trial: s => { const r = rng(s); return scene(s, ['#2c2220', '#120c0b'], `
    ${hall(240, 470, 800, 360, '#3d2a1f')}
    ${ground(470, '#4a3c30')}
    <g filter="url(#ink)" stroke="#2a211a" stroke-width="3">${[0, 1, 2, 3, 4, 5].map(i => `<line x1="-20" y1="${500 + i * 40}" x2="${W + 20}" y2="${500 + i * 40}"/>`).join('')}</g>
    ${torch(150, 640)}${torch(1130, 640)}
    ${figure(640, 650, 1.6, { color: '#e9e2d0', hat: false })}`); },
  bg_title: s => { const r = rng(s); return scene(s, ['#efe6d2', '#cbb994'], `
    <circle cx="640" cy="250" r="120" fill="#a8382a" opacity=".85" filter="url(#inkSoft)"/>
    ${mountains(r, [[330, 160, '#8f887a', .45], [420, 130, '#5e584e', .55], [500, 90, '#3a352e', .7]])}${mistBand(430, 160, .55)}
    ${gate(560, 560, 160, 190)}
    ${mistBand(520, 120, .5)}
    ${figure(330, 690, 2.1, { rope: true })}`, { vignette: 0.6 }); },
  // 동경국 궁궐: 바다 건너, 큰 기와 전각 둘
  bg_donggyeong: s => { const r = rng(s); return scene(s, ['#f1e3c6', '#d6b98c'], `
    <circle cx="1020" cy="170" r="70" fill="#c4452c" opacity=".7" filter="url(#inkSoft)"/>
    ${mountains(r, [[300, 130, '#a69c88', .45], [380, 90, '#7c7466', .55]])}${mistBand(330, 130)}
    ${ground(520, '#bda57a')}${hall(120, 560, 520, 300, '#6b2f24')}${hall(700, 580, 460, 260, '#5b3d2b')}
    ${[90, 660, 1180].map(x => banner(x, 640, 220, '#2c3e5c')).join('')}
    ${stoneWall(r, -20, 1300, 660, 50)}`); },
  // 동관음절: 산속 작은 절과 석등
  bg_temple: s => { const r = rng(s); return scene(s, ['#e4e0d0', '#aab0a0'], `
    ${mountains(r, [[260, 170, '#7f8a7a', .5], [360, 130, '#5a6656', .6], [450, 80, '#3e4a3c', .7]])}${mistBand(300, 160, .6, '#f0efe6')}
    ${ground(540, '#7d7a5c')}${hall(380, 560, 520, 260, '#4a3a2e')}
    ${lantern(250, 520, 1.4)}${lantern(1030, 520, 1.4)}
    ${tree(r, 120, 700, 220)}${tree(r, 1160, 700, 240)}${mistBand(560, 100, .35, '#ecebe2')}`); },
  // 행기못: 저승 초입의 검푸른 못과 웅크린 넋들
  bg_haenggi: s => { const r = rng(s); return scene(s, ['#3e4a52', '#141a1e'], `
    ${mountains(r, [[330, 140, '#20282c', .7], [410, 80, '#141a1c', .8]])}${mistBand(380, 140, .3, '#8fa0a4')}
    ${ground(480, '#1e2426')}
    <ellipse cx="640" cy="600" rx="560" ry="130" fill="#0c1416" filter="url(#ink)"/>
    <ellipse cx="640" cy="590" rx="500" ry="96" fill="#1c3036" opacity=".85" filter="url(#inkSoft)"/>
    <g opacity=".55" filter="url(#inkSoft)">${[180, 290, 990, 1100, 1180].map((x, i) => `<ellipse cx="${x}" cy="${520 - (i % 2) * 14}" rx="34" ry="46" fill="#d6dcd8"/>`).join('')}</g>
    ${mistBand(540, 90, .35, '#a8b8bc')}`); },
  // 서천꽃밭: 흰 울타리 너머 색색의 꽃
  bg_flowerfield: s => { const r = rng(s); return scene(s, ['#f4e6d0', '#e0b89c'], `
    <circle cx="640" cy="260" r="360" fill="url(#glowWhite)"/>
    ${mountains(r, [[340, 110, '#c49a8a', .4]])}${mistBand(360, 130, .55, '#fff4e6')}
    ${ground(470, '#9aa070')}
    <g filter="url(#inkSoft)">${Array.from({ length: 70 }, () => { const x = f(r() * W), y = f(490 + r() * 220), c = ['#c4452c', '#e8d8b0', '#3a6a8a', '#d98ab0', '#e0b040'][Math.floor(r() * 5)]; return `<circle cx="${x}" cy="${y}" r="${f(8 + r() * 12)}" fill="${c}" opacity=".85"/>`; }).join('')}</g>
    <g stroke="#f4efe2" stroke-width="7" filter="url(#ink)">${Array.from({ length: 14 }, (_, i) => `<line x1="${40 + i * 92}" y1="620" x2="${40 + i * 92}" y2="720"/>`).join('')}<line x1="0" y1="650" x2="${W}" y2="650"/></g>`); }
};

// ---------- 인물 초상 (600x800, 투명 배경) ----------
function face({ cx = 300, cy = 300, skin = '#ecd5b0', mood = 'calm', beard = false, old = false }) {
  const brow = { calm: 0, stern: 8, cold: 4, kind: -4, scared: -8, angry: 10 }[mood] || 0;
  let s = `<ellipse cx="${cx}" cy="${cy}" rx="62" ry="78" fill="${skin}" stroke="${INK}" stroke-width="3"/>`;
  s += `<path d="M ${cx - 40} ${cy - 18 - brow * 0.2} L ${cx - 12} ${cy - 18 + brow * 0.6}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  s += `<path d="M ${cx + 40} ${cy - 18 - brow * 0.2} L ${cx + 12} ${cy - 18 + brow * 0.6}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  const eyeY = cy + 2;
  if (mood === 'cold') s += `<path d="M ${cx - 36} ${eyeY} L ${cx - 14} ${eyeY - 3} M ${cx + 36} ${eyeY} L ${cx + 14} ${eyeY - 3}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  else s += `<path d="M ${cx - 36} ${eyeY} Q ${cx - 25} ${eyeY - 7} ${cx - 14} ${eyeY} M ${cx + 36} ${eyeY} Q ${cx + 25} ${eyeY - 7} ${cx + 14} ${eyeY}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="${cx - 25}" cy="${eyeY - 1}" r="3.5" fill="${INK}"/><circle cx="${cx + 25}" cy="${eyeY - 1}" r="3.5" fill="${INK}"/>`;
  s += `<path d="M ${cx} ${cy + 8} Q ${cx - 6} ${cy + 26} ${cx + 4} ${cy + 30}" stroke="${INK}" stroke-width="2.5" fill="none" opacity=".7"/>`;
  const m = { kind: `Q ${cx} ${cy + 54} ${cx + 14} ${cy + 46}`, scared: `Q ${cx} ${cy + 40} ${cx + 14} ${cy + 48}`, angry: `Q ${cx} ${cy + 40} ${cx + 14} ${cy + 48}` }[mood] || `L ${cx + 14} ${cy + 47}`;
  s += `<path d="M ${cx - 14} ${cy + 47} ${m}" stroke="#7a2e22" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  if (mood === 'calm' || mood === 'kind') s += `<ellipse cx="${cx - 38}" cy="${cy + 24}" rx="10" ry="5" fill="#d98c7a" opacity=".35"/><ellipse cx="${cx + 38}" cy="${cy + 24}" rx="10" ry="5" fill="#d98c7a" opacity=".35"/>`;
  if (old) s += `<path d="M ${cx - 44} ${cy + 14} q 8 6 16 0 M ${cx + 28} ${cy + 14} q 8 6 16 0 M ${cx - 20} ${cy - 40} q 20 -6 40 0" stroke="${INK}" stroke-width="2" fill="none" opacity=".5"/>`;
  if (beard) s += `<path d="M ${cx - 30} ${cy + 40} Q ${cx - 26} ${cy + 130} ${cx} ${cy + 150} Q ${cx + 26} ${cy + 130} ${cx + 30} ${cy + 40} Q ${cx} ${cy + 62} ${cx - 30} ${cy + 40} Z" fill="${INK}"/><path d="M ${cx - 34} ${cy + 40} Q ${cx - 10} ${cy + 30} ${cx} ${cy + 38} Q ${cx + 10} ${cy + 30} ${cx + 34} ${cy + 40}" stroke="${INK}" stroke-width="6" fill="none"/>`;
  return s;
}

function robe(color, { collar = '#f2ecdc', trim = null, wide = 1 } = {}) {
  const c = 300;
  let s = `<path d="M ${c - 120 * wide} 420 Q ${c - 150 * wide} 520 ${c - 200 * wide} 800 L ${c + 200 * wide} 800 Q ${c + 150 * wide} 520 ${c + 120 * wide} 420 Q ${c} 380 ${c - 120 * wide} 420 Z" fill="${color}" stroke="${INK}" stroke-width="4"/>`;
  s += `<rect x="${c - 26}" y="360" width="52" height="60" fill="#e2c9a2" stroke="${INK}" stroke-width="3"/>`;
  s += `<path d="M ${c - 60} 410 L ${c + 10} 520 M ${c + 60} 410 L ${c - 10} 520" stroke="${collar}" stroke-width="16" stroke-linecap="round"/>`;
  s += `<path d="M ${c - 60} 410 L ${c + 10} 520" stroke="${INK}" stroke-width="2" opacity=".5"/>`;
  if (trim) s += `<path d="M ${c - 180 * wide} 760 L ${c + 180 * wide} 760" stroke="${trim}" stroke-width="14"/>`;
  s += `<path d="M ${c - 150 * wide} 600 Q ${c - 120} 660 ${c - 60} 640 M ${c + 150 * wide} 600 Q ${c + 120} 660 ${c + 60} 640" stroke="${INK}" stroke-width="3" fill="none" opacity=".5"/>`;
  return s;
}

const hats = {
  gat: () => `<path d="M 248 258 Q 300 230 352 258 L 344 232 Q 300 208 256 232 Z" fill="${INK}"/><path d="M 256 232 Q 260 160 300 156 Q 340 160 344 232 Z" fill="${INK}" opacity=".9"/><ellipse cx="300" cy="238" rx="150" ry="24" fill="${INK}" opacity=".82"/><path d="M 245 260 Q 250 330 262 370 M 355 260 Q 350 330 338 370" stroke="${INK}" stroke-width="2.5" fill="none"/>`,
  tallgat: () => `<path d="M 248 258 Q 300 230 352 258 L 344 232 Q 300 208 256 232 Z" fill="${INK}"/><path d="M 258 232 L 266 110 Q 300 98 334 110 L 342 232 Z" fill="${INK}"/><ellipse cx="300" cy="238" rx="132" ry="20" fill="${INK}" opacity=".9"/><path d="M 248 262 Q 240 380 230 430 M 352 262 Q 360 380 370 430" stroke="#b8392a" stroke-width="3" fill="none"/>`,
  samo: () => `<path d="M 236 262 Q 236 168 300 164 Q 364 168 364 262 Z" fill="${INK}"/><path d="M 262 196 Q 300 150 338 196 Z" fill="#2a2622"/><ellipse cx="200" cy="232" rx="56" ry="14" fill="${INK}" opacity=".85"/><ellipse cx="400" cy="232" rx="56" ry="14" fill="${INK}" opacity=".85"/>`,
  crown: () => `<path d="M 236 262 Q 236 176 300 172 Q 364 176 364 262 Z" fill="${INK}"/><rect x="180" y="150" width="240" height="22" fill="${INK}"/><rect x="180" y="146" width="240" height="6" fill="#b08a3e"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<line x1="${190 + i * 27.5}" y1="172" x2="${190 + i * 27.5}" y2="${230 + (i % 2) * 10}" stroke="#b08a3e" stroke-width="2"/><circle cx="${190 + i * 27.5}" cy="${200}" r="4" fill="#c9443a"/><circle cx="${190 + i * 27.5}" cy="${222 + (i % 2) * 10}" r="4" fill="#3a6a8a"/>`).join('')}`,
  // 쪽머리: 비녀와 쪽은 머리 뒤(back)에, 가르마 머리는 앞(front)에
  bun: (col = INK) => ({
    back: `<ellipse cx="300" cy="330" rx="74" ry="40" fill="${col}"/><line x1="198" y1="326" x2="402" y2="318" stroke="#c9a24c" stroke-width="7" stroke-linecap="round"/><circle cx="198" cy="326" r="7" fill="#c9a24c"/>`,
    front: `<path d="M 236 300 Q 230 214 300 208 Q 370 214 364 300 Q 350 246 300 244 Q 250 246 236 300 Z" fill="${col}"/><ellipse cx="300" cy="226" rx="66" ry="26" fill="${col}"/><path d="M 300 214 L 300 244" stroke="#f2ecdc" stroke-width="2" opacity=".5"/>`
  }),
  scarf: () => `<path d="M 226 320 Q 214 200 300 196 Q 386 200 374 320 Q 360 250 300 246 Q 240 250 226 320 Z" fill="#efe8d8" stroke="${INK}" stroke-width="3"/><path d="M 232 290 Q 300 270 368 290" stroke="${INK}" stroke-width="2" fill="none" opacity=".5"/><path d="M 236 300 Q 300 262 364 300" fill="none" stroke="${INK}" stroke-width="16" opacity=".85"/>`,
  braid: () => `<path d="M 236 300 Q 230 214 300 208 Q 370 214 364 300 Q 350 246 300 244 Q 250 246 236 300 Z" fill="${INK}"/><path d="M 300 244 L 300 214" stroke="#f2ecdc" stroke-width="2" opacity=".4"/><path d="M 360 300 Q 380 420 366 520" stroke="${INK}" stroke-width="18" stroke-linecap="round" fill="none"/><path d="M 360 520 l 10 22 l 12 -22 z" fill="#b8392a"/>`,
  headband: () => `<path d="M 238 280 Q 232 214 300 208 Q 368 214 362 280 Z" fill="${INK}"/><path d="M 236 262 Q 300 246 364 262" stroke="#a8382a" stroke-width="12" fill="none"/>`,
  none: () => ''
};

const props = {
  rope: () => `<g fill="none" stroke="#b8392a" stroke-width="6"><ellipse cx="420" cy="610" rx="40" ry="24"/><ellipse cx="420" cy="616" rx="32" ry="18"/><path d="M 380 610 Q 350 680 380 760"/></g>`,
  scroll: () => `<rect x="380" y="560" width="120" height="34" rx="12" fill="#ece3cc" stroke="${INK}" stroke-width="3"/><rect x="420" y="560" width="40" height="34" fill="#a8382a"/><circle cx="380" cy="577" r="16" fill="#5a3b26"/><circle cx="500" cy="577" r="16" fill="#5a3b26"/>`,
  tray: () => `<ellipse cx="300" cy="610" rx="130" ry="30" fill="#6b4626" stroke="${INK}" stroke-width="3"/><ellipse cx="300" cy="588" rx="70" ry="26" fill="#f2ead6" stroke="${INK}" stroke-width="2"/><path d="M 240 588 Q 300 570 360 588" stroke="#b89a6c" stroke-width="3" fill="none"/>`,
  bowl: () => `<path d="M 380 590 Q 430 650 480 590 Z" fill="#d8cfb8" stroke="${INK}" stroke-width="3"/><ellipse cx="430" cy="590" rx="50" ry="10" fill="#f3ecd8" stroke="${INK}" stroke-width="2"/>`,
  badge: () => `<rect x="250" y="540" width="100" height="100" fill="#c9a24c" stroke="${INK}" stroke-width="3"/><circle cx="300" cy="590" r="30" fill="none" stroke="#7a2418" stroke-width="5"/>`,
  smoke: () => `<g opacity=".55" filter="url(#mist)"><ellipse cx="150" cy="600" rx="120" ry="60" fill="#ece7da"/><ellipse cx="470" cy="520" rx="110" ry="70" fill="#ece7da"/><ellipse cx="300" cy="760" rx="260" ry="80" fill="#ece7da"/></g>`,
  hemp: () => `<g stroke="#9a9182" stroke-width="2" opacity=".6">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<line x1="${150 + i * 40}" y1="460" x2="${130 + i * 46}" y2="800"/>`).join('')}</g><path d="M 230 290 L 370 290" stroke="#9a9182" stroke-width="10"/>`,
  dragon: () => `<circle cx="300" cy="600" r="54" fill="#c9a24c" stroke="${INK}" stroke-width="3"/><path d="M 268 600 Q 300 560 332 600 Q 300 640 268 600" stroke="#7a2418" stroke-width="5" fill="none"/>`
};

const people = {
  char_gangrim: { robe: '#2c3e5c', hat: 'gat', mood: 'stern', props: ['rope'] },
  char_wonnim: { robe: '#7a3b2e', hat: 'samo', mood: 'scared', props: ['badge'], beard: true, wide: 1.15 },
  char_gwayang_wife: { robe: '#e6e0d2', hat: 'bun', mood: 'cold', props: ['hemp'], collar: '#cfc6b4' },
  char_bigwife: { robe: '#5d6b4f', hat: 'bun', mood: 'kind', props: ['tray'] },
  char_iwon: { robe: '#1c1a18', hat: 'tallgat', mood: 'cold', props: ['scroll'], skin: '#f1ede3', collar: '#d9d2c2' },
  char_maid: { robe: '#a3916f', hat: 'braid', mood: 'scared', props: [], wide: 0.9 },
  char_jumo: { robe: '#8c6e4e', hat: 'scarf', mood: 'kind', props: ['bowl'], wide: 1.1 },
  char_jowang: { robe: '#d8d1c2', hat: 'bun', hatColor: '#e8e4da', mood: 'kind', props: ['smoke'], old: true },
  char_yeomra: { robe: '#8e1f1a', hat: 'crown', mood: 'angry', props: ['dragon'], beard: true, wide: 1.25, trim: '#c9a24c' },
  char_senior: { robe: '#3d4a3a', hat: 'gat', mood: 'kind', props: [], beard: true, wide: 1.1 },
  char_husband: { robe: '#7d7466', hat: 'scarf', mood: 'scared', props: [], beard: true, old: true },
  char_beomu: { robe: '#2c3e5c', hat: 'crown', mood: 'kind', props: [], beard: true, wide: 1.2, trim: '#c9a24c' },
  char_monk: { robe: '#8a8478', hat: 'none', mood: 'calm', props: [], old: true, collar: '#c9443a' },
  char_brother: { robe: '#e8dcc2', hat: 'headband', mood: 'kind', props: [], collar: '#3a6a8a', trim: '#3a6a8a', wide: 0.95 },
  char_clerk: { robe: '#3d3a46', hat: 'samo', mood: 'cold', props: ['scroll'], skin: '#e8e0d0' },
  char_flowerkeeper: { robe: '#5d6b4f', hat: 'scarf', mood: 'kind', props: [], beard: true, old: true }
};

function portrait(name, p, seed) {
  let hat = p.hat === 'bun' ? hats.bun(p.hatColor || INK) : hats[p.hat]();
  if (typeof hat === 'string') hat = { back: '', front: hat };
  const back = (p.props || []).includes('smoke') ? props.smoke() : '';
  const front = (p.props || []).filter(x => x !== 'smoke').map(x => props[x]()).join('');
  return canvas(seed, 600, 800, `<g filter="url(#ink)">${back}${robe(p.robe, { collar: p.collar, trim: p.trim, wide: p.wide || 1 })}${hat.back}${face({ skin: p.skin, mood: p.mood, beard: p.beard, old: p.old })}${hat.front}${front}</g>`);
}

// ---------- 적 (600x600, 투명) ----------
function thug(x, k, c, band = '#a8382a') {
  return `<g transform="translate(${x} 580) scale(${k})">
      <path d="M -70 0 Q -80 -120 -60 -200 Q 0 -230 60 -200 Q 80 -120 70 0 Z" fill="${c}" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="0" cy="-250" rx="42" ry="50" fill="#d9b88e" stroke="${INK}" stroke-width="3"/>
      <path d="M -42 -262 Q 0 -280 42 -262" stroke="${band}" stroke-width="10" fill="none"/><path d="M -44 -270 Q 0 -320 44 -270 Z" fill="${INK}"/>
      <path d="M -24 -254 L -8 -248 M 24 -254 L 8 -248" stroke="${INK}" stroke-width="4"/><path d="M -14 -222 Q 0 -230 14 -222" stroke="${INK}" stroke-width="3" fill="none"/>
      <line x1="60" y1="-150" x2="140" y2="-320" stroke="#4a2e1a" stroke-width="18" stroke-linecap="round"/></g>`;
}
function ghost(x, y, k, eyes = '#e9e4d6') {
  return `<g transform="translate(${x} ${y}) scale(${k})">
      <path d="M -70 40 Q -80 -90 0 -110 Q 80 -90 70 40 Q 60 120 40 90 Q 25 150 5 100 Q -15 160 -30 95 Q -55 140 -70 40 Z" fill="#1f1b16" opacity=".88"/>
      <ellipse cx="-24" cy="-40" rx="13" ry="18" fill="${eyes}"/><ellipse cx="24" cy="-40" rx="13" ry="18" fill="${eyes}"/><ellipse cx="0" cy="10" rx="14" ry="20" fill="${eyes}" opacity=".8"/></g>`;
}
const enemies = {
  // 전투 카드용: 한 명씩
  enemy_thug_big: s => canvas(s, 600, 600, `<g filter="url(#ink)">${thug(280, 1.6, '#4a3a2a')}</g>`),
  enemy_thug_small: s => canvas(s, 600, 600, `<g filter="url(#ink)">${thug(280, 1.3, '#6a5438', '#2c3e5c')}</g>`),
  enemy_ghost_a: s => canvas(s, 600, 600, `<g filter="url(#inkSoft)">${ghost(300, 290, 2)}</g>`),
  enemy_ghost_b: s => canvas(s, 600, 600, `<g filter="url(#inkSoft)">${ghost(300, 290, 2.2, '#e8b4a8')}</g>`),
  enemy_ghost_c: s => canvas(s, 600, 600, `<g filter="url(#inkSoft)">${ghost(300, 290, 1.9, '#c9d4dc')}</g>`),
  enemy_wraith: s => canvas(s, 600, 600, `<g filter="url(#inkSoft)" opacity=".9">${ghost(300, 290, 2.1, '#1c3036').replace('fill="#1f1b16"', 'fill="#d6dcd8"')}</g><g opacity=".4" filter="url(#mist)"><ellipse cx="300" cy="520" rx="220" ry="50" fill="#8fa0a4"/></g>`),
  enemy_crow: s => canvas(s, 600, 600, `<g filter="url(#ink)">${crow(300, 320, 3)}</g><circle cx="312" cy="306" r="6" fill="#c4452c"/>`),
  // 대사 초상용: 무리
  enemy_thug: s => canvas(s, 600, 600, `<g filter="url(#ink)">
    ${[[200, 1, '#5a4632'], [400, 1.1, '#4a3a2a']].map(([x, k, c]) => `<g transform="translate(${x} 560) scale(${k})">
      <path d="M -70 0 Q -80 -120 -60 -200 Q 0 -230 60 -200 Q 80 -120 70 0 Z" fill="${c}" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="0" cy="-250" rx="42" ry="50" fill="#d9b88e" stroke="${INK}" stroke-width="3"/>
      <path d="M -42 -262 Q 0 -280 42 -262" stroke="#a8382a" stroke-width="10" fill="none"/><path d="M -44 -270 Q 0 -320 44 -270 Z" fill="${INK}"/>
      <path d="M -24 -254 L -8 -248 M 24 -254 L 8 -248" stroke="${INK}" stroke-width="4"/><path d="M -14 -222 Q 0 -230 14 -222" stroke="${INK}" stroke-width="3" fill="none"/>
      <line x1="60" y1="-150" x2="140" y2="-320" stroke="#4a2e1a" stroke-width="18" stroke-linecap="round"/></g>`).join('')}</g>`),
  enemy_ghosts: s => canvas(s, 600, 600, `<g filter="url(#inkSoft)">
    ${[[160, 330, .9], [300, 280, 1.1], [450, 340, .95]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">
      <path d="M -70 40 Q -80 -90 0 -110 Q 80 -90 70 40 Q 60 120 40 90 Q 25 150 5 100 Q -15 160 -30 95 Q -55 140 -70 40 Z" fill="#1f1b16" opacity=".88"/>
      <ellipse cx="-24" cy="-40" rx="13" ry="18" fill="#e9e4d6"/><ellipse cx="24" cy="-40" rx="13" ry="18" fill="#e9e4d6"/><ellipse cx="0" cy="10" rx="14" ry="20" fill="#e9e4d6" opacity=".8"/></g>`).join('')}</g>
    <g opacity=".35" filter="url(#mist)"><ellipse cx="300" cy="500" rx="260" ry="60" fill="#d9d4c6"/></g>`),
  enemy_guard: s => canvas(s, 600, 600, `<g filter="url(#ink)">
    <line x1="470" y1="590" x2="470" y2="40" stroke="#4a2e1a" stroke-width="12"/><path d="M 470 20 L 490 80 L 470 100 L 450 80 Z" fill="#9a9a96" stroke="${INK}" stroke-width="3"/>
    <path d="M 160 600 Q 150 420 190 330 Q 300 290 410 330 Q 450 420 440 600 Z" fill="#2a2624" stroke="${INK}" stroke-width="4"/>
    ${[0, 1, 2, 3].map(i => `<path d="M 180 ${380 + i * 50} Q 300 ${360 + i * 50} 420 ${380 + i * 50}" stroke="#7a2418" stroke-width="6" fill="none"/>`).join('')}
    <path d="M 220 190 Q 170 120 120 130 Q 170 150 200 220 Z" fill="#d9cfb8" stroke="${INK}" stroke-width="3"/><path d="M 380 190 Q 430 120 480 130 Q 430 150 400 220 Z" fill="#d9cfb8" stroke="${INK}" stroke-width="3"/>
    <path d="M 220 180 Q 300 140 380 180 Q 400 260 360 320 Q 300 350 240 320 Q 200 260 220 180 Z" fill="#5a3a2a" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="300" cy="300" rx="50" ry="30" fill="#7a5040" stroke="${INK}" stroke-width="3"/><circle cx="282" cy="300" r="6" fill="${INK}"/><circle cx="318" cy="300" r="6" fill="${INK}"/>
    <ellipse cx="262" cy="232" rx="12" ry="8" fill="#e0402a"/><ellipse cx="338" cy="232" rx="12" ry="8" fill="#e0402a"/></g>`)
};

// ---------- 엔딩 (1280x720) ----------
const endings = {
  end_true: s => { const r = rng(s); return scene(s, ['#f6e7c2', '#e2b979'], `
    <circle cx="640" cy="330" r="420" fill="url(#glowWhite)"/>
    ${mountains(r, [[380, 120, '#b39a72', .4], [470, 80, '#8a7656', .5]])}${mistBand(430, 160, .6, '#fff6df')}
    ${gate(560, 560, 160, 220)}
    <rect x="565" y="390" width="150" height="170" fill="url(#glowWhite)"/>
    ${figure(640, 640, 1.8, { rope: true })}
    ${[300, 380, 460].map(x => `<g transform="translate(${x} 680) rotate(-20)">${figure(0, 0, 1.3, { color: '#3d4a3a', hat: false })}</g>`).join('')}`, { vignette: .4 }); },
  end_normal: s => { const r = rng(s); return scene(s, ['#e7a873', '#6e4c4a'], `
    <circle cx="640" cy="420" r="80" fill="#c4452c" opacity=".7" filter="url(#inkSoft)"/>
    ${mountains(r, [[400, 120, '#5e4844', .55]])}${mistBand(420, 120, .4, '#f2c79a')}
    ${ground(500, '#5a4a3a')}${mound(380, 560, 90)}${mound(600, 550, 90)}${mound(820, 560, 90)}
    ${figure(1040, 660, 1.9, { rope: true })}${grass(r, 0, W, 720, 120, '#b39a72')}`); },
  end_dark: s => { const r = rng(s); return scene(s, ['#2a2a30', '#0d0d10'], `
    ${mountains(r, [[420, 140, '#16161a', .8]])}${mistBand(380, 160, .25, '#6a6a74')}
    ${crow(640, 220, 2.2)}${crow(300, 160, .8)}${crow(980, 140, .6)}
    <g filter="url(#ink)" transform="rotate(25 720 330)"><rect x="690" y="300" width="70" height="110" fill="#b8392a"/><path d="M 705 320 h 40 M 705 340 h 40 M 705 360 h 30" stroke="#f2e6c8" stroke-width="4"/></g>
    ${figure(640, 690, 1.9, { color: '#0b0b0d' })}
    <g stroke="#8a8a90" stroke-width="5" fill="none" filter="url(#ink)"><path d="M 600 560 Q 640 600 680 560"/><path d="M 590 600 Q 640 640 690 600"/></g>
    <g filter="url(#inkSoft)" fill="#1f1b16" opacity=".7">${[0, 1, 2, 3, 4, 5].map(() => `<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(10 + r() * 40)}"/>`).join('')}</g>`); },
  end_side: s => { const r = rng(s); return scene(s, ['#e7a873', '#5a3a36'], `
    <circle cx="640" cy="470" r="110" fill="#c4452c" opacity=".75" filter="url(#inkSoft)"/>
    ${ground(470, '#2a3a44')}${mistBand(450, 60, .4, '#f2c79a')}
    ${house(r, 380, 620, 520, 260)}
    ${crow(560, 330, 1.3)}${crow(720, 320, 1.1)}${crow(900, 200, .8)}${crow(300, 180, .7)}
    <g filter="url(#ink)" transform="rotate(-15 640 380)"><rect x="615" y="345" width="50" height="76" fill="#b8392a"/></g>
    ${figure(1060, 690, 1.8, { color: '#0b0b0d' })}`); },
  end_fail: s => { const r = rng(s); return scene(s, ['#8c8c8a', '#4a4a48'], `
    ${hall(300, 470, 680, 300, '#4a3a2e')}${ground(470, '#6a665e')}
    ${scrolls(r, 26, 480, 700)}${rain(r, 260)}
    <rect width="${W}" height="${H}" fill="#3a3c40" opacity=".25"/>`); }
};

// ---------- 저장 ----------
function write(dir, name, svg) {
  const d = path.join(OUT, dir);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, `${name}.svg`), svg);
}

let n = 0, seed = 11;
for (const [name, fn] of Object.entries(backgrounds)) { write('bg', name, fn(seed++)); n++; }
for (const [name, p] of Object.entries(people)) { write('char', name, portrait(name, p, seed++)); n++; }
for (const [name, fn] of Object.entries(enemies)) { write('enemy', name, fn(seed++)); n++; }
for (const [name, fn] of Object.entries(endings)) { write('ending', name, fn(seed++)); n++; }
console.log(`데모 그림 ${n}장을 만들었습니다 → ${OUT}`);
