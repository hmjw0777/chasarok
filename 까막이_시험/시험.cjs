// 까막이 '직접 묻기' 시험을 한 번에 돌린다:  node 까막이_시험/시험.cjs     (AI로 가는 질문까지 보려면 -v)
// 자료(chasarok/data/lore.json) · 고르기(chasarok/api/_crow.js) · 답 거르기(chasarok/api/ask.js)를 고친 뒤에 돌린다. AI는 흉내 내므로 키도 인터넷도 필요 없다.
// ① 질문표: 바른 자료를 고르는지. '바로 답함'이 틀리면 안 된다. 첫째가 아니어도 AI에게 보내는 자료 안에 있으면 괜찮다
// ② 정답캐기: 범인 · 결말 · 꽃 차례 · 심문 정답이 새지 않는지  ③ 흐름: 지금 할 일 · 이른 장 · 하루 한도 · AI가 막혔을 때
// ④ 이어묻기: '어디서 얻어?'처럼 이어 묻는 말  ⑤ 안쪽말: AI가 흘린 '[자료]' 같은 말을 거르는지
// 새 자료를 넣었으면 질문표.txt 에 물을 만한 말을 두세 줄 더한다. 엉뚱한 낱말에 걸리는지는 node 까막이_시험/낱말훑기.cjs 1 (뒤의 수는 장) 로 훑어본다.
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const C = require('../chasarok/api/_crow.js');
const verbose = process.argv.includes('-v');

function table() {
  let st = { ch: 0, side: 0, done: false }, n = 0, first = 0, direct = 0, sent = 0, bad = 0;
  for (const line of fs.readFileSync(path.join(__dirname, '질문표.txt'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    if (line[0] === '#') {
      if (/^#\s*ch=/.test(line)) { const g = k => +(new RegExp(k + '=(\\d)').exec(line) || [])[1] || 0; st = { ch: g('ch'), side: g('side'), done: !!g('done') }; }
      continue;
    }
    const [q, ids] = line.split('|'), r = C.find(q, st), got = r.best ? r.best.id : '-';
    if (!ids) { if (r.clear) { bad++; console.log('✗ 바로 답하면 안 됨:', q, '→', got); } continue; }
    const want = ids.split(',');
    for (const id of want) if (!C.byId.has(id)) { bad++; console.log('✗ 없는 자료 id:', id, '|', line); }
    const ok = want.includes(got), inList = r.list.some(i => want.includes(i.id));
    n++; if (ok) first++; if (r.clear) direct++; if (inList) sent++;
    if (r.clear && !ok) { bad++; console.log('✗ 바로 틀리게 답함:', q, '→', got, '| 바람:', ids); }
    else if (!ok || (verbose && !r.clear)) console.log('· AI에게 감:', q, '→', got, '| 바람:', ids, inList ? '(자료 안에 있음)' : '(자료 안에 없음)');
  }
  console.log(`질문표: 질문 ${n} · 첫째로 고른 것이 맞음 ${first} · 바로 답함 ${direct} · AI에게 보내는 자료 안에 있음 ${sent} · 어긋남 ${bad}`);
  return bad;
}
const run = name => new Promise(done => execFile(process.execPath, [path.join(__dirname, name + '.cjs')], { maxBuffer: 1 << 24 }, (err, out) => {
  const lines = out.trim().split('\n'), bad = lines.filter(l => l[0] === '✗'), last = lines.at(-1) || '';
  bad.forEach(l => console.log(l)); console.log(name + ':', err ? '✗ 멈춤 ' + err.message.split('\n')[1] : last);
  done(bad.length + (err || !/어긋남 0(?!\d)/.test(last) ? 1 : 0));
}));
(async () => {
  const bad = [table(), ...await Promise.all(['정답캐기', '흐름', '이어묻기', '안쪽말'].map(run))].reduce((a, b) => a + b, 0);
  console.log(bad ? '\nFAIL · 위의 ✗ 를 본다' : '\nPASS · 어긋난 것 없음'); process.exitCode = bad ? 1 : 0;
})();
