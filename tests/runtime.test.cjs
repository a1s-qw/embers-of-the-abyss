// Run against the actual engine in Node, with no browser or saved account required.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const outDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'embers-test-'));
after(() => fs.rmSync(outDir, { recursive: true, force: true }));
const roots = ['combatEngine', 'saveStorage'].map(f => 'src/engine/' + f + '.ts');
const program = ts.createProgram(roots, {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, outDir,
  strict: true, resolveJsonModule: true, skipLibCheck: true, types: [], noEmitOnError: true
});
const emitted = program.emit();
assert.ok(!emitted.emitSkipped, emitted.diagnostics.map(d => ts.flattenDiagnosticMessageText(d.messageText, ' ')).join('\n'));
const mod = f => require(path.join(outDir, f + '.js'));
const { DungeonCombatRuntime } = mod('engine/combatEngine');
const { generateTownMap, generateDungeonMap, TILE_SIZE } = mod('engine/dungeonGen');
const { createDefaultAccountState, createNewCharacter, importSaveCode, exportSaveCode } = mod('engine/saveStorage');
const { computeCharacterStats, equipSlotFor } = mod('engine/statsCalc');
const { ALL_SKILLS, PASSIVE_TREE } = mod('data/skillsData');
const { AFFIX_POOL, ALL_RUNES, RUNEWORDS, ITEM_BASES, ITEM_SETS,
  generateEquipment, evaluateRuneword, applyCurrencyCraft } = mod('data/affixesAndLoot');
global.document = { createElement: () => ({ getContext: () => ({}) }) };
function fixed(value, fn) {
  const original = Math.random;
  try { Math.random = () => value; return fn(); } finally { Math.random = original; }
}
function setup(cls = 'vanguard') {
  let account = createDefaultAccountState();
  const c = createNewCharacter('审计', cls);
  c.equipment = {};
  c.level = 90;
  account.activeCharId = c.id;
  account.characters = [c];
  let panel;
  const callbacks = {
    onMutateAccount: fn => { account = fn(account); },
    onOpenNpcPanel: id => { panel = id; },
    onRequestFloorChange() {}
  };
  const rt = new DungeonCombatRuntime(generateTownMap('normal'), c, callbacks);
  rt.mp = rt.stats.maxMp;
  const target = rt.monsters[0];
  target.tier = 'normal';
  target.x = rt.playerX + 44;
  target.y = rt.playerY;
  target.attackCd = 100;
  return { rt, c, target, current: () => account.characters[0], panel: () => panel, callbacks };
}
function equipWord(w) {
  const sockets = w.runes.map(n => ({ ...ALL_RUNES[n - 1], kind: 'rune', runeNumber: n }));
  const base = generateEquipment({ iLvl: 90, magicFind: 0, classId: 'vanguard', forceSlot: w.allowedSlots[0], forceRarity: 'common' });
  return evaluateRuneword({ ...base, sockets, maxSockets: sockets.length });
}
function cast(rt, c, id, rune, dist = 44) {
  c.hotbar[0] = id;
  c.skillLevels[id] = 20;
  c.selectedSkillRunes[id] = rune;
  rt.castSkillSlot(0, c, rt.playerX + dist, rt.playerY);
}
test('36 skills, 108 rune variants execute with finite outputs and expected resource/CD behavior', () => {
  assert.equal(new Set(ALL_SKILLS.map(s => s.id)).size, 36);
  assert.equal(new Set(ALL_SKILLS.flatMap(s => s.runes.map(r => r.id))).size, 108);
  for (const s of ALL_SKILLS) for (const r of [undefined, ...s.runes]) {
    const { rt, c, target } = setup(s.classId);
    rt.mp = 80;
    const expected = 80 + (r?.id === 'vg_ham_r3' ? 4 : 0) - Math.round(s.baseCost * (r?.costMult ?? 1));
    fixed(0.98, () => {
      cast(rt, c, s.id, r?.id);
      const label = r?.id ?? s.id;
      assert.ok(rt.skillCds[s.id] > 0, label);
      if (s.cooldown > 0.7) assert.equal(rt.skillCds[s.id], s.cooldown * (r?.cdMult ?? 1), label);
      if (!s.generatesResource && r?.id !== 'ar_msd_r2') assert.equal(rt.mp, expected, label);
      if (s.behavior === 'projectile') {
        assert.equal(rt.projectiles.length, (s.projCount ?? 1) + (r?.projBonus ?? 0), label);
        assert.equal(rt.projectiles[0].element, r?.elementOverride ?? s.element);
      }
      for (let i = 0; i < 18; i++) rt.update(0.05, c, 1280, 712);
      assert.ok(rt.isWalkable(rt.playerX, rt.playerY), label);
      assert.ok([rt.hp, rt.mp, target.hp, ...rt.projectiles.map(p => p.damage)].every(Number.isFinite), label);
      assert.ok(target.hp < target.maxHp || rt.projectiles.length > 0 || rt.zones.length > 0, label);
    });
  }
});
test('all 124 affix templates accumulate their own stat, and every set piece references its slot', () => {
  const { c } = setup();
  assert.equal(AFFIX_POOL.length, 124);
  const before = computeCharacterStats(c, 'normal');
  for (const a of AFFIX_POOL) {
    const fake = { slot: 'belt', sockets: [], affixes: [{ stat: a.stat, value: 7 }], temperLevel: 0 };
    const st = computeCharacterStats(c, 'normal', undefined, { belt: fake });
    assert.equal(st.rawMap[a.stat] - before.rawMap[a.stat], 7, a.id);
    assert.ok(Number.isFinite(st.sheetDps));
  }
  for (const s of ITEM_SETS) for (const p of s.pieces)
    assert.equal(ITEM_BASES[p.baseIdx].slot, p.slot.replace('ringRight', 'ringLeft'), p.name);
});
test('all 30 words require exact sockets, order, slot and ordinary base, including after corruption', () => {
  assert.equal(RUNEWORDS.length, 30);
  for (const w of RUNEWORDS) {
    const item = equipWord(w);
    assert.equal(item.runewordId, w.id);
    assert.equal(evaluateRuneword({ ...item, sockets: [] }).rarity, 'common');
    assert.equal(evaluateRuneword({ ...item, maxSockets: item.maxSockets + 1 }).runewordId, undefined);
    assert.equal(evaluateRuneword({ ...item, slot: 'belt' }).runewordId, undefined);
    for (const rarity of ['magic', 'rare', 'set', 'legendary']) {
      const invalid = evaluateRuneword({ ...item, rarity });
      assert.equal(invalid.runewordId, undefined);
      assert.equal(invalid.affixes.length, 0);
    }
    const reversed = [...item.sockets].reverse();
    if (reversed.some((s, i) => s.id !== item.sockets[i].id))
      assert.notEqual(evaluateRuneword({ ...item, sockets: reversed }).runewordId, w.id);
    const result = fixed(0.55, () => applyCurrencyCraft(item, 'vaal').item);
    assert.equal(result.maxSockets, w.runes.length);
    assert.equal(result.runewordId, w.id);
    assert.equal(fixed(0.99, () => applyCurrencyCraft(item, 'vaal').item).runewordWord, undefined);
  }
});
test('blood magic, nonlethal cost, enigma grant and removal', () => {
  const { c, rt } = setup();
  c.allocatedPassives.push(PASSIVE_TREE.find(n => n.keystoneId === 'blood_magic').id);
  c.equipment.armor = equipWord(RUNEWORDS.find(w => w.id === 'rw_enigma'));
  rt.refreshStats(c);
  assert.equal(rt.mp, 0);
  rt.monsters = []; // Isolate life payment from life on hit and leech.
  const hp = rt.hp, x = rt.playerX;
  cast(rt, c, 'ar_blink');
  assert.equal(rt.hp, hp - Math.round(12 * (1 - rt.stats.costRed)));
  assert.equal(rt.playerX, x + 44);
  delete c.equipment.armor;
  rt.refreshStats(c);
  rt.skillCds = {};
  cast(rt, c, 'ar_blink');
  assert.equal(rt.skillCds.ar_blink, undefined);
  rt.hp = 1;
  cast(rt, c, 'vg_hammer');
  assert.equal(rt.hp, 1);
  assert.equal(rt.skillCds.vg_hammer, undefined);
});
test('elemental equilibrium and point blank are applied per target and travelled distance', () => {
  const { rt, c, target } = setup();
  rt.stats.activeKeystones.add('elemental_equilibrium');
  rt.stats.activeKeystones.add('point_blank');
  target.tier = 'boss';
  rt.stats.bossDmg = 2;
  fixed(0.99, () => {
    rt.applyDamageToMonster(target, 100, false, 'fire', c);
    rt.applyDamageToMonster(target, 100, false, 'cold', c);
    assert.equal(target.maxHp - target.hp, 470);
    const p = { damage: 100, isCrit: false, element: 'physical' };
    rt.projectileHit(p, target, c);
    assert.equal(target.maxHp - target.hp, 770);
    rt.projectileHit({ ...p, travelled: 440 }, target, c);
    assert.equal(target.maxHp - target.hp, 870);
  });
});
test('a proc killing the original target cannot pay twice', () => {
  const { rt, c, target, current } = setup();
  target.hp = 130;
  rt.stats.cocNova = 1;
  rt.applyDamageToMonster(target, 100, true, 'physical', c);
  assert.equal(current().kills, 1);
});
test('click targets the chosen NPC, full bag keeps loot, and a successful pickup is idempotent', () => {
  const { rt, c, panel, current } = setup();
  const near = rt.map.props.find(p => p.kind === 'npc_stash');
  const want = rt.map.props.find(p => p.kind === 'npc_gambler');
  Object.assign(near, { x: rt.playerX, y: rt.playerY });
  Object.assign(want, { x: rt.playerX + 60, y: rt.playerY });
  assert.ok(rt.clickTarget(c, want.x, want.y));
  assert.equal(panel(), 'gambler');
  const equip = generateEquipment({ iLvl: 1, magicFind: 0, classId: c.classId });
  rt.groundLoots.push({ id: 'l', kind: 'equip', x: rt.playerX, y: rt.playerY, equip });
  c.inventory = Array(40).fill(equip);
  assert.ok(rt.clickTarget(c, rt.playerX, rt.playerY));
  assert.equal(rt.groundLoots.length, 1);
  c.inventory = [];
  assert.ok(rt.pickupLoot('l'));
  assert.ok(!rt.pickupLoot('l'));
  assert.equal(current().inventory.length, 1);
  c.equipment.ringRight = equip;
  assert.equal(equipSlotFor(c, { slot: 'ringRight' }), 'ringLeft');
});
test('walls stop charge, missiles and attacks, blink can cross to a valid destination', () => {
  const { rt, c, target } = setup();
  const x = rt.playerX, y = rt.playerY;
  rt.map.tiles[Math.floor(y / TILE_SIZE)][Math.floor(x / TILE_SIZE) + 1] = 'wall';
  target.x = x + TILE_SIZE * 2;
  target.tpl = { ...target.tpl, role: 'ranged' };
  target.attackCd = 0;
  rt.updateMonsters(0.05, c);
  assert.equal(rt.projectiles.length, 0);
  cast(rt, c, 'vg_throw_axe', undefined, 120);
  rt.updateProjectiles(0.2, c);
  assert.equal(target.hp, target.maxHp);
  cast(rt, c, 'vg_charge', undefined, 120);
  assert.ok(rt.playerX < x + TILE_SIZE);
  c.classId = 'arcanist';
  cast(rt, c, 'ar_blink', undefined, 95);
  assert.ok(rt.isWalkable(rt.playerX, rt.playerY) && rt.playerX > x + TILE_SIZE);
});
test('four toggles can be stopped without spending twice or cancelling on hold', () => {
  for (const id of ['vg_bloodrage', 'sr_imbue', 'ar_manashield', 'sr_windwalk']) {
    const { rt, c } = setup(ALL_SKILLS.find(s => s.id === id).classId);
    cast(rt, c, id);
    const mp = rt.mp, hp = rt.hp;
    rt.castSkillSlot(0, c, 10, 10, true);
    assert.ok(Object.values(rt.buffs).some(Boolean));
    cast(rt, c, id);
    assert.ok(!Object.values(rt.buffs).some(Boolean));
    assert.deepEqual([rt.mp, rt.hp], [mp, hp]);
  }
});
test('save round trip and malformed input', () => {
  const account = createDefaultAccountState();
  assert.deepEqual(importSaveCode(exportSaveCode(account)), JSON.parse(JSON.stringify(account)));
  assert.equal(importSaveCode(exportSaveCode({ characters: [{}] })), null);
});
test('75 campaign floors and 17 endgame arenas have a reachable spawn and one living boss', () => {
  const { c, callbacks } = setup();
  for (const difficulty of ['normal', 'nightmare', 'hell']) {
    for (let i = 1; i <= (difficulty === 'hell' ? 42 : 25); i++) {
      const map = generateDungeonMap({ difficulty, globalFloor: Math.min(i, 25), seed: 777 + i,
        mapTier: i > 25 && i < 42 ? i - 25 : undefined, isPinnacle: i === 42 });
      const rt = new DungeonCombatRuntime(map, c, callbacks);
      assert.ok(rt.isWalkable(rt.playerX, rt.playerY));
      const bosses = rt.monsters.filter(m => m.tier === 'boss');
      assert.equal(bosses.length, 1);
      assert.ok(rt.pathStep(bosses[0]));
      for (const m of rt.monsters) assert.ok(rt.isWalkable(m.x, m.y, 8));
    }
  }
});

test('charges, resources, barriers and timed effects match the selected rune', () => {
  const { rt, c, target } = setup();
  rt.mp = 0;
  cast(rt, c, 'vg_cleave', 'vg_cleave_r1');
  assert.equal(rt.mp, 22);
  rt.hp = 100;
  cast(rt, c, 'vg_warcry', 'vg_wc_r1');
  assert.equal(rt.hp, 100 + Math.round(rt.stats.maxHp * 0.22));
  rt.mp = 100;
  cast(rt, c, 'vg_rend', 'vg_rnd_r2');
  assert.ok(target.bleedTimer > 0);
  const before = target.hp;
  rt.stats.rawMap.incDot = 100;
  rt.updateMonsters(0.05, c);
  assert.ok(Math.abs(before - target.hp - target.bleedDps * 0.1) < 0.0001);
  cast(rt, c, 'vg_hammer', 'vg_ham_r2');
  const afterHit = target.hp;
  for (let i = 0; i < 9; i++) rt.update(0.05, c, 800, 600);
  assert.ok(target.hp < afterHit - target.bleedDps * 0.5);
  const mage = setup('arcanist');
  mage.rt.mp = 0;
  cast(mage.rt, mage.c, 'ar_missile', 'ar_ms_r3');
  assert.equal(mage.rt.mp, 20);
  mage.rt.mp = 100;
  cast(mage.rt, mage.c, 'ar_manashield');
  const mana = mage.rt.mp;
  mage.rt.shield = 5;
  mage.rt.stats.fireRes = 0;
  mage.rt.damagePlayer(105, 'fire', mage.c);
  assert.equal(mage.rt.mp, mana - 30);
  assert.equal(mage.rt.hp, mage.rt.stats.maxHp - 70);
});
test('boss damage includes elites, ignores dummies and cannot execute a boss', () => {
  const { rt, c, target } = setup();
  rt.stats.bossDmg = 2;
  for (const tier of ['champion', 'rare', 'boss']) {
    target.tier = tier;
    const before = target.hp;
    rt.applyDamageToMonster(target, 100, false, 'physical', c);
    assert.equal(before - target.hp, 200);
  }
  rt.stats.cullThreshold = 0.25;
  target.hp = 100;
  rt.applyDamageToMonster(target, 1, false, 'physical', c);
  assert.equal(target.hp, 98);
});
test('crafting respects ilvl, requested slot, locked affixes and three-per-side limits', () => {
  for (const forceSlot of ['mainHand','offHand','belt','helm','gloves','armor','boots','amulet','ringLeft','ringRight']) {
    for (const forceRarity of ['set','rare','legendary']) {
      const item = generateEquipment({ classId:'vanguard', iLvl: 45, magicFind: 0, forceSlot, forceRarity });
      assert.equal(item.slot, forceSlot);
      if (item.rarity !== 'rare') continue;
      const first = item.affixes[0];
      first.locked = true;
      const result = applyCurrencyCraft(item, 'chaos');
      assert.ok(result.ok);
      const a = result.item.affixes;
      assert.deepEqual(a[0], first);
      assert.ok(a.length >= 4 && a.length <= 6);
      assert.ok(a.every(x => x.tier >= 4 && x.value >= x.min && x.value <= x.max));
      for (const pre of [true,false]) assert.ok(a.filter(x => x.isPrefix === pre).length <= 3);
      assert.equal(new Set(a.map(x => x.affixId)).size, a.length);
    }
  }
});
test('crit reduction applies to bonus only and immunity prevents freeze', () => {
  const { rt, c, target } = setup();
  rt.stats.fireRes = rt.stats.spellBlock = 0;
  rt.stats.rawMap.critReduction = 50;
  fixed(0, () => rt.damagePlayer(100, 'fire', c, target));
  assert.equal(rt.hp, rt.stats.maxHp - 125);
  for (const immune of [true,false]) {
    rt.stats.freezeImmune = immune;
    rt.zones.push({ kind:'enemy_freeze_bomb', timer:0.01, maxTimer:1, tickAccum:0,
      x:rt.playerX, y:rt.playerY, dps:10, radius:50, element:'cold' });
    rt.updateZones(0.05, c);
    assert.equal(rt.frozenFor > 0, !immune);
  }
});
test('stat bonuses from removed words and auras cannot survive a refresh', () => {
  const { rt, c } = setup('ranger');
  cast(rt, c, 'sr_windwalk');
  assert.ok(rt.buffs.windwalk > 0);
  c.hotbar.fill('sr_pierce');
  rt.refreshStats(c);
  assert.equal(rt.buffs.windwalk, 0);
  const armor = equipWord(RUNEWORDS.find(w => w.id === 'rw_enigma'));
  armor.sockets[0] = null;
  c.equipment.armor = armor;
  rt.refreshStats(c);
  assert.ok(!rt.stats.activeRunewordIds.has('rw_enigma'));
  assert.ok(rt.stats.allSkillsBonus < 3);
});
test('WASD movement works across standard, Shift/CapsLock, non-QWERTY, and Chinese IME (229 / full-width) inputs', () => {
  const { resolveMoveKey, resolveActionCode } = mod('engine/combatEngine');
  const { rt, c } = setup();
  const startX = rt.playerX;
  const startY = rt.playerY;

  // 1. Standard WASD & Shift/CapsLock uppercase
  assert.equal(rt.pressKeyEvent({ key: 'w', code: 'KeyW', keyCode: 87 }), 'KeyW');
  rt.update(0.1, c, 1280, 712);
  assert.ok(rt.playerY < startY, 'W moves player up');
  rt.releaseKeyEvent({ key: 'W', code: 'KeyW', keyCode: 87 });
  assert.equal(rt.keysDown.size, 0);

  // 2. Physical keys survive translations. Layout mode still supports Dvorak.
  assert.equal(resolveMoveKey({ key: 'e', code: 'KeyD' }), 'KeyD');
  assert.equal(resolveMoveKey({ key: 'z', code: 'KeyW' }), 'KeyW');
  rt.pressKeyEvent({key:'a', code:'KeyA'});
  rt.pressKeyEvent({key:'a', code:'KeyD'});
  rt.releaseKeyEvent({key:'a', code:'KeyD'});
  assert.deepEqual([...rt.keysDown], ['KeyA']);
  rt.resetInput();
  const original = preferences.physicalWASD;
  try {
    preferences.physicalWASD = false;
    assert.equal(resolveMoveKey({ key: 'w', code: 'Comma' }), 'KeyW');
    assert.equal(resolveMoveKey({ key: 'e', code: 'KeyD' }), null);
    assert.equal(resolveActionCode({ key: 'e', code: 'KeyD' }), 'KeyE');
  } finally { preferences.physicalWASD = original; }

  // 3. Chinese IME (key === 'Process', keyCode === 229, code === 'KeyD') + swallowed keyup safety expiry
  const beforeImeX = rt.playerX;
  assert.equal(rt.pressKeyEvent({ key: 'Process', code: 'KeyD', keyCode: 229, isComposing: true }), 'KeyD');
  rt.update(0.05, c, 1280, 712);
  assert.ok(rt.playerX > beforeImeX, 'IME-intercepted D still moves player right');
  for (let i = 0; i < 12; i++) rt.update(0.05, c, 1280, 712);
  assert.ok(!rt.keysDown.has('KeyD'), 'Swallowed IME keyup auto-expires cleanly');

  // 4. Full-width WASD & empty e.code fallback to keyCode
  assert.equal(resolveMoveKey({ key: 'ａ', code: '' }), 'KeyA');
  assert.equal(resolveMoveKey({ key: '', code: '', keyCode: 83 }), 'KeyS');

  // 5. Dash follows held WASD direction even when mouse aims right
  rt.mouseScreenX = 1200;
  rt.mouseScreenY = 356;
  rt.pressKeyEvent({ key: 'a', code: 'KeyA' });
  rt.triggerDash();
  assert.ok(rt.dashVx < -400, 'Dash follows held A (left) direction');
  rt.releaseKeyEvent({ key: 'a', code: 'KeyA' });
});
test('right-click / mouse-gesture / side-button navigation guard and stuck-button self-healing behave deterministically', () => {
  const {
    isBlockedBrowserMouseButton,
    reconcileNavGuardState,
    resolveActionCode,
    syncHeldMouseButtons
  } = mod('engine/combatEngine');

  // LMB (0) allowed; Middle (1), Right (2), Back (3), Forward (4) blocked from browser navigation/autoscroll
  assert.equal(isBlockedBrowserMouseButton(0), false);
  for (const btn of [1, 2, 3, 4]) {
    assert.equal(isBlockedBrowserMouseButton(btn), true);
  }

  // Bounded 2-entry history buffer absorbs single and double rapid right-drag Back gestures without growing unbounded
  assert.deepEqual(reconcileNavGuardState(null), [1, 2]);
  assert.deepEqual(reconcileNavGuardState({}), [1, 2]);
  assert.deepEqual(reconcileNavGuardState({ embersGuard: 1 }), [2]);
  assert.deepEqual(reconcileNavGuardState({ embersGuard: 2 }), []);

  // Self-heal stuck LMB/RMB when browser gesture/menu swallows mouseup, while preserving held KeyX
  const holder = { mouseLeftDown: true, mouseRightDown: true };
  syncHeldMouseButtons(holder, 0);
  assert.equal(holder.mouseLeftDown, false);
  assert.equal(holder.mouseRightDown, false);
  holder.mouseRightDown = true;
  syncHeldMouseButtons(holder, 2);
  assert.equal(holder.mouseRightDown, true);

  // KeyX (RMB keyboard mirror) and Tab action resolution
  assert.equal(resolveActionCode({ key: 'x', code: 'KeyX' }), 'KeyX');
  assert.equal(resolveActionCode({ key: 'ｘ', code: '' }), 'KeyX');
  assert.equal(resolveActionCode({ key: 'Tab', code: 'Tab', keyCode: 9 }), 'Tab');
});

test('WASD taps between frames move exactly once, including IME input, and reset cancels pending movement', () => {
  const { rt, c } = setup();
  const tick = () => rt.update(1 / 120, c, 1280, 712);
  for (const [key, dx, dy, facing] of [
    ['w', 0, -1, 'up'], ['a', -1, 0, 'left'], ['s', 0, 1, 'down'], ['d', 1, 0, 'right']
  ]) {
    const x = rt.playerX, y = rt.playerY;
    const code = 'Key' + key.toUpperCase();
    rt.pressKeyEvent({ key, code });
    rt.releaseKeyEvent({ key, code });
    assert.equal(rt.keysDown.size, 0);
    tick();
    assert.equal(Math.sign(rt.playerX - x), dx);
    assert.equal(Math.sign(rt.playerY - y), dy);
    assert.equal(rt.facing, facing);
    const end = [rt.playerX, rt.playerY];
    tick();
    assert.deepEqual([rt.playerX, rt.playerY], end);
  }
  const before = rt.playerX;
  const ime = { key: 'e', code: 'KeyA', isComposing: true, keyCode: 229 };
  rt.pressKeyEvent(ime);
  rt.releaseKeyEvent(ime);
  tick();
  assert.ok(rt.playerX < before);
  const stopped = rt.playerX;
  rt.pressKeyEvent(ime);
  rt.resetInput();
  tick();
  assert.equal(rt.playerX, stopped);
  assert.equal(rt.imeKeyTimers.size, 0);
});

test('walking moves the hero on screen, follows at the camera boundary and stops without recentering', () => {
  const { rt, c } = setup();
  const start = rt.playerX;
  const tick = () => rt.update(1 / 60, c, 1280, 712);
  rt.pressKeyEvent({ key: 'd' });
  for (let i = 0; i < 25; i++) tick();
  assert.ok(rt.playerX > start + 40);
  assert.equal(rt.cameraX, start);
  for (let i = 0; i < 55; i++) tick();
  assert.ok(rt.cameraX > start);
  assert.ok(rt.playerX - rt.cameraX <= 180);
  rt.releaseKeyEvent({ key: 'd' });
  const end = [rt.playerX, rt.cameraX];
  for (let i = 0; i < 30; i++) tick();
  assert.deepEqual([rt.playerX, rt.cameraX], end);
  rt.update(1 / 60, c, 600, 400);
  assert.ok(rt.playerX - rt.cameraX <= 96);
});

test('opposed keys cancel, diagonal walking stays normalized and frozen taps are discarded', () => {
  const { rt, c } = setup();
  const tick = () => rt.update(1 / 60, c, 1280, 712);
  const x = rt.playerX, y = rt.playerY;
  rt.pressKeyEvent({ key: 'a' });
  rt.pressKeyEvent({ key: 'd' });
  tick();
  assert.equal(rt.playerX, x);
  rt.releaseKeyEvent({ key: 'a' });
  rt.pressKeyEvent({ key: 'w' });
  tick();
  assert.ok(rt.playerX > x && rt.playerY < y);
  assert.ok(Math.abs(Math.hypot(rt.playerX - x, rt.playerY - y) - 158 * rt.stats.moveSpeedMult / 60) < 1e-6);
  rt.resetInput();
  const end = [rt.playerX, rt.playerY];
  rt.frozenFor = 0.01;
  rt.pressKeyEvent({ key: 'a' });
  rt.releaseKeyEvent({ key: 'a' });
  tick();
  tick();
  assert.deepEqual([rt.playerX, rt.playerY], end);
});

const { chartRoute, sortBag, showDrop, GUIDE_DONE, TRAINING_CHEST, TRAINING_LOOT } = mod('engine/adventure');
const { preferences } = mod('engine/preferences');
const { Feedback, impactKind } = mod('engine/feedback');

test('training runs safely in town, persists its kit and cannot be farmed by replaying', () => {
  const { rt, current, callbacks } = setup();
  const train = rt.training;
  train.go(0);
  rt.pressKeyEvent({ key:'s' });
  for (let i=0;i<8;i++) rt.update(.05,current(),1280,712);
  rt.resetInput();
  assert.equal(train.step,1);
  train.go(2);
  const hp = rt.hp;
  for (let i=0;i<34;i++) rt.update(.05,current(),1280,712);
  assert.equal(rt.hp,hp);
  assert.equal(train.step,2);
  rt.pressKeyEvent({key:'d'});
  rt.triggerDash();
  rt.resetInput();
  for(let i=0;i<34;i++) rt.update(.05,current(),1280,712);
  assert.equal(train.step,3);
  const chest = rt.map.props.find(p=>p.id===TRAINING_CHEST);
  rt.playerX=chest.x;
  rt.playerY=chest.y;
  assert.ok(rt.interactNearestProp(current(),chest.id));
  assert.ok(!rt.interactNearestProp(current(),chest.id));
  assert.ok(rt.pickupLoot(TRAINING_LOOT));
  assert.equal(current().trainingReward,true);
  assert.equal(current().trainingStep,4);
  assert.equal(current().inventory[0].slot,'gloves');
  const reloaded = new DungeonCombatRuntime(generateTownMap('normal'),current(),callbacks);
  reloaded.training.go(3);
  assert.equal(reloaded.training.step,5);
  assert.equal(reloaded.map.props.some(p=>p.id===TRAINING_CHEST),false);
  reloaded.training.go(GUIDE_DONE);
  assert.equal(current().trainingStep,GUIDE_DONE);
});

test('ground filter agrees with E, Z reveals a hidden item, duplicate does not claim the bag is full', () => {
  const {rt,c,current}=setup();
  const equip={...generateEquipment({iLvl:1,classId:c.classId,magicFind:0,forceRarity:'common'}),maxSockets:0,sockets:[]};
  const drop={id:'sample',x:rt.playerX,y:rt.playerY,kind:'equip',dropAnim:0,equip};
  const previous=preferences.filter;
  try {
    preferences.filter=2;
    rt.groundLoots.push(drop);
    rt.pickupNearest();
    assert.equal(current().inventory.length,0);
    assert.equal(rt.lootAt(drop.x,drop.y),undefined);
    assert.ok(showDrop({...equip,maxSockets:2}));
    assert.ok(showDrop({...equip,isMapStone:true}));
    rt.revealLoot=true;
    rt.pickupNearest();
    assert.equal(current().inventory.length,1);
    rt.groundLoots.push(drop);
    assert.equal(rt.pickupLoot('sample'),false);
    assert.match(rt.floatingTexts.at(-1).text,/已在行囊/);
    rt.resetInput();
    assert.equal(rt.revealLoot,false);
    assert.equal(rt.groundLoots.length,1);
  } finally { preferences.filter=previous; }
});

test('sorting preserves inventory payload and prioritizes locked items',()=>{
  const items = [{uid:'a',rarity:'rare'}, {uid:'b',rarity:'legendary'}, {uid:'c',rarity:'common',locked:true}];
  assert.deepEqual(sortBag(items).map(i=>i.uid),['c','b','a']);
  assert.deepEqual(items.map(i=>i.uid),['a','b','c']);
});

test('survey route goes around walls and does not reveal unexplored tiles',()=>{
  const map={width:3,height:3,tileSize:40,visibility:[[2,2,2],[2,2,2],[0,0,0]],
    tiles:[['floor','floor','floor'],['floor','wall','floor'],['floor','floor','floor']]};
  const start={x:20,y:60}, end={x:100,y:60};
  const route=chartRoute(map,start,end);
  assert.equal(route.length,4);
  assert.deepEqual(route.at(-1),end);
  map.visibility[0][1]=0;
  assert.deepEqual(chartRoute(map,start,end),[]);
});

test('feedback budget, cooldown and class-specific hit cues',()=>{
  const fx=new Feedback();
  assert.equal(impactKind('fire',false,false),'fire');
  assert.equal(impactKind('physical',false,true),'arrow');
  assert.equal(impactKind('fire',true,true),'crit');
  for(let i=0;i<100;i++) fx.emit('hit',0,0,72);
  assert.equal(fx.bursts.length,42);
  assert.equal(fx.stop(.036),.036);
  assert.equal(fx.stop(.036),0);
  fx.tick(.5);
  assert.equal(fx.bursts.length,0);
  assert.equal(fx.stop(.036),.036);
});
