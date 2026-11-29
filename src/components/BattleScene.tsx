import { useEffect, useRef, useState } from 'react';
import {
  Flag,
  Flame,
  Heart,
  Shield,
  Sparkles,
  Sword,
  X,
} from 'lucide-react';
import { BACKGROUND_SCENES } from '../config/gameConstants';
import { getItemById } from '../data/items';
import { getWardrobeLayerById } from '../data/wardrobeLayers';
import type { BattleActionType } from '../engine/adventureEngine';
import { checkWardrobeLayerCompatibility } from '../engine/economyEngine';
import { resolveNicolSprite } from '../engine/statEngine';
import type { AdventureRegion, BattleState, GameSave, WardrobeLayerSlot } from '../types/game';
import { ItemIcon } from './ItemIcon';
import { EquipmentOverlaySvg, WardrobeOverlaySvg } from './WardrobeOverlaySvg';

interface BattleSceneProps {
  save: GameSave;
  region: AdventureRegion;
  battle: BattleState;
  onAction: (action: BattleActionType, itemId?: string) => void;
  onReturnToMap: () => void;
}

const HEAL_ITEM_IDS = [
  'merienda_frutas',
  'infusion_lavanda',
  'tonico_herbal',
  'elixir_luciernaga',
  'pastel_cerezo',
];

export function BattleScene({
  save,
  region,
  battle,
  onAction,
  onReturnToMap,
}: BattleSceneProps) {
  const [showItemTray, setShowItemTray] = useState(false);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [battle.logs.length]);

  const bg = BACKGROUND_SCENES[region.backgroundId] ?? BACKGROUND_SCENES.bosque_luciernagas;
  const spriteSrc = resolveNicolSprite(save, 'saludo');

  const activeLayers = (['neck', 'badge', 'head'] as WardrobeLayerSlot[])
    .map((slot) => getWardrobeLayerById(save.wardrobeLayers.equipped[slot]))
    .filter((layer): layer is NonNullable<typeof layer> => {
      if (!layer) return false;
      return checkWardrobeLayerCompatibility(save, layer.id, 'saludo').compatible;
    });

  const usableHealItems = save.inventory
    .filter((e) => e.quantity > 0 && HEAL_ITEM_IDS.includes(e.itemId))
    .map((e) => ({ entry: e, item: getItemById(e.itemId) }))
    .filter((x): x is { entry: { itemId: string; quantity: number }; item: NonNullable<ReturnType<typeof getItemById>> } =>
      Boolean(x.item),
    );

  const dropItem = battle.enemy.dropItemId ? getItemById(battle.enemy.dropItemId) : undefined;

  const nicolAnimClass =
    battle.lastActionAnim === 'nicol_attack' || battle.lastActionAnim === 'nicol_skill'
      ? 'anim-battle-lunge'
      : battle.lastActionAnim === 'nicol_magic'
        ? 'anim-battle-magic'
        : battle.lastActionAnim === 'enemy_hit'
          ? 'anim-battle-hit'
          : 'nicol-idle';

  const enemyAnimClass =
    battle.lastDamageToEnemy && battle.lastDamageToEnemy > 0 ? 'anim-battle-hit' : 'nicol-idle';

  const turnOrder = battle.ally
    ? ['Nicol', battle.ally.name.split(' ')[0], battle.enemy.name]
    : ['Nicol', battle.enemy.name];

  return (
    <div className="relative rounded-xl overflow-hidden border-2 border-[#D9A959]/60 bg-[#120E22] flex flex-col justify-between min-h-[245px] md:min-h-[380px]">
      {/* Full-bleed Anime Region Battle Backdrop */}
      <img
        src={bg.file}
        alt={`Arena de combate en ${region.name}`}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0E0B1C]/80 via-[#120E24]/30 to-[#0C0918]/95 pointer-events-none" />

      {/* Top Combat HUD: Turn Order & HP/MP Bars */}
      <div className="relative z-10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#D9A959]/25 bg-[#120E22]/75">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="font-display font-bold text-[#F5D996]">
            Turno {battle.turn}
          </span>
          <span className="text-[#8E85A8]" aria-hidden="true">·</span>
          <span className="text-[#D8D0EA] truncate">
            Orden: <strong className="text-white">{turnOrder.join(' → ')}</strong>
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="text-[#7BE0AE] font-semibold">Nicol PV</span>
            <div className="w-20 h-2 rounded-full bg-[#0A0814] overflow-hidden border border-[#2C473C]">
              <div
                className="h-full bg-[#4CAF82] transition-all duration-300"
                style={{ width: `${Math.max(0, (battle.nicolHp / battle.nicolMaxHp) * 100)}%` }}
              />
            </div>
            <span className="font-mono text-[#7BE0AE]">{battle.nicolHp}/{battle.nicolMaxHp}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#8EC8FF] font-semibold">PM</span>
            <div className="w-14 h-2 rounded-full bg-[#0A0814] overflow-hidden border border-[#293F5E]">
              <div
                className="h-full bg-[#5BA9D6] transition-all duration-300"
                style={{ width: `${Math.max(0, (battle.nicolMp / battle.nicolMaxMp) * 100)}%` }}
              />
            </div>
            <span className="font-mono text-[#8EC8FF]">{battle.nicolMp}/{battle.nicolMaxMp}</span>
          </div>
        </div>
      </div>

      {/* Center Side-by-Side Anime Battle Arena (Golden Sun Composition) */}
      <div className="relative z-10 flex-1 grid grid-cols-2 items-end gap-2 px-4 py-2 sm:py-3 min-h-[135px] sm:min-h-[200px]">
        {/* Left: Nicol + Ally Companion */}
        <div className="relative flex items-end justify-center gap-2 h-full">
          {/* Glowing arena ground pad */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-8 rounded-full bg-[#4CAF82]/20 blur-md pointer-events-none" />

          {/* Companion Clara Portrait Card */}
          {battle.ally && (
            <div className="relative z-10 mb-2 flex flex-col items-center gap-1 bg-[#18132B]/90 border border-[#5BA9D6]/55 rounded-xl p-1.5 shadow-lg">
              <img
                src={battle.ally.portraitSrc}
                alt={battle.ally.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg object-cover object-top border border-[#F5D996]/50"
              />
              <span className="text-[10px] font-bold text-[#F5D996] truncate max-w-[68px]">
                {battle.ally.name.split(' ')[0]}
              </span>
              <span className="text-[9px] text-[#7BE0AE]">Apoyo</span>
            </div>
          )}

          {/* Nicol Full Sprite + Equipped Gear */}
          <div
            key={`nicol_${battle.turn}_${battle.lastActionAnim}`}
            className={`relative h-44 sm:h-52 flex items-end justify-center ${nicolAnimClass}`}
          >
            <img
              src={spriteSrc}
              alt="Nicol en combate"
              referrerPolicy="no-referrer"
              className="h-full w-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.8)]"
            />
            {activeLayers.map((layer) => (
              <WardrobeOverlaySvg
                key={layer.id}
                layer={layer}
                poseKey="saludo"
                stage={save.lifeStage}
              />
            ))}
            <EquipmentOverlaySvg
              weaponId={save.equippedWeaponId}
              shieldId={save.equippedShieldId}
              armorId={save.equippedArmorId}
              stage={save.lifeStage}
              poseKey="saludo"
            />

            {/* Floating Damage / Heal Popups on Nicol */}
            {battle.lastDamageToNicol && battle.lastDamageToNicol > 0 ? (
              <span
                key={`dmg_n_${battle.turn}`}
                className="absolute top-4 left-1/2 font-mono text-lg font-black text-[#FF6B7A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] anim-damage-float pointer-events-none"
              >
                -{battle.lastDamageToNicol}
              </span>
            ) : null}
            {battle.lastHealToNicol && battle.lastHealToNicol > 0 ? (
              <span
                key={`heal_n_${battle.turn}`}
                className="absolute top-0 left-1/2 font-mono text-base font-black text-[#7BE0AE] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] anim-damage-float pointer-events-none"
              >
                +{battle.lastHealToNicol} PV
              </span>
            ) : null}
          </div>
        </div>

        {/* Right: Large Illustrated Anime Enemy / Boss */}
        <div className="relative flex flex-col items-center justify-end h-full">
          <div
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-52 h-9 rounded-full blur-md pointer-events-none"
            style={{ backgroundColor: `${battle.enemy.accentColor}35` }}
          />

          {/* Enemy Nameplate & HP Gauge */}
          <div className="w-full max-w-[230px] rounded-lg bg-[#161128]/90 border border-[#D9A959]/45 px-2.5 py-1.5 mb-1.5 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs sm:text-sm font-bold text-white truncate">
                {battle.enemy.name}
              </span>
              {battle.enemy.isBoss && (
                <span className="text-[10px] font-bold text-[#F5D996] shrink-0">JEFE</span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1 tabular-nums">
              <div className="flex-1 h-2 rounded-full bg-[#0A0814] overflow-hidden">
                <div
                  className="h-full bg-[#E06C75] transition-all duration-300"
                  style={{ width: `${Math.max(0, (battle.enemyHp / battle.enemyMaxHp) * 100)}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-[#F5A3A3]">
                {battle.enemyHp}/{battle.enemyMaxHp}
              </span>
            </div>
          </div>

          <div
            key={`enemy_${battle.turn}_${battle.lastDamageToEnemy}`}
            className={`relative h-40 sm:h-48 flex items-end justify-center ${
              battle.status === 'victory' ? 'opacity-25 scale-90 transition-all duration-500' : enemyAnimClass
            }`}
          >
            <img
              src={battle.enemy.battleSpriteSrc}
              alt={battle.enemy.name}
              referrerPolicy="no-referrer"
              className="h-full w-auto object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.85)]"
            />
            {battle.lastDamageToEnemy && battle.lastDamageToEnemy > 0 ? (
              <span
                key={`dmg_e_${battle.turn}`}
                className="absolute top-3 left-1/2 font-mono text-xl font-black text-[#FDE047] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] anim-damage-float pointer-events-none"
              >
                -{battle.lastDamageToEnemy}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Item Picker Tray Overlay (when player taps "Objeto") */}
      {showItemTray && battle.status === 'active' && (
        <div className="relative z-20 mx-3 mb-2 rounded-xl bg-[#1A1430]/98 border border-[#D9A959]/60 p-2.5 space-y-2 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#F5D996]">
              Elegir objeto curativo del inventario
            </span>
            <button
              type="button"
              onClick={() => setShowItemTray(false)}
              className="p-1 rounded hover:bg-[#2F2650] text-[#D8D0EA] cursor-pointer"
              aria-label="Cerrar selector de objetos"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {usableHealItems.length === 0 ? (
            <p className="text-xs text-[#C2B9D6]">
              No llevas meriendas ni tónicos curativos disponibles en la mochila.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {usableHealItems.map(({ entry, item }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setShowItemTray(false);
                    onAction('item', item.id);
                  }}
                  className="flex items-center gap-2 rounded-lg bg-[#241D40] border border-[#443A6E] p-1.5 hover:border-[#D9A959] text-left cursor-pointer"
                >
                  <ItemIcon item={item} sizeClass="w-9 h-9" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-white truncate">{item.name}</div>
                    <div className="text-[10px] text-[#7BE0AE]">x{entry.quantity} · Recuperar PV</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom Command Deck & Narration Log */}
      <div className="relative z-10 border-t border-[#D9A959]/30 bg-[#120E22]/95 p-2.5 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
        {/* Battle Log */}
        <div
          ref={logContainerRef}
          className="md:col-span-5 rounded-lg bg-[#0D0A19] border border-[#322A52] px-2.5 py-1.5 h-20 overflow-y-auto space-y-0.5 text-[11px] leading-snug"
        >
          {battle.logs.slice(-6).map((entry, idx) => (
            <p
              key={idx}
              className={
                entry.actor === 'nicol'
                  ? 'text-[#F5D996]'
                  : entry.actor === 'ally'
                    ? 'text-[#8EC8FF]'
                    : entry.actor === 'enemy'
                      ? 'text-[#F29BA2]'
                      : 'text-[#C6E8D5]'
              }
            >
              {entry.text}
            </p>
          ))}
        </div>

        {/* Action Buttons OR Battle Outcome Banner */}
        <div className="md:col-span-7">
          {battle.status === 'active' ? (
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onAction('attack')}
                className="py-2 px-2 rounded-lg bg-[#D9A959] text-[#14111F] text-xs font-bold hover:bg-[#E7BC72] cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Sword className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Atacar</span>
              </button>
              <button
                type="button"
                onClick={() => onAction('defend')}
                className="py-2 px-2 rounded-lg bg-[#262044] border border-[#493E78] text-xs font-semibold text-white hover:border-[#D9A959] cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Shield className="w-3.5 h-3.5 text-[#7CC4F2]" aria-hidden="true" />
                <span>Defender</span>
              </button>
              <button
                type="button"
                disabled={battle.nicolMp < 6}
                onClick={() => onAction('skill')}
                className="py-2 px-2 rounded-lg bg-[#262044] border border-[#493E78] text-xs font-semibold text-white hover:border-[#D9A959] disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Flame className="w-3.5 h-3.5 text-[#F0A354]" aria-hidden="true" />
                <span>Habilidad</span>
              </button>
              <button
                type="button"
                disabled={battle.nicolMp < 8}
                onClick={() => onAction('magic')}
                className="py-2 px-2 rounded-lg bg-[#262044] border border-[#493E78] text-xs font-semibold text-white hover:border-[#D9A959] disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#C8A6FF]" aria-hidden="true" />
                <span>Magia</span>
              </button>
              <button
                type="button"
                onClick={() => setShowItemTray((v) => !v)}
                className="py-2 px-2 rounded-lg bg-[#262044] border border-[#493E78] text-xs font-semibold text-white hover:border-[#D9A959] cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Heart className="w-3.5 h-3.5 text-[#7BE0AE]" aria-hidden="true" />
                <span>Objeto ({usableHealItems.length})</span>
              </button>
              <button
                type="button"
                onClick={() => onAction('escape')}
                className="py-2 px-2 rounded-lg bg-[#34223B] border border-[#6E4466] text-xs font-semibold text-[#F4D0D8] hover:border-[#E08A9B] cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Escapar</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1C1634] border border-[#D9A959]/45 px-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {battle.status === 'victory' && dropItem && (
                  <ItemIcon item={dropItem} sizeClass="w-10 h-10" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#F5D996]">
                    {battle.status === 'victory'
                      ? `¡Victoria! +${battle.enemy.goldReward} monedas`
                      : battle.status === 'escaped'
                        ? 'Retirada táctica completada'
                        : 'Nicol regresa al campamento inicial'}
                  </div>
                  <div className="text-[11px] text-[#CFC7DE] truncate">
                    {battle.status === 'victory'
                      ? `${battle.enemy.expNote}${dropItem ? ` · +1 ${dropItem.name}` : ''}`
                      : 'El estado del mapa, cofres y niebla se conservan intactos.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onReturnToMap}
                className="px-4 py-2 rounded-lg bg-[#D9A959] text-[#14111F] text-xs font-bold hover:bg-[#E7BC72] cursor-pointer shrink-0"
              >
                Volver al mapa
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
