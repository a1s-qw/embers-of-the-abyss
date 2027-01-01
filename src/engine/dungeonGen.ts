import { BiomeId, DifficultyId } from '../types/game';

export type TileKind = 'void' | 'wall' | 'floor' | 'hazard';

export interface TorchLight {
  x: number; // world tile x
  y: number; // world tile y
  color: string;
  radius: number;
  phase: number;
}

export interface DungeonProp {
  id: string;
  kind:
    | 'vase'
    | 'crate'
    | 'chest'
    | 'cursed_chest'
    | 'shrine_blood'
    | 'shrine_frenzy'
    | 'shrine_vaal'
    | 'shrine_fortune'
    | 'portal_next'
    | 'portal_town'
    | 'npc_blacksmith'
    | 'npc_runemaster'
    | 'npc_gambler'
    | 'npc_stash'
    | 'npc_waypoint';
  x: number; // world pixel center x
  y: number; // world pixel center y
  hp: number;
  maxHp: number;
  opened: boolean;
  broken: boolean;
  breakAnimTime: number;
  label?: string;
  subLabel?: string;
  variant: number;
  curseTimer?: number;
  curseKills?: number;
  curseTargetKills?: number;
}

export interface RoomRect {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  tag: 'start' | 'combat' | 'elite' | 'treasure' | 'shrine' | 'boss';
}

export interface DungeonMap {
  grove?:number;
  expedition?: import('./expedition').Mode;
  ritual?: import('../types/game').Sigil;
  isTown: boolean;
  biome: BiomeId;
  title: string;
  act: number;
  floorInAct: number;
  globalFloor: number; // 1..25 within difficulty
  difficulty: DifficultyId;
  monsterLevel: number;
  mapTier?: number; // 1..16 if Abyssal Atlas Map, or 17 for Lv.100 Pinnacle Realm
  mapModifiers?: {
    quantBonus: number;
    rarityBonus: number;
    monsterDmgMult: number;
    monsterHpMult: number;
    labels: string[];
  };
  tileSize: number;
  width: number;
  height: number;
  tiles: TileKind[][];
  floorVariant: number[][];
  wallVariant: number[][];
  decalVariant: number[][]; // -1 for none, 0..N for decal index
  visibility: number[][]; // 0 = unexplored, 1 = explored memory, 2 = currently visible
  torches: TorchLight[];
  props: DungeonProp[];
  rooms: RoomRect[];
  spawnX: number;
  spawnY: number;
}

export const TILE_SIZE = 40;

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getActInfo(globalFloor: number): { act: number; biome: BiomeId; actName: string; bossKey: string; bossName: string } {
  const act = Math.min(5, Math.max(1, Math.ceil(globalFloor / 5)));
  switch (act) {
    case 1:
      return { act: 1, biome: 'crypt', actName: '第一章：遗忘王陵', bossKey: 'boss_mordekai', bossName: '骸骨暴君·莫德凯' };
    case 2:
      return { act: 2, biome: 'fungal', actName: '第二章：腐化菌渊', bossKey: 'boss_mycora', bossName: '瘟疫母树·米科拉' };
    case 3:
      return { act: 3, biome: 'magma', actName: '第三章：矮人熔炉', bossKey: 'boss_ignis', bossName: '锻魂泰坦·伊格尼斯' };
    case 4:
      return { act: 4, biome: 'glacier', actName: '第四章：永冻冰川古堡', bossKey: 'boss_vespera', bossName: '凛冬女皇·维斯帕拉' };
    default:
      return { act: 5, biome: 'void', actName: '第五章：星坠虚空圣所', bossKey: 'boss_malzak', bossName: '裂隙大主教·玛尔扎克' };
  }
}

export function computeCampaignMonsterLevel(difficulty: DifficultyId, globalFloor: number): number {
  // Normal: Floor 1..25 -> Lv 1..32
  // Nightmare: Floor 1..25 -> Lv 33..62
  // Hell: Floor 1..25 -> Lv 63..85
  if (difficulty === 'normal') {
    return Math.round(1 + (globalFloor - 1) * 1.29);
  }
  if (difficulty === 'nightmare') {
    return Math.round(33 + (globalFloor - 1) * 1.21);
  }
  return Math.round(63 + (globalFloor - 1) * 0.92);
}

export function generateTownMap(difficulty: DifficultyId): DungeonMap {
  const width = 30;
  const height = 24;
  const rand = mulberry32(777123);

  const tiles: TileKind[][] = Array.from({ length: height }, () => Array<TileKind>(width).fill('wall'));
  const floorVariant: number[][] = Array.from({ length: height }, () => Array<number>(width).fill(0));
  const wallVariant: number[][] = Array.from({ length: height }, () => Array<number>(width).fill(0));
  const decalVariant: number[][] = Array.from({ length: height }, () => Array<number>(width).fill(-1));
  const visibility: number[][] = Array.from({ length: height }, () => Array<number>(width).fill(2));

  for (let y = 3; y < height - 3; y++) {
    for (let x = 3; x < width - 3; x++) {
      // Carve gothic courtyard cross & plaza
      const inPlaza = x >= 5 && x <= width - 6 && y >= 5 && y <= height - 6;
      const inNorthAlcove = x >= 11 && x <= 18 && y >= 2 && y <= 5;
      if (inPlaza || inNorthAlcove) {
        tiles[y][x] = 'floor';
        floorVariant[y][x] = Math.floor(rand() * 8);
        if (rand() < 0.08) decalVariant[y][x] = Math.floor(rand() * 5);
      }
    }
  }

  // Symmetrical pillars in courtyard
  const pillars = [
    [9, 8],
    [20, 8],
    [9, 15],
    [20, 15]
  ];
  for (const [px, py] of pillars) {
    tiles[py][px] = 'wall';
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      wallVariant[y][x] = Math.floor(rand() * 6);
    }
  }

  // Central decorative healing fountain decal
  decalVariant[11][14] = 1;
  decalVariant[11][15] = 2;

  const torches: TorchLight[] = [
    { x: 9, y: 9, color: '#ff9d42', radius: 220, phase: 0.2 },
    { x: 20, y: 9, color: '#ff9d42', radius: 220, phase: 1.4 },
    { x: 9, y: 16, color: '#ff9d42', radius: 220, phase: 2.7 },
    { x: 20, y: 16, color: '#ff9d42', radius: 220, phase: 4.1 },
    { x: 14.5, y: 4, color: '#b46bff', radius: 260, phase: 0.9 },
    { x: 6, y: 11, color: '#ff6a33', radius: 200, phase: 3.3 },
    { x: 23, y: 11, color: '#5ec8ff', radius: 200, phase: 5.0 }
  ];

  const props: DungeonProp[] = [
    {
      id: 'npc_waypoint',
      kind: 'npc_waypoint',
      x: 14.5 * TILE_SIZE,
      y: 4.2 * TILE_SIZE,
      hp: 9999,
      maxHp: 9999,
      opened: false,
      broken: false,
      breakAnimTime: 0,
      label: '深渊传送门 & 异界舆图仪',
      subLabel: '[E / 点击] 选择75层主线或开启异界秘境',
      variant: 0
    },
    {
      id: 'npc_blacksmith',
      kind: 'npc_blacksmith',
      x: 6.8 * TILE_SIZE,
      y: 8.5 * TILE_SIZE,
      hp: 9999,
      maxHp: 9999,
      opened: false,
      broken: false,
      breakAnimTime: 0,
      label: '铁匠·格里斯瓦德 (工艺打造)',
      subLabel: '[E / 点击] 淬炼强化 / 七大通货洗练 / 锁词重铸',
      variant: 0
    },
    {
      id: 'npc_runemaster',
      kind: 'npc_runemaster',
      x: 22.8 * TILE_SIZE,
      y: 8.5 * TILE_SIZE,
      hp: 9999,
      maxHp: 9999,
      opened: false,
      broken: false,
      breakAnimTime: 0,
      label: '符文贤者·凯恩 (镶嵌与符文之语)',
      subLabel: '[E / 点击] 宝石符文镶嵌 / 30组符文之语秘典',
      variant: 1
    },
    {
      id: 'npc_stash',
      kind: 'npc_stash',
      x: 6.8 * TILE_SIZE,
      y: 14.8 * TILE_SIZE,
      hp: 9999,
      maxHp: 9999,
      opened: false,
      broken: false,
      breakAnimTime: 0,
      label: '共享储物箱 (跨角色仓库)',
      subLabel: '[E / 点击] 存取暗金、灰孔底材与高号符文',
      variant: 2
    },
    {
      id: 'npc_gambler',
      kind: 'npc_gambler',
      x: 22.8 * TILE_SIZE,
      y: 14.8 * TILE_SIZE,
      hp: 9999,
      maxHp: 9999,
      opened: false,
      broken: false,
      breakAnimTime: 0,
      label: '黑市商人·基德 (金币盲盒赌博)',
      subLabel: '[E / 点击] 消耗金币抽取未知装备（可出套装/暗金）',
      variant: 3
    }
  ];

  return {
    isTown: true,
    biome: 'town',
    title: '主城枢纽 · 灰烬营地 (Ashenhaven)',
    act: 0,
    floorInAct: 0,
    globalFloor: 0,
    difficulty,
    monsterLevel: 1,
    tileSize: TILE_SIZE,
    width,
    height,
    tiles,
    floorVariant,
    wallVariant,
    decalVariant,
    visibility,
    torches,
    props,
    rooms: [{ x: 5, y: 5, w: width - 10, h: height - 10, cx: 14, cy: 12, tag: 'start' }],
    spawnX: 14.5 * TILE_SIZE,
    spawnY: 11.5 * TILE_SIZE
  };
}

export function generateDungeonMap(opts: {
  difficulty: DifficultyId;
  globalFloor: number;
  seed?: number;
  mapTier?: number;
  mapBiome?: BiomeId;
  mapModifiers?: DungeonMap['mapModifiers'];
  isPinnacle?: boolean;
}): DungeonMap {
  const { difficulty, globalFloor, mapTier, mapBiome, mapModifiers, isPinnacle } = opts;
  const seed = opts.seed ?? Math.floor(Math.random() * 99999999);
  const rand = mulberry32(seed);

  const actInfo = getActInfo(globalFloor);
  const biome: BiomeId = isPinnacle ? 'void' : mapBiome ?? actInfo.biome;
  const floorInAct = ((globalFloor - 1) % 5) + 1;
  const isActBossFloor = !mapTier && !isPinnacle && floorInAct === 5;

  const monsterLevel = isPinnacle
    ? 100
    : mapTier
      ? 83 + mapTier
      : computeCampaignMonsterLevel(difficulty, globalFloor);

  // Scale map dimensions organically so deeper dungeons feel vast and epic
  const sizeBoost = mapTier ? 16 : Math.min(18, Math.floor(globalFloor * 0.7));
  const width = isPinnacle ? 44 : 52 + sizeBoost;
  const height = isPinnacle ? 44 : 48 + sizeBoost;

  const tiles: TileKind[][] = Array.from({ length: height }, () => Array<TileKind>(width).fill('wall'));
  const floorVariant: number[][] = Array.from({ length: height }, () => Array<number>(width).fill(0));
  const wallVariant: number[][] = Array.from({ length: height }, () => Array<number>(width).fill(0));
  const decalVariant: number[][] = Array.from({ length: height }, () => Array<number>(width).fill(-1));
  const visibility: number[][] = Array.from({ length: height }, () => Array<number>(width).fill(0));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      floorVariant[y][x] = Math.floor(rand() * 8);
      wallVariant[y][x] = Math.floor(rand() * 6);
    }
  }

  const rooms: RoomRect[] = [];

  if (isPinnacle) {
    // Grand circular/cruciform Pinnacle Arena for Lv.100 Uber Azathoth
    const cx = Math.floor(width / 2);
    const cy = Math.floor(height / 2);
    for (let y = 5; y < height - 5; y++) {
      for (let x = 5; x < width - 5; x++) {
        const dist = Math.hypot(x - cx, y - cy);
        if (dist <= 14.5) {
          tiles[y][x] = 'floor';
          if (rand() < 0.14) decalVariant[y][x] = Math.floor(rand() * 6);
        }
      }
    }
    // 4 ritual pillars
    for (const [ox, oy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) {
      tiles[cy + oy][cx + ox] = 'wall';
    }
    rooms.push({ x: cx - 12, y: cy - 12, w: 24, h: 24, cx, cy: cy + 9, tag: 'start' });
    rooms.push({ x: cx - 10, y: cy - 10, w: 20, h: 20, cx, cy: cy - 3, tag: 'boss' });
  } else {
    const targetRooms = 11 + Math.floor(sizeBoost * 0.45);
    let attempts = 0;
    while (rooms.length < targetRooms && attempts < 260) {
      attempts++;
      const rw = 6 + Math.floor(rand() * 6);
      const rh = 6 + Math.floor(rand() * 6);
      const rx = 3 + Math.floor(rand() * (width - rw - 6));
      const ry = 3 + Math.floor(rand() * (height - rh - 6));

      let overlap = false;
      for (const r of rooms) {
        if (rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y) {
          overlap = true;
          break;
        }
      }
      if (overlap) continue;

      const cx = Math.floor(rx + rw / 2);
      const cy = Math.floor(ry + rh / 2);
      rooms.push({ x: rx, y: ry, w: rw, h: rh, cx, cy, tag: 'combat' });

      for (let yy = ry; yy < ry + rh; yy++) {
        for (let xx = rx; xx < rx + rw; xx++) {
          tiles[yy][xx] = 'floor';
          if (rand() < 0.13) {
            decalVariant[yy][xx] = Math.floor(rand() * 6);
          }
        }
      }
      // Occasional internal destructible or stone pillar in large rooms
      if (rw >= 9 && rh >= 9 && rooms.length > 1 && rand() < 0.55) {
        tiles[ry + 2][rx + 2] = 'wall';
        tiles[ry + 2][rx + rw - 3] = 'wall';
        tiles[ry + rh - 3][rx + 2] = 'wall';
        tiles[ry + rh - 3][rx + rw - 3] = 'wall';
      }
    }

    // Sort rooms from top-left to bottom-right for natural exploration flow, then add cross-links
    rooms.sort((a, b) => a.cx + a.cy - (b.cx + b.cy));

    const carveCorridor = (x1: number, y1: number, x2: number, y2: number) => {
      let cx = x1;
      let cy = y1;
      const horizFirst = rand() < 0.5;
      const carveCell = (tx: number, ty: number) => {
        for (let oy = 0; oy <= 1; oy++) {
          for (let ox = 0; ox <= 1; ox++) {
            const nx = tx + ox;
            const ny = ty + oy;
            if (nx > 1 && nx < width - 2 && ny > 1 && ny < height - 2) {
              tiles[ny][nx] = 'floor';
            }
          }
        }
      };
      if (horizFirst) {
        while (cx !== x2) {
          carveCell(cx, cy);
          cx += cx < x2 ? 1 : -1;
        }
        while (cy !== y2) {
          carveCell(cx, cy);
          cy += cy < y2 ? 1 : -1;
        }
      } else {
        while (cy !== y2) {
          carveCell(cx, cy);
          cy += cy < y2 ? 1 : -1;
        }
        while (cx !== x2) {
          carveCell(cx, cy);
          cx += cx < x2 ? 1 : -1;
        }
      }
      carveCell(x2, y2);
    };

    for (let i = 1; i < rooms.length; i++) {
      carveCorridor(rooms[i - 1].cx, rooms[i - 1].cy, rooms[i].cx, rooms[i].cy);
      if (i >= 2 && rand() < 0.35) {
        carveCorridor(rooms[i - 2].cx, rooms[i - 2].cy, rooms[i].cx, rooms[i].cy);
      }
    }

    // Assign strategic room tags
    rooms[0].tag = 'start';
    const lastRoom = rooms[rooms.length - 1];
    lastRoom.tag = 'boss';
    // Expand Boss room for dramatic boss mechanics!
    for (let yy = Math.max(2, lastRoom.y - 2); yy < Math.min(height - 2, lastRoom.y + lastRoom.h + 2); yy++) {
      for (let xx = Math.max(2, lastRoom.x - 2); xx < Math.min(width - 2, lastRoom.x + lastRoom.w + 2); xx++) {
        tiles[yy][xx] = 'floor';
      }
    }

    for (let i = 1; i < rooms.length - 1; i++) {
      if (i === 2) rooms[i].tag = 'shrine';
      else if (i === Math.floor(rooms.length / 2)) rooms[i].tag = 'treasure';
      else if (rand() < 0.38) rooms[i].tag = 'elite';
      else rooms[i].tag = 'combat';
    }

    // Add environmental hazard tiles (poison pools in fungal, magma pools in magma, ice traps in glacier)
    if (biome !== 'crypt') {
      for (let i = 1; i < rooms.length - 1; i++) {
        const r = rooms[i];
        if (rand() < 0.45) {
          const hx = r.cx + Math.floor((rand() - 0.5) * 3);
          const hy = r.cy + Math.floor((rand() - 0.5) * 3);
          if (tiles[hy]?.[hx] === 'floor') {
            tiles[hy][hx] = 'hazard';
            if (tiles[hy]?.[hx + 1] === 'floor' && rand() < 0.6) tiles[hy][hx + 1] = 'hazard';
          }
        }
      }
    }
  }

  // Place atmospheric torches on north walls overlooking floor tiles
  const torches: TorchLight[] = [];
  const biomeTorchColor: Record<BiomeId, string> = {
    town: '#ff9d42',
    crypt: '#ff9436',
    fungal: '#59ff9e',
    magma: '#ff4d26',
    glacier: '#59d2ff',
    void: '#b666ff'
  };

  for (let y = 2; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      if (tiles[y][x] === 'wall' && tiles[y + 1][x] === 'floor') {
        const tooClose = torches.some((t) => Math.hypot(t.x - x, t.y - y) < 6.5);
        if (!tooClose && rand() < 0.42) {
          torches.push({
            x: x + 0.5,
            y: y + 0.85,
            color: biomeTorchColor[biome],
            radius: 195 + Math.floor(rand() * 35),
            phase: rand() * Math.PI * 2
          });
        }
      }
    }
  }

  // Populate interactive props: return portal, stairs/exit portal, shrines, chests, cursed chest, vases & crates
  const props: DungeonProp[] = [];
  let propSeq = 1;
  const startRoom = rooms[0];
  const bossRoom = rooms[rooms.length - 1];

  props.push({
    id: `prop_town_${propSeq++}`,
    kind: 'portal_town',
    x: (startRoom.cx - 1.5) * TILE_SIZE,
    y: startRoom.cy * TILE_SIZE,
    hp: 9999,
    maxHp: 9999,
    opened: false,
    broken: false,
    breakAnimTime: 0,
    label: '返回灰烬营地',
    subLabel: '[E] 携带战利品回城整备',
    variant: 1
  });

  if (!isPinnacle) {
    props.push({
      id: `prop_next_${propSeq++}`,
      kind: 'portal_next',
      x: (bossRoom.cx + 0.5) * TILE_SIZE,
      y: (bossRoom.cy - 1.5) * TILE_SIZE,
      hp: 9999,
      maxHp: 9999,
      opened: false,
      broken: false,
      breakAnimTime: 0,
      label: mapTier
        ? '异界凯旋裂隙 (回城结算)'
        : globalFloor < 25
          ? `深入下一层 (第 ${globalFloor + 1} 层)`
          : difficulty === 'normal'
            ? '晋升【噩梦难度】第一章'
            : difficulty === 'nightmare'
              ? '晋升【地狱难度】第一章'
              : '开启【异界深渊舆图】返回营地',
      subLabel: '需先击败本层守卫首领解锁',
      variant: 0
    });
  }

  for (const r of rooms) {
    if (r.tag === 'start') continue;

    if (r.tag === 'shrine') {
      const shrinePool: DungeonProp['kind'][] = ['shrine_blood', 'shrine_frenzy', 'shrine_fortune', 'shrine_vaal'];
      const sk = shrinePool[Math.floor(rand() * shrinePool.length)];
      const titles: Record<string, [string, string]> = {
        shrine_blood: ['鲜血献祭祭坛', '[E] 献祭25%当前生命，必爆高阶稀有/传奇战利品'],
        shrine_frenzy: ['狂战余烬神龛', '[E] 激活45秒攻速施法+35%、冷却缩减+35%、移速暴涨'],
        shrine_fortune: ['贪婪寻宝神龛', '[E] 激活60秒寻宝率(MF)+150%并喷涌金币雨'],
        shrine_vaal: ['瓦尔腐化祭坛', '[E] 获得1颗珍稀【瓦尔腐化宝珠】并召唤深渊精英守卫']
      };
      props.push({
        id: `prop_shrine_${propSeq++}`,
        kind: sk,
        x: (r.cx + 0.5) * TILE_SIZE,
        y: (r.cy + 0.5) * TILE_SIZE,
        hp: 9999,
        maxHp: 9999,
        opened: false,
        broken: false,
        breakAnimTime: 0,
        label: titles[sk][0],
        subLabel: titles[sk][1],
        variant: Math.floor(rand() * 8)
      });
    } else if (r.tag === 'treasure') {
      const isCursed = rand() < 0.55;
      props.push({
        id: `prop_chest_${propSeq++}`,
        kind: isCursed ? 'cursed_chest' : 'chest',
        x: (r.cx + 0.5) * TILE_SIZE,
        y: (r.cy + 0.5) * TILE_SIZE,
        hp: 9999,
        maxHp: 9999,
        opened: false,
        broken: false,
        breakAnimTime: 0,
        label: isCursed ? '深渊诅咒宝箱' : '远古镀金宝箱',
        subLabel: isCursed ? '[E] 开启30秒怪物潮试炼，清剿达标爆豪华大奖' : '[E] 开启获取装备与符文通货',
        variant: 0,
        curseTargetKills: isCursed ? 12 : undefined
      });
    } else if (r.tag !== 'boss' && rand() < 0.25) {
      props.push({
        id: `prop_chest_${propSeq++}`,
        kind: 'chest',
        x: (r.x + 1.5 + Math.floor(rand() * Math.max(1, r.w - 3))) * TILE_SIZE,
        y: (r.y + 1.5 + Math.floor(rand() * Math.max(1, r.h - 3))) * TILE_SIZE,
        hp: 9999,
        maxHp: 9999,
        opened: false,
        broken: false,
        breakAnimTime: 0,
        label: '地牢补给箱',
        variant: 0
      });
    }

    // Scatter destructible vases and crates near room corners
    const destructCount = 2 + Math.floor(rand() * 3);
    for (let d = 0; d < destructCount; d++) {
      const dx = r.x + 1 + Math.floor(rand() * (r.w - 2));
      const dy = r.y + 1 + Math.floor(rand() * (r.h - 2));
      if ((Math.abs(dx - r.cx) <= 1 && Math.abs(dy - r.cy) <= 1) || tiles[dy]?.[dx] !== 'floor') continue;
      const isVase = rand() < 0.65;
      props.push({
        id: `prop_dest_${propSeq++}`,
        kind: isVase ? 'vase' : 'crate',
        x: (dx + 0.5) * TILE_SIZE,
        y: (dy + 0.5) * TILE_SIZE,
        hp: 1,
        maxHp: 1,
        opened: false,
        broken: false,
        breakAnimTime: 0,
        variant: 0
      });
    }
  }

  const diffTitle = difficulty === 'normal' ? '普通' : difficulty === 'nightmare' ? '噩梦' : '地狱';
  // A random supply chest can coincide with an interior pillar.
  for (const p of props) {
    const tile = tiles[Math.floor(p.y / TILE_SIZE)]?.[Math.floor(p.x / TILE_SIZE)];
    if (tile !== 'wall' && tile !== 'void') continue;
    const room = rooms.find(r => p.x >= r.x * TILE_SIZE && p.x < (r.x + r.w) * TILE_SIZE &&
      p.y >= r.y * TILE_SIZE && p.y < (r.y + r.h) * TILE_SIZE);
    if (room) {
      p.x = (room.cx + 0.5) * TILE_SIZE;
      p.y = (room.cy + 0.5) * TILE_SIZE;
    }
  }

  const title = isPinnacle
    ? '终极神域 · 原初虚空王座 (Lv.100 真神决战)'
    : mapTier
      ? `异界深渊秘境 [T${mapTier}] · 怪物等级 Lv.${monsterLevel}`
      : `[${diffTitle}] ${actInfo.actName} · 第 ${floorInAct}/5 层${isActBossFloor ? ' (守关首领)' : ''} · Lv.${monsterLevel}`;

  const map: DungeonMap = {
    isTown: false,
    biome,
    title,
    act: actInfo.act,
    floorInAct,
    globalFloor,
    difficulty,
    monsterLevel,
    mapTier: isPinnacle ? 17 : mapTier,
    mapModifiers,
    tileSize: TILE_SIZE,
    width,
    height,
    tiles,
    floorVariant,
    wallVariant,
    decalVariant,
    visibility,
    torches,
    props,
    rooms,
    spawnX: (startRoom.cx + 0.5) * TILE_SIZE,
    spawnY: (startRoom.cy + 0.5) * TILE_SIZE
  };

  updateFOV(map, map.spawnX, map.spawnY, 11);
  return map;
}

export function updateFOV(map: DungeonMap, worldX: number, worldY: number, radiusTiles = 11) {
  if (map.isTown) return;
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (map.visibility[y][x] === 2) {
        map.visibility[y][x] = 1;
      }
    }
  }

  const ox = Math.floor(worldX / map.tileSize);
  const oy = Math.floor(worldY / map.tileSize);

  const rays = 144;
  for (let i = 0; i < rays; i++) {
    const angle = (i / rays) * Math.PI * 2;
    const dx = Math.cos(angle) * 0.45;
    const dy = Math.sin(angle) * 0.45;
    let rx = ox + 0.5;
    let ry = oy + 0.5;
    const steps = Math.ceil(radiusTiles / 0.45);
    for (let s = 0; s <= steps; s++) {
      const tx = Math.floor(rx);
      const ty = Math.floor(ry);
      if (tx < 0 || tx >= map.width || ty < 0 || ty >= map.height) break;
      map.visibility[ty][tx] = 2;
      if (map.tiles[ty][tx] === 'wall') break;
      rx += dx;
      ry += dy;
    }
  }
}
