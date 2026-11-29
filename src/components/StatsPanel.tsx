import { useState } from 'react';
import { Award, BarChart3, Sparkles, Star } from 'lucide-react';
import {
  REPUTATION_LABELS,
  SKILL_LABELS,
  STAT_LABELS,
} from '../config/gameConstants';
import { evaluateAllEndings } from '../engine/endingEngine';
import { audioService } from '../services/audioService';
import type { GameSave, ReputationKey, SkillKey, StatKey } from '../types/game';

interface StatsPanelProps {
  save: GameSave;
}

export function StatsPanel({ save }: StatsPanelProps) {
  const [tab, setTab] = useState<'atributos' | 'finales'>('atributos');
  const { primaryEnding, evaluated } = evaluateAllEndings(save);

  const statKeys = Object.keys(STAT_LABELS) as StatKey[];
  const skillKeys = Object.keys(SKILL_LABELS) as SkillKey[];
  const repKeys = Object.keys(REPUTATION_LABELS) as ReputationKey[];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            audioService.playSfx('page');
            setTab('atributos');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'atributos'
              ? 'bg-[#D9A959] text-[#14111F]'
              : 'bg-[#211B38] text-[#D2CAE4] hover:bg-[#2C244A]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Atributos, Habilidades y Reputación</span>
        </button>
        <button
          type="button"
          onClick={() => {
            audioService.playSfx('page');
            setTab('finales');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'finales'
              ? 'bg-[#D9A959] text-[#14111F]'
              : 'bg-[#211B38] text-[#D2CAE4] hover:bg-[#2C244A]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Proyección de Finales ({evaluated.length})</span>
        </button>
      </div>

      {tab === 'atributos' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Base Stats */}
          <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-2">
            <h3 className="text-xs font-bold text-[#F5D996]">Atributos Base</h3>
            <div className="space-y-1.5">
              {statKeys.map((k) => (
                <div key={k} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#D4CCE6]">{STAT_LABELS[k]}</span>
                    <span className="font-mono font-semibold text-white">{save.stats[k]}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#100D1C] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D9A959]"
                      style={{ width: `${Math.min(100, (save.stats[k] / 200) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skills */}
          <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-2">
            <h3 className="text-xs font-bold text-[#F5D996]">Habilidades</h3>
            <div className="space-y-1.5">
              {skillKeys.map((k) => (
                <div key={k} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#D4CCE6]">{SKILL_LABELS[k]}</span>
                    <span className="font-mono font-semibold text-white">{save.skills[k]}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#100D1C] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#6BB8F2]"
                      style={{ width: `${Math.min(100, (save.skills[k] / 150) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Reputations */}
          <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-2">
            <h3 className="text-xs font-bold text-[#F5D996]">Reputación en Valverde</h3>
            <div className="space-y-1.5">
              {repKeys.map((k) => (
                <div key={k} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#D4CCE6]">{REPUTATION_LABELS[k]}</span>
                    <span className="font-mono font-semibold text-white">{save.reputations[k]}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#100D1C] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#9B7CE6]"
                      style={{ width: `${Math.min(100, (save.reputations[k] / 100) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Primary Projected Ending Banner */}
          <div className="rounded-xl bg-[#251E42] border border-[#D9A959]/55 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F0CF8E]">
                <Star className="w-4 h-4" aria-hidden="true" />
                {save.age >= 18 ? 'Epílogo Actual Desbloqueado (18+)' : 'Tendencia de Futuro Actual'}
              </span>
              <span className="text-[11px] text-[#C8C0DA]">{primaryEnding.category}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">{primaryEnding.title}</h3>
            <p className="text-xs text-[#E4DDF2] leading-relaxed">{primaryEnding.epilogueText}</p>
          </div>

          {/* All Endings Progress */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {evaluated.map((item) => (
              <div
                key={item.ending.id}
                className={`rounded-xl p-3 border space-y-1.5 ${
                  item.matched
                    ? 'bg-[#22352E] border-[#64C998]'
                    : 'bg-[#1A152E] border-[#342C54]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#D9A959] shrink-0" aria-hidden="true" />
                    <span>{item.ending.title}</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#F0CF8E] shrink-0">
                    {item.progressPercent}%
                  </span>
                </div>
                <p className="text-[11px] text-[#BFB6D4]">{item.ending.subtitle}</p>
                {item.missingSummary.length > 0 && (
                  <p className="text-[10px] text-[#9E95B8] truncate">
                    Pendiente: {item.missingSummary.slice(0, 2).join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
