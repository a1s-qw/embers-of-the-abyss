// Run against the actual engine in Node, with no browser or saved account required.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const outDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'embers-test-'));
after(() => fs.rmSync(outDir, { recursive: true, force: true }));
const roots = ['combatEngine', 'saveStorage', 'fitting'].map(f => 'src/engine/' + f + '.ts');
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
test('WASD uses physical codes with IME, full-width and legacy fallbacks', () => {
  const { resolveMoveKey } = mod('engine/combatEngine');
  for (const [ch, dx, dy] of [['W',0,-1],['A',-1,0],['S',0,1],['D',1,0]]) {
    const code = 'Key'+ch;
    for (const e of [{code,key:'Process',keyCode:229,isComposing:true},{key:ch},{key:ch.toLowerCase()},
      {key:String.fromCharCode(ch.charCodeAt(0)+0xfee0)},{keyCode:ch.charCodeAt(0)},{which:ch.charCodeAt(0)}]) {
      const { rt, c } = setup();
      const x = rt.playerX, y = rt.playerY;
      assert.equal(rt.pressKeyEvent(e), code);
      rt.update(1/60,c,1280,712);
      assert.deepEqual([Math.sign(rt.playerX-x),Math.sign(rt.playerY-y)],[dx,dy]);
      rt.releaseKeyEvent({code});
      assert.equal(rt.keysDown.size,0);
    }
  }
  assert.equal(resolveMoveKey({code:'KeyW',key:'z'}),'KeyW');
  assert.equal(resolveMoveKey({code:'KeyZ',key:'w'}),null);
  assert.equal(resolveMoveKey({code:'KeyI',key:'i'}),null);
  assert.equal(resolveMoveKey({key:'Left'}),'ArrowLeft');
  assert.equal(resolveMoveKey({keyCode:38}),'ArrowUp');
  assert.equal(resolveMoveKey({keyCode:0,which:40}),'ArrowDown');
});

test('mixed movement keys share speed, release independently and steer dash', () => {
  const { rt } = setup();
  const press = code => rt.pressKeyEvent({code});
  const up = code => rt.releaseKeyEvent({code});
  press('KeyW'); press('ArrowUp'); press('KeyD');
  assert.deepEqual(rt.getMoveVector(),{mx:1,my:-1});
  up('ArrowUp');
  assert.deepEqual(rt.getMoveVector(),{mx:1,my:-1});
  press('ArrowDown'); press('KeyA');
  assert.deepEqual(rt.getMoveVector(),{mx:0,my:0});
  up('KeyD'); up('KeyA'); up('ArrowDown');
  rt.triggerDash();
  assert.ok(rt.dashVy < -400);
  rt.resetInput();
  assert.deepEqual(rt.getMoveVector(),{mx:0,my:0});
});

test('arrows move and aim a dash, stale IME movement times out', () => {
  const { rt, c } = setup();
  const start = [rt.playerX, rt.playerY];
  rt.pressKeyEvent({key:'Process',code:'ArrowRight',keyCode:229,isComposing:true});
  rt.update(.05,c,1280,712);
  assert.ok(rt.playerX>start[0]);
  for(let i=0;i<12;i++) rt.update(.05,c,1280,712);
  assert.equal(rt.keysDown.size,0);
  rt.mouseScreenX = 1200;
  rt.mouseScreenY = 356;
  rt.pressKeyEvent({key:'ArrowLeft'});
  rt.triggerDash();
  assert.ok(rt.dashVx < -400, 'Dash follows held left arrow');
  rt.releaseKeyEvent({key:'ArrowLeft'});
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

test('Arrow taps between frames move exactly once, including IME input, and reset cancels pending movement', () => {
  const { rt, c } = setup();
  const tick = () => rt.update(1 / 120, c, 1280, 712);
  for (const [key, dx, dy, facing] of [
    ['ArrowUp', 0, -1, 'up'], ['ArrowLeft', -1, 0, 'left'], ['ArrowDown', 0, 1, 'down'], ['ArrowRight', 1, 0, 'right']
  ]) {
    const x = rt.playerX, y = rt.playerY;
    const code = key;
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
  const ime = { key: 'Process', code: 'ArrowLeft', isComposing: true, keyCode: 229 };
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
  rt.pressKeyEvent({ key: 'ArrowRight' });
  for (let i = 0; i < 25; i++) tick();
  assert.ok(rt.playerX > start + 40);
  assert.equal(rt.cameraX, start);
  for (let i = 0; i < 55; i++) tick();
  assert.ok(rt.cameraX > start);
  assert.ok(rt.playerX - rt.cameraX <= 180);
  rt.releaseKeyEvent({ key: 'ArrowRight' });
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
  rt.pressKeyEvent({ key: 'ArrowLeft' });
  rt.pressKeyEvent({ key: 'ArrowRight' });
  tick();
  assert.equal(rt.playerX, x);
  rt.releaseKeyEvent({ key: 'ArrowLeft' });
  rt.pressKeyEvent({ key: 'ArrowUp' });
  tick();
  assert.ok(rt.playerX > x && rt.playerY < y);
  assert.ok(Math.abs(Math.hypot(rt.playerX - x, rt.playerY - y) - 158 * rt.stats.moveSpeedMult / 60) < 1e-6);
  rt.resetInput();
  const end = [rt.playerX, rt.playerY];
  rt.frozenFor = 0.01;
  rt.pressKeyEvent({ key: 'ArrowLeft' });
  rt.releaseKeyEvent({ key: 'ArrowLeft' });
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
  rt.pressKeyEvent({ key:'ArrowDown' });
  for (let i=0;i<8;i++) rt.update(.05,current(),1280,712);
  rt.resetInput();
  assert.equal(train.step,1);
  train.go(2);
  const hp = rt.hp;
  for (let i=0;i<34;i++) rt.update(.05,current(),1280,712);
  assert.equal(rt.hp,hp);
  assert.equal(train.step,2);
  rt.pressKeyEvent({key:'ArrowRight'});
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

const guild=mod('engine/contracts');
function gear(id,cls='vanguard'){
  return generateEquipment({classId:cls,iLvl:1,forceRarity:'common',magicFind:0,forceSlot:'mainHand',forceBaseId:id});
}
test('recycling is atomic, keeps maps and locks, returns sockets, credits only existing items',()=>{
  const a=createDefaultAccountState(),c=a.characters[0],item=gear('sc_1');
  c.inventory=[{...item,locked:true},{...item,uid:'stone',isMapStone:true},
    ...['common','magic','rare','set','legendary','runeword'].map((rarity,i)=>({...item,uid:'g'+i,rarity,maxSockets:3,
      sockets:[i===4?{...ALL_RUNES[0],kind:'rune'}:null,null,null]}))];
  const ids=new Set(c.inventory.map(i=>i.uid));
  const next=guild.salvage(a,ids), hero=next.characters[0];
  assert.deepEqual(hero.inventory,c.inventory.slice(0,2));
  assert.equal(hero.socketablesBag.length,1);
  assert.equal(hero.sigils.ember,7);
  assert.equal(next.currencies.dust-a.currencies.dust,103);
  assert.equal(hero.contracts.day.salvaged,6);
  assert.equal(guild.salvage(next,ids),next);
  assert.equal(guild.claim(next,'recycle').characters[0].gold,hero.gold+120);
});
test('Beijing midnight, Monday reset, save round trip and single claims',()=>{
  const sun=Date.parse('2027-01-03T15:59:59Z'), a=createDefaultAccountState();
  for(let i=0;i<15;i++) a.characters[0]=guild.creditKill(a.characters[0],i===0,undefined,undefined,sun);
  const b=guild.claim(a,'patrol',sun);
  assert.equal(b.characters[0].gold,330);
  assert.equal(guild.claim(b,'patrol',sun),b);
  const c=importSaveCode(exportSaveCode(b)).characters[0];
  assert.equal(guild.periods(c,sun).day.kills,15);
  assert.equal(guild.periods(c,sun+1000).week.kills,0);
  assert.equal(guild.periods(c,sun+1000).day.claimed.length,0);
  const monday=guild.creditKill(c,false,undefined,undefined,sun+1000);
  assert.equal(guild.periods(monday,sun+86401000).week.kills,1);
  assert.equal(guild.periods(monday,sun+86401000).day.kills,0);
});
test('town purchases and summons check funds, bag and location on every transaction',()=>{
  let a=createDefaultAccountState();
  assert.equal(guild.shop(a,'ember',false),a);
  assert.equal(guild.payRitual(a,'ember',true),a);
  a.characters[0].gold=360;
  for(let i=0;i<3;i++)a=guild.shop(a,'ember',true);
  assert.equal(a.characters[0].gold,0);
  assert.equal(guild.shop(a,'ember',true),a);
  assert.equal(guild.payRitual(a,'ember',false),a);
  const b=guild.payRitual(a,'ember',true);
  assert.equal(b.currencies.dust,15);
  assert.equal(b.characters[0].sigils.ember,0);
  assert.equal(guild.payRitual(b,'ember',true),b);
});
test('three rituals pay distinct sets exactly once, fill missing pieces, grant real bonuses and preserve overflow',()=>{
  for(const id of guild.seals){
    const {callbacks,current,c}=setup();
    const map=guild.arena(id,c.level,'normal');
    assert.ok(!map.props.some(p=>p.kind==='portal_next'));
    const rt=new DungeonCombatRuntime(map,c,callbacks);
    assert.equal(rt.monsters.length,1);
    const boss=rt.monsters[0];
    assert.equal(boss.name,guild.rituals[id].name);
    rt.handleMonsterDeath(boss,c);rt.handleMonsterDeath(boss,c);
    assert.equal(current().contracts.week.rituals,1);
    let hero=current();
    for(let i=0;i<3;i++)hero=guild.creditKill(hero,true,id);
    assert.equal(hero.inventory.length,4);
    assert.equal(new Set(hero.inventory.map(i=>i.slot)).size,4);
    assert.ok(hero.inventory.every(i=>i.setId===guild.rituals[id].set&&i.locked));
    hero.equipment=Object.fromEntries(hero.inventory.map(i=>[i.slot,i]));
    const stats=computeCharacterStats(hero,'normal');
    assert.ok(stats.activeSetBonuses[0].active4);
    assert.ok(id==='ember'?stats.lifeOnHit>=8:id==='frost'?stats.chainCountBonus>=1:stats.projCountBonus>=2);
    hero.inventory=Array.from({length:40},()=>gear('sw_1'));
    hero=guild.creditKill(hero,true,id);
    assert.equal(hero.uncollected.length,1);
    const a={...createDefaultAccountState(),characters:[hero],activeCharId:hero.id};
    assert.equal(guild.collect(a),a);
    hero.inventory.pop();
    const b=guild.collect(importSaveCode(exportSaveCode(a)));
    assert.equal(b.characters[0].inventory.length,40);
    assert.equal(b.characters[0].uncollected.length,0);
  }
});
test('every class follows its main hand, arrows and orbs hit only after travelling',()=>{
  for(const cls of ['vanguard','arcanist','ranger'])for(const id of Object.keys(guild.armory)){
    const {rt,c,target}=setup(cls);
    c.equipment.mainHand=gear(id,cls);
    rt.refreshStats(c);
    const dist=id==='bw_1'||id==='st_1'?160:44;
    target.x=rt.playerX+dist;
    cast(rt,c,c.hotbar[0],undefined,dist);
    if(dist===160){
      assert.equal(target.hp,target.maxHp);
      assert.equal(rt.slashes.length,0);
      assert.equal(rt.projectiles[0].shape,id==='bw_1'?'arrow':'orb');
      for(let i=0;i<12;i++)rt.updateProjectiles(.04,c);
    }else assert.equal(rt.slashes[0].weapon,c.equipment.mainHand.weaponCategory);
    assert.ok(target.hp<target.maxHp,cls+' '+id);
  }
});
test('legacy scythes reach side targets, ranged whirlwind uses missiles, and outdoor bosses guarantee seals',()=>{
  const {rt,c,target,callbacks,current}=setup();
  c.equipment.mainHand={...gear('ax_1'),uniqueId:'u_reaper_toll'};
  target.x=rt.playerX;target.y+=90;
  cast(rt,c,'vg_cleave');
  assert.ok(target.hp<target.maxHp);
  c.equipment.mainHand=gear('bw_1');
  cast(rt,c,'vg_whirlwind');
  assert.equal(rt.projectiles.filter(p=>p.shape==='arrow').length,8);
  const wild=new DungeonCombatRuntime(generateDungeonMap({difficulty:'normal',globalFloor:1}),c,callbacks);
  wild.handleMonsterDeath(wild.monsters.find(m=>m.tier==='boss'),c);
  assert.equal(Object.values(current().sigils).reduce((a,b)=>a+b),1);
});

const runs=mod('engine/expedition'), bounties=mod('engine/bounties');
function enter(mode){
  const state=setup(),rt=new DungeonCombatRuntime(runs.expeditionMap(mode,state.c,'normal'),state.c,state.callbacks);
  const use=p=>{rt.playerX=p.x;rt.playerY=p.y;assert.ok(rt.interactNearestProp(state.current(),p.id),p.label)};
  const kill=()=>rt.monsters.slice().filter(m=>m.hp>0).forEach(m=>rt.handleMonsterDeath(m,state.current()));
  return {...state,rt,e:rt.expedition,use,kill};
}
test('60 daily goals at three tiers, six distinct offers, swap caps, per-day unique rewards and weekly choice',()=>{
  const now=Date.parse('2027-01-03T15:59:59Z');
  let a=createDefaultAccountState();
  const hero=()=>a.characters[0];
  assert.equal(new Set(bounties.catalog.map(j=>j.goal)).size,60);
  assert.equal(bounties.catalog.length,180);
  assert.equal(new Set(bounties.catalog.map(j=>j.id)).size,180);
  a.characters[0]=bounties.pin(hero(),now);
  const offers=()=>bounties.offers(hero(),guild.periods(hero(),now).day);
  assert.equal(new Set(offers().map(j=>j.goal)).size,6);
  for(let i=0;i<2;i++){
    const old=offers()[i].id;
    a=bounties.take(a,old,true,now);
    assert.notEqual(offers()[i].id,old);
  }
  assert.equal(a,bounties.take(a,offers()[2].id,true,now));
  for(const j of offers().slice(0,4)){
    const c=bounties.track(hero(),{[j.goal]:j.target},now);
    if(['kills','bosses','salvaged'].includes(j.goal))c.contracts.day[j.goal]=j.target;
    a.characters[0]=c;
    const old=a;
    a=bounties.take(a,j.id,false,now);
    assert.notEqual(a,old);
    assert.equal(bounties.take(a,j.id,false,now),a);
  }
  assert.equal(bounties.activity(hero().contracts.day),100);
  for(const n of [25,50,75,100]){
    const old=a;
    a=bounties.milestone(a,n,'thorn',now);
    assert.notEqual(a,old);
    assert.equal(bounties.milestone(a,n,'thorn',now),a);
  }
  a.characters[0]=bounties.track(hero(),{win:8},now);
  a=bounties.weekly(a,'frost','amulet',now);
  assert.equal(hero().inventory.at(-1).setId,'winter_star');
  assert.equal(hero().inventory.at(-1).slot,'amulet');
  assert.equal(a,bounties.weekly(a,'ember','helm',now));
  a=importSaveCode(exportSaveCode(a));
  assert.equal(hero().contracts.day.swaps,2);
  assert.equal(bounties.activity(guild.periods(hero(),now+2000).day),0);
});
test('tower rewards once per floor and offers exactly three boons; no repeated stat farming',()=>{
  const {rt,e,kill,current,c}=enter('tower');
  for(let i=1;i<=5;i++){
    if(i===5)assert.equal(rt.monsters[0].tier,'boss');
    kill();kill();
    assert.equal(current().towerBest,i);
    assert.equal(e.choices.length,3);
    const choice=e.choices[0];e.pick(choice,current());e.pick(choice,current());
    assert.equal(e.stage,i+1);
  }
  assert.equal(current().statPoints,c.statPoints+1);
  assert.equal(current().contracts.week.counters.win,5);
});
test('extraction vault stays outside the save until exit; death discards only temporary loot',()=>{
  for(const fail of [true,false]){
    const {rt,e,current,c,use}=enter('escape');
    const exit=rt.map.props.find(p=>p.kind==='portal_town');
    use(exit);assert.equal(e.paused,false);
    use(rt.map.props.find(p=>p.id==='cargo0'));
    assert.equal(e.cargo.length,1);
    assert.equal(current().inventory.length,c.inventory.length);
    if(fail)rt.handlePlayerDeath(c);else use(exit);
    assert.equal(e.won,!fail);
    assert.equal(e.cargo.length,0);
    assert.equal(current().inventory.length,c.inventory.length+Number(!fail));
    if(fail)assert.equal(current().gold,c.gold);
  }
});
test('defense and gauntlet require all three rounds, timeout and broken crystal end runs',()=>{
  for(const mode of ['guard','duel']){
    const {rt,e,kill,current}=enter(mode);
    for(let n=1;n<=3;n++){
      assert.equal(e.stage,n);kill();
      assert.equal(e.won,n===3);
      e.tick(3.1,current());
    }
    assert.ok(current().inventory.at(-1).locked);
  }
  const {rt,e}=enter('guard');
  Object.assign(rt.monsters[0],e.point);
  e.guard(rt.monsters[0],30);
  assert.ok(e.paused&&!e.won);
  const timed=enter('rift');timed.e.tick(151,timed.c);timed.kill();
  assert.ok(timed.e.paused&&!timed.e.won);
});
test('ruins require ordered seals, hunt needs three clues, raid phases spawn hazards',()=>{
  for(const mode of ['ruin','hunt','world','rift']){
    const {rt,e,kill,use,c}=enter(mode);
    if(mode==='ruin'||mode==='hunt'){
      for(let n=0;n<3;n++)use(rt.map.props.find(p=>!p.opened&&p.label===rt.destination.label));
      assert.equal(e.steps,3);
    }
    if(mode==='world'){
      rt.monsters[0].hp*=.1;
      e.tick(.1,c);e.tick(1,c);
      assert.equal(e.phase,3);
      assert.ok(rt.zones.length>=4);
    }
    kill();
    if(mode==='ruin')use(rt.map.props.find(p=>p.id==='vault'));
    assert.ok(e.won,mode);
  }
});
test('all relics forge with the indicated base, respect price and survive save reload',()=>{
  for(let i=0;i<6;i++){
    let a=createDefaultAccountState();
    assert.equal(bounties.forge(a,i),a);
    a.characters[0].badges=8;
    a=importSaveCode(exportSaveCode(bounties.forge(a,i)));
    const hero=a.characters[0],item=hero.inventory.at(-1);
    assert.equal(hero.badges,0);
    assert.equal(item.baseId,bounties.relics[i][0]);
    assert.ok(item.locked&&item.uniquePowerText);
  }
});

test('extraction honors a full inventory, overflow can be collected once, every objective has a walkable route',()=>{
  for(const mode of ['escape','ruin','hunt','rift']){
    const {rt,e,c,current,use}=enter(mode);
    assert.ok(rt.route.length>0,mode);
    assert.ok(rt.route.every(p=>rt.isWalkable(p.x,p.y,1)));
    if(mode!=='escape')continue;
    c.inventory=Array.from({length:40},()=>gear('bw_1'));
    use(rt.map.props.find(p=>p.id==='cargo0'));
    const item=e.cargo[0].uid;
    use(rt.map.props.find(p=>p.kind==='portal_town'));
    assert.equal(current().uncollected[0].uid,item);
    const hero=current();
    hero.inventory.pop();
    const a={...createDefaultAccountState(),characters:[hero],activeCharId:hero.id};
    const b=guild.collect(a);
    assert.equal(b.characters[0].inventory.at(-1).uid,item);
    assert.equal(b.characters[0].inventory.at(-1).locked,true);
    assert.equal(guild.collect(b),b);
  }
});
test('reforge preserves the original item identity and sockets and refuses locked equipment',()=>{
  const a=createDefaultAccountState(),c=a.characters[0];
  const i=generateEquipment({iLvl:35,classId:c.classId,forceRarity:'rare',magicFind:0});
  i.locked=true;c.inventory=[i];a.currencies.dust=25;
  assert.equal(bounties.reforge(a,i.uid),a);
  i.locked=false;
  const b=bounties.reforge(a,i.uid),j=b.characters[0].inventory[0];
  assert.equal(b.currencies.dust,0);assert.equal(j.uid,i.uid);
  assert.equal(j.sockets,i.sockets);assert.notEqual(j.affixes,i.affixes);
  assert.equal(bounties.reforge(b,i.uid),b);
});
test('the six artifact powers affect real casts, movement or hit resolution',()=>{
  for(let i=0;i<6;i++){
    const {c,rt,target}=setup();
    c.equipment.mainHand=bounties.relic(c,i);
    rt.refreshStats(c);
    if(i===0)rt.souls=5;
    if(i===1)rt.raidCasts=4;
    if(i===2)rt.triggerDash();
    if(i===3)rt.hp*=.25;
    if(i===4){
      const x=rt.playerX;
      rt.applyDamageToMonster(target,20,true,'physical',c);
      assert.ok(rt.playerX>x);
      continue;
    }
    cast(rt,c,'vg_cleave');
    if(i===0)assert.equal(rt.souls,0);
    if(i===1||i===5)assert.ok(rt.slashes.some(s=>s.fullCircle&&s.radius===110));
    if(i===2)assert.ok(rt.projectiles.length>=21);
    if(i===3){
      const cd=rt.skillCds.vg_cleave;
      rt.skillCds.vg_cleave=0;rt.hp=rt.stats.maxHp;
      cast(rt,c,'vg_cleave');
      assert.ok(rt.skillCds.vg_cleave>cd);
    }
  }
});

test('camera keeps the off setting and caps heavy hits even at maximum strength',()=>{
  const {cameraShake}=mod('engine/combatEngine');
  assert.equal(cameraShake(12,0),0);
  assert.equal(cameraShake(12,100),5);
  assert.equal(cameraShake(12,65),3.25);
  assert.ok(cameraShake(3.5,65)<1.4);
  const {rt,c}=setup();
  rt.shakeMag=8;
  for(let i=0;i<5;i++)rt.update(.05,c,1280,720);
  assert.equal(rt.shakeMag,0);
});
test('dense impact particles stay bounded and expire in both detail modes',()=>{
  const {preferences}=mod('engine/preferences'),old=preferences.detail;
  try{
    for(const detail of [true,false]){
      preferences.detail=detail;
      const {rt,c}=setup();
      for(let i=0;i<500;i++)rt.spawnParticles(0,0,'#fff',42,230);
      assert.equal(rt.particles.length,detail?320:96);
      for(let i=0;i<15;i++)rt.update(.05,c,1280,720);
      assert.equal(rt.particles.length,0);
    }
  }finally{preferences.detail=old}
});


const {GameClock,Governor,frameStats,STEP}=mod('engine/performance');
const {Grid}=mod('engine/spatial');
test('Fixed simulation is independent of the presentation cap and ignores background gaps',()=>{
  for(const limit of [30,60,90,120,144]){
    const clock=new GameClock();
    let steps=0,frames=0;
    for(let i=0;i<=1440;i++){
      const frame=clock.advance(i*1000/144,limit);
      if(frame){steps+=frame.steps;frames++}
    }
    assert.ok(Math.abs(steps-1200)<=1,limit+' fps: '+steps);
    assert.ok(Math.abs(frames-1-10*limit)<=1);
    assert.equal(clock.advance(15000,limit).steps,12);
    clock.reset();
    assert.equal(clock.advance(60000,limit).steps,0);
  }
});
test('Slow frames trigger bounded quality changes, recovery waits for headroom',()=>{
  const g=new Governor();
  g.level=2;
  assert.equal(g.sample(25,30,60,2),2);
  assert.equal(g.sample(25,30,60,2),1);
  for(let i=0;i<7;i++)assert.equal(g.sample(60,3,60,2),1);
  assert.equal(g.sample(60,3,60,2),2);
  for(let i=0;i<10;i++)assert.equal(g.sample(60,3,144,2),2);
  assert.equal(g.sample(60,3,60,0),0);
  assert.equal(frameStats([100,...Array(99).fill(10)]).low,10);
});
test('Spatial lookup retains spawn order across cell boundaries and knockback',()=>{
  const grid=new Grid(), items=[{x:99,y:2},{x:-2,y:4},{x:20,y:0},{x:500,y:40}];
  grid.build(items,()=>20);
  assert.deepEqual(grid.query(54,0,40,[]),items.slice(0,3));
  items[1].x=480;
  grid.moved(items[1],-2,4);
  assert.deepEqual(grid.query(484,12,1,[]),[items[1],items[3]]);
  grid.build([],()=>1);
  assert.deepEqual(grid.query(484,12,1,[]),[]);
});
test('Dense volleys keep all damaging shots and do not reuse hit state',()=>{
  const {rt,c,target}=setup();
  rt.monsters.push(...Array.from({length:20},(_,i)=>({...target,id:'far'+i,x:target.x+800})));
  rt.spawnPlayerProjectiles(0,700,100,6,'fire',1,2,0,0,'#ffdc30',true);
  assert.equal(rt.projectiles.length,700);
  for(const p of rt.projectiles){p.hitIds.add(target.id);p.life=0;p.travelled=100;p.source=target}
  rt.updateProjectiles(STEP,c);
  assert.equal(rt.spent.length,640);
  rt.spawnPlayerProjectiles(0,1,540,6,'physical',1,2,0,0,'#ffdc30');
  const p=rt.projectiles[0];
  assert.equal(p.hitIds.size,0);
  assert.equal(p.source,undefined);
  assert.equal(p.travelled,0);
  rt.updateProjectiles(.05,c);
  assert.ok(p.hitIds.has(target.id));
});
test('Two simulated hours of updates, projectile and particle recycling',{skip:!process.env.EMBERS_SOAK},()=>{
  const {rt,c}=setup();
  rt.monsters.length=0;
  const mb=[];
  for(let sec=1;sec<=7200;sec++){
    rt.spawnPlayerProjectiles(0,8,250,5,'fire',1,0,0,0,'#ffdd77',true);
    rt.spawnParticles(rt.playerX,rt.playerY,'#ffdd77',12,100);
    for(let i=0;i<120;i++)rt.update(STEP,c,1280,720);
    if([300,1800,3600,5400,7200].includes(sec)){
      if(global.gc)global.gc();
      mb.push(+(process.memoryUsage().heapUsed/1048576).toFixed(1));
      assert.ok(rt.projectiles.length<100 && rt.spent.length<=640 && rt.sparks.length<=320);
      assert.equal(rt.particles.length,0);
    }
  }
  console.log('SOAK simulated seconds',rt.totalTime,'heap MB at 5/30/60/90/120 min',mb);
  assert.ok(Math.abs(rt.totalTime-7200)<.01);
  if(global.gc)assert.ok(mb.at(-1)-mb[0]<16);
});

const story=mod('engine/chronicle'), schools=mod('engine/schools'), plans=mod('engine/fitting');
test('Chapter I: legacy save, every clearing, puzzle reset, defense, seven bosses, home, replay and independent progress',()=>{
  let a=createDefaultAccountState();
  a.characters.push(createNewCharacter('同行','arcanist'));
  const hero=()=>guild.active(a);
  const save=()=>{a=importSaveCode(exportSaveCode(a));assert.ok(a)};
  save();
  assert.equal(story.record(hero()).scene,-1);
  a=story.storyChange(a,'read');
  const enter=(map)=>new DungeonCombatRuntime(map,hero(),{onMutateAccount(fn){a=fn(a)},onOpenNpcPanel(){},onRequestFloorChange(){}});
  for(let i=0;i<story.finale;i++){
    if(i===5){
      assert.throws(()=>story.groveMap(hero(),'normal'));
      a=story.storyChange(a,'mercy');
      assert.equal(story.storyChange(a,'fire'),a);
    }
    const map=story.groveMap(hero(),'normal',i+34);
    assert.equal(map.grove,i);
    const rt=enter(map);
    assert.ok(!rt.monsters.includes(rt.chapter.boss));
    const pos={x:map.spawnX,y:map.spawnY};
    for(const p of [...map.props,rt.chapter.boss])assert.ok(chartRoute(map,pos,p).length>0,'unreachable '+i+' '+p.id);
    const touch=id=>{
      const p=map.props.find(v=>v.id===id);
      rt.playerX=p.x;rt.playerY=p.y;
      assert.ok(rt.interactNearestProp(hero(),id),'touch '+id);
    };
    touch('memory');
    if(i===3){touch('bell-0');touch('bell-3');assert.equal(hero().bell.step,0)}
    for(let j=0;j<4;j++){
      touch('bell-'+j);
      if(rt.chapter.hold){
        for(let k=0;k<105;k++){
          rt.monsters.length=0;
          rt.chapter.tick(.1,hero());
        }
      }
      for(const m of [...rt.chapter.sentries])rt.handleMonsterDeath(m,hero());
      assert.equal(hero().bell.step,j+1);
      save();
      const back=enter(story.groveMap(hero(),'normal',123));
      assert.equal(back.map.props.filter(p=>p.opened).length,j+1);
      assert.equal(back.monsters.includes(back.chapter.boss),j===3);
    }
    const boss=rt.chapter.boss;
    assert.ok(rt.monsters.includes(boss));
    if(i===6){
      assert.equal(rt.hpFlasks,8);
      boss.hp=boss.maxHp*.66;rt.chapter.tick(.1,hero());assert.equal(rt.chapter.phase,2);
      boss.hp=boss.maxHp*.29;rt.chapter.tick(.1,hero());assert.equal(rt.chapter.phase,3);
    }
    rt.handleMonsterDeath(boss,hero());
    assert.equal(hero().bell.scene,i+1);
    const old=hero().gold;rt.handleMonsterDeath(boss,hero());assert.equal(hero().gold,old);
    save();
  }
  assert.equal(hero().bell.memories,127);
  assert.equal(a.characters[1].bell,undefined);
  a=story.storyChange(a,'home');
  assert.equal(story.storyChange(a,'home'),a);
  assert.equal(hero().bell.scene,8);
  assert.ok(enter(generateTownMap('normal')).map.props.find(p=>p.id==='workshop'));
  const replay=enter(story.groveMap(hero(),'normal'));
  assert.equal(replay.chapter.replay,true);
  const point=hero().passivePoints;replay.handleMonsterDeath(replay.chapter.boss,hero());
  assert.equal(hero().passivePoints,point);
  assert.equal(hero().bell.hunts,2);
  assert.equal(hero().unlockedFloorByDiff.normal,1);
});
test('All twelve schools need a real hand and core or forged ring, item score uses actual replacement and forge respects locks',()=>{
  assert.equal(schools.paths.length,12);
  for(const s of schools.paths){
    let a=createDefaultAccountState();
    const c=createNewCharacter('构筑',s.job);
    c.bell={scene:8,memories:0,step:0};c.equipment={};
    c.gold=3000;a.characters=[c];a.activeCharId=c.id;a.currencies.dust=200;
    a=plans.bindSchool(a,s.id,true);
    assert.equal(schools.resonance(guild.active(a)),undefined);
    a=guild.shop(a,plans.baseFor(s).id,true);
    const h=guild.active(a);
    h.equipment.mainHand=h.inventory.shift();
    a=plans.forge(a,true);
    const hero=guild.active(a),ring=hero.inventory[0];
    assert.equal(ring.uniqueId,'bell_'+s.id);
    assert.ok(plans.compareFit(hero,ring,'normal').delta>0);
    assert.equal(plans.forge(a,true,ring.uid),a);
    hero.equipment.ringLeft=hero.inventory.shift();
    assert.equal(schools.resonance(hero)?.id,s.id);
    assert.equal(new DungeonCombatRuntime(generateTownMap('normal'),hero,{onMutateAccount(){},onOpenNpcPanel(){},onRequestFloorChange(){}}).attuned,s.id);
    a=guild.shop(a,'oh_sh1',true);
    const uid=guild.active(a).inventory[0].uid;
    a=plans.forge(a,true,uid);
    assert.equal(guild.active(a).inventory[0].implicit.stat,s.support);
    assert.equal(plans.forge(a,true,uid),a);
    assert.ok(importSaveCode(exportSaveCode(a)));
  }
});
test('Telegraphed dodge, counter, break window, execution range and active block',()=>{
  const {rt,c,target:m}=setup();
  m.tier='boss';m.telegraph={kind:'slam',timer:.1,maxTimer:1,x:rt.playerX,y:rt.playerY,radius:90};
  rt.triggerDash();assert.ok(rt.retaliation>0&&rt.dashCd<2);
  rt.applyDamageToMonster(m,10,false,'physical',c);
  assert.equal(rt.retaliation,0);assert.equal(m.stagger,38);
  for(let j=0;j<3;j++)rt.applyDamageToMonster(m,10,false,'physical',c,false,undefined,'art_sword');
  assert.equal(m.brokenFor,3);assert.equal(m.telegraph,undefined);
  m.x+=200;assert.equal(rt.executeBoss(c),false);m.x-=200;
  assert.equal(rt.executeBoss(c),true);assert.equal(rt.executeBoss(c),false);
  rt.iframeTimer=0;c.equipment.offHand=generateEquipment({forceBaseId:'oh_sh1',forceSlot:'offHand',forceRarity:'common',classId:c.classId,iLvl:1,magicFind:0});
  const hp=rt.hp,enemy=m.hp;rt.parry(c);rt.damagePlayer(50,'physical',c,m);
  assert.equal(hp,rt.hp);assert.ok(m.hp<enemy);
});
test('Seven reactions consume their setup, hit neighbors and never chain recursively',()=>{
  for(const [buff,skill,e,w] of [['frozenTimer','art_sword','fire','sw_1'],['mark','sr_pierce','physical','bw_1'],['wet','ar_chain_lightning','lightning','st_1'],['poisonTimer','art_bow','fire','bw_1'],['burnTime','vg_whirlwind','physical','sw_1'],['bleedTimer','vg_cleave','physical','sc_1'],['gravity','ar_meteor','fire','st_1']]){
    const {rt,c,target:m}=setup();
    c.equipment.mainHand=gear(w);m[buff]=3;
    const other={...m,x:m.x+20,id:'other'};rt.monsters.push(other);
    rt.applyDamageToMonster(m,100,false,e,c,false,undefined,skill);
    assert.ok(other.hp<other.maxHp,buff);assert.equal(m[buff],0,buff);
  }
});
test('All seven weapon arts and three different AI decisions execute',()=>{
  for(const id of Object.keys(guild.armory)){
    const {rt,c,target}=setup();c.equipment.mainHand=gear(id);
    rt.startArt(c);rt.tickArt(.9,c);rt.releaseArt(c);
    assert.ok(rt.techniqueCd>0&& (target.hp<target.maxHp||rt.projectiles.length),id);
  }
  const {rt,c,target:m}=setup();
  const ally={...m,x:m.x+24,hp:50,maxHp:100,id:'ally',tactic:1};rt.monsters.push(ally);
  m.tactic=2;rt.steer(m,.1,44,-44,0,true,50,c);assert.ok(ally.hp>50);
  m.tactic=0;m.think=m.actionAt=0;rt.steer(m,.1,44,-44,0,true,50,c);assert.ok(m.brace>0);
  m.tactic=3;m.think=m.actionAt=0;rt.steer(m,.1,44,-44,0,true,50,c);assert.ok(m.windup);
});
