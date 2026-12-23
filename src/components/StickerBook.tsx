import { useState } from 'react';
import { DINO_TIERS } from '../game/config';
import { DinoIconCanvas } from './DinoIconCanvas';

interface StickerBookProps {
  unlockedTiers: number[];
  onClose: () => void;
  onBoopDino: (tier: number) => void;
  onTapLocked: () => void;
}

export function StickerBook({
  unlockedTiers,
  onClose,
  onBoopDino,
  onTapLocked,
}: StickerBookProps) {
  const [boopingTier, setBoopingTier] = useState<number | null>(null);
  const [wigglingTier, setWigglingTier] = useState<number | null>(null);

  const unlockedSet = new Set(unlockedTiers);
  const unlockedCount = unlockedSet.size;
  const allUnlocked = unlockedCount >= DINO_TIERS.length;

  const handleTileTap = (tier: number) => {
    if (unlockedSet.has(tier)) {
      onBoopDino(tier);
      setBoopingTier(tier);
      window.setTimeout(() => {
        setBoopingTier((cur) => (cur === tier ? null : cur));
      }, 550);
    } else {
      onTapLocked();
      setWigglingTier(tier);
      window.setTimeout(() => {
        setWigglingTier((cur) => (cur === tier ? null : cur));
      }, 320);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Dino Sticker Book">
      <div className="sticker-modal">
        <div className="sticker-header">
          <div className="sticker-title-group">
            <span className="sticker-book-icon" aria-hidden="true">📖</span>
            <div>
              <h2 className="sticker-title">DINO ALBUM</h2>
              <div className="sticker-progress-wrap">
                <div className="sticker-progress-track">
                  <div
                    className="sticker-progress-fill"
                    style={{ width: `${(unlockedCount / DINO_TIERS.length) * 100}%` }}
                  />
                </div>
                <span className="sticker-progress-label tabular">
                  {unlockedCount} / {DINO_TIERS.length}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="close-circle-btn"
            onClick={onClose}
            aria-label="Close Dino Album"
          >
            ✕
          </button>
        </div>

        <div className="sticker-grid">
          {DINO_TIERS.map((cfg) => {
            const isUnlocked = unlockedSet.has(cfg.tier);
            const isBooping = boopingTier === cfg.tier;
            const isWiggling = wigglingTier === cfg.tier;

            return (
              <button
                key={cfg.tier}
                type="button"
                className={`sticker-tile ${isUnlocked ? 'unlocked' : 'locked'} ${isBooping ? 'booping' : ''} ${isWiggling ? 'wiggling' : ''}`}
                onClick={() => handleTileTap(cfg.tier)}
                aria-label={isUnlocked ? `${cfg.name}, tier ${cfg.tier}` : `Locked dinosaur tier ${cfg.tier}`}
              >
                <span className="tile-pill tabular">
                  {isUnlocked ? `#${cfg.tier}` : '?'}
                </span>
                <div className="tile-art">
                  <DinoIconCanvas
                    tier={cfg.tier}
                    size={76}
                    face={isBooping ? 'sticker_boop' : 'idle'}
                    silhouette={!isUnlocked}
                  />
                  {isBooping && <span className="boop-note" aria-hidden="true">🎵</span>}
                </div>
                <span className="tile-name">{isUnlocked ? cfg.name : '???'}</span>
              </button>
            );
          })}

          {/* 12th Celebratory Slot */}
          <div className={`sticker-tile trophy-tile ${allUnlocked ? 'unlocked' : 'locked'}`}>
            <span className="trophy-big" aria-hidden="true">{allUnlocked ? '🏆' : '🌟'}</span>
            <span className="tile-name">{allUnlocked ? 'ALL DINOS!' : `${11 - unlockedCount} LEFT`}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
