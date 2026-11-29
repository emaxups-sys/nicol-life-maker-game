import { useState } from 'react';
import { AlertTriangle, Wand2, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  MONTHS_ES,
  PERIOD_LABELS,
  SKILL_LABELS,
  STAT_LABELS,
} from '../config/gameConstants';
import { ACTIVITIES, getActivityById } from '../data/activities';
import {
  checkActivityAvailability,
  estimateMonthPlan,
  getAdjustedActivityCost,
  getAdjustedActivityPay,
} from '../engine/activityEngine';
import type {
  ActivityCategory,
  BaseStats,
  GameSave,
  MonthlyLog,
  MonthPlan,
  Skills,
} from '../types/game';
import { audioService } from '../services/audioService';

interface CalendarPlannerProps {
  save: GameSave;
  plan: MonthPlan;
  onUpdatePlan: (next: MonthPlan) => void;
  onExecuteMonth: () => void;
  lastMonthLog: MonthlyLog | null;
  onCloseSummary: () => void;
  errorMessage: string | null;
}

const CATEGORIES: ('todas' | ActivityCategory)[] = [
  'todas',
  'infancia',
  'educacion',
  'trabajo',
  'social',
  'descanso',
];

export function CalendarPlanner({
  save,
  plan,
  onUpdatePlan,
  onExecuteMonth,
  lastMonthLog,
  onCloseSummary,
  errorMessage,
}: CalendarPlannerProps) {
  const [selectedSlot, setSelectedSlot] = useState<0 | 1 | 2>(0);
  const [categoryFilter, setCategoryFilter] = useState<'todas' | ActivityCategory>('todas');

  const estimate = estimateMonthPlan(save, plan);

  const visibleActivities = ACTIVITIES.filter((act) => {
    if (categoryFilter !== 'todas' && act.category !== categoryFilter) return false;
    // Keep list focused: show age-eligible activities plus upcoming ones within +4 years so players see progression
    return act.minAge <= save.age + 4 && act.maxAge >= save.age;
  });

  const assignActivity = (activityId: string) => {
    audioService.playSfx('click');
    const nextPeriods: [string | null, string | null, string | null] = [...plan.periods];
    nextPeriods[selectedSlot] = activityId;
    onUpdatePlan({ forTurnIndex: save.calendar.turnIndex, periods: nextPeriods });
    // Auto-advance to next empty slot for smooth UX
    const nextEmpty = nextPeriods.findIndex((p) => p === null);
    if (nextEmpty !== -1) {
      setSelectedSlot(nextEmpty as 0 | 1 | 2);
    }
  };

  const clearSlot = (slotIdx: 0 | 1 | 2) => {
    audioService.playSfx('cancel');
    const nextPeriods: [string | null, string | null, string | null] = [...plan.periods];
    nextPeriods[slotIdx] = null;
    onUpdatePlan({ forTurnIndex: save.calendar.turnIndex, periods: nextPeriods });
    setSelectedSlot(slotIdx);
  };

  const fillBalancedPlan = () => {
    audioService.playSfx('page');
    const eligible = ACTIVITIES.filter((a) => checkActivityAvailability(save, a).available);
    const study =
      eligible.find((a) => a.category === 'educacion' && getAdjustedActivityCost(save, a) <= save.gold) ??
      eligible.find((a) => a.category === 'infancia');
    const second =
      save.age >= 10
        ? eligible.find((a) => a.category === 'trabajo')
        : eligible.find((a) => a.id === 'ayudar_hogar_infantil') ??
          eligible.find((a) => a.category === 'social');
    const rest = eligible.find((a) => a.id === 'descanso_hogar') ?? eligible[0];

    onUpdatePlan({
      forTurnIndex: save.calendar.turnIndex,
      periods: [study?.id ?? null, second?.id ?? null, rest?.id ?? null],
    });
  };

  return (
    <section className="space-y-6">
      {/* Header & 3-Period Strip */}
      <div className="bg-[#1C182D] border border-[#2F284B] rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#F4EFE6]">
              Calendario — {MONTHS_ES[save.calendar.month - 1]}, Año {save.calendar.year}
            </h1>
            <p className="text-xs sm:text-sm text-[#B8AFC9] mt-0.5">
              Asigna una actividad a cada uno de los tres períodos del mes y revisa el presupuesto antes de confirmar.
            </p>
          </div>

          <button
            type="button"
            onClick={fillBalancedPlan}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#25203B] border border-[#3B335E] text-xs sm:text-sm font-medium text-[#EFEAF7] hover:border-[#D9A959] cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
            <span>Sugerir plan equilibrado</span>
          </button>
        </div>

        {/* Three Selectable Period Slots */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {([0, 1, 2] as const).map((idx) => {
            const actId = plan.periods[idx];
            const act = actId ? getActivityById(actId) : null;
            const isSelected = selectedSlot === idx;
            return (
              <div
                key={idx}
                className={`rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#262040] border-[#D9A959]'
                    : 'bg-[#151224] border-[#2E2747] hover:border-[#493E70]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      audioService.playSfx('click');
                      setSelectedSlot(idx);
                    }}
                    className="text-left flex-1 cursor-pointer"
                  >
                    <div className="text-xs font-medium text-[#D9A959]">
                      Período {idx + 1} · {PERIOD_LABELS[idx]}
                    </div>
                    <div className="text-sm font-semibold text-[#F4EFE6] mt-1">
                      {act ? act.name : 'Sin asignar — selecciona abajo'}
                    </div>
                  </button>
                  {act && (
                    <button
                      type="button"
                      onClick={() => clearSlot(idx)}
                      aria-label={`Quitar actividad del período ${idx + 1}`}
                      className="p-1 rounded hover:bg-[#352E54] text-[#B8AFC9] hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {act && (
                  <div className="text-xs text-[#B8AFC9] flex flex-wrap gap-x-2.5 gap-y-0.5 tabular-nums">
                    {getAdjustedActivityCost(save, act) > 0 && (
                      <span className="text-[#E09B3E]">-{getAdjustedActivityCost(save, act)} monedas</span>
                    )}
                    {getAdjustedActivityPay(save, act) > 0 && (
                      <span className="text-[#4CAF82]">+{getAdjustedActivityPay(save, act)} monedas</span>
                    )}
                    <span>Energía {act.energyDelta >= 0 ? `+${act.energyDelta}` : act.energyDelta}</span>
                    <span>Estrés {act.stressDelta >= 0 ? `+${act.stressDelta}` : act.stressDelta}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Forecast & Confirm Row */}
        <div className="pt-4 border-t border-[#2E2747] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm tabular-nums">
            <div>
              <span className="text-[#B8AFC9]">Coste cursos: </span>
              <span className="font-mono font-semibold text-[#E09B3E]">-{estimate.totalCost}</span>
            </div>
            <div>
              <span className="text-[#B8AFC9]">Ingresos + asignación: </span>
              <span className="font-mono font-semibold text-[#4CAF82]">
                +{estimate.totalPay + estimate.allowance}
              </span>
            </div>
            <div>
              <span className="text-[#B8AFC9]">Energía est.: </span>
              <span className="font-mono font-semibold text-[#F4EFE6]">{estimate.projectedEnergy}</span>
            </div>
            <div>
              <span className="text-[#B8AFC9]">Estrés est.: </span>
              <span
                className={`font-mono font-semibold ${
                  estimate.projectedStress >= 75 ? 'text-[#D95F6E]' : 'text-[#F4EFE6]'
                }`}
              >
                {estimate.projectedStress}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={!estimate.complete || !estimate.canAfford}
            onClick={() => {
              audioService.playSfx('confirm');
              onExecuteMonth();
            }}
            className="px-6 py-2.5 rounded-lg bg-[#D9A959] text-[#14111F] font-semibold text-sm hover:bg-[#E7BC72] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            Confirmar y ejecutar mes
          </button>
        </div>

        {/* Warnings / Errors */}
        {(estimate.warnings.length > 0 || errorMessage) && (
          <div className="rounded-xl bg-[#2B1925] border border-[#D95F6E]/45 p-3.5 space-y-1.5 text-xs sm:text-sm text-[#F7CFD5]">
            {errorMessage && (
              <div className="flex items-start gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 text-[#D95F6E] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}
            {estimate.warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#E09B3E] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#181428] p-1 rounded-lg border border-[#2F284B]">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  audioService.playSfx('click');
                  setCategoryFilter(cat);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#D9A959] text-[#14111F]'
                    : 'text-[#C8C0D9] hover:text-white hover:bg-[#25203C]'
                }`}
              >
                {cat === 'todas' ? 'Todas las actividades' : CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#B8AFC9]">
            Editando: <strong className="text-[#F0CF8E]">{PERIOD_LABELS[selectedSlot]}</strong>
          </span>
        </div>

        {/* Activity Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleActivities.map((act) => {
            const avail = checkActivityAvailability(save, act);
            const cost = getAdjustedActivityCost(save, act);
            const pay = getAdjustedActivityPay(save, act);
            const isAssignedToCurrent = plan.periods[selectedSlot] === act.id;

            const statList = (Object.entries(act.statDeltas) as [keyof BaseStats, number][]).map(
              ([k, v]) => `${STAT_LABELS[k]} +${v}`,
            );
            const skillList = (Object.entries(act.skillDeltas) as [keyof Skills, number][]).map(
              ([k, v]) => `${SKILL_LABELS[k]} +${v}`,
            );

            return (
              <div
                key={act.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isAssignedToCurrent
                    ? 'bg-[#262040] border-[#D9A959]'
                    : avail.available
                      ? 'bg-[#1C182D] border-[#2F284B] hover:border-[#534880]'
                      : 'bg-[#171424] border-[#26203C] opacity-65'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm sm:text-base text-[#F4EFE6]">
                      {act.name}
                    </h3>
                    <span className="text-xs font-mono tabular-nums whitespace-nowrap">
                      {cost > 0 ? (
                        <span className="text-[#E09B3E]">-{cost} mon.</span>
                      ) : pay > 0 ? (
                        <span className="text-[#4CAF82]">+{pay} mon.</span>
                      ) : (
                        <span className="text-[#A59CB8]">Gratis</span>
                      )}
                    </span>
                  </div>

                  <div className="text-xs text-[#A9A0BE]">
                    {CATEGORY_LABELS[act.category]} · {act.locationName} · Edad {act.minAge}–{act.maxAge}
                  </div>

                  <p className="text-xs text-[#D1CAE0] leading-relaxed">{act.description}</p>

                  <div className="text-xs text-[#B8AFC9] pt-1 space-y-0.5 tabular-nums">
                    <div>
                      Energía {act.energyDelta >= 0 ? `+${act.energyDelta}` : act.energyDelta} · Estrés{' '}
                      {act.stressDelta >= 0 ? `+${act.stressDelta}` : act.stressDelta} · Felicidad{' '}
                      {act.happinessDelta >= 0 ? `+${act.happinessDelta}` : act.happinessDelta}
                    </div>
                    {(statList.length > 0 || skillList.length > 0) && (
                      <div className="text-[#D9C9F2]">
                        {[...statList, ...skillList].join(' · ')}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#2B2444]">
                  {avail.available ? (
                    <span className="text-xs text-[#9E95B3] tabular-nums">
                      Realizada: {save.activityCounts[act.id] ?? 0} veces
                    </span>
                  ) : (
                    <span className="text-xs text-[#E09B3E]">{avail.reasons.join(' · ')}</span>
                  )}

                  <button
                    type="button"
                    disabled={!avail.available}
                    onClick={() => assignActivity(act.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isAssignedToCurrent
                        ? 'bg-[#4CAF82] text-[#101A14]'
                        : 'bg-[#2B2447] text-[#F4EFE6] hover:bg-[#D9A959] hover:text-[#14111F] disabled:opacity-40 disabled:cursor-not-allowed'
                    }`}
                  >
                    {isAssignedToCurrent ? 'Asignada aquí' : `Asignar a Período ${selectedSlot + 1}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
