import type { CharacterSave, EquipmentItem, ItemRarity } from '../types/game';
import type { DungeonMap } from './dungeonGen';
import { preferences } from './preferences';

export const BAG_CAPACITY = 40;
export const STASH_CAPACITY = 80;
export const TRAINING_CHEST = 'warden-kit';
export const TRAINING_LOOT = 'warden-gloves';
export const GUIDE_DONE = 7;
const ranks: Record<ItemRarity, number> = {common: 0, magic: 1, rare: 2, set: 3, legendary: 4, runeword: 5};

export function showDrop(item?: EquipmentItem, filter = preferences.filter) {
  return !item || item.isMapStone || item.locked || item.maxSockets >= 2 || item.sockets.some(Boolean)
    || ranks[item.rarity] >= filter;
}

export function sortBag(items: EquipmentItem[]) {
  return [...items].sort((a, b) =>
    Number(!!b.locked) - Number(!!a.locked) || ranks[b.rarity] - ranks[a.rarity] ||
    b.iLvl - a.iLvl || a.slot.localeCompare(b.slot) || a.name.localeCompare(b.name, 'zh-CN'));
}

export function startStep(c: CharacterSave) {
  if (Number.isInteger(c.trainingStep) && c.trainingStep! >= 0 && c.trainingStep! <= GUIDE_DONE) {
    return c.trainingStep === 3 && c.trainingReward ? 5 : c.trainingStep!;
  }
  return c.level === 1 && !c.playTimeSec && !c.kills && !c.inventory.length ? 0 : GUIDE_DONE;
}

export type Point = { x: number; y: number };
export type Destination = Point & { label: string };

// Campaign maps require surveyed ground. Expedition objectives have a marked trail.
export function chartRoute(map: DungeonMap, from: Point, to: Point): Point[] {
  const {width: w, height: h, tileSize: s} = map;
  const tile = (p: Point) => Math.floor(p.y / s) * w + Math.floor(p.x / s);
  const goal = tile(to), first = tile(from);
  const prev = new Int32Array(w * h).fill(-1);
  prev[first] = first;
  const queue = [first];
  for (let head = 0; head < queue.length && prev[goal] === -1; ++head) {
    const at = queue[head], x = at % w, y = Math.floor(at / w);
    for (const [nx, ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
      if ((map.grove===undefined&&!map.expedition&&!map.visibility[ny]?.[nx]) || !['floor','hazard'].includes(map.tiles[ny]?.[nx])) continue;
      const n = ny * w + nx;
      if (prev[n] !== -1) continue;
      prev[n] = at;
      queue.push(n);
    }
  }
  if (!(prev[goal] >= 0)) return [];
  const path: Point[] = [];
  for (let i = goal; i !== first; i = prev[i]) {
    path.push({x: (i % w + 0.5) * s, y: (Math.floor(i / w) + 0.5) * s});
  }
  return path.reverse();
}

export function destinations(map: DungeonMap): Destination[] {
  return map.props.filter(p => !p.broken && !p.opened && p.label && !['vase', 'crate'].includes(p.kind)
    && map.visibility[Math.floor(p.y/map.tileSize)]?.[Math.floor(p.x/map.tileSize)] > 0)
    .map(p => ({x:p.x, y:p.y, label:p.label!}));
}

export function drawCompass(ctx: CanvasRenderingContext2D, origin: Point, target: Point, time: number) {
  const dx = target.x - origin.x, dy = target.y - origin.y;
  const dist = Math.hypot(dx,dy);
  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.rotate(Math.atan2(dy,dx));
  ctx.fillStyle = '#ffdd82';
  ctx.strokeStyle = '#392307';
  ctx.lineWidth = 2;
  if (dist > 54) {
    ctx.translate(39 + Math.sin(time * 4) * 3, 0);
    ctx.beginPath();
    ctx.moveTo(10,0); ctx.lineTo(-5,-7); ctx.lineTo(-2,0); ctx.lineTo(-5,7); ctx.closePath();
    ctx.stroke(); ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#ffe2a1';
  ctx.lineWidth = 2;
  ctx.setLineDash([5,4]);
  ctx.beginPath();
  ctx.ellipse(target.x, target.y+8, 23 + Math.sin(time*4)*3, 10, 0, 0, 2*Math.PI);
  ctx.stroke();
  ctx.restore();
}
