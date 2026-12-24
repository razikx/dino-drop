import { useState, type ReactNode } from 'react';
import { DINO_TIERS, RUMBLE_TREX_CHARGES, getBiomeConfig, type HudSnapshot } from '../game/config';
import { DinoIconCanvas } from './DinoIconCanvas';

interface GameHUDProps {
  hud: HudSnapshot;
  canvasSlot: ReactNode;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onGoHome: () => void;
  onOpenStickerBook: () => void;
  onToggleMute: () => void;
  onRumble: () => void;
  onSwap: () => void;
  onToggleMeteor: () => void;
}

function EvolutionRing({
  unlockedTiers,
  highestTier,
  newlyUnlockedTier,
  mode,
}: {
  unlockedTiers: number[];
  highestTier: number;
  newlyUnlockedTier: number | null;
  mode: HudSnapshot['mode'];
}) {
  const unlockedSet = new Set(unlockedTiers);

  return (
    <div className="evo-ring-card" aria-label="Dinosaur Evolution Guide">
      <div className="evo-ring">
        <div className="evo-ring-track" aria-hidden="true" />
        <div className="evo-ring-center">
          <DinoIconCanvas tier={highestTier} size={56} face="happy_merge" />
          <span className="evo-mode-tag">{mode === 'hatchling' ? '∞' : '👑'}</span>
        </div>

        {DINO_TIERS.map((cfg, idx) => {
          const angleDeg = -90 + (idx * 360) / DINO_TIERS.length;
          const angleRad = (angleDeg * Math.PI) / 180;
          const ringR = 41; // % of container
          const leftPct = 50 + Math.cos(angleRad) * ringR;
          const topPct = 50 + Math.sin(angleRad) * ringR;
          const unlocked = unlockedSet.has(cfg.tier);
          const isNew = newlyUnlockedTier === cfg.tier;

          return (
            <div
              key={cfg.tier}
              className={`evo-node ${unlocked ? 'unlocked' : 'locked'} ${isNew ? 'just-unlocked' : ''}`}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              title={unlocked ? cfg.name : `Tier ${cfg.tier}`}
            >
              <DinoIconCanvas tier={cfg.tier} size={30} silhouette={!unlocked} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GameHUD({
  hud,
  canvasSlot,
  onPause,
  onResume,
  onRestart,
  onGoHome,
  onOpenStickerBook,
  onToggleMute,
  onRumble,
  onSwap,
  onToggleMeteor,
}: GameHUDProps) {
  const [showPortraitEvo, setShowPortraitEvo] = useState(false);
  const biomeCfg = getBiomeConfig(hud.biome);

  const isTargetingMeteor = hud.inputMode === 'TARGETING_METEOR';
  const rumbleReady =
    hud.phase === 'PLAYING' &&
    hud.rumbleCooldownSec === 0 &&
    (hud.mode === 'hatchling' || hud.rumbleCharges > 0);
  const meteorReady =
    hud.phase === 'PLAYING' &&
    (isTargetingMeteor || (hud.meteorCharges > 0 && hud.hasMeteorTargets));

  return (
    <div className="game-layout">
      <div className="game-bg-gradient" data-biome={hud.biome} aria-hidden="true" />

      {/* Top Corner Floating Controls (Landscape) + Compact Top Bar (Portrait) */}
      <header className="top-bar">
        <div className="top-bar-left">
          <button
            type="button"
            className="wood-circle-btn"
            onClick={hud.phase === 'PAUSED' ? onResume : onPause}
            aria-label={hud.phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
          >
            <span className="btn-icon">{hud.phase === 'PAUSED' ? '▶' : '⏸'}</span>
          </button>
          <span
            className="biome-hud-pill landscape-only"
            data-biome={hud.biome}
            aria-label={`Active biome: ${biomeCfg.name}`}
          >
            <span aria-hidden="true">{biomeCfg.icon}</span>
            <span className="biome-hud-name">{biomeCfg.name}</span>
          </span>
        </div>

        {/* Portrait-only compact Score, Biome & Next Nest */}
        <div className="portrait-top-center">
          <span
            className="biome-hud-pill portrait-biome-pill"
            data-biome={hud.biome}
            aria-label={`Active biome: ${biomeCfg.name}`}
          >
            <span aria-hidden="true">{biomeCfg.icon}</span>
            <span className="biome-hud-name">{biomeCfg.name}</span>
          </span>
          <div className="portrait-score-pill">
            <span className="portrait-score-val tabular">{hud.score}</span>
            <span className="portrait-best-val tabular">🏆 {hud.bestScore}</span>
          </div>
          <button
            type="button"
            className="portrait-next-btn"
            onClick={onSwap}
            disabled={!hud.canSwap}
            aria-label="Swap with next dinosaur"
          >
            <DinoIconCanvas tier={hud.nextTier} special={hud.nextSpecial} size={42} />
            <span className="mini-swap-badge" aria-hidden="true">⇄</span>
          </button>
        </div>

        <button
          type="button"
          className="wood-circle-btn"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
        >
          <span className="btn-icon">{hud.muted ? '🔇' : '🔊'}</span>
        </button>
      </header>

      {/* Main 3-Column Landscape Grid / Vertical Portrait Stack */}
      <main className="game-stage">
        <aside className="left-panel">
          <EvolutionRing
            unlockedTiers={hud.unlockedTiers}
            highestTier={hud.highestTierThisRun}
            newlyUnlockedTier={hud.newlyUnlockedTier}
            mode={hud.mode}
          />
        </aside>

        <section className="center-stage" aria-label="Dino Drop Playfield">
          {canvasSlot}
          {isTargetingMeteor && (
            <div className="meteor-hint-pill" aria-live="polite">
              ☄️ TAP A SMALL DINO!
            </div>
          )}
        </section>

        {/* Right Column (Landscape) / Bottom Toy Dock (Portrait) */}
        <aside className="right-panel">
            <div className="score-card landscape-only">
            <div className="score-label">SCORE</div>
            <div className="score-value tabular">{hud.score}</div>
            <div className="best-pill-row">
              <span>🏆</span>
              <span className="tabular">{hud.bestScore}</span>
            </div>
          </div>

          {/* Landscape Woven Next Nest (Tappable to Swap) */}
          <button
            type="button"
            className="next-nest-card landscape-only"
            onClick={onSwap}
            disabled={!hud.canSwap}
            aria-label="Next dinosaur nest — tap to swap"
          >
            <span className="nest-label">NEXT</span>
            <div className="nest-visual">
              <DinoIconCanvas tier={hud.nextTier} special={hud.nextSpecial} size={64} />
              <div className="nest-twigs" aria-hidden="true" />
            </div>
            <span className="nest-swap-chip" aria-hidden="true">⇄</span>
          </button>

          {/* 3 Tactile Toy Buttons */}
          <div className="toy-buttons">
            {/* 1. Volcano Rumble */}
            <button
              type="button"
              className={`toy-btn toy-rumble ${!rumbleReady ? 'is-dim' : ''}`}
              onClick={onRumble}
              disabled={!rumbleReady}
              aria-label="Volcano Rumble shake"
            >
              <span className="toy-emoji" aria-hidden="true">🌋</span>
              <span className="toy-meta">
                {hud.mode === 'trex' ? (
                  <span className="charge-pips" aria-label={`${hud.rumbleCharges} charges left`}>
                    {Array.from({ length: RUMBLE_TREX_CHARGES }, (_, i) => (
                      <span
                        key={i}
                        className={`pip ${i < hud.rumbleCharges ? 'filled' : ''}`}
                      />
                    ))}
                  </span>
                ) : hud.rumbleCooldownSec > 0 ? (
                  <span className="cd-badge tabular">{hud.rumbleCooldownSec}s</span>
                ) : (
                  <span className="cd-badge">∞</span>
                )}
              </span>
            </button>

            {/* 2. Nest Swap */}
            <button
              type="button"
              className={`toy-btn toy-swap ${!hud.canSwap ? 'is-dim' : ''}`}
              onClick={onSwap}
              disabled={!hud.canSwap}
              aria-label="Nest Swap active and next dinosaur"
            >
              <span className="toy-emoji" aria-hidden="true">⇄</span>
              <span className="toy-sub">SWAP</span>
            </button>

            {/* 3. Tiny Meteor */}
            <button
              type="button"
              className={`toy-btn toy-meteor ${isTargetingMeteor ? 'is-targeting' : ''} ${!meteorReady ? 'is-dim' : ''}`}
              onClick={onToggleMeteor}
              disabled={!meteorReady}
              aria-label={isTargetingMeteor ? 'Cancel Tiny Meteor' : `Tiny Meteor (${hud.meteorCharges} charges)`}
            >
              <span className="toy-emoji" aria-hidden="true">
                {isTargetingMeteor ? '✕' : '☄️'}
              </span>
              <span className="toy-meta">
                {isTargetingMeteor ? (
                  <span className="cd-badge">STOP</span>
                ) : (
                  <>
                    <span className="meteor-ring-wrap" aria-hidden="true">
                      <span
                        className="meteor-ring-bar"
                        style={{ width: `${Math.round(hud.meteorProgress * 100)}%` }}
                      />
                    </span>
                    <span className="cd-badge tabular">x{hud.meteorCharges}</span>
                  </>
                )}
              </span>
            </button>

            {/* Portrait-only 4th button: Evolution Ring popover */}
            <button
              type="button"
              className="toy-btn toy-evo portrait-only"
              onClick={() => setShowPortraitEvo((v) => !v)}
              aria-label="Toggle Evolution Guide"
            >
              <span className="toy-emoji" aria-hidden="true">🦕</span>
              <span className="cd-badge tabular">{hud.unlockedTiers.length}/11</span>
            </button>
          </div>
        </aside>
      </main>

      {/* Portrait Evolution Ring Popover */}
      {showPortraitEvo && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Evolution Guide"
          onClick={() => setShowPortraitEvo(false)}
        >
          <div className="evo-popover" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="close-circle-btn popover-close"
              onClick={() => setShowPortraitEvo(false)}
              aria-label="Close Evolution Guide"
            >
              ✕
            </button>
            <EvolutionRing
              unlockedTiers={hud.unlockedTiers}
              highestTier={hud.highestTierThisRun}
              newlyUnlockedTier={hud.newlyUnlockedTier}
              mode={hud.mode}
            />
          </div>
        </div>
      )}

      {/* Lightweight Pause Overlay */}
      {hud.phase === 'PAUSED' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Game Paused">
          <div className="pause-card">
            <h2 className="pause-title">PAUSED</h2>
            <div className="pause-grid">
              <button type="button" className="pause-btn resume-btn" onClick={onResume}>
                <span>▶</span>
                <span>RESUME</span>
              </button>
              <button type="button" className="pause-btn restart-btn" onClick={onRestart}>
                <span>↻</span>
                <span>RESTART</span>
              </button>
              <button type="button" className="pause-btn album-btn" onClick={onOpenStickerBook}>
                <span>📖</span>
                <span>ALBUM</span>
              </button>
              <button type="button" className="pause-btn home-btn-sm" onClick={onGoHome}>
                <span>🏠</span>
                <span>HOME</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
