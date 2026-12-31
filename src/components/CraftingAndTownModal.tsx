import { BAG_CAPACITY, STASH_CAPACITY } from '../engine/adventure';
import React, { useState } from 'react';
import {
  ALL_RUNES,
  applyCurrencyCraft,
  CURRENCY_DEFS,
  evaluateRuneword,
  formatStatLine,
  generateEquipment,
  generateMapStone,
  RUNEWORDS,
  UNIQUE_ITEMS
} from '../data/affixesAndLoot';
import { getActInfo } from '../engine/dungeonGen';
import { soundEngine } from '../engine/audio';
import { NpcPanelKind } from '../engine/combatEngine';
import {
  AccountSaveState,
  CharacterSave,
  CurrencyId,
  DifficultyId,
  EquipSlot,
  EquipmentItem,
  StatKey
} from '../types/game';
import { ItemTooltip } from './ItemTooltip';

interface Props {
  initialTab: NpcPanelKind;
  account: AccountSaveState;
  char: CharacterSave;
  currentDifficulty: DifficultyId;
  onMutateAccount: (mutator: (prev: AccountSaveState) => AccountSaveState) => void;
  onTravelCampaign: (diff: DifficultyId, globalFloor: number) => void;
  onLaunchAtlasMap: (mapItem: EquipmentItem) => void;
  onLaunchPinnacleBoss: () => void;
  onClose: () => void;
}

const GAMBLE_SLOTS: { slot: EquipSlot; label: string; costBase: number }[] = [
  { slot: 'mainHand', label: '神秘武器盲盒', costBase: 260 },
  { slot: 'offHand', label: '神秘副手盲盒', costBase: 210 },
  { slot: 'armor', label: '神秘胸甲盲盒', costBase: 230 },
  { slot: 'helm', label: '神秘头盔盲盒', costBase: 190 },
  { slot: 'gloves', label: '神秘护手盲盒', costBase: 170 },
  { slot: 'boots', label: '神秘战靴盲盒', costBase: 170 },
  { slot: 'belt', label: '神秘腰带盲盒', costBase: 170 },
  { slot: 'amulet', label: '神秘护符盲盒', costBase: 280 },
  { slot: 'ringLeft', label: '神秘戒指盲盒', costBase: 240 }
];

export const CraftingAndTownModal: React.FC<Props> = ({
  initialTab,
  account,
  char,
  currentDifficulty,
  onMutateAccount,
  onTravelCampaign,
  onLaunchAtlasMap,
  onLaunchPinnacleBoss,
  onClose
}) => {
  const [tab, setTab] = useState<NpcPanelKind>(initialTab);
  const [craftTargetUid, setCraftTargetUid] = useState<string>('');
  const [craftLog, setCraftLog] = useState<string>('选择一件穿戴中或背包中的装备，即可使用铁匠淬炼或七大工艺通货进行深度打造。');
  const [selectedDiff, setSelectedDiff] = useState<DifficultyId>(currentDifficulty);

  // Gather all craftable items (Equipped + Inventory)
  const allCharItems: { item: EquipmentItem; fromSlot?: EquipSlot }[] = [
    ...Object.entries(char.equipment)
      .filter(([, eq]) => Boolean(eq))
      .map(([slot, eq]) => ({ item: eq!, fromSlot: slot as EquipSlot })),
    ...char.inventory.map((item) => ({ item }))
  ];

  const activeCraftEntry = allCharItems.find((x) => x.item.uid === craftTargetUid) ?? allCharItems[0] ?? null;

  const updateItemInChar = (updated: EquipmentItem, fromSlot?: EquipSlot, extraMutate?: (prev: AccountSaveState) => AccountSaveState) => {
    onMutateAccount((prev) => {
      const base = extraMutate ? extraMutate(prev) : prev;
      return {
        ...base,
        characters: base.characters.map((c) => {
          if (c.id !== char.id) return c;
          if (fromSlot) {
            return { ...c, equipment: { ...c.equipment, [fromSlot]: updated } };
          }
          return { ...c, inventory: c.inventory.map((i) => (i.uid === updated.uid ? updated : i)) };
        })
      };
    });
  };

  const handleTemper = () => {
    if (!activeCraftEntry) return;
    const { item, fromSlot } = activeCraftEntry;
    if ((!item.baseArmor && !item.baseWeaponMin) || item.corrupted || item.isMapStone || item.temperLevel >= 15) return;
    const dustCost = 8 + item.temperLevel * 7;
    const goldCost = 80 + item.temperLevel * 120;
    if (account.currencies.dust < dustCost || char.gold < goldCost) {
      setCraftLog(`材料不足！淬炼 +${item.temperLevel + 1} 需要 ${dustCost} 奥术魔尘 与 ${goldCost} 金币。`);
      return;
    }
    soundEngine.playCraft();
    const nextItem = { ...item, temperLevel: item.temperLevel + 1 };
    updateItemInChar(nextItem, fromSlot, (prev) => ({
      ...prev,
      currencies: { ...prev.currencies, dust: prev.currencies.dust - dustCost },
      characters: prev.characters.map((c) => (c.id === char.id ? { ...c, gold: c.gold - goldCost } : c))
    }));
    setCraftLog(`★ 铁匠淬炼成功！【${item.name}】已强化至 +${nextItem.temperLevel}（基础攻防累计 +${nextItem.temperLevel * 7}%）！`);
  };

  const handleToggleAffixLock = (affixId: string) => {
    if (!activeCraftEntry) return;
    const { item, fromSlot } = activeCraftEntry;
    if (item.corrupted) return;
    const nextAffixes = item.affixes.map((a) => {
      if (a.affixId === affixId) return { ...a, locked: !a.locked };
      return { ...a, locked: false }; // Allow locking at most 1 core affix!
    });
    updateItemInChar({ ...item, affixes: nextAffixes }, fromSlot);
    setCraftLog('已切换词缀锁定状态（使用混沌石重铸黄装时，锁定的1条核心词缀将额外消耗 15 魔尘并100%保留！）。');
  };

  const handleApplyOrb = (cid: CurrencyId) => {
    if (!activeCraftEntry) return;
    const { item, fromSlot } = activeCraftEntry;
    const have = account.currencies[cid] ?? 0;
    const hasLocked = cid === 'chaos' && item.affixes.some((a) => a.locked);
    if (have <= 0) {
      setCraftLog(`你没有足够的【${CURRENCY_DEFS[cid].name}】！地牢精英与首领会掉落各类打造通货。`);
      return;
    }
    if (hasLocked && account.currencies.dust < 15) {
      setCraftLog('锁词混沌重铸需要额外消耗 15 点【奥术魔尘】！');
      return;
    }
    const res = applyCurrencyCraft(item, cid);
    setCraftLog(res.msg);
    if (!res.ok) return;
    soundEngine.playCraft();
    updateItemInChar(res.item, fromSlot, (prev) => ({
      ...prev,
      currencies: {
        ...prev.currencies,
        [cid]: prev.currencies[cid] - 1,
        dust: prev.currencies.dust - (hasLocked ? 15 : 0)
      }
    }));
  };

  const handleUnsocketAll = () => {
    if (!activeCraftEntry) return;
    const { item, fromSlot } = activeCraftEntry;
    if (item.corrupted) {
      setCraftLog('腐化装备无法拆卸符文与宝石！');
      return;
    }
    const extracted = item.sockets.filter((s): s is NonNullable<typeof s> => s !== null);
    if (extracted.length === 0) return;
    soundEngine.playCraft();
    const cleaned = evaluateRuneword({ ...item, sockets: Array(item.maxSockets).fill(null) });
    updateItemInChar(cleaned, fromSlot, (prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, socketablesBag: [...c.socketablesBag, ...extracted] } : c
      )
    }));
    setCraftLog(`成功无损拆下 ${extracted.length} 颗镶嵌物并退回符文袋！`);
  };

  const handleGamble = (slot: EquipSlot, cost: number) => {
    if (char.gold < cost) {
      setCraftLog('金币不足！');
      return;
    }
    if (char.inventory.length >= BAG_CAPACITY) {
      setCraftLog('背包已满 (40/40)，请先清理或分解装备！');
      return;
    }
    // Gambler has generous chance for Rare, plus exciting jackpots for Set / Unique Legendary!
    const roll = Math.random();
    const rarity = roll < 0.045 ? 'legendary' : roll < 0.11 && char.level >= 12 ? 'set' : roll < 0.58 ? 'rare' : 'magic';
    const gambled = generateEquipment({
      iLvl: char.level + 2,
      classId: char.classId,
      magicFind: 80,
      forceRarity: rarity,
      forceSlot: slot
    });
    if (gambled.rarity === 'legendary' || gambled.rarity === 'set') soundEngine.playLegendaryDrop();
    else soundEngine.playCoin();

    onMutateAccount((prev) => ({
      ...prev,
      discoveredUniques:
        gambled.uniqueId && !prev.discoveredUniques.includes(gambled.uniqueId)
          ? [...prev.discoveredUniques, gambled.uniqueId]
          : prev.discoveredUniques,
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, gold: c.gold - cost, inventory: [...c.inventory, gambled] } : c
      )
    }));
    setCraftLog(`🎲 盲盒开启！获得【${gambled.name}】(${gambled.rarity.toUpperCase()})！`);
  };

  const depositToStash = (item: EquipmentItem) => {
    if (account.sharedStash.length >= STASH_CAPACITY) { setCraftLog('共享仓库已满，请先取出物品。'); return; }
    setCraftLog('已存入仓库 · '+item.name);
    soundEngine.playCoin();
    onMutateAccount((prev) => ({
      ...prev,
      sharedStash: [...prev.sharedStash, item],
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, inventory: c.inventory.filter((x) => x.uid !== item.uid) } : c
      )
    }));
  };

  const withdrawFromStash = (item: EquipmentItem) => {
    if (char.inventory.length >= BAG_CAPACITY) { setCraftLog('装备行囊已满，请先存入物品。'); return; }
    setCraftLog('已取出 · '+item.name);
    soundEngine.playCoin();
    onMutateAccount((prev) => ({
      ...prev,
      sharedStash: prev.sharedStash.filter((x) => x.uid !== item.uid),
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, inventory: [...c.inventory, item] } : c
      )
    }));
  };

  const buyAtlasMap = (tier: number) => {
    const cost = 800 + tier * 450;
    if (tier > char.highestAtlasTier || char.gold < cost || char.inventory.length >= BAG_CAPACITY) return;
    soundEngine.playCraft();
    const stone = generateMapStone(tier);
    onMutateAccount((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === char.id ? { ...c, gold: c.gold - cost, inventory: [...c.inventory, stone] } : c
      )
    }));
  };

  const hasAll4Keys =
    account.apostleKeys.famine > 0 &&
    account.apostleKeys.pestilence > 0 &&
    account.apostleKeys.war > 0 &&
    account.apostleKeys.death > 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="rpg-window" onClick={(e) => e.stopPropagation()}>
        <div className="window-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h2>灰烬营地枢纽</h2>
            <div className="window-tabs">
              <button className={`tab-btn ${tab === 'waypoint' ? 'active' : ''}`} onClick={() => setTab('waypoint')}>
                深渊传送 & 异界舆图
              </button>
              <button className={`tab-btn ${tab === 'blacksmith' ? 'active' : ''}`} onClick={() => setTab('blacksmith')}>
                铁匠淬炼 & 七大通货
              </button>
              <button className={`tab-btn ${tab === 'runemaster' ? 'active' : ''}`} onClick={() => setTab('runemaster')}>
                30组符文之语秘典
              </button>
              <button className={`tab-btn ${tab === 'gambler' ? 'active' : ''}`} onClick={() => setTab('gambler')}>
                黑市赌博商
              </button>
              <button className={`tab-btn ${tab === 'stash' ? 'active' : ''}`} onClick={() => setTab('stash')}>
                共享仓库 & 传奇图鉴
              </button>
            </div>
          </div>
          <button className="rpg-btn" onClick={onClose}>
            关闭 [ESC]
          </button>
        </div>

        <div className="window-body">
          {/* ==================== TAB 1: WAYPOINT & ABYSSAL ATLAS ==================== */}
          {tab === 'waypoint' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: 18 }}>
              <div className="stone-box">
                <h3>三周目 75 层主线地下城传送阵</h3>
                <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                  {(
                    [
                      ['normal', '一周目：普通 (Lv.1~32)'],
                      ['nightmare', '二周目：噩梦 (Lv.33~62 | 抗性-30%)'],
                      ['hell', '三周目：地狱 (Lv.63~85 | 抗性-60%)']
                    ] as const
                  ).map(([dId, lbl]) => {
                    const unlocked = char.unlockedFloorByDiff[dId] > 0;
                    return (
                      <button
                        key={dId}
                        className={`tab-btn ${selectedDiff === dId ? 'active' : ''}`}
                        disabled={!unlocked}
                        onClick={() => setSelectedDiff(dId)}
                      >
                        {unlocked ? lbl : `🔒 ${lbl}`}
                      </button>
                    );
                  })}
                </div>

                {[1, 2, 3, 4, 5].map((act) => {
                  const firstFloor = (act - 1) * 5 + 1;
                  const actMeta = getActInfo(firstFloor);
                  const maxUnlocked = char.unlockedFloorByDiff[selectedDiff] ?? 0;
                  return (
                    <div key={act} style={{ marginBottom: 12, borderBottom: '1px solid var(--stone-800)', paddingBottom: 10 }}>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--gold-bright)', marginBottom: 6 }}>
                        {actMeta.actName} — 守关首领：【{actMeta.bossName}】
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                        {[0, 1, 2, 3, 4].map((offset) => {
                          const gf = firstFloor + offset;
                          const canGo = gf <= maxUnlocked;
                          return (
                            <button
                              key={gf}
                              className={`rpg-btn ${offset === 4 && canGo ? 'primary' : ''}`}
                              disabled={!canGo}
                              onClick={() => onTravelCampaign(selectedDiff, gf)}
                              style={{ padding: '7px 4px', fontSize: '0.78rem' }}
                            >
                              第 {gf} 层 {offset === 4 ? '👑' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right: Endgame T1~T16 Abyssal Atlas + Lv.100 Uber Azathoth */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="stone-box">
                  <h3>终局异界深渊舆图仪 (T1 ~ T16 词缀秘境)</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 10 }}>
                    达到 <strong>Lv.60+</strong> 或通关地狱主线后，可在此消耗或购买【异界秘境符石】（T13~T16 秘境由<strong>深渊四使徒</strong>镇守，击败掉落原初神钥！你也可以在铁匠台用<strong>混沌石</strong>洗练更高掉率的地图词缀）。
                  </div>

                  {/* Maps currently in Inventory */}
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#e396ff', marginBottom: 6 }}>
                      行囊中的秘境符石：
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 165, overflowY: 'auto' }}>
                      {char.inventory.filter((i) => i.isMapStone).length === 0 && (
                        <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                        通关地狱第 25 层后解锁 T1。击败各阶首领，逐阶解锁更高阶符石。
                        </div>
                      )}
                      {char.inventory
                        .filter((i) => i.isMapStone)
                        .map((mp) => (
                          <div
                            key={mp.uid}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              background: 'var(--stone-800)',
                              border: '1px solid #754299',
                              padding: '6px 10px',
                              fontSize: '0.78rem'
                            }}
                          >
                            <div>
                              <div style={{ color: '#e8a8ff', fontWeight: 700 }}>{mp.name}</div>
                              <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>{mp.uniquePowerText}</div>
                            </div>
                            <button className="rpg-btn primary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} disabled={!mp.mapTier || mp.mapTier > char.highestAtlasTier} onClick={() => onLaunchAtlasMap(mp)}>
                            {(mp.mapTier ?? 1) > char.highestAtlasTier ? '阶位未解锁' : '开启裂隙'}
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>


                  <div style={{ borderTop: '1px solid var(--stone-700)', paddingTop: 8 }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--gold-bright)', marginBottom: 6 }}>
                      舆图官符石补给 (当前金币: {char.gold.toLocaleString()}):
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {Array.from({ length: 16 }, (_, i) => i + 1).map((t) => {
                      const allowed = char.highestAtlasTier >= t && char.inventory.length < BAG_CAPACITY;
                        const cost = 800 + t * 450;
                        return (
                          <button
                            key={t}
                            className="rpg-btn"
                            disabled={!allowed || char.gold < cost}
                            onClick={() => buyAtlasMap(t)}
                            style={{ padding: '5px 8px', fontSize: '0.74rem' }}
                          >
                            购入 T{t} 符石 ({cost}G)
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Lv.100 True Final Pinnacle Boss Altar */}
                <div className="stone-box" style={{ borderColor: hasAll4Keys ? '#ff4dff' : 'var(--bronze-dim)' }}>
                  <h3 style={{ color: '#ff80ff' }}>★ 终极神域：原初虚空王座 (Lv.100 真通关决战)</h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                    在 T13~T16 异界秘境中狩猎四大深渊使徒，集齐 4 枚神钥即可开启第 100 级终极神域挑战【阿撒托斯】！
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 12, textAlign: 'center', fontSize: '0.76rem' }}>
                    {(
                      [
                        ['famine', '饥荒之钥'],
                        ['pestilence', '瘟疫之钥'],
                        ['war', '战争之钥'],
                        ['death', '死亡之钥']
                      ] as const
                    ).map(([k, lbl]) => (
                      <div key={k} style={{ background: 'var(--stone-950)', border: '1px solid var(--stone-700)', padding: '6px 4px' }}>
                        <div style={{ color: account.apostleKeys[k] > 0 ? '#52f285' : 'var(--text-muted)', fontWeight: 700 }}>{lbl}</div>
                        <div>× {account.apostleKeys[k]}</div>
                      </div>
                    ))}
                  </div>
                  <button
                    className="rpg-btn primary"
                    style={{ width: '100%' }}
                    disabled={!hasAll4Keys || char.highestAtlasTier < 16}
                    onClick={onLaunchPinnacleBoss}
                  >
                    {char.highestAtlasTier < 16 ? '需先解锁 T16' : hasAll4Keys ? '★ 献祭四使徒神钥 · 开启 Lv.100 真神决战 ★' : '需集齐全部 4 枚深渊使徒神钥'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: BLACKSMITH & 7 CURRENCIES CRAFTING BENCH ==================== */}
          {tab === 'blacksmith' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 18 }}>
              <div className="stone-box">
                <h3>选择待打造装备 (穿戴中 + 行囊)</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, maxHeight: 340, overflowY: 'auto', marginBottom: 12 }}>
                  {allCharItems.map(({ item, fromSlot }) => (
                    <div
                      key={item.uid}
                      className={`item-cell r-${item.rarity}`}
                      style={{ outline: activeCraftEntry?.item.uid === item.uid ? '2px solid #fff' : 'none' }}
                      onClick={() => setCraftTargetUid(item.uid)}
                    >
                      <img src={item.icon} alt={item.name} />
                      {fromSlot && (
                        <span style={{ position: 'absolute', bottom: 1, left: 3, fontSize: '0.58rem', color: '#7dff9e' }}>穿</span>
                      )}
                      {item.temperLevel > 0 && (
                        <span style={{ position: 'absolute', top: 1, left: 3, fontSize: '0.62rem', color: '#ffd859' }}>
                          +{item.temperLevel}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div style={{ background: 'var(--stone-950)', border: '1px solid var(--bronze-dim)', padding: 10, fontSize: '0.82rem', color: '#ffd98c' }}>
                  ⚒ 铁匠日志：{craftLog}
                </div>
              </div>

              <div className="stone-box" style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflowY: 'auto' }}>
                {activeCraftEntry ? (
                  <>
                    <ItemTooltip
                      item={activeCraftEntry.item}
                      char={char}
                      difficulty={currentDifficulty}
                      isEquipped={Boolean(activeCraftEntry.fromSlot)}
                      onToggleLockAffix={handleToggleAffixLock}
                    />
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      提示：直接<strong>点击上方卡片中的某条词缀</strong>可将其设为🔒锁定（配合混沌石即可实现“锁1条核心词缀洗其余词条”！）。
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        className="rpg-btn primary"
                        disabled={(!activeCraftEntry.item.baseArmor && !activeCraftEntry.item.baseWeaponMin) || activeCraftEntry.item.corrupted || activeCraftEntry.item.isMapStone || activeCraftEntry.item.temperLevel >= 15}
                        onClick={handleTemper}
                      >
                        铁匠淬炼 +{activeCraftEntry.item.temperLevel + 1} ({8 + activeCraftEntry.item.temperLevel * 7}魔尘 +{' '}
                        {80 + activeCraftEntry.item.temperLevel * 120}金币)
                      </button>
                      {activeCraftEntry.item.sockets.some(Boolean) && (
                        <button className="rpg-btn" onClick={handleUnsocketAll}>
                          无损拔除镶嵌物
                        </button>
                      )}
                    </div>

                    <div style={{ borderTop: '1px solid var(--stone-700)', paddingTop: 10 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--gold-bright)', marginBottom: 8 }}>
                        七大工艺打造通货 (点击直接施放于当前装备)：
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 7 }}>
                        {(['transmute', 'augment', 'regal', 'chaos', 'exalt', 'divine', 'vaal'] as CurrencyId[]).map((cid) => {
                          const cDef = CURRENCY_DEFS[cid];
                          const count = account.currencies[cid] ?? 0;
                          return (
                            <button
                              key={cid}
                              className={`rpg-btn ${cid === 'vaal' ? 'danger' : ''}`}
                              onClick={() => handleApplyOrb(cid)}
                              title={cDef.desc}
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px' }}
                            >
                              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <img src={cDef.icon} alt={cDef.name} style={{ width: 20, height: 20 }} />
                                <span style={{ color: cDef.color }}>{cDef.name}</span>
                              </span>
                              <span>×{count}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <div>暂无可打造装备</div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 3: 30 RUNEWORD CODEX ==================== */}
          {tab === 'runemaster' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 18 }}>
              <div className="stone-box" style={{ maxHeight: 610, overflowY: 'auto' }}>
                <h3>太古符文之语秘典 (共 30 组传奇配方)</h3>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                  合成铁律：必须是<strong>【普通白色/灰色多孔底材】</strong>（孔数恰好等于符文数，蓝/黄/暗金装无效！），在背包中按精确顺序依次镶嵌符文即可瞬间觉醒！
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {RUNEWORDS.map((rw) => (
                    <div key={rw.id} style={{ background: 'var(--stone-950)', border: '1px solid var(--stone-700)', padding: '9px 12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--rarity-runeword)' }}>
                        <span>{rw.name}</span>
                        <span style={{ fontSize: '0.76rem', color: '#e6d3a8' }}>
                          {rw.runes.length}孔 [{rw.allowedSlots.join('/')}] · 顺序:{' '}
                          {rw.runes.map((n) => `#${String(n).padStart(2, '0')}`).join(' ➔ ')}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#8ac6ff', marginTop: 4 }}>
                        {Object.entries(rw.bonuses)
                          .map(([st, val]) => formatStatLine(st as StatKey, val ?? 0))
                          .join(' ｜ ')}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>{rw.lore}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="stone-box" style={{ maxHeight: 610, overflowY: 'auto' }}>
                <h3>24 号深渊符文图鉴 (#01 ~ #24)</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                  {ALL_RUNES.map((r) => {
                    const owned = char.socketablesBag.filter((s) => s.id === r.id).length;
                    return (
                      <div
                        key={r.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 8px',
                          background: owned > 0 ? 'hsl(32, 26%, 16%)' : 'var(--stone-950)',
                          border: `1px solid ${owned > 0 ? 'var(--gold-warm)' : 'var(--stone-800)'}`
                        }}
                      >
                        <img src={r.icon} alt={r.name} style={{ width: 24, height: 24 }} />
                        <div style={{ fontSize: '0.74rem' }}>
                          <div style={{ fontWeight: 700, color: owned > 0 ? '#ffd875' : 'var(--text-main)' }}>
                            {r.name} {owned > 0 ? `(拥有×${owned})` : ''}
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.69rem' }}>{formatStatLine(r.stat, r.value)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: GAMBLER ==================== */}
          {tab === 'gambler' && (
            <div className="stone-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>黑市商人·基德 — 未知装备金币盲盒赌博</h3>
                <span style={{ color: '#ffd859', fontWeight: 800 }}>当前持有金币: {char.gold.toLocaleString()} G</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                所有盲盒物品等级自动随你当前角色等级动态提升（当前产出 iLvl {char.level + 2}），有概率直接赌出<strong>极品6词缀黄装、职业绿套装甚至暗金传奇</strong>！
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
                {GAMBLE_SLOTS.map((g) => {
                  const price = Math.round(g.costBase * (1 + char.level * 0.45));
                  return (
                    <div key={g.slot} style={{ background: 'var(--stone-950)', border: '1px solid var(--stone-700)', padding: 14, textAlign: 'center' }}>
                      <div style={{ fontWeight: 700, color: 'var(--gold-bright)', marginBottom: 6 }}>{g.label}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>价格: {price.toLocaleString()} 金币</div>
                      <button className="rpg-btn primary" disabled={char.gold < price} onClick={() => handleGamble(g.slot, price)}>
                        抽取盲盒
                      </button>
                    </div>
                  );
                })}
              </div>
              <div style={{ background: 'var(--stone-950)', border: '1px solid var(--bronze-dim)', padding: 10, fontSize: '0.84rem', color: '#ffd98c' }}>
                {craftLog}
              </div>
            </div>
          )}

          {/* ==================== TAB 5: SHARED STASH & 60 UNIQUE CODEX ==================== */}
          {tab === 'stash' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
              <div className="stone-box">
                <h3>跨角色共享储物箱 ({account.sharedStash.length}/{STASH_CAPACITY}) — 点击取出至当前背包</h3>
                <p className="bag-info" role="status">{craftLog}</p>
                <div className="bag-grid" style={{ marginBottom: 16 }}>
                  {account.sharedStash.map((itm) => (
                    <div key={itm.uid} className={`item-cell r-${itm.rarity}`} title={itm.name} onClick={() => withdrawFromStash(itm)}>
                      <img src={itm.icon} alt={itm.name} />
                    </div>
                  ))}
                </div>

                <h3>当前角色背包 ({char.inventory.length}/{BAG_CAPACITY}) — 点击存入共享仓库</h3>
                <div className="bag-grid">
                  {char.inventory.map((itm) => (
                    <div key={itm.uid} className={`item-cell r-${itm.rarity}`} title={itm.name} onClick={() => depositToStash(itm)}>
                      <img src={itm.icon} alt={itm.name} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="stone-box" style={{ maxHeight: 610, overflowY: 'auto' }}>
                <h3>
                  暗金传奇收藏圣殿 (已点亮 {account.discoveredUniques.length} / {UNIQUE_ITEMS.length})
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 7 }}>
                  {UNIQUE_ITEMS.map((u) => {
                    const found = account.discoveredUniques.includes(u.id);
                    return (
                      <div
                        key={u.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '7px 9px',
                          background: found ? 'rgba(230, 120, 35, 0.14)' : 'var(--stone-950)',
                          border: `1px solid ${found ? 'var(--rarity-legendary)' : 'var(--stone-800)'}`,
                          opacity: found ? 1 : 0.48
                        }}
                      >
                        <img src={u.icon} alt={u.name} style={{ width: 28, height: 28 }} />
                        <div style={{ fontSize: '0.74rem' }}>
                          <div style={{ fontWeight: 700, color: found ? 'var(--rarity-legendary)' : 'var(--text-muted)' }}>
                            {found ? u.name : `??? (iLvl ${u.minILvl}+)`}
                          </div>
                          {found && <div style={{ fontSize: '0.68rem', color: '#e6cda8' }}>{u.powerText}</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
