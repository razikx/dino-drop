import Matter from 'matter-js';
import { AudioManager } from './audio';
import {
  CANVAS_WIDTH,
  COMBO_WINDOW_MS,
  DANGER_LIMIT_MS,
  DANGER_LINE_Y,
  DINO_DENSITY,
  DINO_FRICTION,
  DINO_FRICTION_AIR,
  DINO_RESTITUTION,
  DINO_TIERS,
  DROP_COOLDOWN_MS,
  DROP_SPAWN_Y,
  FIXED_DT_MS,
  GRAVITY_HATCHLING,
  GRAVITY_TREX,
  MAX_FRAME_DT_MS,
  MAX_SUB_STEPS,
  MAX_TIER,
  METEOR_SCORE_STEP,
  OPENING_DROP_COUNT,
  PLAYFIELD_HEIGHT,
  PLAYFIELD_OFFSET_X,
  PLAYFIELD_OFFSET_Y,
  PLAYFIELD_WIDTH,
  RUMBLE_DURATION_MS,
  RUMBLE_HATCHLING_COOLDOWN_MS,
  RUMBLE_TREX_CHARGES,
  RUMBLE_TREX_LOCK_MS,
  SPAWN_GRACE_MS,
  SUPERNOVA_BONUS,
  WALL_THICKNESS,
  getTierConfig,
  type DinoFaceState,
  type FloatingText,
  type GameMode,
  type GamePhase,
  type HudSnapshot,
  type InputMode,
  type MeteorStrike,
  type Particle,
  type RenderDino,
  type RenderState,
  type RescueBird,
  type ShockwaveRing,
  type VolcanoSmoke,
} from './config';
import { GameStorage } from './storage';

export interface RendererLike {
  render(state: RenderState): void;
}

interface DinoMeta {
  body: Matter.Body;
  tier: number;
  droppedAt: number;
  hasCollided: boolean;
  scaleX: number;
  scaleY: number;
  scaleVelX: number;
  mergePopElapsedMs: number; // < 180ms plays merge pop curve
  happyUntilMs: number;
  nextBlinkAtMs: number;
  blinkEndAtMs: number;
}

interface MergePair {
  bodyA: Matter.Body;
  bodyB: Matter.Body;
  tier: number;
}

export interface EngineOptions {
  renderer?: RendererLike | null;
  audio: AudioManager;
  storage: GameStorage;
  rng?: () => number;
}

export function pickWeightedTier(dropCount: number, rng: () => number): number {
  const maxTier = dropCount < OPENING_DROP_COUNT ? 3 : 5;
  let totalWeight = 0;
  for (let i = 0; i < maxTier; i++) {
    totalWeight += DINO_TIERS[i].spawnWeight;
  }
  let roll = rng() * totalWeight;
  for (let i = 0; i < maxTier; i++) {
    roll -= DINO_TIERS[i].spawnWeight;
    if (roll <= 0) return DINO_TIERS[i].tier;
  }
  return 1;
}

export class GameEngine {
  private readonly renderer: RendererLike | null;
  private readonly audio: AudioManager;
  private readonly storage: GameStorage;
  private readonly rng: () => number;

  private matterEngine: Matter.Engine;
  private dinos = new Map<number, DinoMeta>();
  private pendingRemoval = new Set<number>();
  private mergeQueue: MergePair[] = [];

  private rafId: number | null = null;
  private lastRafTime = 0;
  private accumulatorMs = 0;
  private simTimeMs = 0;
  private visualTimeMs = 0;

  private mode: GameMode = 'trex';
  private phase: GamePhase = 'TITLE';
  private inputMode: InputMode = 'AIMING';

  private score = 0;
  private isNewBest = false;
  private highestTierThisRun = 1;
  private dropCount = 0;
  private activeTier = 1;
  private nextTier = 2;
  private swappedThisDrop = false;
  private dropLockedUntilMs = 0;

  private aimX = PLAYFIELD_WIDTH / 2;
  private aimVelocityX = 0;
  private activePointerId: number | null = null;

  private comboCount = 0;
  private lastMergeAtMs = -Infinity;

  private dangerElapsedMs = 0;
  private dangerSecondsReported: number | null = null;
  private offendingBodyId: number | null = null;
  private rescueGraceUntilMs = 0;

  private rumbleCharges = RUMBLE_TREX_CHARGES;
  private rumbleReadyAtMs = 0;
  private lastRumbleSecReported = 0;

  private meteorCharges = 0;
  private nextMeteorThreshold = METEOR_SCORE_STEP;

  private newlyUnlockedTier: number | null = null;
  private newlyUnlockedClearAtMs = 0;

  private finaleQueue: DinoMeta[] = [];
  private finalePopTimerMs = 0;
  private finalePopIndex = 0;

  private particles: Particle[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private floatingTexts: FloatingText[] = [];
  private volcanoSmokes: VolcanoSmoke[] = [];
  private meteorStrikes: MeteorStrike[] = [];
  private rescueBirds: RescueBird[] = [];

  private shakeRemainingMs = 0;
  private shakeDurationMs = 1;
  private shakeAmplitude = 0;
  private supernovaFlashAlpha = 0;
  private nextIdleSmokeAtMs = 2000;
  private reducedMotion = false;

  private hudListeners = new Set<(snapshot: HudSnapshot) => void>();

  constructor(options: EngineOptions) {
    this.renderer = options.renderer ?? null;
    this.audio = options.audio;
    this.storage = options.storage;
    this.rng = options.rng ?? Math.random;

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    this.matterEngine = this.createMatterWorld('trex');
  }

  private createMatterWorld(mode: GameMode): Matter.Engine {
    const engine = Matter.Engine.create({
      gravity: { x: 0, y: mode === 'hatchling' ? GRAVITY_HATCHLING : GRAVITY_TREX, scale: 0.001 },
    });

    // 80px-thick invisible static walls flush outside [0..420] x [0..540] prevent high-pressure wall clipping
    const wallOpts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      friction: DINO_FRICTION,
      restitution: DINO_RESTITUTION,
      label: 'wall',
    };
    const wallHeight = PLAYFIELD_HEIGHT + WALL_THICKNESS + 90;
    const wallCenterY = PLAYFIELD_HEIGHT / 2 - 45;

    const leftWall = Matter.Bodies.rectangle(
      -WALL_THICKNESS / 2,
      wallCenterY,
      WALL_THICKNESS,
      wallHeight,
      wallOpts,
    );
    const rightWall = Matter.Bodies.rectangle(
      PLAYFIELD_WIDTH + WALL_THICKNESS / 2,
      wallCenterY,
      WALL_THICKNESS,
      wallHeight,
      wallOpts,
    );
    const floor = Matter.Bodies.rectangle(
      PLAYFIELD_WIDTH / 2,
      PLAYFIELD_HEIGHT + WALL_THICKNESS / 2,
      PLAYFIELD_WIDTH + WALL_THICKNESS * 2,
      WALL_THICKNESS,
      wallOpts,
    );

    Matter.Composite.add(engine.world, [leftWall, rightWall, floor]);

    Matter.Events.on(engine, 'collisionStart', (evt) => {
      this.handleCollisions(evt.pairs);
    });

    return engine;
  }

  startLoop(): void {
    if (this.rafId !== null || typeof requestAnimationFrame === 'undefined') return;
    this.lastRafTime = performance.now();
    const tick = (now: number) => {
      const frameDt = Math.min(Math.max(0, now - this.lastRafTime), MAX_FRAME_DT_MS);
      this.lastRafTime = now;
      this.advanceFrame(frameDt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    Matter.Events.off(this.matterEngine, 'collisionStart');
    Matter.Engine.clear(this.matterEngine);
    this.hudListeners.clear();
  }

  subscribeHud(cb: (snapshot: HudSnapshot) => void): () => void {
    this.hudListeners.add(cb);
    cb(this.getHudSnapshot());
    return () => {
      this.hudListeners.delete(cb);
    };
  }

  private emitHud(): void {
    const snap = this.getHudSnapshot();
    for (const cb of this.hudListeners) {
      cb(snap);
    }
  }

  getHudSnapshot(): HudSnapshot {
    const rumbleMsLeft = Math.max(0, this.rumbleReadyAtMs - this.simTimeMs);
    const rumbleCooldownSec = Math.ceil(rumbleMsLeft / 1000);
    const maxCd = this.mode === 'hatchling' ? RUMBLE_HATCHLING_COOLDOWN_MS : RUMBLE_TREX_LOCK_MS;
    const rumbleCooldownProgress = maxCd > 0 ? Math.max(0, Math.min(1, 1 - rumbleMsLeft / maxCd)) : 1;

    const prevThreshold = this.nextMeteorThreshold - METEOR_SCORE_STEP;
    const meteorProgress = Math.max(
      0,
      Math.min(1, (this.score - prevThreshold) / METEOR_SCORE_STEP),
    );

    const dropLocked = this.simTimeMs < this.dropLockedUntilMs;
    return {
      mode: this.mode,
      phase: this.phase,
      inputMode: this.inputMode,
      score: this.score,
      bestScore: this.storage.getBestScore(),
      isNewBest: this.isNewBest,
      highestTierThisRun: this.highestTierThisRun,
      nextTier: this.nextTier,
      activeTier: this.activeTier,
      canSwap:
        this.phase === 'PLAYING' &&
        this.inputMode === 'AIMING' &&
        !dropLocked &&
        !this.swappedThisDrop,
      rumbleCharges: this.mode === 'hatchling' ? -1 : this.rumbleCharges,
      rumbleCooldownSec,
      rumbleCooldownProgress,
      meteorCharges: this.meteorCharges,
      meteorProgress,
      hasMeteorTargets: this.hasMeteorTargets(),
      unlockedTiers: this.storage.getUnlockedTiers(),
      newlyUnlockedTier: this.newlyUnlockedTier,
      dangerSecondsLeft: this.dangerSecondsReported,
      muted: this.audio.isMuted(),
    };
  }

  private hasMeteorTargets(): boolean {
    for (const meta of this.dinos.values()) {
      if (meta.tier <= 3) return true;
    }
    return false;
  }

  start(mode: GameMode): void {
    this.mode = mode;
    this.phase = 'PLAYING';
    this.inputMode = 'AIMING';

    Matter.Events.off(this.matterEngine, 'collisionStart');
    Matter.Engine.clear(this.matterEngine);
    this.matterEngine = this.createMatterWorld(mode);
    this.dinos.clear();
    this.pendingRemoval.clear();
    this.mergeQueue = [];

    this.accumulatorMs = 0;
    this.simTimeMs = 0;
    this.score = 0;
    this.isNewBest = false;
    this.highestTierThisRun = 1;
    this.dropCount = 0;
    this.activeTier = pickWeightedTier(0, this.rng);
    this.nextTier = pickWeightedTier(1, this.rng);
    this.swappedThisDrop = false;
    this.dropLockedUntilMs = 0;
    this.aimX = PLAYFIELD_WIDTH / 2;
    this.aimVelocityX = 0;
    this.activePointerId = null;

    this.comboCount = 0;
    this.lastMergeAtMs = -Infinity;

    this.dangerElapsedMs = 0;
    this.dangerSecondsReported = null;
    this.offendingBodyId = null;
    this.rescueGraceUntilMs = 0;

    this.rumbleCharges = mode === 'hatchling' ? -1 : RUMBLE_TREX_CHARGES;
    this.rumbleReadyAtMs = 0;
    this.lastRumbleSecReported = 0;

    this.meteorCharges = 0;
    this.nextMeteorThreshold = METEOR_SCORE_STEP;

    this.newlyUnlockedTier = null;
    this.finaleQueue = [];
    this.finalePopTimerMs = 0;
    this.finalePopIndex = 0;

    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
    this.meteorStrikes = [];
    this.rescueBirds = [];
    this.shakeRemainingMs = 0;
    this.supernovaFlashAlpha = 0;

    this.registerTierSeen(this.activeTier);
    this.emitHud();
  }

  restart(): void {
    this.start(this.mode);
  }

  pause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.activePointerId = null;
      this.emitHud();
    }
  }

  resume(): void {
    if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.lastRafTime = typeof performance !== 'undefined' ? performance.now() : 0;
      this.emitHud();
    }
  }

  goHome(): void {
    this.phase = 'TITLE';
    this.inputMode = 'AIMING';
    this.activePointerId = null;
    this.emitHud();
  }

  toggleMute(): void {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    this.storage.setMuted(next);
    this.emitHud();
  }

  // Fixed-timestep advance: keeps physics identical on 60Hz and 120Hz ProMotion iPads
  advanceFrame(frameDtMs: number): void {
    const clampedDt = Math.min(Math.max(0, frameDtMs), MAX_FRAME_DT_MS);
    if (this.phase === 'PLAYING') {
      this.accumulatorMs += clampedDt;
      let steps = 0;
      while (this.accumulatorMs >= FIXED_DT_MS && steps < MAX_SUB_STEPS) {
        this.stepSimulation(FIXED_DT_MS);
        this.accumulatorMs -= FIXED_DT_MS;
        steps++;
      }
      if (this.accumulatorMs >= FIXED_DT_MS) {
        this.accumulatorMs %= FIXED_DT_MS;
      }
    } else if (this.phase === 'FINALE') {
      this.stepFinale(clampedDt);
    }

    this.stepVisuals(clampedDt);
    this.renderer?.render(this.getRenderState());
  }

  // Public for deterministic headless unit tests
  stepSimulation(dtMs = FIXED_DT_MS): void {
    if (this.phase !== 'PLAYING') return;

    const wasDropLocked = this.simTimeMs < this.dropLockedUntilMs;
    this.simTimeMs += dtMs;
    const isDropLocked = this.simTimeMs < this.dropLockedUntilMs;
    if (wasDropLocked && !isDropLocked) {
      this.swappedThisDrop = false;
      this.emitHud();
    }

    this.pendingRemoval.clear();
    Matter.Engine.update(this.matterEngine, dtMs);
    this.drainMergeQueue();
    this.pendingRemoval.clear();

    this.updateDangerTimer(dtMs);

    const rumbleSec = Math.ceil(Math.max(0, this.rumbleReadyAtMs - this.simTimeMs) / 1000);
    if (rumbleSec !== this.lastRumbleSecReported) {
      this.lastRumbleSecReported = rumbleSec;
      this.emitHud();
    }

    if (this.newlyUnlockedTier !== null && this.simTimeMs >= this.newlyUnlockedClearAtMs) {
      this.newlyUnlockedTier = null;
      this.emitHud();
    }
  }

  private handleCollisions(pairs: Matter.Pair[]): void {
    for (const pair of pairs) {
      const { bodyA, bodyB } = pair;
      const metaA = this.dinos.get(bodyA.id);
      const metaB = this.dinos.get(bodyB.id);

      if (metaA) metaA.hasCollided = true;
      if (metaB) metaB.hasCollided = true;

      if (metaA || metaB) {
        const dvx = bodyA.velocity.x - bodyB.velocity.x;
        const dvy = bodyA.velocity.y - bodyB.velocity.y;
        const relSpeed = Math.hypot(dvx, dvy);
        if (relSpeed > 1.8) {
          this.audio.playThud(relSpeed);
        }
        if (relSpeed > 2.5) {
          const impulse = Math.min(1.22, 1 + relSpeed * 0.018);
          if (metaA) {
            metaA.scaleX = impulse;
            metaA.scaleY = 1 / impulse;
          }
          if (metaB) {
            metaB.scaleX = impulse;
            metaB.scaleY = 1 / impulse;
          }
        }
      }

      if (metaA && metaB && metaA.tier === metaB.tier) {
        // Double-merge guard: skip if either body is already queued this tick
        if (this.pendingRemoval.has(bodyA.id) || this.pendingRemoval.has(bodyB.id)) {
          continue;
        }
        this.pendingRemoval.add(bodyA.id);
        this.pendingRemoval.add(bodyB.id);
        this.mergeQueue.push({ bodyA, bodyB, tier: metaA.tier });
      }
    }
  }

  private drainMergeQueue(): void {
    if (this.mergeQueue.length === 0) return;

    const pairs = this.mergeQueue;
    this.mergeQueue = [];
    let hudDirty = false;

    for (const { bodyA, bodyB, tier } of pairs) {
      if (!this.dinos.has(bodyA.id) || !this.dinos.has(bodyB.id)) continue;

      const mx = (bodyA.position.x + bodyB.position.x) / 2;
      const my = (bodyA.position.y + bodyB.position.y) / 2;

      this.removeDinoBody(bodyA);
      this.removeDinoBody(bodyB);

          if (this.simTimeMs - this.lastMergeAtMs <= COMBO_WINDOW_MS) {
        this.comboCount += 1;
      } else {
        this.comboCount = 1;
      }
      this.lastMergeAtMs = this.simTimeMs;

      if (tier >= MAX_TIER) {
        this.triggerSupernova(mx, my);
        hudDirty = true;
        continue;
      }

      const nextTier = tier + 1;
      const nextCfg = getTierConfig(nextTier);
      const clampedX = Math.max(nextCfg.radius + 2, Math.min(PLAYFIELD_WIDTH - nextCfg.radius - 2, mx));
      const clampedY = Math.max(nextCfg.radius, Math.min(PLAYFIELD_HEIGHT - nextCfg.radius - 2, my));

      const mergedMeta = this.spawnDinoBody(nextTier, clampedX, clampedY, {
        hasCollided: true,
        isMerged: true,
      });
      this.applyMergeShockwave(mergedMeta.body, nextCfg.radius);

      const basePoints = getTierConfig(tier).mergeScore;
      const earned = basePoints * this.comboCount;
      this.addScore(earned);
      this.registerTierSeen(nextTier);

      this.audio.playMerge(nextTier, this.comboCount);
      this.spawnMergeFx(clampedX, clampedY, nextCfg, earned, this.comboCount);

      if (nextTier >= 7 || this.comboCount >= 3) {
        this.triggerVolcanoReaction(nextCfg.primaryColor);
      }
      hudDirty = true;
    }

    if (hudDirty) {
      this.emitHud();
    }
  }

  private triggerSupernova(mx: number, my: number): void {
    this.addScore(SUPERNOVA_BONUS);
    this.audio.playSupernova();
    this.supernovaFlashAlpha = 0.85;
    this.triggerShake(10, 420);

    for (const meta of this.dinos.values()) {
      const dx = meta.body.position.x - mx;
      const dy = meta.body.position.y - my;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 320) {
        const mag = Math.min(0.015 * meta.body.mass, (1 - dist / 320) * 0.014 * meta.body.mass);
        Matter.Body.applyForce(meta.body, meta.body.position, {
          x: (dx / dist) * mag,
          y: (dy / dist) * mag - 0.004 * meta.body.mass,
        });
      }
    }

    const colors = ['#FACC15', '#DC2626', '#38BDF8', '#34D399', '#F472B6', '#FB923C'];
    for (let i = 0; i < 64; i++) {
      const angle = (Math.PI * 2 * i) / 64 + (this.rng() - 0.5) * 0.25;
      const speed = 130 + this.rng() * 260;
      this.particles.push({
        x: mx,
        y: my,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80,
        size: 5 + this.rng() * 6,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 900 + this.rng() * 500,
        shape: i % 2 === 0 ? 'star' : 'circle',
        rotation: this.rng() * Math.PI * 2,
        vRot: (this.rng() - 0.5) * 8,
      });
    }

    this.shockwaves.push({
      x: mx,
      y: my,
      startR: 40,
      endR: 260,
      life: 0,
      maxLife: 450,
      color: '#FACC15',
    });

    this.floatingTexts.push({
      x: PLAYFIELD_WIDTH / 2,
      y: Math.max(120, Math.min(PLAYFIELD_HEIGHT - 120, my)),
      text: 'KING SUPERNOVA!',
      subText: `+${SUPERNOVA_BONUS}`,
      color: '#FACC15',
      life: 0,
      maxLife: 1300,
      isCombo: true,
      isBanner: true,
    });
  }

  private applyMergeShockwave(origin: Matter.Body, radius: number): void {
    const reach = radius * 2.8;
    for (const meta of this.dinos.values()) {
      if (meta.body.id === origin.id) continue;
      const dx = meta.body.position.x - origin.position.x;
      const dy = meta.body.position.y - origin.position.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01 && dist < reach) {
        const falloff = 1 - dist / reach;
        const mag = Math.min(0.015 * meta.body.mass, falloff * 0.012 * meta.body.mass);
        Matter.Body.applyForce(meta.body, meta.body.position, {
          x: (dx / dist) * mag,
          y: (dy / dist) * mag,
        });
      }
    }
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.mode === 'trex' && this.storage.updateBestScore(this.score)) {
      this.isNewBest = true;
    }
    while (this.score >= this.nextMeteorThreshold) {
      this.meteorCharges += 1;
      this.nextMeteorThreshold += METEOR_SCORE_STEP;
    }
  }

  private registerTierSeen(tier: number): void {
    if (tier > this.highestTierThisRun) {
      this.highestTierThisRun = tier;
    }
    if (this.storage.unlockTier(tier)) {
      this.newlyUnlockedTier = tier;
      this.newlyUnlockedClearAtMs = this.simTimeMs + 1400;
    }
  }

  private updateDangerTimer(dtMs: number): void {
    if (this.simTimeMs < this.rescueGraceUntilMs) return;
    let highestOffender: DinoMeta | null = null;
    let minTopY = Infinity;

    for (const meta of this.dinos.values()) {
      const graceExpired = meta.hasCollided || this.simTimeMs - meta.droppedAt >= SPAWN_GRACE_MS;
      if (!graceExpired) continue;

      const r = getTierConfig(meta.tier).radius;
      const topY = meta.body.position.y - r;
      if (topY <= DANGER_LINE_Y && topY < minTopY) {
        minTopY = topY;
        highestOffender = meta;
      }
    }

    if (!highestOffender) {
      if (this.dangerElapsedMs > 0 || this.dangerSecondsReported !== null) {
        this.dangerElapsedMs = 0;
        this.dangerSecondsReported = null;
        this.offendingBodyId = null;
        this.emitHud();
      }
      return;
    }

    this.offendingBodyId = highestOffender.body.id;
    this.dangerElapsedMs += dtMs;
    const secsLeft = Math.max(1, Math.ceil((DANGER_LIMIT_MS - this.dangerElapsedMs) / 1000));
    if (secsLeft !== this.dangerSecondsReported) {
      this.dangerSecondsReported = secsLeft;
      this.emitHud();
    }

    if (this.dangerElapsedMs >= DANGER_LIMIT_MS) {
      if (this.mode === 'hatchling') {
        this.triggerHatchlingRescue();
      } else {
        this.enterFinale();
      }
    }
  }

  private triggerHatchlingRescue(): void {
    const candidates = Array.from(this.dinos.values()).filter((m) => m.tier <= 2);
    candidates.sort((a, b) => a.tier - b.tier || a.body.position.y - b.body.position.y);

    let targets = candidates.slice(0, 5);
    if (targets.length === 0) {
      // Fallback: pick 3 smallest lowest-tier dinos so Hatchling rescue never deadlocks
      const all = Array.from(this.dinos.values()).sort(
        (a, b) => a.tier - b.tier || a.body.position.y - b.body.position.y,
      );
      targets = all.slice(0, 3);
    }

    this.audio.playRescue();
    const sparkleColors = ['#FDE047', '#38BDF8', '#F472B6', '#34D399'];

    targets.forEach((meta, idx) => {
      const { x, y } = meta.body.position;
      this.rescueBirds.push({
        startX: -60 - idx * 45,
        endX: PLAYFIELD_WIDTH + 80,
        y: Math.max(20, Math.min(260, y - 30)),
        carriedTier: meta.tier,
        life: 0,
        maxLife: 1050,
      });

      for (let i = 0; i < 10; i++) {
        const a = this.rng() * Math.PI * 2;
        const s = 60 + this.rng() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 90,
          size: 4 + this.rng() * 4,
          color: sparkleColors[i % sparkleColors.length],
          alpha: 1,
          life: 0,
          maxLife: 650,
          shape: 'star',
          rotation: this.rng() * Math.PI * 2,
          vRot: (this.rng() - 0.5) * 6,
        });
      }

      this.removeDinoBody(meta.body);
    });

    this.dangerElapsedMs = 0;
    this.dangerSecondsReported = null;
    this.offendingBodyId = null;
    this.rescueGraceUntilMs = this.simTimeMs + 1000;
    this.emitHud();
  }

  private enterFinale(): void {
    this.phase = 'FINALE';
    this.inputMode = 'AIMING';
    this.activePointerId = null;
    this.dangerElapsedMs = 0;
    this.dangerSecondsReported = null;
    this.offendingBodyId = null;

    if (this.mode === 'trex' && this.storage.updateBestScore(this.score)) {
      this.isNewBest = true;
    }

    // Pop dinos sequentially from bottom to top into celebratory confetti
    this.finaleQueue = Array.from(this.dinos.values()).sort(
      (a, b) => b.body.position.y - a.body.position.y,
    );
    this.finalePopTimerMs = 0;
    this.finalePopIndex = 0;
    this.emitHud();
  }

  private stepFinale(dtMs: number): void {
    this.finalePopTimerMs += dtMs;
    while (this.finalePopTimerMs >= 70 && this.finaleQueue.length > 0) {
      this.finalePopTimerMs -= 70;
      const meta = this.finaleQueue.shift()!;
      const cfg = getTierConfig(meta.tier);
      const { x, y } = meta.body.position;
      this.removeDinoBody(meta.body);
      this.audio.playFinalePop(this.finalePopIndex++);

      for (let i = 0; i < 10; i++) {
        const angle = this.rng() * Math.PI * 2;
        const speed = 90 + this.rng() * 170;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 70,
          size: 4 + this.rng() * 4,
          color: i % 2 === 0 ? cfg.primaryColor : cfg.accentColor,
          alpha: 1,
          life: 0,
          maxLife: 560,
          shape: i % 3 === 0 ? 'star' : 'circle',
          rotation: this.rng() * Math.PI * 2,
          vRot: (this.rng() - 0.5) * 6,
        });
      }
    }

    if (this.finaleQueue.length === 0 && this.finalePopTimerMs >= 320) {
      this.phase = 'GAME_OVER';
      this.emitHud();
    }
  }

  triggerRumble(): boolean {
    if (this.phase !== 'PLAYING') return false;
    if (this.simTimeMs < this.rumbleReadyAtMs) return false;
    if (this.mode === 'trex' && this.rumbleCharges <= 0) return false;

    if (this.mode === 'trex') {
      this.rumbleCharges -= 1;
      this.rumbleReadyAtMs = this.simTimeMs + RUMBLE_TREX_LOCK_MS;
    } else {
      this.rumbleReadyAtMs = this.simTimeMs + RUMBLE_HATCHLING_COOLDOWN_MS;
    }

    this.audio.playRumble();
    this.triggerShake(10, RUMBLE_DURATION_MS);

    let idx = 0;
    for (const meta of this.dinos.values()) {
      const dir = idx % 2 === 0 ? 1 : -1;
      const vx = Math.max(-9, Math.min(9, meta.body.velocity.x + dir * (2.0 + this.rng() * 0.8)));
      const vy = Math.max(-9, Math.min(9, -(4.2 + this.rng() * 1.8)));
      Matter.Body.setVelocity(meta.body, { x: vx, y: vy });
      idx++;
    }

    for (const cornerX of [28, PLAYFIELD_WIDTH - 28]) {
      for (let i = 0; i < 6; i++) {
        this.particles.push({
          x: cornerX,
          y: PLAYFIELD_HEIGHT - 8,
          vx: (cornerX < PLAYFIELD_WIDTH / 2 ? 1 : -1) * (40 + this.rng() * 90),
          vy: -(60 + this.rng() * 110),
          size: 5 + this.rng() * 5,
          color: i % 2 === 0 ? '#A8A29E' : '#D97706',
          alpha: 0.9,
          life: 0,
          maxLife: 450,
          shape: 'circle',
          rotation: 0,
          vRot: 0,
        });
      }
    }

    this.lastRumbleSecReported = Math.ceil((this.rumbleReadyAtMs - this.simTimeMs) / 1000);
    this.emitHud();
    return true;
  }

  triggerSwap(): boolean {
    if (this.phase !== 'PLAYING' || this.inputMode !== 'AIMING') return false;
    if (this.simTimeMs < this.dropLockedUntilMs || this.swappedThisDrop) return false;

    const prevActive = this.activeTier;
    this.activeTier = this.nextTier;
    this.nextTier = prevActive;
    this.swappedThisDrop = true;
    this.aimX = this.clampAimX(this.aimX, this.activeTier);
    this.audio.playSwap();
    this.emitHud();
    return true;
  }

  toggleMeteorMode(): boolean {
    if (this.phase !== 'PLAYING') return false;
    if (this.inputMode === 'TARGETING_METEOR') {
      this.inputMode = 'AIMING';
      this.emitHud();
      return true;
    }
    if (this.meteorCharges <= 0 || !this.hasMeteorTargets()) return false;
    this.inputMode = 'TARGETING_METEOR';
    this.activePointerId = null;
    this.emitHud();
    return true;
  }

  private tryMeteorStrikeAt(physX: number, physY: number): boolean {
    let closest: DinoMeta | null = null;
    let bestDist = Infinity;

    for (const meta of this.dinos.values()) {
      if (meta.tier > 3) continue;
      const r = getTierConfig(meta.tier).radius + 14; // Generous kid-finger hit target
      const dist = Math.hypot(meta.body.position.x - physX, meta.body.position.y - physY);
      if (dist <= r && dist < bestDist) {
        bestDist = dist;
        closest = meta;
      }
    }

    if (!closest) {
      this.inputMode = 'AIMING';
      this.emitHud();
      return false;
    }

    const { x, y } = closest.body.position;
    this.removeDinoBody(closest.body);
    this.meteorCharges = Math.max(0, this.meteorCharges - 1);
    this.inputMode = 'AIMING';
    this.audio.playMeteor();
    this.triggerShake(5, 220);

    this.meteorStrikes.push({
      startX: Math.max(20, x - 140),
      startY: -80,
      targetX: x,
      targetY: y,
      life: 0,
      maxLife: 280,
    });

    const rainbow = ['#F43F5E', '#FB923C', '#FACC15', '#34D399', '#38BDF8', '#A855F7'];
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18;
      const s = 80 + this.rng() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        size: 6 + this.rng() * 5,
        color: rainbow[i % rainbow.length],
        alpha: 1,
        life: 0,
        maxLife: 520,
        shape: i % 2 === 0 ? 'circle' : 'star',
        rotation: this.rng() * Math.PI * 2,
        vRot: (this.rng() - 0.5) * 7,
      });
    }

    this.emitHud();
    return true;
  }

  // Unified pointer input in logical canvas coords (0..456, 0..648)
  onPointerDown(canvasX: number, canvasY: number, pointerId: number): void {
    this.audio.unlock();
    if (this.phase !== 'PLAYING') return;

    const physX = canvasX - PLAYFIELD_OFFSET_X;
    const physY = canvasY - PLAYFIELD_OFFSET_Y;

    if (this.inputMode === 'TARGETING_METEOR') {
      this.tryMeteorStrikeAt(physX, physY);
      return;
    }

    if (this.activePointerId !== null) return;
    this.activePointerId = pointerId;
    this.updateAim(physX);
  }

  onPointerMove(canvasX: number, _canvasY: number, pointerId: number): void {
    if (this.phase !== 'PLAYING' || this.inputMode !== 'AIMING') return;
    if (this.activePointerId !== pointerId) return;
    this.updateAim(canvasX - PLAYFIELD_OFFSET_X);
  }

  onPointerUp(canvasX: number, _canvasY: number, pointerId: number): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;

    if (this.phase !== 'PLAYING' || this.inputMode !== 'AIMING') return;
    this.updateAim(canvasX - PLAYFIELD_OFFSET_X);
    this.dropActiveDino();
  }

  onPointerCancel(pointerId: number): void {
    if (this.activePointerId === pointerId) {
      this.activePointerId = null;
      this.aimVelocityX = 0;
    }
  }

  private updateAim(physX: number): void {
    const nextX = this.clampAimX(physX, this.activeTier);
    this.aimVelocityX = nextX - this.aimX;
    this.aimX = nextX;
  }

  private clampAimX(physX: number, tier: number): number {
    const r = getTierConfig(tier).radius;
    return Math.max(r + 4, Math.min(PLAYFIELD_WIDTH - r - 4, physX));
  }

  dropActiveDino(): boolean {
    if (this.phase !== 'PLAYING' || this.inputMode !== 'AIMING') return false;
    if (this.simTimeMs < this.dropLockedUntilMs) return false;

    const dropX = this.clampAimX(this.aimX, this.activeTier);
    this.spawnDinoBody(this.activeTier, dropX, DROP_SPAWN_Y, {
      hasCollided: false,
      isMerged: false,
    });

    this.dropCount += 1;
    this.activeTier = this.nextTier;
    this.nextTier = pickWeightedTier(this.dropCount + 1, this.rng);
    this.registerTierSeen(this.activeTier);
    this.swappedThisDrop = false;
    this.dropLockedUntilMs = this.simTimeMs + DROP_COOLDOWN_MS;
    this.aimX = this.clampAimX(this.aimX, this.activeTier);

    this.audio.playDrop();
    this.emitHud();
    return true;
  }

  // Exposed for deterministic physics unit testing
  spawnDinoBody(
    tier: number,
    x: number,
    y: number,
    opts: { hasCollided: boolean; isMerged: boolean },
  ): DinoMeta {
    const cfg = getTierConfig(tier);
    const body = Matter.Bodies.circle(x, y, cfg.radius, {
      restitution: DINO_RESTITUTION,
      friction: DINO_FRICTION,
      frictionAir: DINO_FRICTION_AIR,
      density: DINO_DENSITY,
      label: `dino-${tier}`,
    });
    Matter.Composite.add(this.matterEngine.world, body);

    const meta: DinoMeta = {
      body,
      tier,
      droppedAt: this.simTimeMs,
      hasCollided: opts.hasCollided,
      scaleX: opts.isMerged ? 0.65 : 1,
      scaleY: opts.isMerged ? 0.65 : 1,
      scaleVelX: 0,
      mergePopElapsedMs: opts.isMerged ? 0 : 999,
      happyUntilMs: opts.isMerged ? this.simTimeMs + 650 : 0,
      nextBlinkAtMs: this.visualTimeMs + 2000 + this.rng() * 3000,
      blinkEndAtMs: 0,
    };
    this.dinos.set(body.id, meta);
    return meta;
  }

  private removeDinoBody(body: Matter.Body): void {
    this.dinos.delete(body.id);
    Matter.Composite.remove(this.matterEngine.world, body);
  }

  private spawnMergeFx(
    x: number,
    y: number,
    cfg: ReturnType<typeof getTierConfig>,
    earned: number,
    combo: number,
  ): void {
    const count = 10 + cfg.tier * 2;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (this.rng() - 0.5) * 0.4;
      const speed = 120 + this.rng() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 4 + this.rng() * 4.5,
        color: i % 2 === 0 ? cfg.primaryColor : cfg.accentColor,
        alpha: 1,
        life: 0,
        maxLife: 480,
        shape: i % 3 === 0 ? 'star' : 'circle',
        rotation: this.rng() * Math.PI * 2,
        vRot: (this.rng() - 0.5) * 7,
      });
    }

    this.shockwaves.push({
      x,
      y,
      startR: cfg.radius * 0.6,
      endR: cfg.radius * 1.8,
      life: 0,
      maxLife: 260,
      color: '#FFFFFF',
    });

    this.floatingTexts.push({
      x,
      y: y - cfg.radius * 0.4,
      text: `+${earned}`,
      subText: combo >= 2 ? `x${combo}!` : undefined,
      color: combo >= 2 ? '#FACC15' : '#FFFFFF',
      life: 0,
      maxLife: 760,
      isCombo: combo >= 2,
    });
  }

  private triggerVolcanoReaction(color: string): void {
    this.triggerShake(4, 220);
    this.volcanoSmokes.push({
      x: CANVAS_WIDTH * 0.5,
      y: 66,
      vx: (this.rng() - 0.5) * 14,
      vy: -36,
      r: 16,
      color,
      life: 0,
      maxLife: 1500,
    });
  }

  private triggerShake(amplitude: number, durationMs: number): void {
    const scale = this.reducedMotion ? 0.5 : 1;
    this.shakeAmplitude = Math.max(this.shakeAmplitude, amplitude * scale);
    this.shakeDurationMs = durationMs;
    this.shakeRemainingMs = Math.max(this.shakeRemainingMs, durationMs);
  }

  private stepVisuals(dtMs: number): void {
    const dtSec = dtMs / 1000;
    this.visualTimeMs += dtMs;
    this.aimVelocityX *= 0.82;

    if (this.supernovaFlashAlpha > 0) {
      this.supernovaFlashAlpha = Math.max(0, this.supernovaFlashAlpha - dtMs / 280);
    }

    if (this.shakeRemainingMs > 0) {
      this.shakeRemainingMs = Math.max(0, this.shakeRemainingMs - dtMs);
      if (this.shakeRemainingMs === 0) this.shakeAmplitude = 0;
    }

    if (this.visualTimeMs >= this.nextIdleSmokeAtMs) {
      this.nextIdleSmokeAtMs = this.visualTimeMs + 4000;
      this.volcanoSmokes.push({
        x: CANVAS_WIDTH * 0.5 + (this.rng() - 0.5) * 8,
        y: 68,
        vx: (this.rng() - 0.5) * 8,
        vy: -20,
        r: 10,
        color: 'rgba(255, 251, 235, 0.55)',
        life: 0,
        maxLife: 2400,
      });
    }

    for (const meta of this.dinos.values()) {
      if (meta.mergePopElapsedMs < 180) {
        meta.mergePopElapsedMs += dtMs;
        const t = Math.min(1, meta.mergePopElapsedMs / 180);
        // Overshoot curve: 0.65 -> 1.18 -> 1.0
        const s = t < 0.6 ? 0.65 + (1.18 - 0.65) * (t / 0.6) : 1.18 - 0.18 * ((t - 0.6) / 0.4);
        meta.scaleX = s;
        meta.scaleY = s;
      } else {
        const accel = -280 * (meta.scaleX - 1) - 18 * meta.scaleVelX;
        meta.scaleVelX += accel * dtSec;
        meta.scaleX += meta.scaleVelX * dtSec;
        meta.scaleX = Math.max(0.75, Math.min(1.28, meta.scaleX));
        meta.scaleY = 1 / meta.scaleX;
      }

      if (this.visualTimeMs >= meta.nextBlinkAtMs) {
        meta.blinkEndAtMs = this.visualTimeMs + 120;
        meta.nextBlinkAtMs = this.visualTimeMs + 2000 + this.rng() * 3000;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtMs;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 350 * dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.rotation += p.vRot * dtSec;
      p.alpha = 1 - p.life / p.maxLife;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life += dtMs;
      if (this.shockwaves[i].life >= this.shockwaves[i].maxLife) {
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      this.floatingTexts[i].life += dtMs;
      if (this.floatingTexts[i].life >= this.floatingTexts[i].maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }

    for (let i = this.volcanoSmokes.length - 1; i >= 0; i--) {
      const s = this.volcanoSmokes[i];
      s.life += dtMs;
      if (s.life >= s.maxLife) {
        this.volcanoSmokes.splice(i, 1);
        continue;
      }
      s.x += s.vx * dtSec;
      s.y += s.vy * dtSec;
      s.r += 10 * dtSec;
    }

    for (let i = this.meteorStrikes.length - 1; i >= 0; i--) {
      this.meteorStrikes[i].life += dtMs;
      if (this.meteorStrikes[i].life >= this.meteorStrikes[i].maxLife) {
        this.meteorStrikes.splice(i, 1);
      }
    }

    for (let i = this.rescueBirds.length - 1; i >= 0; i--) {
      this.rescueBirds[i].life += dtMs;
      if (this.rescueBirds[i].life >= this.rescueBirds[i].maxLife) {
        this.rescueBirds.splice(i, 1);
      }
    }
  }

  getDinoCount(): number {
    return this.dinos.size;
  }

  getDinoTiers(): number[] {
    return Array.from(this.dinos.values()).map((m) => m.tier);
  }

  getRenderState(): RenderState {
    const renderDinos: RenderDino[] = [];
    for (const meta of this.dinos.values()) {
      const cfg = getTierConfig(meta.tier);
      const topY = meta.body.position.y - cfg.radius;
      let face: DinoFaceState = 'idle';
      if (!meta.hasCollided) {
        face = 'dropping';
      } else if (this.simTimeMs < meta.happyUntilMs) {
        face = 'happy_merge';
      } else if (topY <= DANGER_LINE_Y + 70) {
        face = 'nervous';
      } else if (this.visualTimeMs < meta.blinkEndAtMs) {
        face = 'blink';
      }

      renderDinos.push({
        id: meta.body.id,
        tier: meta.tier,
        x: meta.body.position.x,
        y: meta.body.position.y,
        angle: meta.body.angle,
        radius: cfg.radius,
        scaleX: meta.scaleX,
        scaleY: meta.scaleY,
        face,
        isMeteorTarget: this.inputMode === 'TARGETING_METEOR' && meta.tier <= 3,
      });
    }

    let dangerBadgeX: number | null = null;
    let dangerBadgeY: number | null = null;
    if (this.offendingBodyId !== null) {
      const offender = this.dinos.get(this.offendingBodyId);
      if (offender) {
        const r = getTierConfig(offender.tier).radius;
        dangerBadgeX = Math.max(32, Math.min(PLAYFIELD_WIDTH - 32, offender.body.position.x));
        dangerBadgeY = Math.max(12, offender.body.position.y - r - 28);
      }
    }

    const shakeRatio = this.shakeDurationMs > 0 ? this.shakeRemainingMs / this.shakeDurationMs : 0;
    const shakeMag = this.shakeAmplitude * shakeRatio;
    const shakeOffsetX = shakeMag > 0 ? Math.sin(this.visualTimeMs * 0.085) * shakeMag : 0;
    const shakeOffsetY = shakeMag > 0 ? Math.cos(this.visualTimeMs * 0.095) * shakeMag * 0.65 : 0;

    const dropCooldownProgress =
      this.simTimeMs >= this.dropLockedUntilMs
        ? 1
        : Math.max(0, 1 - (this.dropLockedUntilMs - this.simTimeMs) / DROP_COOLDOWN_MS);

    return {
      timeMs: this.visualTimeMs,
      mode: this.mode,
      phase: this.phase,
      inputMode: this.inputMode,
      aimX: this.aimX,
      aimVelocityX: this.aimVelocityX,
      activeTier: this.activeTier,
      showActiveDino:
        this.phase === 'PLAYING' &&
        this.inputMode === 'AIMING' &&
        this.simTimeMs >= this.dropLockedUntilMs,
      dropCooldownProgress,
      dinos: renderDinos,
      particles: this.particles,
      shockwaves: this.shockwaves,
      floatingTexts: this.floatingTexts,
      volcanoSmokes: this.volcanoSmokes,
      meteorStrikes: this.meteorStrikes,
      rescueBirds: this.rescueBirds,
      dangerActive: this.dangerSecondsReported !== null,
      dangerSecondsLeft: this.dangerSecondsReported,
      dangerBadgeX,
      dangerBadgeY,
      shakeOffsetX,
      shakeOffsetY,
      supernovaFlashAlpha: this.supernovaFlashAlpha,
      reducedMotion: this.reducedMotion,
    };
  }
}
