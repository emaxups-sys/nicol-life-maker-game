import {
  getTopDownEquipmentAnchors,
  getWalkSheetBackgroundPosition,
  NICOL_WALK_SHEET,
} from '../engine/walkAnimation';
import type {
  AdventureRegion,
  Direction,
  EnemyDefinition,
  TopDownTerrain,
  WorldEnemyState,
} from '../types/game';

interface TileProps {
  terrain: TopDownTerrain;
  palette: AdventureRegion['biomePalette'];
  r: number;
  c: number;
  openedChest?: boolean;
  collectedHerb?: boolean;
}

/**
 * Painterly anime-fantasy top-down tile graphic (non-pixel-art, Golden Sun / storybook clarity).
 */
export function TerrainTileGraphic({
  terrain,
  palette,
  r,
  c,
  openedChest,
  collectedHerb,
}: TileProps) {
  const checker = (r + c) % 2 === 0;
  const baseFill =
    terrain === 'dirt' || terrain === 'stone' || terrain === 'bridge'
      ? palette.path
      : terrain === 'water'
        ? palette.water
        : checker
          ? palette.groundA
          : palette.groundB;

  return (
    <svg
      viewBox="0 0 48 48"
      className="w-full h-full block select-none"
      aria-hidden="true"
    >
      {/* Base Ground */}
      <rect x="0" y="0" width="48" height="48" fill={baseFill} />

      {/* Subtle grass / ground brushwork */}
      {(terrain === 'grass' || terrain === 'herb' || terrain === 'chest' || terrain === 'camp') && (
        <g opacity="0.28">
          <path d="M8 14 Q10 10 12 14" stroke="#F4FCEB" strokeWidth="1.5" fill="none" />
          <path d="M34 32 Q36 28 38 32" stroke="#1E3A24" strokeWidth="1.5" fill="none" />
          {checker && <circle cx="14" cy="36" r="1.4" fill="#FFF2B8" />}
        </g>
      )}

      {terrain === 'dirt' && (
        <g opacity="0.35">
          <ellipse cx="14" cy="18" rx="6" ry="3" fill="#8C6B42" />
          <ellipse cx="34" cy="32" rx="7" ry="3.2" fill="#E8D2AA" />
        </g>
      )}

      {terrain === 'stone' && (
        <g opacity="0.45" stroke="#6B6254" strokeWidth="1.2" fill="none">
          <rect x="4" y="4" width="18" height="18" rx="3" />
          <rect x="26" y="4" width="18" height="18" rx="3" />
          <rect x="4" y="26" width="18" height="18" rx="3" />
          <rect x="26" y="26" width="18" height="18" rx="3" />
        </g>
      )}

      {terrain === 'sand' && (
        <g opacity="0.35" stroke="#9B733C" strokeWidth="1.4" fill="none">
          <path d="M6 16 Q18 12 30 16 T44 16" />
          <path d="M4 34 Q16 30 28 34 T44 34" />
        </g>
      )}

      {terrain === 'snow' && (
        <g opacity="0.55">
          <circle cx="12" cy="14" r="2" fill="#FFFFFF" />
          <circle cx="34" cy="28" r="2.2" fill="#FFFFFF" />
          <path d="M22 10 L22 16 M19 13 L25 13" stroke="#E0F2FE" strokeWidth="1.3" />
        </g>
      )}

      {terrain === 'water' && (
        <g>
          <rect x="0" y="0" width="48" height="48" fill={palette.water} />
          <path
            d="M4 15 Q12 11 20 15 T36 15 T46 15"
            fill="none"
            stroke="#BAE6FD"
            strokeOpacity="0.48"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M2 33 Q10 29 18 33 T34 33 T46 33"
            fill="none"
            stroke="#E0F2FE"
            strokeOpacity="0.38"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      )}

      {terrain === 'bridge' && (
        <g>
          <rect x="0" y="0" width="48" height="48" fill={palette.water} />
          <rect x="2" y="6" width="44" height="36" rx="2" fill="#9A683B" stroke="#533219" strokeWidth="2" />
          <line x1="12" y1="7" x2="12" y2="41" stroke="#6E4422" strokeWidth="1.5" />
          <line x1="24" y1="7" x2="24" y2="41" stroke="#6E4422" strokeWidth="1.5" />
          <line x1="36" y1="7" x2="36" y2="41" stroke="#6E4422" strokeWidth="1.5" />
          <rect x="2" y="5" width="44" height="4" fill="#C28D59" />
          <rect x="2" y="39" width="44" height="4" fill="#C28D59" />
        </g>
      )}

      {terrain === 'tree' && (
        <g>
          <ellipse cx="24" cy="40" rx="15" ry="6" fill="rgba(0,0,0,0.28)" />
          <rect x="20" y="28" width="8" height="12" rx="2" fill="#6D4527" stroke="#3D2211" strokeWidth="1.5" />
          <circle cx="24" cy="21" r="16" fill={palette.foliage} stroke="#173320" strokeWidth="2" />
          <circle cx="18" cy="16" r="8" fill={palette.accent} fillOpacity="0.28" />
          <circle cx="29" cy="18" r="6" fill="#FFFFFF" fillOpacity="0.12" />
        </g>
      )}

      {(terrain === 'rock' || terrain === 'cliff') && (
        <g>
          <ellipse cx="24" cy="40" rx="17" ry="6" fill="rgba(0,0,0,0.3)" />
          <polygon
            points="6,36 12,12 25,8 39,14 43,36 28,42"
            fill={palette.rock}
            stroke="#272D38"
            strokeWidth="2"
          />
          <polygon points="14,15 24,11 33,16 24,24" fill="#FFFFFF" fillOpacity="0.2" />
        </g>
      )}

      {terrain === 'ruins' && (
        <g>
          <ellipse cx="24" cy="40" rx="16" ry="5.5" fill="rgba(0,0,0,0.3)" />
          <rect x="11" y="12" width="10" height="28" rx="2" fill="#B8AA96" stroke="#4F453B" strokeWidth="1.8" />
          <rect x="27" y="18" width="10" height="22" rx="2" fill="#A69884" stroke="#4F453B" strokeWidth="1.8" />
          <rect x="8" y="8" width="32" height="7" rx="2" fill="#CFC2AD" stroke="#4F453B" strokeWidth="1.8" />
        </g>
      )}

      {terrain === 'chest' && (
        <g>
          <ellipse cx="24" cy="39" rx="14" ry="5" fill="rgba(0,0,0,0.28)" />
          <rect
            x="10"
            y={openedChest ? 22 : 16}
            width="28"
            height={openedChest ? 16 : 21}
            rx="4"
            fill={openedChest ? '#5B4534' : '#9E6128'}
            stroke="#3B210C"
            strokeWidth="2"
          />
          {!openedChest && (
            <>
              <rect x="10" y="23" width="28" height="4" fill="#F2C14E" />
              <rect x="21" y="21" width="6" height="8" rx="1.5" fill="#FFF0B8" stroke="#7A4F12" strokeWidth="1.2" />
            </>
          )}
        </g>
      )}

      {terrain === 'herb' && !collectedHerb && (
        <g>
          <ellipse cx="24" cy="38" rx="12" ry="4.5" fill="rgba(0,0,0,0.22)" />
          <path d="M24 36 C16 26, 12 20, 18 14 C22 18, 24 24, 24 36 Z" fill="#4FD18B" stroke="#1E5C3A" strokeWidth="1.5" />
          <path d="M24 36 C32 26, 36 20, 30 14 C26 18, 24 24, 24 36 Z" fill="#68E0A0" stroke="#1E5C3A" strokeWidth="1.5" />
          <circle cx="24" cy="14" r="4" fill="#C4B5FD" stroke="#5B3B9E" strokeWidth="1.2" />
          <circle cx="17" cy="20" r="2.5" fill="#F9A8D4" />
          <circle cx="31" cy="20" r="2.5" fill="#FDE68A" />
        </g>
      )}

      {terrain === 'camp' && (
        <g>
          <ellipse cx="24" cy="36" rx="16" ry="7" fill="rgba(249,168,77,0.28)" />
          <line x1="14" y1="36" x2="34" y2="28" stroke="#6B3E21" strokeWidth="4" strokeLinecap="round" />
          <line x1="14" y1="28" x2="34" y2="36" stroke="#6B3E21" strokeWidth="4" strokeLinecap="round" />
          <path d="M24 10 C32 20, 32 30, 24 34 C16 30, 16 20, 24 10 Z" fill="#F97316" />
          <path d="M24 17 C28 23, 28 29, 24 32 C20 29, 20 23, 24 17 Z" fill="#FDE047" />
        </g>
      )}

      {terrain === 'exit' && (
        <g>
          <circle cx="24" cy="24" r="17" fill="#7C3AED" fillOpacity="0.28" stroke="#E9D5FF" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="24" cy="24" r="10" fill="#F5D996" fillOpacity="0.45" />
          <polygon points="24,14 27,22 35,24 27,26 24,34 21,26 13,24 21,22" fill="#FFF7D6" />
        </g>
      )}
    </svg>
  );
}

export interface NicolTopDownSpriteProps {
  facing: Direction;
  frameIndex: number;
  isWalking: boolean;
  equippedWeaponId?: string | null;
  equippedShieldId?: string | null;
  equippedArmorId?: string | null;
  equippedHeadLayerId?: string | null;
  equippedNeckLayerId?: string | null;
  equippedBadgeLayerId?: string | null;
}

/**
 * Calibrated micro-overlays anchored strictly to Nicol's 256x256 top-down walk frames.
 * - Integrates natively with the spritesheet's adventurer tunic and emerald wooden staff.
 * - Never draws floating objects; hides overlays cleanly on incompatible angles (e.g. back view).
 */
function TopDownEquipmentLayer({
  layerPass,
  facing,
  frameIndex,
  equippedWeaponId,
  equippedShieldId,
  equippedArmorId,
  equippedHeadLayerId,
  equippedNeckLayerId,
  equippedBadgeLayerId,
}: {
  layerPass: 'back' | 'front';
  facing: Direction;
  frameIndex: number;
  equippedWeaponId?: string | null;
  equippedShieldId?: string | null;
  equippedArmorId?: string | null;
  equippedHeadLayerId?: string | null;
  equippedNeckLayerId?: string | null;
  equippedBadgeLayerId?: string | null;
}) {
  const anchors = getTopDownEquipmentAnchors(facing, frameIndex);

  const renderShield =
    Boolean(equippedShieldId) &&
    anchors.shield.compatible &&
    anchors.shield.zOrder === layerPass;

  const renderStaffAura =
    layerPass === 'front' &&
    anchors.staffOrb.compatible &&
    (equippedWeaponId === 'baston_roble' ||
      equippedWeaponId === 'vara_cristal_alba' ||
      equippedWeaponId === 'espada_entrenamiento');

  const renderHead =
    layerPass === 'front' &&
    anchors.headAccessory.compatible &&
    (equippedHeadLayerId === 'layer_corona_flores' ||
      equippedHeadLayerId === 'layer_lazo_dorado');

  const renderNeck =
    layerPass === 'front' &&
    anchors.neckAccessory.compatible &&
    (equippedNeckLayerId === 'layer_bufanda_otono' ||
      equippedNeckLayerId === 'layer_colgante_alba');

  const renderGlasses =
    layerPass === 'front' &&
    anchors.glasses.compatible &&
    equippedBadgeLayerId === 'layer_gafas_estudio';

  const renderSilverArmor =
    layerPass === 'front' &&
    anchors.chestArmor.compatible &&
    equippedArmorId === 'peto_escudo_plata';

  if (
    !renderShield &&
    !renderStaffAura &&
    !renderHead &&
    !renderNeck &&
    !renderGlasses &&
    !renderSilverArmor
  ) {
    return null;
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      aria-hidden="true"
    >
      {/* Equipped Staff / Weapon Crystal Resonance anchored right onto the spritesheet's staff orb */}
      {renderStaffAura && (
        <g
          transform={`translate(${anchors.staffOrb.xPct}, ${anchors.staffOrb.yPct}) scale(${anchors.staffOrb.scale})`}
        >
          <circle
            cx="0"
            cy="0"
            r={equippedWeaponId === 'vara_cristal_alba' ? 6.5 : 5.2}
            fill={
              equippedWeaponId === 'vara_cristal_alba'
                ? 'rgba(125, 211, 252, 0.55)'
                : equippedWeaponId === 'espada_entrenamiento'
                  ? 'rgba(253, 224, 71, 0.5)'
                  : 'rgba(110, 231, 183, 0.45)'
            }
          />
          <circle
            cx="0"
            cy="0"
            r="2.4"
            fill={equippedWeaponId === 'vara_cristal_alba' ? '#E0F2FE' : '#ECFDF5'}
            opacity="0.88"
          />
        </g>
      )}

      {/* Equipped Shield anchored strictly at off-hand with proper z-order */}
      {renderShield && (
        <g
          transform={`translate(${anchors.shield.xPct}, ${anchors.shield.yPct}) scale(${anchors.shield.scale})`}
        >
          {equippedShieldId === 'escudo_aurora' ? (
            <g>
              <path
                d="M-8 -9 L8 -9 L9 2 C9 9, 0 13, 0 13 C0 13, -9 9, -9 2 Z"
                fill="#4F79C7"
                stroke="#F5D996"
                strokeWidth="2"
              />
              <polygon points="0,-5 2,0 7,1 2,3 0,8 -2,3 -7,1 -2,0" fill="#FFF7D6" />
            </g>
          ) : (
            <g>
              <path
                d="M-7.5 -8.5 L7.5 -8.5 L8.5 1.5 C8.5 8, 0 12, 0 12 C0 12, -8.5 8, -8.5 1.5 Z"
                fill="#9A6232"
                stroke="#4A2B12"
                strokeWidth="1.9"
              />
              <path
                d="M-5.5 -6 L5.5 -6 L6 1 C6 5.8, 0 9, 0 9 C0 9, -6 5.8, -6 1 Z"
                fill="#B87A43"
                stroke="#E5B769"
                strokeWidth="1.2"
              />
              <circle cx="0" cy="1" r="2.2" fill="#F5D996" />
            </g>
          )}
        </g>
      )}

      {/* Silver Chestplate Clasp Emblem (Capa Viajera is already represented natively by the green tunic) */}
      {renderSilverArmor && (
        <g
          transform={`translate(${anchors.chestArmor.xPct}, ${anchors.chestArmor.yPct}) scale(${anchors.chestArmor.scale})`}
        >
          <path
            d="M-11 -3 L11 -3 L8 6 L0 9 L-8 6 Z"
            fill="#E2E8F0"
            fillOpacity="0.88"
            stroke="#64748B"
            strokeWidth="1.4"
          />
          <circle cx="0" cy="2" r="2.3" fill="#60A5FA" />
        </g>
      )}

      {/* Compatible Neck / Scarf / Pendant Layer (only front/side angles) */}
      {renderNeck && (
        <g
          transform={`translate(${anchors.neckAccessory.xPct}, ${anchors.neckAccessory.yPct}) scale(${anchors.neckAccessory.scale})`}
        >
          {equippedNeckLayerId === 'layer_bufanda_otono' ? (
            <path
              d="M-11 -3 Q0 3 11 -3 L9 3 Q0 8 -9 3 Z"
              fill="#C85A4B"
              stroke="#6B2219"
              strokeWidth="1.3"
            />
          ) : (
            <g>
              <circle cx="0" cy="3" r="3" fill="#FDE047" stroke="#92400E" strokeWidth="1.1" />
            </g>
          )}
        </g>
      )}

      {/* Compatible Study Glasses (front/side only — never rendered on back view) */}
      {renderGlasses && (
        <g
          transform={`translate(${anchors.glasses.xPct}, ${anchors.glasses.yPct}) scale(${anchors.glasses.scale})`}
        >
          <rect
            x="-10"
            y="-3"
            width="8.5"
            height="5.5"
            rx="2"
            fill="rgba(224,242,254,0.28)"
            stroke="#1F162A"
            strokeWidth="1.4"
          />
          <rect
            x="1.5"
            y="-3"
            width="8.5"
            height="5.5"
            rx="2"
            fill="rgba(224,242,254,0.28)"
            stroke="#1F162A"
            strokeWidth="1.4"
          />
          <line x1="-1.5" y1="-0.3" x2="1.5" y2="-0.3" stroke="#1F162A" strokeWidth="1.3" />
        </g>
      )}

      {/* Compatible Head Accessory (Flower Crown / Golden Bow anchored cleanly on hair crown) */}
      {renderHead && (
        <g
          transform={`translate(${anchors.headAccessory.xPct}, ${anchors.headAccessory.yPct}) scale(${anchors.headAccessory.scale})`}
        >
          {equippedHeadLayerId === 'layer_corona_flores' ? (
            <g>
              <path
                d="M-13 2 Q0 -5 13 2"
                fill="none"
                stroke="#4D8B55"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="-9" cy="0" r="2.8" fill="#F472B6" />
              <circle cx="0" cy="-2.2" r="3.2" fill="#FDE047" />
              <circle cx="9" cy="0" r="2.8" fill="#C4B5FD" />
            </g>
          ) : (
            <g>
              <path
                d="M0 0 L-9 -4 L-7 3 Z M0 0 L9 -4 L7 3 Z"
                fill="#F0C15A"
                stroke="#7A4F12"
                strokeWidth="1.2"
              />
              <circle cx="0" cy="0" r="2.2" fill="#FFF3C4" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

/**
 * 24-frame animated top-down sprite for Nicol using the 6x4 transparent PNG spritesheet
 * (1536x1024, 256x256 per cell, foot-baseline aligned, zero head/hair/staff/shoe clipping).
 */
export function NicolTopDownSprite({
  facing,
  frameIndex,
  isWalking,
  equippedWeaponId,
  equippedShieldId,
  equippedArmorId,
  equippedHeadLayerId,
  equippedNeckLayerId,
  equippedBadgeLayerId,
}: NicolTopDownSpriteProps) {
  const effectiveFrame = isWalking ? frameIndex : 0;
  const pos = getWalkSheetBackgroundPosition(facing, effectiveFrame);

  return (
    <div
      data-testid="nicol-topdown-sprite"
      data-facing={facing}
      data-frame={effectiveFrame}
      data-walking={isWalking ? 'true' : 'false'}
      aria-label={`Nicol caminando hacia ${facing}`}
      className={`relative w-full h-full overflow-visible select-none pointer-events-none ${
        isWalking ? '' : 'nicol-topdown-idle'
      }`}
    >
      {/* Ground Contact Shadow aligned cleanly with shoes */}
      <div
        aria-hidden="true"
        className="absolute bottom-[1%] left-1/2 -translate-x-1/2 w-[58%] h-[15%] rounded-full bg-black/45 blur-[1.5px]"
      />

      {/* Back-layer compatible equipment (e.g. shield on back view) */}
      <TopDownEquipmentLayer
        layerPass="back"
        facing={facing}
        frameIndex={effectiveFrame}
        equippedWeaponId={equippedWeaponId}
        equippedShieldId={equippedShieldId}
        equippedArmorId={equippedArmorId}
        equippedHeadLayerId={equippedHeadLayerId}
        equippedNeckLayerId={equippedNeckLayerId}
        equippedBadgeLayerId={equippedBadgeLayerId}
      />

      {/* Exact 6x4 Transparent PNG Spritesheet Cell (256x256 foot-aligned) */}
      <div
        className="relative w-full h-full drop-shadow-[0_4px_5px_rgba(0,0,0,0.58)]"
        style={{
          backgroundImage: `url("${NICOL_WALK_SHEET.alignedSheetSrc}")`,
          backgroundSize: '600% 400%',
          backgroundPosition: pos.cssPosition,
          backgroundRepeat: 'no-repeat',
          imageRendering: 'auto',
        }}
      />

      {/* Front-layer compatible equipment & accessories anchored strictly per direction */}
      <TopDownEquipmentLayer
        layerPass="front"
        facing={facing}
        frameIndex={effectiveFrame}
        equippedWeaponId={equippedWeaponId}
        equippedShieldId={equippedShieldId}
        equippedArmorId={equippedArmorId}
        equippedHeadLayerId={equippedHeadLayerId}
        equippedNeckLayerId={equippedNeckLayerId}
        equippedBadgeLayerId={equippedBadgeLayerId}
      />
    </div>
  );
}

/**
 * Directional anime-chibi top-down sprite for companion Clara Mendoza.
 */
export function CompanionTopDownSprite({ facing }: { facing: Direction }) {
  const showFace = facing !== 'up';
  const eyeShift = facing === 'left' ? -2 : facing === 'right' ? 2 : 0;

  return (
    <svg
      viewBox="0 0 48 48"
      className="w-full h-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.58)]"
      aria-label="Clara Mendoza compañera"
    >
      <ellipse cx="24" cy="43" rx="11" ry="3.6" fill="rgba(0,0,0,0.38)" />
      {/* Auburn hair */}
      <path d="M13 18 C12 28, 14 35, 19 36 L29 36 C34 35, 36 28, 35 18 C34 10, 14 10, 13 18 Z" fill="#8B4527" stroke="#4A2110" strokeWidth="1.5" />
      {/* Adventurer tunic */}
      <path d="M17 27 L31 27 L33 40 L15 40 Z" fill="#3B8EA5" stroke="#1E4F5E" strokeWidth="1.4" />
      <path d="M18 27 Q24 31 30 27" fill="none" stroke="#F5D996" strokeWidth="2.2" />
      {/* Head */}
      <circle cx="24" cy="19" r="10" fill={showFace ? '#FFE2CE' : '#8B4527'} stroke="#4A2B20" strokeWidth="1.4" />
      <path d="M14 18 C15 10, 33 10, 34 18 C30 14, 18 14, 14 18 Z" fill="#8B4527" />
      {showFace && (
        <g transform={`translate(${eyeShift}, 0)`}>
          <circle cx="20.5" cy="20" r="1.7" fill="#2A4D3E" />
          <circle cx="27.5" cy="20" r="1.7" fill="#2A4D3E" />
          <path d="M22.5 23.5 Q24 24.6 25.5 23.5" fill="none" stroke="#9B4D46" strokeWidth="1" />
        </g>
      )}
    </svg>
  );
}

interface EnemyTokenProps {
  enemy: EnemyDefinition;
  state: WorldEnemyState;
}

/**
 * Visible patrolling & pursuing enemy token on the top-down map with clear AI alert badges (! / ?).
 */
export function EnemyTopDownToken({ enemy, state }: EnemyTokenProps) {
  const isChasing = state.aiState === 'persiguiendo';
  const isSearching = state.aiState === 'buscando' || state.aiState === 'sospecha';
  const isCooling = state.cooldownTurns > 0;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* Boss aura ring or chase aggro ring */}
      {(state.isBoss || isChasing) && (
        <span
          className={`absolute inset-0.5 rounded-full border-2 pointer-events-none ${
            isChasing
              ? 'border-[#F43F5E] animate-ping opacity-60'
              : 'border-[#F5D996] opacity-80'
          }`}
        />
      )}

      <svg
        viewBox="0 0 48 48"
        className="w-full h-full drop-shadow-[0_4px_6px_rgba(0,0,0,0.72)]"
        aria-label={`${enemy.name} (${state.aiState})`}
      >
        <ellipse cx="24" cy="42" rx="14" ry="4.5" fill="rgba(0,0,0,0.45)" />
        {enemy.silhouette === 'golem' ? (
          <g>
            <rect
              x="11"
              y="12"
              width="26"
              height="27"
              rx="6"
              fill={enemy.accentColor}
              stroke="#241B14"
              strokeWidth="2.2"
            />
            <circle cx="19" cy="23" r="2.6" fill="#FFF7D6" />
            <circle cx="29" cy="23" r="2.6" fill="#FFF7D6" />
          </g>
        ) : enemy.silhouette === 'wolf' ? (
          <g>
            <polygon points="12,18 16,8 22,16" fill={enemy.accentColor} stroke="#1B1928" strokeWidth="1.6" />
            <polygon points="36,18 32,8 26,16" fill={enemy.accentColor} stroke="#1B1928" strokeWidth="1.6" />
            <ellipse cx="24" cy="27" rx="13" ry="11" fill={enemy.accentColor} stroke="#1B1928" strokeWidth="2" />
            <circle cx="19.5" cy="25" r="2.2" fill="#FEF08A" />
            <circle cx="28.5" cy="25" r="2.2" fill="#FEF08A" />
          </g>
        ) : (
          <g>
            <path
              d="M24 9 C34 14, 38 28, 33 38 C28 35, 20 35, 15 38 C10 28, 14 14, 24 9 Z"
              fill={enemy.accentColor}
              stroke="#1B182C"
              strokeWidth="2"
            />
            <circle cx="19.5" cy="24" r="2.3" fill="#FFFFFF" />
            <circle cx="28.5" cy="24" r="2.3" fill="#FFFFFF" />
          </g>
        )}
        {state.isBoss && (
          <polygon points="17,11 20,5 24,9 28,5 31,11" fill="#FACC15" stroke="#713F12" strokeWidth="1.2" />
        )}
      </svg>

      {/* Visual AI Alert Indicator */}
      {isChasing && (
        <span className="absolute -top-2.5 right-0 px-1 rounded bg-[#E11D48] text-white text-[10px] font-black leading-tight shadow">
          !
        </span>
      )}
      {isSearching && !isChasing && (
        <span className="absolute -top-2.5 right-0 px-1 rounded bg-[#D97706] text-white text-[10px] font-black leading-tight shadow">
          ?
        </span>
      )}
      {isCooling && (
        <span className="absolute -top-2 right-0 px-1 rounded bg-[#475569] text-white text-[9px] font-bold leading-tight">
          ...
        </span>
      )}
    </div>
  );
}
