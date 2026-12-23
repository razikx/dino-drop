import { MAX_TIER, MIN_TIER, type SaveData } from './config';

export const STORAGE_KEY = 'dino-drop:v1:save';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const DEFAULT_SAVE: SaveData = {
  version: 1,
  bestScoreTRex: 0,
  unlockedTiers: [],
  muted: false,
};

export function sanitizeSaveData(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, unlockedTiers: [] };
  }
  const obj = raw as Record<string, unknown>;

  const rawBest = obj.bestScoreTRex;
  const bestScoreTRex =
    typeof rawBest === 'number' && Number.isFinite(rawBest) && rawBest >= 0
      ? Math.floor(rawBest)
      : 0;

  const tierSet = new Set<number>();
  if (Array.isArray(obj.unlockedTiers)) {
    for (const entry of obj.unlockedTiers) {
      if (
        typeof entry === 'number' &&
        Number.isInteger(entry) &&
        entry >= MIN_TIER &&
        entry <= MAX_TIER
      ) {
        tierSet.add(entry);
      }
    }
  }
  const unlockedTiers = Array.from(tierSet).sort((a, b) => a - b);

  const muted = typeof obj.muted === 'boolean' ? obj.muted : false;

  return {
    version: 1,
    bestScoreTRex,
    unlockedTiers,
    muted,
  };
}

function resolveBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or blocked storage
  }
  return null;
}

export class GameStorage {
  private backend: StorageLike | null;
  private cache: SaveData;

  constructor(backend?: StorageLike | null) {
    this.backend = backend === undefined ? resolveBrowserStorage() : backend;
    this.cache = this.load();
  }

  load(): SaveData {
    if (!this.backend) {
      return { ...DEFAULT_SAVE, unlockedTiers: [] };
    }
    try {
      const raw = this.backend.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, unlockedTiers: [] };
      const parsed: unknown = JSON.parse(raw);
      return sanitizeSaveData(parsed);
    } catch {
      return { ...DEFAULT_SAVE, unlockedTiers: [] };
    }
  }

  private persist(): void {
    if (!this.backend) return;
    try {
      this.backend.setItem(STORAGE_KEY, JSON.stringify(this.cache));
    } catch {
      // Silently fall back to in-memory cache on SecurityError / QuotaExceededError
    }
  }

  getData(): SaveData {
    return {
      ...this.cache,
      unlockedTiers: [...this.cache.unlockedTiers],
    };
  }

  getBestScore(): number {
    return this.cache.bestScoreTRex;
  }

  updateBestScore(score: number): boolean {
    const clean = Number.isFinite(score) && score > 0 ? Math.floor(score) : 0;
    if (clean > this.cache.bestScoreTRex) {
      this.cache.bestScoreTRex = clean;
      this.persist();
      return true;
    }
    return false;
  }

  getUnlockedTiers(): number[] {
    return [...this.cache.unlockedTiers];
  }

  unlockTier(tier: number): boolean {
    if (!Number.isInteger(tier) || tier < MIN_TIER || tier > MAX_TIER) {
      return false;
    }
    if (this.cache.unlockedTiers.includes(tier)) {
      return false;
    }
    this.cache.unlockedTiers = [...this.cache.unlockedTiers, tier].sort((a, b) => a - b);
    this.persist();
    return true;
  }

  isMuted(): boolean {
    return this.cache.muted;
  }

  setMuted(muted: boolean): void {
    this.cache.muted = muted;
    this.persist();
  }
}
