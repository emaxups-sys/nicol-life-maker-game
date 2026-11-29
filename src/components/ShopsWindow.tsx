import { useState } from 'react';
import { Coins, Heart, ShoppingBag, Store, Tag } from 'lucide-react';
import { BACKGROUND_SCENES, LIFE_STAGE_SHORT } from '../config/gameConstants';
import { getItemById } from '../data/items';
import { getNpcById } from '../data/npcs';
import { SHOPS } from '../data/shops';
import { audioService } from '../services/audioService';
import type { GameSave } from '../types/game';
import { ItemIcon } from './ItemIcon';
import { NpcAvatar } from './NpcAvatar';

interface ShopsWindowProps {
  save: GameSave;
  initialShopId?: string;
  feedback: string | null;
  onBuyItem: (itemId: string, shopId: string) => void;
  onSellItem: (itemId: string, shopId: string) => void;
  onUseService: (shopId: string) => void;
}

export function ShopsWindow({
  save,
  initialShopId,
  feedback,
  onBuyItem,
  onSellItem,
  onUseService,
}: ShopsWindowProps) {
  const [selectedShopId, setSelectedShopId] = useState<string>(initialShopId ?? SHOPS[0].id);
  const [mode, setMode] = useState<'comprar' | 'vender'>('comprar');

  const shop = SHOPS.find((s) => s.id === selectedShopId) ?? SHOPS[0];
  const merchant = getNpcById(shop.merchantId);
  const bg = BACKGROUND_SCENES[shop.backgroundId] ?? BACKGROUND_SCENES.calle_comercial;
  const catalogItems = shop.itemIds
    .map((id) => getItemById(id))
    .filter((i): i is NonNullable<typeof i> => Boolean(i));

  return (
    <div className="space-y-3">
      {/* Shop Strip Selector (8 Dedicated Shops) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {SHOPS.map((s) => {
          const active = s.id === shop.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                audioService.playSfx('page');
                setSelectedShopId(s.id);
                setMode('comprar');
              }}
              className={`text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#D9A959] border-[#F5D996] text-[#14111F]'
                  : 'bg-[#1A152E] border-[#342C54] text-[#D8D0EA] hover:border-[#D9A959]/60'
              }`}
            >
              <div className="text-xs font-bold truncate flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{s.name}</span>
              </div>
              <div className={`text-[10px] truncate ${active ? 'text-[#2D2212]' : 'text-[#A69DBB]'}`}>
                {s.district}
              </div>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-lg bg-[#251E3F] border border-[#D9A959]/45 px-3 py-2 text-xs text-[#F5E6C4]">
          {feedback}
        </div>
      )}

      {/* Selected Shop Scene & Merchant Banner */}
      <div className="relative rounded-xl overflow-hidden border border-[#3F3666] min-h-[116px] flex items-end p-3">
        <img
          src={bg.file}
          alt={shop.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#110D20]/95 via-[#110D20]/80 to-[#110D20]/60" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-3 min-w-0">
            {merchant && <NpcAvatar npc={merchant} sizeClass="w-14 h-14" />}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-bold text-[#F5D996] truncate">
                  {shop.name}
                </h3>
                <span className="text-[11px] text-[#BFB6D4] shrink-0">· {shop.merchantName}</span>
              </div>
              <p className="text-xs text-[#EFEAF7] italic mt-0.5 line-clamp-2">{shop.greeting}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-3 py-1.5 rounded-lg bg-[#1A152E]/95 border border-[#D9A959]/45 text-xs font-mono font-bold text-[#F5D996] inline-flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-[#E8BC68]" aria-hidden="true" />
              <span>{save.gold}</span>
            </div>
            {shop.allowsSell && (
              <div className="flex rounded-lg overflow-hidden border border-[#3E3564]">
                <button
                  type="button"
                  onClick={() => setMode('comprar')}
                  className={`px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    mode === 'comprar' ? 'bg-[#D9A959] text-[#14111F]' : 'bg-[#1D1833] text-[#CFC7DE]'
                  }`}
                >
                  Comprar
                </button>
                <button
                  type="button"
                  onClick={() => setMode('vender')}
                  className={`px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    mode === 'vender' ? 'bg-[#D9A959] text-[#14111F]' : 'bg-[#1D1833] text-[#CFC7DE]'
                  }`}
                >
                  Vender
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Special In-Shop Service (Posada / Clínica) */}
      {shop.serviceAction && mode === 'comprar' && (
        <div className="rounded-xl bg-[#221A3D] border border-[#D9A959]/45 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <Heart className="w-4 h-4 text-[#F0CF8E] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs font-bold text-[#FBF7F0]">{shop.serviceAction.label}</div>
              <p className="text-[11px] text-[#CFC7DE]">{shop.serviceAction.description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audioService.playSfx('confirm');
              onUseService(shop.id);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-[#D9A959] text-[#14111F] text-xs font-bold hover:bg-[#E7BC72] transition-colors cursor-pointer shrink-0"
          >
            Solicitar ({shop.serviceAction.cost} mon.)
          </button>
        </div>
      )}

      {/* Catalog Grid or Sell Inventory Grid */}
      {mode === 'comprar' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {catalogItems.map((item) => {
            const stageOk = item.allowedStages.includes(save.lifeStage);
            const alreadyOwnedOutfit = Boolean(item.outfitId && save.ownedOutfits.includes(item.outfitId));
            const alreadyOwnedLayer = Boolean(
              item.wardrobeLayerId && save.wardrobeLayers.ownedLayerIds.includes(item.wardrobeLayerId),
            );
            const owned = alreadyOwnedOutfit || alreadyOwnedLayer;
            const cantAfford = save.gold < item.price;

            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start gap-2.5">
                  <ItemIcon item={item} sizeClass="w-11 h-11" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#FBF7F0] leading-snug">{item.name}</span>
                      <span className="font-mono text-xs font-semibold text-[#F0CF8E] shrink-0 tabular-nums">
                        {item.price} mon.
                      </span>
                    </div>
                    <p className="text-[11px] text-[#C2B9D6] leading-snug">{item.description}</p>
                    {!stageOk && (
                      <p className="text-[10px] text-[#E09B3E]">
                        Disponible en etapa superior ({item.allowedStages.map((st) => LIFE_STAGE_SHORT[st] ?? st).join(', ')}).
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!stageOk || owned}
                  onClick={() => {
                    audioService.playSfx(cantAfford ? 'alert' : 'coin');
                    onBuyItem(item.id, shop.id);
                  }}
                  className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    owned
                      ? 'bg-[#253B34] text-[#9EE0BA] cursor-default'
                      : !stageOk
                        ? 'bg-[#221D38] text-[#857CA0] cursor-not-allowed'
                        : 'bg-[#D9A959] text-[#14111F] hover:bg-[#E7BC72] cursor-pointer'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{owned ? 'Ya adquirido' : `Comprar (${item.price})`}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {save.inventory.length === 0 ? (
            <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-5 text-center text-xs text-[#C2B9D6]">
              No tienes objetos en el inventario para vender en {shop.name}.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {save.inventory.map((entry) => {
                const item = getItemById(entry.itemId);
                if (!item) return null;
                const value = item.sellPrice ?? Math.max(5, Math.floor(item.price * 0.45));
                const equipped =
                  save.equippedWeaponId === item.id ||
                  save.equippedShieldId === item.id ||
                  save.equippedArmorId === item.id;
                return (
                  <div
                    key={entry.itemId}
                    className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start gap-2.5">
                      <ItemIcon item={item} sizeClass="w-11 h-11" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate">{item.name}</span>
                          <span className="text-[11px] font-mono text-[#D9A959] tabular-nums">x{entry.quantity}</span>
                        </div>
                        <p className="text-[11px] text-[#BFB6D4] mt-0.5">
                          Valor en {shop.name}: +{value} monedas.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => {
                        audioService.playSfx('coin');
                        onSellItem(item.id, shop.id);
                      }}
                      className="w-full py-1.5 px-3 rounded-lg bg-[#2D244D] border border-[#D9A959]/45 text-xs font-semibold text-[#F5D996] hover:bg-[#3A2E63] disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{equipped ? 'Equipado' : `Vender (+${value} mon.)`}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
