import React, { useState } from 'react';
import { BAG_CAPACITY, STASH_CAPACITY, sortBag } from '../engine/adventure';
import { CURRENCY_DEFS, evaluateRuneword } from '../data/affixesAndLoot';
import { CLASS_META } from '../data/skillsData';
import { soundEngine } from '../engine/audio';
import { computeCharacterStats, equipSlotFor } from '../engine/statsCalc';
import { AccountSaveState, CharacterSave, DifficultyId, EquipSlot, EquipmentItem, SocketContent } from '../types/game';
import { ItemTooltip } from './ItemTooltip';

const EQUIP_SLOTS_ORDER: { slot: EquipSlot; label: string }[] = [
  { slot: 'mainHand', label: '主手武器' },
  { slot: 'offHand', label: '副手护盾/法球' },
  { slot: 'helm', label: '头部战盔' },
  { slot: 'armor', label: '胸甲战衣' },
  { slot: 'gloves', label: '护手' },
  { slot: 'boots', label: '战靴' },
  { slot: 'belt', label: '腰带' },
  { slot: 'amulet', label: '护身符' },
  { slot: 'ringLeft', label: '左戒' },
  { slot: 'ringRight', label: '右戒' }
];

interface Props {
  account: AccountSaveState;
  char: CharacterSave;
  difficulty: DifficultyId;
  onMutateAccount: (mutator: (prev: AccountSaveState) => AccountSaveState) => void;
  onOpenAtlasMap?: (mapStone: EquipmentItem) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<Props> = ({
  account,
  char,
  difficulty,
  onMutateAccount,
  onOpenAtlasMap,
  onClose
}) => {
  const [selectedItem, setSelectedItem] = useState<{ item: EquipmentItem; fromEquip?: EquipSlot } | null>(null);
  const [pendingSocket, setPendingSocket] = useState<{ index: number; sock: SocketContent } | null>(null);
  const stats = computeCharacterStats(char, difficulty);
  const [bagTab,setBagTab] = useState('全部');
  const [query,setQuery] = useState('');
  const [notice,setNotice] = useState('');
  const bag = char.inventory.filter(it => {
    const match = bagTab === '全部' || (bagTab==='锁定' && it.locked) || (bagTab==='有孔' && it.maxSockets>0)
      || (bagTab==='地图石' && it.isMapStone) || (bagTab==='珍品' && ['legendary','set','runeword'].includes(it.rarity));
    return match && (it.name+' '+it.baseName).toLowerCase().includes(query.trim().toLowerCase());
  });
  const filtered = query.trim() !== '' || bagTab !== '全部';
  const organize = () => {
    onMutateAccount(prev => ({...prev,characters:prev.characters.map(c=>c.id===char.id ?
      {...c,inventory:sortBag(c.inventory)} : c)}));
    setNotice('已按锁定、品质、物品等级与部位排列');
  };

  const allocateAttr = (attr: 'str' | 'dex' | 'int', amount: number) => {
    const actual = Math.min(amount, char.statPoints);
    if (actual <= 0) return;
    soundEngine.playCoin();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => {
        if (c.id !== char.id) return c;
        return {
          ...c,
          statPoints: c.statPoints - actual,
          allocatedStr: c.allocatedStr + (attr === 'str' ? actual : 0),
          allocatedDex: c.allocatedDex + (attr === 'dex' ? actual : 0),
          allocatedInt: c.allocatedInt + (attr === 'int' ? actual : 0)
        };
      })
    }));
  };

  const equipFromBag = (item: EquipmentItem) => {
    if (item.isMapStone) {
      onOpenAtlasMap?.(item);
      return;
    }
    if (char.level < item.reqLvl) {setNotice('需要角色等级 '+item.reqLvl);return;}
    setNotice('');
    soundEngine.playCoin();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => {
        if (c.id !== char.id) return c;
        const targetSlot = equipSlotFor(c, item);
        const prevEq = c.equipment[targetSlot];
        const nextInv = c.inventory.filter((x) => x.uid !== item.uid);
        if (prevEq) nextInv.push(prevEq);
        return {
          ...c,
          equipment: { ...c.equipment, [targetSlot]: { ...item, slot: targetSlot } },
          inventory: nextInv
        };
      })
    }));
    setSelectedItem(null);
  };

  const unequipSlot = (slot: EquipSlot) => {
    const eq = char.equipment[slot];
    if (!eq) return;
    if (char.inventory.length >= BAG_CAPACITY) {setNotice('装备行囊已满，请先腾出一格再卸下。');return;}
    soundEngine.playCoin();
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => {
        if (c.id !== char.id) return c;
        const copyEq = { ...c.equipment };
        delete copyEq[slot];
        return {
          ...c,
          equipment: copyEq,
          inventory: [...c.inventory, eq]
        };
      })
    }));
    setSelectedItem(null);
  };

  const toggleLockItem = (target: EquipmentItem, fromEquip?: EquipSlot) => {
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => {
        if (c.id !== char.id) return c;
        const updated = { ...target, locked: !target.locked };
        setSelectedItem({ item: updated, fromEquip });
        if (fromEquip) {
          return { ...c, equipment: { ...c.equipment, [fromEquip]: updated } };
        }
        return { ...c, inventory: c.inventory.map((i) => (i.uid === target.uid ? updated : i)) };
      })
    }));
  };

  const salvageItem = (target: EquipmentItem) => {
    if (target.locked) return;
    if (target.sockets.some(Boolean) && !window.confirm('分解会同时销毁镶嵌物。确认分解？')) return;
    soundEngine.playCraft();
    const dustGain =
      target.rarity === 'legendary' || target.rarity === 'set'
        ? 28
        : target.rarity === 'rare'
          ? 9
          : target.rarity === 'magic'
            ? 4
            : 2;
    onMutateAccount((prev) => ({
      ...prev,
      currencies: { ...prev.currencies, dust: prev.currencies.dust + dustGain },
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, inventory: c.inventory.filter((x) => x.uid !== target.uid) } : c
      )
    }));
    setSelectedItem(null);
  };

  const batchSalvage = (maxRarity: 'magic' | 'rare') => {
    if (filtered || pendingSocket) return;
    if (maxRarity === 'rare' && !window.confirm('分解所有未保护的白、蓝、黄装？此操作不可撤销。')) return;
    let dustTotal = 0;
    onMutateAccount((prev) => {
      const nextChars = prev.characters.map((c) => {
        if (c.id !== char.id) return c;
        const kept: EquipmentItem[] = [];
        for (const itm of c.inventory) {
          const isGreySocketBase = itm.maxSockets >= 2;
          const canSalvage =
            !itm.locked &&
            !itm.isMapStone &&
            !isGreySocketBase &&
            !itm.sockets.some(Boolean) &&
            (itm.rarity === 'common' || itm.rarity === 'magic' || (maxRarity === 'rare' && itm.rarity === 'rare'));
          if (canSalvage) {
            dustTotal += itm.rarity === 'rare' ? 9 : itm.rarity === 'magic' ? 4 : 2;
          } else {
            kept.push(itm);
          }
        }
        return { ...c, inventory: kept };
      });
      if (dustTotal > 0) soundEngine.playCraft();
      return {
        ...prev,
        currencies: { ...prev.currencies, dust: prev.currencies.dust + dustTotal },
        characters: nextChars
      };
    });
    setSelectedItem(null);
  };

  const insertSocketIntoItem = (target: EquipmentItem, fromEquip?: EquipSlot) => {
    if (!pendingSocket) return;
    const emptyIdx = target.sockets.findIndex((s) => s === null);
    if (emptyIdx === -1 || target.maxSockets === 0) return;
    if (target.corrupted && !window.confirm('腐化装备上的镶嵌物将无法拆下，确认镶嵌？')) return;

    soundEngine.playCraft();
    const nextSockets = [...target.sockets];
    nextSockets[emptyIdx] = pendingSocket.sock;
    const evaluated = evaluateRuneword({ ...target, sockets: nextSockets });

    onMutateAccount((prev) => {
      const nextRw =
        evaluated.runewordId && !prev.discoveredRunewords.includes(evaluated.runewordId)
          ? [...prev.discoveredRunewords, evaluated.runewordId]
          : prev.discoveredRunewords;
      if (evaluated.runewordId && evaluated.runewordId !== target.runewordId) {
        soundEngine.playLegendaryDrop();
      }
      return {
        ...prev,
        discoveredRunewords: nextRw,
        characters: prev.characters.map((c) => {
          if (c.id !== char.id) return c;
          const nextBag = c.socketablesBag.filter((_, idx) => idx !== pendingSocket.index);
          if (fromEquip) {
            return { ...c, socketablesBag: nextBag, equipment: { ...c.equipment, [fromEquip]: evaluated } };
          }
          return {
            ...c,
            socketablesBag: nextBag,
            inventory: c.inventory.map((i) => (i.uid === target.uid ? evaluated : i))
          };
        })
      };
    });
    setSelectedItem({ item: evaluated, fromEquip });
    setPendingSocket(null);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="rpg-window" onClick={(e) => e.stopPropagation()}>
        <div className="window-header">
          <h2>
            英雄装备与属性面板 · {char.name} (Lv.{char.level} {CLASS_META[char.classId].name})
          </h2>
          <button className="rpg-btn" onClick={onClose}>
            关闭 [ESC]
          </button>
        </div>

        <div className="window-body">
          <div className="inv-layout">
            {/* LEFT COLUMN: 10-Slot Paper-Doll & Attributes */}
            <div className="stone-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h3>十大穿戴部位 (点击检视/卸下)</h3>
              <div className="equip-doll-grid">
                {EQUIP_SLOTS_ORDER.map(({ slot, label }) => {
                  const eq = char.equipment[slot];
                  return (
                    <div
                      key={slot}
                      className={`item-cell ${eq ? `r-${eq.rarity}` : ''}`}
                      onContextMenu={e => { e.preventDefault(); if (eq && !pendingSocket) unequipSlot(slot); }}
                      onClick={() => {
                        if (!eq) return;
                        if (pendingSocket) insertSocketIntoItem(eq, slot);
                        else setSelectedItem({ item: eq, fromEquip: slot });
                      }}
                      onDoubleClick={() => eq && unequipSlot(slot)}
                    >
                      {eq ? (
                        <>
                          <img src={eq.icon} alt={eq.name} />
                          {eq.temperLevel > 0 && (
                            <span style={{ position: 'absolute', top: 2, left: 4, fontSize: '0.66rem', color: '#ffd859', fontWeight: 700 }}>
                              +{eq.temperLevel}
                            </span>
                          )}
                          {eq.maxSockets > 0 && (
                            <div className="socket-dots">
                              {eq.sockets.map((s, idx) => (
                                <span key={idx} className={`socket-dot ${s ? 'filled' : ''}`} />
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{label}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Attribute Point Allocation & Detailed Combat Stats */}
              <div style={{ borderTop: '1px solid var(--stone-700)', paddingTop: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--gold-bright)', fontWeight: 700 }}>属性加点</span>
                  <span style={{ color: char.statPoints > 0 ? '#52f285' : 'var(--text-muted)', fontSize: '0.82rem' }}>
                    可用点数: {char.statPoints}
                  </span>
                </div>
                {(
                  [
                    ['str', '力量 (生命/近战/护甲)', stats.str],
                    ['dex', '敏捷 (攻速/暴击/闪避)', stats.dex],
                    ['int', '智力 (魔力/元素/施法)', stats.int]
                  ] as const
                ).map(([key, lbl, val]) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5, fontSize: '0.79rem' }}>
                    <span>
                      {lbl}: <strong style={{ color: '#fff2cc' }}>{val}</strong>
                    </span>
                    {char.statPoints > 0 && (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="rpg-btn" style={{ padding: '2px 7px', fontSize: '0.72rem' }} onClick={() => allocateAttr(key, 1)}>
                          +1
                        </button>
                        <button className="rpg-btn" style={{ padding: '2px 7px', fontSize: '0.72rem' }} onClick={() => allocateAttr(key, 5)}>
                          +5
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px solid var(--stone-700)', paddingTop: 8, fontSize: '0.77rem', lineHeight: 1.55 }}>
                <div>单次命中基准秒伤 (DPS): <strong style={{ color: 'var(--gold-bright)' }}>{stats.sheetDps.toLocaleString()}</strong></div>
                <div>护甲值: <strong>{stats.armor}</strong> (同级物免 {(stats.armorDR * 100).toFixed(1)}%)</div>
                <div>闪避率: {(stats.evadeChance * 100).toFixed(1)}% ｜ 格挡: {(stats.blockChance * 100).toFixed(0)}% / 法格 {(stats.spellBlock * 100).toFixed(0)}%</div>
                <div>暴击率: {(stats.critChance * 100).toFixed(1)}% ｜ 暴击伤害: {(stats.critMult * 100).toFixed(0)}%</div>
                <div>
                  抗性(上限{stats.maxResCap}%):{' '}
                  <span style={{ color: '#ff7659' }}>火{stats.fireRes}%</span> /{' '}
                  <span style={{ color: '#6bd8ff' }}>冰{stats.coldRes}%</span> /{' '}
                  <span style={{ color: '#ffe45e' }}>电{stats.lightRes}%</span> /{' '}
                  <span style={{ color: '#d080ff' }}>混{stats.chaosRes}%</span>
                </div>
                <div>装备寻宝率 (MF): <strong style={{ color: '#ffe066' }}>+{stats.magicFind}%</strong> ｜ 符文寻获: +{stats.runeFind}%</div>
              </div>
            </div>

            {/* CENTER COLUMN: 40-Slot Backpack + Runes/Gems Socketables + Currencies */}
            <div className="stone-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <h3 style={{ margin:0 }}>装备行囊 ({char.inventory.length}/{BAG_CAPACITY})</h3>
            <button className="menu-btn" onClick={organize}>一键整理</button>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button disabled={filtered || !!pendingSocket} className="rpg-btn" style={{ padding: '4px 9px', fontSize: '0.75rem' }} onClick={() => batchSalvage('magic')}>
                    批量分解白/蓝装 (保留多孔底材和镶嵌装)
                  </button>
                  <button disabled={filtered || !!pendingSocket} className="rpg-btn" style={{ padding: '4px 9px', fontSize: '0.75rem' }} onClick={() => batchSalvage('rare')}>
                    批量分解含黄装
                  </button>
                </div>
              </div>

          <div className="bag-controls">
            <label>查找 <input value={query} placeholder="装备名称" onChange={e=>setQuery(e.target.value)} /></label>
            <select aria-label="筛选装备" value={bagTab} onChange={e=>setBagTab(e.target.value)}>
              {['全部','珍品','有孔','锁定','地图石'].map(t=><option key={t}>{t}</option>)}
            </select>
            {filtered && <button className="menu-btn" onClick={()=>{setQuery('');setBagTab('全部');}}>清除</button>}
          </div>
          <div className="bag-info" role="status">
            {filtered ? '筛选中 · 找到 '+bag.length+' 件 · 已暂停批量分解' : '剩余 '+Math.max(0,BAG_CAPACITY-char.inventory.length)+' 格 · 符文袋独立计数 · 共享仓库 '+account.sharedStash.length+'/'+STASH_CAPACITY}
            {notice && <div>{notice}</div>}
            {char.trainingStep === 4 && <div>守望者 · 双击手套即可穿戴</div>}
          </div>
              {pendingSocket && (
                <div style={{ background: 'rgba(255, 160, 50, 0.16)', border: '1px solid #ffa33b', padding: '6px 10px', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>★ 请点击左侧穿戴或下方背包中带空凹槽的装备，将【{pendingSocket.sock.name}】镶嵌进去！</span>
                  <button className="rpg-btn" style={{ padding: '2px 8px', fontSize: '0.73rem' }} onClick={() => setPendingSocket(null)}>
                    取消
                  </button>
                </div>
              )}

              <div className="bag-grid">
                {Array.from({ length: filtered ? bag.length : Math.max(BAG_CAPACITY,bag.length) }).map((_, idx) => {
                  const itm = bag[idx];
                  return (
                    <div
                      key={itm?.uid ?? `empty_${idx}`}
                      className={`item-cell ${itm ? `r-${itm.rarity}` : ''}`}
                    onContextMenu={e => { e.preventDefault(); if (itm && !pendingSocket) equipFromBag(itm); }}
                      onClick={() => {
                        if (!itm) return;
                        if (pendingSocket) insertSocketIntoItem(itm);
                        else setSelectedItem({ item: itm });
                      }}
                      onDoubleClick={() => itm && !pendingSocket && equipFromBag(itm)}
                    >
                      {itm && (
                        <>
                          <img src={itm.icon} alt={itm.name} />
                          {itm.locked && (
                            <span style={{ position: 'absolute', top: 1, right: 2, fontSize: '0.62rem' }}>🔒</span>
                          )}
                          {itm.isMapStone && (
                            <span style={{ position: 'absolute', top: 1, left: 3, fontSize: '0.64rem', color: '#e18cff', fontWeight: 700 }}>
                              T{itm.mapTier}
                            </span>
                          )}
                          {itm.maxSockets > 0 && (
                            <div className="socket-dots">
                              {itm.sockets.map((s, sIdx) => (
                                <span key={sIdx} className={`socket-dot ${s ? 'filled' : ''}`} />
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Runes & Gems Pouch */}
              <div style={{ borderTop: '1px solid var(--stone-700)', paddingTop: 10 }}>
                <h3 style={{ fontSize: '0.92rem', marginBottom: 6 }}>
                  符文与宝石袋 ({char.socketablesBag.length}) — 点击选择后可镶嵌进有孔装备
                </h3>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', maxHeight: 112, overflowY: 'auto' }}>
                  {char.socketablesBag.length === 0 && (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      击败精英与首领将掉落 #01~#24 深渊符文与皇家宝石。按顺序镶嵌进灰色多孔底材即可激活逆天【符文之语】！
                    </span>
                  )}
                  {char.socketablesBag.map((sk, idx) => (
                    <div
                      key={`${sk.id}_${idx}`}
                      onClick={() => setPendingSocket({ index: idx, sock: sk })}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        background: pendingSocket?.index === idx ? 'hsl(34, 48%, 24%)' : 'var(--stone-800)',
                        border: `1px solid ${pendingSocket?.index === idx ? 'var(--gold-bright)' : 'var(--stone-700)'}`,
                        padding: '3px 8px',
                        fontSize: '0.75rem',
                        cursor: 'pointer'
                      }}
                    >
                      <img src={sk.icon} alt={sk.name} style={{ width: 20, height: 20 }} />
                      <span>{sk.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Currency Pouch Strip */}
              <div style={{ borderTop: '1px solid var(--stone-700)', paddingTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.76rem' }}>
                <span style={{ color: '#ffd859', fontWeight: 700 }}>金币: {char.gold.toLocaleString()}</span>
                {Object.values(CURRENCY_DEFS).map((c) => (
                  <span key={c.id} style={{ color: c.color }} title={c.desc}>
                    {c.name}: <strong>{account.currencies[c.id] ?? 0}</strong>
                  </span>
                ))}
              </div>
            </div>

            {/* RIGHT COLUMN: Selected Item Detailed Tooltip & Action Bar */}
            <div className="stone-box" style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto' }}>
              <h3>装备检视与操作</h3>
              {selectedItem ? (
                <>
                  <ItemTooltip
                    item={selectedItem.item}
                    char={char}
                    difficulty={difficulty}
                    isEquipped={Boolean(selectedItem.fromEquip)}
                  />
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    {selectedItem.fromEquip ? (
                      <button className="rpg-btn" onClick={() => unequipSlot(selectedItem.fromEquip!)}>
                        卸下至背包
                      </button>
                    ) : selectedItem.item.isMapStone ? (
                      <button className="rpg-btn primary" onClick={() => equipFromBag(selectedItem.item)}>
                        开启异界秘境传送门
                      </button>
                    ) : (
                      <button
                        className="rpg-btn primary"
                        disabled={char.level < selectedItem.item.reqLvl}
                        onClick={() => equipFromBag(selectedItem.item)}
                      >
                        {char.level < selectedItem.item.reqLvl ? `等级不足 (需Lv.${selectedItem.item.reqLvl})` : '穿戴装备'}
                      </button>
                    )}

                    <button className="rpg-btn" onClick={() => toggleLockItem(selectedItem.item, selectedItem.fromEquip)}>
                      {selectedItem.item.locked ? '解锁' : '🔒锁定防分解'}
                    </button>

                    {!selectedItem.fromEquip && !selectedItem.item.locked && (
                      <button className="rpg-btn danger" onClick={() => salvageItem(selectedItem.item)}>
                        分解为魔尘
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  点击任意穿戴部位或背包装备查看完整分阶词缀（T7~T0）、数值浮动区间以及与当前装备的 DPS / 有效生命对比。<br />
                  <br />
                  • <strong>双击</strong>背包装备可快速穿戴。<br />
                  • 保留<strong>2~6孔灰色普通底材</strong>可在主城合成30组强力【符文之语】。
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
