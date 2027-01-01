import React,{useState} from 'react';
import type {AccountSaveState,CharacterSave,Sigil} from '../types/game';
import {ASSET_MANIFEST} from '../data/assetManifest';
import {ITEM_BASES,ITEM_SETS} from '../data/affixesAndLoot';
import {activity,take,value,offers,weekly,forge,reforge,milestone,relics} from '../engine/bounties';
import {jobs,periods,ready,claim,rituals,seals} from '../engine/contracts';
import {modes,modeKeys,blessings,worldNames,worldIndex,type Mode} from '../engine/expedition';
import type {DungeonCombatRuntime} from '../engine/combatEngine';

type Hero={c:CharacterSave};
type Actions=Hero&{run:(fn:(a:AccountSaveState)=>AccountSaveState,message:string)=>void};

export function ExpeditionPanel({c,town,embark}:Hero&{town:boolean;embark:(key:Mode)=>void}){
  const [mode,select]=useState<Mode>('tower');
  const [title,hint,reward,portrait]=modes[mode];
  return <>
    <p>按角色等级生成敌人。远征不消耗门票，直接结算装备和材料，不提供主线经验。离开即结束本局。{c.hardcore&&<b>专家角色死亡仍会永久陨落。</b>}</p>
    <div className="exp-layout">
      <div className="exp-list">{modeKeys.map((k,i)=><button key={k} aria-pressed={mode===k} onClick={()=>select(k)}>
        <small>0{i+1}</small> {modes[k][0]}</button>)}</div>
      <article className="exp-cover" data-mode={mode}>
        <img alt="" src={ASSET_MANIFEST.staticMonsters[mode==='world'?rituals[seals[worldIndex()]].portrait:portrait]}/>
        <small>深渊远征　/　Lv. {c.level}</small>
        <h2>{title}</h2>
        {mode==='world'&&<b>今日 · {worldNames[worldIndex()]}</b>}
        {mode==='tower'&&<b>个人纪录 · 第 {c.towerBest??0} 层</b>}
        <p>{hint}</p>
        <strong>奖励　{reward}</strong>
        <button className="rpg-btn primary" disabled={!town} onClick={()=>embark(mode)}>{town?'进入'+title:'请先回城'}</button>
      </article>
    </div>
  </>;
}

export function RunOverlay({rt,char}:{rt:DungeonCombatRuntime;char:CharacterSave}){
  const e=rt.expedition,m=e.mode;
  if(!m&&!e.status)return null;
  if(e.paused)return <div className="modal-backdrop expedition-result">
    <section className="contract-board" role="dialog" aria-label="远征结算">
      <h2>{e.outcome||'第 '+e.stage+' 层突破 · 选择一项祝福'}</h2>
      <p>{e.status}</p>
      {(!e.outcome||e.won)&&<p>已入账　{e.reward}</p>}
      {!!char.uncollected?.length&&<p>背包放不下的装备已暂存，按 J 取回。</p>}
      {e.choices.length>0&&<div className="wares">{e.choices.map(id=>
        <button className="exp-boon" key={id} onClick={()=>e.pick(id,char)}><b>{blessings[id][0]}</b><small>{blessings[id][1]}</small></button>)}</div>}
      <button className="menu-btn" onClick={()=>rt.onRequestFloorChange('town')}>{e.outcome?'返回主城':'结束爬塔，保留已得奖励'}</button>
    </section>
  </div>;
  return <aside className="exp-tracker">
    <strong>{m?modes[m][0]:'野外奇遇'}</strong>　{e.status}
    {m==='tower'&&e.picks.length>0&&<small>{[...new Set(e.picks)].map(i=>blessings[i][0]+(e.count(i)>1?' ×'+e.count(i):'')).join(' · ')}</small>}
    {m==='escape'&&e.cargo.length>0&&<small>{e.cargo.map(i=>i.name).join(' · ')}</small>}
    {m&&['ruin','escape','hunt','rift'].includes(m)&&<div>
      <button className="menu-btn" onClick={()=>e.guide()}>指向目标</button>
      {m==='escape'&&<button className="menu-btn" onClick={()=>e.guide(true)}>指向出口</button>}
      <small>{rt.destination?.label??'靠近目标按 E 交互'}</small>
    </div>}
  </aside>;
}
export function DailyPanel({c,run}:Actions){
  const {day:d,week:w}=periods(c);
  const [seal,choose]=useState<Sigil>('ember');
  const [piece,select]=useState(0);
  const set=ITEM_SETS.find(s=>s.id===rituals[seal].set)!;
  const pts=activity(d),wins=w.counters?.win??0;
  return <>
    <p>北京时间每日 00:00、每周一 00:00 重置。完成并领取任意四项日常委托即可拿满活跃度。奖励请在重置前领取。</p>
    <div className="ledger">
      <section><h3>每日任务　·　可刷新 {2-(d.swaps??0)} 次</h3>
        {offers(c,d).map(j=>{
          const n=value(d,j),done=d.claimed.includes(j.id);
          return <article key={j.id}>
            <strong>{j.title}　{n}/{j.target}</strong>
            <progress max={j.target} value={n}/>
            <small>{100+50*j.tier} 金币 · {6+j.tier*3} 魔尘 · {rituals[seals[j.group%3]].material} ×1</small>
            <button className="menu-btn" disabled={done||n<j.target&&(d.swaps??0)>=2}
              onClick={()=>run(a=>take(a,j.id,n<j.target),n<j.target?'委托已刷新':'已领取 · '+j.title)}>
              {done?'已领取':n===j.target?'领取奖励':'换一个'}</button>
          </article>
        })}
      </section>
      <section>
        <h3>今日活跃　{pts} / 100</h3><progress value={pts} max={100}/>
        <div className="reward-row">{['250 金币与 15 魔尘','随机契印 ×2 与 25 魔尘','高级符文','自选契印 ×3 与随机神器'].map((label,i)=>{
          const n=25*(i+1),done=d.milestones?.includes(n);
          return <button className="menu-btn" key={n} disabled={done||pts<n} onClick={()=>run(a=>milestone(a,n,seal),label+' 已入账')}>{n}　{done?'已领取':label}</button>
        })}</div>
        <h3>自选契印与周奖励套装</h3>
        <div>{seals.map(s=><button key={s} className="menu-btn" aria-pressed={seal===s} onClick={()=>{choose(s);select(0)}}>{rituals[s].material}</button>)}</div>
        <article>
          <strong>每周完成远征或爬塔 {Math.min(wins,8)}/8</strong>
          <select aria-label="每周自选套装部件" value={piece} onChange={e=>select(Number(e.target.value))}>
            {set.pieces.map((p,i)=><option key={p.slot} value={i}>{p.name}</option>)}
          </select>
          <button className="menu-btn" disabled={wins<8||w.claimed.includes('choice')} onClick={()=>run(a=>weekly(a,seal,set.pieces[piece].slot),'已领取 '+set.pieces[piece].name)}>{w.claimed.includes('choice')?'已领取':'领取套装'}</button>
        </article>
        <h3>每周任务</h3>
        {jobs.filter(j=>j.period==='week').map(j=><article key={j.id}>
          <strong>{j.title}　{Math.min(w[j.goal],j.target)}/{j.target}</strong>
          <progress value={w[j.goal]} max={j.target}/>
          <small>{j.gold} 金币 · {j.dust} 魔尘 · {rituals[j.seal].material} ×{j.amount}</small>
          <button className="menu-btn" disabled={!ready(w,j)} onClick={()=>run(a=>claim(a,j.id),'已领取 '+j.title)}>{w.claimed.includes(j.id)?'已领取':'领取奖励'}</button>
        </article>)}
      </section>
    </div>
  </>;
}
export function Forge({c,town,run,dust}:Actions&{town:boolean;dust:number}){
  const rare=c.inventory.filter(i=>i.rarity==='rare'&&!i.locked&&!i.corrupted&&!i.isMapStone);
  return <>
    <h3>猎人徽章兑换 · 每件 8 枚</h3>
    <p>完成远征获得徽章。神器随当前角色等级锻造，自动锁定，背包已满时暂存。</p>
    <div className="wares">{relics.map(([id,name,power],i)=><article key={id}>
      <strong><img alt="" src={ITEM_BASES.find(x=>x.id===id)!.iconList[0]}/>{name}</strong>
      <small>{power}</small>
      <button className="menu-btn" style={{marginTop:'auto'}} disabled={!town||(c.badges??0)<8} onClick={()=>run(a=>forge(a,i),name+' 已锻造')}>兑换 · 8 徽章</button>
    </article>)}</div>
    <h3>黄装重铸 · 每次 25 魔尘</h3>
    <p>仅限背包内未锁定、未腐化的稀有装备。重置随机词缀，保留底材、强化与镶嵌。</p>
    {rare.map(i=><button key={i.uid} className="menu-btn" disabled={!town||dust<25}
      onClick={()=>{if(window.confirm('花费 25 魔尘重铸「'+i.name+'」？原随机词缀会被覆盖。'))run(a=>reforge(a,i.uid),'重铸完成，按 I 检查词缀')}}>{i.name} · Lv.{i.iLvl}</button>)}
  </>;
}