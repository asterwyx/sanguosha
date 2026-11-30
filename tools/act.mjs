import fs from 'node:fs';
import WebSocket from 'ws';
const OUT = 'screenshots';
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
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log(`saved ${OUT}/${name}.png`);
};

console.log(await run(`(() => {
  const cards = [...document.querySelectorAll('.hand .card.selectable')];
  const card = cards.find(c => c.textContent.includes('杀')) || cards[0];
  if (!card) return 'no selectable card';
  card.click();
  return 'clicked ' + card.textContent.replace(/\\s+/g,' ');
})()`));
await sleep(500);
await shot('turn-select');
console.log(await run(`(() => {
  const s = document.querySelector('.seat.targetable');
  if (!s) return 'no target';
  s.click();
  return 'target ' + s.innerText.replace(/\\s+/g,' ');
})()`));
await sleep(300);
console.log(await run(`(() => {
  const b = [...document.querySelectorAll('#action button')].find(x => x.textContent.trim() === '确定');
  if (!b) return 'no confirm';
  b.click();
  return 'confirmed';
})()`));
await sleep(700);
await shot('turn-play');
await sleep(2600);
await shot('turn-after');
await sleep(3500);
await shot('turn-after2');
ws.close();
