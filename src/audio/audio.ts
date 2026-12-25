/**
 * Synthesised OR sounds via the Web Audio API (no audio files).
 * Browsers block audio until a user gesture, so call unlock() from a click.
 */
class SimAudio {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private dopplerTone: { oscillator: OscillatorNode; gain: GainNode } | null = null;
  get dopplerActive() { return !!this.dopplerTone; }

  doppler(flow: number, phase: number) {
    if (!this.ctx) return;
    if (flow <= 0.08) {
      if (this.dopplerTone) {
        this.dopplerTone.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
        this.dopplerTone.oscillator.stop(this.ctx.currentTime + 0.05);
        this.dopplerTone = null;
      }
      return;
    }
    if (!this.dopplerTone) {
      const oscillator = this.ctx.createOscillator();
      oscillator.type = 'triangle';
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      oscillator.connect(gain).connect(this.master);
      oscillator.start();
      this.dopplerTone = { oscillator, gain };
    }
    const pulse = Math.exp(-30 * (phase - 0.18) ** 2);
    const time = this.ctx.currentTime;
    this.dopplerTone.oscillator.frequency.setTargetAtTime(235 + 420 * pulse * flow, time, 0.03);
    this.dopplerTone.gain.gain.setTargetAtTime((0.045 + 0.15 * pulse) * flow, time, 0.03);
  }

  private noise!: AudioBuffer;
  private loops = new Map<string, { gain: GainNode; stop: () => void }>();

  unlock() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  private noiseSource(loop = false) {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    src.loop = loop;
    return src;
  }

  /** Short bright snip (scissors). */
  snip() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.noiseSource();
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    src.connect(hp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.08);
  }

  /** Soft click (adhesion snapping, UI). */
  tick(freq = 1800, vol = 0.25) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.06);
  }

  /** Start/stop a named continuous sound: 'suction' hiss or 'bipolar' buzz. */
  loop(name: 'suction' | 'bipolar', on: boolean) {
    if (!this.ctx) return;
    const existing = this.loops.get(name);
    if (on && existing) return;
    if (!on) {
      if (existing) {
        const t = this.ctx.currentTime;
        existing.gain.gain.setTargetAtTime(0, t, 0.03);
        setTimeout(existing.stop, 200);
        this.loops.delete(name);
      }
      return;
    }
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.master);
    const t = this.ctx.currentTime;
    let stop: () => void;
    if (name === 'suction') {
      const src = this.noiseSource(true);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1200;
      bp.Q.value = 0.6;
      src.connect(bp).connect(gain);
      src.start();
      gain.gain.setTargetAtTime(0.22, t, 0.04);
      stop = () => src.stop();
    } else {
      const o = this.ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = 220;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      o.connect(lp).connect(gain);
      o.start();
      gain.gain.setTargetAtTime(0.08, t, 0.02);
      stop = () => o.stop();
    }
    this.loops.set(name, { gain, stop });
  }
}

export const audio = new SimAudio();
