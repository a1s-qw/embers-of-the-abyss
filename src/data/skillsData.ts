import { ASSET_MANIFEST } from './assetManifest';
import { AscendancyId, ClassId, PassiveNodeDef, SkillDef, StatKey } from '../types/game';

export interface ClassMeta {
  id: ClassId;
  name: string;
  title: string;
  resourceName: string;
  resourceColor: string;
  heroSheetKey: 'knight' | 'wizard' | 'rogue';
  baseStats: { hp: number; mp: number; str: number; dex: number; int: number; armor: number };
  growthPerLvl: { hp: number; mp: number; str: number; dex: number; int: number };
  summary: string;
  defaultHotbar: [string, string, string, string, string, string];
}

export const CLASS_META: Record<ClassId, ClassMeta> = {
  vanguard: {
    id: 'vanguard',
    name: '灰烬剑圣',
    title: 'Vanguard · 重装怒气近战',
    resourceName: '怒气',
    resourceColor: '#d93829',
    heroSheetKey: 'knight',
    baseStats: { hp: 165, mp: 100, str: 24, dex: 14, int: 10, armor: 85 },
    growthPerLvl: { hp: 22, mp: 0, str: 3.2, dex: 1.4, int: 0.8 },
    summary: '挥舞巨剑与战斧的深渊先锋。普攻与受击积攒沸腾怒气，兼顾狂暴旋风割草、大地粉碎与不灭钢铁壁垒。',
    defaultHotbar: ['vg_cleave', 'vg_whirlwind', 'vg_charge', 'vg_hammer', 'vg_warcry', 'vg_avatar']
  },
  arcanist: {
    id: 'arcanist',
    name: '奥术秘法师',
    title: 'Arcanist · 元素谐振法系',
    resourceName: '魔力',
    resourceColor: '#2986e3',
    heroSheetKey: 'wizard',
    baseStats: { hp: 115, mp: 160, str: 10, dex: 14, int: 26, armor: 35 },
    growthPerLvl: { hp: 14, mp: 11, str: 0.8, dex: 1.3, int: 3.5 },
    summary: '驾驭烈焰、极寒、雷霆与虚空奇点的禁忌学者。高频连锁弹射、全屏冰封控场与毁天灭地的陨石核爆。',
    defaultHotbar: ['ar_missile', 'ar_fireball', 'ar_chain_lightning', 'ar_frost_nova', 'ar_blink', 'ar_meteor']
  },
  ranger: {
    id: 'ranger',
    name: '暗影游侠',
    title: 'Shadow Ranger · 敏捷弹幕刺客',
    resourceName: '能量',
    resourceColor: '#27b868',
    heroSheetKey: 'rogue',
    baseStats: { hp: 132, mp: 120, str: 13, dex: 26, int: 13, armor: 52 },
    growthPerLvl: { hp: 17, mp: 4, str: 1.3, dex: 3.4, int: 1.2 },
    summary: '游走于刀锋与阴影的致命猎手。漫天散射穿透箭幕、自动弩台、剧毒瘟疫陷阱与完美复刻箭技的暗影分身。',
    defaultHotbar: ['sr_pierce', 'sr_multishot', 'sr_tumble', 'sr_poison_cloud', 'sr_turret', 'sr_clones']
  }
};

export interface AscendancyDef {
  id: AscendancyId;
  classId: ClassId;
  name: string;
  subtitle: string;
  unlockLvl: number;
  desc: string;
  bonuses: Partial<Record<StatKey, number>>;
  specialNote: string;
}

export const ASCENDANCIES: AscendancyDef[] = [
  {
    id: 'berserker',
    classId: 'vanguard',
    name: '狂怒战神 (Berserker)',
    subtitle: '以血换伤 · 极致狂暴攻速',
    unlockLvl: 35,
    desc: '总物理与火焰伤害 +35%，攻击速度 +25%，生命偷取 +4%，暴击伤害 +45%。',
    bonuses: { incPhys: 35, incFire: 35, atkSpeed: 25, lifeSteal: 4, critMult: 45 },
    specialNote: '血怒沸腾：生命低于50%时技能无怒气消耗且攻速额外+20%'
  },
  {
    id: 'juggernaut',
    classId: 'vanguard',
    name: '不朽圣堂 (Juggernaut)',
    subtitle: '叹息之墙 · 护甲转攻免控',
    unlockLvl: 35,
    desc: '总护甲 +60%，最大生命 +25%，全抗性上限 +4%，格挡率 +18%，免疫眩晕与冰冻，荆棘反伤 +180。',
    bonuses: { incArmor: 60, incHp: 25, maxAllRes: 4, blockChance: 18, stunImmune: 1, freezeImmune: 1, thorns: 180 },
    specialNote: '钢铁霸权：每 100 点护甲额外提供 +1.5% 全局伤害'
  },
  {
    id: 'elementalist',
    classId: 'arcanist',
    name: '元素宗师 (Elementalist)',
    subtitle: '三系过载 · 穿透扩域核爆',
    unlockLvl: 35,
    desc: '全元素伤害 +45%，元素抗性穿透 +18%，技能范围 +25%，施法速度 +20%，冰冻与感电几率 +20%。',
    bonuses: { incElemental: 45, elePen: 18, areaRadius: 25, castSpeed: 20, freezeChance: 20, shockChance: 20 },
    specialNote: '元素谐振：所有元素技能同时附带灼烧与感电易伤'
  },
  {
    id: 'occultist',
    classId: 'arcanist',
    name: '虚空秘术师 (Occultist)',
    subtitle: '混沌凋零 · 诅咒尸爆续航',
    unlockLvl: 35,
    desc: '混沌与持续伤害 +50%，全技能等级 +1，冷却缩减 +18%，击杀尸爆几率 +22%，混沌抗性 +40%。',
    bonuses: { incChaos: 50, incDot: 50, allSkills: 1, cdr: 18, corpseExplode: 22, chaosRes: 40 },
    specialNote: '深渊绽放：被你击杀的感电或中毒的敌人会引发虚空连锁紫炎爆炸'
  },
  {
    id: 'deadeye',
    classId: 'ranger',
    name: '鹰眼死神 (Deadeye)',
    subtitle: '万箭齐发 · 弹射极速暴击',
    unlockLvl: 35,
    desc: '额外投射物 +2，连锁弹射 +1，投射物伤害 +35%，全局暴击率 +12%，移动速度 +20%。',
    bonuses: { projCount: 2, chainCount: 1, incProj: 35, critChance: 12, moveSpeed: 20 },
    specialNote: '顺风疾矢：投射物飞行速度提升40%且额外穿透1个目标'
  },
  {
    id: 'trickster',
    classId: 'ranger',
    name: '剧毒诡术师 (Trickster)',
    subtitle: '幻影迷踪 · 瘟疫斩杀闪避',
    unlockLvl: 35,
    desc: '毒素与混沌伤害 +45%，闪避值 +450，法术格挡 +20%，处决斩杀线 +12%，击杀回血 +45，击杀回蓝 +18。',
    bonuses: { incPoison: 45, incChaos: 45, evasion: 450, spellBlock: 20, cullThreshold: 12, lifeOnKill: 45, manaOnKill: 18 },
    specialNote: '暗影收割：击中生命低于12%的敌人直接瞬杀'
  }
];

// ============================================================================
// 36 ACTIVE SKILLS x 3 MUTATOR RUNES EACH = 108 SKILL MORPHS!
// ============================================================================
export const ALL_SKILLS: SkillDef[] = [
  // -------------------- 1. VANGUARD (12 SKILLS) --------------------
  {
    id: 'vg_cleave',
    classId: 'vanguard',
    name: '裂地顺劈',
    unlockCharLvl: 1,
    icon: ASSET_MANIFEST.skills.vg_cleave,
    element: 'physical',
    behavior: 'melee_arc',
    baseCost: 0,
    cooldown: 0,
    weaponRatio: 1.25,
    aoeRadius: 78,
    generatesResource: 14,
    desc: '向前方挥出沉重的半月巨刃斩击，对扇形范围内敌人造成物理伤害并积攒 14 点怒气。',
    runes: [
      { id: 'vg_cleave_r1', name: '血怒双斩', unlockSkillLvl: 5, desc: '挥砍速度提升，怒气获取提升至22点，伤害+20%', dmgMult: 1.2, specialTag: 'extra_rage' },
      { id: 'vg_cleave_r2', name: '烈焰剑气', unlockSkillLvl: 12, desc: '转化为火焰斩击并向前额外射出一道穿透火焰剑波', elementOverride: 'fire', projBonus: 1, dmgMult: 1.28, specialTag: 'sword_wave' },
      { id: 'vg_cleave_r3', name: '断骨重劈', unlockSkillLvl: 20, desc: '斩击范围扩大35%，伤害+45%并附带破甲流血', radiusMult: 1.35, dmgMult: 1.45 }
    ]
  },
  {
    id: 'vg_whirlwind',
    classId: 'vanguard',
    name: '旋风斩',
    unlockCharLvl: 2,
    icon: ASSET_MANIFEST.skills.vg_whirlwind,
    element: 'physical',
    behavior: 'spin_channel',
    baseCost: 12,
    cooldown: 0.22,
    weaponRatio: 0.98,
    aoeRadius: 88,
    desc: '化身钢铁风暴高速旋转切割周围所有敌人，释放期间可自由穿行敌群且免疫减速。',
    runes: [
      { id: 'vg_ww_r1', name: '飓风牵引', unlockSkillLvl: 5, desc: '旋转半径扩大30%，并将周围敌人持续拽向旋风中心', radiusMult: 1.3, specialTag: 'pull_in' },
      { id: 'vg_ww_r2', name: '熔炎旋风', unlockSkillLvl: 12, desc: '转为火焰伤害，脚下留下持续灼烧的熔火路径，伤害+30%', elementOverride: 'fire', dmgMult: 1.3, specialTag: 'fire_trail' },
      { id: 'vg_ww_r3', name: '剑刃风暴', unlockSkillLvl: 20, desc: '怒气消耗降低35%，旋转时向四周甩出穿透飞刃', costMult: 0.65, projBonus: 3, dmgMult: 1.25, specialTag: 'spin_blades' }
    ]
  },
  {
    id: 'vg_hammer',
    classId: 'vanguard',
    name: '先祖之锤',
    unlockCharLvl: 4,
    icon: ASSET_MANIFEST.skills.vg_hammer,
    element: 'physical',
    behavior: 'slam_aoe',
    baseCost: 22,
    cooldown: 0.7,
    weaponRatio: 2.35,
    aoeRadius: 92,
    desc: '召唤先祖巨锤猛砸前方地面，造成超高倍率范围粉碎伤害并震退怪物。',
    runes: [
      { id: 'vg_ham_r1', name: '雷霆碎击', unlockSkillLvl: 5, desc: '转为闪电伤害，落点迸发3道电弧，暴击率额外提升15%', elementOverride: 'lightning', dmgMult: 1.25, specialTag: 'sparks' },
      { id: 'vg_ham_r2', name: '余震喷发', unlockSkillLvl: 12, desc: '砸击范围扩大30%，并在原地引发二次余震伤害+40%', radiusMult: 1.3, dmgMult: 1.4 },
      { id: 'vg_ham_r3', name: '不朽重锤', unlockSkillLvl: 20, desc: '每命中一名敌人返还4点怒气，总伤害+55%', dmgMult: 1.55, specialTag: 'refund_rage' }
    ]
  },
  {
    id: 'vg_charge',
    classId: 'vanguard',
    name: '无畏冲锋',
    unlockCharLvl: 6,
    icon: ASSET_MANIFEST.skills.vg_charge,
    element: 'physical',
    behavior: 'dash_hit',
    baseCost: 0,
    cooldown: 4.0,
    weaponRatio: 1.65,
    aoeRadius: 72,
    generatesResource: 25,
    desc: '向鼠标方向狂暴突进，撞飞沿途敌人，获得 25 点怒气与短暂减伤护盾。',
    runes: [
      { id: 'vg_chg_r1', name: '战车奔袭', unlockSkillLvl: 5, desc: '冷却时间缩短35%，突进终点产生大范围震荡波', cdMult: 0.65, radiusMult: 1.3 },
      { id: 'vg_chg_r2', name: '炎蹄冲锋', unlockSkillLvl: 12, desc: '转化为火焰冲锋，路径燃起烈焰并造成+35%伤害', elementOverride: 'fire', dmgMult: 1.35, specialTag: 'fire_trail' },
      { id: 'vg_chg_r3', name: '圣盾猛击', unlockSkillLvl: 20, desc: '冲锋后立即回复12%最大生命并震晕终点敌人', dmgMult: 1.3, specialTag: 'heal_on_cast' }
    ]
  },
  {
    id: 'vg_rend',
    classId: 'vanguard',
    name: '撕裂之刃',
    unlockCharLvl: 10,
    icon: ASSET_MANIFEST.skills.vg_rend,
    element: 'physical',
    behavior: 'self_nova',
    baseCost: 18,
    cooldown: 1.2,
    weaponRatio: 1.9,
    aoeRadius: 105,
    desc: '挥出猩红血环横扫四周，使命中的全体敌人陷入重度撕裂流血状态。',
    runes: [
      { id: 'vg_rnd_r1', name: '血雾传染', unlockSkillLvl: 5, desc: '流血范围扩大35%，伤害+25%', radiusMult: 1.35, dmgMult: 1.25 },
      { id: 'vg_rnd_r2', name: '嗜血虹吸', unlockSkillLvl: 12, desc: '每命中一名敌人立即为你回复3%最大生命', dmgMult: 1.2, specialTag: 'heal_on_cast' },
      { id: 'vg_rnd_r3', name: '深渊腐血', unlockSkillLvl: 20, desc: '转化为无视护甲的混沌血爆，伤害+55%', elementOverride: 'chaos', dmgMult: 1.55 }
    ]
  },
  {
    id: 'vg_earthshatter',
    classId: 'vanguard',
    name: '大地震击',
    unlockCharLvl: 14,
    icon: ASSET_MANIFEST.skills.vg_earthshatter,
    element: 'physical',
    behavior: 'projectile',
    baseCost: 20,
    cooldown: 1.1,
    weaponRatio: 1.85,
    projCount: 3,
    pierce: 4,
    desc: '猛击大地向前方轰出 3 道穿透岩刺冲击波，粉碎中距离成排怪物。',
    runes: [
      { id: 'vg_es_r1', name: '五裂地脉', unlockSkillLvl: 5, desc: '额外轰出 +2 道地裂波，覆盖更宽扇面', projBonus: 2, dmgMult: 1.15 },
      { id: 'vg_es_r2', name: '熔岩裂谷', unlockSkillLvl: 12, desc: '转为火焰熔岩波，伤害+35%', elementOverride: 'fire', dmgMult: 1.35 },
      { id: 'vg_es_r3', name: '极寒冰川', unlockSkillLvl: 20, desc: '转为冰霜尖刺，大概率冻结路径上所有敌人，伤害+45%', elementOverride: 'cold', dmgMult: 1.45 }
    ]
  },
  {
    id: 'vg_warcry',
    classId: 'vanguard',
    name: '钢铁战吼',
    unlockCharLvl: 18,
    icon: ASSET_MANIFEST.skills.vg_warcry,
    element: 'physical',
    behavior: 'aura_buff',
    baseCost: 0,
    cooldown: 10,
    weaponRatio: 1.1,
    aoeRadius: 150,
    duration: 8,
    generatesResource: 35,
    desc: '发出震耳欲聋的战吼震伤周围敌人，立即获得 35 怒气，并在 8 秒内护甲与全伤害提升 30%。',
    runes: [
      { id: 'vg_wc_r1', name: '浴血狂吼', unlockSkillLvl: 5, desc: '战吼瞬间恢复 22% 最大生命值', specialTag: 'heal_on_cast' },
      { id: 'vg_wc_r2', name: '破胆怒啸', unlockSkillLvl: 12, desc: '声波冲击范围+40%，震伤倍率翻倍并削弱周围怪物', radiusMult: 1.4, dmgMult: 2.0 },
      { id: 'vg_wc_r3', name: '不灭号角', unlockSkillLvl: 20, desc: '冷却缩短30%，开启时额外获得最大生命30%的钢铁护盾', cdMult: 0.7, specialTag: 'grant_shield' }
    ]
  },
  {
    id: 'vg_leap',
    classId: 'vanguard',
    name: '腾跃重击',
    unlockCharLvl: 22,
    icon: ASSET_MANIFEST.skills.vg_leap,
    element: 'physical',
    behavior: 'dash_hit',
    baseCost: 0,
    cooldown: 4.5,
    weaponRatio: 2.1,
    aoeRadius: 110,
    generatesResource: 20,
    desc: '高高跃向目标地点重踏地面，跨越障碍并对落点大范围敌人造成巨额冲击伤害。',
    runes: [
      { id: 'vg_lp_r1', name: '陨星坠落', unlockSkillLvl: 5, desc: '转为火焰坠击，落地伤害+35%并引燃地面', elementOverride: 'fire', dmgMult: 1.35 },
      { id: 'vg_lp_r2', name: '连环践踏', unlockSkillLvl: 12, desc: '冷却时间大幅缩短40%，机动性拉满', cdMult: 0.6 },
      { id: 'vg_lp_r3', name: '泰坦震击', unlockSkillLvl: 20, desc: '震波半径扩大45%，总伤害+50%', radiusMult: 1.45, dmgMult: 1.5 }
    ]
  },
  {
    id: 'vg_throw_axe',
    classId: 'vanguard',
    name: '回旋飞斧',
    unlockCharLvl: 26,
    icon: ASSET_MANIFEST.skills.vg_throw_axe,
    element: 'physical',
    behavior: 'projectile',
    baseCost: 14,
    cooldown: 0.45,
    weaponRatio: 1.55,
    projCount: 1,
    pierce: 6,
    desc: '掷出高速旋转的巨型重斧穿透整条直线上的所有怪物，解决近战被风筝痛点。',
    runes: [
      { id: 'vg_ta_r1', name: '三斧齐掷', unlockSkillLvl: 5, desc: '一次向扇形掷出 3 把回旋战斧', projBonus: 2, dmgMult: 1.1 },
      { id: 'vg_ta_r2', name: '雷神战斧', unlockSkillLvl: 12, desc: '转为闪电飞斧，命中迸发感电火花，伤害+35%', elementOverride: 'lightning', dmgMult: 1.35 },
      { id: 'vg_ta_r3', name: '血腥锯轮', unlockSkillLvl: 20, desc: '额外 +2 飞斧且伤害+45%，附带高额击中回血', projBonus: 2, dmgMult: 1.45 }
    ]
  },
  {
    id: 'vg_revenge',
    classId: 'vanguard',
    name: '复仇新星',
    unlockCharLvl: 30,
    icon: ASSET_MANIFEST.skills.vg_revenge,
    element: 'fire',
    behavior: 'self_nova',
    baseCost: 15,
    cooldown: 2.2,
    weaponRatio: 2.5,
    aoeRadius: 130,
    desc: '引爆体内压抑的灰烬怒火，对自身周围一圈敌人造成毁灭性火焰爆发并回复生命。',
    runes: [
      { id: 'vg_rv_r1', name: '鲜血虹吸', unlockSkillLvl: 5, desc: '爆发时立即恢复15%最大生命值', specialTag: 'heal_on_cast' },
      { id: 'vg_rv_r2', name: '荆棘铁幕', unlockSkillLvl: 12, desc: '范围+35%，冷却缩短25%，获得护盾', radiusMult: 1.35, cdMult: 0.75, specialTag: 'grant_shield' },
      { id: 'vg_rv_r3', name: '炼狱核爆', unlockSkillLvl: 20, desc: '伤害+65%，对精英与首领造成重创', dmgMult: 1.65 }
    ]
  },
  {
    id: 'vg_bloodrage',
    classId: 'vanguard',
    name: '血誓狂暴',
    unlockCharLvl: 36,
    icon: ASSET_MANIFEST.skills.vg_bloodrage,
    element: 'physical',
    behavior: 'aura_buff',
    baseCost: 0,
    cooldown: 14,
    weaponRatio: 0.8,
    aoeRadius: 110,
    duration: 10,
    generatesResource: 50,
    desc: '消耗10%最大生命进入10秒极限狂暴：立即补满50怒气，攻速+35%、移速+25%、生命偷取大幅提升。',
    runes: [
      { id: 'vg_br_r1', name: '不死血盾', unlockSkillLvl: 5, desc: '不再损失生命，反而获得最大生命25%的鲜血护盾', specialTag: 'grant_shield' },
      { id: 'vg_br_r2', name: '双持幻影', unlockSkillLvl: 12, desc: '冷却缩短25%，开启瞬间对周围释放剑刃震波', cdMult: 0.75, dmgMult: 1.8 },
      { id: 'vg_br_r3', name: '屠戮盛宴', unlockSkillLvl: 20, desc: '狂暴爆发伤害+80%，冷却再减20%', cdMult: 0.8, dmgMult: 1.8 }
    ]
  },
  {
    id: 'vg_avatar',
    classId: 'vanguard',
    name: '先祖化身',
    unlockCharLvl: 44,
    icon: ASSET_MANIFEST.skills.vg_avatar,
    element: 'fire',
    behavior: 'ult_transform',
    baseCost: 0,
    cooldown: 22,
    weaponRatio: 3.4,
    aoeRadius: 175,
    duration: 12,
    generatesResource: 80,
    desc: '【终极奥义】召唤远古战神之力降临 12 秒！降临瞬间轰击全屏，期间体型增大、全伤+45%、免控且怒气源源不绝！',
    runes: [
      { id: 'vg_av_r1', name: '灰烬炎神', unlockSkillLvl: 5, desc: '降临轰击转为巨型熔火冲击，伤害+40%', elementOverride: 'fire', dmgMult: 1.4 },
      { id: 'vg_av_r2', name: '雷霆天神', unlockSkillLvl: 12, desc: '转为闪电神罚，冷却缩短25%', elementOverride: 'lightning', cdMult: 0.75, dmgMult: 1.35 },
      { id: 'vg_av_r3', name: '不灭泰坦', unlockSkillLvl: 20, desc: '降临时回满35%生命并获得巨量护盾，伤害+60%', dmgMult: 1.6, specialTag: 'grant_shield' }
    ]
  },

  // -------------------- 2. ARCANIST (12 SKILLS) --------------------
  {
    id: 'ar_missile',
    classId: 'arcanist',
    name: '奥术飞弹',
    unlockCharLvl: 1,
    icon: ASSET_MANIFEST.skills.ar_missile,
    element: 'chaos',
    behavior: 'projectile',
    baseCost: 0,
    cooldown: 0,
    weaponRatio: 1.15,
    projCount: 2,
    pierce: 1,
    generatesResource: 10,
    desc: '发射 2 枚高速奥术魔弹穿透首个目标，每次施法回复 10 点魔力。',
    runes: [
      { id: 'ar_ms_r1', name: '四连奥弹', unlockSkillLvl: 5, desc: '额外发射 +2 枚飞弹，火力密度翻倍', projBonus: 2, dmgMult: 1.1 },
      { id: 'ar_ms_r2', name: '冰晶飞梭', unlockSkillLvl: 12, desc: '转为寒冰飞梭，穿透能力提升并减速冻结目标，伤害+30%', elementOverride: 'cold', dmgMult: 1.3 },
      { id: 'ar_ms_r3', name: '超载裂变', unlockSkillLvl: 20, desc: '额外+3枚飞弹且魔力回复翻倍，伤害+35%', projBonus: 3, dmgMult: 1.35, specialTag: 'extra_rage' }
    ]
  },
  {
    id: 'ar_fireball',
    classId: 'arcanist',
    name: '烈焰火球',
    unlockCharLvl: 2,
    icon: ASSET_MANIFEST.skills.ar_fireball,
    element: 'fire',
    behavior: 'projectile',
    baseCost: 14,
    cooldown: 0.35,
    weaponRatio: 1.75,
    projCount: 1,
    pierce: 0,
    aoeRadius: 68,
    desc: '凝聚高热火球轰向敌群，命中时引发大范围烈焰爆炸。',
    runes: [
      { id: 'ar_fb_r1', name: '三重炎弹', unlockSkillLvl: 5, desc: '同时呈扇形发射 3 颗爆裂火球', projBonus: 2, dmgMult: 1.05 },
      { id: 'ar_fb_r2', name: '炎爆核弹', unlockSkillLvl: 12, desc: '爆炸半径扩大50%，伤害暴涨+50%', radiusMult: 1.5, dmgMult: 1.5 },
      { id: 'ar_fb_r3', name: '混沌冥火', unlockSkillLvl: 20, desc: '转为紫黑混沌冥火球，穿透敌人连续爆炸，额外+2火球', elementOverride: 'chaos', projBonus: 2, dmgMult: 1.45 }
    ]
  },
  {
    id: 'ar_chain_lightning',
    classId: 'arcanist',
    name: '连锁闪电',
    unlockCharLvl: 4,
    icon: ASSET_MANIFEST.skills.ar_chain_lightning,
    element: 'lightning',
    behavior: 'chain_arc',
    baseCost: 18,
    cooldown: 0.45,
    weaponRatio: 1.55,
    hitCount: 5,
    aoeRadius: 210,
    desc: '释放狂暴高压电弧，在附近最多 5 名敌人之间瞬间跳跃弹射！清剿密集怪群神器。',
    runes: [
      { id: 'ar_cl_r1', name: '超导十连跳', unlockSkillLvl: 5, desc: '电弧弹射范围扩大30%，弹射次数大幅增加', radiusMult: 1.3, projBonus: 5, dmgMult: 1.15 },
      { id: 'ar_cl_r2', name: '高压麻痹', unlockSkillLvl: 12, desc: '电弧伤害+40%，高概率感电麻痹怪物', dmgMult: 1.4 },
      { id: 'ar_cl_r3', name: '雷神狂怒', unlockSkillLvl: 20, desc: '魔力消耗降低30%，弹射次数+4且伤害+50%', costMult: 0.7, projBonus: 4, dmgMult: 1.5 }
    ]
  },
  {
    id: 'ar_frost_nova',
    classId: 'arcanist',
    name: '冰霜新星',
    unlockCharLvl: 6,
    icon: ASSET_MANIFEST.skills.ar_frost_nova,
    element: 'cold',
    behavior: 'self_nova',
    baseCost: 20,
    cooldown: 3.2,
    weaponRatio: 1.95,
    aoeRadius: 135,
    desc: '瞬间向四周爆发绝对零度寒潮，重创并大概率冻结周围贴身的所有怪物！法师核心保命控场技。',
    runes: [
      { id: 'ar_fn_r1', name: '极寒扩域', unlockSkillLvl: 5, desc: '冰环半径扩大40%，冷却缩短20%', radiusMult: 1.4, cdMult: 0.8 },
      { id: 'ar_fn_r2', name: '寒冰晶盾', unlockSkillLvl: 12, desc: '释放新星时同时获得吸收伤害的寒冰护盾', dmgMult: 1.25, specialTag: 'grant_shield' },
      { id: 'ar_fn_r3', name: '碎冰核爆', unlockSkillLvl: 20, desc: '冰霜伤害+65%，冻结碎裂造成毁灭打击', dmgMult: 1.65 }
    ]
  },
  {
    id: 'ar_blizzard',
    classId: 'arcanist',
    name: '极寒暴风雪',
    unlockCharLvl: 10,
    icon: ASSET_MANIFEST.skills.ar_blizzard,
    element: 'cold',
    behavior: 'target_rain',
    baseCost: 26,
    cooldown: 2.4,
    weaponRatio: 0.85,
    aoeRadius: 115,
    duration: 4.5,
    desc: '在鼠标指向区域召唤持续 4.5 秒的凛冬暴风雪，高频降下冰锥切割并深度减速区域内所有敌人。',
    runes: [
      { id: 'ar_bz_r1', name: '无尽冰风暴', unlockSkillLvl: 5, desc: '覆盖范围扩大35%，魔力消耗降低25%', radiusMult: 1.35, costMult: 0.75 },
      { id: 'ar_bz_r2', name: '雷暴冰雹', unlockSkillLvl: 12, desc: '转为雷电冰雹风暴，夹杂闪电劈落，伤害+40%', elementOverride: 'lightning', dmgMult: 1.4 },
      { id: 'ar_bz_r3', name: '绝对冰封', unlockSkillLvl: 20, desc: '每波冰雨伤害+55%，令首领寸步难行', dmgMult: 1.55 }
    ]
  },
  {
    id: 'ar_blink',
    classId: 'arcanist',
    name: '相位闪现',
    unlockCharLvl: 14,
    icon: ASSET_MANIFEST.skills.ar_blink,
    element: 'chaos',
    behavior: 'dash_hit',
    baseCost: 12,
    cooldown: 3.6,
    weaponRatio: 1.2,
    aoeRadius: 85,
    desc: '撕裂空间瞬间闪烁至目标位置（无视怪物阻挡与弹幕），在落点释放奥术震波。',
    runes: [
      { id: 'ar_bk_r1', name: '虫洞跃迁', unlockSkillLvl: 5, desc: '冷却时间缩短35%，零魔力消耗', cdMult: 0.65, costMult: 0 },
      { id: 'ar_bk_r2', name: '寒霜折跃', unlockSkillLvl: 12, desc: '落地释放冰霜冲击冻结落点周围敌人，并获护盾', elementOverride: 'cold', dmgMult: 1.4, specialTag: 'grant_shield' },
      { id: 'ar_bk_r3', name: '灾难传送', unlockSkillLvl: 20, desc: '落点爆发大范围高伤奥术新星，伤害+85%', radiusMult: 1.45, dmgMult: 1.85 }
    ]
  },
  {
    id: 'ar_ray',
    classId: 'arcanist',
    name: '炽热瓦解射线',
    unlockCharLvl: 18,
    icon: ASSET_MANIFEST.skills.ar_ray,
    element: 'fire',
    behavior: 'beam_ray',
    baseCost: 15,
    cooldown: 0.25,
    weaponRatio: 1.65,
    aoeRadius: 340,
    desc: '向光标方向射出一道贯穿整条直线的超高热能激光束，瞬间融化成排敌人与首领护甲。',
    runes: [
      { id: 'ar_ry_r1', name: '三棱折射', unlockSkillLvl: 5, desc: '折射分裂为 3 道贯穿激光束', projBonus: 2, dmgMult: 1.1 },
      { id: 'ar_ry_r2', name: '虚空死光', unlockSkillLvl: 12, desc: '转为紫黑混沌瓦解死光，伤害+40%', elementOverride: 'chaos', dmgMult: 1.4 },
      { id: 'ar_ry_r3', name: '太阳耀斑', unlockSkillLvl: 20, desc: '激光宽度与威力暴增，伤害+60%且消耗减半', costMult: 0.5, dmgMult: 1.6 }
    ]
  },
  {
    id: 'ar_hydra',
    classId: 'arcanist',
    name: '九头元素蛇',
    unlockCharLvl: 22,
    icon: ASSET_MANIFEST.skills.ar_hydra,
    element: 'fire',
    behavior: 'summon_totem',
    baseCost: 28,
    cooldown: 3.5,
    weaponRatio: 1.25,
    duration: 12,
    desc: '在地面召唤一尊持续 12 秒的烈焰魔蛇图腾（最多同时存在 3 尊），自动锁定附近敌人高速喷射火弹！',
    runes: [
      { id: 'ar_hy_r1', name: '寒霜魔蛇', unlockSkillLvl: 5, desc: '转为冰霜九头蛇，发射减速冰弹，伤害+25%', elementOverride: 'cold', dmgMult: 1.25 },
      { id: 'ar_hy_r2', name: '雷霆尖塔', unlockSkillLvl: 12, desc: '转为闪电元素塔，高频电击敌人，伤害+40%', elementOverride: 'lightning', dmgMult: 1.4 },
      { id: 'ar_hy_r3', name: '炼狱巨蟒', unlockSkillLvl: 20, desc: '每次齐射多枚弹幕且伤害+55%', projBonus: 2, dmgMult: 1.55 }
    ]
  },
  {
    id: 'ar_manashield',
    classId: 'arcanist',
    name: '奥术棱镜护盾',
    unlockCharLvl: 26,
    icon: ASSET_MANIFEST.skills.ar_manashield,
    element: 'lightning',
    behavior: 'aura_buff',
    baseCost: 20,
    cooldown: 11,
    weaponRatio: 1.3,
    aoeRadius: 125,
    duration: 9,
    desc: '展开奥术棱镜力场：获得相当于最大生命 35% 的能量护盾，并在 9 秒内施法速度与全抗提升25%，以魔力抵扣30%剩余伤害。',
    runes: [
      { id: 'ar_msd_r1', name: '雷电荆棘盾', unlockSkillLvl: 5, desc: '展开瞬间电击周围敌人，冷却缩短25%', cdMult: 0.75, dmgMult: 1.5, specialTag: 'grant_shield' },
      { id: 'ar_msd_r2', name: '涌泉冥想', unlockSkillLvl: 12, desc: '开启瞬间恢复 40% 魔力与 15% 生命', specialTag: 'heal_on_cast' },
      { id: 'ar_msd_r3', name: '神圣壁障', unlockSkillLvl: 20, desc: '护盾厚度提升并反弹周围弹幕伤害+60%', dmgMult: 1.6, specialTag: 'grant_shield' }
    ]
  },
  {
    id: 'ar_blackhole',
    classId: 'arcanist',
    name: '虚空黑洞',
    unlockCharLvl: 30,
    icon: ASSET_MANIFEST.skills.ar_blackhole,
    element: 'chaos',
    behavior: 'blackhole_pull',
    baseCost: 32,
    cooldown: 6.5,
    weaponRatio: 1.45,
    aoeRadius: 155,
    duration: 3.5,
    desc: '在目标处撕开持续 3.5 秒的引力奇点，将大范围内所有怪物强力拖拽聚拢至中心并持续绞杀！配合陨石绝配。',
    runes: [
      { id: 'ar_bh_r1', name: '事件视界', unlockSkillLvl: 5, desc: '引力范围扩大35%，聚怪半径覆盖半屏', radiusMult: 1.35 },
      { id: 'ar_bh_r2', name: '极寒深渊', unlockSkillLvl: 12, desc: '转为寒冰奇点，被聚拢敌人同时冻结，伤害+35%', elementOverride: 'cold', dmgMult: 1.35 },
      { id: 'ar_bh_r3', name: '超新星坍缩', unlockSkillLvl: 20, desc: '奇点绞杀伤害+65%，冷却缩短25%', cdMult: 0.75, dmgMult: 1.65 }
    ]
  },
  {
    id: 'ar_meteor',
    classId: 'arcanist',
    name: '天降陨石',
    unlockCharLvl: 36,
    icon: ASSET_MANIFEST.skills.ar_meteor,
    element: 'fire',
    behavior: 'slam_aoe',
    baseCost: 36,
    cooldown: 3.0,
    weaponRatio: 3.8,
    aoeRadius: 135,
    desc: '从星界召唤巨型熔岩陨石重砸光标区域，造成毁天灭地的 380% 武器倍率火焰核爆！',
    runes: [
      { id: 'ar_mt_r1', name: '冰封彗星', unlockSkillLvl: 5, desc: '转为极寒星界彗星，大范围冰封冻结，伤害+25%', elementOverride: 'cold', dmgMult: 1.25 },
      { id: 'ar_mt_r2', name: '星辰坠落', unlockSkillLvl: 12, desc: '魔力消耗降低35%，冷却缩短35%，实现高频砸陨石', costMult: 0.65, cdMult: 0.65 },
      { id: 'ar_mt_r3', name: '灭世天火', unlockSkillLvl: 20, desc: '爆炸半径扩大40%，总伤害暴涨+60%', radiusMult: 1.4, dmgMult: 1.6 }
    ]
  },
  {
    id: 'ar_archon',
    classId: 'arcanist',
    name: '元素执政官',
    unlockCharLvl: 44,
    icon: ASSET_MANIFEST.skills.ar_archon,
    element: 'lightning',
    behavior: 'ult_transform',
    baseCost: 0,
    cooldown: 24,
    weaponRatio: 3.6,
    aoeRadius: 190,
    duration: 12,
    generatesResource: 100,
    desc: '【终极奥义】升华为纯粹奥术能量体 12 秒：瞬间回满魔力并轰炸全屏，期间全伤害+50%、冷却缩减+40%！',
    runes: [
      { id: 'ar_ac_r1', name: '烈阳化身', unlockSkillLvl: 5, desc: '升华轰炸转为烈焰风暴，伤害+40%', elementOverride: 'fire', dmgMult: 1.4 },
      { id: 'ar_ac_r2', name: '时空主宰', unlockSkillLvl: 12, desc: '终极技冷却时间缩短25%，并获得厚重奥术护盾', cdMult: 0.75, specialTag: 'grant_shield' },
      { id: 'ar_ac_r3', name: '虚空真神', unlockSkillLvl: 20, desc: '转为混沌真伤轰炸，伤害+65%', elementOverride: 'chaos', dmgMult: 1.65 }
    ]
  },

  // -------------------- 3. SHADOW RANGER (12 SKILLS) --------------------
  {
    id: 'sr_pierce',
    classId: 'ranger',
    name: '穿刺迅矢',
    unlockCharLvl: 1,
    icon: ASSET_MANIFEST.skills.sr_pierce,
    element: 'physical',
    behavior: 'projectile',
    baseCost: 0,
    cooldown: 0,
    weaponRatio: 1.2,
    projCount: 1,
    pierce: 2,
    generatesResource: 12,
    desc: '极速射出高初速穿甲箭矢，连续贯穿最多 3 名敌人并回复 12 点能量。',
    runes: [
      { id: 'sr_pr_r1', name: '双生毒矢', unlockSkillLvl: 5, desc: '转为剧毒双箭齐发，额外+1投射物', elementOverride: 'poison', projBonus: 1, dmgMult: 1.15 },
      { id: 'sr_pr_r2', name: '雷光快箭', unlockSkillLvl: 12, desc: '转为闪电箭，能量回复翻倍且伤害+30%', elementOverride: 'lightning', dmgMult: 1.3, specialTag: 'extra_rage' },
      { id: 'sr_pr_r3', name: '弑神破甲矢', unlockSkillLvl: 20, desc: '伤害+45%并额外+1支穿透箭', projBonus: 1, dmgMult: 1.45 }
    ]
  },
  {
    id: 'sr_multishot',
    classId: 'ranger',
    name: '多重箭雨',
    unlockCharLvl: 2,
    icon: ASSET_MANIFEST.skills.sr_multishot,
    element: 'physical',
    behavior: 'projectile',
    baseCost: 16,
    cooldown: 0.32,
    weaponRatio: 1.12,
    projCount: 5,
    pierce: 1,
    desc: '向宽阔扇形一次性齐射 5 支利箭（受额外投射物词缀加成可达满屏十余支箭），贴脸可散弹秒杀巨怪！',
    runes: [
      { id: 'sr_ms_r1', name: '火力全开', unlockSkillLvl: 5, desc: '额外发射 +3 支箭矢，扇面覆盖整片走廊', projBonus: 3, dmgMult: 1.08 },
      { id: 'sr_ms_r2', name: '烈火齐射', unlockSkillLvl: 12, desc: '转为火焰爆裂箭，伤害+35%', elementOverride: 'fire', dmgMult: 1.35 },
      { id: 'sr_ms_r3', name: '360°环形箭阵', unlockSkillLvl: 20, desc: '发射形态变为360度环形全方位爆发，额外+4支箭，伤害+30%', projBonus: 4, dmgMult: 1.3, specialTag: 'ring_360' }
    ]
  },
  {
    id: 'sr_tumble',
    classId: 'ranger',
    name: '暗影翻滚',
    unlockCharLvl: 4,
    icon: ASSET_MANIFEST.skills.sr_tumble,
    element: 'poison',
    behavior: 'dash_hit',
    baseCost: 8,
    cooldown: 2.8,
    weaponRatio: 1.35,
    aoeRadius: 85,
    generatesResource: 18,
    desc: '灵巧翻滚穿越弹幕与包围圈，并在原地炸开剧毒捕兽陷阱重创追兵。',
    runes: [
      { id: 'sr_tb_r1', name: '疾风身法', unlockSkillLvl: 5, desc: '冷却缩短35%且零消耗', cdMult: 0.65, costMult: 0 },
      { id: 'sr_tb_r2', name: '寒冰诡雷', unlockSkillLvl: 12, desc: '原地陷阱改为冰冻炸弹冻结追兵，伤害+40%', elementOverride: 'cold', dmgMult: 1.4 },
      { id: 'sr_tb_r3', name: '暗影残像', unlockSkillLvl: 20, desc: '翻滚后获得吸收护盾与回复生命', dmgMult: 1.3, specialTag: 'heal_on_cast' }
    ]
  },
  {
    id: 'sr_poison_cloud',
    classId: 'ranger',
    name: '瘟疫毒云箭',
    unlockCharLvl: 6,
    icon: ASSET_MANIFEST.skills.sr_poison_cloud,
    element: 'poison',
    behavior: 'target_rain',
    baseCost: 22,
    cooldown: 2.2,
    weaponRatio: 0.9,
    aoeRadius: 115,
    duration: 5.0,
    desc: '射出炼金毒瓶在目标区域弥漫 5 秒致命腐蚀毒雾，高频融化踏入毒雾的一切生物。',
    runes: [
      { id: 'sr_pc_r1', name: '黑死病蔓延', unlockSkillLvl: 5, desc: '毒雾半径扩大40%', radiusMult: 1.4, dmgMult: 1.15 },
      { id: 'sr_pc_r2', name: '虚空凋零雾', unlockSkillLvl: 12, desc: '转为紫黑混沌毒瘴，伤害+40%', elementOverride: 'chaos', dmgMult: 1.4 },
      { id: 'sr_pc_r3', name: '浓缩王水', unlockSkillLvl: 20, desc: '毒蚀伤害暴增+60%且能量消耗降低25%', costMult: 0.75, dmgMult: 1.6 }
    ]
  },
  {
    id: 'sr_blade_fan',
    classId: 'ranger',
    name: '回旋刀扇',
    unlockCharLvl: 10,
    icon: ASSET_MANIFEST.skills.sr_blade_fan,
    element: 'physical',
    behavior: 'self_nova',
    baseCost: 16,
    cooldown: 1.4,
    weaponRatio: 1.85,
    aoeRadius: 125,
    desc: '瞬间向自身 360° 甩出一圈锋利暗器飞刀，重创并击退所有近身怪物。',
    runes: [
      { id: 'sr_bf_r1', name: '淬毒刀阵', unlockSkillLvl: 5, desc: '转为剧毒飞刀，范围+25%，伤害+25%', elementOverride: 'poison', radiusMult: 1.25, dmgMult: 1.25 },
      { id: 'sr_bf_r2', name: '雷刃风暴', unlockSkillLvl: 12, desc: '转为闪电飞刀麻痹周围怪物，冷却缩短25%', elementOverride: 'lightning', cdMult: 0.75, dmgMult: 1.35 },
      { id: 'sr_bf_r3', name: '千刃绝杀', unlockSkillLvl: 20, desc: '刀扇范围+40%，总伤害+55%', radiusMult: 1.4, dmgMult: 1.55 }
    ]
  },
  {
    id: 'sr_turret',
    classId: 'ranger',
    name: '自动猎杀弩台',
    unlockCharLvl: 14,
    icon: ASSET_MANIFEST.skills.sr_turret,
    element: 'physical',
    behavior: 'summon_totem',
    baseCost: 25,
    cooldown: 3.2,
    weaponRatio: 1.2,
    duration: 14,
    desc: '在地面部署一座持续 14 秒的精密机械连弩塔（最多同时架设 3 座），自动替你倾泻箭雨风筝强敌！',
    runes: [
      { id: 'sr_tr_r1', name: '重型火炮塔', unlockSkillLvl: 5, desc: '弩台发射火焰爆破弹，伤害+30%', elementOverride: 'fire', dmgMult: 1.3 },
      { id: 'sr_tr_r2', name: '极寒冰弩塔', unlockSkillLvl: 12, desc: '发射冰霜减速箭矢控场，伤害+35%', elementOverride: 'cold', dmgMult: 1.35 },
      { id: 'sr_tr_r3', name: '散弹加特林塔', unlockSkillLvl: 20, desc: '每次齐射多枚弹头且伤害+50%', projBonus: 2, dmgMult: 1.5 }
    ]
  },
  {
    id: 'sr_shadowstep',
    classId: 'ranger',
    name: '暗影步背刺',
    unlockCharLvl: 18,
    icon: ASSET_MANIFEST.skills.sr_shadowstep,
    element: 'chaos',
    behavior: 'dash_hit',
    baseCost: 15,
    cooldown: 3.5,
    weaponRatio: 2.45,
    aoeRadius: 80,
    desc: '融入阴影瞬间突袭至目标位置发动致命暗影刺杀，造成高倍率混沌爆发伤害。',
    runes: [
      { id: 'sr_ss_r1', name: '嗜血割喉', unlockSkillLvl: 5, desc: '刺杀命中回复 15% 最大生命', dmgMult: 1.2, specialTag: 'heal_on_cast' },
      { id: 'sr_ss_r2', name: '幽灵连闪', unlockSkillLvl: 12, desc: '冷却缩短40%，刺客切后排利器', cdMult: 0.6 },
      { id: 'sr_ss_r3', name: '死亡印记', unlockSkillLvl: 20, desc: '背刺伤害暴涨+65%', dmgMult: 1.65 }
    ]
  },
  {
    id: 'sr_arrow_rain',
    classId: 'ranger',
    name: '天穹箭雨',
    unlockCharLvl: 22,
    icon: ASSET_MANIFEST.skills.sr_arrow_rain,
    element: 'physical',
    behavior: 'target_rain',
    baseCost: 26,
    cooldown: 2.6,
    weaponRatio: 0.95,
    aoeRadius: 125,
    duration: 4.0,
    desc: '向天空射出信号箭，在目标区域降下持续 4 秒的密集箭雨洗地打击。',
    runes: [
      { id: 'sr_ar_r1', name: '雷霆箭雨', unlockSkillLvl: 5, desc: '转为闪电箭雨持续感电区域，范围+30%', elementOverride: 'lightning', radiusMult: 1.3, dmgMult: 1.2 },
      { id: 'sr_ar_r2', name: '轰炸火雨', unlockSkillLvl: 12, desc: '转为火焰爆裂箭雨，伤害+40%', elementOverride: 'fire', dmgMult: 1.4 },
      { id: 'sr_ar_r3', name: '遮天蔽日', unlockSkillLvl: 20, desc: '箭雨范围+40%且伤害+55%', radiusMult: 1.4, dmgMult: 1.55 }
    ]
  },
  {
    id: 'sr_imbue',
    classId: 'ranger',
    name: '雷毒淬炼',
    unlockCharLvl: 26,
    icon: ASSET_MANIFEST.skills.sr_imbue,
    element: 'lightning',
    behavior: 'chain_arc',
    baseCost: 18,
    cooldown: 0.55,
    duration: 9,
    weaponRatio: 1.6,
    hitCount: 5,
    aoeRadius: 220,
    desc: '开启9秒灌注，箭矢附带对应元素并额外弹射。开启时射出灌注炼金雷毒的导引魔矢，命中后化作闪电毒链在 5 名敌人间高速弹射。',
    runes: [
      { id: 'sr_im_r1', name: '剧毒蔓延链', unlockSkillLvl: 5, desc: '转为毒素连锁弹射，弹射数+3', elementOverride: 'poison', projBonus: 3, dmgMult: 1.2 },
      { id: 'sr_im_r2', name: '寒冰弹射矢', unlockSkillLvl: 12, desc: '转为冰霜连锁箭冻结整群怪物，伤害+35%', elementOverride: 'cold', dmgMult: 1.35 },
      { id: 'sr_im_r3', name: '超载雷链矢', unlockSkillLvl: 20, desc: '弹射数+4，总伤害+55%', projBonus: 4, dmgMult: 1.55 }
    ]
  },
  {
    id: 'sr_snare',
    classId: 'ranger',
    name: '荆棘缚魂索',
    unlockCharLvl: 30,
    icon: ASSET_MANIFEST.skills.sr_snare,
    element: 'poison',
    behavior: 'blackhole_pull',
    baseCost: 26,
    cooldown: 6.0,
    weaponRatio: 1.4,
    aoeRadius: 145,
    duration: 3.5,
    desc: '投出带倒刺的暗影钢索大网，将区域内四散的怪物强行捆绑拉扯到一处并持续放血毒蚀！',
    runes: [
      { id: 'sr_sn_r1', name: '高压电网', unlockSkillLvl: 5, desc: '转为闪电电网束缚，范围+35%', elementOverride: 'lightning', radiusMult: 1.35, dmgMult: 1.2 },
      { id: 'sr_sn_r2', name: '噬魂荆棘', unlockSkillLvl: 12, desc: '伤害+40%并降低冷却20%', cdMult: 0.8, dmgMult: 1.4 },
      { id: 'sr_sn_r3', name: '深渊绞索', unlockSkillLvl: 20, desc: '转为混沌绞杀网，伤害+65%', elementOverride: 'chaos', dmgMult: 1.65 }
    ]
  },
  {
    id: 'sr_windwalk',
    classId: 'ranger',
    name: '疾风暗影步',
    unlockCharLvl: 36,
    icon: ASSET_MANIFEST.skills.sr_windwalk,
    element: 'physical',
    behavior: 'aura_buff',
    baseCost: 15,
    cooldown: 12,
    weaponRatio: 1.1,
    aoeRadius: 120,
    duration: 9,
    generatesResource: 40,
    desc: '化身疾风残影 9 秒：立即回复 40 能量，移动速度+35%、闪避与攻速大幅飙升！',
    runes: [
      { id: 'sr_ww_r1', name: '治愈之风', unlockSkillLvl: 5, desc: '开启瞬间恢复 22% 最大生命', specialTag: 'heal_on_cast' },
      { id: 'sr_ww_r2', name: '暗影帷幕', unlockSkillLvl: 12, desc: '同时获得相当于25%最大生命的闪避护盾', specialTag: 'grant_shield' },
      { id: 'sr_ww_r3', name: '死神疾行', unlockSkillLvl: 20, desc: '冷却缩短30%，开启爆发伤害翻倍', cdMult: 0.7, dmgMult: 2.0 }
    ]
  },
  {
    id: 'sr_clones',
    classId: 'ranger',
    name: '幻影箭阵',
    unlockCharLvl: 44,
    icon: ASSET_MANIFEST.skills.sr_clones,
    element: 'chaos',
    behavior: 'ult_transform',
    baseCost: 0,
    cooldown: 22,
    weaponRatio: 3.3,
    aoeRadius: 180,
    duration: 12,
    generatesResource: 80,
    desc: '【终极奥义】召唤暗影镜像协同作战 12 秒！开启瞬间万箭齐发轰炸全屏，期间投射物数量+2、总伤害+45%！',
    runes: [
      { id: 'sr_cln_r1', name: '瘟疫幻影', unlockSkillLvl: 5, desc: '爆发转为剧毒新星，伤害+40%', elementOverride: 'poison', dmgMult: 1.4 },
      { id: 'sr_cln_r2', name: '雷光分身', unlockSkillLvl: 12, desc: '转为闪电风暴且终极技冷却缩短25%', elementOverride: 'lightning', cdMult: 0.75, dmgMult: 1.35 },
      { id: 'sr_cln_r3', name: '无尽暗影', unlockSkillLvl: 20, desc: '爆发伤害+60%并附带暗影护盾', dmgMult: 1.6, specialTag: 'grant_shield' }
    ]
  }
];

export const SKILL_MAP: Record<string, SkillDef> = Object.fromEntries(ALL_SKILLS.map((s) => [s.id, s]));

// ============================================================================
// 92-NODE CONSTELLATION PASSIVE TALENT TREE (RADIAL STAR CHART)
// ============================================================================
function buildConstellationTree(): PassiveNodeDef[] {
  const nodes: PassiveNodeDef[] = [];

  // Origin node (unlocked by default or root anchor)
  nodes.push({
    id: 'core_origin',
    name: '余烬之心 (起点)',
    desc: '所有流派星盘的起始锚点：全属性 +5，最大生命 +25',
    x: 0,
    y: 0,
    tier: 'notable',
    sector: 'core',
    connections: ['core_vanguard_1', 'core_arcanist_1', 'core_ranger_1', 'core_life_1', 'core_res_1', 'core_speed_1'],
    grants: { allStats: 5, maxHp: 25 }
  });

  // Inner utility triad (3 nodes)
  const innerTriad: Omit<PassiveNodeDef, 'connections'>[] = [
    { id: 'core_life_1', name: '坚韧体魄', desc: '最大生命 +8%，每秒生命再生 +6', x: 0, y: -62, tier: 'minor', sector: 'core', grants: { incHp: 8, hpRegen: 6 } },
    { id: 'core_res_1', name: '以太抗御', desc: '全元素抗性 +10%', x: 54, y: 31, tier: 'minor', sector: 'core', grants: { allRes: 10 } },
    { id: 'core_speed_1', name: '迅捷律动', desc: '攻击与施法速度 +6%，移动速度 +5%', x: -54, y: 31, tier: 'minor', sector: 'core', grants: { atkSpeed: 6, castSpeed: 6, moveSpeed: 5 } }
  ];
  innerTriad.forEach((n) => nodes.push({ ...n, connections: ['core_origin'] }));

  // Helper to create 3 deep class sectors (29 nodes per sector x 3 = 87 + 4 = 91, plus 1 outer apex = 92 nodes!)
  const sectorConfigs: {
    sector: ClassId;
    baseAngleDeg: number;
    entryId: string;
    spokes: {
      namePrefix: string;
      angleOffset: number;
      minorGrants: Partial<Record<StatKey, number>>[];
      minorDescs: string[];
      notables: { name: string; desc: string; grants: Partial<Record<StatKey, number>> }[];
      keystone: { id: NonNullable<PassiveNodeDef['keystoneId']>; name: string; desc: string; grants: Partial<Record<StatKey, number>> };
    }[];
    bridgeKeystone: { id: NonNullable<PassiveNodeDef['keystoneId']>; name: string; desc: string; grants: Partial<Record<StatKey, number>>; angle: number };
  }[] = [
    {
      sector: 'vanguard',
      baseAngleDeg: 210, // Bottom-left crimson sector
      entryId: 'core_vanguard_1',
      spokes: [
        {
          namePrefix: '蛮力星轨',
          angleOffset: -28,
          minorGrants: [
            { str: 12, incPhys: 10 },
            { incMelee: 12, flatPhys: 5 },
            { atkSpeed: 8, str: 10 },
            { incPhys: 14, armorPen: 8 },
            { critChance: 4, critMult: 18 },
            { incArea: 14, areaRadius: 8 }
          ],
          minorDescs: [
            '力量 +12，物理伤害 +10%',
            '近战伤害 +12%，附加 5 物理点伤',
            '攻击速度 +8%，力量 +10',
            '物理伤害 +14%，护甲穿透 +8%',
            '暴击率 +4%，暴击伤害 +18%',
            '范围伤害 +14%，技能半径 +8%'
          ],
          notables: [
            { name: '碎颅重击', desc: '近战与物理伤害 +24%，压碎性打击 +8%', grants: { incMelee: 24, incPhys: 24, crushingBlow: 8 } },
            { name: '战争领主', desc: '力量 +25，攻击速度 +14%，对首领伤害 +20%', grants: { str: 25, atkSpeed: 14, bossDmg: 20 } }
          ],
          keystone: {
            id: 'blood_magic',
            name: '【基石】祭血术',
          desc: '魔力归零，技能改耗生命且不能致死。技能消耗降低40%，最大生命独立+35%，生命偷取+5%后翻倍，击中回血+18',
          grants: { costRed: 40, lifeSteal: 5, lifeOnHit: 18 }
          }
        },
        {
          namePrefix: '壁垒星轨',
          angleOffset: 0,
          minorGrants: [
            { incArmor: 14, maxHp: 35 },
            { incHp: 8, blockChance: 4 },
            { allRes: 8, armor: 80 },
            { thorns: 65, hpRegen: 12 },
            { incHp: 10, critReduction: 15 },
            { blockChance: 6, lifeOnHit: 12 }
          ],
          minorDescs: [
            '护甲 +14%，最大生命 +35',
            '最大生命 +8%，格挡率 +4%',
            '全元素抗性 +8%，护甲 +80',
            '荆棘反伤 +65，每秒回血 +12',
            '最大生命 +10%，受暴击伤害降低 15%',
            '格挡率 +6%，击中回血 +12'
          ],
          notables: [
            { name: '叹息铁壁', desc: '总护甲 +32%，全抗上限 +2%，格挡率 +10%', grants: { incArmor: 32, maxAllRes: 2, blockChance: 10 } },
            { name: '不灭血脉', desc: '最大生命 +20%，每秒生命再生 +30，药水效率 +25%', grants: { incHp: 20, hpRegen: 30, flaskEff: 25 } }
          ],
          keystone: {
            id: 'unwavering_stance',
            name: '【基石】泰坦磐石',
            desc: '免疫眩晕与冰冻，总护甲 +45%，最大抗性上限 +3%，荆棘反伤 +240',
            grants: { stunImmune: 1, freezeImmune: 1, incArmor: 45, maxAllRes: 3, thorns: 240 }
          }
        },
        {
          namePrefix: '血戮星轨',
          angleOffset: 28,
          minorGrants: [
            { incFire: 12, flatFire: 7 },
            { bleedChance: 12, incDot: 14 },
            { lifeSteal: 2, incPhys: 10 },
            { incFire: 15, elePen: 6 },
            { atkSpeed: 7, lifeOnKill: 22 },
            { doubleDmgChance: 6, str: 12 }
          ],
          minorDescs: [
            '火焰伤害 +12%，附加 7 火焰点伤',
            '流血几率 +12%，持续伤害 +14%',
            '生命偷取 +2%，物理伤害 +10%',
            '火焰伤害 +15%，元素穿透 +6%',
            '攻击速度 +7%，击杀回血 +22',
            '双倍伤害几率 +6%，力量 +12'
          ],
          notables: [
            { name: '熔炉血刃', desc: '火焰与物理伤害 +22%，击杀尸爆几率 +12%', grants: { incFire: 22, incPhys: 22, corpseExplode: 12 } },
            { name: '处决断头台', desc: '处决斩杀线 +10%，双倍伤害几率 +10%', grants: { cullThreshold: 10, doubleDmgChance: 10 } }
          ],
          keystone: {
            id: 'crimson_dance',
            name: '【基石】血色狂舞',
            desc: '攻击速度 +22%，双倍伤害几率 +15%，暴击时20%概率自动释放火焰新星',
            grants: { atkSpeed: 22, doubleDmgChance: 15, cocNova: 20 }
          }
        }
      ],
      bridgeKeystone: {
        id: 'iron_reflexes',
        name: '【基石】钢铁神经',
        desc: '将敏捷与机动转化为重装防御：护甲 +500，全元素抗性 +18%，移动速度不减反增 +12%',
        grants: { armor: 500, allRes: 18, moveSpeed: 12 },
        angle: 150
      }
    },
    {
      sector: 'arcanist',
      baseAngleDeg: 330, // Top-right sapphire sector
      entryId: 'core_arcanist_1',
      spokes: [
        {
          namePrefix: '元素星轨',
          angleOffset: -28,
          minorGrants: [
            { int: 12, incElemental: 11 },
            { incFire: 14, flatFire: 8 },
            { incCold: 14, freezeChance: 10 },
            { incLightning: 14, shockChance: 10 },
            { elePen: 7, castSpeed: 7 },
            { areaRadius: 10, incArea: 14 }
          ],
          minorDescs: [
            '智力 +12，全元素伤害 +11%',
            '火焰伤害 +14%，附加 8 火焰点伤',
            '冰霜伤害 +14%，冰冻几率 +10%',
            '闪电伤害 +14%，感电几率 +10%',
            '元素抗性穿透 +7%，施法速度 +7%',
            '技能范围 +10%，范围伤害 +14%'
          ],
          notables: [
            { name: '天灾织法者', desc: '全元素伤害 +28%，元素穿透 +12%', grants: { incElemental: 28, elePen: 12 } },
            { name: '星界博学', desc: '全技能等级 +1，智力 +24，施法速度 +12%', grants: { allSkills: 1, int: 24, castSpeed: 12 } }
          ],
          keystone: {
            id: 'elemental_equilibrium',
            name: '【基石】元素之相',
            desc: '火、冰、电命中使其余两系抗性降低35%，持续4秒。全元素伤害 +42%，元素穿透 +18%，暴击时25%概率触发冰雷新星',
            grants: { incElemental: 42, elePen: 18, cocNova: 25 }
          }
        },
        {
          namePrefix: '秘术星轨',
          angleOffset: 0,
          minorGrants: [
            { maxMp: 45, mpRegen: 8 },
            { cdr: 7, costRed: 8 },
            { castSpeed: 9, int: 10 },
            { spellBlock: 8, allRes: 8 },
            { incChaos: 15, flatChaos: 9 },
            { chainCount: 1 }
          ],
          minorDescs: [
            '最大魔力 +45，每秒回蓝 +8',
            '冷却缩减 +7%，能量消耗降低 8%',
            '施法速度 +9%，智力 +10',
            '法术格挡 +8%，全元素抗性 +8%',
            '混沌伤害 +15%，附加 9 混沌点伤',
            '连锁弹射次数 +1'
          ],
          notables: [
            { name: '奥术洪流', desc: '冷却缩减 +14%，能量消耗降低 15%，回蓝 +16/秒', grants: { cdr: 14, costRed: 15, mpRegen: 16 } },
            { name: '虚空先知', desc: '混沌伤害 +28%，混沌抗性 +25%，法术格挡 +12%', grants: { incChaos: 28, chaosRes: 25, spellBlock: 12 } }
          ],
          keystone: {
            id: 'echo_cast',
            name: '【基石】奥术回响',
            desc: '全技能等级 +2，施法速度 +24%，冷却缩减 +15%',
            grants: { allSkills: 2, castSpeed: 24, cdr: 15 }
          }
        },
        {
          namePrefix: '星辰星轨',
          angleOffset: 28,
          minorGrants: [
            { critChance: 5, int: 10 },
            { critMult: 22, castSpeed: 5 },
            { incMp: 14, maxHp: 30 },
            { manaOnKill: 12, magicFind: 18 },
            { bossDmg: 15, critChance: 4 },
            { cwdtNova: 20, incHp: 8 }
          ],
          minorDescs: [
            '暴击率 +5%，智力 +10',
            '暴击伤害 +22%，施法速度 +5%',
            '最大魔力 +14%，最大生命 +30',
            '击杀回蓝 +12，寻宝率 +18%',
            '对首领伤害 +15%，暴击率 +4%',
            '受伤时20%概率释放寒冰护体新星，生命 +8%'
          ],
          notables: [
            { name: '毁灭奇点', desc: '全局暴击率 +8%，暴击伤害 +38%', grants: { critChance: 8, critMult: 38 } },
            { name: '贪婪星象', desc: '寻宝率(MF) +45%，符文寻获率 +25%，金币获取 +40%', grants: { magicFind: 45, runeFind: 25, goldFind: 40 } }
          ],
          keystone: {
            id: 'arcane_battery',
            name: '【基石】奥术超载电池',
            desc: '最大魔力 +35%，全局所有伤害 +32%，魔力偷取 +3%',
            grants: { incMp: 35, incAllDmg: 32, manaSteal: 3 }
          }
        }
      ],
      bridgeKeystone: {
        id: 'glass_cannon',
        name: '【基石】禁忌玻璃大炮',
        desc: '全局所有伤害独立暴涨 +55%，暴击伤害 +45%，但最大生命 -15%',
        grants: { incAllDmg: 55, critMult: 45, incHp: -15 },
        angle: 270
      }
    },
    {
      sector: 'ranger',
      baseAngleDeg: 90, // Bottom-center / emerald sector
      entryId: 'core_ranger_1',
      spokes: [
        {
          namePrefix: '疾矢星轨',
          angleOffset: -28,
          minorGrants: [
            { dex: 12, incProj: 12 },
            { atkSpeed: 9, moveSpeed: 5 },
            { critChance: 5, dex: 10 },
            { critMult: 22, flatPhys: 6 },
            { armorPen: 10, incProj: 12 },
            { projCount: 1 }
          ],
          minorDescs: [
            '敏捷 +12，投射物伤害 +12%',
            '攻击速度 +9%，移动速度 +5%',
            '暴击率 +5%，敏捷 +10',
            '暴击伤害 +22%，附加 6 物理点伤',
            '护甲穿透 +10%，投射物伤害 +12%',
            '额外投射物数量 +1'
          ],
          notables: [
            { name: '穿云神射', desc: '投射物伤害 +28%，攻击速度 +15%，护甲穿透 +12%', grants: { incProj: 28, atkSpeed: 15, armorPen: 12 } },
            { name: '致命弹幕', desc: '额外投射物 +1，暴击率 +7%，暴击伤害 +28%', grants: { projCount: 1, critChance: 7, critMult: 28 } }
          ],
          keystone: {
            id: 'point_blank',
            name: '【基石】零点散弹大师',
            desc: '投射物近距最多增伤50%，远距最多减伤50%。额外投射物 +2，投射物伤害 +38%，连锁弹射 +1',
            grants: { projCount: 2, incProj: 38, chainCount: 1 }
          }
        },
        {
          namePrefix: '诡影星轨',
          angleOffset: 0,
          minorGrants: [
            { evasion: 110, moveSpeed: 6 },
            { spellBlock: 8, incHp: 8 },
            { dex: 14, flaskEff: 15 },
            { lifeOnHit: 12, lifeOnKill: 20 },
            { cdr: 8, costRed: 8 },
            { allRes: 10, evasion: 120 }
          ],
          minorDescs: [
            '闪避值 +110，移动速度 +6%',
            '法术格挡 +8%，最大生命 +8%',
            '敏捷 +14，药水恢复效率 +15%',
            '击中回血 +12，击杀回血 +20',
            '冷却缩减 +8%，消耗降低 8%',
            '全元素抗性 +10%，闪避值 +120'
          ],
          notables: [
            { name: '幻影迷踪', desc: '闪避值 +320，移动速度 +15%，法术格挡 +12%', grants: { evasion: 320, moveSpeed: 15, spellBlock: 12 } },
            { name: '暗影续航', desc: '生命偷取 +3.5%，击中回血 +22，最大生命 +15%', grants: { lifeSteal: 3.5, lifeOnHit: 22, incHp: 15 } }
          ],
          keystone: {
            id: 'lucky_crits',
            name: '【基石】命运幸运一击',
            desc: '全局暴击率 +14%，双倍伤害几率 +14%，寻宝率 +35%',
            grants: { critChance: 14, doubleDmgChance: 14, magicFind: 35 }
          }
        },
        {
          namePrefix: '瘟疫星轨',
          angleOffset: 28,
          minorGrants: [
            { incPoison: 15, flatPoison: 8 },
            { poisonChance: 14, incDot: 14 },
            { incChaos: 14, flatChaos: 7 },
            { cullThreshold: 5, bossDmg: 12 },
            { corpseExplode: 10, incArea: 12 },
            { atkSpeed: 8, runeFind: 15 }
          ],
          minorDescs: [
            '毒素伤害 +15%，附加 8 毒素点伤',
            '中毒几率 +14%，持续伤害 +14%',
            '混沌伤害 +14%，附加 7 混沌点伤',
            '处决斩杀线 +5%，对首领伤害 +12%',
            '击杀尸爆几率 +10%，范围伤害 +12%',
            '攻击速度 +8%，符文掉落率 +15%'
          ],
          notables: [
            { name: '万毒之源', desc: '毒素与持续伤害 +32%，混沌抗性 +25%', grants: { incPoison: 32, incDot: 32, chaosRes: 25 } },
            { name: '巧匠机械师', desc: '全技能等级 +1，冷却缩减 +12%，攻击速度 +12%', grants: { allSkills: 1, cdr: 12, atkSpeed: 12 } }
          ],
          keystone: {
            id: 'plague_bearer',
            name: '【基石】天灾瘟疫使者',
            desc: '毒素与混沌伤害 +45%，击杀尸爆几率 +25%，处决斩杀线 +10%',
            grants: { incPoison: 45, incChaos: 45, corpseExplode: 25, cullThreshold: 10 }
          }
        }
      ],
      bridgeKeystone: {
        id: 'ancestral_bond',
        name: '【基石】深渊秘宝猎人',
        desc: '寻宝率(MF) +85%，符文寻获率 +45%，金币获取 +80%，移动速度 +18%',
        grants: { magicFind: 85, runeFind: 45, goldFind: 80, moveSpeed: 18 },
        angle: 30
      }
    }
  ];

  for (const sc of sectorConfigs) {
    const rad0 = (sc.baseAngleDeg * Math.PI) / 180;
    const entryNode: PassiveNodeDef = {
      id: sc.entryId,
      name: sc.sector === 'vanguard' ? '战士星门' : sc.sector === 'arcanist' ? '秘法星门' : '游侠星门',
      desc:
        sc.sector === 'vanguard'
          ? '力量 +15，最大生命 +40，物理伤害 +12%'
          : sc.sector === 'arcanist'
            ? '智力 +15，最大魔力 +45，全元素伤害 +12%'
            : '敏捷 +15，攻击速度 +8%，投射物伤害 +12%',
      x: Math.round(Math.cos(rad0) * 85),
      y: Math.round(Math.sin(rad0) * 85),
      tier: 'notable',
      sector: sc.sector,
      connections: ['core_origin'],
      grants:
        sc.sector === 'vanguard'
          ? { str: 15, maxHp: 40, incPhys: 12 }
          : sc.sector === 'arcanist'
            ? { int: 15, maxMp: 45, incElemental: 12 }
            : { dex: 15, atkSpeed: 8, incProj: 12 }
    };
    nodes.push(entryNode);

    const midRingIds: string[] = [];
    const outerRingIds: string[] = [];

    sc.spokes.forEach((spoke, sIdx) => {
      const ang = ((sc.baseAngleDeg + spoke.angleOffset) * Math.PI) / 180;
      let prevId = sc.entryId;

      // Build 8 radial steps per spoke: minor1 -> minor2 -> notable1 -> minor3 -> minor4 -> notable2 -> minor5 -> minor6 -> keystone
      // Wait: 6 minors + 2 notables + 1 keystone = 9 nodes per spoke * 3 spokes = 27 + 1 entry + 1 bridge = 29 nodes per sector!
      const steps: {
        id: string;
        name: string;
        desc: string;
        tier: PassiveNodeDef['tier'];
        dist: number;
        grants: Partial<Record<StatKey, number>>;
        keystoneId?: PassiveNodeDef['keystoneId'];
      }[] = [
        { id: `${sc.sector}_s${sIdx}_m1`, name: `${spoke.namePrefix} I`, desc: spoke.minorDescs[0], tier: 'minor', dist: 132, grants: spoke.minorGrants[0] },
        { id: `${sc.sector}_s${sIdx}_m2`, name: `${spoke.namePrefix} II`, desc: spoke.minorDescs[1], tier: 'minor', dist: 175, grants: spoke.minorGrants[1] },
        { id: `${sc.sector}_s${sIdx}_n1`, name: spoke.notables[0].name, desc: spoke.notables[0].desc, tier: 'notable', dist: 222, grants: spoke.notables[0].grants },
        { id: `${sc.sector}_s${sIdx}_m3`, name: `${spoke.namePrefix} III`, desc: spoke.minorDescs[2], tier: 'minor', dist: 265, grants: spoke.minorGrants[2] },
        { id: `${sc.sector}_s${sIdx}_m4`, name: `${spoke.namePrefix} IV`, desc: spoke.minorDescs[3], tier: 'minor', dist: 306, grants: spoke.minorGrants[3] },
        { id: `${sc.sector}_s${sIdx}_n2`, name: spoke.notables[1].name, desc: spoke.notables[1].desc, tier: 'notable', dist: 350, grants: spoke.notables[1].grants },
        { id: `${sc.sector}_s${sIdx}_m5`, name: `${spoke.namePrefix} V`, desc: spoke.minorDescs[4], tier: 'minor', dist: 386, grants: spoke.minorGrants[4] },
        { id: `${sc.sector}_s${sIdx}_m6`, name: `${spoke.namePrefix} VI`, desc: spoke.minorDescs[5], tier: 'minor', dist: 422, grants: spoke.minorGrants[5] },
        {
          id: `${sc.sector}_s${sIdx}_ks`,
          name: spoke.keystone.name,
          desc: spoke.keystone.desc,
          tier: 'keystone',
          dist: 468,
          grants: spoke.keystone.grants,
          keystoneId: spoke.keystone.id
        }
      ];

      for (const st of steps) {
        const wobble = st.tier === 'minor' ? (sIdx - 1) * 0.018 : 0;
        const nx = Math.round(Math.cos(ang + wobble) * st.dist);
        const ny = Math.round(Math.sin(ang + wobble) * st.dist);
        nodes.push({
          id: st.id,
          name: st.name,
          desc: st.desc,
          x: nx,
          y: ny,
          tier: st.tier,
          sector: sc.sector,
          connections: [prevId],
          grants: st.grants,
          keystoneId: st.keystoneId
        });
        prevId = st.id;
        if (st.id.endsWith('_n1')) midRingIds.push(st.id);
        if (st.id.endsWith('_n2')) outerRingIds.push(st.id);
      }
    });

    // Cross-link mid notables & outer notables within sector for flexible pathing
    if (midRingIds.length === 3) {
      const nA = nodes.find((n) => n.id === midRingIds[0])!;
      const nB = nodes.find((n) => n.id === midRingIds[1])!;
      const nC = nodes.find((n) => n.id === midRingIds[2])!;
      nA.connections.push(nB.id);
      nB.connections.push(nC.id);
    }
    if (outerRingIds.length === 3) {
      const oA = nodes.find((n) => n.id === outerRingIds[0])!;
      const oB = nodes.find((n) => n.id === outerRingIds[1])!;
      const oC = nodes.find((n) => n.id === outerRingIds[2])!;
      oA.connections.push(oB.id);
      oB.connections.push(oC.id);
    }

    // Add outer bridge keystone between class sectors
    const bAng = (sc.bridgeKeystone.angle * Math.PI) / 180;
    nodes.push({
      id: `${sc.sector}_bridge_ks`,
      name: sc.bridgeKeystone.name,
      desc: sc.bridgeKeystone.desc,
      x: Math.round(Math.cos(bAng) * 320),
      y: Math.round(Math.sin(bAng) * 320),
      tier: 'keystone',
      sector: sc.sector,
      connections: [midRingIds[0]],
      grants: sc.bridgeKeystone.grants,
      keystoneId: sc.bridgeKeystone.id
    });
  }

  // Ensure bidirectional adjacency so any connected node can traverse either direction!
  const map = new Map(nodes.map((n) => [n.id, n]));
  for (const n of nodes) {
    for (const cid of n.connections) {
      const peer = map.get(cid);
      if (peer && !peer.connections.includes(n.id)) {
        peer.connections.push(n.id);
      }
    }
  }

  return nodes;
}

export const PASSIVE_TREE: PassiveNodeDef[] = buildConstellationTree();
export const PASSIVE_MAP: Record<string, PassiveNodeDef> = Object.fromEntries(PASSIVE_TREE.map((n) => [n.id, n]));
