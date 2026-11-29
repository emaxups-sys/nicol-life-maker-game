import { resolveLayerAnchor } from '../data/wardrobeLayers';
import type { LifeStage, WardrobeLayerItem } from '../types/game';

interface WardrobeOverlaySvgProps {
  layer: WardrobeLayerItem;
  poseKey?: string;
  stage?: LifeStage;
}

/**
 * Calibrated vector overlay renderer for modular wardrobe accessories positioned
 * strictly by stage- and pose-aware anchor metadata.
 */
export function WardrobeOverlaySvg({
  layer,
  poseKey = 'neutral',
  stage = 'child',
}: WardrobeOverlaySvgProps) {
  const anchor = resolveLayerAnchor(layer, poseKey, stage);

  const renderArtwork = () => {
    switch (layer.visualKind) {
      case 'ribbon_pink':
      case 'ribbon_gold': {
        const fill = layer.visualKind === 'ribbon_gold' ? '#EBC06A' : '#F27FA8';
        const stroke = layer.visualKind === 'ribbon_gold' ? '#8A5D1F' : '#8E2D52';
        return (
          <svg width="42" height="26" viewBox="0 0 44 28" aria-hidden="true">
            <path d="M22 14 C12 4, 3 6, 4 14 C3 22, 12 24, 22 14 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M22 14 C32 4, 41 6, 40 14 C41 22, 32 24, 22 14 Z" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <circle cx="22" cy="14" r="4.2" fill="#FFF3D6" stroke={stroke} strokeWidth="1.4" />
          </svg>
        );
      }
      case 'floral_wreath':
        return (
          <svg width="74" height="24" viewBox="0 0 78 26" aria-hidden="true">
            <path d="M8 20 Q39 4 70 20" fill="none" stroke="#4D8B5B" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="18" cy="15" r="5" fill="#F8A6C2" stroke="#9C3F62" strokeWidth="1.2" />
            <circle cx="32" cy="10" r="5.5" fill="#FFE6EE" stroke="#B65479" strokeWidth="1.2" />
            <circle cx="46" cy="10" r="5.5" fill="#F8A6C2" stroke="#9C3F62" strokeWidth="1.2" />
            <circle cx="60" cy="15" r="5" fill="#F5D37E" stroke="#9A7223" strokeWidth="1.2" />
          </svg>
        );
      case 'glasses_study':
        return (
          <svg width="56" height="21" viewBox="0 0 58 22" aria-hidden="true">
            <rect x="4" y="4" width="21" height="14" rx="5" fill="#DDF0FF" fillOpacity="0.22" stroke="#2D2345" strokeWidth="2.2" />
            <rect x="33" y="4" width="21" height="14" rx="5" fill="#DDF0FF" fillOpacity="0.22" stroke="#2D2345" strokeWidth="2.2" />
            <line x1="25" y1="10" x2="33" y2="10" stroke="#2D2345" strokeWidth="2.2" />
          </svg>
        );
      case 'scarf_autumn':
        return (
          <svg width="64" height="34" viewBox="0 0 68 36" aria-hidden="true">
            <path d="M12 10 Q34 20 56 10 L54 21 Q34 29 14 21 Z" fill="#9E3B59" stroke="#53192C" strokeWidth="1.6" />
            <path d="M40 19 L49 19 L51 33 L42 33 Z" fill="#B54E6B" stroke="#53192C" strokeWidth="1.4" />
            <line x1="16" y1="16" x2="52" y2="16" stroke="#F0CF8E" strokeWidth="1.4" strokeDasharray="4 3" />
          </svg>
        );
      case 'pendant_dawn':
        return (
          <svg width="42" height="26" viewBox="0 0 46 28" aria-hidden="true">
            <path d="M8 4 Q23 20 38 4" fill="none" stroke="#E8BC68" strokeWidth="1.6" />
            <polygon points="23,12 28,19 23,26 18,19" fill="#F5D996" stroke="#8C5F20" strokeWidth="1.4" />
          </svg>
        );
      case 'champion_medal':
        return (
          <svg width="24" height="28" viewBox="0 0 26 30" aria-hidden="true">
            <polygon points="7,2 19,2 16,13 10,13" fill="#B54E6B" stroke="#5A1C2F" strokeWidth="1.2" />
            <circle cx="13" cy="20" r="7.5" fill="#F2C14E" stroke="#8A5E18" strokeWidth="1.5" />
            <polygon points="13,15 14.6,18.5 18.2,18.9 15.5,21.3 16.3,24.8 13,22.9 9.7,24.8 10.5,21.3 7.8,18.9 11.4,18.5" fill="#FFF4D1" />
          </svg>
        );
      default:
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <polygon points="12,2 21,8 18,20 6,20 3,8" fill="#6E52C4" stroke="#F0CF8E" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="3" fill="#F5D996" />
          </svg>
        );
    }
  };

  return (
    <div
      className="absolute pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
      style={{
        left: `${anchor.x}%`,
        top: `${anchor.y}%`,
        transform: `translate(-50%, -50%) rotate(${anchor.rotation}deg) scale(${anchor.scale})`,
        zIndex: layer.zIndex,
      }}
      title={layer.name}
    >
      {renderArtwork()}
    </div>
  );
}

interface EquipmentOverlaySvgProps {
  weaponId: string | null;
  shieldId: string | null;
  armorId: string | null;
  stage?: LifeStage;
  poseKey?: string;
}

/**
 * Renders visible equipped weapons, shields, and cloaks/armors directly on Nicol's sprite
 * using calibrated hand/torso anchors so equipped gear is visually authentic and immediately legible.
 */
export function EquipmentOverlaySvg({
  weaponId,
  shieldId,
  armorId,
  stage = 'child',
  poseKey = 'neutral',
}: EquipmentOverlaySvgProps) {
  // Skip hand gear on sitting/sleeping poses to prevent awkward overlap
  const handCompatible = poseKey !== 'dibujando' && poseKey !== 'sueno';
  const yShift = stage === 'adult' ? -2 : stage === 'teen' ? -1 : 0;

  return (
    <>
      {/* Armor / Cloak layer anchored at torso / shoulders */}
      {armorId && (
        <div
          className="absolute pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]"
          style={{
            left: '50%',
            top: `${46 + yShift}%`,
            transform: 'translate(-50%, -50%)',
            zIndex: 22,
          }}
          title={armorId === 'coraza_plata' ? 'Coraza Ligera de Plata' : 'Capa de Exploradora'}
        >
          {armorId === 'coraza_plata' ? (
            <svg width="68" height="62" viewBox="0 0 68 62" aria-hidden="true">
              <path
                d="M16 12 L26 6 L34 11 L42 6 L52 12 L48 44 Q34 54 20 44 Z"
                fill="rgba(203, 218, 236, 0.88)"
                stroke="#435772"
                strokeWidth="2.2"
              />
              <path d="M22 18 L46 18" stroke="#EAB85E" strokeWidth="2.2" />
              <polygon points="34,23 39,31 34,39 29,31" fill="#F5D996" stroke="#7A5218" strokeWidth="1.4" />
            </svg>
          ) : (
            <svg width="86" height="72" viewBox="0 0 86 72" aria-hidden="true">
              <path
                d="M16 14 Q43 6 70 14 L78 58 Q43 68 8 58 Z"
                fill="rgba(47, 102, 74, 0.62)"
                stroke="#1E4632"
                strokeWidth="2"
              />
              <path d="M18 14 Q43 22 68 14" fill="none" stroke="#EAB85E" strokeWidth="2.4" />
              <circle cx="43" cy="18" r="4" fill="#F5D996" stroke="#7D5417" strokeWidth="1.3" />
            </svg>
          )}
        </div>
      )}

      {/* Equipped Weapon anchored near right hand (viewer's right side) */}
      {weaponId && handCompatible && (
        <div
          className="absolute pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)]"
          style={{
            left: '82%',
            top: `${54 + yShift}%`,
            transform: 'translate(-50%, -50%) rotate(10deg)',
            zIndex: 42,
          }}
          title={weaponId}
        >
          {weaponId === 'espada_ligera' ? (
            <svg width="36" height="104" viewBox="0 0 36 104" aria-hidden="true">
              <polygon points="18,4 24,22 22,74 14,74 12,22" fill="#E8F1FA" stroke="#455B75" strokeWidth="2" />
              <line x1="18" y1="12" x2="18" y2="70" stroke="#A6BED6" strokeWidth="1.5" />
              <rect x="6" y="72" width="24" height="6" rx="2.5" fill="#E8BA5B" stroke="#785016" strokeWidth="1.5" />
              <rect x="15" y="78" width="6" height="18" rx="2" fill="#5A3320" stroke="#2D160B" strokeWidth="1.3" />
              <circle cx="18" cy="98" r="4.2" fill="#F5D996" stroke="#785016" strokeWidth="1.4" />
            </svg>
          ) : weaponId === 'varita_cristal' ? (
            <svg width="36" height="98" viewBox="0 0 36 98" aria-hidden="true">
              <line x1="18" y1="24" x2="18" y2="94" stroke="#6E4E9E" strokeWidth="5" strokeLinecap="round" />
              <line x1="18" y1="24" x2="18" y2="94" stroke="#CBB2F6" strokeWidth="1.8" strokeLinecap="round" />
              <polygon points="18,4 28,16 18,28 8,16" fill="#89E2FF" stroke="#2B678A" strokeWidth="2" />
              <circle cx="18" cy="16" r="4" fill="#FFFFFF" opacity="0.85" />
            </svg>
          ) : (
            <svg width="34" height="106" viewBox="0 0 34 106" aria-hidden="true">
              <line x1="17" y1="14" x2="17" y2="100" stroke="#7A4C2A" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M17 18 C8 12, 8 4, 17 4 C25 4, 27 14, 19 20" fill="none" stroke="#9B663A" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="17" cy="13" r="4.5" fill="#7BE0AE" stroke="#296348" strokeWidth="1.4" />
            </svg>
          )}
        </div>
      )}

      {/* Equipped Shield anchored near left hand (viewer's left side) */}
      {shieldId && handCompatible && (
        <div
          className="absolute pointer-events-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.72)]"
          style={{
            left: '18%',
            top: `${57 + yShift}%`,
            transform: 'translate(-50%, -50%) rotate(-8deg)',
            zIndex: 42,
          }}
          title={shieldId === 'escudo_aurora' ? 'Escudo de la Aurora' : 'Escudo de Roble'}
        >
          {shieldId === 'escudo_aurora' ? (
            <svg width="46" height="56" viewBox="0 0 46 56" aria-hidden="true">
              <path d="M23 4 L41 12 V28 C41 42 32 49 23 53 C14 49 5 42 5 28 V12 Z" fill="#D9EEFF" stroke="#45658F" strokeWidth="2.4" />
              <path d="M23 9 L36 15 V27 C36 37 30 43 23 47 C16 43 10 37 10 27 V15 Z" fill="#5E4AA6" stroke="#F0CF8E" strokeWidth="1.6" />
              <polygon points="23,16 27,25 35,27 27,31 23,40 19,31 11,27 19,25" fill="#F5D996" />
            </svg>
          ) : (
            <svg width="44" height="54" viewBox="0 0 44 54" aria-hidden="true">
              <path d="M22 4 L39 11 V27 C39 40 31 47 22 51 C13 47 5 40 5 27 V11 Z" fill="#9A663B" stroke="#533219" strokeWidth="2.4" />
              <path d="M22 9 L34 14 V26 C34 36 28 42 22 45 C16 42 10 36 10 26 V14 Z" fill="#B57E4E" stroke="#E4B865" strokeWidth="1.5" />
              <circle cx="22" cy="26" r="6" fill="#E8BC68" stroke="#6E4916" strokeWidth="1.6" />
            </svg>
          )}
        </div>
      )}
    </>
  );
}
