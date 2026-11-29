import type { Direction, GridCoord, TopDownTerrain } from '../types/game';

/**
 * Metadata and pure animation/control helpers for Nicol's 6x4 (24-frame) top-down walk spritesheet.
 * Source sheet: 1536 x 1024 px, 6 columns x 4 rows, 256 x 256 px per cell, transparent RGBA PNG.
 * Row 0: down (frontal), Row 1: left, Row 2: right, Row 3: up (posterior).
 */
export const NICOL_WALK_SHEET = {
  alignedSheetSrc: '/assets/characters/nicol/topdown/nicol_child_walk_aligned.png',
  originalSheetSrc: '/assets/characters/nicol/topdown/nicol_child_walk_sheet.png',
  width: 1536,
  height: 1024,
  columns: 6,
  rows: 4,
  cellWidth: 256,
  cellHeight: 256,
  totalFrames: 24,
  rowByDirection: {
    down: 0,
    left: 1,
    right: 2,
    up: 3,
  } as Record<Direction, number>,
} as const;

export type FootstepFoot = 'left' | 'right';

/**
 * Exact foot-strike frames in Nicol's 6-frame walk cycle:
 * - Frame 1: left/first foot plant
 * - Frame 4: right/second foot plant
 */
export const WALK_FOOTSTEP_FRAMES = {
  left: 1,
  right: 4,
} as const;

export type FootstepSurface = 'grass' | 'dirt' | 'stone' | 'sand' | 'snow' | 'wood' | 'magic';

export interface WalkAnimationConfig {
  fps: number;
  minFps: number;
  maxFps: number;
  framesPerDirection: number;
  idleFrameIndex: number;
  stepIntervalMs: number;
  tileTransitionMs: number;
}

export const DEFAULT_WALK_ANIMATION_CONFIG: WalkAnimationConfig = {
  fps: 9,
  minFps: 6,
  maxFps: 14,
  framesPerDirection: 6,
  idleFrameIndex: 0,
  stepIntervalMs: 210,
  tileTransitionMs: 195,
};

export function clampWalkFps(fps: number): number {
  return Math.max(
    DEFAULT_WALK_ANIMATION_CONFIG.minFps,
    Math.min(DEFAULT_WALK_ANIMATION_CONFIG.maxFps, Math.round(fps)),
  );
}

/**
 * Returns which foot makes ground contact on the given 0..5 walk cycle frame, or null on passing/lift frames.
 */
export function getFootstepFootForFrame(frameIndex: number): FootstepFoot | null {
  const col =
    ((Math.floor(frameIndex) % NICOL_WALK_SHEET.columns) + NICOL_WALK_SHEET.columns) %
    NICOL_WALK_SHEET.columns;
  if (col === WALK_FOOTSTEP_FRAMES.left) return 'left';
  if (col === WALK_FOOTSTEP_FRAMES.right) return 'right';
  return null;
}

/**
 * Maps a top-down tile terrain type to its acoustic & dust particle surface category.
 */
export function getFootstepSurfaceForTerrain(terrain: TopDownTerrain): FootstepSurface {
  switch (terrain) {
    case 'grass':
    case 'herb':
      return 'grass';
    case 'dirt':
    case 'camp':
      return 'dirt';
    case 'stone':
    case 'chest':
      return 'stone';
    case 'sand':
      return 'sand';
    case 'snow':
      return 'snow';
    case 'bridge':
      return 'wood';
    case 'exit':
      return 'magic';
    default:
      return 'dirt';
  }
}

export interface FootstepParticleStyle {
  primaryColor: string;
  secondaryColor: string;
  highlightColor: string;
  baseSizePx: number;
  lifetimeMs: number;
  driftDistancePx: number;
}

export function getFootstepParticleStyle(surface: FootstepSurface): FootstepParticleStyle {
  switch (surface) {
    case 'grass':
      return {
        primaryColor: 'rgba(210, 224, 168, 0.86)',
        secondaryColor: 'rgba(136, 179, 109, 0.82)',
        highlightColor: 'rgba(241, 248, 214, 0.9)',
        baseSizePx: 9,
        lifetimeMs: 430,
        driftDistancePx: 14,
      };
    case 'dirt':
      return {
        primaryColor: 'rgba(222, 192, 146, 0.9)',
        secondaryColor: 'rgba(181, 142, 94, 0.84)',
        highlightColor: 'rgba(246, 232, 202, 0.92)',
        baseSizePx: 10.5,
        lifetimeMs: 470,
        driftDistancePx: 16,
      };
    case 'stone':
      return {
        primaryColor: 'rgba(205, 212, 224, 0.84)',
        secondaryColor: 'rgba(154, 164, 184, 0.78)',
        highlightColor: 'rgba(238, 242, 249, 0.9)',
        baseSizePx: 8.5,
        lifetimeMs: 390,
        driftDistancePx: 12,
      };
    case 'sand':
      return {
        primaryColor: 'rgba(244, 214, 144, 0.92)',
        secondaryColor: 'rgba(217, 170, 92, 0.86)',
        highlightColor: 'rgba(255, 243, 204, 0.94)',
        baseSizePx: 11,
        lifetimeMs: 490,
        driftDistancePx: 17,
      };
    case 'snow':
      return {
        primaryColor: 'rgba(234, 246, 255, 0.94)',
        secondaryColor: 'rgba(184, 220, 245, 0.86)',
        highlightColor: 'rgba(255, 255, 255, 0.98)',
        baseSizePx: 10,
        lifetimeMs: 460,
        driftDistancePx: 15,
      };
    case 'wood':
      return {
        primaryColor: 'rgba(212, 176, 132, 0.82)',
        secondaryColor: 'rgba(160, 118, 76, 0.76)',
        highlightColor: 'rgba(238, 216, 184, 0.86)',
        baseSizePx: 8,
        lifetimeMs: 370,
        driftDistancePx: 11,
      };
    case 'magic':
      return {
        primaryColor: 'rgba(229, 198, 255, 0.9)',
        secondaryColor: 'rgba(245, 217, 150, 0.88)',
        highlightColor: 'rgba(255, 255, 255, 0.96)',
        baseSizePx: 9,
        lifetimeMs: 500,
        driftDistancePx: 16,
      };
  }
}

export interface DustParticle {
  id: string;
  /** Fractional grid-space tile coordinates (0..cols, 0..rows) */
  xTile: number;
  yTile: number;
  /** Drift vector in px over particle lifetime */
  driftX: number;
  driftY: number;
  /** Rendered diameter in px */
  sizePx: number;
  color: string;
  highlightColor: string;
  durationMs: number;
  createdAt: number;
  surface: FootstepSurface;
  foot: FootstepFoot;
  variant: 'puff' | 'speck';
}

/**
 * Computes Nicol's exact smoothly interpolated tile position between previous and current tile.
 */
export function interpolateTilePosition(
  from: GridCoord,
  to: GridCoord,
  elapsedMs: number,
  transitionMs: number,
): { col: number; row: number } {
  if (transitionMs <= 0) return { col: to.c, row: to.r };
  const t = Math.max(0, Math.min(1, elapsedMs / transitionMs));
  return {
    col: from.c + (to.c - from.c) * t,
    row: from.r + (to.r - from.r) * t,
  };
}

/**
 * Generates deterministic, direction- and surface-calibrated dust particles right at Nicol's active foot.
 */
export function createFootstepDustParticles(params: {
  tileX: number;
  tileY: number;
  facing: Direction;
  terrain: TopDownTerrain;
  foot: FootstepFoot;
  now: number;
  seed: number;
}): DustParticle[] {
  const { tileX, tileY, facing, terrain, foot, now, seed } = params;
  const surface = getFootstepSurfaceForTerrain(terrain);
  const style = getFootstepParticleStyle(surface);
  const footSign = foot === 'left' ? -1 : 1;

  // Deterministic pseudo-random helper in [-1, 1] for organic spread without flaky tests
  const jitter = (n: number) => Math.sin((seed + 1) * 12.9898 + n * 78.233);

  // Opposite-of-movement kick vector (particles trail behind Nicol's heels)
  let backX = 0;
  let backY = 0;
  let heelOffsetX = 0;
  let heelOffsetY = 0.86; // Bottom of the tile where Nicol's shoes plant

  switch (facing) {
    case 'down':
      backX = footSign * 0.25;
      backY = -0.85;
      heelOffsetX = 0.5 + footSign * 0.12;
      heelOffsetY = 0.84;
      break;
    case 'up':
      backX = footSign * 0.25;
      backY = 0.72;
      heelOffsetX = 0.5 + footSign * 0.12;
      heelOffsetY = 0.9;
      break;
    case 'left':
      backX = 0.92;
      backY = -0.28;
      heelOffsetX = 0.58;
      heelOffsetY = 0.88 + footSign * 0.04;
      break;
    case 'right':
      backX = -0.92;
      backY = -0.28;
      heelOffsetX = 0.42;
      heelOffsetY = 0.88 + footSign * 0.04;
      break;
  }

  const baseX = tileX + heelOffsetX;
  const baseY = tileY + heelOffsetY;
  const d = style.driftDistancePx;

  return [
    {
      id: `dust-${seed}-0`,
      xTile: baseX + jitter(1) * 0.04,
      yTile: baseY + jitter(2) * 0.03,
      driftX: Math.round((backX * d + jitter(3) * 3.5) * 10) / 10,
      driftY: Math.round((backY * d - 3 + jitter(4) * 2.5) * 10) / 10,
      sizePx: style.baseSizePx,
      color: style.primaryColor,
      highlightColor: style.highlightColor,
      durationMs: style.lifetimeMs,
      createdAt: now,
      surface,
      foot,
      variant: 'puff',
    },
    {
      id: `dust-${seed}-1`,
      xTile: baseX - footSign * 0.07 + jitter(5) * 0.04,
      yTile: baseY - 0.03 + jitter(6) * 0.03,
      driftX: Math.round((backX * d * 0.65 - footSign * 4 + jitter(7) * 3) * 10) / 10,
      driftY: Math.round((backY * d * 0.65 - 5 + jitter(8) * 2) * 10) / 10,
      sizePx: Math.round(style.baseSizePx * 0.72 * 10) / 10,
      color: style.secondaryColor,
      highlightColor: style.highlightColor,
      durationMs: Math.round(style.lifetimeMs * 0.86),
      createdAt: now,
      surface,
      foot,
      variant: 'puff',
    },
    {
      id: `dust-${seed}-2`,
      xTile: baseX + footSign * 0.06,
      yTile: baseY - 0.02,
      driftX: Math.round((backX * d * 1.15 + footSign * 5 + jitter(9) * 3) * 10) / 10,
      driftY: Math.round((backY * d * 0.9 - 6.5 + jitter(10) * 2) * 10) / 10,
      sizePx: Math.max(3.5, Math.round(style.baseSizePx * 0.44 * 10) / 10),
      color: style.highlightColor,
      highlightColor: style.primaryColor,
      durationMs: Math.round(style.lifetimeMs * 0.74),
      createdAt: now,
      surface,
      foot,
      variant: 'speck',
    },
  ];
}

/**
 * Removes expired dust particles and bounds the active pool to keep DOM rendering lightweight.
 */
export function pruneExpiredDustParticles(
  particles: DustParticle[],
  now: number,
  maxActive: number = 27,
): DustParticle[] {
  const alive = particles.filter((p) => now - p.createdAt < p.durationMs);
  if (alive.length <= maxActive) return alive;
  return alive.slice(alive.length - maxActive);
}

/**
 * Returns the exact sliced individual PNG frame path for a given direction and column (0..5).
 */
export function getWalkFramePath(direction: Direction, frameIndex: number): string {
  const safeCol = ((Math.floor(frameIndex) % NICOL_WALK_SHEET.columns) + NICOL_WALK_SHEET.columns) % NICOL_WALK_SHEET.columns;
  return `/assets/characters/nicol/topdown/walk_${direction}_${safeCol}.png`;
}

/**
 * Returns exact CSS background-position percentages for a 6x4 spritesheet with backgroundSize '600% 400%'.
 */
export function getWalkSheetBackgroundPosition(direction: Direction, frameIndex: number): {
  row: number;
  col: number;
  xPercent: number;
  yPercent: number;
  cssPosition: string;
} {
  const row = NICOL_WALK_SHEET.rowByDirection[direction];
  const col =
    ((Math.floor(frameIndex) % NICOL_WALK_SHEET.columns) + NICOL_WALK_SHEET.columns) %
    NICOL_WALK_SHEET.columns;
  const xPercent = (col / (NICOL_WALK_SHEET.columns - 1)) * 100;
  const yPercent = (row / (NICOL_WALK_SHEET.rows - 1)) * 100;
  return {
    row,
    col,
    xPercent,
    yPercent,
    cssPosition: `${xPercent}% ${yPercent}%`,
  };
}

/**
 * Advances a 6-frame continuous walk cycle deterministically given elapsed ms and target FPS.
 * Emits `footstepFoot` whenever the cycle enters a ground-contact frame (frame 1 = left, frame 4 = right).
 */
export function advanceWalkCycle(
  currentFrame: number,
  accumulatedMs: number,
  deltaMs: number,
  fps: number = DEFAULT_WALK_ANIMATION_CONFIG.fps,
): { frame: number; remainderMs: number; footstepFoot: FootstepFoot | null } {
  const safeFps = clampWalkFps(fps);
  const frameDurationMs = 1000 / safeFps;
  let total = accumulatedMs + Math.max(0, deltaMs);
  let frame = currentFrame;
  let footstepFoot: FootstepFoot | null = null;
  while (total >= frameDurationMs) {
    total -= frameDurationMs;
    frame = (frame + 1) % NICOL_WALK_SHEET.columns;
    const contact = getFootstepFootForFrame(frame);
    if (contact) {
      footstepFoot = contact;
    }
  }
  return { frame, remainderMs: total, footstepFoot };
}

export interface JoystickVectorResult {
  direction: Direction | null;
  clampedX: number;
  clampedY: number;
  normalizedMagnitude: number;
}

/**
 * Resolves an analog joystick pointer offset (dx, dy) into a clamped visual knob position
 * and a strictly orthogonal 4-way cardinal direction (preventing invalid diagonal moves).
 */
export function resolveJoystickDirection(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzoneRatio: number = 0.24,
): JoystickVectorResult {
  const safeMax = Math.max(1, maxRadius);
  const dist = Math.hypot(dx, dy);
  if (dist === 0) {
    return { direction: null, clampedX: 0, clampedY: 0, normalizedMagnitude: 0 };
  }

  const clampedDist = Math.min(dist, safeMax);
  const scale = clampedDist / dist;
  const clampedX = dx * scale;
  const clampedY = dy * scale;
  const normalizedMagnitude = Math.min(1, dist / safeMax);

  if (normalizedMagnitude < deadzoneRatio) {
    return { direction: null, clampedX, clampedY, normalizedMagnitude };
  }

  // Strictly cardinal dominant-axis resolution (no diagonal moves)
  const direction: Direction =
    Math.abs(dx) >= Math.abs(dy)
      ? dx >= 0
        ? 'right'
        : 'left'
      : dy >= 0
        ? 'down'
        : 'up';

  return {
    direction,
    clampedX,
    clampedY,
    normalizedMagnitude,
  };
}

export interface TopDownAnchorPoint {
  xPct: number;
  yPct: number;
  scale: number;
  zOrder: 'back' | 'front';
  compatible: boolean;
}

export interface TopDownEquipmentAnchors {
  staffOrb: TopDownAnchorPoint;
  shield: TopDownAnchorPoint;
  headAccessory: TopDownAnchorPoint;
  neckAccessory: TopDownAnchorPoint;
  glasses: TopDownAnchorPoint;
  chestArmor: TopDownAnchorPoint;
}

/**
 * Direction-calibrated equipment anchor points mapped strictly onto the aligned 256x256 walk cells.
 * Incompatible views return `compatible: false` so overlays are never forced onto wrong angles.
 */
export function getTopDownEquipmentAnchors(
  direction: Direction,
  frameIndex: number,
): TopDownEquipmentAnchors {
  // Subtle stride bob matching the 6-frame foot alternation (frames 1,2,4,5 lift slightly)
  const col = ((frameIndex % 6) + 6) % 6;
  const bobY = col === 2 || col === 5 ? -1.4 : col === 1 || col === 4 ? -0.7 : 0;

  switch (direction) {
    case 'down':
      return {
        staffOrb: { xPct: 26, yPct: 35 + bobY, scale: 1, zOrder: 'front', compatible: true },
        shield: { xPct: 72, yPct: 60 + bobY, scale: 0.94, zOrder: 'front', compatible: true },
        headAccessory: { xPct: 50, yPct: 11 + bobY, scale: 0.95, zOrder: 'front', compatible: true },
        neckAccessory: { xPct: 50, yPct: 49 + bobY, scale: 0.9, zOrder: 'front', compatible: true },
        glasses: { xPct: 50, yPct: 28 + bobY, scale: 0.9, zOrder: 'front', compatible: true },
        chestArmor: { xPct: 50, yPct: 51 + bobY, scale: 0.92, zOrder: 'front', compatible: true },
      };
    case 'left':
      return {
        staffOrb: { xPct: 21, yPct: 37 + bobY, scale: 0.96, zOrder: 'front', compatible: true },
        shield: { xPct: 53, yPct: 58 + bobY, scale: 0.88, zOrder: 'front', compatible: true },
        headAccessory: { xPct: 46, yPct: 12 + bobY, scale: 0.88, zOrder: 'front', compatible: true },
        neckAccessory: { xPct: 44, yPct: 49 + bobY, scale: 0.82, zOrder: 'front', compatible: true },
        glasses: { xPct: 38, yPct: 28 + bobY, scale: 0.78, zOrder: 'front', compatible: true },
        chestArmor: { xPct: 47, yPct: 51 + bobY, scale: 0.86, zOrder: 'front', compatible: true },
      };
    case 'right':
      return {
        staffOrb: { xPct: 79, yPct: 37 + bobY, scale: 0.96, zOrder: 'front', compatible: true },
        shield: { xPct: 47, yPct: 58 + bobY, scale: 0.88, zOrder: 'front', compatible: true },
        headAccessory: { xPct: 54, yPct: 12 + bobY, scale: 0.88, zOrder: 'front', compatible: true },
        neckAccessory: { xPct: 56, yPct: 49 + bobY, scale: 0.82, zOrder: 'front', compatible: true },
        glasses: { xPct: 62, yPct: 28 + bobY, scale: 0.78, zOrder: 'front', compatible: true },
        chestArmor: { xPct: 53, yPct: 51 + bobY, scale: 0.86, zOrder: 'front', compatible: true },
      };
    case 'up':
      return {
        staffOrb: { xPct: 74, yPct: 35 + bobY, scale: 0.96, zOrder: 'front', compatible: true },
        shield: { xPct: 29, yPct: 58 + bobY, scale: 0.86, zOrder: 'back', compatible: true },
        headAccessory: { xPct: 50, yPct: 12 + bobY, scale: 0.9, zOrder: 'front', compatible: true },
        // Neck pendant, glasses and front chestplate are hidden behind hair/back view
        neckAccessory: { xPct: 50, yPct: 49, scale: 0.8, zOrder: 'back', compatible: false },
        glasses: { xPct: 50, yPct: 28, scale: 0.8, zOrder: 'back', compatible: false },
        chestArmor: { xPct: 50, yPct: 51, scale: 0.8, zOrder: 'back', compatible: false },
      };
  }
}
