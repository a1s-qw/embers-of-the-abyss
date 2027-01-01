import type {SkillDef} from '../types/game';
import {preferences} from './preferences';
import {assetCache} from './assetsLoader';

// Number of rays, radius, rotation and duration follow the individual skill.
const marks:Record<string,[number,number,number,number]>={
 vg_cleave:[3,37,1,.19],vg_whirlwind:[6,63,4,.35],vg_hammer:[4,52,-1,.38],vg_charge:[2,47,0,.25],
 vg_rend:[8,62,1,.42],vg_earthshatter:[5,56,0,.4],vg_warcry:[10,78,1,.55],vg_leap:[4,70,2,.48],
 vg_throw_axe:[3,45,5,.3],vg_revenge:[8,70,-2,.4],vg_bloodrage:[6,50,-3,.58],vg_avatar:[12,92,2,.8],
 ar_missile:[3,29,2,.25],ar_fireball:[5,42,-2,.31],ar_chain_lightning:[3,57,4,.32],ar_frost_nova:[6,76,-1,.54],
 ar_blizzard:[6,68,3,.6],ar_blink:[4,57,-3,.3],ar_ray:[8,36,3,.31],ar_hydra:[3,60,2,.6],
 ar_manashield:[8,54,-1,.68],ar_blackhole:[7,70,-6,.73],ar_meteor:[5,73,2,.55],ar_archon:[12,88,-2,.85],
 sr_pierce:[1,42,0,.24],sr_multishot:[5,52,0,.32],sr_tumble:[3,45,-1,.3],sr_poison_cloud:[7,54,2,.44],
 sr_blade_fan:[12,65,2,.4],sr_turret:[4,42,1,.5],sr_shadowstep:[2,53,-1,.31],sr_arrow_rain:[9,74,1,.6],
 sr_imbue:[5,54,2,.58],sr_snare:[6,57,-1,.54],sr_windwalk:[4,59,-2,.64],sr_clones:[8,83,2,.8]
};
export function drawCast(ctx:CanvasRenderingContext2D,x:number,y:number,a:{skill:SkillDef;angle:number;color:string;hand:string},age:number){
  const mark=marks[a.skill.id];
  if(!mark||age>=mark[3])return;
  const [n,r,w,d]=mark,t=age/d;
  const style=a.skill.generatesResource?(a.hand==='bow'?'ranger':a.hand==='staff'?'arcanist':'vanguard'):a.skill.classId;
  ctx.save();ctx.translate(x,y-9);ctx.rotate(a.angle);ctx.globalCompositeOperation='lighter';
  ctx.strokeStyle=ctx.fillStyle=a.color;ctx.globalAlpha=.8*(1-t);ctx.lineWidth=1.5;
  if(preferences.detail){ctx.shadowColor=a.color;ctx.shadowBlur=5}
  const size=r*(.62+.45*Math.sin(t*2.6));
  if(style==='arcanist'){
    ctx.rotate(t*w);
    for(const scale of [1,.76]){
      ctx.beginPath();ctx.arc(0,0,size*scale,0,Math.PI*2);ctx.stroke();
      ctx.beginPath();
      for(let i=0;i<n;i++){const q=i*Math.PI*2/n;ctx.lineTo(Math.cos(q)*size*scale,Math.sin(q)*size*scale)}
      ctx.closePath();ctx.stroke();ctx.rotate(Math.PI/n);
    }
  }else if(style==='ranger'){
    for(let i=0;i<n;i++){
      ctx.save();ctx.rotate(n<6?(i-(n-1)/2)*.19+t*w*.25:i*Math.PI*2/n+t*w);
      const tip=size*(.6+t);
      ctx.beginPath();ctx.moveTo(tip-20,-5);ctx.lineTo(tip,0);ctx.lineTo(tip-20,5);ctx.lineTo(tip-13,0);ctx.fill();ctx.restore();
    }
  }else{
    const radial=n>5||a.skill.behavior==='spin_channel';
    for(let i=0;i<n;i++){
      ctx.save();ctx.rotate((radial?i*2*Math.PI/n:(i-(n-1)/2)*.35)+w*(t-.45));
      ctx.beginPath();ctx.moveTo(size-10,-2);ctx.lineTo(size+13*t,0);ctx.lineTo(size-10,3);ctx.fill();ctx.restore();
    }
  }
  ctx.restore();
  if(d>=.55&&preferences.detail){
    const icon=assetCache.get(a.skill.icon);
    if(icon){ctx.save();ctx.globalAlpha=(1-t)*.9;ctx.drawImage(icon,x-11,y-62-20*t,22,22);ctx.restore()}
  }
}