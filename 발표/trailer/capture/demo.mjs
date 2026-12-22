// 미니게임의 '예시' (진짜 게임이 저절로 움직임)를 화면 가득 띄운다
import { open, record } from './core.mjs';
export const full = () => { const add = () => { const s = document.createElement('style'); s.textContent = `
  .mg-demo { position: fixed !important; left: 0 !important; top: 0 !important; width: 1280px !important; height: 720px !important; max-width: none !important; max-height: none !important; margin: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; z-index: 99999 !important; background: #000 !important; }
  .mg-demo-key, .mg-demo-tag { display: none !important; } #topbar, .topbar, header { visibility: hidden !important; }`; document.documentElement.appendChild(s); }; document.documentElement ? add() : addEventListener('DOMContentLoaded', add); };
if (process.argv[1].endsWith('demo.mjs') && process.argv[2] === 'still') {
  for (const g of process.argv.slice(3)) { const o = await open('?mg=' + g, { init: full }); await o.p.locator('.mg-demo-stage canvas').first().waitFor({ timeout: 15000 });
    for (const t of [3, 7, 11]) { await o.p.waitForTimeout(t === 3 ? 3000 : 4000); await o.p.screenshot({ path: `still/${g}_${t}.jpg`, type: 'jpeg', quality: 80 }); } console.log(g, o.errs.length, await o.p.evaluate(() => { const r = document.querySelector('.mg-demo').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); })); await o.b.close(); }
}
