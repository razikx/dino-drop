// Zero-asset Web Audio API synthesizer with iPad Safari unlock & thud throttling

const PENTATONIC_HZ = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
];

const THUD_COOLDOWN_MS = 60;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

export class AudioManager {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private unlocked = false;
  private lastThudAt = 0;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  // Must be called synchronously inside a user pointer/click handler for iOS Safari
  unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.unlocked) {
        const buffer = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.ctx.destination);
        src.start(0);
        this.unlocked = true;
      }
    } catch {
      // Audio unavailable in headless/restricted environment
    }
  }

  private getReadyContext(): AudioContext | null {
    if (this.muted || !this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec = 0,
  ): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  }

  playUnlock(): void {
    this.unlock();
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.18, 0);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.18, 0.07);
    this.playTone(783.99, 783.99, 0.22, 'triangle', 0.2, 0.14);
  }

  playDrop(): void {
    this.playTone(460, 230, 0.13, 'sine', 0.14);
  }

  playThud(impactSpeed: number): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastThudAt < THUD_COOLDOWN_MS) return;
    this.lastThudAt = now;

    const ctx = this.getReadyContext();
    if (!ctx) return;

    const intensity = Math.min(1, Math.max(0.15, (impactSpeed - 1.5) / 8));
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 + intensity * 60, start);
    osc.frequency.exponentialRampToValueAtTime(62, start + 0.075);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.16 * intensity, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.09);
  }

  playMerge(newTier: number, comboCount: number): void {
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, newTier - 2 + (comboCount - 1)));
    const baseFreq = PENTATONIC_HZ[idx];
    // Marimba-like fundamental + warm octave harmonic
    this.playTone(baseFreq, baseFreq * 1.01, 0.24, 'triangle', 0.22, 0);
    this.playTone(baseFreq * 2, baseFreq * 2, 0.11, 'sine', 0.08, 0.01);

    if (newTier >= 8) {
      // Cheerful chord arpeggio + playful low synth roar
      this.playTone(523.25, 523.25, 0.18, 'triangle', 0.15, 0.06);
      this.playTone(659.25, 659.25, 0.18, 'triangle', 0.15, 0.13);
      this.playTone(783.99, 783.99, 0.24, 'triangle', 0.16, 0.2);
      this.playTone(155, 88, 0.28, 'sawtooth', 0.08, 0.12);
    }
  }

  playSupernova(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((hz, i) => {
      this.playTone(hz, hz * 1.02, 0.28, 'triangle', 0.19, i * 0.075);
    });
    this.playTone(140, 68, 0.4, 'sawtooth', 0.1, 0.1);
  }

  playSwap(): void {
    this.playTone(392, 523.25, 0.09, 'sine', 0.13, 0);
    this.playTone(523.25, 659.25, 0.09, 'sine', 0.12, 0.055);
  }

  playRumble(): void {
    this.playTone(110, 58, 0.32, 'sawtooth', 0.12, 0);
    this.playTone(90, 48, 0.35, 'triangle', 0.15, 0.06);
  }

  playMeteor(): void {
    this.playTone(880, 220, 0.22, 'sine', 0.15, 0);
    this.playTone(320, 120, 0.18, 'triangle', 0.16, 0.18);
  }

  playRescue(): void {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
    notes.forEach((hz, i) => {
      this.playTone(hz, hz, 0.16, 'sine', 0.13, i * 0.065);
    });
  }

  playFinalePop(index: number): void {
    const hz = PENTATONIC_HZ[index % PENTATONIC_HZ.length];
    this.playTone(hz, hz * 1.12, 0.12, 'triangle', 0.16, 0);
  }

  playLockedTap(): void {
    this.playTone(190, 130, 0.06, 'triangle', 0.1, 0);
  }

  playDinoVoice(tier: number): void {
    this.unlock();
    if (tier <= 2) {
      // Cute egg/hatchling chirp
      this.playTone(680, 960, 0.1, 'sine', 0.16, 0);
      this.playTone(760, 1080, 0.11, 'sine', 0.14, 0.09);
    } else if (tier <= 4) {
      // Playful squeak / raptor yip
      this.playTone(540, 820, 0.12, 'triangle', 0.17, 0);
      this.playTone(640, 420, 0.14, 'triangle', 0.15, 0.09);
    } else if (tier <= 6) {
      // Frilly trill / ankylo thump-grunt
      this.playTone(340, 480, 0.14, 'triangle', 0.16, 0);
      this.playTone(260, 180, 0.16, 'sawtooth', 0.08, 0.08);
    } else if (tier <= 8) {
      // Musical stego/para horn honk
      this.playTone(293.66, 392.0, 0.22, 'triangle', 0.18, 0);
      this.playTone(392.0, 329.63, 0.18, 'sine', 0.15, 0.14);
    } else if (tier <= 10) {
      // Deep gentle giant hum
      this.playTone(196.0, 246.94, 0.28, 'triangle', 0.2, 0);
      this.playTone(146.83, 130.81, 0.3, 'sine', 0.16, 0.1);
    } else {
      // King T-Rex friendly royal roar + crown twinkle
      this.playTone(170, 95, 0.34, 'sawtooth', 0.12, 0);
      this.playTone(130, 72, 0.36, 'triangle', 0.18, 0.04);
      this.playTone(880, 1046.5, 0.18, 'sine', 0.14, 0.16);
    }
  }

  playRainbowMerge(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((hz, i) => {
      this.playTone(hz, hz * 1.06, 0.16, 'triangle', 0.15, i * 0.045);
    });
  }

  playGoldenMerge(): void {
    this.playTone(783.99, 1046.5, 0.14, 'triangle', 0.17, 0);
    this.playTone(1046.5, 1567.98, 0.22, 'sine', 0.16, 0.07);
    this.playTone(1318.5, 1567.98, 0.16, 'sine', 0.11, 0.14);
  }

  playTremor(): void {
    this.playTone(78, 42, 0.34, 'sawtooth', 0.11, 0);
    this.playTone(108, 52, 0.38, 'triangle', 0.14, 0.05);
  }
}
