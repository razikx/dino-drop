import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameOverModal } from './components/GameOverModal';
import { StickerBook } from './components/StickerBook';
import { TitleScreen } from './components/TitleScreen';
import { AudioManager } from './game/audio';
import { CANVAS_HEIGHT, CANVAS_WIDTH, type BiomeId, type GameMode, type HudSnapshot } from './game/config';
import { GameEngine } from './game/engine';
import { CanvasRenderer } from './game/renderer';
import { observeResize } from './game/observeResize';
import { GameStorage } from './game/storage';

function toLogicalCoords(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_WIDTH,
    y: ((clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_HEIGHT,
  };
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const audioRef = useRef<AudioManager | null>(null);
  const storageRef = useRef<GameStorage | null>(null);

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [showStickerBook, setShowStickerBook] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const initialStorage = new GameStorage();
    storageRef.current = initialStorage;
    return {
      mode: 'trex',
      phase: 'TITLE',
      inputMode: 'AIMING',
      biome: initialStorage.getSelectedBiome(),
      score: 0,
      bestScore: initialStorage.getBestScore(),
      biomeBestScore: initialStorage.getBiomeBestScore(initialStorage.getSelectedBiome()),
      bestScoresByBiome: initialStorage.getBestScoresByBiome(),
      isNewBest: false,
      isNewBiomeBest: false,
      highestTierThisRun: 1,
      nextTier: 2,
      nextSpecial: 'none',
      activeTier: 1,
      activeSpecial: 'none',
      canSwap: false,
      rumbleCharges: 3,
      rumbleCooldownSec: 0,
      rumbleCooldownProgress: 1,
      meteorCharges: 0,
      meteorProgress: 0,
      hasMeteorTargets: false,
      unlockedTiers: initialStorage.getUnlockedTiers(),
      newlyUnlockedTier: null,
      dangerSecondsLeft: null,
      muted: initialStorage.isMuted(),
    };
  });

  // Mount CanvasRenderer & GameEngine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const storage = storageRef.current ?? new GameStorage();
    storageRef.current = storage;
    const audio = new AudioManager(storage.isMuted());
    audioRef.current = audio;

    let renderer: CanvasRenderer;
    try {
      renderer = new CanvasRenderer(canvas);
    } catch {
      return; // No 2D context: keep the menus usable instead of crashing.
    }
    const engine = new GameEngine({ renderer, audio, storage });
    engineRef.current = engine;

    const unsubscribe = engine.subscribeHud(setHud);
    engine.startLoop();

    const updateSize = () => {
      const wrap = stageWrapRef.current;
      if (!wrap) return;
      const availW = Math.max(120, wrap.clientWidth);
      const availH = Math.max(160, wrap.clientHeight);
      const aspect = CANVAS_WIDTH / CANVAS_HEIGHT;
      let cssW = availW;
      let cssH = cssW / aspect;
      if (cssH > availH) {
        cssH = availH;
        cssW = cssH * aspect;
      }
      canvas.style.width = `${Math.floor(cssW)}px`;
      canvas.style.height = `${Math.floor(cssH)}px`;
      renderer.resize(Math.floor(cssW), Math.floor(cssH));
    };

    updateSize();
    const stopObserving = stageWrapRef.current
      ? observeResize(stageWrapRef.current, updateSize)
      : () => undefined;

    return () => {
      stopObserving();
      unsubscribe();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleUnlockAudio = useCallback(() => {
    audioRef.current?.playUnlock();
    setAudioUnlocked(true);
  }, []);

  const handleSelectBiome = useCallback((biome: BiomeId) => {
    audioRef.current?.unlock();
    engineRef.current?.setBiome(biome);
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    audioRef.current?.unlock();
    setAudioUnlocked(true);
    engineRef.current?.start(mode);
  }, []);

  const handleOpenStickerBook = useCallback(() => {
    audioRef.current?.unlock();
    if (hud.phase === 'PLAYING') {
      engineRef.current?.pause();
    }
    setShowStickerBook(true);
  }, [hud.phase]);

  const handleCloseStickerBook = useCallback(() => {
    setShowStickerBook(false);
  }, []);

  const handleBoopDino = useCallback((tier: number) => {
    audioRef.current?.playDinoVoice(tier);
  }, []);

  const handleTapLocked = useCallback(() => {
    audioRef.current?.playLockedTap();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handlePause = useCallback(() => engineRef.current?.pause(), []);
  const handleResume = useCallback(() => engineRef.current?.resume(), []);
  const handleRestart = useCallback(() => engineRef.current?.restart(), []);
  const handleGoHome = useCallback(() => engineRef.current?.goHome(), []);
  const handleRumble = useCallback(() => engineRef.current?.triggerRumble(), []);
  const handleSwap = useCallback(() => engineRef.current?.triggerSwap(), []);
  const handleToggleMeteor = useCallback(() => engineRef.current?.toggleMeteorMode(), []);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = toLogicalCoords(canvas, e.clientX, e.clientY);
    engineRef.current?.onPointerDown(pt.x, pt.y, e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = toLogicalCoords(canvas, e.clientX, e.clientY);
    engineRef.current?.onPointerMove(pt.x, pt.y, e.pointerId);
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    const pt = toLogicalCoords(canvas, e.clientX, e.clientY);
    engineRef.current?.onPointerUp(pt.x, pt.y, e.pointerId);
  }, []);

  const onPointerCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    engineRef.current?.onPointerCancel(e.pointerId);
  }, []);

  const isTitle = hud.phase === 'TITLE';

  return (
    <div className="app-root">
      {/* Keep canvas mounted cleanly; display inside GameHUD when not on Title */}
      <div className={isTitle ? 'hidden-stage' : 'visible-stage'}>
        <GameHUD
          hud={hud}
          canvasSlot={
            <div ref={stageWrapRef} className="canvas-wrap">
              <canvas
                ref={canvasRef}
                className="game-canvas"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
              />
            </div>
          }
          onPause={handlePause}
          onResume={handleResume}
          onRestart={handleRestart}
          onGoHome={handleGoHome}
          onOpenStickerBook={handleOpenStickerBook}
          onToggleMute={handleToggleMute}
          onRumble={handleRumble}
          onSwap={handleSwap}
          onToggleMeteor={handleToggleMeteor}
        />
      </div>

      {isTitle && (
        <TitleScreen
          audioUnlocked={audioUnlocked}
          bestScore={hud.bestScore}
          selectedBiome={hud.biome}
          bestScoresByBiome={hud.bestScoresByBiome}
          unlockedCount={hud.unlockedTiers.length}
          muted={hud.muted}
          onUnlockAudio={handleUnlockAudio}
          onSelectBiome={handleSelectBiome}
          onSelectMode={handleSelectMode}
          onOpenStickerBook={handleOpenStickerBook}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.phase === 'GAME_OVER' && (
        <GameOverModal
          score={hud.score}
          bestScore={hud.bestScore}
          isNewBest={hud.isNewBest}
          highestTier={hud.highestTierThisRun}
          onReplay={handleRestart}
          onHome={handleGoHome}
        />
      )}

      {showStickerBook && (
        <StickerBook
          unlockedTiers={hud.unlockedTiers}
          onClose={handleCloseStickerBook}
          onBoopDino={handleBoopDino}
          onTapLocked={handleTapLocked}
        />
      )}
    </div>
  );
}

export default App;
