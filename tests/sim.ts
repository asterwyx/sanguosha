// 无界面模拟：随机合法走子跑完整局，用来检查引擎不会抛异常/卡死

import { Game, type Seat } from '../src/server/game.js';
import { autoAnswer } from './auto.js';

async function runOne(n: number): Promise<{ winner: string; turns: number; asks: number; usage: Record<string, number> }> {
  const seats: Seat[] = Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    name: `玩家${i + 1}`,
    connected: true,
  }));
  let asks = 0;
  const game = new Game(
    {
      ask: async (_playerId, request) => {
        asks++;
        if (asks > 80000) throw new Error('ask 次数超限，可能死循环');
        return autoAnswer(request);
      },
      update: () => {},
    },
    seats,
  );
  const timeout = new Promise<never>((_, rej) => setTimeout(() => rej(new Error('单局超时')), 120000));
  await Promise.race([game.run(), timeout]);
  const usage: Record<string, number> = {};
  for (const l of game.logs) {
    const m = l.text.match(/使用【(.+?)】/);
    if (m) usage[m[1]] = (usage[m[1]] ?? 0) + 1;
  }
  return { winner: game.winner?.text ?? '无结果', turns: game.round, asks, usage };
}

async function main(): Promise<void> {
  const games = Number(process.argv[2] ?? 10);
  const results: Record<string, number> = {};
  const usage: Record<string, number> = {};
  for (let i = 0; i < games; i++) {
    const n = 5 + (i % 4);
    try {
      const r = await runOne(n);
      results[r.winner] = (results[r.winner] ?? 0) + 1;
      for (const [k, v] of Object.entries(r.usage)) usage[k] = (usage[k] ?? 0) + v;
      console.log(`#${i + 1} ${n}人  ${r.winner}  轮 ${r.turns}  询问 ${r.asks}`);
    } catch (e) {
      console.error(`#${i + 1} ${n}人  失败:`, (e as Error).stack ?? e);
      process.exitCode = 1;
      return;
    }
  }
  console.log('结果统计', results);
  const sorted = Object.entries(usage).sort((a, b) => b[1] - a[1]);
  console.log('牌使用次数', Object.fromEntries(sorted));
}

void main();
