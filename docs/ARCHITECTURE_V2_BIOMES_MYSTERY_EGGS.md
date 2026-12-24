# Dino Drop v2 — Technical Architecture Blueprint (Physics Biomes & Mystery Eggs)

Pragmatic, implementation-ready technical blueprint for **Dino Drop v2** (`/workspace/code/dino-drop/`). Extends the existing `config.ts`, `engine.ts`, `renderer.ts`, `audio.ts`, and `storage.ts` modules cleanly with zero new runtime dependencies, strict Safari 13+ / `es2019` compatibility, and 100% backward compatibility with v1 saves.

---

## 1. Physics Biomes (`BiomeId` & `BIOME_CONFIGS`)

### Types & Physics Table (`src/game/config.ts`)
```ts
export type BiomeId = 'sunny' | 'glacier' | 'swamp' | 'volcano';
export const BIOME_ORDER: readonly BiomeId[] = ['sunny', 'glacier', 'swamp', 'volcano'] as const;

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  icon: string;
  tag: string;
  gravityScale: number;           // Multiplied by GRAVITY_TREX (1.4) or GRAVITY_HATCHLING (1.05)
  restitution: number;            // Applied to both dino bodies and static tank walls
  friction: number;
  frictionAir: number;
  tremorIntervalMs: number | null; // 18000 for Volcano Pit; null for others
  tremorTelegraphMs: number;       // 2500 warning window before tremor fires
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
```

| `BiomeId` | Tag | `gravityScale` | `restitution` | `friction` | `frictionAir` | Tremor |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `sunny` | Classic | `1.00` | `0.22` | `0.090` | `0.008` | None (exact v1 baseline) |
| `glacier` | Slippery | `1.05` | `0.25` | `0.015` | `0.004` | None (low-friction ice slide) |
| `swamp` | Bouncy | `0.96` | `0.56` | `0.110` | `0.009` | None (springy ricochets) |
| `volcano` | Tremors | `1.12` | `0.24` | `0.100` | `0.008` | Every `18000ms` (`2500ms` telegraph) |

### Volcano Pit Safe Mini-Tremor (`src/game/engine.ts`)
- `tremorElapsedMs` increments only while `phase === 'PLAYING'` and `biome.tremorIntervalMs !== null` (resets on `start`/`restart`).
- **Telegraph (`15500ms..18000ms`):** `tremorTelegraphProgress = clamp((tremorElapsedMs - 15500) / 2500, 0, 1)`. Drives a pulsing lava rim on the tank frame + gentle `±1.5px` micro-rattle (suppressed when `reducedMotion`).
- **Safe Impulse at `18000ms` (Zero Unfair Game-Overs or Wall Tunneling):**
  1. Reset `tremorElapsedMs = 0`, trigger `audio.playTremor()` and a `280ms` frame shake.
  2. For each dynamic dino body, scale upward nudge smoothly by depth so dinos near or above `DANGER_LINE_Y` receive **zero** upward launch:
     - `depthFactor = clamp((body.position.y - (DANGER_LINE_Y + 36)) / 180, 0, 1)`
     - `dvx = (index % 2 === 0 ? 1 : -1) * (1.2 + rng() * 0.8)`
     - `dvy = -(1.4 + rng() * 1.4) * depthFactor`
  3. Clamp post-nudge velocity to `|vx| <= 6.5, |vy| <= 7.0` so small eggs (`r = 18..22`) can never tunnel through the `80px` thick walls.
  4. Grant a `600ms` danger-line grace window (`tremorGraceUntilMs = simTimeMs + 600`) so a momentary tremor bounce never ticks the 3s danger countdown unfairly.

---

## 2. Mystery Eggs Model, Merge Resolution & Spawn Pity

### Piece & Body Model (`config.ts`, `engine.ts`)
```ts
export type SpecialKind = 'none' | 'rainbow' | 'golden';

export interface DropPiece {
  tier: number;       // 1..5 for 'none' / 'golden'; 0 sentinel for 'rainbow'
  special: SpecialKind;
}

export const RAINBOW_RADIUS = 22;
export const MINI_SUPERNOVA_BONUS = 250;
export const MYSTERY_CHANCE = 0.08;
export const MYSTERY_PITY_LIMIT = 16; // Guaranteed at least 1 within 16 eligible drops
```
- `engine.ts` replaces scalar `activeTier` / `nextTier` with `activePiece: DropPiece` and `nextPiece: DropPiece` (still publishing `activeTier` / `nextTier` alongside `activeSpecial` / `nextSpecial` so existing HUD hooks stay clean).
- **Swap (`triggerSwap`):** Swaps `activePiece` ↔ `nextPiece` seamlessly so players can hold a Rainbow or Golden egg in the Next Nest.
- **`DinoMeta`** adds `special: SpecialKind`. Tiny Meteor continues targeting regular/golden Tier `1..3` dinos and excludes `special === 'rainbow'` so players never accidentally delete a wildcard.

### Collision & Merge Resolution (Preserving `pendingRemoval` Double-Merge Guard)
In `collisionStart`, two dino bodies `(a, b)` enqueue a `MergePair` when neither ID is in `pendingRemoval` AND:
- `metaA.special === 'rainbow' || metaB.special === 'rainbow'`, **OR**
- `metaA.special !== 'rainbow' && metaB.special !== 'rainbow' && metaA.tier === metaB.tier`.

Both IDs are added to `pendingRemoval` immediately; after `Matter.Engine.update`, `mergeQueue` resolves each pair:

| Pair | Resolution | Score & FX |
| :--- | :--- | :--- |
| **Rainbow + Tier `1..10`** | Remove both; spawn normal (`special: 'none'`) `tier + 1` at clamped midpoint; unlock `tier + 1` in Sticker Book. | `getTierConfig(tier + 1).mergeScore * combo * (otherIsGolden ? 2 : 1)` + rainbow burst + `audio.playRainbowMerge()`. |
| **Rainbow + Tier `11` (King T-Rex)** | **Mini-Supernova:** Remove **only** the Rainbow Egg—**keep King T-Rex alive!** | `+250` (`MINI_SUPERNOVA_BONUS`) + rainbow confetti + `MINI SUPERNOVA! +250` banner + celebration chime. |
| **Rainbow + Rainbow** | Remove both; spawn normal Tier `4` or `5` (`rng() < 0.5 ? 4 : 5`) at clamped midpoint; unlock in Sticker Book. | `getTierConfig(spawnedTier).mergeScore * combo` + rainbow fireworks + `audio.playRainbowMerge()`. |
| **Golden + Matching Tier (or Golden + Golden)** | Standard merge (or Tier 11 Supernova); resulting `tier + 1` dino is normal (`special: 'none'`). | **2×** merge points stacking with combo (`mergeScore * combo * 2`) + **`2× GOLDEN MERGE!`** banner + gold stars + `audio.playGoldenMerge()`. |

### Deterministic Spawn Cooldown & Pity Rules (`pickNextPiece`)
Pure helper testable with injected `rng`:
- Tracks `dropsSinceMystery` (starts `0` each run) and `lastSpawnedWasMystery` (starts `false`).
- **Drops 1–5 (`dropCount < 5`):** Always normal Tier `1..3` (`special: 'none'`).
- **Drop 6+ (`dropCount >= 5`):**
  1. If `lastSpawnedWasMystery`: force normal weighted Tier `1..5` (strict no back-to-back!), `lastSpawnedWasMystery = false`, `dropsSinceMystery++`.
  2. Else if `dropsSinceMystery >= MYSTERY_PITY_LIMIT - 1` (16th drop pity) OR `rng() < MYSTERY_CHANCE`:
     - Spawn Mystery Egg: `50%` `{ tier: 0, special: 'rainbow' }`, `50%` `{ tier: weightedTier(1..4), special: 'golden' }`.
     - Reset `dropsSinceMystery = 0`, set `lastSpawnedWasMystery = true`.
  3. Else: normal weighted Tier `1..5`, `dropsSinceMystery++`, `lastSpawnedWasMystery = false`.

---

## 3. Backward-Compatible `dino-drop:v1:save` (`src/game/storage.ts`)

Keep `STORAGE_KEY = 'dino-drop:v1:save'` unchanged. Extend `SaveData` in `src/game/config.ts`:
```ts
export interface SaveData {
  version: 1;
  bestScoreTRex: number;                               // Global best (v1 preserved)
  unlockedTiers: number[];                             // v1 preserved
  muted: boolean;                                      // v1 preserved
  selectedBiome: BiomeId;                              // Whitelisted; defaults to 'sunny'
  bestScoresByBiome: Partial<Record<BiomeId, number>>; // Whitelisted finite non-negative ints; defaults to {}
}
```
- **`sanitizeSaveData(raw)`:** Strictly whitelists `selectedBiome` against `BIOME_ORDER` (fallback `'sunny'`) and copies only valid `BiomeId` keys with finite non-negative integer scores into `bestScoresByBiome`. All existing v1 saves load cleanly with zero data loss.
- **`GameStorage`:** Keep existing `updateBestScore(score): boolean` signature intact so existing tests never break; add `getSelectedBiome()`, `setSelectedBiome(biome)`, `getBiomeBestScore(biome)`, and `updateBiomeBestScore(biome, score): boolean`.

---

## 4. `RenderState`, `HudSnapshot`, `DinoIconCanvas` & Audio Updates

- **`RenderDino`:** Add `special: SpecialKind`.
- **`RenderState`:** Add `biome: BiomeId`, `activeSpecial: SpecialKind`, `tremorTelegraphProgress: number` (`0..1`).
- **`HudSnapshot`:** Add `biome: BiomeId`, `biomeBestScore: number`, `isNewBiomeBest: boolean`, `activeSpecial: SpecialKind`, `nextSpecial: SpecialKind`.
- **`renderer.ts` & `DinoIconCanvas.tsx`:**
  - Per-biome backdrop, tank frame (stone/bamboo, frosted ice, mossy vines, glowing basalt), and subtle ambient particles (`snow` / `fireflies` / `embers`, skipped when `reducedMotion`).
  - Volcano tremor telegraph: glowing lava pulse along frame inner edge proportional to `tremorTelegraphProgress`.
  - **Rainbow Wildcard Egg:** Pastel rainbow swirl bands, animated sparkles, `?` shimmer emblem, cute eyes.
  - **Golden 2× Egg:** Shimmering gold halo + warm gold sheen over the Tier `1..4` dino + `2×` badge pill drawn with arcs/manual rounded-rect helper (**zero `ctx.roundRect()`**).
  - Extend `drawDinoIcon(ctx, tier, cx, cy, r, special = 'none')` and `DinoIconCanvas` (`special?: SpecialKind`) so the Next Nest preview and Pterodactyl carrier share identical artwork.
- **`audio.ts`:** Add `playRainbowMerge()`, `playGoldenMerge()`, and `playTremor()`, respecting `muted`.
- **UI & Guardrails:**
  - `TitleScreen.tsx`: Compact 4-pill Biome Selector (`🌴 Sunny`, `❄️ Glacier`, `🐸 Swamp`, `🌋 Volcano`) with tiny physics tags fitting cleanly on iPad (`1024×768`) & iPhone (`844×390`) with zero scroll/clipping.
  - `GameHUD.tsx`: Subtle biome pill in top bar + `special={hud.nextSpecial}` on `DinoIconCanvas`.
  - Zero new runtime deps, strict `<meta>` CSP, `no-referrer`, Safari 13+ / `es2019` target (`0` `ctx.roundRect()`, `0` CSS `inset:`, `100%`/`100vh`/`100dvh`), bump `public/sw.js` `CACHE_NAME` to `'dino-drop-v3'`.

---

## 5. Vitest Verification Plan (`tests/v2BiomesMystery.test.ts`)

1. **Biome Physics Configs:** All 4 biomes exist with exact physics parameters and apply `gravityScale`, `restitution`, `friction`, `frictionAir` to world & spawned bodies.
2. **Volcano Tremor Safety:** Telegraph activates at `15.5s..18s`, fires at `18s`, clamps velocities safely, never launches top-row dinos upward across `DANGER_LINE_Y`, and grants `600ms` grace buffer.
3. **Mystery Egg Merges:** Rainbow + Tier `1..10` → `tier + 1` (+ Sticker Book unlock); Rainbow + Tier `11` King T-Rex → `+250` Mini-Supernova keeping T-Rex alive; Rainbow + Rainbow → Tier `4..5`; Golden 2× stacks with combo multiplier and yields a normal next-tier dino.
4. **Spawn Cooldown & Pity:** Zero Mystery Eggs in opening 5 drops, never back-to-back, guaranteed within 16 drops under worst-case `rng = () => 0.99`.
5. **Storage Sanitization:** Legacy v1 JSON loads cleanly with `selectedBiome: 'sunny'` & `bestScoresByBiome: {}`; invalid biome IDs or negative/NaN scores are stripped.
