const GEARS = [0, 13, 25, 37, 60];

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try { this.muted = localStorage.getItem('ds3d-mute') === '1'; } catch (e) { this.muted = false; }
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp).connect(c.destination);
    this.eFilter = c.createBiquadFilter();
    this.eFilter.type = 'lowpass'; this.eFilter.frequency.value = 500; this.eFilter.Q.value = 3;
    this.eGain = c.createGain(); this.eGain.gain.value = 0;
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth';
    this.o2 = c.createOscillator(); this.o2.type = 'square';
    this.o3 = c.createOscillator(); this.o3.type = 'sine';
    const g2 = c.createGain(); g2.gain.value = 0.45;
    const g3 = c.createGain(); g3.gain.value = 0.8;
    this.o1.connect(this.eFilter); this.o2.connect(g2).connect(this.eFilter); this.o3.connect(g3).connect(this.eFilter);
    this.eFilter.connect(this.eGain).connect(this.master);
    [this.o1, this.o2, this.o3].forEach(o => o.start());
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = last * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = last; }
    this.noise = buf;
    this.road = c.createBufferSource(); this.road.buffer = buf; this.road.loop = true;
    this.rFilter = c.createBiquadFilter(); this.rFilter.type = 'bandpass'; this.rFilter.frequency.value = 500; this.rFilter.Q.value = 0.6;
    this.rGain = c.createGain(); this.rGain.gain.value = 0;
    this.road.connect(this.rFilter).connect(this.rGain).connect(this.master);
    this.road.start();
    this.amb = c.createBufferSource(); this.amb.buffer = buf; this.amb.loop = true;
    const af = c.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 380;
    this.aGain = c.createGain(); this.aGain.gain.value = 0.05;
    this.amb.connect(af).connect(this.aGain).connect(this.master);
    this.amb.start();
    this.gear = 1;
  }

  setMuted(m) {
    this.muted = m;
    try { localStorage.setItem('ds3d-mute', m ? '1' : '0'); } catch (e) { this.muted = m; }
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  engine(mph, throttle, offroad, active) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    let gi = 1;
    while (gi < GEARS.length - 1 && mph > GEARS[gi]) gi++;
    if (gi !== this.gear) { if (gi > this.gear && throttle > 0) this.blip(90, 0.12, 'triangle', 0.08, 0, 60); this.gear = gi; }
    const lo = GEARS[gi - 1], hi = GEARS[gi];
    const frac = Math.min(1, Math.max(0, (mph - lo) / (hi - lo)));
    const rpm = mph < 1 ? 0.08 + throttle * 0.2 : 0.2 + frac * 0.75;
    const f = 34 + rpm * 92;
    this.o1.frequency.setTargetAtTime(f, t, 0.06);
    this.o2.frequency.setTargetAtTime(f * 0.5, t, 0.06);
    this.o3.frequency.setTargetAtTime(f * 0.25, t, 0.06);
    this.eFilter.frequency.setTargetAtTime(220 + rpm * 700 + throttle * 900, t, 0.08);
    this.eGain.gain.setTargetAtTime(active ? 0.07 + throttle * 0.06 + rpm * 0.04 : 0, t, 0.1);
    this.rGain.gain.setTargetAtTime(active ? Math.min(0.22, mph / 45 * 0.16) + (offroad && mph > 1 ? 0.14 : 0) : 0, t, 0.1);
    this.rFilter.frequency.setTargetAtTime(offroad ? 260 : 420 + mph * 14, t, 0.1);
  }

  blip(freq, dur, type, vol, delay = 0, slideTo = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  burst(dur, freq, vol) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + dur);
  }

  tick(on) { this.blip(on ? 2100 : 1500, 0.03, 'square', 0.05); }
  chime() { [784, 988, 1319].forEach((f, i) => this.blip(f, 0.22, 'triangle', 0.16, i * 0.08)); }
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.blip(f, 0.35, 'triangle', 0.16, i * 0.11)); }
  info() { this.blip(880, 0.12, 'sine', 0.12); this.blip(1175, 0.18, 'sine', 0.1, 0.1); }
  foul() { this.blip(240, 0.22, 'sawtooth', 0.12, 0, 150); this.blip(180, 0.3, 'sawtooth', 0.12, 0.13, 100); }
  fail() { [392, 330, 262].forEach((f, i) => this.blip(f, 0.4, 'sawtooth', 0.1, i * 0.18)); }
  crash() { this.burst(0.45, 900, 0.6); this.blip(70, 0.35, 'sine', 0.5, 0, 40); }
  skid() { this.burst(0.3, 2600, 0.08); }
  click() { this.blip(1200, 0.04, 'square', 0.05); }

  horn(on) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    if (on && !this.hornNodes) {
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
      const os = [392, 494].map(fr => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(); return o; });
      f.connect(g).connect(this.master);
      this.hornNodes = { g, os };
    } else if (!on && this.hornNodes) {
      const { g, os } = this.hornNodes;
      g.gain.setTargetAtTime(0.0001, t, 0.03);
      os.forEach(o => o.stop(t + 0.15));
      this.hornNodes = null;
    }
  }
}
