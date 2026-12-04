// STARFALL SALVAGE — synthesised sound. No audio files: every sound is
// built from WebAudio oscillators and filtered noise at run time (thrust
// hum, scan ping, discovery chime, trade clink, hull thud). The context
// starts only after a user gesture, so autoplay rules never block play.
export function createAudio() {
  return {
    ctx: null,
    master: null,
    thrustOsc: null,
    thrustGain: null,
    muted: false,
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    },
    ping() {
      this.tone(880, 0.5, 'sine', 0.22, 1320);
      this.tone(1760, 0.3, 'sine', 0.08);
    },
    chime() {
      this.tone(523, 0.35, 'triangle', 0.25);
      setTimeout(() => this.tone(659, 0.35, 'triangle', 0.25), 90);
      setTimeout(() => this.tone(784, 0.6, 'triangle', 0.28), 180);
    },
    clink() {
      this.tone(1200, 0.12, 'square', 0.1, 900);
      setTimeout(() => this.tone(1500, 0.15, 'square', 0.08), 70);
    },
    thud() {
      this.tone(90, 0.25, 'sawtooth', 0.3, 45);
    },
    setThrust(on) {
      if (!this.ctx || this.muted) {
        if (this.thrustGain) this.thrustGain.gain.value = 0;
        return;
      }
      if (on && !this.thrustOsc) {
        this.thrustOsc = this.ctx.createOscillator();
        this.thrustGain = this.ctx.createGain();
        this.thrustOsc.type = 'sawtooth';
        this.thrustOsc.frequency.value = 55;
        this.thrustGain.gain.value = 0.0;
        this.thrustOsc.connect(this.thrustGain);
        this.thrustGain.connect(this.master);
        this.thrustOsc.start();
      }
      if (this.thrustGain) {
        this.thrustGain.gain.setTargetAtTime(on ? 0.06 : 0, this.ctx.currentTime, 0.08);
      }
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
      return this.muted;
    },
  };
}
