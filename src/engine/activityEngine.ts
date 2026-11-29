import { DIFFICULTY_CONFIG, PERIOD_LABELS, SKILL_LABELS, STAT_LABELS } from '../config/gameConstants';
import { ACTIVITIES, getActivityById } from '../data/activities';
import type {
  ActivityDefinition,
  BaseStats,
  GameSave,
  MonthPlan,
  PeriodOutcome,
  PeriodResult,
  Reputations,
  Skills,
  Wellbeing,
} from '../types/game';
import { nextRandom } from './rng';
import { clamp } from './statEngine';

export interface ActivityAvailability {
  available: boolean;
  reasons: string[];
}

export function checkActivityAvailability(
  save: GameSave,
  activity: ActivityDefinition,
): ActivityAvailability {
  const reasons: string[] = [];
  if (save.age < activity.minAge) {
    reasons.push(`Requiere ${activity.minAge} años`);
  }
  if (save.age > activity.maxAge) {
    reasons.push(`Disponible hasta los ${activity.maxAge} años`);
  }
  if (activity.requirements?.stats) {
    for (const [key, minVal] of Object.entries(activity.requirements.stats)) {
      const k = key as keyof BaseStats;
      if (minVal !== undefined && save.stats[k] < minVal) {
        reasons.push(`${STAT_LABELS[k]} ≥ ${minVal}`);
      }
    }
  }
  if (activity.requirements?.skills) {
    for (const [key, minVal] of Object.entries(activity.requirements.skills)) {
      const k = key as keyof Skills;
      if (minVal !== undefined && save.skills[k] < minVal) {
        reasons.push(`${SKILL_LABELS[k]} ≥ ${minVal}`);
      }
    }
  }
  return { available: reasons.length === 0, reasons };
}

export function getAdjustedActivityCost(save: GameSave, activity: ActivityDefinition): number {
  const mult = DIFFICULTY_CONFIG[save.profile.difficulty].costMult;
  return Math.round(activity.cost * mult);
}

export function getAdjustedActivityPay(save: GameSave, activity: ActivityDefinition): number {
  const mult = DIFFICULTY_CONFIG[save.profile.difficulty].incomeMult;
  const timesDone = save.activityCounts[activity.id] ?? 0;
  // Continuity bonus up to +25%
  const expBonus = 1 + Math.min(0.25, timesDone * 0.03);
  return Math.round(activity.pay * mult * expBonus);
}

export interface MonthPlanEstimate {
  complete: boolean;
  totalCost: number;
  totalPay: number;
  allowance: number;
  netGold: number;
  projectedGold: number;
  projectedEnergy: number;
  projectedStress: number;
  projectedHappiness: number;
  projectedHealth: number;
  canAfford: boolean;
  warnings: string[];
}

export function estimateMonthPlan(save: GameSave, plan: MonthPlan): MonthPlanEstimate {
  const diff = DIFFICULTY_CONFIG[save.profile.difficulty];
  const allowance = diff.monthlyAllowance;
  let totalCost = 0;
  let totalPay = 0;
  let energy = save.wellbeing.energy;
  let stress = save.wellbeing.stress;
  let happiness = save.wellbeing.happiness;
  let health = save.wellbeing.health;
  let complete = true;
  const warnings: string[] = [];

  for (const actId of plan.periods) {
    if (!actId) {
      complete = false;
      continue;
    }
    const act = getActivityById(actId);
    if (!act) {
      complete = false;
      continue;
    }
    const avail = checkActivityAvailability(save, act);
    if (!avail.available) {
      warnings.push(`«${act.name}» no cumple requisitos: ${avail.reasons.join(', ')}.`);
    }
    totalCost += getAdjustedActivityCost(save, act);
    totalPay += getAdjustedActivityPay(save, act);
    const eDelta = act.energyDelta > 0 ? Math.round(act.energyDelta * diff.recoveryMult) : act.energyDelta;
    const sDelta = act.stressDelta > 0 ? Math.round(act.stressDelta * diff.stressMult) : Math.round(act.stressDelta * diff.recoveryMult);
    energy = clamp(energy + eDelta, 0, 100);
    stress = clamp(stress + sDelta, 0, 100);
    happiness = clamp(happiness + act.happinessDelta, 0, 100);
    health = clamp(health + (act.healthDelta ?? 0), 0, 100);
  }

  // Must afford upfront costs using current gold (pay arrives during periods)
  const canAfford = save.gold + totalPay + allowance >= totalCost && save.gold >= Math.min(totalCost, totalCost);
  // Strict rule from master prompt: no permitir gastos por encima del saldo disponible
  const strictCanAfford = save.gold >= totalCost;

  if (!strictCanAfford) {
    warnings.push(
      `Saldo insuficiente: los cursos/actividades cuestan ${totalCost} monedas y tienes ${save.gold}.`,
    );
  }
  if (stress >= 75) {
    warnings.push('Alerta de sobrecarga: el estrés proyectado supera 75. Incluye un período de descanso.');
  }
  if (energy <= 20) {
    warnings.push('Alerta de fatiga: la energía bajará de 20 y aumentará el riesgo de tropiezos.');
  }
  if (health <= 35) {
    warnings.push('Salud delicada: prioriza descanso o un tónico de la tienda.');
  }

  return {
    complete,
    totalCost,
    totalPay,
    allowance,
    netGold: totalPay + allowance - totalCost,
    projectedGold: save.gold + totalPay + allowance - totalCost,
    projectedEnergy: energy,
    projectedStress: stress,
    projectedHappiness: happiness,
    projectedHealth: health,
    canAfford: strictCanAfford && canAfford,
    warnings,
  };
}

function scalePartialRecord<T extends object>(
  deltas: Partial<T> | undefined,
  factor: number,
): Partial<T> {
  if (!deltas) return {};
  const result: Partial<T> = {};
  (Object.keys(deltas) as (keyof T)[]).forEach((k) => {
    const v = deltas[k];
    if (typeof v === 'number') {
      result[k] = Math.max(1, Math.round(v * factor)) as T[keyof T];
    }
  });
  return result;
}

export function resolveActivityPeriod(
  save: GameSave,
  activity: ActivityDefinition,
  periodIndex: 0 | 1 | 2,
  currentWellbeing: Wellbeing,
  rngState: number,
): { result: PeriodResult; nextRngState: number } {
  const diff = DIFFICULTY_CONFIG[save.profile.difficulty];
  const cost = getAdjustedActivityCost(save, activity);
  const basePay = getAdjustedActivityPay(save, activity);

  // Rest & pure childhood play rarely fail
  const isRest = activity.category === 'descanso';
  const statVal = activity.primaryCheckStat ? save.stats[activity.primaryCheckStat] : 20;
  const skillVal = activity.primaryCheckSkill ? save.skills[activity.primaryCheckSkill] : 10;
  const expCount = save.activityCounts[activity.id] ?? 0;

  let successChance = 0.78 + Math.min(0.18, (statVal + skillVal) / 400) + Math.min(0.1, expCount * 0.01);
  if (currentWellbeing.energy < 25) successChance -= 0.22;
  if (currentWellbeing.stress > 70) successChance -= Math.min(0.35, (currentWellbeing.stress - 65) * 0.012);
  if (currentWellbeing.health < 35) successChance -= 0.2;
  if (isRest) successChance = 1.0;

  successChance = Math.max(0.25, Math.min(0.98, successChance));

  const { value: roll, nextState } = nextRandom(rngState);
  let outcome: PeriodOutcome;
  if (isRest) {
    outcome = 'exito';
  } else if (roll < successChance * 0.26) {
    outcome = 'brillante';
  } else if (roll < successChance) {
    outcome = 'exito';
  } else {
    outcome = 'tropiezo';
  }

  const statFactor = outcome === 'brillante' ? 1.3 : outcome === 'exito' ? 1.0 : 0.45;
  const earnedPay =
    basePay === 0
      ? 0
      : outcome === 'brillante'
        ? Math.round(basePay * 1.15)
        : outcome === 'exito'
          ? basePay
          : Math.round(basePay * 0.6);

  const energyDelta =
    activity.energyDelta > 0
      ? Math.round(activity.energyDelta * diff.recoveryMult)
      : activity.energyDelta;

  let stressDelta =
    activity.stressDelta > 0
      ? Math.round(activity.stressDelta * diff.stressMult)
      : Math.round(activity.stressDelta * diff.recoveryMult);
  if (outcome === 'tropiezo') stressDelta += 5;

  const happinessDelta =
    outcome === 'brillante'
      ? activity.happinessDelta + 4
      : outcome === 'tropiezo'
        ? activity.happinessDelta - 4
        : activity.happinessDelta;

  const wellbeingDeltas: Partial<Wellbeing> = {
    energy: energyDelta,
    stress: stressDelta,
    happiness: happinessDelta,
    health: activity.healthDelta ?? 0,
  };

  const statDeltas = scalePartialRecord<BaseStats>(activity.statDeltas, statFactor);
  const skillDeltas = scalePartialRecord<Skills>(activity.skillDeltas, statFactor);
  const reputationDeltas = scalePartialRecord<Reputations>(activity.reputationDeltas, statFactor);

  const grade: import('../types/game').ActivityGrade =
    outcome === 'brillante'
      ? roll < successChance * 0.12
        ? 'Excelente'
        : 'Muy bueno'
      : outcome === 'exito'
        ? isRest || roll < successChance * 0.62
          ? 'Bueno'
          : 'Normal'
        : currentWellbeing.energy < 20 || currentWellbeing.stress > 80
          ? 'Fallido'
          : 'Irregular';

  const summaryByOutcome: Record<PeriodOutcome, string> = {
    brillante: `¡Desempeño sobresaliente en ${activity.name}! Nicol brilló con luz propia.`,
    exito: `Nicol completó «${activity.name}» con constancia y buenos avances.`,
    tropiezo: `El cansancio pasó factura en «${activity.name}»; avanzó menos de lo esperado.`,
  };

  return {
    nextRngState: nextState,
    result: {
      periodIndex,
      periodLabel: PERIOD_LABELS[periodIndex],
      activityId: activity.id,
      activityName: activity.name,
      category: activity.category,
      locationName: activity.locationName,
      backgroundId: activity.backgroundId,
      poseKey: activity.poseKey,
      outcome,
      grade,
      summaryText: summaryByOutcome[outcome],
      goldDelta: earnedPay - cost,
      wellbeingDeltas,
      statDeltas,
      skillDeltas,
      reputationDeltas,
    },
  };
}

export function getSuggestedActivitiesForAge(age: number): ActivityDefinition[] {
  return ACTIVITIES.filter((a) => age >= a.minAge && age <= a.maxAge);
}
