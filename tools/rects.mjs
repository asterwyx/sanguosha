import WebSocket from 'ws';
const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl, { perMessageDeflate: false });
await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
let seq = 0; const pending = new Map();
ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const r = await cdp('Runtime.evaluate', {
  expression: `(() => {
    const rect = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return {top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), width: Math.round(r.width)}; };
    const cards = [...document.querySelectorAll('.hand .card')].map(c => Math.round(c.getBoundingClientRect().top));
    const me = document.querySelector('#me');
    const hand = document.querySelector('.hand');
    return {
      innerH: window.innerHeight,
      table: rect('#table'), me: rect('#me'), info: rect('.my-info'), hand: rect('.hand'),
      cardsFirst: cards.slice(0, 3), cardsLast: cards.slice(-3),
      meStyle: { position: getComputedStyle(me).position, bottom: getComputedStyle(me).bottom, height: getComputedStyle(me).height, alignItems: getComputedStyle(me).alignItems },
      handStyle: { height: getComputedStyle(hand).height, overflowY: getComputedStyle(hand).overflowY, alignContent: getComputedStyle(hand).alignContent, minHeight: getComputedStyle(hand).minHeight },
    };
  })()`,
  returnByValue: true,
});
console.log(JSON.stringify(r.result.value, null, 2));
ws.close();
