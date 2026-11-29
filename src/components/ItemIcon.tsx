import { useState } from 'react';
import { Package } from 'lucide-react';
import type { ItemDefinition } from '../types/game';

interface ItemIconProps {
  item: Pick<ItemDefinition, 'id' | 'name' | 'iconPath' | 'rarity'>;
  sizeClass?: string;
}

const RARITY_BORDER: Record<ItemDefinition['rarity'], string> = {
  comun: 'border-[#493E74] bg-[#161228]',
  poco_comun: 'border-[#5FA6D9]/70 bg-[#151D33]',
  especial: 'border-[#E6B85C]/80 bg-[#251D3A]',
};

/**
 * Renders the dedicated illustrated local SVG icon for every item in Nicol Life Maker.
 */
export function ItemIcon({ item, sizeClass = 'w-11 h-11' }: ItemIconProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`${sizeClass} rounded-lg border shrink-0 overflow-hidden flex items-center justify-center p-0.5 shadow-inner ${RARITY_BORDER[item.rarity]}`}
      title={item.name}
    >
      {!failed && item.iconPath ? (
        <img
          src={item.iconPath}
          alt={item.name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      ) : (
        <Package className="w-5 h-5 text-[#D9A959]" aria-hidden="true" />
      )}
    </div>
  );
}
