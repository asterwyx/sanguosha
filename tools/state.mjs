import WebSocket from 'ws';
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
const r = await cdp('Runtime.evaluate', {
  expression: `(() => ({
    center: document.querySelector('#center')?.innerText,
    action: document.querySelector('#action')?.innerText,
    stage: document.querySelector('#stage')?.classList.contains('hidden') ? '' : document.querySelector('#stage')?.innerText,
    log: [...document.querySelectorAll('#log .line')].slice(-6).map(x => x.textContent),
    hand: [...document.querySelectorAll('.hand .card')].map(x => x.textContent),
    feed: document.querySelector('#feed')?.innerText,
    top: document.querySelector('#topbar')?.innerText,
  }))()`,
  returnByValue: true,
});
console.log(JSON.stringify(r.result.value, null, 2));
ws.close();
