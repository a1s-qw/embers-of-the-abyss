import type { AccountSaveState, CharacterSave, ContractPeriod, EquipmentItem, Sigil, DifficultyId } from '../types/game';
import { generateEquipment, ritualReward } from '../data/affixesAndLoot';
import { generateDungeonMap, type DungeonMap } from './dungeonGen';
import { BAG_CAPACITY } from './adventure';

export const seals = ['ember','frost','thorn'] as const;
export const rituals = {
  ember:{material:'熔火印',name:'焚炉守卫 · 赤砧',act:3,biome:'magma',affix:'vortex',set:'ash_oath',portrait:'boss_ignis',hint:'旋涡牵引，留好闪避躲开重砸',color:'#ff9864'},
  frost:{material:'霜月印',name:'霜月祭司 · 伊芙',act:4,biome:'glacier',affix:'frozen',set:'winter_star',portrait:'boss_vespera',hint:'脚下生成冰爆，持续走位',color:'#8dd5ff'},
  thorn:{material:'荆棘印',name:'腐林女王 · 蔓枝',act:2,biome:'fungal',affix:'plagued',set:'briar_hunt',portrait:'boss_mycora',hint:'毒池封路，引到场地边缘',color:'#b4df84'}
} as const;
export const summonDust=20, summonSeals=3, price=120;
export const counts=(c:CharacterSave)=>c.sigils ?? {ember:0,frost:0,thorn:0};
export const armory = {sw_1:'阔剑',ax_1:'战斧',dg_1:'匕首',sc_1:'战镰',bw_1:'猎弓',st_1:'法杖',sp_1:'长枪'};
export const weaponPrice=(c:CharacterSave)=>40+c.level*10;
export const jobs = [
  {id:'patrol',period:'day',goal:'kills',title:'击杀野外敌人',target:15,gold:150,dust:8,seal:'ember',amount:1},
  {id:'recycle',period:'day',goal:'salvaged',title:'分解装备',target:5,gold:120,dust:10,seal:'frost',amount:1},
  {id:'hunt',period:'day',goal:'bosses',title:'击败首领',target:1,gold:200,dust:12,seal:'thorn',amount:1},
  {id:'army',period:'week',goal:'kills',title:'清剿野外敌人',target:120,gold:900,dust:50,seal:'thorn',amount:3},
  {id:'crown',period:'week',goal:'bosses',title:'击败首领',target:8,gold:1200,dust:60,seal:'ember',amount:3},
  {id:'altar',period:'week',goal:'rituals',title:'击败召唤首领',target:3,gold:1500,dust:80,seal:'frost',amount:3}
] as const;
type Job=typeof jobs[number];
export function periods(c:CharacterSave, now=Date.now()) {
  // UTC+8 midnight, Monday start. Day zero was Thursday.
  const day=Math.floor((now+8*3600000)/86400000);
  const read=(key:number,saved?:ContractPeriod):ContractPeriod=>saved && saved.key>=key ? saved :
    {key,kills:0,bosses:0,salvaged:0,rituals:0,claimed:[]};
  return {day:read(day,c.contracts?.day),week:read(Math.floor((day+3)/7),c.contracts?.week)};
}
export const ready=(p:ContractPeriod,j:Job)=>p[j.goal]>=j.target&&!p.claimed.includes(j.id);
function progress(c:CharacterSave, delta:Partial<Record<Job['goal'],number>>,now=Date.now()):CharacterSave {
  const {day,week}=periods(c,now);
  const inc=(p:ContractPeriod)=>({...p,kills:p.kills+(delta.kills??0),bosses:p.bosses+(delta.bosses??0),
    salvaged:p.salvaged+(delta.salvaged??0),rituals:p.rituals+(delta.rituals??0)});
  return {...c,contracts:{day:inc(day),week:inc(week)}};
}
export function commit(a:AccountSaveState,c:CharacterSave,dust=0):AccountSaveState {
  return {...a,currencies:{...a.currencies,dust:a.currencies.dust+dust},characters:a.characters.map(old=>old.id===c.id?c:old)};
}
export const active=(a:AccountSaveState)=>a.characters.find(c=>c.id===a.activeCharId)!;
export const grant=(c:CharacterSave,id:Sigil,n:number)=>({...c,sigils:{...counts(c),[id]:counts(c)[id]+n}});
export function claim(a:AccountSaveState,id:string,now=Date.now()){
  const c=active(a), j=jobs.find(job=>job.id===id);
  if (!j||c.dead) return a;
  const contracts=periods(c,now), p=contracts[j.period];
  if(!ready(p,j)) return a;
  contracts[j.period]={...p,claimed:[...p.claimed,j.id]};
  return commit(a,{...grant(c,j.seal,j.amount),gold:c.gold+j.gold,contracts},j.dust);
}
export function shop(a:AccountSaveState,id:string,town:boolean){
  const c=active(a);
  if(!town||c.dead) return a;
  if(id==='oh_sh1'||Object.hasOwn(armory,id)){
    const cost=weaponPrice(c);
    if(c.inventory.length>=BAG_CAPACITY||c.gold<cost) return a;
    const item=generateEquipment({classId:c.classId,magicFind:0,iLvl:c.level,forceSlot:id==='oh_sh1'?'offHand':'mainHand',forceBaseId:id,forceRarity:'common'});
    return commit(a,{...c,gold:c.gold-cost,inventory:[...c.inventory,item]});
  }
  const seal=seals.find(k=>k===id);
  if(!seal||c.gold<price) return a;
  return commit(a,{...grant(c,seal,1),gold:c.gold-price});
}
export function payRitual(a:AccountSaveState,id:Sigil,town:boolean){
  const c=active(a);
  if(!town||c.dead||!seals.includes(id)||counts(c)[id]<summonSeals||a.currencies.dust<summonDust)return a;
  return commit(a,grant(c,id,-summonSeals),-summonDust);
}
export function arena(id:Sigil,level:number,difficulty:DifficultyId):DungeonMap {
  const r=rituals[id];
  const map=generateDungeonMap({difficulty,globalFloor:1,isPinnacle:true});
  return {...map,ritual:id,biome:r.biome,act:r.act,monsterLevel:level,title:'契印祭场 · '+r.name,
    mapTier:undefined,props:map.props.filter(p=>p.kind==='portal_town')};
}
export function creditKill(c:CharacterSave,boss:boolean,ritual?:Sigil,seal?:Sigil,now=Date.now()){
  let next=progress(c,{kills:ritual?0:1,bosses:boss?1:0,rituals:boss&&ritual?1:0},now);
  if(seal) next=grant(next,seal,1);
  if(!boss||!ritual) return next;
  const item=ritualReward(rituals[ritual].set,next);
  return next.inventory.length<BAG_CAPACITY ? {...next,inventory:[...next.inventory,item]} :
    {...next,uncollected:[...(next.uncollected??[]),item]};
}
export function collect(a:AccountSaveState) {
  const c=active(a), pending=c.uncollected;
  if(!pending?.length||c.inventory.length>=BAG_CAPACITY) return a;
  return commit(a,{...c,inventory:[...c.inventory,pending[0]],uncollected:pending.slice(1)});
}
const dustValue={common:2,magic:4,rare:9,set:28,legendary:28,runeword:32};
export function breakdown(c:CharacterSave,ids?:ReadonlySet<string>) {
  const items=c.inventory.filter(i=>!i.locked&&!i.isMapStone&&(!ids||ids.has(i.uid)));
  const sigils={ember:0,frost:0,thorn:0};
  let dust=0,valuable=0;
  for(const it of items){
    dust+=dustValue[it.rarity];
    if(dustValue[it.rarity]>=28) valuable++;
    const id=it.slot==='mainHand'||it.slot==='gloves'||it.slot==='offHand'?'ember':
      it.slot==='armor'||it.slot==='helm'||it.slot==='boots'?'frost':'thorn';
    if(dustValue[it.rarity]>=9) sigils[id]+=dustValue[it.rarity]>=28?2:1;
  }
  const returned=items.flatMap(i=>i.sockets.filter(s=>s!==null));
  const summary=[dust+' 魔尘',...seals.filter(k=>sigils[k]).map(k=>rituals[k].material+' ×'+sigils[k]),
    ...(returned.length?['退回 '+returned.length+' 个镶嵌物']:[])].join(' · ');
  return {items,dust,sigils,valuable,returned,summary};
}
export function salvage(a:AccountSaveState,ids:ReadonlySet<string>) {
  const c=active(a), p=breakdown(c,ids);
  if(!p.items.length) return a;
  const removed=new Set(p.items);
  let next=progress(c,{salvaged:p.items.length});
  for (const id of seals) if (p.sigils[id]) next=grant(next,id,p.sigils[id]);
  return commit(a,{...next,inventory:c.inventory.filter(i=>!removed.has(i)),
    socketablesBag:[...c.socketablesBag,...p.returned]},p.dust);
}
