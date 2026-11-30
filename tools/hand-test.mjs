import fs from 'node:fs';
import WebSocket from 'ws';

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

console.log('cards:', await run(`document.querySelectorAll('.hand .card').length`));
if ((await run(`document.querySelectorAll('.hand .card').length`)) === 0) {
  await sleep(3000);
}
console.log('cards after wait:', await run(`document.querySelectorAll('.hand .card').length`));
console.log(await run(`(() => {
  const hand = document.querySelector('.hand');
  const base = hand.querySelector('.card');
  if (!base) return 'no base card';
  for (let i = 0; i < 9; i++) hand.append(base.cloneNode(true));
  const cards = [...hand.querySelectorAll('.card')];
  return { count: cards.length, cardW: cards[0].getBoundingClientRect().width, cardH: cards[0].getBoundingClientRect().height,
           handW: hand.getBoundingClientRect().width, handH: hand.getBoundingClientRect().height,
           rows: new Set(cards.map(c => Math.round(c.getBoundingClientRect().top))).size };
})()`));
await sleep(300);
await shot('hand-wrap');
ws.close();
