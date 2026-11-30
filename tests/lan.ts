import { WebSocket } from 'ws';
import type { ServerMessage } from '../src/shared/protocol.js';
import { autoAnswer } from './auto.js';

const URL = process.env.URL ?? 'ws://localhost:3111/ws';
const N = Number(process.env.N ?? 5);

interface Bot {
  name: string;
  ws: WebSocket;
  view?: ServerMessage extends never ? never : unknown;
  isHost: boolean;
  started: boolean;
  lastReq: number;
}

const bots: Bot[] = [];
let code = '';
let finished = false;

function log(...args: unknown[]): void {
  console.log(...args);
}

function connectBot(i: number): Bot {
  const ws = new WebSocket(URL);
  const bot: Bot = { name: `机器人${i}`, ws, isHost: i === 0, started: false, lastReq: -1 };
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', deviceId: `lanbot-${i}` })));
  ws.on('message', (raw) => {
    const msg = JSON.parse(String(raw)) as ServerMessage;
    if (msg.t === 'loginRequired') {
      ws.send(JSON.stringify({ t: 'login', username: bot.name }));
      return;
    }
    if (msg.t === 'welcome' && bot.isHost) {
      ws.send(JSON.stringify({ t: 'createRoom', maxPlayers: N }));
    }
    if (msg.t === 'error') log(`[${bot.name}] 错误: ${msg.message}`);
    if (msg.t === 'room') {
      const room = msg.room;
      if (!code) {
        code = room.code;
        log(`房间号 ${code}，玩家 ${room.players.length}`);
      }
      if (bot.isHost && room.state === 'lobby' && room.players.length === N && !bot.started) {
        bot.started = true;
        log('房主开始游戏');
        ws.send(JSON.stringify({ t: 'start' }));
      }
      if (room.state === 'ended') {
        log('房间进入结束状态');
      }
    }
    if (msg.t === 'game') {
      const view = msg.view;
      bot.ws.send(JSON.stringify({ t: 'animDone', id: view.eventCursor }));
      if (view.winner && !finished) {
        finished = true;
        log(`\n结果: ${view.winner.text}  胜者: ${view.winner.winners.join(',')}`);
        log(`日志行数 ${view.log.length}，最后一条: ${view.log[view.log.length - 1]?.text}`);
        const leak = view.players.some((p) => Object.prototype.hasOwnProperty.call(p, 'hand'));
        log(`手牌泄漏检查: ${leak ? '有泄漏!' : '通过'}`);
        for (const b of bots) b.ws.close();
        setTimeout(() => process.exit(leak ? 1 : 0), 100);
        return;
      }
      const env = view.request;
      if (!env) return;
      if (bot.lastReq === env.id) return;
      bot.lastReq = env.id;
      void autoAnswer(env.request).then((response) => {
        bot.ws.send(JSON.stringify({ t: 'action', id: env.id, response }));
      });
    }
  });
  ws.on('error', (e) => log(`[${bot.name}] ws 错误`, e.message));
  return bot;
}

async function main(): Promise<void> {
  for (let i = 0; i < N; i++) {
    const b = connectBot(i);
    bots.push(b);
    await new Promise((r) => setTimeout(r, 120));
  }
  await new Promise((r) => setTimeout(r, 500));
  if (!code) {
    log('没有拿到房间号');
    process.exit(1);
  }
  for (let i = 1; i < N; i++) {
    bots[i].ws.send(JSON.stringify({ t: 'joinRoom', code }));
    await new Promise((r) => setTimeout(r, 120));
  }
  setTimeout(() => {
    log('超时：对局没有结束');
    process.exit(1);
  }, 120000);
}

void main();
