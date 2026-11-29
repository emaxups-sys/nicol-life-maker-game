import { FolderOpen, Play, RotateCcw, Sparkles } from 'lucide-react';
import { GAME_IDENTITY, LIFE_STAGE_SHORT, MONTHS_ES } from '../config/gameConstants';
import { audioService } from '../services/audioService';
import type { SaveSlotSummary } from '../types/game';

interface TitleScreenProps {
  autoSaveSummary: SaveSlotSummary | null;
  hasAnySave: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
}

export function TitleScreen({
  autoSaveSummary,
  hasAnySave,
  onNewGame,
  onContinue,
  onOpenLoad,
}: TitleScreenProps) {
  return (
    <main className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#100D1C] text-[#F4EFE6] flex items-center justify-center">
      {/* Full-bleed atmospheric backdrop */}
      <img
        src="/assets/backgrounds/bg_primavera.png"
        alt="Valverde del Alba"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-50 scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#100D1C]/95 via-[#141026]/80 to-[#100D1C]/65" />

      <div className="relative z-10 w-full max-w-6xl h-full max-h-[680px] mx-auto px-6 sm:px-10 py-6 grid grid-cols-12 gap-6 items-center">
        {/* Left: Emblem & Primary Menu */}
        <div className="col-span-7 flex flex-col justify-center gap-5">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 text-[#D9A959] text-xs font-semibold tracking-[0.22em] uppercase">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>{GAME_IDENTITY.worldName} · Edición v2.2</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#FBF7F0] leading-[1.04]">
              {GAME_IDENTITY.title}
            </h1>

            <p className="font-display text-lg sm:text-2xl text-[#E9C988] italic">
              {GAME_IDENTITY.subtitle}
            </p>

            <p className="text-xs sm:text-sm text-[#CFC7DE] max-w-lg leading-relaxed">
              Acompaña a Nicol desde la infancia en Valverde del Alba: planifica su calendario,
              avanza por las academias de maestría, recorre ocho comercios dedicados, compite en los
              festivales estacionales y explora las cuatro regiones del valle.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
            {autoSaveSummary && (
              <button
                type="button"
                onClick={() => {
                  audioService.unlockAudio();
                  audioService.playSfx('confirm');
                  onContinue();
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D9A959] text-[#14111F] text-sm font-bold hover:bg-[#E7BC72] transition-colors shadow-lg shadow-black/40 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Continuar crónica</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                audioService.unlockAudio();
                audioService.playSfx('confirm');
                onNewGame();
              }}
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                autoSaveSummary
                  ? 'bg-[#262040] border border-[#D9A959]/60 text-[#FBF7F0] hover:bg-[#332B54]'
                  : 'bg-[#D9A959] text-[#14111F] hover:bg-[#E7BC72] shadow-lg shadow-black/40'
              }`}
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Nueva partida</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioService.unlockAudio();
                audioService.playSfx('click');
                onOpenLoad();
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1D1833]/90 border border-[#3E3566] text-sm font-medium text-[#E6DFEF] hover:border-[#D9A959] transition-colors cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 text-[#D9A959]" aria-hidden="true" />
              <span>{hasAnySave ? 'Cargar partida' : 'Importar respaldo'}</span>
            </button>
          </div>

          {autoSaveSummary && (
            <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-lg bg-[#1A152E]/90 border border-[#D9A959]/30 text-xs text-[#CFC7DE] max-w-fit">
              <span className="font-semibold text-[#F5D996]">{autoSaveSummary.fullName}</span>
              <span>·</span>
              <span>
                {autoSaveSummary.age} años ({LIFE_STAGE_SHORT[autoSaveSummary.lifeStage]})
              </span>
              <span>·</span>
              <span>
                Año {autoSaveSummary.year}, {MONTHS_ES[autoSaveSummary.month - 1]}
              </span>
            </div>
          )}
        </div>

        {/* Right: Nicol Character Showcase */}
        <div className="col-span-5 h-full flex items-end justify-center relative pointer-events-none">
          <div className="relative h-[80dvh] max-h-[520px] flex items-end justify-center">
            <div className="absolute bottom-4 w-56 h-56 rounded-full bg-[#D9A959]/18 blur-3xl" />
            <img
              src="/assets/characters/nicol/child/nicol_child_saludo.png"
              alt="Nicol saludando en Valverde del Alba"
              referrerPolicy="no-referrer"
              className="nicol-idle relative z-10 h-full w-auto object-contain drop-shadow-[0_18px_32px_rgba(0,0,0,0.75)]"
            />
          </div>
        </div>
      </div>
    </main>
  );
}
