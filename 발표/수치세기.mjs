// 발표 수치를 저장소에서 다시 센다: node 발표/수치세기.mjs   (결과를 chasarok/talk/numbers.js 와 견준다)
import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), app = path.join(root, 'chasarok'), read = f => fs.readFileSync(path.join(app, f), 'utf8');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const S = Object.values(JSON.parse(read('data/scenes.json')).scenes), kind = {}; for (const s of S) kind[s.type || 'story'] = (kind[s.type || 'story'] || 0) + 1;
const ch = S.flatMap(s => s.choices || []), js = walk(path.join(app, 'js')).filter(f => f.endsWith('.js')), pics = walk(path.join(app, 'assets')).filter(f => /\.(webp|png|jpe?g)$/.test(f) && !/fx_(bolt\d|fog)\.webp$/.test(f)) /* Claude가 계산으로 만든 임시 그림 4장은 뺀다. Gemini 번개를 받으면 그 이름을 지운다 */, mp3 = fs.readdirSync(path.join(app, 'assets/bgm')).filter(f => f.endsWith('.mp3'));
const days = {}; for (const t of execSync('git log --format=%at', { cwd: root }).toString().trim().split('\n')) { const d = new Date((+t + 32400) * 1000).toISOString().slice(5, 10); days[d] = (days[d] || 0) + 1; }   // 한국 시각(+9시간)으로 센다. 시간대 이름은 Windows의 git이 알아듣지 못한다
const w = {}; new Function('window', read('talk/numbers.js'))(w); const T = w.TALK, lines = js.reduce((a, f) => a + fs.readFileSync(f, 'utf8').split('\n').length - 1, 0);
const row = (n, v, t) => console.log(`${String(v) === String(t).replace(/,/g, '') ? '같음  ' : '다름 →'} ${n}: 지금 ${v} · 발표 화면 ${t}`);
console.log('장면 종류:', JSON.stringify(kind)); console.log('주사위 판정이 있는 선택지:', ch.filter(c => c.check || c.dice || c.roll).length);
row('선택지', ch.length, T.n.choices); row('거짓말(심문 물음)', JSON.parse(read('data/scenes.json')).scenes.trial_main.rounds.length, T.n.lies); row('전투', kind.battle, T.n.fights); row('미니게임', kind.minigame, T.n.minis);
row('코드 줄', lines, T.n.lines); row('그림 파일', pics.length, T.n.pics); row('배경음악', mp3.length, T.n.songs);
for (const [d, n] of T.days) row(`12-${d} 올린 횟수`, days['12-' + d] || 0, n); console.log('모두', Object.values(days).reduce((a, b) => a + b, 0), '·', Object.keys(days).length + '일', '· 파일', js.length + '개');
