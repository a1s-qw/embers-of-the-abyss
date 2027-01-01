import {detail,graphics} from './performance';
import { fx } from '../data/embers.json';
import { assetCache } from './assetsLoader';
import { preferences } from './preferences';
import type { BiomeId, ElementType } from '../types/game';

type Kind = keyof typeof fx;
type Burst = { kind: Kind; x: number; y: number; age: number; duration: number; width: number; rotation: number };
const weather: Record<BiomeId, string> = {
  town: '#ffd786', crypt: '#efd5a0', magma: '#ff8634', fungal: '#90ef95', glacier: '#c6eeff', void: '#cab4ff'
};

export function impactKind(element: ElementType, crit: boolean, ranged: boolean): Kind {
  if (crit) return 'crit';
  switch (element) {
    case 'fire': return 'fire';
    case 'lightning': return 'bolt';
    case 'cold': return 'frost';
    case 'poison': return 'poison';
    case 'chaos': return 'arcane';
    default: return ranged ? 'arrow' : 'hit';
  }
}

// Effects are presentation only. Damage, collisions and RNG stay in the simulation.
export class Feedback {
  private bursts: Burst[] = [];
  private stopCooldown = 0;

  public tick(dt: number) {
    this.stopCooldown = Math.max(0, this.stopCooldown - dt);
    for (let i = this.bursts.length - 1; i >= 0; --i) {
      const b = this.bursts[i];
      b.age += dt;
      if (b.age >= b.duration) this.bursts.splice(i, 1);
    }
  }

  public stop(seconds: number) {
    if (!preferences.stop || this.stopCooldown > 0) return 0;
    this.stopCooldown = 0.24;
    return seconds;
  }

  public emit(kind: Kind, x: number, y: number, width: number, duration = 0.3, rotation = 0) {
    const limit = detail() ? 42 : 12;
    if (this.bursts.length >= limit) this.bursts.shift();
    this.bursts.push({kind, x, y, width, duration, rotation, age: 0});
  }

  public draw(ctx: CanvasRenderingContext2D) {
    if (!this.bursts.length) return;
    const sheet = assetCache.get('/assets/embers/effects.png');
    if (!sheet) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const b of this.bursts) {
      const row = fx[b.kind];
      const u = b.age / b.duration;
      const start = b.kind === 'bolt' ? 4 : b.kind === 'slash' || b.kind === 'death' ? 1 : 0;
      const i = start + Math.floor((row.n - start) * u);
      const scale = b.width / row.w;
      ctx.save();
      ctx.globalAlpha = (preferences.flashes ? 0.92 : 0.43) * Math.min(1, (1 - u) * 3);
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rotation);
      ctx.drawImage(sheet, i * row.w, row.top, row.w, row.h, -row.x * scale, -row.y * scale, b.width, row.h * scale);
      ctx.restore();
    }
    ctx.restore();
  }

  public light(punch: (x: number, y: number, radius: number, strength: number) => void) {
    if (!preferences.flashes || !detail()) return;
    for (const b of this.bursts.slice(-8)) {
      if (b.width >= 74) punch(b.x, b.y, b.width * 0.78, 0.6 * (1 - b.age / b.duration));
    }
  }
}

// Persistent drift, independent of gameplay RNG. The camera moves past the motes.
export function drawMotes(ctx: CanvasRenderingContext2D, biome: BiomeId, t: number, left: number, top: number, w: number, h: number) {
  if (!detail()) return;
  const snow = biome === 'glacier', fire = biome === 'magma';
  const speed = snow ? 43 : fire ? -38 : biome === 'fungal' ? -12 : 6;
  ctx.save();
  ctx.fillStyle = weather[biome];
  for (let i = 1; i <= Math.min(graphics.level===1?25:86, w * h / 16000); ++i) {
    const x = i * 347.17 + Math.sin(t + i) * 9 + (snow ? t * 14 : 0) - left * 0.45;
    const y = i * i * 19.23 + t * speed * (0.6 + i % 6 / 7) - top * 0.45;
    ctx.globalAlpha = 0.27 + 0.19 * Math.sin(i * 5 + t * 1.6);
    ctx.fillRect(Math.floor((x % w + w) % w), Math.floor((y % h + h) % h), i % 3 ? 2 : 1, fire ? 3 : 2);
  }
  ctx.restore();
}

// Cache a white alpha mask per atlas, so crowds never allocate a canvas per hit.
const masks = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
export function drawEnemy(ctx: CanvasRenderingContext2D, img: HTMLImageElement, flash: number,
  sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number) {
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  if (!preferences.flashes || flash <= 0) return;
  let mask = masks.get(img);
  if (!mask) {
    mask = document.createElement('canvas');
    mask.width = img.naturalWidth;
    mask.height = img.naturalHeight;
    const pen = mask.getContext('2d');
    if (!pen) return;
    pen.drawImage(img, 0, 0);
    pen.globalCompositeOperation = 'source-in';
    pen.fillStyle = '#fff5d1';
    pen.fillRect(0, 0, mask.width, mask.height);
    masks.set(img, mask);
  }
  ctx.save();
  ctx.globalAlpha *= Math.min(0.78, flash*7);
  ctx.drawImage(mask, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}
