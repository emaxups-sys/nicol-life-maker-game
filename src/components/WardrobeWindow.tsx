import { useState } from 'react';
import {
  Check,
  Eye,
  Layers,
  Shield,
  ShieldAlert,
  Shirt,
  Sparkles,
  Sword,
  Users,
} from 'lucide-react';
import { LIFE_STAGE_LABELS, OUTFIT_CONTEXT_LABELS } from '../config/gameConstants';
import { getItemById, ITEMS, OUTFITS } from '../data/items';
import { getNpcById } from '../data/npcs';
import { getWardrobeLayerById, WARDROBE_LAYERS } from '../data/wardrobeLayers';
import { getNicolCombatProfile } from '../engine/adventureEngine';
import { checkWardrobeLayerCompatibility } from '../engine/economyEngine';
import { resolveNicolSprite } from '../engine/statEngine';
import { audioService } from '../services/audioService';
import type {
  EquipmentSlotKind,
  GameSave,
  OutfitContext,
  WardrobeLayerSlot,
} from '../types/game';
import { ItemIcon } from './ItemIcon';
import { NpcAvatar } from './NpcAvatar';
import { EquipmentOverlaySvg, WardrobeOverlaySvg } from './WardrobeOverlaySvg';

interface WardrobeWindowProps {
  save: GameSave;
  feedback: string | null;
  onEquipOutfit: (outfitId: string) => void;
  onEquipLayer: (layerId: string) => void;
  onUnequipLayer: (slot: WardrobeLayerSlot) => void;
  onEquipGear: (itemId: string) => void;
  onUnequipGear: (slot: EquipmentSlotKind) => void;
  onSwitchContext: (context: OutfitContext) => void;
  onToggleCompanion: () => void;
  onChangePose: (poseKey: string) => void;
}

type WardrobeCategoryTab = 'atuendos' | 'armas' | 'escudos' | 'armaduras' | 'accesorios';

const PREVIEW_POSES = [
  { key: 'neutral', label: 'Neutral' },
  { key: 'saludo', label: 'Saludo' },
  { key: 'pensativa', label: 'Pensativa' },
  { key: 'leyendo', label: 'Leyendo' },
  { key: 'dibujando', label: 'Dibujando' },
  { key: 'sueno', label: 'Descanso' },
];

const CONTEXT_KEYS: OutfitContext[] = [
  'hogar',
  'ciudad',
  'academia',
  'trabajo',
  'aventura',
  'combate',
];

export function WardrobeWindow({
  save,
  feedback,
  onEquipOutfit,
  onEquipLayer,
  onUnequipLayer,
  onEquipGear,
  onUnequipGear,
  onSwitchContext,
  onToggleCompanion,
  onChangePose,
}: WardrobeWindowProps) {
  const [categoryTab, setCategoryTab] = useState<WardrobeCategoryTab>('atuendos');
  const [previewOutfitId, setPreviewOutfitId] = useState<string | null>(null);
  const [previewLayerId, setPreviewLayerId] = useState<string | null>(null);
  const [previewGearId, setPreviewGearId] = useState<string | null>(null);

  const activePose = save.activePoseKey || 'neutral';
  const activeContext: OutfitContext = save.activeOutfitContext ?? 'hogar';
  const claraNpc = getNpcById('clara');

  // Resolve live preview state BEFORE confirming equip
  const previewGearItem = previewGearId ? getItemById(previewGearId) : undefined;
  const shownOutfitId = previewOutfitId ?? save.equippedOutfitId;
  const shownWeaponId =
    previewGearItem?.category === 'arma' ? previewGearItem.id : save.equippedWeaponId;
  const shownShieldId =
    previewGearItem?.category === 'escudo' ? previewGearItem.id : save.equippedShieldId;
  const shownArmorId =
    previewGearItem?.category === 'equipo' ? previewGearItem.id : save.equippedArmorId;

  const previewSave: GameSave = {
    ...save,
    equippedOutfitId: shownOutfitId,
  };
  const spriteSrc = resolveNicolSprite(previewSave, activePose);

  // Merge active equipped layers with hovered/previewed layer
  const previewLayerObj = previewLayerId ? getWardrobeLayerById(previewLayerId) : undefined;
  const effectiveSlotLayers: Record<WardrobeLayerSlot, string | null> = {
    ...save.wardrobeLayers.equipped,
  };
  if (previewLayerObj) {
    effectiveSlotLayers[previewLayerObj.slot] = previewLayerObj.id;
  }

  const activeLayers = (['neck', 'badge', 'head'] as WardrobeLayerSlot[])
    .map((slot) => getWardrobeLayerById(effectiveSlotLayers[slot]))
    .filter((layer): layer is NonNullable<typeof layer> => {
      if (!layer) return false;
      return checkWardrobeLayerCompatibility(save, layer.id, activePose).compatible;
    });

  // Stat delta comparison for gear preview
  const currentProfile = getNicolCombatProfile(save);
  const previewProfile = getNicolCombatProfile(save, {
    weaponId: shownWeaponId,
    shieldId: shownShieldId,
    armorId: shownArmorId,
  });

  const deltaAtk = previewProfile.attack - currentProfile.attack;
  const deltaDef = previewProfile.defense - currentProfile.defense;
  const deltaMag = previewProfile.magicPower - currentProfile.magicPower;

  const isPreviewing = Boolean(previewOutfitId || previewLayerId || previewGearId);

  const gearByTab = (kind: 'arma' | 'escudo' | 'equipo') =>
    ITEMS.filter((item) => item.category === kind);

  const hasItemInInventory = (itemId: string) =>
    save.inventory.some((e) => e.itemId === itemId && e.quantity > 0);

  const renderStatDelta = (label: string, val: number, delta: number) => (
    <div className="flex items-center justify-between text-[11px] tabular-nums">
      <span className="text-[#B6ADCA]">{label}</span>
      <span className="font-mono font-bold text-[#F5D996]">
        {val}
        {delta !== 0 && (
          <span className={`ml-1 ${delta > 0 ? 'text-[#7BE0AE]' : 'text-[#F29BA2]'}`}>
            ({delta > 0 ? `+${delta}` : delta})
          </span>
        )}
      </span>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
      {/* Left: Large Live Preview, Context Profile Selector & Stat Comparison */}
      <div className="md:col-span-5 space-y-2.5">
        <div className="rounded-xl bg-[#18132B] border border-[#D9A959]/45 p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#F0CF8E] font-semibold">
              {LIFE_STAGE_LABELS[save.lifeStage]} · {OUTFIT_CONTEXT_LABELS[activeContext]}
            </span>
            {isPreviewing && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#8EC8FF]">
                <Eye className="w-3 h-3" aria-hidden="true" />
                Vista previa
              </span>
            )}
          </div>

          {/* Non-clipped Portrait Stage with Calibrated Accessories + Visible Weapons/Shields/Armor */}
          <div className="relative h-64 w-full flex items-end justify-center bg-gradient-to-b from-[#261E45] via-[#1C1634] to-[#120E22] rounded-lg overflow-hidden border border-[#3B325E] px-4 pt-3 pb-1">
            <div className="relative h-full flex items-end justify-center">
              <img
                src={spriteSrc}
                alt="Vista previa en vivo de Nicol"
                referrerPolicy="no-referrer"
                className="h-full w-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.7)]"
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
                weaponId={shownWeaponId}
                shieldId={shownShieldId}
                armorId={shownArmorId}
                stage={save.lifeStage}
                poseKey={activePose}
              />
            </div>
          </div>

          {/* Live Stat Comparison Strip */}
          <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#141024] border border-[#30284E] px-2.5 py-1.5">
            {renderStatDelta('ATQ', previewProfile.attack, deltaAtk)}
            {renderStatDelta('DEF', previewProfile.defense, deltaDef)}
            {renderStatDelta('MAG', previewProfile.magicPower, deltaMag)}
          </div>

          {/* Pose Switcher */}
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-[#B6ADCA] font-semibold">
              Probar pose y anclajes
            </span>
            <div className="grid grid-cols-3 gap-1">
              {PREVIEW_POSES.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    audioService.playSfx('click');
                    onChangePose(p.key);
                  }}
                  className={`px-1.5 py-1 rounded text-[10px] font-medium cursor-pointer ${
                    activePose === p.key
                      ? 'bg-[#D9A959] text-[#14111F] font-bold'
                      : 'bg-[#221C3A] text-[#D0C8E2] hover:bg-[#2E264D]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Context Outfit Loadout Switcher */}
        <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#D9A959] font-semibold">
              Perfiles guardados por contexto
            </span>
            <span className="text-[10px] text-[#A89FC0]">Cambio automático</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {CONTEXT_KEYS.map((ctx) => {
              const active = activeContext === ctx;
              return (
                <button
                  key={ctx}
                  type="button"
                  onClick={() => {
                    audioService.playSfx('page');
                    setPreviewOutfitId(null);
                    setPreviewLayerId(null);
                    setPreviewGearId(null);
                    onSwitchContext(ctx);
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer truncate ${
                    active
                      ? 'bg-[#D9A959] text-[#14111F]'
                      : 'bg-[#221C3A] text-[#D0C8E2] hover:bg-[#2E264D]'
                  }`}
                >
                  {OUTFIT_CONTEXT_LABELS[ctx]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Companion Toggle (Clara Mendoza) */}
        {claraNpc && (
          <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <NpcAvatar npc={claraNpc} sizeClass="w-9 h-9" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white truncate flex items-center gap-1">
                  <Users className="w-3 h-3 text-[#D9A959]" aria-hidden="true" />
                  <span>Compañera: Clara Mendoza</span>
                </div>
                <div className="text-[10px] text-[#B6ADCA] truncate">
                  {save.activeCompanionId === 'clara'
                    ? 'Acompaña en mapa y combate'
                    : 'Exploración en solitario'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                audioService.playSfx('confirm');
                onToggleCompanion();
              }}
              className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer shrink-0 ${
                save.activeCompanionId === 'clara'
                  ? 'bg-[#2B4A3C] text-[#9EE8C0]'
                  : 'bg-[#2A2346] text-[#D8D0EA] hover:bg-[#3A3061]'
              }`}
            >
              {save.activeCompanionId === 'clara' ? 'Activa' : 'Invitar'}
            </button>
          </div>
        )}
      </div>

      {/* Right: Category Tabs & Illustrated Equipment / Outfits / Accessories */}
      <div className="md:col-span-7 space-y-3">
        {feedback && (
          <div className="rounded-lg bg-[#251E3F] border border-[#D9A959]/45 px-3 py-2 text-xs text-[#F5E6C4]">
            {feedback}
          </div>
        )}

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[#161228] p-1 rounded-lg border border-[#342C54]">
          {(
            [
              { id: 'atuendos', label: 'Atuendos', icon: Shirt },
              { id: 'armas', label: 'Armas', icon: Sword },
              { id: 'escudos', label: 'Escudos', icon: Shield },
              { id: 'armaduras', label: 'Armaduras', icon: Shield },
              { id: 'accesorios', label: 'Accesorios', icon: Layers },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = categoryTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  audioService.playSfx('click');
                  setCategoryTab(t.id);
                  setPreviewOutfitId(null);
                  setPreviewLayerId(null);
                  setPreviewGearId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  active
                    ? 'bg-[#D9A959] text-[#14111F]'
                    : 'text-[#CFC7DE] hover:text-white hover:bg-[#25203E]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Equipped Gear Quick Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#19142C] border border-[#332B52] px-3 py-1.5 text-[11px]">
          <span className="text-[#CFC7DE]">
            Perfil <strong className="text-[#F5D996]">{OUTFIT_CONTEXT_LABELS[activeContext]}</strong>:
          </span>
          <div className="flex flex-wrap items-center gap-2 text-[10px]">
            {save.equippedWeaponId && (
              <button
                type="button"
                onClick={() => onUnequipGear('weapon')}
                className="text-[#F0CF8E] hover:text-white underline cursor-pointer"
              >
                Quitar arma
              </button>
            )}
            {save.equippedShieldId && (
              <button
                type="button"
                onClick={() => onUnequipGear('shield')}
                className="text-[#7BE0AE] hover:text-white underline cursor-pointer"
              >
                Quitar escudo
              </button>
            )}
            {save.equippedArmorId && (
              <button
                type="button"
                onClick={() => onUnequipGear('armor')}
                className="text-[#8EC8FF] hover:text-white underline cursor-pointer"
              >
                Quitar armadura
              </button>
            )}
            {!save.equippedWeaponId && !save.equippedShieldId && !save.equippedArmorId && (
              <span className="text-[#8E85A8]">Sin equipo de combate activo en este perfil</span>
            )}
          </div>
        </div>

        {/* Tab Content: Base Stage Outfits */}
        {categoryTab === 'atuendos' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {OUTFITS.map((outfit) => {
              const owned = save.ownedOutfits.includes(outfit.id);
              const stageOk = outfit.allowedStages.includes(save.lifeStage);
              const equipped = save.equippedOutfitId === outfit.id;
              const isPreview = previewOutfitId === outfit.id;
              return (
                <div
                  key={outfit.id}
                  onMouseEnter={() => stageOk && setPreviewOutfitId(outfit.id)}
                  onMouseLeave={() => setPreviewOutfitId(null)}
                  className={`rounded-xl p-3 border flex flex-col justify-between gap-2 transition-colors ${
                    equipped
                      ? 'bg-[#2B224B] border-[#D9A959]'
                      : isPreview
                        ? 'bg-[#241D42] border-[#8EC8FF]'
                        : 'bg-[#19142C] border-[#332B52]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-white">{outfit.name}</div>
                    <p className="text-[11px] text-[#B6ADCA] mt-0.5 leading-snug">
                      {outfit.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {stageOk && !equipped && (
                      <button
                        type="button"
                        onClick={() => setPreviewOutfitId(isPreview ? null : outfit.id)}
                        className="text-[10px] text-[#8EC8FF] hover:underline cursor-pointer"
                      >
                        {isPreview ? 'Restaurar vista' : 'Probar vista previa'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!owned || !stageOk || equipped}
                      onClick={() => {
                        audioService.playSfx('confirm');
                        setPreviewOutfitId(null);
                        onEquipOutfit(outfit.id);
                      }}
                      className={`ml-auto px-3 py-1 rounded-lg text-[11px] font-bold ${
                        equipped
                          ? 'bg-[#2A473C] text-[#9EE8C0]'
                          : !stageOk
                            ? 'bg-[#211C36] text-[#81789B] cursor-not-allowed'
                            : !owned
                              ? 'bg-[#211C36] text-[#B6ADCA] cursor-not-allowed'
                              : 'bg-[#D9A959] text-[#14111F] hover:bg-[#E7BC72] cursor-pointer'
                      }`}
                    >
                      {equipped ? 'Puesto' : !stageOk ? 'Otra etapa' : !owned ? 'Boutique' : 'Equipar'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab Content: Weapons / Shields / Armor with Illustrated Icons & Live Preview */}
        {(categoryTab === 'armas' || categoryTab === 'escudos' || categoryTab === 'armaduras') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {gearByTab(
              categoryTab === 'armas' ? 'arma' : categoryTab === 'escudos' ? 'escudo' : 'equipo',
            ).map((item) => {
              const owned = hasItemInInventory(item.id);
              const stageOk = item.allowedStages.includes(save.lifeStage);
              const equipped =
                save.equippedWeaponId === item.id ||
                save.equippedShieldId === item.id ||
                save.equippedArmorId === item.id;
              const isPreview = previewGearId === item.id;
              const slotKind: EquipmentSlotKind =
                item.category === 'arma'
                  ? 'weapon'
                  : item.category === 'escudo'
                    ? 'shield'
                    : 'armor';

              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setPreviewGearId(item.id)}
                  onMouseLeave={() => setPreviewGearId(null)}
                  className={`rounded-xl p-3 border flex flex-col justify-between gap-2 transition-colors ${
                    equipped
                      ? 'bg-[#2B224B] border-[#D9A959]'
                      : isPreview
                        ? 'bg-[#241D42] border-[#8EC8FF]'
                        : 'bg-[#19142C] border-[#332B52]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <ItemIcon item={item} sizeClass="w-11 h-11" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white leading-snug">{item.name}</div>
                      <p className="text-[11px] text-[#BFB6D4] mt-0.5 leading-snug">
                        {item.description}
                      </p>
                      <div className="flex flex-wrap gap-2 text-[10px] font-mono text-[#F0CF8E] mt-1">
                        {item.attackBonus ? <span>ATQ +{item.attackBonus}</span> : null}
                        {item.defenseBonus ? <span>DEF +{item.defenseBonus}</span> : null}
                        {item.magicBonus ? <span>MAG +{item.magicBonus}</span> : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewGearId(isPreview ? null : item.id)}
                      className="text-[10px] text-[#8EC8FF] hover:underline cursor-pointer"
                    >
                      {isPreview ? 'Ocultar prueba' : 'Vista previa'}
                    </button>

                    {equipped ? (
                      <button
                        type="button"
                        onClick={() => {
                          audioService.playSfx('cancel');
                          onUnequipGear(slotKind);
                        }}
                        className="px-3 py-1 rounded-lg bg-[#3A2D5C] text-[11px] font-bold text-[#F5D996] hover:bg-[#4C3B78] cursor-pointer"
                      >
                        Quitar
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!owned || !stageOk}
                        onClick={() => {
                          audioService.playSfx('confirm');
                          setPreviewGearId(null);
                          onEquipGear(item.id);
                        }}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold ${
                          !owned
                            ? 'bg-[#211C36] text-[#8E85A8] cursor-not-allowed'
                            : !stageOk
                              ? 'bg-[#211C36] text-[#E09B3E] cursor-not-allowed'
                              : 'bg-[#D9A959] text-[#14111F] hover:bg-[#E7BC72] cursor-pointer'
                        }`}
                      >
                        {!owned ? 'Armería' : !stageOk ? 'Otra etapa' : 'Equipar'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab Content: Modular Accessories with Calibrated Pose/Stage Anchors */}
        {categoryTab === 'accesorios' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {WARDROBE_LAYERS.map((layer) => {
              const owned = save.wardrobeLayers.ownedLayerIds.includes(layer.id);
              const equipped = save.wardrobeLayers.equipped[layer.slot] === layer.id;
              const compat = checkWardrobeLayerCompatibility(save, layer.id, activePose);
              const isPreview = previewLayerId === layer.id;
              return (
                <div
                  key={layer.id}
                  onMouseEnter={() => compat.compatible && setPreviewLayerId(layer.id)}
                  onMouseLeave={() => setPreviewLayerId(null)}
                  className={`rounded-xl p-2.5 border flex flex-col justify-between gap-2 transition-colors ${
                    equipped
                      ? 'bg-[#2B224B] border-[#D9A959]'
                      : isPreview
                        ? 'bg-[#241D42] border-[#8EC8FF]'
                        : 'bg-[#19142C] border-[#332B52]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <ItemIcon
                      item={{
                        id: layer.id,
                        name: layer.name,
                        iconPath: layer.iconPath,
                        rarity: 'poco_comun',
                      }}
                      sizeClass="w-10 h-10"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-white truncate">{layer.name}</span>
                        <span className="text-[10px] font-mono text-[#B6ADCA] shrink-0">
                          {layer.anchorId}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#BEB5D4] leading-snug">{layer.description}</p>
                      {!compat.compatible && (
                        <p className="text-[10px] text-[#E8A468] flex items-center gap-1 pt-0.5">
                          <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{compat.reason}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {compat.compatible ? (
                      <button
                        type="button"
                        onClick={() => setPreviewLayerId(isPreview ? null : layer.id)}
                        className="text-[10px] text-[#8EC8FF] hover:underline cursor-pointer"
                      >
                        {isPreview ? 'Ocultar prueba' : 'Vista previa'}
                      </button>
                    ) : (
                      <span className="text-[10px] text-[#A89FC0]">Pose protegida</span>
                    )}

                    {equipped ? (
                      <button
                        type="button"
                        onClick={() => {
                          audioService.playSfx('cancel');
                          onUnequipLayer(layer.slot);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#3A2D5C] text-[11px] font-bold text-[#F5D996] hover:bg-[#4C3B78] cursor-pointer inline-flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Quitar</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!owned}
                        onClick={() => {
                          audioService.playSfx(compat.compatible ? 'confirm' : 'alert');
                          setPreviewLayerId(null);
                          onEquipLayer(layer.id);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                          !owned
                            ? 'bg-[#211C36] text-[#7D7496] cursor-not-allowed'
                            : compat.compatible
                              ? 'bg-[#D9A959] text-[#14111F] hover:bg-[#E7BC72] cursor-pointer'
                              : 'bg-[#2F254A] border border-[#E09B3E]/50 text-[#F2C382] cursor-pointer'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>{!owned ? 'Boutique' : compat.compatible ? 'Equipar' : 'Verificar'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
