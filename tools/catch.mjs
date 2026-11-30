// 捕捉动画中的牌桌（开发验收）
import fs from 'node:fs';
import WebSocket from 'ws';

const OUT = process.env.OUT ?? 'screenshots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl, { perMessageDeflate: false });
await new Promise((res, rej) => {
  ws.on('open', res);
  ws.on('error', rej);
});
let seq = 0;
const pending = new Map();
ws.on('message', (raw) => {
  const m = JSON.parse(String(raw));
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const cdp = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
const run = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result?.value;
};
const shot = async (name) => {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log(`saved ${OUT}/${name}.png`);
};

await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 880, deviceScaleFactor: 1, mobile: false });

let captured = 0;
const seen = new Set();
for (let i = 0; i < 220 && captured < 5; i++) {
  const state = await run(`(() => {
    const st = document.querySelector('#stage');
    const stageText = st && !st.classList.contains('hidden') ? st.innerText.replace(/\\s+/g,' ').trim() : '';
    const btns = [...document.querySelectorAll('#action button')].map(b => b.textContent.trim());
    return {
      stageText,
      feed: document.querySelector('#feed')?.innerText?.replace(/\\s+/g,' ').trim() ?? '',
      hero: !!document.querySelector('.hero-grid'),
      pick: !!document.querySelector('.pick-groups'),
      play: btns.includes('结束出牌'),
      pass: btns.includes('放弃'),
    };
  })()`);

  if (state.hero) {
    await run(`document.querySelector('.hero-card').click()`);
    await sleep(500);
    continue;
  }
  if (state.pick) {
    await run(`(() => { const c = document.querySelector('.pick-cards .card'); if (c) c.click(); return true; })()`);
    await sleep(400);
    continue;
  }
  if (state.stageText && !seen.has(state.stageText)) {
    seen.add(state.stageText);
    captured++;
    await shot(`anim-${String(captured).padStart(2, '0')}`);
  }
  if (state.play) {
    await run(`(() => { const b = [...document.querySelectorAll('#action button')].find(x => x.textContent.trim() === '结束出牌'); b && b.click(); return true; })()`);
    await sleep(500);
  } else if (state.pass) {
    await run(`(() => { const b = [...document.querySelectorAll('#action button')].find(x => x.textContent.trim() === '放弃'); b && b.click(); return true; })()`);
    await sleep(400);
  }
  await sleep(220);
}
console.log(`captured ${captured}`);
ws.close();
