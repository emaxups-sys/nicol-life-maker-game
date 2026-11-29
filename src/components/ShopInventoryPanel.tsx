import { useState } from 'react';
import { Backpack, Coins, Shirt, ShoppingBag } from 'lucide-react';
import { LIFE_STAGE_SHORT, MONTHS_ES } from '../config/gameConstants';
import { getItemById, ITEMS, OUTFITS } from '../data/items';
import type { GameSave } from '../types/game';
import { audioService } from '../services/audioService';

interface ShopInventoryPanelProps {
  save: GameSave;
  onBuyItem: (itemId: string) => void;
  onUseItem: (itemId: string) => void;
  onEquipOutfit: (outfitId: string) => void;
  feedbackMessage: string | null;
}

type SubTab = 'tienda' | 'inventario' | 'vestuario' | 'finanzas';

export function ShopInventoryPanel({
  save,
  onBuyItem,
  onUseItem,
  onEquipOutfit,
  feedbackMessage,
}: ShopInventoryPanelProps) {
  const [tab, setTab] = useState<SubTab>('tienda');

  return (
    <section className="space-y-5">
      <div className="bg-[#1C182D] border border-[#2F284B] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#F4EFE6]">
            Comercio, Inventario y Vestuario
          </h1>
          <p className="text-xs sm:text-sm text-[#B8AFC9] mt-0.5">
            Adquiere provisiones en la Calle Comercial de Don Tomás, utiliza libros y gestiona atuendos compatibles con la etapa actual ({LIFE_STAGE_SHORT[save.lifeStage]}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#141122] p-1 rounded-lg border border-[#2F284B]">
          {(
            [
              { id: 'tienda', label: 'Tienda', icon: ShoppingBag },
              { id: 'inventario', label: `Inventario (${save.inventory.reduce((s, i) => s + i.quantity, 0)})`, icon: Backpack },
              { id: 'vestuario', label: 'Vestuario', icon: Shirt },
              { id: 'finanzas', label: 'Finanzas', icon: Coins },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  audioService.playSfx('click');
                  setTab(t.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-[#D9A959] text-[#14111F]'
                    : 'text-[#C8C0D9] hover:text-white hover:bg-[#25203C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {feedbackMessage && (
        <div className="rounded-xl bg-[#25203E] border border-[#D9A959]/45 px-4 py-3 text-sm text-[#F4EFE6]">
          {feedbackMessage}
        </div>
      )}

      {/* TIENDA */}
      {tab === 'tienda' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ITEMS.map((item) => {
            const stageCompatible = item.allowedStages.includes(save.lifeStage);
            const alreadyOwnedOutfit = Boolean(item.outfitId && save.ownedOutfits.includes(item.outfitId));
            const canAfford = save.gold >= item.price;
            const disabled = !stageCompatible || alreadyOwnedOutfit || !canAfford;

            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#1C182D] border border-[#2F284B] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-base text-[#F4EFE6]">{item.name}</h2>
                    <span className="font-mono tabular-nums text-sm font-semibold text-[#F0CF8E] whitespace-nowrap">
                      {item.price} mon.
                    </span>
                  </div>
                  <div className="text-xs text-[#A59CB8]">
                    Categoría: {item.category} · Etapas:{' '}
                    {item.allowedStages.map((s) => LIFE_STAGE_SHORT[s]).join(', ')}
                  </div>
                  <p className="text-xs sm:text-sm text-[#D1CAE0] leading-relaxed">{item.description}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#2B2444]">
                  <span className="text-xs text-[#9E95B3]">
                    {!stageCompatible
                      ? 'Incompatible con etapa actual'
                      : alreadyOwnedOutfit
                        ? 'Ya en tu guardarropa'
                        : !canAfford
                          ? 'Saldo insuficiente'
                          : 'Disponible'}
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      audioService.playSfx('coin');
                      onBuyItem(item.id);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-[#D9A959] text-[#14111F] text-xs font-semibold hover:bg-[#E7BC72] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                  >
                    {alreadyOwnedOutfit ? 'Adquirido' : 'Comprar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* INVENTARIO */}
      {tab === 'inventario' && (
        <div className="bg-[#1C182D] border border-[#2F284B] rounded-2xl p-5">
          {save.inventory.length === 0 ? (
            <p className="text-sm text-[#B8AFC9]">
              El inventario está vacío. Visita la Tienda para comprar meriendas, libros o regalos.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {save.inventory.map((entry) => {
                const item = getItemById(entry.itemId);
                if (!item) return null;
                const isGift = item.category === 'regalo';
                return (
                  <div
                    key={entry.itemId}
                    className="rounded-xl bg-[#151224] border border-[#2C2545] p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-sm text-[#F4EFE6]">{item.name}</h3>
                        <span className="font-mono text-xs tabular-nums text-[#F0CF8E]">
                          ×{entry.quantity}
                        </span>
                      </div>
                      <p className="text-xs text-[#C8C0D9] mt-1">{item.description}</p>
                    </div>

                    <div className="flex justify-end">
                      {isGift ? (
                        <span className="text-xs text-[#B8AFC9]">
                          Entregar desde la pestaña Vínculos y Diario
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            audioService.playSfx('confirm');
                            onUseItem(entry.itemId);
                          }}
                          className="px-4 py-1.5 rounded-lg bg-[#4CAF82] text-[#101A14] text-xs font-semibold hover:bg-[#5EC495] cursor-pointer"
                        >
                          Usar ahora
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VESTUARIO */}
      {tab === 'vestuario' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {OUTFITS.map((outfit) => {
            const owned = save.ownedOutfits.includes(outfit.id);
            const compatible = outfit.allowedStages.includes(save.lifeStage);
            const equipped = save.equippedOutfitId === outfit.id;

            return (
              <div
                key={outfit.id}
                className={`rounded-xl border p-4 flex gap-4 items-center ${
                  equipped
                    ? 'bg-[#262040] border-[#D9A959]'
                    : 'bg-[#1C182D] border-[#2F284B]'
                }`}
              >
                <div className="w-20 h-28 rounded-lg bg-[#141122] border border-[#2C2545] flex items-end justify-center overflow-hidden shrink-0 p-1">
                  <img
                    src={outfit.defaultSprite}
                    alt={outfit.name}
                    referrerPolicy="no-referrer"
                    className="max-h-full w-auto object-contain"
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <h3 className="font-semibold text-sm text-[#F4EFE6]">{outfit.name}</h3>
                  <div className="text-xs text-[#D9A959]">
                    Etapa: {outfit.allowedStages.map((s) => LIFE_STAGE_SHORT[s]).join(', ')}
                  </div>
                  <p className="text-xs text-[#C8C0D9] leading-snug">{outfit.description}</p>
                  <div className="pt-1.5">
                    {equipped ? (
                      <span className="text-xs font-semibold text-[#4CAF82]">Equipado actualmente</span>
                    ) : owned && compatible ? (
                      <button
                        type="button"
                        onClick={() => {
                          audioService.playSfx('confirm');
                          onEquipOutfit(outfit.id);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#D9A959] text-[#14111F] text-xs font-semibold hover:bg-[#E7BC72] cursor-pointer"
                      >
                        Equipar
                      </button>
                    ) : !compatible ? (
                      <span className="text-xs text-[#9E95B3]">Reservado para otra etapa vital</span>
                    ) : (
                      <span className="text-xs text-[#E09B3E]">Disponible en la Tienda</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* HISTORIAL FINANCIERO */}
      {tab === 'finanzas' && (
        <div className="bg-[#1C182D] border border-[#2F284B] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F0CF8E]">
              Libro de cuentas
            </h2>
            <span className="font-mono text-sm tabular-nums text-[#F4EFE6]">
              Saldo actual: {save.gold} monedas
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#2F284B] text-[#A59CB8]">
                  <th className="py-2 pr-4 font-medium">Fecha</th>
                  <th className="py-2 pr-4 font-medium">Concepto</th>
                  <th className="py-2 pr-4 font-medium text-right">Movimiento</th>
                  <th className="py-2 font-medium text-right">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25203C] tabular-nums">
                {save.financeHistory.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-4 text-[#B8AFC9] whitespace-nowrap">
                      Año {row.year} · {MONTHS_ES[row.month - 1]}
                    </td>
                    <td className="py-2 pr-4 text-[#F4EFE6]">{row.label}</td>
                    <td
                      className={`py-2 pr-4 font-mono text-right font-medium ${
                        row.amount >= 0 ? 'text-[#4CAF82]' : 'text-[#E09B3E]'
                      }`}
                    >
                      {row.amount >= 0 ? `+${row.amount}` : row.amount}
                    </td>
                    <td className="py-2 font-mono text-right text-[#D8D1E6]">{row.balanceAfter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
