import fs from 'node:fs';
import WebSocket from 'ws';

const URL = process.env.URL ?? 'http://localhost:3100/?ai=5';
const NAME = process.env.NAME ?? '反馈测试';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl, { perMessageDeflate: false });
await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
let seq = 0;
const pending = new Map();
ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result?.value;
};
const shot = async (name) => {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`screenshots/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log(`saved screenshots/${name}.png`);
};

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 880, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: URL });
await sleep(1400);

if (await run(`!!document.querySelector('#login-input')`)) {
  await run(`(() => {
    const i = document.querySelector('#login-input');
    i.value = ${JSON.stringify(NAME)};
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '进入');
    b.click();
    return b.textContent;
  })()`);
  console.log('login button immediately after click:', await run(`[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).find(t=>t.includes('进入中')) || 'not visible'`));
}

for (let i = 0; i < 20; i++) {
  if (await run(`!!document.querySelector('.hero-grid')`)) break;
  await sleep(250);
}
console.log('hero grid:', await run(`!!document.querySelector('.hero-grid')`));
await shot('feedback-1-draft');

console.log('click hero:', await run(`(() => {
  const c = document.querySelector('.hero-card');
  if (!c) return 'no hero';
  c.click();
  return c.textContent.replace(/\\s+/g,' ').slice(0,30);
})()`));
await sleep(120);
console.log('overlay hidden 120ms after click:', await run(`document.querySelector('#overlay').classList.contains('hidden')`));
console.log('toast:', await run(`document.querySelector('#toast')?.textContent`));
await shot('feedback-2-after-click');
await sleep(1600);
await shot('feedback-3-table');
console.log('table visible:', await run(`!document.querySelector('#screen-game').classList.contains('hidden')`));
ws.close();
