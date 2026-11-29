import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Hand,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { OUTFIT_CONTEXT_LABELS } from '../config/gameConstants';
import { ADVENTURE_REGIONS, getEnemyById, getRegionById } from '../data/adventure';
import { getItemById } from '../data/items';
import {
  executeBattleAction,
  getNicolCombatProfile,
  startBattle,
  type BattleActionType,
} from '../engine/adventureEngine';
import {
  coordKey,
  ensureRegionInitializedInSave,
  findPlayerPathToTile,
  getAvailableMapInteraction,
  getOrCreateRegionProgress,
  interactOnMap,
  movePlayerOnMap,
  resetRegionExpedition,
  resolveMapAfterBattle,
} from '../engine/topDownEngine';
import {
  advanceWalkCycle,
  createFootstepDustParticles,
  DEFAULT_WALK_ANIMATION_CONFIG,
  getFootstepFootForFrame,
  getFootstepSurfaceForTerrain,
  interpolateTilePosition,
  pruneExpiredDustParticles,
  type DustParticle,
  type FootstepFoot,
} from '../engine/walkAnimation';
import { audioService } from '../services/audioService';
import type { BattleState, Direction, GameSave, GridCoord } from '../types/game';
import { BattleScene } from './BattleScene';
import { ItemIcon } from './ItemIcon';
import {
  CompanionTopDownSprite,
  EnemyTopDownToken,
  NicolTopDownSprite,
  TerrainTileGraphic,
} from './TopDownSprites';
import { VirtualJoystick } from './VirtualJoystick';

export type AdventureMusicMode = 'exploracion' | 'cueva' | 'combate' | 'jefe' | 'victoria' | 'derrota';

interface AdventureWindowProps {
  save: GameSave;
  initialRegionId?: string;
  onUpdateSave: (next: GameSave) => void;
  onMusicModeChange: (mode: AdventureMusicMode) => void;
  onExitRegion?: () => void;
}

const FPS_PRESETS = [8, 9, 10, 12] as const;

export function AdventureWindow({
  save,
  initialRegionId,
  onUpdateSave,
  onMusicModeChange,
  onExitRegion,
}: AdventureWindowProps) {
  const [regionId, setRegionId] = useState<string>(initialRegionId ?? ADVENTURE_REGIONS[0].id);
  const [logMessage, setLogMessage] = useState<string>(
    'Usa el joystick analógico, WASD/Flechas o toca una casilla para caminar hacia ella.',
  );
  const [battle, setBattle] = useState<BattleState | null>(null);
  const [largeMinimap, setLargeMinimap] = useState(false);

  // Configurable walk cycle speed (8..12 FPS, default 9 FPS)
  const [walkFps, setWalkFps] = useState<number>(DEFAULT_WALK_ANIMATION_CONFIG.fps);
  const [walkFrame, setWalkFrame] = useState<number>(0);
  const [isWalking, setIsWalking] = useState<boolean>(false);

  // Active movement inputs: virtual joystick, keyboard hold, or tap-to-walk BFS queue
  const [joystickDir, setJoystickDir] = useState<Direction | null>(null);
  const [keyboardDir, setKeyboardDir] = useState<Direction | null>(null);
  const [pathQueue, setPathQueue] = useState<GridCoord[]>([]);

  // Synchronized footstep dust particle pool & step counter
  const [dustParticles, setDustParticles] = useState<DustParticle[]>([]);
  const [footstepCount, setFootstepCount] = useState<number>(0);

  // Latest state and callback refs so smooth interval / rAF timers never re-trigger on parent re-renders
  const saveRef = useRef<GameSave>(save);
  saveRef.current = save;
  const regionIdRef = useRef<string>(regionId);
  regionIdRef.current = regionId;
  const battleRef = useRef<BattleState | null>(battle);
  battleRef.current = battle;
  const onUpdateSaveRef = useRef(onUpdateSave);
  onUpdateSaveRef.current = onUpdateSave;
  const onMusicModeChangeRef = useRef(onMusicModeChange);
  onMusicModeChangeRef.current = onMusicModeChange;
  const onExitRegionRef = useRef(onExitRegion);
  onExitRegionRef.current = onExitRegion;
  const lastMusicModeRef = useRef<AdventureMusicMode | null>(null);
  const stopPulseTimerRef = useRef<number | null>(null);
  const dustPruneTimerRef = useRef<number | null>(null);
  const dustSeedRef = useRef<number>(0);
  const prevTilePosRef = useRef<GridCoord | null>(null);
  const moveStartTimeRef = useRef<number>(0);
  const pressedKeysRef = useRef<Set<Direction>>(new Set());
  const heldDirectionRef = useRef<Direction | null>(null);
  const pathQueueLengthRef = useRef<number>(0);

  const region = getRegionById(regionId) ?? ADVENTURE_REGIONS[0];
  const hasRegionState = Boolean(save.mapExplorationState?.[region.id]);
  const progress = getOrCreateRegionProgress(save, region.id);
  const profile = getNicolCombatProfile(save);
  const interactionPrompt = getAvailableMapInteraction(save, region.id);

  // Step interval scales smoothly with configured walk FPS
  const stepIntervalMs = Math.round((DEFAULT_WALK_ANIMATION_CONFIG.stepIntervalMs * 9) / walkFps);
  const tileTransitionMs = Math.max(130, stepIntervalMs - 14);
  const tileTransitionMsRef = useRef<number>(tileTransitionMs);
  tileTransitionMsRef.current = tileTransitionMs;
  pathQueueLengthRef.current = pathQueue.length;

  // Ensure initial persistent region state is saved on entry
  useEffect(() => {
    if (!hasRegionState) {
      const currentSave = saveRef.current;
      const initialized = ensureRegionInitializedInSave(currentSave, region.id);
      if (initialized !== currentSave) {
        saveRef.current = initialized;
        onUpdateSaveRef.current(initialized);
      }
    }
  }, [region.id, hasRegionState]);

  // Synchronize contextual local music (exploration / cave / combat / boss / victory / defeat)
  const hasBattle = Boolean(battle);
  const battleStatus = battle?.status;
  const battleIsBoss = Boolean(battle?.enemy.isBoss);
  useEffect(() => {
    let nextMode: AdventureMusicMode;
    if (hasBattle) {
      if (battleStatus === 'victory') nextMode = 'victoria';
      else if (battleStatus === 'defeat') nextMode = 'derrota';
      else nextMode = battleIsBoss ? 'jefe' : 'combate';
    } else {
      const isDeep = region.id === 'desierto_cristal' || region.id === 'glaciares_norte';
      nextMode = isDeep ? 'cueva' : 'exploracion';
    }
    if (lastMusicModeRef.current !== nextMode) {
      lastMusicModeRef.current = nextMode;
      onMusicModeChangeRef.current(nextMode);
    }
  }, [hasBattle, battleStatus, battleIsBoss, region.id]);

  // Emit synchronized terrain-aware dust particles + footstep audio on walk cycle foot-contact frames
  const emitSynchronizedFootstep = useCallback((foot: FootstepFoot) => {
    if (battleRef.current) return;
    const currentRegion = getRegionById(regionIdRef.current) ?? ADVENTURE_REGIONS[0];
    const currentProg = getOrCreateRegionProgress(saveRef.current, currentRegion.id);
    if (!currentProg) return;

    const now = performance.now();
    const fromPos = prevTilePosRef.current ?? currentProg.playerPos;
    const interp = interpolateTilePosition(
      fromPos,
      currentProg.playerPos,
      now - moveStartTimeRef.current,
      tileTransitionMsRef.current,
    );

    const sampleRow = Math.max(
      0,
      Math.min(currentRegion.topDownMap.length - 1, Math.round(interp.row)),
    );
    const sampleCol = Math.max(
      0,
      Math.min((currentRegion.topDownMap[0]?.length ?? 14) - 1, Math.round(interp.col)),
    );
    const terrain = currentRegion.topDownMap[sampleRow]?.[sampleCol] ?? 'grass';
    const surface = getFootstepSurfaceForTerrain(terrain);

    // Play terrain-calibrated footstep sound in exact lockstep with the spritesheet contact frame
    audioService.playFootstep(surface, foot);

    const nextSeed = ++dustSeedRef.current;
    const spawned = createFootstepDustParticles({
      tileX: interp.col,
      tileY: interp.row,
      facing: currentProg.playerFacing,
      terrain,
      foot,
      now,
      seed: nextSeed,
    });

    setFootstepCount((c) => c + 1);
    setDustParticles((prev) => [...pruneExpiredDustParticles(prev, now, 24), ...spawned]);

    if (dustPruneTimerRef.current !== null) {
      window.clearTimeout(dustPruneTimerRef.current);
    }
    dustPruneTimerRef.current = window.setTimeout(() => {
      dustPruneTimerRef.current = null;
      setDustParticles((prev) => pruneExpiredDustParticles(prev, performance.now()));
    }, 560);
  }, []);

  // Stop all active movement immediately when entering battle or switching region
  const cancelAllMovement = useCallback(() => {
    setJoystickDir(null);
    setKeyboardDir(null);
    setPathQueue([]);
    pressedKeysRef.current.clear();
    if (stopPulseTimerRef.current !== null) {
      window.clearTimeout(stopPulseTimerRef.current);
      stopPulseTimerRef.current = null;
    }
    if (dustPruneTimerRef.current !== null) {
      window.clearTimeout(dustPruneTimerRef.current);
      dustPruneTimerRef.current = null;
    }
    prevTilePosRef.current = null;
    setDustParticles([]);
    setIsWalking(false);
    setWalkFrame(0);
  }, []);

  // Execute one logical tile step while triggering smooth walk animation
  const executeSingleStep = useCallback(
    (dir: Direction): boolean => {
      if (battleRef.current) return false;
      const currentSave = saveRef.current;
      const currentRegionId = regionIdRef.current;
      const prevProg = getOrCreateRegionProgress(currentSave, currentRegionId);
      const res = movePlayerOnMap(currentSave, currentRegionId, dir);
      saveRef.current = res.save;
      onUpdateSaveRef.current(res.save);
      setLogMessage(res.message);

      if (res.eventKind === 'blocked') {
        audioService.playSfx('cancel');
        return false;
      }

      if (prevProg) {
        prevTilePosRef.current = prevProg.playerPos;
        moveStartTimeRef.current = performance.now();
      }

      // Keep walk animation active through the tile interpolation duration
      setIsWalking(true);
      if (stopPulseTimerRef.current !== null) {
        window.clearTimeout(stopPulseTimerRef.current);
      }
      stopPulseTimerRef.current = window.setTimeout(() => {
        stopPulseTimerRef.current = null;
        if (!heldDirectionRef.current && pathQueueLengthRef.current === 0) {
          setIsWalking(false);
          setWalkFrame(0);
        }
      }, tileTransitionMsRef.current + 25);

      if (res.eventKind === 'chest') {
        audioService.playSfx('chest');
      } else if (res.eventKind === 'herb') {
        audioService.playSfx('pickup');
      } else if (res.eventKind === 'camp') {
        audioService.playSfx('confirm');
      } else if (res.eventKind === 'enemy_alert') {
        audioService.playSfx('detect');
      } else if (res.eventKind === 'battle' && res.triggerBattle) {
        const started = startBattle(
          res.save,
          res.triggerBattle.regionId,
          res.triggerBattle.enemyId,
          res.triggerBattle.spawnId,
        );
        if (started) {
          audioService.playSfx('alert');
          cancelAllMovement();
          setBattle(started);
        }
        return false;
      }
      return true;
    },
    [cancelAllMovement],
  );

  // Independent Action / Interact button handler
  const handleActionInteract = useCallback(() => {
    if (battleRef.current) return;
    setPathQueue([]);
    const res = interactOnMap(saveRef.current, regionIdRef.current);
    if (res.save !== saveRef.current) {
      saveRef.current = res.save;
      onUpdateSaveRef.current(res.save);
    }
    setLogMessage(res.message);

    if (res.shouldExit && onExitRegionRef.current) {
      audioService.playSfx('confirm');
      cancelAllMovement();
      onExitRegionRef.current();
      return;
    }

    if (res.triggerBattle) {
      const started = startBattle(
        res.save,
        res.triggerBattle.regionId,
        res.triggerBattle.enemyId,
        res.triggerBattle.spawnId,
      );
      if (started) {
        audioService.playSfx('alert');
        cancelAllMovement();
        setBattle(started);
      }
      return;
    }

    if (res.kind === 'chest') audioService.playSfx('chest');
    else if (res.kind === 'herb') audioService.playSfx('pickup');
    else if (res.kind === 'camp') audioService.playSfx('confirm');
    else audioService.playSfx('click');
  }, [cancelAllMovement]);

  // Continuous movement direction priority: Virtual Joystick > Keyboard Hold
  const heldDirection: Direction | null = battle ? null : joystickDir ?? keyboardDir;
  heldDirectionRef.current = heldDirection;

  // Immediate stop when joystick/keyboard are released and no path queue remains
  useEffect(() => {
    if (!heldDirection && pathQueue.length === 0) {
      if (stopPulseTimerRef.current !== null) {
        window.clearTimeout(stopPulseTimerRef.current);
        stopPulseTimerRef.current = null;
      }
      setIsWalking(false);
      setWalkFrame(0);
    }
  }, [heldDirection, pathQueue.length]);

  // Continuous directional stepping when holding Virtual Joystick or Keyboard
  useEffect(() => {
    if (!heldDirection || battle) return;

    // Immediate first step for snappy response
    setIsWalking(true);
    executeSingleStep(heldDirection);

    const timer = window.setInterval(() => {
      if (battleRef.current) return;
      executeSingleStep(heldDirection);
    }, stepIntervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [heldDirection, battle, stepIntervalMs, executeSingleStep]);

  // Tap-to-Walk BFS auto-navigation stepper (runs when no manual stick/key is held)
  useEffect(() => {
    if (battle || heldDirection || pathQueue.length === 0) return;

    const currentProg = getOrCreateRegionProgress(saveRef.current, regionIdRef.current);
    if (!currentProg) {
      setPathQueue([]);
      return;
    }

    const nextCoord = pathQueue[0];
    const dr = nextCoord.r - currentProg.playerPos.r;
    const dc = nextCoord.c - currentProg.playerPos.c;
    if (Math.abs(dr) + Math.abs(dc) !== 1) {
      setPathQueue([]);
      return;
    }

    const stepDir: Direction =
      dr === -1 ? 'up' : dr === 1 ? 'down' : dc === -1 ? 'left' : 'right';

    setIsWalking(true);
    const timer = window.setTimeout(() => {
      const moved = executeSingleStep(stepDir);
      if (moved) {
        setPathQueue((prev) => prev.slice(1));
      } else {
        setPathQueue([]);
      }
    }, pathQueue.length > 0 ? Math.min(stepIntervalMs, 175) : stepIntervalMs);

    return () => window.clearTimeout(timer);
  }, [battle, heldDirection, pathQueue, stepIntervalMs, executeSingleStep]);

  // Continuous 6-frame walk cycle animation timer (requestAnimationFrame at configurable FPS)
  // Drives footstep dust particles and terrain footstep SFX strictly on spritesheet contact frames (1 & 4)
  useEffect(() => {
    if (!isWalking || battle) {
      setWalkFrame(0);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let accMs = 0;
    let currentFrame = 1; // Immediately show first stride contact frame on movement start
    setWalkFrame(currentFrame);

    const initialFoot = getFootstepFootForFrame(currentFrame);
    if (initialFoot) {
      emitSynchronizedFootstep(initialFoot);
    }

    const tick = (now: number) => {
      const delta = Math.min(100, now - lastTime);
      lastTime = now;
      const next = advanceWalkCycle(currentFrame, accMs, delta, walkFps);
      if (next.frame !== currentFrame) {
        currentFrame = next.frame;
        setWalkFrame(currentFrame);
      }
      if (next.footstepFoot) {
        emitSynchronizedFootstep(next.footstepFoot);
      }
      accMs = next.remainderMs;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isWalking, walkFps, battle, emitSynchronizedFootstep]);

  // Desktop keyboard navigation (WASD / Arrow keys hold + release, plus Space/E for Action)
  useEffect(() => {
    const keyToDir = (key: string): Direction | null => {
      if (key === 'ArrowUp' || key === 'w' || key === 'W') return 'up';
      if (key === 'ArrowDown' || key === 's' || key === 'S') return 'down';
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'left';
      if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'right';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (battleRef.current) return;
      if (e.key === ' ' || e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
        // Do not hijack focused buttons
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
        e.preventDefault();
        handleActionInteract();
        return;
      }

      const dir = keyToDir(e.key);
      if (!dir) return;
      e.preventDefault();
      if (e.repeat) return; // Smooth interval handles continuous hold cleanly
      setPathQueue([]); // Manual input cancels auto-path
      pressedKeysRef.current.add(dir);
      setKeyboardDir(dir);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = keyToDir(e.key);
      if (!dir) return;
      pressedKeysRef.current.delete(dir);
      const remaining = Array.from(pressedKeysRef.current);
      setKeyboardDir(remaining.length > 0 ? remaining[remaining.length - 1] : null);
    };

    const onWindowBlur = () => {
      pressedKeysRef.current.clear();
      setKeyboardDir(null);
      setJoystickDir(null);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [handleActionInteract]);

  // Cleanup any pending timers on unmount
  useEffect(() => {
    return () => {
      if (stopPulseTimerRef.current !== null) {
        window.clearTimeout(stopPulseTimerRef.current);
      }
      if (dustPruneTimerRef.current !== null) {
        window.clearTimeout(dustPruneTimerRef.current);
      }
    };
  }, []);

  const handleJoystickDirectionChange = useCallback((dir: Direction | null) => {
    if (dir !== null) {
      setPathQueue([]); // Manual joystick cancels tap-to-walk route
    }
    setJoystickDir(dir);
  }, []);

  // Tap/Click any discovered walkable tile -> BFS pathfinding auto-walk!
  const handleTileClick = (r: number, c: number) => {
    if (battle) return;
    const plan = findPlayerPathToTile(saveRef.current, region.id, { r, c });
    if (!plan.reachable) {
      audioService.playSfx('cancel');
      setLogMessage('Esa casilla está oculta o bloqueada por obstáculos.');
      return;
    }
    if (plan.coords.length === 0) {
      // Tapping Nicol's own tile triggers contextual interaction
      handleActionInteract();
      return;
    }
    setPathQueue(plan.coords);
    setLogMessage(`Caminando hacia (${r + 1}, ${c + 1}) en ${plan.coords.length} pasos...`);
  };

  const handleBattleAction = (action: BattleActionType, itemId?: string) => {
    if (!battle) return;
    if (action === 'magic') audioService.playSfx('magic');
    else if (action === 'attack' || action === 'skill') audioService.playSfx('hit');
    else if (action === 'defend') audioService.playSfx('defend');
    else audioService.playSfx('confirm');

    const step = executeBattleAction(save, battle, action, itemId);
    onUpdateSave(step.save);
    setBattle(step.battle);
    setLogMessage(step.summaryMessage);

    if (step.battle.status === 'victory') {
      audioService.playSfx('reward');
    }
  };

  const handleReturnToMap = () => {
    if (!battle) return;
    audioService.playSfx('page');
    const outcome =
      battle.status === 'victory'
        ? 'victory'
        : battle.status === 'defeat'
          ? 'defeat'
          : 'escaped';
    const updatedSave = resolveMapAfterBattle(save, battle.regionId, battle.spawnId, outcome);
    onUpdateSave(updatedSave);
    setBattle(null);
    setLogMessage(
      outcome === 'victory'
        ? `Enemigo derrotado. Continúas exactamente donde dejaste la exploración en ${region.name}.`
        : outcome === 'escaped'
          ? 'Volviste al mapa con margen seguro para evitar una persecución inmediata.'
          : 'Nicol se reagrupó en la entrada del sendero conservando sus cofres y mapa descubierto.',
    );
  };

  if (!progress) return null;

  const discoveredSet = new Set(progress.discoveredTiles);
  const openedChestSet = new Set(progress.openedChests);
  const collectedHerbSet = new Set(progress.collectedHerbs);
  const pathKeySet = new Set(pathQueue.map((pt) => coordKey(pt.r, pt.c)));
  const pathGoalKey =
    pathQueue.length > 0
      ? coordKey(pathQueue[pathQueue.length - 1].r, pathQueue[pathQueue.length - 1].c)
      : null;

  const aliveEnemies = progress.enemies.filter((e) => e.aiState !== 'derrotado');
  const defeatedCount = progress.enemies.length - aliveEnemies.length;
  const totalChests = region.topDownMap.flat().filter((t) => t === 'chest').length;
  const chasingEnemies = aliveEnemies.filter((e) => e.aiState === 'persiguiendo');

  const rows = region.topDownMap.length;
  const cols = region.topDownMap[0]?.length ?? 14;

  // Active adventure gear items for HUD clarity
  const equippedWeaponItem = save.equippedWeaponId ? getItemById(save.equippedWeaponId) : undefined;
  const equippedShieldItem = save.equippedShieldId ? getItemById(save.equippedShieldId) : undefined;
  const equippedArmorItem = save.equippedArmorId ? getItemById(save.equippedArmorId) : undefined;

  const cycleWalkFps = () => {
    const idx = FPS_PRESETS.indexOf(walkFps as (typeof FPS_PRESETS)[number]);
    const next = FPS_PRESETS[(idx + 1) % FPS_PRESETS.length];
    setWalkFps(next);
    audioService.playSfx('click');
  };

  return (
    <div className="space-y-2.5 [@media(max-height:520px)]:space-y-1.5">
      {/* Region Selector Strip */}
      <div className="grid grid-cols-4 gap-1.5 [@media(max-height:520px)]:gap-1">
        {ADVENTURE_REGIONS.map((reg) => {
          const locked = save.age < reg.minAge;
          const active = reg.id === region.id;
          return (
            <button
              key={reg.id}
              type="button"
              disabled={locked || Boolean(battle)}
              onClick={() => {
                audioService.playSfx('page');
                cancelAllMovement();
                setRegionId(reg.id);
                setLogMessage(`Explorando ${reg.name}.`);
              }}
              className={`text-left px-2.5 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 rounded-lg border transition-colors ${
                active
                  ? 'bg-[#D9A959] border-[#F5D996] text-[#14111F]'
                  : locked
                    ? 'bg-[#171328] border-[#2C2547] text-[#7D7496] cursor-not-allowed'
                    : 'bg-[#1A152E] border-[#342C54] text-[#D8D0EA] hover:border-[#D9A959] cursor-pointer'
              }`}
            >
              <div className="text-xs [@media(max-height:520px)]:text-[10px] font-bold truncate">
                {reg.name}
              </div>
              <div
                className={`text-[10px] truncate [@media(max-height:520px)]:hidden ${
                  active ? 'text-[#2C2111]' : 'text-[#A69DBB]'
                }`}
              >
                {locked ? `Desde ${reg.minAge} años` : `Poder rec. ${reg.recommendedPower}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Party Status Strip + Configurable Walk FPS */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1A152E] border border-[#342C54] px-3 py-1.5 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-1 text-[11px] [@media(max-height:520px)]:text-[10px] tabular-nums">
        <div className="flex flex-wrap items-center gap-2.5 [@media(max-height:520px)]:gap-2 text-[#E2DBF2]">
          <span>
            PV <strong className="text-[#7BE0AE] font-mono">{profile.maxHp}</strong>
          </span>
          <span>
            PM <strong className="text-[#8EC8FF] font-mono">{profile.maxMp}</strong>
          </span>
          <span>
            ATQ <strong className="text-[#F5D996] font-mono">{profile.attack}</strong>
          </span>
          <span>
            DEF <strong className="text-[#F5D996] font-mono">{profile.defense}</strong>
          </span>
          <span>
            MAG <strong className="text-[#C8A6FF] font-mono">{profile.magicPower}</strong>
          </span>
          <span className="text-[#9E95B8] [@media(max-height:520px)]:hidden">
            · Perfil: {OUTFIT_CONTEXT_LABELS[save.activeOutfitContext ?? 'aventura']}
          </span>
          {!battle && (
            <button
              type="button"
              onClick={cycleWalkFps}
              title="Ajustar velocidad del ciclo de caminata"
              className="px-1.5 py-0.5 rounded bg-[#251E40] border border-[#443A6E] text-[10px] font-mono text-[#F5D996] hover:border-[#D9A959] cursor-pointer"
            >
              {walkFps} FPS
            </button>
          )}
        </div>
        <span className="text-[#F0CF8E] truncate max-w-[360px] [@media(max-height:520px)]:max-w-[240px]">
          {logMessage}
        </span>
      </div>

      {/* Independent Anime Turn-Based Battle Scene OR Top-Down Tilemap Exploration */}
      {battle ? (
        <BattleScene
          save={save}
          region={region}
          battle={battle}
          onAction={handleBattleAction}
          onReturnToMap={handleReturnToMap}
        />
      ) : (
        <div className="grid grid-cols-12 gap-2.5 [@media(max-height:520px)]:gap-1.5 items-stretch">
          {/* Top-Down Tilemap Viewport with Smooth Character Interpolation, Analog Joystick & Action Button */}
          <div className="col-span-9 relative rounded-xl overflow-hidden border-2 border-[#463B70] bg-[#0E0B1A] p-2 [@media(max-height:520px)]:p-1 flex items-center justify-center">
            {/* Chase Warning Banner */}
            {chasingEnemies.length > 0 && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-lg bg-[#9F1239]/95 border border-[#FDA4AF] text-[11px] [@media(max-height:520px)]:text-[10px] font-bold text-white shadow-lg whitespace-nowrap">
                ¡Enemigo en persecución! Esquiva obstáculos o prepárate para combatir
              </div>
            )}

            {/* 10 x 14 Walkable Top-Down Grid + Smoothly Interpolated Actor Layer */}
            <div className="relative w-full max-w-full aspect-[14/10] [@media(max-height:520px)]:w-auto [@media(max-height:520px)]:h-[calc(100dvh-168px)] rounded-lg border border-[#2C244A] shadow-2xl overflow-visible">
              {/* Terrain & Interactive Tiles Grid */}
              <div
                role="grid"
                aria-label={`Mapa top-down de ${region.name}`}
                className="grid w-full h-full rounded-lg overflow-hidden"
                style={{
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                }}
              >
                {region.topDownMap.map((rowArr, r) =>
                  rowArr.map((terrain, c) => {
                    const key = coordKey(r, c);
                    const discovered = discoveredSet.has(key);
                    const distToPlayer = Math.hypot(
                      r - progress.playerPos.r,
                      c - progress.playerPos.c,
                    );
                    const inVision = distToPlayer <= 3.35;
                    const isWalkableTarget =
                      discovered &&
                      terrain !== 'water' &&
                      terrain !== 'tree' &&
                      terrain !== 'rock' &&
                      terrain !== 'cliff' &&
                      terrain !== 'ruins';
                    const isOnPath = pathKeySet.has(key);
                    const isGoal = pathGoalKey === key;

                    const enemyHere = aliveEnemies.find((e) => e.r === r && e.c === c);
                    const enemyDef = enemyHere ? getEnemyById(enemyHere.enemyId) : undefined;
                    const showEnemy = Boolean(enemyHere && enemyDef && discovered);

                    return (
                      <button
                        key={key}
                        type="button"
                        data-tile={key}
                        onClick={() => handleTileClick(r, c)}
                        aria-label={`Casilla ${r + 1},${c + 1} (${terrain})`}
                        className={`relative w-full h-full p-0 border-0 overflow-hidden focus:outline-none ${
                          isWalkableTarget
                            ? 'cursor-pointer ring-inset hover:ring-2 hover:ring-[#F5D996]/70'
                            : 'cursor-default'
                        }`}
                      >
                        {discovered ? (
                          <>
                            <TerrainTileGraphic
                              terrain={terrain}
                              palette={region.biomePalette}
                              r={r}
                              c={c}
                              openedChest={openedChestSet.has(key)}
                              collectedHerb={collectedHerbSet.has(key)}
                            />
                            {!inVision && (
                              <div className="absolute inset-0 bg-[#0D0A1B]/45 pointer-events-none" />
                            )}
                          </>
                        ) : (
                          <div className="w-full h-full bg-[#100D1E] flex items-center justify-center">
                            <span className="w-1 h-1 rounded-full bg-[#2B234A]" />
                          </div>
                        )}

                        {/* Tap-to-Walk Pathfinding Waypoints & Destination Marker */}
                        {isOnPath && discovered && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                            {isGoal ? (
                              <span className="w-5 h-5 rounded-full border-2 border-[#FDE047] bg-[#FDE047]/25 animate-pulse" />
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-[#F5D996]/80 shadow" />
                            )}
                          </div>
                        )}

                        {/* Visible Patrolling / Pursuing Enemy Sprite */}
                        {showEnemy && enemyHere && enemyDef && (
                          <div className="absolute inset-0 p-[1px] z-15 pointer-events-none">
                            <EnemyTopDownToken enemy={enemyDef} state={enemyHere} />
                          </div>
                        )}
                      </button>
                    );
                  }),
                )}
              </div>

              {/* Smoothly Interpolated Character & Footstep Dust Overlay Layer (zero clipping!) */}
              <div className="absolute inset-0 pointer-events-none overflow-visible z-20">
                {/* Terrain-Matched Footstep Dust Particles (synced to walk cycle contact frames 1 & 4) */}
                <div
                  data-testid="footstep-dust-layer"
                  data-active-particles={dustParticles.length}
                  data-footstep-count={footstepCount}
                  className="absolute inset-0 pointer-events-none overflow-visible"
                >
                  {dustParticles.map((p) => (
                    <span
                      key={p.id}
                      data-dust-surface={p.surface}
                      data-dust-foot={p.foot}
                      className="nicol-dust-particle absolute rounded-full pointer-events-none"
                      style={{
                        left: `${(p.xTile / cols) * 100}%`,
                        top: `${(p.yTile / rows) * 100}%`,
                        width: `${p.sizePx}px`,
                        height: `${p.variant === 'puff' ? p.sizePx * 0.78 : p.sizePx}px`,
                        background:
                          p.variant === 'puff'
                            ? `radial-gradient(circle at 38% 35%, ${p.highlightColor} 0%, ${p.color} 72%, transparent 100%)`
                            : p.color,
                        boxShadow:
                          p.surface === 'magic'
                            ? `0 0 6px ${p.highlightColor}`
                            : p.variant === 'puff'
                              ? `0 1px 2px rgba(15, 11, 28, 0.25)`
                              : 'none',
                        animationDuration: `${p.durationMs}ms`,
                        zIndex: Math.max(1, Math.floor(p.yTile) * 2),
                        ['--dust-dx' as string]: `${p.driftX}px`,
                        ['--dust-dy' as string]: `${p.driftY}px`,
                      }}
                    />
                  ))}
                </div>

                {/* Companion Clara Mendoza — smoothly interpolates behind Nicol */}
                {Boolean(save.activeCompanionId) &&
                  !(
                    progress.companionPos.r === progress.playerPos.r &&
                    progress.companionPos.c === progress.playerPos.c
                  ) &&
                  discoveredSet.has(coordKey(progress.companionPos.r, progress.companionPos.c)) && (
                    <div
                      className="absolute top-0 left-0 will-change-transform"
                      style={{
                        width: `${100 / cols}%`,
                        height: `${100 / rows}%`,
                        transform: `translate3d(${progress.companionPos.c * 100}%, ${progress.companionPos.r * 100}%, 0)`,
                        transition: `transform ${tileTransitionMs}ms linear`,
                        zIndex: progress.companionPos.r * 2 + 1,
                      }}
                    >
                      <div className="w-full h-full p-[3%]">
                        <CompanionTopDownSprite facing={progress.companionFacing} />
                      </div>
                    </div>
                  )}

                {/* Nicol — 24-frame animated transparent PNG walk cycle, feet aligned to tile ground */}
                <div
                  data-testid="nicol-player-actor"
                  data-pos={`${progress.playerPos.r},${progress.playerPos.c}`}
                  className="absolute top-0 left-0 will-change-transform overflow-visible"
                  style={{
                    width: `${100 / cols}%`,
                    height: `${100 / rows}%`,
                    transform: `translate3d(${progress.playerPos.c * 100}%, ${progress.playerPos.r * 100}%, 0)`,
                    transition: `transform ${tileTransitionMs}ms linear`,
                    zIndex: progress.playerPos.r * 2 + 2,
                  }}
                >
                  {/* Anchor feet to tile floor (bottom: 2%) with 142% cell size centered horizontally for zero clipping */}
                  <div
                    className="absolute bottom-[2%] left-1/2 -translate-x-1/2 aspect-square overflow-visible"
                    style={{ height: '142%' }}
                  >
                    <NicolTopDownSprite
                      facing={progress.playerFacing}
                      frameIndex={walkFrame}
                      isWalking={isWalking}
                      equippedWeaponId={save.equippedWeaponId}
                      equippedShieldId={save.equippedShieldId}
                      equippedArmorId={save.equippedArmorId}
                      equippedHeadLayerId={save.wardrobeLayers.equipped.head}
                      equippedNeckLayerId={save.wardrobeLayers.equipped.neck}
                      equippedBadgeLayerId={save.wardrobeLayers.equipped.badge}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom-Left: Translucent Analog Virtual Joystick (REPLACES 4-arrow D-pad) */}
            <div className="absolute bottom-2.5 left-2.5 z-30">
              <VirtualJoystick
                disabled={Boolean(battle)}
                activeDirection={heldDirection}
                onDirectionChange={handleJoystickDirectionChange}
              />
            </div>

            {/* Bottom-Right: Independent Multitouch Action / Interact Button */}
            <div className="absolute bottom-2.5 right-2.5 z-30 flex flex-col items-end gap-1">
              <button
                type="button"
                data-testid="map-action-button"
                aria-label={`Botón de acción: ${interactionPrompt.label}`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
                onClick={handleActionInteract}
                className={`touch-none select-none w-16 h-16 [@media(max-height:520px)]:w-14 [@media(max-height:520px)]:h-14 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 shadow-xl transition-transform active:scale-95 cursor-pointer ${
                  interactionPrompt.kind !== 'inspect'
                    ? 'bg-[#D9A959]/92 border-[#FFF3C4] text-[#14111F] hover:bg-[#E7BC72]'
                    : 'bg-[#1D1736]/88 border-[#D9A959]/70 text-[#F5D996] hover:border-[#FDE047]'
                }`}
              >
                {interactionPrompt.kind !== 'inspect' ? (
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Hand className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="text-[9px] font-extrabold leading-tight text-center px-1 truncate max-w-full">
                  {interactionPrompt.label}
                </span>
              </button>
              <span className="text-[9px] font-mono text-[#CFC7DE]/80 bg-[#120E22]/75 px-1.5 py-0.5 rounded [@media(max-height:520px)]:hidden">
                {progress.playerPos.r + 1},{progress.playerPos.c + 1} · Espacio / E
              </span>
            </div>
          </div>

          {/* Right Side Panel: Live Minimap + Active Adventure Gear + Expedition Objectives */}
          <div className="col-span-3 rounded-xl bg-[#1A152E] border border-[#342C54] p-2.5 [@media(max-height:520px)]:p-1.5 flex flex-col justify-between gap-2 [@media(max-height:520px)]:gap-1 [@media(max-height:520px)]:max-h-[calc(100dvh-160px)] [@media(max-height:520px)]:overflow-y-auto">
            {/* Minimap Card */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-[#F5D996] inline-flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  Minimapa
                </span>
                <button
                  type="button"
                  onClick={() => setLargeMinimap((v) => !v)}
                  className="p-1 rounded bg-[#241E3E] text-[#CFC7DE] hover:text-white cursor-pointer"
                  aria-label="Ampliar o reducir minimapa"
                >
                  {largeMinimap ? (
                    <Minimize2 className="w-3 h-3" />
                  ) : (
                    <Maximize2 className="w-3 h-3" />
                  )}
                </button>
              </div>

              <div
                aria-label="Minimapa de exploración"
                className={`grid rounded-lg overflow-hidden border border-[#443A6E] bg-[#0D0A18] p-1 gap-[1px] ${
                  largeMinimap ? 'h-36' : 'h-24 [@media(max-height:520px)]:h-20'
                }`}
                style={{
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                }}
              >
                {region.topDownMap.map((rowArr, r) =>
                  rowArr.map((terrain, c) => {
                    const key = coordKey(r, c);
                    const seen = discoveredSet.has(key);
                    const isPlayer = progress.playerPos.r === r && progress.playerPos.c === c;
                    const isComp =
                      Boolean(save.activeCompanionId) &&
                      progress.companionPos.r === r &&
                      progress.companionPos.c === c;
                    const enemy = seen
                      ? aliveEnemies.find((e) => e.r === r && e.c === c)
                      : undefined;

                    let color = '#120F21';
                    if (isPlayer) color = '#FDE047';
                    else if (enemy) color = enemy.isBoss ? '#F43F5E' : '#FB7185';
                    else if (isComp) color = '#38BDF8';
                    else if (seen) {
                      if (terrain === 'water') color = '#2563EB';
                      else if (
                        terrain === 'tree' ||
                        terrain === 'rock' ||
                        terrain === 'cliff' ||
                        terrain === 'ruins'
                      )
                        color = '#2B2444';
                      else if (terrain === 'chest' && !openedChestSet.has(key)) color = '#EAB308';
                      else if (terrain === 'camp') color = '#34D399';
                      else if (terrain === 'exit') color = '#C084FC';
                      else color = '#4F6D5A';
                    }

                    return <div key={key} style={{ backgroundColor: color }} />;
                  }),
                )}
              </div>
            </div>

            {/* Active Adventure Profile Equipment Strip */}
            <div className="rounded-lg bg-[#130F24] border border-[#2F274D] px-2 py-1.5 space-y-1 [@media(max-height:520px)]:hidden">
              <div className="flex items-center justify-between text-[10px]">
                <span className="uppercase tracking-wider text-[#B6ADCA] font-semibold">
                  Equipo · Aventura
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {equippedWeaponItem ? (
                  <div title={`Arma: ${equippedWeaponItem.name}`}>
                    <ItemIcon item={equippedWeaponItem} sizeClass="w-7 h-7" />
                  </div>
                ) : (
                  <span className="w-7 h-7 rounded-md bg-[#1D1833] border border-[#322A52] flex items-center justify-center text-[9px] text-[#7D7496]" title="Bastón inicial de aventura">
                    Bast.
                  </span>
                )}
                {equippedShieldItem ? (
                  <div title={`Escudo: ${equippedShieldItem.name}`}>
                    <ItemIcon item={equippedShieldItem} sizeClass="w-7 h-7" />
                  </div>
                ) : (
                  <span className="w-7 h-7 rounded-md bg-[#1D1833] border border-[#322A52] flex items-center justify-center text-[9px] text-[#7D7496]" title="Sin escudo equipado">
                    Esc.
                  </span>
                )}
                {equippedArmorItem ? (
                  <div title={`Armadura: ${equippedArmorItem.name}`}>
                    <ItemIcon item={equippedArmorItem} sizeClass="w-7 h-7" />
                  </div>
                ) : (
                  <span className="w-7 h-7 rounded-md bg-[#1D1833] border border-[#322A52] flex items-center justify-center text-[9px] text-[#7D7496]" title="Túnica de exploradora">
                    Tún.
                  </span>
                )}
                <span className="text-[10px] text-[#CFC7DE] truncate ml-0.5">
                  {equippedWeaponItem || equippedShieldItem || equippedArmorItem
                    ? [equippedWeaponItem?.name.split(' ')[0], equippedShieldItem?.name.split(' ')[0], equippedArmorItem?.name.split(' ')[0]]
                        .filter(Boolean)
                        .join(' · ')
                    : 'Túnica y bastón'}
                </span>
              </div>
            </div>

            {/* Region Progress & Visible Enemies */}
            <div className="space-y-1.5 text-[11px] tabular-nums">
              <div className="font-display font-bold text-white truncate">{region.name}</div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                <div className="rounded bg-[#130F24] border border-[#2F274D] px-2 py-1">
                  Cofres:{' '}
                  <strong className="text-[#F5D996]">
                    {progress.openedChests.length}/{totalChests}
                  </strong>
                </div>
                <div className="rounded bg-[#130F24] border border-[#2F274D] px-2 py-1">
                  Vencidos:{' '}
                  <strong className="text-[#7BE0AE]">
                    {defeatedCount}/{progress.enemies.length}
                  </strong>
                </div>
              </div>

              <div className="space-y-1 pt-0.5">
                <span className="text-[10px] uppercase tracking-wider text-[#B6ADCA] font-semibold">
                  Criaturas en la región
                </span>
                {progress.enemies.map((e) => {
                  const def = getEnemyById(e.enemyId);
                  if (!def) return null;
                  const defeated = e.aiState === 'derrotado';
                  return (
                    <div
                      key={e.spawnId}
                      className="flex items-center justify-between gap-1 text-[10px] rounded bg-[#141026] px-2 py-1 border border-[#2A2347]"
                    >
                      <span
                        className={
                          defeated ? 'line-through text-[#7E7699]' : 'text-[#EFEAF7] truncate'
                        }
                      >
                        {def.name}
                      </span>
                      <span
                        className={`shrink-0 font-semibold ${
                          defeated
                            ? 'text-[#7BE0AE]'
                            : e.aiState === 'persiguiendo'
                              ? 'text-[#FB7185]'
                              : 'text-[#F0CF8E]'
                        }`}
                      >
                        {defeated
                          ? 'Vencido'
                          : e.aiState === 'persiguiendo'
                            ? 'Persigue !'
                            : 'Patrulla'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reset Region Button */}
            <button
              type="button"
              onClick={() => {
                audioService.playSfx('page');
                cancelAllMovement();
                onUpdateSave(resetRegionExpedition(save, region.id));
                setLogMessage(`Mapa de ${region.name} reiniciado desde la entrada.`);
              }}
              className="w-full py-1.5 px-2.5 rounded-lg bg-[#241E3E] border border-[#443A6E] text-[11px] font-semibold text-[#D8D0EA] hover:border-[#D9A959] hover:text-white cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reiniciar zona</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
