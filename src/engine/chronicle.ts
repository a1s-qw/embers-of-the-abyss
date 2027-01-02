import type {AccountSaveState, BellProgress, CharacterSave, DifficultyId} from '../types/game';
import type {DungeonMap, DungeonProp, RoomRect, TileKind} from './dungeonGen';
import type {DungeonCombatRuntime, MonsterEntity} from './combatEngine';
import {active,commit} from './contracts';
import {assetCache} from './assetsLoader';
import {soundEngine} from './audio';
import {MONSTER_TEMPLATES} from '../data/monstersAndProgression';

export const chapters=[
  {name:'风停林道',voice:'格里斯瓦德',line:'女儿？我从没养过孩子。炉边那把小锤……别碰，木柄上还有人留的手印。',goal:'循着蓝线找到剪断的风筝线，查清是谁把它带进了林子。',
    labels:['蓝色布结','陷阱旁的血迹','空猎棚','弩手的哨笛'],notes:['布条沾着炉灰。每个结里都藏着一根头发。','血是猎犬的。有人剪开捕兽夹，放走了它。','墙上钉着一页名单。最后一行被小锤砸穿。','三短一长的哨音穿过山谷，北方传来回声。'],boss:'雾哨长 · 斜眼',path:'03 13 12 02 01 11 10 20 21 22 32 33 43 42 41 31 30 40',marks:[2,6,11,15],side:4},
  {name:'落叶哨所',voice:'猎犬颈上的铜牌',line:'小满，别再把面包给我。关在笼子里的人比我更饿。',goal:'找出地牢钥匙，救出看守。点燃两座烽台后击退伏兵。',
    labels:['看守的钥匙','铁笼里的少年','西烽台','东烽台'],notes:['钥匙上刻着猎人公会早已废弃的徽记。','「她去水边了。她说，钟从来没有响过第十三下。」','火光惊动了林中的伏兵。','烟柱汇在一起，照亮了通往渡口的木桥。'],boss:'锁狱长 · 犬牙',path:'00 10 20 30 40 41 31 21 11 01 02 03 13 12 22 32 33 43',marks:[3,7,10,15],side:5},
  {name:'逆流渡口',voice:'无名渡工',line:'河里有两轮月亮。亮的那轮是假的，死人跟着它走。去转动水闸，把另一轮月亮捞上来。',goal:'启动三座水闸，横穿带电浅滩。水中的敌人受到雷击会连锁感电。',
    labels:['上游闸轮','河心闸轮','泄洪扳手','月下沉箱'],notes:['水位下降一尺，露出许多双朝向对岸的鞋。','河底有人凿过一道凹槽，刚好能放一口钟。','远处传来一声哭喊。渡工摘下帽子。','沉箱里是几百封寄给同一个地址的信。收件人写着「爸爸」。'],boss:'河底收信人',path:'43 42 41 40 30 31 32 33 23 22 21 20 10 11 12 13 03 02 01 00',marks:[2,6,12,16],side:8},
  {name:'苔石钟庭',voice:'小满的炭笔字',line:'我把回家的路写成了一首歌。日落，鹿归，月出，最后才是钟声。要是唱错了，就从头来。',goal:'读懂炭笔字，按正确次序敲响四碑。错误会重置碑文并唤醒守卫。',
    labels:['落日碑','白鹿碑','新月碑','铜钟碑'],notes:['夕阳沉入林海。','鹿踏过没有影子的草。','月亮升起了。','十三道回声里，有人喊出你的名字。'],boss:'误时的司钟者',path:'13 03 02 01 00 10 20 30 40 41 42 43 33 23 22 12 11 21 31 32',marks:[6,14,3,10],side:18},
  {name:'没有名字的村庄',voice:'被遗忘的人',line:'我想不起我的名字了，可我还记得怎样给孩子编辫子。借我一点光，我会认出她。',goal:'逐一守住三处火盆。点火后要留在金圈内，驱散靠近火盆的魔物。',
    labels:['井旁的火盆','屋后的火盆','街角的火盆','铁匠的旧居'],notes:['有人记起了自己的姓。','村里的窗户一扇接一扇亮起。','火光里出现了第十三间屋子。','桌下有一把小锤，木柄上刻着“给爸爸的生日礼物”。'],boss:'吞名兽',path:'30 40 41 42 43 33 32 31 21 20 10 00 01 11 12 02 03 13 23 22',marks:[3,7,12,16],side:10},
  {name:'黑炭矿道',voice:'矿工留下的口信',line:'我们被迫把一个个名字铸成钟钉。别砸钟，先断掉它的锁链。你只有一次选择。',goal:'用余火烧断锁链，或把火分给囚徒。两条路会改变最终战。',
    labels:['熄灭的坩埚','南侧锁链','北侧锁链','最后的钟钉'],notes:['掌心里只剩最后一块煤。','一道锁链从山顶垂落。','山腹里传来孩子的笑声。','小满还活着。她正在替整座营地抵住钟槌。'],boss:'熔锁监工',path:'00 01 02 03 13 23 33 43 42 32 22 12 11 21 31 41 40 30 20 10',marks:[2,6,11,15],side:9},
  {name:'第十三声',voice:'小满',line:'你终于来啦！猎人说，他只要让所有人忘掉我，就能换回自己的女儿。可她也在这口钟里啊。',goal:'破坏三个共鸣锚点，进入钟楼。击破韧性后靠近首领按 E 处决。',
    labels:['缄默之锚','痛苦之锚','遗忘之锚','钟楼门闩'],notes:['第一道钟声戛然而止。','猎人的手开始颤抖。','钟腹深处，有两个人的心跳。','「来吧。让我看看，还有谁记得她。」'],boss:'缚魂猎人 · 乌岚',path:'03 02 12 13 23 33 43 42 41 40 30 31 32 22 21 11 01 00 10 20',marks:[3,8,12,16],side:6}
];
export const finale=chapters.length;
export const initial=():BellProgress=>({scene:-1,step:0,memories:0});
export function record(c:CharacterSave):BellProgress{
  const b=c.bell;
  if(!b||!Number.isInteger(b.scene)||b.scene< -1||b.scene>finale+1||!Number.isInteger(b.step)||b.step<0||b.step>4)return initial();
  return b;
}
export function storyChange(a:AccountSaveState,action:'read'|'home'|'fire'|'mercy'){
  const c=active(a),b=record(c);
  if(c.dead)return a;
  if(action==='read'&&b.scene===-1)return commit(a,{...c,bell:{...b,scene:0}});
  if(action==='home'&&b.scene===finale)return commit(a,{...c,gold:c.gold+750,passivePoints:c.passivePoints+1,bell:{...b,scene:finale+1}},45);
  if((action==='fire'||action==='mercy')&&b.scene===5&&!b.vow)return commit(a,{...c,bell:{...b,vow:action}});
  return a;
}
export const objective=(b:BellProgress)=>b.scene<0?'拆开小满的来信':b.scene===finale?'回营地，把小锤交还铁匠':b.scene>finale?'小满的改造工坊已开张':b.scene===5&&!b.vow?'决定余火的归属':b.step>=4?'击败'+chapters[b.scene].boss:b.scene===3?'按歌谣敲响四碑 · '+b.step+'/4':chapters[b.scene].labels[b.step];
const world=(i:number)=>(i+.5)*40;
function marker(id:string,label:string,x:number,y:number,kind:DungeonProp['kind']='shrine_fortune',variant=1):DungeonProp{
  return {id,kind,label,x,y,variant,hp:1,maxHp:1,opened:false,broken:false,breakAnimTime:0,subLabel:'[E] 交互'};
}
// Each route is a hand-authored sequence of clearings. Branches and foliage vary per visit.
export function groveMap(c:CharacterSave,difficulty:DifficultyId,seed=Math.random()*1e8):DungeonMap{
  const b=record(c),replay=b.scene>finale;
  const scene=replay?6:b.scene,def=chapters[scene];
  if(!def||scene===5&&!b.vow)throw Error('请先完成营地对话');
  let roll=seed>>>0;
  const rand=()=>((roll=(Math.imul(roll,1664525)+1013904223)>>>0)/4294967296);
  const width=99,height=80;
  const grid=(fit:()=>number)=>Array.from({length:height},()=>Array.from({length:width},fit));
  const tiles=grid(()=>0).map(row=>row.map(()=>'wall' as TileKind));
  const rooms:RoomRect[]=[],props:DungeonProp[]=[],torches:DungeonMap['torches']=[];
  function open(cx:number,cy:number,w:number,h:number){
    for(let y=cy-h;y<=cy+h;y++)for(let x=cx-w;x<=cx+w;x++)tiles[y][x]='floor';
  }
  const path=def.path.split(' ');
  for(const [i,key] of path.entries()){
    const end=i===path.length-1;
    const cx=11+Number(key[0])*19,cy=11+Number(key[1])*19;
    const r=end?9:5+Math.floor(rand()*3);
    const room={cx,cy,x:cx-r,y:cy-r,w:r*2+1,h:r*2+1,tag:!i?'start':end?'boss':i%4===0?'elite':'combat'} as RoomRect;
    open(cx,cy,r,r);
    const prev=rooms.at(-1);
    if(prev){
      const turn=rand()>.5;
      let x=prev.cx,y=prev.cy;
      while(x!==cx||y!==cy){
        if(x!==cx&&(turn||y===cy))x+=Math.sign(cx-x);else y+=Math.sign(cy-y);
        open(x,y,scene===1?1:2,scene===5?1:2);
      }
    }
    rooms.push(room);
    const mark=def.marks.indexOf(i);
    if(mark>=0){
      const p=marker('bell-'+mark,def.labels[mark],world(cx),world(cy),scene===1&&mark===1?'npc_stash':'shrine_fortune',mark);
      p.opened=replay||mark<b.step;props.push(p);
    }
    if(i===def.side&&!(b.memories&(1<<scene)))props.push(marker('memory','遗落的回忆 · 支线',world(cx+2),world(cy-2),'chest'));
    if(!end&&i&&rand()<.46)props.push(marker('cache-'+i,'林中旧箱',world(cx-3),world(cy+3),'chest'));
    if(i%2===1||mark>=0)torches.push({x:cx+3.5,y:cy+.5,radius:155,color:'#f2ac6c',phase:rand()*6});
    if(i&&i%3===0&&!end)for(let j=-2;j<=2;j++)tiles[cy+j][cx-2]='hazard';
  }
  const level=Math.max(c.level,1+scene);
  return {grove:scene,isTown:false,difficulty,biome:scene===5?'magma':scene===6||scene===3?'crypt':'fungal',monsterLevel:level,
    title:'灰烬森林 · '+def.name,act:scene===5?3:scene===6?1:2,globalFloor:1,floorInAct:5,tileSize:40,width,height,tiles,rooms,props,torches,
    floorVariant:grid(()=>Math.floor(rand()*8)),wallVariant:grid(()=>Math.floor(rand()*6)),decalVariant:grid(()=>rand()<.1?1:-1),visibility:grid(()=>0),
    spawnX:world(rooms[0].cx),spawnY:world(rooms[0].cy)};
}
export const memoryLines=['父亲在炉旁给我量了身高。刻痕还在。','狗叫煤球。它只吃面包的边。','船票写着一个已经不存在的站名。','钟不会说谎。会说谎的是敲钟的人。','第十三间屋，住着猎人的女儿。','每根钟钉里都藏着一声求救。','钟背面刻着你的名字，落款是七百年前。'];
export function paintGrove(ctx:CanvasRenderingContext2D,map:DungeonMap,x:number,y:number){
  const id=map.grove;
  if(id===undefined||id===5)return;
  const tile=map.tiles[y][x],n=map.wallVariant[y][x],px=x*40,py=y*40;
  if(tile==='hazard')return;
  const sheet=assetCache.get('/assets/embers/grove.png');
  if(tile==='wall'){
    ctx.fillStyle='#101a1e';ctx.fillRect(px,py,40,40);
    if(sheet){
      ctx.drawImage(sheet,[48,64,80,48,64,48][n],0,16,16,px,py,40,40);
      if(n===0||n===1)ctx.drawImage(sheet,n===0?48:64,16,16,16,px,py+19,40,21);
      ctx.fillStyle=id===6?'#40163391':'#0c24368c';ctx.fillRect(px,py,40,40);
    }
  }else{
    ctx.fillStyle=['#21533966','#87562155','#27557855','#42546155','#71412e44','','#4a162952'][id];
    ctx.fillRect(px,py,40,40);
    if(sheet&&n===1&&id!==6){ctx.globalAlpha=.45;ctx.drawImage(sheet,80,16,16,16,px+10,py+10,17,17);ctx.globalAlpha=1}
  }
}


export class Chronicle {
  progress:BellProgress;
  boss?:MonsterEntity;
  hold?:DungeonProp;
  elapsed=0;
  wave=0;
  phase=1;
  won=false;
  hurt=false;
  replay=false;
  private sentries=new Set<MonsterEntity>();
  private lastRoute=-1;
  private root=0;
  private embers=0;
  private previous=0;
  constructor(private g:DungeonCombatRuntime,c:CharacterSave){
    this.progress=record(c);
    const {map}=g,id=map.grove;
    if(map.isTown&&this.progress.scene>finale)map.props.push(marker('workshop','小满 · 回声工坊',world(7),world(11),'npc_gambler',2));
    if(id===undefined)return;
    this.replay=this.progress.scene>finale;
    const chief=g.monsters.find(m=>m.tier==='boss')!;
    this.boss=chief;
    chief.name=chapters[id].boss;
    chief.maxHp=chief.hp=Math.round(chief.hp*(id===6?1.55:.51)*(this.progress.vow==='fire'&&id===6?.8:1));
    chief.affixes=id===6?['vortex']:id===5?['molten']:id===2?['electrified']:[];
    chief.tpl={...chief.tpl,dmgMult:id===6?1.65:1.15};
    if(id===6&&this.progress.vow==='mercy')g.hpFlasks+=3;
    if(!this.replay&&this.progress.step<4)g.monsters.splice(g.monsters.indexOf(chief),1);
    const lineup=['m_skel_shield','m_bone_archer','m_orc_shaman','m_void_stalker','m_goblin','m_imp','m_orc_war','m_goo_small'];
    // Every squad contains a front line, a supporting unit and flankers.
    let index=0;
    for(const m of g.monsters){
      if(m===chief)continue;
      const role=(index++ + id*3)%lineup.length;
      const tpl=MONSTER_TEMPLATES.find(t=>t.id===lineup[role])!;
      m.tpl=tpl;m.name=['守阵盾卫','林间哨弓','疗伤祭司','幽影刺客','吹哨地精','灰烬投手','逐猎狼卫','引火孢子'][role];
      m.tactic=role;
      if(id<=1)m.maxHp=m.hp=Math.round(m.hp*.73);
    }
    this.track();
  }
  private change(fn:(c:CharacterSave,b:BellProgress)=>CharacterSave,dust=0){
    this.g.onMutateAccount(a=>{
      const c=active(a),b=record(c);
      if(c.dead||b.scene!==this.progress.scene||b.step!==this.progress.step)return a;
      const next=fn(c,b);this.progress=record(next);
      return commit(a,next,dust);
    });
  }
  private target(){
    const {map}=this.g;
    if(this.hold)return this.hold;
    if(this.replay||this.progress.step===4)return this.boss;
    if(map.grove===3)return map.props.find(p=>p.id.startsWith('bell-')&&!p.opened&&map.visibility[Math.floor(p.y/40)]?.[Math.floor(p.x/40)]===0);
    return map.props.find(p=>p.id==='bell-'+this.progress.step);
  }
  track(){
    if(this.won)return;
    const p=this.target();
    if(p)this.g.navigate({x:p.x,y:p.y,label:('name'in p?p.name:p.label)??'目标'});
  }
  get goal(){
    if(this.won)return '已击败守卫 · 拾取战利品后回城';
    if(this.hold)return '守在火盆旁 · '+Math.floor(this.elapsed)+' / 10 秒';
    if(this.sentries.size)return '消灭哨兵 · 余 '+this.sentries.size;
    if(this.replay)return '再战缚魂猎人 · 挑战无伤';
    return objective(this.progress);
  }
  interact(p:DungeonProp){
    const g=this.g,id=g.map.grove,b=this.progress;
    if(id===undefined)return false;
    if(p.id==='memory'){
      if(!(b.memories&(1<<id))){
        this.change((c,s)=>({...c,bell:{...s,memories:s.memories|(1<<id)},gold:c.gold+100}),12);
        g.showBanner('拾回记忆 · '+chapters[id].name,memoryLines[id]);soundEngine.playRuneDrop();
      }
      p.opened=true;return true;
    }
    if(!p.id.startsWith('bell-'))return false;
    if(this.won||this.hold||this.sentries.size||this.replay)return true;
    const n=Number(p.id.slice(5));
    if(n!==b.step){
      if(id===3){
        for(const a of g.map.props)if(a.id.startsWith('bell-'))a.opened=false;
        this.change((c,s)=>({...c,bell:{...s,step:0}}));
        g.showBanner('回声错乱 · 重新开始',chapters[id].line,'#ffb290');
        g.spawnCursedWave(p.x,p.y,3);
      }else{g.showBanner('这里还没有线索',this.goal);this.track()}
      return true;
    }
    if(id===4&&n<3){this.hold=p;this.elapsed=0;this.wave=0;this.track();return true}
    if(id===1&&n>=2||id===5&&n>0&&n<3){
      const prev=g.monsters.length;g.spawnCursedWave(p.x,p.y,5);
      this.sentries=new Set(g.monsters.slice(prev));
      if(this.sentries.size){this.previous=n;g.showBanner('埋伏',this.goal);return true}
    }
    this.advance(p);
    return true;
  }
  private advance(p:DungeonProp){
    const g=this.g,id=g.map.grove!,n=this.progress.step;
    if(n>=4||p.opened||p.id!=='bell-'+n)return;
    p.opened=true;
    this.change((c,s)=>({...c,bell:{...s,step:n+1}}));
    g.showBanner(p.label!,chapters[id].notes[n],'#ffda93');
    soundEngine.playRuneDrop();
    if(n===3&&this.boss&&!g.monsters.includes(this.boss))g.monsters.push(this.boss);
    this.track();
  }
  killed(m:MonsterEntity){
    if(this.sentries.delete(m)&&!this.sentries.size)this.advance(this.g.map.props.find(p=>p.id==='bell-'+this.previous)!);
    if(m!==this.boss||this.won)return;
    const id=this.g.map.grove!;
    this.won=true;this.g.navigate();
    this.change((c,b)=>{
      const perfect=id===6&&!this.hurt;
      const next={...b,step:0,scene:this.replay?b.scene:id+1,flawless:b.flawless||perfect,hunts:(b.hunts??0)+Number(id===6)};
      return {...c,bell:next,gold:c.gold+(this.replay?80:200+id*50),skillPoints:c.skillPoints+Number(!this.replay&&id%2===1),
        passivePoints:c.passivePoints+Number(perfect&&!b.flawless)};
    },this.replay?5:15);
    this.g.showBanner('黑钟静默 · '+chapters[id].name,id===6&&!this.hurt?'无伤讨伐 · 初次额外获得 1 星盘点':'奖励已入账，拾取掉落后回城 [L]');
  }
  tick(dt:number,c:CharacterSave){
    const g=this.g,id=g.map.grove;
    if(id===undefined||this.won)return;
    this.lastRoute-=dt;
    if(this.lastRoute<=0){this.lastRoute=.75;if(!g.destination||this.boss&&g.monsters.includes(this.boss))this.track()}
    if(this.hold){
      const {x,y}=this.hold;
      if(Math.hypot(x-g.playerX,y-g.playerY)<125){
        if(this.wave<2&&this.elapsed>=this.wave*5){this.wave++;g.spawnCursedWave(x,y,4)}
        if(!g.monsters.some(m=>m.hp>0&&Math.hypot(x-m.x,y-m.y)<76))this.elapsed+=dt;
        if(this.elapsed>=10){const p=this.hold;this.hold=undefined;this.advance(p)}
      }
    }
    const m=this.boss;
    if(!m||id!==6||!g.monsters.includes(m)||m.hp<=0)return;
    if(this.phase===1&&m.hp<=m.maxHp*.7){
      this.phase=2;g.spawnCursedWave(m.x,m.y,4);
      g.showBanner('第二声 · 招魂','先击退猎群，保留闪避躲开钟槌。');
    }
    if(this.phase===2&&m.hp<=m.maxHp*.35){
      this.phase=3;this.embers=1;m.tpl={...m.tpl,speed:m.tpl.speed*1.35};
      g.showBanner('末声 · 破钟','地面会在一秒后炸裂。把猎人引出火圈。');
    }
    if(this.phase===3&&m.frozenTimer<=0&&Math.hypot(m.x-g.playerX,m.y-g.playerY)<480&&(this.embers-=dt)<=0){
      this.embers=3.8;
      g.zones.push({id:'chime'+this.root++,fromPlayer:false,kind:'enemy_molten_bomb',x:g.playerX,y:g.playerY,radius:90,element:'fire',timer:1,maxTimer:1,dps:Math.round(g.stats.maxHp*.23),tickAccum:0,color:'#ff835e'});
      soundEngine.warning(0);
    }
  }
  draw(ctx:CanvasRenderingContext2D){
    const id=this.g.map.grove;
    if(id===undefined)return;
    ctx.save();
    if(this.hold){
      ctx.strokeStyle='#ffd976';ctx.fillStyle='#ffbf3820';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(this.hold.x,this.hold.y,125,0,Math.PI*2);ctx.stroke();ctx.fill();
      ctx.lineWidth=5;ctx.beginPath();ctx.arc(this.hold.x,this.hold.y,80,-Math.PI/2,Math.PI*(this.elapsed/5-.5));ctx.stroke();
    }
    const sheet=assetCache.get('/assets/embers/grove.png');
    for(const p of this.g.map.props){
      if(!p.id.startsWith('bell-')||this.g.map.visibility[Math.floor(p.y/40)]?.[Math.floor(p.x/40)]!==2)continue;
      if(sheet&&id===4){ctx.drawImage(sheet,48,64,48,48,p.x-54,p.y-136,108,108)}
      ctx.strokeStyle=p.opened?'#65c3b1':'#ffde89';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(p.x,p.y,28,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
}

