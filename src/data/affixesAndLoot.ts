import { ASSET_MANIFEST } from './assetManifest';
import {
  BiomeId,
  ClassId,
  CurrencyId,
  EquipSlot,
  EquipmentItem,
  ItemRarity,
  RolledAffix,
  SocketContent,
  StatKey,
  WeaponCategory
} from '../types/game';

export const STAT_LABELS: Record<StatKey, { label: string; suffix: string; isPercent?: boolean }> = {
  flatPhys: { label: '附加物理点伤', suffix: '' },
  flatFire: { label: '附加火焰点伤', suffix: '' },
  flatCold: { label: '附加冰霜点伤', suffix: '' },
  flatLightning: { label: '附加闪电点伤', suffix: '' },
  flatPoison: { label: '附加毒素点伤', suffix: '' },
  flatChaos: { label: '附加混沌点伤', suffix: '' },
  incPhys: { label: '物理伤害提高', suffix: '%', isPercent: true },
  incFire: { label: '火焰伤害提高', suffix: '%', isPercent: true },
  incCold: { label: '冰霜伤害提高', suffix: '%', isPercent: true },
  incLightning: { label: '闪电伤害提高', suffix: '%', isPercent: true },
  incPoison: { label: '毒素伤害提高', suffix: '%', isPercent: true },
  incChaos: { label: '混沌伤害提高', suffix: '%', isPercent: true },
  incElemental: { label: '全元素伤害提高', suffix: '%', isPercent: true },
  incMelee: { label: '近战伤害提高', suffix: '%', isPercent: true },
  incProj: { label: '投射物伤害提高', suffix: '%', isPercent: true },
  incArea: { label: '范围技能伤害提高', suffix: '%', isPercent: true },
  incDot: { label: '持续伤害提高', suffix: '%', isPercent: true },
  incAllDmg: { label: '全局所有伤害提高', suffix: '%', isPercent: true },
  str: { label: '力量', suffix: '' },
  dex: { label: '敏捷', suffix: '' },
  int: { label: '智力', suffix: '' },
  allStats: { label: '全属性', suffix: '' },
  atkSpeed: { label: '攻击速度提高', suffix: '%', isPercent: true },
  castSpeed: { label: '施法速度提高', suffix: '%', isPercent: true },
  critChance: { label: '全局暴击率', suffix: '%', isPercent: true },
  critMult: { label: '暴击伤害加成', suffix: '%', isPercent: true },
  cdr: { label: '技能冷却缩减', suffix: '%', isPercent: true },
  costRed: { label: '能量与魔力消耗降低', suffix: '%', isPercent: true },
  projCount: { label: '额外投射物数量', suffix: '' },
  chainCount: { label: '额外连锁弹射次数', suffix: '' },
  areaRadius: { label: '技能作用范围扩大', suffix: '%', isPercent: true },
  allSkills: { label: '所有主动技能等级', suffix: '' },
  armorPen: { label: '无视目标护甲穿透', suffix: '%', isPercent: true },
  elePen: { label: '全元素抗性穿透', suffix: '%', isPercent: true },
  doubleDmgChance: { label: '造成双倍伤害几率', suffix: '%', isPercent: true },
  cullThreshold: { label: '低血直接处决斩杀线', suffix: '%', isPercent: true },
  bossDmg: { label: '对精英与首领伤害', suffix: '%', isPercent: true },
  crushingBlow: { label: '压碎性打击几率', suffix: '%', isPercent: true },
  bleedChance: { label: '撕裂流血触发几率', suffix: '%', isPercent: true },
  freezeChance: { label: '极寒冰冻触发几率', suffix: '%', isPercent: true },
  shockChance: { label: '雷霆感电触发几率', suffix: '%', isPercent: true },
  poisonChance: { label: '剧毒侵蚀触发几率', suffix: '%', isPercent: true },
  maxHp: { label: '最大生命值', suffix: '' },
  incHp: { label: '最大生命值提高', suffix: '%', isPercent: true },
  maxMp: { label: '最大魔力/能量', suffix: '' },
  incMp: { label: '最大魔力/能量提高', suffix: '%', isPercent: true },
  armor: { label: '护甲值', suffix: '' },
  incArmor: { label: '总护甲提高', suffix: '%', isPercent: true },
  evasion: { label: '闪避值', suffix: '' },
  blockChance: { label: '攻击格挡几率', suffix: '%', isPercent: true },
  spellBlock: { label: '法术格挡几率', suffix: '%', isPercent: true },
  fireRes: { label: '火焰抗性', suffix: '%', isPercent: true },
  coldRes: { label: '冰霜抗性', suffix: '%', isPercent: true },
  lightRes: { label: '闪电抗性', suffix: '%', isPercent: true },
  chaosRes: { label: '毒素与混沌抗性', suffix: '%', isPercent: true },
  allRes: { label: '全元素抗性', suffix: '%', isPercent: true },
  maxAllRes: { label: '最大全抗性上限', suffix: '%', isPercent: true },
  lifeOnHit: { label: '每次击中回复生命', suffix: '' },
  lifeSteal: { label: '伤害生命偷取', suffix: '%', isPercent: true },
  manaSteal: { label: '伤害魔力偷取', suffix: '%', isPercent: true },
  hpRegen: { label: '每秒生命再生', suffix: '' },
  mpRegen: { label: '每秒魔力再生', suffix: '' },
  lifeOnKill: { label: '击败敌人回复生命', suffix: '' },
  manaOnKill: { label: '击败敌人回复魔力', suffix: '' },
  moveSpeed: { label: '移动速度提高', suffix: '%', isPercent: true },
  flaskEff: { label: '药剂恢复效果提高', suffix: '%', isPercent: true },
  thorns: { label: '受击荆棘反伤', suffix: '' },
  magicFind: { label: '装备寻宝率 (MF)', suffix: '%', isPercent: true },
  goldFind: { label: '金币掉落数量', suffix: '%', isPercent: true },
  runeFind: { label: '深渊符文寻获率', suffix: '%', isPercent: true },
  corpseExplode: { label: '击败敌人引发尸爆几率', suffix: '%', isPercent: true },
  cocNova: { label: '暴击时触发元素新星几率', suffix: '%', isPercent: true },
  cwdtNova: { label: '受伤时触发护体寒霜新星', suffix: '%', isPercent: true },
  critReduction: { label: '承受暴击额外伤害降低', suffix: '%', isPercent: true },
  stunImmune: { label: '免疫僵直与眩晕', suffix: '' },
  freezeImmune: { label: '免疫冰冻与缓速', suffix: '' }
};

export function formatStatLine(stat: StatKey, val: number): string {
  if (stat === 'stunImmune') return '★ 免疫一切眩晕与击退僵直';
  if (stat === 'freezeImmune') return '★ 免疫一切冰冻与极寒减速';
  const meta = STAT_LABELS[stat];
  const sign = val >= 0 ? '+' : '';
  const rounded = Number.isInteger(val) ? val : Number(val.toFixed(1));
  return `${meta.label} ${sign}${rounded}${meta.suffix}`;
}

// ============================================================================
// 7 CRAFTING CURRENCIES + ARCANE DUST
// ============================================================================
export interface CurrencyDef {
  id: CurrencyId;
  name: string;
  icon: string;
  color: string;
  desc: string;
}

export const CURRENCY_DEFS: Record<CurrencyId, CurrencyDef> = {
  dust: {
    id: 'dust',
    name: '奥术魔尘',
    icon: ASSET_MANIFEST.items.currencies[0],
    color: '#9db4d8',
    desc: '分解装备获得的基础锻造结晶，用于铁匠淬炼强化(+1~+15)与定向锁词重铸。'
  },
  transmute: {
    id: 'transmute',
    name: '蜕变石',
    icon: ASSET_MANIFEST.items.currencies[1],
    color: '#5fa8ff',
    desc: '将一件【普通(白/灰)】装备蜕变为【魔法(蓝)】装备，生成 1~2 条词缀。'
  },
  augment: {
    id: 'augment',
    name: '增幅石',
    icon: ASSET_MANIFEST.items.currencies[2],
    color: '#4de1ff',
    desc: '为词缀未满 2 条的【魔法(蓝)】装备额外补齐 1 条新词缀。'
  },
  regal: {
    id: 'regal',
    name: '富豪石',
    icon: ASSET_MANIFEST.items.currencies[3],
    color: '#ffd94d',
    desc: '将【魔法(蓝)】装备晋升为【稀有(黄)】装备，保留原有词缀并新增 2 条高阶词缀。'
  },
  chaos: {
    id: 'chaos',
    name: '混沌石',
    icon: ASSET_MANIFEST.items.currencies[4],
    color: '#f5a623',
    desc: '彻底重铸一件【稀有(黄)】装备或【异界秘境符石】的全部随机词缀（4~6条）。'
  },
  exalt: {
    id: 'exalt',
    name: '崇高石',
    icon: ASSET_MANIFEST.items.currencies[5],
    color: '#ff8c38',
    desc: '极稀有工艺通货！为词缀不满 6 条的【稀有(黄)】装备直接额外赋予 1 条新词缀！'
  },
  divine: {
    id: 'divine',
    name: '神圣石',
    icon: ASSET_MANIFEST.items.currencies[6 % ASSET_MANIFEST.items.currencies.length],
    color: '#fff0a6',
    desc: '重随装备上所有随机词缀在当前阶位(Tier)内的数值浮动，冲击完美满 Roll！'
  },
  vaal: {
    id: 'vaal',
    name: '瓦尔腐化宝珠',
    icon: ASSET_MANIFEST.items.currencies[7 % ASSET_MANIFEST.items.currencies.length],
    color: '#ff2b4a',
    desc: '禁忌腐化博弈！永久锁定装备：有概率赐予逆天【瓦尔腐化基底】（如全技能+1、投射物+1、最大抗性+3%），也有概率使其砖化降级！'
  }
};

// ============================================================================
// 38 ITEM BASES ACROSS 10 SLOTS (NORMAL -> EXCEPTIONAL -> ELITE)
// ============================================================================
export interface ItemBaseDef {
  id: string;
  name: string;
  slot: EquipSlot;
  weaponCategory?: WeaponCategory;
  minILvl: number;
  iconList: readonly string[];
  wMin?: number;
  wMax?: number;
  atkRate?: number;
  armor?: number;
  maxSockets: number;
  classAffinity?: ClassId;
  implicit?: { stat: StatKey; value: number };
}

export const ITEM_BASES: ItemBaseDef[] = [
  // Swords
  { id: 'sw_1', name: '锈蚀阔剑', slot: 'mainHand', weaponCategory: 'sword', minILvl: 1, iconList: ASSET_MANIFEST.items.swords, wMin: 8, wMax: 15, atkRate: 1.3, maxSockets: 3, classAffinity: 'vanguard', implicit: { stat: 'incMelee', value: 10 } },
  { id: 'sw_2', name: '符文斩钢剑', slot: 'mainHand', weaponCategory: 'sword', minILvl: 24, iconList: ASSET_MANIFEST.items.swords, wMin: 26, wMax: 48, atkRate: 1.35, maxSockets: 4, classAffinity: 'vanguard', implicit: { stat: 'atkSpeed', value: 10 } },
  { id: 'sw_3', name: '幻化水晶刃', slot: 'mainHand', weaponCategory: 'sword', minILvl: 52, iconList: ASSET_MANIFEST.items.swords, wMin: 58, wMax: 96, atkRate: 1.55, maxSockets: 6, classAffinity: 'vanguard', implicit: { stat: 'atkSpeed', value: 18 } },
  { id: 'sw_4', name: '巨神处决剑', slot: 'mainHand', weaponCategory: 'sword', minILvl: 72, iconList: ASSET_MANIFEST.items.swords, wMin: 95, wMax: 175, atkRate: 1.25, maxSockets: 6, classAffinity: 'vanguard', implicit: { stat: 'critMult', value: 35 } },
  // Axes
  { id: 'ax_1', name: '碎骨战斧', slot: 'mainHand', weaponCategory: 'axe', minILvl: 1, iconList: ASSET_MANIFEST.items.axes, wMin: 11, wMax: 20, atkRate: 1.12, maxSockets: 3, classAffinity: 'vanguard', implicit: { stat: 'bleedChance', value: 12 } },
  { id: 'ax_2', name: '狂战双刃斧', slot: 'mainHand', weaponCategory: 'axe', minILvl: 28, iconList: ASSET_MANIFEST.items.axes, wMin: 34, wMax: 64, atkRate: 1.18, maxSockets: 5, classAffinity: 'vanguard', implicit: { stat: 'incPhys', value: 22 } },
  { id: 'ax_3', name: '深渊断头巨斧', slot: 'mainHand', weaponCategory: 'axe', minILvl: 64, iconList: ASSET_MANIFEST.items.axes, wMin: 92, wMax: 186, atkRate: 1.15, maxSockets: 6, classAffinity: 'vanguard', implicit: { stat: 'cullThreshold', value: 8 } },
  // Daggers
  { id: 'dg_1', name: '暗影短匕', slot: 'mainHand', weaponCategory: 'dagger', minILvl: 1, iconList: ASSET_MANIFEST.items.daggers, wMin: 6, wMax: 13, atkRate: 1.6, maxSockets: 2, classAffinity: 'ranger', implicit: { stat: 'critChance', value: 5 } },
  { id: 'dg_2', name: '淬毒秘银刺', slot: 'mainHand', weaponCategory: 'dagger', minILvl: 32, iconList: ASSET_MANIFEST.items.daggers, wMin: 24, wMax: 50, atkRate: 1.68, maxSockets: 3, classAffinity: 'ranger', implicit: { stat: 'incPoison', value: 25 } },
  { id: 'dg_3', name: '虚空裂魂匕', slot: 'mainHand', weaponCategory: 'dagger', minILvl: 66, iconList: ASSET_MANIFEST.items.daggers, wMin: 64, wMax: 128, atkRate: 1.75, maxSockets: 4, classAffinity: 'ranger', implicit: { stat: 'critChance', value: 10 } },
  // Bows
  { id: 'bw_1', name: '紫杉猎弓', slot: 'mainHand', weaponCategory: 'bow', minILvl: 1, iconList: ASSET_MANIFEST.items.bows, wMin: 7, wMax: 16, atkRate: 1.4, maxSockets: 3, classAffinity: 'ranger', implicit: { stat: 'incProj', value: 12 } },
  { id: 'bw_2', name: '灰烬复合长弓', slot: 'mainHand', weaponCategory: 'bow', minILvl: 26, iconList: ASSET_MANIFEST.items.bows, wMin: 25, wMax: 54, atkRate: 1.45, maxSockets: 4, classAffinity: 'ranger', implicit: { stat: 'moveSpeed', value: 8 } },
  { id: 'bw_3', name: '九头蛇神弓', slot: 'mainHand', weaponCategory: 'bow', minILvl: 56, iconList: ASSET_MANIFEST.items.bows, wMin: 62, wMax: 132, atkRate: 1.5, maxSockets: 6, classAffinity: 'ranger', implicit: { stat: 'atkSpeed', value: 15 } },
  { id: 'bw_4', name: '星穹弑神巨弩', slot: 'mainHand', weaponCategory: 'bow', minILvl: 75, iconList: ASSET_MANIFEST.items.bows, wMin: 98, wMax: 190, atkRate: 1.38, maxSockets: 6, classAffinity: 'ranger', implicit: { stat: 'projCount', value: 1 } },
  // Staves
  { id: 'st_1', name: '学徒焦木杖', slot: 'mainHand', weaponCategory: 'staff', minILvl: 1, iconList: ASSET_MANIFEST.items.staves, wMin: 9, wMax: 17, atkRate: 1.22, maxSockets: 3, classAffinity: 'arcanist', implicit: { stat: 'incElemental', value: 14 } },
  { id: 'st_2', name: '以太铭文法杖', slot: 'mainHand', weaponCategory: 'staff', minILvl: 26, iconList: ASSET_MANIFEST.items.staves, wMin: 28, wMax: 56, atkRate: 1.28, maxSockets: 4, classAffinity: 'arcanist', implicit: { stat: 'castSpeed', value: 14 } },
  { id: 'st_3', name: '执政官权杖', slot: 'mainHand', weaponCategory: 'staff', minILvl: 58, iconList: ASSET_MANIFEST.items.staves, wMin: 68, wMax: 136, atkRate: 1.32, maxSockets: 6, classAffinity: 'arcanist', implicit: { stat: 'allSkills', value: 1 } },
  { id: 'st_4', name: '原初虚空法杖', slot: 'mainHand', weaponCategory: 'staff', minILvl: 76, iconList: ASSET_MANIFEST.items.staves, wMin: 95, wMax: 184, atkRate: 1.36, maxSockets: 6, classAffinity: 'arcanist', implicit: { stat: 'elePen', value: 14 } },
  // Offhands (Shields, Orbs, Quivers)
  { id: 'oh_sh1', name: '铁木圆盾', slot: 'offHand', minILvl: 1, iconList: ASSET_MANIFEST.items.shields, armor: 45, maxSockets: 2, classAffinity: 'vanguard', implicit: { stat: 'blockChance', value: 14 } },
  { id: 'oh_sh2', name: '圣堂君王盾', slot: 'offHand', minILvl: 42, iconList: ASSET_MANIFEST.items.shields, armor: 210, maxSockets: 4, classAffinity: 'vanguard', implicit: { stat: 'blockChance', value: 22 } },
  { id: 'oh_orb1', name: '星芒法球', slot: 'offHand', minILvl: 1, iconList: ASSET_MANIFEST.items.orbs, armor: 18, maxSockets: 2, classAffinity: 'arcanist', implicit: { stat: 'mpRegen', value: 8 } },
  { id: 'oh_orb2', name: '深渊之眼法典', slot: 'offHand', minILvl: 45, iconList: ASSET_MANIFEST.items.orbs, armor: 85, maxSockets: 3, classAffinity: 'arcanist', implicit: { stat: 'spellBlock', value: 18 } },
  { id: 'oh_qv1', name: '猎鹰箭袋', slot: 'offHand', minILvl: 1, iconList: ASSET_MANIFEST.items.belts, armor: 25, maxSockets: 2, classAffinity: 'ranger', implicit: { stat: 'atkSpeed', value: 10 } },
  { id: 'oh_qv2', name: '穿云龙皮箭袋', slot: 'offHand', minILvl: 45, iconList: ASSET_MANIFEST.items.belts, armor: 110, maxSockets: 3, classAffinity: 'ranger', implicit: { stat: 'critChance', value: 8 } },
  // Helms
  { id: 'hm_1', name: '铁卫战盔', slot: 'helm', minILvl: 1, iconList: ASSET_MANIFEST.items.helmets, armor: 34, maxSockets: 2, implicit: { stat: 'maxHp', value: 20 } },
  { id: 'hm_2', name: '秘术冠冕', slot: 'helm', minILvl: 30, iconList: ASSET_MANIFEST.items.helmets, armor: 115, maxSockets: 3, implicit: { stat: 'allRes', value: 10 } },
  { id: 'hm_3', name: '骨骸皇冠', slot: 'helm', minILvl: 62, iconList: ASSET_MANIFEST.items.helmets, armor: 260, maxSockets: 3, implicit: { stat: 'cdr', value: 10 } },
  // Body Armors
  { id: 'ar_1', name: '锁子胸甲', slot: 'armor', minILvl: 1, iconList: ASSET_MANIFEST.items.armors, armor: 65, maxSockets: 3, implicit: { stat: 'incArmor', value: 10 } },
  { id: 'ar_2', name: '秘法师长袍', slot: 'armor', minILvl: 12, iconList: ASSET_MANIFEST.items.robes, armor: 52, maxSockets: 4, implicit: { stat: 'maxMp', value: 45 } },
  { id: 'ar_3', name: '灰烬圣堂板甲', slot: 'armor', minILvl: 36, iconList: ASSET_MANIFEST.items.armors, armor: 240, maxSockets: 4, implicit: { stat: 'allRes', value: 12 } },
  { id: 'ar_4', name: '执政官铠甲', slot: 'armor', minILvl: 65, iconList: ASSET_MANIFEST.items.armors, armor: 520, maxSockets: 6, implicit: { stat: 'incHp', value: 12 } },
  // Belts, Gloves, Boots, Amulets, Rings
  { id: 'bt_1', name: '重装扣带', slot: 'belt', minILvl: 1, iconList: ASSET_MANIFEST.items.belts, armor: 22, maxSockets: 0, implicit: { stat: 'flaskEff', value: 18 } },
  { id: 'bt_2', name: '冥河腰带', slot: 'belt', minILvl: 48, iconList: ASSET_MANIFEST.items.belts, armor: 98, maxSockets: 1, implicit: { stat: 'incHp', value: 10 } },
  { id: 'gl_1', name: '猎魔皮手套', slot: 'gloves', minILvl: 1, iconList: ASSET_MANIFEST.items.gloves, armor: 26, maxSockets: 1, implicit: { stat: 'atkSpeed', value: 7 } },
  { id: 'gl_2', name: '碎星铁护手', slot: 'gloves', minILvl: 46, iconList: ASSET_MANIFEST.items.gloves, armor: 135, maxSockets: 2, implicit: { stat: 'critMult', value: 22 } },
  { id: 'bo_1', name: '疾行旅靴', slot: 'boots', minILvl: 1, iconList: ASSET_MANIFEST.items.boots, armor: 28, maxSockets: 1, implicit: { stat: 'moveSpeed', value: 12 } },
  { id: 'bo_2', name: '凌风翼靴', slot: 'boots', minILvl: 46, iconList: ASSET_MANIFEST.items.boots, armor: 140, maxSockets: 2, implicit: { stat: 'moveSpeed', value: 24 } },
  { id: 'am_1', name: '星辉护符', slot: 'amulet', minILvl: 1, iconList: ASSET_MANIFEST.items.amulets, armor: 0, maxSockets: 1, implicit: { stat: 'allStats', value: 10 } },
  { id: 'rg_1', name: '曜石指环', slot: 'ringLeft', minILvl: 1, iconList: ASSET_MANIFEST.items.rings, armor: 0, maxSockets: 1, implicit: { stat: 'allRes', value: 8 } },
  { id:'sc_1', name:'残月战镰', slot:'mainHand', weaponCategory:'scythe', minILvl:1,
    iconList:[ASSET_MANIFEST.items.uniques_weapon[11]], wMin:10, wMax:19, atkRate:1.14, maxSockets:4,
    implicit:{stat:'lifeOnHit',value:2} },
  {id:'sp_1',name:'巡林长枪',slot:'mainHand',weaponCategory:'spear',minILvl:1,iconList:ASSET_MANIFEST.items.swords,wMin:9,wMax:19,atkRate:1.1,maxSockets:4,classAffinity:'vanguard'}
];

// ============================================================================
// 124 AFFIX FAMILIES (62 PREFIXES + 62 SUFFIXES) SCALED ACROSS T7 -> T0!
// ============================================================================
export interface AffixTemplate {
  id: string;
  name: string;
  isPrefix: boolean;
  stat: StatKey;
  t7Range: [number, number]; // Lv.1 base
  t1Range: [number, number]; // Lv.78+ God-roll
  minILvl?: number;
  slots?: EquipSlot[];
}

const WPN: EquipSlot[] = ['mainHand', 'offHand'];
const ARM: EquipSlot[] = ['helm', 'armor', 'belt', 'gloves', 'boots', 'offHand'];
const JWL: EquipSlot[] = ['amulet', 'ringLeft', 'ringRight', 'belt'];
const ALL_SLOTS: EquipSlot[] = ['mainHand', 'offHand', 'helm', 'armor', 'belt', 'gloves', 'boots', 'amulet', 'ringLeft', 'ringRight'];

export const AFFIX_POOL: AffixTemplate[] = [
  // ==================== 62 PREFIXES ====================
  { id: 'p_phys_flat1', name: '锋锐之', isPrefix: true, stat: 'flatPhys', t7Range: [3, 6], t1Range: [38, 62], slots: [...WPN, ...JWL, 'gloves'] },
  { id: 'p_phys_flat2', name: '锯齿之', isPrefix: true, stat: 'flatPhys', t7Range: [4, 8], t1Range: [45, 72], slots: WPN },
  { id: 'p_fire_flat1', name: '炽燃之', isPrefix: true, stat: 'flatFire', t7Range: [4, 8], t1Range: [44, 75], slots: [...WPN, ...JWL, 'gloves'] },
  { id: 'p_fire_flat2', name: '熔岩之', isPrefix: true, stat: 'flatFire', t7Range: [5, 10], t1Range: [52, 85], slots: WPN },
  { id: 'p_cold_flat1', name: '霜结之', isPrefix: true, stat: 'flatCold', t7Range: [4, 8], t1Range: [42, 72], slots: [...WPN, ...JWL, 'gloves'] },
  { id: 'p_cold_flat2', name: '冰川之', isPrefix: true, stat: 'flatCold', t7Range: [5, 9], t1Range: [50, 82], slots: WPN },
  { id: 'p_light_flat1', name: '电弧之', isPrefix: true, stat: 'flatLightning', t7Range: [2, 12], t1Range: [25, 110], slots: [...WPN, ...JWL, 'gloves'] },
  { id: 'p_light_flat2', name: '雷暴之', isPrefix: true, stat: 'flatLightning', t7Range: [3, 15], t1Range: [30, 125], slots: WPN },
  { id: 'p_pois_flat1', name: '毒牙之', isPrefix: true, stat: 'flatPoison', t7Range: [4, 8], t1Range: [42, 70], slots: [...WPN, ...JWL, 'gloves'] },
  { id: 'p_chaos_flat1', name: '虚空之', isPrefix: true, stat: 'flatChaos', t7Range: [5, 9], t1Range: [48, 84], minILvl: 20, slots: [...WPN, 'amulet', 'ringLeft', 'ringRight'] },
  { id: 'p_inc_phys1', name: '残忍之', isPrefix: true, stat: 'incPhys', t7Range: [14, 24], t1Range: [110, 165], slots: WPN },
  { id: 'p_inc_phys2', name: '暴君之', isPrefix: true, stat: 'incPhys', t7Range: [10, 18], t1Range: [55, 88], slots: ['amulet', 'gloves', 'belt'] },
  { id: 'p_inc_fire1', name: '炎狱之', isPrefix: true, stat: 'incFire', t7Range: [12, 22], t1Range: [85, 130], slots: [...WPN, ...JWL] },
  { id: 'p_inc_cold1', name: '凛冬之', isPrefix: true, stat: 'incCold', t7Range: [12, 22], t1Range: [85, 130], slots: [...WPN, ...JWL] },
  { id: 'p_inc_light1', name: '惊雷之', isPrefix: true, stat: 'incLightning', t7Range: [12, 22], t1Range: [85, 130], slots: [...WPN, ...JWL] },
  { id: 'p_inc_pois1', name: '瘟疫之', isPrefix: true, stat: 'incPoison', t7Range: [12, 22], t1Range: [85, 130], slots: [...WPN, ...JWL] },
  { id: 'p_inc_chaos1', name: '湮灭之', isPrefix: true, stat: 'incChaos', t7Range: [14, 24], t1Range: [90, 138], minILvl: 25, slots: [...WPN, ...JWL] },
  { id: 'p_inc_ele1', name: '虹光之', isPrefix: true, stat: 'incElemental', t7Range: [10, 18], t1Range: [65, 105], slots: ALL_SLOTS },
  { id: 'p_inc_ele2', name: '星界之', isPrefix: true, stat: 'incElemental', t7Range: [12, 20], t1Range: [75, 115], slots: WPN },
  { id: 'p_inc_melee', name: '斗士之', isPrefix: true, stat: 'incMelee', t7Range: [12, 20], t1Range: [70, 110], slots: [...WPN, 'gloves', 'amulet'] },
  { id: 'p_inc_proj', name: '猎鹰之', isPrefix: true, stat: 'incProj', t7Range: [12, 20], t1Range: [70, 110], slots: [...WPN, 'gloves', 'amulet'] },
  { id: 'p_inc_area', name: '震荡之', isPrefix: true, stat: 'incArea', t7Range: [12, 20], t1Range: [68, 105], slots: [...WPN, 'helm', 'amulet'] },
  { id: 'p_inc_dot', name: '凋零之', isPrefix: true, stat: 'incDot', t7Range: [14, 22], t1Range: [75, 115], slots: [...WPN, ...JWL] },
  { id: 'p_inc_all', name: '君王之', isPrefix: true, stat: 'incAllDmg', t7Range: [8, 14], t1Range: [48, 78], minILvl: 30, slots: ['mainHand', 'amulet', 'armor'] },
  { id: 'p_hp_flat1', name: '健壮之', isPrefix: true, stat: 'maxHp', t7Range: [18, 32], t1Range: [145, 240], slots: ALL_SLOTS },
  { id: 'p_hp_flat2', name: '巨兽之', isPrefix: true, stat: 'maxHp', t7Range: [25, 42], t1Range: [180, 290], slots: ARM },
  { id: 'p_hp_pct1', name: '不朽之', isPrefix: true, stat: 'incHp', t7Range: [4, 7], t1Range: [18, 28], minILvl: 18, slots: ['armor', 'helm', 'belt', 'amulet', 'offHand'] },
  { id: 'p_mp_flat1', name: '湛蓝之', isPrefix: true, stat: 'maxMp', t7Range: [16, 28], t1Range: [110, 175], slots: ALL_SLOTS },
  { id: 'p_mp_pct1', name: '灵泉之', isPrefix: true, stat: 'incMp', t7Range: [5, 8], t1Range: [20, 32], slots: ['armor', 'helm', 'amulet', 'offHand'] },
  { id: 'p_arm_flat1', name: '加固之', isPrefix: true, stat: 'armor', t7Range: [22, 42], t1Range: [220, 380], slots: ARM },
  { id: 'p_arm_flat2', name: '壁垒之', isPrefix: true, stat: 'armor', t7Range: [30, 55], t1Range: [260, 440], slots: ['armor', 'offHand', 'helm'] },
  { id: 'p_arm_pct1', name: '圣堂之', isPrefix: true, stat: 'incArmor', t7Range: [12, 20], t1Range: [65, 108], slots: ARM },
  { id: 'p_eva_flat1', name: '幻影之', isPrefix: true, stat: 'evasion', t7Range: [25, 48], t1Range: [210, 360], slots: ARM },
  { id: 'p_eva_flat2', name: '迷雾之', isPrefix: true, stat: 'evasion', t7Range: [30, 55], t1Range: [240, 400], slots: ['armor', 'boots', 'gloves'] },
  { id: 'p_block1', name: '铁盾之', isPrefix: true, stat: 'blockChance', t7Range: [3, 5], t1Range: [12, 18], slots: ['offHand', 'armor', 'amulet'] },
  { id: 'p_sblock1', name: '破魔之', isPrefix: true, stat: 'spellBlock', t7Range: [3, 5], t1Range: [12, 18], slots: ['offHand', 'helm', 'amulet'] },
  { id: 'p_skills_1', name: '宗师之', isPrefix: true, stat: 'allSkills', t7Range: [1, 1], t1Range: [1, 2], minILvl: 38, slots: ['mainHand', 'amulet', 'helm', 'armor'] },
  { id: 'p_skills_2', name: '神谕之', isPrefix: true, stat: 'allSkills', t7Range: [1, 1], t1Range: [2, 3], minILvl: 72, slots: ['mainHand', 'amulet'] },
  { id: 'p_proj_cnt', name: '万箭之', isPrefix: true, stat: 'projCount', t7Range: [1, 1], t1Range: [1, 2], minILvl: 42, slots: ['mainHand', 'offHand', 'amulet'] },
  { id: 'p_chain_cnt', name: '弹射之', isPrefix: true, stat: 'chainCount', t7Range: [1, 1], t1Range: [1, 2], minILvl: 40, slots: ['mainHand', 'offHand', 'amulet'] },
  { id: 'p_arm_pen', name: '穿甲之', isPrefix: true, stat: 'armorPen', t7Range: [5, 8], t1Range: [22, 34], slots: [...WPN, 'gloves', 'amulet'] },
  { id: 'p_ele_pen', name: '破界之', isPrefix: true, stat: 'elePen', t7Range: [4, 7], t1Range: [18, 28], minILvl: 24, slots: [...WPN, 'amulet', 'helm'] },
  { id: 'p_boss_dmg', name: '弑神之', isPrefix: true, stat: 'bossDmg', t7Range: [8, 14], t1Range: [38, 62], slots: [...WPN, 'amulet', 'belt'] },
  { id: 'p_crush', name: '粉碎之', isPrefix: true, stat: 'crushingBlow', t7Range: [3, 5], t1Range: [12, 20], minILvl: 28, slots: ['mainHand', 'gloves', 'boots'] },
  { id: 'p_dbl_dmg', name: '裁决之', isPrefix: true, stat: 'doubleDmgChance', t7Range: [3, 5], t1Range: [12, 20], minILvl: 35, slots: ['mainHand', 'amulet'] },
  { id: 'p_cull', name: '斩首之', isPrefix: true, stat: 'cullThreshold', t7Range: [4, 6], t1Range: [10, 15], minILvl: 40, slots: ['mainHand', 'gloves', 'amulet'] },
  { id: 'p_lsteal', name: '嗜血之', isPrefix: true, stat: 'lifeSteal', t7Range: [1, 2], t1Range: [4, 7], slots: ['mainHand', 'gloves', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 'p_msteal', name: '噬魂之', isPrefix: true, stat: 'manaSteal', t7Range: [1, 2], t1Range: [3, 6], slots: ['mainHand', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 'p_thorns1', name: '荆棘之', isPrefix: true, stat: 'thorns', t7Range: [15, 30], t1Range: [180, 340], slots: ARM },
  { id: 'p_thorns2', name: '反甲之', isPrefix: true, stat: 'thorns', t7Range: [20, 40], t1Range: [220, 400], slots: ['armor', 'offHand', 'belt'] },
  { id: 'p_move1', name: '疾风之', isPrefix: true, stat: 'moveSpeed', t7Range: [6, 10], t1Range: [25, 38], slots: ['boots', 'amulet'] },
  { id: 'p_flask1', name: '炼金之', isPrefix: true, stat: 'flaskEff', t7Range: [8, 14], t1Range: [32, 52], slots: ['belt', 'amulet'] },
  { id: 'p_mf_pre', name: '富饶之', isPrefix: true, stat: 'magicFind', t7Range: [8, 15], t1Range: [35, 58], slots: ['helm', 'amulet', 'ringLeft', 'ringRight', 'boots'] },
  { id: 'p_gf_pre', name: '黄金之', isPrefix: true, stat: 'goldFind', t7Range: [12, 22], t1Range: [55, 95], slots: ALL_SLOTS },
  { id: 'p_rf_pre', name: '古铭之', isPrefix: true, stat: 'runeFind', t7Range: [5, 9], t1Range: [22, 38], minILvl: 22, slots: ['amulet', 'helm', 'ringLeft', 'ringRight'] },
  { id: 'p_corpse', name: '爆燃之', isPrefix: true, stat: 'corpseExplode', t7Range: [6, 10], t1Range: [18, 28], minILvl: 45, slots: ['mainHand', 'armor', 'gloves'] },
  { id: 'p_coc', name: '星涌之', isPrefix: true, stat: 'cocNova', t7Range: [8, 12], t1Range: [20, 32], minILvl: 48, slots: ['mainHand', 'amulet'] },
  { id: 'p_cwdt', name: '霜铠之', isPrefix: true, stat: 'cwdtNova', t7Range: [10, 15], t1Range: [25, 40], minILvl: 32, slots: ['armor', 'offHand', 'helm'] },
  { id: 'p_area_rad', name: '广域之', isPrefix: true, stat: 'areaRadius', t7Range: [5, 8], t1Range: [18, 28], slots: ['mainHand', 'helm', 'amulet'] },
  { id: 'p_max_res', name: '神佑之', isPrefix: true, stat: 'maxAllRes', t7Range: [1, 1], t1Range: [2, 4], minILvl: 58, slots: ['armor', 'offHand', 'amulet', 'helm'] },
  { id: 'p_cost_red', name: '节流之', isPrefix: true, stat: 'costRed', t7Range: [4, 7], t1Range: [16, 25], slots: ['helm', 'amulet', 'ringLeft', 'ringRight'] },
  { id: 'p_crit_red', name: '坚毅之', isPrefix: true, stat: 'critReduction', t7Range: [8, 14], t1Range: [30, 48], slots: ['armor', 'helm', 'belt', 'offHand'] },

  // ==================== 62 SUFFIXES ====================
  { id: 's_str1', name: '之巨熊', isPrefix: false, stat: 'str', t7Range: [5, 9], t1Range: [38, 60], slots: ALL_SLOTS },
  { id: 's_str2', name: '之泰坦', isPrefix: false, stat: 'str', t7Range: [7, 12], t1Range: [45, 68], slots: ['armor', 'belt', 'gloves', 'amulet'] },
  { id: 's_dex1', name: '之猎豹', isPrefix: false, stat: 'dex', t7Range: [5, 9], t1Range: [38, 60], slots: ALL_SLOTS },
  { id: 's_dex2', name: '之幻影', isPrefix: false, stat: 'dex', t7Range: [7, 12], t1Range: [45, 68], slots: ['boots', 'gloves', 'amulet'] },
  { id: 's_int1', name: '之贤者', isPrefix: false, stat: 'int', t7Range: [5, 9], t1Range: [38, 60], slots: ALL_SLOTS },
  { id: 's_int2', name: '之天启', isPrefix: false, stat: 'int', t7Range: [7, 12], t1Range: [45, 68], slots: ['helm', 'armor', 'amulet'] },
  { id: 's_allstat1', name: '之群星', isPrefix: false, stat: 'allStats', t7Range: [3, 6], t1Range: [22, 36], slots: ALL_SLOTS },
  { id: 's_allstat2', name: '之全知', isPrefix: false, stat: 'allStats', t7Range: [5, 8], t1Range: [28, 42], minILvl: 30, slots: JWL },
  { id: 's_ias1', name: '之狂风', isPrefix: false, stat: 'atkSpeed', t7Range: [5, 8], t1Range: [22, 35], slots: [...WPN, 'gloves', ...JWL] },
  { id: 's_ias2', name: '之疾刃', isPrefix: false, stat: 'atkSpeed', t7Range: [6, 10], t1Range: [26, 40], slots: ['mainHand', 'gloves'] },
  { id: 's_fcr1', name: '之咏唱', isPrefix: false, stat: 'castSpeed', t7Range: [5, 8], t1Range: [22, 35], slots: [...WPN, 'gloves', ...JWL] },
  { id: 's_fcr2', name: '之奥流', isPrefix: false, stat: 'castSpeed', t7Range: [6, 10], t1Range: [26, 40], slots: ['mainHand', 'offHand', 'amulet'] },
  { id: 's_crit1', name: '之精准', isPrefix: false, stat: 'critChance', t7Range: [2, 4], t1Range: [10, 16], slots: [...WPN, 'gloves', 'helm', ...JWL] },
  { id: 's_crit2', name: '之鹰眼', isPrefix: false, stat: 'critChance', t7Range: [3, 5], t1Range: [12, 18], slots: ['mainHand', 'offHand', 'amulet'] },
  { id: 's_cmult1', name: '之毁灭', isPrefix: false, stat: 'critMult', t7Range: [10, 18], t1Range: [45, 75], slots: [...WPN, 'gloves', ...JWL] },
  { id: 's_cmult2', name: '之屠戮', isPrefix: false, stat: 'critMult', t7Range: [14, 22], t1Range: [55, 88], slots: ['mainHand', 'amulet'] },
  { id: 's_cdr1', name: '之流光', isPrefix: false, stat: 'cdr', t7Range: [4, 6], t1Range: [14, 22], slots: ['helm', 'amulet', 'belt', 'boots', 'offHand', 'ringLeft', 'ringRight'] },
  { id: 's_cdr2', name: '之瞬息', isPrefix: false, stat: 'cdr', t7Range: [5, 7], t1Range: [16, 24], minILvl: 35, slots: ['helm', 'amulet', 'offHand'] },
  { id: 's_fres1', name: '之耐火', isPrefix: false, stat: 'fireRes', t7Range: [8, 14], t1Range: [38, 52], slots: [...ARM, ...JWL] },
  { id: 's_fres2', name: '之火龙', isPrefix: false, stat: 'fireRes', t7Range: [10, 16], t1Range: [42, 56], slots: ['armor', 'offHand', 'ringLeft', 'ringRight'] },
  { id: 's_cres1', name: '之御寒', isPrefix: false, stat: 'coldRes', t7Range: [8, 14], t1Range: [38, 52], slots: [...ARM, ...JWL] },
  { id: 's_cres2', name: '之冰熊', isPrefix: false, stat: 'coldRes', t7Range: [10, 16], t1Range: [42, 56], slots: ['armor', 'offHand', 'ringLeft', 'ringRight'] },
  { id: 's_lres1', name: '之绝缘', isPrefix: false, stat: 'lightRes', t7Range: [8, 14], t1Range: [38, 52], slots: [...ARM, ...JWL] },
  { id: 's_lres2', name: '之雷鹰', isPrefix: false, stat: 'lightRes', t7Range: [10, 16], t1Range: [42, 56], slots: ['armor', 'offHand', 'ringLeft', 'ringRight'] },
  { id: 's_chres1', name: '之净魂', isPrefix: false, stat: 'chaosRes', t7Range: [6, 11], t1Range: [30, 45], minILvl: 16, slots: [...ARM, ...JWL] },
  { id: 's_chres2', name: '之圣洁', isPrefix: false, stat: 'chaosRes', t7Range: [8, 13], t1Range: [34, 48], minILvl: 36, slots: ['armor', 'amulet', 'ringLeft', 'ringRight'] },
  { id: 's_allres1', name: '之棱镜', isPrefix: false, stat: 'allRes', t7Range: [4, 7], t1Range: [18, 28], minILvl: 14, slots: [...ARM, ...JWL] },
  { id: 's_allres2', name: '之万象', isPrefix: false, stat: 'allRes', t7Range: [6, 9], t1Range: [22, 32], minILvl: 45, slots: ['armor', 'offHand', 'amulet'] },
  { id: 's_loh1', name: '之汲血', isPrefix: false, stat: 'lifeOnHit', t7Range: [3, 6], t1Range: [28, 48], slots: [...WPN, 'gloves', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 's_loh2', name: '之饮血', isPrefix: false, stat: 'lifeOnHit', t7Range: [4, 8], t1Range: [35, 58], slots: WPN },
  { id: 's_hpreg1', name: '之复苏', isPrefix: false, stat: 'hpRegen', t7Range: [3, 7], t1Range: [32, 58], slots: [...ARM, ...JWL] },
  { id: 's_hpreg2', name: '之巨魔', isPrefix: false, stat: 'hpRegen', t7Range: [5, 10], t1Range: [42, 72], slots: ['armor', 'belt', 'helm'] },
  { id: 's_mpreg1', name: '之冥思', isPrefix: false, stat: 'mpRegen', t7Range: [2, 5], t1Range: [18, 32], slots: ALL_SLOTS },
  { id: 's_lok1', name: '之凯旋', isPrefix: false, stat: 'lifeOnKill', t7Range: [6, 12], t1Range: [48, 85], slots: ALL_SLOTS },
  { id: 's_mok1', name: '之虹吸', isPrefix: false, stat: 'manaOnKill', t7Range: [3, 6], t1Range: [18, 32], slots: ALL_SLOTS },
  { id: 's_bleed', name: '之放血', isPrefix: false, stat: 'bleedChance', t7Range: [6, 10], t1Range: [24, 38], slots: [...WPN, 'gloves'] },
  { id: 's_freeze', name: '之霜缚', isPrefix: false, stat: 'freezeChance', t7Range: [6, 10], t1Range: [22, 35], slots: [...WPN, 'gloves', 'amulet'] },
  { id: 's_shock', name: '之麻痹', isPrefix: false, stat: 'shockChance', t7Range: [6, 10], t1Range: [24, 38], slots: [...WPN, 'gloves', 'amulet'] },
  { id: 's_poison', name: '之蛇吻', isPrefix: false, stat: 'poisonChance', t7Range: [6, 10], t1Range: [24, 38], slots: [...WPN, 'gloves'] },
  { id: 's_mf1', name: '之幸运', isPrefix: false, stat: 'magicFind', t7Range: [8, 14], t1Range: [34, 55], slots: ALL_SLOTS },
  { id: 's_mf2', name: '之星运', isPrefix: false, stat: 'magicFind', t7Range: [10, 18], t1Range: [42, 68], slots: JWL },
  { id: 's_gf1', name: '之贪婪', isPrefix: false, stat: 'goldFind', t7Range: [12, 24], t1Range: [60, 110], slots: ALL_SLOTS },
  { id: 's_rf1', name: '之秘符', isPrefix: false, stat: 'runeFind', t7Range: [5, 8], t1Range: [20, 35], minILvl: 20, slots: [...JWL, 'helm'] },
  { id: 's_move_suf', name: '之追风', isPrefix: false, stat: 'moveSpeed', t7Range: [5, 8], t1Range: [20, 32], slots: ['boots', 'belt'] },
  { id: 's_stun_imm', name: '之磐石', isPrefix: false, stat: 'stunImmune', t7Range: [1, 1], t1Range: [1, 1], minILvl: 45, slots: ['belt', 'boots', 'armor'] },
  { id: 's_frz_imm', name: '之暖阳', isPrefix: false, stat: 'freezeImmune', t7Range: [1, 1], t1Range: [1, 1], minILvl: 45, slots: ['boots', 'ringLeft', 'ringRight', 'belt'] },
  { id: 's_phys_suf', name: '之猛击', isPrefix: false, stat: 'incPhys', t7Range: [8, 15], t1Range: [38, 62], slots: ['gloves', 'belt', 'ringLeft', 'ringRight'] },
  { id: 's_fire_suf', name: '之余烬', isPrefix: false, stat: 'incFire', t7Range: [8, 15], t1Range: [38, 62], slots: ['gloves', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 's_cold_suf', name: '之霜痕', isPrefix: false, stat: 'incCold', t7Range: [8, 15], t1Range: [38, 62], slots: ['gloves', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 's_light_suf', name: '之雷鸣', isPrefix: false, stat: 'incLightning', t7Range: [8, 15], t1Range: [38, 62], slots: ['gloves', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 's_pois_suf', name: '之腐毒', isPrefix: false, stat: 'incPoison', t7Range: [8, 15], t1Range: [38, 62], slots: ['gloves', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 's_chaos_suf', name: '之深渊', isPrefix: false, stat: 'incChaos', t7Range: [8, 15], t1Range: [38, 62], minILvl: 25, slots: ['gloves', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 's_hp_suf', name: '之生机', isPrefix: false, stat: 'maxHp', t7Range: [14, 25], t1Range: [95, 155], slots: JWL },
  { id: 's_arm_suf', name: '之龟甲', isPrefix: false, stat: 'armor', t7Range: [18, 34], t1Range: [150, 260], slots: ['belt', 'boots', 'gloves'] },
  { id: 's_eva_suf', name: '之灵巧', isPrefix: false, stat: 'evasion', t7Range: [18, 34], t1Range: [150, 260], slots: ['belt', 'boots', 'gloves'] },
  { id: 's_pen_suf', name: '之破防', isPrefix: false, stat: 'armorPen', t7Range: [4, 7], t1Range: [16, 26], slots: ['mainHand', 'gloves', 'ringLeft', 'ringRight'] },
  { id: 's_epen_suf', name: '之融抗', isPrefix: false, stat: 'elePen', t7Range: [4, 6], t1Range: [15, 24], minILvl: 30, slots: ['mainHand', 'ringLeft', 'ringRight', 'amulet'] },
  { id: 's_boss_suf', name: '之讨伐', isPrefix: false, stat: 'bossDmg', t7Range: [6, 12], t1Range: [30, 48], slots: ['mainHand', 'gloves', 'amulet'] },
  { id: 's_area_suf', name: '之扩域', isPrefix: false, stat: 'areaRadius', t7Range: [4, 7], t1Range: [15, 24], slots: ['helm', 'gloves', 'amulet'] },
  { id: 's_flask_suf', name: '之甘露', isPrefix: false, stat: 'flaskEff', t7Range: [6, 12], t1Range: [28, 45], slots: ['belt', 'boots'] },
  { id: 's_cost_suf', name: '之宁静', isPrefix: false, stat: 'costRed', t7Range: [4, 6], t1Range: [14, 22], slots: ['ringLeft', 'ringRight', 'belt'] },
  { id: 's_thorns_suf', name: '之倒刺', isPrefix: false, stat: 'thorns', t7Range: [14, 26], t1Range: [150, 280], slots: ['armor', 'offHand', 'belt'] }
];

// ============================================================================
// 24 ABYSSAL RUNES (#01 EL -> #24 ZOD) + 12 SOCKETABLE GEMS
// ============================================================================
export interface RuneTemplate {
  num: number;
  id: string;
  name: string;
  minILvl: number;
  icon: string;
  stat: StatKey;
  value: number;
}

const RUNE_DEFS_RAW: [string, StatKey, number, number][] = [
  ['#01 艾尔 (El)', 'armor', 35, 1],
  ['#02 艾德 (Eld)', 'incMelee', 14, 3],
  ['#03 特尔 (Tir)', 'manaOnKill', 8, 6],
  ['#04 那夫 (Nef)', 'incProj', 14, 9],
  ['#05 艾斯 (Eth)', 'mpRegen', 8, 12],
  ['#06 伊司 (Ith)', 'maxHp', 45, 15],
  ['#07 塔尔 (Tal)', 'chaosRes', 20, 17],
  ['#08 拉尔 (Ral)', 'fireRes', 22, 19],
  ['#09 奥特 (Ort)', 'lightRes', 22, 21],
  ['#10 书尔 (Thul)', 'coldRes', 22, 23],
  ['#11 安姆 (Amn)', 'lifeSteal', 3, 26],
  ['#12 索尔 (Sol)', 'flatPhys', 16, 29],
  ['#13 夏 (Shael)', 'atkSpeed', 14, 33],
  ['#14 多尔 (Dol)', 'hpRegen', 24, 36],
  ['#15 海尔 (Hel)', 'costRed', 12, 40],
  ['#16 约 (Io)', 'allStats', 12, 44],
  ['#17 卢姆 (Lum)', 'incElemental', 22, 48],
  ['#18 科 (Ko)', 'dex', 24, 52],
  ['#19 法尔 (Fal)', 'str', 24, 56],
  ['#20 蓝姆 (Lem)', 'goldFind', 60, 60],
  ['#21 普尔 (Pul)', 'bossDmg', 30, 64],
  ['#22 乌姆 (Um)', 'allRes', 18, 68],
  ['#23 贝 (Ber)', 'incAllDmg', 28, 76],
  ['#24 佐德 (Zod)', 'allSkills', 1, 82]
];

export const ALL_RUNES: RuneTemplate[] = RUNE_DEFS_RAW.map(([name, stat, value, minILvl], idx) => ({
  num: idx + 1,
  id: `rune_${String(idx + 1).padStart(2, '0')}`,
  name,
  minILvl,
  icon: ASSET_MANIFEST.items.runes[idx % ASSET_MANIFEST.items.runes.length],
  stat,
  value
}));

export const SOCKET_GEMS: Omit<SocketContent, 'kind'>[] = [
  { id: 'gem_ruby_1', name: '无瑕红宝石', icon: ASSET_MANIFEST.items.gems[0], stat: 'maxHp', value: 65 },
  { id: 'gem_ruby_2', name: '皇家红宝石', icon: ASSET_MANIFEST.items.gems[1], stat: 'incFire', value: 26 },
  { id: 'gem_sapphire_1', name: '无瑕蓝宝石', icon: ASSET_MANIFEST.items.gems[2], stat: 'maxMp', value: 65 },
  { id: 'gem_sapphire_2', name: '皇家蓝宝石', icon: ASSET_MANIFEST.items.gems[3], stat: 'incCold', value: 26 },
  { id: 'gem_topaz_1', name: '无瑕黄宝石', icon: ASSET_MANIFEST.items.gems[4], stat: 'magicFind', value: 24 },
  { id: 'gem_topaz_2', name: '皇家黄宝石', icon: ASSET_MANIFEST.items.gems[5], stat: 'incLightning', value: 26 },
  { id: 'gem_emerald_1', name: '无瑕绿宝石', icon: ASSET_MANIFEST.items.gems[6], stat: 'critMult', value: 28 },
  { id: 'gem_emerald_2', name: '皇家绿宝石', icon: ASSET_MANIFEST.items.gems[7], stat: 'incPoison', value: 26 },
  { id: 'gem_amethyst_1', name: '无瑕紫宝石', icon: ASSET_MANIFEST.items.gems[8], stat: 'allStats', value: 14 },
  { id: 'gem_amethyst_2', name: '皇家紫宝石', icon: ASSET_MANIFEST.items.gems[9], stat: 'incChaos', value: 28 },
  { id: 'gem_diamond', name: '璀璨钻石', icon: ASSET_MANIFEST.items.gems[10 % ASSET_MANIFEST.items.gems.length], stat: 'allRes', value: 14 },
  { id: 'gem_skull', name: '深渊骸骨石', icon: ASSET_MANIFEST.items.gems[11 % ASSET_MANIFEST.items.gems.length], stat: 'lifeOnHit', value: 24 }
];

// ============================================================================
// 30 AUTHENTIC RUNEWORDS (EXACT RUNE SEQUENCE IN GREY SOCKETED BASES!)
// ============================================================================
export interface RunewordDef {
  id: string;
  name: string;
  allowedSlots: EquipSlot[];
  runes: number[]; // exact rune numbers in order
  bonuses: Partial<Record<StatKey, number>>;
  lore: string;
}

export const RUNEWORDS: RunewordDef[] = [
  { id: 'rw_stealth', name: '隐秘 (Stealth)', allowedSlots: ['armor'], runes: [7, 5], bonuses: { moveSpeed: 25, atkSpeed: 20, castSpeed: 20, cdr: 15 }, lore: '开荒第一神甲，疾风与迅捷咏唱的化身。' },
  { id: 'rw_steel', name: '钢铁 (Steel)', allowedSlots: ['mainHand'], runes: [3, 1], bonuses: { incPhys: 45, atkSpeed: 25, bleedChance: 25 }, lore: '精钢千锤百炼，撕裂血肉的开荒利刃。' },
  { id: 'rw_leaf', name: '枯叶 (Leaf)', allowedSlots: ['mainHand'], runes: [3, 8], bonuses: { allSkills: 1, incFire: 55, castSpeed: 20, mpRegen: 14 }, lore: '蕴含余烬微火的木杖，点燃秘法燎原之势。' },
  { id: 'rw_malice', name: '怨恨 (Malice)', allowedSlots: ['mainHand'], runes: [6, 1, 5], bonuses: { incPhys: 60, bleedChance: 40, armorPen: 25 }, lore: '伤口永不愈合的诅咒兵刃。' },
  { id: 'rw_ancients', name: '远古誓约 (Ancient Pledge)', allowedSlots: ['offHand'], runes: [8, 9, 10], bonuses: { allRes: 42, incArmor: 50, blockChance: 15 }, lore: '三祖铭文加持的不破元素圣盾。' },
  { id: 'rw_lore', name: '学识 (Lore)', allowedSlots: ['helm'], runes: [9, 12], bonuses: { allSkills: 1, int: 20, manaOnKill: 12, lightRes: 30 }, lore: '记录星界秘典的智者头冠。' },
  { id: 'rw_rhyme', name: '韵律 (Rhyme)', allowedSlots: ['offHand'], runes: [13, 5], bonuses: { blockChance: 20, allRes: 25, magicFind: 35, freezeImmune: 1 }, lore: '免疫冰封且带来丰厚宝藏的轻巧盾徽。' },
  { id: 'rw_edge', name: '边缘 (Edge)', allowedSlots: ['mainHand'], runes: [3, 7, 11], bonuses: { atkSpeed: 35, incProj: 55, bossDmg: 35, thorns: 120 }, lore: '游侠开荒猎魔神弓。' },
  { id: 'rw_spirit', name: '精神统治 (Spirit)', allowedSlots: ['mainHand', 'offHand'], runes: [7, 10, 9, 11], bonuses: { allSkills: 2, castSpeed: 32, maxHp: 110, maxMp: 95, allRes: 28 }, lore: '统御法系与剑盾中期的传奇四孔符文圣器。' },
  { id: 'rw_insight', name: '眼光 (Insight)', allowedSlots: ['mainHand'], runes: [8, 3, 7, 12], bonuses: { incAllDmg: 75, mpRegen: 45, critChance: 12, allStats: 15 }, lore: '冥想光环加身，魔力与能量永不枯竭。' },
  { id: 'rw_smoke', name: '烟雾 (Smoke)', allowedSlots: ['armor'], runes: [4, 17], bonuses: { allRes: 50, incArmor: 75, evasion: 220 }, lore: '噩梦与地狱难度抗性救星。' },
  { id: 'rw_treachery', name: '背信 (Treachery)', allowedSlots: ['armor'], runes: [13, 10, 20], bonuses: { atkSpeed: 45, incPoison: 65, allRes: 30, cdr: 15 }, lore: '刺客与狂战士极速挥砍的暗影织甲。' },
  { id: 'rw_black', name: '漆黑 (Black)', allowedSlots: ['mainHand'], runes: [10, 16, 4], bonuses: { incPhys: 95, crushingBlow: 25, bossDmg: 40 }, lore: '专为粉碎巨型首领而生的重锤符文。' },
  { id: 'rw_white', name: '苍白 (White)', allowedSlots: ['mainHand'], runes: [14, 16], bonuses: { allSkills: 2, incChaos: 75, castSpeed: 25 }, lore: '骸骨与虚空秘术的苍白权杖。' },
  { id: 'rw_wealth', name: '财富 (Wealth)', allowedSlots: ['armor'], runes: [20, 18, 3], bonuses: { magicFind: 100, goldFind: 220, runeFind: 35 }, lore: '刷宝猎人梦寐以求的黄金战衣。' },
  { id: 'rw_crescent', name: '新月 (Crescent Moon)', allowedSlots: ['mainHand'], runes: [13, 22, 3], bonuses: { atkSpeed: 30, incLightning: 85, elePen: 25, cocNova: 25 }, lore: '挥砍间引动连锁闪电撕裂敌阵。' },
  { id: 'rw_duress', name: '强制 (Duress)', allowedSlots: ['armor'], runes: [13, 22, 10], bonuses: { incArmor: 140, crushingBlow: 15, bleedChance: 30, allRes: 22 }, lore: '攻守兼备的重装突击板甲。' },
  { id: 'rw_hoto', name: '橡树之心 (Heart of the Oak)', allowedSlots: ['mainHand'], runes: [18, 21, 10, 16], bonuses: { allSkills: 3, castSpeed: 40, allRes: 38, incMp: 20 }, lore: '法系毕业神杖之一，自然与星界之力的结晶。' },
  { id: 'rw_oath', name: '誓约 (Oath)', allowedSlots: ['mainHand'], runes: [13, 21, 17, 15], bonuses: { atkSpeed: 50, incPhys: 165, flatPhys: 45, lifeOnHit: 35 }, lore: '永不折断的剑圣铁血誓言。' },
  { id: 'rw_harmony', name: '和谐 (Harmony)', allowedSlots: ['mainHand'], runes: [3, 6, 12, 18], bonuses: { moveSpeed: 30, incProj: 95, flatFire: 45, flatCold: 45, flatLightning: 55 }, lore: '三系元素齐鸣的疾行猎弓。' },
  { id: 'rw_sanctuary', name: '圣堂 (Sanctuary)', allowedSlots: ['offHand'], runes: [18, 18, 22], bonuses: { blockChance: 25, spellBlock: 25, allRes: 60, maxAllRes: 3 }, lore: '万法不侵的至高守护盾牌。' },
  { id: 'rw_delirium', name: '迪勒瑞姆 (Delirium)', allowedSlots: ['helm'], runes: [20, 22, 16], bonuses: { allSkills: 2, magicFind: 55, areaRadius: 25, cwdtNova: 35 }, lore: '陷入疯狂幻境的诡秘面具。' },
  { id: 'rw_cta', name: '战争召唤 (Call to Arms)', allowedSlots: ['mainHand'], runes: [11, 8, 21, 22, 19], bonuses: { allSkills: 2, incHp: 35, atkSpeed: 35, incAllDmg: 90, lifeSteal: 6 }, lore: '吹响远古号角，生命上限与战力暴涨。' },
  { id: 'rw_grief', name: '悔恨 (Grief)', allowedSlots: ['mainHand'], runes: [5, 3, 21, 22, 8], bonuses: { flatPhys: 185, atkSpeed: 40, armorPen: 35, cullThreshold: 12, lifeOnKill: 60 }, lore: '物理近战至高神剑，每一击皆附带恐怖点伤！' },
  { id: 'rw_fortitude', name: '刚毅 (Fortitude)', allowedSlots: ['armor', 'mainHand'], runes: [1, 12, 14, 23], bonuses: { incPhys: 180, incArmor: 160, incHp: 28, allRes: 30, maxAllRes: 4 }, lore: '铸就如山岳般不可撼动的恐怖攻防。' },
  { id: 'rw_coh', name: '荣耀之链 (Chains of Honor)', allowedSlots: ['armor'], runes: [14, 22, 23, 17], bonuses: { allSkills: 2, allRes: 65, lifeSteal: 8, bossDmg: 65, magicFind: 50 }, lore: '完美无瑕的全职业地狱攻坚圣铠。' },
  { id: 'rw_faith', name: '信心 (Faith)', allowedSlots: ['mainHand'], runes: [22, 23, 20, 2], bonuses: { allSkills: 2, projCount: 2, atkSpeed: 45, critChance: 16, allRes: 25 }, lore: '狂热光环笼罩的终极游侠神弓。' },
  { id: 'rw_enigma', name: '虚空谜团 (Enigma)', allowedSlots: ['armor'], runes: [23, 6, 24], bonuses: { allSkills: 3, moveSpeed: 45, incHp: 25, magicFind: 95, cdr: 25 }, lore: '装备时可在技能书中装配相位闪现（跨职业）。集超凡机动、全技能+3与极高寻宝率于一身。' },
  { id: 'rw_infinity', name: '无限裂隙 (Infinity)', allowedSlots: ['mainHand'], runes: [23, 21, 23, 22], bonuses: { incElemental: 160, elePen: 45, moveSpeed: 30, critMult: 75, cocNova: 35 }, lore: '自带信念破抗光环，瓦解世间一切元素免疫！' },
  { id: 'rw_botd', name: '死亡呼吸 (Breath of the Dying)', allowedSlots: ['mainHand'], runes: [15, 1, 21, 2, 23, 24], bonuses: { incAllDmg: 220, atkSpeed: 55, lifeSteal: 12, manaSteal: 6, allStats: 35, corpseExplode: 30 }, lore: '六孔终极神兵，每一次挥击都伴随毁灭毒新星与尸爆！' }
];

// ============================================================================
// 12 CLASS & UNIVERSAL SETS (2-PIECE & 4-PIECE BONUSES)
// ============================================================================
export interface ItemSetDef {
  id: string;
  name: string;
  ritualOnly?: boolean;
  classAffinity?: ClassId;
  bonus2Desc: string;
  bonus2: Partial<Record<StatKey, number>>;
  bonus4Desc: string;
  bonus4: Partial<Record<StatKey, number>>;
  pieces: { slot: EquipSlot; name: string; baseIdx: number }[];
}

export const ITEM_SETS: ItemSetDef[] = [
  {
    id:'ash_oath', name:'熔心誓卫', ritualOnly:true,
    bonus2Desc:'生命 +18%，近战伤害 +30%', bonus2:{incHp:18,incMelee:30},
    bonus4Desc:'击中回复 8 点生命，范围半径 +25%，压碎打击 +12%', bonus4:{lifeOnHit:8,areaRadius:25,crushingBlow:12},
    pieces:[{slot:'helm',name:'誓卫·炽冠',baseIdx:24},{slot:'armor',name:'誓卫·焰甲',baseIdx:27},
      {slot:'gloves',name:'誓卫·烙铁',baseIdx:33},{slot:'boots',name:'誓卫·余烬',baseIdx:35}]
  },
  {
    id:'winter_star', name:'冬夜星仪', ritualOnly:true,
    bonus2Desc:'施法速度 +25%，魔力每秒恢复 +8', bonus2:{castSpeed:25,mpRegen:8},
    bonus4Desc:'冰霜与混沌伤害各 +70%，技能等级 +2，额外连锁 +1', bonus4:{incCold:70,incChaos:70,allSkills:2,chainCount:1},
    pieces:[{slot:'helm',name:'冬夜·月冕',baseIdx:25},{slot:'armor',name:'冬夜·星袍',baseIdx:28},
      {slot:'gloves',name:'冬夜·流光',baseIdx:33},{slot:'amulet',name:'冬夜·冰镜',baseIdx:37}]
  },
  {
    id:'briar_hunt', name:'棘影猎群', ritualOnly:true,
    bonus2Desc:'移动速度 +16%，投射物伤害 +35%', bonus2:{moveSpeed:16,incProj:35},
    bonus4Desc:'额外投射物 +2，中毒几率 +30%，持续伤害 +65%', bonus4:{projCount:2,poisonChance:30,incDot:65},
    pieces:[{slot:'helm',name:'棘影·猎目',baseIdx:24},{slot:'belt',name:'棘影·索环',baseIdx:31},
      {slot:'gloves',name:'棘影·尖刺',baseIdx:33},{slot:'boots',name:'棘影·潜踪',baseIdx:35}]
  },
  {
    id: 'set_immortal_king',
    name: '不朽君王战铠',
    classAffinity: 'vanguard',
    bonus2Desc: '最大生命 +22%，攻击速度 +20%，生命偷取 +5%',
    bonus2: { incHp: 22, atkSpeed: 20, lifeSteal: 5 },
    bonus4Desc: '全技能 +2，物理与火焰伤害 +95%，全元素抗性 +40%，压碎打击 +20%',
    bonus4: { allSkills: 2, incPhys: 95, incFire: 95, allRes: 40, crushingBlow: 20 },
    pieces: [
      { slot: 'mainHand', name: '不朽君王之碎魂锤', baseIdx: 5 },
      { slot: 'helm', name: '不朽君王之意志冠', baseIdx: 26 },
      { slot: 'armor', name: '不朽君王之灵魂笼', baseIdx: 30 },
      { slot: 'boots', name: '不朽君王之石柱靴', baseIdx: 35 }
    ]
  },
  {
    id: 'set_crimson_whirl',
    name: '血飓狂神套装',
    classAffinity: 'vanguard',
    bonus2Desc: '技能消耗降低 25%，移动速度 +20%，范围半径 +20%',
    bonus2: { costRed: 25, moveSpeed: 20, areaRadius: 20 },
    bonus4Desc: '旋风与范围伤害 +120%，暴击伤害 +65%，击败敌人25%概率引发尸爆',
    bonus4: { incArea: 120, critMult: 65, corpseExplode: 25 },
    pieces: [
      { slot: 'mainHand', name: '血飓之双子巨剑', baseIdx: 2 },
      { slot: 'armor', name: '血飓之狂战胸甲', baseIdx: 29 },
      { slot: 'gloves', name: '血飓之撕裂铁手', baseIdx: 33 },
      { slot: 'belt', name: '血飓之怒涛腰带', baseIdx: 31 }
    ]
  },
  {
    id: 'set_aegis_bastion',
    name: '叹息圣堂壁垒',
    classAffinity: 'vanguard',
    bonus2Desc: '总护甲 +60%，格挡率 +18%，每秒回血 +45',
    bonus2: { incArmor: 60, blockChance: 18, hpRegen: 45 },
    bonus4Desc: '最大全抗上限 +5%，荆棘反伤 +450，受伤触发护体寒冰新星，全局伤害 +75%',
    bonus4: { maxAllRes: 5, thorns: 450, cwdtNova: 40, incAllDmg: 75 },
    pieces: [
      { slot: 'offHand', name: '叹息之圣堂塔盾', baseIdx: 19 },
      { slot: 'armor', name: '叹息之不破板甲', baseIdx: 29 },
      { slot: 'helm', name: '叹息之铁面战盔', baseIdx: 24 },
      { slot: 'belt', name: '叹息之磐石重带', baseIdx: 31 }
    ]
  },
  {
    id: 'set_tal_rasha',
    name: '塔拉夏的星界法衣',
    classAffinity: 'arcanist',
    bonus2Desc: '施法速度 +25%，每秒回蓝 +20，全元素伤害 +45%',
    bonus2: { castSpeed: 25, mpRegen: 20, incElemental: 45 },
    bonus4Desc: '全技能 +3，元素抗性穿透 +28%，暴击时35%概率释放星涌元素新星，全抗 +45%',
    bonus4: { allSkills: 3, elePen: 28, cocNova: 35, allRes: 45 },
    pieces: [
      { slot: 'mainHand', name: '塔拉夏之涡流水晶', baseIdx: 16 },
      { slot: 'helm', name: '塔拉夏之赫拉迪姆冠', baseIdx: 25 },
      { slot: 'armor', name: '塔拉夏之守护漆甲', baseIdx: 28 },
      { slot: 'amulet', name: '塔拉夏之判决徽记', baseIdx: 37 }
    ]
  },
  {
    id: 'set_stormweaver',
    name: '雷霆织命者套装',
    classAffinity: 'arcanist',
    bonus2Desc: '额外连锁弹射 +2，闪电伤害 +55%',
    bonus2: { chainCount: 2, incLightning: 55 },
    bonus4Desc: '冷却缩减 +28%，全局暴击率 +15%，闪电与元素伤害 +110%',
    bonus4: { cdr: 28, critChance: 15, incLightning: 110 },
    pieces: [
      { slot: 'mainHand', name: '织命者之引雷杖', baseIdx: 15 },
      { slot: 'offHand', name: '织命者之磁暴法球', baseIdx: 20 },
      { slot: 'gloves', name: '织命者之超导手套', baseIdx: 33 },
      { slot: 'ringLeft', name: '织命者之电弧指环', baseIdx: 38 }
    ]
  },
  {
    id: 'set_void_oracle',
    name: '虚空先知祭袍',
    classAffinity: 'arcanist',
    bonus2Desc: '混沌与持续伤害 +55%，混沌抗性 +40%',
    bonus2: { incChaos: 55, incDot: 55, chaosRes: 40 },
    bonus4Desc: '全技能 +2，击杀尸爆几率 +30%，处决斩杀线 +14%，最大生命 +25%',
    bonus4: { allSkills: 2, corpseExplode: 30, cullThreshold: 14, incHp: 25 },
    pieces: [
      { slot: 'offHand', name: '虚空先知之禁忌书', baseIdx: 21 },
      { slot: 'armor', name: '虚空先知之星渊袍', baseIdx: 28 },
      { slot: 'helm', name: '虚空先知之凝视冠', baseIdx: 26 },
      { slot: 'boots', name: '虚空先知之踏空靴', baseIdx: 35 }
    ]
  },
  {
    id: 'set_natalya',
    name: '娜塔亚的暗影猎装',
    classAffinity: 'ranger',
    bonus2Desc: '移动速度 +25%，闪避 +350，暴击率 +12%',
    bonus2: { moveSpeed: 25, evasion: 350, critChance: 12 },
    bonus4Desc: '额外投射物 +2，投射物伤害 +110%，双倍伤害几率 +20%，全抗 +35%',
    bonus4: { projCount: 2, incProj: 110, doubleDmgChance: 20, allRes: 35 },
    pieces: [
      { slot: 'mainHand', name: '娜塔亚之弑影神弓', baseIdx: 12 },
      { slot: 'helm', name: '娜塔亚之图腾兜帽', baseIdx: 25 },
      { slot: 'armor', name: '娜塔亚之暗影甲', baseIdx: 28 },
      { slot: 'boots', name: '娜塔亚之灵魂猎靴', baseIdx: 35 }
    ]
  },
  {
    id: 'set_plague_lord',
    name: '万瘟之主诡装',
    classAffinity: 'ranger',
    bonus2Desc: '毒素伤害 +60%，攻击速度 +22%',
    bonus2: { incPoison: 60, atkSpeed: 22 },
    bonus4Desc: '全技能 +2，毒素与混沌伤害 +115%，处决斩杀线 +15%，生命偷取 +6%',
    bonus4: { allSkills: 2, incPoison: 115, incChaos: 115, cullThreshold: 15, lifeSteal: 6 },
    pieces: [
      { slot: 'mainHand', name: '万瘟之主毒牙匕', baseIdx: 8 },
      { slot: 'offHand', name: '万瘟之主毒囊袋', baseIdx: 23 },
      { slot: 'gloves', name: '万瘟之主腐蚀手', baseIdx: 33 },
      { slot: 'belt', name: '万瘟之主炼金带', baseIdx: 31 }
    ]
  },
  {
    id: 'set_deadeye_tempest',
    name: '天穹鹰眼战衣',
    classAffinity: 'ranger',
    bonus2Desc: '投射物伤害 +50%，暴击伤害 +45%',
    bonus2: { incProj: 50, critMult: 45 },
    bonus4Desc: '额外投射物 +2，连锁弹射 +2，攻击速度 +35%',
    bonus4: { projCount: 2, chainCount: 2, atkSpeed: 35 },
    pieces: [
      { slot: 'mainHand', name: '天穹之穿云巨弩', baseIdx: 13 },
      { slot: 'offHand', name: '天穹之无尽箭袋', baseIdx: 23 },
      { slot: 'amulet', name: '天穹之鹰眼徽章', baseIdx: 37 },
      { slot: 'ringRight', name: '天穹之疾风指环', baseIdx: 38 }
    ]
  },
  {
    id: 'set_fortune_seeker',
    name: '黄金贪婪探险家 (通用寻宝套)',
    bonus2Desc: '装备寻宝率(MF) +65%，金币掉落 +120%',
    bonus2: { magicFind: 65, goldFind: 120 },
    bonus4Desc: '装备寻宝率(MF) +120%，深渊符文寻获率 +55%，移动速度 +30%，全局伤害 +60%',
    bonus4: { magicFind: 120, runeFind: 55, moveSpeed: 30, incAllDmg: 60 },
    pieces: [
      { slot: 'helm', name: '贪婪君王之金冠', baseIdx: 25 },
      { slot: 'boots', name: '贪婪君王之踏金靴', baseIdx: 35 },
      { slot: 'belt', name: '贪婪君王之藏宝带', baseIdx: 31 },
      { slot: 'amulet', name: '贪婪君王之幸运符', baseIdx: 37 }
    ]
  },
  {
    id: 'set_abyss_walker',
    name: '深渊行者盟约 (通用全能套)',
    bonus2Desc: '全属性 +25，全元素抗性 +25%',
    bonus2: { allStats: 25, allRes: 25 },
    bonus4Desc: '全技能 +2，全局所有伤害 +85%，最大生命 +25%，冷却缩减 +20%',
    bonus4: { allSkills: 2, incAllDmg: 85, incHp: 25, cdr: 20 },
    pieces: [
      { slot: 'ringLeft', name: '深渊行者之左戒', baseIdx: 38 },
      { slot: 'ringRight', name: '深渊行者之右戒', baseIdx: 38 },
      { slot: 'amulet', name: '深渊行者之核心', baseIdx: 37 },
      { slot: 'belt', name: '深渊行者之束带', baseIdx: 31 }
    ]
  },
  {
    id: 'set_dragon_blood',
    name: '古龙炎血遗物 (通用攻坚套)',
    bonus2Desc: '最大生命 +240，火焰抗性 +45%，最大抗性上限 +2%',
    bonus2: { maxHp: 240, fireRes: 45, maxAllRes: 2 },
    bonus4Desc: '对首领伤害 +90%，双倍伤害几率 +18%，每秒回血 +85，免疫冰冻与眩晕',
    bonus4: { bossDmg: 90, doubleDmgChance: 18, hpRegen: 85, stunImmune: 1, freezeImmune: 1 },
    pieces: [
      { slot: 'helm', name: '古龙之逆鳞战盔', baseIdx: 26 },
      { slot: 'armor', name: '古龙之炎心胸甲', baseIdx: 30 },
      { slot: 'gloves', name: '古龙之利爪护手', baseIdx: 33 },
      { slot: 'boots', name: '古龙之踏焰重靴', baseIdx: 35 }
    ]
  }
];

// ============================================================================
// 60 BUILD-DEFINING UNIQUE LEGENDARY ITEMS
// ============================================================================
export interface UniqueItemDef {
  id: string;
  name: string;
  slot: EquipSlot;
  weaponCategory?: WeaponCategory;
  minILvl: number;
  icon: string;
  powerText: string;
  bonuses: Partial<Record<StatKey, number>>;
}

const UW = ASSET_MANIFEST.items.uniques_weapon;
const AR = ASSET_MANIFEST.items.armors;
const HM = ASSET_MANIFEST.items.helmets;
const RG = ASSET_MANIFEST.items.rings;
const AM = ASSET_MANIFEST.items.amulets;

export const UNIQUE_ITEMS: UniqueItemDef[] = [
  // Weapons (20)
  { id: 'u_bloodthirst', name: '血怒渴望者·暗金巨剑', slot: 'mainHand', weaponCategory: 'sword', minILvl: 10, icon: UW[0], powerText: '【暗金机制】旋风斩与近战消耗大幅降低，生命偷取翻倍，范围扩大25%', bonuses: { incPhys: 115, lifeSteal: 8, costRed: 35, areaRadius: 25, atkSpeed: 20 } },
  { id: 'u_sunfury', name: '烈阳裁决·炎魔刃', slot: 'mainHand', weaponCategory: 'sword', minILvl: 18, icon: UW[1], powerText: '【暗金机制】暴击时30%概率向四周爆发烈焰新星，附加高额火焰点伤', bonuses: { flatFire: 65, incFire: 95, critChance: 12, cocNova: 30 } },
  { id: 'u_grandfather', name: '祖父·不朽神剑', slot: 'mainHand', weaponCategory: 'sword', minILvl: 60, icon: UW[2], powerText: '【暗金机制】传奇重剑！最大生命提高30%，全属性+35，物理伤害暴涨', bonuses: { incPhys: 185, flatPhys: 75, incHp: 30, allStats: 35, critMult: 55 } },
  { id: 'u_azurewrath', name: '碧蓝怒火·圣光剑', slot: 'mainHand', weaponCategory: 'sword', minILvl: 45, icon: UW[3], powerText: '【暗金机制】极速冰电双修神剑，攻击速度+45%，全技能+1', bonuses: { flatCold: 65, flatLightning: 75, atkSpeed: 45, allSkills: 1, allStats: 20 } },
  { id: 'u_doombringer', name: '末日使者·斩首斧', slot: 'mainHand', weaponCategory: 'axe', minILvl: 22, icon: UW[4], powerText: '【暗金机制】击中生命低于15%的敌人直接处决，击败敌人引发尸爆', bonuses: { incPhys: 130, cullThreshold: 15, corpseExplode: 25, bleedChance: 35 } },
  { id: 'u_messerschmidt', name: '梅塞施密特的劫掠斧', slot: 'mainHand', weaponCategory: 'axe', minILvl: 50, icon: UW[5], powerText: '【暗金机制】全技能+2，火焰与物理双加成，击杀大幅回血回蓝', bonuses: { allSkills: 2, incPhys: 140, incFire: 110, lifeOnKill: 95, cdr: 20 } },
  { id: 'u_hellslayer', name: '地狱屠夫·巨神斧', slot: 'mainHand', weaponCategory: 'axe', minILvl: 68, icon: UW[6], powerText: '【暗金机制】压碎性打击+25%，双倍伤害几率+22%，首领克星', bonuses: { incPhys: 195, crushingBlow: 25, doubleDmgChance: 22, bossDmg: 65 } },
  { id: 'u_venom_fang', name: '剧毒蝰蛇之牙', slot: 'mainHand', weaponCategory: 'dagger', minILvl: 12, icon: UW[7], powerText: '【暗金机制】极速淬毒匕首，毒素伤害+110%，附带高额击中回血', bonuses: { flatPoison: 45, incPoison: 110, atkSpeed: 38, lifeOnHit: 28 } },
  { id: 'u_fleshripper', name: '裂肉者·暗影刺', slot: 'mainHand', weaponCategory: 'dagger', minILvl: 42, icon: UW[8], powerText: '【暗金机制】无视35%护甲，暴击伤害+85%，处决斩杀线+12%', bonuses: { armorPen: 35, critChance: 15, critMult: 85, cullThreshold: 12 } },
  { id: 'u_ghostflame', name: '鬼焰·虚空圣匕', slot: 'mainHand', weaponCategory: 'dagger', minILvl: 70, icon: UW[9], powerText: '【暗金机制】全技能+2，混沌真伤暴涨，魔力与生命双重偷取', bonuses: { allSkills: 2, flatChaos: 90, incChaos: 145, atkSpeed: 40, lifeSteal: 6, manaSteal: 5 } },
  { id: 'u_windforce', name: '风之力·九头蛇神弓', slot: 'mainHand', weaponCategory: 'bow', minILvl: 55, icon: ASSET_MANIFEST.items.bows[0], powerText: '【暗金机制】游侠梦幻神弓！额外投射物+2，攻速+40%，强力震退与高额物理伤', bonuses: { incPhys: 190, projCount: 2, atkSpeed: 40, incProj: 85, manaSteal: 6 } },
  { id: 'u_ravenclaw', name: '鸦爪·爆裂猎弓', slot: 'mainHand', weaponCategory: 'bow', minILvl: 10, icon: ASSET_MANIFEST.items.bows[1], powerText: '【暗金机制】箭矢蕴含爆裂火焰，额外投射物+1，开荒割草神器', bonuses: { flatFire: 38, incFire: 75, projCount: 1, atkSpeed: 22 } },
  { id: 'u_buriza', name: '布里萨多·极寒巨弩', slot: 'mainHand', weaponCategory: 'bow', minILvl: 36, icon: ASSET_MANIFEST.items.bows[2], powerText: '【暗金机制】100%极寒穿刺！高概率冻结整排敌人并附带+1连锁弹射', bonuses: { flatCold: 70, incCold: 115, freezeChance: 40, chainCount: 1, armorPen: 30 } },
  { id: 'u_widowmaker', name: '寡妇制造者·魔弓', slot: 'mainHand', weaponCategory: 'bow', minILvl: 64, icon: ASSET_MANIFEST.items.bows[3], powerText: '【暗金机制】全技能+2，双倍伤害几率+20%，对首领独立高额增伤', bonuses: { allSkills: 2, incProj: 135, critChance: 16, doubleDmgChance: 20, bossDmg: 60 } },
  { id: 'u_oculus', name: '眼球·次元涡流杖', slot: 'mainHand', weaponCategory: 'staff', minILvl: 28, icon: ASSET_MANIFEST.items.staves[0], powerText: '【暗金机制】全技能+2，寻宝率+50%，受伤自动释放寒冰护体新星', bonuses: { allSkills: 2, castSpeed: 35, allRes: 25, magicFind: 50, cwdtNova: 35 } },
  { id: 'u_deaths_fathom', name: '死亡深度·冰渊魔杖', slot: 'mainHand', weaponCategory: 'staff', minILvl: 62, icon: ASSET_MANIFEST.items.staves[1], powerText: '【暗金机制】冰霜法系终极毕业杖！冰伤+165%，元素穿透+28%，全技能+3', bonuses: { allSkills: 3, incCold: 165, elePen: 28, castSpeed: 35, freezeChance: 35 } },
  { id: 'u_eschuta', name: '艾斯屈塔的脾气', slot: 'mainHand', weaponCategory: 'staff', minILvl: 48, icon: ASSET_MANIFEST.items.staves[2], powerText: '【暗金机制】雷火双修极限施法速度+45%，全技能+2，暴击触发元素新星', bonuses: { allSkills: 2, castSpeed: 45, incFire: 115, incLightning: 115, cocNova: 28 } },
  { id: 'u_mang_song', name: '梅格之歌的教训', slot: 'mainHand', weaponCategory: 'staff', minILvl: 75, icon: ASSET_MANIFEST.items.staves[3], powerText: '【暗金机制】全技能+4！三系元素抗性大幅穿透+32%', bonuses: { allSkills: 4, elePen: 32, castSpeed: 35, cdr: 22, mpRegen: 30 } },
  { id: 'u_star_orbit', name: '环宇星轨·秘法权杖', slot: 'mainHand', weaponCategory: 'staff', minILvl: 14, icon: UW[10 % UW.length], powerText: '【暗金机制】额外投射物+2，技能范围+25%，魔力回复源源不绝', bonuses: { projCount: 2, areaRadius: 25, incElemental: 75, mpRegen: 18 } },
  { id: 'u_reaper_toll', name: '死神丧钟·夺魂镰', slot: 'mainHand', weaponCategory: 'scythe', minILvl: 56, icon: UW[11 % UW.length], powerText: '【暗金机制】衰老诅咒破甲+40%，超高生命偷取+12%，暴击率+16%', bonuses: { incPhys: 165, armorPen: 40, lifeSteal: 12, critChance: 16, atkSpeed: 25 } },

  // Offhands (8)
  { id: 'u_stormshield', name: '暴风之盾·统御者大盾', slot: 'offHand', minILvl: 45, icon: ASSET_MANIFEST.items.shields[0], powerText: '【暗金机制】传奇物免盾！总护甲+120%，格挡率+28%，最大全抗+4%', bonuses: { incArmor: 120, armor: 320, blockChance: 28, maxAllRes: 4, coldRes: 50 } },
  { id: 'u_homunculus', name: '侏儒·虚空祭品颅骨', slot: 'offHand', minILvl: 32, icon: ASSET_MANIFEST.items.orbs[0], powerText: '【暗金机制】全技能+2，全抗+40%，击杀大量回蓝并提高尸爆概率', bonuses: { allSkills: 2, allRes: 40, manaOnKill: 22, corpseExplode: 22, spellBlock: 22 } },
  { id: 'u_herald_zakarum', name: '撒卡兰姆使者·饰金盾', slot: 'offHand', minILvl: 42, icon: ASSET_MANIFEST.items.shields[1], powerText: '【暗金机制】全技能+2，全抗+45%，全属性+25，攻守无懈可击', bonuses: { allSkills: 2, allRes: 45, allStats: 25, blockChance: 25, incMelee: 55 } },
  { id: 'u_endless_swarm', name: '无尽蜂群·暗金箭袋', slot: 'offHand', minILvl: 20, icon: ASSET_MANIFEST.items.belts[0], powerText: '【暗金机制】额外发射+2支箭矢，连锁弹射+1，攻速+25%', bonuses: { projCount: 2, chainCount: 1, atkSpeed: 25, critChance: 8 } },
  { id: 'u_prism_sphere', name: '霜火交织·元素法球', slot: 'offHand', minILvl: 24, icon: ASSET_MANIFEST.items.orbs[1 % ASSET_MANIFEST.items.orbs.length], powerText: '【暗金机制】冰火电三系伤害+75%，元素穿透+16%，暴击伤害+45%', bonuses: { incElemental: 75, elePen: 16, critMult: 45, castSpeed: 20 } },
  { id: 'u_phoenix_aegis', name: '浴火凤凰·救赎圣盾', slot: 'offHand', minILvl: 72, icon: ASSET_MANIFEST.items.shields[2], powerText: '【暗金机制】救赎光环每秒高额回血回蓝，全局增伤+110%，最大火抗+5%', bonuses: { incAllDmg: 110, hpRegen: 95, mpRegen: 35, maxAllRes: 4, fireRes: 55 } },
  { id: 'u_void_quiver', name: '穿界虚空羽袋', slot: 'offHand', minILvl: 58, icon: ASSET_MANIFEST.items.belts[1], powerText: '【暗金机制】额外投射物+2，处决斩杀线+12%，无视目标30%护甲', bonuses: { projCount: 2, cullThreshold: 12, armorPen: 30, critMult: 55 } },
  { id: 'u_lidless_wall', name: '无眼之墙·骸骨盾', slot: 'offHand', minILvl: 18, icon: ASSET_MANIFEST.items.shields[3], powerText: '【暗金机制】全技能+1，施法速度+25%，最大魔力+20%', bonuses: { allSkills: 1, castSpeed: 25, incMp: 20, manaOnKill: 15 } },

  // Helms (8)
  { id: 'u_shako', name: '谐角之冠 (军帽 Shako)', slot: 'helm', minILvl: 38, icon: HM[0], powerText: '【暗金机制】刷宝界永恒经典！全技能+2，最大生命与魔力+25%，寻宝率+55%', bonuses: { allSkills: 2, incHp: 25, incMp: 25, allStats: 15, magicFind: 55 } },
  { id: 'u_griffon', name: '格利风之眼·权冠', slot: 'helm', minILvl: 66, icon: HM[1], powerText: '【暗金机制】闪电与元素抗性穿透+25%，施法速度+25%，全技能+1', bonuses: { allSkills: 1, elePen: 25, incLightning: 85, castSpeed: 25 } },
  { id: 'u_andariel', name: '安达利尔的面貌', slot: 'helm', minILvl: 52, icon: HM[2], powerText: '【暗金机制】全技能+2，攻击速度+25%，生命偷取+9%，受击触发剧毒新星', bonuses: { allSkills: 2, atkSpeed: 25, lifeSteal: 9, str: 30, cwdtNova: 35 } },
  { id: 'u_arreat', name: '亚瑞特的面容·狂战盔', slot: 'helm', minILvl: 35, icon: HM[3], powerText: '【暗金机制】剑圣专属神盔！全技能+2，全抗+30%，生命偷取+6%，近战伤+65%', bonuses: { allSkills: 2, allRes: 30, lifeSteal: 6, incMelee: 65, str: 25 } },
  { id: 'u_nightwing', name: '夜翼面纱·冰霜头盔', slot: 'helm', minILvl: 55, icon: HM[4], powerText: '【暗金机制】全技能+2，冰霜伤害+95%，冰冻几率+25%', bonuses: { allSkills: 2, incCold: 95, freezeChance: 25, dex: 25 } },
  { id: 'u_crown_ages', name: '岁月之冠·不灭头冠', slot: 'helm', minILvl: 74, icon: HM[5], powerText: '【暗金机制】全技能+2，全抗+35%，最大全抗上限+3%，免疫眩晕', bonuses: { allSkills: 2, allRes: 35, maxAllRes: 3, incArmor: 80, stunImmune: 1 } },
  { id: 'u_vampire_gaze', name: '吸血鬼的凝视', slot: 'helm', minILvl: 25, icon: HM[6 % HM.length], powerText: '【暗金机制】生命与魔力双偷+7%，受暴击伤害降低35%', bonuses: { lifeSteal: 7, manaSteal: 7, critReduction: 35, maxHp: 120 } },
  { id: 'u_tarnhelm', name: '塔因头盔·幸运帽', slot: 'helm', minILvl: 6, icon: HM[7 % HM.length], powerText: '【暗金机制】开荒寻宝神帽！全技能+1，寻宝率+60%，金币获取+80%', bonuses: { allSkills: 1, magicFind: 60, goldFind: 80 } },

  // Body Armors (8)
  { id: 'u_tyrael_might', name: '泰瑞尔的力量·神圣铠甲', slot: 'armor', minILvl: 78, icon: AR[0], powerText: '【暗金机制】天使圣铠！移动速度+35%，全抗+45%，对首领+85%，免疫冰冻与眩晕', bonuses: { moveSpeed: 35, allRes: 45, bossDmg: 85, str: 35, freezeImmune: 1, stunImmune: 1, incAllDmg: 85 } },
  { id: 'u_vipermagi', name: '海蛇皮甲', slot: 'armor', minILvl: 20, icon: AR[1], powerText: '【暗金机制】全技能+1，施法速度+30%，全元素抗性+35%', bonuses: { allSkills: 1, castSpeed: 30, allRes: 35, cdr: 15 } },
  { id: 'u_arkaine', name: '阿凯尼的荣耀·炎铠', slot: 'armor', minILvl: 54, icon: AR[2], powerText: '【暗金机制】全技能+2，最大生命+28%，总护甲+150%，受暴击减伤40%', bonuses: { allSkills: 2, incHp: 28, incArmor: 150, critReduction: 40 } },
  { id: 'u_skullder', name: '斯库德的愤怒·寻宝甲', slot: 'armor', minILvl: 34, icon: AR[3], powerText: '【暗金机制】全技能+1，极高寻宝率+115%，符文掉落率+35%', bonuses: { allSkills: 1, magicFind: 115, runeFind: 35, incArmor: 90 } },
  { id: 'u_kaom_heart', name: '冈姆的壮志·巨兽胸甲', slot: 'armor', minILvl: 60, icon: AR[4], powerText: '【暗金机制】极致血牛圣甲！最大生命+450，最大生命+35%，火焰伤害+75%', bonuses: { maxHp: 450, incHp: 35, incFire: 75, armor: 380 } },
  { id: 'u_shroud_eternity', name: '永恒寿衣·虚空披风', slot: 'armor', minILvl: 64, icon: ASSET_MANIFEST.items.robes[0], powerText: '【暗金机制】元素穿透+20%，法术格挡+22%，闪避+450，冷却缩减+20%', bonuses: { elePen: 20, spellBlock: 22, evasion: 450, cdr: 20, allSkills: 1 } },
  { id: 'u_shaftstop', name: '谢夫特斯坦布·物免甲', slot: 'armor', minILvl: 28, icon: AR[5], powerText: '【暗金机制】高额护甲+280，最大生命+180，格挡率+15%', bonuses: { armor: 280, incArmor: 110, maxHp: 180, blockChance: 15 } },
  { id: 'u_inpulsa', name: '印卜萨的心碎雷衣', slot: 'armor', minILvl: 52, icon: ASSET_MANIFEST.items.robes[1], powerText: '【暗金机制】击败感电敌人引发连锁雷暴尸爆(几率+35%)，闪电伤+85%', bonuses: { corpseExplode: 35, incLightning: 85, shockChance: 30, incHp: 18 } },

  // Belts, Gloves, Boots (8)
  { id: 'u_arachnid', name: '蜘蛛之网·技能腰带', slot: 'belt', minILvl: 56, icon: ASSET_MANIFEST.items.belts[2], powerText: '【暗金机制】唯一+1全技能腰带！施法速度+20%，最大魔力+18%', bonuses: { allSkills: 1, castSpeed: 20, incMp: 18, cdr: 12 } },
  { id: 'u_verdungo', name: '维尔登戈的心结', slot: 'belt', minILvl: 45, icon: ASSET_MANIFEST.items.belts[3], powerText: '【暗金机制】最大生命+22%，每秒再生+55，药剂效率+40%，免晕', bonuses: { incHp: 22, hpRegen: 55, flaskEff: 40, stunImmune: 1 } },
  { id: 'u_magefist', name: '法师之拳·熔火手套', slot: 'gloves', minILvl: 16, icon: ASSET_MANIFEST.items.gloves[0], powerText: '【暗金机制】火焰伤害+45%，施法速度+22%，回蓝速度大幅提升', bonuses: { incFire: 45, castSpeed: 22, mpRegen: 16 } },
  { id: 'u_dracul', name: '卓古拉之握·嗜血手套', slot: 'gloves', minILvl: 52, icon: ASSET_MANIFEST.items.gloves[1], powerText: '【暗金机制】生命偷取+10%，击中回血+45，撕裂流血几率+30%', bonuses: { lifeSteal: 10, lifeOnHit: 45, bleedChance: 30, str: 22 } },
  { id: 'u_chancetrader', name: '运气守护·寻宝手套', slot: 'gloves', minILvl: 10, icon: ASSET_MANIFEST.items.gloves[2], powerText: '【暗金机制】金币掉落+200%，装备寻宝率(MF)+55%', bonuses: { goldFind: 200, magicFind: 55 } },
  { id: 'u_wartraveler', name: '战争旅者·战场重靴', slot: 'boots', minILvl: 35, icon: ASSET_MANIFEST.items.boots[0], powerText: '【暗金机制】附加高额物理点伤25，移速+30%，寻宝率+50%', bonuses: { flatPhys: 25, moveSpeed: 30, magicFind: 50, str: 15, maxHp: 90 } },
  { id: 'u_gore_rider', name: '蚀肉骑士·暴击战靴', slot: 'boots', minILvl: 42, icon: ASSET_MANIFEST.items.boots[1], powerText: '【暗金机制】压碎性打击+15%，双倍伤害几率+15%，流血+25%，移速+30%', bonuses: { crushingBlow: 15, doubleDmgChance: 15, bleedChance: 25, moveSpeed: 30 } },
  { id: 'u_seven_league', name: '七里靴·极速神行', slot: 'boots', minILvl: 14, icon: ASSET_MANIFEST.items.boots[2], powerText: '【暗金机制】极致跑图神靴！移动速度+50%，免疫一切冰冻缓速', bonuses: { moveSpeed: 50, freezeImmune: 1, evasion: 180 } },

  // Rings & Amulets (8)
  { id: 'u_soj', name: '乔丹之石 (Stone of Jordan)', slot: 'ringLeft', minILvl: 29, icon: RG[0], powerText: '【暗金机制】暗黑传奇神戒！全技能+1，最大魔力+30%，附加闪电点伤', bonuses: { allSkills: 1, incMp: 30, flatLightning: 45, allStats: 12 } },
  { id: 'u_ravenfrost', name: '乌鸦之霜·寒冰指环', slot: 'ringRight', minILvl: 26, icon: RG[1], powerText: '【暗金机制】绝对无法被冰冻！敏捷+25，暴击率+10%，冰霜吸收', bonuses: { freezeImmune: 1, dex: 25, critChance: 10, coldRes: 45, flatCold: 30 } },
  { id: 'u_bul_kathos', name: '布尔凯索的婚戒', slot: 'ringLeft', minILvl: 48, icon: RG[2], powerText: '【暗金机制】全技能+1，生命偷取+6%，最大生命+180', bonuses: { allSkills: 1, lifeSteal: 6, maxHp: 180, incPhys: 35 } },
  { id: 'u_greed_ring', name: '贪婪君王之戒', slot: 'ringRight', minILvl: 12, icon: RG[3], powerText: '【暗金机制】寻宝率+48%，金币掉落+120%，移动速度+15%', bonuses: { magicFind: 48, goldFind: 120, moveSpeed: 15, lifeOnKill: 35 } },
  { id: 'u_mara', name: '玛拉的万花筒·神圣护符', slot: 'amulet', minILvl: 52, icon: AM[0], powerText: '【暗金机制】全技能+2，全属性+20，全元素抗性+35%', bonuses: { allSkills: 2, allStats: 20, allRes: 35, maxAllRes: 2 } },
  { id: 'u_highlord', name: '大君之怒·雷霆护符', slot: 'amulet', minILvl: 46, icon: AM[1], powerText: '【暗金机制】全技能+1，攻速+25%，双倍致命一击几率+25%', bonuses: { allSkills: 1, atkSpeed: 25, doubleDmgChance: 25, lightRes: 40 } },
  { id: 'u_astramentis', name: '群星之灰·全知项链', slot: 'amulet', minILvl: 62, icon: AM[2], powerText: '【暗金机制】全属性暴涨+65！全局所有伤害+55%', bonuses: { allStats: 65, incAllDmg: 55, critMult: 40 } },
  { id: 'u_ashes_stars', name: '余烬星辰·原初圣物', slot: 'amulet', minILvl: 80, icon: AM[3], powerText: '【暗金机制】异界至宝！全技能+3，冷却缩减+22%，能量消耗降低25%', bonuses: { allSkills: 3, cdr: 22, costRed: 25, elePen: 18, armorPen: 18 } }
];

// ============================================================================
// LOOT GENERATION, TIER SCALING, RUNEWORD CHECK & CURRENCY CRAFTING ENGINE
// ============================================================================
let uidCounter = 1;
export function nextItemUid(): string {
  return `itm_${Date.now().toString(36)}_${(uidCounter++).toString(36)}_${Math.floor(Math.random() * 9999)}`;
}

export function determineAffixTier(iLvl: number): number {
  // Tier 7 (lowest, iLvl 1) down to Tier 1 (iLvl 78+) and Tier 0 (Abyssal Exalted, iLvl 88+ rare roll!)
  const maxBestTier =
    iLvl >= 88
      ? 0
      : iLvl >= 78
        ? 1
        : iLvl >= 65
          ? 2
          : iLvl >= 50
            ? 3
            : iLvl >= 35
              ? 4
              : iLvl >= 20
                ? 5
                : iLvl >= 10
                  ? 6
                  : 7;

  // Weighted roll toward mid-high available tier
  const roll = Math.random();
  let chosen = maxBestTier;
  if (maxBestTier === 0 && roll > 0.18) chosen = 1; // T0 is special 18% chance even at iLvl 88+
  if (roll > 0.55) chosen = Math.min(7, chosen + 1);
  if (roll > 0.85) chosen = Math.min(7, chosen + 1);
  return chosen;
}

export function rollSingleAffix(slot: EquipSlot, iLvl: number, isPrefix: boolean, excludeIds: Set<string>): RolledAffix | null {
  const realSlot: EquipSlot = slot === 'ringRight' ? 'ringRight' : slot;
  const candidates = AFFIX_POOL.filter((a) => {
    if (a.isPrefix !== isPrefix) return false;
    if (excludeIds.has(a.id)) return false;
    if (a.minILvl && iLvl < a.minILvl) return false;
    if (a.slots && !a.slots.includes(realSlot)) return false;
    return true;
  });
  if (candidates.length === 0) return null;

  const tpl = candidates[Math.floor(Math.random() * candidates.length)];
  const tier = determineAffixTier(iLvl);

  // Interpolate range smoothly between t7Range (tier 7) and t1Range (tier 1), with +22% boost for T0!
  const progress = tier === 0 ? 1.22 : (7 - tier) / 6;
  const isFixed = tpl.t7Range[0] === tpl.t1Range[0] && tpl.t7Range[1] === tpl.t1Range[1];
  const min = isFixed
    ? tpl.t1Range[0]
    : Math.max(1, Math.round(tpl.t7Range[0] + (tpl.t1Range[0] - tpl.t7Range[0]) * progress));
  const max = isFixed
    ? tpl.t1Range[1]
    : Math.max(min, Math.round(tpl.t7Range[1] + (tpl.t1Range[1] - tpl.t7Range[1]) * progress));
  const value = min + Math.floor(Math.random() * (max - min + 1));

  return {
    affixId: tpl.id,
    name: tpl.name,
    isPrefix,
    tier,
    stat: tpl.stat,
    value,
    min,
    max
  };
}

export function rollAffixesForRarity(slot: EquipSlot, iLvl: number, rarity: ItemRarity): RolledAffix[] {
  if (rarity === 'common') return [];
  const used = new Set<string>();
  const result: RolledAffix[] = [];

  const targetCount =
    rarity === 'magic'
      ? Math.random() < 0.55
        ? 2
        : 1
      : rarity === 'rare'
        ? 4 + Math.floor(Math.random() * 3) // 4..6 affixes!
        : 4;

  let prefixes = 0;
  let suffixes = 0;
  const maxEach = rarity === 'magic' ? 1 : 3;

  for (let i = 0; i < targetCount * 2 && result.length < targetCount; i++) {
    const wantPrefix = prefixes < maxEach && (suffixes >= maxEach || Math.random() < 0.5);
    const rolled = rollSingleAffix(slot, iLvl, wantPrefix, used);
    if (rolled) {
      used.add(rolled.affixId);
      result.push(rolled);
      if (wantPrefix) prefixes++;
      else suffixes++;
    }
  }
  return result;
}

const RARE_NAME_PREFIX = ['深渊', '残酷', '破灭', '血月', '暗影', '星辰', '雷霆', '炼狱', '骸骨', '虚空', '苍穹', '不朽'];
const RARE_NAME_SUFFIX = ['裁决', '哀歌', '誓约', '壁垒', '锋芒', '狂怒', '低语', '王冠', '梦魇', '挽歌', '圣物', '灾厄'];

export function evaluateRuneword(item: EquipmentItem): EquipmentItem {
  // Runewords ONLY activate in non-magic/rare/set/unique base items (i.e. 'common' or already 'runeword') when ALL sockets are filled with runes!
  if (item.rarity !== 'common' && item.rarity !== 'runeword') {
    if (!item.runewordId && !item.runewordWord) return item;
    return { ...item, runewordId: undefined, runewordWord: undefined,
      affixes: item.affixes.filter(a => !a.affixId.startsWith('rw_')) };
  }
  if (item.maxSockets >= 2 && item.sockets.length === item.maxSockets &&
      Array.from(item.sockets).every(s => s?.kind === 'rune' && s.runeNumber &&
        ALL_RUNES[s.runeNumber - 1]?.id === s.id)) {
    const seq = item.sockets.map((s) => s!.runeNumber!);
    const matched = RUNEWORDS.find(
      (rw) =>
        rw.allowedSlots.includes(item.slot) &&
        rw.runes.length === seq.length &&
        rw.runes.every((rNum, idx) => rNum === seq[idx])
    );

    if (matched) {
      const rwAffixes: RolledAffix[] = Object.entries(matched.bonuses).map(([stat, val], idx) => ({
        affixId: `rw_${matched.id}_${idx}`,
        name: '符文共鸣',
        isPrefix: idx % 2 === 0,
        tier: 0,
        stat: stat as StatKey,
        value: val ?? 0,
        min: val ?? 0,
        max: val ?? 0
      }));
      return {
        ...item,
        rarity: 'runeword',
        name: `【符文之语】${matched.name}`,
        runewordId: matched.id,
        runewordWord: seq.map((n) => `#${n}`).join(' · '),
        uniquePowerText: `符文真言 (${seq.map((n) => `#${n}`).join('-')}): ${matched.lore}`,
        affixes: rwAffixes
      };
    }
  }

  // Revert back to grey socketed common base if runes were unsocketed
  if (item.rarity === 'runeword') {
    return {
      ...item,
      rarity: 'common',
      name: item.maxSockets > 0 ? `超强 ${item.baseName} [${item.maxSockets}孔]` : item.baseName,
      runewordId: undefined,
      runewordWord: undefined,
      uniquePowerText: undefined,
      affixes: []
    };
  }
  return item;
}

export function ritualReward(setId: string, c: import('../types/game').CharacterSave, slot?: EquipSlot): EquipmentItem {
  const set = ITEM_SETS.find(s=>s.ritualOnly && s.id===setId)!;
  const owned = [...Object.values(c.equipment), ...c.inventory, ...(c.uncollected ?? [])];
  const missing = set.pieces.filter(p=>!owned.some(i=>i?.setId===setId && i.slot===p.slot));
  const choices = missing.length ? missing : set.pieces;
  const piece = set.pieces.find(p=>p.slot===slot) ?? choices[Math.floor(Math.random()*choices.length)];
  const base = ITEM_BASES[piece.baseIdx];
  const item = generateEquipment({iLvl:c.level, classId:c.classId, magicFind:0,
    forceRarity:'rare',forceSlot:piece.slot,forceBaseId:base.id});
  return {...item, rarity:'set', name:piece.name, setId, setName:set.name, locked:true,
    affixes:rollAffixesForRarity(piece.slot,c.level,'set')};
}

export function generateEquipment(opts: {
  iLvl: number;
  classId: ClassId;
  magicFind: number;
  forceRarity?: ItemRarity;
  forceSlot?: EquipSlot;
  pityBoost?: boolean;
  forceBaseId?: string;
}): EquipmentItem {
  const { classId, magicFind, forceSlot, pityBoost } = opts;
  const iLvl = Math.max(1, Math.min(100, Math.floor(opts.iLvl)));

  // 75/25 Smart Loot base selection!
  const smartMatch = Math.random() < 0.75;
  let eligibleBases = ITEM_BASES.filter((b) => b.minILvl <= iLvl);
  if (forceSlot) {
    const slotMatch = forceSlot === 'ringRight' ? 'ringLeft' : forceSlot;
    eligibleBases = eligibleBases.filter((b) => b.slot === slotMatch);
  } else if (smartMatch) {
    const classFiltered = eligibleBases.filter((b) => !b.classAffinity || b.classAffinity === classId);
    if (classFiltered.length > 0) eligibleBases = classFiltered;
  }

  // Weight higher bases within each slot without removing jewelry from the drop pool.
  const slots = [...new Set(eligibleBases.map(b => b.slot))];
  const slot = slots[Math.floor(Math.random() * slots.length)];
  const pool = eligibleBases.filter(b => b.slot === slot).sort((a, b) => b.minILvl - a.minILvl);
  const base = pool.find(b => b.id === opts.forceBaseId) ?? pool[Math.floor(Math.random() ** 2 * pool.length)];

  const actualSlot: EquipSlot =
    forceSlot ?? (base.slot === 'ringLeft' && Math.random() < 0.5 ? 'ringRight' : base.slot);

  // Determine Rarity with Magic Find diminishing formula
  const mfMult = 1 + magicFind / (100 + magicFind * 0.35);
  let rarity: ItemRarity = opts.forceRarity ?? 'common';
  if (!opts.forceRarity) {
    const r = Math.random();
    const legChance = Math.min(0.22, (0.014 + iLvl * 0.00035) * mfMult + (pityBoost ? 0.25 : 0));
    const setChance = iLvl < 12 ? 0 : Math.min(0.25, (0.018 + iLvl * 0.0004) * mfMult);
    const rareChance = Math.min(0.55, 0.17 * mfMult);
    // Keep a chance to find socket bases even with high magic find.
    const magicChance = Math.min(0.42, Math.max(0, 0.94 - legChance - setChance - rareChance));

    if (r < legChance) rarity = 'legendary';
    else if (r < legChance + setChance && iLvl >= 12) rarity = 'set';
    else if (r < legChance + setChance + rareChance) rarity = 'rare';
    else if (r < legChance + setChance + rareChance + magicChance) rarity = 'magic';
    else rarity = 'common';
  }

  // Scale base weapon damage / armor smoothly with iLvl across Lv.1..100!
  const scaleFactor = 1 + (iLvl - 1) * 0.085 + Math.pow(Math.max(0, iLvl - 30), 1.32) * 0.03;
  const baseWeaponMin = base.wMin ? Math.round(base.wMin * scaleFactor) : undefined;
  const baseWeaponMax = base.wMax ? Math.round(base.wMax * scaleFactor) : undefined;
  const baseArmor = base.armor ? Math.round(base.armor * scaleFactor) : undefined;

  // Roll sockets (Common bases have higher chance of high sockets for Runeword hunting!)
  let maxSockets = 0;
  if (base.maxSockets > 0) {
    const sockCap = Math.min(base.maxSockets, iLvl >= 55 ? 6 : iLvl >= 30 ? 4 : iLvl >= 12 ? 3 : 2);
    if (rarity === 'common') {
      maxSockets = Math.random() < 0.72 ? 2 + Math.floor(Math.random() * Math.max(1, sockCap - 1)) : Math.floor(Math.random() * 2);
      maxSockets = Math.min(sockCap, maxSockets);
    } else if (Math.random() < 0.5) {
      maxSockets = 1 + Math.floor(Math.random() * Math.min(3, sockCap));
    }
  }

  const icon = base.iconList[Math.floor(Math.random() * base.iconList.length)];
  const reqLvl = Math.max(1, Math.min(100, Math.floor(iLvl * 0.82)));

  // Handle Set Item
  const matchesSlot = (slot: EquipSlot) => !forceSlot || slot === forceSlot ||
    (forceSlot.startsWith('ring') && slot.startsWith('ring'));
  const sets = ITEM_SETS.filter(s => !s.ritualOnly && s.pieces.some(p => matchesSlot(p.slot)));
  if (rarity === 'set' && (!sets.length || iLvl < 12)) rarity = 'rare';
  if (rarity === 'set') {
    const matchingSets = sets.filter(s => !smartMatch || !s.classAffinity || s.classAffinity === classId);
    const candidates = matchingSets.length ? matchingSets : sets;
    const chosenSet = candidates[Math.floor(Math.random() * candidates.length)];
    const pieces = chosenSet.pieces.filter(p => matchesSlot(p.slot));
    const piece = pieces[Math.floor(Math.random() * pieces.length)];
    const pBase = ITEM_BASES[piece.baseIdx];
    const pWMin = pBase.wMin ? Math.round(pBase.wMin * scaleFactor * 1.15) : undefined;
    const pWMax = pBase.wMax ? Math.round(pBase.wMax * scaleFactor * 1.15) : undefined;
    const pArm = pBase.armor ? Math.round(pBase.armor * scaleFactor * 1.15) : undefined;

    return {
      uid: nextItemUid(),
      baseId: pBase.id,
      name: piece.name,
      baseName: pBase.name,
      slot: forceSlot ?? piece.slot,
      weaponCategory: pBase.weaponCategory,
      rarity: 'set',
      iLvl,
      reqLvl,
      icon: pBase.iconList[0],
      temperLevel: 0,
      baseWeaponMin: pWMin,
      baseWeaponMax: pWMax,
      baseAttackRate: pBase.atkRate,
      baseArmor: pArm,
      implicit: pBase.implicit
        ? { stat: pBase.implicit.stat, value: pBase.implicit.value, label: formatStatLine(pBase.implicit.stat, pBase.implicit.value) }
        : undefined,
      affixes: rollAffixesForRarity(piece.slot, iLvl, 'set'),
      maxSockets: Math.min(2, pBase.maxSockets),
      sockets: Array(Math.min(2, pBase.maxSockets)).fill(null),
      setId: chosenSet.id,
      setName: chosenSet.name
    };
  }

  // Handle Unique Legendary Item
  const uniques = UNIQUE_ITEMS.filter(u => u.minILvl <= iLvl && matchesSlot(u.slot));
  if (rarity === 'legendary' && !uniques.length) rarity = 'rare';
  if (rarity === 'legendary') {
    const u = uniques[Math.floor(Math.random() * uniques.length)];
    const uniqueBase = ITEM_BASES.find(b => b.slot === (u.slot === 'ringRight' ? 'ringLeft' : u.slot)
      && b.weaponCategory === u.weaponCategory) ?? base;

    const fixedAffixes: RolledAffix[] = Object.entries(u.bonuses).map(([st, val], idx) => {
      const jitter = val && val > 3 ? Math.max(1, Math.round(val * (0.9 + Math.random() * 0.22))) : (val ?? 1);
      const minV = val && val > 3 ? Math.max(1, Math.round(val * 0.9)) : (val ?? 1);
      const maxV = val && val > 3 ? Math.max(minV, Math.round(val * 1.12)) : (val ?? 1);
      return {
        affixId: `uniq_${u.id}_${idx}`,
        name: '暗金词条',
        isPrefix: idx % 2 === 0,
        tier: 1,
        stat: st as StatKey,
        value: jitter,
        min: minV,
        max: maxV
      };
    });

    return {
      uid: nextItemUid(),
      baseId: uniqueBase.id,
      name: u.name,
      baseName: uniqueBase.name,
      slot: forceSlot ?? u.slot,
      weaponCategory: u.weaponCategory,
      rarity: 'legendary',
      iLvl,
      reqLvl,
      icon: u.icon,
      temperLevel: 0,
      baseWeaponMin: u.weaponCategory ? Math.round(14 * scaleFactor * 1.28) : undefined,
      baseWeaponMax: u.weaponCategory ? Math.round(27 * scaleFactor * 1.28) : undefined,
      baseAttackRate: u.weaponCategory === 'dagger' ? 1.68 : u.weaponCategory === 'bow' ? 1.48 : 1.32,
      baseArmor: !u.weaponCategory && u.slot !== 'amulet' && u.slot !== 'ringLeft' && u.slot !== 'ringRight' ? Math.round(45 * scaleFactor * 1.25) : undefined,
      affixes: fixedAffixes,
      maxSockets: u.slot === 'mainHand' || u.slot === 'armor' ? 2 : 1,
      sockets: Array(u.slot === 'mainHand' || u.slot === 'armor' ? 2 : 1).fill(null),
      uniqueId: u.id,
      uniquePowerText: u.powerText
    };
  }

  const affixes = rollAffixesForRarity(actualSlot, iLvl, rarity);
  let itemName = base.name;
  if (rarity === 'common' && maxSockets >= 2) {
    itemName = `超强 ${base.name} [${maxSockets}孔]`;
  } else if (rarity === 'magic' && affixes.length > 0) {
    const pre = affixes.find((a) => a.isPrefix)?.name ?? '';
    const suf = affixes.find((a) => !a.isPrefix)?.name ?? '';
    itemName = `${pre}${base.name}${suf}`;
  } else if (rarity === 'rare') {
    const n1 = RARE_NAME_PREFIX[Math.floor(Math.random() * RARE_NAME_PREFIX.length)];
    const n2 = RARE_NAME_SUFFIX[Math.floor(Math.random() * RARE_NAME_SUFFIX.length)];
    itemName = `${n1}${n2} · ${base.name}`;
  }

  return {
    uid: nextItemUid(),
    baseId: base.id,
    name: itemName,
    baseName: base.name,
    slot: actualSlot,
    weaponCategory: base.weaponCategory,
    rarity,
    iLvl,
    reqLvl,
    icon,
    temperLevel: 0,
    baseWeaponMin,
    baseWeaponMax,
    baseAttackRate: base.atkRate,
    baseArmor,
    implicit: base.implicit
      ? { stat: base.implicit.stat, value: base.implicit.value, label: formatStatLine(base.implicit.stat, base.implicit.value) }
      : undefined,
    affixes,
    maxSockets,
    sockets: Array(maxSockets).fill(null)
  };
}

export function generateMapStone(tier: number): EquipmentItem {
  const biomes: BiomeId[] = ['crypt', 'fungal', 'magma', 'glacier', 'void'];
  const b = biomes[Math.floor(Math.random() * biomes.length)];
  const biomeNames: Record<BiomeId, string> = {
    town: '营地',
    crypt: '王陵墓穴',
    fungal: '腐化菌渊',
    magma: '熔岩锻炉',
    glacier: '永冻冰堡',
    void: '虚空裂隙'
  };
  const isRare = Math.random() < 0.6;
  const quant = 35 + tier * 6 + (isRare ? 35 : 0);
  const rar = 40 + tier * 8 + (isRare ? 45 : 0);
  const mDmg = 12 + tier * 3 + (isRare ? 15 : 0);
  const mHp = 18 + tier * 4 + (isRare ? 22 : 0);

  return {
    uid: nextItemUid(),
    baseId: 'abyss_map',
    name: `【异界秘境符石 T${tier}】${biomeNames[b]}`,
    baseName: '异界秘境符石',
    slot: 'amulet',
    rarity: isRare ? 'rare' : 'magic',
    iLvl: 83 + tier,
    reqLvl: 65,
    icon: ASSET_MANIFEST.items.maps[tier % ASSET_MANIFEST.items.maps.length],
    temperLevel: 0,
    affixes: [],
    maxSockets: 0,
    sockets: [],
    isMapStone: true,
    mapTier: tier,
    mapBiome: b,
    mapQuantBonus: quant,
    mapRarityBonus: rar,
    mapMonsterDmg: mDmg,
    mapMonsterHp: mHp,
    uniquePowerText: `怪物伤害 +${mDmg}% / 怪物生命 +${mHp}% ➔ 掉落数量 +${quant}% / 稀有寻宝 +${rar}%`
  };
}

export function rollRuneOrGemDrop(iLvl: number, runeFindPct: number): SocketContent {
  const isRune = Math.random() < Math.min(0.82, 0.52 + runeFindPct * 0.003);
  if (isRune) {
    const eligible = ALL_RUNES.filter((r) => r.minILvl <= iLvl);
    // Weight slightly so high runes (#20..#24) feel genuinely exciting!
    const idx = Math.floor(Math.pow(Math.random(), 1.35) * eligible.length);
    const chosen = eligible[idx] ?? ALL_RUNES[0];
    return {
      kind: 'rune',
      id: chosen.id,
      name: chosen.name,
      icon: chosen.icon,
      stat: chosen.stat,
      value: chosen.value,
      runeNumber: chosen.num
    };
  }
  const gemPool = iLvl >= 40 ? SOCKET_GEMS : SOCKET_GEMS.filter((_, i) => i % 2 === 0);
  const g = gemPool[Math.floor(Math.random() * gemPool.length)];
  return { kind: 'gem', ...g };
}

// ============================================================================
// CRAFTING ACTIONS (7 CURRENCIES + BLACKSMITH TEMPER & LOCK-REFORGE)
// ============================================================================
export function applyCurrencyCraft(
  item: EquipmentItem,
  currency: CurrencyId
): { ok: boolean; msg: string; item: EquipmentItem } {
  if (item.corrupted) {
    return { ok: false, msg: '该装备已被【瓦尔腐化】永久锁定，无法再进行任何工艺改造！', item };
  }

  if (item.isMapStone) {
    if (currency === 'chaos') {
      const bonus = 25 + Math.floor(Math.random() * 65);
      const next: EquipmentItem = {
        ...item,
        rarity: 'rare',
        mapQuantBonus: (item.mapTier ?? 1) * 7 + bonus,
        mapRarityBonus: (item.mapTier ?? 1) * 9 + bonus + 20,
        mapMonsterDmg: 15 + (item.mapTier ?? 1) * 3 + Math.floor(bonus * 0.35),
        mapMonsterHp: 22 + (item.mapTier ?? 1) * 4 + Math.floor(bonus * 0.45)
      };
      next.uniquePowerText = `怪物伤害 +${next.mapMonsterDmg}% / 怪物生命 +${next.mapMonsterHp}% ➔ 掉落数量 +${next.mapQuantBonus}% / 稀有寻宝 +${next.mapRarityBonus}%`;
      return { ok: true, msg: '混沌石重铸了异界秘境词缀，收益与危险同步飙升！', item: next };
    }
    return { ok: false, msg: '异界秘境符石仅可使用【混沌石】洗练地图词缀！', item };
  }

  switch (currency) {
    case 'transmute': {
      if (item.rarity !== 'common') return { ok: false, msg: '蜕变石仅能对【普通(白/灰)】品质装备使用！', item };
      const affixes = rollAffixesForRarity(item.slot, item.iLvl, 'magic');
      const pre = affixes.find((a) => a.isPrefix)?.name ?? '';
      const suf = affixes.find((a) => !a.isPrefix)?.name ?? '';
      return {
        ok: true,
        msg: '蜕变成功！普通装备已升格为魔法装备。',
        item: { ...item, rarity: 'magic', name: `${pre}${item.baseName}${suf}`, affixes }
      };
    }
    case 'augment': {
      if (item.rarity !== 'magic' || item.affixes.length >= 2) {
        return { ok: false, msg: '增幅石仅能用于词缀不足 2 条的【魔法(蓝)】装备！', item };
      }
      const hasPre = item.affixes.some((a) => a.isPrefix);
      const used = new Set(item.affixes.map((a) => a.affixId));
      const added = rollSingleAffix(item.slot, item.iLvl, !hasPre, used);
      if (!added) return { ok: false, msg: '无可用新词缀池！', item };
      const affixes = [...item.affixes, added];
      return { ok: true, msg: `增幅成功！新增词缀【${added.name}】。`, item: { ...item, affixes } };
    }
    case 'regal': {
      if (item.rarity !== 'magic') return { ok: false, msg: '富豪石仅能用于【魔法(蓝)】装备晋升稀有黄装！', item };
      const used = new Set(item.affixes.map((a) => a.affixId));
      const nextAff = [...item.affixes];
      for (let k = 0; k < 2; k++) {
        const preCnt = nextAff.filter((a) => a.isPrefix).length;
        const sufCnt = nextAff.filter((a) => !a.isPrefix).length;
        const wantPre = preCnt < 3 && (sufCnt >= 3 || Math.random() < 0.5);
        const r = rollSingleAffix(item.slot, item.iLvl, wantPre, used);
        if (r) {
          used.add(r.affixId);
          nextAff.push(r);
        }
      }
      const n1 = RARE_NAME_PREFIX[Math.floor(Math.random() * RARE_NAME_PREFIX.length)];
      const n2 = RARE_NAME_SUFFIX[Math.floor(Math.random() * RARE_NAME_SUFFIX.length)];
      return {
        ok: true,
        msg: '富豪晋升！保留原词缀并额外觉醒 2 条稀有词缀！',
        item: { ...item, rarity: 'rare', name: `${n1}${n2} · ${item.baseName}`, affixes: nextAff }
      };
    }
    case 'chaos': {
      if (item.rarity !== 'rare') return { ok: false, msg: '混沌石仅能重铸【稀有(黄)】装备！', item };
      const locked = item.affixes.filter((a) => a.locked);
      const used = new Set(locked.map((a) => a.affixId));
      const target = Math.max(4, Math.min(6, 4 + Math.floor(Math.random() * 3)));
      const nextAff = [...locked];
      while (nextAff.length < target) {
        const preCnt = nextAff.filter((a) => a.isPrefix).length;
        const sufCnt = nextAff.filter((a) => !a.isPrefix).length;
        if (preCnt >= 3 && sufCnt >= 3) break;
        const wantPre = preCnt < 3 && (sufCnt >= 3 || Math.random() < 0.5);
        const r = rollSingleAffix(item.slot, item.iLvl, wantPre, used);
        if (!r) break;
        used.add(r.affixId);
        nextAff.push(r);
      }
      return {
        ok: true,
        msg: locked.length > 0 ? '锁词混沌重铸完成！已保留锁定词缀并洗练其余词条！' : '混沌重铸完成！全部随机词缀已重新生成。',
        item: { ...item, affixes: nextAff }
      };
    }
    case 'exalt': {
      if (item.rarity !== 'rare' || item.affixes.length >= 6) {
        return { ok: false, msg: '崇高石仅能为词缀未满 6 条的【稀有(黄)】装备追加新词缀！', item };
      }
      const preCnt = item.affixes.filter((a) => a.isPrefix).length;
      const sufCnt = item.affixes.filter((a) => !a.isPrefix).length;
      const wantPre = preCnt < 3 && (sufCnt >= 3 || Math.random() < 0.5);
      const used = new Set(item.affixes.map((a) => a.affixId));
      const added = rollSingleAffix(item.slot, item.iLvl, wantPre, used);
      if (!added) return { ok: false, msg: '无可用词缀可追加！', item };
      return {
        ok: true,
        msg: `崇高赐福！成功追加 T${added.tier} 词缀【${formatStatLine(added.stat, added.value)}】！`,
        item: { ...item, affixes: [...item.affixes, added] }
      };
    }
    case 'divine': {
      if (!item.affixes.some(a => !a.locked && a.max > a.min) || item.rarity === 'runeword') {
        return { ok: false, msg: '该装备没有可重随数值范围的词缀！', item };
      }
      const rerolled = item.affixes.map((a) =>
        a.locked
          ? a
          : {
              ...a,
              value: a.min + Math.floor(Math.random() * (a.max - a.min + 1))
            }
      );
      return { ok: true, msg: '神圣洗礼！所有未锁定词缀已在当前阶位内重新掷出数值！', item: { ...item, affixes: rerolled } };
    }
    case 'vaal': {
      const roll = Math.random();
      if (roll < 0.42) {
        // Outcome 1 (42%): Godly Vaal Corrupt Implicit!
        const vaalPool: { stat: StatKey; value: number }[] = [
          { stat: 'allSkills', value: 1 },
          { stat: 'projCount', value: 1 },
          { stat: 'maxAllRes', value: 3 },
          { stat: 'cullThreshold', value: 10 },
          { stat: 'lifeSteal', value: 5 },
          { stat: 'elePen', value: 12 },
          { stat: 'doubleDmgChance', value: 12 },
          { stat: 'cdr', value: 12 }
        ];
        const pick = vaalPool[Math.floor(Math.random() * vaalPool.length)];
        return {
          ok: true,
          msg: `★ 瓦尔神迹！！成功觉醒逆天腐化基底：【${formatStatLine(pick.stat, pick.value)}】！`,
          item: {
            ...item,
            corrupted: true,
            corruptImplicit: { stat: pick.stat, value: pick.value, label: `[瓦尔腐化] ${formatStatLine(pick.stat, pick.value)}` }
          }
        };
      } else if (roll < 0.72) {
        // Outcome 2 (30%): Add extra socket + temper +2!
      // A complete word must keep its exact socket count. Corruption locks crafting, not filling empty sockets.
      const nextMaxSock = item.rarity === 'runeword' ? item.maxSockets : Math.min(6, item.maxSockets + 1);
        const nextSockets = [...item.sockets];
        while (nextSockets.length < nextMaxSock) nextSockets.push(null);
        return {
          ok: true,
        msg: `★ 瓦尔异变！淬炼 +${Math.min(15, item.temperLevel + 2)}，共 ${nextMaxSock} 孔。`,
        item: evaluateRuneword({ ...item, corrupted: true, temperLevel: Math.min(15, item.temperLevel + 2), maxSockets: nextMaxSock, sockets: nextSockets })
        };
      } else if (roll < 0.88) {
        // Outcome 3 (16%): Nothing changes except corrupted lock
        return { ok: true, msg: '瓦尔迷雾散去……装备未发生异变，已被永久腐化锁定。', item: { ...item, corrupted: true } };
      } else {
        // Outcome 4 (12%): Brick into chaotic rare!
        const brickAff = rollAffixesForRarity(item.slot, item.iLvl, 'rare');
        return {
          ok: true,
          msg: '⚠ 瓦尔反噬！装备在狂暴能量中扭曲砖化，变为一件腐化稀有黄装！',
          item: {
            ...item,
            rarity: 'rare',
            name: `腐化扭曲之 ${item.baseName}`,
            uniqueId: undefined,
            uniquePowerText: undefined,
            setId: undefined,
            setName: undefined,
            runewordId: undefined,
          runewordWord: undefined,
            affixes: brickAff,
            corrupted: true
          }
        };
      }
    }
    default:
      return { ok: false, msg: '该材料无法直接涂抹于装备。', item };
  }
}
