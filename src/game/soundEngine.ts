// Web Audio API synthesizer + custom uploaded audio buffer playback for Familiada LED.
// Zero external audio dependencies; unlocks cleanly on first user interaction.

import {
  clearAllCustomSoundsFromDb,
  deleteCustomSoundFromDb,
  loadAllCustomSoundsFromDb,
  saveCustomSoundToDb,
  type CustomSoundInfo,
  type SoundEffectKey,
  type StoredCustomSound,
} from './customSounds';

interface CustomAudioSlot {
  name: string;
  mime: string;
  volume: number;
  raw: ArrayBuffer;
  buffer: AudioBuffer | null;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private customSlots = new Map<SoundEffectKey, CustomAudioSlot>();
  private hydratePromise: Promise<void> | null = null;
  public muted = false;

  private ensureContext(ignoreMute = false): AudioContext | null {
    if (!ignoreMute && this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public async hydrateFromDb(): Promise<Record<string, CustomSoundInfo>> {
    if (!this.hydratePromise) {
      this.hydratePromise = (async () => {
        const stored = await loadAllCustomSoundsFromDb();
        for (const item of stored) {
          this.customSlots.set(item.key, {
            name: item.name,
            mime: item.mime,
            volume: item.volume,
            raw: item.data,
            buffer: null,
          });
        }
      })();
    }
    await this.hydratePromise;
    return this.getCustomInfoMap();
  }

  public getCustomInfoMap(): Record<string, CustomSoundInfo> {
    const out: Record<string, CustomSoundInfo> = {};
    this.customSlots.forEach((slot, key) => {
      out[key] = { key, name: slot.name, volume: slot.volume };
    });
    return out;
  }

  public async setCustomSound(entry: StoredCustomSound): Promise<{ saved: boolean }> {
    const ctx = this.ensureContext(true);
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemutaran Web Audio.');
    }
    let decoded: AudioBuffer;
    try {
      decoded = await ctx.decodeAudioData(entry.data.slice(0));
    } catch {
      throw new Error('File audio tidak valid atau format codec tidak didukung browser.');
    }

    const slot: CustomAudioSlot = {
      name: entry.name,
      mime: entry.mime,
      volume: entry.volume,
      raw: entry.data.slice(0),
      buffer: decoded,
    };
    this.customSlots.set(entry.key, slot);
    const saved = await saveCustomSoundToDb(entry);
    return { saved };
  }

  public async setCustomVolume(key: SoundEffectKey, volume: number): Promise<void> {
    const slot = this.customSlots.get(key);
    if (!slot) return;
    const clamped = Math.max(0, Math.min(1, volume));
    slot.volume = clamped;
    await saveCustomSoundToDb({
      key,
      name: slot.name,
      mime: slot.mime,
      volume: clamped,
      data: slot.raw,
    });
  }

  public async removeCustomSound(key: SoundEffectKey): Promise<void> {
    this.customSlots.delete(key);
    await deleteCustomSoundFromDb(key);
  }

  public async clearAllCustomSounds(): Promise<void> {
    this.customSlots.clear();
    await clearAllCustomSoundsFromDb();
  }

  private playCustomIfAvailable(key: SoundEffectKey, ignoreMute = false): boolean {
    const slot = this.customSlots.get(key);
    if (!slot) return false;
    const ctx = this.ensureContext(ignoreMute);
    if (!ctx) return true; // muted, swallow default synth

    const startBuffer = (buf: AudioBuffer) => {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buf;
      gain.gain.setValueAtTime(slot.volume, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
    };

    if (slot.buffer) {
      startBuffer(slot.buffer);
      return true;
    }

    // Lazily decode audio loaded from IndexedDB on first play
    ctx
      .decodeAudioData(slot.raw.slice(0))
      .then((buf) => {
        slot.buffer = buf;
        startBuffer(buf);
      })
      .catch(() => {
        // ignore decode error on stale entry
      });
    return true;
  }

  // Test helper triggered from Upload Sound Effect modal
  public preview(key: SoundEffectKey): void {
    const prevMuted = this.muted;
    this.muted = false;
    try {
      switch (key) {
        case 'correct':
          this.playCorrect(1);
          break;
        case 'buzzer':
          this.playBuzzer();
          break;
        case 'duplicate':
          this.playDuplicate();
          break;
        case 'flip':
          this.playFlip();
          break;
        case 'introFanfare':
          this.playIntroFanfare();
          break;
        case 'bankAward':
          this.playBankAward();
          break;
        case 'tick':
          this.playTick(false);
          break;
        case 'fastScore':
          this.playFastScore(35);
          break;
        case 'victory':
          this.playVictory();
          break;
      }
    } finally {
      this.muted = prevMuted;
    }
  }

  // Classic two-tone bright chime when an answer is revealed
  public playCorrect(rank = 1): void {
    if (this.playCustomIfAvailable('correct')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = rank === 1 ? 659.25 : 587.33; // E5 for #1, D5 otherwise
    const secondFreq = rank === 1 ? 987.77 : 880.0; // B5 / A5

    const playBell = (freq: number, start: number, dur: number, vol: number) => {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc2.start(start);
      osc.stop(start + dur + 0.02);
      osc2.stop(start + dur + 0.02);
    };

    playBell(baseFreq, now, 0.45, 0.2);
    playBell(secondFreq, now + 0.09, 0.65, 0.16);
  }

  // Iconic harsh low dual-sawtooth game-show X buzzer
  public playBuzzer(): void {
    if (this.playCustomIfAvailable('buzzer')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(118, now);
    osc2.frequency.setValueAtTime(124, now); // Slight detune for authentic buzz roughness

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    gain.gain.setValueAtTime(0.22, now + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.58);
    osc2.stop(now + 0.58);
  }

  // Quick mechanical double-honk for Fast Money duplicate answer
  public playDuplicate(): void {
    if (this.playCustomIfAvailable('duplicate')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.16].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  // Subtle LED reveal sweep tick
  public playFlip(): void {
    if (this.playCustomIfAvailable('flip')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.045);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // Opening / start game retro brass-synth fanfare
  public playIntroFanfare(): void {
    if (this.playCustomIfAvailable('introFanfare')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [
      { f: 392.0, t: 0.0, d: 0.16 }, // G4
      { f: 523.25, t: 0.13, d: 0.16 }, // C5
      { f: 659.25, t: 0.26, d: 0.18 }, // E5
      { f: 783.99, t: 0.4, d: 0.48 }, // G5
      { f: 659.25, t: 0.56, d: 0.12 },
      { f: 1046.5, t: 0.68, d: 0.72 }, // C6
    ];

    notes.forEach(({ f, t, d }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + t);
      gain.gain.setValueAtTime(0.001, now + t);
      gain.gain.exponentialRampToValueAtTime(0.14, now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + d + 0.02);
    });
  }

  // Bank awarded / round win ascending chord
  public playBankAward(): void {
    if (this.playCustomIfAvailable('bankAward')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  // Fast Money mechanical clock tick
  public playTick(urgent = false): void {
    if (this.playCustomIfAvailable('tick')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(urgent ? 1240 : 880, now);
    gain.gain.setValueAtTime(urgent ? 0.09 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  // Fast Money score reveal blip
  public playFastScore(points: number): void {
    if (points <= 0) {
      this.playBuzzer();
      return;
    }
    if (this.playCustomIfAvailable('fastScore')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = 440 + Math.min(points, 60) * 8;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Big celebration chime for winning Fast Money (>= 200 pts)
  public playVictory(): void {
    if (this.playCustomIfAvailable('victory')) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
    seq.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }
}

export const soundEngine = new SoundEngine();
