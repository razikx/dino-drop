import { useState } from 'react';
import {
  BIOME_CONFIGS,
  BIOME_ORDER,
  type BiomeId,
  type GameMode,
} from '../game/config';
import { DinoIconCanvas } from './DinoIconCanvas';

interface TitleScreenProps {
  audioUnlocked: boolean;
  bestScore: number;
  selectedBiome: BiomeId;
  bestScoresByBiome: Partial<Record<BiomeId, number>>;
  unlockedCount: number;
  muted: boolean;
  onUnlockAudio: () => void;
  onSelectBiome: (biome: BiomeId) => void;
  onSelectMode: (mode: GameMode) => void;
  onOpenStickerBook: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  audioUnlocked,
  bestScore,
  selectedBiome,
  bestScoresByBiome,
  unlockedCount,
  muted,
  onUnlockAudio,
  onSelectBiome,
  onSelectMode,
  onOpenStickerBook,
  onToggleMute,
}: TitleScreenProps) {
  const [showModes, setShowModes] = useState(audioUnlocked);
  const activePalette = BIOME_CONFIGS[selectedBiome].palette;

  const handleBigPlay = () => {
    onUnlockAudio();
    setShowModes(true);
  };

  return (
    <div className="title-screen" data-biome={selectedBiome}>
      {/* Animated sunlit jungle valley + smoking cartoon volcano backdrop */}
      <svg
        className="jungle-backdrop"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="dd-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={activePalette.skyTop} />
            <stop offset="100%" stopColor={activePalette.skyBottom} />
          </linearGradient>
        </defs>
        <rect width="1200" height="800" fill="url(#dd-sky)" />
        {/* Cartoon Volcano */}
        <polygon points="360,720 535,280 665,280 840,720" fill="#4A3B47" />
        <polygon points="600,280 665,280 840,720 650,720" fill="#342833" />
        <ellipse cx="600" cy="280" rx="68" ry="16" fill="#FF6D00" opacity="0.9" />
        <circle className="volcano-puff puff-1" cx="595" cy="230" r="24" fill="#FFFBEB" opacity="0.65" />
        <circle className="volcano-puff puff-2" cx="620" cy="180" r="32" fill="#FFFBEB" opacity="0.45" />
        {/* Layered Jungle Ridges */}
        <ellipse cx="220" cy="750" rx="440" ry="200" fill="#1B5E20" />
        <ellipse cx="980" cy="750" rx="460" ry="210" fill="#1B5E20" />
        <ellipse cx="600" cy="810" rx="580" ry="180" fill="#2E7D32" />
        {/* Swaying Palm Fronds */}
        <g className="frond-left">
          <path d="M-20,760 Q80,580 220,620 Q110,670 30,800 Z" fill="#43A047" />
          <path d="M-10,660 Q110,510 240,565 Q120,600 10,720 Z" fill="#2E7D32" />
        </g>
        <g className="frond-right">
          <path d="M1220,760 Q1120,580 980,620 Q1090,670 1170,800 Z" fill="#43A047" />
          <path d="M1210,660 Q1090,510 960,565 Q1080,600 1190,720 Z" fill="#2E7D32" />
        </g>
      </svg>

      {/* Top-Right Mute Button */}
      <button
        type="button"
        className="wood-circle-btn top-right-btn"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute sound' : 'Mute sound'}
      >
        <span className="btn-icon">{muted ? '🔇' : '🔊'}</span>
      </button>

      {/* Center Content */}
      <div className="title-content">
        <div className="wordmark-row">
          <div className="wordmark-dino left-dino">
            <DinoIconCanvas tier={2} size={74} face="happy_merge" />
          </div>
          <h1 className="wordmark">DINO DROP</h1>
          <div className="wordmark-dino right-dino">
            <DinoIconCanvas tier={11} size={82} face="idle" />
          </div>
        </div>

        {!showModes ? (
          <button
            type="button"
            className="big-play-btn"
            onClick={handleBigPlay}
            aria-label="Play Dino Drop"
          >
            <span className="play-triangle" aria-hidden="true">▶</span>
            <span>PLAY</span>
          </button>
        ) : (
          <>
            <div className="biome-selector" role="group" aria-label="Choose Physics Biome">
              {BIOME_ORDER.map((biomeId) => {
                const cfg = BIOME_CONFIGS[biomeId];
                const isSelected = selectedBiome === biomeId;
                const biomeBest = bestScoresByBiome[biomeId] ?? 0;
                return (
                  <button
                    key={biomeId}
                    type="button"
                    className={`biome-pill ${isSelected ? 'is-selected' : ''}`}
                    data-biome={biomeId}
                    aria-pressed={isSelected}
                    onClick={() => onSelectBiome(biomeId)}
                  >
                    <span className="biome-pill-title">
                      <span aria-hidden="true">{cfg.icon}</span> {cfg.name}
                    </span>
                    <span className="biome-pill-tag">{cfg.tag}</span>
                    {biomeBest > 0 && (
                      <span className="biome-pill-best tabular">🏆 {biomeBest}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mode-cards">
              <button
                type="button"
                className="mode-card mode-hatchling"
                onClick={() => onSelectMode('hatchling')}
                aria-label="Play Hatchling Mode (Free Play)"
              >
                <span className="mode-badge infinity-badge" aria-hidden="true">∞</span>
                <div className="mode-art">
                  <DinoIconCanvas tier={2} size={126} face="happy_merge" />
                </div>
                <span className="mode-title">HATCHLING</span>
                <span className="mode-icons" aria-hidden="true">🪶 ✨ 🥚</span>
              </button>

              <button
                type="button"
                className="mode-card mode-trex"
                onClick={() => onSelectMode('trex')}
                aria-label="Play T-Rex Mode (Classic Challenge)"
              >
                <span className="mode-badge trophy-badge">
                  🏆 <span className="tabular">{bestScore}</span>
                </span>
                <div className="mode-art">
                  <DinoIconCanvas tier={11} size={126} face="idle" />
                </div>
                <span className="mode-title">T-REX</span>
                <span className="mode-icons" aria-hidden="true">👑 ⭐ 🏆</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Corner Dino Sticker Book Button */}
      <button
        type="button"
        className="sticker-corner-btn"
        onClick={onOpenStickerBook}
        aria-label={`Open Dino Sticker Book (${unlockedCount} of 11 unlocked)`}
      >
        <span className="book-emoji" aria-hidden="true">📖</span>
        <span className="book-count tabular">{unlockedCount}/11</span>
      </button>
    </div>
  );
}
