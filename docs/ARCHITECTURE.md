# Dino Drop — Technical Architecture Blueprint

Pragmatic, iPad-first technical blueprint for **Dino Drop** (`/workspace/code/dino-drop/`). Designed for straight-through M1–M4 delivery, zero React re-renders during 60 FPS gameplay, and smooth ProMotion 120Hz iPad Safari / Home Screen PWA execution.

---

## 1. Tech Stack & Project Layout

- **Stack:** Vite + React 19 + TypeScript (`strict: true`) + `matter-js` (`@types/matter-js`) + HTML5 2D Canvas + Web Audio API + `vite-plugin-pwa`.
- **Zero external art/audio dependencies:** All 11 chibi dinosaurs, animations, particles, and jungle crater visuals are drawn procedurally via Canvas 2D / reusable canvas-to-dataURL or SVG helpers; all SFX are synthesized via Web Audio API.
- **Deployment portability:** `vite.config.ts` sets `base: './'` so the same build runs cleanly on GitHub Pages (`/dino-drop/`), Cloudflare Pages, or Vercel.

```text
/workspace/code/dino-drop/
├── docs/
│   ├── SPEC.md
│   └── ARCHITECTURE.md
├── public/
│   ├── apple-touch-icon.png      # 180x180 iOS Home Screen icon
│   ├── pwa-192x192.png
│   └── pwa-512x512.png
├── src/
│   ├── game/
│   │   ├── config.ts             # 11 dino tiers, physics constants, logical coords, types
│   │   ├── engine.ts             # Matter.js world, fixed timestep, merges, power-ups, timers
│   │   ├── renderer.ts           # High-DPI Canvas 2D, chibi dino art, faces, particles, crater
│   │   ├── audio.ts              # Web Audio pentatonic synth, throttled thuds, Safari unlock
│   │   └── storage.ts            # Versioned localStorage for high scores & Sticker Book
│   ├── components/
│   │   ├── TitleScreen.tsx       # Big PLAY audio unlock + Hatchling / T-Rex mode cards
│   │   ├── GameHUD.tsx           # Score, Next Nest, Evolution Ring, 3 tactile Toy Buttons
│   │   ├── StickerBook.tsx       # Interactive soundboard gallery for all 11 tiers
│   │   └── GameOverModal.tsx     # Cheerful finale summary, best score celebration, Replay/Home
│   ├── App.tsx                   # Mounts canvas, holds GameEngine ref, bridges discrete HUD state
│   ├── index.css                 # Safari gesture locks, responsive Landscape/Portrait grid
│   └── main.tsx
├── index.html                    # iOS PWA meta tags & viewport lock
├── vite.config.ts                # base: './' + vite-plugin-pwa manifest & offline cache
├── tsconfig.json
└── package.json
```

---

## 2. Module Boundaries & TypeScript Contracts

### Strict Separation: Simulation vs. React UI
- `src/game/*` has **zero React imports**. `GameEngine` owns the `requestAnimationFrame` loop, Matter.js world, particle system, and `CanvasRenderer`.
- React **never** receives 60 FPS positions or physics ticks. `GameEngine` emits a lightweight `HudSnapshot` **only on discrete events** (score change, drop/next queue change, power-up state/cooldown change, danger state start/stop/second-tick, new tier unlock, phase change).

### Core Interfaces (`src/game/config.ts`)

```ts
export type GameMode = 'hatchling' | 'trex';
export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'FINALE' | 'GAME_OVER';
export type InputMode = 'AIMING' | 'TARGETING_METEOR';

export interface DinoTierConfig {
  tier: number;               // 1..11
  name: string;
  radius: number;             // Logical px (18..124)
  mergeScore: number;         // 1..66
  primaryColor: string;
  accentColor: string;
  spawnWeight: number;        // >0 for tiers 1..5, 0 for 6..11
}

export interface HudSnapshot {
  mode: GameMode;
  phase: GamePhase;
  inputMode: InputMode;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  highestTierThisRun: number;
  nextTier: number;
  activeTier: number;
  canSwap: boolean;
  rumbleCharges: number;      // T-Rex: 0..3; Hatchling: Infinity (-1 sentinel)
  rumbleCooldownSec: number;  // Rounded ceil seconds for UI badge (0 = ready)
  meteorCharges: number;
  hasMeteorTargets: boolean;  // True when >=1 Tier 1..3 dino exists on board
  unlockedTiers: number[];    // Persisted across modes
  dangerSecondsLeft: number | null; // 3 | 2 | 1 | null (T-Rex danger or Hatchling rescue)
  muted: boolean;
}
```

### Module Responsibilities

| Module | Owns | Exposes |
| :--- | :--- | :--- |
| `config.ts` | Logical geometry (`420 × 620` total canvas: `0..80` rail zone, `80..620` crater box of `420 × 540`), danger line (`y = 152`), 11-tier table, physics constants, spawn weights, shared types. | Pure constants and type definitions. |
| `engine.ts` | `Matter.Engine`, `Matter.World`, fixed-timestep accumulator, dino metadata map (`Map<number, DinoMeta>`), double-merge queue, combo/danger/rescue timers, power-up logic, particle/floating-text/volcano-FX queues, pointer coordinate mapping. | `start(mode)`, `pause()`, `resume()`, `restart()`, `goHome()`, `triggerRumble()`, `triggerSwap()`, `toggleMeteorMode()`, `onPointerDown/Move/Up/Cancel(lx, ly, id)`, `subscribeHud(cb)`, `destroy()`. |
| `renderer.ts` | High-DPI Canvas setup, ResizeObserver scaling, jungle crater frame, danger vine + countdown ring, Pterodactyl rail carrier, dotted guide line, procedural chibi dino drawing (all 11 tiers, blinking/reactive faces, squash-and-stretch), meteor/rescue/confetti/fireworks particles. | `resize(cssW, cssH)`, `render(state: RenderState)`, `drawDinoIcon(ctx, tier, cx, cy, r)` (reused by HUD Next Nest, Evolution Ring, and Sticker Book so artwork lives in one place). |
| `audio.ts` | Lazy `AudioContext` + Safari unlock on first gesture, mute state, C-major pentatonic merge synth, velocity-scaled collision thud (throttled to `1 / 60ms`), drop whoop, Tier 8+ fanfare, T-Rex Supernova fireworks, per-tier Sticker Book roars/chirps. | `unlock()`, `setMuted(bool)`, `playDrop()`, `playThud(speed)`, `playMerge(tier, combo)`, `playFanfare()`, `playSupernova()`, `playRumble()`, `playSwap()`, `playMeteor()`, `playRescue()`, `playDinoVoice(tier)`. |
| `storage.ts` | Safe `localStorage` read/write (`dino_drop_save_v1`) with `try/catch` fallback for Private Browsing. | `loadSave()`, `saveBestScore(score)`, `unlockTier(tier)`, `saveMuted(muted)`. |

### React HUD Bridge (`App.tsx`)
- `App.tsx` holds `engineRef = useRef<GameEngine | null>(null)` and `const [hud, setHud] = useState<HudSnapshot>(...)`.
- On mount: instantiates `GameEngine(canvas, audio, storage)`, subscribes `engine.subscribeHud(setHud)`, cleans up via `engine.destroy()` on unmount.
- UI components (`TitleScreen`, `GameHUD`, `StickerBook`, `GameOverModal`) are pure presentational components receiving `hud` and memoized action callbacks.

---

## 3. Physics Loop & Critical Edge Cases (`engine.ts`)

### Logical Coordinate Space
- **Total logical canvas:** `420 × 620`
  - **Rail zone (`y: 0..80`):** Hovering Pterodactyl glides at `y = 34`, holding active dino centered at `y = 58`.
  - **Playfield interior (`x: 0..420`, `y: 80..620`):** Matches spec's `420 × 540` container.
  - **Danger vine:** `DANGER_LINE_Y = 152` (`72px` below crater rim).
- **Thick Invisible Walls:** Static Matter.js bodies (`isStatic: true`, `friction: 0.09`, `restitution: 0.22`) of thickness `80px` placed flush outside the interior:
  - Left wall: center `(-40, 350)`, size `80 × 700` (extends above rim so rail drops never slip behind).
  - Right wall: center `(460, 350)`, size `80 × 700`.
  - Floor: center `(210, 660)`, size `580 × 80`.

### Fixed-Timestep Loop (ProMotion 120Hz Safe)
```ts
const FIXED_DT = 1000 / 60; // 16.6667ms
const MAX_FRAME_DT = 50;    // Prevent spiral of death after iPad app-switch
const MAX_SUB_STEPS = 2;

// Inside requestAnimationFrame(now):
const frameDt = Math.min(now - lastTime, MAX_FRAME_DT);
lastTime = now;
if (phase === 'PLAYING') {
  accumulator += frameDt;
  let steps = 0;
  while (accumulator >= FIXED_DT && steps < MAX_SUB_STEPS) {
    stepSimulation(FIXED_DT);
    accumulator -= FIXED_DT;
    steps++;
  }
  if (accumulator >= FIXED_DT) accumulator %= FIXED_DT;
}
stepVisuals(frameDt); // Particles, squash-stretch springs, blinks, finale pops
renderer.render(buildRenderState());
```
- **Tuned Physics Constants:**
  - Gravity: `{ x: 0, y: 1.4 }` (T-Rex Mode), `{ x: 0, y: 1.05 }` (Hatchling Mode — floatier).
  - Body options: `restitution: 0.22`, `friction: 0.09`, `frictionAir: 0.008`, `density: 0.002`.

### Double-Merge Guard & Merge Resolution
1. In `Matter.Events.on(matterEngine, 'collisionStart', ...)`:
   - Mark `meta.hasCollided = true` for any dino hitting a wall or another dino.
   - Trigger `audio.playThud(relativeSpeed)` if impact speed exceeds threshold (`> 1.8`).
   - If both bodies are dinos with `metaA.tier === metaB.tier`:
     - If `pendingRemoval.has(bodyA.id) || pendingRemoval.has(bodyB.id)` → **ignore**.
     - Otherwise add both IDs to `pendingRemoval` and push `{ bodyA, bodyB, tier }` to `mergeQueue`.
2. Immediately after `Matter.Engine.update(matterEngine, FIXED_DT)`:
   - Drain `mergeQueue`. Remove both bodies from `World` and `dinoMetaMap`.
   - Compute midpoint `mx = (a.x + b.x) / 2`, `my = (a.y + b.y) / 2`.
   - If `tier < 11`:
     - Spawn `nextTier = tier + 1` at `(clamp(mx, r + 2, 420 - r - 2), clamp(my, 80 + r, 620 - r - 2))`.
     - Attach squash-and-stretch spring (`0.65 → 1.18 → 1.0` over `180ms`).
     - Apply mild radial shockwave to neighbors within `r * 2.8` (impulse capped at `0.015 * neighbor.mass` so eggs nudge without launching out).
   - If `tier === 11`: trigger **T-Rex Supernova** (see Section 4).
   - Clear `pendingRemoval` at end of tick.

### Spawn Pool, Drop Cooldown & Danger Grace Period
- **Opening drops (drops 1–5):** Weighted random from Tiers 1–3 only.
- **Drops 6+:** Weighted random from Tiers 1–5 (`T1: 30, T2: 28, T3: 22, T4: 13, T5: 7`).
- **Anti-double-tap cooldown:** `DROP_COOLDOWN_MS = 450`. Releasing sets `dropLockedUntil = simTime + 450`; next dino appears on the Pterodactyl once unlocked.
- **Spawn grace period:** A dino is eligible for danger detection iff `(meta.hasCollided || simTime - meta.droppedAt >= 1500)` AND `(body.position.y - radius <= DANGER_LINE_Y)`.
- **Danger Timer (`3000ms`):**
  - Each fixed step, find the highest eligible dino crossing `DANGER_LINE_Y`.
  - If found: increment `dangerElapsedMs += FIXED_DT`; emit HUD update only when `Math.ceil((3000 - dangerElapsedMs) / 1000)` changes (`3 → 2 → 1`).
  - If none: reset `dangerElapsedMs = 0`, clear `offendingBodyId`.
  - At `dangerElapsedMs >= 3000`:
    - **T-Rex Mode:** Enter `FINALE` → freeze physics, pop dinos bottom-to-top every `70ms` into confetti, persist best score, then transition to `GAME_OVER`.
    - **Hatchling Mode:** Trigger **Pterodactyl Auto-Rescue** → select up to 5 smallest Tier 1–2 dinos (if none exist, pick the 3 smallest lowest-tier dinos so rescue never deadlocks), animate Pterodactyl flock swooping in over `900ms`, remove those bodies with sparkle bursts, reset `dangerElapsedMs = 0`, resume seamlessly.

---

## 4. State Machines: Power-Ups, Combos, Supernova & Sticker Book

### Power-Ups
1. **Volcano Rumble (Shake)**
   - **Availability:** T-Rex Mode = `3` charges/run (`1.5s` anti-spam lock); Hatchling Mode = infinite charges (`10s` cooldown).
   - **Execution:** `450ms` screen/crater rumble; applies controlled upward (`vy: -4.2 to -6.0`) and alternating lateral (`vx: ±2.5`) velocity nudge to all dynamic bodies, clamped to max speed `9.0` so nothing flies out of the box.
2. **Nest Swap (Hold)**
   - **State:** `swappedThisDrop: boolean` (resets to `false` when the next active dino mounts the Pterodactyl).
   - **Execution:** Allowed when `phase === 'PLAYING' && inputMode === 'AIMING' && !dropLocked && !swappedThisDrop`. Swaps `activeTier` ↔ `nextTier`, sets `swappedThisDrop = true`, plays swap chime.
3. **Tiny Meteor (Clear 1 Small Dino)**
   - **Earning:** `+1` charge every `400` points (`while (score >= nextMeteorThreshold) { meteorCharges++; nextMeteorThreshold += 400; }`).
   - **State machine:** `AIMING → TARGETING_METEOR → (tap valid Tier 1..3 dino) → meteor FX (320ms) + body removal + rainbow smoke → AIMING`.
   - **Hit-testing:** Generous `radius + 14` logical px hit radius for kid fingers; picking the closest Tier 1–3 dino within range. Tapping the Meteor button again or empty space cancels back to `AIMING` without consuming a charge.

### Combo System & Environmental Juice
- `COMBO_WINDOW_MS = 1200`.
- On merge: `comboCount = (simTime - lastMergeAt <= 1200) ? comboCount + 1 : 1`; `lastMergeAt = simTime`.
- Points added: `tierConfig.mergeScore * comboCount`.
- Floating score text + star badge (`x2!`, `x3!`, `x4!`) spawned at merge midpoint.
- Audio: `audio.playMerge(newTier, comboCount)` climbs a C-major pentatonic scale (`C4..C6`).
- Volcano reaction: any merge producing **Tier 7+** or **`comboCount >= 3`** emits a colorful volcano smoke ring + subtle `200ms` box frame shake. Tier 8+ also triggers a cheerful chord arpeggio + playful synth roar.

### T-Rex Supernova (Tier 11 + Tier 11)
- Removes both King T-Rex bodies (never spawns Tier 12).
- Awards `+500` bonus points.
- Triggers `900ms` **Volcano Fireworks Celebration** (multi-burst golden/crimson confetti + fireworks + celebration chime) and a gentle outward ripple to nearby dinos.

### Sticker Book & Persistence (`storage.ts`)
- Key: `dino_drop_save_v1`
- Schema:
  ```ts
  interface SaveData {
    version: 1;
    bestScoreTRex: number;
    unlockedTiers: number[]; // Unique sorted tier numbers 1..11
    muted: boolean;
  }
  ```
- Any tier created in either mode (spawned or merged) calls `storage.unlockTier(tier)` immediately and triggers a subtle bounce on the Left Panel Evolution Ring.
- Opening the Sticker Book pauses active gameplay if opened mid-run; tapping an unlocked dino triggers a spring squish/jump and plays `audio.playDinoVoice(tier)`.

---

## 5. iPad Canvas, Pointer Events, Safari Locks & PWA Setup

### High-DPI Canvas Scaling (`renderer.ts`)
- `ResizeObserver` watches the center playfield wrapper, computing the largest `420:620` CSS rectangle (`cssW × cssH`) that fits inside it.
- `dpr = Math.min(window.devicePixelRatio || 1, 2)` (crisp Retina vectors without 3x GPU fill-rate waste).
- Backing store: `canvas.width = Math.round(cssW * dpr)`, `canvas.height = Math.round(cssH * dpr)`.
- Every frame sets `ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0)` where `scale = cssW / 420`, keeping all rendering in clean logical `420 × 620` coordinates.

### Unified Pointer Events
- Bind `pointerdown`, `pointermove`, `pointerup`, `pointercancel` on the `<canvas>`.
- Track a single `activePointerId: number | null` so resting palms or second fingers on iPad never hijack aiming.
- Call `canvas.setPointerCapture(e.pointerId)` on `pointerdown` so dragging outside the canvas edge still tracks smoothly and releases cleanly on `pointerup`.
- Map `clientX, clientY` via `canvas.getBoundingClientRect()` to logical `(lx, ly)`. Clamp aim `x` to `[activeRadius + 4, 420 - activeRadius - 4]`.

### Responsive Layout & Safari Gesture Locks (`index.css` + `index.html`)
- **Primary Landscape (`min-aspect-ratio: 1/1`):** 3-column grid filling `100dvh` with `env(safe-area-inset-*)`:
  - Left: Evolution Ring (Tiers 1–11 silhouettes).
  - Center: Playfield Canvas.
  - Right: Score + Best Trophy, Next Nest, and 3 vertically stacked Toy Buttons (`min-width: 76px; min-height: 76px`).
- **Portrait Fallback:** Compact top bar (Score, Next Nest, Pause/Mute), Center Playfield Canvas, and bottom row with the 3 Toy Buttons (`≥72 × 72px`) + compact Evolution Ring toggle/strip.
- **Gesture locks on `html, body, #root, canvas`:**
  ```css
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  overscroll-behavior: none;
  ```
- **iOS PWA `<head>` tags (`index.html`):**
  ```html
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Dino Drop" />
  <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
  ```
- **Vite PWA (`vite.config.ts`):** `VitePWA({ registerType: 'autoUpdate', manifest: { name: 'Dino Drop', short_name: 'Dino Drop', display: 'standalone', background_color: '#1b3b2b', theme_color: '#1b3b2b', icons: [...] } })`.

---

## 6. Team Standards & Handoff Checklist

- **Code hygiene:** Everything lives cleanly inside `/workspace/code/dino-drop/` with zero stray files. Strict TypeScript (`noUnusedLocals`, `noUnusedParameters`), zero `any`.
- **Lean comments:** Comment only non-obvious invariants (fixed-timestep cap, double-merge `pendingRemoval` set, `80px` wall offset, Safari audio unlock). Let clear naming carry the rest.
- **M1–M4 Verification Gates:**
  - **M1:** 120Hz-safe fixed timestep, zero double-merges under 3-way simultaneous collisions, zero wall clipping, 0.45s drop lock, 1.5s/collision danger grace period.
  - **M2:** All 11 chibi dino tiers distinct at a glance, shared `drawDinoIcon` helper across Canvas + HUD + Sticker Book, blinks/expressions, squash-and-stretch, merge particles, volcano reactions.
  - **M3:** Hatchling auto-rescue vs. T-Rex danger countdown + cheerful finale, Volcano Rumble, Nest Swap, Tiny Meteor targeting, throttled Web Audio + pentatonic chimes, persisted Sticker Book.
  - **M4:** Landscape + Portrait iPad layouts, Safari gesture locks, `dpr <= 2` crispness, PWA manifest + `apple-touch-icon.png` + offline service worker, production build (`npm run build`) clean with zero warnings/errors.
