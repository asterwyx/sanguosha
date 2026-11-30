// 在已打开的页面上执行操作并截图（开发验收）
import fs from 'node:fs';
import WebSocket from 'ws';

const OUT = process.env.OUT ?? 'screenshots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((t) => t.type === 'page');
if (!page) throw new Error('no page');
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

const steps = [
  {
    name: '06-card-selected',
    run: `(() => {
      const c = [...document.querySelectorAll('.hand .card')].find(x => x.textContent.includes('顺手牵羊'));
      if (!c) return 'no card';
      c.click();
      return 'clicked card';
    })()`,
    wait: 250,
  },
  {
    name: '07-targets',
    run: `(() => {
      const s = document.querySelector('.seat.targetable');
      if (!s) return 'no target';
      s.click();
      return 'clicked seat';
    })()`,
    wait: 250,
  },
  {
    name: '08-ready',
    run: `(() => {
      const b = [...document.querySelectorAll('#action button')].find(x => x.textContent.trim() === '确定');
      if (!b) return 'no confirm';
      b.click();
      return 'confirmed';
    })()`,
    wait: 700,
  },
  {
    name: '09-pick-overlay',
    run: `(() => document.querySelector('.pick-groups') ? 'overlay' : 'no overlay')()`,
    wait: 300,
  },
  {
    name: '10-after-pick',
    run: `(() => {
      const b = document.querySelector('.pick-hand');
      if (!b) return 'no hand button';
      b.click();
      return 'picked hand';
    })()`,
    wait: 900,
  },
  {
    name: '11-end-play',
    run: `(() => {
      const b = [...document.querySelectorAll('#action button')].find(x => x.textContent.trim() === '结束出牌');
      if (!b) return 'not my play phase';
      b.click();
      return 'ended play';
    })()`,
    wait: 900,
  },
  {
    name: '12-discard',
    run: `(() => [...document.querySelectorAll('#action .card')].length ? 'discard prompt' : 'no prompt')()`,
    wait: 200,
  },
];

for (const s of steps) {
  const res = await run(s.run);
  console.log(`${s.name}: ${res}`);
  await sleep(s.wait);
  await shot(s.name);
}
ws.close();
