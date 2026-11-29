import { useState } from 'react';
import { Award, BookOpen, CheckCircle2, GraduationCap, Lock, Sparkles } from 'lucide-react';
import {
  BACKGROUND_SCENES,
  MASTERY_RANK_NAMES,
  SKILL_LABELS,
  STAT_LABELS,
} from '../config/gameConstants';
import { ACADEMY_DISCIPLINES } from '../data/academies';
import { getNpcById } from '../data/npcs';
import {
  checkPromotionExamEligibility,
  getAcademyProgress,
} from '../engine/academyEngine';
import { audioService } from '../services/audioService';
import type { GameSave, MasteryRankIndex } from '../types/game';
import { NpcAvatar } from './NpcAvatar';

interface AcademyWindowProps {
  save: GameSave;
  feedback: string | null;
  onTakeClass: (disciplineId: string) => void;
  onTakeExam: (disciplineId: string) => void;
}

export function AcademyWindow({
  save,
  feedback,
  onTakeClass,
  onTakeExam,
}: AcademyWindowProps) {
  const [tab, setTab] = useState<'disciplinas' | 'certificados'>('disciplinas');
  const [selectedId, setSelectedId] = useState<string>(ACADEMY_DISCIPLINES[0].id);

  const selected = ACADEMY_DISCIPLINES.find((d) => d.id === selectedId) ?? ACADEMY_DISCIPLINES[0];
  const progress = getAcademyProgress(save, selected.id);
  const currentRank = selected.ranks[progress.rankIndex];
  const eligibility = checkPromotionExamEligibility(save, selected.id);
  const nextRank =
    eligibility.nextRankIndex !== null ? selected.ranks[eligibility.nextRankIndex] : null;
  const teacher = getNpcById(selected.teacherId);
  const bg = BACKGROUND_SCENES[selected.backgroundId] ?? BACKGROUND_SCENES.aula;
  const ageLocked = save.age < selected.minAge;

  return (
    <div className="space-y-3">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              audioService.playSfx('page');
              setTab('disciplinas');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'disciplinas'
                ? 'bg-[#D9A959] text-[#14111F]'
                : 'bg-[#211B38] text-[#D2CAE4] hover:bg-[#2C244A]'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Disciplinas ({ACADEMY_DISCIPLINES.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioService.playSfx('page');
              setTab('certificados');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'certificados'
                ? 'bg-[#D9A959] text-[#14111F]'
                : 'bg-[#211B38] text-[#D2CAE4] hover:bg-[#2C244A]'
            }`}
          >
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Certificados ({save.certificates.length})</span>
          </button>
        </div>

        <div className="text-xs text-[#C6BDD9]">
          Saldo: <strong className="text-[#F5D996] font-mono">{save.gold} monedas</strong> · Energía:{' '}
          <strong className="text-[#F5D996] font-mono">{save.wellbeing.energy}/100</strong>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg bg-[#251E3F] border border-[#D9A959]/45 px-3 py-2 text-xs text-[#F5E6C4]">
          {feedback}
        </div>
      )}

      {tab === 'disciplinas' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Discipline Selector List */}
          <div className="md:col-span-5 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-1 gap-1.5">
            {ACADEMY_DISCIPLINES.map((disc) => {
              const prog = getAcademyProgress(save, disc.id);
              const locked = save.age < disc.minAge;
              const isSelected = disc.id === selected.id;
              return (
                <button
                  key={disc.id}
                  type="button"
                  onClick={() => {
                    audioService.playSfx('click');
                    setSelectedId(disc.id);
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-[#2E2552] border-[#D9A959] text-white'
                      : 'bg-[#19142C] border-[#322A52] text-[#D4CCE6] hover:border-[#5D4F8E]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate flex items-center gap-1.5">
                      {locked && <Lock className="w-3 h-3 text-[#C98E59] shrink-0" aria-hidden="true" />}
                      <span>{disc.shortName}</span>
                    </div>
                    <div className="text-[10px] text-[#ABA2C2] truncate">
                      {locked
                        ? `Disponible a los ${disc.minAge} años`
                        : `Rango: ${MASTERY_RANK_NAMES[prog.rankIndex]} · ${prog.xp} XP`}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#272042] text-[#F0CF8E] shrink-0">
                    Niv. {prog.rankIndex + 1}/6
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Discipline Detail */}
          <div className="md:col-span-7 space-y-3">
            {/* Classroom Scene Banner + Teacher */}
            <div className="relative rounded-xl overflow-hidden border border-[#3E3564] h-32 flex items-end p-3">
              <img
                src={bg.file}
                alt={bg.name}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120E22]/95 via-[#120E22]/55 to-transparent" />
              <div className="relative z-10 flex items-center gap-3 w-full">
                {teacher && <NpcAvatar npc={teacher} sizeClass="w-12 h-12" />}
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-base font-bold text-[#FBF7F0] truncate">
                    {selected.name}
                  </h3>
                  <p className="text-xs text-[#E3D9F2] truncate">
                    Docente: <strong className="text-[#F0CF8E]">{selected.teacherName}</strong> · {bg.name}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] uppercase tracking-wider text-[#BFB6D4]">Rango actual</div>
                  <div className="font-display text-sm font-bold text-[#F5D996]">
                    {currentRank.rankName}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-[#D6CEE8] leading-relaxed">{selected.description}</p>

            {/* 6 Mastery Ranks Ladder */}
            <div className="grid grid-cols-6 gap-1">
              {([0, 1, 2, 3, 4, 5] as MasteryRankIndex[]).map((idx) => {
                const reached = progress.rankIndex >= idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-md px-1 py-1 text-center border text-[10px] font-medium ${
                      reached
                        ? 'bg-[#362B5C] border-[#D9A959] text-[#F5D996]'
                        : 'bg-[#171329] border-[#2E274A] text-[#8F86A8]'
                    }`}
                  >
                    {MASTERY_RANK_NAMES[idx]}
                  </div>
                );
              })}
            </div>

            {/* Study & Exam Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Take Class Card */}
              <div className="rounded-xl bg-[#1A152E] border border-[#362E59] p-3 flex flex-col justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5D996] inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      Asistir a clase
                    </span>
                    <span className="font-mono text-xs text-[#E8BC68]">{currentRank.classCost} mon.</span>
                  </div>
                  <p className="text-[11px] text-[#C2B9D6]">
                    Entrena {STAT_LABELS[selected.primaryStat]}, {SKILL_LABELS[selected.primarySkill]} y suma XP de maestría.
                    Consume {selected.energyCost} Energía y +{selected.stressGain} Estrés.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={ageLocked}
                  onClick={() => {
                    audioService.playSfx('confirm');
                    onTakeClass(selected.id);
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-[#D9A959] text-[#14111F] text-xs font-bold hover:bg-[#E7BC72] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {ageLocked ? `Requiere ${selected.minAge} años` : `Tomar clase (${currentRank.classCost} mon.)`}
                </button>
              </div>

              {/* Promotion Exam Card */}
              <div className="rounded-xl bg-[#1A152E] border border-[#362E59] p-3 flex flex-col justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5D996] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {nextRank ? `Examen: ${nextRank.rankName}` : 'Maestría Completa'}
                    </span>
                    {nextRank && (
                      <span className="font-mono text-xs text-[#E8BC68]">{nextRank.examCost} mon.</span>
                    )}
                  </div>

                  {nextRank ? (
                    <ul className="text-[11px] text-[#C2B9D6] space-y-0.5">
                      <li>
                        • XP requerida: <strong className="text-white">{progress.xp}/{nextRank.minXp}</strong>
                      </li>
                      <li>
                        • {STAT_LABELS[selected.primaryStat]}:{' '}
                        <strong className="text-white">
                          {save.stats[selected.primaryStat]}/{nextRank.minPrimaryStat}
                        </strong>
                      </li>
                      <li>
                        • {SKILL_LABELS[selected.primarySkill]}:{' '}
                        <strong className="text-white">
                          {save.skills[selected.primarySkill]}/{nextRank.minPrimarySkill}
                        </strong>
                      </li>
                      <li className="text-[#9EE0BA]">Recompensa: +{nextRank.rewardGold} mon. y Certificado</li>
                    </ul>
                  ) : (
                    <p className="text-[11px] text-[#9EE0BA]">
                      ¡Nicol alcanzó el rango máximo de Maestra en esta disciplina!
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={eligibility.isMaxRank || ageLocked}
                  onClick={() => {
                    audioService.playSfx(eligibility.eligible ? 'reward' : 'alert');
                    onTakeExam(selected.id);
                  }}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    eligibility.eligible
                      ? 'bg-[#4CAF82] text-[#0E1B14] hover:bg-[#62C596]'
                      : 'bg-[#2B2347] border border-[#4D417A] text-[#E3DCF2] hover:border-[#D9A959]'
                  }`}
                >
                  {eligibility.isMaxRank
                    ? 'Rango máximo alcanzado'
                    : eligibility.eligible
                      ? `Rendir examen a ${nextRank?.rankName}`
                      : `Intentar examen (ver requisitos)`}
                </button>
              </div>
            </div>

            <div className="rounded-lg bg-[#161228] border border-[#2F284D] px-3 py-2 text-[11px] text-[#BFB6D4]">
              <strong className="text-[#F0CF8E]">Desbloqueo actual ({currentRank.rankName}):</strong>{' '}
              {currentRank.unlockNote}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {save.certificates.length === 0 ? (
            <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-6 text-center space-y-1.5">
              <Award className="w-8 h-8 text-[#D9A959] mx-auto" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#F5D996]">
                Aún no hay certificados emitidos
              </h3>
              <p className="text-xs text-[#C2B9D6] max-w-md mx-auto">
                Toma clases en cualquier disciplina de la Academia de Valverde y aprueba el examen
                de ascenso a rango Básico para obtener tu primer certificado oficial.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {save.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-xl bg-[#1D1834] border border-[#D9A959]/45 p-3 flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#F0CF8E] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#FBF7F0]">{cert.disciplineName}</div>
                    <div className="text-[11px] text-[#F0CF8E] font-semibold">
                      Certificado de Rango {cert.rankName}
                    </div>
                    <div className="text-[10px] text-[#B6ADCA] mt-0.5">
                      Firmado por {cert.teacherName} · Año {cert.awardedYear}, Mes {cert.awardedMonth}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
