import {preferences} from './preferences';
export const tiers=['低','中','高','极致'];
export const limits=[30,60,90,120,144];
export const sizes=[0,960,1280,1600,1920,2560];
export const sizeLabel=(w:number)=>w?w+' × '+w*9/16:'自动';
export const graphics={level:preferences.quality,backend:'Canvas 2D'};
export function detail(){return preferences.detail&&graphics.level>0}
export function rasterScale(w:number,h:number,dpr:number){
  const ceiling=preferences.resolution;
  const native=ceiling?Math.min(ceiling/w,ceiling*9/16/h):Math.min(2,dpr);
  return Math.min(4096/w,2304/h,native*[.62,.8,1,1][graphics.level]);
}
export function frameStats(samples:number[]){
  if(!samples.length)return {fps:0,low:0,min:0,ms:0};
  const times=samples.slice().sort((a,b)=>b-a);
  const count=Math.max(1,Math.ceil(times.length*.01));
  const ms=times.reduce((a,b)=>a+b,0)/times.length;
  const worst=times.slice(0,count).reduce((a,b)=>a+b,0)/count;
  return {fps:Math.round(1000/ms),low:Math.round(1000/worst),min:Math.round(1000/times[0]),ms};
}

// Degrade after two slow windows; allow eight comfortable windows before a retry.
// Use actual CPU time too: targeting 144 on a 60 Hz screen alone should not reduce quality.
export class Governor{
  level=preferences.quality;
  slow=0;fast=0;
  sample(fps:number,cost:number,target:number,ceiling:number){
    this.level=Math.min(this.level,ceiling);
    const budget=1000/target;
    const slow=fps<target*.91&&(cost>budget*.72||fps<Math.min(50,target*.76));
    this.slow=slow?this.slow+1:0;
    this.fast=!slow&&fps>=Math.min(58,target*.965)&&cost<budget*.68?this.fast+1:0;
    if(this.slow>=2){this.level=Math.max(0,this.level-1);this.slow=0}
    if(this.fast>=8){this.level=Math.min(ceiling,this.level+1);this.fast=0}
    return this.level;
  }
}
export const STEP=1/120;
export class GameClock{
  private last=0;
  private due=0;
  private accumulator=0;
  private limit=0;
  reset(){this.last=0;this.due=0;this.accumulator=0}
  advance(now:number,limit:number){
    if(limit!==this.limit){this.reset();this.limit=limit}
    const period=1000/limit;
    if(this.due&&now+.65<this.due)return null;
    const elapsed=this.due?Math.max(0,now-this.last):0;
    this.due=(this.due&&now-this.due<period?this.due:now)+period;
    this.last=now;
    this.accumulator+=Math.min(.1,elapsed/1000);
    const steps=Math.min(12,Math.floor((this.accumulator+1e-9)/STEP));
    this.accumulator=Math.max(0,this.accumulator-steps*STEP);
    return {elapsed,steps};
  }
}
export class Monitor{
  private samples:number[]=[];
  private elapsed=0;
  private cost=0;
  private mode='';
  governor=new Governor();
  stats=frameStats([]);
  sync(){
    const mode=[preferences.quality,preferences.adaptive,preferences.fps,preferences.resolution].join('/');
    if(this.mode!==mode){
      this.mode=mode;this.governor=new Governor();
      graphics.level=preferences.quality;this.reset();
    }
  }
  reset(){this.samples.length=0;this.elapsed=0;this.cost=0}
  frame(ms:number,cost:number){
    if(ms<=0||ms>1000)return;
    this.samples.push(ms);this.elapsed+=ms;this.cost+=cost;
    if(this.elapsed>=1000){
      this.stats=frameStats(this.samples);
      if(preferences.adaptive)graphics.level=this.governor.sample(this.stats.fps,this.cost/this.samples.length,preferences.fps,preferences.quality);
      this.reset();
    }
  }
}
export const monitor=new Monitor();
export function heapMB(){
  const bytes=(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize;
  return bytes?Math.round(bytes/1048576)+' MB':'不可用';
}
