// 浏览器客户端：单文件原生 TS + DOM，无框架

import type {
  ActionResponse,
  ClientMessage,
  GameEvent,
  GameView,
  LogEntry,
  PlayOption,
  PlayerPublic,
  Request,
  RoomState,
  ServerMessage,
  UserProfile,
} from '../shared/protocol.js';
import type { Card, Hero } from '../shared/types.js';
import { IDENTITY_LABEL, KINGDOM_LABEL, SUIT_LABEL, cardColor, cardLabel, rankLabel } from '../shared/types.js';
import { CARD_TEXT as CARD_RULES } from '../shared/cards.js';
import { isSoundEnabled, playSound, primeAudio, setSoundEnabled, setSoundVolume, soundVolume } from './audio.js';

const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => document.querySelector(sel) as T;

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Record<string, unknown>> = {},
  ...children: (Node | string | null | undefined)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null) continue;
    if (k === 'className') node.className = String(v);
    else if (k === 'textContent') node.textContent = String(v);
    else if (k === 'innerHTML') node.innerHTML = String(v);
    else if (k === 'dataset') Object.assign(node.dataset, v as Record<string, string>);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'disabled') (node as HTMLButtonElement).disabled = !!v;
    else if (k in node) (node as unknown as Record<string, unknown>)[k] = v;
    else node.setAttribute(k, String(v));
  }
  for (const c of children) {
    if (c === null || c === undefined) continue;
    node.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

const TYPE_LABEL: Record<Card['type'], string> = { basic: '基本', trick: '锦囊', delayed: '延时', equip: '装备' };
const SLOT_PREFIX: Record<string, string> = { weapon: '武器', armor: '防具', horsePlus: '+1马', horseMinus: '-1马' };
const IDENTITY_CLASS: Record<string, string> = { lord: 'lord', loyalist: 'loyal', rebel: 'rebel', traitor: 'traitor' };

interface CardArt {
  src: string;
  filter?: string;
}

// 原版风格牌面插图：同图装备通过颜色/明暗区分。
const CARD_ART: Record<string, CardArt> = {
  杀: { src: 'sha' },
  闪: { src: 'shan' },
  桃: { src: 'tao' },
  决斗: { src: 'duel' },
  过河拆桥: { src: 'bridge' },
  顺手牵羊: { src: 'sheep' },
  万箭齐发: { src: 'arrows' },
  南蛮入侵: { src: 'barbarians' },
  桃园结义: { src: 'oath' },
  五谷丰登: { src: 'harvest' },
  无中生有: { src: 'creation' },
  借刀杀人: { src: 'duel', filter: 'sepia(.35) hue-rotate(-18deg) saturate(.9)' },
  无懈可击: { src: 'nullify' },
  闪电: { src: 'lightning' },
  乐不思蜀: { src: 'indulgence' },
  诸葛连弩: { src: 'bow' },
  寒冰剑: { src: 'sword', filter: 'hue-rotate(160deg) brightness(1.18) saturate(.75)' },
  青釭剑: { src: 'sword', filter: 'hue-rotate(200deg) brightness(.9) saturate(1.15)' },
  雌雄双股剑: { src: 'sword', filter: 'sepia(.3) hue-rotate(-25deg)' },
  青龙偃月刀: { src: 'polearm' },
  丈八蛇矛: { src: 'polearm', filter: 'hue-rotate(35deg) saturate(.9)' },
  贯石斧: { src: 'polearm', filter: 'grayscale(.25) contrast(1.12)' },
  方天画戟: { src: 'polearm', filter: 'hue-rotate(-20deg) brightness(1.08)' },
  麒麟弓: { src: 'bow', filter: 'hue-rotate(25deg) saturate(1.1)' },
  八卦阵: { src: 'armor', filter: 'hue-rotate(45deg)' },
  仁王盾: { src: 'armor', filter: 'hue-rotate(-45deg) saturate(1.15)' },
  的卢: { src: 'horse-dark', filter: 'grayscale(1) brightness(1.55) contrast(.9)' },
  绝影: { src: 'horse-dark' },
  爪黄飞电: { src: 'horse-red', filter: 'hue-rotate(25deg) brightness(1.15) saturate(.9)' },
  赤兔: { src: 'horse-red' },
  大宛: { src: 'horse-dark', filter: 'sepia(.35) brightness(1.12)' },
  紫骍: { src: 'horse-red', filter: 'hue-rotate(265deg) saturate(.75) brightness(1.05)' },
};

// 官方卡牌原画为本地授权素材，不随仓库分发；目录缺失时自动回退到上面的原创插画。
const OFFICIAL_ART_ROOT = './assets/art/official';
let officialCards = new Set<string>();
let officialBig = new Set<string>();
let officialGenerals = new Set<string>();
let officialAvatars = new Set<string>();
let officialPreloaded = false;

function officialPath(name: string, big: boolean): string {
  return `${OFFICIAL_ART_ROOT}/${big ? 'big' : 'card'}/${encodeURIComponent(name)}.webp`;
}

function officialGeneralPath(name: string, avatar: boolean): string {
  return `${OFFICIAL_ART_ROOT}/${avatar ? 'general-avatar' : 'general'}/${encodeURIComponent(name)}.webp`;
}

function heroArtSrc(name: string | undefined, kingdom: string, preferCard: boolean): string {
  if (name) {
    if (preferCard && officialGenerals.has(name)) return officialGeneralPath(name, false);
    if (officialAvatars.has(name)) return officialGeneralPath(name, true);
  }
  return `./assets/art/hero-${kingdom}.webp`;
}

function preloadOfficialArt(): void {
  if (officialPreloaded || officialCards.size === 0) return;
  officialPreloaded = true;
  for (const name of Object.keys(CARD_ART)) {
    if (!officialCards.has(name)) continue;
    const img = new Image();
    img.src = officialPath(name, false);
    if (officialBig.has(name)) {
      const big = new Image();
      big.src = officialPath(name, true);
    }
  }
}

function loadOfficialArt(): void {
  fetch(`${OFFICIAL_ART_ROOT}/manifest.json`, { cache: 'no-cache' })
    .then((res) => (res.ok ? res.json() : null))
    .then((manifest: { cards?: string[]; big?: string[]; generals?: string[]; avatars?: string[] } | null) => {
      if (!manifest) return;
      officialCards = new Set(manifest.cards ?? []);
      officialBig = new Set(manifest.big ?? []);
      officialGenerals = new Set(manifest.generals ?? []);
      officialAvatars = new Set(manifest.avatars ?? []);
      preloadOfficialArt();
      if (room && view) render();
    })
    .catch(() => {});
}

// 首次进入对局后预载牌面插图，避免翻出大牌时才加载。
let cardArtPrimed = false;
function primeCardArt(): void {
  if (cardArtPrimed) return;
  cardArtPrimed = true;
  preloadOfficialArt();
  for (const art of Object.values(CARD_ART)) {
    const img = new Image();
    img.src = `./assets/art/cards/${art.src}.webp`;
  }
}

// 出牌音效与牌面内容对应：基本牌、锦囊、延时锦囊各用自己的声音。
const CARD_SOUND: Record<string, Parameters<typeof playSound>[0]> = {
  杀: 'sha',
  闪: 'shan',
  桃: 'tao',
  决斗: 'duel',
  过河拆桥: 'dismantle',
  顺手牵羊: 'steal',
  万箭齐发: 'arrows',
  南蛮入侵: 'barbarians',
  桃园结义: 'oath',
  五谷丰登: 'harvest',
  无中生有: 'creation',
  借刀杀人: 'duel',
  无懈可击: 'nullify',
  闪电: 'lightning',
  乐不思蜀: 'indulgence',
};

// ───────────────────────── 状态 ─────────────────────────

let ws: WebSocket | null = null;
let profile: UserProfile | null = null;
let identityState: 'pending' | 'login' | 'ready' = 'pending';
let deviceId = getDeviceId();
let room: RoomState | null = null;
let view: GameView | null = null;
let joinedCode = localStorage.getItem('sgs.room') ?? '';
let pendingRoom = (new URLSearchParams(location.search).get('room') ?? '').trim().toUpperCase();
const aiParam = new URLSearchParams(location.search).get('ai');
let pendingAi = aiParam !== null && aiParam !== '0';
let settingsOpen = false;
let reconnectTimer: number | null = null;
let manualClose = false;
let countdownEnabled = localStorage.getItem('sgs.countdown') !== '0';
let countdownReqId = -1;
let countdownDeadline: number | null = null;
let countdownUnlimited = false;
let countdownSyncedRoom = '';

/** 稳定的设备ID：优先 localStorage，其次 cookie；都没有就生成一个 */
function getDeviceId(): string {
  let id = localStorage.getItem('sgs.device') ?? '';
  if (!id) {
    const m = document.cookie.match(/(?:^|;\s*)sgs_device=([^;]+)/);
    if (m) id = decodeURIComponent(m[1]);
  }
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) {
    id = (crypto.randomUUID?.() ?? `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).replace(
      /[^A-Za-z0-9_-]/g,
      '',
    );
  }
  localStorage.setItem('sgs.device', id);
  document.cookie = `sgs_device=${encodeURIComponent(id)}; max-age=63072000; path=/; samesite=lax`;
  return id;
}

function inviteUrl(code: string): string {
  return `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}`;
}

async function copyText(text: string, okMsg: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg);
  } catch {
    toast(text);
  }
}

// ───────────────────────── 点击反馈 ─────────────────────────

const busyButtons = new Map<HTMLButtonElement, string>();

/** 让按钮立刻变成“处理中”，避免点了没反应 */
function busyButton(btn: HTMLButtonElement | null | undefined, label: string, ms = 4000): void {
  if (!btn || busyButtons.has(btn) || btn.disabled) return;
  busyButtons.set(btn, btn.textContent ?? '');
  btn.dataset.busy = '1';
  btn.disabled = true;
  btn.textContent = label;
  window.setTimeout(() => releaseBusy(btn), ms);
}

function releaseBusy(btn: HTMLButtonElement): void {
  const old = busyButtons.get(btn);
  if (old === undefined) return;
  busyButtons.delete(btn);
  if (!document.body.contains(btn)) return;
  delete btn.dataset.busy;
  btn.disabled = false;
  btn.textContent = old;
}

function releaseAllBusy(): void {
  for (const btn of [...busyButtons.keys()]) releaseBusy(btn);
}

let lastReqId = -1;
let selectedCardId: string | null = null;
let selectedAsName: string | null = null;
let selectedTargets: string[] = [];
let selectedCardIds = new Set<string>();
let toastTimer: number | null = null;

// 动画/事件
let lastEventId = 0;
let eventQueue: GameEvent[] = [];
let eventBusy = false;
let stageTimer: number | null = null;
let freshGame = false;
let eventsPrimed = false;
let ackedCursor = -1;
let latestView: GameView | null = null;
let pendingAction = false;
const hpPreview = new Map<string, { hp: number; max: number }>();

function hpOf(p: PlayerPublic): { hp: number; max: number } {
  const o = hpPreview.get(p.id);
  return o ?? { hp: p.hp, max: p.maxHp };
}

function applyHpPreview(id: string, hp: number, max: number): void {
  hpPreview.set(id, { hp, max });
  const node = playerNode(id);
  if (!node) return;
  node.querySelectorAll<HTMLElement>('.hp-dot').forEach((d, i) => d.classList.toggle('on', i < hp));
  const num = node.querySelector<HTMLElement>('.hp-num');
  if (num) num.textContent = `${Math.max(0, hp)}/${max}`;
}

function send(msg: ClientMessage): void {
  if (msg.t === 'action') {
    pendingAction = true;
    render();
    window.setTimeout(() => {
      if (pendingAction && latestView === view) {
        pendingAction = false;
        renderAction();
      }
    }, 8000);
  }
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

/** 当前玩家在房间里的 id：就是用户ID */
function myPid(): string {
  return profile?.id ?? '';
}

function isHostMe(): boolean {
  return !!room && room.hostId === myPid();
}

// ───────────────────────── 事件动画 ─────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((r) => window.setTimeout(r, ms));
}

function playerName(id?: string): string {
  if (!id) return '';
  return view?.players.find((p) => p.id === id)?.name ?? '?';
}

function playerNode(id: string): HTMLElement | null {
  if (!id) return null;
  return document.querySelector<HTMLElement>(`[data-pid="${id}"]`);
}

function floatOn(id: string, text: string, cls: string): void {
  const node = playerNode(id);
  const table = $('#table');
  const fx = $('#fx');
  if (!node || !table || !fx) return;
  const nr = node.getBoundingClientRect();
  const tr = table.getBoundingClientRect();
  const el = h('span', { className: `float ${cls}`, textContent: text });
  el.style.left = `${nr.left - tr.left + nr.width / 2}px`;
  el.style.top = `${nr.top - tr.top + 10}px`;
  fx.append(el);
  window.setTimeout(() => el.remove(), 1000);
}

function burstOn(id: string): void {
  const node = playerNode(id);
  const table = $('#table');
  const fx = $('#fx');
  if (!node || !table || !fx) return;
  const nr = node.getBoundingClientRect();
  const tr = table.getBoundingClientRect();
  const el = h('div', { className: 'burst' });
  el.style.left = `${nr.left - tr.left - 3}px`;
  el.style.top = `${nr.top - tr.top - 3}px`;
  el.style.width = `${nr.width + 6}px`;
  el.style.height = `${nr.height + 6}px`;
  fx.append(el);
  window.setTimeout(() => el.remove(), 750);
}

function seatBox(id: string): { x: number; y: number; w: number; h: number } | null {
  const node = playerNode(id);
  const table = $('#table');
  if (!node || !table) return null;
  const nr = node.getBoundingClientRect();
  const tr = table.getBoundingClientRect();
  return { x: nr.left - tr.left, y: nr.top - tr.top, w: nr.width, h: nr.height };
}

function ringSeat(id: string, tone: 'gold' | 'red' | 'green' | 'gray', ms = 1200): void {
  const box = seatBox(id);
  const fx = $('#fx');
  if (!box || !fx) return;
  const el = h('div', { className: tone === 'gold' ? 'ring' : `ring ${tone}` });
  el.style.left = `${box.x - 4}px`;
  el.style.top = `${box.y - 4}px`;
  el.style.width = `${box.w + 8}px`;
  el.style.height = `${box.h + 8}px`;
  fx.append(el);
  window.setTimeout(() => el.remove(), ms);
}

function drawArrow(fromId: string, toId: string, ms = 1200): void {
  const a = seatBox(fromId);
  const b = seatBox(toId);
  const fx = $('#fx');
  if (!a || !b || !fx) return;
  const x1 = a.x + a.w / 2;
  const y1 = a.y + a.h / 2;
  const x2 = b.x + b.w / 2;
  const y2 = b.y + b.h / 2;
  const el = h('div', { className: 'arrow' });
  el.style.left = `${x1}px`;
  el.style.top = `${y1}px`;
  el.style.width = `${Math.hypot(x2 - x1, y2 - y1)}px`;
  el.style.transform = `rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)`;
  fx.append(el);
  window.setTimeout(() => el.remove(), ms);
}

function bigCard(card: Card): string {
  const el = cardEl(card);
  el.classList.add('stage-card');
  const img = el.querySelector<HTMLImageElement>('.official-face');
  if (img && officialBig.has(card.name)) {
    img.onerror = () => {
      img.onerror = null;
      img.src = officialPath(card.name, false);
    };
    img.src = officialPath(card.name, true);
  }
  return el.outerHTML;
}

function midCard(card: Card): string {
  const el = cardEl(card, 'small');
  el.classList.add('stage-mid');
  return el.outerHTML;
}

function showStage(html: string, ms: number, opts: { originId?: string; fly?: boolean } = {}): void {
  const el = $('#stage');
  const table = $('#table');
  if (!el || !table) return;
  if (stageTimer) window.clearTimeout(stageTimer);
  el.innerHTML = html;
  el.classList.remove('hidden');
  table.classList.add('staging');
  const inner = el.firstElementChild as HTMLElement | null;
  if (inner && opts.fly && opts.originId) {
    const box = seatBox(opts.originId);
    if (box) {
      const tr = table.getBoundingClientRect();
      inner.style.setProperty('--sx', `${box.x + box.w / 2 - tr.width / 2}px`);
      inner.style.setProperty('--sy', `${box.y + box.h / 2 - tr.height / 2}px`);
      inner.classList.add('from-seat');
    }
  }
  stageTimer = window.setTimeout(() => {
    el.classList.add('hidden');
    el.innerHTML = '';
    table.classList.remove('staging');
    stageTimer = null;
  }, ms);
}

function resetEventLayer(): void {
  lastEventId = 0;
  eventQueue = [];
  eventBusy = false;
  freshGame = true;
  eventsPrimed = false;
  ackedCursor = -1;
  latestView = null;
  pendingAction = false;
  countdownReqId = -1;
  countdownDeadline = null;
  countdownUnlimited = false;
  hpPreview.clear();
  if (stageTimer) window.clearTimeout(stageTimer);
  stageTimer = null;
  const st = $('#stage');
  if (st) {
    st.classList.add('hidden');
    st.innerHTML = '';
  }
  $('#table')?.classList.remove('staging');
}

/** 服务端每次下发视图都会带上剩余时间，用它校准本地倒计时 */
function syncCountdown(v: GameView): void {
  const env = v.request;
  if (!env) {
    countdownReqId = -1;
    countdownDeadline = null;
    countdownUnlimited = false;
    return;
  }
  countdownReqId = env.id;
  countdownUnlimited = env.expiresInMs === null;
  countdownDeadline = env.expiresInMs === null ? null : Date.now() + env.expiresInMs;
}

function countdownText(): string {
  if (countdownUnlimited) return '不限时';
  if (countdownDeadline === null) return '';
  const left = Math.max(0, countdownDeadline - Date.now());
  return `剩余 ${Math.ceil(left / 1000)} 秒`;
}

function countdownEl(): HTMLElement {
  const el = h('span', {
    className: 'countdown',
    title: countdownUnlimited ? '已关闭倒计时，操作不限时' : '本次操作剩余时间',
  });
  el.dataset.countdown = '1';
  return el;
}

function updateCountdowns(): void {
  const nodes = document.querySelectorAll<HTMLElement>('[data-countdown]');
  if (!nodes.length) return;
  const active = !!view?.request && countdownReqId === view.request.id;
  const text = active ? countdownText() : '';
  const urgent = active && !countdownUnlimited && countdownDeadline !== null && countdownDeadline - Date.now() <= 10000;
  for (const node of Array.from(nodes)) {
    node.textContent = text;
    node.classList.toggle('off', active && countdownUnlimited);
    node.classList.toggle('urgent', urgent);
  }
}

window.setInterval(updateCountdowns, 250);

/** 动画播完，告诉服务端“这一步看完了，可以继续” */
function ackAnimations(cursor: number): void {
  if (!Number.isFinite(cursor) || cursor <= ackedCursor) return;
  ackedCursor = cursor;
  send({ t: 'animDone', id: cursor });
}

function maybeAdoptView(): void {
  if (!latestView) return;
  if (eventBusy || eventQueue.length > 0) return;
  if (view !== latestView) {
    view = latestView;
    pendingAction = false;
    hpPreview.clear();
  }
}

function handleIncomingView(v: GameView): void {
  latestView = v;
  const evs = v.events ?? [];
  let skipHistory = false;
  if (!eventsPrimed) {
    eventsPrimed = true;
    if (!freshGame) {
      lastEventId = evs.length > 0 ? evs[evs.length - 1].id : 0;
      skipHistory = true;
    }
  }
  if (skipHistory) {
    maybeAdoptView();
    ackAnimations(v.eventCursor);
    return;
  }
  const fresh = evs.filter((e) => e.id > lastEventId);
  if (fresh.length > 0) {
    lastEventId = fresh[fresh.length - 1].id;
    if (freshGame) freshGame = false;
    eventQueue.push(...fresh);
    void pumpEvents();
    return;
  }
  maybeAdoptView();
  if (!eventBusy && eventQueue.length === 0) ackAnimations(v.eventCursor);
}

async function pumpEvents(): Promise<void> {
  if (eventBusy) return;
  eventBusy = true;
  try {
    while (eventQueue.length > 0) {
      const ev = eventQueue.shift()!;
      const ms = applyEvent(ev);
      await sleep(ms);
    }
  } catch (e) {
    console.error('动画播放失败', e);
    eventQueue = [];
  } finally {
    eventBusy = false;
    maybeAdoptView();
    render();
    if (latestView) ackAnimations(latestView.eventCursor);
  }
}

function applyEvent(ev: GameEvent): number {
  const name = playerName(ev.playerId);
  const p = ev.playerId ? view?.players.find((x) => x.id === ev.playerId) : undefined;
  const maxHp = p?.maxHp ?? 0;
  const playedSound = (cardName: string, card?: Card): Parameters<typeof playSound>[0] => {
    if (card?.type === 'equip') return card.slot === 'armor' ? 'armor' : card.slot?.startsWith('horse') ? 'horse' : 'weapon';
    return CARD_SOUND[cardName] ?? 'card';
  };

  switch (ev.t) {
    case 'turn': {
      const ms = 1600;
      playSound('turn');
      ringSeat(ev.playerId, 'gold', ms);
      showStage(`<div class="stage-turn">${esc(name)} 的回合</div>`, ms);
      return ms;
    }
    case 'play': {
      const ms = 2200;
      playSound(playedSound(ev.name, ev.card));
      ringSeat(ev.playerId, 'gold', ms);
      for (const t of ev.targets) {
        if (t === ev.playerId) continue;
        drawArrow(ev.playerId, t, ms);
        ringSeat(t, 'gold', ms);
      }
      const targets = ev.targets.map(playerName).filter(Boolean).join('、');
      const card = ev.card ? bigCard(ev.card) : '';
      showStage(
        `<div class="stage-inner">${card}<div class="stage-who">${esc(name)}</div><div class="stage-text">使用 <b>【${esc(
          ev.name,
        )}】</b>${targets ? ` <span class="stage-sub">→ ${esc(targets)}</span>` : ''}</div></div>`,
        ms,
        { originId: ev.playerId, fly: true },
      );
      return ms;
    }
    case 'respond': {
      const ms = 1500;
      playSound(playedSound(ev.name, ev.card));
      ringSeat(ev.playerId, 'gold', ms);
      const card = ev.card ? bigCard(ev.card) : '';
      showStage(
        `<div class="stage-inner">${card}<div class="stage-text">${esc(name)} 打出 <b>【${esc(ev.name)}】</b></div></div>`,
        ms,
        { originId: ev.playerId, fly: true },
      );
      return ms;
    }
    case 'judge': {
      const ms = 2100;
      playSound('judge');
      ringSeat(ev.playerId, 'gold', ms);
      const card = ev.card ? bigCard(ev.card) : '';
      showStage(
        `<div class="stage-inner">${card}<div class="stage-who">${esc(name)}</div><div class="stage-text">判定 <b>${
          ev.card ? cardLabel(ev.card) : '无牌'
        }</b></div><div class="stage-sub">${esc(ev.reason)}</div></div>`,
        ms,
      );
      return ms;
    }
    case 'damage': {
      const ms = 1400;
      playSound('damage');
      ringSeat(ev.playerId, 'red', ms);
      floatOn(ev.playerId, `-${ev.amount}`, 'dmg');
      applyHpPreview(ev.playerId, ev.hp, maxHp);
      showStage(
        `<div class="stage-inner"><div class="stage-big dmg">-${ev.amount}</div><div class="stage-text">${esc(name)} ${
          ev.loseHp ? '失去' : '受到'
        } <b>${ev.amount}</b> 点${ev.loseHp ? '体力' : '伤害'}</div><div class="stage-sub">体力 ${ev.hp}${
          maxHp ? `/${maxHp}` : ''
        }</div></div>`,
        ms,
      );
      return ms;
    }
    case 'heal': {
      const ms = 1300;
      playSound('heal');
      ringSeat(ev.playerId, 'green', ms);
      floatOn(ev.playerId, `+${ev.amount}`, 'heal');
      applyHpPreview(ev.playerId, ev.hp, maxHp);
      showStage(
        `<div class="stage-inner"><div class="stage-big heal">+${ev.amount}</div><div class="stage-text">${esc(
          name,
        )} 回复 <b>${ev.amount}</b> 点体力</div><div class="stage-sub">体力 ${ev.hp}${maxHp ? `/${maxHp}` : ''}</div></div>`,
        ms,
      );
      return ms;
    }
    case 'draw': {
      const ms = 800;
      playSound('draw');
      ringSeat(ev.playerId, 'gold', ms);
      floatOn(ev.playerId, `+${ev.count} 张`, 'draw');
      showStage(
        `<div class="stage-inner"><div class="stage-big draw">+${ev.count}</div><div class="stage-text">${esc(
          name,
        )} 摸 <b>${ev.count}</b> 张牌</div></div>`,
        ms,
      );
      return ms;
    }
    case 'skill': {
      const ms = 1400;
      playSound('skill');
      ringSeat(ev.playerId, 'gold', ms);
      showStage(
        `<div class="stage-inner"><div class="stage-text">${esc(name)} 发动 <b>【${esc(ev.name)}】</b></div></div>`,
        ms,
      );
      return ms;
    }
    case 'dying': {
      const ms = 2000;
      playSound('damage');
      ringSeat(ev.playerId, 'red', ms);
      floatOn(ev.playerId, '濒死!', 'dying');
      showStage(
        `<div class="stage-turn" style="color:#ff6b64;border-color:rgba(224,87,79,.65)">${esc(name)} 濒死！</div>`,
        ms,
      );
      return ms;
    }
    case 'death': {
      const ms = 2000;
      playSound('death');
      ringSeat(ev.playerId, 'gray', ms);
      showStage(`<div class="stage-turn" style="color:#c9b48c">${esc(name)} 阵亡</div>`, ms);
      return ms;
    }
    case 'equip': {
      const ms = 1700;
      playSound(playedSound(ev.card.name, ev.card));
      ringSeat(ev.playerId, 'gold', ms);
      showStage(
        `<div class="stage-inner">${bigCard(ev.card)}<div class="stage-text">${esc(name)} 装备 <b>【${esc(
          ev.card.name,
        )}】</b></div></div>`,
        ms,
        { originId: ev.playerId, fly: true },
      );
      return ms;
    }
    case 'discard': {
      const ms = 2000;
      playSound('card');
      ringSeat(ev.playerId, 'gold', ms);
      const cards = ev.cards.slice(0, 4).map((c) => midCard(c)).join('');
      showStage(
        `<div class="stage-inner"><div class="stage-cards">${cards}</div><div class="stage-text">${esc(
          name,
        )} 弃置 <b>${ev.cards.length}</b> 张牌</div></div>`,
        ms,
      );
      return ms;
    }
    case 'gain': {
      const ms = 1700;
      playSound('draw');
      ringSeat(ev.playerId, 'gold', ms);
      const card = ev.card ? bigCard(ev.card) : '';
      showStage(
        `<div class="stage-inner">${card}<div class="stage-text">${esc(name)} 获得 ${
          ev.card ? `<b>【${esc(ev.card.name)}】</b>` : `<b>${ev.count ?? 1}</b> 张牌`
        }</div></div>`,
        ms,
      );
      return ms;
    }
    case 'note': {
      const ms = 1600;
      if (ev.playerId) ringSeat(ev.playerId, ev.tone === 'damage' ? 'red' : 'gold', ms);
      showStage(`<div class="stage-inner"><div class="stage-text">${esc(ev.text)}</div></div>`, ms);
      return ms;
    }
  }
  return 800;
}

function toast(text: string): void {
  const t = $('#toast');
  t.textContent = text;
  t.classList.remove('hidden');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.add('hidden'), 3200);
}

// ───────────────────────── 连接 ─────────────────────────

function connect(): void {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}/ws`);
  ws.addEventListener('open', () => {
    countdownSyncedRoom = '';
    send({ t: 'hello', deviceId });
    render();
  });
  ws.addEventListener('message', (ev) => {
    let msg: ServerMessage;
    try {
      msg = JSON.parse(String(ev.data)) as ServerMessage;
    } catch {
      return;
    }
    onMessage(msg);
  });
  ws.addEventListener('close', () => {
    room = null;
    render();
    if (manualClose) return;
    toast('连接已断开，正在重连…');
    if (reconnectTimer) window.clearTimeout(reconnectTimer);
    reconnectTimer = window.setTimeout(connect, 1500);
  });
}

function onMessage(msg: ServerMessage): void {
  switch (msg.t) {
    case 'welcome':
      profile = msg.user;
      identityState = 'ready';
      if (pendingAi) {
        pendingAi = false;
        history.replaceState(null, '', location.pathname);
        send({ t: 'createBotRoom', maxPlayers: 5 });
      } else if (pendingRoom) {
        send({ t: 'joinRoom', code: pendingRoom });
      } else if (joinedCode) {
        send({ t: 'joinRoom', code: joinedCode });
      }
      break;
    case 'loginRequired':
      profile = null;
      identityState = 'login';
      room = null;
      view = null;
      joinedCode = '';
      localStorage.removeItem('sgs.room');
      settingsOpen = false;
      $('#screen-home').dataset.mode = '';
      break;
    case 'loggedOut':
      profile = null;
      identityState = 'login';
      room = null;
      view = null;
      joinedCode = '';
      localStorage.removeItem('sgs.room');
      settingsOpen = false;
      $('#screen-home').dataset.mode = '';
      resetEventLayer();
      toast('已退出登录');
      break;
    case 'profile':
      profile = msg.user;
      if (settingsOpen) toast('已保存');
      break;
    case 'room':
      room = msg.room;
      joinedCode = room.code;
      localStorage.setItem('sgs.room', joinedCode);
      if (countdownSyncedRoom !== room.code) {
        countdownSyncedRoom = room.code;
        send({ t: 'countdown', enabled: countdownEnabled });
      }
      if (pendingRoom && room.code === pendingRoom) {
        pendingRoom = '';
        history.replaceState(null, '', location.pathname);
      }
      if (room.state === 'lobby') {
        view = null;
        resetEventLayer();
      }
      break;
    case 'game': {
      handleIncomingView(msg.view);
      syncCountdown(msg.view);
      const rid = msg.view.request?.id ?? -1;
      if (rid !== lastReqId) {
        lastReqId = rid;
        selectedCardId = null;
        selectedAsName = null;
        selectedTargets = [];
        selectedCardIds = new Set();
      }
      break;
    }
    case 'left':
      room = null;
      view = null;
      joinedCode = '';
      localStorage.removeItem('sgs.room');
      resetEventLayer();
      break;
    case 'error':
      releaseAllBusy();
      toast(msg.message);
      break;
  }
  render();
}

// ───────────────────────── 渲染入口 ─────────────────────────

function render(): void {
  const inGame = !!room && room.state !== 'lobby';
  $('#screen-home').classList.toggle('hidden', inGame);
  $('#screen-game').classList.toggle('hidden', !inGame);
  if (!inGame) {
    if (room) renderLobby();
    else renderHome();
    renderOverlay();
    return;
  }
  primeCardArt();
  renderTopbar();
  renderMe();
  renderSeats();
  renderCenter();
  renderAction();
  renderOverlay();
  updateCountdowns();
}

// ───────────────────────── 首页 / 大厅 ─────────────────────────

function renderHome(): void {
  const box = $('#screen-home');

  if (identityState === 'pending') {
    box.dataset.mode = 'pending';
    box.innerHTML = '';
    box.append(
      h(
        'div',
        { className: 'home-box' },
        h('h1', { className: 'home-title', textContent: '三国杀' }),
        h('div', { className: 'home-sub', textContent: '正在进入…' }),
      ),
    );
    return;
  }

  if (identityState === 'login') {
    if (box.dataset.mode === 'login') return;
    box.dataset.mode = 'login';
    box.innerHTML = '';
    const input = h('input', {
      id: 'login-input',
      maxLength: 24,
      placeholder: '用户名（唯一ID，2~24 位）',
      autocomplete: 'off',
      spellcheck: 'false',
    } as Record<string, unknown>);
    const err = h('div', { className: 'err' });
    let enterBtn: HTMLButtonElement | null = null;
    const submit = () => {
      const username = input.value.trim();
      if (!username) {
        err.textContent = '请输入用户名';
        return;
      }
      err.textContent = '';
      busyButton(enterBtn, '进入中…', 5000);
      send({ t: 'login', username });
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
    enterBtn = h('button', {
      className: 'btn primary login-btn',
      textContent: '进入',
      onclick: submit,
    } as Record<string, unknown>);
    box.append(
      h(
        'div',
        { className: 'home-box' },
        h('h1', { className: 'home-title', textContent: '三国杀' }),
        h('div', { className: 'home-sub', textContent: '这台设备第一次来，先起个用户名' }),
        h('div', { className: 'field' }, h('label', { textContent: '用户名' }), input),
        err,
        enterBtn,
        h(
          'div',
          { className: 'home-tip' },
          '用户名就是你的唯一ID，展示名默认与它相同，进入后可在设置里修改。',
          h('br'),
          '同一设备下次会自动进入这个用户；无需密码。',
        ),
      ),
    );
    window.setTimeout(() => input.focus(), 10);
    return;
  }

  // 已登录
  if (box.dataset.mode === 'home' && box.contains(document.activeElement)) return;
  box.dataset.mode = 'home';
  box.innerHTML = '';
  const me = profile!;

  const codeInput = h('input', {
    id: 'code-input',
    maxLength: 6,
    placeholder: '4 位房间号',
    value: pendingRoom,
  });
  const err = h('div', { className: 'err' });

  const aiBtn = h('button', {
    className: 'btn primary ai-btn',
    textContent: '人机 5 人局（你 + 4 个电脑）',
    onclick: (e: Event) => {
      busyButton(e.currentTarget as HTMLButtonElement, '创建中…', 5000);
      send({ t: 'createBotRoom', maxPlayers: 5 });
    },
  } as Record<string, unknown>);

  const joinBtn = h('button', {
    className: 'btn',
    textContent: '加入',
    onclick: (e: Event) => {
      const code = codeInput.value.trim().toUpperCase();
      if (!code) {
        err.textContent = '请输入房间号';
        return;
      }
      err.textContent = '';
      busyButton(e.currentTarget as HTMLButtonElement, '加入中…');
      send({ t: 'joinRoom', code });
    },
  } as Record<string, unknown>);
  codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') joinBtn.click();
  });

  const createGrid = h('div', { className: 'create-grid' });
  for (const n of [5, 6, 7, 8]) {
    createGrid.append(
      h('button', {
        className: 'btn create-btn',
        textContent: `${n} 人房`,
        title: `创建一个 ${n} 人房间`,
        onclick: (e: Event) => {
          err.textContent = '';
          busyButton(e.currentTarget as HTMLButtonElement, '创建中…');
          send({ t: 'createRoom', maxPlayers: n });
        },
      } as Record<string, unknown>),
    );
  }

  box.append(
    h(
      'div',
      { className: 'home-box' },
      h('h1', { className: 'home-title', textContent: '三国杀' }),
      h('div', { className: 'home-sub', textContent: '标准包身份场 · 局域网联机' }),
      h(
        'div',
        { className: 'profile-card' },
        h(
          'div',
          { className: 'profile-main' },
          h('div', { className: 'profile-name', textContent: me.name }),
          h('div', { className: 'profile-id', textContent: `@${me.id}` }),
        ),
        h('button', { className: 'btn small', textContent: '设置', onclick: openSettings } as Record<string, unknown>),
      ),
      aiBtn,
      h('div', { className: 'home-section-title', textContent: '创建联机房间' }),
      createGrid,
      h('div', { className: 'home-section-title', textContent: '加入房间' }),
      h('div', { className: 'join-row' }, codeInput, joinBtn),
      err,
      h(
        'div',
        { className: 'home-tip' },
        '人机局直接开局；联机房间创建后把邀请链接发给朋友，打开即自动加入。',
        h('br'),
        '5~8 人身份场，身份与武将随机，主公首回合。',
      ),
    ),
  );
}

function renderLobby(): void {
  const box = $('#screen-home');
  box.dataset.mode = 'lobby';
  box.innerHTML = '';
  if (!room) return;
  const isHost = isHostMe();
  const hostId = room.hostId;
  const link = inviteUrl(room.code);

  const copyBtn = h('button', {
    className: 'btn small',
    textContent: '复制邀请链接',
    onclick: () => void copyText(link, '邀请链接已复制'),
  } as Record<string, unknown>);

  const list = h('div', { className: 'player-list' });
  room.players.forEach((p) => {
    list.append(
      h(
        'div',
        { className: 'player-row' },
        h('span', { className: 'seatno', textContent: `${p.seat + 1}` }),
        h('span', { className: 'pname', textContent: p.name }),
        h('span', { className: 'pid', textContent: `@${p.id}` }),
        p.id === hostId ? h('span', { className: 'tag', textContent: '房主' }) : null,
        !p.connected ? h('span', { className: 'offline', textContent: '离线' }) : null,
        p.id === myPid() ? h('span', { className: 'tag', textContent: '你' }) : null,
      ),
    );
  });

  const canStart = room.players.length >= 5 && room.players.length <= room.maxPlayers;
  const startBtn = h('button', {
    className: 'btn primary',
    textContent: canStart ? '开始游戏' : `还差 ${Math.max(0, 5 - room.players.length)} 人`,
    disabled: !canStart || !isHost,
    onclick: (e: Event) => {
      busyButton(e.currentTarget as HTMLButtonElement, '开始中…', 6000);
      send({ t: 'start' });
    },
  } as Record<string, unknown>);

  const leaveBtn = h('button', {
    className: 'btn ghost',
    textContent: '离开',
    onclick: () => {
      send({ t: 'leave' });
      joinedCode = '';
      localStorage.removeItem('sgs.room');
      room = null;
      render();
    },
  } as Record<string, unknown>);

  box.append(
    h(
      'div',
      { className: 'home-box lobby-box' },
      h('div', { className: 'room-code-label', textContent: '房间号' }),
      h('div', { className: 'room-code', textContent: room.code }),
      h('div', { className: 'home-sub', textContent: `${room.players.length} / ${room.maxPlayers} 人 · 需要 5~8 人` }),
      h(
        'div',
        { className: 'invite-row' },
        h('input', { className: 'invite-input', readOnly: true, value: link } as Record<string, unknown>),
        copyBtn,
      ),
      list,
      h(
        'div',
        { className: 'home-row' },
        startBtn,
        leaveBtn,
        h('button', { className: 'btn ghost', textContent: '设置', onclick: openSettings } as Record<string, unknown>),
      ),
      h(
        'div',
        { className: 'home-tip' },
        '开始后每人从 3 名武将中选择 1 名，主公额外 +1 体力上限。',
        h('br'),
        '把上面的邀请链接发给朋友，他们打开后会直接进入这个房间。',
      ),
    ),
  );
}

// ───────────────────────── 游戏：顶部 / 座位 / 中央 ─────────────────────────

function renderTopbar(): void {
  const bar = $('#topbar');
  bar.innerHTML = '';
  if (!room || !view) return;
  bar.append(
    h('span', { className: 'top-code', textContent: `房间 ${room.code}` }),
    h('span', { className: 'top-meta', textContent: `第 ${view.round} 轮 · ${phaseName(view.phase)}` }),
    h('span', { className: 'top-meta', textContent: `牌堆 ${view.deckCount} · 弃牌 ${view.discardCount}` }),
    h('span', { className: 'top-spacer' }),
    h('span', {
      className: 'top-meta',
      textContent: `${profile?.name ?? ''}${view.yourIdentity ? `（${IDENTITY_LABEL[view.yourIdentity]}）` : ''}`,
      title: profile ? `@${profile.id}` : '',
    }),
    h('button', {
      className: 'btn small',
      textContent: '邀请',
      title: '复制房间邀请链接',
      onclick: () => void copyText(inviteUrl(room!.code), '邀请链接已复制'),
    } as Record<string, unknown>),
    h('button', {
      className: 'btn small ghost',
      textContent: '设置',
      onclick: openSettings,
    } as Record<string, unknown>),
    h('button', {
      className: 'btn small ghost',
      textContent: '离开',
      onclick: () => {
        if (confirm('离开当前对局？')) {
          manualClose = false;
          send({ t: 'leave' });
          joinedCode = '';
          localStorage.removeItem('sgs.room');
          room = null;
          view = null;
          render();
        }
      },
    } as Record<string, unknown>),
  );
}

function phaseName(p: string): string {
  return { start: '开始', judge: '判定', draw: '摸牌', play: '出牌', discard: '弃牌', end: '结束' }[p] ?? p;
}

function renderSeats(): void {
  const box = $('#seats');
  box.innerHTML = '';
  if (!view) return;
  const me = view.players.find((p) => p.seat === view!.yourSeat);
  const mySeat = me?.seat ?? view.yourSeat;
  const n = view.players.length;
  const others = view.players.filter((p) => p.seat !== mySeat);
  const targetable = targetablePlayers();

  // 桌面环形的范围要避开底部手牌，随窗口/手牌高度自适应
  const table = $('#table');
  const tableW = table?.clientWidth ?? 1200;
  const tableH = table?.clientHeight ?? 800;
  const meH = $('#me')?.offsetHeight ?? 160;
  const areaH = Math.max(280, tableH - meH - 12);
  const cx = tableW / 2;
  const cy = areaH / 2 + 6;
  const rx = Math.max(130, Math.min(tableW * 0.4, tableW / 2 - 96));
  const ry = Math.max(70, Math.min(areaH * 0.4, areaH / 2 - 60, 300));

  for (const p of others) {
    const d = (p.seat - mySeat + n) % n;
    const angle = ((90 + (d * 360) / n) * Math.PI) / 180;
    const x = cx + rx * Math.cos(angle);
    const y = cy + ry * Math.sin(angle);
    const node = seatEl(p, targetable.has(p.id), selectedTargets.includes(p.id));
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    box.append(node);
  }
}

function seatEl(p: PlayerPublic, canTarget: boolean, chosen: boolean): HTMLElement {
  const cls = ['seat'];
  if (p.isCurrent) cls.push('current');
  if (!p.alive) cls.push('dead');
  if (canTarget) cls.push('targetable');
  if (chosen) cls.push('targetchosen');
  const el = h('div', { className: cls.join(' ') });
  el.dataset.pid = p.id;
  const hero = p.heroName ?? '未选将';
  const hp = hpOf(p);
  const ident = p.identity ? IDENTITY_LABEL[p.identity] : '?';

  el.append(
    h('img', {
      className: 'seat-portrait',
      src: heroArtSrc(p.heroName, p.kingdom, false),
      alt: '',
      draggable: false,
      onerror: (event: Event) => {
        const img = event.currentTarget as HTMLImageElement;
        img.onerror = null;
        img.src = `./assets/art/hero-${p.kingdom}.webp`;
      },
    } as Record<string, unknown>),
    h(
      'div',
      { className: 'seat-content' },
      h(
        'div',
        { className: 'seat-head' },
        h('span', { className: `kingdom ${p.kingdom}`, textContent: KINGDOM_LABEL[p.kingdom] }),
        h('span', { className: 'seat-name', textContent: p.name }),
        h('span', { className: `chip ${p.identity ? IDENTITY_CLASS[p.identity] : ''}`, textContent: ident }),
      ),
      h('div', { className: 'seat-hero', textContent: `${hero}${p.alive ? '' : ' · 阵亡'}` }),
      h(
        'div',
        { className: 'seat-hp' },
        ...Array.from({ length: Math.max(hp.max, 0) }, (_, i) => h('span', { className: `hp-dot ${i < hp.hp ? 'on' : ''}` })),
        h('span', { className: 'hp-num', textContent: `${Math.max(0, hp.hp)}/${hp.max}` }),
      ),
      h(
        'div',
        { className: 'seat-cards' },
        h('span', { className: 'handcount', textContent: `手牌 ${p.handCount}` }),
        !p.connected ? h('span', { className: 'offline', textContent: '掉线' }) : null,
      ),
    ),
  );

  const equips = Object.entries(p.equips).filter(([, c]) => !!c);
  if (equips.length) {
    el.append(
      h(
        'div',
        { className: 'seat-equips' },
        ...equips.map(([slot, c]) =>
          h('span', { className: `chip ${cardColor(c!) === 'red' ? 'red' : ''}`, textContent: `${SLOT_PREFIX[slot] ?? ''} ${c!.name}` }),
        ),
      ),
    );
  }
  if (p.judgeZone.length) {
    el.append(
      h('div', { className: 'seat-equips' }, ...p.judgeZone.map((c) => h('span', { className: 'chip warn', textContent: c.name }))),
    );
  }

  if (canTarget) {
    el.addEventListener('click', () => toggleTarget(p.id));
  }
  return el;
}

function renderCenter(): void {
  const c = $('#center');
  c.innerHTML = '';
  if (!view) return;
  if (view.winner) {
    c.append(
      h('div', { className: 'result-banner' }, h('div', { className: 'result-title', textContent: view.winner.text })),
    );
    return;
  }
  const current = view.players.find((p) => p.id === view!.currentPlayerId);
  c.append(
    h('div', { className: 'center-phase', textContent: phaseName(view.phase) }),
    h('div', { className: 'center-sub', textContent: current ? `${current.name} 的回合` : '' }),
    h(
      'div',
      { className: 'center-piles' },
      h(
        'span',
        { className: 'pile draw-pile' },
        h('img', { src: './assets/art/card-back.webp', alt: '', draggable: false } as Record<string, unknown>),
        `牌堆 ${view.deckCount}`,
      ),
      h('span', { className: 'pile', textContent: `弃牌 ${view.discardCount}` }),
    ),
  );
}

function renderMe(): void {
  const box = $('#me');
  box.innerHTML = '';
  if (!view) return;
  const me = view.players.find((p) => p.seat === view!.yourSeat);
  if (!me) return;
  const info = h('div', { className: 'my-info' });
  info.dataset.pid = me.id;
  const hp = hpOf(me);
  info.append(
    h('img', {
      className: 'my-portrait',
      src: heroArtSrc(me.heroName, me.kingdom, false),
      alt: me.heroName ?? '',
      draggable: false,
      onerror: (event: Event) => {
        const img = event.currentTarget as HTMLImageElement;
        img.onerror = null;
        img.src = `./assets/art/hero-${me.kingdom}.webp`;
      },
    } as Record<string, unknown>),
    h('div', { className: 'my-name', textContent: `${me.name}${me.identity ? ` · ${IDENTITY_LABEL[me.identity]}` : ''}` }),
    h('div', { className: 'my-sub', textContent: `${me.heroName ?? ''}（${KINGDOM_LABEL[me.kingdom]}）` }),
    h(
      'div',
      { className: 'seat-hp' },
      ...Array.from({ length: Math.max(hp.max, 0) }, (_, i) => h('span', { className: `hp-dot ${i < hp.hp ? 'on' : ''}` })),
      h('span', { className: 'hp-num', textContent: `${Math.max(0, hp.hp)}/${hp.max}` }),
    ),
  );
  if (view.yourSkills.length) {
    info.append(
      h(
        'div',
        { className: 'my-equips' },
        ...view.yourSkills.map((s) => h('span', { className: 'chip warn', title: s.desc, textContent: s.name })),
      ),
    );
  }
  const equips = Object.entries(me.equips).filter(([, c]) => !!c);
  if (equips.length) {
    info.append(
      h(
        'div',
        { className: 'my-equips' },
        ...equips.map(([slot, c]) => h('span', { className: 'chip', textContent: `${SLOT_PREFIX[slot] ?? ''} ${c!.name}` })),
      ),
    );
  }
  if (me.judgeZone.length) {
    info.append(h('div', { className: 'my-equips' }, ...me.judgeZone.map((c) => h('span', { className: 'chip warn', textContent: c.name }))));
  }

  const hand = h('div', { className: 'hand' });
  if (view.yourHand.length === 0) {
    hand.append(h('div', { className: 'hand-empty', textContent: '手牌为空' }));
  } else {
    const req = view.request?.request;
    const interactive = !pendingAction && (!latestView || view === latestView);
    for (const card of view.yourHand) {
      const node = cardEl(card);
      let mode: 'play' | 'cards' | 'respond' | null = null;
      if (!interactive) mode = null;
      else if (req?.kind === 'play' && req.options.some((o) => o.cardId === card.id)) mode = 'play';
      else if (req?.kind === 'cards' && req.cards.some((c) => c.id === card.id)) mode = 'cards';
      else if (req?.kind === 'respond' && req.cards.some((c) => c.id === card.id)) mode = 'respond';
      if (!mode) {
        node.classList.add('disabled');
        hand.append(node);
        continue;
      }
      node.classList.add('selectable');
      if (mode === 'play' && selectedCardId === card.id) node.classList.add('selected');
      if (mode === 'cards' && selectedCardIds.has(card.id)) node.classList.add('selected');
      node.addEventListener('click', () => {
        if (mode === 'play' && req?.kind === 'play') onPickHandCard(card, req);
        else if (mode === 'cards' && req?.kind === 'cards') toggleCardSel(card.id, req);
        else if (mode === 'respond' && req?.kind === 'respond') {
          send({ t: 'action', id: view!.request!.id, response: { cards: [card.id] } });
        }
      });
      hand.append(node);
    }
  }
  box.append(info, hand);
}

function toggleCardSel(id: string, req: Extract<Request, { kind: 'cards' }>): void {
  if (selectedCardIds.has(id)) selectedCardIds.delete(id);
  else if (selectedCardIds.size < req.max) selectedCardIds.add(id);
  render();
}

function onPickHandCard(card: Card, req: Extract<Request, { kind: 'play' }>): void {
  const opts = req.options.filter((o) => o.cardId === card.id);
  if (opts.length === 0) return;
  if (selectedCardId === card.id) {
    selectedCardId = null;
    selectedAsName = null;
    selectedTargets = [];
  } else {
    selectedCardId = card.id;
    selectedAsName = opts.length === 1 ? opts[0].asName : null;
    selectedTargets = [];
  }
  render();
}

// ───────────────────────── 操作区 ─────────────────────────

function currentOption(req: Extract<Request, { kind: 'play' }>): PlayOption | undefined {
  if (!selectedCardId || !selectedAsName) return undefined;
  return req.options.find((o) => o.cardId === selectedCardId && o.asName === selectedAsName);
}

function targetablePlayers(): Set<string> {
  const set = new Set<string>();
  const req = view?.request?.request;
  if (!req) return set;
  if (req.kind === 'targets') req.targets.forEach((id) => set.add(id));
  if (req.kind === 'play') {
    const opt = currentOption(req);
    if (opt) opt.targets.forEach((id) => set.add(id));
  }
  return set;
}

function toggleTarget(id: string): void {
  const req = view?.request?.request;
  if (!req) return;
  if (req.kind === 'targets') {
    if (selectedTargets.includes(id)) selectedTargets = selectedTargets.filter((x) => x !== id);
    else if (selectedTargets.length < req.max) selectedTargets.push(id);
    render();
    return;
  }
  if (req.kind === 'play') {
    const opt = currentOption(req);
    if (!opt) return;
    if (selectedTargets.includes(id)) selectedTargets = selectedTargets.filter((x) => x !== id);
    else if (selectedTargets.length < opt.maxTargets) selectedTargets.push(id);
    render();
  }
}

function renderAction(): void {
  const box = $('#action');
  box.innerHTML = '';
  const table = $('#table');
  if (!view) {
    box.classList.add('hidden');
    table?.classList.remove('actioning');
    return;
  }
  const env = view.request;
  const stale = !!latestView && view !== latestView;
  const canAct = !!env && !pendingAction && !stale;
  const show = canAct || !!view.winner;
  box.classList.toggle('hidden', !show);
  table?.classList.toggle('actioning', show);
  if (!show) return;
  box.classList.toggle('attention', canAct);
  if (canAct) box.append(countdownEl());
  if (view.winner) {
    if (room && isHostMe()) {
      box.append(
        h('span', { className: 'act-title', textContent: view.winner.text }),
        h('span', { className: 'act-spacer' }),
        h('button', {
          className: 'btn primary',
          textContent: '再来一局',
          onclick: (e: Event) => {
            busyButton(e.currentTarget as HTMLButtonElement, '准备中…', 6000);
            send({ t: 'restart' });
          },
        } as Record<string, unknown>),
      );
    } else {
      box.append(h('span', { className: 'waiting', textContent: '对局结束，等待房主开启下一局…' }));
    }
    return;
  }
  if (!canAct || !env) return;
  const req = env.request;
  switch (req.kind) {
    case 'play':
      renderPlayAction(box, req);
      return;
    case 'respond':
      renderRespondAction(box, req);
      return;
    case 'cards':
      renderCardsAction(box, req);
      return;
    case 'targets':
      renderTargetsAction(box, req);
      return;
    case 'option':
      renderOptionAction(box, req);
      return;
    default:
      box.append(h('span', { className: 'waiting', textContent: req.title }));
  }
}

function renderPlayAction(box: HTMLElement, req: Extract<Request, { kind: 'play' }>): void {
  const opt = currentOption(req);
  const opts = selectedCardId ? req.options.filter((o) => o.cardId === selectedCardId) : [];

  const left = h(
    'div',
    { className: 'act-prompt' },
    h('div', { className: 'act-title', textContent: '出牌阶段' }),
    h('div', {
      className: 'act-hint',
      textContent: opt
        ? opt.targets.length === 0
          ? '无需选择目标'
          : opt.targets.length === 1 && opt.targets[0] === myPid()
            ? '目标：自己'
            : `点击座位选择目标（已选 ${selectedTargets.length}/${opt.maxTargets}）`
        : selectedCardId
          ? '选择一种使用方式'
          : '点击手牌使用，或直接结束出牌',
    }),
  );
  box.append(left);

  if (opts.length > 1) {
    const group = h('div', { className: 'act-group' });
    for (const o of opts) {
      group.append(
        h('button', {
          className: `btn small ${selectedAsName === o.asName ? 'primary' : ''}`,
          textContent: o.label,
          onclick: () => {
            selectedAsName = o.asName;
            selectedTargets = [];
            render();
          },
        } as Record<string, unknown>),
      );
    }
    box.append(group);
  }

  const skills = h('div', { className: 'act-group' });
  for (const s of req.skills) {
    skills.append(
      h('button', {
        className: 'btn small',
        textContent: s.label,
        title: s.desc ?? '',
        onclick: () => {
          send({ t: 'action', id: view!.request!.id, response: { option: s.value } });
          selectedCardId = null;
          selectedAsName = null;
          selectedTargets = [];
        },
      } as Record<string, unknown>),
    );
  }
  if (req.skills.length) box.append(skills);

  box.append(h('span', { className: 'act-spacer' }));

  if (selectedCardId) {
    box.append(
      h('button', {
        className: 'btn small ghost',
        textContent: '取消',
        onclick: () => {
          selectedCardId = null;
          selectedAsName = null;
          selectedTargets = [];
          render();
        },
      } as Record<string, unknown>),
    );
    const need = opt ? (opt.targets.length === 1 && opt.targets[0] === myPid() ? 0 : opt.targets.length ? 1 : 0) : 99;
    const ok = !!opt && selectedTargets.length >= need && selectedTargets.length <= (opt.maxTargets || 1);
    box.append(
      h('button', {
        className: 'btn primary',
        textContent: '确定',
        disabled: !ok,
        onclick: () => {
          if (!opt) return;
          send({
            t: 'action',
            id: view!.request!.id,
            response: {
              option: 'play',
              asName: opt.asName,
              cards: [opt.cardId],
              targets: opt.targets.length === 1 && opt.targets[0] === myPid() ? [myPid()] : selectedTargets,
            },
          });
          selectedCardId = null;
          selectedAsName = null;
          selectedTargets = [];
          render();
        },
      } as Record<string, unknown>),
    );
  } else {
    box.append(
      h('button', {
        className: 'btn',
        textContent: '结束出牌',
        onclick: () => {
          send({ t: 'action', id: view!.request!.id, response: { option: 'end' } });
          render();
        },
      } as Record<string, unknown>),
    );
  }
}

function renderRespondAction(box: HTMLElement, req: Extract<Request, { kind: 'respond' }>): void {
  const inHand = (id: string) => (view?.yourHand ?? []).some((c) => c.id === id);
  const extra = req.cards.filter((c) => !inHand(c.id));
  box.append(
    h(
      'div',
      { className: 'act-prompt' },
      h('div', { className: 'act-title', textContent: `请打出【${req.asName}】` }),
      h('div', { className: 'act-hint', textContent: req.title }),
    ),
  );
  const row = h('div', { className: 'act-cards' });
  for (const c of extra) {
    const node = cardEl(c, 'small');
    node.classList.add('selectable');
    node.addEventListener('click', () => {
      send({ t: 'action', id: view!.request!.id, response: { cards: [c.id] } });
    });
    row.append(node);
  }
  if (extra.length) box.append(row);
  for (const o of req.options) {
    box.append(
      h('button', {
        className: 'btn small',
        textContent: o.label,
        title: o.desc ?? '',
        onclick: () => send({ t: 'action', id: view!.request!.id, response: { option: o.value } }),
      } as Record<string, unknown>),
    );
  }
  if (req.allowPass) {
    box.append(
      h('button', {
        className: 'btn small ghost',
        textContent: '放弃',
        onclick: () => send({ t: 'action', id: view!.request!.id, response: { pass: true } }),
      } as Record<string, unknown>),
    );
  }
}

function renderCardsAction(box: HTMLElement, req: Extract<Request, { kind: 'cards' }>): void {
  const inHand = (id: string) => (view?.yourHand ?? []).some((c) => c.id === id);
  const extra = req.cards.filter((c) => !inHand(c.id));
  box.append(
    h(
      'div',
      { className: 'act-prompt' },
      h('div', { className: 'act-title', textContent: req.title }),
      h('div', {
        className: 'act-hint',
        textContent: `选择 ${req.min === req.max ? req.min : `${req.min}~${req.max}`} 张（已选 ${selectedCardIds.size}）${
          req.cards.length > extra.length ? ' · 手牌请直接点上方' : ''
        }`,
      }),
    ),
  );
  const row = h('div', { className: 'act-cards' });
  for (const c of extra) {
    const node = cardEl(c, 'small');
    if (selectedCardIds.has(c.id)) node.classList.add('selected');
    node.classList.add('selectable');
    node.addEventListener('click', () => toggleCardSel(c.id, req));
    row.append(node);
  }
  if (extra.length) box.append(row);
  box.append(h('span', { className: 'act-spacer' }));
  if (req.allowPass) {
    box.append(
      h('button', {
        className: 'btn small ghost',
        textContent: '取消',
        onclick: () => {
          send({ t: 'action', id: view!.request!.id, response: { pass: true } });
          selectedCardIds = new Set();
        },
      } as Record<string, unknown>),
    );
  }
  box.append(
    h('button', {
      className: 'btn primary',
      textContent: '确定',
      disabled: selectedCardIds.size < req.min || selectedCardIds.size > req.max,
      onclick: () => {
        send({ t: 'action', id: view!.request!.id, response: { cards: [...selectedCardIds] } });
        selectedCardIds = new Set();
        render();
      },
    } as Record<string, unknown>),
  );
}

function renderTargetsAction(box: HTMLElement, req: Extract<Request, { kind: 'targets' }>): void {
  box.append(
    h(
      'div',
      { className: 'act-prompt' },
      h('div', { className: 'act-title', textContent: req.title }),
      h('div', { className: 'act-hint', textContent: `点击座位选择目标（已选 ${selectedTargets.length}/${req.max}）` }),
    ),
    h('span', { className: 'act-spacer' }),
  );
  if (req.allowPass) {
    box.append(
      h('button', {
        className: 'btn small ghost',
        textContent: '放弃',
        onclick: () => {
          send({ t: 'action', id: view!.request!.id, response: { pass: true } });
          selectedTargets = [];
        },
      } as Record<string, unknown>),
    );
  }
  box.append(
    h('button', {
      className: 'btn primary',
      textContent: '确定',
      disabled: selectedTargets.length < req.min || selectedTargets.length > req.max,
      onclick: () => {
        send({ t: 'action', id: view!.request!.id, response: { targets: selectedTargets } });
        selectedTargets = [];
        render();
      },
    } as Record<string, unknown>),
  );
}

function renderOptionAction(box: HTMLElement, req: Extract<Request, { kind: 'option' }>): void {
  box.append(h('div', { className: 'act-prompt' }, h('div', { className: 'act-title', textContent: req.title })));
  for (const o of req.options) {
    box.append(
      h('button', {
        className: 'btn small primary',
        textContent: o.label,
        title: o.desc ?? '',
        onclick: () => send({ t: 'action', id: view!.request!.id, response: { option: o.value } }),
      } as Record<string, unknown>),
    );
  }
  if (req.allowPass) {
    box.append(
      h('button', {
        className: 'btn small ghost',
        textContent: '放弃',
        onclick: () => send({ t: 'action', id: view!.request!.id, response: { pass: true } }),
      } as Record<string, unknown>),
    );
  }
}

// ───────────────────────── 侧栏 / 浮层 ─────────────────────────

function openSettings(): void {
  settingsOpen = true;
  render();
}

function closeSettings(): void {
  settingsOpen = false;
  const ov = $('#overlay');
  ov.dataset.mode = '';
  delete ov.dataset.sig;
  render();
}

function renderSettings(ov: HTMLElement): void {
  if (!profile) return;
  const sig = `${profile.id}|${profile.name}`;
  if (ov.dataset.mode === 'settings' && ov.dataset.sig === sig && ov.querySelector('.settings-box')) return;
  ov.dataset.mode = 'settings';
  ov.dataset.sig = sig;
  ov.classList.remove('hidden');
  ov.innerHTML = '';
  const box = h('div', { className: 'overlay-box settings-box' });
  const nameInput = h('input', { maxLength: 16, value: profile.name } as Record<string, unknown>);
  const soundToggle = h('input', {
    type: 'checkbox',
    checked: isSoundEnabled(),
    onchange: (event: Event) => {
      const checked = (event.currentTarget as HTMLInputElement).checked;
      setSoundEnabled(checked);
      if (checked) playSound('click');
    },
  } as Record<string, unknown>);
  const volumeInput = h('input', {
    className: 'volume-input',
    type: 'range',
    min: 0,
    max: 100,
    step: 5,
    value: Math.round(soundVolume() * 100),
    oninput: (event: Event) => {
      setSoundVolume(Number((event.currentTarget as HTMLInputElement).value) / 100);
    },
    onchange: () => playSound('click'),
  } as Record<string, unknown>);
  const err = h('div', { className: 'err' });
  const save = () => {
    const name = nameInput.value.trim();
    if (!name) {
      err.textContent = '展示名字不能为空';
      return;
    }
    err.textContent = '';
    send({ t: 'updateName', name });
  };
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') save();
  });
  const countdownInput = h('input', {
    type: 'checkbox',
    checked: countdownEnabled,
  } as Record<string, unknown>);
  countdownInput.addEventListener('change', () => {
    countdownEnabled = countdownInput.checked;
    localStorage.setItem('sgs.countdown', countdownEnabled ? '1' : '0');
    if (room) countdownSyncedRoom = room.code;
    send({ t: 'countdown', enabled: countdownEnabled });
    updateCountdowns();
    toast(countdownEnabled ? '操作倒计时已开启' : '操作倒计时已关闭，你的操作不再限时');
  });

  box.append(
    h('div', { className: 'overlay-title', textContent: '设置' }),
    h('div', { className: 'overlay-sub', textContent: '用户名是唯一ID，展示名字只影响别人看到的名字。' }),
    h(
      'div',
      { className: 'settings-row' },
      h('span', { className: 'settings-label', textContent: '用户名' }),
      h('b', { textContent: `@${profile.id}` }),
    ),
    h(
      'div',
      { className: 'settings-row' },
      h('span', { className: 'settings-label', textContent: '设备ID' }),
      h('code', { title: deviceId, textContent: deviceId.length > 20 ? `${deviceId.slice(0, 20)}…` : deviceId }),
    ),
    h(
      'div',
      { className: 'settings-row' },
      h('span', { className: 'settings-label', textContent: '倒计时' }),
      h('label', { className: 'settings-check' }, countdownInput, h('span', { textContent: '启用操作倒计时' })),
    ),
    h('div', {
      className: 'settings-note',
      textContent: '关闭后不再显示倒计时，轮到你操作时也不会因超时被自动跳过。',
    }),
    h('div', { className: 'field' }, h('label', { textContent: '展示名字' }), nameInput),
    h('div', { className: 'settings-sep' }),
    h(
      'div',
      { className: 'settings-row' },
      h('span', { className: 'settings-label', textContent: '游戏音效' }),
      h('label', { className: 'sound-toggle' }, soundToggle, '出牌、伤害与回合提示'),
      h('button', {
        className: 'btn small ghost',
        textContent: '试听',
        onclick: () => playSound('skill'),
      } as Record<string, unknown>),
    ),
    h(
      'div',
      { className: 'settings-row' },
      h('span', { className: 'settings-label', textContent: '音量' }),
      volumeInput,
    ),
    err,
    h(
      'div',
      { className: 'settings-actions' },
      h('button', { className: 'btn primary', textContent: '保存', onclick: (e: Event) => {
        busyButton(e.currentTarget as HTMLButtonElement, '保存中…');
        save();
      } } as Record<string, unknown>),
      h('button', { className: 'btn ghost', textContent: '关闭', onclick: closeSettings } as Record<string, unknown>),
    ),
    h('div', { className: 'settings-sep' }),
    h('div', {
      className: 'overlay-sub',
      textContent: '退出登录只会解绑这台设备，用户数据保留；换台设备输入用户名即可重新登录。',
    }),
    h('button', {
      className: 'btn danger',
      textContent: '退出登录',
      onclick: (e: Event) => {
        if (room && !confirm('退出登录会离开当前房间，继续？')) return;
        busyButton(e.currentTarget as HTMLButtonElement, '退出中…', 6000);
        send({ t: 'logout' });
      },
    } as Record<string, unknown>),
  );
  ov.append(box);
}

function renderOverlay(): void {
  const ov = $('#overlay');
  if (settingsOpen && profile) {
    renderSettings(ov);
    return;
  }
  // 已经点了（选将/选牌），立刻收起浮层，等新视图回来再展示下一步
  if (pendingAction) {
    ov.classList.add('hidden');
    ov.innerHTML = '';
    if (ov.dataset.mode !== 'settings') ov.dataset.mode = '';
    return;
  }
  const req = view?.request?.request;
  if (!req || (req.kind !== 'pickCard' && req.kind !== 'chooseHero')) {
    ov.classList.add('hidden');
    ov.innerHTML = '';
    return;
  }
  ov.classList.remove('hidden');
  ov.innerHTML = '';
  const box = h('div', { className: 'overlay-box' });

  if (req.kind === 'pickCard') {
    const onlyPool = req.players.every((g) => g.id === '__pool');
    box.append(
      h(
        'div',
        { className: 'overlay-head' },
        h('div', { className: 'overlay-title', textContent: req.title }),
        countdownEl(),
      ),
    );
    box.append(
      h('div', {
        className: 'overlay-sub',
        textContent: onlyPool ? '点击一张亮出的牌获得。' : '点击一张牌；手牌只显示数量，随机抽取。',
      }),
    );
    const groups = h('div', { className: 'pick-groups' });
    for (const g of req.players) {
      const group = h('div', { className: 'pick-group' });
      group.append(
        h(
          'div',
          { className: 'pick-group-head' },
          h('b', { textContent: g.name }),
          g.id === '__pool' ? null : h('span', { className: 'act-hint', textContent: `手牌 ${g.handCount}` }),
        ),
      );
      const cards = h('div', { className: 'pick-cards' });
      for (const c of g.cards) {
        const node = cardEl(c, 'small');
        node.classList.add('selectable');
        node.addEventListener('click', () => {
          send({ t: 'action', id: view!.request!.id, response: { pick: { playerId: g.id, cardId: c.id } } });
        });
        cards.append(node);
      }
      if (g.id !== '__pool' && g.handCount > 0) {
        cards.append(
          h('button', {
            className: 'pick-hand',
            textContent: `随机手牌 ×${g.handCount}`,
            onclick: () => send({ t: 'action', id: view!.request!.id, response: { pick: { playerId: g.id, hand: true } } }),
          } as Record<string, unknown>),
        );
      }
      group.append(cards);
      groups.append(group);
    }
    box.append(groups);
    if (req.allowPass) {
      box.append(
        h('div', { style: 'margin-top:14px;text-align:right' },
          h('button', {
            className: 'btn ghost',
            textContent: '取消',
            onclick: () => send({ t: 'action', id: view!.request!.id, response: { pass: true } }),
          } as Record<string, unknown>),
        ),
      );
    }
  } else {
    box.append(
      h(
        'div',
        { className: 'overlay-head' },
        h('div', { className: 'overlay-title', textContent: '选择武将' }),
        countdownEl(),
      ),
    );
    box.append(h('div', { className: 'overlay-sub', textContent: '每人从 3 名武将中选择 1 名，选定后不可更改。' }));
    const grid = h('div', { className: 'hero-grid' });
    for (const hero of req.heroes) {
      grid.append(heroCardEl(hero, () => {
        send({ t: 'action', id: view!.request!.id, response: { option: hero.key } });
        toast(`已选择 ${hero.name}`);
      }));
    }
    box.append(grid);
  }

  ov.append(box);
}

function heroCardEl(hero: Hero, onclick: () => void): HTMLElement {
  const card = h('button', { className: 'hero-card', onclick } as Record<string, unknown>);
  card.append(
    h('div', { className: `hero-art ${hero.kingdom}` },
      h('img', {
        src: heroArtSrc(hero.name, hero.kingdom, false),
        alt: `${KINGDOM_LABEL[hero.kingdom]}势力武将`,
        draggable: false,
        onerror: (event: Event) => {
          const img = event.currentTarget as HTMLImageElement;
          img.onerror = null;
          img.src = `./assets/art/hero-${hero.kingdom}.webp`;
        },
      } as Record<string, unknown>),
    ),
    h(
      'div',
      { className: 'hero-name' },
      h('span', { className: `kingdom ${hero.kingdom}`, textContent: KINGDOM_LABEL[hero.kingdom] }),
      hero.name,
    ),
    h('div', { className: 'hero-meta', textContent: `体力上限 ${hero.hp}` }),
  );
  for (const s of hero.skills) {
    card.append(
      h('div', { className: 'hero-skill' }, h('b', { textContent: s.name }), h('br'), h('span', { textContent: s.desc })),
    );
  }
  return card;
}

function cardEl(card: Card, size?: 'small'): HTMLButtonElement {
  const cls = ['card', cardColor(card) === 'red' ? 'red' : 'black', `t-${card.type}`];
  if (size === 'small') cls.push('small');
  if (card.name.length >= 4) cls.push('name-long');
  if (card.name.length >= 5) cls.push('name-xlong');
  const official = officialCards.has(card.name);
  if (official) cls.push('official');
  const node = h('button', { className: cls.join(' '), title: CARD_RULES[card.name] ?? cardLabel(card) } as Record<string, unknown>);
  const art = CARD_ART[card.name];
  const artBox = h('span', { className: 'card-art' });
  if (art) {
    artBox.append(
      h('img', {
        src: `./assets/art/cards/${art.src}.webp`,
        alt: '',
        draggable: false,
        style: art.filter ? `filter:${art.filter}` : undefined,
      } as Record<string, unknown>),
    );
  }
  artBox.append(
    h('span', { className: 'card-seal', textContent: card.type === 'equip' ? '器' : card.type === 'basic' ? '武' : '策' }),
  );
  const nameBox = h('span', { className: 'cname' });
  for (const ch of card.name) nameBox.append(h('span', { textContent: ch }));
  const slotText =
    card.slot === 'weapon' ? `攻${card.range}` : card.slot === 'armor' ? '防具' : card.slot === 'horsePlus' ? '+1马' : card.slot === 'horseMinus' ? '-1马' : '';
  node.append(
    h('span', { className: 'card-corner' },
      h('span', { className: 'rank', textContent: rankLabel(card.rank) }),
      h('span', { className: 'suit', textContent: SUIT_LABEL[card.suit] }),
    ),
    nameBox,
    artBox,
    h('span', { className: 'card-foot' },
      h('span', { className: 'ctype', textContent: TYPE_LABEL[card.type] }),
      slotText ? h('span', { className: 'cslot', textContent: slotText }) : null,
    ),
  );
  if (official) {
    const face = h('img', {
      className: 'official-face',
      src: officialPath(card.name, false),
      alt: '',
      draggable: false,
      onerror: () => {
        node.classList.remove('official');
        face.remove();
      },
    } as Record<string, unknown>);
    node.append(face);
  }
  return node;
}

// ───────────────────────── 启动 ─────────────────────────

document.addEventListener(
  'click',
  (e) => {
    const btn = (e.target as HTMLElement | null)?.closest('button');
    if (!btn || (btn as HTMLButtonElement).disabled) return;
    primeAudio();
    playSound('click');
    btn.classList.add('pressed');
    window.setTimeout(() => btn.classList.remove('pressed'), 160);
  },
  true,
);

loadOfficialArt();
connect();
render();

// 平板旋转/窗口变化时重新排列环形座位与手牌
let resizeTimer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (room && view) render();
  }, 80);
});
