// 게임 시간을 늦춰 1080p로 찍고 60fps 영상으로 묶는 도구 (트레일러 · 발표자료용)
import { createRequire } from 'module'; import fs from 'fs'; import { execFileSync } from 'child_process';
export const { chromium } = createRequire(import.meta.url)('playwright');
export const BASE = process.env.BASE || 'http://localhost:5173';
// 게임의 시계(performance.now · Date.now · setTimeout · setInterval · rAF)를 한 배속 값으로 움직인다
export const clock = () => {
  const now = performance.now.bind(performance), st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window), raf = window.requestAnimationFrame.bind(window), D = Date.now;
  let r = 1, last = now(), v = last; const d0 = D() - last, iv = new Map(); let id = 1e6;
  const t = () => { const n = now(); v += (n - last) * r; last = n; return v; };
  performance.now = t; Date.now = () => Math.round(d0 + t());
  window.setTimeout = (f, ms = 0, ...a) => st(f, ms / r, ...a);
  window.setInterval = (f, ms = 0, ...a) => { const k = ++id; const go = () => { iv.set(k, st(() => { if (!iv.has(k)) return; go(); f(...a); }, Math.max(1, ms / r))); }; go(); return k; };
  const ci = window.clearInterval.bind(window); window.clearInterval = k => { if (iv.has(k)) { ct(iv.get(k)); iv.delete(k); } else ci(k); };
  window.requestAnimationFrame = f => raf(() => f(t())); window.__rate = x => { t(); r = x; };
  localStorage.setItem('chasarok_meta_v1', JSON.stringify({ plays: 1, endings: [], seen: [], shown: [], introSeen: true, mg: {} }));
};
export async function open(url, { w = 1920, h = 1080, init } = {}) {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.addInitScript(clock); if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(BASE + '/' + url);
  const c = await ctx.newCDPSession(p); await c.send('Animation.enable');
  const rate = async k => { await p.evaluate(k => window.__rate(k), k); await c.send('Animation.setPlaybackRate', { playbackRate: k }); };
  return { b, ctx, p, c, errs, rate };
}
export async function record(o, name, secs, K, during = async () => {}, { fps = 60, w = 1920, h = 1080, crf = 14 } = {}) {
  const { p, c, rate, errs } = o, dir = `/tmp/claude-0/s/300147864268/scratchpad/tr/f_${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await rate(1 / K); const fr = []; let n = 0;
  const on = e => { const f = `${dir}/${String(n++).padStart(5, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(e.data, 'base64')); fr.push([f, e.metadata.timestamp]); c.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); };
  c.on('Page.screencastFrame', on); await c.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: w, maxHeight: h });
  const t0 = Date.now(), at = async s => { const d = s * K * 1000 - (Date.now() - t0); if (d > 0) await new Promise(r => setTimeout(r, d)); };
  let stop = false; const T = () => (Date.now() - t0) / 1000 / K; const run = during({ p, at, T, stopped: () => stop }).catch(e => console.log(name, '조작 오류', e.message.split('\n')[0]));
  await at(secs); stop = true; await c.send('Page.stopScreencast'); c.off('Page.screencastFrame', on); await rate(1); await Promise.race([run, new Promise(r => setTimeout(r, 1500))]);
  let txt = 'ffconcat version 1.0\n'; fr.forEach(([f, t], i) => { const d = ((fr[i + 1]?.[1] ?? t + .02 * K) - t) / K; txt += `file ${f}\nduration ${d.toFixed(6)}\n`; }); fs.writeFileSync(`${dir}.txt`, txt);
  const out = `/tmp/claude-0/s/300147864268/scratchpad/tr/clip/${name}.mp4`; fs.mkdirSync('/tmp/claude-0/s/300147864268/scratchpad/tr/clip', { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${dir}.txt`, '-vf', `fps=${fps},format=yuv420p`, '-c:v', 'libx264', '-crf', String(crf), '-preset', 'veryfast', '-g', '15', '-movflags', '+faststart', out]);
  const g = fr.slice(1).map(([, t], i) => (t - fr[i][1]) / K * 1000).sort((a, z) => a - z);
  console.log(`[${name}] ${secs}초 · 그림 ${fr.length}장(초당 ${(fr.length / secs).toFixed(0)}) · 그림 사이 95% ${g[Math.floor(g.length * .95)]?.toFixed(0)}ms · ${(fs.statSync(out).size / 1e6).toFixed(1)}MB · 오류 ${errs.length}`);
  fs.rmSync(dir, { recursive: true, force: true }); return out;
}
