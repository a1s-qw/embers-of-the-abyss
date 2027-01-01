import type {AccountSaveState} from '../types/game';
import {readAccount,saveAccountState,createDefaultAccountState} from './saveStorage';
type Invoke=<T>(cmd:string,data?:Record<string,unknown>)=>Promise<T>;
const invoke=(window as Window & {__TAURI__?:{core:{invoke:Invoke}}}).__TAURI__?.core.invoke;
export const desktop=Boolean(invoke);
type Entry={current:boolean;time:number;raw:string};
type Directory={path:string;entries:Entry[]};
export type Backup={time:number;state:AccountSaveState};
export let folder='';
export let recovery='';
export let bootState:AccountSaveState|undefined;
const journal='embers:pending:42';
const last='embers:snapshot:42';
let chain=Promise.resolve();
let writing=false;
let timer=0;
let pending:AccountSaveState|undefined;
let report=(failed:boolean)=>{};
function decode(raw:string){
  try{return readAccount(JSON.parse(raw))}catch{return null}
}
function fromStorage(key:string){
  try{return localStorage.getItem(key)}catch{return null}
}
async function readFiles(){
  const dir=await invoke!<Directory>('read_games');
  folder=dir.path;
  return dir.entries.sort((a,b)=>b.time-a.time);
}
export async function boot(){
  if(!invoke)return;
  const entries=await readFiles();
  const main=entries.find(e=>e.current);
  const unfinished=fromStorage(journal);
  const current=main&&decode(main.raw);
  const redo=unfinished&&decode(unfinished);
  if(redo){
    bootState=redo;
    recovery='已从上次关闭时的本地记录恢复进度。';
  }else if(current)bootState=current;
  else if(entries.length){
    const backup=entries.map(e=>decode(e.raw)).find(x=>!!x);
    if(!backup)throw Error('存档无法读取，已保留原文件。请检查 '+folder);
    bootState=backup;
    recovery='主存档异常，已从最近的可用备份恢复。';
  }else bootState=createDefaultAccountState();
}
export async function listBackups():Promise<Backup[]>{
  if(!invoke)return [];
  return (await readFiles()).flatMap(e=>{
    const state=!e.current&&decode(e.raw);
    return state?[{time:e.time,state}]:[];
  });
}
function enqueue(raw:string,snapshot:boolean){
  if(!invoke)return Promise.resolve();
  const job=chain.then(()=>invoke<void>('write_game',{raw,snapshot}));
  chain=job.catch(()=>{});
  return job;
}
export async function checkpoint(state:AccountSaveState){
  if(!invoke)return;
  await enqueue(JSON.stringify(state),true);
  try{localStorage.setItem(last,String(Date.now()))}catch{/* backup is already on disk */}
}
async function flush(){
  if(!invoke||!pending||writing)return;
  writing=true;
  const state=pending;pending=undefined;
  const raw=JSON.stringify(state);
  try{
    await enqueue(raw,false);
    if(!pending){try{localStorage.removeItem(journal)}catch{/* optional journal */}}
    const age=Date.now()-Number(fromStorage(last)||0);
    if(age>=300000||age<0)await checkpoint(state);
    report(false);
  }catch{
    pending??=state;report(true);
  }finally{
    writing=false;
    if(pending&&!timer)timer=window.setTimeout(run,1000);
  }
}
function run(){timer=0;void flush()}
export function save(state:AccountSaveState,onError:(failed:boolean)=>void){
  if(!invoke){onError(!saveAccountState(state));return}
  report=onError;
  pending=state;
  // Synchronous write-ahead copy survives a close while the native writer is busy.
  try{localStorage.setItem(journal,JSON.stringify(state))}catch{void flush();return}
  if(!timer)timer=window.setTimeout(run,350);
}
if(invoke){
  window.addEventListener('pagehide',()=>void flush());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)void flush()});
}
let nativeFull=false;
export function fullScreen(){return desktop?nativeFull:Boolean(document.fullscreenElement)}
export async function setDisplay(full:boolean,width=0){
  if(invoke){
    await invoke('display',{full,width});
    nativeFull=full;
  }else if(full&&!document.fullscreenElement)await document.documentElement.requestFullscreen();
  else if(!full&&document.fullscreenElement)await document.exitFullscreen();
}
