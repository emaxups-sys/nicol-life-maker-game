import { Award, Calendar, CheckCircle2, Sparkles, Trophy } from 'lucide-react';
import {
  BACKGROUND_SCENES,
  getSeasonForMonth,
  SEASON_LABELS,
  SKILL_LABELS,
  STAT_LABELS,
} from '../config/gameConstants';
import { FESTIVALS, getRivalById } from '../data/festivals';
import { getNpcById } from '../data/npcs';
import {
  getRivalState,
  hasCompetedInFestivalThisYear,
} from '../engine/festivalEngine';
import { audioService } from '../services/audioService';
import type { GameSave } from '../types/game';
import { NpcAvatar } from './NpcAvatar';

interface FestivalWindowProps {
  save: GameSave;
  feedback: string | null;
  onParticipate: (festivalId: string) => void;
}

export function FestivalWindow({ save, feedback, onParticipate }: FestivalWindowProps) {
  const currentSeason = getSeasonForMonth(save.calendar.month);
  const activeFestival = FESTIVALS.find((f) => f.season === currentSeason) ?? FESTIVALS[0];
  const alreadyDone = hasCompetedInFestivalThisYear(save, activeFestival.id);
  const bg = BACKGROUND_SCENES[activeFestival.backgroundId] ?? BACKGROUND_SCENES.festival;
  const host = getNpcById(activeFestival.hostNpcId);
  const rival = getRivalById(activeFestival.rivalId);
  const rivalState = getRivalState(save, activeFestival.rivalId);

  return (
    <div className="space-y-3">
      {/* Season Strip */}
      <div className="grid grid-cols-4 gap-1.5">
        {FESTIVALS.map((fest) => {
          const isCurrent = fest.season === currentSeason;
          const doneThisYear = hasCompetedInFestivalThisYear(save, fest.id);
          return (
            <div
              key={fest.id}
              className={`rounded-lg px-2.5 py-1.5 border ${
                isCurrent
                  ? 'bg-[#2E2450] border-[#D9A959] text-white'
                  : 'bg-[#18132B] border-[#31294E] text-[#9E95B8]'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider font-semibold">
                <span>{SEASON_LABELS[fest.season]}</span>
                {doneThisYear && <CheckCircle2 className="w-3 h-3 text-[#7BE0AE]" aria-hidden="true" />}
              </div>
              <div className="text-xs font-bold truncate mt-0.5">{fest.name}</div>
            </div>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-lg bg-[#251E3F] border border-[#D9A959]/45 px-3 py-2 text-xs text-[#F5E6C4]">
          {feedback}
        </div>
      )}

      {/* Active Festival Showcase */}
      <div className="relative rounded-xl overflow-hidden border border-[#D9A959]/45 min-h-[150px] flex items-end p-3.5">
        <img
          src={bg.file}
          alt={activeFestival.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#100C1E]/95 via-[#100C1E]/65 to-[#100C1E]/30" />

        <div className="relative z-10 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F0CF8E]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Estación activa: {SEASON_LABELS[currentSeason]} · Año {save.calendar.year}
              </span>
            </div>
            <h3 className="font-display text-xl font-bold text-[#FBF7F0]">{activeFestival.name}</h3>
            <p className="text-xs text-[#E4DDF2] leading-snug">{activeFestival.description}</p>
          </div>

          <button
            type="button"
            disabled={alreadyDone}
            onClick={() => {
              audioService.playSfx('reward');
              onParticipate(activeFestival.id);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors shrink-0 inline-flex items-center gap-2 ${
              alreadyDone
                ? 'bg-[#263C34] text-[#9FE0BC] cursor-default'
                : 'bg-[#D9A959] text-[#14111F] hover:bg-[#E7BC72] cursor-pointer shadow-lg'
            }`}
          >
            <Trophy className="w-4 h-4" aria-hidden="true" />
            <span>
              {alreadyDone
                ? 'Participación completada este año'
                : `Competir (${activeFestival.entryFee} monedas)`}
            </span>
          </button>
        </div>
      </div>

      {/* Competition Details + Persistent Rival */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-[#F5D996] inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              {activeFestival.competitionName}
            </h4>
            {host && (
              <span className="text-[11px] text-[#BFB6D4]">Jurado: {host.name}</span>
            )}
          </div>
          <ul className="text-xs text-[#D8D0EA] space-y-1">
            <li>
              • Criterios evaluados:{' '}
              <strong className="text-white">
                {STAT_LABELS[activeFestival.primaryStat]}, {SKILL_LABELS[activeFestival.primarySkill]} y{' '}
                {STAT_LABELS[activeFestival.secondaryStat]}
              </strong>
            </li>
            <li>
              • 1.º puesto: <strong className="text-[#F0CF8E]">{activeFestival.firstPrizeGold} monedas</strong> + Medalla de Campeona
            </li>
            <li>
              • 2.º puesto: <strong className="text-white">{activeFestival.secondPrizeGold} monedas</strong> · 3.º puesto: {activeFestival.participationGold} monedas
            </li>
          </ul>
        </div>

        {rival && (
          <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 flex items-start gap-3">
            <NpcAvatar
              npc={{
                name: rival.name,
                initials: rival.initials,
                accentColor: rival.accentColor,
              }}
              sizeClass="w-12 h-12"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#FBF7F0]">{rival.name}</span>
                <span className="text-[10px] text-[#F0CF8E] font-mono">
                  Nicol {rivalState.nicolWins} - {rivalState.rivalWins} Rival
                </span>
              </div>
              <p className="text-[11px] text-[#BFB6D4]">{rival.title} · {rival.specialty}</p>
              <p className="text-[11px] text-[#E6DFEF] italic">{rival.quoteIntro}</p>
              <p className="text-[10px] text-[#9EE0BA]">{rivalState.rememberedNote}</p>
            </div>
          </div>
        )}
      </div>

      {/* Festival Participation History */}
      {save.festivalHistory.length > 0 && (
        <div className="rounded-xl bg-[#18132B] border border-[#31294E] p-3 space-y-1.5">
          <h4 className="text-xs font-bold text-[#F5D996] inline-flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            Historial de certámenes
          </h4>
          <div className="space-y-1">
            {save.festivalHistory.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-[#201A38] rounded-lg px-2.5 py-1.5"
              >
                <span className="text-[#F4EFE6] font-medium">
                  Año {item.year} · {item.festivalName} —{' '}
                  <strong className="text-[#F0CF8E]">{item.placement}.º puesto</strong>
                </span>
                <span className="text-[#BFB6D4] font-mono">
                  Nicol {item.nicolScore} vs {item.rivalScore} ({item.rivalName}) · +{item.prizeGold} mon.
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
