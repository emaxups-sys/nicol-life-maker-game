import {
  DIFFICULTY_CONFIG,
  GAME_IDENTITY,
  getSeasonForMonth,
  GUARDIAN_SIGNS,
  STARTING_BACKGROUNDS,
} from '../config/gameConstants';
import { getActivityById } from '../data/activities';
import { getNpcById, NPCS } from '../data/npcs';
import type {
  Difficulty,
  GameMode,
  GameSave,
  LifeStage,
  MonthlyLog,
  MonthPlan,
  NpcState,
  PeriodResult,
} from '../types/game';
import { estimateMonthPlan, resolveActivityPeriod } from './activityEngine';
import { appendFinanceEntry, createDefaultOutfitLoadouts } from './economyEngine';
import { findTriggeredEvent } from './eventEngine';
import { hashSeed } from './rng';
import {
  applyReputationDeltas,
  applySkillDeltas,
  applyStatDeltas,
  applyWellbeingDeltas,
  clamp,
  createInitialReputations,
  createInitialSkills,
  createInitialStats,
  createInitialWellbeing,
  getDefaultOutfitForStage,
  getLifeStageForAge,
} from './statEngine';

export interface NewGameInput {
  lastName: string;
  mode: GameMode;
  difficulty: Difficulty;
  birthdayMonth: number;
  guardianSignId: string;
  backgroundId: string;
  skipTutorial?: boolean;
  seed?: number;
}

export function createNewGameSave(input: NewGameInput): GameSave {
  const startingAge = input.mode === 'classic' ? 10 : 6;
  const stage = getLifeStageForAge(startingAge);
  const diff = DIFFICULTY_CONFIG[input.difficulty];
  const sign = GUARDIAN_SIGNS.find((s) => s.id === input.guardianSignId) ?? GUARDIAN_SIGNS[0];
  const bg = STARTING_BACKGROUNDS.find((b) => b.id === input.backgroundId) ?? STARTING_BACKGROUNDS[0];

  const cleanLastName = input.lastName.trim() || 'Navarro';
  const now = new Date().toISOString();
  const seed = input.seed ?? hashSeed(`${cleanLastName}_${input.mode}_${input.birthdayMonth}_${now}`);

  let stats = createInitialStats();
  stats = applyStatDeltas(stats, sign.statBonuses);
  stats = applyStatDeltas(stats, bg.statBonuses);
  if (input.mode === 'classic') {
    stats = applyStatDeltas(stats, {
      intelligence: 10,
      creativity: 8,
      constitution: 8,
      discipline: 8,
      charisma: 8,
    });
  }

  let skills = createInitialSkills();
  skills = applySkillDeltas(skills, sign.skillBonuses);
  skills = applySkillDeltas(skills, bg.skillBonuses);

  const npcs: Record<string, NpcState> = {};
  for (const n of NPCS) {
    npcs[n.id] = {
      id: n.id,
      affinity: n.id === 'mateo' ? 45 : n.id === 'clara' ? 28 : 15,
      trust: n.id === 'mateo' ? 55 : 20,
      memories: [
        n.id === 'mateo'
          ? 'Acompaña a Nicol en el inicio de su nueva etapa en Valverde del Alba.'
          : `Conoce a Nicol en ${n.location}.`,
      ],
      talkedThisMonth: false,
    };
  }

  const defaultOutfit = getDefaultOutfitForStage(stage);
  const startGold = diff.startingGold + bg.goldBonus;

  const baseSave: GameSave = {
    saveVersion: GAME_IDENTITY.saveVersion,
    id: `save_${seed}_${Date.now()}`,
    slotName: `Nicol ${cleanLastName}`,
    createdAt: now,
    updatedAt: now,
    seed,
    rngState: seed,
    profile: {
      firstName: 'Nicol',
      lastName: cleanLastName,
      mode: input.mode,
      difficulty: input.difficulty,
      guardianSignId: sign.id,
      backgroundId: bg.id,
      startingAge,
    },
    age: startingAge,
    lifeStage: stage,
    calendar: {
      year: 1,
      month: 3, // Marzo (Primavera en Valverde del Alba)
      turnIndex: 0,
      birthdayMonth: clamp(input.birthdayMonth, 1, 12),
    },
    wellbeing: createInitialWellbeing(),
    stats,
    skills,
    reputations: createInitialReputations(),
    gold: startGold,
    inventory: [
      { itemId: 'merienda_frutas', quantity: 2 },
      { itemId: 'infusion_lavanda', quantity: 1 },
    ],
    ownedOutfits: [defaultOutfit],
    equippedOutfitId: defaultOutfit,
    wardrobeLayers: {
      ownedLayerIds: ['lazo_rosa_alba', 'broche_academia'],
      equipped: { head: null, neck: null, badge: null },
    },
    equippedWeaponId: null,
    equippedShieldId: null,
    equippedArmorId: null,
    activeOutfitContext: 'hogar',
    outfitLoadouts: createDefaultOutfitLoadouts(defaultOutfit),
    activeCompanionId: 'clara',
    mapExplorationState: {},
    academies: {},
    certificates: [],
    festivalHistory: [],
    rivalStates: {},
    visitedShops: [],
    completedExpeditions: [],
    activityCounts: {},
    npcs,
    flags: [`signo_${sign.id}`, `trasfondo_${bg.id}`],
    seenEventIds: [],
    pendingEventId: 'evt_bienvenida',
    activeBackgroundId: 'dormitorio',
    activePoseKey: 'saludo',
    monthlyHistory: [],
    financeHistory: [
      {
        id: 'fin_init',
        turnIndex: 0,
        year: 1,
        month: 3,
        label: 'Presupuesto inicial del hogar',
        amount: startGold,
        balanceAfter: startGold,
      },
    ],
    tutorialCompleted: Boolean(input.skipTutorial),
    audioSettings: {
      musicVolume: 0.28,
      ambientVolume: 0.32,
      sfxVolume: 0.55,
      muted: false,
      musicEnabled: true,
      ambientEnabled: true,
    },
    futureExtensions: {
      discoveredRegions: ['valverde_del_alba'],
      defeatedEnemyIds: [],
      tournamentWins: [],
      unlockedEndingIds: [],
      adultContinuationActive: false,
      secretCodesRedeemed: [],
    },
  };

  return baseSave;
}

export interface ExecuteMonthResult {
  ok: boolean;
  error?: string;
  save: GameSave;
  log?: MonthlyLog;
}

/**
 * Executes a planned 3-period month strictly once (idempotent via turnIndex guard).
 */
export function executeMonth(save: GameSave, plan: MonthPlan): ExecuteMonthResult {
  if (plan.forTurnIndex !== save.calendar.turnIndex) {
    return {
      ok: false,
      error: 'Este mes ya fue procesado anteriormente. Se evitó duplicar resultados.',
      save,
    };
  }

  const estimate = estimateMonthPlan(save, plan);
  if (!estimate.complete) {
    return {
      ok: false,
      error: 'Debes asignar una actividad en los tres períodos del mes antes de confirmar.',
      save,
    };
  }
  if (!estimate.canAfford) {
    return {
      ok: false,
      error: `Saldo insuficiente para este plan (coste ${estimate.totalCost} monedas, disponible ${save.gold}).`,
      save,
    };
  }

  let currentWellbeing = { ...save.wellbeing };
  let currentStats = { ...save.stats };
  let currentSkills = { ...save.skills };
  let currentReps = { ...save.reputations };
  let currentGold = save.gold;
  let currentRng = save.rngState;
  const nextCounts = { ...save.activityCounts };
  const nextNpcs = { ...save.npcs };
  let nextFinance = [...save.financeHistory];

  const periodResults: PeriodResult[] = [];
  const specialNotes: string[] = [];
  let lastBackground = save.activeBackgroundId;
  let lastPose = save.activePoseKey;

  for (let i = 0; i < 3; i++) {
    const actId = plan.periods[i];
    if (!actId) continue;
    const act = getActivityById(actId);
    if (!act) continue;

    const beforeSnapshot = {
      gold: currentGold,
      wellbeing: { ...currentWellbeing },
      stats: { ...currentStats },
      skills: { ...currentSkills },
    };

    const { result, nextRngState } = resolveActivityPeriod(
      save,
      act,
      i as 0 | 1 | 2,
      currentWellbeing,
      currentRng,
    );
    currentRng = nextRngState;

    currentWellbeing = applyWellbeingDeltas(currentWellbeing, result.wellbeingDeltas);
    currentStats = applyStatDeltas(currentStats, result.statDeltas);
    currentSkills = applySkillDeltas(currentSkills, result.skillDeltas);
    currentReps = applyReputationDeltas(currentReps, result.reputationDeltas);

    currentGold = Math.max(0, currentGold + result.goldDelta);
    if (result.goldDelta !== 0) {
      nextFinance = appendFinanceEntry(
        { ...save, financeHistory: nextFinance },
        `${result.periodLabel}: ${act.name}`,
        result.goldDelta,
        currentGold,
      );
    }

    const afterSnapshot = {
      gold: currentGold,
      wellbeing: { ...currentWellbeing },
      stats: { ...currentStats },
      skills: { ...currentSkills },
    };

    periodResults.push({
      ...result,
      beforeSnapshot,
      afterSnapshot,
    });

    nextCounts[act.id] = (nextCounts[act.id] ?? 0) + 1;
    lastBackground = act.backgroundId;
    lastPose = act.poseKey;

    if (act.npcId && act.npcAffinityDelta && nextNpcs[act.npcId]) {
      const npc = nextNpcs[act.npcId];
      nextNpcs[act.npcId] = {
        ...npc,
        affinity: clamp(npc.affinity + act.npcAffinityDelta, 0, 100),
      };
    }
  }

  // Monthly home allowance
  const allowanceGold = DIFFICULTY_CONFIG[save.profile.difficulty].monthlyAllowance;
  currentGold += allowanceGold;
  nextFinance = appendFinanceEntry(
    { ...save, financeHistory: nextFinance },
    'Asignación mensual del hogar',
    allowanceGold,
    currentGold,
  );

  // Consequences of extreme stress / exhaustion
  if (currentWellbeing.stress >= 88) {
    currentWellbeing = applyWellbeingDeltas(currentWellbeing, { health: -10, happiness: -6 });
    specialNotes.push('El estrés extremo afectó la salud de Nicol; conviene programar descanso el próximo mes.');
  } else if (currentWellbeing.energy >= 60 && currentWellbeing.stress <= 35) {
    currentWellbeing = applyWellbeingDeltas(currentWellbeing, { health: 4 });
  }

  // Advance calendar
  let nextMonth = save.calendar.month + 1;
  let nextYear = save.calendar.year;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }

  // Birthday & stage progression
  let nextAge = save.age;
  let isBirthday = false;
  let stageChangedTo: LifeStage | null = null;
  let nextOwnedOutfits = [...save.ownedOutfits];
  let nextEquippedOutfit = save.equippedOutfitId;

  if (nextMonth === save.calendar.birthdayMonth) {
    nextAge += 1;
    isBirthday = true;
    specialNotes.push(`¡Nicol ha cumplido ${nextAge} años!`);
  }

  const nextStage = getLifeStageForAge(nextAge);
  if (nextStage !== save.lifeStage) {
    stageChangedTo = nextStage;
    const defaultStageOutfit = getDefaultOutfitForStage(nextStage);
    if (!nextOwnedOutfits.includes(defaultStageOutfit)) {
      nextOwnedOutfits.push(defaultStageOutfit);
    }
    nextEquippedOutfit = defaultStageOutfit;
    specialNotes.push(`Nicol avanza a una nueva etapa vital: ${nextStage === 'preteen' ? 'Preadolescencia' : nextStage === 'teen' ? 'Adolescencia' : 'Vida Adulta'}.`);
  }

  // Reset monthly talk flag for NPCs
  for (const key of Object.keys(nextNpcs)) {
    nextNpcs[key] = { ...nextNpcs[key], talkedThisMonth: false };
  }

  const netGoldDelta = currentGold - save.gold;

  const tentativeSave: GameSave = {
    ...save,
    updatedAt: new Date().toISOString(),
    rngState: currentRng,
    age: nextAge,
    lifeStage: nextStage,
    calendar: {
      ...save.calendar,
      year: nextYear,
      month: nextMonth,
      turnIndex: save.calendar.turnIndex + 1,
    },
    wellbeing: currentWellbeing,
    stats: currentStats,
    skills: currentSkills,
    reputations: currentReps,
    gold: currentGold,
    ownedOutfits: nextOwnedOutfits,
    equippedOutfitId: nextEquippedOutfit,
    activityCounts: nextCounts,
    npcs: nextNpcs,
    activeBackgroundId: lastBackground,
    activePoseKey: lastPose,
    financeHistory: nextFinance,
    futureExtensions: {
      ...save.futureExtensions,
      adultContinuationActive: nextStage === 'adult' ? true : save.futureExtensions.adultContinuationActive,
    },
  };

  const triggeredEvent = findTriggeredEvent(tentativeSave, { isBirthday, stageChangedTo });
  const log: MonthlyLog = {
    turnIndex: save.calendar.turnIndex,
    year: save.calendar.year,
    month: save.calendar.month,
    age: save.age,
    season: getSeasonForMonth(save.calendar.month),
    periodResults,
    allowanceGold,
    netGoldDelta,
    specialNotes,
    triggeredEventId: triggeredEvent?.id ?? null,
  };

  const finalSave: GameSave = {
    ...tentativeSave,
    pendingEventId: triggeredEvent?.id ?? null,
    monthlyHistory: [log, ...save.monthlyHistory].slice(0, 60),
  };

  return { ok: true, save: finalSave, log };
}

export function talkToNpcInHome(save: GameSave, npcId: string): {
  ok: boolean;
  dialogue: string;
  save: GameSave;
} {
  const npcDef = getNpcById(npcId);
  const npcState = save.npcs[npcId] ?? (npcDef
    ? {
        id: npcId,
        affinity: 15,
        trust: 20,
        memories: [`Conoce a Nicol en ${npcDef.location}.`],
        talkedThisMonth: false,
      }
    : undefined);

  if (!npcState || !npcDef) {
    return { ok: false, dialogue: 'No se encontró al personaje.', save };
  }
  if (npcState.talkedThisMonth) {
    return {
      ok: false,
      dialogue: 'Ya conversaste con tranquilidad este mes. Vuelve tras avanzar el calendario.',
      save,
    };
  }

  const pool = npcDef.dialogueLines ?? ['«¡Qué gusto verte hoy, Nicol!»'];
  const line = pool[save.calendar.turnIndex % pool.length];

  const nextSave: GameSave = {
    ...save,
    wellbeing: applyWellbeingDeltas(save.wellbeing, { happiness: 4, stress: -5 }),
    npcs: {
      ...save.npcs,
      [npcId]: {
        ...npcState,
        affinity: clamp(npcState.affinity + 3, 0, 100),
        trust: clamp(npcState.trust + 2, 0, 100),
        talkedThisMonth: true,
      },
    },
    updatedAt: new Date().toISOString(),
  };

  return { ok: true, dialogue: line, save: nextSave };
}
