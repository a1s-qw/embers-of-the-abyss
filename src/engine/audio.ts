import { sprite } from '../data/embers.json';
import { preferences } from './preferences';
import type { Howl } from 'howler';

type Sample = keyof typeof sprite;
type Bus = 'combat' | 'ui' | 'ambience';
class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  public sfxEnabled = true;
  public musicEnabled = false;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private ensureCtx(): AudioContext | null {
    if (!this.sfxEnabled && !this.musicEnabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.musicBus = this.ctx.createGain();
        this.combatBus = this.ctx.createGain();
        this.musicBus.connect(this.ctx.destination);
        this.combatBus.connect(this.ctx.destination);
        this.syncLevels();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private bank?: Howl;
  private loading = false;
  private last = new Map<string, number>();
  private lastVariant = 0;
  private duckUntil = 0;
  private musicBus?: GainNode;
  private combatBus?: GainNode;

  public syncLevels() {
    if (this.musicBus) this.musicBus.gain.value = this.musicEnabled ? preferences.music / 100 : 0;
    if (this.combatBus) this.combatBus.gain.value = this.sfxEnabled ? preferences.combat / 100 : 0;
    if (!this.sfxEnabled) this.bank?.stop();
  }

  public unlock() {
    const ctx = this.ensureCtx();
    if (!ctx || this.loading || this.bank || !this.sfxEnabled) return;
    this.loading = true;
    import('howler').then(({ Howl }) => {
      const cues: Record<string, [number, number]> = {};
      for (const [name, [offset, duration]] of Object.entries(sprite)) cues[name] = [offset, duration];
      this.bank = new Howl({
        src: ['/assets/embers/armory.mp3'], sprite: cues,
        pool: 10, onloaderror: () => { this.bank?.unload(); this.bank = undefined; }
      });
    }).catch(() => { /* Existing synthesized cues remain available. */ })
      .finally(() => { this.loading = false; });
  }

  // A muted or rate-limited event is handled. Only a missing asset needs the synth fallback.
  private sample(group: string, choices: Sample[], volume: number, gap: number, offset = 0, bus: Bus = 'combat') {
    if (!this.sfxEnabled || !preferences[bus]) return true;
    if (typeof window === 'undefined') return false;
    const now = performance.now();
    if (now - (this.last.get(group) ?? -Infinity) < gap) return true;
    this.last.set(group, now);
    const bank = this.bank;
    if (!bank || bank.state() !== 'loaded') return false;
    const id = bank.play(choices[this.lastVariant++ % choices.length]);
    if (typeof id === 'number') {
      const duck = now < this.duckUntil && bus !== 'ui' ? 0.32 : 1;
      bank.volume(volume * preferences[bus] / 100 * duck / (1 + Math.abs(offset) / 480), id);
      bank.stereo(Math.max(-0.85, Math.min(0.85, offset / 460)), id);
      bank.rate(0.97 + (this.lastVariant % 5) * 0.018, id);
    }
    return true;
  }

  public menu() { this.sample('menu', ['bookOpen', 'metalClick'], 0.32, 90, 0, 'ui'); }
  public phase(stage:number) {
    this.sample('raid-bell',['impactBell_heavy_000'],.58,540);
    this.sample('raid-fall',stage===1?['drawKnife1']:stage===2?['impactGlass_light_000']:['impactMetal_heavy_000'],.8,500);
  }
  public warning(offset: number) { this.sample('warn', ['drawKnife1'], 0.72, 420, offset); }
  public footstep() { this.sample('step', ['impactSoft_medium_000', 'cloth1'], 0.14, 315, 0, 'ambience'); }
  public breakProp(wood: boolean, offset: number) {
    this.sample('break', wood ? ['impactWood_heavy_000','impactPlank_medium_000'] : ['impactGlass_light_000'], 0.5, 65, offset);
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delay = 0
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.combatBus!);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, gainPeak = 0.12) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.max(256, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.45));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.combatBus!);
    src.start(now);
  }

  public playSlash() {
    if (this.sample('swing', ['knifeSlice', 'knifeSlice2'], 0.51, 65)) return;
    this.noise(0.09, 950, 0.11);
    this.tone(240, 85, 0.1, 'sawtooth', 0.08);
  }

  public playHeavySlam() {
    this.sample('slam', ['impactPunch_heavy_000'], 0.72, 110);
    this.noise(0.18, 320, 0.2);
    this.tone(140, 38, 0.22, 'sawtooth', 0.18);
  }

  public playBow() {
    this.sample('string', ['cloth1', 'drawKnife1'], 0.18, 70);
    this.noise(0.06, 2200, 0.08);
    this.tone(620, 290, 0.07, 'triangle', 0.09);
  }

  public playSpell(element: string) {
    if (element === 'fire') {
      this.noise(0.14, 650, 0.13);
      this.tone(360, 110, 0.15, 'sawtooth', 0.1);
    } else if (element === 'lightning') {
      this.noise(0.08, 3200, 0.12);
      this.tone(980, 340, 0.09, 'square', 0.08);
    } else if (element === 'cold') {
      this.tone(1100, 620, 0.12, 'sine', 0.11);
      this.tone(1650, 920, 0.1, 'triangle', 0.06, 0.02);
    } else {
      this.tone(540, 260, 0.11, 'sine', 0.1);
    }
  }

  public playHit(isCrit = false, material = 'flesh', offset = 0) {
    const choices: Sample[] = material === 'wood' ? ['impactWood_light_000', 'impactWood_heavy_000']
      : material === 'bone' ? ['chop', 'impactPlank_medium_000']
      : material === 'ice' ? ['impactGlass_heavy_000', 'impactGlass_light_000']
      : material === 'armor' ? ['impactMetal_light_000', 'impactMetal_light_001']
      : ['impactPunch_medium_000', 'impactPunch_medium_001'];
    if (this.sample(isCrit ? 'critical' : 'hit', isCrit ? ['impactMetal_heavy_000', 'impactPunch_heavy_000'] : choices,
      isCrit ? 0.65 : 0.42, isCrit ? 85 : 52, offset)) return;
    if (isCrit) {
      this.noise(0.11, 1400, 0.16);
      this.tone(320, 90, 0.12, 'square', 0.13);
      this.tone(740, 520, 0.08, 'triangle', 0.09, 0.02);
    } else {
      this.noise(0.055, 800, 0.08);
      this.tone(190, 80, 0.06, 'triangle', 0.07);
    }
  }

  public playPlayerHurt() {
    this.noise(0.12, 380, 0.16);
    this.tone(155, 58, 0.16, 'sawtooth', 0.15);
  }

  public playDash() {
    this.sample('dash', ['cloth1'], 0.34, 120);
    this.noise(0.09, 1500, 0.09);
    this.tone(310, 520, 0.09, 'sine', 0.07);
  }

  public playCoin() {
    if (this.sample('coin', ['handleCoins'], 0.31, 140, 0, 'ui')) return;
    this.tone(1180, 1560, 0.06, 'sine', 0.07);
    this.tone(1580, 2090, 0.08, 'sine', 0.06, 0.045);
  }

  public playPotion() {
    this.tone(360, 580, 0.09, 'sine', 0.1);
    this.tone(520, 860, 0.11, 'sine', 0.09, 0.07);
  }

  public playLegendaryDrop() {
    if (this.sample('drop', ['impactBell_heavy_000'], 0.62, 450, 0, 'ui')) {
      if (typeof window !== 'undefined' && this.sfxEnabled && preferences.ui) this.duckUntil = performance.now() + 380;
      return;
    }
    // Iconic Diablo-like resonant metallic beam chord
    this.noise(0.22, 1800, 0.12);
    const notes = [293.66, 440, 587.33, 739.99, 880, 1174.66];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.005, 0.65, idx % 2 === 0 ? 'triangle' : 'sine', 0.11, idx * 0.055);
    });
  }

  public playRuneDrop() {
    this.tone(659.25, 987.77, 0.22, 'triangle', 0.12);
    this.tone(1318.5, 1318.5, 0.32, 'sine', 0.1, 0.08);
  }

  public playCraft() {
    if (this.sample('craft', ['impactMetal_heavy_000'], 0.54, 100, 0, 'ui')) return;
    this.noise(0.09, 2400, 0.15);
    this.tone(880, 440, 0.14, 'square', 0.1);
    this.tone(1320, 1760, 0.2, 'triangle', 0.09, 0.07);
  }

  public playLevelUp() {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    chord.forEach((freq, i) => {
      this.tone(freq, freq, 0.55, 'triangle', 0.11, i * 0.07);
    });
  }

  public setMusic(enabled: boolean) {
    this.musicEnabled = enabled;
    this.syncLevels();
    if (!enabled) {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      return;
    }
    this.ensureCtx();
    if (this.musicTimer !== null) return;
    // Tristram-inspired dark acoustic minor arpeggio loop
    const scale = [146.83, 174.61, 220.0, 261.63, 246.94, 220.0, 164.81, 138.59];
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const note = scale[this.musicStep % scale.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);
      osc.connect(gain);
      gain.connect(this.musicBus!);
      osc.start(now);
      osc.stop(now + 0.65);

      if (this.musicStep % 8 === 0) {
        const drone = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        drone.type = 'sine';
        drone.frequency.setValueAtTime(73.42, now);
        dGain.gain.setValueAtTime(0.001, now);
        dGain.gain.linearRampToValueAtTime(0.04, now + 0.4);
        dGain.gain.exponentialRampToValueAtTime(0.001, now + 3.6);
        drone.connect(dGain);
        dGain.connect(this.musicBus!);
        drone.start(now);
        drone.stop(now + 3.7);
      }
      this.musicStep++;
    }, 480);
  }
}

export const soundEngine = new RetroAudioEngine();
