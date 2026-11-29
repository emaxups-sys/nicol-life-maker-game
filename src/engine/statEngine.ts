import { MAX_STAT_VALUE, MAX_WELLBEING_VALUE } from '../config/gameConstants';
import { getOutfitById, OUTFITS } from '../data/items';
import type {
  BaseStats,
  GameSave,
  LifeStage,
  Reputations,
  Skills,
  Wellbeing,
} from '../types/game';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function getLifeStageForAge(age: number): LifeStage {
  if (age < 10) return 'child';
  if (age < 14) return 'preteen';
  if (age < 18) return 'teen';
  return 'adult';
}

export function getDefaultOutfitForStage(stage: LifeStage): string {
  switch (stage) {
    case 'child':
      return 'infantil_mariposa';
    case 'preteen':
      return 'preadolescente_academia';
    case 'teen':
      return 'adolescente_superior';
    case 'adult':
      return 'adulta_profesional';
  }
}

export function createInitialWellbeing(): Wellbeing {
  return {
    health: 92,
    energy: 88,
    happiness: 78,
    stress: 10,
  };
}

export function createInitialStats(): BaseStats {
  return {
    strength: 12,
    constitution: 16,
    intelligence: 18,
    creativity: 18,
    charisma: 16,
    elegance: 14,
    empathy: 20,
    discipline: 14,
    courage: 14,
    morality: 22,
    faith: 12,
  };
}

export function createInitialSkills(): Skills {
  return {
    reading: 10,
    science: 6,
    math: 8,
    art: 10,
    music: 6,
    cooking: 6,
    housekeeping: 8,
    conversation: 10,
    athletics: 8,
    commerce: 4,
    magic: 2,
    survival: 6,
  };
}

export function createInitialReputations(): Reputations {
  return {
    academic: 0,
    artistic: 0,
    social: 5,
    domestic: 5,
    martial: 0,
    magical: 0,
    adventurer: 0,
    professional: 0,
  };
}

export function applyWellbeingDeltas(
  current: Wellbeing,
  deltas?: Partial<Wellbeing>,
): Wellbeing {
  if (!deltas) return { ...current };
  return {
    health: clamp(current.health + (deltas.health ?? 0), 0, MAX_WELLBEING_VALUE),
    energy: clamp(current.energy + (deltas.energy ?? 0), 0, MAX_WELLBEING_VALUE),
    happiness: clamp(current.happiness + (deltas.happiness ?? 0), 0, MAX_WELLBEING_VALUE),
    stress: clamp(current.stress + (deltas.stress ?? 0), 0, MAX_WELLBEING_VALUE),
  };
}

export function applyStatDeltas(
  current: BaseStats,
  deltas?: Partial<BaseStats>,
): BaseStats {
  if (!deltas) return { ...current };
  const next = { ...current };
  (Object.keys(deltas) as (keyof BaseStats)[]).forEach((key) => {
    const d = deltas[key];
    if (typeof d === 'number') {
      next[key] = clamp(next[key] + d, 0, MAX_STAT_VALUE);
    }
  });
  return next;
}

export function applySkillDeltas(
  current: Skills,
  deltas?: Partial<Skills>,
): Skills {
  if (!deltas) return { ...current };
  const next = { ...current };
  (Object.keys(deltas) as (keyof Skills)[]).forEach((key) => {
    const d = deltas[key];
    if (typeof d === 'number') {
      next[key] = clamp(next[key] + d, 0, MAX_STAT_VALUE);
    }
  });
  return next;
}

export function applyReputationDeltas(
  current: Reputations,
  deltas?: Partial<Reputations>,
): Reputations {
  if (!deltas) return { ...current };
  const next = { ...current };
  (Object.keys(deltas) as (keyof Reputations)[]).forEach((key) => {
    const d = deltas[key];
    if (typeof d === 'number') {
      next[key] = clamp(next[key] + d, 0, MAX_STAT_VALUE);
    }
  });
  return next;
}

export function getMoodLabel(wellbeing: Wellbeing): {
  label: string;
  poseFallback: string;
  tone: 'positive' | 'neutral' | 'warning' | 'danger';
} {
  if (wellbeing.health < 35) {
    return { label: 'Delicada de salud', poseFallback: 'sueno', tone: 'danger' };
  }
  if (wellbeing.stress >= 75) {
    return { label: 'Abrumada por el estrés', poseFallback: 'enojada', tone: 'danger' };
  }
  if (wellbeing.energy < 25) {
    return { label: 'Muy cansada', poseFallback: 'sueno', tone: 'warning' };
  }
  if (wellbeing.happiness >= 75 && wellbeing.stress < 40) {
    return { label: 'Radiante y motivada', poseFallback: 'saludo', tone: 'positive' };
  }
  if (wellbeing.happiness < 40) {
    return { label: 'Desanimada', poseFallback: 'timida', tone: 'warning' };
  }
  return { label: 'Serena y estable', poseFallback: 'neutral', tone: 'neutral' };
}

/**
 * Strictly age-safe Nicol sprite resolver:
 * Never returns an adult sprite for child/preteen/teen stages or vice versa.
 */
export function resolveNicolSprite(save: GameSave, requestedPose?: string): string {
  const stage = save.lifeStage;
  let outfit = getOutfitById(save.equippedOutfitId);
  if (!outfit || !outfit.allowedStages.includes(stage)) {
    outfit =
      OUTFITS.find((o) => o.id === getDefaultOutfitForStage(stage)) ??
      OUTFITS.find((o) => o.allowedStages.includes(stage)) ??
      OUTFITS[0];
  }

  const moodPose = getMoodLabel(save.wellbeing).poseFallback;
  const pose = requestedPose || save.activePoseKey || moodPose;
  return outfit.spriteMap[pose] ?? outfit.spriteMap[moodPose] ?? outfit.defaultSprite;
}
