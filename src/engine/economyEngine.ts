import { getItemById, getOutfitById } from '../data/items';
import { getNpcById } from '../data/npcs';
import { getShopById } from '../data/shops';
import { getWardrobeLayerById } from '../data/wardrobeLayers';
import type {
  ContextLoadout,
  EquipmentSlotKind,
  FinanceEntry,
  GameSave,
  OutfitContext,
  WardrobeLayerSlot,
} from '../types/game';
import {
  applySkillDeltas,
  applyStatDeltas,
  applyWellbeingDeltas,
  clamp,
} from './statEngine';

export interface ActionResult {
  ok: boolean;
  message: string;
  save: GameSave;
}

export function createDefaultOutfitLoadouts(
  defaultOutfitId: string,
  layers: Record<WardrobeLayerSlot, string | null> = { head: null, neck: null, badge: null },
  weaponId: string | null = null,
  shieldId: string | null = null,
  armorId: string | null = null,
): Record<OutfitContext, ContextLoadout> {
  const baseSocial: ContextLoadout = {
    outfitId: defaultOutfitId,
    layers: { ...layers },
    weaponId: null,
    shieldId: null,
    armorId: null,
  };
  const baseAdventure: ContextLoadout = {
    outfitId: defaultOutfitId,
    layers: { ...layers },
    weaponId,
    shieldId,
    armorId,
  };
  return {
    hogar: { ...baseSocial, layers: { ...layers } },
    ciudad: { ...baseSocial, layers: { ...layers } },
    academia: { ...baseSocial, layers: { ...layers } },
    trabajo: { ...baseSocial, layers: { ...layers } },
    aventura: { ...baseAdventure, layers: { ...layers } },
    combate: { ...baseAdventure, layers: { ...layers } },
  };
}

/**
 * Persists Nicol's current equipped outfit, layers, and gear into the active context loadout
 * so switching contexts later restores each profile faithfully without overwriting others.
 */
export function syncCurrentToContextLoadout(save: GameSave): GameSave {
  const ctx: OutfitContext = save.activeOutfitContext ?? 'hogar';
  const currentLoadouts =
    save.outfitLoadouts ??
    createDefaultOutfitLoadouts(
      save.equippedOutfitId,
      save.wardrobeLayers.equipped,
      save.equippedWeaponId,
      save.equippedShieldId,
      save.equippedArmorId,
    );

  return {
    ...save,
    outfitLoadouts: {
      ...currentLoadouts,
      [ctx]: {
        outfitId: save.equippedOutfitId,
        layers: { ...save.wardrobeLayers.equipped },
        weaponId: save.equippedWeaponId,
        shieldId: save.equippedShieldId,
        armorId: save.equippedArmorId,
      },
    },
  };
}

/**
 * Switches the active outfit context (e.g. Hogar -> Aventura / Combate / Academia)
 * saving the outgoing profile first and applying the incoming profile cleanly.
 */
export function switchOutfitContext(save: GameSave, nextContext: OutfitContext): GameSave {
  const prevContext: OutfitContext = save.activeOutfitContext ?? 'hogar';
  if (prevContext === nextContext) return save;

  const synced = syncCurrentToContextLoadout(save);
  const target = synced.outfitLoadouts[nextContext];
  if (!target) {
    return { ...synced, activeOutfitContext: nextContext };
  }

  // Ensure outfit still valid for current life stage and owned
  const outfitDef = getOutfitById(target.outfitId);
  const validOutfitId =
    outfitDef &&
    synced.ownedOutfits.includes(target.outfitId) &&
    outfitDef.allowedStages.includes(synced.lifeStage)
      ? target.outfitId
      : synced.equippedOutfitId;

  // Ensure equipped weapon/shield/armor still exist in inventory
  const hasItem = (id: string | null) =>
    Boolean(id && synced.inventory.some((i) => i.itemId === id && i.quantity > 0));

  const nextWeapon = hasItem(target.weaponId)
    ? target.weaponId
    : nextContext === 'aventura' || nextContext === 'combate'
      ? synced.equippedWeaponId
      : null;
  const nextShield = hasItem(target.shieldId)
    ? target.shieldId
    : nextContext === 'aventura' || nextContext === 'combate'
      ? synced.equippedShieldId
      : null;
  const nextArmor = hasItem(target.armorId)
    ? target.armorId
    : nextContext === 'aventura' || nextContext === 'combate'
      ? synced.equippedArmorId
      : null;

  return {
    ...synced,
    activeOutfitContext: nextContext,
    equippedOutfitId: validOutfitId,
    wardrobeLayers: {
      ...synced.wardrobeLayers,
      equipped: { ...target.layers },
    },
    equippedWeaponId: nextWeapon,
    equippedShieldId: nextShield,
    equippedArmorId: nextArmor,
  };
}

export function appendFinanceEntry(
  save: GameSave,
  label: string,
  amount: number,
  balanceAfter: number,
): FinanceEntry[] {
  if (amount === 0) return save.financeHistory;
  const entry: FinanceEntry = {
    id: `fin_${save.calendar.turnIndex}_${save.financeHistory.length + 1}_${Math.abs(amount)}`,
    turnIndex: save.calendar.turnIndex,
    year: save.calendar.year,
    month: save.calendar.month,
    label,
    amount,
    balanceAfter,
  };
  return [entry, ...save.financeHistory].slice(0, 80);
}

export function buyShopItem(save: GameSave, itemId: string, shopId?: string): ActionResult {
  const item = getItemById(itemId);
  if (!item) {
    return { ok: false, message: 'El artículo seleccionado no existe.', save };
  }
  if (!item.allowedStages.includes(save.lifeStage)) {
    return {
      ok: false,
      message: `«${item.name}» no es compatible con la etapa actual de Nicol.`,
      save,
    };
  }
  if (item.outfitId && save.ownedOutfits.includes(item.outfitId)) {
    return {
      ok: false,
      message: 'Nicol ya tiene este conjunto en su guardarropa.',
      save,
    };
  }
  if (item.wardrobeLayerId && save.wardrobeLayers.ownedLayerIds.includes(item.wardrobeLayerId)) {
    return {
      ok: false,
      message: 'Nicol ya posee este accesorio en su guardarropa.',
      save,
    };
  }
  if (save.gold < item.price) {
    return {
      ok: false,
      message: `Necesitas ${item.price} monedas (tienes ${save.gold}).`,
      save,
    };
  }

  const nextGold = save.gold - item.price;
  const shopName = shopId ? getShopById(shopId)?.name : undefined;
  const nextFinance = appendFinanceEntry(
    save,
    shopName ? `Compra (${shopName}): ${item.name}` : `Compra: ${item.name}`,
    -item.price,
    nextGold,
  );
  const visitedShops =
    shopId && !save.visitedShops.includes(shopId)
      ? [...save.visitedShops, shopId]
      : save.visitedShops;

  if (item.outfitId) {
    const nextSave = syncCurrentToContextLoadout({
      ...save,
      gold: nextGold,
      ownedOutfits: [...save.ownedOutfits, item.outfitId],
      equippedOutfitId: item.outfitId,
      visitedShops,
      financeHistory: nextFinance,
      updatedAt: new Date().toISOString(),
    });
    return {
      ok: true,
      message: `Has comprado y equipado «${item.name}».`,
      save: nextSave,
    };
  }

  if (item.wardrobeLayerId) {
    const nextSave: GameSave = {
      ...save,
      gold: nextGold,
      wardrobeLayers: {
        ...save.wardrobeLayers,
        ownedLayerIds: [...save.wardrobeLayers.ownedLayerIds, item.wardrobeLayerId],
      },
      visitedShops,
      financeHistory: nextFinance,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      message: `Has adquirido «${item.name}». Ya está disponible en tu Guardarropa con vista previa.`,
      save: nextSave,
    };
  }

  const existing = save.inventory.find((i) => i.itemId === itemId);
  const nextInventory = existing
    ? save.inventory.map((i) =>
        i.itemId === itemId ? { ...i, quantity: i.quantity + 1 } : i,
      )
    : [...save.inventory, { itemId, quantity: 1 }];

  const nextSave: GameSave = {
    ...save,
    gold: nextGold,
    inventory: nextInventory,
    visitedShops,
    financeHistory: nextFinance,
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    message: `Has comprado «${item.name}» por ${item.price} monedas.`,
    save: nextSave,
  };
}

export function sellInventoryItem(save: GameSave, itemId: string, shopId: string): ActionResult {
  const shop = getShopById(shopId);
  if (!shop || !shop.allowsSell) {
    return { ok: false, message: 'Este establecimiento no compra objetos usados.', save };
  }
  const entry = save.inventory.find((i) => i.itemId === itemId && i.quantity > 0);
  const item = getItemById(itemId);
  if (!entry || !item) {
    return { ok: false, message: 'No dispones de ese objeto para vender.', save };
  }
  if (
    save.equippedWeaponId === itemId ||
    save.equippedShieldId === itemId ||
    save.equippedArmorId === itemId
  ) {
    return {
      ok: false,
      message: 'Desequipa el objeto antes de venderlo.',
      save,
    };
  }

  const value = item.sellPrice ?? Math.max(5, Math.floor(item.price * 0.45));
  const nextGold = save.gold + value;
  const nextInventory = save.inventory
    .map((i) => (i.itemId === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const nextFinance = appendFinanceEntry(
    save,
    `Venta (${shop.name}): ${item.name}`,
    value,
    nextGold,
  );

  return {
    ok: true,
    message: `Vendiste «${item.name}» por +${value} monedas en ${shop.name}.`,
    save: {
      ...save,
      gold: nextGold,
      inventory: nextInventory,
      financeHistory: nextFinance,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function useShopService(save: GameSave, shopId: string): ActionResult {
  const shop = getShopById(shopId);
  if (!shop || !shop.serviceAction) {
    return { ok: false, message: 'Este local no ofrece servicio directo.', save };
  }
  const srv = shop.serviceAction;
  if (save.gold < srv.cost) {
    return {
      ok: false,
      message: `Necesitas ${srv.cost} monedas para este servicio (tienes ${save.gold}).`,
      save,
    };
  }
  const nextGold = save.gold - srv.cost;
  const nextFinance = appendFinanceEntry(
    save,
    `Servicio (${shop.name}): ${srv.label}`,
    -srv.cost,
    nextGold,
  );
  return {
    ok: true,
    message: `${shop.merchantName} atendió a Nicol: ${srv.description}`,
    save: {
      ...save,
      gold: nextGold,
      wellbeing: applyWellbeingDeltas(save.wellbeing, srv.wellbeingDeltas),
      financeHistory: nextFinance,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function useInventoryItem(save: GameSave, itemId: string): ActionResult {
  const entry = save.inventory.find((i) => i.itemId === itemId && i.quantity > 0);
  const item = getItemById(itemId);
  if (!entry || !item) {
    return { ok: false, message: 'No dispones de ese objeto en el inventario.', save };
  }
  if (item.category === 'arma' || item.category === 'escudo' || item.category === 'equipo') {
    return equipEquipmentItem(save, itemId);
  }
  if (item.category === 'tesoro') {
    return {
      ok: false,
      message: 'Los tesoros y cristales pueden venderse en comercios para financiar tu formación.',
      save,
    };
  }
  if (item.category === 'regalo') {
    return {
      ok: false,
      message: 'Los regalos se entregan desde la ventana de Vínculos seleccionando destinatario.',
      save,
    };
  }
  if (!item.allowedStages.includes(save.lifeStage)) {
    return {
      ok: false,
      message: `«${item.name}» no corresponde a la etapa de vida actual.`,
      save,
    };
  }

  const nextInventory = save.inventory
    .map((i) => (i.itemId === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const nextSave: GameSave = {
    ...save,
    inventory: nextInventory,
    wellbeing: applyWellbeingDeltas(save.wellbeing, item.wellbeingDeltas),
    stats: applyStatDeltas(save.stats, item.statDeltas),
    skills: applySkillDeltas(save.skills, item.skillDeltas),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    message: `Nicol utilizó «${item.name}» y sintió sus efectos.`,
    save: nextSave,
  };
}

export function equipEquipmentItem(save: GameSave, itemId: string): ActionResult {
  const entry = save.inventory.find((i) => i.itemId === itemId && i.quantity > 0);
  const item = getItemById(itemId);
  if (!entry || !item) {
    return { ok: false, message: 'No dispones de ese equipo en tu inventario.', save };
  }
  if (item.category !== 'arma' && item.category !== 'escudo' && item.category !== 'equipo') {
    return { ok: false, message: 'Este objeto no se puede equipar como arma, escudo o protección.', save };
  }
  if (!item.allowedStages.includes(save.lifeStage)) {
    return {
      ok: false,
      message: `«${item.name}» requiere una etapa vital superior.`,
      save,
    };
  }

  const slot: EquipmentSlotKind =
    item.equipSlot ??
    (item.category === 'arma' ? 'weapon' : item.category === 'escudo' ? 'shield' : 'armor');

  const updatedBase: GameSave = {
    ...save,
    equippedWeaponId: slot === 'weapon' ? itemId : save.equippedWeaponId,
    equippedShieldId: slot === 'shield' ? itemId : save.equippedShieldId,
    equippedArmorId: slot === 'armor' ? itemId : save.equippedArmorId,
    updatedAt: new Date().toISOString(),
  };

  // Sync active context and also propagate gear to aventura/combate profiles if currently equipping from inventory
  let synced = syncCurrentToContextLoadout(updatedBase);
  if (synced.activeOutfitContext !== 'aventura' && synced.activeOutfitContext !== 'combate') {
    synced = {
      ...synced,
      outfitLoadouts: {
        ...synced.outfitLoadouts,
        aventura: {
          ...synced.outfitLoadouts.aventura,
          weaponId: slot === 'weapon' ? itemId : synced.outfitLoadouts.aventura.weaponId,
          shieldId: slot === 'shield' ? itemId : synced.outfitLoadouts.aventura.shieldId,
          armorId: slot === 'armor' ? itemId : synced.outfitLoadouts.aventura.armorId,
        },
        combate: {
          ...synced.outfitLoadouts.combate,
          weaponId: slot === 'weapon' ? itemId : synced.outfitLoadouts.combate.weaponId,
          shieldId: slot === 'shield' ? itemId : synced.outfitLoadouts.combate.shieldId,
          armorId: slot === 'armor' ? itemId : synced.outfitLoadouts.combate.armorId,
        },
      },
    };
  }

  return {
    ok: true,
    message: `Nicol equipó «${item.name}» y ahora es visible en su perfil de equipamiento.`,
    save: synced,
  };
}

export function unequipEquipmentSlot(save: GameSave, slot: EquipmentSlotKind): ActionResult {
  const updated = syncCurrentToContextLoadout({
    ...save,
    equippedWeaponId: slot === 'weapon' ? null : save.equippedWeaponId,
    equippedShieldId: slot === 'shield' ? null : save.equippedShieldId,
    equippedArmorId: slot === 'armor' ? null : save.equippedArmorId,
    updatedAt: new Date().toISOString(),
  });
  return {
    ok: true,
    message: 'Equipo retirado del perfil activo.',
    save: updated,
  };
}

export function giveGiftToNpc(save: GameSave, itemId: string, npcId: string): ActionResult {
  const entry = save.inventory.find((i) => i.itemId === itemId && i.quantity > 0);
  const item = getItemById(itemId);
  const npcDef = getNpcById(npcId);
  const npcState = save.npcs[npcId];

  if (!entry || !item || item.category !== 'regalo') {
    return { ok: false, message: 'No tienes ese regalo disponible.', save };
  }
  if (!npcDef || !npcState) {
    return { ok: false, message: 'El personaje indicado no está disponible.', save };
  }

  const isFavorite = npcDef.favoriteGiftIds.includes(itemId);
  const affinityGain = (item.giftAffinityBonus ?? 8) + (isFavorite ? 5 : 0);
  const trustGain = isFavorite ? 5 : 3;

  const nextInventory = save.inventory
    .map((i) => (i.itemId === itemId ? { ...i, quantity: i.quantity - 1 } : i))
    .filter((i) => i.quantity > 0);

  const nextSave: GameSave = {
    ...save,
    inventory: nextInventory,
    wellbeing: applyWellbeingDeltas(save.wellbeing, { happiness: 4 }),
    npcs: {
      ...save.npcs,
      [npcId]: {
        ...npcState,
        affinity: clamp(npcState.affinity + affinityGain, 0, 100),
        trust: clamp(npcState.trust + trustGain, 0, 100),
        memories: [
          `Nicol le obsequió ${item.name} (Año ${save.calendar.year}).`,
          ...npcState.memories,
        ].slice(0, 12),
      },
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    message: `${npcDef.name} agradeció mucho «${item.name}» (+${affinityGain} afinidad).`,
    save: nextSave,
  };
}

export function equipOutfit(save: GameSave, outfitId: string): ActionResult {
  const outfit = getOutfitById(outfitId);
  if (!outfit) {
    return { ok: false, message: 'Atuendo no encontrado.', save };
  }
  if (!save.ownedOutfits.includes(outfitId)) {
    return { ok: false, message: 'Aún no has desbloqueado este atuendo.', save };
  }
  if (!outfit.allowedStages.includes(save.lifeStage)) {
    return {
      ok: false,
      message: `El atuendo «${outfit.name}» no es compatible con la etapa actual de Nicol.`,
      save,
    };
  }

  const synced = syncCurrentToContextLoadout({
    ...save,
    equippedOutfitId: outfitId,
    updatedAt: new Date().toISOString(),
  });

  return {
    ok: true,
    message: `Nicol ahora viste «${outfit.name}».`,
    save: synced,
  };
}

export function checkWardrobeLayerCompatibility(
  save: GameSave,
  layerId: string,
  poseKey?: string,
): { compatible: boolean; reason?: string } {
  const layer = getWardrobeLayerById(layerId);
  if (!layer) {
    return { compatible: false, reason: 'Accesorio no encontrado.' };
  }
  if (!layer.allowedStages.includes(save.lifeStage)) {
    return {
      compatible: false,
      reason: `«${layer.name}» está reservado para otra etapa vital y no se fuerza sobre el sprite actual.`,
    };
  }
  const activePose = poseKey ?? save.activePoseKey ?? 'neutral';
  if (!layer.compatiblePoses.includes(activePose)) {
    return {
      compatible: false,
      reason: `«${layer.name}» no es compatible con la pose actual («${activePose}») para evitar desalineación visual.`,
    };
  }
  return { compatible: true };
}

export function equipWardrobeLayer(save: GameSave, layerId: string): ActionResult {
  const layer = getWardrobeLayerById(layerId);
  if (!layer) {
    return { ok: false, message: 'Accesorio no encontrado.', save };
  }
  if (!save.wardrobeLayers.ownedLayerIds.includes(layerId)) {
    return { ok: false, message: 'Todavía no has adquirido este accesorio.', save };
  }
  const compat = checkWardrobeLayerCompatibility(save, layerId, save.activePoseKey);
  if (!compat.compatible) {
    return {
      ok: false,
      message: compat.reason ?? 'Accesorio incompatible con la etapa o pose actual.',
      save,
    };
  }

  const nextEquipped = { ...save.wardrobeLayers.equipped };
  for (const slotKey of Object.keys(nextEquipped) as WardrobeLayerSlot[]) {
    const equippedId = nextEquipped[slotKey];
    if (equippedId && layer.exclusions.includes(equippedId)) {
      nextEquipped[slotKey] = null;
    }
  }
  nextEquipped[layer.slot] = layer.id;

  const synced = syncCurrentToContextLoadout({
    ...save,
    wardrobeLayers: {
      ...save.wardrobeLayers,
      equipped: nextEquipped,
    },
    updatedAt: new Date().toISOString(),
  });

  return {
    ok: true,
    message: `Accesorio «${layer.name}» acoplado en el anclaje ${layer.anchorId} (zIndex ${layer.zIndex}).`,
    save: synced,
  };
}

export function unequipWardrobeLayer(save: GameSave, slot: WardrobeLayerSlot): ActionResult {
  const synced = syncCurrentToContextLoadout({
    ...save,
    wardrobeLayers: {
      ...save.wardrobeLayers,
      equipped: {
        ...save.wardrobeLayers.equipped,
        [slot]: null,
      },
    },
    updatedAt: new Date().toISOString(),
  });
  return {
    ok: true,
    message: 'Accesorio retirado del guardarropa activo.',
    save: synced,
  };
}
