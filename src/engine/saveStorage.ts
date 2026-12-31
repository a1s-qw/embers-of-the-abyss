import { CLASS_META } from '../data/skillsData';
import { generateEquipment } from '../data/affixesAndLoot';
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
    forceSlot: 'mainHand'
  });
  // Ensure matching weapon category for class starter
  if (classId === 'vanguard') starterWeapon.weaponCategory = 'sword';
  if (classId === 'arcanist') starterWeapon.weaponCategory = 'staff';
  if (classId === 'ranger') starterWeapon.weaponCategory = 'bow';
  starterWeapon.baseId = starterWeaponSlot;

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

export function loadAccountState(): AccountSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultAccountState();
    const parsed = JSON.parse(raw) as AccountSaveState;
    if (!parsed || !Array.isArray(parsed.characters) || parsed.characters.length === 0) {
      return createDefaultAccountState();
    }
    return parsed;
  } catch {
    return createDefaultAccountState();
  }
}

export function saveAccountState(state: AccountSaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota warnings silently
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
    if (!parsed || !Array.isArray(parsed.characters) || parsed.characters.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}
