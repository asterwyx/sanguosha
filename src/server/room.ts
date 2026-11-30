// 房间与连接管理：负责 lobby、选将、把 Game 的 ask 下发到浏览器、超时与断线处理

import type { WebSocket } from 'ws';
import type {
  ActionResponse,
  ClientMessage,
  GameView,
  Request,
  RoomState,
  ServerMessage,
  UserProfile,
} from '../shared/protocol.js';
import { Game, type Seat } from './game.js';
import { answerBot } from './bots.js';

export interface Conn {
  id: string;
  /** 设备标识（浏览器本地生成，用来找回用户） */
  deviceId: string;
  /** 用户ID，同时也是房间里的玩家 id */
  userId: string;
  name: string;
  ws: WebSocket;
  room?: Room;
  alive: boolean;
}

interface RoomPlayer {
  id: string;
  name: string;
  ready: boolean;
  connected: boolean;
  conn?: Conn;
  isBot?: boolean;
  /** 是否启用操作倒计时；关闭后该玩家的请求不会超时 */
  countdown: boolean;
}

interface Pending {
  id: number;
  request: Request;
  defaultResponse: ActionResponse;
  resolve: (r: ActionResponse) => void;
  timer: NodeJS.Timeout | null;
  /** 绝对截止时间；null 表示不限时 */
  expiresAt: number | null;
  /** 启用倒计时时一次请求的总时长 */
  timeoutMs: number;
}

let roomSeq = 0;

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeCode(): string {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

export class Room {
  code: string;
  hostId: string;
  maxPlayers: number;
  players: RoomPlayer[] = [];
  state: RoomState['state'] = 'lobby';
  game?: Game;
  pending = new Map<string, Pending>();
  private acked = new Map<string, number>();
  private askSeq = 0;
  private updateTimer: NodeJS.Immediate | null = null;
  private emptyTimer: NodeJS.Timeout | null = null;

  constructor(code: string, host: Conn, maxPlayers: number) {
    this.code = code;
    this.hostId = '';
    this.maxPlayers = maxPlayers;
    this.attach(host);
    this.hostId = this.players[0].id;
  }

  // ─────────────────────────── 连接 ───────────────────────────

  attach(conn: Conn): RoomPlayer | null {
    if (!conn.userId) return null;
    const existing = this.players.find((p) => p.id === conn.userId);
    if (existing) {
      // 同一个用户重连
      if (existing.conn && existing.conn !== conn && existing.conn.ws.readyState === 1) {
        return null; // 已经在别处连接
      }
      existing.conn = conn;
      existing.connected = true;
      existing.name = conn.name;
      conn.room = this;
      if (this.emptyTimer) {
        clearTimeout(this.emptyTimer);
        this.emptyTimer = null;
      }
      this.game?.setConnected(existing.id, true);
      this.game?.renamePlayer(existing.id, conn.name);
      if (this.hostId) this.sendRoom();
      const gv = this.gameViewFor(existing.id);
      if (gv) this.send(existing, { t: 'game', view: gv });
      return existing;
    }
    if (this.state !== 'lobby') return null;
    if (this.players.length >= this.maxPlayers) return null;
    const p: RoomPlayer = {
      id: conn.userId,
      name: conn.name,
      ready: false,
      connected: true,
      conn,
      countdown: true,
    };
    this.players.push(p);
    conn.room = this;
    if (this.hostId) this.sendRoom();
    return p;
  }

  playerIdOf(conn: Conn): string | undefined {
    return this.players.some((p) => p.id === conn.userId) ? conn.userId : undefined;
  }

  /** 展示名字修改后同步到房间与牌桌 */
  onProfileChanged(user: UserProfile): void {
    const p = this.players.find((x) => x.id === user.id);
    if (!p) return;
    p.name = user.name;
    this.game?.renamePlayer(user.id, user.name);
    this.sendRoom();
    this.scheduleUpdate();
  }

  detach(conn: Conn): void {
    const p = this.players.find((x) => x.conn === conn);
    if (!p) return;
    if (this.state === 'playing' || this.state === 'draft') {
      p.connected = false;
      p.conn = undefined;
      if (this.hostId === p.id) {
        const next = this.players.find((x) => x.conn);
        if (next) this.hostId = next.id;
      }
      this.game?.setConnected(p.id, false);
      this.resolvePendingForDisconnected(p.id);
      this.sendRoom();
      if (!this.players.some((x) => x.conn)) {
        if (this.emptyTimer) clearTimeout(this.emptyTimer);
        this.emptyTimer = setTimeout(() => {
          if (!this.players.some((x) => x.conn)) manager.remove(this);
        }, 5 * 60 * 1000);
        this.emptyTimer.unref?.();
      }
      return;
    }
    this.players = this.players.filter((x) => x !== p);
    if (this.hostId === p.id) this.hostId = this.players[0]?.id ?? '';
    this.sendRoom();
    if (this.players.length === 0) {
      manager.remove(this);
    }
  }

  isHost(conn: Conn): boolean {
    return this.playerIdOf(conn) === this.hostId;
  }

  // ─────────────────────────── 消息 ───────────────────────────

  handle(conn: Conn, msg: ClientMessage): void {
    const pid = this.playerIdOf(conn);
    if (!pid) return;
    switch (msg.t) {
      case 'ready': {
        const p = this.players.find((x) => x.id === pid);
        if (p) p.ready = !!msg.ready;
        this.sendRoom();
        return;
      }
      case 'start': {
        if (!this.isHost(conn) || this.state !== 'lobby') return;
        this.start(pid);
        return;
      }
      case 'action': {
        this.onAction(pid, msg.id, msg.response);
        return;
      }
      case 'animDone': {
        const n = Number(msg.id);
        if (Number.isFinite(n)) this.acked.set(pid, Math.max(this.acked.get(pid) ?? 0, n));
        return;
      }
      case 'countdown': {
        this.setCountdown(pid, !!msg.enabled);
        return;
      }
      case 'chat': {
        const text = String(msg.text ?? '').slice(0, 300).trim();
        if (!text) return;
        this.broadcast({ t: 'chat', from: this.players.find((x) => x.id === pid)?.name ?? '?', text });
        return;
      }
      case 'restart': {
        if (!this.isHost(conn)) return;
        if (this.state !== 'ended') return;
        this.game = undefined;
        this.state = 'lobby';
        this.players.forEach((p) => (p.ready = false));
        this.sendRoom();
        return;
      }
      case 'kick': {
        if (!this.isHost(conn) || this.state !== 'lobby') return;
        const target = this.players.find((p) => p.id === msg.playerId);
        if (!target || target.id === pid) return;
        target.conn?.ws.send(JSON.stringify({ t: 'left' } satisfies ServerMessage));
        target.conn?.ws.close();
        this.players = this.players.filter((p) => p !== target);
        this.sendRoom();
        return;
      }
      default:
        return;
    }
  }

  /** 人机房：填充 n 个电脑玩家 */
  addBots(n: number): void {
    for (let i = 0; i < n; i++) {
      const id = `bot#${i + 1}`;
      if (this.players.some((p) => p.id === id)) continue;
      this.players.push({
        id,
        name: `电脑${i + 1}`,
        ready: true,
        connected: true,
        isBot: true,
        countdown: true,
      });
    }
  }

  startAsHost(hostId: string): void {
    this.start(hostId);
  }

  private start(hostId: string): void {
    if (this.players.length < 5 || this.players.length > 8) {
      this.sendToId(hostId, { t: 'error', message: '需要 5~8 名玩家才能开始' });
      return;
    }
    this.state = 'draft';
    this.acked.clear();
    const seats: Seat[] = this.players.map((p) => ({ id: p.id, name: p.name, connected: p.connected }));
    this.game = new Game(
      {
        ask: (playerId, request, defaultResponse, timeoutMs) => this.ask(playerId, request, defaultResponse, timeoutMs),
        update: () => this.scheduleUpdate(),
      },
      seats,
    );
    this.sendRoom();
    void this.game
      .run()
      .catch((e) => {
        console.error('game error', e);
        this.broadcast({ t: 'error', message: `游戏异常：${(e as Error).message}` });
      })
      .finally(() => {
        this.state = 'ended';
        this.sendRoom();
        this.scheduleUpdate();
      });
  }

  // ─────────────────────────── ask / 视图 ───────────────────────────

  /** 等所有在线玩家把当前事件动画播完，再进入下一步（动画就是行动本身） */
  private async waitForPresentation(): Promise<void> {
    const cursor = this.game?.eventCursor ?? 0;
    if (cursor <= 0) return;
    this.broadcastGameViews();
    const deadline = Date.now() + 25000;
    while (Date.now() < deadline) {
      const waiting = this.players.some((p) => p.conn && (this.acked.get(p.id) ?? 0) < cursor);
      if (!waiting) return;
      await new Promise((r) => setTimeout(r, 40));
    }
  }

  private broadcastGameViews(): void {
    if (!this.game) return;
    for (const p of this.players) {
      if (!p.conn) continue;
      const view = this.gameViewFor(p.id);
      if (view) this.send(p, { t: 'game', view });
    }
  }

  private async ask(playerId: string, request: Request, defaultResponse: ActionResponse, timeoutMs: number): Promise<ActionResponse> {
    await this.waitForPresentation();
    const bot = this.players.find((p) => p.id === playerId && p.isBot);
    if (bot) return answerBot(request);
    return new Promise((resolve) => {
      const id = ++this.askSeq;
      const prev = this.pending.get(playerId);
      if (prev) {
        if (prev.timer) clearTimeout(prev.timer);
        prev.resolve(prev.defaultResponse);
        this.pending.delete(playerId);
      }

      const p = this.players.find((x) => x.id === playerId);
      const pending: Pending = {
        id,
        request,
        defaultResponse,
        resolve,
        timer: null,
        expiresAt: null,
        timeoutMs: Math.max(5000, timeoutMs),
      };
      this.pending.set(playerId, pending);
      if (p?.countdown !== false) this.startTimer(playerId, pending, pending.timeoutMs);

      if (!p || !p.connected || !p.conn) {
        if (pending.timer) clearTimeout(pending.timer);
        this.pending.delete(playerId);
        resolve(defaultResponse);
        return;
      }
      const view = this.gameViewFor(playerId);
      if (view) this.send(p, { t: 'game', view });
    });
  }

  private startTimer(playerId: string, pending: Pending, waitMs: number): void {
    if (pending.timer) clearTimeout(pending.timer);
    pending.expiresAt = Date.now() + waitMs;
    pending.timer = setTimeout(() => {
      const cur = this.pending.get(playerId);
      if (!cur || cur.id !== pending.id) return;
      this.pending.delete(playerId);
      cur.resolve(cur.defaultResponse);
      this.scheduleUpdate();
    }, waitMs);
  }

  /** 玩家切换倒计时开关：关闭时取消当前请求的超时，重新开启时补上完整时限 */
  private setCountdown(playerId: string, enabled: boolean): void {
    const p = this.players.find((x) => x.id === playerId);
    if (!p) return;
    p.countdown = enabled;
    const cur = this.pending.get(playerId);
    if (cur) {
      if (enabled) {
        if (!cur.timer) this.startTimer(playerId, cur, cur.timeoutMs);
      } else {
        if (cur.timer) clearTimeout(cur.timer);
        cur.timer = null;
        cur.expiresAt = null;
      }
    }
    this.scheduleUpdate();
  }

  private onAction(playerId: string, id: number, response: ActionResponse): void {
    const cur = this.pending.get(playerId);
    if (!cur || cur.id !== id) return;
    if (cur.timer) clearTimeout(cur.timer);
    this.pending.delete(playerId);
    cur.resolve(response ?? { pass: true });
    this.scheduleUpdate();
  }

  private resolvePendingForDisconnected(playerId: string): void {
    const cur = this.pending.get(playerId);
    if (!cur) return;
    if (cur.timer) clearTimeout(cur.timer);
    this.pending.delete(playerId);
    cur.resolve(cur.defaultResponse);
  }

  private gameViewFor(playerId: string): GameView | undefined {
    if (!this.game) return undefined;
    const view = this.game.viewFor(playerId);
    const pending = this.pending.get(playerId);
    if (pending) {
      view.request = {
        id: pending.id,
        request: pending.request,
        defaultResponse: pending.defaultResponse,
        expiresInMs: pending.expiresAt === null ? null : Math.max(0, pending.expiresAt - Date.now()),
      };
    }
    return view;
  }

  private scheduleUpdate(): void {
    if (this.updateTimer) return;
    this.updateTimer = setImmediate(() => {
      this.updateTimer = null;
      for (const p of this.players) {
        if (!p.conn) continue;
        const view = this.gameViewFor(p.id);
        if (view) this.send(p, { t: 'game', view });
      }
      this.sendRoom();
    });
  }

  private sendRoom(): void {
    if (!this.hostId) return;
    const room: RoomState = {
      code: this.code,
      hostId: this.hostId,
      maxPlayers: this.maxPlayers,
      state: this.state,
      players: this.players.map((p, i) => ({
        id: p.id,
        name: p.name,
        seat: i,
        ready: p.ready,
        connected: p.connected,
        isHost: p.id === this.hostId,
        heroKey: this.game?.players.find((x) => x.id === p.id)?.heroKey || undefined,
      })),
    };
    this.broadcast({ t: 'room', room });
  }

  private send(p: RoomPlayer, msg: ServerMessage): void {
    if (!p.conn || !p.conn.alive) return;
    try {
      p.conn.ws.send(JSON.stringify(msg));
    } catch {
      /* 连接已断 */
    }
  }

  private sendToId(playerId: string, msg: ServerMessage): void {
    const p = this.players.find((x) => x.id === playerId);
    if (p) this.send(p, msg);
  }

  broadcast(msg: ServerMessage): void {
    for (const p of this.players) this.send(p, msg);
  }

  broadcastRoom(): void {
    this.sendRoom();
  }

  // ─────────────────────────── 其它 ───────────────────────────

  isEmpty(): boolean {
    return this.players.length === 0;
  }

  dispose(): void {
    if (this.emptyTimer) clearTimeout(this.emptyTimer);
    if (this.updateTimer) clearImmediate(this.updateTimer);
    for (const cur of this.pending.values()) {
      if (cur.timer) clearTimeout(cur.timer);
      cur.resolve(cur.defaultResponse);
    }
    this.pending.clear();
    this.game?.abort();
  }
}

class RoomManager {
  rooms = new Map<string, Room>();

  create(conn: Conn, maxPlayers: number): Room {
    const mp = Math.min(8, Math.max(5, Math.floor(maxPlayers || 8)));
    let code = makeCode();
    while (this.rooms.has(code)) code = makeCode();
    const room = new Room(code, conn, mp);
    this.rooms.set(code, room);
    return room;
  }

  /** 创建房间并直接用人机填满、开局 */
  createBot(conn: Conn, maxPlayers: number): Room {
    const room = this.create(conn, maxPlayers);
    room.addBots(room.maxPlayers - 1);
    room.startAsHost(conn.userId);
    return room;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  remove(room: Room): void {
    room.dispose();
    room.broadcast({ t: 'left' });
    this.rooms.delete(room.code);
  }
}

export const manager = new RoomManager();

export function handleClientMessage(conn: Conn, msg: ClientMessage): void {
  switch (msg.t) {
    case 'createRoom': {
      if (conn.room) return;
      const room = manager.create(conn, msg.maxPlayers);
      conn.room = room;
      room.broadcastRoom();
      return;
    }
    case 'createBotRoom': {
      if (conn.room || !conn.userId) return;
      const room = manager.createBot(conn, msg.maxPlayers);
      conn.room = room;
      room.broadcastRoom();
      return;
    }
    case 'joinRoom': {
      if (conn.room) return;
      const room = manager.get(msg.code);
      if (!room) {
        conn.ws.send(JSON.stringify({ t: 'error', message: '房间不存在' } satisfies ServerMessage));
        return;
      }
      const p = room.attach(conn);
      if (!p) {
        conn.ws.send(JSON.stringify({ t: 'error', message: '无法加入：房间已满、已开局或名字被占用' } satisfies ServerMessage));
        return;
      }
      conn.room = room;
      room.broadcast({ t: 'chat', from: '系统', text: `${conn.name} 加入了房间`, system: true });
      return;
    }
    case 'leave': {
      conn.room?.detach(conn);
      conn.room = undefined;
      conn.ws.send(JSON.stringify({ t: 'left' } satisfies ServerMessage));
      return;
    }
    default:
      conn.room?.handle(conn, msg);
  }
}
