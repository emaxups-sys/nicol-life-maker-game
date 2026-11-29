import { getEnemyById, getRegionById } from '../data/adventure';
import { getItemById } from '../data/items';
import { getNpcById } from '../data/npcs';
import type { BattleAllyState, BattleState, GameSave, TileKind } from '../types/game';
import { appendFinanceEntry } from './economyEngine';
import { nextRandom } from './rng';
import {
  applyReputationDeltas,
  applySkillDeltas,
  applyStatDeltas,
  applyWellbeingDeltas,
  clamp,
} from './statEngine';

export interface NicolCombatProfile {
  maxHp: number;
  maxMp: number;
  attack: number;
  defense: number;
  magicPower: number;
  speed: number;
}

export function getNicolCombatProfile(
  save: GameSave,
  overrides?: { weaponId?: string | null; shieldId?: string | null; armorId?: string | null },
): NicolCombatProfile {
  const wId =
    overrides && overrides.weaponId !== undefined
      ? overrides.weaponId
      : save.equippedWeaponId ?? save.outfitLoadouts?.combate?.weaponId ?? null;
  const sId =
    overrides && overrides.shieldId !== undefined
      ? overrides.shieldId
      : save.equippedShieldId ?? save.outfitLoadouts?.combate?.shieldId ?? null;
  const aId =
    overrides && overrides.armorId !== undefined
      ? overrides.armorId
      : save.equippedArmorId ?? save.outfitLoadouts?.combate?.armorId ?? null;

  const weapon = wId ? getItemById(wId) : undefined;
  const shield = sId ? getItemById(sId) : undefined;
  const armor = aId ? getItemById(aId) : undefined;

  const sportsRank = save.academies.deportes?.rankIndex ?? 0;
  const combatRank = save.academies.combate_aventura?.rankIndex ?? 0;
  const magicRank = save.academies.magia?.rankIndex ?? 0;

  const maxHp = Math.round(
    48 + save.stats.constitution * 0.9 + save.wellbeing.health * 0.35 + sportsRank * 14,
  );
  const maxMp = Math.round(
    24 + save.stats.intelligence * 0.45 + save.stats.faith * 0.55 + magicRank * 10,
  );
  const attack = Math.round(
    10 +
      save.stats.strength * 0.35 +
      save.stats.courage * 0.2 +
      combatRank * 4 +
      (weapon?.attackBonus ?? 0) +
      (shield?.attackBonus ?? 0),
  );
  const defense = Math.round(
    5 +
      save.stats.constitution * 0.22 +
      combatRank * 3 +
      (weapon?.defenseBonus ?? 0) +
      (shield?.defenseBonus ?? 0) +
      (armor?.defenseBonus ?? 0),
  );
  const magicPower = Math.round(
    12 +
      save.skills.magic * 0.5 +
      save.stats.intelligence * 0.3 +
      magicRank * 6 +
      (weapon?.magicBonus ?? 0) +
      (shield?.magicBonus ?? 0) +
      (armor?.magicBonus ?? 0),
  );
  const speed = Math.round(8 + save.skills.athletics * 0.3 + save.stats.courage * 0.15);

  return { maxHp, maxMp, attack, defense, magicPower, speed };
}

function buildCompanionBattleState(save: GameSave): BattleAllyState | null {
  if (!save.activeCompanionId) return null;
  const npc = getNpcById(save.activeCompanionId);
  if (!npc) return null;
  const affinity = save.npcs[npc.id]?.affinity ?? 25;
  const maxHp = Math.round(44 + affinity * 0.4);
  return {
    id: npc.id,
    name: npc.name,
    portraitSrc: npc.portraitSrc ?? '/assets/characters/npcs/npc_clara_mendoza.jpg',
    hp: maxHp,
    maxHp,
    attack: Math.round(6 + affinity * 0.12),
    speed: 11,
  };
}

export function startBattle(
  save: GameSave,
  regionId: string,
  enemyId: string,
  spawnId?: string,
): BattleState | null {
  const enemy = getEnemyById(enemyId);
  if (!enemy) return null;
  const profile = getNicolCombatProfile(save);
  const ally = buildCompanionBattleState(save);
  return {
    regionId,
    spawnId,
    enemy,
    enemyHp: enemy.maxHp,
    enemyMaxHp: enemy.maxHp,
    nicolHp: profile.maxHp,
    nicolMaxHp: profile.maxHp,
    nicolMp: profile.maxMp,
    nicolMaxMp: profile.maxMp,
    ally,
    defending: false,
    turn: 1,
    lastActionAnim: 'none',
    lastDamageToEnemy: 0,
    lastDamageToNicol: 0,
    lastHealToNicol: 0,
    status: 'active',
    logs: [
      {
        turn: 1,
        actor: 'system',
        text: ally
          ? `¡${enemy.name} (${enemy.title}) se interpone en la senda! Nicol y ${ally.name} toman posición de combate.`
          : `¡Aparece ${enemy.name} (${enemy.title})! Prepara tu táctica por turnos.`,
      },
    ],
  };
}

export type BattleActionType = 'attack' | 'defend' | 'skill' | 'magic' | 'item' | 'escape';

export interface BattleStepResult {
  battle: BattleState;
  save: GameSave;
  summaryMessage: string;
}

export function executeBattleAction(
  save: GameSave,
  battle: BattleState,
  action: BattleActionType,
  itemId?: string,
): BattleStepResult {
  if (battle.status !== 'active') {
    return { battle, save, summaryMessage: 'El combate ya finalizó.' };
  }

  const profile = getNicolCombatProfile(save);
  let nextSave = { ...save };
  let enemyHp = battle.enemyHp;
  let nicolHp = battle.nicolHp;
  let nicolMp = battle.nicolMp;
  let ally = battle.ally ? { ...battle.ally } : null;
  let defending = false;
  let lastActionAnim: BattleState['lastActionAnim'] = 'none';
  let lastDamageToEnemy = 0;
  let lastDamageToNicol = 0;
  let lastHealToNicol = 0;
  const logs = [...battle.logs];
  let rngState = save.rngState;
  const r1 = nextRandom(rngState);
  rngState = r1.nextState;
  const r2 = nextRandom(rngState);
  rngState = r2.nextState;

  if (action === 'escape') {
    logs.push({
      turn: battle.turn,
      actor: 'nicol',
      text: 'Nicol toma distancia con serenidad y regresa al mapa sin sufrir heridas graves.',
    });
    nextSave = {
      ...nextSave,
      rngState,
      wellbeing: applyWellbeingDeltas(nextSave.wellbeing, { energy: -6, stress: 3 }),
      updatedAt: new Date().toISOString(),
    };
    return {
      battle: {
        ...battle,
        status: 'escaped',
        lastActionAnim: 'none',
        lastDamageToEnemy: 0,
        lastDamageToNicol: 0,
        lastHealToNicol: 0,
        logs,
      },
      save: nextSave,
      summaryMessage: 'Retirada segura realizada.',
    };
  }

  if (action === 'attack') {
    const dmg = Math.max(4, Math.round(profile.attack - battle.enemy.defense * 0.45 + r1.value * 5));
    enemyHp = Math.max(0, enemyHp - dmg);
    lastDamageToEnemy = dmg;
    lastActionAnim = 'nicol_attack';
    logs.push({
      turn: battle.turn,
      actor: 'nicol',
      text: `Nicol ataca con decisión e inflige ${dmg} puntos de daño a ${battle.enemy.name}.`,
    });
  } else if (action === 'defend') {
    defending = true;
    lastActionAnim = 'nicol_defend';
    const mpRecover = Math.min(battle.nicolMaxMp - nicolMp, 6);
    nicolMp += mpRecover;
    logs.push({
      turn: battle.turn,
      actor: 'nicol',
      text: `Nicol adopta postura defensiva (reduce el daño entrante a la mitad y recupera +${mpRecover} PM).`,
    });
  } else if (action === 'skill') {
    if (nicolMp < 6) {
      return {
        battle,
        save,
        summaryMessage: 'Necesitas al menos 6 PM para usar Golpe Firme.',
      };
    }
    nicolMp -= 6;
    const dmg = Math.max(8, Math.round(profile.attack * 1.45 - battle.enemy.defense * 0.35 + r1.value * 6));
    enemyHp = Math.max(0, enemyHp - dmg);
    lastDamageToEnemy = dmg;
    lastActionAnim = 'nicol_skill';
    logs.push({
      turn: battle.turn,
      actor: 'nicol',
      text: `Nicol ejecuta «Golpe Firme» (-6 PM) e inflige ${dmg} de daño preciso.`,
    });
  } else if (action === 'magic') {
    if (nicolMp < 8) {
      return {
        battle,
        save,
        summaryMessage: 'Necesitas al menos 8 PM para lanzar Destello del Alba.',
      };
    }
    nicolMp -= 8;
    const dmg = Math.max(10, Math.round(profile.magicPower * 1.25 - battle.enemy.defense * 0.2 + r1.value * 7));
    enemyHp = Math.max(0, enemyHp - dmg);
    lastDamageToEnemy = dmg;
    lastActionAnim = 'nicol_magic';
    logs.push({
      turn: battle.turn,
      actor: 'nicol',
      text: `Nicol conjura «Destello del Alba» (-8 PM), causando ${dmg} de daño elemental.`,
    });
  } else if (action === 'item') {
    const chosenId =
      itemId ??
      save.inventory.find(
        (e) =>
          e.quantity > 0 &&
          ['merienda_frutas', 'tonico_herbal', 'elixir_luciernaga', 'pastel_cerezo', 'infusion_lavanda'].includes(
            e.itemId,
          ),
      )?.itemId;
    const item = chosenId ? getItemById(chosenId) : undefined;
    if (!chosenId || !item) {
      return {
        battle,
        save,
        summaryMessage: 'No tienes tónicos ni meriendas curativas en el inventario.',
      };
    }
    const healAmt = Math.max(18, (item.wellbeingDeltas?.health ?? 0) + (item.wellbeingDeltas?.energy ?? 0));
    nicolHp = Math.min(battle.nicolMaxHp, nicolHp + healAmt);
    lastHealToNicol = healAmt;
    lastActionAnim = 'nicol_heal';
    nextSave = {
      ...nextSave,
      inventory: nextSave.inventory
        .map((i) => (i.itemId === chosenId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0),
    };
    logs.push({
      turn: battle.turn,
      actor: 'nicol',
      text: `Nicol utiliza «${item.name}» y recupera +${healAmt} PV.`,
    });
  }

  // Companion assistive action if enemy still standing and ally is active
  if (enemyHp > 0 && ally && ally.hp > 0) {
    if (nicolHp < battle.nicolMaxHp * 0.45) {
      const cheerHeal = Math.max(8, Math.round(battle.nicolMaxHp * 0.16));
      nicolHp = Math.min(battle.nicolMaxHp, nicolHp + cheerHeal);
      lastHealToNicol += cheerHeal;
      logs.push({
        turn: battle.turn,
        actor: 'ally',
        text: `${ally.name} asiste a Nicol con un vendaje rápido y palabras de ánimo (+${cheerHeal} PV).`,
      });
    } else {
      const allyDmg = Math.max(3, Math.round(ally.attack - battle.enemy.defense * 0.3 + r1.value * 3));
      enemyHp = Math.max(0, enemyHp - allyDmg);
      lastDamageToEnemy += allyDmg;
      logs.push({
        turn: battle.turn,
        actor: 'ally',
        text: `${ally.name} apoya desde el flanco e inflige ${allyDmg} de daño adicional.`,
      });
    }
  }

  // Victory check
  if (enemyHp <= 0) {
    const rewardGold = battle.enemy.goldReward;
    const nextGold = nextSave.gold + rewardGold;
    const nextFinance = appendFinanceEntry(
      nextSave,
      `Botín de combate: ${battle.enemy.name}`,
      rewardGold,
      nextGold,
    );
    const defeated = nextSave.futureExtensions.defeatedEnemyIds.includes(battle.enemy.id)
      ? nextSave.futureExtensions.defeatedEnemyIds
      : [...nextSave.futureExtensions.defeatedEnemyIds, battle.enemy.id];
    const completedExp =
      battle.enemy.isBoss && !nextSave.completedExpeditions.includes(battle.regionId)
        ? [...nextSave.completedExpeditions, battle.regionId]
        : nextSave.completedExpeditions;

    let nextInventory = nextSave.inventory;
    let dropText = '';
    if (battle.enemy.dropItemId) {
      const dropDef = getItemById(battle.enemy.dropItemId);
      if (dropDef) {
        const hasDrop = nextInventory.find((i) => i.itemId === dropDef.id);
        nextInventory = hasDrop
          ? nextInventory.map((i) =>
              i.itemId === dropDef.id ? { ...i, quantity: i.quantity + 1 } : i,
            )
          : [...nextInventory, { itemId: dropDef.id, quantity: 1 }];
        dropText = ` y +1 ${dropDef.name}`;
      }
    }

    logs.push({
      turn: battle.turn,
      actor: 'system',
      text: `¡Victoria! ${battle.enemy.name} se retira vencido. Obtienes +${rewardGold} monedas${dropText} (${battle.enemy.expNote}).`,
    });

    nextSave = {
      ...nextSave,
      rngState,
      gold: nextGold,
      inventory: nextInventory,
      financeHistory: nextFinance,
      wellbeing: applyWellbeingDeltas(nextSave.wellbeing, {
        energy: -8,
        happiness: 6,
      }),
      stats: applyStatDeltas(nextSave.stats, {
        courage: battle.enemy.isBoss ? 8 : 3,
        strength: battle.enemy.isBoss ? 5 : 2,
      }),
      skills: applySkillDeltas(nextSave.skills, {
        survival: battle.enemy.isBoss ? 8 : 4,
        magic: action === 'magic' ? 4 : 1,
      }),
      reputations: applyReputationDeltas(nextSave.reputations, {
        adventurer: battle.enemy.isBoss ? 12 : 4,
        martial: battle.enemy.isBoss ? 8 : 2,
      }),
      completedExpeditions: completedExp,
      futureExtensions: {
        ...nextSave.futureExtensions,
        defeatedEnemyIds: defeated,
      },
      updatedAt: new Date().toISOString(),
    };

    return {
      battle: {
        ...battle,
        enemyHp: 0,
        nicolHp,
        nicolMp,
        ally,
        lastActionAnim,
        lastDamageToEnemy,
        lastDamageToNicol: 0,
        lastHealToNicol,
        status: 'victory',
        logs,
      },
      save: nextSave,
      summaryMessage: `¡Victoria frente a ${battle.enemy.name}! (+${rewardGold} monedas${dropText}).`,
    };
  }

  // Enemy counterattack
  const useSpecial = battle.turn % 3 === 0 && Boolean(battle.enemy.specialMoveName);
  const rawEnemyDmg = Math.max(
    3,
    Math.round(
      battle.enemy.attack * (useSpecial ? 1.2 : 1) - profile.defense * 0.45 + r2.value * 4,
    ),
  );
  const finalEnemyDmg = defending ? Math.max(1, Math.floor(rawEnemyDmg * 0.45)) : rawEnemyDmg;
  nicolHp = Math.max(0, nicolHp - finalEnemyDmg);
  lastDamageToNicol = finalEnemyDmg;

  logs.push({
    turn: battle.turn,
    actor: 'enemy',
    text: useSpecial
      ? `${battle.enemy.name} usa «${battle.enemy.specialMoveName}» e inflige ${finalEnemyDmg} de daño${defending ? ' (amortiguado por la guardia)' : ''}.`
      : `${battle.enemy.name} contraataca e inflige ${finalEnemyDmg} de daño${defending ? ' (amortiguado por la guardia)' : ''}.`,
  });

  if (nicolHp <= 0) {
    logs.push({
      turn: battle.turn,
      actor: 'system',
      text: 'Nicol se queda sin fuerzas y regresa al punto de entrada para recuperarse en Valverde del Alba.',
    });
    nextSave = {
      ...nextSave,
      rngState,
      wellbeing: applyWellbeingDeltas(nextSave.wellbeing, {
        health: -14,
        energy: -16,
        stress: 10,
      }),
      updatedAt: new Date().toISOString(),
    };
    return {
      battle: {
        ...battle,
        enemyHp,
        nicolHp: 0,
        nicolMp,
        ally,
        lastActionAnim: 'enemy_hit',
        lastDamageToEnemy,
        lastDamageToNicol,
        lastHealToNicol,
        status: 'defeat',
        logs,
      },
      save: nextSave,
      summaryMessage: 'Nicol se retiró a descansar tras caer en combate.',
    };
  }

  nextSave = { ...nextSave, rngState };
  return {
    battle: {
      ...battle,
      enemyHp,
      nicolHp,
      nicolMp,
      ally,
      defending: false,
      lastActionAnim,
      lastDamageToEnemy,
      lastDamageToNicol,
      lastHealToNicol,
      turn: battle.turn + 1,
      logs,
    },
    save: nextSave,
    summaryMessage: `Turno ${battle.turn} resuelto.`,
  };
}

export function resolveExplorationTile(
  save: GameSave,
  regionId: string,
  tile: TileKind,
): { save: GameSave; message: string; triggerEnemyId?: string } {
  const region = getRegionById(regionId);
  if (!region) return { save, message: 'Región no encontrada.' };

  const discovered = save.futureExtensions.discoveredRegions.includes(regionId)
    ? save.futureExtensions.discoveredRegions
    : [...save.futureExtensions.discoveredRegions, regionId];

  let nextSave: GameSave = {
    ...save,
    futureExtensions: {
      ...save.futureExtensions,
      discoveredRegions: discovered,
    },
  };

  if (tile === 'chest') {
    const goldGain = Math.round(region.rewardGold * 0.4);
    const nextGold = nextSave.gold + goldGain;
    nextSave = {
      ...nextSave,
      gold: nextGold,
      financeHistory: appendFinanceEntry(
        nextSave,
        `Cofre descubierto en ${region.name}`,
        goldGain,
        nextGold,
      ),
      wellbeing: applyWellbeingDeltas(nextSave.wellbeing, { happiness: 6 }),
      skills: applySkillDeltas(nextSave.skills, { survival: 3 }),
      updatedAt: new Date().toISOString(),
    };
    return {
      save: nextSave,
      message: `¡Encontraste un cofre de viaje! +${goldGain} monedas y +3 Exploración.`,
    };
  }

  if (tile === 'herb') {
    const existing = nextSave.inventory.find((i) => i.itemId === 'infusion_lavanda');
    const nextInventory = existing
      ? nextSave.inventory.map((i) =>
          i.itemId === 'infusion_lavanda' ? { ...i, quantity: i.quantity + 1 } : i,
        )
      : [...nextSave.inventory, { itemId: 'infusion_lavanda', quantity: 1 }];
    nextSave = {
      ...nextSave,
      inventory: nextInventory,
      skills: applySkillDeltas(nextSave.skills, { science: 2, survival: 2 }),
      updatedAt: new Date().toISOString(),
    };
    return {
      save: nextSave,
      message: 'Recolectaste hierbas aromáticas del claro (+1 Infusión de Lavanda Serena en el inventario).',
    };
  }

  if (tile === 'camp') {
    nextSave = {
      ...nextSave,
      wellbeing: applyWellbeingDeltas(nextSave.wellbeing, {
        energy: 18,
        health: 10,
        stress: -10,
      }),
      updatedAt: new Date().toISOString(),
    };
    return {
      save: nextSave,
      message: 'Descansaste junto al campamento seguro (+18 Energía, +10 Salud, -10 Estrés).',
    };
  }

  if (tile === 'enemy') {
    const r = nextRandom(nextSave.rngState);
    const enemyId = region.enemyIds[Math.floor(r.value * region.enemyIds.length)] ?? region.enemyIds[0];
    return {
      save: { ...nextSave, rngState: r.nextState },
      message: '¡Un encuentro salvaje bloquea la senda!',
      triggerEnemyId: enemyId,
    };
  }

  if (tile === 'boss') {
    return {
      save: nextSave,
      message: `¡Has llegado ante el guardián de ${region.name}!`,
      triggerEnemyId: region.bossId,
    };
  }

  nextSave = {
    ...nextSave,
    wellbeing: applyWellbeingDeltas(nextSave.wellbeing, { energy: -2 }),
    skills: applySkillDeltas(nextSave.skills, {
      survival: clamp(nextSave.skills.survival + 1, 0, 999) - nextSave.skills.survival,
    }),
  };
  return {
    save: nextSave,
    message: `Nicol avanza con paso firme por ${region.name}.`,
  };
}
