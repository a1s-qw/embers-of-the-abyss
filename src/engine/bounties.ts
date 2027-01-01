import {SKILL_MAP} from '../data/skillsData';
import type {AccountSaveState,CharacterSave,ContractPeriod,EquipmentItem,Sigil,EquipSlot} from '../types/game';
import {ITEM_SETS,ritualReward,generateEquipment,rollAffixesForRarity,ALL_RUNES} from '../data/affixesAndLoot';
import {active,periods,commit,grant,rituals,seals} from './contracts';
import {BAG_CAPACITY} from './adventure';

// One offer per play style. Targets scale on assignment and remain fixed through level-ups.
const pools = [
  [['kills','击败野外或远征敌人',10,18,30],['salvaged','分解装备',2,4,6],['elite','击败精英',2,4,6],['chest','开启野外宝箱',1,2,3],
    ['smash','击碎地牢容器',4,6,9],['gold','拾取金币',75,105,165],['equip','拾取地面装备',2,3,5],['socket','拾取符文或宝石',1,2,3],['currency','拾取打造通货',1,2,3],['shrine','激活野外神坛',1,2,3]],
  [['tower','攀登塔层',1,3,5],['wave','水晶守卫波次',1,2,3],['duel','车轮战胜场',1,2,3],['boon','选择塔内祝福',1,2,4],
    ['towerKill','清除塔内敌人',4,6,9],['towerBoss','击败第五层守卫',1,2,3],['intact','单波保护水晶零损失',1,2,3],['guardKill','拦截碎晶者',4,6,9],['duelFull','通过整场车轮战',1,2,3],['towerFast','30秒内完成单层',1,2,3]],
  [['clue','搜查通缉线索',1,2,3],['seal','启动遗迹机关',1,2,3],['cargo','撤出战利品',1,2,3],['event','完成野外奇遇',1,2,3],
    ['forge','工坊重铸黄装',1,2,3],['cursed','完成诅咒宝箱试炼',1,2,3],['key','撤离区获取钥匙',1,2,3],['locked','带出封锁箱装备',1,2,3],['cleanRuin','遗迹机关顺序全对通关',1,2,3],['stalker','击败撤离区追猎者',1,2,3]],
  [['bosses','讨伐首领',1,2,3],['world','战胜轮值首领',1,2,3],['hunt','追猎悬赏目标',1,2,3],['rift','限时秘境通关',1,2,3],
    ['quickBoss','入场60秒内讨伐首领',1,2,3],['healthyBoss','过半血量击败首领',1,2,3],['ritual','完成契印讨伐',1,2,3],['huntFast','90秒内完成追猎',1,2,3],['crystal','守卫结束剩余八成水晶',1,2,3],['riftFast','秘境剩余45秒通关',1,2,3]],
  [['flawless','无伤击败首领',1,2,3],['sober','不喝药完成远征关卡',1,2,3],['chain','10 秒内连续击杀',3,5,8],['dash','野外闪避',3,6,10],
    ['dashKill','闪避后3秒内击杀',2,3,5],['full','满血击杀',3,5,7],['low','半血以下击杀',1,2,3],['basic','野外使用基础攻击',8,12,18],['second','野外释放耗能技能',4,6,9],['crit','野外暴击命中',3,5,7]],
  [['ruin','解锁遗迹宝库',1,2,3],['escape','成功带货撤离',1,2,3],['defend','守住水晶',1,2,3],['cast','野外释放技能',12,25,40],
    ['moving','移动中施放技能',5,7,11],['killsAfter','进入地图30秒内击杀',4,6,9],['alone','无援军完成塔层',1,2,3],['potion','在野外饮用生命药剂',1,2,3],['exitFast','90秒内成功带货撤离',1,2,3],['noDash','不闪避完成一轮远征',1,2,3]]
] as const;
export const catalog=pools.flatMap((rows,group)=>rows.flatMap(([goal,title,...targets])=>targets.map((target,tier)=>({
  id:'daily-'+goal+'-'+tier,group,goal,title,target,tier
}))));
type Offer=typeof catalog[number];
export function track(c:CharacterSave,events:Record<string,number>,now=Date.now()){
  const periodsNow=periods(c,now);
  const inc=(p:ContractPeriod)=>{
    const counters={...p.counters};
    for(const [k,n] of Object.entries(events)) counters[k]=k==='chain'?Math.max(counters[k]??0,n):(counters[k]??0)+n;
    return {...p,counters};
  };
  return {...c,contracts:{day:inc(periodsNow.day),week:inc(periodsNow.week)}};
}
export const value=(p:ContractPeriod,j:Offer)=>Math.min(j.target,
  j.goal==='kills'||j.goal==='salvaged'||j.goal==='bosses'?p[j.goal]:p.counters?.[j.goal]??0);
function hash(s:string){
  let h=2166136261;
  for(const ch of s) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return h>>>0;
}
function eligible(c:CharacterSave,j:Offer){
  if(c.level<5&&['flawless','world','forge','towerBoss','ritual','duelFull','low','second','riftFast','cursed','crystal','locked','cleanRuin'].includes(j.goal))return false;
  if(j.goal==='low'&&c.hardcore)return false;
  if(j.goal==='second'&&!c.hotbar.some(id=>(SKILL_MAP[id]?.baseCost??0)>0))return false;
  return true;
}
export function offers(c:CharacterSave,p=periods(c).day){
  return pools.map((_,i)=>{
    const old=catalog.find(t=>t.group===i&&t.id===p.offers?.[i]);
    if(old)return old;
    const pool=catalog.filter(t=>t.group===i&&t.tier<=Math.min(2,Math.floor(c.level/12))&&
      eligible(c,t));
    return pool[hash(c.id+'/'+p.key+'/'+i)%pool.length];
  });
}
export function pin(c:CharacterSave,now=Date.now()):CharacterSave{
  const p=periods(c,now);
  if(p.day.offers)return c;
  return {...c,contracts:{...p,day:{...p.day,offers:offers(c,p.day).map(j=>j.id)}}};
}
export const activity=(p:ContractPeriod)=>Math.min(100,new Set(p.claimed.filter(id=>id.startsWith('daily-'))).size*25);
export function take(a:AccountSaveState,id:string,swap=false,now=Date.now()){
  const c=active(a), p=periods(c,now), day=p.day, list=offers(c,day);
  const j=list.find(x=>x.id===id);
  if(c.dead||!j||day.claimed.includes(id))return a;
  const ids=list.map(x=>x.id);
  if(swap){
    const n=day.swaps??0;
    if(n>=2)return a;
    const pool=catalog.filter(t=>t.tier===j.tier&&t.group===j.group&&t.goal!==j.goal&&
      eligible(c,t));
    ids[j.group]=pool[hash(c.id+'-'+day.key+'-'+n)%pool.length].id;
    return commit(a,{...c,contracts:{...p,day:{...day,offers:ids,swaps:n+1}}});
  }
  if(value(day,j)<j.target)return a;
  return commit(a,{...grant(c,seals[j.group%3],1),gold:c.gold+100+50*j.tier,
    contracts:{...p,day:{...day,offers:ids,claimed:[...day.claimed,id]}}},6+j.tier*3);
}
export function pack(c:CharacterSave,items:EquipmentItem[]):CharacterSave{
  const n=Math.max(0,BAG_CAPACITY-c.inventory.length);
  const loot=items.map(i=>({...i,locked:true}));
  return {...c,inventory:[...c.inventory,...loot.slice(0,n)],uncollected:[...(c.uncollected??[]),...loot.slice(n)]};
}
export const relics=[
 ['sc_1','死神的低语','收集 5 个灵魂后，下次攻击触发大范围灵魂斩。'],
 ['st_1','星陨','每第 5 次施法在瞄准处降下陨石。'],
 ['bw_1','风行者','闪避后下一击向四周发射 20 支穿透箭。'],
 ['sw_1','血狱','每损失 10% 生命，增伤 10%，攻击速度提高 6%。'],
 ['dg_1','虚空行者','暴击时闪现至目标身后追加一击，冷却 1.5 秒。'],
 ['ax_1','雷神之怒','每次攻击在前方引发雷震。']
] as const;
export function relic(c:CharacterSave,index=Math.floor(Math.random()*relics.length)):EquipmentItem {
  const [base,name,power]=relics[index];
  const gear=generateEquipment({classId:c.classId,iLvl:c.level,magicFind:0,forceSlot:'mainHand',forceBaseId:base,forceRarity:'rare'});
  return {...gear,name,uniqueId:'exp_'+base,rarity:'legendary',locked:true,uniquePowerText:power,
    baseWeaponMin:Math.ceil((gear.baseWeaponMin??1)*1.4),baseWeaponMax:Math.ceil((gear.baseWeaponMax??1)*1.4)};
}
export function forge(a:AccountSaveState,index:number){
  const c=active(a);
  if(c.dead||!Number.isInteger(index)||!relics[index]||(c.badges??0)<8)return a;
  return commit(a,pack({...c,badges:(c.badges??0)-8},[relic(c,index)]));
}
export function reforge(a:AccountSaveState,uid:string){
  const c=active(a),i=c.inventory.find(x=>x.uid===uid);
  if(!i||c.dead||i.locked||i.corrupted||i.isMapStone||i.rarity!=='rare'||a.currencies.dust<25)return a;
  return commit(a,track({...c,inventory:c.inventory.map(x=>x===i?{...i,affixes:rollAffixesForRarity(i.slot,i.iLvl,'rare')}:x)},{forge:1}),-25);
}
export function milestone(a:AccountSaveState,n:number,id:Sigil,now=Date.now()){
  let c=active(a);
  const p=periods(c,now), d=p.day;
  if(c.dead||!seals.includes(id)||![25,50,75,100].includes(n)||activity(d)<n||d.milestones?.includes(n))return a;
  if(n===25)c={...c,gold:c.gold+250};
  if(n===50)c=grant(c,seals[Math.floor(Math.random()*3)],2);
  if(n===75){
    const r=ALL_RUNES[ALL_RUNES.length-1-Math.floor(Math.random()*5)];
    c={...c,socketablesBag:[...c.socketablesBag,{kind:'rune',id:r.id,name:r.name,icon:r.icon,stat:r.stat,value:r.value,runeNumber:r.num}]};
  }
  if(n===100)c=pack(grant(c,id,3),[relic(c)]);
  return commit(a,{...c,contracts:{...p,day:{...d,milestones:[...(d.milestones??[]),n]}}},n===25?15:n===50?25:0);
}
export function weekly(a:AccountSaveState,id:Sigil,slot:EquipSlot,now=Date.now()){
  const c=active(a), p=periods(c,now), w=p.week;
  if(c.dead||!seals.includes(id)||(w.counters?.win??0)<8||w.claimed.includes('choice')||
    !ITEM_SETS.find(s=>s.id===rituals[id].set)?.pieces.some(i=>i.slot===slot))return a;
  return commit(a,pack({...c,contracts:{...p,week:{...w,claimed:[...w.claimed,'choice']}}},[ritualReward(rituals[id].set,c,slot)]));
}