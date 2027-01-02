import React,{useState,useMemo} from 'react';
import type {AccountSaveState,CharacterSave} from '../types/game';
import type {DungeonCombatRuntime} from '../engine/combatEngine';
import {active,shop,weaponPrice} from '../engine/contracts';
import {chapters,finale,record,objective,storyChange,memoryLines} from '../engine/chronicle';
import {baseFor,fit,compareFit,forge,bindSchool} from '../engine/fitting';
import {arts,artNotes,paths,hasShield,schoolOf,resonance} from '../engine/schools';
import {SKILL_MAP} from '../data/skillsData';
import {ITEM_SETS,formatStatLine} from '../data/affixesAndLoot';
import {weapon} from '../engine/weapons';
import {BAG_CAPACITY} from '../engine/adventure';
import '../styles/bell.css';

type Page='story'|'school'|'workshop'|'moves';
type Props={rt:DungeonCombatRuntime;account:AccountSaveState;start:Page;close:()=>void;
  apply:(fn:(a:AccountSaveState)=>AccountSaveState)=>boolean;travel:(town:boolean)=>void;altar:()=>void};
const letter='如果明早爸爸记不起我，就把炉边的小锤交给他。别听那口钟，沿着风筝线来找我。还有，记得给煤球带块面包。';
const ending='铁匠捏住那柄小锤，拇指沿着凹痕摩挲了很久。「小满……你又偷我的煤了。」女孩没有说话，踮起脚，在他围裙上抹了两道黑手印。';
const hint='你找到一封被煤灰染黑的信。信封上写着你的名字，落款是铁匠的女儿。';
function Bell(){
  return <svg className="bell-emblem" viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="currentColor">
    <circle cx="48" cy="48" r="42" strokeDasharray="1 4"/><circle cx="48" cy="48" r="36"/>
    <path d="M48 4v14M4 48h14M78 48h14M48 78v14M48 13l5 7-5 6-5-6z"/>
    <path strokeWidth="2" fill="#533728" d="M26 63c14-12 2-36 22-36s8 24 22 36H26Zm16 3q6 13 12 0M32 55h31"/>
    <path d="M51 29l-7 14 9 3-7 15M21 38q-5 9 0 17M75 38q5 9 0 17"/>
  </svg>
}

export function BellTracker({rt,c,open}:{rt:DungeonCombatRuntime;c:CharacterSave;open:(p:Page)=>void}){
  const s=schoolOf(c),b=record(c),w=weapon(c);
  const status=useMemo(()=>s?fit(c,s,rt.map.difficulty):null,[s,c,rt.map.difficulty]);
  const todo=status?.rows.find(row=>row.n<row.goal);
  const stage=rt.map.grove;
  const label=stage===undefined?objective(b):rt.chapter.goal;
  return <section className="bell-track">
    {!rt.map.expedition&&<>
      <button onClick={()=>open('story')}><b>L　遗忘之钟</b><span>{label}</span></button>
      <button onClick={()=>open('school')}><b>U　{s?s.name+' '+status?.score+'%':'选择流派'}</b><span>{todo?todo.name:!s?'查看适合自己的装备':'目标达成'}</span></button>
      {stage!==undefined&&<small>{stage===3?'碑序藏在日记中':rt.chapter.hurt?'本次已受伤':'挑战 · 无伤抵达终点'}　{rt.chapter.phase>1?'钟声 × '+rt.chapter.phase:''}</small>}
    </>}
    <button onClick={()=>open('moves')}><b>G　{arts[w]}</b>
      <span>{rt.retaliation>0?'反击就绪':rt.chargeKind?'蓄力 '+Math.round(rt.charging*100)+'%':rt.techniqueCd>0?rt.techniqueCd.toFixed(1)+' 秒':w==='bow'||w==='sword'?'按住再松开':w==='scythe'||w==='staff'?'充能 × '+rt.focus:'可用'}
      {hasShield(c.equipment.offHand)&&'　Y 盾反'+(rt.blockCd>0?' '+rt.blockCd.toFixed(1):'')}</span></button>
  </section>
}

export function BellBook({rt,account,start,apply,travel,altar,close}:Props){
  const c=active(account),b=record(c),town=rt.map.isTown;
  const [page,show]=useState<Page>(start);
  const [note,tell]=useState('');
  const choices=paths.filter(p=>p.job===c.classId),current=schoolOf(c);
  const [preview,select]=useState(current??choices[0]);
  const [uid,choose]=useState('');
  const work=c.inventory.find(x=>x.uid===uid);
  const progress=useMemo(()=>fit(c,preview,rt.map.difficulty),[preview,c,rt.map.difficulty]);
  const best=useMemo(()=>c.inventory.flatMap(item=>{
    if(item.reqLvl>c.level)return [];
    const f=compareFit(c,item,rt.map.difficulty,preview);
    return f&&f.delta>0?[{item,...f}]:[];
  }).sort((a,b)=>b.delta-a.delta).slice(0,3),[c,preview,rt.map.difficulty]);
  const set=ITEM_SETS.find(v=>v.id===progress.set.set)!;
  const id=rt.map.grove??Math.min(finale-1,Math.max(0,b.scene));
  const story=chapters[id],isHome=b.scene===finale,finished=b.scene>finale;
  const switchTo=(p:Page)=>{show(p);tell('')};
  const act=(action:Parameters<typeof storyChange>[1])=>{
    if(!town)return;
    if(apply(a=>storyChange(a,action))&&action==='home'){travel(true)}
  };
  const change=(fn:Parameters<typeof apply>[0],ok:string)=>tell(apply(fn)?ok:'请检查所在区域、材料、背包空位与装备锁定状态。');
  const labels:Record<Page,string>={story:'第一章 · 不存在的少女',school:'流派手册',workshop:'回声工坊',moves:'战斗演练'};
  const activeHand=weapon(c);
  return <div className="modal-backdrop bell-back" onClick={close}>
    <article className="bell-book" role="dialog" aria-label="遗忘之钟" onClick={e=>e.stopPropagation()}>
      <header><strong>遗忘之钟</strong><nav>{(Object.keys(labels) as Page[]).map(p=>
        <button key={p} aria-pressed={page===p} onClick={()=>switchTo(p)}>{labels[p]}</button>)}</nav>
        <button onClick={close}>关闭 Esc</button>
      </header>
      <div className="bell-scroll" key={page}>
      {page==='story'&&<div className="bell-columns">
        <section>
          <div className="bell-heading"><Bell/><div><small>灰烬森林　 /　卷一</small><h2>{b.scene<0?'炉灰中的信':town&&isHome?'两道黑手印':town&&finished?'小满回来了':story.name}</h2></div></div>
          <ol className="bell-steps">{chapters.map((v,i)=><li key={v.name} className={i<b.scene?'passed':i===id?'here':''}><b>{i<b.scene?'✓':i+1}</b>{v.name}</li>)}</ol>
          <h3>{b.scene<0?'小满的信':town&&isHome?'营地 · 铁匠铺':town&&finished?'小满':'「'+story.voice+'」'}</h3>
          <blockquote>{b.scene<0?letter:town&&isHome?ending:town&&finished?'那口钟背面刻着你的名字。等我把钟钉敲平，咱们就能看清下一行字。':story.line}</blockquote>
          <p>{b.scene<0?hint:town&&isHome?'交还小锤可得 750 金币、45 魔尘、1 星盘点，并在主城开放回声工坊。':town&&finished?'第一章完成。重访钟楼可挑战无伤，首次成功额外获得 1 星盘点。':story.goal}</p>
          {town?b.scene<0?<button className="gold" onClick={()=>act('read')}>带信去问铁匠</button>:isHome?
            <button className="gold" onClick={()=>act('home')}>交还小锤，迎她回家</button>:b.scene===5&&!b.vow?
            <div><p>余火只能使用一次，决定后无法更改。</p>
              <button onClick={()=>act('fire')}>熔断铁链 · 猎人生命减少 20%</button>
              <button onClick={()=>act('mercy')}>救出囚徒 · 终战多 3 瓶生命药</button></div>:
            <button className="gold" onClick={()=>travel(false)}>{finished?'再战缚魂猎人':'前往'+story.name}</button>:
            <div>{rt.map.grove!==undefined&&!rt.chapter.won&&<button className="gold" onClick={()=>{rt.chapter.track();close()}}>返回战场</button>}
              <button onClick={()=>travel(true)}>返回营地</button></div>}
          {b.vow&&<small>　余火已用于{b.vow==='mercy'?'救出囚徒':'削弱猎人'}</small>}
        </section>
        <aside>
          <small>当前目标</small><h3>{rt.map.grove===undefined?objective(b):rt.chapter.goal}</h3>
          <p>营地按 L 出发。沿金色指针前进，靠近印记按 E。线索立即保存，回城后怪物重置，地面物品不保留。</p>
          {rt.map.grove!==undefined&&!rt.chapter.won&&!rt.chapter.replay&&story.notes.slice(0,b.step).map((line,i)=><p key={i}>✓ {line}</p>)}
          <h3>遗落的回忆　{memoryLines.filter((_,i)=>b.memories&(1<<i)).length} / 7</h3>
          {memoryLines.map((line,i)=>(b.memories&(1<<i))!==0&&<p key={i}>{chapters[i].name}　{line}</p>)}
          <p>在岔路寻找遗落的回忆。每份奖励 100 金币与 12 魔尘。</p>
          <h3>缚魂猎人　{b.hunts??0} 次</h3><p>{b.flawless?'✦ 已获得无伤星盘点':'无伤挑战尚未完成'}</p>
        </aside>
      </div>}
      {page==='school'&&<>
        <div className="bell-tabs">{choices.map(s=><button key={s.id} aria-pressed={s===preview} onClick={()=>{select(s);tell('')}}>
          <img src={SKILL_MAP[s.core].icon} alt=""/>{s.name}{s===current?' ◆':''}</button>)}</div>
        <div className="bell-columns"><section>
          <small>{preview===current?'正在追踪':'流派预览'}　 /　构筑进度 {progress.score}%</small>
          <h2>{preview.name}</h2><p>{preview.play}</p>
          <div className="bell-skill">{[preview.core,preview.follow].map(id=><span key={id}><img src={SKILL_MAP[id].icon} alt=""/>{SKILL_MAP[id].name} · Lv.{SKILL_MAP[id].unlockCharLvl}</span>)}</div>
          <blockquote>{progress.ready?preview===current?'共鸣已激活':'选择后点亮共鸣':'共鸣未激活'}　{preview.bonus}</blockquote>
          <p>持对应主手，搭配已解锁且上栏的核心技能或专属戒指。每人同时启用一种流派。只改变共鸣和推荐，保留装备与技能栏。</p>
          <button className="gold" disabled={!town||preview===current} onClick={()=>change(a=>bindSchool(a,preview.id,town),'流派已切换，在木桩试试连招。')}>{!town?'回营地切换':preview===current?'已选流派':'选择'+preview.name}</button>
          <h3>行囊中能补足目标的装备</h3>
          {best.length===0&&<p>暂时没有更匹配的装备。优先补足右侧未达成的目标。</p>}
          {best.map(x=><div key={x.item.uid} className="bell-recommend">
            <strong>{x.item.name}　+{x.delta}%</strong>　面板秒伤 {x.dps>=0?'+':''}{x.dps}<small>{x.changes.join('　')}</small></div>)}
          <small>六项目标等权，超额属性不重复计分。请结合实际伤害与生存能力选择。</small>
        </section>
        <aside>
          {progress.rows.map(r=><div key={r.name} className="bell-row"><b>{r.n>=r.goal?'✓ ':''}{r.name}</b><span>{r.n} / {r.goal}</span>
            <progress value={Math.max(0,r.n)} max={r.goal}/><small>{r.where}</small></div>)}
          <p>两件 · {set.bonus2Desc}<br/>四件 · {set.bonus4Desc}</p>
          <button onClick={altar} disabled={!town}>追踪套装 · 前往祭坛</button>
          <button onClick={()=>switchTo('workshop')}>铸造戒指</button>
        </aside></div>
      </>}
      {page==='workshop'&&<div className="bell-columns">
        <section><small>营地工坊　 /　魔尘 {account.currencies.dust}　金币 {c.gold}</small>
          <h2>{finished?'小满的刻印台':'格里斯瓦德的炉火'}</h2>
          {current?<><p>当前流派 · {current.name}</p>
          <button disabled={!town||c.gold<weaponPrice(c)||c.inventory.length>=BAG_CAPACITY} onClick={()=>change(a=>shop(a,baseFor(current).id,town),'主手已放入行囊，按 I 穿戴。')}>购买{baseFor(current).name} · {weaponPrice(c)} 金币</button>
          <blockquote>{current.ring}　{formatStatLine(current.focus,Math.ceil(current.need*.7))}</blockquote>
          <button className="gold" disabled={!town||b.scene<1||account.currencies.dust<15||c.inventory.length>=BAG_CAPACITY}
            onClick={()=>change(a=>forge(a,town),'已放入行囊并锁定，按 I 穿戴。')}>铸造{current.ring} · 15 魔尘</button>
          <p>通过风停林道后开放。铸造的戒指会自动锁定，避免批量分解。</p></>:<button onClick={()=>switchTo('school')}>先选择流派</button>}
          <button disabled={!town||c.gold<weaponPrice(c)||c.inventory.length>=BAG_CAPACITY} onClick={()=>change(a=>shop(a,'oh_sh1',town),'圆盾已放入行囊。')}>购买铁木圆盾 · {weaponPrice(c)} 金币</button>
          {!town&&<p>回营地后可以使用工坊。</p>}
          {c.inventory.length>=BAG_CAPACITY&&<p>请先腾出一格行囊。</p>}
        </section>
        <aside><h3>小满的回声刻印</h3>
          <p>救出小满后，可将一件行囊装备原有的固有属性替换成当前流派的辅助词条。每件限一次。锁定、腐化、符文之语和地图石无法改造。</p>
          {finished&&current&&<><select aria-label="待改造装备" value={uid} onChange={e=>choose(e.target.value)}><option value="">选择行囊中的装备</option>
            {c.inventory.filter(i=>!i.isMapStone&&!i.locked&&!i.corrupted&&!i.corruptImplicit&&!i.runewordId&&i.implicit?.label!=='小满刻印').map(i=><option key={i.uid} value={i.uid}>{i.name} Lv.{i.iLvl}</option>)}</select>
            {work&&<><p>{work.implicit?formatStatLine(work.implicit.stat,work.implicit.value):'无固有属性'} → {formatStatLine(current.support,Math.ceil(current.cap*.65))}</p>
            <button className="gold" disabled={!town||account.currencies.dust<25} onClick={()=>{
              if(window.confirm('将永久替换这件装备的固有属性并消耗 25 魔尘，继续？')){change(a=>forge(a,town,uid),'刻印完成');choose('')}
            }}>替换固有属性 · 25 魔尘</button></>}</>}
        </aside></div>}
      {page==='moves'&&<div className="bell-columns"><section>
        <h2>闪避、反击与处决</h2><p>攻击即将命中时按空格，前 0.135 秒内避开直接攻击可缩短闪避冷却，触发短暂慢动作。2.6 秒内下一击获得职业反击。</p>
        <blockquote>{c.classId==='vanguard'?'剑圣反击 · 双倍伤害':c.classId==='arcanist'?'秘法师反击 · 额外 60% 伤害，回蓝并缩短快捷栏冷却':'游侠反击 · 三支追踪箭'}</blockquote>
        <p>按 G 使用主手技。持盾按 Y 可挡下一次直接攻击，窗口 0.48 秒。首领韧性累积到 100 后破防 3 秒，贴近按 E 处决。</p>
        <h3>七种连携</h3>
        <p>冻结 → 重击或火球　·　潮湿或冰击 → 雷击<br/>中毒 → 火焰　·　流血 → 镰刀<br/>灼烧 → 旋风斩　·　钢索标记 → 箭矢<br/>黑洞吸附 → 陨石</p>
      </section><aside><h3>主手战技</h3>{(Object.keys(arts) as Array<keyof typeof arts>).map(w=><p key={w}><b>{w===activeHand?'◆ ':''}{arts[w]}</b>　{artNotes[w]}</p>)}</aside></div>}
      </div>
      <footer><span role="status">{note||'L 主线　 U 流派　 G 武器技　 Y 盾反　 E 交互或处决'}</span></footer>
    </article>
  </div>;
}

