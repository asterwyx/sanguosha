// 切换视口截图（开发验收）
import fs from 'node:fs';
import WebSocket from 'ws';

const OUT = process.env.OUT ?? 'screenshots';
const NAME = process.env.NAME ?? 'mobile';
const W = Number(process.env.W ?? 390);
const H = Number(process.env.H ?? 844);
const MOBILE = process.env.MOBILE !== '0';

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

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', {
  width: W,
  height: H,
  deviceScaleFactor: MOBILE ? 2 : 1,
  mobile: MOBILE,
});
if (process.env.RELOAD === '1') {
  await cdp('Page.reload', { ignoreCache: true });
  await sleep(1800);
}
await sleep(600);
const r = await cdp('Page.captureScreenshot', { format: 'png' });
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(`${OUT}/${NAME}.png`, Buffer.from(r.data, 'base64'));
console.log(`saved ${OUT}/${NAME}.png`);
ws.close();
