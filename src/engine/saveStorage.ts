import { CLASS_META } from '../data/skillsData';
import { evaluateRuneword, generateEquipment, STAT_LABELS } from '../data/affixesAndLoot';
import { AccountSaveState, CharacterSave, ClassId } from '../types/game';

const STORAGE_KEY = 'embers_of_the_abyss_save_v2';

export function createNewCharacter(name: string, classId: ClassId, hardcore = false): CharacterSave {
  const meta = CLASS_META[classId];
  const starterWeaponSlot = classId === 'vanguard' ? 'sw_1' : classId === 'arcanist' ? 'st_1' : 'bw_1';
  const starterWeapon = generateEquipment({
    iLvl: 1,
    classId,
    magicFind: 0,
    forceRarity: 'magic',
    forceSlot: 'mainHand',
    forceBaseId: starterWeaponSlot
  });


  const starterBoots = generateEquipment({
    iLvl: 1,
    classId,
    magicFind: 0,
    forceRarity: 'common',
    forceSlot: 'boots'
  });

  const skillLevels: Record<string, number> = {};
  skillLevels[meta.defaultHotbar[0]] = 1;

  return {
    id: `char_${Date.now().toString(36)}_${Math.floor(Math.random() * 9999)}`,
    name: name.trim() || meta.name,
    classId,
    ascendancy: null,
    hardcore,
    dead: false,
    level: 1,
    xp: 0,
    gold: 180,
    playTimeSec: 0,
    kills: 0,
    bossKills: 0,
    pityCounter: 0,
    statPoints: 0,
    allocatedStr: 0,
    allocatedDex: 0,
    allocatedInt: 0,
    skillPoints: 1,
    skillLevels,
    selectedSkillRunes: {},
    hotbar: [...meta.defaultHotbar] as [string, string, string, string, string, string],
    passivePoints: 1,
    allocatedPassives: ['core_origin'],
    equipment: {
      mainHand: starterWeapon,
      boots: starterBoots
    },
    inventory: [],
    socketablesBag: [],
    highestDifficulty: 'normal',
    unlockedFloorByDiff: {
      normal: 1,
      nightmare: 0,
      hell: 0
    },
    highestAtlasTier: 0,
    pinnacleCleared: false
  };
}

export function createDefaultAccountState(): AccountSaveState {
  const firstChar = createNewCharacter('亚瑟·灰烬行者', 'vanguard', false);
  return {
    version: 2,
    activeCharId: firstChar.id,
    characters: [firstChar],
    sharedStash: [],
    sharedSocketables: [],
    currencies: {
      dust: 35,
      transmute: 4,
      augment: 3,
      regal: 1,
      chaos: 1,
      exalt: 0,
      divine: 0,
      vaal: 0
    },
    apostleKeys: {
      famine: 0,
      pestilence: 0,
      war: 0,
      death: 0
    },
    discoveredUniques: [],
    discoveredRunewords: [],
    soundEnabled: true,
    musicEnabled: false,
    autoLootMagic: false
  };
}

export function readAccount(parsed: AccountSaveState): AccountSaveState | null {
  if (parsed?.version !== 2 || !Array.isArray(parsed.characters) || !parsed.characters.length ||
      !parsed.characters.some(c => c.id === parsed.activeCharId) ||
      !Array.isArray(parsed.sharedStash) || !Array.isArray(parsed.discoveredUniques) ||
      !Array.isArray(parsed.discoveredRunewords) || !parsed.currencies || !parsed.apostleKeys) return null;
  const normalize = (item: CharacterSave['inventory'][number]) => {
    if (!item?.uid || !Array.isArray(item.sockets) || !Array.isArray(item.affixes) ||
        !item.affixes.every(a => a && Object.hasOwn(STAT_LABELS, a.stat) && Number.isFinite(a.value))) {
      throw new Error('Invalid equipment');
    }
    if (item.uniqueId === 'u_reaper_toll') item.weaponCategory = 'scythe';
    return evaluateRuneword(item);
  };
  for (const c of parsed.characters) {
    if (!Object.hasOwn(CLASS_META, c.classId) || !Number.isInteger(c.level) || c.level < 1 || c.level > 100 ||
        !Array.isArray(c.hotbar) || c.hotbar.length !== 6 || !c.skillLevels || !c.selectedSkillRunes ||
        !Array.isArray(c.allocatedPassives) || !c.unlockedFloorByDiff || !Array.isArray(c.socketablesBag) ||
        !c.equipment || !Array.isArray(c.inventory)) return null;
    const b=c.bell;
    if(b&&(!Number.isInteger(b.scene)||b.scene< -1||b.scene>8||!Number.isInteger(b.step)||b.step<0||b.step>4||
        !Number.isInteger(b.memories)||b.memories<0||b.memories>127||(b.vow!==undefined&&!['fire','mercy'].includes(b.vow))||
        b.hunts!==undefined&&(!Number.isSafeInteger(b.hunts)||b.hunts<0)))return null;
    c.inventory = c.inventory.map(normalize);
    if (c.uncollected) c.uncollected = c.uncollected.map(normalize);
    if (c.sigils && !['ember','frost','thorn'].every(k=>Number.isSafeInteger(c.sigils?.[k as keyof typeof c.sigils]) && c.sigils![k as keyof typeof c.sigils]>=0)) return null;
    if ([c.badges,c.towerBest].some(n=>n!==undefined && (!Number.isSafeInteger(n)||n<0))) return null;
    if (c.contracts && ![c.contracts.day,c.contracts.week].every(p=>p && Array.isArray(p.claimed) &&
      (!p.counters || Object.values(p.counters).every(n=>Number.isSafeInteger(n)&&n>=0)) &&
      (!p.offers || (Array.isArray(p.offers)&&p.offers.length===6&&p.offers.every(x=>typeof x==='string'))) &&
      (!p.milestones || Array.isArray(p.milestones)) &&
      (p.swaps===undefined || (Number.isInteger(p.swaps)&&p.swaps>=0&&p.swaps<=2)) &&
      [p.key,p.kills,p.bosses,p.salvaged,p.rituals].every(n=>Number.isSafeInteger(n) && n>=0))) return null;
    c.equipment = Object.fromEntries(Object.entries(c.equipment).map(([k, v]) => [k, normalize(v)]));
  }
  parsed.sharedStash = parsed.sharedStash.map(normalize);
  return parsed;
}

export function loadAccountState(): AccountSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultAccountState();
    const parsed = JSON.parse(raw) as AccountSaveState;
    const checked = readAccount(parsed);
    if (checked) return checked;
    throw new Error('Invalid character data');
  } catch {
    // Keep the original bytes recoverable before the first autosave replaces a damaged save.
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) localStorage.setItem(STORAGE_KEY + '_recovery', raw);
    } catch {
      storageBlocked = true;
    }
    return createDefaultAccountState();
  }
}

let storageBlocked = false;
export function saveAccountState(state: AccountSaveState): boolean {
  if (storageBlocked) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportSaveCode(state: AccountSaveState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `ABYSS2:${btoa(binary)}`;
}

export function importSaveCode(code: string): AccountSaveState | null {
  try {
    const trimmed = code.trim();
    const b64 = trimmed.startsWith('ABYSS2:') ? trimmed.slice(7) : trimmed;
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as AccountSaveState;
    return readAccount(parsed);
  } catch {
    return null;
  }
}
