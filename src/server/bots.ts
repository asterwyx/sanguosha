// 简易机器人：只做合法动作，随机选择；不参与动画回执
import type { ActionResponse, Request } from '../shared/protocol.js';

const rnd = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const shuffle = <T>(a: T[]): T[] => [...a].sort(() => Math.random() - 0.5);

export async function answerBot(req: Request): Promise<ActionResponse> {
  switch (req.kind) {
    case 'chooseHero':
      return { option: rnd(req.heroes).key };

    case 'play': {
      if (Math.random() < 0.15 || req.options.length === 0) return { option: 'end' };
      if (req.skills.length > 0 && Math.random() < 0.25) return { option: rnd(req.skills).value };
      const opt = rnd(req.options);
      const targets: string[] = [];
      const pool = shuffle(opt.targets);
      const count = Math.min(opt.maxTargets, Math.max(1, 1 + Math.floor(Math.random() * opt.maxTargets)));
      for (const t of pool) {
        if (targets.length >= count) break;
        targets.push(t);
      }
      return { option: 'play', asName: opt.asName, cards: [opt.cardId], targets };
    }

    case 'respond': {
      if (req.cards.length > 0 && Math.random() < 0.75) return { cards: [rnd(req.cards).id] };
      if (req.options.length > 0 && Math.random() < 0.5) return { option: rnd(req.options).value };
      return { pass: true };
    }

    case 'cards': {
      const n = Math.min(req.cards.length, req.min + Math.floor(Math.random() * (req.max - req.min + 1)));
      return { cards: shuffle(req.cards).slice(0, n).map((c) => c.id) };
    }

    case 'targets': {
      if (req.allowPass && Math.random() < 0.1) return { pass: true };
      const n = Math.min(req.targets.length, req.min + Math.floor(Math.random() * (req.max - req.min + 1)));
      return { targets: shuffle(req.targets).slice(0, n) };
    }

    case 'option': {
      if (req.options.length === 0) return { pass: true };
      if (req.allowPass && Math.random() < 0.25) return { pass: true };
      return { option: rnd(req.options).value };
    }

    case 'pickCard': {
      const groups = req.players.filter((p) => p.cards.length > 0 || p.handCount > 0);
      if (groups.length === 0) return { pass: true };
      const g = rnd(groups);
      if (Math.random() < 0.5 && g.cards.length > 0) {
        return { pick: { playerId: g.id, cardId: rnd(g.cards).id } };
      }
      if (g.handCount > 0) return { pick: { playerId: g.id, hand: true } };
      return { pick: { playerId: g.id, cardId: rnd(g.cards).id } };
    }
  }
}
