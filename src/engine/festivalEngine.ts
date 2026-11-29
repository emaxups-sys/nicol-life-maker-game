import { getSeasonForMonth } from '../config/gameConstants';
import {
  getFestivalById,
  getFestivalForSeason,
  getRivalById,
} from '../data/festivals';
import type { FestivalParticipation, GameSave, RivalState } from '../types/game';
import { appendFinanceEntry } from './economyEngine';
import { nextRandom } from './rng';
import {
  applyReputationDeltas,
  applyStatDeltas,
  applyWellbeingDeltas,
} from './statEngine';

export interface FestivalResult {
  ok: boolean;
  message: string;
  save: GameSave;
  participation?: FestivalParticipation;
}

export function getActiveSeasonFestival(save: GameSave) {
  const season = getSeasonForMonth(save.calendar.month);
  return getFestivalForSeason(season);
}

export function getFestivalParticipationKey(festivalId: string, year: number): string {
  return `${festivalId}_y${year}`;
}

export function hasCompetedInFestivalThisYear(save: GameSave, festivalId: string): boolean {
  const key = getFestivalParticipationKey(festivalId, save.calendar.year);
  return save.festivalHistory.some((f) => f.id === key);
}

export function getRivalState(save: GameSave, rivalId: string): RivalState {
  const existing = save.rivalStates[rivalId];
  if (existing) return existing;
  return {
    id: rivalId,
    encounters: 0,
    nicolWins: 0,
    rivalWins: 0,
    lastYearMet: 0,
    rememberedNote: 'Aún no se han enfrentado en un certamen oficial.',
  };
}

export function participateInFestival(save: GameSave, festivalId: string): FestivalResult {
  const festival = getFestivalById(festivalId);
  if (!festival) {
    return { ok: false, message: 'Festival no encontrado.', save };
  }

  const currentSeason = getSeasonForMonth(save.calendar.month);
  if (festival.season !== currentSeason) {
    return {
      ok: false,
      message: `El ${festival.name} solo se celebra durante la estación de ${festival.season}.`,
      save,
    };
  }

  if (hasCompetedInFestivalThisYear(save, festival.id)) {
    return {
      ok: false,
      message: `Nicol ya participó en el ${festival.name} del Año ${save.calendar.year}. Vuelve la próxima temporada.`,
      save,
    };
  }

  if (save.gold < festival.entryFee) {
    return {
      ok: false,
      message: `La inscripción cuesta ${festival.entryFee} monedas (tienes ${save.gold}).`,
      save,
    };
  }

  if (save.wellbeing.energy < 18) {
    return {
      ok: false,
      message: 'Nicol necesita al menos 18 de energía para participar con seguridad en el certamen.',
      save,
    };
  }

  const rival = getRivalById(festival.rivalId);
  const rivalState = getRivalState(save, festival.rivalId);

  const rng1 = nextRandom(save.rngState);
  const rng2 = nextRandom(rng1.nextState);

  // Mastery bonus from relevant certificates
  const certBonus = save.certificates.length * 4;
  const moodBonus = save.wellbeing.happiness >= 65 ? 8 : save.wellbeing.stress >= 70 ? -8 : 0;

  const nicolRaw =
    save.stats[festival.primaryStat] * 0.9 +
    save.skills[festival.primarySkill] * 1.15 +
    save.stats[festival.secondaryStat] * 0.45 +
    certBonus +
    moodBonus +
    Math.round(rng1.value * 16);

  const rivalBase = (rival?.basePower ?? 48) + (save.calendar.year - 1) * 14 + rivalState.encounters * 5;
  const rivalRaw = rivalBase + Math.round(rng2.value * 14);

  const nicolScore = Math.max(10, Math.round(nicolRaw));
  const rivalScore = Math.max(10, Math.round(rivalRaw));

  let placement: 1 | 2 | 3 = 3;
  let prizeGold = festival.participationGold;
  let summary = '';

  if (nicolScore >= rivalScore) {
    placement = 1;
    prizeGold = festival.firstPrizeGold;
    summary = `¡Primer puesto en el ${festival.name}! Nicol (${nicolScore} pts) superó a ${rival?.name ?? 'su rival'} (${rivalScore} pts) y recibió aplausos de toda Valverde.`;
  } else if (nicolScore >= rivalScore - 15) {
    placement = 2;
    prizeGold = festival.secondPrizeGold;
    summary = `¡Segundo puesto destacado! Nicol (${nicolScore} pts) quedó muy cerca de ${rival?.name ?? 'su rival'} (${rivalScore} pts) y recibió mención especial.`;
  } else {
    placement = 3;
    prizeGold = festival.participationGold;
    summary = `Tercer puesto con honores en el ${festival.name}. Nicol (${nicolScore} pts) sumó experiencia valiosa frente a ${rival?.name ?? 'su rival'} (${rivalScore} pts).`;
  }

  const afterEntryGold = save.gold - festival.entryFee;
  const finalGold = afterEntryGold + prizeGold;

  let nextFinance = appendFinanceEntry(
    save,
    `Inscripción: ${festival.name}`,
    -festival.entryFee,
    afterEntryGold,
  );
  nextFinance = appendFinanceEntry(
    { ...save, financeHistory: nextFinance },
    `Premio ${placement}.º puesto: ${festival.name}`,
    prizeGold,
    finalGold,
  );

  const participation: FestivalParticipation = {
    id: getFestivalParticipationKey(festival.id, save.calendar.year),
    festivalId: festival.id,
    festivalName: festival.name,
    season: festival.season,
    year: save.calendar.year,
    placement,
    nicolScore,
    rivalScore,
    rivalName: rival?.name ?? 'Rival local',
    prizeGold,
    summary,
  };

  const nextRivalState: RivalState = {
    id: festival.rivalId,
    encounters: rivalState.encounters + 1,
    nicolWins: rivalState.nicolWins + (placement === 1 ? 1 : 0),
    rivalWins: rivalState.rivalWins + (placement === 1 ? 0 : 1),
    lastYearMet: save.calendar.year,
    rememberedNote:
      placement === 1
        ? `Recuerda la victoria de Nicol en el ${festival.name} (Año ${save.calendar.year}).`
        : `Superó a Nicol por ${rivalScore - nicolScore} puntos en el ${festival.name} (Año ${save.calendar.year}).`,
  };

  const nextOwnedLayers = [...save.wardrobeLayers.ownedLayerIds];
  if (placement === 1 && festival.rewardLayerId && !nextOwnedLayers.includes(festival.rewardLayerId)) {
    nextOwnedLayers.push(festival.rewardLayerId);
  }

  const nextTournamentWins = [...save.futureExtensions.tournamentWins];
  if (placement === 1 && !nextTournamentWins.includes(participation.id)) {
    nextTournamentWins.push(participation.id);
  }

  const nextSave: GameSave = {
    ...save,
    rngState: rng2.nextState,
    gold: finalGold,
    financeHistory: nextFinance,
    wellbeing: applyWellbeingDeltas(save.wellbeing, {
      energy: -18,
      stress: 4,
      happiness: placement === 1 ? 18 : 10,
    }),
    stats: applyStatDeltas(save.stats, {
      [festival.primaryStat]: placement === 1 ? 6 : 3,
      charisma: placement === 1 ? 5 : 2,
    }),
    reputations: applyReputationDeltas(save.reputations, {
      [festival.reputationKey]: placement === 1 ? 14 : placement === 2 ? 8 : 4,
      social: placement === 1 ? 8 : 4,
    }),
    wardrobeLayers: {
      ...save.wardrobeLayers,
      ownedLayerIds: nextOwnedLayers,
    },
    festivalHistory: [participation, ...save.festivalHistory],
    rivalStates: {
      ...save.rivalStates,
      [festival.rivalId]: nextRivalState,
    },
    futureExtensions: {
      ...save.futureExtensions,
      tournamentWins: nextTournamentWins,
    },
    activeBackgroundId: festival.backgroundId,
    activePoseKey: placement === 1 ? 'saludo' : 'neutral',
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    message: summary,
    save: nextSave,
    participation,
  };
}
