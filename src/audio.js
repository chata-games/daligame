export class AudioBus {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.crowd = null;
    this.muted = false;
  }
  unlock() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      this.startCrowd();
    }
    if (this.ctx.state !== "running") this.ctx.resume();
  }
  setMuted(v) {
    this.muted = v;
    if (this.master)
      this.master.gain.setTargetAtTime(
        v ? 0 : 0.55,
        this.ctx.currentTime,
        0.02,
      );
  }
  tone(freq, dur, type, gain, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide)
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freq + slide),
        t + dur,
      );
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }
  kick() {
    this.tone(86, 0.13, "sine", 0.55, -46);
  }
  whistle() {
    this.tone(1450, 0.22, "square", 0.18, 280);
    setTimeout(() => this.tone(1250, 0.16, "square", 0.16, 120), 210);
  }
  goal() {
    if (!this.ctx || this.muted) return;
    for (let i = 0; i < 14; i++)
      setTimeout(
        () => this.tone(180 + Math.random() * 520, 0.35, "sawtooth", 0.05, 80),
        i * 70,
      );
  }
  startCrowd() {
    const c = this.ctx;
    const noise = c.createBufferSource();
    const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * 0.25;
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    filter.type = "bandpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.8;
    gain.gain.value = 0.08;
    noise.buffer = buffer;
    noise.loop = true;
    noise.connect(filter).connect(gain).connect(this.master);
    noise.start();
    this.crowd = gain;
  }
}
