// 客户端 <-> 服务端协议

import type { Card, EquipSlot, Hero, Identity, Phase } from './types.js';

export type SkillOption = { value: string; label: string; desc?: string };

export interface PlayOption {
  cardId: string;
  asName: string;
  label: string;
  targets: string[];
  maxTargets: number;
}

export interface ActionResponse {
  option?: string;
  asName?: string;
  cards?: string[];
  targets?: string[];
  pick?: { playerId: string; cardId?: string; hand?: boolean };
  pass?: boolean;
}

export type Request =
  | { kind: 'play'; options: PlayOption[]; skills: SkillOption[]; title: string }
  | { kind: 'respond'; asName: string; cards: Card[]; need: number; allowPass: boolean; options: SkillOption[]; title: string }
  | { kind: 'cards'; cards: Card[]; min: number; max: number; allowPass: boolean; title: string }
  | { kind: 'targets'; targets: string[]; min: number; max: number; allowPass: boolean; title: string }
  | { kind: 'option'; options: SkillOption[]; allowPass: boolean; title: string }
  | {
      kind: 'pickCard';
      players: { id: string; name: string; handCount: number; cards: Card[] }[];
      allowPass: boolean;
      title: string;
    }
  | { kind: 'chooseHero'; heroes: Hero[]; title: string };

export interface RequestEnvelope {
  id: number;
  request: Request;
  defaultResponse: ActionResponse;
  /** 序列化时剩余的作答时间；null 表示该玩家关闭了倒计时，不限时 */
  expiresInMs: number | null;
}

export interface PlayerPublic {
  id: string;
  name: string;
  seat: number;
  alive: boolean;
  connected: boolean;
  kingdom: 'wei' | 'shu' | 'wu' | 'qun';
  heroKey?: string;
  heroName?: string;
  maxHp: number;
  hp: number;
  handCount: number;
  equips: Partial<Record<EquipSlot, Card>>;
  judgeZone: Card[];
  identity?: Identity;
  isCurrent: boolean;
}

export interface LogEntry {
  text: string;
  tone?: 'info' | 'damage' | 'heal' | 'skill' | 'system';
}

export interface GameView {
  phase: Phase;
  round: number;
  currentPlayerId?: string;
  deckCount: number;
  discardCount: number;
  players: PlayerPublic[];
  yourHand: Card[];
  yourSkills: { name: string; desc: string; lord?: boolean }[];
  yourIdentity?: Identity;
  yourSeat: number;
  request?: RequestEnvelope;
  log: LogEntry[];
  events: GameEvent[];
  /** 服务端已产生的最后一个事件 id，客户端播完动画后回执 */
  eventCursor: number;
  winner?: { text: string; winners: string[] };
  tableMessage?: string;
}

/** 给客户端做动画用的结构化事件（日志仍是纯文本，二者互补） */
export type GameEvent =
  | { id: number; t: 'turn'; playerId: string; round: number }
  | { id: number; t: 'play'; playerId: string; name: string; card?: Card; targets: string[] }
  | { id: number; t: 'respond'; playerId: string; name: string; card?: Card }
  | { id: number; t: 'judge'; playerId: string; reason: string; card?: Card }
  | { id: number; t: 'damage'; playerId: string; amount: number; hp: number; sourceId?: string; loseHp?: boolean }
  | { id: number; t: 'heal'; playerId: string; amount: number; hp: number }
  | { id: number; t: 'draw'; playerId: string; count: number }
  | { id: number; t: 'skill'; playerId: string; name: string }
  | { id: number; t: 'dying'; playerId: string }
  | { id: number; t: 'death'; playerId: string; identity?: Identity }
  | { id: number; t: 'equip'; playerId: string; card: Card }
  | { id: number; t: 'discard'; playerId: string; cards: Card[] }
  | { id: number; t: 'gain'; playerId: string; card?: Card; count?: number }
  | { id: number; t: 'note'; text: string; playerId?: string; tone?: LogEntry['tone'] };

export interface RoomPlayer {
  id: string;
  name: string;
  seat: number;
  ready: boolean;
  connected: boolean;
  isHost: boolean;
  heroKey?: string;
}

export interface RoomState {
  code: string;
  hostId: string;
  maxPlayers: number;
  state: 'lobby' | 'draft' | 'playing' | 'ended';
  players: RoomPlayer[];
}

export interface UserProfile {
  /** 用户名（唯一ID、登录名） */
  id: string;
  /** 展示名字 */
  name: string;
}

export type ClientMessage =
  | { t: 'hello'; deviceId: string }
  | { t: 'login'; username: string }
  | { t: 'logout' }
  | { t: 'updateName'; name: string }
  | { t: 'createRoom'; maxPlayers: number }
  | { t: 'createBotRoom'; maxPlayers: number }
  | { t: 'joinRoom'; code: string }
  | { t: 'leave' }
  | { t: 'ready'; ready: boolean }
  | { t: 'start' }
  | { t: 'action'; id: number; response: ActionResponse }
  | { t: 'animDone'; id: number }
  | { t: 'countdown'; enabled: boolean }
  | { t: 'chat'; text: string }
  | { t: 'restart' }
  | { t: 'kick'; playerId: string };

export type ServerMessage =
  | { t: 'welcome'; user: UserProfile }
  | { t: 'loginRequired' }
  | { t: 'loggedOut' }
  | { t: 'profile'; user: UserProfile }
  | { t: 'room'; room: RoomState }
  | { t: 'game'; view: GameView }
  | { t: 'left' }
  | { t: 'chat'; from: string; text: string; system?: boolean }
  | { t: 'error'; message: string };
