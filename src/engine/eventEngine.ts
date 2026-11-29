import { getSeasonForMonth } from '../config/gameConstants';
import { NARRATIVE_EVENTS } from '../data/events';
import type { EventChoice, GameSave, LifeStage, NarrativeEvent } from '../types/game';
import { appendFinanceEntry } from './economyEngine';
import {
  applyReputationDeltas,
  applySkillDeltas,
  applyStatDeltas,
  applyWellbeingDeltas,
  clamp,
} from './statEngine';

export interface EventTriggerContext {
  isBirthday?: boolean;
  stageChangedTo?: LifeStage | null;
}

export function findTriggeredEvent(
  save: GameSave,
  ctx: EventTriggerContext = {},
): NarrativeEvent | null {
  const season = getSeasonForMonth(save.calendar.month);

  const candidates = NARRATIVE_EVENTS.filter((evt) => {
    if (evt.once && save.seenEventIds.includes(evt.id)) return false;
    const c = evt.conditions;
    if (c.onStageChangeTo) {
      if (ctx.stageChangedTo !== c.onStageChangeTo) return false;
    }
    if (c.onBirthday && !ctx.isBirthday) return false;
    if (c.minAge !== undefined && save.age < c.minAge) return false;
    if (c.maxAge !== undefined && save.age > c.maxAge) return false;
    if (c.month !== undefined && save.calendar.month !== c.month) return false;
    if (c.season && season !== c.season) return false;
    if (c.minTurn !== undefined && save.calendar.turnIndex < c.minTurn) return false;
    if (c.maxTurn !== undefined && save.calendar.turnIndex > c.maxTurn) return false;
    if (c.minStress !== undefined && save.wellbeing.stress < c.minStress) return false;
    if (c.maxEnergy !== undefined && save.wellbeing.energy > c.maxEnergy) return false;
    if (c.requiredFlags && !c.requiredFlags.every((f) => save.flags.includes(f))) {
      return false;
    }
    if (c.forbiddenFlags && c.forbiddenFlags.some((f) => save.flags.includes(f))) {
      return false;
    }
    if (c.minStats) {
      for (const [key, minVal] of Object.entries(c.minStats)) {
        const k = key as keyof GameSave['stats'];
        if (minVal !== undefined && save.stats[k] < minVal) return false;
      }
    }
    return true;
  });

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.priority - a.priority);
  return candidates[0];
}

export function getEventById(id: string | null): NarrativeEvent | null {
  if (!id) return null;
  return NARRATIVE_EVENTS.find((e) => e.id === id) ?? null;
}

export function applyEventChoice(
  save: GameSave,
  event: NarrativeEvent,
  choice: EventChoice,
): GameSave {
  const nextGold = Math.max(0, save.gold + (choice.goldDelta ?? 0));
  const nextFinance = choice.goldDelta
    ? appendFinanceEntry(save, `Evento: ${event.title}`, choice.goldDelta, nextGold)
    : save.financeHistory;

  const nextNpcs = { ...save.npcs };
  if (choice.npcAffinityDeltas) {
    for (const [npcId, delta] of Object.entries(choice.npcAffinityDeltas)) {
      if (nextNpcs[npcId]) {
        nextNpcs[npcId] = {
          ...nextNpcs[npcId],
          affinity: clamp(nextNpcs[npcId].affinity + delta, 0, 100),
        };
      }
    }
  }
  if (choice.npcTrustDeltas) {
    for (const [npcId, delta] of Object.entries(choice.npcTrustDeltas)) {
      if (nextNpcs[npcId]) {
        nextNpcs[npcId] = {
          ...nextNpcs[npcId],
          trust: clamp(nextNpcs[npcId].trust + delta, 0, 100),
        };
      }
    }
  }
  if (choice.addMemory && nextNpcs[choice.addMemory.npcId]) {
    const target = nextNpcs[choice.addMemory.npcId];
    nextNpcs[choice.addMemory.npcId] = {
      ...target,
      memories: [choice.addMemory.text, ...target.memories].slice(0, 12),
    };
  }

  let nextInventory = save.inventory;
  if (choice.grantItemId) {
    const existing = nextInventory.find((i) => i.itemId === choice.grantItemId);
    nextInventory = existing
      ? nextInventory.map((i) =>
          i.itemId === choice.grantItemId ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [...nextInventory, { itemId: choice.grantItemId, quantity: 1 }];
  }

  const nextFlags = choice.addFlags
    ? Array.from(new Set([...save.flags, ...choice.addFlags]))
    : save.flags;

  const nextSeen = save.seenEventIds.includes(event.id)
    ? save.seenEventIds
    : [...save.seenEventIds, event.id];

  return {
    ...save,
    gold: nextGold,
    financeHistory: nextFinance,
    wellbeing: applyWellbeingDeltas(save.wellbeing, choice.wellbeingDeltas),
    stats: applyStatDeltas(save.stats, choice.statDeltas),
    skills: applySkillDeltas(save.skills, choice.skillDeltas),
    reputations: applyReputationDeltas(save.reputations, choice.reputationDeltas),
    npcs: nextNpcs,
    inventory: nextInventory,
    flags: nextFlags,
    seenEventIds: nextSeen,
    pendingEventId: null,
    activePoseKey: choice.nicolPose ?? event.nicolPose,
    activeBackgroundId: event.backgroundId,
    updatedAt: new Date().toISOString(),
  };
}
