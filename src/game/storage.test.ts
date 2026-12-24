import { describe, expect, it } from 'vitest';
import { GameStorage, STORAGE_KEY, sanitizeSaveData, type StorageLike } from './storage';

function createMemoryBackend(initial?: Record<string, string>): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

describe('storage persistence & validation', () => {
  it('returns clean defaults when storage is empty or malformed', () => {
    const empty = new GameStorage(createMemoryBackend());
    expect(empty.getData()).toEqual({
      version: 1,
      bestScoreTRex: 0,
      unlockedTiers: [],
      muted: false,
      selectedBiome: 'sunny',
      bestScoresByBiome: {},
    });

    const malformed = new GameStorage(createMemoryBackend({ [STORAGE_KEY]: '{not-json' }));
    expect(malformed.getData()).toEqual({
      version: 1,
      bestScoreTRex: 0,
      unlockedTiers: [],
      muted: false,
      selectedBiome: 'sunny',
      bestScoresByBiome: {},
    });
  });

  it('sanitizes invalid scores, out-of-range tiers, duplicates, and bad types', () => {
    const clean = sanitizeSaveData({
      version: 99,
      bestScoreTRex: 412.9,
      unlockedTiers: [5, 1, 5, 0, 12, -3, 2.5, '7', 11],
      muted: true,
    });
    expect(clean).toEqual({
      version: 1,
      bestScoreTRex: 412,
      unlockedTiers: [1, 5, 11],
      muted: true,
      selectedBiome: 'sunny',
      bestScoresByBiome: {},
    });

    const negativeScore = sanitizeSaveData({ bestScoreTRex: -50, muted: 'yes' });
    expect(negativeScore.bestScoreTRex).toBe(0);
    expect(negativeScore.muted).toBe(false);
  });

  it('persists best scores, unlocked tiers, and mute flag under versioned key', () => {
    const backend = createMemoryBackend();
    const s1 = new GameStorage(backend);

    expect(s1.updateBestScore(250)).toBe(true);
    expect(s1.updateBestScore(180)).toBe(false);
    expect(s1.unlockTier(3)).toBe(true);
    expect(s1.unlockTier(1)).toBe(true);
    expect(s1.unlockTier(3)).toBe(false);
    expect(s1.unlockTier(12)).toBe(false);
    s1.setMuted(true);

    const s2 = new GameStorage(backend);
    expect(s2.getBestScore()).toBe(250);
    expect(s2.getUnlockedTiers()).toEqual([1, 3]);
    expect(s2.isMuted()).toBe(true);
  });

  it('falls back silently to in-memory state when localStorage throws', () => {
    const throwingBackend: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const storage = new GameStorage(throwingBackend);
    expect(storage.updateBestScore(999)).toBe(true);
    expect(storage.unlockTier(4)).toBe(true);
    expect(storage.getBestScore()).toBe(999);
    expect(storage.getUnlockedTiers()).toEqual([4]);
  });
});
