// Tiny synthesized ambience: no audio files, nothing fetched. Sound starts
// only after the player presses Begin, as browsers require a gesture.
export class ValleyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.nextBird = 0;
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.16;
    this.master.connect(this.ctx.destination);
    this.pad([196, 246.9, 293.7], 0.035);
    this.pad([130.8, 196], 0.025);
  }

  pad(freqs, gain) {
    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      amp.gain.value = gain;
      lfo.frequency.value = 0.07 + freq / 4000;
      lfoGain.gain.value = gain * 0.55;
      lfo.connect(lfoGain).connect(amp.gain);
      osc.connect(amp).connect(this.master);
      osc.start();
      lfo.start();
    }
  }

  tone(freq, seconds, gain = 0.12, type = "sine", slide = 0) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + seconds);
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp).connect(this.master);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
  }

  chime(step = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880];
    this.tone(scale[step % scale.length], 0.9, 0.14, "triangle");
    this.tone(scale[step % scale.length] * 2, 0.55, 0.045, "sine");
  }

  step() { this.tone(92 + Math.random() * 24, 0.09, 0.035, "triangle", -30); }
  splash() { this.tone(340, 0.22, 0.05, "sine", -190); }

  update(time, daylight) {
    if (!this.ctx || this.muted || daylight < 0.35 || time < this.nextBird) return;
    this.nextBird = time + 2.5 + Math.random() * 5;
    const base = 1900 + Math.random() * 900;
    this.tone(base, 0.16, 0.025, "sine", 420);
    setTimeout(() => this.tone(base * 1.12, 0.13, 0.02, "sine", -260), 170);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.16;
    return this.muted;
  }
}
