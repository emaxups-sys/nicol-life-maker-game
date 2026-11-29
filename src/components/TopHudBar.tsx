import {
  Calendar,
  Coins,
  FolderOpen,
  Home,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getSeasonForMonth,
  LIFE_STAGE_SHORT,
  MONTHS_ES,
  SEASON_LABELS,
} from '../config/gameConstants';
import { getFestivalForSeason } from '../data/festivals';
import { hasCompetedInFestivalThisYear } from '../engine/festivalEngine';
import type { GameSave } from '../types/game';

interface TopHudBarProps {
  save: GameSave;
  audioUnlocked: boolean;
  onUnlockAudio: () => void;
  onToggleMute: () => void;
  onOpenSaveLoad: () => void;
  onOpenFestival: () => void;
  onReturnTitle: () => void;
}

export function TopHudBar({
  save,
  audioUnlocked,
  onUnlockAudio,
  onToggleMute,
  onOpenSaveLoad,
  onOpenFestival,
  onReturnTitle,
}: TopHudBarProps) {
  const monthName = MONTHS_ES[save.calendar.month - 1] ?? 'Marzo';
  const season = getSeasonForMonth(save.calendar.month);
  const festival = getFestivalForSeason(season);
  const festivalPending = !hasCompetedInFestivalThisYear(save, festival.id);

  return (
    <header className="shrink-0 h-12 bg-[#161227]/95 border-b border-[#D9A959]/30 px-2.5 sm:px-4 flex items-center justify-between gap-2 z-20">
      {/* Left: Nicol Identity */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-[#272042] border border-[#D9A959]/55 flex items-center justify-center font-display text-sm font-bold text-[#F5D996] shrink-0">
          N
        </div>
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-sm font-semibold text-[#FBF7F0] truncate">
              {save.profile.firstName} {save.profile.lastName}
            </span>
            <span className="text-[11px] text-[#D9A959] font-medium whitespace-nowrap">
              · {save.age} años ({LIFE_STAGE_SHORT[save.lifeStage]})
            </span>
          </div>
          <p className="text-[10px] text-[#ACA3C2] hidden md:block truncate">
            Valverde del Alba · Turno {save.calendar.turnIndex + 1} · {save.certificates.length} cert.
          </p>
        </div>
      </div>

      {/* Center: Calendar, Season & Gold */}
      <div className="flex items-center gap-2 sm:gap-3 text-xs shrink-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#211B38] border border-[#3B325E]">
          <Calendar className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
          <span className="font-medium text-[#F4EFE6] whitespace-nowrap">
            Año {save.calendar.year} · {monthName}
          </span>
          <span className="text-[#C4BADB] hidden sm:inline">({SEASON_LABELS[season]})</span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#211B38] border border-[#D9A959]/40">
          <Coins className="w-3.5 h-3.5 text-[#E8BC68]" aria-hidden="true" />
          <span className="font-mono font-semibold text-[#F5D996] tabular-nums">
            {save.gold}
          </span>
        </div>

        {festivalPending && (
          <button
            type="button"
            onClick={onOpenFestival}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#352654] border border-[#D9A959]/55 text-[11px] font-medium text-[#F5D996] hover:bg-[#44316B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F0CF8E]" aria-hidden="true" />
            <span>{festival.name}</span>
          </button>
        )}
      </div>

      {/* Right: Audio Unlock / Mute / Save / Title */}
      <div className="flex items-center gap-1.5 shrink-0">
        {!audioUnlocked && !save.audioSettings.muted && (
          <button
            type="button"
            onClick={onUnlockAudio}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#D9A959] text-[#14111F] text-[11px] font-semibold hover:bg-[#E7BC72] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Tocar para activar sonido</span>
            <span className="sm:hidden">Sonido</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={save.audioSettings.muted ? 'Activar sonido' : 'Silenciar sonido'}
          title={save.audioSettings.muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="w-8 h-8 rounded-lg bg-[#211B38] border border-[#3B325E] text-[#DFD8EE] hover:border-[#D9A959] flex items-center justify-center transition-colors cursor-pointer"
        >
          {save.audioSettings.muted ? (
            <VolumeX className="w-4 h-4 text-[#E06C75]" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#D9A959]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSaveLoad}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#211B38] border border-[#3B325E] text-xs font-medium text-[#EFEAF7] hover:border-[#D9A959] transition-colors cursor-pointer whitespace-nowrap"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
          <span className="hidden md:inline">Guardar</span>
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          aria-label="Volver al menú principal"
          title="Volver al menú principal"
          className="w-8 h-8 rounded-lg bg-[#211B38] border border-[#3B325E] text-[#DFD8EE] hover:border-[#D9A959] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
