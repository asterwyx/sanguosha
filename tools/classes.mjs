import WebSocket from 'ws';
const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl, { perMessageDeflate: false });
await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
let seq = 0; const pending = new Map();
ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const r = await cdp('Runtime.evaluate', {
  expression: `(() => ({
    cards: [...document.querySelectorAll('.hand .card')].map(c => c.className),
    actionHidden: document.querySelector('#action').className,
    centerHidden: getComputedStyle(document.querySelector('#center')).visibility,
  }))()`,
  returnByValue: true,
});
console.log(JSON.stringify(r.result.value, null, 2));
ws.close();
