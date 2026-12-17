// 차사록 엔딩 분포 시뮬레이터: 실제 state.js 의 test/apply 를 쓰고, 고르는 방식만 정책으로 바꾼다
// 실행 (chasarok 폴더에서): node tools/ending-sim.mjs
// 단순화: 전투·심문은 늘 이김, 결말 꽃 놓기는 한 판마다 flowerWrong 확률로 틀림, 미니게임 등급은 무작위(대성공 25% · 성공 50%), 수련으로 능력치를 올리는 것은 빼고 잰다.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: k => delete store[k] };
const st = await import('file://' + ROOT + '/js/state.js');
const read = f => JSON.parse(fs.readFileSync(ROOT + '/' + f, 'utf8'));
const cfg = read('data/config.json');
const SC = read('data/scenes.json'); const D = st.data; Object.assign(D, { config: cfg, start: SC.start, scenes: SC.scenes, clues: read('data/clues.json'), endings: read('data/endings.json'), enemies: read('data/enemies.json') });
const OPT = ['C03','C04','C05','C06','C07','C08','C12','C13','C14','C15'];
const pick = a => a[Math.floor(Math.random() * a.length)];
function dcOf(ch) { const on = [].concat(ch.ease || []).filter(e => st.test(e.if || { flag: e.flag })); const kt = st.karmaTier(); if (kt.checkEase && (kt.checkStats || []).includes(ch.stat)) on.push({ by: kt.checkEase }); return ch.dc - on.reduce((a, e) => a + (e.by ?? 2), 0); } // story.js checkDc 와 같게 (인덕 보정 포함)
function run(policy) {
  st.newGame(); const S = st.state; let id = S.scene, guard = 0; const path = [];
  while (guard++ < 2000) {
    const sc = D.scenes[id]; path.push(id); S.scene = id; st.apply(sc.onEnter);
    const t = sc.type || 'story';
    if (t === 'ending') return { end: sc.endingId, S, path };
    if (t === 'router') { id = sc.routes.find(r => st.test(r.if)).next; continue; }
    if (t === 'battle' || t === 'trial') { if (t === 'trial' && sc.sharp && Math.random() < policy.sharp) st.apply(sc.sharp.effects); id = sc.win; continue; }
    if (t === 'prep') { id = sc.next; continue; }
    if (t === 'minigame') { if (id === 'mg_house') st.apply({ clue: 'C04' }); // 은그릇은 찾거나 건너뛰면 얻는다
      const r = Math.random(); let g = r < policy.mg[0] ? 'great' : r < policy.mg[0] + policy.mg[1] ? 'good' : 'fail';
      if (sc.params?.maxMistakes) { // 결말 꽃 놓기: 한 판마다 차례를 틀릴 확률, 기회는 한 번(수사가 넉넉하면 두 번)
        const prep = sc.params.moreIf && st.test(sc.params.moreIf), know = S.flags.includes('know_flowers');
        const decoy = sc.params.decoys && !prep; // 섞인 꽃: 꽃밭에서 못 배웠으면 이름도 모른 채 골라야 한다
        const p = know ? policy.flowerWrong[0] : decoy ? policy.flowerWrong[2] : policy.flowerWrong[1];
        const tries = sc.params.maxMistakes + (prep ? (sc.params.more || 1) : 0);
        let miss = 0; while (miss < tries && Math.random() < p) miss++;
        g = miss >= tries ? 'fail' : miss ? 'good' : 'great'; S.flowerTries = tries; }
      const res = sc.results[g] || sc.results.good; st.apply(res.effects); id = res.next || sc.next; continue; }
    if (t === 'hub') {
      const h = (S.hubs[id] ||= { ap: sc.ap, visited: [] });
      const locs = sc.locations.filter(l => st.test(l.if) && !l.free && !h.visited.includes(l.id));
      if (h.ap > 0 && locs.length) { const l = policy.hub(locs, id); h.ap--; h.visited.push(l.id); id = l.next; } else id = sc.exit;
      continue;
    }
    const cs = (sc.choices || []).filter(c => st.test(c.if));
    if (!cs.length) { st.apply(sc.effects); id = sc.next; continue; }
    const c = policy.choose(cs, id);
    let b = c;
    if (c.check) { const ok = st.rollDie(cfg.check.die) + S.stats[c.check.stat] >= dcOf(c.check); b = ok ? c.success : (c.fail || c.success); }
    st.apply(b.effects); id = b.next;
    if (!id) throw new Error('no next at ' + path.at(-1));
  }
  throw new Error('loop ' + path.slice(-10));
}
const karmaOf = c => { const b = c.success || c; return (b.effects?.karma || 0); };
const policies = {
  '무작위(처음 하는 사람)': { mg: [0.25, 0.5], sharp: 0.2, flowerWrong: [0.1, 0.3, 0.8], hub: pick, choose: pick },
  '착하게 고르기(인덕 + 쪽)': { mg: [0.25, 0.5], sharp: 0.2, flowerWrong: [0.1, 0.3, 0.8], hub: pick, choose: cs => { const m = Math.max(...cs.map(karmaOf)); return pick(cs.filter(c => karmaOf(c) === m)); } },
  '착하게 + 서천꽃 우선': { mg: [0.25, 0.5], sharp: 0.2, flowerWrong: [0.1, 0.3, 0.8], hub: (ls, id) => id === 'ch2_under_hub' && ls.find(l => l.id === 'flower') || pick(ls), choose: cs => { const m = Math.max(...cs.map(karmaOf)); return pick(cs.filter(c => karmaOf(c) === m)); } },
};
const N = 20000;
for (const [name, pol] of Object.entries(policies)) {
  const hist = {}; const ends = {}, two = { n: 0, scatter: 0 }; let ks = 0, cs = 0;
  for (let i = 0; i < N; i++) {
    const { end, S } = run(pol); ends[end] = (ends[end] || 0) + 1;
    const nOpt = OPT.filter(c => S.clues.includes(c)).length; ks += S.karma; cs += nOpt; hist[nOpt] = (hist[nOpt] || 0) + 1;
    if (S.flowerTries === 2) { two.n++; if (end === 'scatter') two.scatter++; }
  }
  console.log(`\n[${name}] ${N}회`);
  for (const [e, n] of Object.entries(ends)) console.log(`  ${e}: ${(n / N * 100).toFixed(1)}%`);
  console.log(`  평균 인덕 ${(ks / N).toFixed(2)} · 평균 선택 단서 ${(cs / N).toFixed(2)}개`);
  console.log('  선택 단서 개수 분포: ' + Object.entries(hist).map(([k, v]) => `${k}개 ${(v / N * 100).toFixed(0)}%`).join(' · '));
  console.log(`  꽃 놓기 기회 두 번(수사가 넉넉함): ${(two.n / N * 100).toFixed(0)}% · 꽃 놓기 틀릴 확률(꽃밭에서 배움 · 못 배움 · 못 배우고 꽃이 섞임) ${pol.flowerWrong.join(' · ')}`);
}
{ const pol = policies['착하게 + 서천꽃 우선']; let seed = 0, n = 5000, visitFlower = 0; const tally = {};
  for (let i = 0; i < n; i++) { const { S, path } = run(pol); if (S.flags.includes('flower_seed')) seed++; if (path.includes('ch2_flower')) visitFlower++;
    for (const c of OPT) if (S.clues.includes(c)) tally[c] = (tally[c] || 0) + 1; }
  console.log(`\n서천꽃 방문 ${(visitFlower / n * 100).toFixed(0)}% · 씨앗 얻음 ${(seed / n * 100).toFixed(0)}%`);
  console.log('단서별 획득률: ' + OPT.map(c => `${c} ${((tally[c] || 0) / n * 100).toFixed(0)}%`).join(' · ')); }
