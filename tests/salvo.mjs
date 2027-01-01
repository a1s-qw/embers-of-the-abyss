// Shader smoke test in an isolated browser with software WebGL.
// The production client still declines software rendering where flagged by Chromium.
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
const {outputFiles}=await build({entryPoints:['src/engine/salvo.ts'],bundle:true,format:'iife',globalName:'salvo',write:false});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader']});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:outputFiles[0].text});
  const result=await page.evaluate(()=>{
    const create=HTMLCanvasElement.prototype.getContext;
    let gl;
    HTMLCanvasElement.prototype.getContext=function(type,options){
      if(type!=='webgl2')return create.call(this,type,options);
      gl=create.call(this,type,{...options,failIfMajorPerformanceCaveat:false});
      return gl;
    };
    const canvas=document.createElement('canvas');
    canvas.width=256;canvas.height=128;
    const ctx=canvas.getContext('2d');
    const shots=Array.from({length:83},(_,i)=>({
      shape:['blade','orb','arrow'][i%3],x:40+72*(i%3),y:64,vx:12,vy:0,color:'#ff5500',radius:8,fromPlayer:i%3!==2
    }));
    const draw=arr=>salvo.drawSalvo(ctx,arr,{width:256,height:128,left:0,top:0},0);
    const below=draw(shots.slice(0,79)),used=draw(shots);
    const samples=[40,112,184].map(x=>ctx.getImageData(x,64,1,1).data[3]);
    const error=gl?.getError();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return {below,used,samples,error,lost:draw(shots)};
  });
  console.log('RESULT',JSON.stringify(result));
  assert.deepEqual(result,{below:false,used:true,samples:[255,255,255],error:0,lost:false});
}finally{await browser.close()}
