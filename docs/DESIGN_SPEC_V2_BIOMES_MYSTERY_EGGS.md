# Dino Drop v2 — Physics Biomes & Mystery Eggs UI/UX Design Spec

**Applies To:** `/workspace/code/dino-drop/` (`TitleScreen.tsx`, `GameHUD.tsx`, `DinoIconCanvas.tsx`, `renderer.ts`, `index.css`)  
**Strict Safari 13+ & PWA Guardrails:**
- Fullscreen height cascade everywhere: `height: 100%; height: 100vh; height: 100dvh;` (fallbacks always before `dvh`).
- **Zero CSS `inset:` shorthands** — always explicit `top / right / bottom / left`.
- **Zero `ctx.roundRect()`** and **zero `ctx.createConicGradient()`** (use `arc` / `moveTo` / `lineTo` / `quadraticCurveTo` helpers for full Safari 13+ support).
- Keep `<canvas>` **transparent by default** (`background: transparent`), letting `.game-bg-gradient` / biome backdrop show through cleanly.

---

## 1. Title Screen Biome Selector (`.biome-selector`)

Placed directly above `.mode-cards` inside `.title-content` (and visible immediately once the mode cards appear) so Leo can pick a biome with one tap before choosing **Hatchling** or **T-Rex**. All 4 biomes are unlocked from Day 1.

### 1.1 4-Pill Structure & Biome Tokens
| Biome ID | Label | Tiny Physics Tag | Active Fill / Border | Text Color |
| :--- | :--- | :--- | :--- | :--- |
| `sunny` | `🌴 Sunny` | `Classic` | `#FEF3C7` / `#F59E0B` | `#78350F` |
| `glacier` | `❄️ Glacier` | `Slippery` | `#E0F2FE` / `#0284C7` | `#0C4A6E` |
| `swamp` | `🐸 Swamp` | `Bouncy` | `#ECFCCB` / `#65A30D` | `#365314` |
| `volcano` | `🌋 Volcano` | `Tremors` | `#FEE2E2` / `#DC2626` | `#7F1D1D` |

* **Pill Anatomy (`.biome-pill`):**
  * Top line: Emoji + Biome Name (`font-weight: 800`, `13–15px`).
  * Second line: Tiny physics tag (`Classic` / `Slippery` / `Bouncy` / `Tremors`, `10–11px`, `opacity: 0.85`).
  * Optional Per-Biome Best micro-badge (only shown when `bestScoresByBiome[id] > 0`): compact gold pill `🏆 1,420` (`tabular-nums`, `10px`, `#92400E` on `#FEF08A`).
  * **Selected State:** Biome accent fill + `3px solid` biome border + `0 4px 0` 3D lip + `transform: translateY(-2px)`.
  * **Unselected State:** Warm translucent parchment (`rgba(255, 251, 235, 0.82)`), `2px solid rgba(120, 53, 15, 0.35)`.
  * **Live Title Backdrop Tint:** Selecting a biome subtly tints `.title-screen` (via `data-biome="sunny|glacier|swamp|volcano"`) so the sky feels immediately responsive.

### 1.2 Zero-Clipping Responsive Layout (iPad & iPhone)
* **iPad (`1024 × 768`):** `display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; max-width: 560px; width: 100%;` — pills `min-height: 58px`. Fits generously between `.wordmark-row` and `.mode-cards`.
* **iPhone Landscape (`844 × 390`, `@media (max-height: 500px)`):**
  * Compact `.wordmark` (`font-size: 30px`, side dinos `44px`), tighten `.title-content` `gap: 8px`.
  * `.biome-selector` stays a single crisp 4-column row (`gap: 6px`, `max-width: 520px`, pill `min-height: 44px`, `padding: 4px 6px`).
  * `.mode-card` scales down (`padding: 10px 14px`, dino art `76px`) so **Wordmark + 4 Biome Pills + 2 Mode Cards** fit cleanly inside `390px` height with **zero vertical scroll and zero clipping**.
* **iPhone Portrait (`390 × 844`, `@media (max-width: 480px)`):**
  * `grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;` (`2 × 2` chunky touch grid, `min-height: 52px`) above the side-by-side `.mode-cards`.

---

## 2. 4 Tank Visual Themes (`renderer.ts` + `.game-bg-gradient`)

Each biome themes both the outer `.game-bg-gradient[data-biome="..."]` CSS sky and the Canvas 2D tank walls, floor, inner backdrop tint, and lightweight ambient particles (capped at `<= 22` particles for locked 60 FPS on iPad/iPhone):

| Biome | Outer Sky Gradient (`.game-bg-gradient`) | Tank Frame & Floor (`renderer.ts`) | Ambient Particles (`<= 22`) |
| :--- | :--- | :--- | :--- |
| **`sunny`** | `#1E88E5` → `#4FC3F7` → `#FEF08A` | Warm stone & bamboo crater frame (`#8D6E63` wall, `#D7CCC8` bevel, `#689F38` bamboo lashings), warm cream-sand inner tint `rgba(255, 251, 235, 0.14)`. | None (preserves clean v1 baseline). |
| **`glacier`** | `#0C4A6E` → `#38BDF8` → `#E0F2FE` | Frosted ice-crystal walls (`#0284C7` outer, `#7DD3FC` body, `#E0F2FE` diagonal crystalline facets & specular highlights), gleaming glossy ice floor strip (`rgba(224, 242, 254, 0.55)`). | `20` slow-drifting snow specks (`#FFFFFF`, `r: 1.5–3px`, `alpha: 0.45–0.8`, gentle horizontal sine drift). |
| **`swamp`** | `#052E16` → `#166534` → `#A3E635` | Mossy wood & vine tank frame (`#365314` bark, `#65A30D` rounded moss cushions along top & corners, `#84CC16` diagonal vine wraps), springy lily-pad green floor rim (`#4D7C0F`). | `16` softly bobbing fireflies (`#BEF264` core + `#ECFCCB` halo, slow alpha breathe `0.25 → 0.85`). |
| **`volcano`** | `#450A0A` → `#9A3412` → `#FDBA74` | Dark basalt rock walls (`#292524` base, `#44403C` chiseled bevel) laced with glowing hairline magma cracks (`#EA580C` idle), warm charred-slate floor with subtle ember glow. | `18` slowly rising ember sparks (`#FB923C` / `#FDE047`, `r: 1.5–2.8px`, fade out near top rim). |

### 2.1 Volcano Pit `2.5s` Tremor Telegraph (`renderer.ts`)
During the final `2.5s` countdown before each `18s` mini-tremor:
* **Magma Frame Glow:** Basalt magma cracks intensify smoothly (`4Hz` pulse) from `#EA580C` → `#FEF08A` with an outer `rgba(251, 146, 60, 0.55)` rim bloom along the left, right, and bottom walls.
* **Micro-Rattle:** Gentle `±2.5px` horizontal/vertical tank-frame oscillation ramping up in the final `1.0s` before the upward nudge fires.
* **Top-Rim Callout Pill:** Compact floating badge centered just above the tank rim: **`🌋 TREMOR!`** (`#FEF08A` text on `#991B1B` pill with `#F97316` border).
* **`prefers-reduced-motion: reduce`:** Disable frame rattle and rapid pulsing completely; show a calm steady `#F97316` border glow and static **`🌋 TREMOR!`** pill instead.

---

## 3. Mystery Egg Visuals & Feedback

### 3.1 Rainbow Wildcard Egg (`rainbow`, radius `22px`)
* **Canvas 2D Rendering (`drawMysteryEgg` — 100% Safari 13+ safe):**
  * Clip to egg circle (`r = 22`), draw **6 rotating pastel rainbow wedges** (`#FDA4AF`, `#FDBA74`, `#FDE047`, `#86EFAC`, `#93C5FD`, `#D8B4FE`) using standard `ctx.arc` + `ctx.lineTo(0, 0)` slices rotating at `0.9 rad/s` (static under `prefers-reduced-motion`).
  * Add a crisp `#FFFFFF` curved top-left specular crescent (`alpha: 0.65`), `2.5px` `#FFFFFF` inner rim + `2px` `#7C3AED` outer contour so it pops against every biome.
  * Center emblem: Bold white **`★`** (or **`?`**) with `#581C87` stroke, plus 3 tiny 4-point white sparkles orbiting just outside the rim.
* **Dropper & Next Preview (`DinoIconCanvas`):**
  * Both the Pterodactyl claws and the HUD **Next** button render the Rainbow Wildcard Egg with a soft iridescent outer ring (`#C084FC`) and tiny `★` tag so it's unmistakable at `42px`.
* **Merge Feedback:**
  * Expanding pastel rainbow shockwave ring + `18` multicolor star confetti particles + floating bold callout **`🌈 WILDCARD MERGE!`** (or **`🌟 SUPER NOVA +250!`** when merging into King T-Rex Tier 11, keeping King T-Rex alive!).

### 3.2 Golden 2× Egg (`golden`, Tier `1..4` Dino with `isGolden: true`)
* **Canvas 2D Rendering:**
  * Renders the normal Tier `1..4` dino body with a warm gold shimmer glaze (`rgba(250, 204, 21, 0.32)` + animated diagonal `#FEF9C3` specular band sweeping every `1.8s`).
  * Surrounded by a pulsing `3px` golden aura (`#FACC15` stroke + `rgba(254, 240, 138, 0.45)` outer halo).
  * Crisp **`2×`** micro-badge (`#78350F` bold `11px` text inside a `#FACC15` rounded pill with `#FFFBEB` `1.5px` rim) pinned at the top-right edge of the dino — shown consistently on the **Pterodactyl dropper**, **inside the tank**, and inside the **Next** HUD button.
* **Merge Feedback:**
  * Radiant golden double-ring burst + `20` gold star/coin particles + bold floating banner **`✨ 2× GOLDEN MERGE!`** (`#FEF08A` fill, `#92400E` `4px` outline, slight pop-in spring).

---

## 4. In-Game HUD Biome Pill & CSS Hygiene

* **`.biome-hud-pill` (`GameHUD.tsx`):**
  * Compact read-only pill displaying the active biome icon + short name (`🌴 Sunny`, `❄️ Glacier`, `🐸 Swamp`, `🌋 Volcano`) styled with that biome's accent border (`2px solid`) and `#FFFBEB` parchment fill (`font-size: 12px`, `font-weight: 800`, `padding: 4px 10px`, `border-radius: 999px`, `pointer-events: none`).
  * **Landscape Placement:** Tucked cleanly beside the top-left Pause button inside `.top-bar` (`gap: 8px`) — zero overlap with the tank or Pterodactyl rail.
  * **Portrait Placement:** Compact icon+short-name chip integrated neatly into `.portrait-top-center` alongside `.portrait-score-pill` (collapsing to emoji-only on `< 360px` screens so Score and Next Swap never crowd).
* **Safari 13+ CSS Hygiene Verification:**
  * All new overlays/containers declare `height: 100%; height: 100vh; height: 100dvh;` in exact order.
  * Zero `inset:` shorthands in `index.css`; explicit `top/right/bottom/left` everywhere.
  * Respect `env(safe-area-inset-*)` on all edges and `@media (prefers-reduced-motion: reduce)` for shimmer, tremor rattle, and rainbow spin.
