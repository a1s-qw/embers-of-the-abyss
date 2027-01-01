// Start the production server on 8080. Isolated combat scene, no user data.
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const source=`
import {DungeonCombatRuntime} from './src/engine/combatEngine';
import {generateTownMap} from './src/engine/dungeonGen';
import {createDefaultAccountState} from './src/engine/saveStorage';
import {MONSTER_TEMPLATES} from './src/data/monstersAndProgression';
import {assetCache} from './src/engine/assetsLoader';
import {GameClock,STEP,Monitor,graphics,frameStats,rasterScale,heapMB} from './src/engine/performance';
import {preferences} from './src/engine/preferences';
window.measure=async ([count,shots])=>{
  await assetCache.preloadCore();
  let account=createDefaultAccountState();
  const c=account.characters[0];
  const rt=new DungeonCombatRuntime(generateTownMap('normal'),c,{
    onOpenNpcPanel(){},onRequestFloorChange(){},onMutateAccount(fn){account=fn(account)}
  });
  rt.iframeTimer=9999;
  if(count){
    const m=rt.monsters[0];
    rt.monsters=Array.from({length:count},(_,i)=>{
      const angle=i*2.4, r=130+300*(i%13)/13, tpl=MONSTER_TEMPLATES[i%MONSTER_TEMPLATES.length];
      return {...m,tier:'normal',tpl,id:'bot'+i,hp:1e9,maxHp:1e9,x:rt.playerX+Math.cos(angle)*r,
        y:rt.playerY+Math.sin(angle)*r*.7,attackCd:999,specialCd:999};
    });
  }
  const canvas=document.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const clock=new GameClock(),meter=new Monitor();
  const times=[];
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const start=await next();
  meter.sync();
  let frames=0, startTime=0;
  for(;;){
    const now=await next();
    const tick=clock.advance(now,preferences.fps);
    if(!tick)continue;
    const before=performance.now();
    for(let i=0;i<tick.steps;i++)rt.update(STEP,c,1280,720);
    const need=shots-rt.projectiles.length;
    if(need>0)rt.spawnPlayerProjectiles(rt.totalTime,need,178,6,'fire',.01,3,0,0,'#ff9832',true,rt.playerX,rt.playerY,'arrow');
    const scale=rasterScale(1280,720,1);
    if(canvas.width!==Math.round(1280*scale)){
      canvas.width=Math.round(1280*scale);canvas.height=Math.round(720*scale);
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    rt.render(ctx,1280,720,c);
    meter.frame(tick.elapsed,performance.now()-before);
    if(now-start>2100){
      if(startTime){times.push(tick.elapsed);frames++}
      else startTime=now;
      if(now-startTime>3400)break;
    }
  }
  return {monsters:count,shots:rt.projectiles.length,frames,...frameStats(times),
    level:graphics.level,renderer:graphics.backend,heap:heapMB(),simulation:rt.totalTime};
};`;
const script=await build({stdin:{contents:source,loader:'ts',resolveDir:process.cwd()},
  bundle:true,platform:'browser',format:'iife',write:false});
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/bench',r=>r.fulfill({contentType:'text/html',body:'<canvas width="1280" height="720"></canvas>'}));
  await page.goto('http://127.0.0.1:8080/bench');
  await page.addScriptTag({content:script.outputFiles[0].text});
  for(const scene of [[0,0],[30,0],[100,0],[200,500]]){
    const result=await page.evaluate(s=>window.measure(s),scene);
    console.log('RESULT',JSON.stringify(result));
    assert.ok(result.shots>=scene[1]&&result.simulation>0&&result.frames>0);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
