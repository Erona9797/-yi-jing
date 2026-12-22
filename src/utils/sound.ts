import type { BoardTheme, GameType, SoundStyle } from '../types';

export type SoundEventType =
  | 'move'
  | 'capture'
  | 'flip'
  | 'royalFlip'
  | 'check'
  | 'matchStart'
  | 'win'
  | 'lose'
  | 'draw'
  | 'click'
  | 'chatMessage';

export interface PlaySoundOptions {
  enabled: boolean;
  volume: number;
  style: SoundStyle;
  gameType?: GameType;
  boardTheme?: BoardTheme;
}

export const ACTIVE_SOUND_STYLES: Exclude<SoundStyle, 'mute'>[] = [
  'wood',
  'jade',
  'bamboo',
  'bronze',
  'guzheng',
  'arcade',
];

export function normalizeSoundStyle(style?: SoundStyle): Exclude<SoundStyle, 'mute'> {
  if (style && style !== 'mute' && ACTIVE_SOUND_STYLES.includes(style)) {
    return style;
  }
  return 'wood';
}

// D major pentatonic scale for Guzheng pluck style (D4, E4, G4, A4, B4, D5)
const PENTATONIC_NOTES = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterBus: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pluckStep = 0;
  private unlockBound = false;

  constructor() {
    this.bindGestureUnlock();
  }

  private bindGestureUnlock() {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;
    const unlock = () => {
      const ctx = this.getOrCreateContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (ctx.state === 'running') {
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('touchstart', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      }
    };
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private getMasterOutput(ctx: AudioContext): AudioNode {
    if (this.masterBus && this.masterBus.context === ctx) {
      return this.masterBus;
    }
    if (typeof ctx.createDynamicsCompressor === 'function') {
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-5, ctx.currentTime);
      limiter.knee.setValueAtTime(12, ctx.currentTime);
      limiter.ratio.setValueAtTime(10, ctx.currentTime);
      limiter.attack.setValueAtTime(0.002, ctx.currentTime);
      limiter.release.setValueAtTime(0.08, ctx.currentTime);
      limiter.connect(ctx.destination);
      this.masterBus = limiter;
      return limiter;
    }
    this.masterBus = ctx.destination;
    return ctx.destination;
  }

  /** Plays a short move + capture sample so the user immediately hears the style's distinct character */
  public playPreview(style: Exclude<SoundStyle, 'mute'>, volume: number) {
    const safeVol = Math.max(85, volume);
    this.play('move', { enabled: true, volume: safeVol, style, gameType: 'xiangqi' });
    window.setTimeout(() => {
      this.play('capture', { enabled: true, volume: safeVol, style, gameType: 'xiangqi' });
    }, 230);
  }

  public play(type: SoundEventType, options: PlaySoundOptions) {
    if (!options.enabled || options.style === 'mute' || options.volume <= 0) return;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            this.renderSound(ctx, type, options);
          }
        })
        .catch(() => {});
      return;
    }

    this.renderSound(ctx, type, options);
  }

  private renderSound(ctx: AudioContext, type: SoundEventType, options: PlaySoundOptions) {
    const now = ctx.currentTime;
    const masterOut = this.getMasterOutput(ctx);
    // Support expanded 0–200% volume slider with stronger default presence routed through master limiter
    const vol = Math.min(2, Math.max(0, options.volume / 100)) * 0.68;
    const style = normalizeSoundStyle(options.style);
    const jitter = 0.975 + Math.random() * 0.05;

    /** Filtered short impact noise burst */
    const playNoise = (
      centerFreq: number,
      q: number,
      duration: number,
      gainScale: number,
      delay = 0,
      filterType: BiquadFilterType = 'bandpass'
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(
        Math.min(ctx.sampleRate * 0.44, Math.max(120, centerFreq * jitter)),
        now + delay
      );
      filter.Q.setValueAtTime(q, now + delay);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0008, now + delay);
      gain.gain.linearRampToValueAtTime(vol * gainScale, now + delay + 0.0018);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterOut);
      src.start(now + delay);
      src.stop(now + delay + duration + 0.02);
    };

    /** Simple oscillator envelope */
    const playTone = (
      freqStart: number,
      freqEnd: number,
      duration: number,
      oscType: OscillatorType = 'sine',
      delay = 0,
      gainScale = 1,
      attack = 0.003,
      useJitter = true
    ) => {
      const pitchMult = useJitter ? jitter : 1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(Math.max(45, freqStart * pitchMult), now + delay);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd * pitchMult),
        now + delay + duration
      );

      gain.gain.setValueAtTime(0.0008, now + delay);
      gain.gain.linearRampToValueAtTime(vol * gainScale, now + delay + attack);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + duration);

      osc.connect(gain);
      gain.connect(masterOut);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.025);
    };

    /** Rich harmonic musical voice (fundamental + warm upper partials) that stays crisp on phone speakers */
    const playMusicalNote = (
      freqStart: number,
      freqEnd: number,
      duration: number,
      delay: number,
      gainScale: number,
      brightness = 0.36
    ) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc3 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const master = ctx.createGain();
      const g2 = ctx.createGain();
      const g3 = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freqStart, now + delay);
      osc1.frequency.exponentialRampToValueAtTime(Math.max(50, freqEnd), now + delay + duration);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freqStart * 2, now + delay);
      osc2.frequency.exponentialRampToValueAtTime(
        Math.max(100, freqEnd * 2),
        now + delay + duration
      );

      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freqStart * 3, now + delay);
      osc3.frequency.exponentialRampToValueAtTime(
        Math.max(150, freqEnd * 3),
        now + delay + duration
      );

      g2.gain.setValueAtTime(brightness, now + delay);
      g3.gain.setValueAtTime(brightness * 0.42, now + delay);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(5400, freqStart * 6.5), now + delay);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(700, freqStart * 2.2),
        now + delay + duration
      );

      master.gain.setValueAtTime(0.0008, now + delay);
      master.gain.linearRampToValueAtTime(vol * gainScale, now + delay + 0.012);
      master.gain.exponentialRampToValueAtTime(0.0008, now + delay + duration);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      osc3.connect(g3);
      g3.connect(filter);
      filter.connect(master);
      master.connect(masterOut);

      osc1.start(now + delay);
      osc2.start(now + delay);
      osc3.start(now + delay);
      osc1.stop(now + delay + duration + 0.03);
      osc2.stop(now + delay + duration + 0.03);
      osc3.stop(now + delay + duration + 0.03);
    };

    /** Plucked string voice (lowpass-swept sawtooth) for Guzheng style */
    const playPluck = (freq: number, duration: number, delay = 0, gainScale = 0.85, bendEnd?: number) => {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now + delay);
      if (bendEnd && bendEnd > 40) {
        osc.frequency.exponentialRampToValueAtTime(bendEnd, now + delay + duration);
        osc2.frequency.exponentialRampToValueAtTime(bendEnd * 2, now + delay + duration);
      }

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 7.5, now + delay);
      filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), now + delay + duration);
      filter.Q.setValueAtTime(2.0, now + delay);

      gain.gain.setValueAtTime(0.0008, now + delay);
      gain.gain.linearRampToValueAtTime(vol * gainScale, now + delay + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + duration);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.32, now + delay);

      osc.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(masterOut);

      osc.start(now + delay);
      osc2.start(now + delay);
      osc.stop(now + delay + duration + 0.03);
      osc2.stop(now + delay + duration + 0.03);
    };

    /** Distinct per-style placement voice */
    const playStyleMove = (delay = 0, intensity = 1) => {
      switch (style) {
        case 'wood':
          // Deep mahogany slap + warm hollow wooden cabinet thud
          playNoise(1380, 1.4, 0.016, 1.15 * intensity, delay);
          playTone(205, 82, 0.068, 'triangle', delay, 1.35 * intensity, 0.002);
          playTone(760, 520, 0.028, 'sine', delay, 0.55 * intensity, 0.0015);
          break;

        case 'jade':
          // Pure crystalline mineral chime — NO muddy low bass, long glassy sparkle
          playNoise(4100, 3.8, 0.008, 0.9 * intensity, delay);
          playTone(2340, 2310, 0.19, 'sine', delay, 0.68 * intensity, 0.0015);
          playTone(3780, 3740, 0.15, 'sine', delay, 0.42 * intensity, 0.0012);
          playTone(5460, 5400, 0.11, 'sine', delay + 0.002, 0.24 * intensity, 0.001);
          break;

        case 'bamboo':
          // Hollow airy bamboo clapper knock ("叩！")
          playNoise(2150, 2.8, 0.009, 0.95 * intensity, delay);
          playTone(580, 495, 0.085, 'sine', delay, 1.1 * intensity, 0.0015);
          playTone(1490, 1340, 0.062, 'triangle', delay, 0.52 * intensity, 0.0015);
          playTone(295, 240, 0.045, 'sine', delay, 0.42 * intensity, 0.002);
          break;

        case 'bronze':
          // Heavy imperial cast-bronze coin/bell strike with inharmonic metal ring
          playNoise(3200, 2.2, 0.012, 0.85 * intensity, delay);
          playTone(960, 952, 0.28, 'sine', delay, 0.66 * intensity, 0.0015);
          playTone(2345, 2328, 0.22, 'sine', delay, 0.44 * intensity, 0.0015);
          playTone(3690, 3660, 0.16, 'sine', delay, 0.26 * intensity, 0.0012);
          playTone(310, 220, 0.055, 'triangle', delay, 0.48 * intensity, 0.002);
          break;

        case 'guzheng': {
          // Melodic Chinese pentatonic string pluck
          const note = PENTATONIC_NOTES[this.pluckStep % PENTATONIC_NOTES.length];
          this.pluckStep += 1;
          playNoise(2800, 2.0, 0.007, 0.45 * intensity, delay);
          playPluck(note, 0.34, delay, 0.78 * intensity);
          break;
        }

        case 'arcade':
          // Punchy, playful retro-modern digital bloop
          playTone(520, 880, 0.065, 'square', delay, 0.34 * intensity, 0.002);
          playTone(780, 1120, 0.055, 'triangle', delay + 0.015, 0.52 * intensity, 0.002);
          break;
      }
    };

    /** Distinct per-style capture voice */
    const playStyleCapture = () => {
      switch (style) {
        case 'wood':
          // Sharp wood-on-wood clack + heavy decisive slam
          playNoise(2100, 2.2, 0.012, 1.1, 0);
          playTone(1150, 720, 0.025, 'sine', 0, 0.65, 0.0015);
          playStyleMove(0.032, 1.3);
          break;

        case 'jade':
          // Double bright jade stones clinking with crystalline shimmer
          playNoise(4600, 4.0, 0.01, 0.95, 0);
          playTone(2680, 2650, 0.24, 'sine', 0, 0.72, 0.0012);
          playTone(4220, 4180, 0.2, 'sine', 0.028, 0.54, 0.0012);
          playTone(6120, 6060, 0.15, 'sine', 0.035, 0.3, 0.001);
          break;

        case 'bamboo':
          // Snappy double bamboo clapper ("叩—叩！")
          playStyleMove(0, 0.92);
          playNoise(2550, 3.0, 0.01, 1.05, 0.062);
          playTone(690, 590, 0.095, 'sine', 0.062, 1.15, 0.0015);
          playTone(1740, 1580, 0.07, 'triangle', 0.062, 0.58, 0.0015);
          break;

        case 'bronze':
          // Deep resonant bronze strike + bright metallic clash overtone
          playNoise(3800, 2.6, 0.016, 1.0, 0);
          playTone(740, 732, 0.36, 'sine', 0, 0.75, 0.0015);
          playTone(1860, 1848, 0.3, 'sine', 0.015, 0.52, 0.0015);
          playTone(3120, 3095, 0.24, 'sine', 0.024, 0.38, 0.0012);
          playTone(4680, 4640, 0.16, 'sine', 0.032, 0.22, 0.0012);
          break;

        case 'guzheng': {
          // Dramatic pentatonic power fifth / octave strum
          const root = PENTATONIC_NOTES[this.pluckStep % 4];
          this.pluckStep += 1;
          playPluck(root, 0.42, 0, 0.8);
          playPluck(root * 1.5, 0.38, 0.042, 0.72);
          playPluck(root * 2.0, 0.34, 0.084, 0.58);
          break;
        }

        case 'arcade':
          // Energetic two-step retro capture pop-zap
          playTone(480, 960, 0.06, 'square', 0, 0.36, 0.002);
          playTone(720, 1440, 0.095, 'square', 0.06, 0.38, 0.002);
          playTone(1080, 1560, 0.09, 'triangle', 0.06, 0.45, 0.002);
          break;
      }
    };

    switch (type) {
      case 'move':
        playStyleMove(0, 1.0);
        break;

      case 'capture':
        playStyleCapture();
        break;

      case 'flip':
        playNoise(2400, 2.2, 0.008, 0.65, 0);
        playStyleMove(0.03, 0.95);
        break;

      case 'royalFlip':
        playStyleCapture();
        playTone(880, 880, 0.24, 'sine', 0.09, 0.38, 0.006);
        break;

      case 'check':
        playStyleMove(0, 1.15);
        if (style === 'arcade') {
          playTone(880, 660, 0.12, 'square', 0.03, 0.34, 0.004);
          playTone(988, 740, 0.16, 'square', 0.14, 0.36, 0.004);
        } else {
          playTone(220, 208, 0.34, 'triangle', 0.02, 0.52, 0.008);
          playTone(587.33, 582, 0.24, 'sine', 0.03, 0.48, 0.008);
          playTone(880, 874, 0.32, 'sine', 0.09, 0.52, 0.008);
        }
        break;

      case 'matchStart': {
        if (style === 'arcade') {
          playTone(523.25, 523.25, 0.1, 'square', 0, 0.38, 0.004, false);
          playTone(659.25, 659.25, 0.1, 'square', 0.09, 0.4, 0.004, false);
          playTone(783.99, 783.99, 0.28, 'triangle', 0.18, 0.65, 0.005, false);
        } else if (style === 'guzheng') {
          playPluck(293.66, 0.36, 0, 0.78);
          playPluck(440.0, 0.38, 0.09, 0.82);
          playPluck(587.33, 0.54, 0.19, 0.9);
        } else {
          // Dignified ceremonial board-open strike + rising open-fifth bell chime (D5 -> A5)
          playStyleMove(0, 1.05);
          playTone(196.0, 130.81, 0.22, 'triangle', 0.01, 0.52, 0.006, false);
          playMusicalNote(587.33, 587.33, 0.3, 0.06, 0.68, 0.38);
          playMusicalNote(880.0, 880.0, 0.48, 0.17, 0.78, 0.42);
        }
        break;
      }

      case 'win': {
        // Brief breathing room so the final piece move / check finishes before the victory fanfare blooms
        const lead = 0.16;
        if (style === 'arcade') {
          playTone(523.25, 523.25, 0.11, 'square', lead, 0.42, 0.004, false);
          playTone(659.25, 659.25, 0.11, 'square', lead + 0.11, 0.44, 0.004, false);
          playTone(783.99, 783.99, 0.12, 'square', lead + 0.22, 0.46, 0.004, false);
          playTone(1046.5, 1046.5, 0.58, 'square', lead + 0.34, 0.42, 0.006, false);
          playTone(1046.5, 1046.5, 0.64, 'triangle', lead + 0.34, 0.85, 0.008, false);
          playTone(1567.98, 1567.98, 0.52, 'triangle', lead + 0.36, 0.45, 0.008, false);
        } else if (style === 'guzheng') {
          playPluck(293.66, 0.32, lead, 0.78);
          playPluck(369.99, 0.32, lead + 0.08, 0.82);
          playPluck(440.0, 0.36, lead + 0.16, 0.86);
          playPluck(587.33, 0.46, lead + 0.25, 0.92);
          playPluck(739.99, 0.52, lead + 0.34, 0.88);
          playPluck(880.0, 0.78, lead + 0.43, 0.96);
          playPluck(1174.66, 0.84, lead + 0.45, 0.68);
        } else {
          // Triumphant ascending imperial fanfare (C5 -> E5 -> G5 -> C6) + shimmering victory chord
          playMusicalNote(523.25, 523.25, 0.2, lead, 0.82, 0.42);
          playMusicalNote(659.25, 659.25, 0.2, lead + 0.12, 0.86, 0.44);
          playMusicalNote(783.99, 783.99, 0.22, lead + 0.24, 0.9, 0.46);
          // Grand crowning major chord (C5 + G5 + C6 + E6)
          playMusicalNote(523.25, 523.25, 0.76, lead + 0.36, 0.56, 0.32);
          playMusicalNote(783.99, 783.99, 0.76, lead + 0.37, 0.54, 0.36);
          playMusicalNote(1046.5, 1046.5, 0.84, lead + 0.36, 0.96, 0.48);
          playTone(1318.51, 1318.51, 0.66, 'sine', lead + 0.4, 0.36, 0.012, false);
        }
        break;
      }

      case 'lose': {
        // Brief breathing room so the final capture/check finishes before the defeat cadence enters
        const lead = 0.16;
        if (style === 'arcade') {
          playTone(659.25, 622.25, 0.14, 'square', lead, 0.38, 0.005, false);
          playTone(587.33, 554.37, 0.14, 'square', lead + 0.15, 0.38, 0.005, false);
          playTone(523.25, 493.88, 0.16, 'square', lead + 0.3, 0.4, 0.005, false);
          playTone(440.0, 349.23, 0.58, 'triangle', lead + 0.47, 0.84, 0.008, false);
          playTone(440.0, 349.23, 0.52, 'square', lead + 0.47, 0.32, 0.008, false);
        } else if (style === 'guzheng') {
          // Poignant descending pentatonic sigh with pitch bend on the final note
          playPluck(587.33, 0.34, lead, 0.84);
          playPluck(493.88, 0.34, lead + 0.14, 0.84);
          playPluck(440.0, 0.38, lead + 0.28, 0.86);
          playPluck(329.63, 0.76, lead + 0.44, 0.92, 293.66);
          playPluck(220.0, 0.82, lead + 0.46, 0.64);
        } else {
          // Unmistakable solemn descending minor cadence (A4 -> G4 -> F4 -> D4 minor chord)
          // Rich midrange harmonics ensure loud, clear playback even on small mobile speakers
          playMusicalNote(440.0, 428.0, 0.24, lead, 0.82, 0.42);
          playMusicalNote(392.0, 381.0, 0.24, lead + 0.18, 0.84, 0.42);
          playMusicalNote(349.23, 339.0, 0.26, lead + 0.36, 0.86, 0.42);
          // Resolving mournful minor chord (D4 + F4 + A4) with gentle downward sigh
          playMusicalNote(293.66, 277.18, 0.82, lead + 0.55, 0.88, 0.44);
          playMusicalNote(349.23, 329.63, 0.74, lead + 0.56, 0.58, 0.34);
          playMusicalNote(440.0, 415.3, 0.68, lead + 0.56, 0.5, 0.32);
        }
        break;
      }

      case 'draw': {
        const lead = 0.16;
        if (style === 'arcade') {
          playTone(587.33, 587.33, 0.13, 'triangle', lead, 0.62, 0.005, false);
          playTone(659.25, 659.25, 0.13, 'triangle', lead + 0.14, 0.62, 0.005, false);
          playTone(587.33, 587.33, 0.42, 'triangle', lead + 0.28, 0.72, 0.008, false);
          playTone(880.0, 880.0, 0.4, 'sine', lead + 0.28, 0.4, 0.008, false);
        } else if (style === 'guzheng') {
          playPluck(392.0, 0.34, lead, 0.76);
          playPluck(587.33, 0.34, lead + 0.02, 0.68);
          playPluck(440.0, 0.34, lead + 0.18, 0.76);
          playPluck(659.25, 0.34, lead + 0.2, 0.68);
          playPluck(392.0, 0.66, lead + 0.36, 0.82);
          playPluck(587.33, 0.66, lead + 0.38, 0.74);
        } else {
          // Poised, calm handshake cadence (D5+A5 -> E5+B5 -> D5+A5)
          playMusicalNote(587.33, 587.33, 0.22, lead, 0.68, 0.36);
          playMusicalNote(880.0, 880.0, 0.22, lead + 0.01, 0.52, 0.32);
          playMusicalNote(659.25, 659.25, 0.22, lead + 0.18, 0.68, 0.36);
          playMusicalNote(987.77, 987.77, 0.22, lead + 0.19, 0.52, 0.32);
          playMusicalNote(587.33, 587.33, 0.58, lead + 0.36, 0.76, 0.38);
          playMusicalNote(880.0, 880.0, 0.58, lead + 0.37, 0.6, 0.34);
        }
        break;
      }

      case 'click':
        if (style === 'arcade') {
          playTone(680, 860, 0.032, 'triangle', 0, 0.32, 0.0015);
        } else if (style === 'jade') {
          playTone(2950, 2900, 0.055, 'sine', 0, 0.3, 0.001);
        } else {
          playNoise(1900, 2.4, 0.006, 0.42, 0);
          playTone(980, 740, 0.018, 'sine', 0, 0.28, 0.0015);
        }
        break;

      case 'chatMessage':
        // Crisp two-tone rising message chime (G5 -> D6 with subtle crystal overtone), completely distinct from piece sounds
        playTone(783.99, 783.99, 0.14, 'sine', 0, 0.48, 0.006);
        playTone(1567.98, 1567.98, 0.09, 'sine', 0, 0.16, 0.005);
        playTone(1174.66, 1174.66, 0.28, 'sine', 0.085, 0.54, 0.006);
        playTone(2349.32, 2349.32, 0.18, 'sine', 0.085, 0.14, 0.005);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
