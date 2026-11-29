import { Award, Shield, Sparkles, Sword } from 'lucide-react';
import { STAT_LABELS } from '../config/gameConstants';
import { getItemById } from '../data/items';
import { getMoodLabel } from '../engine/statEngine';
import type { GameSave, StatKey } from '../types/game';

interface LeftStatusPanelProps {
  save: GameSave;
  onOpenStats: () => void;
  onOpenWardrobe: () => void;
}

const FEATURED_STATS: StatKey[] = ['intelligence', 'creativity', 'charisma', 'discipline', 'courage'];

export function LeftStatusPanel({ save, onOpenStats, onOpenWardrobe }: LeftStatusPanelProps) {
  const mood = getMoodLabel(save.wellbeing);
  const weapon = save.equippedWeaponId ? getItemById(save.equippedWeaponId) : undefined;
  const armor = save.equippedArmorId ? getItemById(save.equippedArmorId) : undefined;

  const bars = [
    {
      key: 'health',
      label: 'Salud',
      val: save.wellbeing.health,
      color: save.wellbeing.health < 35 ? '#E06C75' : '#4CAF82',
    },
    {
      key: 'energy',
      label: 'Energía',
      val: save.wellbeing.energy,
      color: save.wellbeing.energy < 30 ? '#E06C75' : '#D9A959',
    },
    {
      key: 'happiness',
      label: 'Felicidad',
      val: save.wellbeing.happiness,
      color: '#6BB8F2',
    },
    {
      key: 'stress',
      label: 'Estrés',
      val: save.wellbeing.stress,
      color: save.wellbeing.stress >= 70 ? '#E06C75' : '#9B7CE6',
    },
  ];

  return (
    <aside
      aria-label="Panel de estado de Nicol"
      className="w-[184px] sm:w-[216px] lg:w-[238px] shrink-0 h-full bg-[#151125]/95 border-r border-[#D9A959]/25 p-2.5 flex flex-col justify-between gap-2 overflow-y-auto"
    >
      <div className="space-y-2.5">
        {/* Mood Header */}
        <div className="rounded-lg bg-[#1F1A36] border border-[#38305B] px-2.5 py-2 flex items-center justify-between gap-1">
          <span className="text-[11px] uppercase tracking-wider text-[#B6ADCA] font-semibold">
            Ánimo
          </span>
          <span className={`text-xs font-semibold ${mood.tone}`}>{mood.label}</span>
        </div>

        {/* Wellbeing Bars */}
        <div className="rounded-lg bg-[#1C1730] border border-[#332B52] p-2.5 space-y-2">
          {bars.map((b) => (
            <div key={b.key} className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#DDD6EC] font-medium">{b.label}</span>
                <span className="font-mono text-[11px] text-[#F4EFE6] tabular-nums">
                  {b.val}/100
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#100D1C] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${b.val}%`, backgroundColor: b.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Core Stats Preview */}
        <div className="rounded-lg bg-[#1C1730] border border-[#332B52] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#D9A959] font-semibold">
              Atributos clave
            </span>
            <button
              type="button"
              onClick={onOpenStats}
              className="text-[11px] text-[#F0CF8E] hover:underline cursor-pointer"
            >
              Ver todo
            </button>
          </div>
          <div className="space-y-1">
            {FEATURED_STATS.map((k) => (
              <div key={k} className="flex items-center justify-between text-[11px]">
                <span className="text-[#C8C0DA] truncate">{STAT_LABELS[k]}</span>
                <span className="font-mono font-semibold text-[#F4EFE6] tabular-nums">
                  {save.stats[k]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Equipment & Mastery Summary */}
        <div className="rounded-lg bg-[#1C1730] border border-[#332B52] p-2.5 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between text-[#D8D1E6]">
            <span className="inline-flex items-center gap-1.5 text-[#B6ADCA]">
              <Award className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
              Certificados
            </span>
            <span className="font-mono font-semibold text-[#F0CF8E] tabular-nums">
              {save.certificates.length}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#D8D1E6]">
            <span className="inline-flex items-center gap-1.5 text-[#B6ADCA]">
              <Sword className="w-3.5 h-3.5 text-[#E09B3E]" aria-hidden="true" />
              Arma
            </span>
            <span className="truncate max-w-[105px] text-right text-[#EFEAF7]">
              {weapon ? weapon.name.split(' ')[0] : 'Ninguna'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#D8D1E6]">
            <span className="inline-flex items-center gap-1.5 text-[#B6ADCA]">
              <Shield className="w-3.5 h-3.5 text-[#5BA9D6]" aria-hidden="true" />
              Equipo
            </span>
            <span className="truncate max-w-[105px] text-right text-[#EFEAF7]">
              {armor ? armor.name.split(' ')[0] : 'Ninguno'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Wardrobe Shortcut */}
      <button
        type="button"
        onClick={onOpenWardrobe}
        className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#272042] border border-[#D9A959]/40 text-xs font-medium text-[#F5D996] hover:bg-[#332A56] transition-colors cursor-pointer shrink-0"
      >
        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Guardarropa y Capas</span>
      </button>
    </aside>
  );
}
