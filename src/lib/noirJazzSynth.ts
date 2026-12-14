/**
 * Lightweight Web Audio API 1940s Noir Jazz Lounge ambient synthesizer + vinyl crackle generator.
 * Used seamlessly as a fallback when YouTube IFrame embedding is offline or blocked,
 * or when the user prefers standalone synth mode without external streams.
 */

interface ChordStep {
  bass: [number, number];
  voicing: number[];
}

// Late-night smoky minor-jazz progression (~62 BPM): Dm9 -> G13 -> Cmaj9 -> A7b9
const NOIR_PROGRESSION: ChordStep[] = [
  { bass: [73.42, 87.31], voicing: [146.83, 174.61, 220.0, 261.63, 329.63] },
  { bass: [98.0, 123.47], voicing: [174.61, 196.0, 246.94, 329.63, 440.0] },
  { bass: [65.41, 82.41], voicing: [130.81, 164.81, 196.0, 246.94, 293.66] },
  { bass: [55.0, 69.3], voicing: [110.0, 196.0, 233.08, 277.18, 349.23] },
];

export class NoirJazzSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private vinylGain: GainNode | null = null;
  private vinylSource: AudioBufferSourceNode | null = null;
  private timer: number | null = null;
  private stepIdx = 0;
  private active = false;
  private currentVolume = 0.35;
  private isMuted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;

    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;

    const ctx = new Ctor();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.ratio.value = 3;

    const master = ctx.createGain();
    master.gain.value = 0;

    compressor.connect(master);
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    this.startVinylLoop(ctx, compressor);
    return ctx;
  }

  private startVinylLoop(ctx: AudioContext, dest: AudioNode) {
    // 2.5s seamless stereo crackle & subtle warm tape hiss buffer
    const seconds = 2.5;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      const crackle = Math.random() < 0.0014 ? (Math.random() * 0.45 - 0.225) : 0;
      data[i] = last * 0.14 + crackle;
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1650;
    filter.Q.value = 0.7;

    const vGain = ctx.createGain();
    vGain.gain.value = 0.08;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(filter);
    filter.connect(vGain);
    vGain.connect(dest);
    src.start();

    this.vinylGain = vGain;
    this.vinylSource = src;
  }

  private scheduleBar(ctx: AudioContext, dest: AudioNode, step: ChordStep) {
    const now = ctx.currentTime;
    const barDuration = 3.85;

    // Warm muted Rhodes/Jazz piano chord pad
    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.setValueAtTime(860, now);
    chordFilter.frequency.exponentialRampToValueAtTime(420, now + barDuration * 0.9);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(0.055, now + 0.35);
    chordGain.gain.exponentialRampToValueAtTime(0.0008, now + barDuration - 0.1);
    chordFilter.connect(chordGain);
    chordGain.connect(dest);

    step.voicing.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * 3.5;
      osc.connect(chordFilter);
      osc.start(now + idx * 0.045);
      osc.stop(now + barDuration);
    });

    // Two gentle upright walking bass pulses per bar
    step.bass.forEach((bassFreq, bi) => {
      const t0 = now + bi * (barDuration / 2);
      const bOsc = ctx.createOscillator();
      const bFilter = ctx.createBiquadFilter();
      const bGain = ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.value = bassFreq;
      bFilter.type = 'lowpass';
      bFilter.frequency.value = 240;

      bGain.gain.setValueAtTime(0.0001, t0);
      bGain.gain.linearRampToValueAtTime(0.16, t0 + 0.08);
      bGain.gain.exponentialRampToValueAtTime(0.0008, t0 + barDuration / 2 - 0.12);

      bOsc.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(dest);
      bOsc.start(t0);
      bOsc.stop(t0 + barDuration / 2 - 0.05);
    });
  }

  public async start(volumePercent: number, muted: boolean): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    this.currentVolume = Math.max(0, Math.min(1, volumePercent / 100));
    this.isMuted = muted;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return false;
    }

    if (ctx.state !== 'running') {
      return false;
    }

    const targetGain = this.isMuted ? 0 : this.currentVolume * 0.65;
    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.25);

    if (!this.active) {
      this.active = true;
      const playStep = () => {
        if (!this.ctx || !this.masterGain || !this.active) return;
        const step = NOIR_PROGRESSION[this.stepIdx % NOIR_PROGRESSION.length];
        this.stepIdx += 1;
        this.scheduleBar(this.ctx, this.masterGain, step);
      };
      playStep();
      this.timer = window.setInterval(playStep, 3850);
    }
    return true;
  }

  public pause() {
    this.active = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    }
  }

  public setVolume(volumePercent: number, muted: boolean) {
    this.currentVolume = Math.max(0, Math.min(1, volumePercent / 100));
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      const targetGain = muted ? 0 : this.currentVolume * 0.65;
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
    }
  }

  public destroy() {
    this.pause();
    if (this.vinylSource) {
      try {
        this.vinylSource.stop();
      } catch {
        // ignore if already stopped
      }
      this.vinylSource = null;
    }
    if (this.vinylGain) {
      this.vinylGain.disconnect();
      this.vinylGain = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
