import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createNewGameSave, executeMonth } from './calendarEngine';
import {
  buyShopItem,
  checkWardrobeLayerCompatibility,
  equipEquipmentItem,
  equipOutfit,
  equipWardrobeLayer,
  sellInventoryItem,
  switchOutfitContext,
  useInventoryItem,
  useShopService,
} from './economyEngine';
import {
  checkPromotionExamEligibility,
  takeAcademyClass,
  takePromotionExam,
} from './academyEngine';
import {
  hasCompetedInFestivalThisYear,
  participateInFestival,
} from './festivalEngine';
import {
  executeBattleAction,
  getNicolCombatProfile,
  resolveExplorationTile,
  startBattle,
} from './adventureEngine';
import {
  ensureRegionInitializedInSave,
  findPlayerPathToTile,
  findShortestPath,
  getAvailableMapInteraction,
  hasLineOfSight,
  interactOnMap,
  movePlayerOnMap,
  resolveMapAfterBattle,
} from './topDownEngine';
import {
  advanceWalkCycle,
  createFootstepDustParticles,
  getFootstepFootForFrame,
  getFootstepSurfaceForTerrain,
  getTopDownEquipmentAnchors,
  getWalkFramePath,
  getWalkSheetBackgroundPosition,
  interpolateTilePosition,
  NICOL_WALK_SHEET,
  pruneExpiredDustParticles,
  resolveJoystickDirection,
} from './walkAnimation';
import { evaluateAllEndings } from './endingEngine';
import { getLifeStageForAge } from './statEngine';
import { ADVENTURE_REGIONS, ENEMIES, getRegionById } from '../data/adventure';
import { ITEMS } from '../data/items';
import { NPCS } from '../data/npcs';
import { parseImportedSaveJson, validateAndMigrateSave } from '../services/saveService';
import type { Direction, MonthPlan } from '../types/game';

function makeSeededSave(overrides?: Partial<Parameters<typeof createNewGameSave>[0]>) {
  return createNewGameSave({
    lastName: 'Navarro',
    mode: 'full_story',
    difficulty: 'normal',
    birthdayMonth: 5,
    guardianSignId: 'lucero_alba',
    backgroundId: 'taller_libros',
    seed: 123456,
    ...overrides,
  });
}

// --- Phase 1 Preserved Core Tests ---
test('1. Calendar executes 3 periods cleanly and blocks duplicate turn execution', () => {
  const save = makeSeededSave();
  const plan: MonthPlan = {
    forTurnIndex: 0,
    periods: ['jugar_jardin', 'leer_cuentos', 'ayudar_hogar_infantil'],
  };

  const res1 = executeMonth(save, plan);
  assert.equal(res1.ok, true);
  assert.equal(res1.save.calendar.turnIndex, 1);
  assert.equal(res1.save.calendar.month, 4);
  assert.equal(res1.log?.periodResults.length, 3);

  const dup = executeMonth(res1.save, plan);
  assert.equal(dup.ok, false);
  assert.equal(dup.save.calendar.turnIndex, 1);
});

test('2. Insufficient funds block expensive plan and shop purchases', () => {
  const poorSave = { ...makeSeededSave(), gold: 10 };
  const plan: MonthPlan = {
    forTurnIndex: 0,
    periods: ['dibujar_acuarelas', 'dibujar_acuarelas', 'dibujar_acuarelas'],
  };
  const monthRes = executeMonth(poorSave, plan);
  assert.equal(monthRes.ok, false);

  const buyRes = buyShopItem(poorSave, 'libro_fabulas', 'libreria_tomas');
  assert.equal(buyRes.ok, false);
  assert.equal(buyRes.save.gold, 10);
});

test('3. Life stage transitions and adult outfit restrictions on child stage', () => {
  assert.equal(getLifeStageForAge(6), 'child');
  assert.equal(getLifeStageForAge(10), 'preteen');
  assert.equal(getLifeStageForAge(14), 'teen');
  assert.equal(getLifeStageForAge(18), 'adult');

  const childSave = makeSeededSave({ mode: 'full_story' });
  const forcedAdultEquip = equipOutfit(
    { ...childSave, ownedOutfits: [...childSave.ownedOutfits, 'adulta_profesional'] },
    'adulta_profesional',
  );
  assert.equal(forcedAdultEquip.ok, false);
});

test('4. Save JSON import rejects malformed payload and migrates legacy v1/v2 saves to v3 (v2.1)', () => {
  const bad = parseImportedSaveJson('{"not":"valid"}');
  assert.equal(bad.ok, false);

  const legacyPhase1 = {
    ...makeSeededSave(),
    saveVersion: 1,
    academies: undefined,
    wardrobeLayers: undefined,
    festivalHistory: undefined,
    equippedShieldId: undefined,
    activeOutfitContext: undefined,
    outfitLoadouts: undefined,
    activeCompanionId: undefined,
    mapExplorationState: undefined,
    audioSettings: {
      musicVolume: 0.5,
      ambientVolume: 0.3,
      sfxVolume: 0.6,
      muted: false,
      ambientEnabled: false,
    },
  };
  const migrated = validateAndMigrateSave(legacyPhase1);
  assert.ok(migrated);
  assert.equal(migrated.saveVersion, 3);
  assert.equal(migrated.audioSettings.musicEnabled, true);
  assert.equal(migrated.audioSettings.ambientEnabled, true);
  assert.equal(migrated.activeOutfitContext, 'hogar');
  assert.equal(migrated.activeCompanionId, 'clara');
  assert.ok(migrated.outfitLoadouts.aventura);
  assert.ok(migrated.outfitLoadouts.combate);
  assert.ok(Array.isArray(migrated.certificates));
  assert.ok(Array.isArray(migrated.wardrobeLayers.ownedLayerIds));
});

// --- Phase 2 / v2.0 System Tests ---
test('5. Academy progression blocks premature exam and promotes Inicial -> Básico with certificate', () => {
  let save = makeSeededSave();

  const earlyExam = takePromotionExam(save, 'estudios_generales');
  assert.equal(earlyExam.ok, false);

  const c1 = takeAcademyClass(save, 'estudios_generales');
  assert.equal(c1.ok, true);
  save = c1.save;

  const c2 = takeAcademyClass(save, 'estudios_generales');
  assert.equal(c2.ok, true);
  save = c2.save;

  const check = checkPromotionExamEligibility(save, 'estudios_generales');
  assert.equal(check.eligible, true);
  assert.equal(check.nextRankName, 'Básico');

  const exam = takePromotionExam(save, 'estudios_generales');
  assert.equal(exam.ok, true);
  assert.equal(exam.save.academies.estudios_generales.rankIndex, 1);
  assert.equal(exam.save.certificates.length, 1);
  assert.equal(exam.save.certificates[0].rankName, 'Básico');
});

test('6. Multi-shop economy supports buying, selling, inventory use, and Posada recovery service', () => {
  let save = makeSeededSave();
  const goldBefore = save.gold;

  const buy = buyShopItem(save, 'tonico_herbal', 'herboristeria_brisa');
  assert.equal(buy.ok, true);
  assert.equal(buy.save.gold, goldBefore - 60);
  assert.ok(buy.save.visitedShops.includes('herboristeria_brisa'));
  save = buy.save;

  const sell = sellInventoryItem(save, 'tonico_herbal', 'libreria_tomas');
  assert.equal(sell.ok, true);
  assert.equal(sell.save.gold, goldBefore - 60 + 28);
  save = sell.save;

  save = { ...save, wellbeing: { ...save.wellbeing, energy: 40, stress: 50 } };
  const srv = useShopService(save, 'posada_cerezo');
  assert.equal(srv.ok, true);
  assert.ok(srv.save.wellbeing.energy > 40);
  assert.ok(srv.save.wellbeing.stress < 50);

  const useRes = useInventoryItem(srv.save, 'merienda_frutas');
  assert.equal(useRes.ok, true);
});

test('7. Modular wardrobe equips compatible layer and rejects incompatible pose or stage cleanly', () => {
  const childSave = { ...makeSeededSave(), activePoseKey: 'neutral' };

  const eq = equipWardrobeLayer(childSave, 'lazo_rosa_alba');
  assert.equal(eq.ok, true);
  assert.equal(eq.save.wardrobeLayers.equipped.head, 'lazo_rosa_alba');

  const sleepSave = { ...childSave, activePoseKey: 'sueno' };
  const badPose = equipWardrobeLayer(sleepSave, 'lazo_rosa_alba');
  assert.equal(badPose.ok, false);

  const stageCheck = checkWardrobeLayerCompatibility(childSave, 'gafas_estudio', 'neutral');
  assert.equal(stageCheck.compatible, false);
});

test('8. Seasonal festival competition runs deterministically, updates rival memory, and blocks duplicate participation', () => {
  const springSave = makeSeededSave();
  assert.equal(hasCompetedInFestivalThisYear(springSave, 'festival_primavera'), false);

  const res = participateInFestival(springSave, 'festival_primavera');
  assert.equal(res.ok, true);
  assert.ok(res.participation);
  assert.equal(res.save.festivalHistory.length, 1);
  assert.equal(res.save.rivalStates.rival_sofia.encounters, 1);

  const dup = participateInFestival(res.save, 'festival_primavera');
  assert.equal(dup.ok, false);
  assert.equal(dup.save.festivalHistory.length, 1);

  const winterWrong = participateInFestival(springSave, 'festival_invierno');
  assert.equal(winterWrong.ok, false);
});

test('9. Exploration tile discovery and turn-based combat execute and resolve cleanly', () => {
  let save = makeSeededSave();
  const chestRes = resolveExplorationTile(save, 'bosque_luciernagas', 'chest');
  assert.ok(chestRes.save.gold > save.gold);
  save = chestRes.save;

  const battle = startBattle(save, 'bosque_luciernagas', 'brote_luci');
  assert.ok(battle);
  assert.equal(battle.status, 'active');

  const step1 = executeBattleAction(save, battle, 'defend');
  assert.equal(step1.battle.turn, 2);

  const esc = executeBattleAction(step1.save, step1.battle, 'escape');
  assert.equal(esc.battle.status, 'escaped');
});

test('10. Endings evaluation prioritizes earned prestigious epilogues deterministically', () => {
  const scholarSave = {
    ...makeSeededSave(),
    age: 18,
    lifeStage: 'adult' as const,
    stats: {
      ...makeSeededSave().stats,
      intelligence: 170,
      discipline: 120,
    },
    reputations: {
      ...makeSeededSave().reputations,
      academic: 80,
    },
    certificates: [
      { id: 'c1', disciplineId: 'estudios_generales', disciplineName: 'Estudios', rankIndex: 1 as const, rankName: 'Básico', awardedYear: 2, awardedMonth: 4, teacherName: 'Elena' },
      { id: 'c2', disciplineId: 'matematica', disciplineName: 'Matemática', rankIndex: 1 as const, rankName: 'Básico', awardedYear: 3, awardedMonth: 5, teacherName: 'Elena' },
      { id: 'c3', disciplineId: 'literatura', disciplineName: 'Literatura', rankIndex: 2 as const, rankName: 'Intermedio', awardedYear: 4, awardedMonth: 6, teacherName: 'Elena' },
    ],
  };

  const evalRes = evaluateAllEndings(scholarSave);
  assert.equal(evalRes.primaryEnding.id, 'end_directora_academia');
});

// --- v2.1 Top-Down Exploration, Visible Pursuing Enemies, Battle, Equipment & Activity Tests ---
test('11. Top-down exploration blocks trees/water, moves Nicol + Clara follower, reveals fog, and opens chests once', () => {
  let save = ensureRegionInitializedInSave(makeSeededSave(), 'bosque_luciernagas');
  const startProg = save.mapExplorationState.bosque_luciernagas;
  assert.deepEqual(startProg.playerPos, { r: 4, c: 1 });

  // Left from (4,1) is tree at (4,0) -> MUST block
  const blocked = movePlayerOnMap(save, 'bosque_luciernagas', 'left');
  assert.equal(blocked.moved, false);
  assert.equal(blocked.blocked, true);
  assert.deepEqual(blocked.progress.playerPos, { r: 4, c: 1 });

  // Right to (4,2) is walkable dirt -> moves Nicol & moves Clara to (4,1)
  const step1 = movePlayerOnMap(blocked.save, 'bosque_luciernagas', 'right');
  assert.equal(step1.moved, true);
  assert.deepEqual(step1.progress.playerPos, { r: 4, c: 2 });
  assert.deepEqual(step1.progress.companionPos, { r: 4, c: 1 });
  assert.ok(step1.progress.discoveredTiles.length > startProg.discoveredTiles.length);

  // Move down to chest at (6,1): (4,2)->(5,2)->(6,2)->(6,1)
  let s = movePlayerOnMap(step1.save, 'bosque_luciernagas', 'down').save;
  s = movePlayerOnMap(s, 'bosque_luciernagas', 'down').save;
  const goldBeforeChest = s.gold;
  const chestStep = movePlayerOnMap(s, 'bosque_luciernagas', 'left');
  assert.equal(chestStep.eventKind, 'chest');
  assert.ok(chestStep.save.gold > goldBeforeChest);
  assert.ok(chestStep.progress.openedChests.includes('6,1'));

  // Re-entering same chest tile must NOT grant duplicate gold
  const backOut = movePlayerOnMap(chestStep.save, 'bosque_luciernagas', 'right').save;
  const goldBeforeRepeat = backOut.gold;
  const repeatChest = movePlayerOnMap(backOut, 'bosque_luciernagas', 'left');
  assert.equal(repeatChest.save.gold, goldBeforeRepeat);
});

test('12. Visible enemies use BFS pathfinding around water/trees, chase on LOS, and persist defeat/escape on map', () => {
  const region = getRegionById('bosque_luciernagas')!;
  // Path from left side (4,3) across bridge (3,6)-(3,7) to right side (4,9) must avoid water
  const path = findShortestPath(region.topDownMap, { r: 4, c: 3 }, { r: 4, c: 9 });
  assert.ok(path.length > 0);
  assert.ok(path.some((p) => p.r === 3 && p.c === 6), 'Path must cross bridge around water');
  assert.equal(hasLineOfSight(region.topDownMap, { r: 4, c: 1 }, { r: 4, c: 5 }), true);

  // Place player next to enemy bosque_e1 (4,5) -> enemy detects and pursues into contact
  let save = ensureRegionInitializedInSave(makeSeededSave(), 'bosque_luciernagas');
  const prog = save.mapExplorationState.bosque_luciernagas;
  save = {
    ...save,
    mapExplorationState: {
      ...save.mapExplorationState,
      bosque_luciernagas: {
        ...prog,
        playerPos: { r: 4, c: 3 },
      },
    },
  };
  const stepToward = movePlayerOnMap(save, 'bosque_luciernagas', 'right'); // Nicol -> (4,4), enemy at (4,5) chases -> (4,4) contact!
  assert.equal(stepToward.eventKind, 'battle');
  assert.equal(stepToward.triggerBattle?.spawnId, 'bosque_e1');

  // Resolve victory -> bosque_e1 marked derrotado permanently on map
  const afterVictory = resolveMapAfterBattle(
    stepToward.save,
    'bosque_luciernagas',
    'bosque_e1',
    'victory',
  );
  const e1After = afterVictory.mapExplorationState.bosque_luciernagas.enemies.find(
    (e) => e.spawnId === 'bosque_e1',
  );
  assert.equal(e1After?.aiState, 'derrotado');

  // Resolve escape -> enemy gets cooldown > 0 preventing instant re-aggro
  const afterEscape = resolveMapAfterBattle(
    stepToward.save,
    'bosque_luciernagas',
    'bosque_e1',
    'escaped',
  );
  const e1Esc = afterEscape.mapExplorationState.bosque_luciernagas.enemies.find(
    (e) => e.spawnId === 'bosque_e1',
  );
  assert.ok((e1Esc?.cooldownTurns ?? 0) >= 2);
});

test('13. Shield equipment boosts defense, Clara assists in combat, and victory drops loot', () => {
  let save = { ...makeSeededSave(), gold: 300 };
  const baseProfile = getNicolCombatProfile(save);
  const buyShield = buyShopItem(save, 'escudo_roble', 'armeria_roble');
  assert.equal(buyShield.ok, true);
  const eqShield = equipEquipmentItem(buyShield.save, 'escudo_roble');
  assert.equal(eqShield.ok, true);
  save = eqShield.save;

  const shieldedProfile = getNicolCombatProfile(save);
  assert.ok(shieldedProfile.defense > baseProfile.defense);

  let battle = startBattle(save, 'bosque_luciernagas', 'brote_luci', 'bosque_e1')!;
  assert.ok(battle.ally);
  assert.equal(battle.ally?.id, 'clara');

  // Fight until victory using attack/skill
  let guard = 0;
  while (battle.status === 'active' && guard < 15) {
    const res = executeBattleAction(save, battle, 'attack');
    save = res.save;
    battle = res.battle;
    guard++;
  }
  assert.equal(battle.status, 'victory');
  assert.ok(save.futureExtensions.defeatedEnemyIds.includes('brote_luci'));
});

test('14. Context outfit loadouts switch cleanly (Hogar <-> Aventura) without overwriting saved profiles', () => {
  let save = { ...makeSeededSave(), gold: 400 };
  save = buyShopItem(save, 'baston_roble', 'armeria_roble').save;
  save = buyShopItem(save, 'escudo_roble', 'armeria_roble').save;

  // Switch to aventura and equip weapon + shield there
  save = switchOutfitContext(save, 'aventura');
  save = equipEquipmentItem(save, 'baston_roble').save;
  save = equipEquipmentItem(save, 'escudo_roble').save;
  assert.equal(save.equippedWeaponId, 'baston_roble');
  assert.equal(save.equippedShieldId, 'escudo_roble');

  // Return to hogar -> clean social outfit without weapon/shield
  save = switchOutfitContext(save, 'hogar');
  assert.equal(save.activeOutfitContext, 'hogar');
  assert.equal(save.equippedWeaponId, null);
  assert.equal(save.equippedShieldId, null);

  // Return to aventura -> weapon & shield automatically restored!
  save = switchOutfitContext(save, 'aventura');
  assert.equal(save.equippedWeaponId, 'baston_roble');
  assert.equal(save.equippedShieldId, 'escudo_roble');
});

test('15. Activity execution attaches grade and exact before->after numeric snapshots once', () => {
  const save = makeSeededSave();
  const plan: MonthPlan = {
    forTurnIndex: 0,
    periods: ['jugar_jardin', 'leer_cuentos', 'descanso_hogar'],
  };
  const res = executeMonth(save, plan);
  assert.equal(res.ok, true);
  assert.equal(res.log?.periodResults.length, 3);
  for (const pr of res.log!.periodResults) {
    assert.ok(pr.grade);
    assert.ok(pr.beforeSnapshot);
    assert.ok(pr.afterSnapshot);
    assert.equal(pr.afterSnapshot!.gold - pr.beforeSnapshot!.gold, pr.goldDelta);
  }
});

test('16. Data integrity: all 10 NPCs have portraits, all 30 items have icons, all 9 enemies have battle sprites, and all 4 regions have 10x14 maps', () => {
  assert.equal(NPCS.length, 10);
  for (const npc of NPCS) {
    assert.ok(npc.portraitSrc && npc.portraitSrc.startsWith('/assets/characters/npcs/'), `Missing portrait for ${npc.id}`);
  }
  assert.equal(ITEMS.length, 30);
  for (const item of ITEMS) {
    assert.ok(item.iconPath && item.iconPath.startsWith('/assets/items/'), `Missing icon for ${item.id}`);
  }
  assert.equal(ENEMIES.length, 9);
  for (const enemy of ENEMIES) {
    assert.ok(enemy.battleSpriteSrc && enemy.battleSpriteSrc.startsWith('/assets/enemies/'), `Missing battle sprite for ${enemy.id}`);
  }
  assert.equal(ADVENTURE_REGIONS.length, 4);
  for (const reg of ADVENTURE_REGIONS) {
    assert.equal(reg.topDownMap.length, 10);
    assert.equal(reg.topDownMap[0].length, 14);
    assert.ok(reg.enemySpawns.length >= 4);
  }
});

test('17. v2.2 Walk Spritesheet: all 24 sliced 256x256 RGBA PNG cells and 1536x1024 aligned sheet exist with strict 6x4 row mapping', () => {
  const dirs: Direction[] = ['down', 'left', 'right', 'up'];
  const sheetDiskPath = path.join(process.cwd(), 'public', NICOL_WALK_SHEET.alignedSheetSrc);
  assert.equal(fs.existsSync(sheetDiskPath), true, 'Aligned runtime walk sheet must exist');
  const sheetBuf = fs.readFileSync(sheetDiskPath);
  // Verify PNG IHDR: width=1536, height=1024, colorType=6 (RGBA)
  assert.equal(sheetBuf.readUInt32BE(16), 1536);
  assert.equal(sheetBuf.readUInt32BE(20), 1024);
  assert.equal(sheetBuf[25], 6);

  let verifiedCells = 0;
  for (let row = 0; row < dirs.length; row++) {
    const dir = dirs[row];
    for (let col = 0; col < 6; col++) {
      const frameUrl = getWalkFramePath(dir, col);
      const frameDiskPath = path.join(process.cwd(), 'public', frameUrl);
      assert.equal(fs.existsSync(frameDiskPath), true, `Missing sliced frame ${frameUrl}`);
      const frameBuf = fs.readFileSync(frameDiskPath);
      assert.equal(frameBuf.readUInt32BE(16), 256);
      assert.equal(frameBuf.readUInt32BE(20), 256);
      assert.equal(frameBuf[25], 6);

      const bgPos = getWalkSheetBackgroundPosition(dir, col);
      assert.equal(bgPos.row, row);
      assert.equal(bgPos.col, col);
      verifiedCells++;
    }
  }
  assert.equal(verifiedCells, 24);
});

test('18. v2.2 Walk Animation Cycle loops continuously 0..5 at configurable FPS', () => {
  let frame = 0;
  let rem = 0;
  const visited: number[] = [frame];
  // 10 FPS -> 100ms per frame; stepping 6 times loops back cleanly to 0
  for (let i = 0; i < 6; i++) {
    const next = advanceWalkCycle(frame, rem, 100, 10);
    frame = next.frame;
    rem = next.remainderMs;
    visited.push(frame);
  }
  assert.deepEqual(visited, [0, 1, 2, 3, 4, 5, 0]);
});

test('19. v2.2 Virtual Analog Joystick resolves strictly 4 cardinal directions, clamps knob, respects deadzone, and prevents diagonals', () => {
  const dead = resolveJoystickDirection(4, 3, 40, 0.24);
  assert.equal(dead.direction, null);

  const right = resolveJoystickDirection(55, 18, 40, 0.24);
  assert.equal(right.direction, 'right');
  assert.ok(Math.hypot(right.clampedX, right.clampedY) <= 40.01);

  const left = resolveJoystickDirection(-42, -10, 40, 0.24);
  assert.equal(left.direction, 'left');

  const down = resolveJoystickDirection(12, 38, 40, 0.24);
  assert.equal(down.direction, 'down');

  const up = resolveJoystickDirection(-8, -36, 40, 0.24);
  assert.equal(up.direction, 'up');
});

test('20. v2.2 Tap-to-Walk BFS routes around obstacles orthogonally and interactOnMap handles chests/exit/camp', () => {
  const save = ensureRegionInitializedInSave(makeSeededSave(), 'bosque_luciernagas');
  const prog = save.mapExplorationState.bosque_luciernagas;
  assert.deepEqual(prog.playerPos, { r: 4, c: 1 });

  // Target tile (7,2) is discovered walkable chest/grass near spawn; verify orthogonal steps only
  const plan = findPlayerPathToTile(save, 'bosque_luciernagas', { r: 7, c: 2 });
  assert.equal(plan.reachable, true);
  assert.ok(plan.coords.length >= 3);
  let prev = prog.playerPos;
  for (const step of plan.coords) {
    assert.equal(Math.abs(step.r - prev.r) + Math.abs(step.c - prev.c), 1, 'Steps must be strictly orthogonal');
    prev = step;
  }

  // Blocked tree at (0,0) and undiscovered far tile (8,12) must be rejected
  assert.equal(findPlayerPathToTile(save, 'bosque_luciernagas', { r: 0, c: 0 }).reachable, false);
  assert.equal(findPlayerPathToTile(save, 'bosque_luciernagas', { r: 8, c: 12 }).reachable, false);

  // Move Nicol next to chest (6,1) at (6,2) facing left and use independent Action button
  const atChestAdjacent = {
    ...save,
    mapExplorationState: {
      ...save.mapExplorationState,
      bosque_luciernagas: {
        ...prog,
        playerPos: { r: 6, c: 2 },
        playerFacing: 'left' as const,
      },
    },
  };
  const prompt = getAvailableMapInteraction(atChestAdjacent, 'bosque_luciernagas');
  assert.equal(prompt.kind, 'chest');
  const interacted = interactOnMap(atChestAdjacent, 'bosque_luciernagas');
  assert.equal(interacted.kind, 'chest');
  assert.ok(interacted.save.gold > save.gold);
  assert.ok(interacted.save.mapExplorationState.bosque_luciernagas.openedChests.includes('6,1'));
});

test('21. v2.2 Top-Down Directional Equipment Anchors adapt z-order and skip incompatible back-view overlays', () => {
  const downAnchors = getTopDownEquipmentAnchors('down', 0);
  assert.equal(downAnchors.staffOrb.compatible, true);
  assert.equal(downAnchors.shield.zOrder, 'front');
  assert.equal(downAnchors.glasses.compatible, true);
  assert.equal(downAnchors.chestArmor.compatible, true);

  const upAnchors = getTopDownEquipmentAnchors('up', 2);
  assert.equal(upAnchors.staffOrb.compatible, true);
  assert.equal(upAnchors.shield.zOrder, 'back');
  assert.equal(upAnchors.glasses.compatible, false);
  assert.equal(upAnchors.neckAccessory.compatible, false);
  assert.equal(upAnchors.chestArmor.compatible, false);
});

test('22. Synchronized Footsteps fire strictly on spritesheet contact frames 1 (left) and 4 (right) across FPS presets', () => {
  assert.equal(getFootstepFootForFrame(0), null);
  assert.equal(getFootstepFootForFrame(1), 'left');
  assert.equal(getFootstepFootForFrame(2), null);
  assert.equal(getFootstepFootForFrame(3), null);
  assert.equal(getFootstepFootForFrame(4), 'right');
  assert.equal(getFootstepFootForFrame(5), null);

  for (const fps of [8, 9, 10, 12]) {
    const stepMs = 1000 / fps;
    let frame = 0;
    let rem = 0;
    const events: { frame: number; foot: string | null }[] = [];
    for (let i = 0; i < 6; i++) {
      const next = advanceWalkCycle(frame, rem, stepMs + 0.01, fps);
      frame = next.frame;
      rem = next.remainderMs;
      events.push({ frame, foot: next.footstepFoot });
    }
    assert.deepEqual(events, [
      { frame: 1, foot: 'left' },
      { frame: 2, foot: null },
      { frame: 3, foot: null },
      { frame: 4, foot: 'right' },
      { frame: 5, foot: null },
      { frame: 0, foot: null },
    ]);
  }
});

test('23. Footstep Dust Particles adapt to tile terrain, kick opposite walking direction, interpolate smoothly, and prune on expiry', () => {
  assert.equal(getFootstepSurfaceForTerrain('grass'), 'grass');
  assert.equal(getFootstepSurfaceForTerrain('dirt'), 'dirt');
  assert.equal(getFootstepSurfaceForTerrain('stone'), 'stone');
  assert.equal(getFootstepSurfaceForTerrain('sand'), 'sand');
  assert.equal(getFootstepSurfaceForTerrain('snow'), 'snow');
  assert.equal(getFootstepSurfaceForTerrain('bridge'), 'wood');
  assert.equal(getFootstepSurfaceForTerrain('exit'), 'magic');

  // Mid-stride interpolation check
  const mid = interpolateTilePosition({ r: 4, c: 1 }, { r: 4, c: 2 }, 95, 190);
  assert.equal(mid.row, 4);
  assert.equal(mid.col, 1.5);

  // Walking right -> dust kicks leftward (negative driftX)
  const rightDirt = createFootstepDustParticles({
    tileX: 2.5,
    tileY: 4,
    facing: 'right',
    terrain: 'dirt',
    foot: 'left',
    now: 1000,
    seed: 1,
  });
  assert.equal(rightDirt.length, 3);
  assert.equal(rightDirt[0].surface, 'dirt');
  assert.equal(rightDirt[0].foot, 'left');
  assert.ok(rightDirt[0].driftX < 0, 'Walking right must kick dust left behind Nicol');

  // Walking left -> dust kicks rightward (positive driftX)
  const leftSnow = createFootstepDustParticles({
    tileX: 2.5,
    tileY: 4,
    facing: 'left',
    terrain: 'snow',
    foot: 'right',
    now: 1000,
    seed: 2,
  });
  assert.equal(leftSnow[0].surface, 'snow');
  assert.equal(leftSnow[0].foot, 'right');
  assert.ok(leftSnow[0].driftX > 0, 'Walking left must kick dust right behind Nicol');

  // Pruning removes expired particles and respects maxActive cap
  const alive = pruneExpiredDustParticles([...rightDirt, ...leftSnow], 1100, 4);
  assert.equal(alive.length, 4);
  const expired = pruneExpiredDustParticles([...rightDirt, ...leftSnow], 2000);
  assert.equal(expired.length, 0);
});
