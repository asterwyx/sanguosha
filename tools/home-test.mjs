import fs from 'node:fs';
import WebSocket from 'ws';
const APP = process.env.APP ?? 'http://localhost:3100/';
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
const shot = async (name) => {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`screenshots/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log(`saved screenshots/${name}.png`);
};

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 880, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: APP });
await sleep(1200);
await run(`localStorage.removeItem('sgs.room')`);
await cdp('Page.reload', { ignoreCache: true });
await sleep(1600);
console.log('title:', await run('document.title'));
console.log('home:', await run(`document.querySelector('#screen-home')?.innerText.replace(/\\s+/g,' ').slice(0,260)`));
await shot('home-new');

console.log(await run(`(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '6 人房');
  if (!b) return 'no 6p button';
  b.click();
  return 'clicked 6p';
})()`));
await sleep(900);
console.log('lobby:', await run(`document.querySelector('#screen-home')?.innerText.replace(/\\s+/g,' ').slice(0,160)`));
await shot('home-6p-lobby');

console.log(await run(`(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '离开');
  if (!b) return 'no leave';
  b.click();
  return 'left';
})()`));
await sleep(800);
console.log(await run(`(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('人机 5 人局'));
  if (!b) return 'no ai button';
  b.click();
  return 'clicked ai';
})()`));
await sleep(1600);
console.log('after ai:', await run(`document.body.innerText.replace(/\\s+/g,' ').slice(0,180)`));
await shot('home-ai');
ws.close();
