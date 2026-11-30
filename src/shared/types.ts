// 共享类型与基础工具：客户端与服务端都使用这里定义的结构

export type Suit = 'spade' | 'heart' | 'club' | 'diamond';
export type Color = 'red' | 'black';
export type CardType = 'basic' | 'trick' | 'delayed' | 'equip';
export type EquipSlot = 'weapon' | 'armor' | 'horsePlus' | 'horseMinus';
export type Kingdom = 'wei' | 'shu' | 'wu' | 'qun';
export type Identity = 'lord' | 'loyalist' | 'rebel' | 'traitor';
export type Phase = 'start' | 'judge' | 'draw' | 'play' | 'discard' | 'end';

export const SUIT_LABEL: Record<Suit, string> = {
  spade: '♠',
  heart: '♥',
  club: '♣',
  diamond: '♦',
};

export const SUIT_NAME: Record<Suit, string> = {
  spade: '黑桃',
  heart: '红桃',
  club: '梅花',
  diamond: '方块',
};

export const KINGDOM_LABEL: Record<Kingdom, string> = {
  wei: '魏',
  shu: '蜀',
  wu: '吴',
  qun: '群',
};

export const IDENTITY_LABEL: Record<Identity, string> = {
  lord: '主公',
  loyalist: '忠臣',
  rebel: '反贼',
  traitor: '内奸',
};

export const PHASE_LABEL: Record<Phase, string> = {
  start: '开始阶段',
  judge: '判定阶段',
  draw: '摸牌阶段',
  play: '出牌阶段',
  discard: '弃牌阶段',
  end: '结束阶段',
};

export interface Card {
  id: string;
  name: string;
  suit: Suit;
  rank: number; // 1(A) ~ 13(K)
  type: CardType;
  slot?: EquipSlot;
  range?: number;
}

export interface Hero {
  key: string;
  name: string;
  kingdom: Kingdom;
  hp: number;
  skills: { name: string; desc: string; lord?: boolean }[];
}

export function cardColor(card: Card): Color {
  return card.suit === 'heart' || card.suit === 'diamond' ? 'red' : 'black';
}

export function rankLabel(rank: number): string {
  if (rank === 1) return 'A';
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  return String(rank);
}

export function cardLabel(card: Card): string {
  return `${SUIT_LABEL[card.suit]}${rankLabel(card.rank)}${card.name}`;
}

export function isRed(card: Card): boolean {
  return cardColor(card) === 'red';
}

/** 装备槽位中文名 */
export const SLOT_LABEL: Record<EquipSlot, string> = {
  weapon: '武器',
  armor: '防具',
  horsePlus: '+1 马',
  horseMinus: '-1 马',
};
