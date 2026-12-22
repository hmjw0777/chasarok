import { open, record } from './core.mjs'; import { full } from './demo.mjs';
// 이름: [장면, 몇 초 뒤부터, 몇 초 동안]
const LIST = { bell: ['mg_bell', 8.1, 1.7], maid: ['mg_maid', 1.6, 1.6], flower: ['mg_flower_learn', 5.2, 1.7], ambush: ['mg_ambush', 9.4, 1.9], roof: ['mg_chase', 2.9, 1.9], tug: ['mg_tug', 5, 2] };
for (const n of process.argv.slice(2)) { const [g, from, secs] = LIST[n], o = await open('?mg=' + g, { init: full });
  await o.p.locator('.mg-demo-stage canvas').first().waitFor({ timeout: 15000 });
  await o.p.evaluate(() => { document.querySelector('#stage').appendChild(document.querySelector('.mg-demo')); });
  await o.p.waitForTimeout(from * 1000); await record(o, 'mini_' + n, secs, +process.env.K || 12); await o.b.close(); }
