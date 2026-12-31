import { loadEffect, renderFrames, resolveIds } from './fx/tools/lib/fxlib.mjs';
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
const all = resolveIds(['*']);
console.log('CATALOG',all.join(' '));
const jobs = {
 slash:/^melee\/(slash|sword-slash|double-slash)$/, hit:/^impacts\/(hit-spark|hit-flash|blunt-hit)$/,
 crit:/^impacts\/crit/, smash:/^impacts\/ground-slam/, frost:/^ice\/frost-nova/,
 fire:/^explosions\/(fire|small|burst|big)/, bolt:/^lightning\/lightning-strike/, dust:/^impacts\/blunt-hit/,
 dash:/^arcane\/blink-out/, gold:/^pickups\/(collect-burst|coin-collect)/, poison:/^nature\/(acid-splash|poison)/,
 arcane:/^arcane\/(magic-burst|arcane-burst|arcane-orb)/, arrow:/^impacts\/(pierce|bullet|spark|sharp)/, death:/\/(disintegrate|poof)$/, 
};
const fx={},sprite={},layers=[];
let top=0;
for (const [key,re] of Object.entries(jobs)) {
 const id=all.find(x=>re.test(x));
 if(!id){console.log('FX missing',key);continue}
 const mod=await loadEffect(id), t=mod.meta.duration;
 const {w,h,frames}=renderFrames(mod,{fps: Math.min(36,12/t),actor:false,seed:14});
 const scale=Math.min(1,128/Math.max(w,h)),width=Math.round(w*scale),height=Math.round(h*scale);
 const [x,y]=mod.meta.origin;
 fx[key]={id,w:width,h:height,x:Math.round(x*scale),y:Math.round(y*scale),top,n:frames.length};
 console.log('FX',key,id,w,h,t,mod.mod.act?.hits?.map(hit=>hit.t));
 for(const [i,f] of frames.entries()){
   const input=await sharp(Buffer.from(f.clear),{raw:{width:w,height:h,channels:4}}).resize(width,height,{kernel:'nearest'}).png().toBuffer();
   layers.push({input,top,left:i*width});
 }
 top+=height;
}
const png=await sharp({create:{width:1792,height:top,channels:4,background:'#00000000'}}).composite(layers).png({palette:true,colours:160,dither:0,effort:9}).toBuffer();
const pcm=[],ff='./node_modules/@ffmpeg-installer/linux-x64/ffmpeg';let pos=0;
for (const [pack,names] of Object.entries({
 'rpg-audio':['knifeSlice','knifeSlice2','cloth1','drawKnife1','handleCoins','bookOpen','metalClick','chop'],
 'impact-sounds':['impactMetal_light_000','impactMetal_light_001','impactMetal_heavy_000','impactPunch_medium_000','impactPunch_medium_001','impactPunch_heavy_000','impactWood_light_000','impactWood_heavy_000','impactGlass_light_000','impactGlass_heavy_000','impactBell_heavy_000','impactSoft_medium_000','impactPlank_medium_000']
})){
 for (const name of names) {
  const raw=execFileSync(ff,['-v','error','-i','sounds/assets/kenney/'+pack+'/Audio/'+name+'.ogg','-af','silenceremove=start_periods=1:start_threshold=-52dB:start_silence=0.005,alimiter=limit=0.83','-t','1.3','-ac','1','-ar','32000','-f','s16le','-']);
  if(!raw.length)throw Error(name);
  sprite[name]=[Math.round(pos/64),Math.ceil(raw.length/64)];
  const silence=Buffer.alloc(6400);pcm.push(raw,silence);pos+=raw.length+silence.length;
 }
}
const mp3=execFileSync(ff,['-v','error','-f','s16le','-ac','1','-ar','32000','-i','-','-b:a','96k','-f','mp3','-'],{input:Buffer.concat(pcm)});
for (const [name,b] of Object.entries({mp3,png})){
 const data=b.toString('base64');console.log('DATA',name,data.length);
 for(let i=0;i<data.length;i+=4096)console.log('PACK_'+name+'_'+i+' '+data.slice(i,i+4096));
}
console.log('META '+JSON.stringify({fx,sprite}));
