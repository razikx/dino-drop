import { describe, expect, it } from 'vitest';
import { AudioManager } from './audio';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COMBO_WINDOW_MS,
  DANGER_LIMIT_MS,
  DANGER_LINE_Y,
  DROP_COOLDOWN_MS,
  FIXED_DT_MS,
  METEOR_SCORE_STEP,
  PLAYFIELD_HEIGHT,
  PLAYFIELD_WIDTH,
  SPAWN_GRACE_MS,
  SUPERNOVA_BONUS,
  getTierConfig,
} from './config';
import { GameEngine, pickWeightedTier } from './engine';
import { GameStorage } from './storage';

function createEngine(rngValue = 0.1): GameEngine {
  const storage = new GameStorage(null);
  const audio = new AudioManager(true);
  return new GameEngine({ audio, storage, rng: () => rngValue });
}

function stepMs(engine: GameEngine, totalMs: number): void {
  const steps = Math.ceil(totalMs / FIXED_DT_MS);
  for (let i = 0; i < steps; i++) {
    engine.stepSimulation(FIXED_DT_MS);
  }
}

describe('Dino Drop geometry & spawn rules', () => {
  it('aligns logical canvas (456x648) around 420x540 physics playfield', () => {
    expect(PLAYFIELD_WIDTH).toBe(420);
    expect(PLAYFIELD_HEIGHT).toBe(540);
    expect(CANVAS_WIDTH).toBe(456);
    expect(CANVAS_HEIGHT).toBe(648);
  });

  it('restricts opening 5 drops to tiers 1..3 and expands to 1..5 afterwards', () => {
    for (let drop = 0; drop < 5; drop++) {
      expect(pickWeightedTier(drop, () => 0.999)).toBeLessThanOrEqual(3);
    }
    expect(pickWeightedTier(5, () => 0.999)).toBe(5);
  });

  it('enforces 0.45s anti-double-tap drop cooldown', () => {
    const engine = createEngine();
    engine.start('trex');

    expect(engine.dropActiveDino()).toBe(true);
    expect(engine.dropActiveDino()).toBe(false);

    stepMs(engine, DROP_COOLDOWN_MS - 40);
    expect(engine.dropActiveDino()).toBe(false);

    stepMs(engine, 80);
    expect(engine.dropActiveDino()).toBe(true);
  });
});

describe('merge, double-merge guard, combo scoring & T-Rex Supernova', () => {
  it('merges two matching dinos into the next tier and awards merge score', () => {
    const engine = createEngine();
    engine.start('trex');

    const r1 = getTierConfig(1).radius;
    engine.spawnDinoBody(1, 200, 460, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(1, 200 + r1 * 1.5, 460, { hasCollided: true, isMerged: false });

    stepMs(engine, 100);

    expect(engine.getDinoCount()).toBe(1);
    expect(engine.getDinoTiers()).toEqual([2]);
    expect(engine.getHudSnapshot().score).toBe(getTierConfig(1).mergeScore);
    expect(engine.getHudSnapshot().unlockedTiers).toContain(2);
  });

  it('prevents double-merges during 3-way simultaneous collisions', () => {
    const engine = createEngine();
    engine.start('trex');

    const r1 = getTierConfig(1).radius;
    // Place 3 Tier-1 eggs overlapping in a tight triangle
    engine.spawnDinoBody(1, 200, 460, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(1, 200 + r1, 460, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(1, 200 + r1 * 0.5, 460 - r1 * 0.8, { hasCollided: true, isMerged: false });

    engine.stepSimulation(FIXED_DT_MS);

    // Exactly ONE pair merges (producing 1 Tier-2) and the 3rd Tier-1 remains intact
    const tiers = engine.getDinoTiers().sort((a, b) => a - b);
    expect(tiers).toEqual([1, 2]);
  });

  it('applies combo multipliers within 1.2s window and resets after window expires', () => {
    const engine = createEngine();
    engine.start('trex');

    const r2 = getTierConfig(2).radius;
    // Merge #1 (x1) -> 3 pts
    engine.spawnDinoBody(2, 120, 460, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(2, 120 + r2, 460, { hasCollided: true, isMerged: false });
    engine.stepSimulation(FIXED_DT_MS);
    expect(engine.getHudSnapshot().score).toBe(3);

    // Merge #2 within 1.2s (x2) -> 3 * 2 = 6 pts (total 9)
    stepMs(engine, 300);
    engine.spawnDinoBody(2, 300, 460, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(2, 300 + r2, 460, { hasCollided: true, isMerged: false });
    engine.stepSimulation(FIXED_DT_MS);
    expect(engine.getHudSnapshot().score).toBe(9);

    // Wait past COMBO_WINDOW_MS (1200ms) -> combo resets to x1 -> +3 pts (total 12)
    stepMs(engine, COMBO_WINDOW_MS + 100);
    engine.spawnDinoBody(2, 210, 320, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(2, 210 + r2, 320, { hasCollided: true, isMerged: false });
    engine.stepSimulation(FIXED_DT_MS);
    expect(engine.getHudSnapshot().score).toBe(12);
  });

  it('triggers T-Rex Supernova on Tier 11 + Tier 11: removes both, awards +500, earns meteor charge', () => {
    const engine = createEngine();
    engine.start('trex');

    const r11 = getTierConfig(11).radius;
    engine.spawnDinoBody(11, 180, 360, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(11, 180 + r11, 360, { hasCollided: true, isMerged: false });

    engine.stepSimulation(FIXED_DT_MS);

    expect(engine.getDinoCount()).toBe(0);
    expect(engine.getHudSnapshot().score).toBe(SUPERNOVA_BONUS);
    expect(engine.getHudSnapshot().meteorCharges).toBe(Math.floor(SUPERNOVA_BONUS / METEOR_SCORE_STEP));
  });
});

describe('danger-line grace period, T-Rex Game Over & Hatchling Auto-Rescue', () => {
  it('respects 1.5s spawn grace period before counting uncollided dinos above danger line', () => {
    const engine = createEngine();
    engine.start('trex');

    // Spawn an uncollided dino above the danger line with zero gravity drift by keeping it near top
    const meta = engine.spawnDinoBody(1, 210, DANGER_LINE_Y - 10, {
      hasCollided: false,
      isMerged: false,
    });
    // Hold it static in place so it stays above the line without colliding
    meta.body.isStatic = true;

    stepMs(engine, SPAWN_GRACE_MS - 200);
    expect(engine.getHudSnapshot().dangerSecondsLeft).toBeNull();

    stepMs(engine, 300);
    expect(engine.getHudSnapshot().dangerSecondsLeft).toBe(3);
  });

  it('triggers FINALE and then GAME_OVER after 3s above danger line in T-Rex mode', () => {
    const engine = createEngine();
    engine.start('trex');

    const meta = engine.spawnDinoBody(3, 210, DANGER_LINE_Y, {
      hasCollided: true,
      isMerged: false,
    });
    meta.body.isStatic = true;

    stepMs(engine, 500);
    expect(engine.getHudSnapshot().dangerSecondsLeft).toBe(3);

    stepMs(engine, 1100);
    expect(engine.getHudSnapshot().dangerSecondsLeft).toBe(2);

    stepMs(engine, 1000);
    expect(engine.getHudSnapshot().dangerSecondsLeft).toBe(1);

    stepMs(engine, 600);
    expect(engine.getHudSnapshot().phase).toBe('FINALE');

    // Advance finale pop frames -> transitions cleanly to GAME_OVER
    for (let i = 0; i < 20; i++) {
      engine.advanceFrame(40);
    }
    expect(engine.getHudSnapshot().phase).toBe('GAME_OVER');
  });

  it('triggers Pterodactyl Auto-Rescue in Hatchling mode instead of Game Over', () => {
    const engine = createEngine();
    engine.start('hatchling');

    const blocker = engine.spawnDinoBody(5, 210, DANGER_LINE_Y, {
      hasCollided: true,
      isMerged: false,
    });
    blocker.body.isStatic = true;
    engine.spawnDinoBody(1, 100, 480, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(2, 300, 480, { hasCollided: true, isMerged: false });

    stepMs(engine, DANGER_LIMIT_MS + 100);

    expect(engine.getHudSnapshot().phase).toBe('PLAYING');
    expect(engine.getHudSnapshot().dangerSecondsLeft).toBeNull();
    // Both small Tier 1-2 dinos were carried away by the rescue flock
    expect(engine.getDinoTiers()).toEqual([5]);
  });
});

describe('power-ups: Nest Swap, Volcano Rumble & Tiny Meteor', () => {
  it('allows Nest Swap once per drop and re-enables after next drop unlocks', () => {
    const engine = createEngine(0.5);
    engine.start('trex');

    const before = engine.getHudSnapshot();
    expect(before.canSwap).toBe(true);
    expect(engine.triggerSwap()).toBe(true);

    const after = engine.getHudSnapshot();
    expect(after.activeTier).toBe(before.nextTier);
    expect(after.nextTier).toBe(before.activeTier);
    expect(after.canSwap).toBe(false);
    expect(engine.triggerSwap()).toBe(false);

    engine.dropActiveDino();
    stepMs(engine, DROP_COOLDOWN_MS + 50);
    expect(engine.getHudSnapshot().canSwap).toBe(true);
  });

  it('tracks Volcano Rumble charges in T-Rex mode and infinite cooldown in Hatchling mode', () => {
    const engine = createEngine();
    engine.start('trex');
    expect(engine.getHudSnapshot().rumbleCharges).toBe(3);

    expect(engine.triggerRumble()).toBe(true);
    expect(engine.getHudSnapshot().rumbleCharges).toBe(2);
    // Anti-spam lock prevents immediate second rumble
    expect(engine.triggerRumble()).toBe(false);

    engine.start('hatchling');
    expect(engine.getHudSnapshot().rumbleCharges).toBe(-1);
    expect(engine.triggerRumble()).toBe(true);
    expect(engine.getHudSnapshot().rumbleCooldownSec).toBe(10);
  });

  it('lets Tiny Meteor target and remove a Tier 1..3 dino when charged', () => {
    const engine = createEngine();
    engine.start('trex');

    // Earn 1 meteor charge via Supernova (+500 >= 400)
    const r11 = getTierConfig(11).radius;
    engine.spawnDinoBody(11, 180, 360, { hasCollided: true, isMerged: false });
    engine.spawnDinoBody(11, 180 + r11, 360, { hasCollided: true, isMerged: false });
    engine.stepSimulation(FIXED_DT_MS);
    expect(engine.getHudSnapshot().meteorCharges).toBe(1);

    // Spawn a Tier-2 target dino
    const target = engine.spawnDinoBody(2, 210, 460, { hasCollided: true, isMerged: false });
    target.body.isStatic = true;

    expect(engine.toggleMeteorMode()).toBe(true);
    expect(engine.getHudSnapshot().inputMode).toBe('TARGETING_METEOR');

    // Tap the dino in canvas coordinates (phys + 18, phys + 90)
    engine.onPointerDown(210 + 18, 460 + 90, 1);

    expect(engine.getDinoCount()).toBe(0);
    expect(engine.getHudSnapshot().meteorCharges).toBe(0);
    expect(engine.getHudSnapshot().inputMode).toBe('AIMING');
  });
});
