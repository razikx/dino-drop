import { describe, expect, it } from 'vitest';
import { AudioManager } from './audio';
import {
  BIOME_CONFIGS,
  BIOME_ORDER,
  COMBO_WINDOW_MS,
  DANGER_LINE_Y,
  FIXED_DT_MS,
  GRAVITY_TREX,
  MINI_SUPERNOVA_BONUS,
  MYSTERY_PITY_LIMIT,
  OPENING_DROP_COUNT,
  RAINBOW_RADIUS,
  TREMOR_GRACE_MS,
  TREMOR_MAX_VX,
  TREMOR_MAX_VY,
  getTierConfig,
  type BiomeId,
} from './config';
import { GameEngine, pickNextPiece, type MysterySpawnState } from './engine';
import { GameStorage, STORAGE_KEY, sanitizeSaveData, type StorageLike } from './storage';

function createMemoryBackend(
  initial?: Record<string, string>,
): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

function createEngine(rng: () => number = () => 0.1, storage?: GameStorage): GameEngine {
  return new GameEngine({
    audio: new AudioManager(true),
    storage: storage ?? new GameStorage(null),
    rng,
  });
}

function stepMs(engine: GameEngine, totalMs: number): void {
  const steps = Math.ceil(totalMs / FIXED_DT_MS);
  for (let i = 0; i < steps; i++) {
    engine.stepSimulation(FIXED_DT_MS);
  }
}

describe('v2 Physics Biomes', () => {
  it('defines all 4 biomes with exact physics parameters and applies them to world & bodies', () => {
    expect(BIOME_ORDER).toEqual(['sunny', 'glacier', 'swamp', 'volcano']);

    const expected: Record<BiomeId, { g: number; r: number; f: number; fa: number }> = {
      sunny: { g: 1.0, r: 0.22, f: 0.09, fa: 0.008 },
      glacier: { g: 1.05, r: 0.25, f: 0.015, fa: 0.004 },
      swamp: { g: 0.96, r: 0.56, f: 0.11, fa: 0.009 },
      volcano: { g: 1.12, r: 0.24, f: 0.1, fa: 0.008 },
    };

    const engine = createEngine();
    for (const biomeId of BIOME_ORDER) {
      const cfg = BIOME_CONFIGS[biomeId];
      expect(cfg.gravityScale).toBe(expected[biomeId].g);
      expect(cfg.restitution).toBe(expected[biomeId].r);
      expect(cfg.friction).toBe(expected[biomeId].f);
      expect(cfg.frictionAir).toBe(expected[biomeId].fa);

      engine.start('trex', biomeId);
      expect(engine.getBiome()).toBe(biomeId);
      expect(engine.getWorldGravityY()).toBeCloseTo(GRAVITY_TREX * expected[biomeId].g, 6);

      const meta = engine.spawnDinoBody(2, 200, 420, { hasCollided: true, isMerged: false });
      expect(meta.body.restitution).toBe(expected[biomeId].r);
      expect(meta.body.friction).toBe(expected[biomeId].f);
      expect(meta.body.frictionAir).toBe(expected[biomeId].fa);
    }
  });

  it('runs Volcano Pit 18s tremor with 2.5s telegraph, depth-scaled nudge, velocity clamp & 600ms grace', () => {
    const engine = createEngine(() => 0.5);
    engine.start('trex', 'volcano');

    // Place a settled dino safely near the bottom
    const bottomDino = engine.spawnDinoBody(2, 160, 480, { hasCollided: true, isMerged: false });

    // Before 15.5s, telegraph is 0
    stepMs(engine, 15000);
    expect(engine.getRenderState().tremorTelegraphProgress).toBe(0);

    // At ~16.75s (halfway into 2.5s telegraph), progress is ~0.5
    stepMs(engine, 1750);
    const midProgress = engine.getRenderState().tremorTelegraphProgress;
    expect(midProgress).toBeGreaterThan(0.4);
    expect(midProgress).toBeLessThan(0.65);

    // Reset danger timer check by making a dynamic top dino right above threshold just before tremor fires
    const nearTopDynamic = engine.spawnDinoBody(1, 340, DANGER_LINE_Y + 20, {
      hasCollided: true,
      isMerged: false,
    });
    // Advance past 18s so tremor fires
    stepMs(engine, 1300);
    expect(engine.getRenderState().tremorTelegraphProgress).toBe(0);

    // Velocities are strictly clamped
    expect(Math.abs(bottomDino.body.velocity.x)).toBeLessThanOrEqual(TREMOR_MAX_VX);
    expect(Math.abs(bottomDino.body.velocity.y)).toBeLessThanOrEqual(TREMOR_MAX_VY);
    expect(Math.abs(nearTopDynamic.body.velocity.x)).toBeLessThanOrEqual(TREMOR_MAX_VX);
    expect(Math.abs(nearTopDynamic.body.velocity.y)).toBeLessThanOrEqual(TREMOR_MAX_VY);

    // Verify 600ms post-tremor danger grace prevents danger countdown from ticking immediately
    const engine2 = createEngine(() => 0.5);
    engine2.start('trex', 'volcano');
    stepMs(engine2, 17900);
    // Spawn static offender right as tremor is about to fire
    const offender = engine2.spawnDinoBody(3, 210, DANGER_LINE_Y, {
      hasCollided: true,
      isMerged: false,
    });
    offender.body.isStatic = true;
    stepMs(engine2, 150); // Tremor fires around 18000ms -> sets 600ms grace
    const dangerAtFire = engine2.getHudSnapshot().dangerSecondsLeft;
    stepMs(engine2, TREMOR_GRACE_MS - 150);
    // During grace window, danger countdown stays paused (never advances to FINALE)
    expect(engine2.getHudSnapshot().phase).toBe('PLAYING');
    expect(engine2.getHudSnapshot().dangerSecondsLeft).toBe(dangerAtFire);
  });
});

describe('v2 Mystery Eggs: Rainbow Wildcard & Golden 2x', () => {
  it('enforces opening 5-drop guard, no back-to-back specials, and 16-drop pity guarantee', () => {
    let state: MysterySpawnState = { dropsSinceMystery: 0, lastSpawnedWasMystery: false };

    // Opening 5 drops (indices 0..4) are NEVER mystery eggs even with rng = 0
    for (let i = 0; i < OPENING_DROP_COUNT; i++) {
      const res = pickNextPiece(i, state, () => 0);
      expect(res.piece.special).toBe('none');
      state = res.nextState;
    }

    // With rng = 0 (always triggers 8% chance), drop 5 is Mystery, drop 6 MUST be normal (no back-to-back)
    const d5 = pickNextPiece(5, state, () => 0);
    expect(d5.piece.special).not.toBe('none');
    const d6 = pickNextPiece(6, d5.nextState, () => 0);
    expect(d6.piece.special).toBe('none');

    // Worst-case rng = 0.99: guaranteed at least 1 mystery egg within MYSTERY_PITY_LIMIT (16) eligible drops
    let pityState: MysterySpawnState = { dropsSinceMystery: 0, lastSpawnedWasMystery: false };
    let mysteryHits = 0;
    for (let i = 0; i < MYSTERY_PITY_LIMIT; i++) {
      const res = pickNextPiece(OPENING_DROP_COUNT + i, pityState, () => 0.99);
      if (res.piece.special !== 'none') {
        mysteryHits += 1;
      }
      pityState = res.nextState;
    }
    expect(mysteryHits).toBe(1);
  });

  it('merges Rainbow + Tier 1..10 into tier + 1 and unlocks tier + 1 in Sticker Book', () => {
    const engine = createEngine();
    engine.start('trex');

    const r4 = getTierConfig(4).radius;
    engine.spawnDinoBody(4, 200, 440, { hasCollided: true, isMerged: false, special: 'none' });
    engine.spawnDinoBody(0, 200 + r4 + RAINBOW_RADIUS - 6, 440, {
      hasCollided: true,
      isMerged: false,
      special: 'rainbow',
    });

    engine.stepSimulation(FIXED_DT_MS);

    expect(engine.getDinoCount()).toBe(1);
    expect(engine.getDinoTiers()).toEqual([5]);
    expect(engine.getHudSnapshot().unlockedTiers).toContain(5);
    expect(engine.getHudSnapshot().score).toBe(getTierConfig(5).mergeScore);
  });

  it('triggers Mini-Supernova (+250) on Rainbow + King T-Rex (Tier 11) and keeps T-Rex alive', () => {
    const engine = createEngine();
    engine.start('trex');

    const r11 = getTierConfig(11).radius;
    engine.spawnDinoBody(11, 200, 380, { hasCollided: true, isMerged: false, special: 'none' });
    engine.spawnDinoBody(0, 200 + r11 + RAINBOW_RADIUS - 6, 380, {
      hasCollided: true,
      isMerged: false,
      special: 'rainbow',
    });

    engine.stepSimulation(FIXED_DT_MS);

    expect(engine.getDinoCount()).toBe(1);
    expect(engine.getDinoTiers()).toEqual([11]);
    expect(engine.getHudSnapshot().score).toBe(MINI_SUPERNOVA_BONUS);
  });

  it('merges Rainbow + Rainbow into a normal Tier 4 or Tier 5 dino', () => {
    const engine = createEngine(() => 0.2); // < 0.5 -> Tier 4
    engine.start('trex');

    engine.spawnDinoBody(0, 200, 440, { hasCollided: true, isMerged: false, special: 'rainbow' });
    engine.spawnDinoBody(0, 200 + RAINBOW_RADIUS, 440, {
      hasCollided: true,
      isMerged: false,
      special: 'rainbow',
    });

    engine.stepSimulation(FIXED_DT_MS);

    expect(engine.getDinoCount()).toBe(1);
    expect(engine.getDinoTiers()).toEqual([4]);
    expect(engine.getRenderState().dinos[0].special).toBe('none');
  });

  it('applies Golden 2x score multiplier stacking with combos and produces a normal next-tier dino', () => {
    const engine = createEngine();
    engine.start('trex');

    const r2 = getTierConfig(2).radius;
    // Merge #1 (normal, x1) -> +3
    engine.spawnDinoBody(2, 110, 460, { hasCollided: true, isMerged: false, special: 'none' });
    engine.spawnDinoBody(2, 110 + r2, 460, { hasCollided: true, isMerged: false, special: 'none' });
    engine.stepSimulation(FIXED_DT_MS);
    expect(engine.getHudSnapshot().score).toBe(3);

    // Merge #2 within combo window with Golden (x2 combo * 2x golden = 3 * 2 * 2 = +12 -> total 15)
    stepMs(engine, COMBO_WINDOW_MS / 4);
    engine.spawnDinoBody(2, 300, 460, { hasCollided: true, isMerged: false, special: 'golden' });
    engine.spawnDinoBody(2, 300 + r2, 460, { hasCollided: true, isMerged: false, special: 'none' });
    engine.stepSimulation(FIXED_DT_MS);

    expect(engine.getHudSnapshot().score).toBe(15);
    const dinos = engine.getRenderState().dinos;
    expect(dinos.every((d) => d.special === 'none')).toBe(true);
  });

  it('preserves Mystery Egg special kind across Nest Swap and excludes Rainbow from Tiny Meteor', () => {
    const engine = createEngine();
    engine.start('trex');

    engine.setActiveAndNextPieces(
      { tier: 0, special: 'rainbow' },
      { tier: 3, special: 'golden' },
    );

    expect(engine.triggerSwap()).toBe(true);
    const snap = engine.getHudSnapshot();
    expect(snap.activeTier).toBe(3);
    expect(snap.activeSpecial).toBe('golden');
    expect(snap.nextTier).toBe(0);
    expect(snap.nextSpecial).toBe('rainbow');

    // Rainbow Egg alone in tank should NOT count as a Tiny Meteor target
    engine.spawnDinoBody(0, 210, 460, { hasCollided: true, isMerged: false, special: 'rainbow' });
    expect(engine.getHudSnapshot().hasMeteorTargets).toBe(false);
  });
});

describe('v2 Backward-Compatible Storage Sanitization & Per-Biome Bests', () => {
  it('migrates legacy v1 save cleanly without losing bestScoreTRex or unlockedTiers', () => {
    const legacyV1Json = JSON.stringify({
      version: 1,
      bestScoreTRex: 1240,
      unlockedTiers: [1, 2, 3, 7],
      muted: true,
    });
    const storage = new GameStorage(createMemoryBackend({ [STORAGE_KEY]: legacyV1Json }));
    expect(storage.getData()).toEqual({
      version: 1,
      bestScoreTRex: 1240,
      unlockedTiers: [1, 2, 3, 7],
      muted: true,
      selectedBiome: 'sunny',
      bestScoresByBiome: {},
    });
  });

  it('strictly whitelists selectedBiome and bestScoresByBiome keys and clamps finite non-negative ints', () => {
    const clean = sanitizeSaveData({
      version: 1,
      bestScoreTRex: 500,
      unlockedTiers: [1, 2],
      muted: false,
      selectedBiome: 'mars-invalid',
      bestScoresByBiome: {
        sunny: 300.9,
        glacier: -10,
        swamp: Number.NaN,
        volcano: 999.4,
        hackedBiome: 99999,
      },
    });

    expect(clean.selectedBiome).toBe('sunny');
    expect(clean.bestScoresByBiome).toEqual({
      sunny: 300,
      volcano: 999,
    });
  });

  it('persists selectedBiome and per-biome best scores alongside global bestScoreTRex', () => {
    const backend = createMemoryBackend();
    const s1 = new GameStorage(backend);
    s1.setSelectedBiome('glacier');
    expect(s1.updateBiomeBestScore('glacier', 420)).toBe(true);
    expect(s1.updateBiomeBestScore('glacier', 300)).toBe(false);
    expect(s1.updateBestScore(420)).toBe(true);

    const s2 = new GameStorage(backend);
    expect(s2.getSelectedBiome()).toBe('glacier');
    expect(s2.getBiomeBestScore('glacier')).toBe(420);
    expect(s2.getBestScore()).toBe(420);
  });
});
