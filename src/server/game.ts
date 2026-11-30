// 三国杀标准包身份场规则引擎（服务端权威）
//
// 设计要点
//  - 所有状态保存在服务端，客户端只收到过滤后的视图。
//  - 需要玩家决策的地方全部走 io.ask（异步），由 Room 负责下发与超时。
//  - 技能没有做通用触发器框架，而是直接写在对应时机里，便于阅读和逐个核对。

import type { Card, EquipSlot, Identity, Kingdom, Phase } from '../shared/types.js';
import { cardColor, cardLabel, IDENTITY_LABEL, PHASE_LABEL, KINGDOM_LABEL } from '../shared/types.js';
import { heroByKey } from '../shared/heroes.js';
import type {
  ActionResponse,
  GameEvent,
  GameView,
  LogEntry,
  PlayOption,
  PlayerPublic,
  Request,
  SkillOption,
} from '../shared/protocol.js';
import { buildDeck } from '../shared/cards.js';

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'horsePlus', 'horseMinus'];

const FEMALE_HEROES = new Set(['zhenji', 'huangyueying', 'daqiao', 'sunshangxiang', 'diaochan']);

const IDENTITY_SETS: Record<number, Identity[]> = {
  5: ['lord', 'loyalist', 'rebel', 'rebel', 'traitor'],
  6: ['lord', 'loyalist', 'rebel', 'rebel', 'rebel', 'traitor'],
  7: ['lord', 'loyalist', 'loyalist', 'rebel', 'rebel', 'rebel', 'traitor'],
  8: ['lord', 'loyalist', 'loyalist', 'rebel', 'rebel', 'rebel', 'rebel', 'traitor'],
};

const TRICK_NAMES = new Set([
  '决斗',
  '过河拆桥',
  '顺手牵羊',
  '万箭齐发',
  '南蛮入侵',
  '桃园结义',
  '五谷丰登',
  '无中生有',
  '借刀杀人',
  '无懈可击',
]);

const EQUIP_NAMES = new Set([
  '诸葛连弩',
  '寒冰剑',
  '青釭剑',
  '雌雄双股剑',
  '青龙偃月刀',
  '丈八蛇矛',
  '贯石斧',
  '方天画戟',
  '麒麟弓',
  '八卦阵',
  '仁王盾',
  '的卢',
  '绝影',
  '爪黄飞电',
  '赤兔',
  '大宛',
  '紫骍',
]);

interface TurnFlags {
  shaUsed: number;
  shaPlayed: boolean;
  naked: boolean;
  zhiheng: boolean;
  fanjian: boolean;
  lijian: boolean;
  jieyin: boolean;
  qingnang: boolean;
  rendeGiven: number;
  rendeHealed: boolean;
  skipPlay: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  seat: number;
  connected: boolean;
  alive: boolean;
  identity: Identity;
  identityRevealed: boolean;
  heroKey: string;
  maxHp: number;
  hp: number;
  hand: Card[];
  equips: Partial<Record<EquipSlot, Card>>;
  judgeZone: Card[];
  flags: TurnFlags;
}

export interface Seat {
  id: string;
  name: string;
  connected: boolean;
}

export interface GameIO {
  ask(playerId: string, request: Request, defaultResponse: ActionResponse, timeoutMs: number): Promise<ActionResponse>;
  update(): void;
}

interface DamageOptions {
  cardName?: string;
  card?: Card;
  usedCards?: Card[];
  ignoreArmor?: boolean;
  noSource?: boolean;
}

interface RespondContext {
  reason: string;
  source?: PlayerState;
  sourceCard?: Card;
  target?: PlayerState;
  ignoreArmor?: boolean;
  noLordSkill?: boolean;
  /** true 时只从手牌移出，不立即置入弃牌堆（借刀杀人的杀需要结算后再弃） */
  keepCard?: boolean;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

function emptyFlags(): TurnFlags {
  return {
    shaUsed: 0,
    shaPlayed: false,
    naked: false,
    zhiheng: false,
    fanjian: false,
    lijian: false,
    jieyin: false,
    qingnang: false,
    rendeGiven: 0,
    rendeHealed: false,
    skipPlay: false,
  };
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function hasSkill(p: PlayerState | undefined, name: string): boolean {
  if (!p) return false;
  return heroByKey(p.heroKey).skills.some((s) => s.name === name);
}

function isFemale(p: PlayerState): boolean {
  return FEMALE_HEROES.has(p.heroKey);
}

export class Game {
  players: PlayerState[] = [];
  drawPile: Card[] = [];
  discardPile: Card[] = [];
  round = 1;
  currentIndex = 0;
  phase: Phase = 'start';
  winner?: { text: string; winners: string[] };
  logs: LogEntry[] = [];
  events: GameEvent[] = [];
  private eventSeq = 0;
  private over = false;
  private askDepth = 0;

  constructor(
    private io: GameIO,
    seats: Seat[],
  ) {
    const n = seats.length;
    if (n < 5 || n > 8) throw new Error('人数必须是 5~8 人');
    const identities = shuffle([...(IDENTITY_SETS[n] ?? [])]);
    this.players = seats.map((s, i) => ({
      id: s.id,
      name: s.name,
      seat: i,
      connected: s.connected,
      alive: true,
      identity: identities[i] ?? 'rebel',
      identityRevealed: identities[i] === 'lord',
      heroKey: '',
      maxHp: 4,
      hp: 4,
      hand: [],
      equips: {},
      judgeZone: [],
      flags: emptyFlags(),
    }));
    // 主公坐首位，回合从主公开始
    const lordIdx = this.players.findIndex((p) => p.identity === 'lord');
    if (lordIdx > 0) {
      const [lord] = this.players.splice(lordIdx, 1);
      this.players.unshift(lord);
      this.players.forEach((p, i) => (p.seat = i));
    }
  }

  // ───────────────────────────── 基础查询 ─────────────────────────────

  alive(): PlayerState[] {
    return this.players.filter((p) => p.alive);
  }

  player(id: string): PlayerState {
    const p = this.players.find((x) => x.id === id);
    if (!p) throw new Error('玩家不存在');
    return p;
  }

  currentPlayer(): PlayerState | undefined {
    return this.players[this.currentIndex];
  }

  private aliveInOrderFrom(from?: PlayerState): PlayerState[] {
    const alive = this.players.filter((p) => p.alive);
    if (!from) return alive;
    const idx = alive.indexOf(from);
    if (idx < 0) return alive;
    return [...alive.slice(idx), ...alive.slice(0, idx)];
  }

  private nextAlive(p: PlayerState): PlayerState | undefined {
    const alive = this.players.filter((x) => x.alive);
    const idx = alive.indexOf(p);
    return alive[(idx + 1) % alive.length];
  }

  private attackRange(p: PlayerState): number {
    return p.equips.weapon?.range ?? 1;
  }

  distance(from: PlayerState, to: PlayerState): number {
    const alive = this.players.filter((p) => p.alive);
    const i = alive.indexOf(from);
    const j = alive.indexOf(to);
    if (i < 0 || j < 0) return Infinity;
    const n = alive.length;
    const raw = Math.min((j - i + n) % n, (i - j + n) % n);
    let d = raw;
    if (to.equips.horsePlus) d += 1;
    if (from.equips.horseMinus) d -= 1;
    if (hasSkill(from, '马术')) d -= 1;
    return Math.max(1, d);
  }

  private inAttackRange(from: PlayerState, to: PlayerState): boolean {
    return this.distance(from, to) <= this.attackRange(from);
  }

  private log(text: string, tone: LogEntry['tone'] = 'info'): void {
    this.logs.push({ text, tone });
    if (this.logs.length > 300) this.logs.splice(0, this.logs.length - 300);
    this.io.update();
  }

  private emit(event: DistributiveOmit<GameEvent, 'id'>): void {
    this.events.push({ ...event, id: ++this.eventSeq } as GameEvent);
    if (this.events.length > 200) this.events.splice(0, this.events.length - 200);
  }

  setConnected(id: string, connected: boolean): void {
    const p = this.players.find((x) => x.id === id);
    if (p) p.connected = connected;
    this.io.update();
  }

  get eventCursor(): number {
    return this.eventSeq;
  }

  renamePlayer(id: string, name: string): void {
    const p = this.players.find((x) => x.id === id);
    if (!p || p.name === name) return;
    p.name = name;
    this.io.update();
  }

  /** 房间被回收时终止对局，避免在无人连接时继续空转 */
  abort(): void {
    if (this.over) return;
    this.over = true;
    if (!this.winner) this.winner = { text: '对局已结束（房间无人连接）', winners: [] };
  }

  // ───────────────────────────── 流程 ─────────────────────────────

  async run(): Promise<void> {
    this.log('游戏开始，正在选将…', 'system');
    await this.draftHeroes();
    if (this.over) return;

    this.drawPile = shuffle(buildDeck());
    this.discardPile = [];
    for (const p of this.players) {
      this.drawCards(p, 4, true);
    }
    const lord = this.players.find((p) => p.identity === 'lord')!;
    this.log(`主公是 ${lord.name}（${heroByKey(lord.heroKey).name}），游戏开始！`, 'system');
    for (const p of this.players) {
      this.log(`${p.name}：${this.handText(p)}`, 'system');
    }
    this.io.update();

    this.currentIndex = 0;
    this.round = 1;
    let guard = 0;
    while (!this.over && !this.winner && guard++ < 2000) {
      const p = this.players[this.currentIndex];
      if (p.alive) await this.takeTurn(p);
      if (this.over || this.winner) break;
      this.currentIndex = (this.currentIndex + 1) % this.players.length;
      if (this.currentIndex === 0) this.round += 1;
      if (this.alive().length <= 1) {
        this.checkWin();
        break;
      }
    }
    if (this.winner) this.log(`游戏结束：${this.winner.text}`, 'system');
    this.io.update();
  }

  private async draftHeroes(): Promise<void> {
    const keys = shuffle([
      'caocao',
      'simayi',
      'xiahoudun',
      'zhangliao',
      'xuchu',
      'guojia',
      'zhenji',
      'liubei',
      'guanyu',
      'zhangfei',
      'zhugeliang',
      'zhaoyun',
      'machao',
      'huangyueying',
      'sunquan',
      'ganning',
      'lvmeng',
      'huanggai',
      'zhouyu',
      'daqiao',
      'luxun',
      'sunshangxiang',
      'huatuo',
      'lvbu',
      'diaochan',
    ]);
    const choices = new Map<string, string[]>();
    this.players.forEach((p, i) => {
      choices.set(p.id, keys.slice(i * 3, i * 3 + 3));
    });
    const results = await Promise.all(
      this.players.map(async (p) => {
        const heroes = (choices.get(p.id) ?? []).map((k) => heroByKey(k));
        const r = await this.io.ask(
          p.id,
          { kind: 'chooseHero', title: '选择你的武将', heroes },
          { option: heroes[0]?.key },
          120000,
        );
        const picked = heroes.find((h) => h.key === r.option) ?? heroes[0];
        return { p, key: picked.key };
      }),
    );
    for (const { p, key } of results) {
      p.heroKey = key;
      const hero = heroByKey(key);
      p.maxHp = hero.hp + (p.identity === 'lord' ? 1 : 0);
      p.hp = p.maxHp;
      this.log(`${p.name} 选择了 ${hero.name}`, 'system');
    }
    this.io.update();
  }

  private async takeTurn(p: PlayerState): Promise<void> {
    if (!p.alive) return;
    p.flags = emptyFlags();
    this.log(`—— ${p.name} 的回合开始 ——`, 'system');
    this.emit({ t: 'turn', playerId: p.id, round: this.round });

    await this.startPhase(p);
    if (!p.alive || this.over) return;

    await this.judgePhase(p);
    if (!p.alive || this.over) return;

    await this.drawPhase(p);
    if (!p.alive || this.over) return;

    await this.playPhase(p);
    if (!p.alive || this.over) return;

    await this.discardPhase(p);
    if (!p.alive || this.over) return;

    await this.endPhase(p);
  }

  private async startPhase(p: PlayerState): Promise<void> {
    this.phase = 'start';
    this.io.update();
    if (hasSkill(p, '洛神')) {
      this.emit({ t: 'skill', playerId: p.id, name: '洛神' });
      for (let i = 0; i < 12; i++) {
        const card = await this.judgeCard(p, '洛神');
        if (!card) break;
        if (cardColor(card) === 'black') {
          this.gain(p, card);
          this.log(`${p.name} 的【洛神】判定为黑色，获得 ${cardLabel(card)}`, 'skill');
        } else {
          this.discardCard(card);
          this.log(`${p.name} 的【洛神】判定为红色，结束`, 'skill');
          break;
        }
      }
    }
    if (hasSkill(p, '观星') && this.drawPile.length > 0) {
      const n = Math.min(5, this.alive().length, this.drawPile.length);
      const top = this.drawPile.splice(0, n);
      const r = await this.io.ask(
        p.id,
        {
          kind: 'cards',
          cards: top,
          min: 0,
          max: n,
          allowPass: true,
          title: '观星：选择要置于牌堆顶的牌，其余置于牌堆底',
        },
        { cards: top.map((c) => c.id) },
        60000,
      );
      const chosenIds = new Set(r.cards ?? []);
      const chosen = top.filter((c) => chosenIds.has(c.id));
      const rest = top.filter((c) => !chosenIds.has(c.id));
      this.drawPile.unshift(...chosen);
      this.drawPile.push(...rest);
      this.log(`${p.name} 发动【观星】`, 'skill');
    }
  }

  private async judgePhase(p: PlayerState): Promise<void> {
    this.phase = 'judge';
    this.io.update();
    if (p.judgeZone.length === 0) return;
    const tricks = [...p.judgeZone];
    for (const trick of tricks) {
      if (!p.alive) return;
      if (!p.judgeZone.includes(trick)) continue;
      if (await this.wuxieWindow(p, `判定区的【${trick.name}】`)) {
        this.log(`${p.name} 判定区的【${trick.name}】被无懈可击抵消`, 'skill');
        this.emit({ t: 'note', text: `${p.name} 判定区的【${trick.name}】被无懈可击抵消`, tone: 'skill' });
        this.removeJudgeCard(p, trick);
        this.discardCard(trick);
        continue;
      }
      if (trick.name === '闪电') {
        const j = await this.judgeCard(p, '闪电');
        const hit = !!j && j.suit === 'spade' && j.rank >= 2 && j.rank <= 9;
        this.removeJudgeCard(p, trick);
        await this.finishJudge(p, j);
        if (hit) {
          this.discardCard(trick);
          this.log(`闪电击中 ${p.name}！`, 'damage');
          await this.damage(p, 3, undefined, { cardName: '闪电' });
        } else {
          const next = this.nextAlive(p);
          if (next && next !== p && !next.judgeZone.some((c) => c.name === '闪电')) {
            next.judgeZone.push(trick);
            this.log(`闪电移动到 ${next.name} 的判定区`, 'info');
          } else {
            this.discardCard(trick);
          }
        }
      } else if (trick.name === '乐不思蜀') {
        const j = await this.judgeCard(p, '乐不思蜀');
        const heart = j?.suit === 'heart';
        this.removeJudgeCard(p, trick);
        this.discardCard(trick);
        await this.finishJudge(p, j);
        if (!heart) {
          p.flags.skipPlay = true;
          this.log(`${p.name} 被【乐不思蜀】跳过出牌阶段`, 'skill');
          this.emit({ t: 'note', playerId: p.id, text: '被乐不思蜀跳过出牌阶段', tone: 'skill' });
        }
      }
    }
  }

  private async drawPhase(p: PlayerState): Promise<void> {
    this.phase = 'draw';
    this.io.update();
    let count = 2;
    if (hasSkill(p, '英姿')) count += 1;

    if (hasSkill(p, '突袭') && this.players.some((x) => x.alive && x !== p && x.hand.length > 0)) {
      const r = await this.io.ask(
        p.id,
        {
          kind: 'targets',
          targets: this.players.filter((x) => x.alive && x !== p && x.hand.length > 0).map((x) => x.id),
          min: 1,
          max: 2,
          allowPass: true,
          title: '是否发动【突袭】？放弃摸牌，获得至多两名角色各一张手牌',
        },
        { pass: true },
        60000,
      );
      if (r.targets?.length) {
        this.emit({ t: 'skill', playerId: p.id, name: '突袭' });
        for (const id of r.targets.slice(0, 2)) {
          const t = this.player(id);
          if (!t.alive || t.hand.length === 0) continue;
          const card = t.hand[Math.floor(Math.random() * t.hand.length)];
          this.takeHandCard(t, card);
          this.gain(p, card);
          this.emit({ t: 'gain', playerId: p.id, count: 1 });
          this.log(`${p.name} 发动【突袭】获得 ${t.name} 的一张手牌`, 'skill');
        }
        return;
      }
    }

    if (hasSkill(p, '裸衣')) {
      const r = await this.io.ask(
        p.id,
        {
          kind: 'option',
          options: [{ value: 'yes', label: '发动【裸衣】：少摸一张牌，本回合杀/决斗伤害 +1' }],
          allowPass: true,
          title: '是否发动裸衣？',
        },
        { pass: true },
        45000,
      );
      if (r.option === 'yes') {
        count -= 1;
        p.flags.naked = true;
        this.log(`${p.name} 发动【裸衣】`, 'skill');
        this.emit({ t: 'skill', playerId: p.id, name: '裸衣' });
      }
    }

    this.drawCards(p, count);
    this.log(`${p.name} 摸了 ${count} 张牌`);
  }

  private async playPhase(p: PlayerState): Promise<void> {
    this.phase = 'play';
    this.io.update();
    if (p.flags.skipPlay) {
      this.log(`${p.name} 跳过出牌阶段`);
      return;
    }
    let guard = 0;
    while (!this.over && p.alive && guard++ < 200) {
      const options = this.playOptions(p);
      const skills = this.playSkills(p);
      const r = await this.io.ask(
        p.id,
        {
          kind: 'play',
          options,
          skills,
          title: `你的出牌阶段${options.length === 0 && skills.length === 0 ? '（无牌可出）' : ''}`,
        },
        { option: 'end' },
        120000,
      );
      if (this.over || !p.alive) return;
      if (!r.option || r.option === 'end' || r.pass) return;

      if (r.option.startsWith('skill:')) {
        await this.usePlaySkill(p, r.option.slice(6));
        continue;
      }

      const cardId = r.cards?.[0];
      const asName = r.asName ?? r.option;
      const opt = options.find((o) => o.cardId === cardId && o.asName === asName);
      if (!opt) {
        this.log('无效的出牌，请重新选择', 'system');
        continue;
      }
      const targetIds = (r.targets ?? []).filter((id) => opt.targets.includes(id)).slice(0, opt.maxTargets);
      let targets: PlayerState[];
      if (opt.targets.length === 0) {
        targets = [];
      } else if (opt.targets.length === 1 && opt.targets[0] === p.id) {
        targets = [p];
      } else {
        if (targetIds.length === 0) {
          this.log('需要选择目标', 'system');
          continue;
        }
        targets = targetIds.map((id) => this.player(id));
      }
      const card = p.hand.find((c) => c.id === cardId);
      if (!card) continue;
      await this.useCard(p, [card], asName, targets);
    }
  }

  private async discardPhase(p: PlayerState): Promise<void> {
    this.phase = 'discard';
    this.io.update();
    if (hasSkill(p, '克己') && p.flags.shaUsed === 0 && !p.flags.shaPlayed) {
      this.log(`${p.name} 发动【克己】，跳过弃牌阶段`, 'skill');
      this.emit({ t: 'skill', playerId: p.id, name: '克己' });
      return;
    }
    const excess = p.hand.length - Math.max(0, p.hp);
    if (excess <= 0) return;
    const n = Math.min(excess, p.hand.length);
    const r = await this.io.ask(
      p.id,
      {
        kind: 'cards',
        cards: [...p.hand],
        min: n,
        max: n,
        allowPass: false,
        title: `弃牌阶段：请弃置 ${n} 张手牌`,
      },
      { cards: p.hand.slice(0, n).map((c) => c.id) },
      60000,
    );
    const ids = new Set((r.cards ?? []).slice(0, n));
    let discarded = 0;
    const out: Card[] = [];
    for (const c of [...p.hand]) {
      if (ids.has(c.id)) {
        this.takeHandCard(p, c);
        this.discardCard(c);
        out.push(c);
        discarded++;
      }
    }
    if (discarded < n) {
      for (const c of [...p.hand]) {
        if (discarded >= n) break;
        this.takeHandCard(p, c);
        this.discardCard(c);
        out.push(c);
        discarded++;
      }
    }
    this.log(`${p.name} 弃置了 ${discarded} 张牌`);
    if (out.length) this.emit({ t: 'discard', playerId: p.id, cards: out });
  }

  private async endPhase(p: PlayerState): Promise<void> {
    this.phase = 'end';
    this.io.update();
    if (hasSkill(p, '闭月')) {
      this.drawCards(p, 1);
      this.log(`${p.name} 发动【闭月】摸一张牌`, 'skill');
      this.emit({ t: 'skill', playerId: p.id, name: '闭月' });
    }
  }

  // ───────────────────────────── 出牌选项 ─────────────────────────────

  private canUseSha(p: PlayerState): boolean {
    if (hasSkill(p, '咆哮')) return true;
    if (p.equips.weapon?.name === '诸葛连弩') return true;
    return p.flags.shaUsed < 1;
  }

  private targetsFor(p: PlayerState, asName: string): string[] {
    const others = this.players.filter((x) => x.alive && x !== p);
    switch (asName) {
      case '杀': {
        if (!this.canUseSha(p)) return [];
        return others
          .filter((t) => this.inAttackRange(p, t))
          .filter((t) => !(hasSkill(t, '空城') && t.hand.length === 0))
          .map((t) => t.id);
      }
      case '决斗':
        return others.filter((t) => !(hasSkill(t, '空城') && t.hand.length === 0)).map((t) => t.id);
      case '过河拆桥':
        return others.filter((t) => this.hasAnyCard(t)).map((t) => t.id);
      case '顺手牵羊':
        return others
          .filter((t) => this.hasAnyCard(t))
          .filter((t) => !hasSkill(t, '谦逊'))
          .filter((t) => hasSkill(p, '奇才') || this.distance(p, t) <= 1)
          .map((t) => t.id);
      case '乐不思蜀':
        return others
          .filter((t) => !hasSkill(t, '谦逊'))
          .filter((t) => !t.judgeZone.some((c) => c.name === '乐不思蜀'))
          .map((t) => t.id);
      case '借刀杀人':
        return others.filter((t) => !!t.equips.weapon && this.players.some((v) => v.alive && v !== t && this.inAttackRange(t, v))).map((t) => t.id);
      case '桃':
        return p.hp < p.maxHp ? [p.id] : [];
      default:
        if (asName === '闪电') return p.judgeZone.some((c) => c.name === '闪电') ? [] : [p.id];
        if (EQUIP_NAMES.has(asName)) return [p.id];
        return [];
    }
  }

  private hasAnyCard(p: PlayerState): boolean {
    return p.hand.length > 0 || SLOTS.some((s) => !!p.equips[s]) || p.judgeZone.length > 0;
  }

  private playOptions(p: PlayerState): PlayOption[] {
    const out: PlayOption[] = [];
    const NO_TARGET = new Set(['无中生有', '五谷丰登', '桃园结义', '万箭齐发', '南蛮入侵']);
    const NEED_TARGET = new Set(['杀', '决斗', '过河拆桥', '顺手牵羊', '乐不思蜀', '借刀杀人']);
    const push = (card: Card, asName: string, label: string) => {
      const targets = this.targetsFor(p, asName);
      if (NEED_TARGET.has(asName) && targets.length === 0) return;
      if (!NO_TARGET.has(asName) && targets.length === 0) return;
      let maxTargets = 1;
      if (asName === '杀') {
        const fangtian = p.equips.weapon?.name === '方天画戟' && p.hand.length === 1;
        maxTargets = fangtian ? Math.min(3, targets.length) : 1;
      }
      out.push({ cardId: card.id, asName, label, targets, maxTargets });
    };

    for (const card of p.hand) {
      if (card.name === '杀') {
        if (this.canUseSha(p)) push(card, '杀', '使用杀');
      } else if (card.name === '桃') {
        if (p.hp < p.maxHp) push(card, '桃', '使用桃');
      } else if (card.name === '闪') {
        // 只有龙胆能在出牌阶段主动用
      } else if (EQUIP_NAMES.has(card.name)) {
        push(card, card.name, '装备');
      } else if (card.name === '无懈可击') {
        // 只能响应
      } else if (card.name === '闪电' || card.name === '乐不思蜀') {
        push(card, card.name, card.name === '闪电' ? '放置闪电' : '使用乐不思蜀');
      } else {
        push(card, card.name, `使用${card.name}`);
      }

      // ── 技能转化 ──
      if (card.name !== '杀' && hasSkill(p, '武圣') && cardColor(card) === 'red') {
        if (this.canUseSha(p) && this.targetsFor(p, '杀').length > 0) {
          out.push({
            cardId: card.id,
            asName: '杀',
            label: '武圣：当杀使用',
            targets: this.targetsFor(p, '杀'),
            maxTargets: p.equips.weapon?.name === '方天画戟' && p.hand.length === 1 ? Math.min(3, this.targetsFor(p, '杀').length) : 1,
          });
        }
      }
      if (card.name === '闪' && hasSkill(p, '龙胆') && this.canUseSha(p)) {
        const targets = this.targetsFor(p, '杀');
        if (targets.length > 0) out.push({ cardId: card.id, asName: '杀', label: '龙胆：闪当杀', targets, maxTargets: 1 });
      }
      if (card.name !== '过河拆桥' && hasSkill(p, '奇袭') && cardColor(card) === 'black') {
        const targets = this.targetsFor(p, '过河拆桥');
        if (targets.length > 0) out.push({ cardId: card.id, asName: '过河拆桥', label: '奇袭：当拆使用', targets, maxTargets: 1 });
      }
      if (card.name !== '乐不思蜀' && hasSkill(p, '国色') && card.suit === 'diamond') {
        const targets = this.targetsFor(p, '乐不思蜀');
        if (targets.length > 0) out.push({ cardId: card.id, asName: '乐不思蜀', label: '国色：当乐使用', targets, maxTargets: 1 });
      }
    }
    // 同一张牌可能既有原生也有转化，保留全部由界面区分
    return out;
  }

  private playSkills(p: PlayerState): SkillOption[] {
    const s: SkillOption[] = [];
    if (hasSkill(p, '制衡') && !p.flags.zhiheng) s.push({ value: 'skill:zhiheng', label: '制衡', desc: '弃置任意张牌，摸等量的牌' });
    if (hasSkill(p, '苦肉')) s.push({ value: 'skill:kuruo', label: '苦肉', desc: '失去 1 点体力，摸两张牌' });
    if (hasSkill(p, '反间') && !p.flags.fanjian && p.hand.length > 0 && this.players.some((x) => x.alive && x !== p))
      s.push({ value: 'skill:fanjian', label: '反间', desc: '令一名角色猜花色，猜错受到 1 点伤害' });
    if (hasSkill(p, '离间') && !p.flags.lijian && p.hand.length > 0 && this.players.filter((x) => x.alive && x !== p && !isFemale(x)).length >= 2)
      s.push({ value: 'skill:lijian', label: '离间', desc: '弃一张牌，令两名男性角色决斗' });
    if (hasSkill(p, '结姻') && !p.flags.jieyin && p.hand.length >= 2 && this.players.some((x) => x.alive && !isFemale(x) && x.hp < x.maxHp))
      s.push({ value: 'skill:jieyin', label: '结姻', desc: '弃两张手牌，你与一名受伤男性各回复 1 点体力' });
    if (hasSkill(p, '青囊') && !p.flags.qingnang && p.hand.length > 0)
      s.push({ value: 'skill:qingnang', label: '青囊', desc: '弃一张手牌，令一名角色回复 1 点体力' });
    if (hasSkill(p, '仁德') && p.hand.length > 0)
      s.push({ value: 'skill:rende', label: '仁德', desc: '将手牌交给其他角色，累计两张可回复 1 点体力' });
    if (p.equips.weapon?.name === '丈八蛇矛' && p.hand.length >= 2 && this.canUseSha(p) && this.targetsFor(p, '杀').length > 0)
      s.push({ value: 'skill:zhangba', label: '丈八蛇矛', desc: '两张手牌当杀使用' });
    return s;
  }

  private async usePlaySkill(p: PlayerState, key: string): Promise<void> {
    const SKILL_LABEL: Record<string, string> = {
      zhiheng: '制衡',
      kuruo: '苦肉',
      fanjian: '反间',
      lijian: '离间',
      jieyin: '结姻',
      qingnang: '青囊',
      rende: '仁德',
      zhangba: '丈八蛇矛',
    };
    if (SKILL_LABEL[key]) this.emit({ t: 'skill', playerId: p.id, name: SKILL_LABEL[key] });
    switch (key) {
      case 'zhiheng': {
        const all = [...p.hand, ...SLOTS.map((s) => p.equips[s]).filter((c): c is Card => !!c)];
        const r = await this.io.ask(
          p.id,
          { kind: 'cards', cards: all, min: 1, max: all.length, allowPass: true, title: '制衡：选择要弃置的牌' },
          { pass: true },
          60000,
        );
        const ids = new Set(r.cards ?? []);
        const chosen = all.filter((c) => ids.has(c.id));
        if (chosen.length === 0) return;
        for (const c of chosen) {
          this.removeCard(p, c);
          this.discardCard(c);
        }
        p.flags.zhiheng = true;
        this.emit({ t: 'discard', playerId: p.id, cards: chosen });
        this.drawCards(p, chosen.length);
        this.log(`${p.name} 发动【制衡】，弃置 ${chosen.length} 张牌并摸牌`, 'skill');
        return;
      }
      case 'kuruo': {
        this.log(`${p.name} 发动【苦肉】`, 'skill');
        await this.loseHp(p, 1);
        if (!p.alive) return;
        this.drawCards(p, 2);
        return;
      }
      case 'fanjian': {
        const targetIds = this.players.filter((x) => x.alive && x !== p).map((x) => x.id);
        const tRes = await this.io.ask(
          p.id,
          { kind: 'targets', targets: targetIds, min: 1, max: 1, allowPass: true, title: '反间：选择一名角色' },
          { pass: true },
          60000,
        );
        const tid = tRes.targets?.[0];
        if (!tid) return;
        const target = this.player(tid);
        const suitRes = await this.io.ask(
          target.id,
          {
            kind: 'option',
            options: [
              { value: 'spade', label: '黑桃' },
              { value: 'heart', label: '红桃' },
              { value: 'club', label: '梅花' },
              { value: 'diamond', label: '方块' },
            ],
            allowPass: false,
            title: '反间：请选择一种花色',
          },
          { option: 'spade' },
          45000,
        );
        const picked = suitRes.option ?? 'spade';
        const cRes = await this.io.ask(
          p.id,
          { kind: 'cards', cards: [...p.hand], min: 1, max: 1, allowPass: false, title: '反间：选择交给对方的一张手牌' },
          { cards: p.hand.slice(0, 1).map((c) => c.id) },
          45000,
        );
        const card = p.hand.find((c) => c.id === cRes.cards?.[0]);
        if (!card) return;
        this.takeHandCard(p, card);
        this.gain(target, card);
        p.flags.fanjian = true;
        this.emit({ t: 'gain', playerId: target.id, card, count: 1 });
        this.log(`${p.name} 对 ${target.name} 发动【反间】：${cardLabel(card)}（选择 ${picked}）`, 'skill');
        if (card.suit !== picked) {
          await this.damage(target, 1, p, { cardName: '反间' });
        }
        return;
      }
      case 'lijian': {
        const males = this.players.filter((x) => x.alive && x !== p && !isFemale(x));
        const tRes = await this.io.ask(
          p.id,
          {
            kind: 'targets',
            targets: males.map((x) => x.id),
            min: 2,
            max: 2,
            allowPass: true,
            title: '离间：依次选择两名男性角色（先选者向后者发起决斗）',
          },
          { pass: true },
          60000,
        );
        const [aId, bId] = tRes.targets ?? [];
        if (!aId || !bId) return;
        const cRes = await this.io.ask(
          p.id,
          { kind: 'cards', cards: [...p.hand], min: 1, max: 1, allowPass: false, title: '离间：弃置一张手牌' },
          { cards: p.hand.slice(0, 1).map((c) => c.id) },
          45000,
        );
        const card = p.hand.find((c) => c.id === cRes.cards?.[0]);
        if (!card) return;
        this.takeHandCard(p, card);
        this.discardCard(card);
        p.flags.lijian = true;
        const a = this.player(aId);
        const b = this.player(bId);
        this.log(`${p.name} 发动【离间】，${a.name} 与 ${b.name} 决斗`, 'skill');
        await this.resolveDuel(a, b, undefined);
        return;
      }
      case 'jieyin': {
        const r = await this.io.ask(
          p.id,
          { kind: 'cards', cards: [...p.hand], min: 2, max: 2, allowPass: true, title: '结姻：弃置两张手牌' },
          { pass: true },
          60000,
        );
        if ((r.cards ?? []).length < 2) return;
        const tRes = await this.io.ask(
          p.id,
          {
            kind: 'targets',
            targets: this.players.filter((x) => x.alive && !isFemale(x) && x.hp < x.maxHp).map((x) => x.id),
            min: 1,
            max: 1,
            allowPass: true,
            title: '结姻：选择一名已受伤的男性角色',
          },
          { pass: true },
          60000,
        );
        const tid = tRes.targets?.[0];
        if (!tid) return;
        for (const id of r.cards!.slice(0, 2)) {
          const c = p.hand.find((x) => x.id === id);
          if (c) {
            this.takeHandCard(p, c);
            this.discardCard(c);
            this.emit({ t: 'discard', playerId: p.id, cards: [c] });
          }
        }
        p.flags.jieyin = true;
        this.log(`${p.name} 发动【结姻】`, 'skill');
        this.heal(p, 1);
        this.heal(this.player(tid), 1);
        return;
      }
      case 'qingnang': {
        const r = await this.io.ask(
          p.id,
          { kind: 'cards', cards: [...p.hand], min: 1, max: 1, allowPass: true, title: '青囊：弃置一张手牌' },
          { pass: true },
          60000,
        );
        const card = p.hand.find((c) => c.id === r.cards?.[0]);
        if (!card) return;
        const tRes = await this.io.ask(
          p.id,
          {
            kind: 'targets',
            targets: this.players.filter((x) => x.alive && x.hp < x.maxHp).map((x) => x.id),
            min: 1,
            max: 1,
            allowPass: true,
            title: '青囊：选择回复体力的角色',
          },
          { pass: true },
          60000,
        );
        const tid = tRes.targets?.[0];
        if (!tid) return;
        this.takeHandCard(p, card);
        this.discardCard(card);
        this.emit({ t: 'discard', playerId: p.id, cards: [card] });
        p.flags.qingnang = true;
        this.log(`${p.name} 发动【青囊】`, 'skill');
        this.heal(this.player(tid), 1);
        return;
      }
      case 'rende': {
        const r = await this.io.ask(
          p.id,
          { kind: 'cards', cards: [...p.hand], min: 1, max: p.hand.length, allowPass: true, title: '仁德：选择要交给其他角色的手牌' },
          { pass: true },
          60000,
        );
        const cards = p.hand.filter((c) => (r.cards ?? []).includes(c.id));
        if (cards.length === 0) return;
        const tRes = await this.io.ask(
          p.id,
          {
            kind: 'targets',
            targets: this.players.filter((x) => x.alive && x !== p).map((x) => x.id),
            min: 1,
            max: 1,
            allowPass: true,
            title: '仁德：选择获得这些牌的角色',
          },
          { pass: true },
          60000,
        );
        const tid = tRes.targets?.[0];
        if (!tid) return;
        const target = this.player(tid);
        for (const c of cards) {
          this.takeHandCard(p, c);
          this.gain(target, c);
        }
        p.flags.rendeGiven += cards.length;
        this.log(`${p.name} 发动【仁德】，交给 ${target.name} ${cards.length} 张牌`, 'skill');
        if (p.flags.rendeGiven >= 2 && !p.flags.rendeHealed) {
          p.flags.rendeHealed = true;
          this.heal(p, 1);
        }
        return;
      }
      case 'zhangba': {
        const r = await this.io.ask(
          p.id,
          { kind: 'cards', cards: [...p.hand], min: 2, max: 2, allowPass: true, title: '丈八蛇矛：选择两张手牌当杀' },
          { pass: true },
          60000,
        );
        const cards = p.hand.filter((c) => (r.cards ?? []).includes(c.id));
        if (cards.length < 2) return;
        const targets = this.targetsFor(p, '杀');
        const tRes = await this.io.ask(
          p.id,
          { kind: 'targets', targets, min: 1, max: 1, allowPass: true, title: '丈八蛇矛：选择杀的目标' },
          { pass: true },
          60000,
        );
        const tid = tRes.targets?.[0];
        if (!tid) return;
        for (const c of cards) this.takeHandCard(p, c);
        p.flags.shaUsed += 1;
        this.log(`${p.name} 发动【丈八蛇矛】，将两张手牌当【杀】使用`, 'skill');
        this.emit({ t: 'play', playerId: p.id, name: '杀', card: cards[0], targets: [tid] });
        await this.resolveSha(p, cards, '杀', [this.player(tid)]);
        for (const c of cards) {
          if (!this.cardInPlay(c)) this.discardCard(c);
        }
        return;
      }
    }
  }

  // ───────────────────────────── 使用牌 ─────────────────────────────

  private async useCard(user: PlayerState, cards: Card[], asName: string, targets: PlayerState[]): Promise<void> {
    for (const c of cards) this.takeHandCard(user, c);
    const main = cards[0];
    const targetText = targets.length ? ` → ${targets.map((t) => t.name).join('、')}` : '';
    this.log(`${user.name} 使用【${asName}】${targetText}`, 'info');
    if (!EQUIP_NAMES.has(asName)) {
      this.emit({ t: 'play', playerId: user.id, name: asName, card: main, targets: targets.map((t) => t.id) });
    }

    // 集智：使用非延时锦囊时摸一张
    if (TRICK_NAMES.has(asName) && hasSkill(user, '集智')) {
      this.drawCards(user, 1);
      this.log(`${user.name} 发动【集智】摸一张牌`, 'skill');
      this.emit({ t: 'skill', playerId: user.id, name: '集智' });
    }

    const used = [...cards];
    switch (asName) {
      case '杀':
        user.flags.shaUsed += 1;
        await this.resolveSha(user, used, asName, targets);
        break;
      case '桃': {
        const target = targets[0] ?? user;
        this.heal(target, 1, user, { fromPeach: true });
        break;
      }
      case '决斗': {
        const target = targets[0];
        if (target && !(await this.nullifyTarget(user, asName, target))) await this.resolveDuel(user, target, main);
        break;
      }
      case '过河拆桥': {
        const target = targets[0];
        if (target && !(await this.nullifyTarget(user, asName, target))) {
          const pick = await this.pickCardFrom(user, [target.id], `过河拆桥：选择 ${target.name} 的一张牌弃置`);
          if (pick) {
            this.removeCard(pick.owner, pick.card);
            this.discardCard(pick.card);
            this.log(`${user.name} 弃置了 ${pick.owner.name} 的 ${cardLabel(pick.card)}`, 'info');
            this.emit({ t: 'discard', playerId: pick.owner.id, cards: [pick.card] });
          }
        }
        break;
      }
      case '顺手牵羊': {
        const target = targets[0];
        if (target && !(await this.nullifyTarget(user, asName, target))) {
          const pick = await this.pickCardFrom(user, [target.id], `顺手牵羊：选择 ${target.name} 的一张牌获得`);
          if (pick) {
            this.removeCard(pick.owner, pick.card);
            this.gain(user, pick.card);
            this.log(`${user.name} 获得 ${pick.owner.name} 的一张牌`, 'info');
            this.emit({ t: 'gain', playerId: user.id, card: pick.fromHand ? undefined : pick.card, count: 1 });
          }
        }
        break;
      }
      case '万箭齐发': {
        for (const t of this.aliveInOrderFrom(user).filter((x) => x !== user)) {
          if (!t.alive || this.over) continue;
          if (await this.nullifyTarget(user, asName, t)) continue;
          const ok = await this.provideCard(t, '闪', { reason: '响应万箭齐发', source: user, sourceCard: main });
          if (!ok) {
            await this.damage(t, 1, user, { cardName: '万箭齐发', card: main, usedCards: used });
          } else {
            this.log(`${t.name} 打出【闪】`, 'info');
          }
        }
        break;
      }
      case '南蛮入侵': {
        for (const t of this.aliveInOrderFrom(user).filter((x) => x !== user)) {
          if (!t.alive || this.over) continue;
          if (await this.nullifyTarget(user, asName, t)) continue;
          const ok = await this.provideCard(t, '杀', { reason: '响应南蛮入侵', source: user, sourceCard: main });
          if (!ok) {
            await this.damage(t, 1, user, { cardName: '南蛮入侵', card: main, usedCards: used });
          } else {
            this.log(`${t.name} 打出【杀】`, 'info');
          }
        }
        break;
      }
      case '桃园结义': {
        for (const t of this.aliveInOrderFrom(user)) {
          if (!t.alive || t.hp >= t.maxHp) continue;
          if (await this.nullifyTarget(user, asName, t)) continue;
          this.heal(t, 1, user);
        }
        break;
      }
      case '五谷丰登': {
        const n = Math.min(this.alive().length, this.drawPile.length);
        const pool = this.drawPile.splice(0, n);
        this.log(`五谷丰登亮出：${pool.map((c) => cardLabel(c)).join('、')}`, 'info');
        for (const t of this.aliveInOrderFrom(user)) {
          if (!t.alive || pool.length === 0) continue;
          if (await this.nullifyTarget(user, asName, t)) continue;
          const r = await this.io.ask(
            t.id,
            {
              kind: 'pickCard',
              players: [{ id: '__pool', name: '五谷丰登', handCount: 0, cards: [...pool] }],
              allowPass: false,
              title: '五谷丰登：选择一张牌获得',
            },
            { pick: { playerId: '__pool', cardId: pool[0]?.id } },
            45000,
          );
          const idx = pool.findIndex((c) => c.id === r.pick?.cardId);
          const card = pool.splice(idx >= 0 ? idx : 0, 1)[0];
          if (card) {
            this.gain(t, card);
            this.emit({ t: 'gain', playerId: t.id, card, count: 1 });
            this.log(`${t.name} 获得 ${cardLabel(card)}`, 'info');
          }
        }
        for (const c of pool) this.discardCard(c);
        break;
      }
      case '无中生有':
        if (!(await this.nullifyTarget(user, asName, user))) this.drawCards(user, 2);
        break;
      case '借刀杀人': {
        const holder = targets[0];
        if (holder && !(await this.nullifyTarget(user, asName, holder)) && holder.equips.weapon) {
          const victims = this.players.filter(
            (x) => x.alive && x !== holder && this.inAttackRange(holder, x) && !(hasSkill(x, '空城') && x.hand.length === 0),
          );
          if (victims.length > 0) {
            const vr = await this.io.ask(
              user.id,
              {
                kind: 'targets',
                targets: victims.map((v) => v.id),
                min: 1,
                max: 1,
                allowPass: false,
                title: `借刀杀人：选择 ${holder.name} 要杀的目标`,
              },
              { targets: [victims[0].id] },
              45000,
            );
            const victim = this.player(vr.targets?.[0] ?? victims[0].id);
            const ok = await this.provideCard(holder, '杀', {
              reason: `借刀杀人（对 ${victim.name}）`,
              source: user,
              sourceCard: main,
              keepCard: true,
            });
            if (ok && ok.length > 0) {
              const usedCard = ok[0];
              for (const extra of ok.slice(1)) this.discardCard(extra);
              this.log(`${holder.name} 使用【杀】 → ${victim.name}（借刀杀人）`, 'info');
              this.emit({ t: 'play', playerId: holder.id, name: '杀', card: usedCard, targets: [victim.id] });
              await this.resolveSha(holder, [usedCard], '杀', [victim]);
              if (!this.cardInPlay(usedCard)) this.discardCard(usedCard);
            } else {
              const w = holder.equips.weapon;
              if (w) {
                this.removeCard(holder, w);
                this.gain(user, w);
                this.emit({ t: 'gain', playerId: user.id, card: w, count: 1 });
                this.log(`${holder.name} 未出杀，${user.name} 获得其武器 ${cardLabel(w)}`, 'info');
              }
            }
          }
        }
        break;
      }
      case '乐不思蜀':
      case '闪电': {
        const target = targets[0] ?? user;
        for (const old of target.judgeZone.filter((c) => c.name === asName)) {
          this.removeJudgeCard(target, old);
          this.discardCard(old);
        }
        target.judgeZone.push(main);
        this.log(`【${asName}】置于 ${target.name} 的判定区`, 'info');
        return; // 牌已不在弃牌堆
      }
      default: {
        if (EQUIP_NAMES.has(asName)) {
          this.equip(user, main);
          return;
        }
      }
    }

    for (const c of cards) {
      if (!this.cardInPlay(c)) this.discardCard(c);
    }
  }

  private cardInPlay(card: Card): boolean {
    return this.players.some(
      (p) => p.hand.includes(card) || SLOTS.some((s) => p.equips[s] === card) || p.judgeZone.includes(card),
    );
  }

  private async resolveSha(user: PlayerState, cards: Card[], asName: string, targets: PlayerState[]): Promise<void> {
    for (const t of targets) {
      if (!t.alive || this.over) continue;
      await this.shaAgainst(user, cards, t, 0);
    }
  }

  private async shaAgainst(user: PlayerState, cards: Card[], target: PlayerState, depth: number): Promise<void> {
    if (!target.alive || this.over || depth > 3) return;
    const main = cards[0];
    const weapon = user.equips.weapon?.name;
    const ignoreArmor = weapon === '青釭剑';

    // 雌雄双股剑
    if (weapon === '雌雄双股剑' && isFemale(user) !== isFemale(target)) {
      const r = await this.io.ask(
        target.id,
        {
          kind: 'option',
          options: [{ value: 'discard', label: '弃置一张手牌' }],
          allowPass: true,
          title: '雌雄双股剑：弃一张手牌，否则对方摸一张牌',
        },
        { pass: true },
        30000,
      );
      if (r.option === 'discard' && target.hand.length > 0) {
        const c = target.hand[Math.floor(Math.random() * target.hand.length)];
        this.takeHandCard(target, c);
        this.discardCard(c);
        this.emit({ t: 'discard', playerId: target.id, cards: [c] });
        this.log(`${target.name} 弃置一张手牌（雌雄双股剑）`, 'skill');
      } else {
        this.drawCards(user, 1);
        this.log(`${user.name} 因【雌雄双股剑】摸一张牌`, 'skill');
      }
    }

    // 流离
    if (hasSkill(target, '流离') && this.hasDiscardable(target)) {
      const cand = this.players.filter(
        (x) => x.alive && x !== target && x !== user && this.inAttackRange(target, x) && !(hasSkill(x, '空城') && x.hand.length === 0),
      );
      if (cand.length > 0) {
        const r = await this.io.ask(
          target.id,
          {
            kind: 'targets',
            targets: cand.map((x) => x.id),
            min: 1,
            max: 1,
            allowPass: true,
            title: '是否发动【流离】？选择此杀要转移给的角色（转移前需弃一张牌）',
          },
          { pass: true },
          30000,
        );
        if (r.targets?.length) {
          const dis = await this.io.ask(
            target.id,
            {
              kind: 'cards',
              cards: this.discardableCards(target),
              min: 1,
              max: 1,
              allowPass: true,
              title: '流离：弃置一张牌',
            },
            { pass: true },
            30000,
          );
          const c = this.discardableCards(target).find((x) => x.id === dis.cards?.[0]);
          if (c) {
            this.removeCard(target, c);
            this.discardCard(c);
            const newTarget = this.player(r.targets[0]);
            this.log(`${target.name} 发动【流离】，将杀转移给 ${newTarget.name}`, 'skill');
            this.emit({ t: 'skill', playerId: target.id, name: '流离' });
            await this.shaAgainst(user, cards, newTarget, depth + 1);
            return;
          }
        }
      }
    }

    // 铁骑
    let canDodge = true;
    if (hasSkill(user, '铁骑')) {
      this.emit({ t: 'skill', playerId: user.id, name: '铁骑' });
      const j = await this.judgeCard(user, '铁骑');
      if (j) {
        if (cardColor(j) === 'red') {
          canDodge = false;
          this.log(`${user.name} 的【铁骑】判定为红色，此杀不可被闪响应`, 'skill');
        }
        await this.finishJudge(user, j);
      }
    }

    let dodged = false;
    if (canDodge) {
      const need = hasSkill(user, '无双') ? 2 : 1;
      let ok = true;
      for (let i = 0; i < need; i++) {
        const res = await this.provideCard(target, '闪', {
          reason: `响应 ${user.name} 的杀`,
          source: user,
          sourceCard: main,
          ignoreArmor,
        });
        if (!res) {
          ok = false;
          break;
        }
      }
      if (ok) {
        dodged = true;
        this.log(`${target.name} 打出了【闪】`, 'info');
      }
    }

    if (dodged) {
      // 贯石斧
      if (weapon === '贯石斧' && this.totalCards(user) >= 2) {
        const r = await this.io.ask(
          user.id,
          {
            kind: 'option',
            options: [{ value: 'yes', label: '弃两张牌，令此杀依然生效' }],
            allowPass: true,
            title: `贯石斧：是否弃两张牌令对 ${target.name} 的杀生效？`,
          },
          { pass: true },
          30000,
        );
        if (r.option === 'yes') {
          const paid = await this.discardSome(user, 2);
          this.log(`${user.name} 发动【贯石斧】`, 'skill');
          if (paid.length) this.emit({ t: 'discard', playerId: user.id, cards: paid });
          dodged = false;
        }
      }
      // 青龙偃月刀
      if (dodged && weapon === '青龙偃月刀' && user.hand.some((c) => c.name === '杀')) {
        const r = await this.io.ask(
          user.id,
          {
            kind: 'option',
            options: [{ value: 'yes', label: '再使用一张杀' }],
            allowPass: true,
            title: `青龙偃月刀：是否对 ${target.name} 再使用一张杀？`,
          },
          { pass: true },
          30000,
        );
        if (r.option === 'yes') {
          const c = user.hand.find((x) => x.name === '杀')!;
          this.takeHandCard(user, c);
          this.log(`${user.name} 发动【青龙偃月刀】再使用一张【杀】`, 'skill');
          this.emit({ t: 'play', playerId: user.id, name: '杀', card: c, targets: [target.id] });
          await this.shaAgainst(user, [c], target, depth + 1);
          if (!this.cardInPlay(c)) this.discardCard(c);
          return;
        }
      }
      if (dodged) return;
    }

    // 寒冰剑（仁王盾抵消的杀没有伤害，不触发）
    const shieldBlocks = target.equips.armor?.name === '仁王盾' && !ignoreArmor && !!main && cardColor(main) === 'black';
    if (weapon === '寒冰剑' && !shieldBlocks && this.hasAnyCard(target)) {
      const r = await this.io.ask(
        user.id,
        {
          kind: 'option',
          options: [{ value: 'yes', label: '防止伤害，弃置目标两张牌' }],
          allowPass: true,
          title: `寒冰剑：是否防止伤害并弃置 ${target.name} 的两张牌？`,
        },
        { pass: true },
        30000,
      );
      if (r.option === 'yes') {
        const out: Card[] = [];
        for (let i = 0; i < 2; i++) {
          const pick = await this.pickCardFrom(user, [target.id], `寒冰剑：选择 ${target.name} 的一张牌弃置`);
          if (!pick) break;
          this.removeCard(pick.owner, pick.card);
          this.discardCard(pick.card);
          out.push(pick.card);
        }
        if (out.length) this.emit({ t: 'discard', playerId: target.id, cards: out });
        this.log(`${user.name} 发动【寒冰剑】`, 'skill');
        return;
      }
    }

    const dealt = await this.damage(target, 1, user, {
      cardName: '杀',
      card: main,
      usedCards: cards,
      ignoreArmor,
    });

    if (dealt > 0 && target.alive && weapon === '麒麟弓') {
      const horse = target.equips.horsePlus ?? target.equips.horseMinus;
      if (horse) {
        const r = await this.io.ask(
          user.id,
          { kind: 'option', options: [{ value: 'yes', label: `弃置 ${cardLabel(horse)}` }], allowPass: true, title: '麒麟弓：是否弃置目标的坐骑？' },
          { pass: true },
          30000,
        );
        if (r.option === 'yes') {
          this.removeCard(target, horse);
          this.discardCard(horse);
          this.emit({ t: 'discard', playerId: target.id, cards: [horse] });
          this.log(`${user.name} 发动【麒麟弓】弃置 ${cardLabel(horse)}`, 'skill');
        }
      }
    }
  }

  private async resolveDuel(user: PlayerState, target: PlayerState, card?: Card): Promise<void> {
    this.log(`${user.name} 与 ${target.name} 决斗`, 'info');
    let current = target;
    let other = user;
    for (let i = 0; i < 30 && current.alive && other.alive; i++) {
      const need = hasSkill(other, '无双') ? 2 : 1;
      let ok = true;
      for (let k = 0; k < need; k++) {
        const res = await this.provideCard(current, '杀', {
          reason: `决斗（对手 ${other.name}）`,
          source: other,
          sourceCard: card,
        });
        if (!res) {
          ok = false;
          break;
        }
        this.log(`${current.name} 打出【杀】`, 'info');
      }
      if (!ok) {
        await this.damage(current, 1, other, { cardName: '决斗', card, usedCards: card ? [card] : [] });
        return;
      }
      [current, other] = [other, current];
    }
  }

  // ───────────────────────────── 响应/计算 ─────────────────────────────

  private handCardsForResponse(p: PlayerState, asName: string, ctx: RespondContext): Card[] {
    const out: Card[] = [];
    const add = (c: Card) => {
      if (!out.some((x) => x.id === c.id)) out.push(c);
    };
    const isOwnTurn = this.currentPlayer() === p;
    for (const c of p.hand) {
      if (c.name === asName) add(c);
      if (asName === '闪') {
        if (hasSkill(p, '龙胆') && c.name === '杀') add(c);
        if (hasSkill(p, '倾国') && cardColor(c) === 'black') add(c);
      }
      if (asName === '杀') {
        if (hasSkill(p, '龙胆') && c.name === '闪') add(c);
        if (hasSkill(p, '武圣') && cardColor(c) === 'red') add(c);
      }
      if (asName === '桃') {
        if (hasSkill(p, '急救') && !isOwnTurn && cardColor(c) === 'red') add(c);
      }
    }
    void ctx;
    return out;
  }

  private responseOptions(p: PlayerState, asName: string, ctx: RespondContext): SkillOption[] {
    const out: SkillOption[] = [];
    if (asName === '闪') {
      if (p.equips.armor?.name === '八卦阵' && !ctx.ignoreArmor) {
        out.push({ value: 'bagua', label: '八卦阵', desc: '判定，若为红色则视为打出闪' });
      }
      if (hasSkill(p, '护驾') && !ctx.noLordSkill && this.players.some((x) => x.alive && x !== p && heroByKey(x.heroKey).kingdom === 'wei')) {
        out.push({ value: 'hujia', label: '护驾', desc: '令魏势力角色替你打出闪' });
      }
    }
    if (asName === '杀') {
      if (hasSkill(p, '激将') && !ctx.noLordSkill && this.players.some((x) => x.alive && x !== p && heroByKey(x.heroKey).kingdom === 'shu')) {
        out.push({ value: 'jijiang', label: '激将', desc: '令蜀势力角色替你打出杀' });
      }
      if (p.equips.weapon?.name === '丈八蛇矛' && p.hand.length >= 2) {
        out.push({ value: 'zhangba', label: '丈八蛇矛', desc: '两张手牌当杀打出' });
      }
    }
    return out;
  }

  /** 请某角色提供一张指定牌（或发动替代技能）。成功返回消耗掉的牌（八卦可为空数组），失败返回 null */
  private async provideCard(p: PlayerState, asName: string, ctx: RespondContext): Promise<Card[] | null> {
    if (!p.alive) return null;
    let candidates = this.handCardsForResponse(p, asName, ctx);
    let options = this.responseOptions(p, asName, ctx);

    for (let attempt = 0; attempt < 3; attempt++) {
      if (candidates.length === 0 && options.length === 0) return null;
      const r = await this.io.ask(
        p.id,
        {
          kind: 'respond',
          asName,
          cards: candidates,
          need: 1,
          allowPass: true,
          options,
          title: ctx.reason,
        },
        { pass: true },
        30000,
      );

      if (r.option === 'bagua') {
        const j = await this.judgeCard(p, '八卦阵');
        const red = !!j && cardColor(j) === 'red';
        await this.finishJudge(p, j);
        if (red) {
          this.log(`${p.name} 布下【八卦阵】，判定为红色，视为打出【闪】`, 'skill');
          this.emit({ t: 'skill', playerId: p.id, name: '八卦阵' });
          return [];
        }
        this.log(`${p.name} 的【八卦阵】判定失败`, 'info');
        candidates = this.handCardsForResponse(p, asName, ctx);
        options = this.responseOptions(p, asName, ctx).filter((o) => o.value !== 'bagua');
        continue;
      }

      if (r.option === 'hujia' || r.option === 'jijiang') {
        const skillName = r.option === 'hujia' ? '护驾' : '激将';
        const cardName = r.option === 'hujia' ? '闪' : '杀';
        const kingdom: Kingdom = r.option === 'hujia' ? 'wei' : 'shu';
        const helpers = this.aliveInOrderFrom(p).filter(
          (x) => x !== p && heroByKey(x.heroKey).kingdom === kingdom && this.handCardsForResponse(x, cardName, ctx).length > 0,
        );
        for (const h of helpers) {
          const got = await this.provideCard(h, cardName, { ...ctx, reason: `${skillName}：替 ${p.name} 打出【${cardName}】`, noLordSkill: true });
          if (got) {
            this.log(`${h.name} 响应【${skillName}】`, 'skill');
            return got;
          }
        }
        this.log(`${p.name} 发动【${skillName}】无人响应`, 'info');
        options = options.filter((o) => o.value !== r.option);
        continue;
      }

      if (r.option === 'zhangba') {
        const zr = await this.io.ask(
          p.id,
          { kind: 'cards', cards: [...p.hand], min: 2, max: 2, allowPass: true, title: '丈八蛇矛：选择两张手牌当杀' },
          { pass: true },
          30000,
        );
        const cards = p.hand.filter((c) => (zr.cards ?? []).includes(c.id));
        if (cards.length === 2) {
          for (const c of cards) {
            this.takeHandCard(p, c);
            if (!ctx.keepCard) this.discardCard(c);
          }
          if (this.currentPlayer() === p) p.flags.shaPlayed = true;
          this.log(`${p.name} 发动【丈八蛇矛】打出【杀】`, 'skill');
          this.emit({ t: 'respond', playerId: p.id, name: '杀', card: cards[0] });
          return cards;
        }
        continue;
      }

      const ids = r.cards ?? [];
      if (ids.length === 0) return null;
      const card = candidates.find((c) => c.id === ids[0]);
      if (!card) return null;
      this.takeHandCard(p, card);
      if (!ctx.keepCard) this.discardCard(card);
      if (asName === '杀' && this.currentPlayer() === p) p.flags.shaPlayed = true;
      const converted = card.name !== asName;
      if (converted) this.log(`${p.name} 将 ${cardLabel(card)} 当【${asName}】使用`, 'skill');
      this.emit({ t: 'respond', playerId: p.id, name: asName, card });
      return [card];
    }
    return null;
  }

  private totalCards(p: PlayerState): number {
    return p.hand.length + SLOTS.filter((s) => !!p.equips[s]).length;
  }

  private hasDiscardable(p: PlayerState): boolean {
    return this.totalCards(p) > 0;
  }

  private discardableCards(p: PlayerState): Card[] {
    return [...p.hand, ...SLOTS.map((s) => p.equips[s]).filter((c): c is Card => !!c)];
  }

  private async discardSome(p: PlayerState, n: number): Promise<Card[]> {
    const cards = this.discardableCards(p);
    if (cards.length === 0) return [];
    const r = await this.io.ask(
      p.id,
      { kind: 'cards', cards, min: Math.min(n, cards.length), max: Math.min(n, cards.length), allowPass: false, title: `请弃置 ${Math.min(n, cards.length)} 张牌` },
      { cards: cards.slice(0, n).map((c) => c.id) },
      45000,
    );
    const out: Card[] = [];
    let count = 0;
    for (const id of r.cards ?? []) {
      const c = cards.find((x) => x.id === id);
      if (!c) continue;
      this.removeCard(p, c);
      this.discardCard(c);
      out.push(c);
      count++;
      if (count >= n) break;
    }
    while (count < n) {
      const rest = this.discardableCards(p);
      if (rest.length === 0) break;
      this.removeCard(p, rest[0]);
      this.discardCard(rest[0]);
      out.push(rest[0]);
      count++;
    }
    return out;
  }

  private async pickCardFrom(
    chooser: PlayerState,
    targetIds: string[],
    title: string,
  ): Promise<{ owner: PlayerState; card: Card; fromHand: boolean } | null> {
    const targets = targetIds.map((id) => this.player(id)).filter((p) => p.alive);
    if (targets.length === 0) return null;
    const r = await this.io.ask(
      chooser.id,
      {
        kind: 'pickCard',
        players: targets.map((p) => ({
          id: p.id,
          name: p.name,
          handCount: p.hand.length,
          cards: [...SLOTS.map((s) => p.equips[s]).filter((c): c is Card => !!c), ...p.judgeZone],
        })),
        allowPass: true,
        title,
      },
      { pass: true },
      45000,
    );
    const pick = r.pick;
    if (!pick) return null;
    const owner = targets.find((p) => p.id === pick.playerId);
    if (!owner) return null;
    if (pick.hand) {
      if (owner.hand.length === 0) return null;
      const card = owner.hand[Math.floor(Math.random() * owner.hand.length)];
      return { owner, card, fromHand: true };
    }
    if (pick.cardId) {
      const card = this.visibleCards(owner).find((c) => c.id === pick.cardId);
      if (card) return { owner, card, fromHand: false };
    }
    return null;
  }

  private visibleCards(p: PlayerState): Card[] {
    return [...SLOTS.map((s) => p.equips[s]).filter((c): c is Card => !!c), ...p.judgeZone];
  }

  // ───────────────────────────── 判定 ─────────────────────────────

  private async judgeCard(p: PlayerState, reason: string): Promise<Card | null> {
    const card = this.drawTop();
    if (!card) {
      this.log('牌堆已空，无法判定', 'system');
      return null;
    }
    this.log(`${p.name} 判定（${reason}）：${cardLabel(card)}`, 'info');
    // 鬼才
    for (const holder of this.aliveInOrderFrom(p)) {
      if (!hasSkill(holder, '鬼才') || holder.hand.length === 0) continue;
      const r = await this.io.ask(
        holder.id,
        {
          kind: 'respond',
          asName: '鬼才',
          cards: [...holder.hand],
          need: 1,
          allowPass: true,
          options: [],
          title: `鬼才：是否打出一张手牌替代 ${p.name} 的判定牌（当前 ${cardLabel(card)}）？`,
        },
        { pass: true },
        30000,
      );
      const c = holder.hand.find((x) => x.id === r.cards?.[0]);
      if (c) {
        this.takeHandCard(holder, c);
        this.discardCard(card);
        this.log(`${holder.name} 发动【鬼才】，判定改为 ${cardLabel(c)}`, 'skill');
        this.emit({ t: 'judge', playerId: p.id, reason, card: c });
        return c;
      }
    }
    this.emit({ t: 'judge', playerId: p.id, reason, card });
    return card;
  }

  private async finishJudge(p: PlayerState, card: Card | null): Promise<void> {
    if (!card) return;
    if (hasSkill(p, '天妒')) {
      this.gain(p, card);
      this.log(`${p.name} 发动【天妒】获得判定牌 ${cardLabel(card)}`, 'skill');
      this.emit({ t: 'skill', playerId: p.id, name: '天妒' });
    } else {
      this.discardCard(card);
    }
  }

  // ───────────────────────────── 伤害与生死 ─────────────────────────────

  /** 返回实际造成的伤害值 */
  private async damage(target: PlayerState, amount: number, source?: PlayerState, opts: DamageOptions = {}): Promise<number> {
    if (!target.alive || this.over) return 0;
    let dmg = amount;
    if (source && source.flags.naked && (opts.cardName === '杀' || opts.cardName === '决斗')) dmg += 1;

    if (!opts.ignoreArmor && target.equips.armor?.name === '仁王盾' && opts.cardName === '杀' && opts.card) {
      if (cardColor(opts.card) === 'black') {
        this.log(`【仁王盾】抵消了黑色的杀`, 'skill');
        this.emit({ t: 'note', playerId: target.id, text: '仁王盾：黑色杀无效', tone: 'skill' });
        return 0;
      }
    }

    target.hp -= dmg;
    this.log(`${target.name} 受到 ${dmg} 点伤害（${target.hp}/${target.maxHp}）`, 'damage');
    this.emit({ t: 'damage', playerId: target.id, amount: dmg, hp: target.hp, sourceId: source?.id });

    // 奸雄：获得造成伤害的牌
    if (hasSkill(target, '奸雄') && opts.card && opts.usedCards?.includes(opts.card)) {
      const idx = opts.usedCards.indexOf(opts.card);
      if (idx >= 0) {
        opts.usedCards.splice(idx, 1);
        this.gain(target, opts.card);
        this.log(`${target.name} 发动【奸雄】获得 ${cardLabel(opts.card)}`, 'skill');
        this.emit({ t: 'skill', playerId: target.id, name: '奸雄' });
      }
    }

    // 反馈：获得来源一张牌
    if (hasSkill(target, '反馈') && source && source.alive && this.hasAnyCard(source)) {
      const pick = await this.pickCardFrom(target, [source.id], '反馈：选择获得伤害来源的一张牌');
      if (pick) {
        this.removeCard(pick.owner, pick.card);
        this.gain(target, pick.card);
        this.log(`${target.name} 发动【反馈】获得 ${pick.owner.name} 的一张牌`, 'skill');
        this.emit({ t: 'gain', playerId: target.id, card: pick.fromHand ? undefined : pick.card, count: 1 });
        this.emit({ t: 'skill', playerId: target.id, name: '反馈' });
      }
    }

    // 刚烈
    if (hasSkill(target, '刚烈') && source && source.alive) {
      this.emit({ t: 'skill', playerId: target.id, name: '刚烈' });
      const j = await this.judgeCard(target, '刚烈');
      const heart = j?.suit === 'heart';
      await this.finishJudge(target, j);
      if (!heart) {
        const canDiscard = source.hand.length >= 2;
        const r = await this.io.ask(
          source.id,
          {
            kind: 'option',
            options: canDiscard ? [{ value: 'discard', label: '弃置两张手牌' }] : [],
            allowPass: true,
            title: `刚烈：弃两张手牌，否则受到 1 点伤害`,
          },
          { pass: true },
          30000,
        );
        if (r.option === 'discard' && canDiscard) {
          const paid = await this.discardSome(source, 2);
          if (paid.length) this.emit({ t: 'discard', playerId: source.id, cards: paid });
          this.log(`${source.name} 弃置两张手牌（刚烈）`, 'skill');
        } else {
          await this.damage(source, 1, target, { cardName: '刚烈' });
        }
      }
    }

    // 遗计
    if (hasSkill(target, '遗计')) {
      this.drawCards(target, 2);
      this.log(`${target.name} 发动【遗计】摸两张牌`, 'skill');
      this.emit({ t: 'skill', playerId: target.id, name: '遗计' });
      for (const c of [...target.hand].slice(-2)) {
        if (!target.hand.includes(c)) continue;
        const r = await this.io.ask(
          target.id,
          {
            kind: 'targets',
            targets: this.players.filter((x) => x.alive).map((x) => x.id),
            min: 1,
            max: 1,
            allowPass: true,
            title: `遗计：是否将 ${cardLabel(c)} 交给一名角色？（不选则保留）`,
          },
          { pass: true },
          45000,
        );
        const tid = r.targets?.[0];
        if (tid) {
          const t = this.player(tid);
          this.takeHandCard(target, c);
          this.gain(t, c);
          this.log(`遗计：${target.name} 将一张牌交给 ${t.name}`, 'skill');
        }
      }
    }

    if (target.hp <= 0) {
      await this.dying(target, source);
    }
    this.io.update();
    return dmg;
  }

  private async dying(p: PlayerState, source?: PlayerState): Promise<void> {
    if (!p.alive) return;
    this.log(`${p.name} 进入濒死状态，需要 ${1 - p.hp} 张桃`, 'damage');
    this.emit({ t: 'dying', playerId: p.id });
    for (let guard = 0; guard < 12 && p.hp <= 0 && p.alive; guard++) {
      let saved = false;
      for (const helper of this.aliveInOrderFrom(this.currentPlayer())) {
        if (!p.alive) break;
        const res = await this.provideCard(helper, '桃', {
          reason: `${p.name} 濒死，是否使用桃？`,
          source: helper,
          target: p,
        });
        if (res) {
          this.log(`${helper.name} 使用【桃】救 ${p.name}`, 'heal');
          this.heal(p, 1, helper, { fromPeach: true });
          saved = true;
          break;
        }
      }
      if (!saved) break;
    }
    if (p.hp <= 0) {
      await this.kill(p, source);
    }
  }

  private async kill(p: PlayerState, killer?: PlayerState): Promise<void> {
    if (!p.alive) return;
    p.alive = false;
    p.identityRevealed = true;
    this.log(`${p.name} 阵亡，身份是【${IDENTITY_LABEL[p.identity]}】`, 'system');
    this.emit({ t: 'death', playerId: p.id, identity: p.identity });
    const id = p.identity;

    for (const c of [...p.hand, ...SLOTS.map((s) => p.equips[s]).filter((x): x is Card => !!x), ...p.judgeZone]) {
      this.removeCard(p, c);
      this.discardCard(c);
    }
    if (id === 'rebel' && killer && killer.alive && killer !== p) {
      this.drawCards(killer, 3);
      this.log(`${killer.name} 击杀反贼，摸三张牌`, 'system');
    }
    if (id === 'loyalist' && killer && killer.identity === 'lord' && killer.alive) {
      for (const c of [...killer.hand, ...SLOTS.map((s) => killer.equips[s]).filter((x): x is Card => !!x)]) {
        this.removeCard(killer, c);
        this.discardCard(c);
      }
      this.log(`主公 ${killer.name} 误杀忠臣，弃置所有牌`, 'system');
    }
    this.checkWin();
    this.io.update();
  }

  private checkWin(): void {
    if (this.winner) return;
    const lord = this.players.find((p) => p.identity === 'lord');
    if (!lord) return;
    const alive = this.alive();
    if (!lord.alive) {
      if (alive.length === 1 && alive[0].identity === 'traitor') {
        this.winner = { text: '内奸获胜！', winners: [alive[0].id] };
      } else {
        this.winner = { text: '反贼获胜！', winners: alive.filter((p) => p.identity === 'rebel').map((p) => p.id) };
      }
      this.over = true;
      this.io.update();
      return;
    }
    if (!alive.some((p) => p.identity === 'rebel' || p.identity === 'traitor')) {
      this.winner = {
        text: '主公与忠臣获胜！',
        winners: alive.filter((p) => p.identity === 'lord' || p.identity === 'loyalist').map((p) => p.id),
      };
      this.over = true;
      this.io.update();
    }
  }

  private heal(target: PlayerState, amount: number, source?: PlayerState, opts: { fromPeach?: boolean } = {}): void {
    if (!target.alive) return;
    let n = amount;
    if (opts.fromPeach && source && hasSkill(target, '救援') && heroByKey(source.heroKey).kingdom === 'wu') n += 1;
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + n);
    if (target.hp !== before) {
      this.log(`${target.name} 回复 ${target.hp - before} 点体力（${target.hp}/${target.maxHp}）`, 'heal');
      this.emit({ t: 'heal', playerId: target.id, amount: target.hp - before, hp: target.hp });
    }
  }

  private async loseHp(p: PlayerState, amount: number): Promise<void> {
    if (!p.alive) return;
    p.hp -= amount;
    this.log(`${p.name} 失去 ${amount} 点体力（${p.hp}/${p.maxHp}）`, 'damage');
    this.emit({ t: 'damage', playerId: p.id, amount, hp: p.hp, loseHp: true });
    if (p.hp <= 0) await this.dying(p);
  }

  // ───────────────────────────── 无懈可击 ─────────────────────────────

  /** 在锦囊对单个目标结算前开无懈可击窗口；返回 true 表示该目标的效果被抵消 */
  private async nullifyTarget(user: PlayerState, cardName: string, target: PlayerState): Promise<boolean> {
    if (!(await this.wuxieWindow(user, `【${cardName}】→ ${target.name}`, { skipUserWhileLive: true }))) return false;
    this.log(`【${cardName}】对 ${target.name} 的效果被无懈可击抵消`, 'skill');
    this.emit({ t: 'note', text: `【${cardName}】对 ${target.name} 的效果被无懈可击抵消`, tone: 'skill' });
    return true;
  }

  private async wuxieWindow(user: PlayerState, label: string, opts: { skipUserWhileLive?: boolean } = {}): Promise<boolean> {
    let nullified = false;
    let lastResponder: string | null = null;
    for (let guard = 0; guard < 8; guard++) {
      let responder: PlayerState | null = null;
      for (const p of this.aliveInOrderFrom(user)) {
        // 自己打出的锦囊，在还没被无懈时不可能有人（包括自己）去无懈它；
        // 但被无懈后，自己可以再用无懈可击反制，所以只在“锦囊仍生效”时跳过使用者。
        if (opts.skipUserWhileLive && !nullified && p.id === user.id) continue;
        // 刚打出无懈的人不会再去无懈自己刚打出的那张
        if (lastResponder === p.id) continue;
        const cards = p.hand.filter((c) => c.name === '无懈可击');
        if (cards.length === 0) continue;
        const r = await this.io.ask(
          p.id,
          {
            kind: 'respond',
            asName: '无懈可击',
            cards,
            need: 1,
            allowPass: true,
            options: [],
            title: `${label}${nullified ? '（已被无懈，可再次无懈）' : ''}，是否使用无懈可击？`,
          },
          { pass: true },
          20000,
        );
        const card = cards.find((c) => c.id === r.cards?.[0]);
        if (card) {
          this.takeHandCard(p, card);
          this.discardCard(card);
          this.emit({ t: 'respond', playerId: p.id, name: '无懈可击', card });
          if (hasSkill(p, '集智')) {
            this.drawCards(p, 1);
            this.log(`${p.name} 发动【集智】摸一张牌`, 'skill');
            this.emit({ t: 'skill', playerId: p.id, name: '集智' });
          }
          responder = p;
          break;
        }
      }
      if (!responder) break;
      lastResponder = responder.id;
      nullified = !nullified;
      this.log(`${responder.name} 使用【无懈可击】`, 'skill');
    }
    return nullified;
  }

  // ───────────────────────────── 牌的移动 ─────────────────────────────

  private drawTop(): Card | null {
    if (this.drawPile.length === 0) {
      if (this.discardPile.length === 0) return null;
      this.drawPile = shuffle(this.discardPile);
      this.discardPile = [];
      this.log('牌堆已用完，弃牌堆洗入牌堆', 'system');
    }
    return this.drawPile.shift() ?? null;
  }

  private drawCards(p: PlayerState, n: number, silent = false): void {
    let drawn = 0;
    for (let i = 0; i < n; i++) {
      const c = this.drawTop();
      if (!c) break;
      if (process.env.SGS_DEBUG_ZONES && this.discardPile.includes(c)) {
        console.error(`draw 时 ${c.id} ${c.name} 仍在弃牌堆`, new Error().stack);
      }
      p.hand.push(c);
      drawn++;
    }
    if (!silent && drawn > 0) this.emit({ t: 'draw', playerId: p.id, count: drawn });
  }

  private gain(p: PlayerState, card: Card): void {
    const di = this.discardPile.indexOf(card);
    if (di >= 0) {
      if (process.env.SGS_DEBUG_ZONES) console.error(`gain 时 ${card.id} ${card.name} 已在弃牌堆，已移出`, new Error().stack);
      this.discardPile.splice(di, 1);
    }
    p.hand.push(card);
  }

  private discardCard(card: Card): void {
    if (process.env.SGS_DEBUG_ZONES) {
      for (const p of this.players) {
        if (
          p.hand.some((c) => c.id === card.id) ||
          SLOTS.some((s) => p.equips[s]?.id === card.id) ||
          p.judgeZone.some((c) => c.id === card.id)
        ) {
          console.error(`discardCard 时 ${card.id} ${card.name} 仍在 ${p.name} 的区域`, new Error().stack);
        }
      }
    }
    if (!this.discardPile.includes(card)) this.discardPile.push(card);
  }

  private takeHandCard(p: PlayerState, card: Card): void {
    const i = p.hand.findIndex((c) => c.id === card.id);
    if (i < 0) return;
    p.hand.splice(i, 1);
    if (p.alive && p.hand.length === 0 && hasSkill(p, '连营')) {
      this.drawCards(p, 1);
      this.log(`${p.name} 发动【连营】摸一张牌`, 'skill');
      this.emit({ t: 'skill', playerId: p.id, name: '连营' });
    }
  }

  private onLoseEquip(p: PlayerState): void {
    if (p.alive && hasSkill(p, '枭姬')) {
      this.drawCards(p, 2);
      this.log(`${p.name} 发动【枭姬】摸两张牌`, 'skill');
      this.emit({ t: 'skill', playerId: p.id, name: '枭姬' });
    }
  }

  private removeCard(p: PlayerState, card: Card): boolean {
    const hi = p.hand.findIndex((c) => c.id === card.id);
    if (hi >= 0) {
      this.takeHandCard(p, card);
      return true;
    }
    for (const slot of SLOTS) {
      if (p.equips[slot]?.id === card.id) {
        p.equips[slot] = undefined;
        this.onLoseEquip(p);
        return true;
      }
    }
    const ji = p.judgeZone.findIndex((c) => c.id === card.id);
    if (ji >= 0) {
      p.judgeZone.splice(ji, 1);
      return true;
    }
    return false;
  }

  private removeJudgeCard(p: PlayerState, card: Card): void {
    const i = p.judgeZone.findIndex((c) => c.id === card.id);
    if (i >= 0) p.judgeZone.splice(i, 1);
  }

  private equip(p: PlayerState, card: Card): void {
    const slot = card.slot;
    if (!slot) return;
    this.emit({ t: 'equip', playerId: p.id, card });
    const old = p.equips[slot];
    if (old) {
      p.equips[slot] = undefined;
      this.discardCard(old);
      this.onLoseEquip(p);
      this.log(`${p.name} 弃置了 ${cardLabel(old)}`, 'info');
    }
    p.equips[slot] = card;
    this.log(`${p.name} 装备了 ${cardLabel(card)}`, 'info');
  }

  private handText(p: PlayerState): string {
    const hero = heroByKey(p.heroKey);
    const ident = p.identityRevealed ? `【${IDENTITY_LABEL[p.identity]}】` : '';
    return `${ident}${hero.name}（${KINGDOM_LABEL[hero.kingdom]}）体力 ${p.hp}/${p.maxHp}`;
  }

  // ───────────────────────────── 视图 ─────────────────────────────

  viewFor(viewerId: string): GameView {
    const viewer = this.players.find((p) => p.id === viewerId);
    const current = this.currentPlayer();
    const players: PlayerPublic[] = this.players.map((p) => {
      const hero = p.heroKey ? heroByKey(p.heroKey) : undefined;
      const reveal = p.id === viewerId || p.identityRevealed || p.identity === 'lord' || !!this.winner;
      return {
        id: p.id,
        name: p.name,
        seat: p.seat,
        alive: p.alive,
        connected: p.connected,
        kingdom: hero?.kingdom ?? 'qun',
        heroKey: p.heroKey || undefined,
        heroName: hero?.name,
        maxHp: p.maxHp,
        hp: p.hp,
        handCount: p.hand.length,
        equips: { ...p.equips },
        judgeZone: [...p.judgeZone],
        identity: reveal ? p.identity : undefined,
        isCurrent: current?.id === p.id,
      };
    });

    let tableMessage = '';
    if (this.winner) tableMessage = this.winner.text;
    else if (current) tableMessage = `${current.name} 的${PHASE_LABEL[this.phase]}`;

    return {
      phase: this.phase,
      round: this.round,
      currentPlayerId: current?.id,
      deckCount: this.drawPile.length,
      discardCount: this.discardPile.length,
      players,
      yourHand: viewer ? [...viewer.hand] : [],
      yourSkills: viewer?.heroKey ? heroByKey(viewer.heroKey).skills : [],
      yourIdentity: viewer?.identity,
      yourSeat: viewer?.seat ?? 0,
      log: this.logs.slice(-100),
      events: this.events.slice(-80),
      eventCursor: this.eventSeq,
      winner: this.winner,
      tableMessage,
    };
  }
}
