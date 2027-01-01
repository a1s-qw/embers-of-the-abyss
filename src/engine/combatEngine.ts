import {Chronicle,paintGrove} from './chronicle';
import {hasShield,resonance} from './schools';
import { Grid,compact } from './spatial';
import { detail,graphics } from './performance';
import { drawSalvo } from './salvo';
import { Expedition } from './expedition';
import { drawCast } from './castArt';
import { adapt, basic, weapon, ranged, styles } from './weapons';
import { rituals, seals, creditKill } from './contracts';
import { Feedback, impactKind, drawMotes, drawEnemy } from './feedback';
import { preferences } from './preferences';
import { TownTraining } from './training';
import { BAG_CAPACITY, TRAINING_CHEST, TRAINING_LOOT, chartRoute, drawCompass, showDrop, type Destination, type Point } from './adventure';
import { ASSET_MANIFEST } from '../data/assetManifest';
import { CLASS_META, SKILL_MAP } from '../data/skillsData';
import {
  CURRENCY_DEFS,
  generateEquipment,
  generateMapStone,
  rollRuneOrGemDrop
} from '../data/affixesAndLoot';
import {
  ACT_BOSSES,
  APOSTLE_BOSSES,
  ELITE_AFFIXES,
  EliteAffixId,
  getDifficultyPenalty,
  MONSTER_TEMPLATES,
  MonsterTemplate,
  PINNACLE_AZATHOTH,
  xpLevelDiffMultiplier,
  xpRequiredForLevel
} from '../data/monstersAndProgression';
import { assetCache } from './assetsLoader';
import { soundEngine } from './audio';
import { DungeonMap, DungeonProp, TILE_SIZE, updateFOV } from './dungeonGen';
import { computeCharacterStats, scaledHit } from './statsCalc';
import {
  AccountSaveState,
  ApostleKeyId,
  CharacterSave,
  ComputedStats,
  CurrencyId,
  ElementType,
  EquipmentItem,
  SkillDef,
  SocketContent
} from '../types/game';

export interface MonsterEntity {
  tactic?:number; actionAt?:number; think?:number; buddy?:MonsterEntity; cover?:MonsterEntity;
  brace?:number; guardAngle?:number; called?:boolean; windup?:{x:number;y:number;timer:number;radius:number};
  brokenFor?:number; stagger?:number; mark?:number; wet?:number; gravity?:number;
  id: string;
  tpl: MonsterTemplate;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  level: number;
  tier: 'normal' | 'champion' | 'rare' | 'boss' | 'dummy';
  affixes: EliteAffixId[];
  facingLeft: boolean;
  animTime: number;
  hitFlash: number;
  attackCd: number;
  specialCd: number;
  arcaneAngle: number;
  shieldActiveTimer: number;
  frozenTimer: number;
  bleedDps: number;
  bleedTimer: number;
  poisonDps: number;
  poisonTimer: number;
  shockTimer: number;
  deathHandled?: boolean;
  lastElement?: ElementType;
  exposureUntil?: number;
  laserReady?: number;
  weakenedUntil?: number;
  slowUntil?: number;
  burnDps?: number;
  burnTime?: number;
  armorBreakUntil?: number;
  lastSlam?: boolean;
  curseId?: string;
  telegraph?: {
    kind: 'slam' | 'spiral' | 'charge';
    x: number;
    y: number;
    radius: number;
    timer: number;
    maxTimer: number;
  };
}

export interface ProjectileEntity {
  skill?:string; seek?:MonsterEntity;
  shape?: 'arrow' | 'orb' | 'blade';
  id: string;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  element: ElementType;
  damage: number;
  isCrit: boolean;
  pierceLeft: number;
  chainLeft: number;
  aoeOnHit: number;
  life: number;
  color: string;
  hitIds: Set<string>;
  travelled?: number;
  rune?: string;
  source?: MonsterEntity;
}

export interface GroundZoneEntity {
  skill?:string;
  id: string;
  fromPlayer: boolean;
  kind: 'rain' | 'blackhole' | 'fire_trail' | 'enemy_freeze_bomb' | 'enemy_molten_bomb' | 'enemy_plague' | 'totem';
  x: number;
  y: number;
  radius: number;
  element: ElementType;
  dps: number;
  timer: number;
  maxTimer: number;
  tickAccum: number;
  pullStrength?: number;
  rune?: string;
  ratio?: number;
  isCrit?: boolean;
  source?: MonsterEntity;
  color: string;
}

export interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  fullCircle?: boolean;
  halfArc?:number;
  weapon?:import('../types/game').WeaponCategory;
}

export interface ChainBoltVisual {
  points: { x: number; y: number }[];
  color: string;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FloorDecal {
  x: number;
  y: number;
  color: string;
  size: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface GroundLoot {
  id: string;
  x: number;
  y: number;
  dropAnim: number;
  kind: 'gold' | 'equip' | 'socketable' | 'currency' | 'potion_hp' | 'potion_mp' | 'apostle_key';
  goldAmount?: number;
  equip?: EquipmentItem;
  socketable?: SocketContent;
  currencyId?: CurrencyId;
  currencyAmount?: number;
  apostleKey?: ApostleKeyId;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  shield: number;
  mp: number;
  maxMp: number;
  level: number;
  xp: number;
  xpNeed: number;
  gold: number;
  hpFlasks: number;
  mpFlasks: number;
  dashCd: number;
  skillCds: number[];
  activeBuffs: { name: string; color: string; remain: number }[];
  bossBar: { name: string; hp: number; maxHp: number; affixes: string[] } | null;
  nearbyPrompt: { propId: string; label: string; subLabel?: string } | null;
  hoveredLoot: GroundLoot | null;
  dummyDps: { currentDps: number; maxHit: number; totalDmg: number } | null;
  curseEvent: { remain: number; kills: number; target: number } | null;
  floorCleared: boolean;
  bannerMsg: { title: string; sub: string; color: string } | null;
}

export type NpcPanelKind = 'blacksmith' | 'runemaster' | 'gambler' | 'stash' | 'waypoint';

export type MoveKeyCode = 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD' | 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

export interface KeyLikeEvent {
  code?: string;
  key?: string;
  keyCode?: number;
  which?: number;
  isComposing?: boolean;
}

export function isImeKeyEvent(e: KeyLikeEvent): boolean {
  const kc = e.keyCode ?? e.which ?? 0;
  return Boolean(e.isComposing || kc === 229 || e.key === 'Process');
}

export function resolveMoveKey(e: KeyLikeEvent): MoveKeyCode | null {
  // Track physical keys separately so letting go of W cannot release ArrowUp.
  // IMEs may report "Process" even when the physical key is known.
  switch (e.code) {
    case 'KeyW': case 'KeyA': case 'KeyS': case 'KeyD':
    case 'ArrowUp': case 'ArrowDown': case 'ArrowLeft': case 'ArrowRight': return e.code;
  }
  // Fall back for virtual keyboards and browsers without physical codes.
  if (e.code && e.code !== 'Unidentified') return null;
  switch (e.key?.normalize('NFKC')) {
    case 'W': case 'w': return 'KeyW';
    case 'A': case 'a': return 'KeyA';
    case 'S': case 's': return 'KeyS';
    case 'D': case 'd': return 'KeyD';
    case 'ArrowUp': case 'Up': return 'ArrowUp';
    case 'ArrowDown': case 'Down': return 'ArrowDown';
    case 'ArrowLeft': case 'Left': return 'ArrowLeft';
    case 'ArrowRight': case 'Right': return 'ArrowRight';
  }
  switch (e.keyCode || e.which) {
    case 87: return 'KeyW';
    case 65: return 'KeyA';
    case 83: return 'KeyS';
    case 68: return 'KeyD';
    case 37: return 'ArrowLeft';
    case 38: return 'ArrowUp';
    case 39: return 'ArrowRight';
    case 40: return 'ArrowDown';
    default: return null;
  }
}

export function resolveActionCode(e: KeyLikeEvent): string {
  const rawKey = e.key ?? '';
  const kc = e.keyCode ?? e.which ?? 0;
  if (rawKey === 'Escape' || rawKey === 'Esc' || e.code === 'Escape' || kc === 27) return 'Escape';
  if (rawKey === ' ' || rawKey === 'Spacebar' || e.code === 'Space' || kc === 32) return 'Space';
  if (rawKey === 'Tab' || e.code === 'Tab' || kc === 9) return 'Tab';

  const fullwidthMap: Record<string, string> = {
    'ｉ': 'KeyI', 'Ｉ': 'KeyI', 'ｂ': 'KeyB', 'Ｂ': 'KeyB',
    'ｋ': 'KeyK', 'Ｋ': 'KeyK', 'ｔ': 'KeyT', 'Ｔ': 'KeyT',
    'ｆ': 'KeyF', 'Ｆ': 'KeyF', 'ｍ': 'KeyM', 'Ｍ': 'KeyM',
    'ｑ': 'KeyQ', 'Ｑ': 'KeyQ', 'ｒ': 'KeyR', 'Ｒ': 'KeyR',
    'ｅ': 'KeyE', 'Ｅ': 'KeyE', 'ｐ': 'KeyP', 'Ｐ': 'KeyP',
    'ｃ': 'KeyC', 'Ｃ': 'KeyC', 'ｘ': 'KeyX', 'Ｘ': 'KeyX',
    '１': 'Digit1', '２': 'Digit2', '３': 'Digit3', '４': 'Digit4', '５': 'Digit5'
  };
  if (fullwidthMap[rawKey]) return fullwidthMap[rawKey];

  if (rawKey.length === 1 && ((rawKey >= 'a' && rawKey <= 'z') || (rawKey >= 'A' && rawKey <= 'Z'))) {
    return 'Key' + rawKey.toUpperCase();
  }
  if (rawKey.length === 1 && rawKey >= '1' && rawKey <= '5') {
    return 'Digit' + rawKey;
  }
  if (e.code) {
    if (e.code.startsWith('Numpad') && e.code.length === 7 && e.code[6] >= '1' && e.code[6] <= '5') {
      return 'Digit' + e.code[6];
    }
    return e.code;
  }
  if (kc >= 65 && kc <= 90) return 'Key' + String.fromCharCode(kc);
  if (kc >= 49 && kc <= 53) return 'Digit' + String.fromCharCode(kc);
  return '';
}

export function isBlockedBrowserMouseButton(button: number): boolean {
  // 1: middle autoscroll, 2: right contextmenu/gesture, 3: browser Back side button, 4: browser Forward side button
  return button === 1 || button === 2 || button === 3 || button === 4;
}

export function reconcileNavGuardState(state: unknown): number[] {
  const guardVal =
    state && typeof state === 'object' && 'embersGuard' in state
      ? (state as { embersGuard?: unknown }).embersGuard
      : undefined;
  if (guardVal === 2) return [];
  if (guardVal === 1) return [2];
  return [1, 2];
}

export function syncHeldMouseButtons(
  target: { mouseLeftDown: boolean; mouseRightDown: boolean },
  buttonsMask: number | undefined
): void {
  if (typeof buttonsMask !== 'number') return;
  if ((buttonsMask & 1) === 0) target.mouseLeftDown = false;
  if ((buttonsMask & 2) === 0) target.mouseRightDown = false;
}

const ELEMENT_COLORS: Record<ElementType, string> = {
  physical: '#f0d9b5',
  fire: '#ff6a2b',
  cold: '#5cd6ff',
  lightning: '#ffe44d',
  poison: '#5dff7a',
  chaos: '#c966ff'
};

const TOGGLES: Partial<Record<string, 'bloodrage' | 'manashield' | 'windwalk' | 'imbue'>> = {
  vg_bloodrage: 'bloodrage', ar_manashield: 'manashield', sr_windwalk: 'windwalk', sr_imbue: 'imbue'
};
const CAST_HEALS: Record<string, number> = {
  vg_chg_r3: 0.12, vg_wc_r1: 0.22, vg_rv_r1: 0.15, vg_av_r3: 0.35,
  ar_msd_r2: 0.15, sr_tb_r3: 0.16, sr_ww_r1: 0.22
};

// Camera motion is cosmetic. Respect the saved slider, including zero, and
// limit even an ultimate to five CSS pixels per axis at maximum strength.
export function cameraShake(magnitude:number, strength:number) {
  return Math.min(5, Math.max(0,magnitude)*0.6)*strength/100;
}

export class DungeonCombatRuntime {

  public chapter:Chronicle;
  public openBook?:()=>void;
  public attuned?:string;
  public techniqueCd=0;
  public charging=0;
  public blockTime=0;
  public blockCd=0;
  public retaliation=0;
  public focus=0;
  public chargeKind?:ReturnType<typeof weapon>;
  public tempo=0;
  private justDashed=0;
  private chainHits=0;
  private chainEnd=0;
  private fireballs=0;
  private spiritLife:number[]=[];
  private nextSpirit=0;
  private lastAlert=0;
  private perfect(){
    if(!this.justDashed)return;
    this.justDashed=0;this.tempo=.16;this.retaliation=2.6;
    this.dashCd=Math.max(0,this.dashCd-.95);
    this.addFloatingText(this.playerX,this.playerY-45,'完美闪避 · 反击','#8dffe1',1.2);
    this.feedback.emit('dash',this.playerX,this.playerY,150,.32);
    soundEngine.playRuneDrop();
  }
  public parry(c:CharacterSave){
    if(!hasShield(c.equipment.offHand)||this.blockCd>0||this.frozenFor>0||this.hp<=0||c.dead||this.expedition.paused)return;
    this.blockTime=.48;this.blockCd=2.6;
    this.feedback.emit('hit',this.playerX,this.playerY,85,.3);
  }
  public startArt(c:CharacterSave){
    if(this.chargeKind||this.techniqueCd>0||this.hp<=0||c.dead||this.frozenFor>0||this.expedition.paused)return;
    this.chargeKind=weapon(c);this.charging=0;
    if(!['bow','sword'].includes(this.chargeKind))this.releaseArt(c);
  }
  public releaseArt(c:CharacterSave){
    const hand=this.chargeKind,k=this.charging;
    this.chargeKind=undefined;this.charging=0;
    if(!hand||weapon(c)!==hand||this.techniqueCd>0||this.hp<=0||c.dead||this.frozenFor>0||this.expedition.paused)return;
    const x=this.playerX,y=this.playerY,a=this.aimAngle,ux=Math.cos(a),uy=Math.sin(a);
    this.techniqueCd=3.6*(1-this.stats.cdr*.6);
    this.swingAngle=a;this.swingAnim=.24;
    this.casting='art_'+hand;
    try{
      const color=styles[hand].color;
      if(hand==='bow'||hand==='staff'){
        const bow=hand==='bow';
        this.spawnPlayerProjectiles(a,1,bow?805:445,bow?9:12,'fire',bow?1.6+3*k:1.7+this.focus*.73,bow?5:0,0,bow?0:80+this.focus*15,'#ff963d',false,x,y,bow?'arrow':'orb');
        if(!bow)this.focus=0;
        soundEngine.playSpell('fire');return;
      }
      const r=hand==='scythe'?158:hand==='spear'?225:hand==='dagger'?190:125;
      const arc=hand==='scythe'?Math.PI:hand==='spear'?.29:hand==='dagger'?.48:1.5;
      const ratio=hand==='sword'?1.8+k*2.6:hand==='scythe'?1.9+this.focus*.5:hand==='dagger'?2.2+this.chainHits*.55:3;
      this.slashes.push({x,y,angle:a,radius:r,color,weapon:hand,halfArc:arc,fullCircle:arc===Math.PI,life:.3,maxLife:.3});
      if(hand==='spear')this.bolts.push({points:[{x,y},{x:x+ux*r,y:y+uy*r}],color,life:.18});
      if(hand==='dagger'){
        const victim=this.monsters.find(m=>m.hp>0&&Math.hypot(m.x-x,m.y-y)<r&&
          (m.x-x)*ux+(m.y-y)*uy>Math.hypot(m.x-x,m.y-y)*.86&&this.clearPath(x,y,m.x,m.y));
        if(victim){
          const tx=victim.x+ux*27,ty=victim.y+uy*27;
          if(this.clearPath(x,y,tx,ty,10)){this.playerX=tx;this.playerY=ty;this.updateSight()}
          victim.mark=4;
          this.applyDamageToMonster(victim,this.rollPlayerDamage('physical',ratio,false,true,false).dmg,true,'physical',c);
        }else this.techniqueCd=.5;
        this.chainHits=0;
      }else{
        if(hand==='scythe')this.focus=0;
        this.hitMonstersInCone(x,y,a,r,arc,hand==='sword'?'fire':'physical',ratio,true,c);
        if(hand==='spear')for(let i=0;i<12;i++)this.movePlayer(ux*7,uy*7);
      }
      this.feedback.emit(hand==='sword'?'fire':'slash',x+ux*42,y+uy*42,r*1.5,.34,a);
      soundEngine.playHeavySlam();
    }finally{this.casting=undefined}
  }
  public get vulnerable(){
    return this.monsters.find(m=>m.tier==='boss'&&m.hp>0&&(m.brokenFor??0)>0&&
      Math.hypot(m.x-this.playerX,m.y-this.playerY)<=128&&this.clearPath(this.playerX,this.playerY,m.x,m.y));
  }
  public executeBoss(c:CharacterSave){
    const m=this.vulnerable;
    if(!m||this.hp<=0||this.frozenFor>0||this.expedition.paused||m.shieldActiveTimer>0)return false;
    m.brokenFor=0;m.frozenTimer=0;m.stagger=0;
    this.addFloatingText(m.x,m.y-45,'处决','#ffdf92',1.4);
    this.feedback.emit('smash',m.x,m.y,204,.45);soundEngine.playHeavySlam();
    this.applyDamageToMonster(m,Math.floor(m.maxHp*.1+this.stats.sheetDps*1.25),false,'physical',c,true);
    return true;
  }
  private react(m:MonsterEntity,c:CharacterSave,e:ElementType,dmg:number,skill?:string){
    const hand=weapon(c),counter=this.retaliation>0;
    const heavy=skill?.startsWith('art_')||skill==='vg_hammer'||skill==='vg_leap'||skill==='vg_earthshatter';
    const range=Math.hypot(m.x-this.playerX,m.y-this.playerY);
    if(hand==='dagger'){this.chainHits=Math.min(3,this.chainHits+1);this.chainEnd=2}
    if(hand==='spear'&&range>=95)dmg*=1.45;
    if(this.attuned==='blood')dmg*=1+.5*(1-this.hp/this.stats.maxHp);
    if(this.attuned==='spin'&&skill==='vg_whirlwind')this.mp=Math.min(this.stats.maxMp,this.mp+2);
    if(this.attuned==='shade'&&m.mark)dmg*=1.4;
    if(this.attuned==='storm'&&e==='lightning')m.shockTimer=2;
    if(this.attuned==='venom'&&hand==='bow'){m.poisonTimer=4;m.poisonDps=Math.max(m.poisonDps,dmg*.2)}
    if(m.tactic===0&&(m.brace??0)>0&&!heavy&&Math.cos(m.guardAngle!-Math.atan2(this.playerY-m.y,this.playerX-m.x))>.3)dmg*=.4;
    if(m.tier==='boss'){
      if((m.brokenFor??0)>0)dmg*=1.4;
      else{
        m.stagger=(m.stagger??0)+(counter?38:heavy?25:(m.armorBreakUntil??0)>this.totalTime?10:5);
        if(m.stagger>=100){
          m.stagger=0;m.brokenFor=3;m.frozenTimer=3;m.telegraph=undefined;m.shieldActiveTimer=0;
          this.addFloatingText(m.x,m.y-38,'破防 · 靠近按 E','#ffe28a',1.2);
        }
      }
    }
    if(counter){
      this.retaliation=0;
      if(c.classId==='ranger'){
        const a=Math.atan2(m.y-this.playerY,m.x-this.playerX);
        this.spawnPlayerProjectiles(a,3,560,7,'physical',.85,2,0,0,'#c5ffdc',false,this.playerX,this.playerY,'arrow');
        for(const p of this.projectiles.slice(-3))p.seek=m;
      }else if(c.classId==='arcanist'){
        dmg*=1.6;this.mp=Math.min(this.stats.maxMp,this.mp+15);
        this.feedback.emit('arcane',m.x,m.y,150,.38);
        for(const id of c.hotbar)this.skillCds[id]=Math.max(0,(this.skillCds[id]??0)-1.5);
      }else{dmg*=2;this.feedback.emit('slash',m.x,m.y,170,.35)}
    }
    let name='',element:ElementType='fire',radius=112;
    if(m.frozenTimer>0&&m.tier!=='boss'&&(heavy||this.attuned==='ice'||skill==='ar_fireball')){
      m.frozenTimer=0;name='碎冰';element='cold';
    }else if(skill==='ar_meteor'&&(m.gravity??0)>0){
      name='引力坍缩';element='chaos';radius=175;m.gravity=0;
    }else if(m.poisonTimer>0&&e==='fire'){
      name='毒气爆燃';m.poisonTimer=0;m.poisonDps=0;
    }else if(m.bleedTimer>0&&hand==='scythe'){
      name='鲜血收割';m.bleedTimer=0;m.bleedDps=0;this.healFraction(.025);element='physical';
    }else if(m.burnTime&&skill==='vg_whirlwind'){
      name='炎旋';m.burnTime=0;m.burnDps=0;radius=144;
    }else if(m.mark&&hand==='bow'){
      name='灵魂分裂';element='chaos';m.mark=0;
      this.spawnPlayerProjectiles(this.aimAngle,5,370,6,'chaos',.7,1,0,0,'#c5a6ff',true,m.x,m.y,'orb');
    }else if(e==='lightning'&&(m.wet||this.map.grove===2&&this.map.tiles[Math.floor(m.y/40)]?.[Math.floor(m.x/40)]==='hazard')){
      name='连锁感电';element='lightning';m.wet=0;radius=205;
    }else if(skill==='vg_hammer'&&this.attuned==='hammer'){
      name='雷霆重击';element='lightning';
    }
    if(e==='cold')m.wet=3;
    if(skill==='sr_snare'||skill==='sr_shadowstep')m.mark=4;
    if(skill==='art_axe')m.armorBreakUntil=this.totalTime+4;
    if(skill==='art_scythe'){m.bleedTimer=4;m.bleedDps=Math.max(m.bleedDps,dmg*.12)}
    if(e==='fire'&&skill){m.burnTime=3;m.burnDps=Math.max(m.burnDps??0,dmg*.08)}
    if(name){
      dmg*=1.45;
      this.addFloatingText(m.x,m.y-42,name,ELEMENT_COLORS[element],1.13);
      this.feedback.emit(impactKind(element,false,false),m.x,m.y,radius*1.8,.34);
      let count=0;
      for(const other of this.monsters){
        if(other===m||other.hp<=0||Math.hypot(other.x-m.x,other.y-m.y)>radius||!this.clearPath(m.x,m.y,other.x,other.y))continue;
        if(element==='lightning'){
          other.shockTimer=2;this.bolts.push({points:[{x:m.x,y:m.y},{x:other.x,y:other.y}],color:'#9cdafa',life:.18});
        }
        this.applyDamageToMonster(other,Math.round(dmg*.46),false,element,c,true);
        if(++count>=6)break;
      }
    }
    return Math.round(dmg);
  }
  private tickArt(dt:number,c:CharacterSave){
    this.techniqueCd=Math.max(0,this.techniqueCd-dt);
    this.blockTime=Math.max(0,this.blockTime-dt);
    this.blockCd=Math.max(0,this.blockCd-dt);
    this.justDashed=Math.max(0,this.justDashed-dt);
    this.retaliation=Math.max(0,this.retaliation-dt);
    this.chainEnd=Math.max(0,this.chainEnd-dt);
    if(!this.chainEnd)this.chainHits=0;
    if(this.chargeKind)this.charging=Math.min(1,this.charging+dt*1.25);
    if(this.spiritLife.length){
      this.spiritLife=this.spiritLife.filter(t=>t>this.totalTime);
      if(this.totalTime>=this.nextSpirit){
        this.nextSpirit=this.totalTime+.83;
        const m=this.monsters.find(m=>m.hp>0&&Math.hypot(m.x-this.playerX,m.y-this.playerY)<400&&this.clearPath(this.playerX,this.playerY,m.x,m.y));
        if(m)this.spawnPlayerProjectiles(Math.atan2(m.y-this.playerY,m.x-this.playerX),this.spiritLife.length,480,7,'chaos',.84,1,0,0,'#9fffea',false,this.playerX,this.playerY,'orb');
      }
    }
  }


  // Tactical decisions are staggered. Steering reuses the normal collision checks.
  private steer(m:MonsterEntity,dt:number,dist:number,dx:number,dy:number,sight:boolean,spd:number,c:CharacterSave){
    const role=m.tactic;
    if(role===undefined||m.tier==='boss'||m.tier==='dummy')return false;
    const move=(x:number,y:number,speed=spd)=>{
      const k=Math.min(1,speed*dt/Math.max(1,Math.hypot(x,y)));
      if(this.isWalkable(m.x+x*k,m.y,8))m.x+=x*k;
      if(this.isWalkable(m.x,m.y+y*k,8))m.y+=y*k;
    };
    const t=this.totalTime;
    if(m.brace)m.brace=Math.max(0,m.brace-dt);
    if(m.windup){
      const p=m.windup;p.timer-=dt;
      if(p.timer<=0){
        m.windup=undefined;
        if(role===7){
          if(m.hp<=0)return true;
          m.hp=0;m.deathHandled=true;
          this.feedback.emit('fire',p.x,p.y,180,.42);
        }else if(this.clearPath(m.x,m.y,p.x,p.y,8)){m.x=p.x;m.y=p.y}
        if(Math.hypot(this.playerX-p.x,this.playerY-p.y)<p.radius&&this.clearPath(p.x,p.y,this.playerX,this.playerY)){
          this.damagePlayer(12+this.map.monsterLevel*4,role===7?'fire':'physical',c,m);
        }
      }
      return true;
    }
    if(!sight)return false;
    if((m.think??0)<=t){
      m.think=t+.5+m.arcaneAngle%1*.2;
      if(role===0||role===2){
        m.buddy=this.monsters.find(n=>n!==m&&n.hp>0&&n.tier!=='boss'&&n.tier!=='dummy'&&
          (role===0?n.tactic===1||n.tactic===2:n.hp<n.maxHp*.7)&&Math.hypot(m.x-n.x,m.y-n.y)<265&&this.clearPath(m.x,m.y,n.x,n.y));
      }
      if((m.actionAt??0)<=t){
        if(role===0&&dist<245){
          m.brace=1.7;m.guardAngle=Math.atan2(dy,dx);m.actionAt=t+3.5;
          if(m.buddy)m.buddy.cover=m;
        }else if(role===2&&m.buddy){
          const ally=m.buddy;
          ally.hp=Math.min(ally.maxHp,ally.hp+ally.maxHp*.18);m.actionAt=t+5;
          this.bolts.push({points:[{x:m.x,y:m.y},{x:ally.x,y:ally.y}],color:'#8ef0b5',life:.4});
          this.addFloatingText(ally.x,ally.y-34,'祭司治疗','#88ff9e',.88);
        }else if(role===4&&m.hp<m.maxHp*.3&&!m.called){
          m.called=true;this.addFloatingText(m.x,m.y-36,'呼援','#ffc06e',1);
          this.spawnCursedWave(m.x,m.y,2);
        }else if(role===7&&dist<66||(role===3||role===6)&&dist<145&&
          (role!==6||this.lastAlert<t)){
          if(role===6)this.lastAlert=t+1.1;
          m.windup={x:role===7?m.x:this.playerX,y:role===7?m.y:this.playerY,timer:role===7?1:.65,radius:role===7?91:60};
          m.actionAt=t+4.2;m.attackCd=1.2;
          return true;
        }
      }
    }
    if(role===0&&m.buddy&&m.buddy.hp>0&&dist>55){
      const b=m.buddy;move(b.x-m.x+dx*65/dist,b.y-m.y+dy*65/dist);
      return true;
    }
    if(((role===1||role===2||role===5)&&dist<125)||(role===4&&m.called&&dist<180)){
      move(-dx*.85-dy*.35,-dy*.85+dx*.35);return true;
    }
    if((role===3||role===6)&&dist>100&&dist<310){
      const side=m.arcaneAngle>Math.PI?1:-1;
      move(dx-dy*side,dy+dx*side,spd*1.22);return true;
    }
    return false;
  }
  private drawTactics(ctx:CanvasRenderingContext2D){
    ctx.save();
    for(const m of this.monsters){
      if(m.hp<=0||(!m.brace&&!m.windup&&!m.mark&&!m.brokenFor)||this.map.visibility[Math.floor(m.y/40)]?.[Math.floor(m.x/40)]!==2)continue;
      if(m.brace){
        ctx.strokeStyle='#cbe9ff';ctx.lineWidth=4;ctx.beginPath();ctx.arc(m.x,m.y,25,m.guardAngle!-1.3,m.guardAngle!+1.3);ctx.stroke();
      }
      const p=m.windup;
      if(p){
        ctx.strokeStyle='#ff8252';ctx.fillStyle='#e44d3d40';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(p.x,p.y,p.radius,0,Math.PI*2);ctx.stroke();ctx.fill();
        ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(p.x,p.y);ctx.stroke();
      }
      if(m.mark||m.brokenFor){
        ctx.fillStyle='#ffdb95';ctx.textAlign='center';ctx.font='bold 14px sans-serif';ctx.fillText(m.brokenFor?'破防 · E':'◆',m.x,m.y-40);
      }
    }
    if(this.blockTime||this.charging||this.retaliation){
      ctx.strokeStyle=this.retaliation?'#7affdf':'#ffd586';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(this.playerX,this.playerY,29,-Math.PI/2,Math.PI*2*(this.chargeKind?this.charging:1)-Math.PI/2);ctx.stroke();
    }
    for(let i=0;i<this.spiritLife.length;i++){
      const a=this.totalTime*2+i*Math.PI*2/3;ctx.fillStyle='#94f3d3';ctx.beginPath();
      ctx.arc(this.playerX+Math.cos(a)*43,this.playerY+Math.sin(a)*29,5,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  public map: DungeonMap;
  public expedition:Expedition;
  private raidCasts=0;
  private souls=0;
  private windShot=false;
  private blinkReady=0;
  private lastArt?:{skill:SkillDef;time:number;angle:number;color:string;hand:string};
  private heldRelic?:string;
  public readonly training: TownTraining;
  private readonly feedback = new Feedback();
  public destination?: Destination;
  public route: Point[] = [];
  private routeTile = -1;
  private swingAngle = 0;
  public revealLoot = false;

  public navigate(target?: Destination) {
    this.destination = target;
    this.routeTile = -1;
    this.updateRoute();
  }

  private updateRoute() {
    const target = this.destination;
    if (!target || Math.hypot(target.x-this.playerX, target.y-this.playerY) < 38) {
      this.route = [];
      this.destination = undefined;
      return;
    }
    const {width,tileSize} = this.map;
    const tile = Math.floor(this.playerX/tileSize) + width * Math.floor(this.playerY/tileSize);
    if (tile === this.routeTile) return;
    this.routeTile = tile;
    this.route = chartRoute(this.map, {x:this.playerX,y:this.playerY}, target);
  }

  public visibleLoot(l: GroundLoot) {
    return this.revealLoot || l.id === TRAINING_LOOT || !!showDrop(l.equip);
  }

  public playerX: number;
  public playerY: number;
  public facing: 'down' | 'up' | 'left' | 'right' = 'down';
  public aimAngle = 0;
  public isMoving = false;
  public swingAnim = 0;
  public playerAnimTime = 0;

  public hp = 150;
  public mp = 100;
  public shield = 0;
  public hpFlasks = 5;
  public mpFlasks = 5;
  public dashCd = 0;
  public dashTimer = 0;
  public dashVx = 0;
  public dashVy = 0;
  public iframeTimer = 0;
  public skillCds: Record<string, number> = {};

  public buffs = {
    frenzy: 0,
    fortune: 0,
    warcry: 0,
    bloodrage: 0,
    imbue: 0,
    manashield: 0,
    windwalk: 0,
    ult: 0
  };

  public monsters: MonsterEntity[] = [];
  public projectiles: ProjectileEntity[] = [];
  private readonly spent:ProjectileEntity[]=[];
  private readonly sparks:Particle[]=[];
  private readonly labelsPool:FloatingText[]=[];
  private readonly bodies=new Grid<MonsterEntity>();
  private readonly smashables=new Grid<DungeonProp>();
  private indexed=0;
  private propsCount=-1;
  private nearby:MonsterEntity[]=[];
  private splash:MonsterEntity[]=[];
  private propsNear:DungeonProp[]=[];
  private sightTile=-1;
  private updateSight(){
    const tile=Math.floor(this.playerX/TILE_SIZE)+this.map.width*Math.floor(this.playerY/TILE_SIZE);
    if(tile!==this.sightTile){this.sightTile=tile;updateFOV(this.map,this.playerX,this.playerY,11)}
  }
  private launch(data:Omit<ProjectileEntity,'hitIds'>){
    let p=this.spent.pop();
    if(!p)p={...data,hitIds:new Set<string>()};
    else {
      p.hitIds.clear();
      p.source=undefined;p.seek=undefined;p.skill=undefined;p.rune=undefined;p.shape=undefined;p.travelled=0;
      Object.assign(p,data);
    }
    this.projectiles.push(p);
  }
  public zones: GroundZoneEntity[] = [];
  public slashes: SlashEffect[] = [];
  public bolts: ChainBoltVisual[] = [];
  public particles: Particle[] = [];
  public bloodDecals: FloorDecal[] = [];
  public floatingTexts: FloatingText[] = [];
  public groundLoots: GroundLoot[] = [];
  public afterimages: { x: number; y: number; life: number }[] = [];

  public keysDown = new Set<string>();
  // A press and release can both arrive before the next animation frame.
  private pendingMoves = new Set<MoveKeyCode>();
  public imeKeyTimers = new Map<string, number>();
  public mouseLeftDown = false;
  public mouseRightDown = false;
  public mouseScreenX = 0;
  public mouseScreenY = 0;
  public cameraX = 0;
  public cameraY = 0;
  public shakeMag = 0;
  public hitstopTimer = 0;
  public bannerMsg: { title: string; sub: string; color: string; timer: number } | null = null;

  // Dummy DPS meter rolling 4s window
  private dummyHits: { time: number; dmg: number }[] = [];
  private dummyMaxHit = 0;
  private dummyTotal = 0;
  private totalTime = 0;
  private seq = 1;
  private frozenFor = 0;
  private castRune?: string;
  private casting?: string;
  private imbuedElement: ElementType = 'lightning';
  private imbueChains = 1;
  private reflectShield = false;
  private aftershocks: { x: number; y: number; radius: number; ratio: number; element: ElementType; due: number }[] = [];
  private renderedView?: { left: number; top: number; width: number; height: number };
  private labels: { id: string; left: number; top: number; width: number; height: number; loot: boolean }[] = [];
  private lootMisses = 0;
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;

  public stats: ComputedStats;
  public onMutateAccount: (mutator: (prev: AccountSaveState) => AccountSaveState) => void;
  public onOpenNpcPanel: (panel: NpcPanelKind) => void;
  public onRequestFloorChange: (mode: 'town' | 'next_floor' | 'advance_difficulty') => void;

  constructor(
    map: DungeonMap,
    char: CharacterSave,
    callbacks: {
      onMutateAccount: (mutator: (prev: AccountSaveState) => AccountSaveState) => void;
      onOpenNpcPanel: (panel: NpcPanelKind) => void;
      onRequestFloorChange: (mode: 'town' | 'next_floor' | 'advance_difficulty') => void;
    }
  ) {
    this.map = map;
    this.playerX = map.spawnX;
    this.playerY = map.spawnY;
    this.cameraX = this.playerX;
    this.cameraY = this.playerY;
    this.onMutateAccount = callbacks.onMutateAccount;
    this.onOpenNpcPanel = callbacks.onOpenNpcPanel;
    this.onRequestFloorChange = callbacks.onRequestFloorChange;

    this.stats = computeCharacterStats(char, map.difficulty);
    this.lootMisses = char.pityCounter;
    this.heldRelic=char.equipment.mainHand?.uniqueId;
    this.hp = this.stats.maxHp;
    this.mp = char.classId === 'vanguard' ? Math.min(25, this.stats.maxMp) : this.stats.maxMp;

    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 960;
    this.lightCanvas.height = 540;
    this.lightCtx = this.lightCanvas.getContext('2d')!;

    this.attuned=resonance(char)?.id;
    this.populateMonsters();
    if(!map.isTown&&!map.expedition&&map.grove===undefined){
      const tactics:Record<string,number>={m_skel_shield:0,m_bone_archer:1,m_orc_shaman:2,m_void_stalker:3,m_goblin:4,m_imp:5,m_orc_war:6,m_goo_small:7,m_necro:2};
      for(const m of this.monsters)if(m.tier!=='boss')m.tactic=tactics[m.tpl.id];
    }
    this.chapter=new Chronicle(this,char);
    this.expedition=new Expedition(this);
    this.training = new TownTraining(this, char);
    if(map.grove!==undefined)this.showBanner(map.title,this.chapter.goal,'#94ebcc');
    else if (!map.expedition) this.showBanner(map.title, map.isTown ? '整备装备、锻造符文或测试木桩秒伤' : '清剿深渊魔物，搜寻暗金光柱与远古符文', '#ffd27d');
  }

  public showBanner(title: string, sub: string, color = '#ffd27d') {
    this.bannerMsg = { title, sub, color, timer: 3.4 };
  }

  public refreshStats(char: CharacterSave) {
    this.attuned=resonance(char)?.id;
    if(this.attuned!=='soul')this.spiritLife.length=0;
    if(this.heldRelic!==char.equipment.mainHand?.uniqueId){
      this.heldRelic=char.equipment.mainHand?.uniqueId;
      this.souls=this.raidCasts=0;this.windShot=false;
    }
    for (const [skill, buff] of Object.entries(TOGGLES)) {
      if (buff && !char.hotbar.includes(skill)) this.buffs[buff] = 0;
    }
    this.stats = computeCharacterStats(char, this.map.difficulty, {
      frenzy: this.buffs.frenzy > 0,
      fortune: this.buffs.fortune > 0,
      warcry: this.buffs.warcry > 0,
      bloodrage: this.buffs.bloodrage > 0,
      manashield: this.buffs.manashield > 0,
      windwalk: this.buffs.windwalk > 0,
      ult: this.buffs.ult > 0
    });
    if(this.expedition.has(2))this.stats.maxHp=Math.max(1,Math.floor(this.stats.maxHp*.7));
    this.hp = Math.min(this.hp, this.stats.maxHp);
    this.mp = Math.min(this.mp, this.stats.maxMp);
  }

  private populateMonsters() {
    this.monsters = [];
    if (this.map.isTown) {
      // Place attackable DPS Training Dummy in Ashenhaven Sanctuary courtyard!
      this.monsters.push({
        id: 'town_dummy',
        tpl: {
          id: 'dummy',
          name: '试炼木桩 (DPS测试)',
          biomes: ['town'],
          staticKey: 'dummy',
          role: 'tank',
          element: 'physical',
          hpMult: 9999,
          dmgMult: 0,
          speed: 0,
          radius: 18,
          xpMult: 0
        },
        name: '试炼木桩 (秒伤测试)',
        x: 14.5 * TILE_SIZE,
        y: 15.8 * TILE_SIZE,
        vx: 0,
        vy: 0,
        hp: 10_000_000,
        maxHp: 10_000_000,
        level: this.stats.level,
        tier: 'dummy',
        affixes: [],
        facingLeft: false,
        animTime: 0,
        hitFlash: 0,
        attackCd: 999,
        specialCd: 999,
        arcaneAngle: 0,
        shieldActiveTimer: 0,
        frozenTimer: 0,
        bleedDps: 0,
        bleedTimer: 0,
        poisonDps: 0,
        poisonTimer: 0,
        shockTimer: 0
      });
      return;
    }

    const mLvl = this.map.monsterLevel;
    // Smooth exponential monster HP & Damage scaling across Lv.1 .. Lv.100 matching multi-bucket player progression
    const baseHp = (52 + mLvl * 26 + Math.pow(mLvl, 2.08) * 1.45) * (this.map.mapModifiers?.monsterHpMult ?? 1);
    const basePool = MONSTER_TEMPLATES.filter((m) => m.biomes.includes(this.map.biome));
    const pool = basePool.length > 0 ? basePool : MONSTER_TEMPLATES;
    const affixKeys = Object.keys(ELITE_AFFIXES) as EliteAffixId[];

    const rollAffixes = (cnt: number): EliteAffixId[] => {
      const copy = [...affixKeys];
      const out: EliteAffixId[] = [];
      while (out.length < cnt && copy.length > 0) {
        const idx = Math.floor(Math.random() * copy.length);
        out.push(copy.splice(idx, 1)[0]);
      }
      return out;
    };

    if (this.map.mapTier === 17) {
      // Lv.100 Uber Azathoth Pinnacle Fight!
      const bossRoom = this.map.rooms[this.map.rooms.length - 1];
      this.monsters.push({
        id: `boss_pinnacle`,
        tpl: PINNACLE_AZATHOTH,
        name: PINNACLE_AZATHOTH.name,
        x: (bossRoom.cx + 0.5) * TILE_SIZE,
        y: (bossRoom.cy + 0.5) * TILE_SIZE,
        vx: 0,
        vy: 0,
        hp: Math.round(baseHp * PINNACLE_AZATHOTH.hpMult),
        maxHp: Math.round(baseHp * PINNACLE_AZATHOTH.hpMult),
        level: 100,
        tier: 'boss',
        affixes: ['arcane', 'frozen', 'vortex', 'molten'],
        facingLeft: false,
        animTime: 0,
        hitFlash: 0,
        attackCd: 1.5,
        specialCd: 3.5,
        arcaneAngle: 0,
        shieldActiveTimer: 0,
        frozenTimer: 0,
        bleedDps: 0,
        bleedTimer: 0,
        poisonDps: 0,
        poisonTimer: 0,
        shockTimer: 0
      });
      return;
    }

    const extraAffixByDiff = this.map.difficulty === 'normal' ? 0 : this.map.difficulty === 'nightmare' ? 1 : 2;

    for (const room of this.map.rooms) {
      if (room.tag === 'start') continue;

      if (room.tag === 'boss') {
        const isActEnd = !this.map.mapTier && this.map.floorInAct === 5;
        let bossTpl: MonsterTemplate;
        if (this.map.mapTier && this.map.mapTier >= 13) {
          // High-tier T13..T16 Abyssal Maps are guarded by the 4 Abyssal Apostles who drop Pinnacle Keys!
          bossTpl = APOSTLE_BOSSES[(this.map.mapTier + this.map.act) % APOSTLE_BOSSES.length];
        } else if (isActEnd || this.map.mapTier) {
          bossTpl = ACT_BOSSES[this.map.act] ?? ACT_BOSSES[1];
        } else {
          // Floor Sub-boss Overlord
          bossTpl = pool[pool.length - 1];
        }
        const ritual=this.map.ritual && rituals[this.map.ritual];
        if(ritual) bossTpl={...ACT_BOSSES[ritual.act], name:ritual.name,hpMult:9,dmgMult:1.35,xpMult:5};
        const hpMult = ritual ? bossTpl.hpMult : isActEnd || this.map.mapTier ? bossTpl.hpMult : Math.max(6.5,bossTpl.hpMult*3.8);
        const bossName = ritual || isActEnd || this.map.mapTier ? bossTpl.name : '深渊层主 · 狂暴'+bossTpl.name;
        this.monsters.push({
          id: `mob_boss_${this.seq++}`,
          tpl: bossTpl,
          name: bossName,
          x: (room.cx + 0.5) * TILE_SIZE,
          y: (room.cy + 0.5) * TILE_SIZE,
          vx: 0,
          vy: 0,
          hp: Math.round(baseHp * hpMult),
          maxHp: Math.round(baseHp * hpMult),
          level:ritual ? mLvl : mLvl+2,
          tier: 'boss',
          affixes:ritual?[ritual.affix]:rollAffixes(Math.min(4, 1 + extraAffixByDiff + (isActEnd ? 1 : 0))),
          facingLeft: false,
          animTime: 0,
          hitFlash: 0,
          attackCd: 1.2,
          specialCd: 3.0,
          arcaneAngle: 0,
          shieldActiveTimer: 0,
          frozenTimer: 0,
          bleedDps: 0,
          bleedTimer: 0,
          poisonDps: 0,
          poisonTimer: 0,
          shockTimer: 0
        });
        continue;
      }

      const packCount = 4 + Math.floor(Math.random() * 4) + (this.map.mapTier ? 2 : 0);
      for (let i = 0; i < packCount; i++) {
        const mx = (room.x + 1.5 + Math.random() * Math.max(1, room.w - 3)) * TILE_SIZE;
        const my = (room.y + 1.5 + Math.random() * Math.max(1, room.h - 3)) * TILE_SIZE;
        const tpl = pool[Math.floor(Math.random() * pool.length)];

        let tier: MonsterEntity['tier'] = 'normal';
        let affixes: EliteAffixId[] = [];
        if (room.tag === 'elite' && i === 0) {
          tier = 'rare';
          affixes = rollAffixes(Math.min(4, 2 + extraAffixByDiff));
        } else if ((room.tag === 'elite' && i <= 2) || Math.random() < 0.14) {
          tier = 'champion';
          affixes = rollAffixes(Math.min(3, 1 + Math.floor(extraAffixByDiff * 0.6)));
        }

        const tierHpMult = tier === 'rare' ? 3.8 : tier === 'champion' ? 2.2 : 1.0;
        const juggMult = affixes.includes('juggernaut') ? 1.35 : 1.0;
        const finalHp = Math.round(baseHp * tpl.hpMult * tierHpMult * juggMult);

        this.monsters.push({
          id: `mob_${this.seq++}`,
          tpl,
          name: tier === 'rare' ? `★ 头目 · ${tpl.name}` : tier === 'champion' ? `精英 · ${tpl.name}` : tpl.name,
          x: this.isWalkable(mx, my, 8) ? mx : (room.cx + 0.5) * TILE_SIZE,
          y: this.isWalkable(mx, my, 8) ? my : (room.cy + 0.5) * TILE_SIZE,
          vx: 0,
          vy: 0,
          hp: finalHp,
          maxHp: finalHp,
          level: mLvl + (tier === 'rare' ? 1 : 0),
          tier,
          affixes,
          facingLeft: Math.random() < 0.5,
          animTime: Math.random() * 5,
          hitFlash: 0,
          attackCd: 0.6 + Math.random() * 0.8,
          specialCd: 2.5 + Math.random() * 2.5,
          arcaneAngle: Math.random() * Math.PI * 2,
          shieldActiveTimer: 0,
          frozenTimer: 0,
          bleedDps: 0,
          bleedTimer: 0,
          poisonDps: 0,
          poisonTimer: 0,
          shockTimer: 0
        });
      }
    }
  }

  public isWalkable(worldX: number, worldY: number, pad = 10): boolean {
    if (!Number.isFinite(worldX) || !Number.isFinite(worldY)) return false;
    const minX = Math.floor((worldX - pad) / TILE_SIZE);
    const minY = Math.floor((worldY - pad) / TILE_SIZE);
    for (let y = minY; y <= Math.floor((worldY + pad) / TILE_SIZE); y++) {
      for (let x = minX; x <= Math.floor((worldX + pad) / TILE_SIZE); x++) {
        const tile = this.map.tiles[y]?.[x];
        if (tile && tile !== 'wall' && tile !== 'void') continue;
        const dx = Math.max(x * TILE_SIZE - worldX, 0, worldX - (x + 1) * TILE_SIZE);
        const dy = Math.max(y * TILE_SIZE - worldY, 0, worldY - (y + 1) * TILE_SIZE);
        if (!pad || dx * dx + dy * dy < pad * pad) return false;
      }
    }
    return true;
  }

  private clearPath(x: number, y: number, tx: number, ty: number, pad = 1) {
    const steps = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / 5));
    for (let i = 1; i <= steps; i++) {
      if (!this.isWalkable(x + (tx - x) * i / steps, y + (ty - y) * i / steps, pad)) return false;
    }
    return true;
  }

  private movePlayer(dx: number, dy: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 5));
    for (let i = 0; i < n; i++) {
      if (this.isWalkable(this.playerX + dx / n, this.playerY)) this.playerX += dx / n;
      if (this.isWalkable(this.playerX, this.playerY + dy / n)) this.playerY += dy / n;
    }
  }

  public screenToWorld(width: number, height: number) {
    const view = this.renderedView;
    const valid = view && view.width === width && view.height === height;
    return {
      x: (valid ? view.left : Math.floor(this.cameraX - width / 2)) + this.mouseScreenX,
      y: (valid ? view.top : Math.floor(this.cameraY - height / 2)) + this.mouseScreenY
    };
  }

  private labelAt(x: number, y: number, loot: boolean) {
    for (let i = this.labels.length - 1; i >= 0; i--) {
      const b = this.labels[i];
      if (b.loot === loot && x >= b.left && x <= b.left + b.width &&
          y >= b.top && y <= b.top + b.height) return b.id;
    }
  }

  private lootAt(x: number, y: number) {
    const id = this.labelAt(x, y, true);
    return this.groundLoots.find(l => this.visibleLoot(l) && (id ? l.id === id :
      ['equip', 'apostle_key', 'socketable'].includes(l.kind) && Math.hypot(l.x - x, l.y - y) <= 15));
  }

  public clickTarget(char: CharacterSave, x: number, y: number) {
    const loot = this.lootAt(x, y);
    if (loot) {
      if (Math.hypot(loot.x - this.playerX, loot.y - this.playerY) > 145 ||
          !this.clearPath(this.playerX, this.playerY, loot.x, loot.y)) {
        this.addFloatingText(this.playerX, this.playerY - 30, '请靠近战利品', '#ffd27d');
      } else this.pickupLoot(loot.id);
      return true;
    }
    const id = this.labelAt(x, y, false);
    const prop = this.map.props.find(p => !p.broken && !p.opened && p.kind !== 'vase' && p.kind !== 'crate' &&
      (id ? p.id === id : Math.hypot(p.x - x, p.y - y) < 22));
    if (!prop) return false;
    if (!this.interactNearestProp(char, prop.id)) {
      this.addFloatingText(this.playerX, this.playerY - 30, '请靠近交互目标', '#ffd27d');
    }
    return true;
  }

  public useFlask(kind: 'hp' | 'mp') {
    if (kind === 'hp') {
      if (this.hpFlasks <= 0 || this.hp >= this.stats.maxHp) return;
      this.expedition.record({potion:1});this.expedition.drank=true;this.hpFlasks--;
      const heal = Math.round(this.stats.maxHp * 0.42 * this.stats.flaskEff);
      this.hp = Math.min(this.stats.maxHp, this.hp + heal);
      soundEngine.playPotion();
      this.addFloatingText(this.playerX, this.playerY - 26, `+${heal}`, '#5cff7d', 1.1);
    } else {
      if (this.mpFlasks <= 0 || this.mp >= this.stats.maxMp) return;
      this.expedition.drank=true;this.mpFlasks--;
      const gain = Math.round(this.stats.maxMp * 0.48 * this.stats.flaskEff);
      this.mp = Math.min(this.stats.maxMp, this.mp + gain);
      soundEngine.playPotion();
      this.addFloatingText(this.playerX, this.playerY - 26, `+${gain}`, '#63b8ff', 1.1);
    }
  }

  public pressKeyEvent(e: KeyLikeEvent): MoveKeyCode | null {
    const moveKey = resolveMoveKey(e);
    if (!moveKey) return null;
    if (!this.keysDown.has(moveKey)) this.pendingMoves.add(moveKey);
    this.keysDown.add(moveKey);
    if (isImeKeyEvent(e)) {
      this.imeKeyTimers.set(moveKey, 0.55);
    } else {
      this.imeKeyTimers.delete(moveKey);
    }
    return moveKey;
  }

  public releaseKeyEvent(e: KeyLikeEvent): void {
    const key = resolveMoveKey(e);
    if (!key) return;
    this.keysDown.delete(key);
    this.imeKeyTimers.delete(key);
  }

  public resetInput() {
    this.chargeKind=undefined;this.charging=0;
    this.keysDown.clear();
    this.pendingMoves.clear();
    this.revealLoot = false;
    this.imeKeyTimers.clear();
    this.mouseLeftDown = this.mouseRightDown = false;
  }

  public getMoveVector(keys: ReadonlySet<string> = this.keysDown): { mx: number; my: number } {
    let mx = 0;
    let my = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    return { mx, my };
  }

  public triggerDash() {
    if (this.expedition.paused||this.frozenFor > 0 || this.dashCd > 0) return;
    this.windShot=this.heldRelic==='exp_bw_1';
    this.expedition.dashes++;this.expedition.lastDash=this.expedition.clock;
    this.expedition.record({dash:1});
    this.dashCd = Math.max(1.1, 2.2 * (1 - this.stats.cdr * 0.5));
    this.feedback.emit('dash', this.playerX, this.playerY+9, 92, 0.29);
    this.dashTimer = 0.2;
    this.iframeTimer = 0.28;
    this.justDashed=.135;
    const near=(p:Point,r:number)=>Math.hypot(p.x-this.playerX,p.y-this.playerY)<=r&&this.clearPath(p.x,p.y,this.playerX,this.playerY);
    if(this.monsters.some(m=>{
      const p=m.windup??m.telegraph;
      return m.hp>0&&p&&p.timer<=.135&&(!m.telegraph||m.telegraph.kind==='slam')&&near(p,p.radius);
    }))this.perfect();
    const { mx, my } = this.getMoveVector();
    const angle = mx !== 0 || my !== 0 ? Math.atan2(my, mx) : this.aimAngle;
    this.dashVx = Math.cos(angle) * 490;
    this.dashVy = Math.sin(angle) * 490;
    soundEngine.playDash();
    this.spawnParticles(this.playerX, this.playerY, '#d8e6ff', 12, 110);
  }

  public interactNearestProp(char: CharacterSave, propId?: string): boolean {
    const id = propId ?? this.findNearestPrompt()?.propId;
    const prop = this.map.props.find(p => p.id === id);
    if (!prop || prop.opened || prop.broken || Math.hypot(prop.x - this.playerX, prop.y - this.playerY) > 120 ||
        !this.clearPath(this.playerX, this.playerY, prop.x, prop.y)) return false;

    if(prop.id==='workshop'){this.openBook?.();return true}
    if(this.chapter.interact(prop))return true;
    if(this.expedition.interact(prop,char))return true;
    if (prop.kind === 'npc_blacksmith') {
      this.onOpenNpcPanel('blacksmith');
      return true;
    }
    if (prop.kind === 'npc_runemaster') {
      this.onOpenNpcPanel('runemaster');
      return true;
    }
    if (prop.kind === 'npc_gambler') {
      this.onOpenNpcPanel('gambler');
      return true;
    }
    if (prop.kind === 'npc_stash') {
      this.onOpenNpcPanel('stash');
      return true;
    }
    if (prop.kind === 'npc_waypoint') {
      this.onOpenNpcPanel('waypoint');
      return true;
    }
    if (prop.kind === 'portal_town') {
      this.onRequestFloorChange('town');
      return true;
    }
    if (prop.kind === 'portal_next') {
      const bossAlive = this.monsters.some((m) => m.tier === 'boss' && m.hp > 0);
      if (bossAlive) {
        this.showBanner('传送裂隙封印中', '需先击败本层守卫首领方可通行！', '#ff5e5e');
        return true;
      }
      if (this.map.mapTier) {
        this.onRequestFloorChange('town');
      } else if (this.map.globalFloor < 25) {
        this.onRequestFloorChange('next_floor');
      } else {
        this.onRequestFloorChange('advance_difficulty');
      }
      return true;
    }
    if (prop.kind === 'chest' && !prop.opened) {
      prop.opened = true;
      soundEngine.playCoin();
      if (prop.id === TRAINING_CHEST) this.training.open(char, prop.x, prop.y);
      else {this.expedition.record({chest:1});this.spawnChestRewards(prop.x, prop.y, char, 2, false);}
      this.feedback.emit('gold', prop.x, prop.y, 110, 0.48);
      return true;
    }
    if (prop.kind === 'cursed_chest' && !prop.opened && prop.curseTimer === undefined) {
      prop.curseTimer = 30;
      prop.curseKills = 0;
      prop.curseTargetKills = 12;
      this.showBanner('诅咒宝箱试炼开启！', '30 秒内击败 12 只涌出的深渊魔物赢取传奇宝箱！', '#ff8c38');
      this.spawnCursedWave(prop.x, prop.y, 6, prop.id);
      return true;
    }
    if (prop.kind.startsWith('shrine_') && !prop.opened) {
      this.expedition.record({shrine:1});
      prop.opened = true;
      soundEngine.playCraft();
      if (prop.kind === 'shrine_blood') {
        this.hp = Math.max(1, Math.round(this.hp * 0.75));
        this.spawnChestRewards(prop.x, prop.y, char, 2, true);
        this.showBanner('鲜血献祭完成', '生命化作璀璨战利品！', '#ff4d5e');
      } else if (prop.kind === 'shrine_frenzy') {
        this.buffs.frenzy = 45;
        this.refreshStats(char);
        this.showBanner('狂战余烬祝福', '45 秒内攻速、施法、冷却与移速大幅飙升！', '#ff9d3b');
      } else if (prop.kind === 'shrine_fortune') {
        this.buffs.fortune = 60;
        this.refreshStats(char);
        for (let i = 0; i < 6; i++) {
          this.dropGold(prop.x + (Math.random() - 0.5) * 60, prop.y + (Math.random() - 0.5) * 60, 40 + this.map.monsterLevel * 15);
        }
        this.showBanner('贪婪寻宝神龛', '60 秒内装备寻宝率(MF) +150%！', '#ffe066');
      } else if (prop.kind === 'shrine_vaal') {
        this.groundLoots.push({
          id: `loot_${this.seq++}`,
          x: prop.x,
          y: prop.y + 18,
          dropAnim: 1,
          kind: 'currency',
          currencyId: 'vaal',
          currencyAmount: 1
        });
        this.spawnCursedWave(prop.x, prop.y, 4);
        this.showBanner('瓦尔腐化降临', '掉落【瓦尔腐化宝珠】，当心腐化守卫！', '#ff2e55');
      }
      return true;
    }
    return false;
  }

  public spawnCursedWave(cx: number, cy: number, count: number, curseId?: string) {
    const basePool = MONSTER_TEMPLATES.filter((m) => m.biomes.includes(this.map.biome));
    const pool = basePool.length > 0 ? basePool : MONSTER_TEMPLATES;
    const mLvl = this.map.monsterLevel;
    const baseHp = 52 + mLvl * 26 + Math.pow(mLvl, 2.08) * 1.45;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      let sx = cx + Math.cos(ang) * 95;
      let sy = cy + Math.sin(ang) * 95;
      if (!this.clearPath(cx, cy, sx, sy, 8)) {
        sx = cx + Math.cos(ang) * 35;
        sy = cy + Math.sin(ang) * 35;
        if (!this.isWalkable(sx, sy, 8)) continue;
      }
      const tpl = pool[Math.floor(Math.random() * pool.length)];
      const hp = Math.round(baseHp * tpl.hpMult * 1.25);
      this.monsters.push({
        id: `mob_wave_${this.seq++}`, curseId,
        tpl,
        name: `诅咒魔裔 · ${tpl.name}`,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        hp,
        maxHp: hp,
        level: mLvl,
        tier: i === 0 ? 'champion' : 'normal',
        affixes: i === 0 ? ['fast'] : [],
        facingLeft: false,
        animTime: 0,
        hitFlash: 0,
        attackCd: 0.5,
        specialCd: 3,
        arcaneAngle: 0,
        shieldActiveTimer: 0,
        frozenTimer: 0,
        bleedDps: 0,
        bleedTimer: 0,
        poisonDps: 0,
        poisonTimer: 0,
        shockTimer: 0
      });
    }
  }

  public castSkillSlot(slotIdx: number, char: CharacterSave, targetWorldX: number, targetWorldY: number, held = false) {
    const skillId = char.hotbar[slotIdx];
    const hand=weapon(char);
    const source=SKILL_MAP[skillId];
    const skill=source && adapt(source,hand);
    if (this.expedition.paused || !skill || char.dead || this.hp <= 0 || this.frozenFor > 0 ||
        !Number.isFinite(targetWorldX) || !Number.isFinite(targetWorldY)) return;
    const granted = skill.id === 'ar_blink' && this.stats.activeRunewordIds.has('rw_enigma');
    if (skill.classId !== char.classId && !granted) return;
    const toggle = TOGGLES[skillId];
    if (toggle && held) return;
    if (toggle && this.buffs[toggle] > 0) {
      this.buffs[toggle] = 0;
      this.refreshStats(char);
      return;
    }
    if (!granted && char.level < skill.unlockCharLvl) {
      this.addFloatingText(this.playerX, this.playerY - 30, `需 Lv.${skill.unlockCharLvl} 解锁`, '#ff7373', 0.9);
      return;
    }

    if ((this.skillCds[skill.id] ?? 0) > 0) return;

    const baseSkillLvl = skill.classId !== char.classId ? 1 : Math.max(1, char.skillLevels[skill.id] ?? 1);
    const effSkillLvl = baseSkillLvl + this.stats.allSkillsBonus;
    const runeId = char.selectedSkillRunes[skill.id];
    const activeRune = skill.runes.find((r) => r.id === runeId && baseSkillLvl >= r.unlockSkillLvl);

    const element: ElementType = activeRune?.elementOverride ?? skill.element;
    const bloodMagic = this.stats.activeKeystones.has('blood_magic');
    const berserkFree = !bloodMagic && char.ascendancy === 'berserker' && this.hp < this.stats.maxHp * 0.5;
    const cost = berserkFree ? 0 : Math.max(0, Math.round(skill.baseCost * (activeRune?.costMult ?? 1) * (1 - this.stats.costRed)));
    const lifeCost = (bloodMagic ? cost : 0) + (skillId === 'vg_bloodrage' && activeRune?.id !== 'vg_br_r1'
      ? Math.ceil(this.stats.maxHp * 0.1) : 0);
    if (this.hp <= lifeCost || (!bloodMagic && this.mp < cost)) {
      this.addFloatingText(this.playerX, this.playerY - 28,
        this.hp <= lifeCost ? '生命不足' : CLASS_META[char.classId].resourceName + '不足', '#ff6b6b', 0.85);
      return;
    }
    this.hp -= lifeCost;
    if (!bloodMagic) this.mp -= cost;

    if (skill.generatesResource) {
      const gen = activeRune?.specialTag !== 'extra_rage' ? skill.generatesResource :
        skillId === 'vg_cleave' ? 22 : skill.generatesResource * 2;
      this.mp = Math.min(this.stats.maxMp, this.mp + gen);
    }

    // Cooldown calculation
    const speed = (basic(skill) ? hand==='staff' : skill.classId==='arcanist') ? this.stats.castSpeedMult :
      this.stats.atkSpeedMult + (char.ascendancy === 'berserker' && this.hp < this.stats.maxHp / 2 ? 0.2 : 0);
    const speedFactor = 1 / (this.stats.attackRate * speed * (activeRune?.id === 'vg_cleave_r1' ? 1.2 : 1));
    const finalCd =
      skill.cooldown === 0
        ? Math.max(0.14, speedFactor * 0.72)
        : Math.max(0.06, skill.cooldown * (activeRune?.cdMult ?? 1) * (1 - this.stats.cdr) / (skill.cooldown <= 0.7 ? speed : 1));
    const id=char.equipment.mainHand?.uniqueId;
    this.skillCds[skill.id] = finalCd/(id==='exp_sw_1'&&skill.cooldown<=.7?1+.6*(1-this.hp/this.stats.maxHp):1);
    this.raidCasts++;
    this.expedition.record({cast:1,basic:Number(basic(skill)),moving:Number(this.isMoving),second:Number(skill.baseCost>0)});

    const angle = Math.atan2(targetWorldY - this.playerY, targetWorldX - this.playerX);
    this.aimAngle = angle;
    this.updateFacingFromAngle(angle);
    this.swingAngle = angle;
    this.swingAnim = 0.24;

    const skillLvlMult = 1 + (effSkillLvl - 1) * 0.085;
    const runeDmgMult = activeRune?.dmgMult ?? 1;
    const radiusMult = this.stats.areaRadiusMult * (activeRune?.radiusMult ?? 1);

    const rune = activeRune?.id;
    const heal = CAST_HEALS[rune ?? ''] ?? (skillId === 'vg_revenge' ? 0.08 : 0);
    if (heal) this.healFraction(heal);
    if (rune === 'ar_msd_r2') this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * 0.4);
    if (skillId === 'ar_archon') this.mp = this.stats.maxMp;
    if (activeRune?.specialTag === 'grant_shield' || rune === 'sr_tb_r3' || skillId === 'vg_charge') {
      const fraction = rune === 'vg_wc_r3' ? 0.30 : rune === 'vg_br_r1' || rune === 'sr_ww_r2' ? 0.25 :
        skillId === 'vg_charge' ? 0.12 : skill.behavior === 'ult_transform' ? 0.6 : 0.28;
      this.shield = Math.max(this.shield, Math.round(this.stats.maxHp * fraction));
    }
    this.castRune = rune;
    this.casting = skill.id;
    try {
      const strike=()=>this.executeSkillBehavior(skill, activeRune?.specialTag, element, angle, targetWorldX, targetWorldY, skillLvlMult * runeDmgMult, radiusMult, activeRune?.projBonus ?? 0, char);
      this.lastArt={skill,time:this.totalTime,angle,hand,color:element==='physical'?styles[hand].color:ELEMENT_COLORS[element]};
      strike();
      if(basic(skill)&&hand==='staff')this.focus=Math.min(3,this.focus+1);
      if(this.attuned==='flame'&&skillId==='ar_fireball'&&++this.fireballs%3===0)strike();
      if(this.attuned==='rain'&&skillId==='sr_multishot')this.spawnPlayerProjectiles(angle,3,610,7,element,.8,1,0,0,'#fcba65',false,this.playerX,this.playerY,'arrow');
      const run=this.expedition;
      if(run.has(5)&&['melee_arc','projectile','chain_arc','slam_aoe','self_nova','target_rain','beam_ray'].includes(skill.behavior)&&Math.random()<.35)strike();
      if(run.has(0))this.spawnPlayerProjectiles(angle,2,560,6,'physical',.48,1,0,0,'#fff7a3',false,this.playerX,this.playerY,'arrow');
      if(id==='exp_bw_1'&&this.windShot){
        this.windShot=false;this.spawnPlayerProjectiles(angle,20,640,9,'physical',1.15,3,0,0,'#a1ffce',true,this.playerX,this.playerY,'arrow');
      }
      if(id==='exp_sc_1'&&this.souls>=5){
        this.souls=0;this.feedback.emit('arcane',this.playerX,this.playerY,350,.54);
        this.hitMonstersInRadius(this.playerX,this.playerY,185,'chaos',3.5,true,char);
      }
      if(id==='exp_ax_1'||(id==='exp_st_1'||run.has(1))&&this.raidCasts%5===0){
        const fire=id==='exp_st_1',dist=Math.min(id==='exp_ax_1'?60:425,Math.hypot(targetWorldX-this.playerX,targetWorldY-this.playerY));
        const x=this.playerX+dist*Math.cos(angle),y=this.playerY+dist*Math.sin(angle);
        if(this.clearPath(this.playerX,this.playerY,x,y)){
          this.feedback.emit(fire?'fire':'bolt',x,y,230,.45);
          this.slashes.push({x,y,angle,radius:110,color:fire?'#ff9a4a':'#89ddff',fullCircle:true,life:.31,maxLife:.31});
          this.hitMonstersInRadius(x,y,110,fire?'fire':'lightning',id==='exp_ax_1'?.8:3,false,char);
          soundEngine.playSpell(fire?'fire':'lightning');
        }
      }
    } finally {
      this.castRune = this.casting = undefined;
    }
  }

  private healFraction(fraction: number) {
    const h = Math.round(this.stats.maxHp * fraction);
    this.hp = Math.min(this.stats.maxHp, this.hp + h);
    this.addFloatingText(this.playerX, this.playerY - 28, '+' + h, '#5cff7d');

  }

  private rollPlayerDamage(element: ElementType, ratioMult: number, isArea: boolean, isMelee: boolean, isProj: boolean): { dmg: number; isCrit: boolean } {
    const raw = this.stats.rawMap;
    const wRoll = this.stats.weaponMin + Math.random() * (this.stats.weaponMax - this.stats.weaponMin);
    const base = scaledHit(raw, wRoll, element, isArea, isMelee, isProj);
    const primaryAttr = Math.max(this.stats.str, this.stats.dex, this.stats.int);
    const attrMult = 1 + primaryAttr * 0.0045;
    const isCrit = Math.random() < this.stats.critChance + (this.castRune === 'vg_ham_r1' ? 0.15 : 0);
    const isDbl = Math.random() < this.stats.doubleDmgChance;

    let dmg = base * ratioMult * attrMult * this.expedition.mult;
    if(this.heldRelic==='exp_sw_1')dmg*=2-this.hp/this.stats.maxHp;
    if (isCrit) dmg *= this.stats.critMult;
    if (isDbl) dmg *= 2;


    return { dmg: Math.max(1, Math.round(dmg)), isCrit };
  }

  private executeSkillBehavior(
    skill: SkillDef,
    specialTag: string | undefined,
    element: ElementType,
    angle: number,
    targetX: number,
    targetY: number,
    dmgMult: number,
    radiusMult: number,
    runeProjBonus: number,
    char: CharacterSave
  ) {
    const hand=weapon(char),style=styles[hand];
    const color=element==='physical' ? style.color : ELEMENT_COLORS[element];
    const ratio = skill.weaponRatio * dmgMult;

    switch (skill.behavior) {
      case 'melee_arc': {
        if(hand==='axe') soundEngine.playHeavySlam(); else soundEngine.playSlash();
        if(char.classId==='arcanist') soundEngine.playSpell(element);
        const rad = style.reach*radiusMult;
        const life = hand==='dagger'?0.13:hand==='scythe'?0.32:0.2;
        this.slashes.push({x:this.playerX,y:this.playerY,angle,radius:rad,color,life,maxLife:life,weapon:hand,halfArc:style.half});
        if(hand==='sword') this.feedback.emit('slash',this.playerX,this.playerY+2,rad*1.85,0.24,angle);
        const hits=this.hitMonstersInCone(this.playerX,this.playerY,angle,rad,style.half,element,ratio,true,char);
        if(hand==='axe' && hits){
          this.feedback.emit('smash',this.playerX+Math.cos(angle)*52,this.playerY+Math.sin(angle)*52,105,.28);
          this.hitstopTimer=Math.max(this.hitstopTimer,this.feedback.stop(.032));
          this.shakeMag=Math.max(this.shakeMag,4);
        }
        if(runeProjBonus>0 && specialTag!=='sword_wave'){
          this.spawnPlayerProjectiles(angle,runeProjBonus,420,6,element,ratio*.55,0,0,0,color);
        }
        this.smashPropsNear(this.playerX+Math.cos(angle)*32,this.playerY+Math.sin(angle)*32,rad*.68,char);

        if (specialTag === 'sword_wave') {
          this.spawnPlayerProjectiles(angle, 1, 440, 14, element, ratio * 0.75, 3, 0, 0, color);
        }
        break;
      }
      case 'spin_channel': {
        const rad=(ranged(hand)?88:style.reach+10)*radiusMult;
        if(ranged(hand)){
          if(hand==='bow') soundEngine.playBow(); else soundEngine.playSpell(element);
          this.spawnPlayerProjectiles(angle,8+this.stats.projCountBonus,hand==='bow'?600:420,7,
            hand==='staff'&&element==='physical'?'fire':element,ratio*.7,hand==='bow'?1:0,0,hand==='staff'?30:0,
            color,true,this.playerX,this.playerY,hand==='bow'?'arrow':'orb');
        }else soundEngine.playSlash();
        if(!ranged(hand)) this.slashes.push({
          x: this.playerX,
          y: this.playerY,
          angle: this.totalTime * 14,
          radius: rad,
          color,
          life: 0.2,
          maxLife: 0.2,
          fullCircle: true
        });
        if (specialTag === 'pull_in') {
          for (const m of this.monsters) {
            if (m.tier === 'dummy') continue;
            const d = Math.hypot(m.x - this.playerX, m.y - this.playerY);
            if (d < rad * 1.45 && d > 18) {
                const x = m.x - ((m.x - this.playerX) / d) * 26;
                const y = m.y - ((m.y - this.playerY) / d) * 26;
                if (this.clearPath(m.x, m.y, x, y, 8)) { m.x = x; m.y = y; }
            }
          }
        }
        if (specialTag === 'fire_trail') {
          this.zones.push({
            id: `zn_${this.seq++}`,
            fromPlayer: true,
            kind: 'fire_trail',
            x: this.playerX,
            y: this.playerY,
            radius: 44,
            element: 'fire',
            dps: this.stats.sheetDps * 0.55,
            timer: 2.2,
            maxTimer: 2.2,
            tickAccum: 0,
            color: '#ff5c26'
          });
        }
        if (specialTag === 'spin_blades') {
          this.spawnPlayerProjectiles(this.totalTime * 9, 3, 380, 9, element, ratio * 0.55, 2, 0, 0, color, true);
        }
        if(!ranged(hand)){
          this.hitMonstersInRadius(this.playerX,this.playerY,rad,element,ratio,true,char);
          this.smashPropsNear(this.playerX,this.playerY,rad,char);
        }
        break;
      }
      case 'slam_aoe': {
        soundEngine.playHeavySlam();
        const isRangedSlam=skill.classId==='arcanist'||ranged(hand);
        if(isRangedSlam&&skill.id==='vg_hammer'){
          const d=Math.min(440,Math.hypot(targetX-this.playerX,targetY-this.playerY));
          targetX=this.playerX;targetY=this.playerY;
          for(let i=1;i<=Math.ceil(d/6);i++){
            const x=this.playerX+Math.cos(angle)*Math.min(d,i*6),y=this.playerY+Math.sin(angle)*Math.min(d,i*6);
            if(!this.isWalkable(x,y,3))break;
            targetX=x;targetY=y;
          }
        }
        const cx = isRangedSlam ? targetX : this.playerX + Math.cos(angle) * 52;
        const cy = isRangedSlam ? targetY : this.playerY + Math.sin(angle) * 52;
        const rad = (skill.aoeRadius ?? 96) * radiusMult;
        this.feedback.emit(isRangedSlam ? impactKind(element, false, false) : 'smash', cx, cy, 2.15*rad, 0.54);
        this.shakeMag = Math.max(this.shakeMag, 8);
        this.slashes.push({ x: cx, y: cy, angle: 0, radius: rad, color, life: 0.28, maxLife: 0.28, fullCircle: true });
        this.spawnParticles(cx, cy, color, 26, 175);
        const hits = this.hitMonstersInRadius(cx, cy, rad, element, ratio, !isRangedSlam, char);
        if (hits > 0) this.hitstopTimer = Math.max(this.hitstopTimer, this.feedback.stop(0.04));
        if (this.castRune === 'vg_ham_r2') {
          this.aftershocks.push({ x: cx, y: cy, radius: rad, ratio, element, due: this.totalTime + 0.32 });
        }
        if (specialTag === 'refund_rage' && hits > 0) {
          this.mp = Math.min(this.stats.maxMp, this.mp + hits * 4);
        }
        if (specialTag === 'sparks') {
          this.spawnPlayerProjectiles(angle, 3, 390, 9, 'lightning', ratio * 0.5, 2, 1, 0, '#ffe44d', false, cx, cy);
        }
        this.smashPropsNear(cx, cy, rad, char);
        break;
      }
      case 'dash_hit': {
        soundEngine.playDash();
        this.iframeTimer = 0.35;
        const startX = this.playerX, startY = this.playerY;
        const maxDist = Math.min(175, Math.hypot(targetX - startX, targetY - startY));
        const steps = Math.ceil(maxDist / 4);
        const canCross = ['ar_blink', 'vg_leap', 'sr_shadowstep'].includes(skill.id);
        let destX = startX, destY = startY;
        for (let s = 1; s <= steps; s++) {
          const tx = startX + Math.cos(angle) * maxDist * s / steps;
          const ty = startY + Math.sin(angle) * maxDist * s / steps;
          if (!this.isWalkable(tx, ty)) {
            if (canCross) continue;
            break;
          }
          destX = tx;
          destY = ty;
          if (s % 9 === 0) this.afterimages.push({ x: tx, y: ty, life: 0.25 });
        }
        this.dashTimer = 0;
        if (specialTag === 'fire_trail' || this.castRune === 'vg_lp_r1') {
          this.zones.push({
            id: `zn_${this.seq++}`,
            fromPlayer: true,
            kind: 'fire_trail',
            x: this.castRune === 'vg_lp_r1' ? destX : (startX + destX) / 2,
            y: this.castRune === 'vg_lp_r1' ? destY : (startY + destY) / 2,
            radius: 56,
            element: 'fire',
            dps: this.stats.sheetDps * 0.7,
            timer: 2.5,
            maxTimer: 2.5,
            tickAccum: 0,
            color: '#ff6229'
          });
        }
        this.playerX = destX;
        this.playerY = destY;
        this.updateSight();
        const rad = (skill.aoeRadius ?? 80) * radiusMult;
        const cx = skill.id === 'sr_tumble' ? startX : destX;
        const cy = skill.id === 'sr_tumble' ? startY : destY;
        this.slashes.push({ x: cx, y: cy, angle: 0, radius: rad, color, life: 0.22, maxLife: 0.22, fullCircle: true });
        this.spawnParticles(cx, cy, color, 18, 140);
        const hits = this.hitMonstersInRadius(cx, cy, rad, element, ratio, skill.classId !== 'arcanist', char);
        if (this.castRune === 'sr_ss_r1' && hits) this.healFraction(0.15);
        if (skill.id === 'vg_charge') {
          for (const m of this.monsters) {
            if (m.hp <= 0 || Math.hypot(m.x - cx, m.y - cy) <= rad + m.tpl.radius ||
                pointToSegmentDist(m.x, m.y, startX, startY, cx, cy) > m.tpl.radius + 12) continue;
            const roll = this.rollPlayerDamage(element, ratio, true, true, false);
            this.applyDamageToMonster(m, roll.dmg, roll.isCrit, element, char);
          }
        }
        this.smashPropsNear(cx, cy, rad, char);
        break;
      }
      case 'projectile': {
        const arrow=basic(skill)?hand==='bow':skill.classId==='ranger'&&hand!=='staff';
        if(arrow) soundEngine.playBow();
        else soundEngine.playSpell(element);
        const totalProj = Math.max(1, (skill.projCount ?? 1) + runeProjBonus + this.stats.projCountBonus);
        const pierce = (skill.pierce ?? 0) + (char.ascendancy === 'deadeye' ? 1 : 0) +
          (this.castRune === 'ar_fb_r3' || this.castRune === 'ar_ms_r2' ? 1 : 0);
        const speed=char.ascendancy==='deadeye'?680:arrow?600:450;
        const aoeHit = (skill.aoeRadius ?? (this.castRune === 'sr_ms_r2' ? 42 : 0)) * radiusMult;
        const imbued = skill.classId === 'ranger' && this.buffs.imbue > 0;
        const type = imbued ? this.imbuedElement : element;
        const chains = this.stats.chainCountBonus + (imbued ? this.imbueChains : 0);
        this.spawnPlayerProjectiles(angle, totalProj, speed, aoeHit > 0 ? 11 : 8, type, ratio, pierce,
          chains,aoeHit,type==='physical'?color:ELEMENT_COLORS[type],specialTag==='ring_360',
          this.playerX,this.playerY,arrow?'arrow':skill.classId==='vanguard'&&!basic(skill)?'blade':'orb');
        break;
      }
      case 'chain_arc': {
        soundEngine.playSpell('lightning');
        if (skill.id === 'sr_imbue') {
          this.buffs.imbue = skill.duration ?? 9;
          this.imbuedElement = element;
          this.imbueChains = 1 + runeProjBonus;
        }
        const jumps = (skill.hitCount ?? 5) + runeProjBonus + this.stats.chainCountBonus;
        const searchRad = (skill.aoeRadius ?? 210) * radiusMult;
        const visited = new Set<string>();
        const pts: { x: number; y: number }[] = [{ x: this.playerX, y: this.playerY }];
        let curX = targetX;
        let curY = targetY;

        for (let j = 0; j < jumps; j++) {
          let best: MonsterEntity | null = null;
          let bestD = searchRad;
          for (const m of this.monsters) {
            if (m.hp <= 0 || visited.has(m.id)) continue;
            const d = Math.hypot(m.x - curX, m.y - curY);
            if (d <= bestD && this.clearPath(j ? curX : this.playerX, j ? curY : this.playerY, m.x, m.y)) {
              bestD = d;
              best = m;
            }
          }
          if (!best) break;
          visited.add(best.id);
          pts.push({ x: best.x, y: best.y });
          const roll = this.rollPlayerDamage(element, ratio * Math.pow(0.94, j), false, false, skill.classId === 'ranger');
          this.applyDamageToMonster(best, roll.dmg, roll.isCrit, element, char);
          curX = best.x;
          curY = best.y;
        }
        if (pts.length === 1) {
          pts.push({ x: this.playerX + Math.cos(angle) * 150, y: this.playerY + Math.sin(angle) * 150 });
        }
        this.bolts.push({ points: pts, color, life: 0.22 });
        break;
      }
      case 'self_nova': {
        soundEngine.playSpell(element);
        const rad = (skill.aoeRadius ?? 125) * radiusMult;
        this.slashes.push({ x: this.playerX, y: this.playerY, angle: 0, radius: rad, color, life: 0.26, maxLife: 0.26, fullCircle: true });
        this.feedback.emit(element === 'physical' ? 'smash' : impactKind(element, false, false), this.playerX, this.playerY, rad*2, 0.5);
        this.spawnParticles(this.playerX, this.playerY, color, 28, 185);
        const hits = this.hitMonstersInRadius(this.playerX, this.playerY, rad, element, ratio, skill.classId === 'vanguard', char);
        if (this.castRune === 'vg_rnd_r2' && hits) this.healFraction(0.03 * hits);
        this.smashPropsNear(this.playerX, this.playerY, rad, char);
        break;
      }
      case 'target_rain': {
        soundEngine.playSpell(element);
        const rad = (skill.aoeRadius ?? 115) * radiusMult;
        const dur = skill.duration ?? 4.5;
        const sample = this.rollPlayerDamage(element, ratio, true, false, false);
        this.zones.push({
          id: `zn_${this.seq++}`,
          fromPlayer: true,
          kind: 'rain',skill:this.casting,
          x: targetX,
          y: targetY,
          radius: rad,
          element,
          dps: sample.dmg * 2.2,
          rune: this.castRune, isCrit: sample.isCrit,
          timer: dur,
          maxTimer: dur,
          tickAccum: 0,
          color
        });
        break;
      }
      case 'beam_ray': {
        soundEngine.playSpell(element);
        const beams = 1 + runeProjBonus;
        const len = (skill.aoeRadius ?? 340) * radiusMult;
        for (let b = 0; b < beams; b++) {
          const offset = beams === 1 ? 0 : (b - (beams - 1) / 2) * 0.16;
          const bAng = angle + offset;
          const endX = this.playerX + Math.cos(bAng) * len;
          const endY = this.playerY + Math.sin(bAng) * len;
          this.bolts.push({
            points: [
              { x: this.playerX, y: this.playerY },
              { x: endX, y: endY }
            ],
            color,
            life: 0.18
          });
          // Hit all monsters intersecting the beam segment
          for (const m of this.monsters) {
            if (m.hp <= 0) continue;
            const distToLine = pointToSegmentDist(m.x, m.y, this.playerX, this.playerY, endX, endY);
            if (distToLine <= m.tpl.radius + (this.castRune === 'ar_ry_r3' ? 32 : 18) && this.clearPath(this.playerX, this.playerY, m.x, m.y)) {
              const roll = this.rollPlayerDamage(element, ratio, false, false, false);
              this.applyDamageToMonster(m, roll.dmg, roll.isCrit, element, char);
            }
          }
          this.smashPropsNear((this.playerX + endX) / 2, (this.playerY + endY) / 2, 70, char);
        }
        break;
      }
      case 'summon_totem': {
        soundEngine.playCraft();
        // Limit to max 3 active player totems
        const existing = this.zones.filter((z) => z.kind === 'totem');
        if (existing.length >= 3) {
          const oldest = existing[0];
          this.zones = this.zones.filter((z) => z.id !== oldest.id);
        }
        const dur = skill.duration ?? 12;

        this.zones.push({
          id: `zn_totem_${this.seq++}`,
          fromPlayer: true,
          kind: 'totem',
          x: this.isWalkable(targetX, targetY, 8) ? targetX : this.playerX,
          y: this.isWalkable(targetX, targetY, 8) ? targetY : this.playerY,
          radius: 260,
          element,
          dps: 0, ratio, rune: this.castRune,
          timer: dur,
          maxTimer: dur,
          tickAccum: 0,
          pullStrength: 1 + runeProjBonus, // number of shots per volley
          color
        });
        break;
      }
      case 'blackhole_pull': {
        soundEngine.playSpell('chaos');
        const rad = (skill.aoeRadius ?? 150) * radiusMult;
        const dur = skill.duration ?? 3.5;
        const sample = this.rollPlayerDamage(element, ratio, true, false, false);
        this.zones.push({
          id: `zn_bh_${this.seq++}`,
          fromPlayer: true,
          kind: 'blackhole',
          x: targetX,
          y: targetY,
          radius: rad,
          element,
          dps: sample.dmg * 1.9,
          rune: this.castRune, isCrit: sample.isCrit,
          timer: dur,
          maxTimer: dur,
          tickAccum: 0,
          pullStrength: 145,
          color
        });
        break;
      }
      case 'aura_buff': {
        soundEngine.playLevelUp();
        const dur = skill.duration ?? 9;
        if (skill.id === 'vg_warcry') this.buffs.warcry = dur;
        else if (skill.id === 'vg_bloodrage') this.buffs.bloodrage = dur;
        else if (skill.id === 'ar_manashield') {
          this.buffs.manashield = dur;
          this.reflectShield = this.castRune === 'ar_msd_r3';
          this.shield = Math.max(this.shield, Math.round(this.stats.maxHp * (this.reflectShield ? 0.55 : 0.35)));
        } else {
          this.buffs.windwalk = dur;
        }
        this.refreshStats(char);
        const rad = (skill.aoeRadius ?? 125) * radiusMult;
        this.slashes.push({ x: this.playerX, y: this.playerY, angle: 0, radius: rad, color, life: 0.3, maxLife: 0.3, fullCircle: true });
        this.hitMonstersInRadius(this.playerX, this.playerY, rad, this.castRune === 'ar_msd_r1' ? 'lightning' : element, ratio, false, char);
        break;
      }
      case 'ult_transform': {
        soundEngine.playLegendaryDrop();
        this.buffs.ult = skill.duration ?? 12;
        this.shield = Math.max(this.shield, Math.round(this.stats.maxHp * 0.4));
        this.refreshStats(char);
        this.shakeMag = 12;
        const rad = (skill.aoeRadius ?? 180) * radiusMult;
        this.slashes.push({ x: this.playerX, y: this.playerY, angle: 0, radius: rad, color, life: 0.42, maxLife: 0.42, fullCircle: true });
        this.spawnParticles(this.playerX, this.playerY, color, 42, 230);
        this.hitMonstersInRadius(this.playerX, this.playerY, rad, element, ratio, false, char);
        this.showBanner(`【终极奥义】${skill.name}`, '神威降临！全能力大幅超载！', color);
        break;
      }
    }
  }

  private spawnPlayerProjectiles(
    centerAngle: number,
    count: number,
    speed: number,
    radius: number,
    element: ElementType,
    ratio: number,
    pierce: number,
    chain: number,
    aoeOnHit: number,
    color: string,
    fullRing = false,
    originX = this.playerX,
    originY=this.playerY,
    shape:ProjectileEntity['shape']='blade'
  ) {
    const spread = fullRing ? (Math.PI * 2 * (count - 1)) / Math.max(1, count) : Math.min(1.15, (count - 1) * 0.14);
    for (let i = 0; i < count; i++) {
      const ang =
        count === 1
          ? centerAngle
          : fullRing
            ? centerAngle + (i / count) * Math.PI * 2
            : centerAngle - spread / 2 + (spread * i) / (count - 1);
      const roll = this.rollPlayerDamage(element, ratio, aoeOnHit > 0, false, true);
      this.launch({
        id: `prj_${this.seq++}`,
        fromPlayer: true,
        x:originX,y:originY,rune:this.castRune,shape,skill:this.casting,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius,
        element,
        damage: roll.dmg,
        isCrit: roll.isCrit,
        pierceLeft: pierce,
        chainLeft: chain,
        aoeOnHit,
        life: 1.55,
        color
      });
    }
  }

  private hitMonstersInRadius(
    cx: number,
    cy: number,
    radius: number,
    element: ElementType,
    ratio: number,
    isMelee: boolean,
    char: CharacterSave
  ): number {
    let hits = 0;
    for (const m of this.monsters) {
      if (m.hp <= 0 || (m.shieldActiveTimer > 0 && m.tier !== 'dummy')) continue;
      if (Math.hypot(m.x - cx, m.y - cy) <= radius + m.tpl.radius && this.clearPath(cx, cy, m.x, m.y)) {
        const roll = this.rollPlayerDamage(element, ratio, true, isMelee, false);
        this.applyDamageToMonster(m, roll.dmg, roll.isCrit, element, char);
        hits++;
      }
    }
    return hits;
  }

  private hitMonstersInCone(
    cx: number,
    cy: number,
    angle: number,
    radius: number,
    halfArcRad: number,
    element: ElementType,
    ratio: number,
    isMelee: boolean,
    char: CharacterSave
  ) {
    let hits=0;
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      const dx = m.x - cx;
      const dy = m.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius + m.tpl.radius || !this.clearPath(cx, cy, m.x, m.y)) continue;
      const mAng = Math.atan2(dy, dx);
      let diff = Math.abs(mAng - angle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff <= halfArcRad || dist < 26) {
        const roll = this.rollPlayerDamage(element, ratio, true, isMelee, false);
        hits++;
        this.applyDamageToMonster(m, roll.dmg, roll.isCrit, element, char);
      }
    }
    return hits;
  }

  private smashPropsNear(cx: number, cy: number, radius: number, char: CharacterSave) {
    if(this.propsCount!==this.map.props.length){
      this.propsCount=this.map.props.length;
      this.smashables.build(this.map.props.filter(p=>p.kind==='vase'||p.kind==='crate'),()=>16);
    }
    for (const p of this.smashables.query(cx,cy,radius,this.propsNear)) {
      if ((p.kind === 'vase' || p.kind === 'crate') && !p.broken) {
        if (Math.hypot(p.x - cx, p.y - cy) <= radius + 16) {
          this.expedition.record({smash:1});
          if(p.id==='wild')this.expedition.interact(p,char);
          p.broken = true;
          p.breakAnimTime = 0.25;
          soundEngine.breakProp(p.kind === 'crate', p.x-this.playerX);
          this.feedback.emit('dust', p.x, p.y, 60);
          this.spawnParticles(p.x, p.y, '#c9a679', 10, 95);
          if (Math.random() < 0.55) {
            this.dropGold(p.x, p.y, Math.round((6 + this.map.monsterLevel * 4) * (1 + this.stats.goldFind / 100)));
          } else if (Math.random() < 0.22) {
            this.groundLoots.push({
              id: `loot_${this.seq++}`,
              x: p.x,
              y: p.y,
              dropAnim: 1,
              kind: Math.random() < 0.65 ? 'potion_hp' : 'potion_mp'
            });
          } else if (Math.random() < 0.08) {
            this.dropRandomLoot(p.x, p.y, char, false);
          }
        }
      }
    }
  }

  private applyDamageToMonster(
    m: MonsterEntity,
    rawDmg: number,
    isCrit: boolean,
    element: ElementType,
    char: CharacterSave,
    isProc = false,
    rune = isProc ? undefined : this.castRune,
    skill = isProc ? undefined : this.casting
  ) {
    if (this.expedition.paused||m.hp <= 0 || this.hp <= 0) return;

    if (m.shieldActiveTimer > 0 && m.tier !== 'dummy') {
      this.addFloatingText(m.x, m.y - 22, '免疫圣盾', '#fff2b2', 0.85);
      return;
    }

    let dmg = Math.round(rawDmg * (m.tier !== 'normal' && m.tier !== 'dummy' ? this.stats.bossDmg : 1));
    const triad = element === 'fire' || element === 'cold' || element === 'lightning';
    let reduction = this.map.difficulty === 'hell' && m.tier !== 'dummy' ? 0.28 : 0;
    if (element !== 'chaos') {
      reduction = Math.max(0, reduction - (element === 'physical' ? this.stats.armorPen : this.stats.elePen));
      if (element === 'physical' && (m.armorBreakUntil ?? 0) > this.totalTime) reduction -= 0.15;
      if (triad && this.stats.activeRunewordIds.has('rw_infinity') &&
          Math.hypot(m.x - this.playerX, m.y - this.playerY) <= 240) reduction -= 0.45;
      if (triad && this.stats.activeKeystones.has('elemental_equilibrium')) {
        if ((m.exposureUntil ?? 0) > this.totalTime && m.lastElement !== element) reduction -= 0.35;
        m.lastElement = element;
        m.exposureUntil = this.totalTime + 4;
      }
    }
    dmg = Math.max(1, Math.round(dmg * (1 - reduction)));

    if(!isProc){
      if(m.cover?.brace&&m.cover.hp>0&&Math.hypot(m.x-m.cover.x,m.y-m.cover.y)<110)dmg=Math.max(1,Math.round(dmg*.72));
      dmg=this.react(m,char,element,dmg,skill);
      if(m.hp<=0)return;
    }
    // Shocked enemies take +25% amplified damage!
    if (m.shockTimer > 0) dmg = Math.round(dmg * 1.25);

    // Crushing blow: removes extra 4% of monster's current HP (capped for bosses)
    if (!isProc && Math.random() < this.stats.crushingBlow) {
      const crushCap = m.tier === 'boss' ? m.maxHp * 0.018 : m.maxHp * 0.06;
      dmg += Math.round(Math.min(crushCap, m.hp * 0.05));
    }


    if (!isProc) {
      const material = m.tier === 'dummy' ? 'wood' : element === 'cold' ? 'ice'
        : m.tpl.role === 'tank' || m.tier === 'boss' ? 'armor' : /skel|bone/.test(m.tpl.id) ? 'bone' : 'flesh';
      const kind = impactKind(element,isCrit,weapon(char)==='bow');
      this.feedback.emit(kind, m.x, m.y+5, isCrit ? 104 : kind === 'hit' ? 54 : 78, isCrit ? 0.36 : 0.25);
      soundEngine.playHit(isCrit, material, m.x-this.playerX);
      if (isCrit) {
        this.hitstopTimer = Math.max(this.hitstopTimer, this.feedback.stop(0.024));
        this.shakeMag = Math.max(this.shakeMag, 3.5);
      }
    }

    // Training dummy tracking
    if (m.tier === 'dummy') {
      this.dummyHits.push({ time: this.totalTime, dmg });
      this.dummyTotal += dmg;
      if (dmg > this.dummyMaxHit) this.dummyMaxHit = dmg;
      m.hitFlash = 0.12;
      if (this.training.step <= 1) this.training.go(2);
      this.addFloatingText(m.x + (Math.random() - 0.5) * 20, m.y - 26, isCrit ? `${dmg}!` : `${dmg}`, isCrit ? '#ffd94d' : ELEMENT_COLORS[element], isCrit ? 1.28 : 0.95);
      return;
    }

    if(isCrit&&!isProc)this.expedition.record({crit:1});
    if(this.heldRelic==='exp_dg_1'&&isCrit&&!isProc&&this.blinkReady<=this.totalTime){
      const a=Math.atan2(m.y-this.playerY,m.x-this.playerX);
      const x=m.x+Math.cos(a)*30,y=m.y+Math.sin(a)*30;
      if(this.clearPath(this.playerX,this.playerY,x,y,10)){
        this.blinkReady=this.totalTime+1.5;this.playerX=x;this.playerY=y;
        this.updateSight();this.feedback.emit('dash',x,y,90,.3);
        this.applyDamageToMonster(m,Math.max(1,Math.floor(rawDmg*.65)),false,'physical',char,true);
        if(m.hp<=0)return;
      }
    }
    m.hp -= dmg;
    m.hitFlash = 0.11;


    // Knockback slightly on non-bosses
    if (m.tier !== 'boss' && !m.affixes.includes('juggernaut')) {
      const kAng = Math.atan2(m.y - this.playerY, m.x - this.playerX);
      const kx = m.x + Math.cos(kAng) * 7;
      const ky = m.y + Math.sin(kAng) * 7;
      if (this.isWalkable(kx, ky, 8)) {
        const oldX=m.x,oldY=m.y;
        m.x = kx;
        m.y = ky;
        if(this.indexed)this.bodies.moved(m,oldX,oldY);
      }
    }

    // Status ailments: Freeze, Shock, Bleed, Poison
    const raw = this.stats.rawMap;
    const elemental = triad && char.ascendancy === 'elementalist';
    if (elemental) {
      m.burnDps = Math.max(m.burnDps ?? 0, dmg * 0.2);
      m.burnTime = 3;
    }
    const freeze = ['ar_bk_r2', 'ar_ms_r2', 'ar_bh_r2', 'ar_mt_r1', 'sr_tb_r2', 'sr_im_r2', 'vg_chg_r3'].includes(rune ?? '');
    const coldChance = this.casting === 'ar_frost_nova' || rune === 'vg_es_r3' ? 0.75 : element === 'cold' ? 0.16 : 0;
    if (m.tier !== 'boss' && (freeze || Math.random() < coldChance + raw.freezeChance / 100)) {
      m.frozenTimer = Math.max(m.frozenTimer, 1.6);
    }
    if (element === 'cold') m.slowUntil = this.totalTime + 1;
    if (rune === 'vg_wc_r2') m.weakenedUntil = this.totalTime + 5;
    if (rune === 'vg_cleave_r3' || rune === 'sr_pr_r3' || this.casting === 'ar_ray') m.armorBreakUntil = this.totalTime + 4;
    if (rune === 'vg_ta_r3') this.healFraction(0.03);
    const paralyze = rune === 'ar_cl_r2' || rune === 'sr_bf_r2';
    if (paralyze && m.tier !== 'boss') m.frozenTimer = Math.max(m.frozenTimer, 0.6);
    if (elemental || paralyze || rune === 'vg_ta_r2' || rune === 'sr_ar_r1' ||
        Math.random() < (element === 'lightning' ? 0.2 : 0) + raw.shockChance / 100) m.shockTimer = 3.5;
    if ((!isProc && this.casting === 'vg_rend') || rune === 'vg_cleave_r3' || Math.random() < raw.bleedChance / 100) {
      m.bleedDps = Math.max(m.bleedDps, Math.round(dmg * 0.35));
      m.bleedTimer = 3.5;
    }
    if (Math.random() < (element === 'poison' ? 0.3 : 0) + raw.poisonChance / 100) {
      m.poisonDps = Math.max(m.poisonDps, Math.round(dmg * 0.38));
      m.poisonTimer = 4;
    }

    // Player Life on Hit & Leech
    if (!isProc) {
      const heal = Math.round(this.stats.lifeOnHit + dmg * this.stats.lifeSteal);
      if (heal > 0) this.hp = Math.min(this.stats.maxHp, this.hp + heal);
      const mLeech = Math.round(dmg * this.stats.manaSteal);
      if (mLeech > 0) this.mp = Math.min(this.stats.maxMp, this.mp + mLeech);
    }

    // Vampiric / Thorns / Electrified Elite Affix Reactions
    if (m.affixes.includes('thorns') && !isProc) {
      this.damagePlayer(Math.round(8 + m.level * 1.4), 'physical', char);
    }
    if (m.affixes.includes('electrified') && !isProc && Math.random() < 0.38) {
      const sAng = Math.random() * Math.PI * 2;
      for (let s = 0; s < 3; s++) {
        const a = sAng + (s * Math.PI * 2) / 3;
        this.launch({
          id: `eprj_${this.seq++}`,
          fromPlayer: false, source: m,
          x: m.x,
          y: m.y,
          vx: Math.cos(a) * 195,
          vy: Math.sin(a) * 195,
          radius: 6,
          element: 'lightning',
          damage: Math.round(12 + m.level * 2.8),
          isCrit: false,
          pierceLeft: 0,
          chainLeft: 0,
          aoeOnHit: 0,
          life: 1.5,
          color: '#ffe44d'
        });
      }
    }

    // Cast-on-Crit (CoC) Nova affix proc!
    if (isCrit && !isProc && this.stats.cocNova > 0 && Math.random() < this.stats.cocNova) {
      const nova: ElementType = this.stats.activeUniqueIds.has('u_sunfury') ||
        this.stats.activeKeystones.has('crimson_dance') ? 'fire' :
        this.stats.activeKeystones.has('elemental_equilibrium') && element === 'lightning' ? 'cold' : 'lightning';
      this.slashes.push({ x: m.x, y: m.y, angle: 0, radius: 95, color: ELEMENT_COLORS[nova], life: 0.22, maxLife: 0.22, fullCircle: true });
      for (const near of this.monsters) {
        if (near.hp > 0 && Math.hypot(near.x - m.x, near.y - m.y) <= 105 && this.clearPath(m.x, m.y, near.x, near.y)) {
          this.applyDamageToMonster(near, Math.round(rawDmg * 0.55), false, nova, char, true);
        }
      }
    }

    // Culling Strike check (< cullThreshold HP instant execution!)
    if (m.hp > 0 && this.stats.cullThreshold > 0) {
      const cap = m.tier === 'boss' ? 0 : this.stats.cullThreshold;
      if (m.hp / m.maxHp <= cap) {
        m.hp = 0;
        this.addFloatingText(m.x, m.y - 34, '★ 处决斩杀!', '#ff4dff', 1.35);
      }
    }

    this.addFloatingText(
      m.x + (Math.random() - 0.5) * 18,
      m.y - 22,
      isCrit ? `${dmg}!` : `${dmg}`,
      isCrit ? '#ffd94d' : ELEMENT_COLORS[element],
      isCrit ? 1.32 : 0.95
    );
    this.spawnParticles(m.x, m.y, isCrit ? '#ffd94d' : '#d62828', isCrit ? 9 : 4, 85);

    if (m.hp <= 0) {
      this.handleMonsterDeath(m, char);
    }
  }

  private handleMonsterDeath(m: MonsterEntity, char: CharacterSave) {
    if (m.deathHandled || m.tier === 'dummy') return;
    m.deathHandled = true;
    m.hp = 0;
    const boss = m.tier === 'boss';
    this.feedback.emit(m.frozenTimer > 0 ? 'frost' : 'death', m.x, m.y+10, boss ? 204 : 78, boss ? 0.88 : 0.38);
    if (boss) {
      if (preferences.stop) this.hitstopTimer = 0.07;
      this.shakeMag = Math.max(this.shakeMag, 9);
    }
    this.bloodDecals.push({ x: m.x, y: m.y + 6, color: 'rgba(115, 18, 24, 0.55)', size: 10 + Math.random() * 8 });
    if (this.bloodDecals.length > 140) this.bloodDecals.shift();
    this.spawnParticles(m.x, m.y, '#b81d24', 14, 130);

    // Life & Mana on Kill
    if (this.hp > 0 && this.stats.lifeOnKill > 0) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.lifeOnKill);
    if (this.stats.manaOnKill > 0) this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.manaOnKill);

    if(this.heldRelic==='exp_sc_1')this.souls=Math.min(5,this.souls+1);
    if(weapon(char)==='scythe')this.focus=Math.min(5,this.focus+1);
    if(this.attuned==='soul'){if(this.spiritLife.length>=3)this.spiritLife.shift();this.spiritLife.push(this.totalTime+12)}
    this.chapter.killed(m);
    this.expedition.killed(m,char);
    if(this.map.expedition)return; // expedition drops are settled only by the mode
    // Cursed chest kill counter
    for (const p of this.map.props) {
      if (p.id === m.curseId && p.kind === 'cursed_chest' && p.curseTimer !== undefined && !p.opened) {
        p.curseKills = (p.curseKills ?? 0) + 1;
        if (p.curseKills >= (p.curseTargetKills ?? 12)) {
          this.expedition.record({cursed:1,chest:1});
          p.opened = true;
          p.curseTimer = undefined;
          soundEngine.playLegendaryDrop();
          this.showBanner('诅咒试炼大获全胜！', '璀璨黄金战利品已喷涌而出！', '#ffd700');
          this.spawnChestRewards(p.x, p.y, char, 4, true);
        }
      }
    }

    // Corpse Explosion affix / Occultist proc!
    const voidBurst = char.ascendancy === 'occultist' && (m.shockTimer > 0 || m.poisonTimer > 0);
    if (voidBurst || (this.stats.corpseExplode > 0 && Math.random() < this.stats.corpseExplode)) {
      const ceDmg = Math.round(m.maxHp * 0.14 + this.stats.sheetDps * 0.8);
      this.slashes.push({ x: m.x, y: m.y, angle: 0, radius: 105, color: voidBurst ? ELEMENT_COLORS.chaos : ELEMENT_COLORS.fire, life: 0.25, maxLife: 0.25, fullCircle: true });
      soundEngine.playHeavySlam();
      for (const other of this.monsters) {
        if (other.hp > 0 && Math.hypot(other.x - m.x, other.y - m.y) <= 110 && this.clearPath(m.x, m.y, other.x, other.y)) {
          this.applyDamageToMonster(other, ceDmg, false, voidBurst ? 'chaos' : 'fire', char, true);
        }
      }
    }

    // Molten Elite Death Bomb (telegraphed 1.2s fiery delayed explosion!)
    if (m.affixes.includes('molten')) {
      this.zones.push({
        id: `zn_molt_${this.seq++}`,
        fromPlayer: false,
        kind: 'enemy_molten_bomb',
        x: m.x,
        y: m.y,
        radius: 74,
        element: 'fire',
        dps: Math.round(35 + m.level * 7.5),
        timer: 1.25,
        maxTimer: 1.25,
        tickAccum: 0,
        color: '#ff4d1a'
      });
    }

    // Splitting Elite Affix
    if (m.affixes.includes('splitting') && m.tier !== 'boss') {
      for (let s = 0; s < 2; s++) {
        this.monsters.push({
          ...m,
          id: `mob_split_${this.seq++}`,
          name: `分裂体 · ${m.tpl.name}`,
          deathHandled: false, bleedTimer: 0, poisonTimer: 0, burnTime: 0, frozenTimer: 0,
          x: this.isWalkable(m.x + (s ? 18 : -18), m.y, 8) ? m.x + (s ? 18 : -18) : m.x,
          y: m.y,
          hp: Math.round(m.maxHp * 0.32),
          maxHp: Math.round(m.maxHp * 0.32),
          tier: 'normal',
          affixes: [],
          hitFlash: 0
        });
      }
    }

    // Grant XP (scaled along our 70-hour Lv.1..100 curve!)
    const rawXp = (15 + Math.pow(m.level, 1.82) * 3.1) * m.tpl.xpMult * (m.tier === 'boss' ? 1 : m.tier === 'rare' ? 3.4 : m.tier === 'champion' ? 2.0 : 1);
    const diffMult = xpLevelDiffMultiplier(char.level, m.level);
    const gainedXp = Math.max(1, Math.round(rawXp * diffMult));

    // Drops!
    if (m.tier !== 'normal') this.lootMisses++;
    const quantMult = 1 + (this.map.mapModifiers?.quantBonus ?? 0) / 100;
    if (Math.random() < 0.58 * quantMult || m.tier !== 'normal') {
      const gold = Math.round((5 + m.level * 3.8) * (m.tier === 'boss' ? 8 : m.tier === 'rare' ? 3.5 : 1) * (1 + this.stats.goldFind / 100));
      this.dropGold(m.x, m.y, gold);
    }

    if (Math.random() < 0.16 || m.tier === 'boss') {
      this.groundLoots.push({
        id: `loot_${this.seq++}`,
        ...this.dropPosition(m.x, m.y, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 28),
        dropAnim: 1,
        kind: Math.random() < 0.55 ? 'potion_hp' : 'potion_mp'
      });
    }

    const equipDropChance =
      m.tier === 'boss' ? 1.0 : m.tier === 'rare' ? 0.92 : m.tier === 'champion' ? 0.48 : 0.15 * quantMult;
    const dropRolls = m.tier === 'boss' ? 3 : m.tier === 'rare' ? 2 : 1;

    for (let r = 0; r < dropRolls; r++) {
      if (Math.random() < equipDropChance) {
        const pos = this.dropPosition(m.x, m.y, (Math.random() - 0.5) * 44, (Math.random() - 0.5) * 44);
        this.dropRandomLoot(pos.x, pos.y, char, m.tier === 'boss');
      }
    }

    // Drop Crafting Currencies & Runes/Gems!
    if (m.tier !== 'normal' || Math.random() < 0.08 * quantMult) {
      const curPool: CurrencyId[] =
        m.level >= 55
          ? ['dust', 'transmute', 'augment', 'regal', 'chaos', 'exalt', 'divine', 'vaal']
          : m.level >= 25
            ? ['dust', 'transmute', 'augment', 'regal', 'chaos']
            : ['dust', 'transmute', 'augment', 'regal'];
      const weights =
        m.level >= 55 ? [34, 18, 15, 11, 11, 4, 4, 3] : m.level >= 25 ? [40, 22, 18, 12, 8] : [48, 24, 18, 10];
      const totalW = weights.reduce((a, b) => a + b, 0);
      let pickW = Math.random() * totalW;
      let chosenCur: CurrencyId = 'dust';
      for (let idx = 0; idx < curPool.length; idx++) {
        pickW -= weights[idx];
        if (pickW <= 0) {
          chosenCur = curPool[idx];
          break;
        }
      }
      this.groundLoots.push({
        id: `loot_${this.seq++}`,
        ...this.dropPosition(m.x, m.y, (Math.random() - 0.5) * 38, (Math.random() - 0.5) * 38),
        dropAnim: 1,
        kind: 'currency',
        currencyId: chosenCur,
        currencyAmount: chosenCur === 'dust' ? 4 + Math.floor(m.level * 0.35) : 1
      });
    }

    // Socketable Rune (#01~#24) or Gem drop!
    const runeChance = (m.tier === 'boss' ? 0.85 : m.tier === 'rare' ? 0.38 : 0.055) * (1 + this.stats.runeFind / 100);
    if (Math.random() < runeChance) {
      const sock = rollRuneOrGemDrop(m.level, this.stats.runeFind);
      soundEngine.playRuneDrop();
      this.groundLoots.push({
        id: `loot_${this.seq++}`,
        ...this.dropPosition(m.x, m.y, (Math.random() - 0.5) * 42, (Math.random() - 0.5) * 42),
        dropAnim: 1,
        kind: 'socketable',
        socketable: sock
      });
    }

    // Boss special drops: Abyssal Atlas Map Stones (in Hell / Maps) + Apostle Keys + Lv.100 Pinnacle Victory!
    if (m.tier === 'boss') {
      if (this.map.difficulty === 'hell' && this.map.globalFloor === 25 && this.map.mapTier !== 17) {
        const nextTier = Math.min(16, Math.max(1, (this.map.mapTier ?? 0) + (Math.random() < 0.65 ? 1 : 0)));
        const mapStone = generateMapStone(nextTier);
        this.groundLoots.push({
          id: `loot_${this.seq++}`,
          ...this.dropPosition(m.x, m.y, 24, -16),
          dropAnim: 1,
          kind: 'equip',
          equip: mapStone
        });
      }
      if (m.tpl.apostleKeyDrop) {
        soundEngine.playLegendaryDrop();
        this.groundLoots.push({
          id: `loot_${this.seq++}`,
          x: m.x,
          y: m.y,
          dropAnim: 1,
          kind: 'apostle_key',
          apostleKey: m.tpl.apostleKeyDrop
        });
      }
      if (m.tpl.id === 'uber_azathoth') {
        soundEngine.playLegendaryDrop();
        this.showBanner('★ 弑神壮举 · 真结局通关 ★', '你已击败 Lv.100 原初虚空真神·阿撒托斯，加冕深渊永恒霸主！', '#ffd700');
      } else {
        this.showBanner(`首领讨伐成功：${m.name}`, '前往本层传送裂隙可深入下一层或凯旋回城！', '#7dff9e');
      }
    }

    const ritual=this.map.ritual;
    const seal=!ritual&&!this.map.isTown&&(boss||Math.random()<(m.tier==='normal'?.065:.28))
      ?seals[Math.floor(Math.random()*seals.length)]:undefined;
    if(seal)this.addFloatingText(m.x,m.y-32,rituals[seal].material+' +1',rituals[seal].color,1.5);
    let prize='';
    this.onMutateAccount((prev) => {
      const chars = prev.characters.map((c) => {
        if (c.id !== prev.activeCharId) return c;
        let level = c.level;
        let xp = c.xp + gainedXp;
        let statPoints = c.statPoints;
        let skillPoints = c.skillPoints;
        let passivePoints = c.passivePoints;
        let leveledUp = false;

        while (level < 100 && xp >= xpRequiredForLevel(level)) {
          xp -= xpRequiredForLevel(level);
          level++;
          statPoints += 5;
          skillPoints += 1;
          passivePoints += 1;
          leveledUp = true;
        }

        if (leveledUp) {
          soundEngine.playLevelUp();
          this.refreshStats({ ...c, level });
          this.hp = this.stats.maxHp;
          this.mp = this.stats.maxMp;
          this.feedback.emit('gold', this.playerX, this.playerY, 160, 0.82);
          const tip = level === 2 ? '右键 / X 已解锁「' + SKILL_MAP[c.hotbar[1]]?.name + '」 · 按 K 查看专精'
            : '获得 +5 属性点、+1 技能专精点、+1 星盘天赋点！';
          this.showBanner(`等级提升！Lv.${level}`, tip, '#ffe066');
        }

        const nextAtlas =
          m.tier === 'boss' && (!this.map.mapTier && this.map.difficulty === 'hell' && this.map.globalFloor === 25)
            ? Math.max(1, c.highestAtlasTier)
            : m.tier === 'boss' && this.map.mapTier && this.map.mapTier < 16
              ? Math.max(c.highestAtlasTier, this.map.mapTier + 1)
              : c.highestAtlasTier;

        const credited=this.map.isTown?c:creditKill(c,boss,ritual,seal);
        if(boss&&ritual) prize=credited.inventory.length>c.inventory.length
          ? '已锁定入包 · '+credited.inventory[credited.inventory.length-1].name : '背包已满，在任务面板 [J] 领取套装';
        return {
          ...credited,
          level,
          xp: level >= 100 ? 0 : xp,
          statPoints,
          skillPoints,
          passivePoints,
          kills: c.kills + 1,
          bossKills: c.bossKills + (m.tier === 'boss' ? 1 : 0),
          pityCounter: this.lootMisses,
          highestAtlasTier: nextAtlas,
          pinnacleCleared: c.pinnacleCleared || m.tpl.id === 'uber_azathoth'
        };
      });
      return { ...prev, characters: chars };
    });
    if(prize){ soundEngine.playLegendaryDrop(); this.showBanner('契印讨伐成功',prize,'#9affbc'); }
  }

  private dropPosition(x: number, y: number, dx: number, dy: number) {
    return this.clearPath(x, y, x + dx, y + dy, 2) ? { x: x + dx, y: y + dy } : { x, y };
  }

  private dropGold(x: number, y: number, amount: number) {
    this.groundLoots.push({
      id: `loot_${this.seq++}`,
      x,
      y,
      dropAnim: 1,
      kind: 'gold',
      goldAmount: Math.max(1, amount)
    });
  }

  private dropRandomLoot(x: number, y: number, char: CharacterSave, isBoss: boolean) {
    const effMf = this.stats.magicFind + (this.map.mapModifiers?.rarityBonus ?? 0) + (isBoss ? 85 : 0);
    const pityTriggered = this.lootMisses >= 16;
    const item = generateEquipment({
      iLvl: this.map.monsterLevel + (isBoss ? 2 : 0),
      classId: char.classId,
      magicFind: effMf,
      pityBoost: pityTriggered
    });

    if (item.rarity === 'legendary' || item.rarity === 'set') {
      soundEngine.playLegendaryDrop();
      this.lootMisses = 0;
      this.onMutateAccount(prev => ({
        ...prev,
        characters: prev.characters.map(c => c.id === char.id ? { ...c, pityCounter: 0 } : c)
      }));
    }

    this.groundLoots.push({
      id: `loot_${this.seq++}`,
      x,
      y,
      dropAnim: 1,
      kind: 'equip',
      equip: item
    });
  }

  public spawnChestRewards(x: number, y: number, char: CharacterSave, count: number, highGrade: boolean) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const item = generateEquipment({
        iLvl: this.map.monsterLevel + (highGrade ? 3 : 1),
        classId: char.classId,
        magicFind: this.stats.magicFind + (highGrade ? 180 : 45),
        forceRarity: highGrade && i === 0 ? (Math.random() < 0.45 ? 'legendary' : 'rare') : undefined
      });
      if (item.rarity === 'legendary' || item.rarity === 'set') soundEngine.playLegendaryDrop();
      this.groundLoots.push({
        id: `loot_${this.seq++}`,
        ...this.dropPosition(x, y, Math.cos(ang) * 28, Math.sin(ang) * 28),
        dropAnim: 1,
        kind: 'equip',
        equip: item
      });
    }
    this.dropGold(x, y + 20, Math.round((25 + this.map.monsterLevel * 12) * (1 + this.stats.goldFind / 100)));
  }

  public pickupNearest() {
    const distance = (l: GroundLoot) => Math.hypot(l.x - this.playerX, l.y - this.playerY);
    const loot = this.groundLoots.filter(l => this.visibleLoot(l) && ['equip', 'socketable', 'apostle_key'].includes(l.kind) &&
      distance(l) <= 145 && this.clearPath(this.playerX, this.playerY, l.x, l.y))
      .sort((a, b) => distance(a) - distance(b))[0];
    if (loot) this.pickupLoot(loot.id);
  }

  public pickupLoot(lootId: string): boolean {
    const idx = this.groundLoots.findIndex((l) => l.id === lootId);
    if (idx === -1) return false;
    const loot = this.groundLoots[idx];

    if (loot.kind === 'gold') {
      soundEngine.playCoin();
      const amt = loot.goldAmount ?? 10;
      this.expedition.record({gold:amt});
      this.addFloatingText(this.playerX, this.playerY - 24, `+${amt} 金币`, '#ffd859', 0.9);
      this.groundLoots.splice(idx, 1);
      this.onMutateAccount((prev) => ({
        ...prev,
        characters: prev.characters.map((c) => (c.id === prev.activeCharId ? { ...c, gold: c.gold + amt } : c))
      }));
      return true;
    }

    if (loot.kind === 'potion_hp') {
      if (this.hpFlasks >= 7) return false;
      this.hpFlasks++;
      soundEngine.playPotion();
      this.groundLoots.splice(idx, 1);
      return true;
    }

    if (loot.kind === 'potion_mp') {
      if (this.mpFlasks >= 7) return false;
      this.mpFlasks++;
      soundEngine.playPotion();
      this.groundLoots.splice(idx, 1);
      return true;
    }

    if (loot.kind === 'currency' && loot.currencyId) {
      soundEngine.playCoin();
      const cid = loot.currencyId;
      const amt = loot.currencyAmount ?? 1;
      this.expedition.record({currency:amt});
      this.addFloatingText(this.playerX, this.playerY - 28, `+${amt} ${CURRENCY_DEFS[cid].name}`, CURRENCY_DEFS[cid].color, 1.0);
      this.groundLoots.splice(idx, 1);
      this.onMutateAccount((prev) => ({
        ...prev,
        currencies: { ...prev.currencies, [cid]: (prev.currencies[cid] ?? 0) + amt }
      }));
      return true;
    }

    if (loot.kind === 'apostle_key' && loot.apostleKey) {
      soundEngine.playLegendaryDrop();
      const kid = loot.apostleKey;
      this.addFloatingText(this.playerX, this.playerY - 34, `★ 获得深渊使徒神钥！`, '#ff59ff', 1.25);
      this.groundLoots.splice(idx, 1);
      this.onMutateAccount((prev) => ({
        ...prev,
        apostleKeys: { ...prev.apostleKeys, [kid]: (prev.apostleKeys[kid] ?? 0) + 1 }
      }));
      return true;
    }

    if (loot.kind === 'socketable' && loot.socketable) {
      soundEngine.playRuneDrop();
      const sock = loot.socketable;
      this.expedition.record({socket:1});
      this.addFloatingText(this.playerX, this.playerY - 28, `拾取 ${sock.name}`, '#ffa64d', 1.05);
      this.groundLoots.splice(idx, 1);
      this.onMutateAccount((prev) => ({
        ...prev,
        characters: prev.characters.map((c) =>
          c.id === prev.activeCharId ? { ...c, socketablesBag: [...c.socketablesBag, sock] } : c
        )
      }));
      return true;
    }

    if (loot.kind === 'equip' && loot.equip) {
      let picked = false;
      let failure = '无法拾取 · 当前角色不可用';
      const eq = loot.equip;
      this.onMutateAccount((prev) => {
        const active = prev.characters.find((c) => c.id === prev.activeCharId);
        if (!active || active.dead) return prev;
        if (active.inventory.some(i => i.uid === eq.uid)) {
          failure = '此装备已在行囊中';
          return prev;
        }
        if (active.inventory.length >= BAG_CAPACITY) {
          failure = '装备行囊已满 (' + active.inventory.length + '/' + BAG_CAPACITY + ') · 按 I 整理';
          return prev;
        }
        picked = true;
        const nextUniques =
          eq.uniqueId && !prev.discoveredUniques.includes(eq.uniqueId)
            ? [...prev.discoveredUniques, eq.uniqueId]
            : prev.discoveredUniques;
        return {
          ...prev,
          discoveredUniques: nextUniques,
          characters: prev.characters.map(c => c.id === prev.activeCharId ? {
            ...c, inventory: [...c.inventory, eq],
            ...(loot.id === TRAINING_LOOT ? { trainingReward: true, trainingStep: this.training.step === 3 ? 4 : this.training.step } : {})
          } : c)
        };
      });
      if (picked) {
        this.expedition.record({equip:1});
        if (loot.id === TRAINING_LOOT) this.training.claimed();
        if (['legendary','set','runeword'].includes(eq.rarity)) this.feedback.emit('gold', loot.x, loot.y, 122, 0.52);
        soundEngine.playCoin();
        this.groundLoots.splice(idx, 1);
        return true;
      } else {
        this.addFloatingText(this.playerX, this.playerY - 30, failure, '#ff5e5e', 1.0);
      }
    }
    return false;
  }

  private damagePlayer(rawIncoming: number, element: ElementType, char: CharacterSave, attacker?: MonsterEntity) {
    if (this.expedition.paused||this.hp<=0)return;
    if(this.iframeTimer>0){if(attacker&&rawIncoming>0)this.perfect();return}
    if(this.blockTime>0&&attacker&&hasShield(char.equipment.offHand)){
      this.blockTime=0;
      this.addFloatingText(this.playerX,this.playerY-35,'弹反','#91d8ff',1.12);
      if(this.attuned==='guard')this.shield=Math.max(this.shield,this.stats.maxHp*.15);
      this.iframeTimer=.18;
      if(attacker.hp>0&&this.clearPath(this.playerX,this.playerY,attacker.x,attacker.y)){
        this.applyDamageToMonster(attacker,Math.round(rawIncoming+this.stats.sheetDps*.65),false,'physical',char,true);
      }
      return;
    }

    // Evasion & Block rolls
    if (element === 'physical' && Math.random() < this.stats.evadeChance) {
      this.addFloatingText(this.playerX, this.playerY - 24, '闪避', '#99e6ff', 0.85);
      return;
    }
    const blk = element === 'physical' ? this.stats.blockChance : this.stats.spellBlock;
    if (Math.random() < blk) {
      this.addFloatingText(this.playerX, this.playerY - 24, '格挡!', '#ffd280', 0.9);
      return;
    }

    let mitigated = rawIncoming*(this.expedition.curse?1.3:1);
    if (attacker && (attacker.weakenedUntil ?? 0) > this.totalTime) mitigated *= 0.75;
    // Only direct attacks can crit. Reduction affects the bonus, never the base hit.
    if (attacker && Math.random() < 0.05) {
      mitigated *= 1 + 0.5 * Math.max(0, 1 - this.stats.rawMap.critReduction / 100);
    }
    if (element === 'physical') {
      const mLvl = attacker?.level ?? this.map.monsterLevel;
      const dr = this.stats.armor / (this.stats.armor + 50 * Math.max(1, mLvl));
      mitigated *= 1 - dr;
    } else {
      const res =
        element === 'fire'
          ? this.stats.fireRes
          : element === 'cold'
            ? this.stats.coldRes
            : element === 'lightning'
              ? this.stats.lightRes
              : this.stats.chaosRes;
      mitigated *= 1 - res / 100;
    }

    let finalDmg = Math.max(1, Math.round(mitigated));

    // Vanguard gains Rage when hit!
    if (char.classId === 'vanguard') {
      this.mp = Math.min(this.stats.maxMp, this.mp + 6);
    }

    // Thorns return damage
    if (attacker && this.stats.thorns > 0) {
      this.applyDamageToMonster(attacker, this.stats.thorns, false, 'physical', char, true);
    }

    // Cast-when-Damage-Taken (CWDT) Frost Nova proc!
    if (this.stats.cwdtNova > 0 && Math.random() < this.stats.cwdtNova) {
      const nova: ElementType = this.stats.activeUniqueIds.has('u_andariel') ? 'poison' : 'cold';
      this.slashes.push({ x: this.playerX, y: this.playerY, angle: 0, radius: 120, color: ELEMENT_COLORS[nova], life: 0.25, maxLife: 0.25, fullCircle: true });
      for (const m of this.monsters) {
        if (m.hp > 0 && Math.hypot(m.x - this.playerX, m.y - this.playerY) <= 125 && this.clearPath(this.playerX, this.playerY, m.x, m.y)) {
          if (nova === 'cold' && m.tier !== 'boss') m.frozenTimer = Math.max(m.frozenTimer, 1.5);
          this.applyDamageToMonster(m, Math.round(this.stats.sheetDps * 0.65), false, nova, char, true);
        }
      }
    }

    // Vampiric enemy heals on hit
    if (attacker && attacker.hp > 0 && attacker.affixes.includes('vampiric')) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + finalDmg * 3);
    }

    // Absorb with Shield first
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, finalDmg);
      this.shield -= absorbed;
      finalDmg -= absorbed;
    }

    if (finalDmg > 0 && this.buffs.manashield > 0) {
      const paid = Math.min(Math.floor(this.mp), Math.round(finalDmg * 0.30));
      this.mp -= paid;
      finalDmg -= paid;
    }
    if (finalDmg > 0) {
      this.expedition.injured=true;this.chapter.hurt=true;
      this.hp -= finalDmg;
      soundEngine.playPlayerHurt();
      this.shakeMag = Math.max(this.shakeMag, 5);
      this.addFloatingText(this.playerX, this.playerY - 26, `-${finalDmg}`, '#ff3b3b', 1.1);
    }

    if (this.hp <= 0) {
      this.handlePlayerDeath(char);
    }
  }

  private handlePlayerDeath(char: CharacterSave) {
    if (char.hardcore) {
      this.hp = 0;
      this.onMutateAccount((prev) => ({
        ...prev,
        characters: prev.characters.map((c) => (c.id === prev.activeCharId ? { ...c, dead: true } : c))
      }));
      this.showBanner('【专家模式陨落】英魂永逝', '硬核一命角色已载入英灵殿，请在角色列表切换或新建英雄', '#ff2b2b');
      return;
    }

    if(this.map.expedition){this.expedition.fail();return}
    // Softcore: Apply Nightmare (-5%) / Hell (-10%) current-level XP bar penalty (never de-levels!) and revive in town/checkpoint!
    const pen = getDifficultyPenalty(this.map.difficulty).deathXpLossPct;
    const lostGold = Math.round(char.gold * 0.08);
    this.onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => {
        if (c.id !== prev.activeCharId) return c;
        const lossXp = Math.round(xpRequiredForLevel(c.level) * pen);
        return {
          ...c,
          xp: Math.max(0, c.xp - lossXp),
          gold: Math.max(0, c.gold - lostGold)
        };
      })
    }));

    this.hp = this.stats.maxHp;
    this.mp = char.classId === 'vanguard' ? Math.min(20, this.stats.maxMp) : this.stats.maxMp;
    this.dashTimer = this.frozenFor = 0;
    this.iframeTimer = 2.5;
    this.playerX = this.map.spawnX;
    this.playerY = this.map.spawnY;
    this.updateSight();
    this.showBanner(
      '重伤撤回起点',
      pen > 0 ? `损失 ${Math.round(pen * 100)}% 当前等级经验槽与 ${lostGold} 金币（装备100%保留）` : `损失 ${lostGold} 金币，装备与战利品完好保留`,
      '#ff6e6e'
    );
  }

  public update(dt: number, char: CharacterSave, canvasW: number, canvasH: number) {
    if (char.dead||this.expedition.paused) return;
    let clampedDt = Math.max(0, Math.min(0.05, dt));
    if(this.tempo>0){this.tempo=Math.max(0,this.tempo-clampedDt);clampedDt*=.42}
    if (this.hitstopTimer > 0) {
      const pause = Math.min(clampedDt, this.hitstopTimer);
      this.hitstopTimer -= pause;
      clampedDt -= pause;
      if (clampedDt <= 0) return;
    }
    this.totalTime += clampedDt;
    const run=this.expedition;
    run.tick(clampedDt,char);
    if(run.paused)return;
    const allies=run.spirits+Number(run.helperUntil>run.clock);
    if(allies>0&&run.nextAid<=run.clock){
      run.nextAid=run.clock+1;
      const target=this.monsters.find(m=>m.hp>0&&Math.hypot(m.x-this.playerX,m.y-this.playerY)<360&&this.clearPath(this.playerX,this.playerY,m.x,m.y));
      if(target)this.spawnPlayerProjectiles(Math.atan2(target.y-this.playerY,target.x-this.playerX),allies,470,9,'chaos',.75,1,0,26,'#83ffdb',false,this.playerX,this.playerY,'orb');
    }

    this.chapter.tick(clampedDt,char);
    this.tickArt(clampedDt,char);
    this.feedback.tick(clampedDt);
    this.training.tick(clampedDt);
    if (this.destination) this.updateRoute();
    // Cooldowns & Buff timers
    if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - clampedDt);
    if (this.iframeTimer > 0) this.iframeTimer = Math.max(0, this.iframeTimer - clampedDt);
    if (this.swingAnim > 0) this.swingAnim = Math.max(0, this.swingAnim - clampedDt);
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - clampedDt * 34);
    if (this.bannerMsg) {
      this.bannerMsg.timer -= clampedDt;
      if (this.bannerMsg.timer <= 0) this.bannerMsg = null;
    }

    for (const k of Object.keys(this.skillCds)) {
      if (this.skillCds[k] > 0) this.skillCds[k] = Math.max(0, this.skillCds[k] - clampedDt);
    }

    let buffExpired = false;
    for (const bk of Object.keys(this.buffs) as (keyof typeof this.buffs)[]) {
      if (this.buffs[bk] > 0) {
        this.buffs[bk] = Math.max(0, this.buffs[bk] - clampedDt);
        if (this.buffs[bk] === 0) buffExpired = true;
      }
    }
    if (buffExpired) this.refreshStats(char);

    // Passive HP & Resource Regen (Town fountain heals rapidly!)
    const townMult = this.map.isTown ? 12 : 1;
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.hpRegen * townMult * clampedDt);
    if (char.classId === 'vanguard') {
      // Rage slowly decays when out of combat, or stays steady during Avatar Ult
      if (this.buffs.ult > 0) this.mp = Math.min(this.stats.maxMp, this.mp + 15 * clampedDt);
      else {
        const decay = !this.mouseLeftDown && !this.mouseRightDown ? 2.2 : 0;
        this.mp = Math.min(this.stats.maxMp, Math.max(0, this.mp + (this.stats.mpRegen - decay) * clampedDt));
      }
    } else {
      this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.mpRegen * townMult * clampedDt);
    }

    // Expire keys that were pressed during IME composition if the OS IME swallowed keyup
    if (this.imeKeyTimers.size > 0) {
      for (const [k, remain] of Array.from(this.imeKeyTimers.entries())) {
        const next = remain - clampedDt;
        if (next <= 0) {
          this.imeKeyTimers.delete(k);
          this.keysDown.delete(k);
        } else {
          this.imeKeyTimers.set(k, next);
        }
      }
    }

    // Player Movement (WASD, arrows and dash)
    const { x: worldMouseX, y: worldMouseY } = this.screenToWorld(canvasW, canvasH);
    this.aimAngle = Math.atan2(worldMouseY - this.playerY, worldMouseX - this.playerX);
    this.updateFacingFromAngle(this.aimAngle);

    if (this.frozenFor > 0) {
      this.frozenFor = Math.max(0, this.frozenFor - clampedDt);
      this.isMoving = false;
    } else if (this.dashTimer > 0) {
      const step = Math.min(clampedDt, this.dashTimer);
      this.dashTimer -= step;
      this.movePlayer(this.dashVx * step, this.dashVy * step);
      this.afterimages.push({ x: this.playerX, y: this.playerY, life: 0.18 });
      this.updateSight();
    } else {
      // Sample short taps exactly once. Held keys keep their normal frame-based speed.
      const keys = this.pendingMoves.size ? new Set([...this.keysDown, ...this.pendingMoves]) : this.keysDown;
      const { mx, my } = this.getMoveVector(keys);

      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        const speed = 158 * this.stats.moveSpeedMult*(this.expedition.has(7)?1.25:1);
        const tapOnly = this.pendingMoves.size > 0 && !this.keysDown.size;
        const step = speed * (tapOnly ? Math.max(clampedDt, 1 / 30) : clampedDt);
        this.movePlayer((mx / len) * step, (my / len) * step);
        if (!this.mouseLeftDown && !this.mouseRightDown && this.swingAnim <= 0) {
          this.updateFacingFromAngle(Math.atan2(my, mx));
        }
        this.isMoving = true;
        this.playerAnimTime += clampedDt * 9;
        soundEngine.footstep();
        this.updateSight();
      } else {
        this.isMoving = false;
        this.playerAnimTime += clampedDt * 4;
      }
    }

    // Discard taps made during a dash or freeze instead of replaying them afterwards.
    this.pendingMoves.clear();

    // Environmental hazard tile tick
    const ptx = Math.floor(this.playerX / TILE_SIZE);
    const pty = Math.floor(this.playerY / TILE_SIZE);
    if (this.map.tiles[pty]?.[ptx] === 'hazard' && !(this.map.grove===2&&this.chapter.progress.step>=3) && Math.random() < clampedDt * 2.5) {
      const hazElem: ElementType = this.map.grove===2?'lightning':this.map.biome === 'magma' ? 'fire' : this.map.biome === 'glacier' ? 'cold' : 'poison';
      this.damagePlayer(Math.round(8 + this.map.monsterLevel * 1.8), hazElem, char);
    }

    // Continuous Hold-to-Attack / Channeling on LMB (Slot 0) & RMB (Slot 1)
    if (this.mouseLeftDown) {
      this.castSkillSlot(0, char, worldMouseX, worldMouseY, true);
    }
    if (this.mouseRightDown) {
      this.castSkillSlot(1, char, worldMouseX, worldMouseY, true);
    }

    // Magnetic Auto-Pickup for Gold, Potions, and Crafting Currencies!
    for (let i = this.groundLoots.length - 1; i >= 0; i--) {
      const l = this.groundLoots[i];
      if (l.dropAnim > 0) l.dropAnim = Math.max(0, l.dropAnim - clampedDt * 4);
      const dist = Math.hypot(l.x - this.playerX, l.y - this.playerY);
      if (l.kind === 'gold' || l.kind === 'currency' || l.kind === 'potion_hp' || l.kind === 'potion_mp') {
        if (dist < 105 && this.clearPath(l.x, l.y, this.playerX, this.playerY)) {
          l.x += ((this.playerX - l.x) / Math.max(1, dist)) * 320 * clampedDt;
          l.y += ((this.playerY - l.y) / Math.max(1, dist)) * 320 * clampedDt;
        }
        if (dist < 24 && this.clearPath(l.x, l.y, this.playerX, this.playerY)) {
          this.pickupLoot(l.id);
        }
      }
    }

    // Update Cursed Chest Timers & Break Animations
    for (const p of this.map.props) {
      if (p.breakAnimTime > 0) p.breakAnimTime = Math.max(0, p.breakAnimTime - clampedDt);
      if (p.kind === 'cursed_chest' && p.curseTimer !== undefined && !p.opened) {
        p.curseTimer -= clampedDt;
        if (Math.ceil((p.curseTimer + clampedDt) / 3) !== Math.ceil(p.curseTimer / 3) && p.curseTimer > 0) {
          this.spawnCursedWave(p.x, p.y, 2, p.id);
        }
        if (p.curseTimer <= 0) {
          p.opened = true;
          p.curseTimer = undefined;
          this.spawnChestRewards(p.x, p.y, char, 1, false);
          this.showBanner('诅咒试炼超时', '宝箱仅掉落基础奖励', '#d99b66');
        }
      }
    }

    this.aftershocks = this.aftershocks.filter(a => {
      if (this.totalTime < a.due) return true;
      this.slashes.push({ x: a.x, y: a.y, angle: 0, radius: a.radius, color: ELEMENT_COLORS[a.element],
        life: 0.24, maxLife: 0.24, fullCircle: true });
      this.hitMonstersInRadius(a.x, a.y, a.radius, a.element, a.ratio, true, char);
      return false;
    });
    this.routeBudget=480;
    this.updateMonsters(clampedDt, char);

    // Update Projectiles & Ground Zones
    this.updateProjectiles(clampedDt, char);
    this.updateZones(clampedDt, char);

    // Update Visual FX
    this.slashes = this.slashes.filter((s) => (s.life -= clampedDt) > 0);
    this.bolts = this.bolts.filter((b) => (b.life -= clampedDt) > 0);
    this.afterimages = this.afterimages.filter((a) => (a.life -= clampedDt) > 0);
    for (const pt of this.particles) {
      pt.x += pt.vx * clampedDt;
      pt.y += pt.vy * clampedDt;
      if (pt.gravity) pt.vy += pt.gravity * clampedDt;
      pt.life -= clampedDt;
    }
    compact(this.particles,this.sparks,320);

    for (const ft of this.floatingTexts) {
      ft.y += ft.vy * clampedDt;
      ft.life -= clampedDt;
    }
    compact(this.floatingTexts,this.labelsPool,55);

    // Let the hero walk on screen before scrolling. Keep more sight range ahead in combat.
    const marginX = Math.min(canvasW * 0.16, this.map.isTown ? 180 : 92);
    const marginY = Math.min(canvasH * 0.14, this.map.isTown ? 110 : 64);
    this.cameraX = Math.max(this.playerX - marginX, Math.min(this.cameraX, this.playerX + marginX));
    this.cameraY = Math.max(this.playerY - marginY, Math.min(this.cameraY, this.playerY + marginY));
  }

  // Cache one reverse BFS for all pursuing enemies until the player changes tile.
  private routeGoal = -1;
  private routes = new Int32Array(0);
  private frontier=new Int32Array(0);
  private head=0;
  private tail=0;
  private routeBudget=Number.POSITIVE_INFINITY;
  private pathStep(m:MonsterEntity) {
    const {width,height,tiles}=this.map;
    const index=(x:number,y:number)=>Math.floor(y/TILE_SIZE)*width+Math.floor(x/TILE_SIZE);
    const goal=index(this.playerX,this.playerY),here=index(m.x,m.y);
    if(goal!==this.routeGoal){
      this.routeGoal=goal;
      if(this.routes.length!==width*height){
        this.routes=new Int32Array(width*height);this.frontier=new Int32Array(width*height);
      }
      this.routes.fill(-1);this.routes[goal]=goal;
      this.frontier[0]=goal;this.head=0;this.tail=1;
    }
    while(this.routes[here]<0&&this.head<this.tail&&this.routeBudget>0){
      this.routeBudget--;
      const cell=this.frontier[this.head++];
      for(let i=0;i<4;i++){
        const next=cell+(i===0?-1:i===1?1:i===2?-width:width);
        if(this.routes[next]!==-1||Math.abs(next%width-cell%width)>1)continue;
        const tile=tiles[Math.floor(next/width)][next%width];
        if(tile==='void'||tile==='wall')continue;
        this.routes[next]=cell;
        this.frontier[this.tail++]=next;
      }
    }
    const next = this.routes[here];
    if (next < 0) return null;
    const center = (cell: number) => ({ x: (cell % width + 0.5) * TILE_SIZE, y: (Math.floor(cell / width) + 0.5) * TILE_SIZE });
    const target = center(next);
    return this.clearPath(m.x, m.y, target.x, target.y, 8) ? target : center(here);
  }

  private updateMonsters(dt: number, char: CharacterSave) {
    const mDmgScale =
      (9 + this.map.monsterLevel * 3.1 + Math.pow(this.map.monsterLevel, 1.52) * 0.42) *
      (this.map.mapModifiers?.monsterDmgMult ?? 1);

    for (const m of this.monsters) {
      if (this.hp <= 0) break;
      if (m.hp <= 0) continue;
      if(m.wet)m.wet=Math.max(0,m.wet-dt);
      if(m.gravity)m.gravity=Math.max(0,m.gravity-dt);
      if(m.mark)m.mark=Math.max(0,m.mark-dt);
      if(m.brokenFor)m.brokenFor=Math.max(0,m.brokenFor-dt);
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.shockTimer > 0) m.shockTimer = Math.max(0, m.shockTimer - dt);
      if (m.shieldActiveTimer > 0) m.shieldActiveTimer = Math.max(0, m.shieldActiveTimer - dt);

      const dot = m.bleedDps * Math.min(dt, Math.max(0, m.bleedTimer)) +
        m.poisonDps * Math.min(dt, Math.max(0, m.poisonTimer)) +
        (m.burnDps ?? 0) * Math.min(dt, m.burnTime ?? 0);
      m.bleedTimer = Math.max(0, m.bleedTimer - dt);
      m.poisonTimer = Math.max(0, m.poisonTimer - dt);
      m.burnTime = Math.max(0, (m.burnTime ?? 0) - dt);
      if (!m.bleedTimer) m.bleedDps = 0;
      if (!m.poisonTimer) m.poisonDps = 0;
      if (!m.burnTime) m.burnDps = 0;
      if (dot && !m.shieldActiveTimer && m.tier !== 'dummy') {
        m.hp -= dot * (1 + this.stats.rawMap.incDot / 100);
        if (m.hp <= 0) {
          this.handleMonsterDeath(m, char);
          continue;
        }
      }

      if (m.tier === 'dummy') continue;

      if (m.frozenTimer > 0) {
        m.frozenTimer -= dt;
        continue;
      }

      if(this.expedition.guard(m,dt))continue;
      const dx = this.playerX - m.x;
      const dy = this.playerY - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 560) continue; // Hibernate off-screen distant rooms
      const sight = this.clearPath(m.x, m.y, this.playerX, this.playerY);

      m.animTime += dt * (m.affixes.includes('fast') ? 12 : 8);
      m.facingLeft = dx < 0;

      // Elite Affix Periodic Abilities
      m.specialCd -= dt;
      if (m.affixes.includes('arcane')) {
        m.arcaneAngle += dt * 1.35;
        // Check rotating purple arcane laser collision!
        const beamLen = 145;
        const bx = m.x + Math.cos(m.arcaneAngle) * beamLen;
        const by = m.y + Math.sin(m.arcaneAngle) * beamLen;
        if (sight && (m.laserReady ?? 0) <= this.totalTime && pointToSegmentDist(this.playerX, this.playerY, m.x, m.y, bx, by) < 14) {
          m.laserReady = this.totalTime + 0.25;
          this.damagePlayer(Math.round(mDmgScale * 0.45), 'chaos', char, m);
        }
      }

      if (sight && m.specialCd <= 0) {
        m.specialCd = m.tier === 'boss' ? (m.hp <= m.maxHp / 2 ? 2.6 : 3.4) : 4.8;
        if (m.affixes.includes('frozen') && dist < 290) {
          // Telegraphed delayed ice bomb at player's feet!
          this.zones.push({
            id: `zn_efrz_${this.seq++}`,
            fromPlayer: false,
            kind: 'enemy_freeze_bomb', source: m,
            x: this.playerX,
            y: this.playerY,
            radius: 68,
            element: 'cold',
            dps: Math.round(mDmgScale * 1.45),
            timer: 1.35,
            maxTimer: 1.35,
            tickAccum: 0,
            color: '#4dd2ff'
          });
        }
        if (m.affixes.includes('shielding')) {
          m.shieldActiveTimer = 2.0;
        }
        if (m.affixes.includes('plagued')) {
          this.zones.push({
            id: `zn_eplg_${this.seq++}`,
            fromPlayer: false,
            kind: 'enemy_plague', source: m,
            x: m.x,
            y: m.y,
            radius: 64,
            element: 'poison',
            dps: Math.round(mDmgScale * 0.7),
            timer: 4.5,
            maxTimer: 4.5,
            tickAccum: 0,
            color: '#5ce646'
          });
        }
        if (!this.stats.stunImmune && this.iframeTimer <= 0 && m.affixes.includes('vortex') && dist < 260 && dist > 60) {
          const pullX = this.playerX - (dx / dist) * 65;
          const pullY = this.playerY - (dy / dist) * 65;
          if (this.clearPath(this.playerX, this.playerY, pullX, pullY, 10)) {
            this.playerX = pullX;
            this.playerY = pullY;
            this.addFloatingText(this.playerX, this.playerY - 28, '引力拉扯!', '#b678ff', 0.9);
          }
        }

        // Boss Signature Multi-Phase Mechanics (Telegraphed Slam & Spiral Bullet Hell!)
        if (m.tier === 'boss' && !m.telegraph) {
          const useSpiral = m.hp <= m.maxHp / 2 ? m.lastSlam === true : Math.random() < 0.5;
          soundEngine.warning(m.x - this.playerX);
          m.lastSlam = !useSpiral;
          m.telegraph = {
            kind: useSpiral ? 'spiral' : 'slam',
            x: useSpiral ? m.x : this.playerX,
            y: useSpiral ? m.y : this.playerY,
            radius: useSpiral ? 180 : 108,
            timer: 1.15,
            maxTimer: 1.15
          };
        }
      }

      // Resolve Boss Telegraph
      if (m.telegraph) {
        m.telegraph.timer -= dt;
        if (m.telegraph.timer <= 0) {
          const tg = m.telegraph;
          m.telegraph = undefined;
          if (tg.kind === 'slam') {
            soundEngine.playHeavySlam();
            this.shakeMag = Math.max(this.shakeMag, 7);
            this.slashes.push({ x: tg.x, y: tg.y, angle: 0, radius: tg.radius, color: '#ff3b3b', life: 0.25, maxLife: 0.25, fullCircle: true });
            if (sight && this.clearPath(tg.x, tg.y, this.playerX, this.playerY) && Math.hypot(this.playerX - tg.x, this.playerY - tg.y) <= tg.radius) {
              this.damagePlayer(Math.round(mDmgScale * m.tpl.dmgMult * 1.45), m.tpl.element, char, m);
            }
          } else {
            // Spiral bullet ring!
            const bullets = m.tpl.id === 'uber_azathoth' ? 16 : 10;
            for (let b = 0; b < bullets; b++) {
              const ba = (b / bullets) * Math.PI * 2 + this.totalTime;
              this.launch({
                id: `bprj_${this.seq++}`,
                fromPlayer: false, source: m,
                x: tg.x,
                y: tg.y,
                vx: Math.cos(ba) * 210,
                vy: Math.sin(ba) * 210,
                radius: 8,
                element: m.tpl.element,
                damage: Math.round(mDmgScale * m.tpl.dmgMult * 0.9),
                isCrit: false,
                pierceLeft: 0,
                chainLeft: 0,
                aoeOnHit: 0,
                life: 2.6,
                color: m.tpl.projectileColor ?? '#ff5992'
              });
            }
          }
        }
      }

      // Movement & Basic Attack
      const spd = m.tpl.speed * (m.affixes.includes('fast') ? 1.42 : 1) * ((m.slowUntil ?? 0) > this.totalTime ? 0.55 : 1);
      const stopDist = m.tpl.role === 'ranged' || m.tpl.role === 'caster' ? 185 : m.tpl.radius + 18;
      const steering=this.steer(m,dt,dist,dx,dy,sight,spd,char);
      if(m.hp<=0||m.windup)continue;
      if (!steering&&(dist > stopDist || !sight)) {
        const waypoint = sight ? null : this.pathStep(m);
        const vx = waypoint ? waypoint.x - m.x : dx;
        const vy = waypoint ? waypoint.y - m.y : dy;
        const factor = Math.min(1, spd * dt / Math.max(1, Math.hypot(vx, vy)));
        if (this.isWalkable(m.x + vx * factor, m.y, 8)) m.x += vx * factor;
        if (this.isWalkable(m.x, m.y + vy * factor, 8)) m.y += vy * factor;
      }

      m.attackCd -= dt;
      if (sight && m.attackCd <= 0) {
        if (m.tpl.role === 'ranged' || m.tpl.role === 'caster') {
          if (dist < 320) {
            m.attackCd = 1.65;
            const ang = Math.atan2(dy, dx);
            this.launch({
              id: `eprj_${this.seq++}`,
              fromPlayer: false, source: m,
              x: m.x,
              y: m.y,
              vx: Math.cos(ang) * 235,
              vy: Math.sin(ang) * 235,
              radius: 7,
              element: m.tpl.element,
              damage: Math.round(mDmgScale * m.tpl.dmgMult),
              isCrit: false,
              pierceLeft: 0,
              chainLeft: 0,
              aoeOnHit: 0,
              life: 2.2,
              color: m.tpl.projectileColor ?? '#ff704d'
            });
          }
        } else if (dist <= m.tpl.radius + 26) {
          m.attackCd = 1.05;
          this.damagePlayer(Math.round(mDmgScale * m.tpl.dmgMult), m.tpl.element, char, m);
        }
      }
    }

    this.monsters = this.monsters.filter((m) => m.hp > 0 || m.tier === 'dummy');
  }

  private projectileHit(p: ProjectileEntity, m: MonsterEntity, char: CharacterSave) {
    const multiplier = this.stats.activeKeystones.has('point_blank')
      ? Math.max(0.5, 1.5 - (p.travelled ?? 0) / 440) : 1;
    const long=this.attuned==='sniper'&&p.shape==='arrow'&&(p.travelled??0)>230;
    this.applyDamageToMonster(m, Math.round(p.damage * multiplier*(long?1.45:1)), p.isCrit, p.element, char, false, p.rune,p.skill);
  }

  private updateProjectiles(dt: number, char: CharacterSave) {
    const list=this.projectiles, total=list.length;
    if(!total)return;
    if(this.monsters.length>12&&list.some(p=>p.fromPlayer)){
      this.indexed=this.monsters.length;
      this.bodies.build(this.monsters,m=>m.tpl.radius);
    }
    // Newly created reactive shots start next tick.
    for (let n=0;n<total;n++) {
      const p=list[n];
      const count = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy) * dt / 5));
      for (let i = 0; i < count && p.life > 0; i++) this.stepProjectile(p, Math.min(p.life, dt / count), char);
    }
    this.indexed=0;
    for(const p of list)if(p.life<=0){p.source=undefined;p.hitIds.clear()}
    compact(list,this.spent,640);
  }

  private candidates(p:ProjectileEntity,r:number,out:MonsterEntity[]){
    // Splitting enemies can add new bodies during the same volley.
    return this.indexed&&this.indexed===this.monsters.length?this.bodies.query(p.x,p.y,r,out):this.monsters;
  }
  private stepProjectile(p: ProjectileEntity, dt: number, char: CharacterSave) {
      if(p.seek&&p.seek.hp>0){
        const a=Math.atan2(p.seek.y-p.y,p.seek.x-p.x),speed=Math.hypot(p.vx,p.vy);
        p.vx=Math.cos(a)*speed;p.vy=Math.sin(a)*speed;
      }
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      p.life -= dt;
      if (!this.isWalkable(nx, ny, 3)) {
        if (p.fromPlayer && p.aoeOnHit > 0) {
          this.slashes.push({ x: p.x, y: p.y, angle: 0, radius: p.aoeOnHit, color: p.color, life: 0.2, maxLife: 0.2, fullCircle: true });
          for (const m of this.candidates(p,p.aoeOnHit,this.splash)) {
            if (m.hp > 0 && Math.hypot(m.x - p.x, m.y - p.y) <= p.aoeOnHit + m.tpl.radius && this.clearPath(p.x,p.y,m.x,m.y)) {
              this.projectileHit(p, m, char);
            }
          }
        }
        if (p.fromPlayer) this.smashPropsNear(p.x, p.y, 24, char);
        p.life = 0;
        return;
      }
      p.x = nx;
      p.y = ny;
      p.travelled = (p.travelled ?? 0) + Math.hypot(p.vx, p.vy) * dt;
      if (p.fromPlayer) {
        this.smashPropsNear(p.x, p.y, p.radius + 10, char);
        for (const m of this.candidates(p,p.radius,this.nearby)) {
          if (m.hp <= 0 || p.hitIds.has(m.id)) continue;
          if ((m.x-p.x)**2+(m.y-p.y)**2 <= (p.radius+m.tpl.radius)**2 && this.clearPath(p.x, p.y, m.x, m.y)) {
            p.hitIds.add(m.id);
            if (p.aoeOnHit > 0) {
              this.slashes.push({ x: p.x, y: p.y, angle: 0, radius: p.aoeOnHit, color: p.color, life: 0.22, maxLife: 0.22, fullCircle: true });
              this.feedback.emit(impactKind(p.element,false,false), p.x, p.y, p.aoeOnHit*2, 0.46);
              this.spawnParticles(p.x, p.y, p.color, 14, 130);
              for (const near of this.candidates(p,p.aoeOnHit,this.splash)) {
                if (near.hp > 0 && Math.hypot(near.x - p.x, near.y - p.y) <= p.aoeOnHit + near.tpl.radius && this.clearPath(p.x, p.y, near.x, near.y)) {
                  this.projectileHit(p, near, char);
                }
              }
            } else {
              this.projectileHit(p, m, char);
            }

            if (p.chainLeft > 0) {
              p.chainLeft--;
              const nextTarget = this.monsters.find(
                (cand) => cand.hp > 0 && !p.hitIds.has(cand.id) && Math.hypot(cand.x - p.x, cand.y - p.y) < 220 && this.clearPath(p.x, p.y, cand.x, cand.y)
              );
              if (nextTarget) {
                const spd = Math.hypot(p.vx, p.vy);
                const cAng = Math.atan2(nextTarget.y - p.y, nextTarget.x - p.x);
                p.vx = Math.cos(cAng) * spd;
                p.vy = Math.sin(cAng) * spd;
                return;
              }
            }

            if (p.pierceLeft > 0) {
              p.pierceLeft--;
            } else {
              p.life = 0;
              break;
            }
          }
        }
      } else {
        if (Math.hypot(this.playerX - p.x, this.playerY - p.y) <= p.radius + 13 && this.clearPath(p.x, p.y, this.playerX, this.playerY)) {
          if (this.reflectShield && this.buffs.manashield > 0) {
            p.fromPlayer = true;
            p.vx *= -1; p.vy *= -1;
            p.damage = Math.round(p.damage * 1.6);
            p.travelled = 0;
            return;
          }
          this.damagePlayer(p.damage, p.element, char, p.source);
          p.life = 0;
        }
      }

  }

  private updateZones(dt: number, char: CharacterSave) {
    for (const z of this.zones) {
      z.tickAccum += Math.min(z.timer, dt);
      z.timer -= dt;

      if (z.kind === 'enemy_freeze_bomb' || z.kind === 'enemy_molten_bomb') {
        if (z.timer <= 0) {
          soundEngine.playHeavySlam();
          this.slashes.push({ x: z.x, y: z.y, angle: 0, radius: z.radius, color: z.color, life: 0.25, maxLife: 0.25, fullCircle: true });
          this.spawnParticles(z.x, z.y, z.color, 18, 150);
          if (this.clearPath(z.x, z.y, this.playerX, this.playerY) && Math.hypot(this.playerX - z.x, this.playerY - z.y) <= z.radius) {
            this.damagePlayer(z.dps, z.element, char, z.source);
            if (z.kind === 'enemy_freeze_bomb' && !this.stats.freezeImmune && this.iframeTimer <= 0) {
              this.frozenFor = 0.65;
            }
          }
        }
        continue;
      }

      if (z.kind === 'totem') {
        const interval = z.rune === 'ar_hy_r2' ? 0.45 : 0.65;
        if (z.tickAccum >= interval) {
          z.tickAccum -= interval;
          const target = this.monsters.find(m => m.hp > 0 && Math.hypot(m.x - z.x, m.y - z.y) <= z.radius &&
            this.clearPath(z.x, z.y, m.x, m.y));

          if (target) {
            const shots = z.pullStrength ?? 1;
            const baseAng = Math.atan2(target.y - z.y, target.x - z.x);
            for (let s = 0; s < shots; s++) {
              const a = baseAng + (s - (shots - 1) / 2) * 0.14;
              const roll = this.rollPlayerDamage(z.element, z.ratio ?? 1, z.rune === 'sr_tr_r1', false, true);
              this.launch({
                id: `tprj_${this.seq++}`,
                fromPlayer: true,
                x: z.x,
                y: z.y, rune: z.rune,
                vx: Math.cos(a) * 430,
                vy: Math.sin(a) * 430,
                radius: 7,
                element: z.element,
                damage: roll.dmg,
                isCrit: roll.isCrit,
                pierceLeft: 1,
                chainLeft: 0,
                aoeOnHit: z.rune === 'sr_tr_r1' ? 45 : 0,
                life: 1.1,
                color: z.color
              });
            }
          }
        }
        continue;
      }

      if (z.kind === 'blackhole') {
        for (const m of this.monsters) {
          if (m.hp <= 0 || m.tier === 'dummy') continue;
          const d = Math.hypot(m.x - z.x, m.y - z.y);
          if(d<z.radius&&this.clearPath(m.x,m.y,z.x,z.y))m.gravity=1.2;
          if (d < z.radius && d > 12 && this.clearPath(m.x, m.y, z.x, z.y)) {
            const pull = ((z.pullStrength ?? 130) * dt) / (m.tier === 'boss' ? 3 : 1);
            const nx = m.x + ((z.x - m.x) / d) * pull;
            const ny = m.y + ((z.y - m.y) / d) * pull;
            if (this.isWalkable(nx, ny, 8)) {
              m.x = nx;
              m.y = ny;
            }
          }
        }
      }

      if (z.tickAccum >= 0.45 - 1e-9 || z.timer <= 1e-9) {
        const tick = z.tickAccum;
        z.tickAccum = 0;

        if (z.fromPlayer) {
          for (const m of this.monsters) {
            if (m.hp > 0 && Math.hypot(m.x - z.x, m.y - z.y) <= z.radius + m.tpl.radius && this.clearPath(z.x, z.y, m.x, m.y)) {
              if(z.skill==='ar_meteor'&&m.gravity){
                m.gravity=0;this.feedback.emit('arcane',m.x,m.y,165,.35);
                this.addFloatingText(m.x,m.y-44,'引力坍缩','#c9abff',1.12);
                this.applyDamageToMonster(m,Math.round(z.dps*.9),false,'chaos',char,true);
              }
              if (z.element === 'cold' && m.tier !== 'boss' && Math.random() < 0.35) m.frozenTimer = 1.1;
              if (z.rune === 'ar_bz_r3') m.slowUntil = this.totalTime + 1.5;
              this.applyDamageToMonster(m, Math.round(z.dps * tick * (1 + this.stats.rawMap.incDot / 100)),
                z.isCrit ?? false, z.element, char, true, z.rune);
            }
          }
        } else {
          if (this.clearPath(z.x, z.y, this.playerX, this.playerY) && Math.hypot(this.playerX - z.x, this.playerY - z.y) <= z.radius) {
            this.damagePlayer(Math.round(z.dps * tick), z.element, char);
          }
        }
      }
    }
    this.zones = this.zones.filter((z) => z.timer > 1e-9);
  }

  private updateFacingFromAngle(ang: number) {
    const deg = (ang * 180) / Math.PI;
    if (deg >= -45 && deg <= 45) this.facing = 'right';
    else if (deg > 45 && deg < 135) this.facing = 'down';
    else if (deg >= -135 && deg < -45) this.facing = 'up';
    else this.facing = 'left';
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed: number) {
    // Bound only decorative particles, never projectiles or attack telegraphs.
    const limit = detail() ? [96,180,320,420][graphics.level] : 96;
    count = Math.min(limit - this.particles.length, detail() ? count : Math.ceil(count / 3));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      const life = 0.25 + Math.random() * 0.35;
      const pt=this.sparks.pop()??{} as Particle;
      pt.x=x;pt.y=y;pt.vx=Math.cos(a)*spd;pt.vy=Math.sin(a)*spd;
      pt.size=2+Math.floor(Math.random()*3);pt.color=color;pt.life=pt.maxLife=life;pt.gravity=0;
      this.particles.push(pt);
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale = 1) {
    const max=[18,32,55,55][graphics.level];
    while(this.floatingTexts.length>=max)this.labelsPool.push(this.floatingTexts.shift()!);
    const ft=this.labelsPool.pop()??{} as FloatingText;
    ft.x=x;ft.y=y;ft.text=text;ft.vy=-46;ft.scale=scale;ft.color=color;ft.life=ft.maxLife=.85;
    this.floatingTexts.push(ft);
  }

  public findNearestPrompt(): HudSnapshot['nearbyPrompt'] {
    let best: DungeonProp | null = null;
    let bestD = 76;
    for (const p of this.map.props) {
      if (p.broken || p.opened || p.kind === 'vase' || p.kind === 'crate') continue;
      if (p.kind === 'cursed_chest' && p.curseTimer !== undefined) continue;
      const d = Math.hypot(p.x - this.playerX, p.y - this.playerY);
      if (d < bestD && this.clearPath(this.playerX, this.playerY, p.x, p.y)) {
        bestD = d;
        best = p;
      }
    }
    return best ? { propId: best.id, label: best.label ?? '交互', subLabel: best.subLabel } : null;
  }

  public getHudSnapshot(char: CharacterSave, canvasW: number, canvasH: number): HudSnapshot {
    const { x, y } = this.screenToWorld(canvasW, canvasH);
    const hoveredLoot = this.lootAt(x, y) ?? null;

    const activeBoss = this.monsters.find((m) => m.tier === 'boss' && m.hp > 0 && Math.hypot(m.x - this.playerX, m.y - this.playerY) < 520);
    const bossBar = activeBoss
      ? {
          name: activeBoss.name,
          hp: Math.max(0, Math.round(activeBoss.hp)),
          maxHp: activeBoss.maxHp,
          affixes: activeBoss.affixes.map((a) => ELITE_AFFIXES[a].name)
        }
      : null;

    // Prune dummy hits older than 4 seconds for live DPS meter!
    this.dummyHits = this.dummyHits.filter((h) => this.totalTime - h.time <= 4.0);
    const dummyDps =
      this.map.isTown && this.dummyTotal > 0
        ? {
            currentDps: Math.round(this.dummyHits.reduce((s, h) => s + h.dmg, 0) / 4),
            maxHit: this.dummyMaxHit,
            totalDmg: this.dummyTotal
          }
        : null;

    const activeBuffs: HudSnapshot['activeBuffs'] = [];
    if (this.buffs.frenzy > 0) activeBuffs.push({ name: '狂战神龛', color: '#ff9436', remain: Math.ceil(this.buffs.frenzy) });
    if (this.buffs.fortune > 0) activeBuffs.push({ name: '寻宝神龛', color: '#ffe066', remain: Math.ceil(this.buffs.fortune) });
    if (this.buffs.warcry > 0) activeBuffs.push({ name: '战吼增益', color: '#ff5252', remain: Math.ceil(this.buffs.warcry) });
    if (this.buffs.bloodrage > 0) activeBuffs.push({ name: '血誓狂暴', color: '#ff6060', remain: Math.ceil(this.buffs.bloodrage) });
    if (this.buffs.imbue > 0) activeBuffs.push({ name: '元素灌注', color: ELEMENT_COLORS[this.imbuedElement], remain: Math.ceil(this.buffs.imbue) });
    if (this.frozenFor > 0) activeBuffs.push({ name: '冰冻', color: '#89dcff', remain: Math.ceil(this.frozenFor) });
    if (this.buffs.manashield > 0) activeBuffs.push({ name: '奥术棱镜', color: '#5ec8ff', remain: Math.ceil(this.buffs.manashield) });
    if (this.buffs.windwalk > 0) activeBuffs.push({ name: '疾风步', color: '#5dff9e', remain: Math.ceil(this.buffs.windwalk) });
    if (this.buffs.ult > 0) activeBuffs.push({ name: '终极化身', color: '#ffd700', remain: Math.ceil(this.buffs.ult) });

    const cursed = this.map.props.find((p) => p.kind === 'cursed_chest' && p.curseTimer !== undefined && !p.opened);

    return {
      hp: Math.max(0, Math.round(this.hp)),
      maxHp: this.stats.maxHp,
      shield: Math.round(this.shield),
      mp: Math.max(0, Math.round(this.mp)),
      maxMp: this.stats.maxMp,
      level: char.level,
      xp: char.xp,
      xpNeed: xpRequiredForLevel(char.level),
      gold: char.gold,
      hpFlasks: this.hpFlasks,
      mpFlasks: this.mpFlasks,
      dashCd: Number(this.dashCd.toFixed(1)),
      skillCds: char.hotbar.map((sid) => Number((this.skillCds[sid] ?? 0).toFixed(1))),
      activeBuffs,
      bossBar,
      nearbyPrompt: this.findNearestPrompt(),
      hoveredLoot,
      dummyDps,
      curseEvent: cursed
        ? { remain: Math.ceil(cursed.curseTimer ?? 0), kills: cursed.curseKills ?? 0, target: cursed.curseTargetKills ?? 12 }
        : null,
      floorCleared: !this.map.isTown && !this.monsters.some((m) => m.tier === 'boss' && m.hp > 0),
      bannerMsg: this.bannerMsg ? { title: this.bannerMsg.title, sub: this.bannerMsg.sub, color: this.bannerMsg.color } : null
    };
  }

  // ============================================================================
  // FIVE-LAYER HD-2D PIXEL & DYNAMIC TORCHLIGHT RENDER PIPELINE
  // ============================================================================
  private terrain=new Map<number,HTMLCanvasElement>();
  private loadedTiles=-1;
  private bakeChunk(startTx:number,startTy:number){
    const endTx=Math.min(this.map.width-1,startTx+7),endTy=Math.min(this.map.height-1,startTy+7);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=TILE_SIZE*8;
    const ctx=canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled=false;
    ctx.translate(-startTx*TILE_SIZE,-startTy*TILE_SIZE);
    const biomeAssets = ASSET_MANIFEST.biomes[this.map.biome];

    // LAYER 1: Weathered Multi-Variant Floor Tiles, Decals, Hazards & 2.5D Wall Ambient Occlusion
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tile = this.map.tiles[ty][tx];
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;

        if (tile === 'floor' || tile === 'hazard') {
          const fImg = assetCache.get(biomeAssets.floors[this.map.floorVariant[ty][tx] % biomeAssets.floors.length]);
          if (fImg) {
            ctx.drawImage(fImg, px, py, TILE_SIZE, TILE_SIZE);
          } else {
            ctx.fillStyle = '#242026';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          }

          // Subtle tile seam mortar & depth
          ctx.strokeStyle = 'rgba(0,0,0,0.16)';
          ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

          // Floor Decal (Rune carvings, grates, statues, mould)
          const dv = this.map.decalVariant[ty][tx];
          if (dv >= 0 && biomeAssets.decals.length > 0) {
            const dImg = assetCache.get(biomeAssets.decals[dv % biomeAssets.decals.length]);
            if (dImg) {
              ctx.globalAlpha = 0.78;
              ctx.drawImage(dImg, px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
              ctx.globalAlpha = 1;
            }
          }

          // 2.5D Wall Corner Fake Ambient Occlusion Shadow!
          if (ty > 0 && this.map.tiles[ty - 1][tx] === 'wall') {
            const grad = ctx.createLinearGradient(px, py, px, py + 15);
            grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(px, py, TILE_SIZE, 15);
          }
          if (tx > 0 && this.map.tiles[ty][tx - 1] === 'wall') {
            const grad = ctx.createLinearGradient(px, py, px + 10, py);
            grad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(px, py, 10, TILE_SIZE);
          }
        } else if (tile === 'wall') {
          // Only draw wall blocks adjacent to floor/explored space so outer void stays crisp black
          const hasNeighborFloor =
            this.map.tiles[ty + 1]?.[tx] !== 'wall' ||
            this.map.tiles[ty - 1]?.[tx] !== 'wall' ||
            this.map.tiles[ty]?.[tx + 1] !== 'wall' ||
            this.map.tiles[ty]?.[tx - 1] !== 'wall';
          if (hasNeighborFloor) {
            const wImg = assetCache.get(biomeAssets.walls[this.map.wallVariant[ty][tx] % biomeAssets.walls.length]);
            if (wImg) {
              // 2.5D raised masonry effect: dark top cap + full stone face
              ctx.drawImage(wImg, px, py, TILE_SIZE, TILE_SIZE);
              ctx.fillStyle = 'rgba(255,255,255,0.06)';
              ctx.fillRect(px, py, TILE_SIZE, 3);
              if (this.map.tiles[ty + 1]?.[tx] === 'floor') {
                ctx.fillStyle = 'rgba(0,0,0,0.28)';
                ctx.fillRect(px, py + TILE_SIZE - 8, TILE_SIZE, 8);
              }
            } else {
              ctx.fillStyle = '#38323c';
              ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            }
          }
        }
        if(this.map.grove!==undefined)paintGrove(ctx,this.map,tx,ty);
      }
    }
    return canvas;
  }

  public render(ctx: CanvasRenderingContext2D, width: number, height: number, char: CharacterSave) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#070609';
    ctx.fillRect(0, 0, width, height);

    const amplitude = cameraShake(this.shakeMag, preferences.shake);
    const shakeX = Math.sin(this.totalTime * 92) * amplitude;
    const shakeY = Math.cos(this.totalTime * 71) * amplitude;
    const viewLeft = Math.floor(this.cameraX - width / 2) + Math.round(shakeX);
    const viewTop = Math.floor(this.cameraY - height / 2) + Math.round(shakeY);
    this.renderedView = { left: viewLeft, top: viewTop, width, height };

    ctx.save();
    ctx.translate(-viewLeft, -viewTop);

    const startTx = Math.max(0, Math.floor(viewLeft / TILE_SIZE) - 1);
    const endTx = Math.min(this.map.width - 1, Math.ceil((viewLeft + width) / TILE_SIZE) + 1);
    const startTy = Math.max(0, Math.floor(viewTop / TILE_SIZE) - 1);
    const endTy = Math.min(this.map.height - 1, Math.ceil((viewTop + height) / TILE_SIZE) + 1);

    // Bake static masonry by chunk. Fog of war and damaging tiles remain live.
    if(this.loadedTiles!==assetCache.readyCount){
      this.terrain.clear();this.loadedTiles=assetCache.readyCount;
    }
    for(let y=startTy&~7;y<=endTy;y+=8)for(let x=startTx&~7;x<=endTx;x+=8){
      const id=y*this.map.width+x;
      let tile=this.terrain.get(id);
      if(!tile){
        if(this.terrain.size>=64)this.terrain.delete(this.terrain.keys().next().value!);
        tile=this.bakeChunk(x,y);this.terrain.set(id,tile);
      }
      ctx.drawImage(tile,x*TILE_SIZE,y*TILE_SIZE);
    }
    for(let ty=startTy;ty<=endTy;ty++){
      let hidden=-1;
      for(let tx=startTx;tx<=endTx+1;tx++){
        const vis=tx<=endTx?this.map.visibility[ty][tx]:-1;
        if(!vis){if(hidden===-1)hidden=tx;continue}
        const px=tx*TILE_SIZE,py=ty*TILE_SIZE;
        if(hidden!==-1){
          ctx.fillStyle='#070609';ctx.fillRect(hidden*TILE_SIZE,py,(tx-hidden)*TILE_SIZE,TILE_SIZE);
          hidden=-1;
        }
        if(vis===-1)break;
        const tile=this.map.tiles[ty][tx];
          // Glowing Hazard Pool (Magma / Acid / Frost)
          if (tile === 'hazard') {
            const pulse = 0.45 + 0.2 * Math.sin(this.totalTime * 4 + tx + ty);
            ctx.fillStyle =
              this.map.biome === 'magma'
                ? `rgba(255, 68, 18, ${pulse})`
                : this.map.biome === 'glacier'
                  ? `rgba(77, 210, 255, ${pulse})`
                  : `rgba(82, 240, 92, ${pulse})`;
            ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          }


        if(vis===1){ctx.fillStyle='rgba(5,4,9,.62)';ctx.fillRect(px,py,TILE_SIZE,TILE_SIZE)}
      }
    }

    // Persistent combat blood decals
    for (const bd of this.bloodDecals) {
      ctx.fillStyle = bd.color;
      ctx.beginPath();
      ctx.ellipse(bd.x, bd.y, bd.size, bd.size * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated 8-frame Wall Torches
    const torchDef = ASSET_MANIFEST.props.torch;
    const torchImg = assetCache.get(torchDef.sheet);
    for (const t of this.map.torches) {
      const tx = Math.floor(t.x);
      const ty = Math.floor(t.y);
      if (!this.map.isTown && (this.map.visibility[ty]?.[tx] ?? 0) === 0) continue;
      if (torchImg) {
        const anim = torchDef.anims.on;
        const frame = Math.floor(this.totalTime * 10 + t.phase * 3) % anim.cols;
        ctx.drawImage(
          torchImg,
          anim.x + frame * anim.w,
          anim.y,
          anim.w,
          anim.h,
          t.x * TILE_SIZE - 10,
          t.y * TILE_SIZE - 24,
          20,
          32
        );
      }
    }

    // Ground Zones & Telegraphs (Rain, Blackhole, Totems, Freeze/Molten Telegraph Rings!)
    this.renderZonesAndTelegraphs(ctx);

    // Props (Portals, Shrines, Chests, Vases, Crates, NPCs)
    this.renderProps(ctx);
    this.expedition.draw(ctx);
    this.chapter.draw(ctx);

    // Ground Loot & Tall Legendary/Set/Runeword Light Pillars!
    this.renderGroundLoots(ctx);

    // Monsters & Bosses (Y-sorted feel + Health bars + Elite Affix tags!)
    this.renderMonsters(ctx);

    // Player Hero + 360° Rotated Held Weapon + Shield/Ult Halo
    this.renderPlayer(ctx, char);
    if(this.lastArt)drawCast(ctx,this.playerX,this.playerY,this.lastArt,this.totalTime-this.lastArt.time);
    const companions=this.expedition.spirits+Number(this.expedition.helperUntil>this.expedition.clock);
    for(let i=0;i<companions;i++){
      const a=this.totalTime+i*2.1;
      ctx.save();ctx.fillStyle='#bfffea';ctx.shadowColor='#8feeff';ctx.shadowBlur=13;
      ctx.beginPath();ctx.arc(this.playerX+Math.cos(a)*37,this.playerY-23+Math.sin(a)*14,5,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    // Fiery/Arcane Crescent Slash Arcs, Lightning Bolts, Projectiles & Particles
    this.renderCombatVfx(ctx);
    this.feedback.draw(ctx);

    ctx.restore();

    // LAYER 4: REAL-TIME DYNAMIC MULTI-LIGHTING & TORCHLIGHT BLOOM PASS!
    this.renderDynamicLighting(ctx, width, height, viewLeft, viewTop);
    drawMotes(ctx, this.map.biome, this.totalTime, viewLeft, viewTop, width, height);

    // LAYER 5: Crisp World-Space Floating Combat Numbers & Loot Labels (drawn AFTER dark lightmap so UI text pops razor-sharp!)
    ctx.save();
    ctx.translate(-viewLeft, -viewTop);
    if (this.destination && this.route.length) {
      const next = this.route[Math.min(2, this.route.length-1)];
      drawCompass(ctx, {x:this.playerX,y:this.playerY}, next, this.totalTime);
    } else if(this.destination&&this.map.expedition)drawCompass(ctx,{x:this.playerX,y:this.playerY},this.destination,this.totalTime);
    else this.training.draw(ctx, this.totalTime);
    this.drawTactics(ctx);
    this.renderWorldLabelsAndDamageNumbers(ctx);
    ctx.restore();
  }

  private renderZonesAndTelegraphs(ctx: CanvasRenderingContext2D) {
    for (const z of this.zones) {
      if (z.kind === 'enemy_freeze_bomb' || z.kind === 'enemy_molten_bomb') {
        const prog = 1 - z.timer / z.maxTimer;
        ctx.save();
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = z.kind === 'enemy_freeze_bomb' ? 'rgba(77, 210, 255, 0.24)' : 'rgba(255, 77, 26, 0.26)';
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius * prog, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (z.kind === 'totem') {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(z.x, z.y + 8, 14, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        const cauldronImg = assetCache.get(ASSET_MANIFEST.props.cauldron.img);
        if (cauldronImg) ctx.drawImage(cauldronImg, z.x - 16, z.y - 20, 32, 32);
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(z.x, z.y - 6, 16 + Math.sin(this.totalTime * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      } else if (z.kind === 'blackhole') {
        const grad = ctx.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.radius);
        grad.addColorStop(0, 'rgba(12, 0, 24, 0.92)');
        grad.addColorStop(0.45, 'rgba(155, 52, 255, 0.38)');
        grad.addColorStop(1, 'rgba(155, 52, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const grad = ctx.createRadialGradient(z.x, z.y, 6, z.x, z.y, z.radius);
        grad.addColorStop(0, `${z.color}55`);
        grad.addColorStop(1, `${z.color}08`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Boss Slam / Spiral Warning Telegraphs
    for (const m of this.monsters) {
      if (m.hp > 0 && m.telegraph) {
        const tg = m.telegraph;
        const prog = 1 - tg.timer / tg.maxTimer;
        ctx.strokeStyle = '#ff2e4c';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 46, 76, 0.24)';
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius * prog, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderProps(ctx: CanvasRenderingContext2D) {
    for (const p of this.map.props) {
      const tx = Math.floor(p.x / TILE_SIZE);
      const ty = Math.floor(p.y / TILE_SIZE);
      if (!this.map.isTown && (this.map.visibility[ty]?.[tx] ?? 0) !== 2) continue;

      if (p.kind === 'vase') {
        const vDef = ASSET_MANIFEST.props.vase;
        const vImg = assetCache.get(vDef.sheet);
        if (vImg) {
          const anim = p.broken ? (p.breakAnimTime > 0 ? vDef.anims.breaking : vDef.anims.broken) : vDef.anims.idle;
          const col = p.broken && p.breakAnimTime > 0 ? Math.min(2, Math.floor((1 - p.breakAnimTime / 0.25) * 3)) : 0;
          ctx.drawImage(vImg, anim.x + col * anim.w, anim.y, anim.w, anim.h, p.x - 14, p.y - 16, 28, 28);
        }
      } else if (p.kind === 'crate') {
        if (p.broken) continue;
        const cImg = assetCache.get(ASSET_MANIFEST.props.crate.img);
        if (cImg) ctx.drawImage(cImg, p.x - 14, p.y - 16, 28, 28);
      } else if (p.kind === 'chest' || p.kind === 'cursed_chest') {
        const chDef = ASSET_MANIFEST.props.treasurechest;
        const chImg = assetCache.get(chDef.sheet);
        if (chImg) {
          const anim = p.opened ? chDef.anims.open_empty : chDef.anims.closed;
          ctx.drawImage(chImg, anim.x, anim.y, anim.w, anim.h, p.x - 17, p.y - 17, 34, 34);
          if (p.kind === 'cursed_chest' && !p.opened) {
            ctx.strokeStyle = '#ff385c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 22 + Math.sin(this.totalTime * 6) * 3, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (p.kind.startsWith('shrine_')) {
        const aImg = assetCache.get(ASSET_MANIFEST.altars[p.variant % ASSET_MANIFEST.altars.length]);
        if (aImg) {
          ctx.globalAlpha = p.opened ? 0.45 : 1;
          ctx.drawImage(aImg, p.x - 20, p.y - 22, 40, 40);
          ctx.globalAlpha = 1;
        }
      } else if (p.kind === 'portal_next' || p.kind === 'portal_town' || p.kind === 'npc_waypoint') {
        const pImg = assetCache.get(ASSET_MANIFEST.portals[p.variant % ASSET_MANIFEST.portals.length]);
        const glowColor = p.kind === 'portal_town' ? '#4db8ff' : '#b466ff';
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 24 + Math.sin(this.totalTime * 5) * 3, 0, Math.PI * 2);
        ctx.stroke();
        if (pImg) ctx.drawImage(pImg, p.x - 22, p.y - 22, 44, 44);
      } else if (p.kind.startsWith('npc_')) {
        const sImg = assetCache.get(ASSET_MANIFEST.props.shops[p.variant % ASSET_MANIFEST.props.shops.length]);
        if (sImg) ctx.drawImage(sImg, p.x - 22, p.y - 24, 44, 44);
      }
    }
  }

  private renderGroundLoots(ctx: CanvasRenderingContext2D) {
    for (const l of this.groundLoots) {
      if (!this.visibleLoot(l)) continue;
      const bounce = Math.sin(this.totalTime * 4 + l.x) * 2.5 - l.dropAnim * 18;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(l.x, l.y + 8, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tall Iconic Loot Light Pillar for Legendary, Set, Runeword, High Runes & Apostle Keys!
      let beamColor: string | null = null;
      if (l.kind === 'equip' && l.equip) {
        if (l.equip.rarity === 'legendary' || l.equip.rarity === 'runeword') beamColor = '#ff8c24';
        else if (l.equip.rarity === 'set') beamColor = '#2eff7a';
        else if (l.equip.isMapStone) beamColor = '#d266ff';
      } else if (l.kind === 'socketable' && (l.socketable?.runeNumber ?? 0) >= 15) {
        beamColor = '#ff9933';
      } else if (l.kind === 'apostle_key') {
        beamColor = '#ff4dff';
      } else if (l.kind === 'currency' && (l.currencyId === 'exalt' || l.currencyId === 'divine' || l.currencyId === 'vaal')) {
        beamColor = '#ff4455';
      }

      if (beamColor) {
        const beamGrad = ctx.createLinearGradient(l.x, l.y, l.x, l.y - 165);
        beamGrad.addColorStop(0, `${beamColor}cc`);
        beamGrad.addColorStop(0.4, `${beamColor}44`);
        beamGrad.addColorStop(1, `${beamColor}00`);
        ctx.fillStyle = beamGrad;
        ctx.fillRect(l.x - 9, l.y - 165, 18, 165);

        ctx.fillStyle = '#ffffffcc';
        ctx.fillRect(l.x - 1.5, l.y - 135, 3, 135);
      }

      let iconUrl: string = ASSET_MANIFEST.items.gold[0];
      if (l.kind === 'equip' && l.equip) iconUrl = l.equip.icon;
      else if (l.kind === 'socketable' && l.socketable) iconUrl = l.socketable.icon;
      else if (l.kind === 'currency' && l.currencyId) iconUrl = CURRENCY_DEFS[l.currencyId].icon;
      else if (l.kind === 'potion_hp') iconUrl = ASSET_MANIFEST.items.potions[0];
      else if (l.kind === 'potion_mp') iconUrl = ASSET_MANIFEST.items.potions[1];
      else if (l.kind === 'apostle_key') iconUrl = ASSET_MANIFEST.items.currencies[8 % ASSET_MANIFEST.items.currencies.length];

      const img = assetCache.get(iconUrl);
      if (img) {
        ctx.drawImage(img, l.x - 13, l.y - 14 + bounce, 26, 26);
      }
    }
  }

  private renderMonsters(ctx: CanvasRenderingContext2D) {
    for (const m of this.monsters) {
      if (m.hp <= 0) continue;
      const tx = Math.floor(m.x / TILE_SIZE);
      const ty = Math.floor(m.y / TILE_SIZE);
      if (!this.map.isTown && (this.map.visibility[ty]?.[tx] ?? 0) !== 2) continue;

      const rad = m.tpl.radius;

      // Rotating Arcane Elite Laser
      if (m.affixes.includes('arcane')) {
        const bx = m.x + Math.cos(m.arcaneAngle) * 145;
        const by = m.y + Math.sin(m.arcaneAngle) * 145;
        ctx.strokeStyle = '#e066ff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Ground shadow & Elite/Boss glowing aura ring
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + rad * 0.7, rad * 0.95, rad * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      if (m.tier === 'champion' || m.tier === 'rare' || m.tier === 'boss') {
        ctx.strokeStyle = m.tier === 'boss' ? '#ff384c' : m.tier === 'rare' ? '#ffd24d' : '#4db8ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(m.x, m.y + rad * 0.65, rad * 1.25, rad * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw animated monster sheet OR 32x32 DCSS sprite
      const scale = m.affixes.includes('juggernaut') ? 1.25 : 1;
      const size = (m.tier === 'boss' ? this.map.expedition==='world'?98:68 : 44) * scale;
      ctx.save();
      ctx.translate(m.x, m.y);
      if (m.hitFlash > 0) ctx.rotate((m.x > this.playerX ? 1 : -1) * m.hitFlash * 0.95);
      if (m.facingLeft) ctx.scale(-1, 1);

      if (m.tpl.animKey) {
        const animDef = ASSET_MANIFEST.animMonsters[m.tpl.animKey];
        const img = assetCache.get(animDef.sheet);
        if (img) {
          const animsMap = animDef.anims as Record<string, { w: number; h: number; x: number; y: number; cols: number }>;
          const anim = animsMap.run ?? animsMap.idle;
          const col = Math.floor(m.animTime) % anim.cols;
          const dh = size;
          const dw = dh * anim.w / anim.h;
          drawEnemy(ctx, img, m.hitFlash, anim.x + col * anim.w, anim.y, anim.w, anim.h, -dw / 2, -dh * 0.72, dw, dh);
        }
      } else if (m.tpl.staticKey) {
        const img = assetCache.get(ASSET_MANIFEST.staticMonsters[m.tpl.staticKey]);
        if (img) {
          const sz = size;
          const bob = m.tier === 'dummy' ? 0 : Math.sin(m.animTime) * 2.5;
          drawEnemy(ctx, img, m.hitFlash, 0, 0, img.naturalWidth, img.naturalHeight, -sz / 2, -sz * 0.68 + bob, sz, sz);
        }
      }

      if (m.frozenTimer > 0) {
        ctx.fillStyle = 'rgba(92, 225, 255, 0.48)';
        ctx.fillRect(-rad, -rad * 1.3, rad * 2, rad * 2);
      }
      if (m.shieldActiveTimer > 0) {
        ctx.strokeStyle = '#fff099';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, -4, rad + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Monster overhead HP bar (for damaged normals, elites, and dummy)
      if (m.tier !== 'boss' && (m.hp < m.maxHp || m.tier === 'champion' || m.tier === 'rare' || m.tier === 'dummy')) {
        const bw = m.tier === 'rare' ? 54 : 38;
        const bx = m.x - bw / 2;
        const by = m.y - rad - 18;
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
        ctx.fillStyle = m.tier === 'rare' ? '#ffd24d' : m.tier === 'champion' ? '#4db8ff' : '#e03c3c';
        ctx.fillRect(bx, by, Math.max(0, (m.hp / m.maxHp) * bw), 4);
      }
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D, char: CharacterSave) {
    // Dash afterimages
    for (const ai of this.afterimages) {
      ctx.fillStyle = `rgba(140, 200, 255, ${ai.life * 1.6})`;
      ctx.beginPath();
      ctx.arc(ai.x, ai.y - 8, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    const meta = CLASS_META[char.classId];
    const heroAsset = ASSET_MANIFEST.heroes[meta.heroSheetKey];
    const sheet = assetCache.get(heroAsset.sheet);

    const ultScale = this.buffs.ult > 0 ? 1.24 : 1.0;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.beginPath();
    ctx.ellipse(this.playerX, this.playerY + 12, 14 * ultScale, 7 * ultScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ultimate Halo
    if (this.buffs.ult > 0) {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(this.playerX, this.playerY + 10, 24, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const action = this.swingAnim > 0 ? 1 - this.swingAnim/0.24 : 1;
    const hand=weapon(char),melee=!ranged(hand);
    const reach=this.swingAnim>0?Math.sin(action*Math.PI)*(hand==='dagger'?13:melee?6:hand==='bow'?-5:-2):0;
    ctx.save();
    ctx.translate(Math.cos(this.swingAngle)*reach, Math.sin(this.swingAngle)*reach);
    if (sheet) {
      const animKey = `${this.isMoving ? 'run' : 'idle'}_${this.facing}` as keyof typeof heroAsset.anims;
      const anim = heroAsset.anims[animKey] ?? heroAsset.anims.idle_down;
      const col = Math.floor(this.playerAnimTime) % anim.cols;
      const scaleFactor = anim.w <= 16 ? 2.15 * ultScale : 1.48 * ultScale;
      const dw = anim.w * scaleFactor;
      const dh = anim.h * scaleFactor;
      ctx.drawImage(sheet, anim.x + col * anim.w, anim.y, anim.w, anim.h, this.playerX - dw / 2, this.playerY - dh + 14, dw, dh);
    }

    // 360° Paper-Doll Held Weapon Sprite (rotates toward mouse + swings on attack!)
    const mainWeapon = char.equipment.mainHand;
    if (mainWeapon) {
      const wImg = assetCache.get(mainWeapon.icon);
      if (wImg) {
        const swingOffset=melee&&hand!=='dagger'&&this.swingAnim>0
          ? (action < 0.6 ? -1.1 + action*3.6 : 1.06*(1-action)/0.4) : 0;
        ctx.save();
        ctx.translate(this.playerX, this.playerY - 4);
        ctx.rotate((this.swingAnim > 0 ? this.swingAngle : this.aimAngle) + swingOffset - Math.PI * 0.25);
        const size=(hand==='scythe'?41:hand==='axe'?32:hand==='dagger'?20:27)*ultScale;
        if(hand==='spear'){
          ctx.save();ctx.rotate(Math.PI*.25);ctx.fillStyle='#ab7952';ctx.fillRect(-17,-2,67,4);
          ctx.fillStyle='#c7f6ff';ctx.beginPath();ctx.moveTo(45,-6);ctx.lineTo(66,0);ctx.lineTo(45,6);ctx.fill();ctx.restore();
        }else ctx.drawImage(wImg,6,-size+4,size,size);
        if(this.swingAnim>0 && (hand==='staff'||char.classId==='arcanist')){
          ctx.strokeStyle=hand==='staff'?'#ae9aff':'#b4ecff';
          ctx.globalAlpha=1-action;
          ctx.lineWidth=2;
          ctx.beginPath();ctx.arc(20,15,9+action*20,0,Math.PI*2);ctx.stroke();
          ctx.rotate(this.totalTime*4);
          ctx.strokeRect(-12,-12,24,24);
        }
        if(hand==='bow' && this.swingAnim>0){
          ctx.rotate(Math.PI/4);ctx.strokeStyle='#fff5c1';
          ctx.beginPath();ctx.moveTo(16,-15);ctx.lineTo(5+action*10,0);ctx.lineTo(16,15);ctx.stroke();
        }
        ctx.restore();
      }
    }

    ctx.restore();

    // Active Shield Bubble
    if (this.shield > 0) {
      ctx.strokeStyle = 'rgba(110, 215, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY - 6, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private renderCombatVfx(ctx: CanvasRenderingContext2D) {
    // Glowing Crescent Slash Waves (just like our approved target visual mockup!)
    for (const s of this.slashes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.translate(s.x, s.y);
      if(s.weapon==='dagger'){
        ctx.rotate(s.angle);ctx.globalAlpha=alpha;ctx.fillStyle=s.color;
        ctx.beginPath();ctx.moveTo(8,-5);ctx.lineTo(s.radius*(1.25-alpha*.38),0);ctx.lineTo(8,5);ctx.fill();
        ctx.fillStyle='#fff';ctx.fillRect(12,-1,s.radius*.7,2);
      }else if(s.fullCircle){
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 8 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (1.06 - alpha * 0.18), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.rotate(s.angle);
        if(s.weapon==='scythe'){
          ctx.globalAlpha=alpha;ctx.strokeStyle='#5effda';ctx.lineWidth=2;
          ctx.beginPath();ctx.arc(0,0,s.radius*(1-alpha*.12),-2.5,2.5);ctx.stroke();
          ctx.strokeStyle='#8571ff';ctx.lineWidth=5;
          ctx.beginPath();ctx.arc(0,0,s.radius*.68,-2.1,2.1);ctx.stroke();
        }
        const sweep=s.halfArc??1.1;
        ctx.globalAlpha=alpha*.46;
        ctx.strokeStyle=s.color;
        ctx.lineWidth=(s.weapon==='axe'?21:12)*alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0,0,s.radius*.88,-sweep,sweep);
        ctx.stroke();

        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.arc(0,0,s.radius*.88,-sweep*.85,sweep*.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Chain Lightning & Searing Laser Rays
    for (const b of this.bolts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life * 6);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      b.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else {
          const midX = (b.points[idx - 1].x + pt.x) / 2 + (Math.random() - 0.5) * 14;
          const midY = (b.points[idx - 1].y + pt.y) / 2 + (Math.random() - 0.5) * 14;
          ctx.lineTo(midX, midY);
          ctx.lineTo(pt.x, pt.y);
        }
      });
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // Dense volleys share one WebGL draw call. Always keep a 2D fallback.
    if(!drawSalvo(ctx,this.projectiles,this.renderedView!,this.totalTime))
    for (const p of this.projectiles) {
      const view=this.renderedView!;
      if(p.x<view.left-110||p.y<view.top-110||p.x>view.left+view.width+110||p.y>view.top+view.height+110)continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      if (p.fromPlayer && detail()) {
        ctx.fillStyle = p.color;
        for (let j = 1; j <= 5; ++j) {
          ctx.globalAlpha = (6-j)*0.12;
          ctx.fillRect(-j*p.radius*1.05, -1.5, 5, 3);
        }
        ctx.globalAlpha = 1;
      }
      if(p.shape==='arrow'){
        ctx.fillStyle=p.color;ctx.fillRect(-20,-1.5,24,3);
        ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(-22,-5);ctx.lineTo(-20,0);ctx.lineTo(-22,5);ctx.fill();
        ctx.fillStyle='#fff5d3';ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(0,-5);ctx.lineTo(2,0);ctx.lineTo(0,5);ctx.fill();
        ctx.restore();continue;
      }
      if(p.shape==='orb'){
        ctx.fillStyle=p.color;ctx.globalAlpha=.28;ctx.beginPath();ctx.arc(0,0,p.radius*1.7,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=1;ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.rotate(this.totalTime*8);
        ctx.strokeRect(-p.radius,-p.radius,2*p.radius,2*p.radius);
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,p.radius*.58,0,Math.PI*2);ctx.fill();
        ctx.restore();continue;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.45, p.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(2, 0, p.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  private renderDynamicLighting(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    viewLeft: number,
    viewTop: number
  ) {
    // Low-res 1/2 scale lightmap gives ultra-fast 60FPS velvety atmospheric torchlight!
    const divisor=[5,3,2,1.5][graphics.level];
    const lw = Math.max(1, Math.floor(width/divisor));
    const lh = Math.max(1, Math.floor(height/divisor));
    if (this.lightCanvas.width !== lw || this.lightCanvas.height !== lh) {
      this.lightCanvas.width = lw;
      this.lightCanvas.height = lh;
    }
    const lctx = this.lightCtx;
    lctx.globalCompositeOperation = 'source-over';
    // Ambient darkness level by biome
    lctx.fillStyle = this.map.isTown ? 'rgba(22, 18, 28, 0.42)' : 'rgba(8, 7, 14, 0.72)';
    lctx.fillRect(0, 0, lw, lh);

    lctx.globalCompositeOperation = 'destination-out';
    const punchLight = (wx: number, wy: number, radius: number, strength = 0.95) => {
      const sx = (wx-viewLeft)/divisor;
      const sy = (wy-viewTop)/divisor;
      const r = radius/divisor;
      if (sx < -r || sx > lw + r || sy < -r || sy > lh + r) return;
      const g = lctx.createRadialGradient(sx, sy, r * 0.08, sx, sy, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(0.6, `rgba(0,0,0,${strength * 0.45})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    };

    if(graphics.level>1)this.feedback.light(punchLight);
    // Player Lantern
    const flicker = Math.sin(this.totalTime * 11) * 6;
    punchLight(this.playerX, this.playerY, 275 + flicker, 0.96);

    // Wall Torches
    for (const t of this.map.torches) {
      const wf = Math.sin(this.totalTime * 9 + t.phase) * 10;
      punchLight(t.x * TILE_SIZE, t.y * TILE_SIZE, t.radius + wf, 0.88);
    }

    // Glowing Projectiles, Slashes & Legendary Loot Pillars illuminate nearby stone bricks!
    let lights=[0,8,28,64][graphics.level];
    for (const p of this.projectiles) {
      if(lights--<=0)break;
      punchLight(p.x, p.y, 88, 0.65);
    }
    for (const s of this.slashes) {
      punchLight(s.x, s.y, s.radius * 1.4, 0.75);
    }
    for (const l of this.groundLoots) {
      if (l.kind === 'equip' && (l.equip?.rarity === 'legendary' || l.equip?.rarity === 'set' || l.equip?.rarity === 'runeword')) {
        punchLight(l.x, l.y - 30, 165, 0.85);
      }
    }

    ctx.drawImage(this.lightCanvas, 0, 0, width, height);

    // Warm additive torch glow tint
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const t of this.map.torches) {
      const sx = t.x * TILE_SIZE - viewLeft;
      const sy = t.y * TILE_SIZE - viewTop;
      if (sx < -220 || sx > width + 220 || sy < -220 || sy > height + 220) continue;
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, t.radius * 0.78);
      g.addColorStop(0, `${t.color}38`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, t.radius * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderWorldLabelsAndDamageNumbers(ctx: CanvasRenderingContext2D) {
    ctx.textAlign = 'center';
    this.labels.length = 0;

    // Town NPC & Shrine labels when visible
    for (const p of this.map.props) {
      if (!p.label || p.broken || p.opened) continue;
      const d = Math.hypot(p.x - this.playerX, p.y - this.playerY);
      if (this.map.isTown || (d < 180 && this.map.visibility[Math.floor(p.y / TILE_SIZE)]?.[Math.floor(p.x / TILE_SIZE)] === 2)) {
        ctx.font = '700 12px "Noto Serif SC", serif';
        // Distant nameplates should not collide with corner menus. The survey keeps full names.
        const view = this.renderedView;
        const compact = this.map.isTown && d > 200 && p.kind.startsWith('npc_');
        const label = compact ? p.label.split(/[·（ &(]/)[0] : p.label;
        const w = ctx.measureText(label).width + 16;
        if (compact && view) {
          const x = p.x-view.left, y = p.y-view.top-34;
          const menuBottom = view.width <= 1100 || view.height <= 760 ? 155 : 325;
          if ((x+w/2 > view.width-315 && y < menuBottom) ||
              (x-w/2 < 268 && y < 210) || (x-w/2 < 325 && y > view.height-245)) continue;
        }
        this.labels.push({ id: p.id, left: p.x - w / 2, top: p.y - 44, width: w, height: 20, loot: false });
        ctx.fillStyle = 'rgba(10, 8, 14, 0.82)';
        ctx.fillRect(p.x - w / 2, p.y - 44, w, 20);
        ctx.strokeStyle = 'rgba(212, 175, 105, 0.55)';
        ctx.strokeRect(p.x - w / 2, p.y - 44, w, 20);
        ctx.fillStyle = '#f5deb3';
        ctx.fillText(label, p.x, p.y - 30);
      }
    }

    // Elite Monster Name & Affixes on near/combat monsters
    for (const m of this.monsters) {
      if (m.hp <= 0 || (m.tier !== 'rare' && m.tier !== 'champion' && m.tier !== 'dummy')) continue;
      if (Math.hypot(m.x - this.playerX, m.y - this.playerY) > 280) continue;
      ctx.font = '700 11px "Noto Serif SC", serif';
      ctx.fillStyle = m.tier === 'rare' ? '#ffd859' : m.tier === 'dummy' ? '#9be8ff' : '#7ac8ff';
      ctx.fillText(m.name, m.x, m.y - m.tpl.radius - 24);
      if (m.affixes.length > 0) {
        ctx.font = '600 10px "Noto Serif SC", serif';
        ctx.fillStyle = '#e0c6ff';
        ctx.fillText(m.affixes.map((a) => ELITE_AFFIXES[a].name).join(' · '), m.x, m.y - m.tpl.radius - 36);
      }
    }

    // Clickable Diablo-Style Ground Loot Nameplates for Equipment, Runes, Gems & Apostle Keys!
    for (const l of this.groundLoots) {
      if (!this.visibleLoot(l)) continue;
      if (l.kind !== 'equip' && l.kind !== 'socketable' && l.kind !== 'apostle_key') continue;
      if (Math.hypot(l.x - this.playerX, l.y - this.playerY) > 360) continue;
      if (!this.map.isTown && this.map.visibility[Math.floor(l.y / TILE_SIZE)]?.[Math.floor(l.x / TILE_SIZE)] !== 2) continue;

      let label = '';
      let fg = '#e6e1d8';
      let border = 'rgba(180,175,165,0.5)';
      if (l.kind === 'equip' && l.equip) {
        label = l.equip.name;
        if (l.equip.rarity === 'legendary' || l.equip.rarity === 'runeword') {
          fg = '#ff9c38';
          border = '#ff8c24';
        } else if (l.equip.rarity === 'set') {
          fg = '#3dff88';
          border = '#28d96c';
        } else if (l.equip.rarity === 'rare') {
          fg = '#ffe052';
          border = '#d4b12a';
        } else if (l.equip.rarity === 'magic') {
          fg = '#6bb5ff';
          border = '#4287d6';
        }
      } else if (l.kind === 'socketable' && l.socketable) {
        label = l.socketable.name;
        fg = l.socketable.kind === 'rune' ? '#ffa347' : '#7df2ff';
        border = fg;
      } else if (l.kind === 'apostle_key') {
        label = `★ 深渊使徒神钥 [${l.apostleKey?.toUpperCase()}]`;
        fg = '#ff66ff';
        border = '#ff66ff';
      }

      ctx.font = '700 11px "Noto Serif SC", serif';
      const tw = ctx.measureText(label).width + 14;
      let ly = l.y - 34;
      for (let i = 0; i < 8 && this.labels.some(b =>
        Math.abs(b.top - ly) < 20 && l.x - tw / 2 < b.left + b.width && l.x + tw / 2 > b.left); i++) ly -= 20;
      this.labels.push({ id: l.id, left: l.x - tw / 2, top: ly, width: tw, height: 18, loot: true });
      ctx.fillStyle = 'rgba(9, 8, 13, 0.88)';
      ctx.fillRect(l.x - tw / 2, ly, tw, 18);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.strokeRect(l.x - tw / 2, ly, tw, 18);
      ctx.fillStyle = fg;
      ctx.fillText(label, l.x, ly + 13);
    }

    // Floating Damage & Crit Numbers
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.5);
      ctx.globalAlpha = alpha;
      const pxSize = Math.round(14 * ft.scale);
      ctx.font = `800 ${pxSize}px "Cinzel", "Noto Serif SC", serif`;
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}
