// 用 Chrome DevTools Protocol 给界面截图（开发验收用）
import fs from 'node:fs';
import WebSocket from 'ws';

const CDP = process.env.CDP ?? 'http://127.0.0.1:9222';
const APP = process.env.APP ?? 'http://localhost:3111/';
const CODE = process.env.CODE ?? '';
const OUT = process.env.OUT ?? 'screenshots';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pageTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`${CDP}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error('找不到 Chrome 页面');
}

const target = await pageTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl, { perMessageDeflate: false });
await new Promise((res, rej) => {
  ws.on('open', res);
  ws.on('error', rej);
});

let seq = 0;
const pending = new Map();
ws.on('message', (raw) => {
  const msg = JSON.parse(String(raw));
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});

function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalIn(expression) {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description ?? ''));
  return r.result?.value;
}

async function shot(name) {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
  console.log(`saved ${OUT}/${name}.png`);
}

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 880, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: APP });
await sleep(1200);
await shot('01-home');

await evalIn(`(() => {
  const n = document.querySelector('#name-input'); if (n) n.value = '测试玩家';
  const c = document.querySelector('#code-input'); if (c) c.value = '${CODE}';
  const btn = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '加入');
  if (btn) btn.click();
  return !!btn;
})()`);
await sleep(600);
await shot('02-lobby-or-draft');

// 等选将浮层
for (let i = 0; i < 30; i++) {
  const has = await evalIn(`!!document.querySelector('.hero-grid')`);
  if (has) break;
  await sleep(300);
}
await sleep(300);
await shot('03-draft');

await evalIn(`(() => { const c = document.querySelector('.hero-card'); if (c) c.click(); return !!c; })()`);
await sleep(1500);
await shot('04-table');

// 如果能出牌，点一张手牌看看目标选择样式
const clicked = await evalIn(`(() => {
  const cards = [...document.querySelectorAll('.hand .card.selectable')];
  if (!cards.length) return false;
  cards[0].click();
  return true;
})()`);
await sleep(400);
if (clicked) await shot('05-play');

console.log('done');
ws.close();
