export type ClassId = 'vanguard' | 'arcanist' | 'ranger';

export type AscendancyId =
  | 'berserker'
  | 'juggernaut'
  | 'elementalist'
  | 'occultist'
  | 'deadeye'
  | 'trickster';

export type DifficultyId = 'normal' | 'nightmare' | 'hell';

export type BiomeId = 'town' | 'crypt' | 'fungal' | 'magma' | 'glacier' | 'void';

export type EquipSlot =
  | 'mainHand'
  | 'offHand'
  | 'helm'
  | 'armor'
  | 'belt'
  | 'gloves'
  | 'boots'
  | 'amulet'
  | 'ringLeft'
  | 'ringRight';

export type ItemRarity = 'common' | 'magic' | 'rare' | 'set' | 'legendary' | 'runeword';

export type WeaponCategory = 'sword' | 'axe' | 'dagger' | 'bow' | 'staff' | 'scythe' | 'spear';

export type ElementType = 'physical' | 'fire' | 'cold' | 'lightning' | 'poison' | 'chaos';

export type CurrencyId =
  | 'transmute'
  | 'augment'
  | 'regal'
  | 'chaos'
  | 'exalt'
  | 'divine'
  | 'vaal'
  | 'dust';

export type ApostleKeyId = 'famine' | 'pestilence' | 'war' | 'death';

export type StatKey =
  | 'flatPhys'
  | 'flatFire'
  | 'flatCold'
  | 'flatLightning'
  | 'flatPoison'
  | 'flatChaos'
  | 'incPhys'
  | 'incFire'
  | 'incCold'
  | 'incLightning'
  | 'incPoison'
  | 'incChaos'
  | 'incElemental'
  | 'incMelee'
  | 'incProj'
  | 'incArea'
  | 'incDot'
  | 'incAllDmg'
  | 'str'
  | 'dex'
  | 'int'
  | 'allStats'
  | 'atkSpeed'
  | 'castSpeed'
  | 'critChance'
  | 'critMult'
  | 'cdr'
  | 'costRed'
  | 'projCount'
  | 'chainCount'
  | 'areaRadius'
  | 'allSkills'
  | 'armorPen'
  | 'elePen'
  | 'doubleDmgChance'
  | 'cullThreshold'
  | 'bossDmg'
  | 'crushingBlow'
  | 'bleedChance'
  | 'freezeChance'
  | 'shockChance'
  | 'poisonChance'
  | 'maxHp'
  | 'incHp'
  | 'maxMp'
  | 'incMp'
  | 'armor'
  | 'incArmor'
  | 'evasion'
  | 'blockChance'
  | 'spellBlock'
  | 'fireRes'
  | 'coldRes'
  | 'lightRes'
  | 'chaosRes'
  | 'allRes'
  | 'maxAllRes'
  | 'lifeOnHit'
  | 'lifeSteal'
  | 'manaSteal'
  | 'hpRegen'
  | 'mpRegen'
  | 'lifeOnKill'
  | 'manaOnKill'
  | 'moveSpeed'
  | 'flaskEff'
  | 'thorns'
  | 'magicFind'
  | 'goldFind'
  | 'runeFind'
  | 'corpseExplode'
  | 'cocNova'
  | 'cwdtNova'
  | 'critReduction'
  | 'stunImmune'
  | 'freezeImmune';

export interface RolledAffix {
  affixId: string;
  name: string;
  isPrefix: boolean;
  tier: number; // 0 (T0 Abyssal) .. 7 (T7 Basic)
  stat: StatKey;
  value: number;
  min: number;
  max: number;
  locked?: boolean;
}

export interface SocketContent {
  kind: 'rune' | 'gem';
  id: string; // e.g. 'rune_01' .. 'rune_24' or 'gem_ruby_3'
  name: string;
  icon: string;
  stat: StatKey;
  value: number;
  runeNumber?: number;
}

export interface EquipmentItem {
  uid: string;
  baseId: string;
  name: string;
  baseName: string;
  slot: EquipSlot;
  weaponCategory?: WeaponCategory;
  rarity: ItemRarity;
  iLvl: number;
  reqLvl: number;
  icon: string;
  temperLevel: number; // +0 .. +15
  baseWeaponMin?: number;
  baseWeaponMax?: number;
  baseAttackRate?: number;
  baseArmor?: number;
  implicit?: { stat: StatKey; value: number; label: string };
  affixes: RolledAffix[];
  maxSockets: number;
  sockets: (SocketContent | null)[];
  setId?: string;
  setName?: string;
  uniqueId?: string;
  uniquePowerText?: string;
  runewordId?: string;
  runewordWord?: string;
  corrupted?: boolean;
  corruptImplicit?: { stat: StatKey; value: number; label: string };
  locked?: boolean;
  // Map stone extras when item is an Abyssal Map (stored separately in mapStash or inventory)
  isMapStone?: boolean;
  mapTier?: number; // 1..16
  mapBiome?: BiomeId;
  mapQuantBonus?: number;
  mapRarityBonus?: number;
  mapMonsterDmg?: number;
  mapMonsterHp?: number;
}

export interface SkillRuneDef {
  id: string;
  name: string;
  unlockSkillLvl: number; // 5, 12, 20
  desc: string;
  elementOverride?: ElementType;
  projBonus?: number;
  radiusMult?: number;
  dmgMult?: number;
  cdMult?: number;
  costMult?: number;
  specialTag?: string;
}

export interface SkillDef {
  id: string;
  classId: ClassId;
  name: string;
  unlockCharLvl: number;
  icon: string;
  element: ElementType;
  behavior:
    | 'melee_arc'
    | 'spin_channel'
    | 'slam_aoe'
    | 'dash_hit'
    | 'projectile'
    | 'chain_arc'
    | 'self_nova'
    | 'target_rain'
    | 'beam_ray'
    | 'summon_totem'
    | 'blackhole_pull'
    | 'aura_buff'
    | 'ult_transform';
  baseCost: number;
  cooldown: number; // seconds
  weaponRatio: number; // e.g. 1.35 = 135% weapon damage
  hitCount?: number;
  projCount?: number;
  pierce?: number;
  aoeRadius?: number;
  duration?: number;
  generatesResource?: number;
  desc: string;
  runes: [SkillRuneDef, SkillRuneDef, SkillRuneDef];
}

export interface PassiveNodeDef {
  id: string;
  name: string;
  desc: string;
  x: number; // -420 .. +420 canvas coordinate on constellation board
  y: number;
  tier: 'minor' | 'notable' | 'keystone';
  sector: 'core' | ClassId;
  connections: string[];
  grants: Partial<Record<StatKey, number>>;
  keystoneId?:
    | 'blood_magic'
    | 'elemental_equilibrium'
    | 'point_blank'
    | 'iron_reflexes'
    | 'arcane_battery'
    | 'crimson_dance'
    | 'glass_cannon'
    | 'unwavering_stance'
    | 'echo_cast'
    | 'plague_bearer'
    | 'ancestral_bond'
    | 'lucky_crits';
}

export interface ComputedStats {
  level: number;
  maxHp: number;
  maxMp: number;
  weaponMin: number;
  weaponMax: number;
  attackRate: number;
  str: number;
  dex: number;
  int: number;
  armor: number;
  armorDR: number; // against same-level enemy preview
  evasion: number;
  evadeChance: number;
  blockChance: number;
  spellBlock: number;
  critChance: number;
  critMult: number;
  atkSpeedMult: number;
  castSpeedMult: number;
  moveSpeedMult: number;
  cdr: number;
  costRed: number;
  fireRes: number;
  coldRes: number;
  lightRes: number;
  chaosRes: number;
  maxResCap: number;
  lifeOnHit: number;
  lifeSteal: number;
  manaSteal: number;
  hpRegen: number;
  mpRegen: number;
  lifeOnKill: number;
  manaOnKill: number;
  magicFind: number;
  goldFind: number;
  runeFind: number;
  projCountBonus: number;
  chainCountBonus: number;
  areaRadiusMult: number;
  allSkillsBonus: number;
  armorPen: number;
  elePen: number;
  doubleDmgChance: number;
  cullThreshold: number;
  bossDmg: number;
  crushingBlow: number;
  thorns: number;
  corpseExplode: number;
  cocNova: number;
  cwdtNova: number;
  flaskEff: number;
  stunImmune: boolean;
  freezeImmune: boolean;
  sheetDps: number;
  rawMap: Record<StatKey, number>;
  activeSetBonuses: { setId: string; setName: string; pieces: number; active2: boolean; active4: boolean }[];
  activeUniqueIds: Set<string>;
  activeRunewordIds: Set<string>;
  activeKeystones: Set<string>;
}

export type Sigil = 'ember' | 'frost' | 'thorn';
export interface ContractPeriod {
  counters?: Record<string,number>;
  offers?: string[];
  swaps?: number;
  milestones?: number[];
  key: number;
  kills: number;
  bosses: number;
  salvaged: number;
  rituals: number;
  claimed: string[];
}
export interface BellProgress {
  scene:number;
  step:number;
  vow?:'fire'|'mercy';
  memories:number;
  flawless?:boolean;
  hunts?:number;
}
export interface CharacterSave {
  bell?:BellProgress;
  school?:string;
  towerBest?: number;
  badges?: number;
  sigils?: Record<Sigil, number>;
  contracts?: { day: ContractPeriod; week: ContractPeriod };
  uncollected?: EquipmentItem[];
  trainingStep?: number;
  trainingReward?: boolean;
  id: string;
  name: string;
  classId: ClassId;
  ascendancy: AscendancyId | null;
  hardcore: boolean;
  dead?: boolean;
  level: number;
  xp: number;
  gold: number;
  playTimeSec: number;
  kills: number;
  bossKills: number;
  pityCounter: number;
  statPoints: number;
  allocatedStr: number;
  allocatedDex: number;
  allocatedInt: number;
  skillPoints: number;
  skillLevels: Record<string, number>;
  selectedSkillRunes: Record<string, string>; // skillId -> runeId
  hotbar: [string, string, string, string, string, string]; // LMB, RMB, 1, 2, 3, 4
  passivePoints: number;
  allocatedPassives: string[];
  equipment: Partial<Record<EquipSlot, EquipmentItem>>;
  inventory: EquipmentItem[];
  socketablesBag: SocketContent[];
  highestDifficulty: DifficultyId;
  unlockedFloorByDiff: Record<DifficultyId, number>; // 1..25 per difficulty (75 total floors!)
  highestAtlasTier: number; // 0..16 (0 = locked until Hell Floor 25 cleared)
  pinnacleCleared: boolean;
}

export interface AccountSaveState {
  version: number;
  activeCharId: string;
  characters: CharacterSave[];
  sharedStash: EquipmentItem[];
  sharedSocketables: SocketContent[];
  currencies: Record<CurrencyId, number>;
  apostleKeys: Record<ApostleKeyId, number>;
  discoveredUniques: string[];
  discoveredRunewords: string[];
  soundEnabled: boolean;
  musicEnabled: boolean;
  autoLootMagic: boolean;
}
