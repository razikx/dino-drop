# Dino Drop v2 — Product Spec: Physics Biomes & Mystery Eggs

## 1. Goal & Scope
Add **Physics Biomes** (4 playable themed tanks with distinct physics feel) and **Mystery Eggs** (2 rare surprise drops mid-run: Rainbow Wildcard Egg & Golden 2× Egg) to **Dino Drop** (`/workspace/code/dino-drop/`), keeping the pick-up-and-play charm, clean iPad touch ergonomics, and zero UI bloat.

## 2. Feature 1 — Physics Biomes (4 Playable Tanks)
Players choose a Biome right on the Title Screen (clean, zero-clutter pill strip above or below the Hatchling / T-Rex mode cards; all 4 biomes are **immediately playable** for Leo so there's zero frustration, and the selected biome persists in `localStorage`!).

1. **Sunny Nest (`sunny`) — Classic (Default)**
   - **Physics:** Exact v1 baseline (`gravityScale: 1.0`, `restitution: 0.22`, `friction: 0.09`, `frictionAir: 0.008`).
   - **Visual:** Warm stone/bamboo frame, sunlit jungle sky & smoking cartoon volcano.
2. **Slippery Glacier (`glacier`) — Ice Slide**
   - **Physics:** Low friction (`friction: 0.015`, `frictionAir: 0.004`, `restitution: 0.25`, `gravityScale: 1.05`) — dinos glide and slide into tight gaps for slick trick-shot merges!
   - **Visual:** Frosted ice-crystal tank frame, pale arctic sky, falling gentle snow particles, shimmering ice floor.
3. **Bouncy Swamp (`swamp`) — Springy Bounce**
   - **Physics:** High bounce (`restitution: 0.56`, `friction: 0.11`, `frictionAir: 0.009`, `gravityScale: 0.96`) — dinos boing off walls and each other for playful ricochet merges!
   - **Visual:** Mossy lily-pad & vine tank frame, misty emerald swamp palette, floating fireflies/bubbles.
4. **Volcano Pit (`volcano`) — Magma Tremors**
   - **Physics:** Slightly heavier gravity (`gravityScale: 1.12`, `restitution: 0.24`, `friction: 0.10`, `frictionAir: 0.008`) + **Periodic Mini-Tremor** every `18s` (with a `2.5s` visual lava-glow & gentle rattle telegraph before a small upward/sideways nudge that shakes settled dinos without being unfair or triggering instant game-over).
   - **Visual:** Basalt & glowing magma-crack frame, warm sunset/ember backdrop, rising ember sparks.

**Per-Biome Best Scores:**
- Keep `bestScoreTRex` (global best across all biomes, backward-compatible with v1!) AND add optional per-biome bests (`bestScoresByBiome?: Partial<Record<BiomeId, number>>`) in `dino-drop:v1:save` so beating your Glacier or Volcano record feels rewarding too, while preserving every existing v1 score and unlocked Sticker Book dino!

## 3. Feature 2 — Mystery Eggs (Rare Mid-Run Surprises)
Starting after the opening 5 drops (`dropCount >= 6`), each new spawned egg has a small chance (`~8%`, with a **pity/cooldown guard**: never two Mystery Eggs back-to-back, and guaranteed at least 1 every 16 drops) of being a **Mystery Egg**:

1. **Rainbow Wildcard Egg (`rainbow`)**
   - **Radius:** `22px` (easy to thread into tight spots), swirling pastel-rainbow shell with animated sparkles & a `?` / star shimmer.
   - **Rule:** When it touches **any** regular Dino (Tier `1..10`), it **immediately merges** with that Dino into `tier + 1` (awarding the normal `tier + 1` merge score + combo credit + rainbow burst confetti & chime!).
   - **Edge cases:**
     - If it touches a **King T-Rex (Tier 11)**, it triggers a **Mini-Supernova** (`+250` bonus points + clears the Rainbow Egg + confetti burst, keeping King T-Rex alive — or pops both? Keep King T-Rex alive so Leo never accidentally deletes his prized T-Rex!).
     - If two Rainbow Eggs touch each other (e.g. via Swap/rare overlap), they merge into a random Tier 4–5 Dino with rainbow fireworks.
     - Works cleanly with **Swap** (player can hold a Rainbow Egg in the Next slot for the perfect moment!).
     - Does **not** unlock a new Sticker Book tier by itself, though the resulting `tier + 1` dino DOES unlock in the Sticker Book as usual.
2. **Golden 2× Egg (`golden`)**
   - **Radius:** `24px` (same as Tier 2 Baby Compy, or carries a normal Tier `1..4` dino inside a shimmering gold aura with a `2×` badge!).
   - **Rule (Cleanest & Most Intuitive):** A **Golden 2× Egg** is a normal Tier `1..4` dino coated in sparkling gold (`isGolden: true`) with a glowing gold halo & floating `2×` sparkle!
     - When it merges with a matching tier (or a Rainbow Wildcard Egg), that merge awards **2× points** (stacking with combo multipliers!) and pops a bold **`2× GOLDEN MERGE!`** banner + golden coin/star shower + celebratory chord.
     - Even better: the resulting merged dino stays normal (1-time 2× burst) so score inflation stays balanced and fair.

## 4. HUD, Audio & Accessibility
- **Title Screen:** Compact 4-pill **Biome Selector** (`🌴 Sunny`, `❄️ Glacier`, `🐸 Swamp`, `🌋 Volcano`) with tiny physics tag (`Classic` / `Slippery` / `Bouncy` / `Tremors`) — fits comfortably above/below the mode cards on both iPad (`1024×768`) and iPhone (`844×390` landscape & portrait) with zero scroll or clipping.
- **In-Game HUD:** Subtle biome pill in the top bar (e.g. `❄️ Glacier`), plus a subtle lava-pulse telegraph on the frame when Volcano Pit's mini-tremor is `2.5s` away. When the active or next piece is a Rainbow Wildcard or Golden 2× Egg, show its unmistakable rainbow/gold icon in the **Next** preview & Pterodactyl dropper!
- **Audio:** Procedural Web Audio chimes for Rainbow Wildcard merge, Golden 2× merge, and Volcano mini-tremor rumble (respecting Mute & `prefers-reduced-motion`).

## 5. Non-Negotiable Technical & Security Guardrails
- **Zero new runtime dependencies** (keep existing `package.json` runtime deps only; no external CDNs, fonts, or network calls).
- **Strict `<meta>` CSP, `no-referrer`, `./boot-guard.js`, `ErrorBoundary`, and Safari 13+ / `es2019` target** preserved (`0` `ctx.roundRect()`, `0` CSS `inset:`, `100%`/`100vh`/`100dvh`).
- **Backward-compatible `dino-drop:v1:save`** (`storage.ts`): strict whitelisting for `selectedBiome` (`'sunny' | 'glacier' | 'swamp' | 'volcano'`) and `bestScoresByBiome`, preserving all v1 fields (`bestScoreTRex`, `unlockedTiers`, `muted`) with zero PII.
- **Service Worker:** Bump `public/sw.js` `CACHE_NAME` from `dino-drop-v2` to `dino-drop-v3`.
- **Tests:** Add deterministic Vitest tests covering all 4 biome physics configs, Volcano tremor timing/safety, Rainbow Wildcard merges (Tier 1..10 + Tier 11 T-Rex safety), Golden 2× merge scoring, spawn pity/no-back-to-back rule, and v1→v2 storage sanitization.
