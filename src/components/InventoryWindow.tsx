import { useState } from 'react';
import { Backpack, Coins, Shield, Sparkles, Sword } from 'lucide-react';
import { getItemById } from '../data/items';
import { audioService } from '../services/audioService';
import type { GameSave } from '../types/game';
import { ItemIcon } from './ItemIcon';

interface InventoryWindowProps {
  save: GameSave;
  feedback: string | null;
  onUseItem: (itemId: string) => void;
}

export function InventoryWindow({ save, feedback, onUseItem }: InventoryWindowProps) {
  const [tab, setTab] = useState<'objetos' | 'finanzas'>('objetos');

  const equippedWeapon = save.equippedWeaponId ? getItemById(save.equippedWeaponId) : undefined;
  const equippedShield = save.equippedShieldId ? getItemById(save.equippedShieldId) : undefined;
  const equippedArmor = save.equippedArmorId ? getItemById(save.equippedArmorId) : undefined;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('objetos')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'objetos' ? 'bg-[#D9A959] text-[#14111F]' : 'bg-[#211B38] text-[#D2CAE4]'
            }`}
          >
            <Backpack className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mochila y Equipo ({save.inventory.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('finanzas')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'finanzas' ? 'bg-[#D9A959] text-[#14111F]' : 'bg-[#211B38] text-[#D2CAE4]'
            }`}
          >
            <Coins className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Libro contable ({save.financeHistory.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#CFC7DE]">
          <span className="inline-flex items-center gap-1">
            <Sword className="w-3.5 h-3.5 text-[#E09B3E]" aria-hidden="true" />
            {equippedWeapon ? equippedWeapon.name : 'Sin arma'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-[#7BE0AE]" aria-hidden="true" />
            {equippedShield ? equippedShield.name : 'Sin escudo'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-[#5BA9D6]" aria-hidden="true" />
            {equippedArmor ? equippedArmor.name : 'Sin armadura'}
          </span>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg bg-[#251E3F] border border-[#D9A959]/45 px-3 py-2 text-xs text-[#F5E6C4]">
          {feedback}
        </div>
      )}

      {tab === 'objetos' ? (
        save.inventory.length === 0 ? (
          <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-6 text-center text-xs text-[#C2B9D6]">
            Tu mochila está vacía. Visita los comercios de Valverde del Alba para adquirir tónicos,
            libros, armas, escudos o regalos.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {save.inventory.map((entry) => {
              const item = getItemById(entry.itemId);
              if (!item) return null;
              const isEquipped =
                save.equippedWeaponId === item.id ||
                save.equippedShieldId === item.id ||
                save.equippedArmorId === item.id;
              const isGear =
                item.category === 'arma' ||
                item.category === 'escudo' ||
                item.category === 'equipo';
              const isGift = item.category === 'regalo';
              const isTreasure = item.category === 'tesoro';

              return (
                <div
                  key={entry.itemId}
                  className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start gap-2.5">
                    <ItemIcon item={item} sizeClass="w-11 h-11" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white leading-snug">{item.name}</span>
                        <span className="text-[11px] font-mono text-[#F0CF8E] shrink-0 tabular-nums">
                          x{entry.quantity}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#BFB6D4] mt-0.5 leading-snug">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {isGift ? (
                    <span className="text-[10px] text-[#A89FC0]">
                      Entregar desde Vínculos y Diario
                    </span>
                  ) : isTreasure ? (
                    <span className="text-[10px] text-[#F0CF8E]">
                      Tesoro de expedición · Vendible en comercios
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isEquipped}
                      onClick={() => {
                        audioService.playSfx('confirm');
                        onUseItem(item.id);
                      }}
                      className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                        isEquipped
                          ? 'bg-[#263C34] text-[#9FE0BC] cursor-default'
                          : 'bg-[#D9A959] text-[#14111F] hover:bg-[#E7BC72] cursor-pointer'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEquipped ? 'Equipado' : isGear ? 'Equipar' : 'Usar ahora'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-1.5">
          {save.financeHistory.slice(0, 25).map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-[#1A152E] border border-[#30284E] px-3 py-1.5 text-xs"
            >
              <div className="min-w-0">
                <span className="text-[#F4EFE6] font-medium truncate block">{entry.label}</span>
                <span className="text-[10px] text-[#A89FC0] tabular-nums">
                  Año {entry.year}, Mes {entry.month} · Saldo posterior: {entry.balanceAfter} mon.
                </span>
              </div>
              <span
                className={`font-mono font-bold shrink-0 tabular-nums ${
                  entry.amount >= 0 ? 'text-[#7BE0AE]' : 'text-[#F29BA2]'
                }`}
              >
                {entry.amount >= 0 ? `+${entry.amount}` : entry.amount}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
