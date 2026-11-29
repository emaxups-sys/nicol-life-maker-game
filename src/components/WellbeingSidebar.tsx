import {
  DIFFICULTY_CONFIG,
  MONTHS_ES,
  STAT_LABELS,
  WELLBEING_LABELS,
} from '../config/gameConstants';
import { getMoodLabel } from '../engine/statEngine';
import type { GameSave, StatKey, WellbeingKey } from '../types/game';

interface WellbeingSidebarProps {
  save: GameSave;
  onViewAllStats: () => void;
}

const FEATURED_STATS: StatKey[] = [
  'intelligence',
  'creativity',
  'charisma',
  'discipline',
  'constitution',
  'empathy',
];

function getBarColor(key: WellbeingKey, value: number): string {
  if (key === 'stress') {
    if (value >= 75) return 'bg-[#D95F6E]';
    if (value >= 50) return 'bg-[#E09B3E]';
    return 'bg-[#6E8FD9]';
  }
  if (value < 30) return 'bg-[#D95F6E]';
  if (value < 55) return 'bg-[#E09B3E]';
  if (key === 'health') return 'bg-[#4CAF82]';
  if (key === 'energy') return 'bg-[#D9A959]';
  return 'bg-[#9575E6]';
}

function getWellbeingStatus(key: WellbeingKey, value: number): string {
  if (key === 'stress') {
    if (value >= 75) return 'Alto';
    if (value >= 45) return 'Moderado';
    return 'Bajo';
  }
  if (value >= 75) return 'Óptimo';
  if (value >= 45) return 'Estable';
  return 'Bajo';
}

export function WellbeingSidebar({ save, onViewAllStats }: WellbeingSidebarProps) {
  const mood = getMoodLabel(save.wellbeing);
  const diff = DIFFICULTY_CONFIG[save.profile.difficulty];
  const monthsToBday =
    (save.calendar.birthdayMonth - save.calendar.month + 12) % 12 || 12;

  return (
    <aside className="bg-[#1C182D] border border-[#2F284B] rounded-2xl p-5 flex flex-col gap-5">
      {/* Wellbeing Meters */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-semibold text-[#F4EFE6]">
            Estado de Nicol
          </h2>
          <span className="text-xs text-[#D9A959] font-medium">{mood.label}</span>
        </div>

        <div className="space-y-3">
          {(['health', 'energy', 'happiness', 'stress'] as WellbeingKey[]).map((key) => {
            const val = save.wellbeing[key];
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#DDD7EA] font-medium">{WELLBEING_LABELS[key].label}</span>
                  <span className="font-mono tabular-nums text-[#C8C0D9]">
                    {val}/100 · {getWellbeingStatus(key, val)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#12101E] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${getBarColor(key, val)}`}
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Key Attributes Snapshot */}
      <div className="pt-4 border-t border-[#2E2747]">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-[#B8AFC9]">Atributos principales</h3>
          <button
            type="button"
            onClick={onViewAllStats}
            className="text-xs text-[#D9A959] hover:underline cursor-pointer"
          >
            Ver todos
          </button>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {FEATURED_STATS.map((k) => (
            <div key={k} className="flex items-center justify-between py-1 border-b border-[#27213E]">
              <span className="text-[#C8C0D9] truncate pr-2">{STAT_LABELS[k]}</span>
              <span className="font-mono tabular-nums font-semibold text-[#F4EFE6]">
                {save.stats[k]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Calendar & Budget Context */}
      <div className="pt-4 border-t border-[#2E2747] space-y-2 text-xs text-[#B8AFC9]">
        <div className="flex justify-between">
          <span>Próximo cumpleaños</span>
          <span className="text-[#F4EFE6] tabular-nums">
            {MONTHS_ES[save.calendar.birthdayMonth - 1]} (en {monthsToBday} {monthsToBday === 1 ? 'mes' : 'meses'})
          </span>
        </div>
        <div className="flex justify-between">
          <span>Asignación mensual</span>
          <span className="font-mono tabular-nums text-[#4CAF82]">+{diff.monthlyAllowance} monedas</span>
        </div>
        <div className="flex justify-between">
          <span>Dificultad</span>
          <span className="text-[#F4EFE6]">{diff.label}</span>
        </div>
        <div className="flex justify-between">
          <span>Meses vividos</span>
          <span className="font-mono tabular-nums text-[#F4EFE6]">{save.calendar.turnIndex}</span>
        </div>
      </div>
    </aside>
  );
}
