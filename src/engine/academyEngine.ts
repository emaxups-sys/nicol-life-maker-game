import { MASTERY_RANK_NAMES } from '../config/gameConstants';
import { getAcademyById } from '../data/academies';
import type {
  AcademyCertificate,
  AcademyProgress,
  GameSave,
  MasteryRankIndex,
} from '../types/game';
import { appendFinanceEntry } from './economyEngine';
import {
  applyReputationDeltas,
  applySkillDeltas,
  applyStatDeltas,
  applyWellbeingDeltas,
  clamp,
} from './statEngine';

export interface AcademyActionResult {
  ok: boolean;
  message: string;
  save: GameSave;
  certificate?: AcademyCertificate;
}

export function getAcademyProgress(save: GameSave, disciplineId: string): AcademyProgress {
  const existing = save.academies[disciplineId];
  if (existing) return existing;
  return {
    disciplineId,
    rankIndex: 0,
    xp: 0,
    classesTaken: 0,
    examAttempts: 0,
    lastStudiedTurn: -1,
  };
}

export interface ExamEligibility {
  eligible: boolean;
  isMaxRank: boolean;
  nextRankIndex: MasteryRankIndex | null;
  nextRankName: string | null;
  missingReasons: string[];
  examCost: number;
}

export function checkPromotionExamEligibility(
  save: GameSave,
  disciplineId: string,
): ExamEligibility {
  const disc = getAcademyById(disciplineId);
  if (!disc) {
    return {
      eligible: false,
      isMaxRank: false,
      nextRankIndex: null,
      nextRankName: null,
      missingReasons: ['Disciplina no encontrada.'],
      examCost: 0,
    };
  }

  const prog = getAcademyProgress(save, disciplineId);
  if (prog.rankIndex >= 5) {
    return {
      eligible: false,
      isMaxRank: true,
      nextRankIndex: null,
      nextRankName: null,
      missingReasons: ['Nicol ya alcanzó el rango máximo (Maestro) en esta disciplina.'],
      examCost: 0,
    };
  }

  const nextIdx = (prog.rankIndex + 1) as MasteryRankIndex;
  const req = disc.ranks[nextIdx];
  const reasons: string[] = [];

  if (save.age < disc.minAge) {
    reasons.push(`Requiere edad mínima de ${disc.minAge} años.`);
  }
  if (prog.xp < req.minXp) {
    reasons.push(`Necesitas ${req.minXp} XP de clase (actual: ${prog.xp}).`);
  }
  if (save.stats[disc.primaryStat] < req.minPrimaryStat) {
    reasons.push(
      `Atributo principal insuficiente (${save.stats[disc.primaryStat]}/${req.minPrimaryStat}).`,
    );
  }
  if (save.skills[disc.primarySkill] < req.minPrimarySkill) {
    reasons.push(
      `Habilidad principal insuficiente (${save.skills[disc.primarySkill]}/${req.minPrimarySkill}).`,
    );
  }
  if (save.gold < req.examCost) {
    reasons.push(`Tasa de examen: ${req.examCost} monedas (tienes ${save.gold}).`);
  }
  if (save.wellbeing.energy < 15) {
    reasons.push('Energía insuficiente para rendir el examen (mínimo 15).');
  }

  return {
    eligible: reasons.length === 0,
    isMaxRank: false,
    nextRankIndex: nextIdx,
    nextRankName: req.rankName,
    missingReasons: reasons,
    examCost: req.examCost,
  };
}

export function takeAcademyClass(save: GameSave, disciplineId: string): AcademyActionResult {
  const disc = getAcademyById(disciplineId);
  if (!disc) {
    return { ok: false, message: 'Disciplina académica no encontrada.', save };
  }
  if (save.age < disc.minAge) {
    return {
      ok: false,
      message: `«${disc.name}» se habilita a partir de los ${disc.minAge} años.`,
      save,
    };
  }

  const prog = getAcademyProgress(save, disciplineId);
  const rankSpec = disc.ranks[prog.rankIndex];

  if (save.gold < rankSpec.classCost) {
    return {
      ok: false,
      message: `Necesitas ${rankSpec.classCost} monedas para asistir a esta clase (tienes ${save.gold}).`,
      save,
    };
  }
  if (save.wellbeing.energy < disc.energyCost) {
    return {
      ok: false,
      message: `Nicol está demasiado cansada para esta clase (requiere ${disc.energyCost} de energía).`,
      save,
    };
  }
  if (save.wellbeing.stress >= 92) {
    return {
      ok: false,
      message: 'El estrés es demasiado alto para aprovechar una clase. Descansa o visita la Posada.',
      save,
    };
  }

  const xpGain = 18 + Math.floor(save.stats.discipline / 20) + prog.rankIndex * 3;
  const statGain = 4 + prog.rankIndex;
  const secondaryGain = 2 + Math.floor(prog.rankIndex / 2);
  const skillGain = 5 + prog.rankIndex;

  const nextGold = save.gold - rankSpec.classCost;
  const nextFinance = appendFinanceEntry(
    save,
    `Clase (${rankSpec.rankName}): ${disc.shortName}`,
    -rankSpec.classCost,
    nextGold,
  );

  const nextProg: AcademyProgress = {
    ...prog,
    xp: prog.xp + xpGain,
    classesTaken: prog.classesTaken + 1,
    lastStudiedTurn: save.calendar.turnIndex,
  };

  const nextNpcs = { ...save.npcs };
  if (nextNpcs[disc.teacherId]) {
    nextNpcs[disc.teacherId] = {
      ...nextNpcs[disc.teacherId],
      affinity: clamp(nextNpcs[disc.teacherId].affinity + 2, 0, 100),
      trust: clamp(nextNpcs[disc.teacherId].trust + 1, 0, 100),
    };
  }

  const nextSave: GameSave = {
    ...save,
    gold: nextGold,
    financeHistory: nextFinance,
    wellbeing: applyWellbeingDeltas(save.wellbeing, {
      energy: -disc.energyCost,
      stress: disc.stressGain,
      happiness: 2,
    }),
    stats: applyStatDeltas(save.stats, {
      [disc.primaryStat]: statGain,
      [disc.secondaryStat]: secondaryGain,
    }),
    skills: applySkillDeltas(save.skills, {
      [disc.primarySkill]: skillGain,
    }),
    reputations: applyReputationDeltas(save.reputations, {
      [disc.reputationKey]: 2 + prog.rankIndex,
    }),
    academies: {
      ...save.academies,
      [disciplineId]: nextProg,
    },
    npcs: nextNpcs,
    activeBackgroundId: disc.backgroundId,
    activePoseKey: disc.id === 'arte_pintura' ? 'dibujando' : 'leyendo',
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    message: `Clase completada con ${disc.teacherName}: +${xpGain} XP en ${disc.shortName}, +${statGain} atributo principal y +${skillGain} habilidad.`,
    save: nextSave,
  };
}

export function takePromotionExam(save: GameSave, disciplineId: string): AcademyActionResult {
  const disc = getAcademyById(disciplineId);
  if (!disc) {
    return { ok: false, message: 'Disciplina académica no encontrada.', save };
  }

  const check = checkPromotionExamEligibility(save, disciplineId);
  if (!check.eligible || check.nextRankIndex === null) {
    return {
      ok: false,
      message: `No es posible rendir el examen todavía: ${check.missingReasons.join(' ')}`,
      save,
    };
  }

  const prog = getAcademyProgress(save, disciplineId);
  const nextRank = disc.ranks[check.nextRankIndex];
  const netGoldDelta = nextRank.rewardGold - nextRank.examCost;
  const nextGold = Math.max(0, save.gold + netGoldDelta);

  let nextFinance = appendFinanceEntry(
    save,
    `Examen ${nextRank.rankName}: ${disc.shortName}`,
    -nextRank.examCost,
    save.gold - nextRank.examCost,
  );
  if (nextRank.rewardGold > 0) {
    nextFinance = appendFinanceEntry(
      { ...save, financeHistory: nextFinance },
      `Beca de Certificación (${nextRank.rankName}): ${disc.shortName}`,
      nextRank.rewardGold,
      nextGold,
    );
  }

  const certificate: AcademyCertificate = {
    id: `cert_${disciplineId}_r${check.nextRankIndex}_y${save.calendar.year}`,
    disciplineId,
    disciplineName: disc.name,
    rankIndex: check.nextRankIndex,
    rankName: MASTERY_RANK_NAMES[check.nextRankIndex],
    awardedYear: save.calendar.year,
    awardedMonth: save.calendar.month,
    teacherName: disc.teacherName,
  };

  const nextProg: AcademyProgress = {
    ...prog,
    rankIndex: check.nextRankIndex,
    examAttempts: prog.examAttempts + 1,
  };

  const nextSave: GameSave = {
    ...save,
    gold: nextGold,
    financeHistory: nextFinance,
    wellbeing: applyWellbeingDeltas(save.wellbeing, {
      energy: -14,
      stress: 5,
      happiness: 12,
    }),
    stats: applyStatDeltas(save.stats, {
      [disc.primaryStat]: 6,
      discipline: 4,
    }),
    reputations: applyReputationDeltas(save.reputations, {
      [disc.reputationKey]: 8 + check.nextRankIndex * 3,
      academic: 4,
    }),
    academies: {
      ...save.academies,
      [disciplineId]: nextProg,
    },
    certificates: [certificate, ...save.certificates],
    activeBackgroundId: disc.backgroundId,
    activePoseKey: 'saludo',
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    message: `¡Examen aprobado! Nicol asciende a rango ${nextRank.rankName} en ${disc.shortName} y recibe su certificado (+${nextRank.rewardGold} monedas de beca).`,
    save: nextSave,
    certificate,
  };
}
