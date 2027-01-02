import type {AccountSaveState,CharacterSave,DifficultyId,EquipmentItem} from '../types/game';
import {computeCharacterStats,equipSlotFor} from './statsCalc';
import {record,finale} from './chronicle';
import {active,commit,rituals} from './contracts';
import {paths,resonance,schoolOf,type School} from './schools';
import {generateEquipment,ITEM_BASES,STAT_LABELS} from '../data/affixesAndLoot';
import {SKILL_MAP} from '../data/skillsData';
import {category} from './weapons';
import {BAG_CAPACITY} from './adventure';

export const baseFor=(s:School)=>ITEM_BASES.find(b=>b.weaponCategory===s.hand)!;
export function fit(c:CharacterSave,s:School,d:DifficultyId){
  const stats=computeCharacterStats(c,d),set=rituals[s.seal],m={...c,school:s.id};
  const pieces=stats.activeSetBonuses.find(a=>a.setId===set.set)?.pieces??0;
  const skill=SKILL_MAP[s.core],learned=c.hotbar.includes(s.core)&&c.level>=skill.unlockCharLvl;
  const owns=Object.values(c.equipment).some(i=>i?.uniqueId==='bell_'+s.id);
  const row=(name:string,n:number,goal:number,where:string)=>({name,n:+n.toFixed(1),goal,where});
  const rows=[
    row('主手 · '+baseFor(s).name+' 同类',Number(category(c.equipment.mainHand)===s.hand),1,'营地商城 · 武器架'),
    row(skill.name,Number(learned),1,'Lv.'+skill.unlockCharLvl+' 后按 K 装入快捷栏'),
    row(s.ring,Number(owns),1,'主线首战后在营地用 15 魔尘铸造'),
    row(STAT_LABELS[s.focus].label,stats.rawMap[s.focus],s.need,'主线戒指、装备词缀、天赋'),
    row(STAT_LABELS[s.support].label,stats.rawMap[s.support],s.cap,'装备词缀或小满的改造工坊'),
    row('契印套装 · '+set.name,pieces,2,'任务 J → 召唤祭坛 · '+set.material+' ×3 + 魔尘 ×20')
  ];
  const score=Math.round(rows.reduce((sum,x)=>sum+Math.max(0,Math.min(1,x.n/x.goal)),0)*100/rows.length);
  return {score,rows,stats,ready:!!resonance(m),set};
}
export function compareFit(c:CharacterSave,item:EquipmentItem,d:DifficultyId,s=schoolOf(c)){
  if(!s||item.isMapStone)return;
  const before=fit(c,s,d),slot=equipSlotFor(c,item);
  const after=fit({...c,equipment:{...c.equipment,[slot]:item}},s,d);
  const changes=after.rows.flatMap((x,i)=>{
    const old=before.rows[i];
    return old.n===x.n?[]:[x.name+' '+old.n+' → '+x.n];
  });
  const sets=(stats:typeof before.stats)=>stats.activeSetBonuses.flatMap(x=>[2,4].filter(t=>x.pieces>=t).map(t=>x.setName+' '+t+'件'));
  const a=sets(before.stats),b=sets(after.stats);
  for(const v of a)if(!b.includes(v))changes.push('失去 '+v);
  for(const v of b)if(!a.includes(v))changes.push('激活 '+v);
  if(before.ready!==after.ready)changes.unshift(after.ready?'点亮共鸣':'失去共鸣');
  return {delta:after.score-before.score,changes,score:after.score,dps:after.stats.sheetDps-before.stats.sheetDps};
}
export function bindSchool(a:AccountSaveState,id:string,town:boolean){
  const c=active(a);
  return town&&!c.dead&&paths.some(s=>s.job===c.classId&&s.id===id)?commit(a,{...c,school:id}):a;
}
export function forge(a:AccountSaveState,town:boolean,uid?:string){
  const c=active(a),s=schoolOf(c),b=record(c);
  if(!s||!town||c.dead)return a;
  if(uid!==undefined){
    const item=c.inventory.find(i=>i.uid===uid);
    if(b.scene<=finale||a.currencies.dust<25||!item||item.isMapStone||item.locked||item.corrupted||item.corruptImplicit||item.runewordId||item.implicit?.label==='小满刻印')return a;
    const implicit={stat:s.support,value:Math.ceil(s.cap*.65),label:'小满刻印'};
    return commit(a,{...c,inventory:c.inventory.map(i=>i===item?{...i,implicit}:i)},-25);
  }
  if(b.scene<1||a.currencies.dust<15||c.inventory.length>=BAG_CAPACITY)return a;
  const ring=generateEquipment({iLvl:c.level,classId:c.classId,magicFind:0,forceSlot:'ringLeft',forceRarity:'rare'});
  const item:EquipmentItem={...ring,uniqueId:'bell_'+s.id,locked:true,rarity:'legendary',name:s.ring,
    uniquePowerText:'选择'+s.name+'并持对应武器时可替代核心技能点亮共鸣。',implicit:{stat:s.focus,value:Math.ceil(s.need*.7),label:'钟声印记'}};
  return commit(a,{...c,inventory:[...c.inventory,item]},-15);
}

