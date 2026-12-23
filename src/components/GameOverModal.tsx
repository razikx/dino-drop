import { getTierConfig } from '../game/config';
import { DinoIconCanvas } from './DinoIconCanvas';

interface GameOverModalProps {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  highestTier: number;
  onReplay: () => void;
  onHome: () => void;
}

export function GameOverModal({
  score,
  bestScore,
  isNewBest,
  highestTier,
  onReplay,
  onHome,
}: GameOverModalProps) {
  const biggest = getTierConfig(highestTier);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Run Complete">
      <div className="gameover-card">
        {isNewBest && <div className="new-best-ribbon">★ NEW BEST! ★</div>}

        <div className="spotlight-wrap">
          <div className="spotlight-circle">
            <DinoIconCanvas tier={highestTier} size={112} face="happy_merge" />
          </div>
          <div className="spotlight-name">{biggest.name}</div>
        </div>

        <div className="gameover-stats">
          <div className="stat-pill">
            <span className="stat-label">SCORE</span>
            <span className="stat-value tabular">{score}</span>
          </div>
          <div className="stat-pill best-pill">
            <span className="stat-label">🏆 BEST</span>
            <span className="stat-value tabular">{bestScore}</span>
          </div>
        </div>

        <div className="gameover-actions">
          <button
            type="button"
            className="gameover-btn replay-btn"
            onClick={onReplay}
            aria-label="Play Again"
          >
            <span className="gameover-icon" aria-hidden="true">↻</span>
          </button>
          <button
            type="button"
            className="gameover-btn home-btn"
            onClick={onHome}
            aria-label="Return Home"
          >
            <span className="gameover-icon" aria-hidden="true">🏠</span>
          </button>
        </div>
      </div>
    </div>
  );
}
