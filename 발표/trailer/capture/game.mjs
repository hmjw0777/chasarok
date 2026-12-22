import { open, record, BASE } from './core.mjs';
const N = process.argv.slice(2), K = +process.env.K || 9;
// 촬영용으로 자료만 살짝 바꾼다 (게임 파일은 그대로): 심문은 둘째 물음부터, '남편'이 나오는 줄은 빼고(누구인지 짐작된다), 각성 장면을 이야기 장면으로, 기력은 가득
const patch = async (route) => { const r = await route.fetch(), u = route.request().url(), j = await r.json();
  if (u.includes('scenes.json')) { const S = j.scenes; S.trial_main.rounds.splice(0, 1); const st = S.trial_main.rounds[0].steps[0]; st.lines = st.lines.filter(l => !/남편/.test(l.text)); S.tr_awake = { chapter: '3장 · 염라대왕', bg: 'bg_procession', bgm: 'boss', lines: S.battle_04.phase2.lines.slice(0, 3), choices: [{ text: '…', next: 'tr_awake' }] }; delete S.battle_04.phase2; }
  if (u.includes('config.json')) { j.player.kiStart = 5; }
  if (u.includes('enemies.json')) { j.yeomra.image = ['enemy_yeomra_awake']; if (process.env.TOUGH) for (const k of ['wraith_a', 'wraith_b', 'wraith_c']) j[k].hp = 90; }
  await route.fulfill({ response: r, json: j }); };
const boot = async url => { const o = await open('about:blank'); await o.b.close(); return null; };
async function start(url) { const { chromium, clock } = await import('./core.mjs'); const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  await ctx.addInitScript(clock); await ctx.route(/data\/(scenes|config|enemies)\.json/, patch); const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(BASE + '/' + url);
  const c = await ctx.newCDPSession(p); await c.send('Animation.enable'); const rate = async k => { await p.evaluate(k => window.__rate(k), k); await c.send('Animation.setPlaybackRate', { playbackRate: k }); }; return { b, ctx, p, c, errs, rate }; }
const skills = '&skills=rope:2,shout:2,redseal:3,fire:3';
const T = {
  async dice() { const o = await start('?mg=ch1_pond'); await o.p.waitForTimeout(3500); await o.p.evaluate(() => { const r = Math.random; Math.random = () => (new Error().stack.includes('rollDie') ? 0.75 : r()); });
    for (let i = 0; i < 8 && !(await o.p.locator('#choices button').filter({ visible: true }).count()); i++) { await o.p.keyboard.press('Space'); await o.p.waitForTimeout(500); }
    await o.p.waitForTimeout(900); await record(o, 'dice', 5.5, K, async ({ p, at }) => { await at(0.5); await p.locator('#choices button').first().hover(); await at(0.9); await p.locator('#choices button').first().click(); await at(1.6); await p.keyboard.press('Space'); await at(1.9); if (!(await p.locator('#dice').filter({ visible: true }).count())) await p.keyboard.press('Space'); }); await o.b.close(); },
  async trial() { const o = await start('?mg=trial_main'); await o.p.waitForTimeout(5200);
    await o.p.evaluate(() => { const s = document.createElement('style'); s.textContent = '.ks-fig.left .img { filter: brightness(0) drop-shadow(0 0 12px rgba(190,60,44,.6)) !important; }'; document.head.appendChild(s);
      const hide = () => { const w = document.createTreeWalker(document.querySelector('#trial') || document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (/과양생이/.test(w.currentNode.data)) w.currentNode.data = w.currentNode.data.replace(/과양생이( 처)?/g, '？？？'); }; hide(); new MutationObserver(hide).observe(document.body, { childList: true, subtree: true, characterData: true }); });
    const card = o.p.locator('.ev[data-c="C07"]').first(), tgt = o.p.locator('.ks-target').first(); await card.waitFor({ timeout: 8000 }); const a = await card.boundingBox(), t = await tgt.boundingBox();
    await record(o, 'trial', 5, K, async ({ p, at, T }) => { const x0 = a.x + a.width / 2, y0 = a.y + a.height / 2, x1 = t.x + t.width * 0.62, y1 = t.y + t.height * 0.55; await at(0.4); await p.mouse.move(x0, y0); await at(0.6); await p.mouse.down();
      for (;;) { const k = Math.min(1, (T() - 0.65) / 0.75), e = k < 0 ? 0 : k * k * (3 - 2 * k); await p.mouse.move(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(e * Math.PI) * 60); if (k >= 1) break; } await at(1.55); await p.mouse.up(); await at(3.4); await p.keyboard.press('Space'); }); await o.b.close(); },
  async fight() { const o = await start('?mg=battle_02b' + skills); const b = o.p.locator('#battle .b-cmds:not(.sub) button', { hasText: '공격' }).first(); await b.waitFor({ timeout: 25000 }); await o.p.waitForTimeout(700);
    await record(o, 'fight', 6.5, K, async ({ at }) => { await at(0.3); await b.click(); }); await o.b.close(); },
  async yeomra() { const o = await start('?mg=battle_04' + skills); const b = o.p.locator('#battle .b-cmds:not(.sub) button', { hasText: '공격' }).first(); await b.waitFor({ timeout: 25000 }); await o.p.waitForTimeout(700);
    await record(o, 'yeomra', 5, K, async ({ at }) => { await at(0.2); await b.click(); }); await o.b.close(); },
  async awake() { const o = await start('?mg=tr_awake'); await o.p.waitForTimeout(1200); await record(o, 'awake', 6.5, K, async ({ p, at }) => { await at(1.9); await p.keyboard.press('Space'); await at(2.1); await p.keyboard.press('Space'); await at(4.3); await p.keyboard.press('Space'); await at(4.5); await p.keyboard.press('Space'); }); await o.b.close(); },
};
for (const sid of ['rope', 'shout', 'fire', 'redseal']) T[sid] = async () => { const o = await start('?mg=battle_02b' + skills); const b = o.p.locator('#battle .b-cmds:not(.sub) button', { hasText: '기술' }).first(); await b.waitFor({ timeout: 25000 }); await o.p.waitForTimeout(500); await b.click(); await o.p.waitForTimeout(400);
  await record(o, 'sk_' + sid, 5.2, K, async ({ p, at }) => { await at(0.15); await p.locator(`[data-sid="${sid}"]`).click(); }); await o.b.close(); };
for (const n of N) await T[n]();
