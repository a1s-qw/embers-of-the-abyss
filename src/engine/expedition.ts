import type {CharacterSave,EquipmentItem, DifficultyId} from '../types/game';
import type {DungeonCombatRuntime as Game,MonsterEntity as Mob} from './combatEngine';
import {generateDungeonMap,TILE_SIZE,updateFOV,type DungeonMap,type DungeonProp} from './dungeonGen';
import {ACT_BOSSES} from '../data/monstersAndProgression';
import {generateEquipment,ritualReward,rollRuneOrGemDrop} from '../data/affixesAndLoot';
import {active,commit,periods,rituals,seals} from './contracts';
import {pack,track,relic} from './bounties';
import {soundEngine} from './audio';

export const modes={
 tower:['无尽之塔','清空楼层，三选一祝福。每五层挑战守卫，首次突破整五层永久获得属性点。','徽章 · 属性点','boss_ignis'],
 guard:['水晶守卫','保住中央水晶，击退三波从四周涌来的敌人。优先拦截贴近水晶的怪物。','熔心套装 · 宝石或符文','boss_vespera'],
 escape:['深渊撤离','按 E 搜刮箱子，击杀精英取钥匙。回到起点蓝门按 E 撤离。死亡或中途退出会丢失本局货物。','稀有装备 · 神器','boss_mycora'],
 hunt:['悬赏追猎','沿罗盘追踪三处足迹，按 E 搜查，击败现身的通缉犯。','额外猎人徽章','boss_mycora'],
 rift:['限时秘境','150 秒内找到并击败守卫。跟随罗盘，绕开墙壁和危险地面。','魔尘 · 强化材料','boss_ignis'],
 world:['世界首领','每天轮换对手。70% 召唤援军，40% 场地侵蚀，15% 狂暴。闪避预警圈。','当日主题套装','boss_vespera'],
 duel:['首领车轮战','依次击败三名首领，生命和药剂不会重置，每轮有短暂喘息。','必得随机神器','boss_ignis'],
 ruin:['遗迹探索','按提示依次激活三个机关，打败守卫取得钥匙，按 E 开启宝库。','符文 · 魔尘','boss_mycora']
} as const;
export type Mode=keyof typeof modes;
export const modeKeys=Object.keys(modes) as Mode[];
const fieldModes:Mode[]=['escape','hunt','rift','ruin'];
export const blessings=[
 ['四散星芒','每次施放额外发射两支飞箭'],
 ['雷霆审判','每第五次攻击在目标处落雷'],
 ['死神契约','生命上限降低 30%，伤害提高 80%'],
 ['寒霜领域','每三秒冻结附近小怪'],
 ['亡灵军团','击杀后唤起持续作战的亡魂，最多三只'],
 ['双重施法','35% 几率免费重复一次攻击技能'],
 ['血色收割','每次击杀回复 6% 生命'],
 ['风行','移动速度提高 25%'],
 ['破军','伤害提高 28%，可叠加'],
 ['庇护','每层获得最大生命 35% 的护盾，可叠加'],
 ['战地补给','立即恢复 50% 生命和两瓶药剂，可再选']
] as const;
export function worldIndex(now=Date.now()){return Math.floor((now+28800000)/86400000)%3}
export const worldNames=['吞日巨龙 · 阿斯特拉','寒潮女皇 · 伊霜','瘟疫之母 · 维萝'];
const order=['日','月','星'];
const random=<T,>(items:readonly T[])=>items[Math.floor(Math.random()*items.length)];
function shuffle<T>(items:T[]){
  for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}
  return items;
}
export function expeditionMap(mode:Mode,c:CharacterSave,difficulty:DifficultyId):DungeonMap{
  const field=fieldModes.includes(mode);
  const act=mode==='world'?rituals[seals[worldIndex()]].act:1+Math.floor(Math.random()*5);
  const map=generateDungeonMap({difficulty,globalFloor:act*5,isPinnacle:!field});
  map.expedition=mode;
  map.title=modes[mode][0];
  map.mapTier=undefined;
  map.act=act;
  map.globalFloor=1;
  map.floorInAct=5;
  map.monsterLevel=c.level;
  if(!field)map.biome=(['crypt','fungal','magma','glacier','void'] as const)[act-1];
  map.props=map.props.filter(p=>p.kind==='portal_town'&&mode==='escape');
  if(mode==='escape'){
    map.props[0].label='携带货物撤离';
    map.props[0].subLabel='[E] 至少取得一件货物';
  }
  return map;
}
const center=(r:{cx:number;cy:number})=>({x:(r.cx+.5)*TILE_SIZE,y:(r.cy+.5)*TILE_SIZE});
function place(map:DungeonMap,id:string,point:{x:number;y:number},label:string,subLabel:string){
  const p:DungeonProp={id,kind:'chest',x:point.x,y:point.y,label,subLabel:'[E] '+subLabel,
    hp:999,maxHp:999,opened:false,broken:false,variant:0,breakAnimTime:0};
  map.props.push(p);
  return p;
}
export const encounters=[
 ['神秘商人','付 60 金币购买随机符文或宝石'],['宝藏哥布林','放出哥布林，12 秒内追杀它'],
 ['血色祭坛','献祭当前生命的 30%，本层增伤 45%'],['被困冒险者','解救后援助战斗 45 秒'],
 ['深渊裂隙','开启小型讨伐，消灭裂隙守军'],['诅咒交易','本层承伤提高 30%，精英额外掉落装备'],
 ['隐藏宝库','击碎附近标记的封印罐'],['复仇入侵','挑战带有双词缀的堕落猎人']
] as const;
export class Expedition {
  mode?:Mode;
  stage=1;
  roundStart=0;
  startCrystal=100;
  mistakes=0;
  lockedCargo=0;
  lastDash=-Infinity;
  dashes=0;
  clock=0;
  outcome='';
  won=false;
  reward='';
  choices:number[]=[];
  picks:number[]=[];
  crystal=100;
  point={x:900,y:900};
  cargo:EquipmentItem[]=[];
  keys=0;
  steps=0;
  phase=0;
  rotation=worldIndex();
  nextWave=0;
  nextThreat=22;
  nextBlast=3;
  nextFreeze=3;
  nextAid=0;
  helperUntil=0;
  spirits=0;
  blood=false;
  curse=false;
  injured=false;
  drank=false;
  event=-1;
  eventUntil=0;
  eventGroup:Mob[]=[];
  chain:number[]=[];
  private template?:Mob;
  private sequence=shuffle([...order]);
  constructor(private g:Game){
    const map=g.map;
    this.mode=map.expedition;
    if(map.grove!==undefined||map.isTown||map.ritual||map.mapTier===17)return;
    const rooms=map.rooms.slice(1,-1);
    if(!this.mode){
      if(rooms.length){
        this.event=Math.floor(Math.random()*encounters.length);
        const r=random(rooms), pos=center(r);
        const e=encounters[this.event];
        const p=place(map,'wild',pos,e[0],e[1]);
        if(map.props.some(q=>q!==p&&Math.hypot(q.x-pos.x,q.y-pos.y)<55))p.x+=60;
        if(this.event===6){p.kind='vase';p.hp=p.maxHp=1;p.label='宝库封印罐'}
      }
      return;
    }
    this.template=g.monsters.find(m=>m.tier==='boss')!;
    const mode=this.mode;
    if(!fieldModes.includes(mode)){
      g.monsters=[];
      g.playerX=this.point.x;
      g.playerY=this.point.y+100;
      g.cameraX=g.playerX;g.cameraY=g.playerY;
      updateFOV(map,g.playerX,g.playerY,14);
      this.round();
    }else{
      const end=center(map.rooms[map.rooms.length-1]);
      const nodes=rooms.map(center);
      if(nodes.length<3)for(const pt of [center(map.rooms[0]),end,end])nodes.push({x:pt.x+nodes.length%2*80,y:pt.y-60});
      if(mode==='hunt')g.monsters=g.monsters.filter(m=>m!==this.template);
      if(mode==='escape'){
        nodes.slice(0,6).forEach((pt,i)=>place(map,'cargo'+i,pt,i>=3?'封锁箱 · 需钥匙':'遗落物资','存入临时背囊'));
        place(map,'cargo6',end,'深层遗宝 · 需钥匙','取出神器');
        const keeper=g.monsters.find(m=>m.tier!=='boss');
        if(keeper)keeper.tier='rare';
      }else if(mode==='hunt'||mode==='ruin'){
        nodes.slice(0,3).forEach((pt,i)=>place(map,'step'+i,pt,mode==='hunt'?'猎物足迹 '+(i+1):order[i]+'之机关',mode==='hunt'?'搜查线索':'启动机关'));
        if(mode==='ruin')place(map,'vault',end,'星辉密库','需要三枚印记与守卫钥匙');
      }
      if(this.template&&mode!=='hunt')this.tune(this.template,mode==='rift'?5:4);
      this.guide();
    }
  }
  has(id:number){return this.picks.includes(id)}
  count(id:number){return this.picks.filter(n=>n===id).length}
  get paused(){return Boolean(this.outcome||this.choices.length)}
  get mult(){return (this.has(2)?1.8:1)*(1+this.count(8)*.28)*(this.blood?1.45:1)}
  get status(){
    const mode=this.mode;
    switch(mode){
      case 'tower':return '第 '+this.stage+' 层 · 余敌 '+this.living()+' · 祝福 '+this.picks.length;
      case 'guard':return '第 '+this.stage+'/3 波 · 水晶 '+Math.ceil(this.crystal)+'%';
      case 'escape':return '临时背囊 '+this.cargo.length+' 件 · 钥匙 '+this.keys+' · '+Math.floor(this.clock)+' 秒';
      case 'hunt':return this.steps===3?'击败通缉犯':'搜查足迹 '+this.steps+'/3';
      case 'ruin':return this.steps===3?(this.keys?'开启密库':'击败守卫取钥匙'):'顺序 '+this.sequence.join(' → ')+' · '+this.steps+'/3';
      case 'rift':return '剩余 '+Math.max(0,Math.ceil(150-this.clock))+' 秒 · 击败守卫';
      case 'duel':return '第 '+this.stage+'/3 战 · 药剂不会重置';
      case 'world':return ['突袭','召唤援军','场地侵蚀','狂暴'][this.phase]+' · 躲避预警';
      default:return this.eventGroup.some(m=>m.hp>0)?(this.event===1?'追击哥布林 '+Math.ceil(this.eventUntil-this.clock)+' 秒':'清除奇遇敌人'):'';
    }
  }
  private living(){return this.g.monsters.filter(m=>m.hp>0).length}
  private tune(m:Mob,ratio:number){
    const n=this.g.map.monsterLevel;
    m.level=n;m.hp=m.maxHp=Math.round((52+n*26+Math.pow(n,2.08)*1.45)*ratio);
  }
  private boss(act:number,ratio:number,name?:string,pt=this.point){
    const tpl=ACT_BOSSES[act];
    const m:Mob={...this.template!,tpl:{...tpl,dmgMult:1.25},name:name??tpl.name,id:'exp-'+this.stage,
      x:pt.x,y:pt.y,deathHandled:false,affixes:[act===4?'frozen':act===2?'plagued':'vortex']};
    this.tune(m,ratio);
    this.g.monsters.push(m);
    soundEngine.warning(0);
    return m;
  }
  private wave(x:number,y:number,n:number){
    const start=this.g.monsters.length;
    this.g.spawnCursedWave(x,y,n);
    return this.g.monsters.slice(start);
  }
  private round(){
    const g=this.g,n=this.stage;
    this.nextWave=0;this.injured=false;this.drank=false;
    this.roundStart=this.clock;this.startCrystal=this.crystal;this.dashes=0;
    g.projectiles=[];g.zones=[];g.monsters=[];g.resetInput();
    if(this.mode==='world')this.boss(g.map.act,12,worldNames[this.rotation],{x:900,y:700});
    else if(this.mode==='duel'||(this.mode==='tower'&&n%5===0)){
      this.boss((n+g.map.act-1)%5+1,this.mode==='duel'?3+n:5*Math.pow(1.09,n),undefined,{x:900,y:650});
    }else{
      const size=this.mode==='guard'?3+n:Math.min(15,3+n);
      this.wave(900,900,size).forEach((m,i)=>{
        const a=(i/size)*Math.PI*2+.2;
        m.x=900+Math.cos(a)*300;m.y=900+Math.sin(a)*300;
        m.name=(this.mode==='guard'?'碎晶者 · ':'试炼 · ')+m.tpl.name;
        this.tune(m,this.mode==='guard'?.42+n*.1:.55*Math.pow(1.09,n-1));
        m.tpl={...m.tpl,dmgMult:m.tpl.dmgMult*(1+.055*n)};
      });
    }
    if(this.mode==='tower')g.shield=Math.max(g.shield,Math.round(g.stats.maxHp*.35*this.count(9)));
    g.showBanner(modes[this.mode!][0],this.status);
  }
  pick(id:number,c:CharacterSave){
    if(!this.choices.includes(id)||this.outcome)return;
    this.choices=[];this.picks.push(id);this.stage++;
    this.record({boon:1});
    this.g.refreshStats(c);
    if(id===10){
      this.g.hp=Math.min(this.g.stats.maxHp,this.g.hp+Math.ceil(this.g.stats.maxHp/2));
      this.g.hpFlasks=Math.min(7,this.g.hpFlasks+2);
    }
    this.round();
  }
  record(events:Record<string,number>){
    if(this.g.map.isTown||this.outcome)return;
    this.g.onMutateAccount(a=>commit(a,track(active(a),events)));
  }
  private finish(title:string,won=false){
    if(this.outcome)return;
    this.won=won;this.outcome=title;this.g.resetInput();
    if(!won)this.cargo=[];
  }
  fail(){if(this.mode)this.finish(this.mode==='escape'?'撤离失败 · 临时货物遗失':'远征失败')}
  private award(){
    if(this.paused||!this.mode)return;
    const mode=this.mode,stage=this.stage;
    const done=mode!=='tower'&&(!['guard','duel'].includes(mode)||stage===3);
    const score:Record<string,number>={[mode==='guard'?'wave':mode]:1};
    if(!this.drank)score.sober=1;
    if(!this.dashes)score.noDash=1;
    if(mode==='tower'){
      if(!this.spirits)score.alone=1;
      if(this.clock-this.roundStart<=30)score.towerFast=1;
      if(stage===5)score.towerBoss=1;
    }
    if(mode==='escape'){
      if(this.clock<=90)score.exitFast=1;
      score.locked=this.lockedCargo;
    }
    if(mode==='guard'){
      if(this.startCrystal===this.crystal)score.intact=1;
      if(done&&this.crystal>=80)score.crystal=1;
    }
    if(mode==='duel'&&done)score.duelFull=1;
    if(mode==='hunt'&&this.clock<=90)score.huntFast=1;
    if(mode==='rift'&&this.clock<=105)score.riftFast=1;
    if(mode==='ruin'&&this.mistakes===0)score.cleanRuin=1;
    if(mode==='escape')score.cargo=this.cargo.length;
    if(mode==='guard'&&done)score.defend=1;
    if(done||mode==='tower')score.win=1;
    const dust=mode==='rift'?55:done?20:6;
    const badges=mode==='hunt'?3:done||stage%5===0?2:0;
    this.g.onMutateAccount(a=>{
      let c=track(active(a),score);
      const items:EquipmentItem[]=[...this.cargo];
      if(mode==='tower'){
        const old=c.towerBest??0;
        c={...c,towerBest:Math.max(old,stage),statPoints:c.statPoints+(stage>old&&stage%5===0?1:0)};
      }
      if(mode==='world'||(mode==='guard'&&done))items.push(ritualReward(mode==='world'?rituals[seals[this.rotation]].set:'ash_oath',c));
      if(mode==='duel'&&done)items.push(relic(c));
      if(mode==='guard'&&done||mode==='ruin'){
        c={...c,socketablesBag:[...c.socketablesBag,rollRuneOrGemDrop(c.level,100),rollRuneOrGemDrop(c.level,100)]};
      }
      const gold=done?160:40;
      this.reward=[gold+' 金币',dust+' 魔尘',badges?badges+' 徽章':'',...items.map(i=>i.name),
        mode==='ruin'||mode==='guard'&&done?'镶嵌物 ×2':''].filter(Boolean).join(' · ');
      const paid=commit(a,pack({...c,gold:c.gold+gold,badges:(c.badges??0)+badges},items),dust);
      if(mode!=='rift')return paid;
      this.reward+=' · 混沌石 ×1';
      return {...paid,currencies:{...paid.currencies,chaos:(paid.currencies.chaos??0)+1}};
    });
    this.cargo=[];
    if(done){this.finish('远征完成',true);soundEngine.playLegendaryDrop()}
    else if(mode==='tower'){
      this.choices=shuffle(blessings.map((_,i)=>i).filter(i=>i>=8||!this.has(i))).slice(0,3);
      this.g.resetInput();soundEngine.playLevelUp();
    }else{
      this.nextWave=this.clock+3;
      this.g.zones=[];this.g.projectiles=[];
      this.g.showBanner('下一轮将在 3 秒后开始',this.reward);
    }
  }
  guide(exit=false){
    const g=this.g, mode=this.mode;
    const boss=g.monsters.find(m=>m.hp>0&&m.tier==='boss');
    const props=g.map.props.filter(p=>!p.opened&&!p.broken);
    const next=mode==='escape'?props.find(p=>exit?p.kind==='portal_town':p.id.startsWith('cargo')&&(+p.id.slice(5)<3||this.keys)):
      mode==='hunt'?props.find(p=>p.id.startsWith('step')):
      mode==='ruin'?props.find(p=>this.steps<3?p.label===this.sequence[this.steps]+'之机关':this.keys&&p.id==='vault'):undefined;
    const goal=next??(mode==='escape'&&this.cargo.length?props.find(p=>p.kind==='portal_town'):undefined);
    if(goal)g.navigate({x:goal.x,y:goal.y,label:goal.label!});
    else if(boss)g.navigate({x:boss.x,y:boss.y,label:boss.name});
    else g.navigate();
  }
  interact(p:DungeonProp,c:CharacterSave){
    const g=this.g;
    if(p.id==='wild'){
      if(this.event===0){
        let purchased=false;
        g.onMutateAccount(a=>{
          const h=active(a);if(h.gold<60)return a;
          purchased=true;
          return commit(a,{...h,gold:h.gold-60,socketablesBag:[...h.socketablesBag,rollRuneOrGemDrop(h.level,70)]});
        });
        if(!purchased){g.showBanner('金币不足','需要 60 金币');return true}
      }
      p.opened=true;
      if([1,4,7].includes(this.event)){
        this.eventGroup=this.wave(p.x,p.y,this.event===4?6:1);
        if(this.event===1)this.eventUntil=this.clock+12;
        for(const m of this.eventGroup){
          m.name=this.event===1?'宝藏哥布林':this.event===4?'裂隙守军':'堕落猎人';
          if(this.event===1)m.tpl={...m.tpl,animKey:'goblin'};
          if(this.event===7){m.affixes=['fast','arcane'];m.tier='rare'}
        }
        g.showBanner(encounters[this.event][0],this.status);return true;
      }
      if(this.event===2){g.hp=Math.max(1,Math.ceil(g.hp*.7));this.blood=true}
      if(this.event===3)this.helperUntil=this.clock+45;
      if(this.event===5)this.curse=true;
      if(this.event===6)g.spawnChestRewards(p.x,p.y,c,5,true);
      this.record({event:1});
      g.showBanner(encounters[this.event][0],this.event===6?'封印解除，收集宝藏':encounters[this.event][1]);
      return true;
    }
    if(!this.mode)return false;
    if(this.paused)return true;
    if(p.kind==='portal_town'){
      if(this.cargo.length)this.award();
      else g.showBanner('尚未取得战利品','搜查遗落物资，或点回城放弃');
      return true;
    }
    if(p.id.startsWith('cargo')){
      const depth=+p.id.slice(5);
      if(depth>=3&&!this.keys){g.showBanner('宝箱上锁','击杀精英或守卫获取钥匙');return true}
      if(depth>=3){this.keys--;this.lockedCargo++}
      const item=depth===6?relic(c):generateEquipment({classId:c.classId,iLvl:c.level,magicFind:0,forceRarity:depth>=3?'legendary':'rare'});
      this.cargo.push(item);
      g.showBanner('临时背囊 · '+item.name,'继续搜刮，或点击「指向出口」回蓝门撤离');
    }
    if(p.id.startsWith('step')){
      if(this.mode==='ruin'&&p.label!==this.sequence[this.steps]+'之机关'){
        this.mistakes++;g.showBanner('机关未响应','下一枚 · '+this.sequence[this.steps]);return true;
      }
      this.steps++;this.record({[this.mode==='hunt'?'clue':'seal']:1});
      if(this.mode==='hunt'&&this.steps===3){
        const m=this.boss(g.map.act,4,'通缉 · '+random(['断牙','掘墓客','霜爪']),p);
        m.affixes=['fast',random(['plagued','vortex','frozen'] as const)];
        g.showBanner(m.name,'击败目标领取悬赏');
      }else g.showBanner('已激活 · '+p.label,this.status);
    }
    if(p.id==='vault'){
      if(this.steps<3||!this.keys){g.showBanner('密库封印中',this.status);return true}
      this.award();
    }
    p.opened=true;this.guide();soundEngine.playCraft();return true;
  }
  killed(m:Mob,c:CharacterSave){
    if(this.paused)return;
    this.chain=this.chain.filter(t=>this.clock-t<=10);
    this.chain.push(this.clock);
    const boss=m.tier==='boss';
    const metrics:Record<string,number>={chain:this.chain.length};
    if(m.tier!=='normal')metrics.elite=1;
    if(boss&&!this.injured)metrics.flawless=1;
    if(this.g.hp>=this.g.stats.maxHp)metrics.full=1;
    if(this.g.hp<this.g.stats.maxHp*.5)metrics.low=1;
    if(this.clock-this.lastDash<=3)metrics.dashKill=1;
    if(this.clock<=30)metrics.killsAfter=1;
    if(this.mode==='tower')metrics.towerKill=1;
    if(this.mode==='guard')metrics.guardKill=1;
    if(m.name==='追猎者')metrics.stalker=1;
    if(this.mode==='escape'&&m.tier!=='normal')metrics.key=1;
    if(boss&&this.g.map.ritual)metrics.ritual=1;
    if(boss&&this.clock<=60)metrics.quickBoss=1;
    if(boss&&this.g.hp>this.g.stats.maxHp*.5)metrics.healthyBoss=1;
    if(this.has(6))this.g.hp=Math.min(this.g.stats.maxHp,this.g.hp+Math.ceil(this.g.stats.maxHp*.06));
    if(this.has(4))this.spirits=Math.min(3,this.spirits+1);
    if(this.eventGroup.includes(m)&&this.eventGroup.every(x=>x.hp<=0)){
      metrics.event=1;this.g.spawnChestRewards(m.x,m.y,c,4,true);
      this.g.showBanner('奇遇完成','拾取掉落的宝物');
    }
    if(this.curse&&m.tier!=='normal')this.g.spawnChestRewards(m.x,m.y,c,1,true);
    if(!this.mode){this.record(metrics);return}
    this.g.onMutateAccount(a=>{
      const h=active(a),p=periods(h);
      for(const key of ['day','week'] as const){
        const old=p[key];
        p[key]={...old,kills:old.kills+1,bosses:old.bosses+Number(boss)};
      }
      return commit(a,track({...h,contracts:p,kills:h.kills+1,bossKills:h.bossKills+Number(boss)},metrics));
    });
    if(this.mode==='escape'||this.mode==='ruin'){
      if(boss||this.mode==='escape'&&m.tier!=='normal'){
        this.keys++;this.g.showBanner('钥匙 +1',this.status);this.guide();
      }
    }else if(['tower','guard'].includes(this.mode)?!this.living():boss)this.award();
  }
  tick(dt:number,c:CharacterSave){
    if(this.paused)return;
    const g=this.g;
    this.clock+=dt;
    if(this.nextWave&&this.clock>=this.nextWave){this.stage++;this.round()}
    if(this.mode==='rift'&&this.clock>=150){this.finish('秘境超时');return}
    if(this.mode==='escape'&&this.clock>this.nextThreat){
      this.nextThreat+=Math.max(10,24-Math.floor(this.clock/15));
      const hunters=this.wave(g.playerX,g.playerY,Math.min(6,1+Math.floor(this.clock/30)));
      for(const m of hunters){m.name='追猎者';m.affixes=['fast'];this.tune(m,1+this.clock/120)}
      g.showBanner('追猎者来袭','回到蓝门可保住临时背囊');
    }
    if(this.has(3)&&this.clock>=this.nextFreeze){
      this.nextFreeze=this.clock+3;
      for(const m of g.monsters)if(m.tier!=='boss'&&Math.hypot(m.x-g.playerX,m.y-g.playerY)<160)m.frozenTimer=1.4;
      g.slashes.push({x:g.playerX,y:g.playerY,angle:0,radius:160,color:'#8cecff',life:.4,maxLife:.4,fullCircle:true});
    }
    if(this.event===1&&this.eventGroup[0]?.hp>0){
      const m=this.eventGroup[0], angle=Math.atan2(m.y-g.playerY,m.x-g.playerX);
      if(this.clock>=this.eventUntil){m.hp=0;m.deathHandled=true;g.showBanner('哥布林已逃走','下次试试冰冻和控制技能')}
      else{
        const x=m.x+Math.cos(angle)*dt*155,y=m.y+Math.sin(angle)*dt*155;
        if(g.isWalkable(x,y)) {m.x=x;m.y=y}
        m.frozenTimer=Math.max(m.frozenTimer,.1);
      }
    }
    if(this.mode!=='world')return;
    const boss=g.monsters.find(m=>m.tier==='boss'&&m.hp>0);
    if(!boss)return;
    const f=boss.hp/boss.maxHp,next=f<=.15?3:f<=.4?2:f<=.7?1:0;
    if(next>this.phase){
      this.phase=next;this.nextBlast=this.clock+.7;
      g.showBanner(boss.name,this.status,'#ff9864');
      this.wave(boss.x,boss.y,2);
      g.shakeMag=7;soundEngine.phase(next);
    }
    if(this.clock>=this.nextBlast){
      this.nextBlast=this.clock+[4,3.4,2.6,1.6][next];
      const type=(['fire','cold','poison'] as const)[this.rotation];
      const color=rituals[seals[this.rotation]].color;
      const dps=Math.ceil(10+g.map.monsterLevel*3.4);
      for(let i=0;i<=next;i++){
        const x=g.playerX+i*85*Math.cos(this.clock),y=g.playerY+i*85*Math.sin(this.clock);
        g.zones.push({id:'raid'+this.clock+'-'+i,source:boss,x,y,fromPlayer:false,element:type,color,
          kind:type==='cold'?'enemy_freeze_bomb':'enemy_molten_bomb',radius:68,dps,timer:1.15,maxTimer:1.15,tickAccum:0});
      }
      if(next>=2)g.zones.push({id:'pool'+this.clock,source:boss,x:g.playerX,y:g.playerY,fromPlayer:false,
        element:type,color,kind:'enemy_plague',radius:80,dps:dps*.5,timer:7,maxTimer:7,tickAccum:0});
    }
  }
  guard(m:Mob,dt:number){
    if(this.mode!=='guard')return false;
    const dx=this.point.x-m.x,dy=this.point.y-m.y,d=Math.hypot(dx,dy);
    m.facingLeft=dx<0;m.animTime+=dt*8;
    if(d>34){const k=dt*(26+this.stage*5)/d;m.x+=dx*k;m.y+=dy*k}
    else this.crystal=Math.max(0,this.crystal-4*dt);
    if(!this.crystal)this.finish('水晶已破碎');
    return true;
  }
  draw(ctx:CanvasRenderingContext2D){
    if(this.mode==='world'){
      const boss=this.g.monsters.find(m=>m.tier==='boss'&&m.hp>0);
      if(!boss)return;
      ctx.save();ctx.translate(boss.x,boss.y);
      ctx.strokeStyle=rituals[seals[this.rotation]].color;
      ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=7;
      ctx.scale(1,.56);ctx.rotate(this.clock*(.5+.25*this.phase));
      const r=55+Math.max(0,1-this.clock/1.2)*155;
      for(let i=0;i<8;i++){
        ctx.rotate(Math.PI/4);ctx.beginPath();ctx.arc(0,0,r,0,.55);ctx.stroke();
        ctx.beginPath();ctx.moveTo(r-5,0);ctx.lineTo(r+9,0);ctx.stroke();
      }
      ctx.restore();return;
    }
    if(this.mode!=='guard')return;
    ctx.save();ctx.translate(this.point.x,this.point.y);
    ctx.strokeStyle='#9deaff';ctx.shadowColor='#5cc1ff';ctx.shadowBlur=14;
    ctx.beginPath();ctx.ellipse(0,0,42,23,0,0,Math.PI*2);ctx.stroke();
    ctx.translate(0,-24+Math.sin(this.clock*3)*4);
    ctx.beginPath();ctx.moveTo(0,-30);ctx.lineTo(18,0);ctx.lineTo(0,24);ctx.lineTo(-18,0);ctx.closePath();
    ctx.fillStyle='#3582cb';ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,-30);ctx.lineTo(0,24);ctx.lineTo(-18,0);ctx.fillStyle='#a1f9ff';ctx.fill();
    ctx.fillStyle='#262238';ctx.fillRect(-40,-46,80,5);ctx.fillStyle='#78e6ff';ctx.fillRect(-40,-46,this.crystal*.8,5);
    ctx.restore();
  }
}
