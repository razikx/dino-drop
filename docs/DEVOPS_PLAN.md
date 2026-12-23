# Dino Drop — Phase 1 DevOps, Security & Deployment Plan

## 1. GitHub Repo & CI/CD Plan (`razikx/dino-drop`)

- **Repository:** Public GitHub repo `razikx/dino-drop` (required for free GitHub Pages hosting; safe for a 100% client-side, zero-secret static game). Default branch: `main`.
- **Auth:** `gh` CLI is already authenticated on the box as `razikx` with `repo` and `workflow` scopes.
- **Toolchain & Determinism:**
  - Node **22 LTS** (`.nvmrc` + `engines` field in `package.json`).
  - Commit `package-lock.json`; CI always uses `npm ci`.
  - Clean `.gitignore` excluding `node_modules/`, `dist/`, `.env*`, `coverage/`, and `.DS_Store`.
- **Required `package.json` Scripts:**
  - `lint`: `eslint .`
  - `typecheck`: `tsc --noEmit`
  - `test`: `vitest run` (unit tests for physics merge queue, double-merge guard, combo timers, and storage validation)
  - `build`: `tsc -b && vite build`
- **CI/CD Workflows (`.github/workflows/`):**
  - **`ci.yml`** (runs on `push` and `pull_request` to `main`):
    - Minimal permissions: `contents: read`.
    - Concurrency group with `cancel-in-progress: true`.
    - Steps: `actions/checkout@v4` → `actions/setup-node@v4` (Node 22, npm cache) → `npm ci` → `npm run lint` → `npm run typecheck` → `npm run test` → `npm run build` → `npm audit --omit=dev --audit-level=high`.
  - **`deploy.yml`** (runs on `push` to `main` and manual `workflow_dispatch`):
    - Runs the full verify + build job first, then deploys `dist/` to GitHub Pages only when all checks pass.
    - Minimal permissions: `contents: read`, `pages: write`, `id-token: write`.
    - Uses official `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4`.

---

## 2. Live HTTPS Hosting Path for iPad Safari PWA

### Recommended Host: GitHub Pages via GitHub Actions
- **Live URL:** `https://razikx.github.io/dino-drop/`
- **Why this path:** Zero third-party accounts or tokens to manage, automatic HTTPS (mandatory for iPad PWA standalone launch & Service Worker), instant automated deploys on push to `main`, and zero hosting cost.

### Subpath (`/dino-drop/`) & iPad PWA Requirements (Bake In From Day 1)
1. **Vite `base` Path:**
   - Configure `vite.config.ts` with `base: '/dino-drop/'` (or `base: command === 'build' ? '/dino-drop/' : '/'` while keeping all `public/` references relative with `./`).
   - Never use root-absolute paths like `/icons/...` or `/manifest.webmanifest` — they break under `/dino-drop/`. Use relative `./` paths everywhere.
2. **Web App Manifest (`public/manifest.webmanifest`):**
   - `name`: `"Dino Drop"`, `short_name`: `"Dino Drop"`
   - `id`: `"/dino-drop/"`, `start_url`: `"./"`, `scope`: `"./"`
   - `display`: `"standalone"`, `orientation`: `"any"` (supports Landscape primary + Portrait fallback)
   - `theme_color` & `background_color`: matched to the jungle backdrop so iPad launch/overscroll has no harsh white flash.
   - Icons: PNG `192×192`, `512×512`, and `512×512` (`purpose: "maskable"`).
3. **iPad Safari Meta Tags (`index.html`):**
   - `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />`
   - `<meta name="apple-mobile-web-app-capable" content="yes" />`
   - `<meta name="mobile-web-app-capable" content="yes" />`
   - `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`
   - `<meta name="apple-mobile-web-app-title" content="Dino Drop" />`
   - `<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon-180.png" />` — **must be an opaque PNG** (iPadOS renders transparent pixels in touch icons as solid black).
4. **Lightweight Offline Support (Optional M4 Polish):**
   - Register a minimal, versioned cache-first Service Worker (`./sw.js` or `vite-plugin-pwa` with `registerType: 'autoUpdate'`) scoped to `./` so the game works offline on iPad (e.g., car rides / airplane mode). Ensure SW updates cleanly without trapping stale bundles.

---

## 3. Early Security & Kids-App Hygiene Check

### Zero External Calls, Zero Trackers, Zero Escape Links
- **100% Self-Contained Runtime:** No analytics, no ad networks, no crash-reporting beacons, no third-party CDNs (including Google Fonts — use system rounded fonts or self-hosted assets only). All graphics are HTML5 Canvas/SVG and all audio is synthesized via Web Audio API.
- **No Outbound Links in UI:** Keep the game UI free of external `<a href>` links so a 7-year-old cannot accidentally tap out of standalone PWA mode into the open web.
- **Content Security Policy & Referrer Policy (`index.html`):**
  - GitHub Pages does not support custom HTTP response headers, so enforce CSP via `<meta>`:
    ```html
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none';" />
    <meta name="referrer" content="no-referrer" />
    ```
  - Keep `script-src` strictly `'self'` (no inline scripts, no `eval`).

### Safe `localStorage` Handling (`src/game/storage.ts`)
- **Versioned Key:** Namespace all persisted data under a single versioned key (e.g. `dino-drop:v1:save`).
- **Fail-Safe Access:** Wrap every `localStorage.getItem` / `setItem` in `try/catch` (iPad Safari Private Browsing and quota limits can throw `SecurityError` / `QuotaExceededError`); fall back silently to in-memory state if unavailable.
- **Strict Read Validation:** Validate parsed JSON fields on load (finite non-negative integer high score, deduplicated array of valid tier integers `1..11` for Sticker Book unlocks). Reset gracefully to defaults on malformed data.
- **Zero PII:** Store only numeric scores, mode/mute preferences, and unlocked dino tier IDs — no names, emails, or free-text input.

### Dependency & Secrets Hygiene
- **Minimal Runtime Dependencies:** Keep production dependencies strictly to `react`, `react-dom`, and `matter-js`. Keep `vite`, `typescript`, `vitest`, `eslint`, and `@types/*` in `devDependencies`.
- **No Secrets:** Zero tokens, API keys, `.env` files, or personal data in source, git history, or build output.

---

## 4. Security & Release Gate Criteria (Before Live Push)
Before publishing to `razikx/dino-drop` and GitHub Pages:
1. All CI checks pass (`lint`, `typecheck`, `test`, `build`) and `npm audit --omit=dev` has zero high/critical findings.
2. Static audit confirms zero secrets, zero third-party URLs, active CSP meta tag with zero console violations, and safe `localStorage` error/schema handling.
3. Local production preview (`vite preview`) verifies `/dino-drop/` subpath routing, manifest, and opaque `180×180` Apple touch icon return HTTP 200 with zero 404s.
4. **Juan's explicit approval** is obtained before creating/pushing the public GitHub repository and publishing the live GitHub Pages URL.
