import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FastForward,
  Sparkles,
} from 'lucide-react';
import {
  BACKGROUND_SCENES,
  MONTHS_ES,
  SKILL_LABELS,
  STAT_LABELS,
} from '../config/gameConstants';
import { getWardrobeLayerById } from '../data/wardrobeLayers';
import { checkWardrobeLayerCompatibility } from '../engine/economyEngine';
import { resolveNicolSprite } from '../engine/statEngine';
import { audioService } from '../services/audioService';
import type {
  ActivityCategory,
  BaseStats,
  GameSave,
  MonthlyLog,
  PeriodResult,
  Skills,
  WardrobeLayerSlot,
} from '../types/game';
import { WardrobeOverlaySvg } from './WardrobeOverlaySvg';

interface ActivitySceneModalProps {
  save: GameSave;
  log: MonthlyLog;
  onFinish: () => void;
}

function ActivityPropGraphic({ category }: { category?: ActivityCategory }) {
  switch (category) {
    case 'educacion':
      return (
        <svg width="72" height="72" viewBox="0 0 72 72" className="anim-prop-float" aria-hidden="true">
          <rect x="10" y="34" width="44" height="22" rx="4" fill="#3B5B8C" stroke="#F0CF8E" strokeWidth="2" />
          <path d="M16 40 H48 M16 47 H42" stroke="#DCEBFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M46 12 L62 28 L42 42 L36 36 Z" fill="#F5D996" stroke="#7A5216" strokeWidth="1.8" />
        </svg>
      );
    case 'trabajo':
      return (
        <svg width="72" height="72" viewBox="0 0 72 72" className="anim-prop-float" aria-hidden="true">
          <circle cx="28" cy="40" r="16" fill="#F2C14E" stroke="#855812" strokeWidth="2.5" />
          <circle cx="48" cy="30" r="12" fill="#FDE047" stroke="#855812" strokeWidth="2" />
          <text x="28" y="45" textAnchor="middle" fill="#6E440C" fontSize="14" fontWeight="bold">$</text>
        </svg>
      );
    case 'social':
      return (
        <svg width="72" height="72" viewBox="0 0 72 72" className="anim-prop-float" aria-hidden="true">
          <circle cx="26" cy="36" r="16" fill="#F472B6" fillOpacity="0.85" stroke="#831843" strokeWidth="2" />
          <circle cx="46" cy="28" r="12" fill="#C4B5FD" fillOpacity="0.88" stroke="#4C1D95" strokeWidth="2" />
          <polygon points="36,12 39,20 47,22 39,25 36,33 33,25 25,22 33,20" fill="#FEF08A" />
        </svg>
      );
    case 'descanso':
      return (
        <svg width="72" height="72" viewBox="0 0 72 72" className="anim-prop-float" aria-hidden="true">
          <rect x="16" y="32" width="32" height="22" rx="6" fill="#F5E6D0" stroke="#7C5A3B" strokeWidth="2" />
          <path d="M48 36 C56 36, 56 48, 48 48" fill="none" stroke="#7C5A3B" strokeWidth="3" />
          <path d="M24 26 Q26 18 24 12 M34 26 Q36 18 34 12" fill="none" stroke="#C4B5FD" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg width="72" height="72" viewBox="0 0 72 72" className="anim-prop-float" aria-hidden="true">
          <polygon points="36,10 43,27 62,29 47,41 52,59 36,49 20,59 25,41 10,29 29,27" fill="#F5D996" stroke="#8C5D18" strokeWidth="2" />
        </svg>
      );
  }
}

function renderDeltaRows(pr: PeriodResult, progressRatio: number) {
  const rows: { label: string; before: number; after: number; delta: number; tone: string }[] = [];
  const before = pr.beforeSnapshot;
  const after = pr.afterSnapshot;

  if (before && after) {
    if (pr.goldDelta !== 0) {
      rows.push({
        label: 'Monedas',
        before: before.gold,
        after: after.gold,
        delta: pr.goldDelta,
        tone: pr.goldDelta > 0 ? 'text-[#7BE0AE]' : 'text-[#F29BA2]',
      });
    }
    const wbMap: { key: keyof typeof before.wellbeing; label: string; invert?: boolean }[] = [
      { key: 'energy', label: 'Energía' },
      { key: 'stress', label: 'Estrés', invert: true },
      { key: 'happiness', label: 'Felicidad' },
      { key: 'health', label: 'Salud' },
    ];
    for (const wb of wbMap) {
      const d = after.wellbeing[wb.key] - before.wellbeing[wb.key];
      if (d !== 0) {
        const good = wb.invert ? d < 0 : d > 0;
        rows.push({
          label: wb.label,
          before: before.wellbeing[wb.key],
          after: after.wellbeing[wb.key],
          delta: d,
          tone: good ? 'text-[#7BE0AE]' : 'text-[#F0B46E]',
        });
      }
    }
    for (const [k, v] of Object.entries(pr.statDeltas)) {
      if (typeof v === 'number' && v !== 0) {
        const key = k as keyof BaseStats;
        rows.push({
          label: STAT_LABELS[key],
          before: before.stats[key],
          after: after.stats[key],
          delta: after.stats[key] - before.stats[key],
          tone: 'text-[#D9C9F2]',
        });
      }
    }
    for (const [k, v] of Object.entries(pr.skillDeltas)) {
      if (typeof v === 'number' && v !== 0) {
        const key = k as keyof Skills;
        rows.push({
          label: SKILL_LABELS[key],
          before: before.skills[key],
          after: after.skills[key],
          delta: after.skills[key] - before.skills[key],
          tone: 'text-[#8EC8FF]',
        });
      }
    }
  }

  return rows.map((row) => {
    const displayed = Math.round(row.before + (row.after - row.before) * progressRatio);
    return (
      <div
        key={row.label}
        className="flex items-center justify-between gap-2 rounded-lg bg-[#141024]/90 border border-[#322952] px-2.5 py-1.5 text-xs tabular-nums"
      >
        <span className="text-[#CFC7DE] truncate">{row.label}</span>
        <span className="font-mono font-bold text-white whitespace-nowrap">
          <span className="text-[#8E85A8]">{row.before}</span>
          <span className="mx-1 text-[#D9A959]">→</span>
          <span>{displayed}</span>
          <span className={`ml-1.5 ${row.tone}`}>
            ({row.delta > 0 ? `+${row.delta}` : row.delta})
          </span>
        </span>
      </div>
    );
  });
}

export function ActivitySceneModal({ save, log, onFinish }: ActivitySceneModalProps) {
  const [stepIndex, setStepIndex] = useState<number>(0); // 0, 1, 2 = periods, 3 = monthly summary
  const [progress, setProgress] = useState<number>(0);

  const isSummary = stepIndex >= log.periodResults.length;
  const activePeriod = !isSummary ? log.periodResults[stepIndex] : null;

  useEffect(() => {
    if (isSummary) return;
    setProgress(0);
    const start = performance.now();
    const durationMs = 1150;
    let rafId = 0;

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - start) / durationMs);
      setProgress(ratio);
      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stepIndex, isSummary]);

  const handleNext = () => {
    audioService.playSfx('confirm');
    if (!isSummary && progress < 1) {
      setProgress(1);
      return;
    }
    if (!isSummary) {
      setStepIndex((i) => i + 1);
    } else {
      onFinish();
    }
  };

  const handleSkipAll = () => {
    audioService.playSfx('page');
    setStepIndex(log.periodResults.length);
  };

  if (isSummary) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3"
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-summary-title"
      >
        <div className="nine-slice-ornate rounded-2xl max-w-2xl w-full max-h-[88dvh] overflow-y-auto p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="activity-summary-title"
                className="font-display text-xl sm:text-2xl font-bold text-[#F5D996]"
              >
                Resumen de {MONTHS_ES[log.month - 1]} (Año {log.year})
              </h2>
              <p className="text-xs text-[#BFB6D4] mt-0.5 tabular-nums">
                Asignación familiar: +{log.allowanceGold} monedas · Balance neto:{' '}
                <strong className={log.netGoldDelta >= 0 ? 'text-[#7BE0AE]' : 'text-[#F29BA2]'}>
                  {log.netGoldDelta >= 0 ? `+${log.netGoldDelta}` : log.netGoldDelta} monedas
                </strong>
              </p>
            </div>
            <CheckCircle2 className="w-6 h-6 text-[#7BE0AE] shrink-0" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            {log.periodResults.map((pr) => (
              <div
                key={pr.periodIndex}
                className="rounded-xl bg-[#141024] border border-[#322952] p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {pr.periodLabel}: {pr.activityName}
                  </span>
                  <span className="text-xs font-bold text-[#F5D996]">
                    {pr.grade ?? (pr.outcome === 'brillante' ? 'Excelente' : pr.outcome === 'exito' ? 'Bueno' : 'Irregular')}
                  </span>
                </div>
                <p className="text-xs text-[#CFC7DE]">{pr.summaryText}</p>
              </div>
            ))}
          </div>

          {log.specialNotes.length > 0 && (
            <div className="rounded-xl bg-[#251E40] border border-[#D9A959]/45 p-3 space-y-1 text-xs text-[#F4EFE6]">
              {log.specialNotes.map((note, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-[#D9A959] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2 rounded-lg bg-[#D9A959] text-[#14111F] text-sm font-bold hover:bg-[#E7BC72] cursor-pointer"
            >
              {log.triggeredEventId ? 'Continuar al acontecimiento' : 'Aceptar y continuar'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!activePeriod) return null;

  const bg = BACKGROUND_SCENES[activePeriod.backgroundId ?? 'dormitorio'] ?? BACKGROUND_SCENES.dormitorio;
  const pose = activePeriod.poseKey ?? 'neutral';
  const spriteSrc = resolveNicolSprite(save, pose);
  const activeLayers = (['neck', 'badge', 'head'] as WardrobeLayerSlot[])
    .map((slot) => getWardrobeLayerById(save.wardrobeLayers.equipped[slot]))
    .filter((layer): layer is NonNullable<typeof layer> => {
      if (!layer) return false;
      return checkWardrobeLayerCompatibility(save, layer.id, pose).compatible;
    });

  const gradeLabel =
    activePeriod.grade ??
    (activePeriod.outcome === 'brillante'
      ? 'Excelente'
      : activePeriod.outcome === 'exito'
        ? 'Bueno'
        : 'Irregular');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-scene-title"
    >
      <div className="nine-slice-ornate rounded-2xl max-w-4xl w-full max-h-[90dvh] overflow-hidden flex flex-col">
        {/* Header Bar */}
        <div className="px-4 py-2.5 bg-[#151126] border-b border-[#D9A959]/35 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-[#D9A959]">
              {activePeriod.periodLabel} ({stepIndex + 1}/3) · {activePeriod.locationName ?? bg.name}
            </div>
            <h2
              id="activity-scene-title"
              className="font-display text-lg sm:text-xl font-bold text-[#FBF7F0]"
            >
              {activePeriod.activityName}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleSkipAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#251E3E] border border-[#493E78] text-xs font-semibold text-[#E8E2F4] hover:border-[#D9A959] cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
            <span>Saltar animación</span>
          </button>
        </div>

        {/* Main Animated Activity Stage + Numeric Results */}
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[300px] overflow-y-auto">
          {/* Left: Contextual Animated Scene with Nicol */}
          <div className="md:col-span-6 relative min-h-[240px] flex items-end justify-center overflow-hidden bg-[#120E22] p-3">
            <img
              src={bg.file}
              alt={bg.name}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#100D1C]/90 via-transparent to-[#100D1C]/50 pointer-events-none" />

            {/* Thematic Floating Activity Prop */}
            <div className="absolute top-4 right-4 z-10 opacity-95">
              <ActivityPropGraphic category={activePeriod.category} />
            </div>

            {/* Nicol Character Sprite */}
            <div className="relative z-10 h-56 flex items-end justify-center nicol-idle">
              <img
                src={spriteSrc}
                alt={`Nicol realizando ${activePeriod.activityName}`}
                referrerPolicy="no-referrer"
                className="h-full w-auto object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.85)]"
              />
              {activeLayers.map((layer) => (
                <WardrobeOverlaySvg
                  key={layer.id}
                  layer={layer}
                  poseKey={pose}
                  stage={save.lifeStage}
                />
              ))}
            </div>

            {/* Activity Progress Bar */}
            <div className="absolute bottom-3 left-3 right-3 z-20 rounded-lg bg-[#141024]/92 border border-[#D9A959]/45 px-3 py-2 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-[#E8E2F4]">
                  {progress < 1 ? 'Realizando actividad...' : `Resultado: ${gradeLabel}`}
                </span>
                <span className="font-mono text-[#F5D996] tabular-nums">
                  {Math.round(progress * 100)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#0A0814] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#D9A959] to-[#7BE0AE] transition-all duration-75"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Live Before -> After Numeric Counters & Summary */}
          <div className="md:col-span-6 p-4 flex flex-col justify-between gap-3 bg-[#18132B]">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#B6ADCA] uppercase tracking-wider">
                  Evolución del período
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                    activePeriod.outcome === 'brillante'
                      ? 'bg-[#3C2F14] text-[#F5D996] border border-[#D9A959]'
                      : activePeriod.outcome === 'exito'
                        ? 'bg-[#1A3B2E] text-[#7BE0AE] border border-[#4CAF82]/50'
                        : 'bg-[#3D222B] text-[#F29BA2] border border-[#E06C75]/50'
                  }`}
                >
                  {gradeLabel}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#EFEAF7] leading-relaxed">
                {activePeriod.summaryText}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {renderDeltaRows(activePeriod, progress)}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#322952]">
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2 rounded-lg bg-[#D9A959] text-[#14111F] text-xs sm:text-sm font-bold hover:bg-[#E7BC72] cursor-pointer"
              >
                {progress < 1
                  ? 'Completar progreso'
                  : stepIndex < log.periodResults.length - 1
                    ? `Siguiente período (${stepIndex + 2}/3)`
                    : 'Ver resumen del mes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
