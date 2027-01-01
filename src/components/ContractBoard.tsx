import React,{useState} from 'react';
import { ASSET_MANIFEST } from '../data/assetManifest';
import { ITEM_BASES,ITEM_SETS } from '../data/affixesAndLoot';
import { BAG_CAPACITY } from '../engine/adventure';
import { armory,claim,collect,counts,jobs,periods,price,ready,rituals,seals,shop,summonDust,summonSeals,weaponPrice } from '../engine/contracts';
import { styles } from '../engine/weapons';
import type { AccountSaveState,CharacterSave,Sigil } from '../types/game';
import '../styles/contracts.css';

type Page='任务'|'主城商城'|'召唤祭坛';
interface Props {
  account:AccountSaveState;
  char:CharacterSave;
  town:boolean;
  start:Page;
  close:()=>void;
  summon:(id:Sigil)=>void;
  mutate:(fn:(prev:AccountSaveState)=>AccountSaveState)=>void;
}

export function ContractBoard({account,char:c,town,start,close,summon,mutate}:Props) {
  const [tab,setTab]=useState<Page>(start);
  const [message,notify]=useState('');
  const ledger=periods(c), balance=counts(c), dust=account.currencies.dust;
  const full=c.inventory.length>=BAG_CAPACITY;
  function run(fn:(a:AccountSaveState)=>AccountSaveState,success:string){
    let applied=false;
    mutate(a=>{const next=fn(a);applied=next!==a;return next;});
    notify(applied?success:'操作未完成，请检查余额、背包和任务进度。');
  }
  return <div className="modal-backdrop" onClick={close}>
    <section className="contract-board" role="dialog" aria-label="猎人公会" onClick={e=>e.stopPropagation()}>
      <header><h2>猎人公会</h2>
        <button className="menu-btn" onClick={close}>返回 [Esc]</button>
      </header>
      <nav>{(['任务','主城商城','召唤祭坛'] as const).map(page=>
        <button className="menu-btn" key={page} aria-pressed={tab===page} onClick={()=>{setTab(page);notify('')}}>{page}</button>)}</nav>
      <div className="balances"><b>金币 {c.gold.toLocaleString()}</b><span>魔尘 {dust}</span>
        {seals.map(k=><span key={k} style={{color:rituals[k].color}}>{rituals[k].material} {balance[k]}</span>)}
      </div>
      {!town && tab!=='任务' && <p>回到主城后可购买和召唤。</p>}
      {message && <p className="notice" role="status">{message}</p>}
      {!!c.uncollected?.length && <p>暂存套装 · {c.uncollected[0].name}（共 {c.uncollected.length} 件）　
        <button className="rpg-btn" disabled={full} onClick={()=>run(collect,'套装已锁定放入行囊。')}>{full?'行囊已满':'取回套装'}</button></p>}
      {tab==='任务' && <>
        <p>按北京时间重置。奖励请在重置前领取，每个角色独立结算。</p>
        <div className="ledger">{(['day','week'] as const).map(key=>
          <section key={key}><h3>{key==='day'?'每日任务 · 每天 00:00':'每周任务 · 周一 00:00'}</h3>
            {jobs.filter(j=>j.period===key).map(j=>{
              const p=ledger[key], done=p.claimed.includes(j.id), value=Math.min(j.target,p[j.goal]);
              return <article key={j.id}>
                <strong>{j.title}　{value} / {j.target}</strong>
                <progress value={value} max={j.target}/>
                <small>{j.gold} 金币 · {j.dust} 魔尘 · {rituals[j.seal].material} ×{j.amount}</small>
                <button className="menu-btn" disabled={!ready(p,j)}
                  onClick={()=>run(a=>claim(a,j.id),'已领取「'+j.title+'」奖励。')}>{done?'已领取':value===j.target?'领取奖励':'进行中'}</button>
              </article>;
            })}
          </section>)}</div>
      </>}
      {tab==='主城商城' && <>
        <h3>契印商人</h3>
        <p>野外击杀有概率获得契印，野外首领必掉一枚，自动入账。分解黄装及以上装备也能获得契印。</p>
        <div className="wares">{seals.map(k=><article key={k}>
          <strong style={{color:rituals[k].color}}>{rituals[k].material}</strong>
          <small>召唤 {rituals[k].name}</small>
          <button className="rpg-btn" disabled={!town||c.gold<price}
            onClick={()=>run(a=>shop(a,k,town),rituals[k].material+' +1')}>购买一枚 · {price} 金币</button>
        </article>)}</div>
        <h3>武器铺 · Lv.{c.level} 普通装备</h3>
        <p>穿戴后改变基础攻击。可在主城木桩试招。{full?'行囊已满，请先整理。':''}</p>
        <div className="wares">{Object.entries(armory).map(([id,name])=>{
          const base=ITEM_BASES.find(b=>b.id===id)!;
          const style=styles[base.weaponCategory!];
          return <article key={id}><strong style={{color:style.color}}><img src={base.iconList[0]} alt=""/>{name} · {style.attack}</strong>
            <small>{style.desc}</small>
            <button className="menu-btn" disabled={!town||full||c.gold<weaponPrice(c)}
              onClick={()=>run(a=>shop(a,id,town),name+' 已放入行囊，按 I 穿戴。')}>购买{name} · {weaponPrice(c)} 金币</button>
          </article>})}</div>
      </>}
      {tab==='召唤祭坛' && <>
        <p>上交 {summonDust} 魔尘和 {summonSeals} 枚对应契印，进入同等级独立祭场。胜利必得一件自动锁定的专属套装，优先补齐身上、行囊和暂存区缺少的部位。</p>
        <div className="wares">{seals.map(k=>{
          const r=rituals[k],def=ITEM_SETS.find(s=>s.id===r.set)!;
          const owned=[...Object.values(c.equipment),...c.inventory,...(c.uncollected??[])];
          const num=def.pieces.filter(p=>owned.some(i=>i?.setId===def.id&&i.slot===p.slot)).length;
          return <article className="guardian" key={k} style={{borderTopColor:r.color}}>
            <img src={ASSET_MANIFEST.staticMonsters[r.portrait]} alt=""/>
            <strong style={{color:r.color}}>{r.name}</strong><small>{r.hint}</small>
            <h3>{def.name}　{num}/4</h3>
            <small>两件 · {def.bonus2Desc}</small><small>四件 · {def.bonus4Desc}</small>
            <div>{r.material} {balance[k]}/{summonSeals}　魔尘 {dust}/{summonDust}</div>
            <button className="rpg-btn primary" disabled={!town||balance[k]<summonSeals||dust<summonDust}
              onClick={()=>{if(window.confirm('消耗 '+summonDust+' 魔尘和 '+summonSeals+' 枚'+r.material+' 召唤'+r.name+'？离场不返还材料。'))summon(k)}}>召唤首领</button>
          </article>
        })}</div>
      </>}
    </section>
  </div>
}
