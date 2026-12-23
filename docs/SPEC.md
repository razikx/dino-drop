# Dino Drop — Complete Game Design & Build Plan

**Dino Drop** is a prehistoric, touch-first spin on *Suika Game* set inside a lush jungle volcano crater, designed specifically for iPad play across multiple age groups (from toddlers to older kids). Players drag a hovering Pterodactyl across the top of a bamboo-and-stone drop box, release to drop plump, bouncy dinosaurs, and merge matching pairs up an 11-tier prehistoric evolution chain—all the way from a tiny speckled egg to a crowned **King T-Rex**.

---

## 1. The 11-Tier Dinosaur Evolution Chain

To make circle physics feel accurate and satisfying, every dinosaur is drawn in a **chibi "plushie orb" silhouette** (tucked wings, curled tails, stubby legs) so the artwork closely hugs its circular hitbox. High-contrast color shifts between adjacent tiers ensure even a non-reading toddler can spot matches instantly.

| Tier | Creature | Visual & Color Identity | Radius (px)* | Merge Score | Spawnable? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Speckled Egg** | Cream shell with teal spots, tiny crack | 18 | 1 | Yes (Common) |
| **2** | **Baby Compy** | Bright mint green hatchling poking out | 24 | 3 | Yes (Common) |
| **3** | **Baby Pterodactyl** | Sky blue, round body with tucked wings | 31 | 6 | Yes (Common) |
| **4** | **Velociraptor** | Bright tangerine orange with dark stripes | 39 | 10 | Yes (Uncommon) |
| **5** | **Dilophosaurus** | Sunny yellow with a neon-lime frill | 48 | 15 | Yes (Rare) |
| **6** | **Ankylosaurus** | Warm amber-brown armored ball with cute club | 58 | 21 | Merge only |
| **7** | **Stegosaurus** | Royal purple with rounded pink back plates | 69 | 28 | Merge only |
| **8** | **Parasaurolophus** | Coral-magenta with a swooping horn crest | 81 | 36 | Merge only |
| **9** | **Triceratops** | Cobalt blue with a golden frill and three stubby horns | 94 | 45 | Merge only |
| **10** | **Brachiosaurus** | Deep emerald with its long neck curled playfully into a circle | 108 | 55 | Merge only |
| **11** | **King T-Rex** | Bold crimson-red with a tiny golden crown | 124 | 66 | Merge only |

*\*Radii assume a logical playfield container of `420 × 540` units, scaled automatically to fit any iPad screen.*

### Spawning & Endgame Rules
* **Drop Pool:** Only Tiers 1–5 spawn at the top. For the first 5 drops of a run, restrict spawns to Tiers 1–3 so the opening feels breezy and immediately rewards early merges.
* **The T-Rex Supernova:** Merging **two King T-Rexes** doesn't create a screen-filling Tier 12; instead, both erupt into a **Volcano Fireworks Celebration**, vanish to free half the board, and award **+500 bonus points**.

---

## 2. Screen-by-Screen Player Flow

### Screen 1: Title & Mode Select
* **Backdrop:** Illustrated jungle valley with softly swaying palm fronds and a smoking cartoon volcano in the background.
* **Big "PLAY" Unlock:** On first load, a single giant animated **PLAY** button unlocks iPad Safari's Web Audio engine immediately upon tap.
* **Two Visual Mode Cards (Zero Reading Required):**
  * **Hatchling Mode (Free Play):** Illustrated with a happy cracked egg. Slightly floatier gravity, zero Game Over wall—if the pile ever stays above the top line for 3 seconds, a friendly flock of Pterodactyls swoops in and carries away the smallest Tier 1–2 dinos in a shower of sparkles so play never stops.
  * **T-Rex Mode (Classic Challenge):** Illustrated with a crowned T-Rex. Standard gravity, 3-second danger countdown, combo multipliers, and persistent high-score tracking.
* **Dino Album Button:** A bright book icon in the corner that opens the **Dino Sticker Book**.

### Screen 2: In-Game iPad Layout & HUD
Because kids often use iPads propped horizontally in kickstand cases, **Landscape is the primary layout** with automatic fallback to Portrait:
* **Center Stage:** The drop box—a stone-and-bamboo crater wall with a soft translucent backing so every bright dino pops cleanly against it.
* **Left Panel (Evolution Ring):** A circular visual wheel showing silhouettes of Tiers 1–11. Undiscovered dinos stay shadowed until created, lighting up with a bounce the first time they appear.
* **Right Panel (Controls & Score):**
  * Current Score + Best Trophy badge at top.
  * **"Next" Nest:** A woven twig nest displaying the next queued dino.
  * **Three Big Tactile Toy Buttons** stacked vertically for easy thumb reach (minimum `72 × 72px` hit targets).
* **Top Bar:** Pause/Home icon and a prominent Mute/Sound button.

### Screen 3: Core Gameplay Loop
1. **Aiming:** Touch anywhere on or above the playfield and slide left or right. The overhead Pterodactyl glides smoothly along the top rail carrying the active dino. A soft vertical dotted guide line drops straight down from the dino's center so kids can line up shots even when their hand sits lower on the screen.
2. **Release to Drop:** Lifting the finger releases the dino.
3. **Anti-Double-Tap Cooldown:** Lock the next spawn for **0.45 seconds** after release so excited rapid tapping never accidentally dumps multiple dinos on top of each other.
4. **Collision & Merge:** When two matching dinos touch:
   * Both disappear and spawn the next tier at their exact midpoint.
   * A mild radial shockwave nudges neighboring dinos, encouraging satisfying chain reactions.
   * Rapid consecutive merges within `1.2 seconds` trigger a **Combo Multiplier** (`x2!`, `x3!`, `x4!`) with floating star pop-ups.

### Interactive "Make It Better" Power-Ups
* **Volcano Rumble (Shake):** Triggers a brief, controlled upward-and-sideways jolt to the physics container (plus a screen rumble) to shake loose wedged eggs. *3 charges per run in T-Rex Mode; 10-second cooldown in Hatchling Mode.*
* **Nest Swap (Hold):** Tap the "Next" nest to swap the active dino with the queued dino once per drop.
* **Tiny Meteor (Clear 1 Small Dino):** Earns 1 charge every 400 points. Tapping it highlights all Tier 1–3 dinos on the board with a glowing target ring; tapping one drops a cartoon meteor that poofs it away in rainbow smoke.

### Screen 4: End-of-Run Finale & Dino Sticker Book
* **Danger Line (T-Rex Mode):** A dashed vine stretched near the top of the box. If any *settled* dino touches or crosses it, the vine turns pulsing lava-red and displays a large circular **3… 2… 1** countdown directly above the offending dino. Dropping back below resets the timer cleanly.
* **Cheerful Finale:** When time expires, dinos pop sequentially from bottom to top into celebratory confetti before displaying the summary card: **Final Score**, **Best Score** (with a gold confetti burst if beaten), **Biggest Dino Hatched**, and two huge icon buttons (**Replay** and **Home**).
* **Dino Sticker Book (Meta-Progression):** Every time a player merges a new tier for the first time across *either* mode, it permanently unlocks in the Sticker Book. Tapping any unlocked dino makes it jump, squish, and play its custom silly roar or chirp.

---

## 3. Visual Polish, "Juice" & Synthesized Audio

* **Expressive, Living Dinos:**
  * Every dino blinks at random 2–5 second intervals.
  * When newly dropped, it flashes an excited wide-eyed `O` mouth until it lands.
  * When resting near the danger line, its eyes glance nervously upward with a tiny animated sweat drop.
* **Squash & Stretch:** Render each dino with a spring-interpolated visual scale (`scaleX`, `scaleY`) while keeping the underlying physics body a rigid circle. On merge, pop from `0.65` → `1.18` → `1.0` over `180ms` for a tactile jelly bounce.
* **Environmental Reactions:** Every Tier 7+ merge or `x3` combo causes the background volcano to puff a colorful smoke ring and lightly shakes the drop box frame.
* **Zero-Asset Synthesized Audio (Web Audio API):**
  * **Drop:** Soft downward pitch-bend sine "whoop."
  * **Collision Thud:** Low-pass filtered pop scaled by impact velocity, throttled to max 1 sound per `60ms` so jittering stacks never buzz.
  * **Merge Chime:** Playful marimba/pluck synth climbing a **C-major pentatonic scale** based on Tier + Combo count—chained merges automatically play a joyful melody.
  * **Tier 8+ Fanfare:** Short cheerful chord arpeggio + playful low-pitched synth "roar."

---

## 4. Physics Rules & Critical Edge Cases

Bake these rules in from day one to avoid common browser physics bugs:

* **Fixed-Timestep Physics Loop (Crucial for iPads):** Modern iPads run ProMotion displays at **120Hz**, while older devices run at **60Hz**. Never pass raw `requestAnimationFrame` delta time straight into `Matter.Engine.update()`. Use a fixed accumulator step (`1000 / 60 ms`) capped at `maxSubSteps = 2` so gravity and bounce behave identically on every screen.
* **Tuned Matter.js Defaults:**
  * Gravity: `{ x: 0, y: 1.4 }` (snappier than default `1.0`, feels punchy).
  * Restitution (bounciness): `0.22` (lively bounce without flying out of the box).
  * Friction: `0.09` (low enough that dinos roll smoothly into crevices instead of jamming).
  * Air Friction: `0.008` and Density: `0.002` (uniform density keeps large dinos heavy enough to push small eggs aside).
* **Double-Merge Guard:** When three identical dinos collide in the same physics frame, Matter.js fires multiple collision pairs. Track a `pendingRemoval = new Set<number>()` of body IDs per tick; if either body in a pair is already in the set, ignore the pair.
* **Thick Invisible Walls:** Make the static left, right, and floor physics walls `80px` thick behind the painted borders so high-pressure merges can never squeeze a small egg through the wall.
* **Spawn Grace Period:** Tag every dropped dino with `droppedAt` and `hasCollided = false`. Exclude it from danger-line detection until either `hasCollided === true` or `1.5 seconds` have passed, preventing false Game Overs as it drops past the top vine.

---

## 5. Architecture, iPad PWA Setup & Build Roadmap

### Recommended Tech Stack & File Layout
Use **Vite + React + TypeScript + Matter.js + HTML5 2D Canvas**. Keep the simulation loop completely outside React state so 60 FPS rendering never triggers React re-renders; React only handles the Title Screen, HUD overlays, Power-up buttons, Sticker Book, and Game Over modal.

```text
src/
├── game/
│   ├── config.ts        # 11 dino tiers, radii, colors, physics constants
│   ├── engine.ts        # Matter.js world, merge queue, combo & danger timers
│   ├── renderer.ts      # High-DPI Canvas drawing, chibi dino art, faces, particles
│   ├── audio.ts         # Web Audio synthesizer + Safari unlock manager
│   └── storage.ts       # localStorage high scores & Sticker Book unlocks
├── components/
│   ├── TitleScreen.tsx  # Play button + Hatchling / T-Rex visual cards
│   ├── GameHUD.tsx      # Score, Next Nest, Evolution Ring, Toy Buttons
│   ├── StickerBook.tsx  # Interactive soundboard gallery of unlocked dinos
│   └── GameOverModal.tsx
└── App.tsx
```

### iPad Native-Feel Checklist
* **PWA Manifest & Meta Tags:** Add `apple-mobile-web-app-capable="yes"`, `apple-mobile-web-app-status-bar-style="black-translucent"`, a custom Dino Drop home-screen icon (`180×180`), and a `manifest.json` with `display: "standalone"` so **Share → Add to Home Screen** launches fullscreen without Safari chrome.
* **Gesture Locking:** Apply `touch-action: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`, and `overscroll-behavior: none` to the root container so rapid tapping never zooms, highlights text, or bounces the viewport.
* **Unified Pointer Events:** Bind `pointerdown`, `pointermove`, and `pointerup` with `setPointerCapture` so dragging works identically with an iPad finger and a laptop trackpad during testing.
* **High-DPI Canvas Scaling:** Multiply canvas backing dimensions by `Math.min(window.devicePixelRatio, 2)` so vector dinos look razor-sharp on Retina screens without wasting GPU fill-rate.

### Phased Build Plan

| Milestone | Scope & Deliverable | "Done" Criteria |
| :--- | :--- | :--- |
| **M1: Playable Greybox** | Matter.js box, fixed-timestep loop, colored numbered circles, drag/drop guide line, merge queue, danger timer. | Feels genuinely fun to play for 5 minutes even as plain colored circles; zero double-merge or wall-clipping bugs. |
| **M2: Dino Art & Juice** | Custom vector/SVG chibi dino artwork for all 11 tiers, blinking/reactive faces, squash-and-stretch, merge particles, jungle backdrop. | Every tier is instantly recognizable at a glance; merges pop with confetti and floating scores. |
| **M3: Kid Modes, Toys & Audio** | Hatchling vs. T-Rex modes, Volcano Shake, Nest Swap, Tiny Meteor, Web Audio pentatonic chimes, Dino Sticker Book. | Both younger and older kids can play independently without hitting dead ends or needing help reading. |
| **M4: iPad PWA Polish & Ship** | Landscape/portrait responsive scaling, Safari gesture locks, ProMotion 120Hz verification, PWA icons, deploy & add to iPad Home Screen. | Launches fullscreen from the iPad Home Screen, audio fires on first tap, locked 60 FPS with 25+ dinos on screen. |