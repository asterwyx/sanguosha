// 状态不变量检查：每个回合/询问点检查牌不会重复或凭空出现
import { Game, type Seat } from '../src/server/game.js';
import { autoAnswer } from './auto.js';
import { DECK_SIZE } from '../src/shared/cards.js';

function check(game: Game, where: string): void {
  const seen = new Map<string, string>();
  const add = (id: string, at: string) => {
    const prev = seen.get(id);
    if (prev) throw new Error(`牌 ${id} 同时出现在 ${prev} 和 ${at}（${where}）`);
    seen.set(id, at);
  };
  for (const p of game.players) {
    p.hand.forEach((c) => add(c.id, `${p.name}.hand`));
    for (const [slot, c] of Object.entries(p.equips)) if (c) add(c.id, `${p.name}.${slot}`);
    p.judgeZone.forEach((c) => add(c.id, `${p.name}.judge`));
    if (p.hp > p.maxHp) throw new Error(`${p.name} 体力 ${p.hp} 超过上限 ${p.maxHp}（${where}）`);
    if (!p.alive && p.hand.length > 0) throw new Error(`${p.name} 已阵亡却还有手牌（${where}）`);
  }
  game.drawPile.forEach((c) => add(c.id, 'draw'));
  game.discardPile.forEach((c) => add(c.id, 'discard'));
  if (seen.size > DECK_SIZE) throw new Error(`牌数 ${seen.size} 超过 ${DECK_SIZE}（${where}）`);
}

async function runOne(n: number): Promise<number> {
  const seats: Seat[] = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `玩家${i + 1}`, connected: true }));
  let asks = 0;
  let game: Game;
  const timeout = new Promise<never>((_, rej) => setTimeout(() => rej(new Error('超时')), 120000));
  game = new Game(
    {
      ask: async (_pid, request) => {
        asks++;
        check(game, `ask#${asks} ${request.kind}`);
        return autoAnswer(request);
      },
      update: () => {},
    },
    seats,
  );
  await Promise.race([game.run(), timeout]);
  check(game, '游戏结束');
  if (game.logs.length) {
    const total = game.drawPile.length + game.discardPile.length;
    let zones = total;
    for (const p of game.players) zones += p.hand.length + p.judgeZone.length + Object.values(p.equips).filter(Boolean).length;
    if (zones !== DECK_SIZE) throw new Error(`结束时牌数 ${zones} != ${DECK_SIZE}，有牌丢失`);
  }
  return asks;
}

async function main(): Promise<void> {
  const games = Number(process.argv[2] ?? 20);
  for (let i = 0; i < games; i++) {
    const n = 5 + (i % 4);
    const asks = await runOne(n);
    console.log(`#${i + 1} ${n}人 通过（${asks} 次询问）`);
  }
  console.log('全部通过');
}

void main();
