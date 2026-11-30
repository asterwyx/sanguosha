// 标准包 108 张牌的数据表。
// 说明：花色/点数按标准包牌表整理，个别牌为了不出现三张同花色同点数做过微调；
// 需要完全对照官方牌表时，直接改下面的表即可，规则引擎不依赖具体排列。

import type { Card, CardType, EquipSlot, Suit } from './types.js';

interface CardDef {
  name: string;
  suit: Suit;
  rank: number;
  type: CardType;
  slot?: EquipSlot;
  range?: number;
}

const B = 'basic' as const;
const T = 'trick' as const;
const D = 'delayed' as const;
const E = 'equip' as const;

const W = (name: string, suit: Suit, rank: number, range: number): CardDef => ({ name, suit, rank, type: E, slot: 'weapon', range });
const A = (name: string, suit: Suit, rank: number): CardDef => ({ name, suit, rank, type: E, slot: 'armor' });
const H = (name: string, suit: Suit, rank: number, slot: 'horsePlus' | 'horseMinus'): CardDef => ({ name, suit, rank, type: E, slot });

export const CARD_DEFS: CardDef[] = [
  // ── 基本牌 53 ──────────────────────────────────────────────
  // 杀 30
  { name: '杀', suit: 'spade', rank: 7, type: B },
  { name: '杀', suit: 'spade', rank: 8, type: B },
  { name: '杀', suit: 'spade', rank: 9, type: B },
  { name: '杀', suit: 'spade', rank: 10, type: B },
  { name: '杀', suit: 'spade', rank: 10, type: B },
  { name: '杀', suit: 'spade', rank: 11, type: B },
  { name: '杀', suit: 'spade', rank: 11, type: B },
  { name: '杀', suit: 'club', rank: 2, type: B },
  { name: '杀', suit: 'club', rank: 3, type: B },
  { name: '杀', suit: 'club', rank: 4, type: B },
  { name: '杀', suit: 'club', rank: 5, type: B },
  { name: '杀', suit: 'club', rank: 6, type: B },
  { name: '杀', suit: 'club', rank: 7, type: B },
  { name: '杀', suit: 'club', rank: 8, type: B },
  { name: '杀', suit: 'club', rank: 8, type: B },
  { name: '杀', suit: 'club', rank: 9, type: B },
  { name: '杀', suit: 'club', rank: 9, type: B },
  { name: '杀', suit: 'club', rank: 10, type: B },
  { name: '杀', suit: 'club', rank: 10, type: B },
  { name: '杀', suit: 'club', rank: 11, type: B },
  { name: '杀', suit: 'club', rank: 11, type: B },
  { name: '杀', suit: 'heart', rank: 10, type: B },
  { name: '杀', suit: 'heart', rank: 10, type: B },
  { name: '杀', suit: 'heart', rank: 11, type: B },
  { name: '杀', suit: 'diamond', rank: 6, type: B },
  { name: '杀', suit: 'diamond', rank: 7, type: B },
  { name: '杀', suit: 'diamond', rank: 8, type: B },
  { name: '杀', suit: 'diamond', rank: 9, type: B },
  { name: '杀', suit: 'diamond', rank: 10, type: B },
  { name: '杀', suit: 'diamond', rank: 11, type: B },
  // 闪 15
  { name: '闪', suit: 'diamond', rank: 2, type: B },
  { name: '闪', suit: 'diamond', rank: 2, type: B },
  { name: '闪', suit: 'diamond', rank: 3, type: B },
  { name: '闪', suit: 'diamond', rank: 4, type: B },
  { name: '闪', suit: 'diamond', rank: 5, type: B },
  { name: '闪', suit: 'diamond', rank: 6, type: B },
  { name: '闪', suit: 'diamond', rank: 7, type: B },
  { name: '闪', suit: 'diamond', rank: 8, type: B },
  { name: '闪', suit: 'diamond', rank: 9, type: B },
  { name: '闪', suit: 'diamond', rank: 10, type: B },
  { name: '闪', suit: 'diamond', rank: 11, type: B },
  { name: '闪', suit: 'diamond', rank: 11, type: B },
  { name: '闪', suit: 'heart', rank: 2, type: B },
  { name: '闪', suit: 'heart', rank: 2, type: B },
  { name: '闪', suit: 'heart', rank: 13, type: B },
  // 桃 8
  { name: '桃', suit: 'heart', rank: 3, type: B },
  { name: '桃', suit: 'heart', rank: 4, type: B },
  { name: '桃', suit: 'heart', rank: 5, type: B },
  { name: '桃', suit: 'heart', rank: 6, type: B },
  { name: '桃', suit: 'heart', rank: 7, type: B },
  { name: '桃', suit: 'heart', rank: 8, type: B },
  { name: '桃', suit: 'heart', rank: 9, type: B },
  { name: '桃', suit: 'heart', rank: 12, type: B },

  // ── 锦囊牌 36 ──────────────────────────────────────────────
  { name: '决斗', suit: 'spade', rank: 1, type: T },
  { name: '决斗', suit: 'club', rank: 1, type: T },
  { name: '决斗', suit: 'diamond', rank: 1, type: T },
  { name: '过河拆桥', suit: 'spade', rank: 3, type: T },
  { name: '过河拆桥', suit: 'spade', rank: 4, type: T },
  { name: '过河拆桥', suit: 'spade', rank: 12, type: T },
  { name: '过河拆桥', suit: 'club', rank: 3, type: T },
  { name: '过河拆桥', suit: 'club', rank: 4, type: T },
  { name: '过河拆桥', suit: 'heart', rank: 12, type: T },
  { name: '顺手牵羊', suit: 'spade', rank: 3, type: T },
  { name: '顺手牵羊', suit: 'spade', rank: 4, type: T },
  { name: '顺手牵羊', suit: 'spade', rank: 11, type: T },
  { name: '顺手牵羊', suit: 'diamond', rank: 3, type: T },
  { name: '顺手牵羊', suit: 'diamond', rank: 4, type: T },
  { name: '万箭齐发', suit: 'heart', rank: 1, type: T },
  { name: '南蛮入侵', suit: 'spade', rank: 7, type: T },
  { name: '南蛮入侵', suit: 'spade', rank: 13, type: T },
  { name: '南蛮入侵', suit: 'club', rank: 7, type: T },
  { name: '桃园结义', suit: 'heart', rank: 1, type: T },
  { name: '五谷丰登', suit: 'heart', rank: 3, type: T },
  { name: '五谷丰登', suit: 'heart', rank: 4, type: T },
  { name: '无中生有', suit: 'heart', rank: 7, type: T },
  { name: '无中生有', suit: 'heart', rank: 8, type: T },
  { name: '无中生有', suit: 'heart', rank: 9, type: T },
  { name: '无中生有', suit: 'heart', rank: 11, type: T },
  { name: '借刀杀人', suit: 'club', rank: 12, type: T },
  { name: '借刀杀人', suit: 'club', rank: 13, type: T },
  { name: '无懈可击', suit: 'spade', rank: 11, type: T },
  { name: '无懈可击', suit: 'spade', rank: 12, type: T },
  { name: '无懈可击', suit: 'club', rank: 1, type: T },
  { name: '无懈可击', suit: 'diamond', rank: 12, type: T },
  { name: '闪电', suit: 'spade', rank: 1, type: D },
  { name: '闪电', suit: 'heart', rank: 12, type: D },
  { name: '乐不思蜀', suit: 'spade', rank: 6, type: D },
  { name: '乐不思蜀', suit: 'club', rank: 6, type: D },
  { name: '乐不思蜀', suit: 'heart', rank: 6, type: D },

  // ── 装备牌 19 ──────────────────────────────────────────────
  W('诸葛连弩', 'club', 1, 1),
  W('诸葛连弩', 'diamond', 1, 1),
  W('寒冰剑', 'spade', 2, 2),
  W('青釭剑', 'spade', 6, 2),
  W('雌雄双股剑', 'spade', 2, 2),
  W('青龙偃月刀', 'spade', 5, 3),
  W('丈八蛇矛', 'spade', 12, 3),
  W('贯石斧', 'diamond', 5, 3),
  W('方天画戟', 'diamond', 12, 4),
  W('麒麟弓', 'heart', 5, 5),
  A('八卦阵', 'spade', 2),
  A('八卦阵', 'club', 2),
  A('仁王盾', 'club', 2),
  H('的卢', 'club', 5, 'horsePlus'),
  H('绝影', 'spade', 5, 'horsePlus'),
  H('爪黄飞电', 'heart', 13, 'horsePlus'),
  H('赤兔', 'heart', 5, 'horseMinus'),
  H('大宛', 'spade', 13, 'horseMinus'),
  H('紫骍', 'diamond', 13, 'horseMinus'),
];

export const CARD_TEXT: Record<string, string> = {
  杀: '出牌阶段对攻击范围内一名角色使用，目标需打出闪，否则受到 1 点伤害。每回合限一次。',
  闪: '响应杀或万箭齐发时打出，抵消效果。',
  桃: '出牌阶段对自己使用回复 1 点体力；他人濒死时可对其使用。',
  决斗: '指定一名其他角色，双方轮流打出杀，先不出杀者受到对方 1 点伤害。',
  过河拆桥: '弃置一名其他角色区域里的一张牌。',
  顺手牵羊: '获得距离 1 以内一名其他角色区域里的一张牌。',
  万箭齐发: '所有其他角色需打出闪，否则受到 1 点伤害。',
  南蛮入侵: '所有其他角色需打出杀，否则受到 1 点伤害。',
  桃园结义: '所有角色回复 1 点体力。',
  五谷丰登: '亮出等同存活人数的牌，由使用者开始依次选一张获得。',
  无中生有: '摸两张牌。',
  借刀杀人: '令有武器的角色对其攻击范围内另一名角色使用杀，否则交出武器。',
  无懈可击: '抵消一张锦囊牌的效果，或抵消另一张无懈可击。',
  闪电: '判定：若为黑桃 2~9，受到 3 点雷电伤害；否则移动到下家判定区。',
  乐不思蜀: '判定：若不为红桃，跳过出牌阶段。',
  诸葛连弩: '攻击范围 1。出牌阶段使用杀无次数限制。',
  寒冰剑: '攻击范围 2。你的杀造成伤害时，可防止伤害并弃置目标两张牌。',
  青釭剑: '攻击范围 2。你的杀无视目标防具。',
  雌雄双股剑: '攻击范围 2。你的杀指定异性目标时，其需弃一张手牌，否则你摸一张牌。',
  青龙偃月刀: '攻击范围 3。你的杀被闪抵消后，可再使用一张杀。',
  丈八蛇矛: '攻击范围 3。你可以将两张手牌当杀使用或打出。',
  贯石斧: '攻击范围 3。你的杀被闪抵消后，可弃两张牌令其仍然生效。',
  方天画戟: '攻击范围 4。你使用的杀若为最后一张手牌，可额外指定至多两个目标。',
  麒麟弓: '攻击范围 5。你的杀造成伤害时，可弃置目标的一匹坐骑。',
  八卦阵: '需要使用闪时可判定，若为红色则视为打出闪。',
  仁王盾: '黑色杀对你无效。',
  的卢: '其他角色计算与你的距离 +1。',
  绝影: '其他角色计算与你的距离 +1。',
  爪黄飞电: '其他角色计算与你的距离 +1。',
  赤兔: '你计算与其他角色的距离 -1。',
  大宛: '你计算与其他角色的距离 -1。',
  紫骍: '你计算与其他角色的距离 -1。',
};

let uid = 0;

export function buildDeck(): Card[] {
  return CARD_DEFS.map((def) => ({
    id: `c${++uid}`,
    name: def.name,
    suit: def.suit,
    rank: def.rank,
    type: def.type,
    slot: def.slot,
    range: def.range,
  }));
}

export const DECK_SIZE = CARD_DEFS.length;
