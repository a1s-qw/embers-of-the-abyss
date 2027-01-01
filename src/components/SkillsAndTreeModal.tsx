import { adapt, weapon } from '../engine/weapons';
import React, { useMemo, useState } from 'react';
import { formatStatLine } from '../data/affixesAndLoot';
import { ALL_SKILLS, ASCENDANCIES, CLASS_META, PASSIVE_MAP, PASSIVE_TREE } from '../data/skillsData';
import { soundEngine } from '../engine/audio';
import { hasEnigma } from '../engine/statsCalc';
import { AccountSaveState, AscendancyId, CharacterSave, PassiveNodeDef, SkillDef, StatKey } from '../types/game';

const HOTBAR_LABELS = ['左键', '右键', '键 1', '键 2', '键 3', '键 4'];

interface Props {
  initialTab: 'skills' | 'tree';
  char: CharacterSave;
  onMutateAccount: (mutator: (prev: AccountSaveState) => AccountSaveState) => void;
  onClose: () => void;
}

export const SkillsAndTreeModal: React.FC<Props> = ({ initialTab, char, onMutateAccount, onClose }) => {
  const [tab, setTab] = useState<'skills' | 'tree'>(initialTab);
  const enigma = hasEnigma(char);
  const classSkills = useMemo(() => ALL_SKILLS.filter(s =>
    s.classId === char.classId || (enigma && s.id === 'ar_blink')).map(s=>adapt(s,weapon(char))), [char.classId, char.equipment.mainHand, enigma]);
  const [selectedSkillId, setSelectedSkillId] = useState<string>(classSkills[0]?.id ?? '');
  const [hoveredNode, setHoveredNode] = useState<PassiveNodeDef | null>(PASSIVE_MAP['core_origin'] ?? null);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ mx: number; my: number; px: number; py: number } | null>(null);
  const dragged = React.useRef(false);

  const activeSkill: SkillDef | undefined = classSkills.find((s) => s.id === selectedSkillId) ?? classSkills[0];

  const upgradeSkill = (skill: SkillDef) => {
    if (skill.classId !== char.classId) return;
    const cur = Math.max(1, char.skillLevels[skill.id] ?? 1);
    if (char.skillPoints <= 0 || char.level < skill.unlockCharLvl || cur >= 20) return;
    soundEngine.playCraft();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id
          ? {
              ...c,
              skillPoints: c.skillPoints - 1,
              skillLevels: { ...c.skillLevels, [skill.id]: cur + 1 }
            }
          : c
      )
    }));
  };

  const selectRune = (skill: SkillDef, runeId: string, reqSkillLvl: number) => {
    const cur = Math.max(1, char.skillLevels[skill.id] ?? 1);
    if (cur < reqSkillLvl) return;
    soundEngine.playCoin();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id
          ? {
              ...c,
              selectedSkillRunes: {
                ...c.selectedSkillRunes,
                [skill.id]: c.selectedSkillRunes[skill.id] === runeId ? '' : runeId
              }
            }
          : c
      )
    }));
  };

  const assignToHotbar = (slotIdx: number, skillId: string) => {
    soundEngine.playCoin();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => {
        if (c.id !== char.id) return c;
        const nextBar = [...c.hotbar] as [string, string, string, string, string, string];
        nextBar[slotIdx] = skillId;
        const nextLvls = { ...c.skillLevels };
        if (!nextLvls[skillId] && activeSkill?.classId === c.classId) nextLvls[skillId] = 1;
        return { ...c, hotbar: nextBar, skillLevels: nextLvls };
      })
    }));
  };

  const allocatedSet = useMemo(() => new Set(char.allocatedPassives), [char.allocatedPassives]);

  const canAllocateNode = (node: PassiveNodeDef): boolean => {
    if (allocatedSet.has(node.id) || char.passivePoints <= 0) return false;
    return node.connections.some((cid) => allocatedSet.has(cid));
  };

  const allocatePassive = (node: PassiveNodeDef) => {
    if (!canAllocateNode(node)) return;
    soundEngine.playCraft();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id
          ? {
              ...c,
              passivePoints: c.passivePoints - 1,
              allocatedPassives: [...c.allocatedPassives, node.id]
            }
          : c
      )
    }));
  };

  const respecAllPassives = () => {
    const spent = Math.max(0, char.allocatedPassives.length - 1);
    const cost = spent * 150;
    if (spent === 0 || char.gold < cost) return;
    soundEngine.playLevelUp();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id
          ? {
              ...c,
              gold: c.gold - cost,
              passivePoints: c.passivePoints + spent,
              allocatedPassives: ['core_origin']
            }
          : c
      )
    }));
  };

  const chooseAscendancy = (ascId: AscendancyId) => {
    if (char.level < 35) return;
    soundEngine.playLegendaryDrop();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === char.id ? { ...c, ascendancy: ascId } : c))
    }));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="rpg-window" onClick={(e) => e.stopPropagation()}>
        <div className="window-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <h2>流派构筑圣殿 · {CLASS_META[char.classId].name}</h2>
            <div className="window-tabs">
              <button className={`tab-btn ${tab === 'skills' ? 'active' : ''}`} onClick={() => setTab('skills')}>
                12主动技能 & 36专精符文 (可用点: {char.skillPoints})
              </button>
              <button className={`tab-btn ${tab === 'tree' ? 'active' : ''}`} onClick={() => setTab('tree')}>
                91星盘天赋 & 升华转职 (可用点: {char.passivePoints})
              </button>
            </div>
          </div>
          <button className="rpg-btn" onClick={onClose}>
            关闭 [ESC]
          </button>
        </div>

        <div className="window-body">
          {tab === 'skills' && activeSkill && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 18, height: '100%' }}>
              {/* Left: 12 Class Skills Grid */}
              <div className="stone-box" style={{ overflowY: 'auto' }}>
                <h3>{CLASS_META[char.classId].name} · {classSkills.length} 项技能秘典 (全职业共 36 技能 / 108 符文)</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 9 }}>
                  {classSkills.map((sk) => {
                    const unlocked = sk.classId !== char.classId || char.level >= sk.unlockCharLvl;
                    const sLvl = char.skillLevels[sk.id] ?? (unlocked ? 1 : 0);
                    const isSel = sk.id === activeSkill.id;
                    return (
                      <div
                        key={sk.id}
                        onClick={() => setSelectedSkillId(sk.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '9px 10px',
                          background: isSel ? 'hsl(34, 28%, 18%)' : 'var(--stone-800)',
                          border: `1px solid ${isSel ? 'var(--gold-bright)' : 'var(--stone-700)'}`,
                          opacity: unlocked ? 1 : 0.55,
                          cursor: 'pointer'
                        }}
                      >
                        <img src={sk.icon} alt={sk.name} style={{ width: 38, height: 38 }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: unlocked ? '#fff0cc' : 'var(--text-muted)' }}>
                            {sk.name}
                          </div>
                          <div style={{ fontSize: '0.73rem', color: unlocked ? '#75e69c' : '#ff7a7a' }}>
                            {unlocked ? `专精等级 Lv.${sLvl}/20` : `需角色 Lv.${sk.unlockCharLvl} 解锁`}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Active Skill Inspector, 3 Mutator Runes & Hotbar Assignment */}
              <div className="stone-box" style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflowY: 'auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--stone-700)', paddingBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <img src={activeSkill.icon} alt={activeSkill.name} style={{ width: 48, height: 48, border: '1px solid var(--bronze-mid)' }} />
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{activeSkill.name}</h3>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        属性: {activeSkill.element.toUpperCase()} ｜ 基础倍率: {Math.round(activeSkill.weaponRatio * 100)}% ｜ 冷却:{' '}
                        {activeSkill.cooldown === 0 ? '随攻速连发' : `${activeSkill.cooldown}秒`}
                      </div>
                    </div>
                  </div>
                  <button
                    className="rpg-btn primary"
                    disabled={activeSkill.classId !== char.classId || char.skillPoints <= 0 || char.level < activeSkill.unlockCharLvl || (char.skillLevels[activeSkill.id] ?? 1) >= 20}
                    onClick={() => upgradeSkill(activeSkill)}
                  >
                  {activeSkill.classId !== char.classId ? '虚空谜团赋予 · 不可升级' : '升级技能 (+8.5%威力) [剩' + char.skillPoints + '点]'}
                  </button>
                </div>

                <div style={{ fontSize: '0.85rem', lineHeight: 1.55, color: '#e6dfd3' }}>{activeSkill.desc}{['vg_bloodrage', 'ar_manashield', 'sr_imbue', 'sr_windwalk'].includes(activeSkill.id) && ' 再按可提前关闭，冷却保留。'}</div>

                {/* 3 Mutator Runes */}
                <div>
                  <h3 style={{ fontSize: '0.92rem', marginBottom: 8 }}>
                    技能形态改造符文 (三选一激活，随该技能专精等级 5 / 12 / 20 解锁)
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {activeSkill.runes.map((rn) => {
                      const sLvl = Math.max(1, char.skillLevels[activeSkill.id] ?? 1);
                      const runeUnlocked = activeSkill.classId === char.classId && char.level >= activeSkill.unlockCharLvl && sLvl >= rn.unlockSkillLvl;
                      const isPicked = char.selectedSkillRunes[activeSkill.id] === rn.id;
                      return (
                        <div
                          key={rn.id}
                          onClick={() => runeUnlocked && selectRune(activeSkill, rn.id, rn.unlockSkillLvl)}
                          style={{
                            padding: '9px 12px',
                            background: isPicked ? 'rgba(218, 165, 55, 0.18)' : 'var(--stone-950)',
                            border: `1px solid ${isPicked ? 'var(--gold-bright)' : 'var(--stone-700)'}`,
                            opacity: runeUnlocked ? 1 : 0.52,
                            cursor: runeUnlocked ? 'pointer' : 'not-allowed'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.84rem' }}>
                            <span style={{ color: isPicked ? 'var(--gold-bright)' : '#f0e2c4' }}>
                              {isPicked ? '★ [已镶嵌激活] ' : '◇ '}
                              {rn.name}
                            </span>
                            <span style={{ fontSize: '0.73rem', color: runeUnlocked ? '#6be88f' : '#ff8080' }}>
                              {runeUnlocked ? '可切换' : `需该技能达到 Lv.${rn.unlockSkillLvl}`}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 3 }}>{rn.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bind to 6 Hotbar Slots */}
                <div style={{ borderTop: '1px solid var(--stone-700)', paddingTop: 10, marginTop: 'auto' }}>
                  <div style={{ fontSize: '0.82rem', color: 'var(--gold-bright)', marginBottom: 6, fontWeight: 700 }}>
                    装配至快捷施法栏 (点击对应槽位替换)：
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                    {HOTBAR_LABELS.map((lbl, idx) => {
                      const curSk = classSkills.find((s) => s.id === char.hotbar[idx]);
                      return (
                        <button
                          key={lbl}
                          className="rpg-btn"
                          disabled={activeSkill.classId === char.classId && char.level < activeSkill.unlockCharLvl}
                          onClick={() => assignToHotbar(idx, activeSkill.id)}
                          style={{ padding: '6px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}
                        >
                          <span style={{ fontSize: '0.7rem', color: 'var(--gold-bright)' }}>{lbl}</span>
                          {curSk && <img src={curSk.icon} alt={curSk.name} style={{ width: 24, height: 24 }} />}
                          <span style={{ fontSize: '0.66rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                            {curSk?.name ?? '空'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'tree' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16, height: '100%' }}>
              {/* Interactive Starry Constellation SVG Canvas */}
              <div
                className="stone-box"
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  padding: 0,
                  background: 'radial-gradient(circle at center, #181422 0%, #09080d 80%)',
                  cursor: dragStart ? 'grabbing' : 'grab'
                }}
                onMouseDown={(e) => {
                  dragged.current = false;
                  setDragStart({ mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y });
                }}
                onMouseMove={(e) => {
                  if (!dragStart) return;
                  if (Math.hypot(e.clientX - dragStart.mx, e.clientY - dragStart.my) > 4) dragged.current = true;
                  const box = e.currentTarget.getBoundingClientRect();
                  const scale = 1040 / Math.max(1, Math.min(box.width, box.height));
                  setPan({ x: dragStart.px + (e.clientX - dragStart.mx) * scale, y: dragStart.py + (e.clientY - dragStart.my) * scale });
                }}
                onMouseUp={() => setDragStart(null)}
                onMouseLeave={() => setDragStart(null)}
              >
                <div style={{ position: 'absolute', top: 10, left: 12, zIndex: 3, fontSize: '0.78rem', color: 'var(--text-muted)', pointerEvents: 'none' }}>
                  按住拖拽移动星盘 · 点击高亮相连星点即可点亮 (已点亮 {char.allocatedPassives.length}/91)
                </div>
                <button
                  className="rpg-btn"
                  style={{ position: 'absolute', top: 10, right: 12, zIndex: 3, padding: '4px 10px', fontSize: '0.75rem' }}
                  onClick={() => setPan({ x: 0, y: 0 })}
                >
                  居中归位
                </button>

                <svg width="100%" height="100%" viewBox="-520 -520 1040 1040">
                  <g transform={`translate(${pan.x}, ${pan.y})`}>
                    {/* Decorative orbital rings */}
                    {[132, 222, 350, 468].map((r) => (
                      <circle key={r} cx={0} cy={0} r={r} fill="none" stroke="rgba(180, 155, 110, 0.09)" strokeDasharray="4 6" />
                    ))}

                    {/* Constellation Connecting Edges */}
                    {PASSIVE_TREE.map((n) =>
                      n.connections.map((cid) => {
                        if (n.id > cid) return null;
                        const peer = PASSIVE_MAP[cid];
                        if (!peer) return null;
                        const bothLit = allocatedSet.has(n.id) && allocatedSet.has(cid);
                        const oneLit = allocatedSet.has(n.id) || allocatedSet.has(cid);
                        return (
                          <line
                            key={`${n.id}_${cid}`}
                            x1={n.x}
                            y1={n.y}
                            x2={peer.x}
                            y2={peer.y}
                            stroke={bothLit ? '#f2c357' : oneLit ? 'rgba(242, 195, 87, 0.36)' : 'rgba(120, 110, 130, 0.25)'}
                            strokeWidth={bothLit ? 3.2 : 1.6}
                          />
                        );
                      })
                    )}

                    {/* 91 Constellation Nodes */}
                    {PASSIVE_TREE.map((n) => {
                      const isLit = allocatedSet.has(n.id);
                      const avail = canAllocateNode(n);
                      const radius = n.tier === 'keystone' ? 17 : n.tier === 'notable' ? 12 : 8;
                      const sectorColor =
                        n.sector === 'vanguard'
                          ? '#e0483d'
                          : n.sector === 'arcanist'
                            ? '#3d9be0'
                            : n.sector === 'ranger'
                              ? '#38c977'
                              : '#e6c26e';
                      return (
                        <g
                          key={n.id}
                          transform={`translate(${n.x}, ${n.y})`}
                          style={{ cursor: avail ? 'pointer' : 'default' }}
                          onMouseEnter={() => setHoveredNode(n)}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!dragged.current) allocatePassive(n);
                          }}
                        >
                          {isLit && <circle r={radius + 5} fill={`${sectorColor}33`} />}
                          <circle
                            r={radius}
                            fill={isLit ? sectorColor : avail ? '#2d2630' : '#151218'}
                            stroke={isLit ? '#fff3c4' : avail ? '#f2c357' : '#4f4654'}
                            strokeWidth={n.tier === 'keystone' ? 3 : 2}
                          />
                        </g>
                      );
                    })}
                  </g>
                </svg>
              </div>

              {/* Right Column: Hovered Constellation Node + Lv.35 Ascendancy Trial */}
              <div className="tree-inspector" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="stone-box">
                  <h3>星辰节点检视</h3>
                  {hoveredNode ? (
                    <>
                      <div style={{ fontWeight: 800, color: 'var(--gold-bright)', fontSize: '0.96rem', marginBottom: 4 }}>
                        {hoveredNode.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                        {hoveredNode.tier === 'keystone' ? '★ 核心基石天赋' : hoveredNode.tier === 'notable' ? '◆ 显赫大点' : '• 星轨小点'}
                      </div>
                      <div style={{ fontSize: '0.83rem', color: '#99d6ff', lineHeight: 1.55, marginBottom: 10 }}>
                        {Object.entries(hoveredNode.grants).map(([st, val]) => (
                          <div key={st}>• {formatStatLine(st as StatKey, val ?? 0)}</div>
                        ))}
                      </div>
                      {canAllocateNode(hoveredNode) && (
                        <button className="rpg-btn primary" style={{ width: '100%' }} onClick={() => allocatePassive(hoveredNode)}>
                          点亮该星点 (消耗 1 天赋点)
                        </button>
                      )}
                    </>
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>指向左侧星盘节点查看属性加成。</div>
                  )}

                  <div style={{ borderTop: '1px solid var(--stone-700)', marginTop: 12, paddingTop: 10 }}>
                    <button
                      className="rpg-btn"
                      style={{ width: '100%', fontSize: '0.78rem' }}
                      disabled={char.allocatedPassives.length <= 1 || char.gold < (char.allocatedPassives.length - 1) * 150}
                      onClick={respecAllPassives}
                    >
                      重置全部星盘 ({(char.allocatedPassives.length - 1) * 150} 金币)
                    </button>
                  </div>
                </div>

                {/* Lv.35 Ascendancy Mastery Altar */}
                <div className="stone-box" style={{ flex: 1 }}>
                  <h3>Lv.35 职业升华转职 (二选一)</h3>
                  <div style={{ fontSize: '0.76rem', color: char.level >= 35 ? '#6be88f' : '#ff9980', marginBottom: 8 }}>
                    {char.level >= 35 ? '★ 你已达到 Lv.35，可随时择一觉醒升华血脉！' : `当前 Lv.${char.level}/35 — 达到 35 级解锁升华转职`}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {ASCENDANCIES.filter((a) => a.classId === char.classId).map((asc) => {
                      const active = char.ascendancy === asc.id;
                      return (
                        <div
                          key={asc.id}
                          style={{
                            padding: 10,
                            background: active ? 'rgba(225, 175, 65, 0.16)' : 'var(--stone-950)',
                            border: `1px solid ${active ? 'var(--gold-bright)' : 'var(--stone-700)'}`
                          }}
                        >
                          <div style={{ fontWeight: 700, color: 'var(--gold-bright)', fontSize: '0.88rem' }}>
                            {active ? '★ [已升华] ' : ''}
                            {asc.name}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#ffc980', margin: '3px 0' }}>{asc.specialNote}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.45, marginBottom: 8 }}>
                            {asc.desc}
                          </div>
                          <button
                            className="rpg-btn primary"
                            style={{ width: '100%', padding: '5px 10px', fontSize: '0.78rem' }}
                            disabled={char.level < 35 || active}
                            onClick={() => chooseAscendancy(asc.id)}
                          >
                            {active ? '当前激活专精' : '觉醒此升华'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
