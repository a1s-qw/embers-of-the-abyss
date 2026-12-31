import { ASSET_MANIFEST } from './assetManifest';
import { ApostleKeyId, BiomeId, DifficultyId, ElementType } from '../types/game';

// ============================================================================
// LV.1 ~ LV.100 HARDCORE 60-80 HOUR PROGRESSION CURVE & PENALTIES
// ============================================================================
export function xpRequiredForLevel(level: number): number {
  if (level >= 100) return 999_999_999;
  // Deliberate, meaty commercial ARPG progression curve:
  // Lv.1 -> 2 requires ~280 XP (~70% of Floor 1 clear, never instant multi-leveling!)
  // Lv.55+ adds 1.08^L exponential steepening; Lv.85+ adds Diablo-2 style 1.14^L pinnacle grind!
  const base = 280 * Math.pow(level, 2.38);
  const midRamp = level > 55 ? Math.pow(1.08, level - 55) : 1;
  const lateRamp = level > 85 ? Math.pow(1.14, level - 85) : 1;
  return Math.floor(base * midRamp * lateRamp);
}

export function xpLevelDiffMultiplier(charLevel: number, monsterLevel: number): number {
  const diff = Math.abs(charLevel - monsterLevel);
  if (diff <= 4) return 1.0;
  if (charLevel > monsterLevel) {
    // Farming grey/low-level monsters gives diminishing XP so players must push deeper floors & maps!
    return Math.max(0.06, 1 / (1 + Math.pow(diff - 4, 1.45) * 0.25));
  }
  // Anti-powerleveling cap if way underleveled
  return Math.max(0.18, 1 / (1 + (diff - 4) * 0.22));
}

export function getDifficultyPenalty(diff: DifficultyId): { resPenalty: number; deathXpLossPct: number; label: string } {
  if (diff === 'normal') return { resPenalty: 0, deathXpLossPct: 0, label: '普通 (无抗性惩罚)' };
  if (diff === 'nightmare') return { resPenalty: -30, deathXpLossPct: 0.05, label: '噩梦 (全抗 -30% | 阵亡损失5%当前经验)' };
  return { resPenalty: -60, deathXpLossPct: 0.1, label: '地狱/异界 (全抗 -60% | 阵亡损失10%当前经验)' };
}

// ============================================================================
// 12 DIABLO-STYLE ELITE MONSTER AFFIXES
// ============================================================================
export type EliteAffixId =
  | 'molten'
  | 'frozen'
  | 'arcane'
  | 'electrified'
  | 'vampiric'
  | 'fast'
  | 'shielding'
  | 'plagued'
  | 'thorns'
  | 'vortex'
  | 'juggernaut'
  | 'splitting';

export interface EliteAffixDef {
  id: EliteAffixId;
  name: string;
  color: string;
}

export const ELITE_AFFIXES: Record<EliteAffixId, EliteAffixDef> = {
  molten: { id: 'molten', name: '熔火自爆', color: '#ff5c2b' },
  frozen: { id: 'frozen', name: '极寒冰脉', color: '#4dd2ff' },
  arcane: { id: 'arcane', name: '秘法射线', color: '#d066ff' },
  electrified: { id: 'electrified', name: '雷暴迸射', color: '#ffe14d' },
  vampiric: { id: 'vampiric', name: '嗜血虹吸', color: '#ff3355' },
  fast: { id: 'fast', name: '极速狂奔', color: '#7dffb3' },
  shielding: { id: 'shielding', name: '周期圣盾', color: '#fff2b2' },
  plagued: { id: 'plagued', name: '瘟疫毒池', color: '#6be846' },
  thorns: { id: 'thorns', name: '反伤铁甲', color: '#c4cdd6' },
  vortex: { id: 'vortex', name: '引力拉扯', color: '#9a7bff' },
  juggernaut: { id: 'juggernaut', name: '霸体巨化', color: '#ff944d' },
  splitting: { id: 'splitting', name: '死亡分裂', color: '#5ce6a0' }
};

// ============================================================================
// MONSTER & BOSS TEMPLATES ACROSS ALL 5 BIOMES + PINNACLE BOSSES
// ============================================================================
export interface MonsterTemplate {
  id: string;
  name: string;
  biomes: BiomeId[];
  animKey?: keyof typeof ASSET_MANIFEST.animMonsters;
  staticKey?: keyof typeof ASSET_MANIFEST.staticMonsters;
  role: 'melee' | 'tank' | 'ranged' | 'caster' | 'charger' | 'boss';
  element: ElementType;
  hpMult: number;
  dmgMult: number;
  speed: number;
  radius: number;
  xpMult: number;
  projectileColor?: string;
  apostleKeyDrop?: ApostleKeyId;
}

export const MONSTER_TEMPLATES: MonsterTemplate[] = [
  // Act 1: Forgotten Crypts
  { id: 'm_zombie', name: '腐朽墓尸', biomes: ['crypt'], animKey: 'zombie', role: 'melee', element: 'physical', hpMult: 1.0, dmgMult: 0.95, speed: 62, radius: 14, xpMult: 1.0 },
  { id: 'm_skel_shield', name: '骸骨持盾卫', biomes: ['crypt', 'glacier'], staticKey: 'skeleton_shield', role: 'tank', element: 'physical', hpMult: 1.45, dmgMult: 1.05, speed: 58, radius: 16, xpMult: 1.25 },
  { id: 'm_bone_archer', name: '白骨冥弓手', biomes: ['crypt', 'void'], staticKey: 'bone_archer', role: 'ranged', element: 'physical', hpMult: 0.82, dmgMult: 1.15, speed: 68, radius: 14, xpMult: 1.15, projectileColor: '#e2dcd3' },
  { id: 'm_necro', name: '死灵唤魂师', biomes: ['crypt', 'void'], animKey: 'necromancer', role: 'caster', element: 'chaos', hpMult: 1.15, dmgMult: 1.25, speed: 64, radius: 15, xpMult: 1.4, projectileColor: '#b366ff' },
  { id: 'm_big_zombie', name: '缝合尸憎恶', biomes: ['crypt', 'fungal'], animKey: 'big_zombie', role: 'tank', element: 'poison', hpMult: 2.1, dmgMult: 1.35, speed: 52, radius: 22, xpMult: 1.8 },

  // Act 2: Fungal Caverns
  { id: 'm_goo_small', name: '腐蚀小软泥', biomes: ['fungal'], animKey: 'elemental_goo_small', role: 'melee', element: 'poison', hpMult: 0.65, dmgMult: 0.8, speed: 86, radius: 12, xpMult: 0.7 },
  { id: 'm_goo', name: '剧毒母体史莱姆', biomes: ['fungal'], animKey: 'elemental_goo', role: 'tank', element: 'poison', hpMult: 1.5, dmgMult: 1.1, speed: 64, radius: 17, xpMult: 1.3 },
  { id: 'm_goblin', name: '孢子狂暴哥布林', biomes: ['fungal', 'magma'], animKey: 'goblin', role: 'charger', element: 'physical', hpMult: 0.85, dmgMult: 1.15, speed: 105, radius: 13, xpMult: 1.05 },
  { id: 'm_orc_shaman', name: '腐菌巫医祭司', biomes: ['fungal'], animKey: 'orc_shaman', role: 'caster', element: 'poison', hpMult: 1.1, dmgMult: 1.25, speed: 66, radius: 15, xpMult: 1.35, projectileColor: '#5dff7e' },
  { id: 'm_fungal_horror', name: '潜地荆棘菌兽', biomes: ['fungal'], staticKey: 'fungal_horror', role: 'ranged', element: 'poison', hpMult: 1.35, dmgMult: 1.2, speed: 60, radius: 17, xpMult: 1.4, projectileColor: '#8cff4d' },

  // Act 3: Magma Foundry
  { id: 'm_imp', name: '熔炉投火小鬼', biomes: ['magma'], animKey: 'imp', role: 'ranged', element: 'fire', hpMult: 0.8, dmgMult: 1.2, speed: 92, radius: 13, xpMult: 1.05, projectileColor: '#ff6622' },
  { id: 'm_orc_war', name: '黑曜重斧兽人', biomes: ['magma', 'crypt'], animKey: 'orc_warrior', role: 'melee', element: 'physical', hpMult: 1.35, dmgMult: 1.25, speed: 78, radius: 16, xpMult: 1.25 },
  { id: 'm_chort', name: '炎狱双角恶魔', biomes: ['magma', 'void'], animKey: 'chort', role: 'charger', element: 'fire', hpMult: 1.4, dmgMult: 1.35, speed: 98, radius: 16, xpMult: 1.45 },
  { id: 'm_golem', name: '锻魂熔核魔像', biomes: ['magma'], staticKey: 'magma_golem', role: 'tank', element: 'fire', hpMult: 2.3, dmgMult: 1.45, speed: 50, radius: 22, xpMult: 1.9 },
  { id: 'm_ogre', name: '灰烬碎颅食人魔', biomes: ['magma', 'fungal'], animKey: 'ogre', role: 'tank', element: 'physical', hpMult: 2.2, dmgMult: 1.5, speed: 56, radius: 23, xpMult: 1.85 },

  // Act 4: Eternal Glacier Keep
  { id: 'm_ice_zombie', name: '凛冬冻尸行者', biomes: ['glacier'], animKey: 'ice_zombie', role: 'melee', element: 'cold', hpMult: 1.2, dmgMult: 1.15, speed: 72, radius: 15, xpMult: 1.15 },
  { id: 'm_frost_wraith', name: '极寒巫妖幽魂', biomes: ['glacier', 'void'], staticKey: 'frost_wraith', role: 'caster', element: 'cold', hpMult: 1.15, dmgMult: 1.35, speed: 74, radius: 16, xpMult: 1.5, projectileColor: '#6be4ff' },
  { id: 'm_doc', name: '冰疫炼金狂医', biomes: ['glacier', 'crypt'], animKey: 'doc', role: 'ranged', element: 'cold', hpMult: 1.05, dmgMult: 1.28, speed: 76, radius: 15, xpMult: 1.3, projectileColor: '#99f3ff' },

  // Act 5 & Endgame Void Sanctum
  { id: 'm_void_stalker', name: '虚空裂界猎杀者', biomes: ['void', 'glacier'], staticKey: 'void_stalker', role: 'charger', element: 'chaos', hpMult: 1.45, dmgMult: 1.45, speed: 108, radius: 17, xpMult: 1.6 },
  { id: 'm_pumpkin', name: '深渊梦魇收割者', biomes: ['void'], animKey: 'pumpkin_dude', role: 'melee', element: 'chaos', hpMult: 1.5, dmgMult: 1.4, speed: 88, radius: 16, xpMult: 1.55 },
  { id: 'm_big_daemon', name: '星坠毁灭大恶魔', biomes: ['void', 'magma'], animKey: 'big_daemon', role: 'tank', element: 'fire', hpMult: 2.5, dmgMult: 1.6, speed: 68, radius: 24, xpMult: 2.2 }
];

export const ACT_BOSSES: Record<number, MonsterTemplate> = {
  1: {
    id: 'boss_act1',
    name: '骸骨暴君·莫德凯',
    biomes: ['crypt'],
    staticKey: 'boss_mordekai',
    role: 'boss',
    element: 'physical',
    hpMult: 14,
    dmgMult: 2.1,
    speed: 68,
    radius: 28,
    xpMult: 16,
    projectileColor: '#d9d2ff'
  },
  2: {
    id: 'boss_act2',
    name: '瘟疫母树·米科拉',
    biomes: ['fungal'],
    staticKey: 'boss_mycora',
    role: 'boss',
    element: 'poison',
    hpMult: 16,
    dmgMult: 2.2,
    speed: 60,
    radius: 30,
    xpMult: 18,
    projectileColor: '#69ff66'
  },
  3: {
    id: 'boss_act3',
    name: '锻魂泰坦·伊格尼斯',
    biomes: ['magma'],
    staticKey: 'boss_ignis',
    role: 'boss',
    element: 'fire',
    hpMult: 18,
    dmgMult: 2.35,
    speed: 72,
    radius: 30,
    xpMult: 20,
    projectileColor: '#ff5522'
  },
  4: {
    id: 'boss_act4',
    name: '凛冬女皇·维斯帕拉',
    biomes: ['glacier'],
    staticKey: 'boss_vespera',
    role: 'boss',
    element: 'cold',
    hpMult: 20,
    dmgMult: 2.45,
    speed: 76,
    radius: 28,
    xpMult: 22,
    projectileColor: '#5ee6ff'
  },
  5: {
    id: 'boss_act5',
    name: '裂隙大主教·玛尔扎克',
    biomes: ['void'],
    staticKey: 'boss_malzak',
    role: 'boss',
    element: 'chaos',
    hpMult: 24,
    dmgMult: 2.6,
    speed: 78,
    radius: 30,
    xpMult: 28,
    projectileColor: '#cc66ff'
  }
};

export const APOSTLE_BOSSES: MonsterTemplate[] = [
  { id: 'apostle_famine', name: '深渊四使徒·【饥荒】摩洛克', biomes: ['void'], staticKey: 'boss_mordekai', role: 'boss', element: 'physical', hpMult: 28, dmgMult: 2.75, speed: 84, radius: 30, xpMult: 32, projectileColor: '#e6b85c', apostleKeyDrop: 'famine' },
  { id: 'apostle_pestilence', name: '深渊四使徒·【瘟疫】纳垢拉', biomes: ['fungal'], staticKey: 'boss_mycora', role: 'boss', element: 'poison', hpMult: 28, dmgMult: 2.75, speed: 78, radius: 30, xpMult: 32, projectileColor: '#66ff55', apostleKeyDrop: 'pestilence' },
  { id: 'apostle_war', name: '深渊四使徒·【战争】阿瑞斯托', biomes: ['magma'], staticKey: 'boss_ignis', role: 'boss', element: 'fire', hpMult: 30, dmgMult: 2.85, speed: 88, radius: 31, xpMult: 34, projectileColor: '#ff4422', apostleKeyDrop: 'war' },
  { id: 'apostle_death', name: '深渊四使徒·【死亡】塔纳托斯', biomes: ['glacier'], staticKey: 'boss_malzak', role: 'boss', element: 'chaos', hpMult: 30, dmgMult: 2.9, speed: 86, radius: 30, xpMult: 35, projectileColor: '#b366ff', apostleKeyDrop: 'death' }
];

export const PINNACLE_AZATHOTH: MonsterTemplate = {
  id: 'uber_azathoth',
  name: '【Lv.100 终极真神】原初虚空·阿撒托斯',
  biomes: ['void'],
  staticKey: 'boss_azathoth',
  role: 'boss',
  element: 'chaos',
  hpMult: 48,
  dmgMult: 3.3,
  speed: 85,
  radius: 36,
  xpMult: 80,
  projectileColor: '#ff33aa'
};
