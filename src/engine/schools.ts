import type {ClassId,CharacterSave,EquipmentItem,StatKey,Sigil,WeaponCategory} from '../types/game';
import {SKILL_MAP} from '../data/skillsData';
import {category} from './weapons';
export interface School {
  id:string; name:string; job:ClassId; seal:Sigil; hand:WeaponCategory; core:string; follow:string;
  focus:StatKey; need:number; support:StatKey; cap:number; play:string; bonus:string; ring:string;
}
function path(id:string,name:string,job:ClassId,seal:Sigil,hand:WeaponCategory,core:string,follow:string,focus:StatKey,need:number,support:StatKey,cap:number,play:string,bonus:string,ring:string):School{
  return {id,name,job,seal,hand,core,follow,focus,need,support,cap,play,bonus,ring};
}
export const paths=[
  path('blood','鲜血狂战','vanguard','ember','scythe','vg_rend','vg_bloodrage','bleedChance',18,'lifeSteal',4,'镰刀 G 挂流血，再用横扫收割。血量越低，持续压制越有效。','每损失 10% 生命，直接伤害提高 5%','饮血戒'),
  path('guard','不灭堡垒','vanguard','ember','sword','vg_warcry','vg_revenge','blockChance',18,'thorns',15,'副手装盾。敌人抬手时按 Y 格挡，贴身弹反，破防后按 E。','主动格挡成功额外获得 15% 生命护盾','壁垒戒'),
  path('spin','旋风绞肉','vanguard','ember','sword','vg_whirlwind','vg_charge','atkSpeed',20,'areaRadius',15,'长按 G 松开点燃目标，再按住旋风斩穿过敌群。','旋风斩命中回复 2 点职业资源','风眼戒'),
  path('hammer','雷霆重击','vanguard','ember','axe','vg_hammer','vg_earthshatter','incArea',22,'critMult',25,'用 G 击碎护甲，再砸下先祖之锤。蓄力和重锤快速削韧。','先祖之锤命中追加一圈雷击','雷鸣戒'),
  path('ice','永冻碎冰','arcanist','frost','staff','ar_frost_nova','ar_blizzard','freezeChance',20,'incCold',30,'用新星冻住敌人，再以火球或法杖 G 引爆。优先冰冻几率和冰伤。','冻结目标被直接命中时触发碎冰','碎冰戒指'),
  path('flame','无限火球','arcanist','frost','staff','ar_fireball','ar_ray','incFire',30,'castSpeed',18,'用奥术飞弹回蓝。穿插火球叠加法杖充能，再以 G 引燃。','每第三枚火球额外施放一次，不消耗法力','余烬戒'),
  path('storm','雷暴连锁','arcanist','frost','staff','ar_chain_lightning','ar_blink','shockChance',18,'incLightning',30,'用冰系技能使敌人潮湿，再施放连锁闪电。多目标时走位聚怪。','雷击直接命中必定感电 2 秒','跳电戒'),
  path('soul','亡灵召唤','arcanist','frost','staff','ar_hydra','ar_blackhole','incChaos',25,'cdr',12,'先用九头蛇击杀弱敌，带着亡魂进入下一群。用黑洞把目标聚在一起。','击杀召唤 12 秒亡魂，最多三只，自动发射魂弹','引魂戒'),
  path('rain','万箭齐发','ranger','thorn','bow','sr_multishot','sr_arrow_rain','atkSpeed',22,'incProj',28,'远处用蓄力箭开场，敌群迫近时多重箭雨铺满扇面。','施放多重箭雨时额外射出三支箭','千羽戒'),
  path('sniper','一箭穿心','ranger','thorn','bow','sr_pierce','sr_snare','critMult',25,'critChance',14,'用钢索定住精英，拉开距离，按住 G 至满蓄力再松开。','距离超过 230 的箭矢增伤 45%','鹰眼戒'),
  path('venom','剧毒陷阱','ranger','thorn','bow','sr_poison_cloud','sr_turret','poisonChance',18,'incDot',25,'在狭道铺毒，边退边射，蓄满 G 打出火箭引发爆燃。','箭矢直接命中会附加 4 秒中毒','蛇牙戒'),
  path('shade','暗影猎杀','ranger','thorn','dagger','sr_shadowstep','sr_blade_fan','critChance',14,'incMelee',22,'按 G 突到背后留下印记，再用刀扇和普攻击中弱点。','背刺印记期间直接命中额外增伤 40%','影缝戒')
];
export const schoolOf=(c:CharacterSave)=>paths.find(s=>s.job===c.classId&&s.id===c.school);
export function resonance(c:CharacterSave,equip=c.equipment){
  const s=schoolOf(c);
  if(!s||category(equip.mainHand)!==s.hand)return;
  return Object.values(equip).some(i=>i?.uniqueId==='bell_'+s.id)||
    (c.hotbar.includes(s.core)&&c.level>=SKILL_MAP[s.core].unlockCharLvl)?s:undefined;
}
export const hasShield=(i?:EquipmentItem)=>!!i&&(i.baseId.startsWith('oh_sh')||i.uniqueId==='u_stormshield'||i.slot==='offHand'&&i.baseName.includes('盾'));
export const arts={sword:'蓄力焰斩',axe:'破甲震击',scythe:'血月收魂',dagger:'穿影背刺',spear:'贯阵冲刺',bow:'蓄力火箭',staff:'聚能星爆'};
export const artNotes={sword:'按住 G 蓄力，松开重斩并点燃。',axe:'G 震击前方并削弱护甲 4 秒。',scythe:'G 挂流血，每次击杀储魂，最多五层强化下一次 G。',dagger:'G 瞬步至目标身后，三次连击强化背刺。',spear:'G 前冲贯穿，枪尖超过 95 距离时增伤。',bow:'按住 G 瞄准，松开发射穿透火箭，满蓄力破韧。',staff:'每次普攻蓄一星，G 消耗至多三星引爆火球。'};

