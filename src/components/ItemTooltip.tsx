import {compareFit} from '../engine/fitting';
import {schoolOf} from '../engine/schools';
import { category, styles } from '../engine/weapons';
import React from 'react';
import { formatStatLine, ITEM_SETS } from '../data/affixesAndLoot';
import { compareEquipDelta } from '../engine/statsCalc';
import { CharacterSave, DifficultyId, EquipSlot, EquipmentItem } from '../types/game';

const SLOT_NAMES: Record<EquipSlot, string> = {
  mainHand: '主手武器',
  offHand: '副手装备',
  helm: '头部护甲',
  armor: '胸甲战衣',
  belt: '腰带',
  gloves: '护手',
  boots: '战靴',
  amulet: '护身符',
  ringLeft: '左戒指',
  ringRight: '右戒指'
};

const RARITY_LABELS: Record<EquipmentItem['rarity'], { label: string; color: string }> = {
  common: { label: '普通底材', color: 'var(--rarity-common)' },
  magic: { label: '魔法装备', color: 'var(--rarity-magic)' },
  rare: { label: '稀有黄装', color: 'var(--rarity-rare)' },
  set: { label: '职业套装', color: 'var(--rarity-set)' },
  legendary: { label: '暗金传奇', color: 'var(--rarity-legendary)' },
  runeword: { label: '太古符文之语', color: 'var(--rarity-runeword)' }
};

interface Props {
  item: EquipmentItem;
  char: CharacterSave;
  difficulty: DifficultyId;
  isEquipped?: boolean;
  onToggleLockAffix?: (affixId: string) => void;
}

export const ItemTooltip: React.FC<Props> = ({ item, char, difficulty, isEquipped, onToggleLockAffix }) => {
  if (item.corrupted || item.rarity === 'runeword') onToggleLockAffix = undefined;
  const rMeta = RARITY_LABELS[item.rarity];
  const fitting=React.useMemo(()=>isEquipped?undefined:compareFit(char,item,difficulty),[char,item,isEquipped,difficulty]);
  const temperMult = 1 + item.temperLevel * 0.07;
  const delta = !isEquipped && !item.isMapStone ? compareEquipDelta(char, difficulty, item) : null;
  const setDef = item.setId ? ITEM_SETS.find((s) => s.id === item.setId) : null;
  const equippedSetCount = item.setId
    ? Object.values(char.equipment).filter((eq) => eq?.setId === item.setId).length
    : 0;

  return (
    <div className="tooltip-card" style={{ borderColor: rMeta.color }}>
      <div className="tooltip-header" style={{ color: rMeta.color }}>
        <div style={{ fontSize: '0.96rem', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <span>
            {item.name} {item.temperLevel > 0 ? `+${item.temperLevel}` : ''}
          </span>
          {item.locked && <span style={{ color: '#ffd95e' }}>🔒已锁</span>}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
          {item.isMapStone
            ? `异界秘境阶位 T${item.mapTier} · 怪物等级 Lv.${item.iLvl}`
            : `${rMeta.label} · ${SLOT_NAMES[item.slot]} · 物品等级 iLvl ${item.iLvl} (需 Lv.${item.reqLvl})`}
        </div>
      </div>

      {fitting&&<div className="bell-compare">{schoolOf(char)?.name} · 穿戴后进度 {fitting.score}%（{fitting.delta>0?'+':''}{fitting.delta} 个百分点）
        <br/>{fitting.changes.length?fitting.changes.join('　'):'未改变流派目标'}
        {fitting.delta>0&&fitting.dps<0&&<div>补足流派目标，但面板秒伤会降低。</div>}
      </div>}
      {item.slot==='mainHand' && category(item) && <div style={{color:styles[category(item)!].color}}>
        基础攻击 · {styles[category(item)!].attack} ｜ {styles[category(item)!].desc}
      </div>}
      {/* Base Weapon Damage or Armor */}
      {item.baseWeaponMin !== undefined && item.baseWeaponMax !== undefined && (
        <div style={{ marginBottom: 4 }}>
          <div>
            武器基础伤害:{' '}
            <strong style={{ color: '#fff3d1' }}>
              {Math.round(item.baseWeaponMin * temperMult)} - {Math.round(item.baseWeaponMax * temperMult)}
            </strong>{' '}
            <span style={{ color: 'var(--text-muted)' }}>(攻速 {item.baseAttackRate?.toFixed(2)}/秒)</span>
          </div>
        </div>
      )}
      {item.baseArmor !== undefined && item.baseArmor > 0 && (
        <div style={{ marginBottom: 4 }}>
          基础护甲值: <strong style={{ color: '#fff3d1' }}>{Math.round(item.baseArmor * temperMult)}</strong>
        </div>
      )}

      {/* Implicit & Vaal Corrupt Implicit */}
      {item.implicit && (
        <div style={{ color: '#c8d6e5', borderBottom: '1px dashed #2e2933', paddingBottom: 4, marginBottom: 5 }}>
          [基底] {item.implicit.label}
        </div>
      )}
      {item.corruptImplicit && (
        <div style={{ color: '#ff4d6a', fontWeight: 700, marginBottom: 5 }}>{item.corruptImplicit.label}</div>
      )}

      {/* Random / Fixed Affixes with Tier & Roll Range */}
      {item.affixes.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 6 }}>
          {item.affixes.map((af) => (
            <div
              key={af.affixId}
              onClick={() => onToggleLockAffix?.(af.affixId)}
              style={{
                color: af.locked ? '#ffd859' : '#85c1ff',
                cursor: onToggleLockAffix ? 'pointer' : 'default',
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8
              }}
              title={onToggleLockAffix ? '点击锁定/解锁此条词缀（供混沌锁词洗练保留）' : undefined}
            >
              <span>
                {af.locked ? '🔒 ' : '◆ '}
                {formatStatLine(af.stat, af.value)}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.71rem', fontFamily: 'var(--font-mono)' }}>
                [T{af.tier}: {af.min}-{af.max}]
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Sockets Display */}
      {item.maxSockets > 0 && (
        <div style={{ borderTop: '1px solid #29242e', paddingTop: 5, marginTop: 4 }}>
          <div style={{ fontSize: '0.74rem', color: '#d6c39c', marginBottom: 3 }}>
            镶嵌凹槽 ({item.sockets.filter(Boolean).length}/{item.maxSockets} 孔)
            {item.rarity === 'common' && item.maxSockets >= 2 ? ' · ★可用于合成符文之语' : ''}{item.corrupted ? ' · 腐化后填孔不可拆卸' : ''}:
          </div>
          {item.sockets.map((s, idx) => (
            <div key={idx} style={{ fontSize: '0.75rem', color: s ? '#ffb85c' : '#6e6673', paddingLeft: 6 }}>
              [{idx + 1}] {s ? `${s.name} (${formatStatLine(s.stat, s.value)})` : '空凹槽'}
            </div>
          ))}
        </div>
      )}

      {/* Set Bonuses */}
      {setDef && (
        <div style={{ borderTop: '1px solid #26402e', paddingTop: 6, marginTop: 6, color: '#3dff88' }}>
          <div style={{ fontWeight: 700 }}>
            套装：{setDef.name} ({equippedSetCount}/4)
          </div>
          <div style={{ opacity: equippedSetCount >= 2 ? 1 : 0.5, fontSize: '0.75rem' }}>
            (2件) {setDef.bonus2Desc}
          </div>
          <div style={{ opacity: equippedSetCount >= 4 ? 1 : 0.5, fontSize: '0.75rem' }}>
            (4件) {setDef.bonus4Desc}
          </div>
        </div>
      )}

      {/* Unique / Runeword / Map Power Text */}
      {item.uniquePowerText && (
        <div style={{ borderTop: '1px solid #402c1d', paddingTop: 6, marginTop: 6, color: '#ffb066', fontSize: '0.78rem' }}>
          {item.uniquePowerText}
        </div>
      )}

      {item.corrupted && (
        <div style={{ color: '#ff334b', fontWeight: 800, marginTop: 5, letterSpacing: '0.06em' }}>
          【已瓦尔腐化 · 永久定型】
        </div>
      )}

      {/* Real-Time Equipped Comparison Delta */}
      {delta && (
        <div style={{ borderTop: '1px solid #302a36', paddingTop: 6, marginTop: 7, fontSize: '0.77rem' }}>
          <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>与当前穿戴部位对比：</div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>基准秒伤 (DPS):</span>
            <span className={delta.dpsDiff >= 0 ? 'stat-pos' : 'stat-neg'}>
              {delta.dpsDiff >= 0 ? `+${delta.dpsDiff}` : delta.dpsDiff}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>物理有效生命 (EHP):</span>
            <span className={delta.ehpDiff >= 0 ? 'stat-pos' : 'stat-neg'}>
              {delta.ehpDiff >= 0 ? `+${delta.ehpDiff}` : delta.ehpDiff}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
