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
  strict: true, skipLibCheck: true, types: [], noEmitOnError: true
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
      const map = generateDungeonMap({ difficulty, globalFloor: Math.min(i, 25),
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
