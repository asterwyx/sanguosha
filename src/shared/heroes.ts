// 标准包 25 名武将

import type { Hero } from './types.js';

export const HEROES: Hero[] = [
  // ── 魏 ────────────────────────────────────────────────
  {
    key: 'caocao',
    name: '曹操',
    kingdom: 'wei',
    hp: 4,
    skills: [
      { name: '奸雄', desc: '受到伤害后，可获得造成伤害的牌。' },
      { name: '护驾', desc: '主公技。你需要使用/打出闪时，魏势力角色可代为打出。', lord: true },
    ],
  },
  {
    key: 'simayi',
    name: '司马懿',
    kingdom: 'wei',
    hp: 3,
    skills: [
      { name: '反馈', desc: '受到伤害后，可获得伤害来源的一张牌。' },
      { name: '鬼才', desc: '判定牌生效前，可打出一张手牌代替之。' },
    ],
  },
  {
    key: 'xiahoudun',
    name: '夏侯惇',
    kingdom: 'wei',
    hp: 4,
    skills: [{ name: '刚烈', desc: '受到伤害后判定，若不为红桃，伤害来源选择弃两张手牌或受到 1 点伤害。' }],
  },
  {
    key: 'zhangliao',
    name: '张辽',
    kingdom: 'wei',
    hp: 4,
    skills: [{ name: '突袭', desc: '摸牌阶段可放弃摸牌，改为获得至多两名其他角色各一张手牌。' }],
  },
  {
    key: 'xuchu',
    name: '许褚',
    kingdom: 'wei',
    hp: 4,
    skills: [{ name: '裸衣', desc: '摸牌阶段可少摸一张，本回合杀或决斗造成的伤害 +1。' }],
  },
  {
    key: 'guojia',
    name: '郭嘉',
    kingdom: 'wei',
    hp: 3,
    skills: [
      { name: '天妒', desc: '判定牌生效后，可获得之。' },
      { name: '遗计', desc: '受到伤害后摸两张牌，可将这些牌交给任意角色。' },
    ],
  },
  {
    key: 'zhenji',
    name: '甄姬',
    kingdom: 'wei',
    hp: 3,
    skills: [
      { name: '倾国', desc: '可将一张黑色手牌当闪使用或打出。' },
      { name: '洛神', desc: '准备阶段可判定，若为黑色则获得判定牌并可重复。' },
    ],
  },

  // ── 蜀 ────────────────────────────────────────────────
  {
    key: 'liubei',
    name: '刘备',
    kingdom: 'shu',
    hp: 4,
    skills: [
      { name: '仁德', desc: '出牌阶段可将任意张手牌交给其他角色，当回合累计给出两张后回复 1 点体力。' },
      { name: '激将', desc: '主公技。你需要使用/打出杀时，蜀势力角色可代为打出。', lord: true },
    ],
  },
  {
    key: 'guanyu',
    name: '关羽',
    kingdom: 'shu',
    hp: 4,
    skills: [{ name: '武圣', desc: '可将一张红色牌当杀使用或打出。' }],
  },
  {
    key: 'zhangfei',
    name: '张飞',
    kingdom: 'shu',
    hp: 4,
    skills: [{ name: '咆哮', desc: '出牌阶段使用杀无次数限制。' }],
  },
  {
    key: 'zhugeliang',
    name: '诸葛亮',
    kingdom: 'shu',
    hp: 3,
    skills: [
      { name: '观星', desc: '准备阶段观看牌堆顶 X 张牌（X 为存活角色数且至多 5），任意数量置于牌堆顶或底。' },
      { name: '空城', desc: '没有手牌时，不能成为杀或决斗的目标。' },
    ],
  },
  {
    key: 'zhaoyun',
    name: '赵云',
    kingdom: 'shu',
    hp: 4,
    skills: [{ name: '龙胆', desc: '可将杀当闪、闪当杀使用或打出。' }],
  },
  {
    key: 'machao',
    name: '马超',
    kingdom: 'shu',
    hp: 4,
    skills: [
      { name: '马术', desc: '计算与其他角色的距离 -1。' },
      { name: '铁骑', desc: '使用杀指定目标后判定，若为红色，目标不能打出闪。' },
    ],
  },
  {
    key: 'huangyueying',
    name: '黄月英',
    kingdom: 'shu',
    hp: 3,
    skills: [
      { name: '集智', desc: '使用非延时锦囊时摸一张牌。' },
      { name: '奇才', desc: '使用锦囊牌无距离限制。' },
    ],
  },

  // ── 吴 ────────────────────────────────────────────────
  {
    key: 'sunquan',
    name: '孙权',
    kingdom: 'wu',
    hp: 4,
    skills: [
      { name: '制衡', desc: '出牌阶段限一次，可弃置任意张牌并摸等量的牌。' },
      { name: '救援', desc: '主公技。吴势力角色对你使用桃时，你额外回复 1 点体力。', lord: true },
    ],
  },
  {
    key: 'ganning',
    name: '甘宁',
    kingdom: 'wu',
    hp: 4,
    skills: [{ name: '奇袭', desc: '可将一张黑色牌当过河拆桥使用。' }],
  },
  {
    key: 'lvmeng',
    name: '吕蒙',
    kingdom: 'wu',
    hp: 4,
    skills: [{ name: '克己', desc: '若本回合未使用或打出过杀，可跳过弃牌阶段。' }],
  },
  {
    key: 'huanggai',
    name: '黄盖',
    kingdom: 'wu',
    hp: 4,
    skills: [{ name: '苦肉', desc: '出牌阶段可失去 1 点体力，摸两张牌。' }],
  },
  {
    key: 'zhouyu',
    name: '周瑜',
    kingdom: 'wu',
    hp: 3,
    skills: [
      { name: '英姿', desc: '摸牌阶段额外摸一张牌。' },
      { name: '反间', desc: '出牌阶段限一次，令一名其他角色选择花色并获得你的一张手牌，若花色不同则受到 1 点伤害。' },
    ],
  },
  {
    key: 'daqiao',
    name: '大乔',
    kingdom: 'wu',
    hp: 3,
    skills: [
      { name: '国色', desc: '可将一张方块牌当乐不思蜀使用。' },
      { name: '流离', desc: '成为杀的目标时，可弃一张牌将此杀转移给攻击范围内另一名角色。' },
    ],
  },
  {
    key: 'luxun',
    name: '陆逊',
    kingdom: 'wu',
    hp: 3,
    skills: [
      { name: '谦逊', desc: '不能成为顺手牵羊和乐不思蜀的目标。' },
      { name: '连营', desc: '失去最后一张手牌时摸一张牌。' },
    ],
  },
  {
    key: 'sunshangxiang',
    name: '孙尚香',
    kingdom: 'wu',
    hp: 3,
    skills: [
      { name: '结姻', desc: '出牌阶段限一次，弃两张手牌，令自己与一名已受伤男性角色各回复 1 点体力。' },
      { name: '枭姬', desc: '失去装备区里的牌时摸两张牌。' },
    ],
  },

  // ── 群 ────────────────────────────────────────────────
  {
    key: 'huatuo',
    name: '华佗',
    kingdom: 'qun',
    hp: 3,
    skills: [
      { name: '急救', desc: '回合外可将一张红色牌当桃使用。' },
      { name: '青囊', desc: '出牌阶段限一次，可弃一张手牌令一名角色回复 1 点体力。' },
    ],
  },
  {
    key: 'lvbu',
    name: '吕布',
    kingdom: 'qun',
    hp: 4,
    skills: [{ name: '无双', desc: '使用杀时目标需连续打出两张闪；决斗时对方每次需连续打出两张杀。' }],
  },
  {
    key: 'diaochan',
    name: '貂蝉',
    kingdom: 'qun',
    hp: 3,
    skills: [
      { name: '离间', desc: '出牌阶段限一次，弃一张牌令两名男性角色决斗。' },
      { name: '闭月', desc: '结束阶段摸一张牌。' },
    ],
  },
];

export const HERO_MAP: Record<string, Hero> = Object.fromEntries(HEROES.map((h) => [h.key, h]));

export function heroByKey(key: string): Hero {
  const h = HERO_MAP[key];
  if (!h) throw new Error(`未知武将: ${key}`);
  return h;
}

export function heroHasSkill(heroKey: string | undefined, skillName: string): boolean {
  if (!heroKey) return false;
  return HERO_MAP[heroKey]?.skills.some((s) => s.name === skillName) ?? false;
}
