import { getEnemyById, getRegionById } from '../data/adventure';
import type {
  AdventureRegion,
  Direction,
  GameSave,
  GridCoord,
  RegionExplorationProgress,
  TopDownTerrain,
  WorldEnemyState,
} from '../types/game';
import { appendFinanceEntry } from './economyEngine';
import { applySkillDeltas, applyWellbeingDeltas } from './statEngine';

const BLOCKING_TERRAINS: Set<TopDownTerrain> = new Set([
  'water',
  'tree',
  'rock',
  'cliff',
  'ruins',
]);

const OPAQUE_TERRAINS: Set<TopDownTerrain> = new Set([
  'tree',
  'rock',
  'cliff',
  'ruins',
]);

export function coordKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function isTerrainWalkable(terrain: TopDownTerrain | undefined): boolean {
  if (!terrain) return false;
  return !BLOCKING_TERRAINS.has(terrain);
}

export function isTerrainOpaque(terrain: TopDownTerrain | undefined): boolean {
  if (!terrain) return true;
  return OPAQUE_TERRAINS.has(terrain);
}

export function directionDelta(dir: Direction): GridCoord {
  switch (dir) {
    case 'up':
      return { r: -1, c: 0 };
    case 'down':
      return { r: 1, c: 0 };
    case 'left':
      return { r: 0, c: -1 };
    case 'right':
      return { r: 0, c: 1 };
  }
}

export function getDirectionBetween(from: GridCoord, to: GridCoord): Direction {
  const dr = to.r - from.r;
  const dc = to.c - from.c;
  if (Math.abs(dc) >= Math.abs(dr)) {
    return dc >= 0 ? 'right' : 'left';
  }
  return dr >= 0 ? 'down' : 'up';
}

export function revealFogAround(
  map: TopDownTerrain[][],
  center: GridCoord,
  radius: number,
  existing: string[],
): string[] {
  const rows = map.length;
  const cols = map[0]?.length ?? 0;
  const set = new Set<string>(existing);
  for (let r = Math.max(0, center.r - radius); r <= Math.min(rows - 1, center.r + radius); r++) {
    for (let c = Math.max(0, center.c - radius); c <= Math.min(cols - 1, center.c + radius); c++) {
      const dist = Math.hypot(r - center.r, c - center.c);
      if (dist <= radius + 0.35) {
        set.add(coordKey(r, c));
      }
    }
  }
  return Array.from(set);
}

export function hasLineOfSight(
  map: TopDownTerrain[][],
  from: GridCoord,
  to: GridCoord,
): boolean {
  let r0 = from.r;
  let c0 = from.c;
  const r1 = to.r;
  const c1 = to.c;
  const dr = Math.abs(r1 - r0);
  const dc = Math.abs(c1 - c0);
  const sr = r0 < r1 ? 1 : -1;
  const sc = c0 < c1 ? 1 : -1;
  let err = dc - dr;

  while (true) {
    if (!(r0 === from.r && c0 === from.c) && !(r0 === r1 && c0 === c1)) {
      if (isTerrainOpaque(map[r0]?.[c0])) {
        return false;
      }
    }
    if (r0 === r1 && c0 === c1) break;
    const e2 = 2 * err;
    if (e2 > -dr) {
      err -= dr;
      c0 += sc;
    }
    if (e2 < dc) {
      err += dc;
      r0 += sr;
    }
  }
  return true;
}

/**
 * Shortest-path BFS on the walkable top-down tile grid avoiding terrain obstacles and occupied tiles.
 * Returns the sequence of tiles AFTER `start` up to `goal`, or empty array if unreachable.
 */
export function findShortestPath(
  map: TopDownTerrain[][],
  start: GridCoord,
  goal: GridCoord,
  blockedKeys: Set<string> = new Set(),
): GridCoord[] {
  if (start.r === goal.r && start.c === goal.c) return [];
  const rows = map.length;
  const cols = map[0]?.length ?? 0;
  const goalKey = coordKey(goal.r, goal.c);
  const visited = new Set<string>([coordKey(start.r, start.c)]);
  const parent = new Map<string, GridCoord>();
  const queue: GridCoord[] = [start];
  const dirs: GridCoord[] = [
    { r: -1, c: 0 },
    { r: 1, c: 0 },
    { r: 0, c: -1 },
    { r: 0, c: 1 },
  ];

  let found = false;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.r === goal.r && curr.c === goal.c) {
      found = true;
      break;
    }
    for (const d of dirs) {
      const nr = curr.r + d.r;
      const nc = curr.c + d.c;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const k = coordKey(nr, nc);
      if (visited.has(k)) continue;
      if (!isTerrainWalkable(map[nr]?.[nc])) continue;
      if (k !== goalKey && blockedKeys.has(k)) continue;
      visited.add(k);
      parent.set(k, curr);
      queue.push({ r: nr, c: nc });
    }
  }

  if (!found) return [];

  const path: GridCoord[] = [];
  let trace: GridCoord = goal;
  while (!(trace.r === start.r && trace.c === start.c)) {
    path.push(trace);
    const prev = parent.get(coordKey(trace.r, trace.c));
    if (!prev) break;
    trace = prev;
  }
  path.reverse();
  return path;
}

export function createInitialRegionProgress(region: AdventureRegion): RegionExplorationProgress {
  const spawn = { ...region.spawnPoint };
  // Place companion on an adjacent walkable tile if available, else same tile
  const candidateComp: GridCoord[] = [
    { r: spawn.r, c: spawn.c - 1 },
    { r: spawn.r - 1, c: spawn.c },
    { r: spawn.r + 1, c: spawn.c },
    spawn,
  ];
  const companionPos =
    candidateComp.find(
      (pt) =>
        pt.r >= 0 &&
        pt.r < region.topDownMap.length &&
        pt.c >= 0 &&
        pt.c < (region.topDownMap[0]?.length ?? 0) &&
        isTerrainWalkable(region.topDownMap[pt.r]?.[pt.c]),
    ) ?? spawn;

  const enemies: WorldEnemyState[] = region.enemySpawns.map((spec) => ({
    spawnId: spec.spawnId,
    enemyId: spec.enemyId,
    r: spec.start.r,
    c: spec.start.c,
    facing: 'left',
    aiState: 'patrullando',
    patrolIndex: 0,
    detectionRadius: spec.detectionRadius,
    lastKnownPlayer: null,
    searchTurnsLeft: 0,
    cooldownTurns: 0,
    isBoss: Boolean(spec.isBoss),
  }));

  return {
    regionId: region.id,
    playerPos: spawn,
    playerFacing: 'right',
    companionPos,
    companionFacing: 'right',
    discoveredTiles: revealFogAround(region.topDownMap, spawn, 3, []),
    openedChests: [],
    collectedHerbs: [],
    enemies,
    stepsTaken: 0,
  };
}

export function getOrCreateRegionProgress(
  save: GameSave,
  regionId: string,
): RegionExplorationProgress | null {
  const region = getRegionById(regionId);
  if (!region) return null;
  const existing = save.mapExplorationState?.[regionId];
  if (existing && existing.enemies && existing.playerPos) {
    return existing;
  }
  return createInitialRegionProgress(region);
}

export function ensureRegionInitializedInSave(save: GameSave, regionId: string): GameSave {
  const region = getRegionById(regionId);
  if (!region) return save;
  const discovered = save.futureExtensions.discoveredRegions.includes(regionId)
    ? save.futureExtensions.discoveredRegions
    : [...save.futureExtensions.discoveredRegions, regionId];
  if (save.mapExplorationState?.[regionId]) {
    if (discovered === save.futureExtensions.discoveredRegions) return save;
    return {
      ...save,
      futureExtensions: { ...save.futureExtensions, discoveredRegions: discovered },
    };
  }
  const initial = createInitialRegionProgress(region);
  return {
    ...save,
    mapExplorationState: {
      ...(save.mapExplorationState ?? {}),
      [regionId]: initial,
    },
    futureExtensions: {
      ...save.futureExtensions,
      discoveredRegions: discovered,
    },
  };
}

export interface TopDownMoveResult {
  moved: boolean;
  blocked: boolean;
  save: GameSave;
  progress: RegionExplorationProgress;
  message: string;
  eventKind: 'step' | 'blocked' | 'chest' | 'herb' | 'camp' | 'exit' | 'enemy_alert' | 'battle';
  triggerBattle?: {
    regionId: string;
    spawnId: string;
    enemyId: string;
  };
  atExit?: boolean;
}

export function movePlayerOnMap(
  save: GameSave,
  regionId: string,
  dir: Direction,
): TopDownMoveResult {
  const region = getRegionById(regionId);
  if (!region) {
    const empty: RegionExplorationProgress = {
      regionId,
      playerPos: { r: 0, c: 0 },
      playerFacing: dir,
      companionPos: { r: 0, c: 0 },
      companionFacing: dir,
      discoveredTiles: [],
      openedChests: [],
      collectedHerbs: [],
      enemies: [],
      stepsTaken: 0,
    };
    return {
      moved: false,
      blocked: true,
      save,
      progress: empty,
      message: 'Región no encontrada.',
      eventKind: 'blocked',
    };
  }

  const ensuredSave = ensureRegionInitializedInSave(save, regionId);
  const current = ensuredSave.mapExplorationState[regionId];
  const delta = directionDelta(dir);
  const target: GridCoord = {
    r: current.playerPos.r + delta.r,
    c: current.playerPos.c + delta.c,
  };

  const rows = region.topDownMap.length;
  const cols = region.topDownMap[0]?.length ?? 0;
  const terrain =
    target.r >= 0 && target.r < rows && target.c >= 0 && target.c < cols
      ? region.topDownMap[target.r][target.c]
      : undefined;

  if (!isTerrainWalkable(terrain)) {
    const facingUpdated: RegionExplorationProgress = {
      ...current,
      playerFacing: dir,
    };
    const nextSave: GameSave = {
      ...ensuredSave,
      mapExplorationState: {
        ...ensuredSave.mapExplorationState,
        [regionId]: facingUpdated,
      },
    };
    const obstacleLabel =
      terrain === 'water'
        ? 'El agua profunda impide cruzar sin puente.'
        : terrain === 'tree'
          ? 'Los árboles espesos bloquean ese paso.'
          : terrain === 'cliff' || terrain === 'rock'
            ? 'La pared rocosa cierra el sendero.'
            : 'No se puede avanzar en esa dirección.';
    return {
      moved: false,
      blocked: true,
      save: nextSave,
      progress: facingUpdated,
      message: obstacleLabel,
      eventKind: 'blocked',
    };
  }

  // Move Nicol & Companion
  let nextSave: GameSave = { ...ensuredSave };
  const prevPlayerPos = { ...current.playerPos };
  const nextCompanionPos = prevPlayerPos;
  const nextCompanionFacing = getDirectionBetween(current.companionPos, nextCompanionPos);
  const nextDiscovered = revealFogAround(region.topDownMap, target, 3, current.discoveredTiles);
  let openedChests = [...current.openedChests];
  let collectedHerbs = [...current.collectedHerbs];
  let message = `Nicol avanza por ${region.name}.`;
  let eventKind: TopDownMoveResult['eventKind'] = 'step';
  let atExit = false;

  // Check if stepping directly onto an active enemy
  const steppedEnemy = current.enemies.find(
    (e) => e.aiState !== 'derrotado' && e.cooldownTurns === 0 && e.r === target.r && e.c === target.c,
  );
  if (steppedEnemy) {
    const enemyDef = getEnemyById(steppedEnemy.enemyId);
    const updatedProgress: RegionExplorationProgress = {
      ...current,
      playerPos: target,
      playerFacing: dir,
      companionPos: nextCompanionPos,
      companionFacing: nextCompanionFacing,
      discoveredTiles: nextDiscovered,
      stepsTaken: current.stepsTaken + 1,
    };
    nextSave = {
      ...nextSave,
      mapExplorationState: {
        ...nextSave.mapExplorationState,
        [regionId]: updatedProgress,
      },
      updatedAt: new Date().toISOString(),
    };
    return {
      moved: true,
      blocked: false,
      save: nextSave,
      progress: updatedProgress,
      message: `¡Contacto directo con ${enemyDef?.name ?? 'un guardián'}! Comienza el combate por turnos.`,
      eventKind: 'battle',
      triggerBattle: {
        regionId,
        spawnId: steppedEnemy.spawnId,
        enemyId: steppedEnemy.enemyId,
      },
    };
  }

  // Tile interactions (persisted so chests/herbs never duplicate)
  const tileKey = coordKey(target.r, target.c);
  if (terrain === 'chest' && !openedChests.includes(tileKey)) {
    openedChests = [...openedChests, tileKey];
    const goldGain = Math.round(region.rewardGold * 0.45);
    const nextGold = nextSave.gold + goldGain;
    const bonusItem = openedChests.length === 1 ? 'cristal_alba' : region.rewardItemId;
    const existingItem = nextSave.inventory.find((i) => i.itemId === bonusItem);
    const nextInventory = existingItem
      ? nextSave.inventory.map((i) =>
          i.itemId === bonusItem ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [...nextSave.inventory, { itemId: bonusItem, quantity: 1 }];
    nextSave = {
      ...nextSave,
      gold: nextGold,
      inventory: nextInventory,
      financeHistory: appendFinanceEntry(
        nextSave,
        `Cofre descubierto en ${region.name}`,
        goldGain,
        nextGold,
      ),
      wellbeing: applyWellbeingDeltas(nextSave.wellbeing, { happiness: 6 }),
      skills: applySkillDeltas(nextSave.skills, { survival: 3 }),
      updatedAt: new Date().toISOString(),
    };
    message = `¡Abriste un cofre! Obtuviste +${goldGain} monedas y un tesoro guardado en tu inventario.`;
    eventKind = 'chest';
  } else if (terrain === 'herb' && !collectedHerbs.includes(tileKey)) {
    collectedHerbs = [...collectedHerbs, tileKey];
    const existingHerb = nextSave.inventory.find((i) => i.itemId === 'infusion_lavanda');
    const nextInventory = existingHerb
      ? nextSave.inventory.map((i) =>
          i.itemId === 'infusion_lavanda' ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [...nextSave.inventory, { itemId: 'infusion_lavanda', quantity: 1 }];
    nextSave = {
      ...nextSave,
      inventory: nextInventory,
      skills: applySkillDeltas(nextSave.skills, { science: 2, survival: 2 }),
      updatedAt: new Date().toISOString(),
    };
    message = 'Recolectaste hierbas aromáticas frescas (+1 Infusión de Lavanda Serena).';
    eventKind = 'herb';
  } else if (terrain === 'camp') {
    nextSave = {
      ...nextSave,
      wellbeing: applyWellbeingDeltas(nextSave.wellbeing, {
        energy: 16,
        health: 10,
        stress: -8,
      }),
      updatedAt: new Date().toISOString(),
    };
    message = 'Descansaste junto a la fogata del campamento (+16 Energía, +10 Salud, -8 Estrés).';
    eventKind = 'camp';
  } else if (terrain === 'exit') {
    atExit = true;
    eventKind = 'exit';
    message = 'Estás en el sendero de salida hacia Valverde del Alba.';
  } else if ((current.stepsTaken + 1) % 5 === 0) {
    // Gentle energy cost every 5 steps
    nextSave = {
      ...nextSave,
      wellbeing: applyWellbeingDeltas(nextSave.wellbeing, { energy: -1 }),
      skills: applySkillDeltas(nextSave.skills, { survival: 1 }),
    };
  }

  // Tick visible enemies: Patrol -> Detect (radius + LOS) -> Chase via BFS -> Contact triggers battle
  const updatedEnemies: WorldEnemyState[] = current.enemies.map((e) => ({ ...e }));
  let triggerBattle: TopDownMoveResult['triggerBattle'] = undefined;
  let alertedEnemyName: string | null = null;

  for (let idx = 0; idx < updatedEnemies.length; idx++) {
    const enemy = updatedEnemies[idx];
    if (enemy.aiState === 'derrotado') continue;
    if (enemy.cooldownTurns > 0) {
      enemy.cooldownTurns -= 1;
      if (enemy.cooldownTurns === 0) {
        enemy.aiState = 'patrullando';
      }
      continue;
    }

    const dist = Math.hypot(enemy.r - target.r, enemy.c - target.c);
    const canSeePlayer =
      dist <= enemy.detectionRadius + 0.2 &&
      hasLineOfSight(region.topDownMap, { r: enemy.r, c: enemy.c }, target);

    const occupiedByOtherEnemies = new Set<string>(
      updatedEnemies
        .filter((other, j) => j !== idx && other.aiState !== 'derrotado')
        .map((other) => coordKey(other.r, other.c)),
    );

    if (canSeePlayer) {
      if (enemy.aiState !== 'persiguiendo') {
        alertedEnemyName = getEnemyById(enemy.enemyId)?.name ?? 'Enemigo';
      }
      enemy.aiState = 'persiguiendo';
      enemy.lastKnownPlayer = { ...target };
      enemy.searchTurnsLeft = 3;

      const path = findShortestPath(
        region.topDownMap,
        { r: enemy.r, c: enemy.c },
        target,
        occupiedByOtherEnemies,
      );
      if (path.length > 0) {
        const nextStep = path[0];
        enemy.facing = getDirectionBetween({ r: enemy.r, c: enemy.c }, nextStep);
        enemy.r = nextStep.r;
        enemy.c = nextStep.c;
      }
    } else if (enemy.aiState === 'persiguiendo' || enemy.aiState === 'buscando') {
      enemy.aiState = 'buscando';
      if (enemy.lastKnownPlayer && enemy.searchTurnsLeft > 0) {
        enemy.searchTurnsLeft -= 1;
        const path = findShortestPath(
          region.topDownMap,
          { r: enemy.r, c: enemy.c },
          enemy.lastKnownPlayer,
          occupiedByOtherEnemies,
        );
        if (path.length > 0) {
          const nextStep = path[0];
          enemy.facing = getDirectionBetween({ r: enemy.r, c: enemy.c }, nextStep);
          enemy.r = nextStep.r;
          enemy.c = nextStep.c;
        } else {
          enemy.searchTurnsLeft = 0;
        }
      }
      if (enemy.searchTurnsLeft <= 0) {
        enemy.aiState = 'patrullando';
        enemy.lastKnownPlayer = null;
      }
    } else {
      // Patrol along route
      const spawnSpec = region.enemySpawns.find((s) => s.spawnId === enemy.spawnId);
      const route = spawnSpec?.patrolRoute ?? [];
      if (route.length > 1) {
        let targetWaypoint = route[enemy.patrolIndex % route.length];
        if (enemy.r === targetWaypoint.r && enemy.c === targetWaypoint.c) {
          enemy.patrolIndex = (enemy.patrolIndex + 1) % route.length;
          targetWaypoint = route[enemy.patrolIndex];
        }
        const path = findShortestPath(
          region.topDownMap,
          { r: enemy.r, c: enemy.c },
          targetWaypoint,
          occupiedByOtherEnemies,
        );
        if (path.length > 0) {
          const nextStep = path[0];
          enemy.facing = getDirectionBetween({ r: enemy.r, c: enemy.c }, nextStep);
          enemy.r = nextStep.r;
          enemy.c = nextStep.c;
        }
      }
    }

    // Contact triggers turn-based combat!
    if (!triggerBattle && enemy.r === target.r && enemy.c === target.c) {
      triggerBattle = {
        regionId,
        spawnId: enemy.spawnId,
        enemyId: enemy.enemyId,
      };
    }
  }

  const updatedProgress: RegionExplorationProgress = {
    ...current,
    playerPos: target,
    playerFacing: dir,
    companionPos: nextCompanionPos,
    companionFacing: nextCompanionFacing,
    discoveredTiles: nextDiscovered,
    openedChests,
    collectedHerbs,
    enemies: updatedEnemies,
    stepsTaken: current.stepsTaken + 1,
  };

  nextSave = {
    ...nextSave,
    mapExplorationState: {
      ...nextSave.mapExplorationState,
      [regionId]: updatedProgress,
    },
    updatedAt: new Date().toISOString(),
  };

  if (triggerBattle) {
    const def = getEnemyById(triggerBattle.enemyId);
    return {
      moved: true,
      blocked: false,
      save: nextSave,
      progress: updatedProgress,
      message: `¡${def?.name ?? 'Una criatura'} te alcanzó en el mapa! Inicia el combate por turnos.`,
      eventKind: 'battle',
      triggerBattle,
    };
  }

  if (alertedEnemyName && eventKind === 'step') {
    eventKind = 'enemy_alert';
    message = `¡${alertedEnemyName} ha detectado a Nicol y comienza a perseguirla!`;
  }

  return {
    moved: true,
    blocked: false,
    save: nextSave,
    progress: updatedProgress,
    message,
    eventKind,
    atExit,
  };
}

/**
 * Updates the exact persistent map state after a turn-based battle finishes
 * without duplicating spawns or causing instant re-aggro on escape.
 */
export function resolveMapAfterBattle(
  save: GameSave,
  regionId: string,
  spawnId: string | undefined,
  outcome: 'victory' | 'defeat' | 'escaped',
): GameSave {
  const region = getRegionById(regionId);
  const current = save.mapExplorationState?.[regionId];
  if (!region || !current) return save;

  let nextPlayerPos = { ...current.playerPos };
  let nextCompanionPos = { ...current.companionPos };

  const nextEnemies = current.enemies.map((enemy) => {
    if (outcome === 'victory' && spawnId && enemy.spawnId === spawnId) {
      return {
        ...enemy,
        aiState: 'derrotado' as const,
        lastKnownPlayer: null,
        searchTurnsLeft: 0,
      };
    }
    if (outcome === 'escaped' && spawnId && enemy.spawnId === spawnId) {
      return {
        ...enemy,
        aiState: 'vigilando' as const,
        cooldownTurns: 3,
        lastKnownPlayer: null,
        searchTurnsLeft: 0,
      };
    }
    if (outcome === 'defeat' && enemy.aiState !== 'derrotado') {
      return {
        ...enemy,
        aiState: 'patrullando' as const,
        cooldownTurns: 2,
        lastKnownPlayer: null,
        searchTurnsLeft: 0,
      };
    }
    return enemy;
  });

  if (outcome === 'escaped' && spawnId) {
    const escapedFrom = nextEnemies.find((e) => e.spawnId === spawnId);
    if (escapedFrom && escapedFrom.r === nextPlayerPos.r && escapedFrom.c === nextPlayerPos.c) {
      // Nudge Nicol 1 safe walkable tile away from the enemy
      const dirs: GridCoord[] = [
        { r: 0, c: -1 },
        { r: -1, c: 0 },
        { r: 1, c: 0 },
        { r: 0, c: 1 },
      ];
      for (const d of dirs) {
        const nr = nextPlayerPos.r + d.r;
        const nc = nextPlayerPos.c + d.c;
        if (isTerrainWalkable(region.topDownMap[nr]?.[nc])) {
          nextPlayerPos = { r: nr, c: nc };
          break;
        }
      }
    }
  } else if (outcome === 'defeat') {
    nextPlayerPos = { ...region.spawnPoint };
    nextCompanionPos = { ...region.spawnPoint };
  }

  return {
    ...save,
    mapExplorationState: {
      ...save.mapExplorationState,
      [regionId]: {
        ...current,
        playerPos: nextPlayerPos,
        companionPos: nextCompanionPos,
        enemies: nextEnemies,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

export function resetRegionExpedition(save: GameSave, regionId: string): GameSave {
  const region = getRegionById(regionId);
  if (!region) return save;
  return {
    ...save,
    mapExplorationState: {
      ...(save.mapExplorationState ?? {}),
      [regionId]: createInitialRegionProgress(region),
    },
    updatedAt: new Date().toISOString(),
  };
}

export interface PlayerPathPlan {
  coords: GridCoord[];
  directions: Direction[];
  reachable: boolean;
}

/**
 * Computes an orthogonal-only BFS route from Nicol's current position to a tapped destination tile.
 * Only allows navigating to discovered, walkable tiles (never walks through walls/water/trees).
 */
export function findPlayerPathToTile(
  save: GameSave,
  regionId: string,
  target: GridCoord,
): PlayerPathPlan {
  const region = getRegionById(regionId);
  const progress = getOrCreateRegionProgress(save, regionId);
  if (!region || !progress) {
    return { coords: [], directions: [], reachable: false };
  }

  const rows = region.topDownMap.length;
  const cols = region.topDownMap[0]?.length ?? 0;
  if (target.r < 0 || target.r >= rows || target.c < 0 || target.c >= cols) {
    return { coords: [], directions: [], reachable: false };
  }
  if (target.r === progress.playerPos.r && target.c === progress.playerPos.c) {
    return { coords: [], directions: [], reachable: true };
  }

  const targetKey = coordKey(target.r, target.c);
  if (!progress.discoveredTiles.includes(targetKey)) {
    return { coords: [], directions: [], reachable: false };
  }
  if (!isTerrainWalkable(region.topDownMap[target.r]?.[target.c])) {
    return { coords: [], directions: [], reachable: false };
  }

  // Avoid routing through active enemies unless the player specifically tapped an enemy's tile
  const enemyKeys = new Set<string>(
    progress.enemies
      .filter((e) => e.aiState !== 'derrotado')
      .map((e) => coordKey(e.r, e.c)),
  );

  const coords = findShortestPath(
    region.topDownMap,
    progress.playerPos,
    target,
    enemyKeys,
  );
  if (coords.length === 0) {
    return { coords: [], directions: [], reachable: false };
  }

  const directions: Direction[] = [];
  let prev = progress.playerPos;
  for (const step of coords) {
    directions.push(getDirectionBetween(prev, step));
    prev = step;
  }

  return { coords, directions, reachable: true };
}

export interface MapInteractionPrompt {
  label: string;
  kind: 'exit' | 'chest' | 'herb' | 'camp' | 'enemy' | 'inspect';
  targetCoord: GridCoord;
}

/**
 * Inspects Nicol's current and forward-facing tiles to describe the primary Action button interaction.
 */
export function getAvailableMapInteraction(
  save: GameSave,
  regionId: string,
): MapInteractionPrompt {
  const region = getRegionById(regionId);
  const progress = getOrCreateRegionProgress(save, regionId);
  if (!region || !progress) {
    return { label: 'Explorar', kind: 'inspect', targetCoord: { r: 0, c: 0 } };
  }

  const here = progress.playerPos;
  const delta = directionDelta(progress.playerFacing);
  const front: GridCoord = { r: here.r + delta.r, c: here.c + delta.c };
  const candidates: GridCoord[] = [here, front];

  for (const pt of candidates) {
    const terrain = region.topDownMap[pt.r]?.[pt.c];
    if (!terrain) continue;
    const key = coordKey(pt.r, pt.c);
    const enemy = progress.enemies.find(
      (e) => e.aiState !== 'derrotado' && e.r === pt.r && e.c === pt.c,
    );
    if (enemy) {
      return { label: 'Desafiar', kind: 'enemy', targetCoord: pt };
    }
    if (terrain === 'exit') {
      return { label: 'Salir', kind: 'exit', targetCoord: pt };
    }
    if (terrain === 'chest' && !progress.openedChests.includes(key)) {
      return { label: 'Abrir cofre', kind: 'chest', targetCoord: pt };
    }
    if (terrain === 'herb' && !progress.collectedHerbs.includes(key)) {
      return { label: 'Recolectar', kind: 'herb', targetCoord: pt };
    }
    if (terrain === 'camp') {
      return { label: 'Descansar', kind: 'camp', targetCoord: pt };
    }
  }

  return { label: 'Acción', kind: 'inspect', targetCoord: front };
}

export interface MapInteractionResult {
  save: GameSave;
  message: string;
  kind: MapInteractionPrompt['kind'];
  shouldExit?: boolean;
  triggerBattle?: {
    regionId: string;
    spawnId: string;
    enemyId: string;
  };
}

/**
 * Executes the independent Action / Interact button on the current or facing tile.
 */
export function interactOnMap(save: GameSave, regionId: string): MapInteractionResult {
  const region = getRegionById(regionId);
  const ensured = ensureRegionInitializedInSave(save, regionId);
  const current = ensured.mapExplorationState?.[regionId];
  if (!region || !current) {
    return { save, message: 'No hay nada con lo que interactuar aquí.', kind: 'inspect' };
  }

  const prompt = getAvailableMapInteraction(ensured, regionId);
  const key = coordKey(prompt.targetCoord.r, prompt.targetCoord.c);

  if (prompt.kind === 'exit') {
    return {
      save: ensured,
      message: `Nicol regresa a Valverde del Alba desde ${region.name}.`,
      kind: 'exit',
      shouldExit: true,
    };
  }

  if (prompt.kind === 'enemy') {
    const enemy = current.enemies.find(
      (e) =>
        e.aiState !== 'derrotado' &&
        e.r === prompt.targetCoord.r &&
        e.c === prompt.targetCoord.c,
    );
    if (enemy) {
      const def = getEnemyById(enemy.enemyId);
      return {
        save: ensured,
        message: `Nicol encara a ${def?.name ?? 'la criatura'} y se prepara para combatir.`,
        kind: 'enemy',
        triggerBattle: {
          regionId,
          spawnId: enemy.spawnId,
          enemyId: enemy.enemyId,
        },
      };
    }
  }

  if (prompt.kind === 'chest' && !current.openedChests.includes(key)) {
    const openedChests = [...current.openedChests, key];
    const goldGain = Math.round(region.rewardGold * 0.45);
    const nextGold = ensured.gold + goldGain;
    const bonusItem = openedChests.length === 1 ? 'cristal_alba' : region.rewardItemId;
    const existingItem = ensured.inventory.find((i) => i.itemId === bonusItem);
    const nextInventory = existingItem
      ? ensured.inventory.map((i) =>
          i.itemId === bonusItem ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [...ensured.inventory, { itemId: bonusItem, quantity: 1 }];
    const nextSave: GameSave = {
      ...ensured,
      gold: nextGold,
      inventory: nextInventory,
      financeHistory: appendFinanceEntry(
        ensured,
        `Cofre descubierto en ${region.name}`,
        goldGain,
        nextGold,
      ),
      wellbeing: applyWellbeingDeltas(ensured.wellbeing, { happiness: 6 }),
      skills: applySkillDeltas(ensured.skills, { survival: 3 }),
      mapExplorationState: {
        ...ensured.mapExplorationState,
        [regionId]: { ...current, openedChests },
      },
      updatedAt: new Date().toISOString(),
    };
    return {
      save: nextSave,
      message: `¡Abriste el cofre frente a Nicol! Obtuviste +${goldGain} monedas y un tesoro.`,
      kind: 'chest',
    };
  }

  if (prompt.kind === 'herb' && !current.collectedHerbs.includes(key)) {
    const collectedHerbs = [...current.collectedHerbs, key];
    const existingHerb = ensured.inventory.find((i) => i.itemId === 'infusion_lavanda');
    const nextInventory = existingHerb
      ? ensured.inventory.map((i) =>
          i.itemId === 'infusion_lavanda' ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [...ensured.inventory, { itemId: 'infusion_lavanda', quantity: 1 }];
    const nextSave: GameSave = {
      ...ensured,
      inventory: nextInventory,
      skills: applySkillDeltas(ensured.skills, { science: 2, survival: 2 }),
      mapExplorationState: {
        ...ensured.mapExplorationState,
        [regionId]: { ...current, collectedHerbs },
      },
      updatedAt: new Date().toISOString(),
    };
    return {
      save: nextSave,
      message: 'Recolectaste hierbas aromáticas frescas (+1 Infusión de Lavanda Serena).',
      kind: 'herb',
    };
  }

  if (prompt.kind === 'camp') {
    const nextSave: GameSave = {
      ...ensured,
      wellbeing: applyWellbeingDeltas(ensured.wellbeing, {
        energy: 16,
        health: 10,
        stress: -8,
      }),
      updatedAt: new Date().toISOString(),
    };
    return {
      save: nextSave,
      message: 'Descansaste junto a la fogata del campamento (+16 Energía, +10 Salud, -8 Estrés).',
      kind: 'camp',
    };
  }

  const frontTerrain = region.topDownMap[prompt.targetCoord.r]?.[prompt.targetCoord.c];
  const inspectText =
    frontTerrain === 'water'
      ? 'El agua cristalina refleja la luz del valle. Busca un puente para cruzar.'
      : frontTerrain === 'tree'
        ? 'Árboles frondosos protegen los senderos de la región.'
        : frontTerrain === 'bridge'
          ? 'Un puente de madera firme permite cruzar sobre el agua.'
          : 'Nicol inspecciona el camino con atención. Todo parece despejado frente a ella.';
  return {
    save: ensured,
    message: inspectText,
    kind: 'inspect',
  };
}

