// 起一个 5 人房间：4 个机器人 + 1 个真人（浏览器），用于手动验收界面
import { WebSocket } from 'ws';
import type { ServerMessage } from '../src/shared/protocol.js';
import { autoAnswer } from './auto.js';

const URL = process.env.URL ?? 'ws://localhost:3111/ws';
const APP = process.env.APP ?? URL.replace(/^ws/, 'http').replace(/\/ws$/, '/');
const BOTS = Number(process.env.BOTS ?? 4);
const TOTAL = BOTS + 1;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let code = '';
let started = false;

/** 机器人不播动画，收到视图就回执；节奏由真人客户端的动画完成回执决定 */
function makeBot(name: string, deviceId: string, isHost: boolean, join: boolean): void {
  const ws = new WebSocket(URL);
  const seen = new Set<number>();
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', deviceId })));
  ws.on('message', (raw) => {
    const msg = JSON.parse(String(raw)) as ServerMessage;
    if (msg.t === 'loginRequired') {
      ws.send(JSON.stringify({ t: 'login', username: name }));
      return;
    }
    if (msg.t === 'welcome') {
      if (isHost) ws.send(JSON.stringify({ t: 'createRoom', maxPlayers: TOTAL }));
      else if (join) ws.send(JSON.stringify({ t: 'joinRoom', code }));
    }
    if (msg.t === 'room') {
      if (!code) {
        code = msg.room.code;
        console.log(`\n房间号: ${code}`);
        console.log(`浏览器打开 ${APP} ，输入用户名登录，再输入房间号加入。人满后自动开始。\n`);
      }
      if (isHost && msg.room.state === 'lobby' && msg.room.players.length === TOTAL && !started) {
        started = true;
        console.log(`人齐（${TOTAL} 人），开始游戏`);
        ws.send(JSON.stringify({ t: 'start' }));
      }
    }
    if (msg.t === 'game') {
      ws.send(JSON.stringify({ t: 'animDone', id: msg.view.eventCursor }));
      const env = msg.view.request;
      if (!env) return;
      if (seen.has(env.id)) return;
      seen.add(env.id);
      void autoAnswer(env.request).then((response) => {
        ws.send(JSON.stringify({ t: 'action', id: env.id, response }));
      });
    }
    if (msg.t === 'error') console.log(`[${name}] ${msg.message}`);
  });
  ws.on('error', (e) => console.log(`[${name}] ws error`, e.message));
}

makeBot('房主', 'testbot-host', true, false);

const timer = setInterval(() => {
  if (!code) return;
  clearInterval(timer);
  for (let i = 1; i < BOTS; i++) makeBot(`电脑${i}`, `testbot-${i}`, false, true);
}, 250);
