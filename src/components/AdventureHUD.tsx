import {BellTracker} from './BellBook';
import {DisplayOptions} from './ClientPanel';
import React, { useEffect, useRef, useState } from 'react';
import { ASSET_MANIFEST } from '../data/assetManifest';
import { destinations, GUIDE_DONE, BAG_CAPACITY, chartRoute } from '../engine/adventure';
import { soundEngine } from '../engine/audio';
import type { DungeonCombatRuntime } from '../engine/combatEngine';
import { defaults, preferences, updatePreferences, type Preferences } from '../engine/preferences';
import type { CharacterSave } from '../types/game';
import '../styles/adventure.css';

interface PanelProps { rt: DungeonCombatRuntime; close: () => void }

export function Journey({rt, char, open,book}: {rt:DungeonCombatRuntime; char:CharacterSave; open:()=>void;book:(page:'story'|'school'|'workshop'|'moves')=>void}) {
  const { step, hasDrop } = rt.training;
  const cues = [
    ['试试身手', '按住 S 或 ↓ 向下走，靠近金色标记的木桩。'],
    ['第一击', '瞄准木桩，按住鼠标左键攻击。近战需要贴近。'],
    ['避开冲击', '红圈蓄满前，按 WASD 或方向键配合空格冲出去。练习不会扣血。'],
    hasDrop ? ['拾取手套', '靠近光点再按一次 E，把手套收入行囊。']
      : ['守望者的礼物', '跟随金色箭头，走近补给箱后按 E 开箱。'],
    ['穿戴装备', '按 I 打开行囊，双击手套穿戴，再按 Esc 返回。'],
    ['专精技能', '按 K 升级初始技能。升到角色 2 级，还能使用右键技能。'],
    ['炉灰里的信', '按 L 追查小满的下落，或按 M 探索王陵。']
  ];
  const remaining = BAG_CAPACITY - char.inventory.length;
  const boss = rt.monsters.some(m=>m.tier==='boss' && m.hp>0);
  const hidden = preferences.filter ? rt.groundLoots.filter(l=>
    rt.map.visibility[Math.floor(l.y/rt.map.tileSize)]?.[Math.floor(l.x/rt.map.tileSize)] && !rt.visibleLoot(l)).length : 0;
  return <aside className="journey">
    {remaining <= 4 && <div className="bag-warning">装备 {char.inventory.length}/{BAG_CAPACITY} · {remaining > 0 ? '仅余 '+remaining+' 格' : '行囊已满'} · I 整理</div>}
    {!!hidden && <div className="filter-count">已隐藏 {hidden} 件 · 按住 Z 查看</div>}
    {step < GUIDE_DONE && <section className="mentor" data-step={step}>
      <header><img alt="" src={ASSET_MANIFEST.items.shields[0]} />余烬守望者 <span>{step+1} / 7</span>
        <button onClick={()=>rt.training.go(GUIDE_DONE)}>跳过</button>
      </header>
      <div className="guide-progress"><i style={{width:(step+1)*100/7+'%'}} /></div>
      <div aria-live="polite"><strong>{cues[step][0]}</strong>　{cues[step][1]}</div>
    </section>}
    <BellTracker rt={rt} c={char} open={book}/>
    {!rt.map.expedition && rt.map.grove===undefined && (rt.destination || !rt.map.isTown) && <button className="objective" onClick={open}>
      <b>◇</b> {rt.destination ? rt.destination.label : boss ? '找到并击败本层守卫' : '守卫已倒下 · 前往裂隙'}　<kbd>Tab</kbd>
    </button>}
  </aside>;
}

const levels = [['combat','战斗音效'],['ui','界面与拾取'],['ambience','环境与脚步'],['music','背景音乐'],['shake','画面震动']] as const;
export function Settings({rt, close}: PanelProps) {
  const [opts, set] = useState({...preferences});
  const change = (patch:Partial<Preferences>) => {
    updatePreferences(patch);
    soundEngine.syncLevels();
    set({...preferences});
  };
  return <div className="modal-backdrop" onClick={close}>
    <section role="dialog" aria-label="游戏设置" className="journal options-panel" onClick={e=>e.stopPropagation()}>
      <header><h2>游戏设置</h2><button className="menu-btn" onClick={close}>关闭 [Esc]</button></header>
      <p>深渊余烬　/　4.2　 ·　WASD / 方向键移动，移动时按空格闪避</p>
      <DisplayOptions opts={opts} change={change}/>
      {levels.map(([key, label])=><label className="range-row" key={key}>{label}
        <input aria-label={label} type="range" min="0" max="100" value={opts[key]}
          onChange={e=>change({[key]:Number(e.target.value)})} />
        <output>{opts[key]}%</output></label>)}
      <div className="flags">
        {([['flashes','命中闪光'],['stop','重击停顿'],['detail','环境粒子与拖尾']] as const).map(([k,label])=>
          <label key={k}><input type="checkbox" checked={opts[k]} onChange={()=>change({[k]:!opts[k]})}/>{label}</label>)}
      </div>
      <label className="loot-rule">地面装备显示
        <select value={opts.filter} onChange={e=>change({filter:Number(e.target.value)})}>
          <option value={0}>全部装备</option><option value={1}>蓝色及以上</option><option value={2}>黄色及以上</option>
        </select>
      </label>
      <p>多孔底材、镶嵌装备、符文、地图石与任务物品始终显示。按住 Z 临时显示全部。音效与音乐总开关在右上角。</p>
      <footer>
        {rt.map.isTown && <button className="rpg-btn" onClick={()=>{rt.navigate(); rt.training.go(0); close();}}>重温新手引导</button>}
        <button className="menu-btn" onClick={()=>change(defaults)}>恢复默认</button>
      </footer>
    </section>
  </div>;
}

export function Survey({rt, close, paint}: PanelProps & {paint: (el:HTMLCanvasElement|null,rt:DungeonCombatRuntime)=>void}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [notice,setNotice] = useState('');
  useEffect(()=>{ paint(ref.current,rt); },[rt,paint]);
  const targets = destinations(rt.map);
  const origin = {x:rt.playerX,y:rt.playerY};
  const mark = (p: typeof targets[number])=>{
    if (Math.hypot(p.x-origin.x,p.y-origin.y) < 38) {
      rt.navigate(); close(); return;
    }
    if (!chartRoute(rt.map,origin,p).length) {setNotice('请标记已探索、可通行且与当前位置相连的地面。');return;}
    rt.navigate(p); close();
  };
  return <div className="modal-backdrop" onClick={close}>
    <section className="journal survey" role="dialog" aria-label="区域地图" onClick={e=>e.stopPropagation()}>
      <header><h2>{rt.map.title}</h2><button className="menu-btn" onClick={close}>返回 [Tab]</button></header>
      <div className="map-layout">
        <canvas ref={ref} width={800} height={540} onClick={e=>{
          const box=e.currentTarget.getBoundingClientRect();
          const {width:w,height:h,tileSize:s}=rt.map;
          const scale=Math.min(800/w,540/h);
          const x=((e.clientX-box.left)*800/box.width-Math.floor((800-w*scale)/2))/scale;
          const y=((e.clientY-box.top)*540/box.height-Math.floor((540-h*scale)/2))/scale;
          if (x<0 || y<0 || x>=w || y>=h || !rt.map.visibility[Math.floor(y)][Math.floor(x)]) {
            setNotice('迷雾尚未散开，请点击已探索的区域。');return;
          }
          mark({x:(Math.floor(x)+0.5)*s,y:(Math.floor(y)+0.5)*s,label:'自定义路标'});
        }}/>
        <div className="destinations"><strong>已发现的地点</strong>
          {targets.map((p,i)=><button className="menu-btn" key={i} onClick={()=>mark(p)}>{p.label}</button>)}
          {rt.destination && <button className="menu-btn" onClick={()=>{rt.navigate();close();}}>清除导航</button>}
        </div>
      </div>
      <p role="status">{notice || '点击已探索的地面或右侧地点标记路线。金色虚线只指路，请留意陷阱。'}</p>
      <div className="legend"><span>◆ 自己</span><span>◆ 传送门</span><span>◆ 宝箱与祭坛</span><span>◆ 敌人</span><span>◆ 商人</span></div>
    </section>
  </div>;
}
