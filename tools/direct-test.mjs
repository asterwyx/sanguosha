import fs from 'node:fs';
import WebSocket from 'ws';

const URL = process.env.URL ?? 'http://localhost:3100/?room=2UDS';
const NAME = process.env.NAME ?? '直链测试';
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
await sleep(1500);
console.log('url:', await run('location.href'));
console.log('before:', await run(`document.querySelector('#screen-home')?.innerText.replace(/\\s+/g,' ').slice(0,160)`));

console.log(await run(`(() => {
  const i = document.querySelector('#login-input');
  if (!i) return 'no login input';
  i.value = ${JSON.stringify(NAME)};
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '进入');
  b && b.click();
  return 'login sent';
})()`));
await sleep(2000);
console.log('url after login:', await run('location.href'));
console.log('page:', await run(`document.body.innerText.replace(/\\s+/g,' ').slice(0,200)`));
await shot('direct-01');

// 选将
console.log(await run(`(() => {
  const c = document.querySelector('.hero-card');
  if (!c) return 'no hero grid (maybe waiting)';
  c.click();
  return 'hero picked';
})()`));
await sleep(2500);
await shot('direct-02');
console.log('url after draft:', await run('location.href'));
console.log('game:', await run(`document.body.innerText.replace(/\\s+/g,' ').slice(0,200)`));
ws.close();
