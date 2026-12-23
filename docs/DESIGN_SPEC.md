# Dino Drop — UI/UX & Visual Design Spec

**Target Platform:** iPad Safari & Home Screen PWA (Landscape primary, Portrait fallback)  
**Audience:** Ages 3–10 (zero-reading-required visual cues, tactile toy affordances)  
**Aesthetic Direction:** Tactile prehistoric toybox—plushie vector silhouettes, warm sunlit jungle volcano atmosphere, chunky wooden/stone HUD chrome, and crisp Retina-sharp 2D Canvas rendering.

---

## 1. Design Tokens & Color Palette

### 1.1 Environment & Playfield Chrome

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--sky-top` | `#1E88E5` | Upper jungle sky gradient stop |
| `--sky-mid` | `#4FC3F7` | Mid sky gradient stop |
| `--sky-horizon` | `#FEF08A` | Warm sunlit horizon glow behind volcano |
| `--volcano-body` | `#4A3B47` | Distant cartoon volcano silhouette |
| `--volcano-shadow` | `#342833` | Shaded volcano slope |
| `--volcano-lava` | `#FF6D00` | Crater rim glow & eruption highlights |
| `--jungle-far` | `#1B5E20` | Background jungle ridge |
| `--jungle-mid` | `#2E7D32` | Midground palm fronds & ferns |
| `--jungle-near` | `#43A047` | Foreground swaying leaves |
| `--crater-bg` | `rgba(255, 251, 235, 0.84)` | Translucent warm-cream playfield backing (maximizes dino contrast) |
| `--crater-bg-grid` | `rgba(180, 145, 95, 0.12)` | Subtle vertical aim tint / texture |
| `--stone-base` | `#64748B` | Outer stone crater wall fill |
| `--stone-dark` | `#334155` | Stone bevel shadow & outer outline (`3px`) |
| `--stone-highlight` | `#94A3B8` | Top-left carved stone edge highlight |
| `--bamboo-base` | `#D97706` | Inner bamboo trim frame |
| `--bamboo-light` | `#FBBF24` | Bamboo segment highlight |
| `--bamboo-node` | `#92400E` | Bamboo joint ring & shadow |
| `--vine-calm` | `#22C55E` | Danger line dashed vine (safe state, 65% opacity) |
| `--vine-danger` | `#EF4444` | Danger line pulsing lava-red state |
| `--vine-danger-glow` | `rgba(239, 68, 68, 0.55)` | Outer glow halo during 3–2–1 countdown |
| `--guide-line` | `rgba(255, 255, 255, 0.75)` | Vertical aim guide dots (`4px` dot, `10px` pitch, dark stroke `rgba(15,23,42,0.3)`) |
| `--hud-wood` | `#78350F` | HUD panel outer frame |
| `--hud-parchment` | `#FFFBEB` | HUD card interior & Sticker Book page |
| `--hud-text-dark` | `#1C1917` | Primary numerals & labels (WCAG AAA on parchment) |
| `--hud-text-muted` | `#78716C` | Secondary captions |
| `--gold-accent` | `#F59E0B` | Best score trophy, crown accents, unlock stars |

### 1.2 The 11 Chibi "Plushie Orb" Dino Tiers

Every dino is drawn inside a circular hitbox of radius `r` with a **consistent `max(2.5, r * 0.055)px` dark tinted outline**, a soft top-left specular highlight (`rgba(255,255,255,0.32)`), a curved bottom belly/crescent shadow, and rosy cheek blushes. Adjacent tiers alternate hue family and luminance so every tier is unmistakable at a glance (including for color-vision-deficient players via distinct silhouettes).

| Tier | Creature | `r` (px) | Primary Body | Belly / Highlight | Outline / Shadow | Accent / Pattern | Silhouette & Feature Cues (Drawn Within/Hugging `r`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Speckled Egg** | `18` | `#FFF8E7` (Warm Cream) | `#FFFFFF` | `#8D7B68` | `#14B8A6` (Teal spots) | Slightly oval-orb egg; 3–4 teal organic spots; tiny dark zigzag crack at top-right. |
| **2** | **Baby Compy** | `24` | `#34D399` (Mint Green) | `#A7F3D0` | `#065F46` | `#FFF8E7` (Eggshell diaper) | Plump mint hatchling peeking out of a jagged cream bottom eggshell rim; tiny tuft on head. |
| **3** | **Baby Pterodactyl** | `31` | `#38BDF8` (Sky Blue) | `#E0F2FE` | `#0369A1` | `#FDE047` (Little beak) | Round sky-blue orb; two small curved wing-flaps tucked flush on sides; pointed mini head crest + tiny yellow beak. |
| **4** | **Velociraptor** | `39` | `#FB923C` (Tangerine) | `#FFEDD5` | `#9A3412` | `#7C2D12` (Tiger stripes) | Bright orange orb; 3 curved dark-brown tiger stripes along top/back; 2 tiny white fang nubs + cheeky feather tuft. |
| **5** | **Dilophosaurus** | `48` | `#FACC15` (Sunny Yellow) | `#FEF9C3` | `#854D0E` | `#84CC16` (Neon-lime frill) | Yellow orb framed by two scalloped neon-lime ear-frills hugging left/right sides (`+8%` visual overhang, non-colliding); twin mini head crests. |
| **6** | **Ankylosaurus** | `58` | `#B45309` (Amber-Brown) | `#FDE68A` | `#451A03` | `#F59E0B` / `#FEF3C7` (Studs) | Armored warm-brown orb; 5 rounded cream armor bumps crowning the top arc; cute stubby club tail curled cleanly inside the lower-right silhouette. |
| **7** | **Stegosaurus** | `69` | `#6D28D9` (Royal Purple) | `#DDD6FE` | `#3B0764` | `#F472B6` (Pink plates) | Deep purple orb; 5 rounded diamond-shaped pink back plates arrayed around the upper rim like a halo; soft lavender belly. |
| **8** | **Parasaurolophus** | `81` | `#F43F80` (Coral-Magenta) | `#FFE4E6` | `#881337` | `#FDA4AF` (Stripe crest) | Warm coral-pink orb; signature smooth backward-swooping horn crest curving tightly along top-right contour; cream stripe on crest. |
| **9** | **Triceratops** | `94` | `#2563EB` (Cobalt Blue) | `#BFDBFE` | `#1E3A8A` | `#FBBF24` (Gold frill) & `#FFFBEB` (Horns) | Bold cobalt orb; scalloped golden neck-frill framing top arc; 3 chubby ivory horns (2 brow, 1 nose) with soft shading. |
| **10** | **Brachiosaurus** | `108` | `#059669` (Deep Emerald) | `#A7F3D0` | `#064E3B` | `#34D399` (Soft spots) | Lush emerald orb; playful long neck curled clockwise around the outer circumference with gentle head resting near top-center; lighter emerald leaf-spots. |
| **11** | **King T-Rex** | `124` | `#DC2626` (Bold Crimson) | `#FECACA` | `#7F1D1D` | `#FACC15` (Gold Crown) + `#38BDF8` (Gem) | Royal crimson orb; chunky tilted 3-point golden crown with center turquoise gem perched on top; two comically tiny T-Rex arms tucked at chest; wide toothy cheerful grin. |

### 1.3 Overhead Dropper: Carrier Pterodactyl
* **Color:** Warm Periwinkle-Indigo (`#6366F1`) with coral crest (`#FB7185`) and golden beak (`#FBBF24`)—distinct from Tier 3 Baby Pterodactyl.
* **Pose:** Hovers along the top rail (`y = 36` logical), gently flapping wings (`±6°` sine loop at 2.5 Hz), holding the active dino in its soft feet. Tilts up to `±10°` in the direction of drag velocity.

### 1.4 Typography
* **Font Stack (Zero-Network Offline PWA Safe):**  
  `font-family: 'Fredoka', ui-rounded, 'SF Pro Rounded', 'Nunito', -apple-system, BlinkMacSystemFont, sans-serif;`
* **Numerals:** Always apply `font-variant-numeric: tabular-nums;` on scores, counters, and countdowns so digits never jitter.
* **Scale:**
  * Wordmark: `clamp(38px, 6vw, 64px)`, weight `800`, white fill with `4px` `#78350F` stroke + `0 6px 0 #451A03` drop shadow.
  * Score Value: `clamp(26px, 3.2vw, 38px)`, weight `800`.
  * Section / Card Labels: `16px–20px`, weight `700`.
  * Micro Badges (charges, `3/11`): `14px`, weight `800`.

---

## 2. Expressive Faces, Animation & Juice Specs

### 2.1 Dino Face States
Eyes sit horizontally centered on the upper-mid face (`±0.26r` from center, `y = -0.05r`), scaled proportionally to `r`, with glossy white catchlights (`r_eye * 0.32`). Blush ovals (`rgba(255, 105, 135, 0.38)`) sit just below outer eye edges.

| State | Trigger | Eyes | Mouth | Extra Cue |
| :--- | :--- | :--- | :--- | :--- |
| **`idle`** | Default settled state | Round dark (`#1C1917`) with top-left white catchlight | Gentle curved smile `◡` | None |
| **`blink`** | Random per dino every `2.0–5.0s` | Closed curved arcs `︶ ︶` for `120ms` | Unchanged | None |
| **`dropping`** | From finger release until `hasCollided === true` | Wide-open eyes (`1.15×` scale) | Excited open `O` mouth (`#7F1D1D` fill, `#FDA4AF` tongue) | Slight vertical stretch |
| **`nervous`** | Settled dino top edge is within `70px` of danger line (or above it) | Pupils shifted up toward danger line; tilted worried brows | Wavy quivering line `〰` | Animated sky-blue sweat drop (`#38BDF8`) bobbing at temple |
| **`happy_merge`** | Newly created from merge (lasts `650ms`) | Joyful closed upward arcs `^ ^` | Big happy open grin | Radiating tiny sparkle stars |
| **`sticker_boop`** | Tapped in Dino Sticker Book (lasts `550ms`) | Joyful `^ ^` (or excited wide eyes on T-Rex) | Open playful roar mouth | Floating musical note / mini heart |

### 2.2 Motion & Juice Timings

| Effect | Spec |
| :--- | :--- |
| **Squash & Stretch (Spring)** | Visual-only `(scaleX, scaleY)` rendered around body center while physics stays circular. Maintain volume (`scaleX * scaleY ≈ 1`). Spring stiffness `k = 280`, damping `d = 18`. |
| **Merge Pop** | Newly spawned merged dino animates `0.65 → 1.18 → 1.0` over `180ms` (`cubic-bezier(0.34, 1.56, 0.64, 1)`). |
| **Landing Squish** | On impact speed `v > 2.5`: impulse `scaleX = min(1.22, 1 + v * 0.018)`, `scaleY = 1 / scaleX`, springing back to `1.0`. |
| **Merge Particles** | Burst of `10 + tier * 2` rounded confetti circles/stars using the merged dino's primary + accent colors, radial speed `120–260 px/s`, gravity `350 px/s²`, alpha fade over `480ms`. Expanding soft white shockwave ring (`0.6r → 1.8r`, `260ms`, alpha `0.7 → 0`). |
| **Floating Score & Combo** | `+N` rises `42px` over `700ms` with ease-out fade. Combo (`x2!`, `x3!`, `x4!`) spawns inside a tilted gold starburst badge (`#FACC15` fill, `#92400E` stroke) with `0.5 → 1.25 → 1.0` pop. |
| **Volcano Reaction** | Idle: soft translucent cream smoke puff drifts up every `4s`. On **Tier 7+ merge** or **`x3+` combo**: volcano emits a large tinted smoke ring (matching merged dino color) + drop-box frame shakes `±4px` damped over `220ms`. |
| **Danger Vine & Countdown** | Safe: calm dashed green vine (`strokeDash [12, 8]`). Danger: transitions to `#EF4444` with `4Hz` pulse glow. Circular countdown badge (`52px` diameter, `#EF4444` fill, `3px` white border, bold white `3` / `2` / `1`) floats `18px` above the highest offending dino, clamped horizontally inside the box. |
| **Hatchling Rescue Flock** | In Hatchling Mode, after 3s over the line: 3 cartoon Pterodactyls swoop horizontally across the top over `1.1s`, lifting Tier 1–2 dinos upward in a trail of pastel sparkles (`#FDE047`, `#38BDF8`, `#F472B6`). |
| **T-Rex Supernova** | Merging two Tier 11s: `120ms` hit-stop flash, followed by `1.5s` multi-burst Volcano Fireworks (60+ gold/crimson/rainbow sparks), floating `KING SUPERNOVA! +500` banner, and a gentle clearing wave. |
| **Power-Up Visuals** | **Volcano Rumble:** Box shakes `±10px` over `420ms` with brown pebble/dust puffs at bottom corners. **Nest Swap:** Smooth `220ms` swap arc between Nest icon and overhead Pterodactyl. **Tiny Meteor:** Board dims slightly (`rgba(15,23,42,0.35)`), Tier 1–3 dinos get pulsing golden target rings (`#FACC15`), tapping one triggers a diagonal fiery meteor streak (`260ms`) and a rainbow smoke poof (`500ms`). |
| **Reduced Motion** | Honor `prefers-reduced-motion: reduce` by halving screen-shake amplitude and disabling background frond sway while preserving gameplay readability cues. |

---

## 3. Responsive Layout Geometry & HUD Specs

### 3.1 Logical Canvas Coordinate System
* **Playfield Interior:** `420 × 540` logical units (`x: [0..420]`, `y: [0..540]`).
* **Danger Line `y`:** `82` logical units from top of playfield interior (leaves comfortable drop headroom).
* **Dropper Rail Zone (above box):** `90` logical units tall (`y: [-90..0]`).
* **Visual Stone/Bamboo Frame:** `18` logical units thick on left, right, and bottom (physics walls remain `80` units thick invisibly behind the frame).
* **Total Logical Canvas Size:** `456 × 648` (`420 + 36` wide × `90 + 540 + 18` tall).
* **Retina Scaling:** Canvas backing resolution = `displayWidth * Math.min(devicePixelRatio, 2)` × `displayHeight * Math.min(devicePixelRatio, 2)`.

### 3.2 Landscape Layout (Primary — iPad `aspect-ratio >= 1.1`)
Full-viewport (`100dvh`, `overflow: hidden`), padded with `env(safe-area-inset-*)` + `12px` outer gutter. Three-column CSS Grid:

```text
+-------------------------------------------------------------------------+
| [Pause/Home]                                                   [Mute]   |
|  +-----------------+   +-----------------------+   +-----------------+  |
|  |                 |   |     [Pterodactyl]     |   |  SCORE / BEST   |  |
|  |                 |   |   +---------------+   |   +-----------------+  |
|  |  EVOLUTION RING |   |   |  - - vine - - |   |   |   NEXT NEST     |  |
|  |   (Tiers 1-11)  |   |   |               |   |   |  (Tap to Swap)  |  |
|  |                 |   |   |  CRATER BOX   |   |   +-----------------+  |
|  |                 |   |   |   420 x 540   |   |   | [Volcano Shake] |  |
|  |                 |   |   |               |   |   | [Nest Swap]     |  |
|  |                 |   |   +---------------+   |   | [Tiny Meteor]   |  |
|  +-----------------+   +-----------------------+   +-----------------+  |
+-------------------------------------------------------------------------+
```

* **Column Proportions:** `minmax(210px, 260px)  1fr  minmax(210px, 260px)` with `16px` column gap.
* **Center Stage:** Canvas scales uniformly (`object-fit: contain`) to fill `94%` of available viewport height, centered horizontally.
* **Top Corner Controls:** Floating circular wood-trimmed buttons (`56 × 56px` hit targets, `12px` from top/side safe-area inset):
  * Top-Left: **Pause / Home** icon (`⏸` / opens lightweight Pause overlay with Resume, Restart, Sticker Book, Home).
  * Top-Right: **Sound / Mute** toggle (`🔊` / `🔇` with clear red slash when muted).
* **Left Panel — Evolution Ring:**
  * Circular wooden/parchment medallion (`200–240px` diameter) displaying Tiers 1–11 arranged clockwise starting at 12 o'clock (Tier 1) around to 11 o'clock (Tier 11), with a subtle clockwise arrow ring connecting them.
  * **Undiscovered tiers:** Dark muted silhouette (`#78716C` at 30% opacity) with tiny lock/question dot.
  * **Discovered tiers:** Full-color chibi mini-icons. On first unlock in a session, the icon pops `1.0 → 1.45 → 1.0` with golden sparkles.
  * **Center of Ring:** Shows the current highest tier reached this run (or mode badge: Egg for Hatchling, Crown for T-Rex).
* **Right Panel — Score, Next Nest & Toy Buttons:**
  * **Score Card:** Warm parchment card (`border: 3px solid #78350F`, `border-radius: 20px`) with large tabular **Score** and a golden pill below showing `🏆 Best` (hidden or subtle star counter in Hatchling Mode if preferred, still tracks best cleanly).
  * **"Next" Nest:** Woven twig nest illustration (`116 × 96px`) holding the next queued dino. Tapping the Nest itself ALSO triggers **Nest Swap** (with a subtle swap-arrows badge).
  * **Three Tactile Toy Buttons (Stacked Vertically, `12px` gap):**
    * Minimum hit target: **`80 × 80px`** (exceeds `72 × 72px` spec; full-width pill `100% × 76px` on wide panels for effortless thumb reach).
    * Visual style: 3D push-button look (`border-radius: 22px`, `border: 3px solid` darker shade, `box-shadow: 0 6px 0` bottom lip; depresses `translateY(4px)` + `0 2px 0` on `:active`).
    * **1. Volcano Rumble:** Lava-orange (`#F97316`, lip `#9A3412`), vibrating volcano icon. Shows **3 charge pips** in T-Rex Mode, or a radial **10s cooldown sweep** in Hatchling Mode.
    * **2. Nest Swap:** Leaf-emerald (`#10B981`, lip `#065F46`), twin curved swap arrows + mini egg icon. Dims (`opacity: 0.45`) after used once on the current drop, re-enables immediately after release.
    * **3. Tiny Meteor:** Starlight-violet (`#8B5CF6`, lip `#4C1D95`), glowing cartoon meteor icon. Shows circular **charge progress ring** (`0–400 pts`) + numeric charge badge (`x1`, `x2`). Pulses gold when active/targeting (`Cancel` `✕` overlay while targeting).

### 3.3 Portrait Fallback Layout (`aspect-ratio < 1.1`)
Single-column vertical stack (`100dvh`, `overflow: hidden`, zero scroll):
1. **Top HUD Bar (`64px` height + `safe-area-inset-top`):**
   * Left: Pause/Home (`52 × 52px`)
   * Center: Compact Score + Best pill + Mini Next Nest (`56 × 56px`, tappable to swap)
   * Right: Mute (`52 × 52px`)
2. **Center Stage (`flex: 1`):**
   * Playfield canvas scaled to fit width (`max-width: 94vw`) and remaining vertical space.
3. **Bottom Toy Dock (`96px` height + `safe-area-inset-bottom`):**
   * Horizontal row of the **3 Tactile Toy Buttons** (`76 × 76px` each, `16px` gap) plus a 4th compact **Evolution Ring** button (`76 × 76px`) that opens a quick non-blocking popover wheel (or horizontal mini-chain bar `32px` tall right above the buttons if viewport height `>= 900px`).

### 3.4 Touch & Safari Gesture Rules
* Root `#root` and `<canvas>`: `touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; overscroll-behavior: none;`
* Aiming works by touching anywhere on the canvas playfield or above it; dragging horizontally moves the Pterodactyl smoothly (`pointerdown` → `setPointerCapture` → `pointermove` → `pointerup`).
* **Anti-double-tap feedback:** During the `0.45s` post-drop cooldown, the Pterodactyl briefly swoops up slightly and returns carrying the next dino so the cooldown feels physical rather than unresponsive.

---

## 4. Screen Specifications

### 4.1 Screen 1: Title & Mode Select
* **Backdrop:** Fullscreen animated Canvas/SVG jungle valley with layered parallax hills, gently swaying foreground palm fronds, and the cartoon volcano puffing soft smoke rings.
* **Header:** Chunky arched **DINO DROP** logo with a tiny peeking Tier 2 Baby Compy and Tier 11 Crowned T-Rex flanking the letters.
* **Audio Unlock Gate (First Load):**
  * Centerpiece giant animated **PLAY** button (`220 × 92px` pill, bright emerald `#22C55E` with `#15803D` 3D lip, gentle `1.0 → 1.05` breathing pulse, large white play triangle + `PLAY`).
  * First tap unlocks iPad Safari Web Audio immediately, plays a cheerful marimba arpeggio, and transitions smoothly (`260ms` pop-in) to the **Two Visual Mode Cards** (on subsequent returns to Title in the same session, Mode Cards are shown directly).
* **Two Visual Mode Cards (Zero Reading Required):**
  * Side-by-side in Landscape (`260 × 280px` each, `24px` gap); stacked or side-by-side compact in Portrait.
  * **Card A — Hatchling Mode (Free Play):**
    * Soft mint/sky gradient card (`#ECFDF5 → #D1FAE5`, border `#10B981`, 3D lip `#047857`).
    * Large centered illustration: Happy cracked **Speckled Egg / Baby Compy** surrounded by floating sparkles and an **`∞` (endless)** badge.
    * Sub-label: `HATCHLING` + tiny friendly icon row (floaty feather + sparkles).
  * **Card B — T-Rex Mode (Classic Challenge):**
    * Warm golden/coral gradient card (`#FFFBEB → #FEF3C7`, border `#F59E0B`, 3D lip `#B45309`).
    * Large centered illustration: Crowned **King T-Rex** with a gleaming **`🏆` Trophy** badge showing current Best Score.
    * Sub-label: `T-REX` + tiny challenge icon row (trophy + star).
* **Corner Controls:**
  * Bottom-Right (or Top-Right): **Dino Sticker Book** button (`76 × 76px`, bright coral-amber book icon with a dino sticker peeking out + `N/11` badge).
  * Top-Right: **Mute/Sound** toggle (`56 × 56px`).

### 4.2 Dino Sticker Book (Interactive Soundboard)
* **Container:** Fullscreen warm wooden-framed scrapbook modal (`max-width: 920px`, `max-height: 88dvh`, `#FFFBEB` paper texture, `border: 6px solid #78350F`, `border-radius: 28px`).
* **Header:** Book icon + progress bar (`X / 11` unlocked with golden star segments) + large circular red-coral **Close `✕`** button (`60 × 60px`).
* **Sticker Grid:**
  * Landscape: **4 columns × 3 rows** (11 dino slots + 1 celebratory "All Dinos!" trophy tile in slot 12).
  * Portrait: **3 columns × 4 rows**.
* **Tile States (`min 110 × 110px` tap target):**
  * **Locked:** Recessed dashed slot (`border: 2px dashed #D6D3D1`), flat dark-olive silhouette of that tier's shape (`rgba(63, 98, 18, 0.22)`), small `?` badge in corner. Tapping gives a soft muted "wood tap" and tiny wiggle.
  * **Unlocked:** Die-cut glossy sticker look (white `4px` sticker outline + soft drop shadow around the rendered chibi dino), tier number pill (`#1`–`#11`), and creature name below.
  * **Tap Interaction:** Plays that tier's unique synthesized voice/roar/chirp, triggers a `550ms` springy jump (`translateY(-14px)` + squash/stretch), switches face to `sticker_boop`, and bursts 6 mini sparkles around the tile.

### 4.3 End-of-Run Finale Modal (T-Rex Mode)
* **Pre-Modal Sequence (`~1.2s`):** Dinos pop sequentially bottom-to-top into colorful confetti with ascending marimba pops.
* **Modal Card (`max-width: 440px`, `width: 90vw`):**
  * Warm parchment card with stone/wood border (`border-radius: 28px`).
  * **New Best Banner (conditional):** Tilted gold ribbon (`NEW BEST!`) at top edge + continuous gold confetti shower for `2s`.
  * **Biggest Dino Hatched:** Prominent circular spotlight (`120 × 120px`) displaying the highest tier reached in that run (live chibi vector render with happy face) + creature name.
  * **Score Row:** Two clean side-by-side stat pills: **Score** (large bold numeral) and **Best** (`🏆` + numeral).
  * **Action Row:** Two huge, unmistakable icon buttons (`min 88px` tall, `flex: 1`, `16px` gap):
    * **Replay (Primary):** Bright emerald (`#22C55E`, lip `#15803D`), giant white circular replay arrow icon.
    * **Home (Secondary):** Warm sky-amber (`#38BDF8`, lip `#0369A1`), giant white house icon.

### 4.4 PWA Home-Screen Icon & Manifest Spec
* **Files to Generate (in `public/`):**
  * `apple-touch-icon.png` — `180 × 180` (opaque, no transparency—iOS applies its own squircle mask)
  * `icon-192.png` — `192 × 192`
  * `icon-512.png` — `512 × 512`
  * `icon-512-maskable.png` — `512 × 512` (all key artwork centered inside inner `80%` safe circle)
* **Icon Artwork Composition:**
  * Background: Radial sunlit jungle gradient (`#38BDF8` top → `#FEF08A` horizon) with a soft dark volcano silhouette and two curved green palm leaves framing the lower corners.
  * Foreground Subject: A plump, joyful **King T-Rex** chibi orb (`#DC2626`, dark crimson outline) with sparkling eyes, big friendly smile, rosy cheeks, and a gleaming golden 3-point crown (`#FACC15`) centered cleanly with generous padding so iOS's corner radius never clips the crown.
  * Bottom Accent: Subtle curved bamboo rim peeking at the very bottom edge.
* **Manifest & Meta Colors:**
  * `display`: `"standalone"`
  * `orientation`: `"any"` (supports Landscape primary + Portrait fallback seamlessly)
  * `theme_color`: `"#1B4332"`
  * `background_color`: `"#0F2922"`
  * `<meta name="apple-mobile-web-app-capable" content="yes" />`
  * `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`
  * `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />`

---

## 5. Accessibility & QA Verification Checklist
1. **Color & Silhouette Clarity:** Every adjacent dino tier pair (`N` vs `N+1`) is distinguishable even in grayscale via size step (`+6px` to `+16px` radius) and unique silhouette features (egg cracks, wings, stripes, frills, armor studs, back plates, horn crest, 3 horns, curled neck, crown).
2. **Touch Targets:** All primary gameplay toy buttons `>= 72 × 72px` (`80 × 80px` target); utility buttons `>= 52 × 52px`; end-of-run Replay/Home `>= 88px` tall.
3. **Zero-Reading Usability:** Mode selection, Next Nest swap, power-up availability/cooldowns, danger countdown, and End-of-Run actions are 100% understandable via icons and animations alone.
4. **Viewport Integrity:** Zero scrolling, zero pinch-zoom, zero text-selection highlight, and zero HUD clipping on iPad Landscape (`1024×768`, `1180×820`, `1366×1024`) and Portrait (`768×1024`, `820×1180`) with safe-area insets.
