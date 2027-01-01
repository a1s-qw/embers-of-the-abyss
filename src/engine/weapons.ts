import type { CharacterSave, EquipmentItem, SkillDef, WeaponCategory } from '../types/game';
import { ASSET_MANIFEST } from '../data/assetManifest';
export const styles = {
  spear:{attack:'贯阵刺',desc:'沿窄角刺出长枪，在枪尖处伤害更高',reach:158,half:.27,color:'#a6e6f5',power:1.02},
  sword:{attack:'弧光斩',desc:'剑锋扫过前方扇面',reach:78,half:1.35,color:'#ffe4aa',power:1},
  axe:{attack:'破阵重劈',desc:'前方重劈，命中时短暂停顿',reach:85,half:1.04,color:'#ff904b',power:1.16},
  dagger:{attack:'影刺',desc:'近距离窄角突刺，攻速快',reach:63,half:0.58,color:'#b2fdab',power:1.08},
  scythe:{attack:'收魂月弧',desc:'大范围横扫，覆盖两侧与部分身后',reach:115,half:2.27,color:'#6ff4d8',power:0.98},
  bow:{attack:'穿云箭',desc:'射出高速穿透箭',reach:0,half:0,color:'#ffdc85',power:1},
  staff:{attack:'星火法球',desc:'法球撞击后小范围爆炸',reach:0,half:0,color:'#b093ff',power:1}
};
export function category(item?:EquipmentItem) {
  return item?.uniqueId==='u_reaper_toll'||item?.baseId==='sc_1'?'scythe':item?.weaponCategory;
}
export function weapon(c:CharacterSave, item:EquipmentItem|undefined=c.equipment.mainHand):WeaponCategory {
  return category(item) ?? (c.classId==='arcanist'?'staff':c.classId==='ranger'?'bow':'sword');
}
export const basic=(s:SkillDef)=>['vg_cleave','sr_pierce','ar_missile'].includes(s.id);
export const ranged=(w:WeaponCategory)=>w==='staff'||w==='bow';
export function adapt(s:SkillDef,w:WeaponCategory):SkillDef {
  const st=styles[w], bow=w==='bow';
  if(basic(s)){
    const native=s.id==='vg_cleave'&&w==='sword'||s.id==='sr_pierce'&&bow||s.id==='ar_missile'&&w==='staff';
    const element=w==='staff'&&s.element==='physical'?'fire':s.element;
    const icon=bow?ASSET_MANIFEST.skills.sr_pierce:w==='staff'?ASSET_MANIFEST.skills.ar_missile:ASSET_MANIFEST.skills.vg_cleave;
    return {...s,behavior:ranged(w)?'projectile':'melee_arc',element,icon,
      name:native?s.name:st.attack,weaponRatio:s.weaponRatio*st.power,
      desc:native?s.desc+(w==='staff'?'命中时还会小范围爆炸。':''):st.desc+'。每次攻击回复 '+s.generatesResource+' 点职业资源，沿用「'+s.name+'」等级与符文。',
      projCount:ranged(w)?(s.projCount??1):undefined,pierce:bow?(s.pierce??1):w==='staff'?(s.pierce??0):undefined,
      aoeRadius:w==='staff'?36:bow?undefined:st.reach};
  }
  if(ranged(w)&&s.id==='vg_whirlwind') return {...s,name:bow?'环形箭风':'星旋风暴',
    desc:'向四周发射 8 '+(bow?'支穿透箭':'枚法球')+'，可边移动边持续释放。'};
  if(ranged(w)&&s.id==='vg_hammer') return {...s,name:bow?'坠星重箭':'陨火轰击',
    desc:'在瞄准点引爆范围攻击，最远 440，无法穿墙。'};
  return s;
}
