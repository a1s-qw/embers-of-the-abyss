import { weapon, adapt, ranged } from './weapons';
import { ASCENDANCIES, CLASS_META, PASSIVE_MAP, SKILL_MAP } from '../data/skillsData';
import { evaluateRuneword, ITEM_SETS } from '../data/affixesAndLoot';
import { getDifficultyPenalty } from '../data/monstersAndProgression';
import { ElementType, CharacterSave, ComputedStats, DifficultyId, EquipSlot, EquipmentItem, StatKey } from '../types/game';

const ALL_STAT_KEYS: StatKey[] = [
  'flatPhys', 'flatFire', 'flatCold', 'flatLightning', 'flatPoison', 'flatChaos',
  'incPhys', 'incFire', 'incCold', 'incLightning', 'incPoison', 'incChaos', 'incElemental',
  'incMelee', 'incProj', 'incArea', 'incDot', 'incAllDmg',
  'str', 'dex', 'int', 'allStats',
  'atkSpeed', 'castSpeed', 'critChance', 'critMult', 'cdr', 'costRed',
  'projCount', 'chainCount', 'areaRadius', 'allSkills',
  'armorPen', 'elePen', 'doubleDmgChance', 'cullThreshold', 'bossDmg', 'crushingBlow',
  'bleedChance', 'freezeChance', 'shockChance', 'poisonChance',
  'maxHp', 'incHp', 'maxMp', 'incMp', 'armor', 'incArmor', 'evasion',
  'blockChance', 'spellBlock', 'fireRes', 'coldRes', 'lightRes', 'chaosRes', 'allRes', 'maxAllRes',
  'lifeOnHit', 'lifeSteal', 'manaSteal', 'hpRegen', 'mpRegen', 'lifeOnKill', 'manaOnKill',
  'moveSpeed', 'flaskEff', 'thorns', 'magicFind', 'goldFind', 'runeFind',
  'corpseExplode', 'cocNova', 'cwdtNova', 'critReduction', 'stunImmune', 'freezeImmune'
];

export function equipSlotFor(char: CharacterSave, item: EquipmentItem): EquipSlot {
  if (item.slot === 'ringLeft' || item.slot === 'ringRight') {
    if (!char.equipment[item.slot]) return item.slot;
    if (!char.equipment.ringLeft) return 'ringLeft';
    if (!char.equipment.ringRight) return 'ringRight';
  }
  return item.slot;
}

export function hasEnigma(char: CharacterSave): boolean {
  const armor = char.equipment.armor;
  return !!armor && evaluateRuneword(armor).runewordId === 'rw_enigma';
}

// Scale each flat addition with its own element. The skill determines the impact type.
export function scaledHit(raw: Record<StatKey, number>, weapon: number, element: ElementType,
  area: boolean, melee: boolean, projectile: boolean): number {
  const generic = 100 + raw.incAllDmg + (area ? raw.incArea : 0) +
    (melee ? raw.incMelee : 0) + (projectile ? raw.incProj : 0);
  const factors = {
    physical: generic + raw.incPhys,
    fire: generic + raw.incFire + raw.incElemental,
    cold: generic + raw.incCold + raw.incElemental,
    lightning: generic + raw.incLightning + raw.incElemental,
    poison: generic + raw.incPoison,
    chaos: generic + raw.incChaos
  };
  return (weapon * factors[element] + raw.flatPhys * factors.physical +
    raw.flatFire * factors.fire + raw.flatCold * factors.cold +
    raw.flatLightning * factors.lightning + raw.flatPoison * factors.poison +
    raw.flatChaos * factors.chaos) / 100;
}

export function computeCharacterStats(
  char: CharacterSave,
  difficulty: DifficultyId,
  activeBuffs?: { bloodrage?: boolean; frenzy?: boolean; fortune?: boolean; warcry?: boolean; manashield?: boolean; windwalk?: boolean; ult?: boolean },
  equipmentOverride?: Partial<Record<EquipSlot, EquipmentItem>>
): ComputedStats {
  const raw = Object.fromEntries(ALL_STAT_KEYS.map((k) => [k, 0])) as Record<StatKey, number>;
  const meta = CLASS_META[char.classId];
  const lvl = char.level;

  // 1. Base class + Level growth + Manual attribute points
  raw.maxHp += Math.round(meta.baseStats.hp + (lvl - 1) * meta.growthPerLvl.hp);
  raw.maxMp += Math.round(meta.baseStats.mp + (lvl - 1) * meta.growthPerLvl.mp);
  raw.str += Math.round(meta.baseStats.str + (lvl - 1) * meta.growthPerLvl.str) + char.allocatedStr;
  raw.dex += Math.round(meta.baseStats.dex + (lvl - 1) * meta.growthPerLvl.dex) + char.allocatedDex;
  raw.int += Math.round(meta.baseStats.int + (lvl - 1) * meta.growthPerLvl.int) + char.allocatedInt;
  raw.armor += meta.baseStats.armor + (lvl - 1) * 6;
  raw.hpRegen += 2 + Math.floor(lvl * 0.4);
  raw.mpRegen += char.classId === 'vanguard' ? 0 : char.classId === 'ranger' ? 14 : 7 + Math.floor(lvl * 0.25);

  // 2. Constellation Passive Tree + Keystones
  const activeKeystones = new Set<string>();
  for (const nodeId of new Set(char.allocatedPassives)) {
    const node = PASSIVE_MAP[nodeId];
    if (!node) continue;
    if (node.keystoneId) activeKeystones.add(node.keystoneId);
    for (const [k, v] of Object.entries(node.grants)) {
      raw[k as StatKey] += v ?? 0;
    }
  }

  // 3. Ascendancy Mastery
  if (char.ascendancy) {
    const asc = ASCENDANCIES.find((a) => a.id === char.ascendancy);
    if (asc) {
      for (const [k, v] of Object.entries(asc.bonuses)) {
        raw[k as StatKey] += v ?? 0;
      }
    }
  }

  // 4. Equipment (10 slots) + Tempering (+7% per temper level) + Sockets + Sets + Uniques + Runewords
  const equip = equipmentOverride ?? char.equipment;
  let weaponMin = 6 + Math.floor(lvl * 1.4);
  let weaponMax = 11 + Math.floor(lvl * 2.1);
  let attackRate = 1.25;

  const setPieceCounts = new Map<string, number>();
  const activeUniqueIds = new Set<string>();
  const activeRunewordIds = new Set<string>();

  for (const equipped of Object.values(equip)) {
    if (!equipped) continue;
    const item = evaluateRuneword(equipped);
    const temperMult = 1 + item.temperLevel * 0.07;

    if (item.slot === 'mainHand' && item.baseWeaponMin && item.baseWeaponMax) {
      weaponMin = Math.round(item.baseWeaponMin * temperMult);
      weaponMax = Math.round(item.baseWeaponMax * temperMult);
      attackRate = item.baseAttackRate ?? 1.25;
    }
    if (item.baseArmor) {
      raw.armor += Math.round(item.baseArmor * temperMult);
    }
    if (item.implicit) {
      raw[item.implicit.stat] += item.implicit.value;
    }
    if (item.corruptImplicit) {
      raw[item.corruptImplicit.stat] += item.corruptImplicit.value;
    }
    for (const af of item.affixes) {
      raw[af.stat] += af.value;
    }
    for (const sock of item.sockets) {
      if (sock) {
        raw[sock.stat] += sock.value;
      }
    }
    if (item.setId) {
      setPieceCounts.set(item.setId, (setPieceCounts.get(item.setId) ?? 0) + 1);
    }
    if (item.uniqueId) activeUniqueIds.add(item.uniqueId);
    if (item.runewordId) activeRunewordIds.add(item.runewordId);
  }

  // 5. Evaluate 2-piece & 4-piece Set Bonuses
  const activeSetBonuses: ComputedStats['activeSetBonuses'] = [];
  for (const [setId, count] of setPieceCounts.entries()) {
    const def = ITEM_SETS.find((s) => s.id === setId);
    if (!def) continue;
    const active2 = count >= 2;
    const active4 = count >= 4;
    if (active2) {
      for (const [k, v] of Object.entries(def.bonus2)) raw[k as StatKey] += v ?? 0;
    }
    if (active4) {
      for (const [k, v] of Object.entries(def.bonus4)) raw[k as StatKey] += v ?? 0;
    }
    activeSetBonuses.push({ setId, setName: def.name, pieces: count, active2, active4 });
  }

  // 6. Active temporary combat / shrine buffs
  if (activeBuffs?.bloodrage) {
    raw.atkSpeed += 35;
    raw.moveSpeed += 25;
    raw.lifeSteal += 5;
  }
  if (activeBuffs?.frenzy) {
    raw.atkSpeed += 35;
    raw.castSpeed += 35;
    raw.cdr += 35;
    raw.moveSpeed += 30;
  }
  if (activeBuffs?.fortune) {
    raw.magicFind += 150;
    raw.goldFind += 150;
  }
  if (activeBuffs?.warcry) {
    raw.incArmor += 30;
    raw.incAllDmg += 30;
  }
  if (activeBuffs?.manashield) {
    raw.castSpeed += 25;
    raw.allRes += 25;
  }
  if (activeBuffs?.windwalk) {
    raw.moveSpeed += 35;
    raw.atkSpeed += 28;
    raw.evasion += 380;
  }
  if (activeBuffs?.ult) {
    raw.incAllDmg += char.classId === 'arcanist' ? 50 : 45;
    raw.cdr += char.classId === 'arcanist' ? 40 : 35;
    if (char.classId === 'vanguard') raw.freezeImmune = raw.stunImmune = 1;
    raw.atkSpeed += 25;
    raw.castSpeed += 25;
    if (char.classId === 'ranger') raw.projCount += 2;
  }

  // 7. Derived Stats & Multi-Bucket Damage Math
  const str = raw.str + raw.allStats;
  const dex = raw.dex + raw.allStats;
  const int = raw.int + raw.allStats;

  const bloodMagic = activeKeystones.has('blood_magic');
  const maxHp = Math.max(50, Math.round((raw.maxHp + str * 2.2) *
    (1 + raw.incHp / 100) * (bloodMagic ? 1.35 : 1)));
  const maxMp = bloodMagic ? 0 : Math.max(40, Math.round(
    (raw.maxMp + (char.classId === 'vanguard' ? 0 : int * 2)) * (1 + raw.incMp / 100)));

  const armor = Math.max(0, Math.round((raw.armor + str * 1.2) * (1 + raw.incArmor / 100)));
  // Juggernaut ascendancy passive: +1.5% all dmg per 100 armor!
  if (char.ascendancy === 'juggernaut') {
    raw.incAllDmg += Math.floor(armor / 100) * 1.5;
  }

  // Hyperbolic Armor DR: Armor / (Armor + 50 * EnemyLevel) -> linear EHP scaling, never reaches 100% immunity!
  const armorDR = armor / (armor + 50 * Math.max(1, lvl));

  const evasion = Math.max(0, Math.round(raw.evasion + dex * 2.4));
  const evadeChance = Math.min(0.6, evasion / (evasion + 65 * Math.max(1, lvl)));

  const blockChance = Math.min(75, raw.blockChance) / 100;
  const spellBlock = Math.min(75, raw.spellBlock) / 100;

  const critChance = Math.min(95, Math.max(5, 5 + raw.critChance + dex * 0.04)) / 100;
  const critMult = (150 + raw.critMult) / 100;

  const atkSpeedMult = Math.max(0.5, 1 + (raw.atkSpeed + dex * 0.08) / 100);
  const castSpeedMult = Math.max(0.5, 1 + (raw.castSpeed + int * 0.08) / 100);
  const moveSpeedMult = Math.min(2.35, Math.max(0.7, 1 + raw.moveSpeed / 100));

  const cdr = Math.min(65, raw.cdr) / 100;
  const costRed = Math.min(75, raw.costRed) / 100;

  // Resistances with Difficulty penalty (-30% Nightmare, -60% Hell) and capped by 75% + maxAllRes (up to 90%)
  const diffPen = getDifficultyPenalty(difficulty).resPenalty;
  const maxResCap = Math.min(90, 75 + raw.maxAllRes);
  const fireRes = Math.min(maxResCap, raw.fireRes + raw.allRes + diffPen);
  const coldRes = Math.min(maxResCap, raw.coldRes + raw.allRes + diffPen);
  const lightRes = Math.min(maxResCap, raw.lightRes + raw.allRes + diffPen);
  const chaosRes = Math.min(maxResCap, raw.chaosRes + Math.floor(raw.allRes * 0.5) + diffPen);

  // A comparable single-hit baseline, using the class starter and no temporary target modifiers.
  const style = weapon(char,equip.mainHand);
  const melee = !ranged(style);
  const caster = style==='staff';
  const starter = adapt(SKILL_MAP[meta.defaultHotbar[0]],style);
  const base = scaledHit(raw, (weaponMin + weaponMax) / 2, starter.element, melee || style==='staff', melee, !melee);
  const attrBucket = 1 + Math.max(str, dex, int) * 0.0045;
  const critBucket = 1 + critChance * (critMult - 1);
  const dblBucket = 1 + Math.min(85, raw.doubleDmgChance) / 100;
  const speedFactor = attackRate * (caster ? castSpeedMult : atkSpeedMult);
  const sheetDps = Math.round(base * attrBucket * critBucket * dblBucket * speedFactor);

  return {
    level: lvl,
    maxHp,
    maxMp,
    weaponMin,
    weaponMax,
    attackRate,
    str,
    dex,
    int,
    armor,
    armorDR,
    evasion,
    evadeChance,
    blockChance,
    spellBlock,
    critChance,
    critMult,
    atkSpeedMult,
    castSpeedMult,
    moveSpeedMult,
    cdr,
    costRed,
    fireRes,
    coldRes,
    lightRes,
    chaosRes,
    maxResCap,
    lifeOnHit: raw.lifeOnHit,
    lifeSteal: raw.lifeSteal / 100 * (bloodMagic ? 2 : 1),
    manaSteal: raw.manaSteal / 100,
    hpRegen: raw.hpRegen,
    mpRegen: raw.mpRegen,
    lifeOnKill: raw.lifeOnKill,
    manaOnKill: raw.manaOnKill,
    magicFind: raw.magicFind,
    goldFind: raw.goldFind,
    runeFind: raw.runeFind,
    projCountBonus: raw.projCount,
    chainCountBonus: raw.chainCount,
    areaRadiusMult: 1 + raw.areaRadius / 100,
    allSkillsBonus: raw.allSkills,
    armorPen: Math.min(80, raw.armorPen) / 100,
    elePen: Math.min(80, raw.elePen) / 100,
    doubleDmgChance: Math.min(85, raw.doubleDmgChance) / 100,
    cullThreshold: Math.min(30, raw.cullThreshold) / 100,
    bossDmg: 1 + raw.bossDmg / 100,
    crushingBlow: Math.min(60, raw.crushingBlow) / 100,
    thorns: raw.thorns,
    corpseExplode: Math.min(85, raw.corpseExplode) / 100,
    cocNova: Math.min(85, raw.cocNova) / 100,
    cwdtNova: Math.min(85, raw.cwdtNova) / 100,
    flaskEff: 1 + raw.flaskEff / 100,
    stunImmune: raw.stunImmune > 0,
    freezeImmune: raw.freezeImmune > 0,
    sheetDps,
    rawMap: raw,
    activeSetBonuses,
    activeUniqueIds,
    activeRunewordIds,
    activeKeystones
  };
}

export function compareEquipDelta(
  char: CharacterSave,
  difficulty: DifficultyId,
  candidate: EquipmentItem,
  targetSlot?: EquipSlot
): { dpsDiff: number; ehpDiff: number } {
  const slot = targetSlot ?? equipSlotFor(char, candidate);
  const baseStats = computeCharacterStats(char, difficulty);
  const nextEquip = { ...char.equipment, [slot]: candidate };
  const nextStats = computeCharacterStats(char, difficulty, undefined, nextEquip);
  const baseEhp = Math.round(baseStats.maxHp / Math.max(0.15, 1 - baseStats.armorDR));
  const nextEhp = Math.round(nextStats.maxHp / Math.max(0.15, 1 - nextStats.armorDR));
  return {
    dpsDiff: nextStats.sheetDps - baseStats.sheetDps,
    ehpDiff: nextEhp - baseEhp
  };
}
