import { useState } from 'react';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import {
  DIFFICULTY_CONFIG,
  GUARDIAN_SIGNS,
  MONTHS_ES,
  STARTING_BACKGROUNDS,
} from '../config/gameConstants';
import type { NewGameInput } from '../engine/calendarEngine';
import { audioService } from '../services/audioService';
import type { Difficulty, GameMode } from '../types/game';

interface NewGameWizardProps {
  onBack: () => void;
  onStart: (input: NewGameInput) => void;
}

export function NewGameWizard({ onBack, onStart }: NewGameWizardProps) {
  const [lastName, setLastName] = useState('Navarro');
  const [mode, setMode] = useState<GameMode>('full_story');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [birthdayMonth, setBirthdayMonth] = useState<number>(5);
  const [guardianSignId, setGuardianSignId] = useState<string>(GUARDIAN_SIGNS[0].id);
  const [backgroundId, setBackgroundId] = useState<string>(STARTING_BACKGROUNDS[0].id);
  const [skipTutorial, setSkipTutorial] = useState(false);

  const selectedSign = GUARDIAN_SIGNS.find((s) => s.id === guardianSignId) ?? GUARDIAN_SIGNS[0];
  const selectedBg =
    STARTING_BACKGROUNDS.find((b) => b.id === backgroundId) ?? STARTING_BACKGROUNDS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    audioService.unlockAudio();
    audioService.playSfx('reward');
    onStart({
      lastName: lastName.trim() || 'Navarro',
      mode,
      difficulty,
      birthdayMonth,
      guardianSignId,
      backgroundId,
      skipTutorial,
    });
  };

  return (
    <main className="h-[100dvh] w-[100dvw] overflow-hidden bg-[#100D1C] text-[#F4EFE6] flex items-center justify-center p-3 sm:p-5 relative">
      <img
        src="/assets/backgrounds/bg_dormitorio.png"
        alt="Dormitorio de Nicol"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-30"
      />
      <div className="absolute inset-0 bg-[#0F0C1B]/80" />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 nine-slice-ornate w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        <header className="shrink-0 flex items-center justify-between gap-3 pb-2.5 mb-3 border-b border-[#D9A959]/30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                audioService.playSfx('cancel');
                onBack();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#272042] border border-[#443A6E] text-xs text-[#EFEAF7] hover:border-[#D9A959] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
              <span>Volver</span>
            </button>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#F5D996]">
                Configurar Nueva Crónica
              </h1>
              <p className="text-[11px] text-[#BFB6D4]">
                Personaliza el punto de partida de Nicol en Valverde del Alba.
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D9A959] text-[#14111F] text-xs sm:text-sm font-bold hover:bg-[#E7BC72] transition-colors cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Comenzar crónica</span>
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-4 pr-1">
          {/* Left Column: Identity, Mode & Difficulty */}
          <div className="md:col-span-6 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="nicol-lastname" className="block text-xs font-medium text-[#D8D1E6] mb-1">
                  Apellido familiar
                </label>
                <input
                  id="nicol-lastname"
                  type="text"
                  maxLength={24}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#18132B] border border-[#3E3564] text-sm text-white focus:border-[#D9A959]"
                />
              </div>

              <div>
                <label htmlFor="nicol-bday" className="block text-xs font-medium text-[#D8D1E6] mb-1">
                  Mes de cumpleaños
                </label>
                <select
                  id="nicol-bday"
                  value={birthdayMonth}
                  onChange={(e) => setBirthdayMonth(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#18132B] border border-[#3E3564] text-sm text-white focus:border-[#D9A959]"
                >
                  {MONTHS_ES.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#F0CF8E]">Modo de inicio</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'full_story', title: 'Historia Completa', desc: 'Desde los 6 años (Infancia)' },
                    { id: 'classic', title: 'Modo Clásico', desc: 'Desde los 10 años (Academia)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      audioService.playSfx('click');
                      setMode(opt.id);
                    }}
                    className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      mode === opt.id
                        ? 'bg-[#2E2550] border-[#D9A959] text-white'
                        : 'bg-[#19142C] border-[#352D57] text-[#C8C0DA] hover:border-[#605294]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.title}</div>
                    <div className="text-[11px] text-[#B4ABC9]">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#F0CF8E]">Dificultad económica</span>
              <div className="grid grid-cols-3 gap-2">
                {(['relaxed', 'normal', 'challenge'] as Difficulty[]).map((d) => {
                  const cfg = DIFFICULTY_CONFIG[d];
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        audioService.playSfx('click');
                        setDifficulty(d);
                      }}
                      className={`text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                        difficulty === d
                          ? 'bg-[#2E2550] border-[#D9A959] text-white'
                          : 'bg-[#19142C] border-[#352D57] text-[#C8C0DA]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{cfg.label}</div>
                      <div className="text-[10px] text-[#B4ABC9]">{cfg.startingGold} mon.</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#CFC7DE] pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={skipTutorial}
                onChange={(e) => setSkipTutorial(e.target.checked)}
                className="accent-[#D9A959]"
              />
              <span>Omitir franja de guía rápida inicial</span>
            </label>
          </div>

          {/* Right Column: Sign & Childhood Background */}
          <div className="md:col-span-6 space-y-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#F0CF8E]">Signo guardián</span>
              <div className="grid grid-cols-2 gap-2">
                {GUARDIAN_SIGNS.map((sign) => (
                  <button
                    key={sign.id}
                    type="button"
                    onClick={() => {
                      audioService.playSfx('click');
                      setGuardianSignId(sign.id);
                    }}
                    className={`text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                      guardianSignId === sign.id
                        ? 'bg-[#2E2550] border-[#D9A959] text-white'
                        : 'bg-[#19142C] border-[#352D57] text-[#C8C0DA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold">{sign.name}</span>
                      {guardianSignId === sign.id && (
                        <Check className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-[10px] text-[#B4ABC9] line-clamp-2 mt-0.5">{sign.description}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#F0CF8E]">Trasfondo hogareño</span>
              <div className="space-y-1.5">
                {STARTING_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => {
                      audioService.playSfx('click');
                      setBackgroundId(bg.id);
                    }}
                    className={`w-full text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                      backgroundId === bg.id
                        ? 'bg-[#2E2550] border-[#D9A959] text-white'
                        : 'bg-[#19142C] border-[#352D57] text-[#C8C0DA]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{bg.name}</span>
                      <span className="text-[10px] text-[#F0CF8E]">+{bg.goldBonus} monedas</span>
                    </div>
                    <p className="text-[10px] text-[#B4ABC9]">{bg.summary}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-[#1A152E] border border-[#D9A959]/30 p-2.5 text-[11px] text-[#D8D1E6]">
              <strong className="text-[#F5D996]">Resumen:</strong> Nicol {lastName.trim() || 'Navarro'} ·{' '}
              {selectedSign.name} · {selectedBg.name} · Saldo inicial{' '}
              {DIFFICULTY_CONFIG[difficulty].startingGold + selectedBg.goldBonus} monedas.
            </div>
          </div>
        </div>
      </form>
    </main>
  );
}
