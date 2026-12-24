export type GameMode = 'hatchling' | 'trex';
export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'FINALE' | 'GAME_OVER';
export type InputMode = 'AIMING' | 'TARGETING_METEOR';
export type DinoFaceState = 'idle' | 'blink' | 'dropping' | 'nervous' | 'happy_merge' | 'sticker_boop';
export type BiomeId = 'sunny' | 'glacier' | 'swamp' | 'volcano';
export type SpecialKind = 'none' | 'rainbow' | 'golden';

export interface DropPiece {
  tier: number; // 1..5 for 'none' | 'golden'; 0 sentinel for 'rainbow'
  special: SpecialKind;
}

export const BIOME_ORDER: readonly BiomeId[] = ['sunny', 'glacier', 'swamp', 'volcano'] as const;

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  icon: string;
  tag: string;
  gravityScale: number;
  restitution: number;
  friction: number;
  frictionAir: number;
  tremorIntervalMs: number | null;
  tremorTelegraphMs: number;
  ambientKind: 'none' | 'snow' | 'fireflies' | 'embers';
  palette: {
    skyTop: string;
    skyBottom: string;
    frameOuter: string;
    frameInner: string;
    tankBackdrop: string;
    accentGlow: string;
  };
}

export const BIOME_CONFIGS: Readonly<Record<BiomeId, BiomeConfig>> = {
  sunny: {
    id: 'sunny',
    name: 'Sunny',
    icon: '🌴',
    tag: 'Classic',
    gravityScale: 1.0,
    restitution: 0.22,
    friction: 0.09,
    frictionAir: 0.008,
    tremorIntervalMs: null,
    tremorTelegraphMs: 0,
    ambientKind: 'none',
    palette: {
      skyTop: '#1E88E5',
      skyBottom: '#FEF08A',
      frameOuter: '#64748B',
      frameInner: '#D97706',
      tankBackdrop: 'rgba(255, 251, 235, 0.86)',
      accentGlow: '#F59E0B',
    },
  },
  glacier: {
    id: 'glacier',
    name: 'Glacier',
    icon: '❄️',
    tag: 'Slippery',
    gravityScale: 1.05,
    restitution: 0.25,
    friction: 0.015,
    frictionAir: 0.004,
    tremorIntervalMs: null,
    tremorTelegraphMs: 0,
    ambientKind: 'snow',
    palette: {
      skyTop: '#0C4A6E',
      skyBottom: '#E0F2FE',
      frameOuter: '#0284C7',
      frameInner: '#7DD3FC',
      tankBackdrop: 'rgba(240, 249, 255, 0.88)',
      accentGlow: '#38BDF8',
    },
  },
  swamp: {
    id: 'swamp',
    name: 'Swamp',
    icon: '🐸',
    tag: 'Bouncy',
    gravityScale: 0.96,
    restitution: 0.56,
    friction: 0.11,
    frictionAir: 0.009,
    tremorIntervalMs: null,
    tremorTelegraphMs: 0,
    ambientKind: 'fireflies',
    palette: {
      skyTop: '#052E16',
      skyBottom: '#A3E635',
      frameOuter: '#365314',
      frameInner: '#65A30D',
      tankBackdrop: 'rgba(247, 254, 231, 0.86)',
      accentGlow: '#84CC16',
    },
  },
  volcano: {
    id: 'volcano',
    name: 'Volcano',
    icon: '🌋',
    tag: 'Tremors',
    gravityScale: 1.12,
    restitution: 0.24,
    friction: 0.1,
    frictionAir: 0.008,
    tremorIntervalMs: 18000,
    tremorTelegraphMs: 2500,
    ambientKind: 'embers',
    palette: {
      skyTop: '#450A0A',
      skyBottom: '#FDBA74',
      frameOuter: '#292524',
      frameInner: '#EA580C',
      tankBackdrop: 'rgba(255, 247, 237, 0.85)',
      accentGlow: '#F97316',
    },
  },
};

export function isBiomeId(value: unknown): value is BiomeId {
  return typeof value === 'string' && BIOME_ORDER.indexOf(value as BiomeId) !== -1;
}

export function getBiomeConfig(id: BiomeId): BiomeConfig {
  return BIOME_CONFIGS[id] ?? BIOME_CONFIGS.sunny;
}

// Logical geometry: 420x540 physics playfield inside 456x648 canvas (90px rail + 18px frame)
export const PLAYFIELD_WIDTH = 420;
export const PLAYFIELD_HEIGHT = 540;
export const RAIL_HEIGHT = 90;
export const FRAME_THICKNESS = 18;
export const PLAYFIELD_OFFSET_X = FRAME_THICKNESS;
export const PLAYFIELD_OFFSET_Y = RAIL_HEIGHT;
export const CANVAS_WIDTH = PLAYFIELD_WIDTH + FRAME_THICKNESS * 2;
export const CANVAS_HEIGHT = RAIL_HEIGHT + PLAYFIELD_HEIGHT + FRAME_THICKNESS;

// Invisible 80px-thick static walls sit flush outside [0..420] x [0..540]
export const WALL_THICKNESS = 80;
export const DANGER_LINE_Y = 82;
export const DROP_SPAWN_Y = -22;
export const PTERODACTYL_Y = -58;

// Fixed-timestep physics constants (120Hz ProMotion safe)
export const FIXED_DT_MS = 1000 / 60;
export const MAX_FRAME_DT_MS = 50;
export const MAX_SUB_STEPS = 2;

export const GRAVITY_TREX = 1.4;
export const GRAVITY_HATCHLING = 1.05;
export const DINO_RESTITUTION = 0.22;
export const DINO_FRICTION = 0.09;
export const DINO_FRICTION_AIR = 0.008;
export const DINO_DENSITY = 0.002;

// Gameplay timing & rule constants
export const DROP_COOLDOWN_MS = 450;
export const SPAWN_GRACE_MS = 1500;
export const DANGER_LIMIT_MS = 3000;
export const COMBO_WINDOW_MS = 1200;
export const METEOR_SCORE_STEP = 400;
export const SUPERNOVA_BONUS = 500;
export const OPENING_DROP_COUNT = 5;

// v2 Mystery Egg & Volcano Tremor constants
export const RAINBOW_RADIUS = 22;
export const MINI_SUPERNOVA_BONUS = 250;
export const MYSTERY_CHANCE = 0.08;
export const MYSTERY_PITY_LIMIT = 16;
export const TREMOR_GRACE_MS = 600;
export const TREMOR_MAX_VX = 6.5;
export const TREMOR_MAX_VY = 7.0;

export const RUMBLE_TREX_CHARGES = 3;
export const RUMBLE_TREX_LOCK_MS = 1500;
export const RUMBLE_HATCHLING_COOLDOWN_MS = 10000;
export const RUMBLE_DURATION_MS = 420;

export const MIN_TIER = 1;
export const MAX_TIER = 11;

export interface DinoTierConfig {
  tier: number;
  name: string;
  radius: number;
  mergeScore: number;
  primaryColor: string;
  bellyColor: string;
  outlineColor: string;
  accentColor: string;
  secondaryAccent?: string;
  spawnWeight: number;
}

export const DINO_TIERS: readonly DinoTierConfig[] = [
  {
    tier: 1,
    name: 'Speckled Egg',
    radius: 18,
    mergeScore: 1,
    primaryColor: '#FFF8E7',
    bellyColor: '#FFFFFF',
    outlineColor: '#8D7B68',
    accentColor: '#14B8A6',
    spawnWeight: 30,
  },
  {
    tier: 2,
    name: 'Baby Compy',
    radius: 24,
    mergeScore: 3,
    primaryColor: '#34D399',
    bellyColor: '#A7F3D0',
    outlineColor: '#065F46',
    accentColor: '#FFF8E7',
    spawnWeight: 28,
  },
  {
    tier: 3,
    name: 'Baby Pterodactyl',
    radius: 31,
    mergeScore: 6,
    primaryColor: '#38BDF8',
    bellyColor: '#E0F2FE',
    outlineColor: '#0369A1',
    accentColor: '#FDE047',
    spawnWeight: 22,
  },
  {
    tier: 4,
    name: 'Velociraptor',
    radius: 39,
    mergeScore: 10,
    primaryColor: '#FB923C',
    bellyColor: '#FFEDD5',
    outlineColor: '#9A3412',
    accentColor: '#7C2D12',
    spawnWeight: 13,
  },
  {
    tier: 5,
    name: 'Dilophosaurus',
    radius: 48,
    mergeScore: 15,
    primaryColor: '#FACC15',
    bellyColor: '#FEF9C3',
    outlineColor: '#854D0E',
    accentColor: '#84CC16',
    spawnWeight: 7,
  },
  {
    tier: 6,
    name: 'Ankylosaurus',
    radius: 58,
    mergeScore: 21,
    primaryColor: '#B45309',
    bellyColor: '#FDE68A',
    outlineColor: '#451A03',
    accentColor: '#F59E0B',
    secondaryAccent: '#FEF3C7',
    spawnWeight: 0,
  },
  {
    tier: 7,
    name: 'Stegosaurus',
    radius: 69,
    mergeScore: 28,
    primaryColor: '#6D28D9',
    bellyColor: '#DDD6FE',
    outlineColor: '#3B0764',
    accentColor: '#F472B6',
    spawnWeight: 0,
  },
  {
    tier: 8,
    name: 'Parasaurolophus',
    radius: 81,
    mergeScore: 36,
    primaryColor: '#F43F80',
    bellyColor: '#FFE4E6',
    outlineColor: '#881337',
    accentColor: '#FDE047',
    spawnWeight: 0,
  },
  {
    tier: 9,
    name: 'Triceratops',
    radius: 94,
    mergeScore: 45,
    primaryColor: '#2563EB',
    bellyColor: '#DBEAFE',
    outlineColor: '#1E3A8A',
    accentColor: '#FFFBEB',
    secondaryAccent: '#60A5FA',
    spawnWeight: 0,
  },
  {
    tier: 10,
    name: 'Brachiosaurus',
    radius: 108,
    mergeScore: 55,
    primaryColor: '#0D9488',
    bellyColor: '#CCFBF1',
    outlineColor: '#134E4A',
    accentColor: '#A7F3D0',
    spawnWeight: 0,
  },
  {
    tier: 11,
    name: 'King T-Rex',
    radius: 124,
    mergeScore: 66,
    primaryColor: '#DC2626',
    bellyColor: '#FECACA',
    outlineColor: '#7F1D1D',
    accentColor: '#FACC15',
    secondaryAccent: '#38BDF8',
    spawnWeight: 0,
  },
] as const;

export function getTierConfig(tier: number): DinoTierConfig {
  const clamped = Math.max(MIN_TIER, Math.min(MAX_TIER, Math.round(tier)));
  return DINO_TIERS[clamped - 1];
}

export function getPieceRadius(piece: DropPiece): number {
  return piece.special === 'rainbow' ? RAINBOW_RADIUS : getTierConfig(piece.tier).radius;
}

export interface HudSnapshot {
  mode: GameMode;
  phase: GamePhase;
  inputMode: InputMode;
  biome: BiomeId;
  score: number;
  bestScore: number;
  biomeBestScore: number;
  bestScoresByBiome: Partial<Record<BiomeId, number>>;
  isNewBest: boolean;
  isNewBiomeBest: boolean;
  highestTierThisRun: number;
  nextTier: number;
  nextSpecial: SpecialKind;
  activeTier: number;
  activeSpecial: SpecialKind;
  canSwap: boolean;
  rumbleCharges: number; // T-Rex: 0..3; Hatchling: -1 (infinite)
  rumbleCooldownSec: number;
  rumbleCooldownProgress: number; // 0..1 (1 = ready)
  meteorCharges: number;
  meteorProgress: number; // 0..1 toward next 400 pts
  hasMeteorTargets: boolean;
  unlockedTiers: number[];
  newlyUnlockedTier: number | null;
  dangerSecondsLeft: number | null;
  muted: boolean;
}

export interface RenderDino {
  id: number;
  tier: number;
  special: SpecialKind;
  x: number;
  y: number;
  angle: number;
  radius: number;
  scaleX: number;
  scaleY: number;
  face: DinoFaceState;
  isMeteorTarget: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star';
  rotation: number;
  vRot: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  startR: number;
  endR: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
  isCombo: boolean;
  isBanner?: boolean;
}

export interface VolcanoSmoke {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface MeteorStrike {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  life: number;
  maxLife: number;
}

export interface RescueBird {
  startX: number;
  endX: number;
  y: number;
  carriedTier: number | null;
  life: number;
  maxLife: number;
}

export interface RenderState {
  timeMs: number;
  mode: GameMode;
  phase: GamePhase;
  inputMode: InputMode;
  biome: BiomeId;
  tremorTelegraphProgress: number; // 0..1 during Volcano Pit 2.5s warning window
  aimX: number;
  aimVelocityX: number;
  activeTier: number;
  activeSpecial: SpecialKind;
  showActiveDino: boolean;
  dropCooldownProgress: number; // 0..1 (1 = ready)
  dinos: RenderDino[];
  particles: Particle[];
  shockwaves: ShockwaveRing[];
  floatingTexts: FloatingText[];
  volcanoSmokes: VolcanoSmoke[];
  meteorStrikes: MeteorStrike[];
  rescueBirds: RescueBird[];
  dangerActive: boolean;
  dangerSecondsLeft: number | null;
  dangerBadgeX: number | null;
  dangerBadgeY: number | null;
  shakeOffsetX: number;
  shakeOffsetY: number;
  supernovaFlashAlpha: number;
  reducedMotion: boolean;
}

export interface SaveData {
  version: 1;
  bestScoreTRex: number;
  unlockedTiers: number[];
  muted: boolean;
  selectedBiome: BiomeId;
  bestScoresByBiome: Partial<Record<BiomeId, number>>;
}
