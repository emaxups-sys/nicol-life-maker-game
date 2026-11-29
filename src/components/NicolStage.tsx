import { Calendar, MessageCircle, Sparkles } from 'lucide-react';
import {
  BACKGROUND_SCENES,
  getSeasonForMonth,
  OUTFIT_CONTEXT_LABELS,
  SEASON_LABELS,
} from '../config/gameConstants';
import { getNpcById } from '../data/npcs';
import { getWardrobeLayerById } from '../data/wardrobeLayers';
import { checkWardrobeLayerCompatibility } from '../engine/economyEngine';
import { resolveNicolSprite } from '../engine/statEngine';
import { audioService } from '../services/audioService';
import type { EventChoice, GameSave, NarrativeEvent, WardrobeLayerSlot } from '../types/game';
import { NpcAvatar } from './NpcAvatar';
import { EquipmentOverlaySvg, WardrobeOverlaySvg } from './WardrobeOverlaySvg';

interface NicolStageProps {
  save: GameSave;
  activeEvent: NarrativeEvent | null;
  dialogueText: string;
  dialogueSpeaker: string;
  dialogueSpeakerId?: string | null;
  onSelectEventChoice: (choice: EventChoice) => void;
  onChangeScene: (bgId: string) => void;
  onTalkMateo: () => void;
  onGoCalendar: () => void;
  onDismissTutorial: () => void;
}

const HOME_SCENE_KEYS = ['dormitorio', 'sala', 'cocina', 'jardin', 'parque'] as const;

export function NicolStage({
  save,
  activeEvent,
  dialogueText,
  dialogueSpeaker,
  dialogueSpeakerId,
  onSelectEventChoice,
  onChangeScene,
  onTalkMateo,
  onGoCalendar,
  onDismissTutorial,
}: NicolStageProps) {
  const bgKey = activeEvent?.backgroundId ?? save.activeBackgroundId;
  const bg = BACKGROUND_SCENES[bgKey] ?? BACKGROUND_SCENES.dormitorio;
  const activePose = activeEvent?.nicolPose ?? save.activePoseKey;
  const spriteSrc = resolveNicolSprite(save, activePose);
  const season = getSeasonForMonth(save.calendar.month);
  const contextLabel = OUTFIT_CONTEXT_LABELS[save.activeOutfitContext ?? 'hogar'];

  const speakerNpc = getNpcById(activeEvent?.speakerId ?? dialogueSpeakerId ?? '');

  // Resolve active compatible modular wardrobe accessory layers for current stage + pose
  const activeLayers = (['neck', 'badge', 'head'] as WardrobeLayerSlot[])
    .map((slot) => getWardrobeLayerById(save.wardrobeLayers.equipped[slot]))
    .filter((layer): layer is NonNullable<typeof layer> => {
      if (!layer) return false;
      return checkWardrobeLayerCompatibility(save, layer.id, activePose).compatible;
    });

  return (
    <section
      aria-label="Escenario principal de Nicol"
      className="relative flex-1 min-w-0 h-full overflow-hidden bg-[#141024] flex flex-col justify-between"
    >
      {/* Full-Bleed Scene Background */}
      <img
        src={bg.file}
        alt={bg.name}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#100D1C]/75 via-[#100D1C]/10 to-[#100D1C]/92 pointer-events-none" />

      {/* Top Stage Bar: Scene Label & Room Switcher */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="px-2.5 py-1 rounded-lg bg-[#141024]/85 border border-[#D9A959]/35 text-[11px] sm:text-xs font-medium text-[#F4EFE6]">
          <span>{bg.name}</span>
          <span className="text-[#B8AFC9] mx-1.5" aria-hidden="true">·</span>
          <span className="text-[#F0CF8E]">{SEASON_LABELS[season]}</span>
          <span className="text-[#B8AFC9] mx-1.5" aria-hidden="true">·</span>
          <span className="text-[#C8BFE0]">Perfil: {contextLabel}</span>
        </div>

        {!activeEvent && (
          <div className="flex items-center gap-1 bg-[#141024]/85 p-1 rounded-lg border border-[#3B325E]">
            {HOME_SCENE_KEYS.map((key) => {
              const sc = BACKGROUND_SCENES[key];
              const active = bgKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    audioService.playSfx('page');
                    onChangeScene(key);
                  }}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#D9A959] text-[#14111F] font-semibold'
                      : 'text-[#D0C8E2] hover:text-white hover:bg-[#25203C]'
                  }`}
                >
                  {sc.name
                    .replace(' de Nicol', '')
                    .replace(' del Hogar', '')
                    .replace(' Familiar', '')
                    .replace(' de Hortensias', '')
                    .replace(' del Cerezo', '')}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Optional Compact Tutorial Strip */}
      {!save.tutorialCompleted && !activeEvent && (
        <div className="relative z-20 mx-3 px-3 py-1.5 rounded-lg bg-[#1E1834]/95 border border-[#D9A959]/45 flex items-center justify-between gap-2 text-[11px] text-[#EDE7F6]">
          <p className="truncate">
            <strong className="text-[#F0CF8E]">Guía:</strong> Usa el panel derecho para abrir{' '}
            <strong>Calendario</strong>, <strong>Academias</strong>, <strong>Mapa y Tiendas</strong>,{' '}
            <strong>Guardarropa</strong> o <strong>Exploración</strong>.
          </p>
          <button
            type="button"
            onClick={() => {
              audioService.playSfx('click');
              onDismissTutorial();
            }}
            className="px-2 py-0.5 rounded bg-[#D9A959] text-[#14111F] font-semibold shrink-0 cursor-pointer"
          >
            Entendido
          </button>
        </div>
      )}

      {/* Center Nicol Character Sprite + Calibrated Modular Layers + Visible Equipment */}
      <div className="relative z-10 flex-1 min-h-0 flex items-end justify-center px-3 pointer-events-none">
        <div className="relative h-full max-h-[56dvh] flex items-end justify-center nicol-idle">
          <img
            src={spriteSrc}
            alt={`Nicol en ${bg.name}`}
            referrerPolicy="no-referrer"
            className="h-full w-auto max-w-full object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.75)]"
          />
          {activeLayers.map((layer) => (
            <WardrobeOverlaySvg
              key={layer.id}
              layer={layer}
              poseKey={activePose}
              stage={save.lifeStage}
            />
          ))}
          <EquipmentOverlaySvg
            weaponId={save.equippedWeaponId}
            shieldId={save.equippedShieldId}
            armorId={save.equippedArmorId}
            stage={save.lifeStage}
            poseKey={activePose}
          />
        </div>
      </div>

      {/* Bottom Nine-Slice Dialogue / Event Box */}
      <div className="relative z-20 mx-2.5 sm:mx-3 mb-2.5 nine-slice-dialog px-3 py-2.5">
        {activeEvent ? (
          <div className="space-y-2">
            <div className="flex items-start gap-3">
              {speakerNpc && <NpcAvatar npc={speakerNpc} sizeClass="w-12 h-12 sm:w-14 sm:h-14" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-[#D9A959] shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-sm sm:text-base font-semibold text-[#F5D996] truncate">
                      {activeEvent.title}
                    </h2>
                  </div>
                  <span className="text-[11px] text-[#BFB6D4] shrink-0">
                    {activeEvent.speakerName}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#F4EFE6] leading-snug mt-0.5 line-clamp-3">
                  {activeEvent.body}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
              {activeEvent.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => {
                    audioService.playSfx('confirm');
                    onSelectEventChoice(choice);
                  }}
                  className="text-left px-3 py-1.5 rounded-lg bg-[#262040] border border-[#443A6E] text-xs text-[#F4EFE6] hover:bg-[#352C5A] hover:border-[#D9A959] transition-colors cursor-pointer"
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            {speakerNpc && <NpcAvatar npc={speakerNpc} sizeClass="w-12 h-12 sm:w-14 sm:h-14" />}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold text-[#F5D996] truncate">
                  {dialogueSpeaker}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={save.npcs.mateo?.talkedThisMonth}
                    onClick={() => {
                      audioService.playSfx('click');
                      onTalkMateo();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#25203E] border border-[#413869] text-[11px] font-medium text-[#EFEAF7] hover:border-[#D9A959] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
                    <span>{save.npcs.mateo?.talkedThisMonth ? 'Charla hecha' : 'Hablar con Mateo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioService.playSfx('confirm');
                      onGoCalendar();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D9A959] text-[#14111F] text-[11px] font-semibold hover:bg-[#E7BC72] transition-colors cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Planificar mes</span>
                  </button>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#F4EFE6] leading-snug line-clamp-2">
                {dialogueText}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
