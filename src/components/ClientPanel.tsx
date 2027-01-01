import React,{useEffect,useState} from 'react';
import {monitor,tiers,sizes,sizeLabel,limits,heapMB,graphics} from '../engine/performance';
import {preferences,type Preferences} from '../engine/preferences';
import {desktop,fullScreen,setDisplay,listBackups,checkpoint,folder,recovery,type Backup} from '../engine/desktop';
import {exportSaveCode,importSaveCode} from '../engine/saveStorage';
import type {AccountSaveState} from '../types/game';
import type {DungeonCombatRuntime} from '../engine/combatEngine';

export function PerformanceReadout({rt}:{rt:DungeonCombatRuntime}){
  const {fps,low,ms}=monitor.stats;
  return <div className="perf-readout" role="status">
    <b>{fps||'–'} FPS</b>　1% Low {low||'–'}　{ms.toFixed(1)} ms　JS 堆 {heapMB()}
    <div>{tiers[graphics.level]} · {graphics.backend}　敌人 {rt.monsters.length}　弹道 {rt.projectiles.length}　粒子 {rt.particles.length}</div>
  </div>;
}
export function DisplayOptions({opts,change}:{opts:Preferences;change:(patch:Partial<Preferences>)=>void}){
  const [full,setFull]=useState(fullScreen);
  const [error,notify]=useState('');
  useEffect(()=>{
    const sync=()=>setFull(fullScreen());
    document.addEventListener('fullscreenchange',sync);
    return ()=>document.removeEventListener('fullscreenchange',sync);
  },[]);
  async function apply(f:boolean,w=0){
    try{await setDisplay(f,w);setFull(f);notify('')}
    catch{notify('无法切换显示模式，请检查窗口和浏览器权限。')}
  }
  return <section className="display-panel">
    <header><b>显示与性能</b>
      <button className="menu-btn" onClick={()=>apply(!full)}>{full?'退出全屏':'进入全屏'}</button>
    </header>
    <div className="display-grid">
      <label>帧率上限<select value={opts.fps} onChange={e=>change({fps:Number(e.target.value)})}>
        {limits.map(n=><option value={n} key={n}>{n} FPS</option>)}</select></label>
      <label>画质上限<select value={opts.quality} onChange={e=>change({quality:Number(e.target.value)})}>
        {tiers.map((s,i)=><option key={i} value={i}>{s}</option>)}</select></label>
      <label>渲染分辨率<select value={opts.resolution} onChange={e=>change({resolution:Number(e.target.value)})}>
        {sizes.map(n=><option value={n} key={n}>{sizeLabel(n)}</option>)}</select></label>
      {desktop&&<label>窗口尺寸<select disabled={full} value={0} onChange={e=>apply(false,Number(e.target.value))}>
        <option value={0} disabled>选择尺寸</option>
        {sizes.slice(1).map(n=><option value={n} key={n}>{sizeLabel(n)}</option>)}</select></label>}
    </div>
    <div className="flags">
      {([['adaptive','自动调节画质'],['meter','性能监测 [F3]'],['gpu','WebGL 弹幕']] as const).map(([k,l])=>
        <label key={k}><input type="checkbox" checked={opts[k]} onChange={()=>change({[k]:!opts[k]})}/>{l}</label>)}
    </div>
    <p>{error||'分辨率按画面比例缩放。自动调节会在持续掉帧时降低光影、粒子和渲染精度，流畅后逐步恢复。'}</p>
  </section>;
}

export function Archives({account,replace}:{account:AccountSaveState;replace:(state:AccountSaveState)=>Promise<void>}){
  const [entries,list]=useState<Backup[]>([]);
  const [msg,note]=useState(recovery);
  async function reload(){
    try{list(await listBackups())}catch{note('无法读取备份目录。')}
  }
  useEffect(()=>{if(desktop)void reload()},[account]);
  function download(){
    const url=URL.createObjectURL(new Blob([exportSaveCode(account)],{type:'text/plain'}));
    const link=document.createElement('a');link.href=url;link.download='Embers-'+Date.now()+'.abyss';
    link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  return <div className="archives">
    <div className="archive-actions">
      <button className="menu-btn" onClick={download}>导出文件</button>
      <label className="menu-btn">导入文件<input type="file" accept=".abyss,.txt" hidden onChange={async e=>{
        const file=e.target.files?.[0];e.target.value='';
        if(!file)return;
        if(file.size>24*1024*1024){note('文件过大');return}
        try{
          const data=importSaveCode(await file.text());
          if(!data){note('无法识别该存档文件');return}
          await replace(data);
        }catch{note('读取失败，原存档已保留')}
      }}/></label>
      {desktop&&<button className="menu-btn" onClick={async()=>{
        try{await checkpoint(account);await reload();note('已创建本地备份')}
        catch{note('备份失败，请检查存档目录权限或剩余空间。')}
      }}>立即备份</button>}
    </div>
    {msg&&<p role="status">{msg}</p>}
    {desktop&&<details onToggle={e=>{if(e.currentTarget.open)void reload()}}>
      <summary>恢复本地备份 · {entries.length} / 6</summary>
      <p>有进度变化时每五分钟备份，最多保留六份。打开旧网页版导出文件，在此导入可迁移角色。</p>
      <code>{folder}</code>
      {entries.map((entry,i)=>{
        const c=entry.state.characters.find(x=>x.id===entry.state.activeCharId)!;
        return <button className="menu-btn" key={i} onClick={()=>replace(entry.state)}>
          恢复 · {new Date(entry.time).toLocaleString('zh-CN')}　{c.name} Lv.{c.level}
        </button>
      })}
    </details>}
  </div>;
}
