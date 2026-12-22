import { open, record } from './core.mjs';
const hide = () => { const f = () => { const s = document.createElement('style'); s.textContent = '#dialog,#topbar,.topbar,#choices,#hub,#toasts,.titlecard,#titlecard,.title-card{opacity:0!important;visibility:hidden!important}'; document.documentElement.appendChild(s); }; document.documentElement ? f() : addEventListener('DOMContentLoaded', f); };
for (const a of process.argv.slice(2)) { const [n, id, wait] = a.split('@'); const o = await open('?mg=' + id, { init: hide }); await o.p.waitForTimeout(+wait);
  console.log(await o.p.evaluate(() => [...document.querySelector('#stage').children].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 50 && s.visibility !== 'hidden' && s.opacity > 0 && s.display !== 'none'; }).map(e => e.id || e.className).join(' ')));
  await record(o, n, 3.4, 6); await o.b.close(); }
