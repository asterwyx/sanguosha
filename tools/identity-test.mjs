// 身份流程验收：登录 -> 首页 -> 设备绑定 -> 建房/邀请 -> 设置改名 -> 退出 -> 重新登录
import fs from 'node:fs';
import WebSocket from 'ws';

const APP = process.env.APP ?? 'http://localhost:3100/';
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
const text = () => run(`document.querySelector('#screen-home')?.innerText.replace(/\\s+/g,' ').slice(0,300)`);

await cdp('Page.enable');
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 880, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: APP });
await sleep(1500);
console.log('01:', await text());
await shot('id-01-login');

console.log(
  await run(`(() => {
    const i = document.querySelector('#login-input');
    if (!i) return 'no login input';
    i.value = '测试玩家';
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '进入');
    b && b.click();
    return 'logged in';
  })()`),
);
await sleep(1600);
console.log('02:', await text());
await shot('id-02-home');

await cdp('Page.reload', { ignoreCache: false });
await sleep(1800);
console.log('03 (reload, should still be home):', await text());
await shot('id-03-bound');

console.log(
  await run(`(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '创建房间');
    b && b.click();
    return b ? 'created' : 'no create button';
  })()`),
);
await sleep(1200);
console.log('invite:', await run(`document.querySelector('.invite-input')?.value ?? ''`));
console.log('04:', await text());
await shot('id-04-lobby');

console.log(
  await run(`(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '离开');
    b && b.click();
    return b ? 'left' : 'no leave';
  })()`),
);
await sleep(900);

console.log(
  await run(`(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '设置');
    b && b.click();
    return b ? 'settings' : 'no settings';
  })()`),
);
await sleep(500);
await shot('id-05-settings');

console.log(
  await run(`(() => {
    const i = document.querySelector('.settings-box input');
    if (!i) return 'no name input';
    i.value = '改名后的测试玩家';
    const b = [...document.querySelectorAll('.settings-box button')].find(x => x.textContent.trim() === '保存');
    b && b.click();
    return 'renamed';
  })()`),
);
await sleep(1000);
await shot('id-06-renamed');
console.log('06:', await text());

console.log(
  await run(`(() => {
    const close = [...document.querySelectorAll('.settings-box button')].find(x => x.textContent.trim() === '关闭');
    if (close) close.click();
    return 'closed';
  })()`),
);
await sleep(300);
console.log(
  await run(`(() => {
    const s = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '设置');
    s && s.click();
    return 'settings again';
  })()`),
);
await sleep(400);
console.log(
  await run(`(() => {
    const b = [...document.querySelectorAll('.settings-box button')].find(x => x.textContent.trim() === '退出登录');
    if (!b) return 'no logout';
    b.click();
    return 'logout clicked';
  })()`),
);
await sleep(1200);
console.log('07:', await text());
await shot('id-07-loggedout');

console.log(
  await run(`(() => {
    const i = document.querySelector('#login-input');
    if (!i) return 'no login input after logout';
    i.value = '测试玩家';
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '进入');
    b && b.click();
    return 'relogin';
  })()`),
);
await sleep(1500);
console.log('08:', await text());
await shot('id-08-relogin');

ws.close();
