import { ENDINGS } from '../data/endings';
import type { EndingDefinition, GameSave } from '../types/game';

export interface EvaluatedEnding {
  ending: EndingDefinition;
  matched: boolean;
  progressPercent: number;
  missingSummary: string[];
}

export function evaluateEndingMatch(save: GameSave, ending: EndingDefinition): EvaluatedEnding {
  const req = ending.requirements;
  let totalChecks = 0;
  let passedChecks = 0;
  const missing: string[] = [];

  if (req.stats) {
    for (const [key, minVal] of Object.entries(req.stats)) {
      totalChecks++;
      const cur = save.stats[key as keyof typeof save.stats];
      if (cur >= (minVal ?? 0)) {
        passedChecks++;
      } else {
        missing.push(`${key}: ${cur}/${minVal}`);
      }
    }
  }

  if (req.skills) {
    for (const [key, minVal] of Object.entries(req.skills)) {
      totalChecks++;
      const cur = save.skills[key as keyof typeof save.skills];
      if (cur >= (minVal ?? 0)) {
        passedChecks++;
      } else {
        missing.push(`${key}: ${cur}/${minVal}`);
      }
    }
  }

  if (req.reputations) {
    for (const [key, minVal] of Object.entries(req.reputations)) {
      totalChecks++;
      const cur = save.reputations[key as keyof typeof save.reputations];
      if (cur >= (minVal ?? 0)) {
        passedChecks++;
      } else {
        missing.push(`Reputación ${key}: ${cur}/${minVal}`);
      }
    }
  }

  if (req.minCertificates) {
    totalChecks++;
    if (save.certificates.length >= req.minCertificates) {
      passedChecks++;
    } else {
      missing.push(`Certificados: ${save.certificates.length}/${req.minCertificates}`);
    }
  }

  if (req.minFestivalWins) {
    totalChecks++;
    const wins = save.festivalHistory.filter((f) => f.placement === 1).length;
    if (wins >= req.minFestivalWins) {
      passedChecks++;
    } else {
      missing.push(`Victorias en festivales: ${wins}/${req.minFestivalWins}`);
    }
  }

  if (req.minDefeatedEnemies) {
    totalChecks++;
    const count = save.futureExtensions.defeatedEnemyIds.length;
    if (count >= req.minDefeatedEnemies) {
      passedChecks++;
    } else {
      missing.push(`Criaturas vencidas: ${count}/${req.minDefeatedEnemies}`);
    }
  }

  if (req.minNpcAffinity) {
    totalChecks++;
    const aff = save.npcs[req.minNpcAffinity.npcId]?.affinity ?? 0;
    if (aff >= req.minNpcAffinity.value) {
      passedChecks++;
    } else {
      missing.push(`Afinidad con ${req.minNpcAffinity.npcId}: ${aff}/${req.minNpcAffinity.value}`);
    }
  }

  const progressPercent = totalChecks === 0 ? 100 : Math.round((passedChecks / totalChecks) * 100);
  const matched = totalChecks === passedChecks;
  return { ending, matched, progressPercent, missingSummary: missing };
}

export function evaluateAllEndings(save: GameSave): {
  primaryEnding: EndingDefinition;
  evaluated: EvaluatedEnding[];
} {
  const evaluated = ENDINGS.map((e) => evaluateEndingMatch(save, e)).sort((a, b) => {
    if (a.matched !== b.matched) return a.matched ? -1 : 1;
    if (b.ending.priority !== a.ending.priority) return b.ending.priority - a.ending.priority;
    return b.progressPercent - a.progressPercent;
  });

  const primary =
    evaluated.find((e) => e.matched)?.ending ??
    ENDINGS[ENDINGS.length - 1];

  return { primaryEnding: primary, evaluated };
}
