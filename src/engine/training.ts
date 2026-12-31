import type { CharacterSave } from '../types/game';
import type { DungeonCombatRuntime } from './combatEngine';
import { generateEquipment } from '../data/affixesAndLoot';
import { GUIDE_DONE, TRAINING_CHEST, TRAINING_LOOT, startStep, drawCompass } from './adventure';
import { soundEngine } from './audio';

export class TownTraining {
  public step: number;
  private reward: boolean;
  private pulse?: {x:number; y:number; left:number};
  private readonly hero: string;

  constructor(private readonly rt: DungeonCombatRuntime, char: CharacterSave) {
    this.hero = char.id;
    this.reward = !!char.trainingReward;
    this.step = rt.map.isTown ? startStep(char) : GUIDE_DONE;
    if (this.step === 3) this.placeChest();
  }

  public go(step: number) {
    if (!this.rt.map.isTown) return;
    this.pulse = undefined;
    this.step = step === 3 && this.reward ? 5 : step;
    this.rt.map.props = this.rt.map.props.filter(p => p.id !== TRAINING_CHEST);
    if (this.step === 3) this.placeChest();
    this.rt.onMutateAccount(prev => ({ ...prev, characters: prev.characters.map(c =>
      c.id === this.hero ? {...c, trainingStep: this.step} : c) }));
    soundEngine.menu();
  }

  private placeChest() {
    const map = this.rt.map;
    map.props.push({id: TRAINING_CHEST, kind: 'chest', x: map.spawnX + 94, y: map.spawnY + 118,
      hp: 1, maxHp: 1, opened: this.hasDrop, broken: false, breakAnimTime: 0,
      label: '守望者的补给箱', subLabel: '[E] 领取训练手套', variant: 0});
  }

  get hasDrop() { return this.rt.groundLoots.some(l => l.id === TRAINING_LOOT); }

  public open(char: CharacterSave, x: number, y: number) {
    if (this.step !== 3 || this.reward || this.hasDrop) return;
    const equip = generateEquipment({iLvl: 1, classId: char.classId, magicFind: 0,
      forceSlot:'gloves', forceBaseId:'gl_1', forceRarity:'magic'});
    this.rt.groundLoots.push({id: TRAINING_LOOT, kind: 'equip', x, y, dropAnim: 1,
      equip: {...equip, reqLvl:1, name:'守望者的皮手套'}});
  }

  // Inventory and reward flag are committed together by pickupLoot.
  public claimed() {
    this.reward = true;
    if (this.step === 3) this.step = 4;
  }

  public sync(char: CharacterSave) {
    if (this.step === 4 && (char.equipment.gloves || !char.inventory.some(i => i.slot === 'gloves'))) this.go(5);
    if (this.step === 5 && (char.skillPoints === 0 || Object.values(char.skillLevels).some(n => n > 1))) this.go(6);
  }

  public tick(dt: number) {
    const rt = this.rt;
    if (this.step === 0 && Math.hypot(rt.playerX-rt.map.spawnX,rt.playerY-rt.map.spawnY) > 40) this.go(1);
    if (this.step !== 2) return;
    if (!this.pulse) this.pulse = {x:rt.playerX,y:rt.playerY,left:1.6};
    this.pulse.left -= dt;
    if (this.pulse.left <= 0) {
      const {x,y} = this.pulse;
      // Training attacks never touch HP, including in hardcore mode.
      rt.slashes.push({x,y,angle:0,radius:58,color:'#ff9952',life:0.2,maxLife:0.2,fullCircle:true});
      if (rt.dashCd > 0 && (Math.hypot(x-rt.playerX,y-rt.playerY) > 58 || rt.iframeTimer > 0)) this.go(3);
      this.pulse = undefined;
    }
  }

  public draw(ctx: CanvasRenderingContext2D, time: number) {
    const rt = this.rt;
    const target = this.step <= 1 ? rt.monsters.find(m=>m.tier==='dummy')
      : this.step === 3 ? rt.map.props.find(p=>p.id===TRAINING_CHEST)
      : this.step === 6 ? rt.map.props.find(p=>p.kind==='npc_waypoint') : null;
    if (target) drawCompass(ctx,{x:rt.playerX,y:rt.playerY}, target, time);
    if (!this.pulse) return;
    const {x,y,left} = this.pulse;
    ctx.save();
    ctx.strokeStyle = '#ff9568'; ctx.fillStyle = '#ef512628'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x,y,58,0,2*Math.PI); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x,y,58*(1-left/1.6),0,2*Math.PI); ctx.stroke();
    ctx.restore();
  }
}
