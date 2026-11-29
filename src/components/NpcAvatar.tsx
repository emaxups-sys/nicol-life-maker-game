import type { NpcDefinition } from '../types/game';

interface NpcAvatarProps {
  npc?: Pick<NpcDefinition, 'name' | 'initials' | 'accentColor' | 'portraitSrc'>;
  sizeClass?: string;
}

/**
 * Renders the dedicated anime portrait when available (Mateo, Clara, Elena, Don Tomás),
 * or a cohesive plum-and-gold character medallion for secondary merchants/rivals.
 */
export function NpcAvatar({ npc, sizeClass = 'w-12 h-12' }: NpcAvatarProps) {
  if (!npc) return null;

  if (npc.portraitSrc) {
    return (
      <div
        className={`${sizeClass} rounded-xl overflow-hidden border-2 border-[#D9A959]/65 bg-[#1B1630] shrink-0 shadow-md`}
      >
        <img
          src={npc.portraitSrc}
          alt={`Retrato de ${npc.name}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl border-2 shrink-0 flex items-center justify-center font-display font-bold text-sm shadow-md`}
      style={{
        background: `radial-gradient(circle at 35% 30%, ${npc.accentColor}44, #1A152E 85%)`,
        borderColor: `${npc.accentColor}99`,
        color: '#F8F2E4',
      }}
      aria-label={`Retrato de ${npc.name}`}
    >
      {npc.initials}
    </div>
  );
}
