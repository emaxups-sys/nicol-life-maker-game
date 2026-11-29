import { GAME_IDENTITY } from '../config/gameConstants';
import type { GameSave, SaveSlotSummary } from '../types/game';

const DB_NAME = 'nicol-life-maker-db';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const LS_PREFIX = 'nicol_life_maker_slot_';

export const AUTO_SAVE_SLOT = 'autosave';
export const MANUAL_SLOTS = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5'] as const;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SAVES)) {
          db.createObjectStore(STORE_SAVES);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function validateAndMigrateSave(raw: unknown): GameSave | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<GameSave>;
  if (
    typeof candidate.saveVersion !== 'number' ||
    !candidate.profile ||
    !candidate.calendar ||
    !candidate.wellbeing ||
    !candidate.stats ||
    !candidate.skills ||
    typeof candidate.age !== 'number'
  ) {
    return null;
  }

  const rawAudio = candidate.audioSettings;
  const migratedAudio = {
    musicVolume: typeof rawAudio?.musicVolume === 'number' ? rawAudio.musicVolume : 0.28,
    ambientVolume: typeof rawAudio?.ambientVolume === 'number' ? rawAudio.ambientVolume : 0.32,
    sfxVolume: typeof rawAudio?.sfxVolume === 'number' ? rawAudio.sfxVolume : 0.55,
    muted: typeof rawAudio?.muted === 'boolean' ? rawAudio.muted : false,
    musicEnabled: typeof rawAudio?.musicEnabled === 'boolean' ? rawAudio.musicEnabled : true,
    ambientEnabled:
      typeof rawAudio?.ambientEnabled === 'boolean'
        ? candidate.saveVersion < 2
          ? true
          : rawAudio.ambientEnabled
        : true,
  };

  const equippedOutfitId = candidate.equippedOutfitId ?? 'infantil_mariposa';
  const wardrobeLayers = candidate.wardrobeLayers ?? {
    ownedLayerIds: ['lazo_rosa_alba', 'broche_academia'],
    equipped: { head: null, neck: null, badge: null },
  };
  const equippedWeaponId = candidate.equippedWeaponId ?? null;
  const equippedShieldId = candidate.equippedShieldId ?? null;
  const equippedArmorId = candidate.equippedArmorId ?? null;
  const defaultContextLoadouts = {
    hogar: {
      outfitId: equippedOutfitId,
      layers: { ...wardrobeLayers.equipped },
      weaponId: null,
      shieldId: null,
      armorId: null,
    },
    ciudad: {
      outfitId: equippedOutfitId,
      layers: { ...wardrobeLayers.equipped },
      weaponId: null,
      shieldId: null,
      armorId: null,
    },
    academia: {
      outfitId: equippedOutfitId,
      layers: { ...wardrobeLayers.equipped },
      weaponId: null,
      shieldId: null,
      armorId: null,
    },
    trabajo: {
      outfitId: equippedOutfitId,
      layers: { ...wardrobeLayers.equipped },
      weaponId: null,
      shieldId: null,
      armorId: null,
    },
    aventura: {
      outfitId: equippedOutfitId,
      layers: { ...wardrobeLayers.equipped },
      weaponId: equippedWeaponId,
      shieldId: equippedShieldId,
      armorId: equippedArmorId,
    },
    combate: {
      outfitId: equippedOutfitId,
      layers: { ...wardrobeLayers.equipped },
      weaponId: equippedWeaponId,
      shieldId: equippedShieldId,
      armorId: equippedArmorId,
    },
  };

  return {
    ...(candidate as GameSave),
    saveVersion: GAME_IDENTITY.saveVersion,
    monthlyHistory: Array.isArray(candidate.monthlyHistory) ? candidate.monthlyHistory : [],
    financeHistory: Array.isArray(candidate.financeHistory) ? candidate.financeHistory : [],
    inventory: Array.isArray(candidate.inventory) ? candidate.inventory : [],
    ownedOutfits: Array.isArray(candidate.ownedOutfits) ? candidate.ownedOutfits : [equippedOutfitId],
    equippedOutfitId,
    wardrobeLayers,
    equippedWeaponId,
    equippedShieldId,
    equippedArmorId,
    activeOutfitContext: candidate.activeOutfitContext ?? 'hogar',
    outfitLoadouts:
      candidate.outfitLoadouts && typeof candidate.outfitLoadouts === 'object'
        ? { ...defaultContextLoadouts, ...candidate.outfitLoadouts }
        : defaultContextLoadouts,
    activeCompanionId:
      candidate.activeCompanionId === undefined ? 'clara' : candidate.activeCompanionId,
    mapExplorationState:
      candidate.mapExplorationState && typeof candidate.mapExplorationState === 'object'
        ? candidate.mapExplorationState
        : {},
    academies: candidate.academies && typeof candidate.academies === 'object' ? candidate.academies : {},
    certificates: Array.isArray(candidate.certificates) ? candidate.certificates : [],
    festivalHistory: Array.isArray(candidate.festivalHistory) ? candidate.festivalHistory : [],
    rivalStates: candidate.rivalStates && typeof candidate.rivalStates === 'object' ? candidate.rivalStates : {},
    visitedShops: Array.isArray(candidate.visitedShops) ? candidate.visitedShops : [],
    completedExpeditions: Array.isArray(candidate.completedExpeditions) ? candidate.completedExpeditions : [],
    flags: Array.isArray(candidate.flags) ? candidate.flags : [],
    seenEventIds: Array.isArray(candidate.seenEventIds) ? candidate.seenEventIds : [],
    audioSettings: migratedAudio,
    futureExtensions: candidate.futureExtensions ?? {
      discoveredRegions: ['valverde_del_alba'],
      defeatedEnemyIds: [],
      tournamentWins: [],
      unlockedEndingIds: [],
      adultContinuationActive: false,
      secretCodesRedeemed: [],
    },
  };
}

export async function saveToSlot(slotKey: string, save: GameSave): Promise<void> {
  const payload: GameSave = {
    ...save,
    updatedAt: new Date().toISOString(),
  };
  const serialized = JSON.stringify(payload);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LS_PREFIX + slotKey, serialized);
    }
  } catch {
    // Ignore quota error on backup mirror
  }

  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_SAVES, 'readwrite');
      tx.objectStore(STORE_SAVES).put(payload, slotKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadFromSlot(slotKey: string): Promise<GameSave | null> {
  const db = await openDb();
  if (db) {
    const fromIdb = await new Promise<unknown>((resolve) => {
      try {
        const tx = db.transaction(STORE_SAVES, 'readonly');
        const req = tx.objectStore(STORE_SAVES).get(slotKey);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    const validated = validateAndMigrateSave(fromIdb);
    if (validated) return validated;
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const text = localStorage.getItem(LS_PREFIX + slotKey);
      if (text) {
        return validateAndMigrateSave(JSON.parse(text));
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function deleteSlot(slotKey: string): Promise<void> {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LS_PREFIX + slotKey);
    }
  } catch {
    // ignore
  }
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_SAVES, 'readwrite');
      tx.objectStore(STORE_SAVES).delete(slotKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function listSaveSlots(): Promise<Record<string, SaveSlotSummary | null>> {
  const keys = [AUTO_SAVE_SLOT, ...MANUAL_SLOTS];
  const result: Record<string, SaveSlotSummary | null> = {};
  for (const key of keys) {
    const save = await loadFromSlot(key);
    result[key] = save
      ? {
          slotKey: key,
          slotLabel: key === AUTO_SAVE_SLOT ? 'Guardado automático' : `Ranura ${key.replace('slot_', '')}`,
          updatedAt: save.updatedAt,
          fullName: `${save.profile.firstName} ${save.profile.lastName}`,
          age: save.age,
          lifeStage: save.lifeStage,
          year: save.calendar.year,
          month: save.calendar.month,
          gold: save.gold,
          mode: save.profile.mode,
          difficulty: save.profile.difficulty,
        }
      : null;
  }
  return result;
}

export function exportSaveToJsonString(save: GameSave): string {
  return JSON.stringify(save, null, 2);
}

export function parseImportedSaveJson(jsonText: string): { ok: boolean; save?: GameSave; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    const valid = validateAndMigrateSave(parsed);
    if (!valid) {
      return { ok: false, error: 'El archivo JSON no corresponde a una partida válida de NICOL LIFE MAKER.' };
    }
    return { ok: true, save: valid };
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo JSON. Verifica que el formato esté completo.' };
  }
}
