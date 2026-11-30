import fs from 'node:fs';
import WebSocket from 'ws';

const APP = process.env.APP ?? 'http://localhost:3100/?ai=5';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl, { perMessageDeflate: false });
await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
let seq = 0; const pending = new Map();
ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result?.value;
};
const setViewport = (w, h, mobile = false) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
const shot = async (name) => {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`screenshots/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log(`saved screenshots/${name}.png`);
};

await cdp('Page.enable');
await cdp('Runtime.enable');
await setViewport(768, 1024, true);
await cdp('Page.navigate', { url: APP });
await sleep(2000);
if (await run(`!!document.querySelector('#login-input')`)) {
  console.log('login screen: device not bound');
}
for (let i = 0; i < 20; i++) {
  if (await run(`!!document.querySelector('.hero-card')`)) break;
  await sleep(300);
}
await run(`(() => { const c = document.querySelector('.hero-card'); if (c) c.click(); return true; })()`);
await sleep(3000);
console.log('portrait layout:', await run(`(() => ({ tableW: document.querySelector('#table').clientWidth, tableH: document.querySelector('#table').clientHeight, seatsDisplay: getComputedStyle(document.querySelector('#seats')).display, handH: document.querySelector('.hand').clientHeight }))()`));
await shot('tablet-portrait');

await setViewport(1024, 768, false);
await sleep(1000);
console.log('landscape seats:', await run(`getComputedStyle(document.querySelector('#seats')).gridTemplateColumns`));
await shot('tablet-landscape');

await setViewport(1366, 768, false);
await sleep(1000);
console.log('desktop ring:', await run(`(() => { const s = document.querySelector('.seat'); if (!s) return null; const r = s.getBoundingClientRect(); return {left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width)}; })()`));
await shot('desktop-short');

await setViewport(1400, 880, false);
await sleep(800);
await shot('desktop-tall');

await setViewport(390, 844, true);
await sleep(1000);
await shot('phone-ring');
ws.close();
