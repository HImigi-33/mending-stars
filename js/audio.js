// 全部用 WebAudio 现场合成：八音盒配乐 + 布偶质感的音效，不需要任何音频文件。
const SCALES = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10], [0, 2, 4, 5, 7, 9, 11]];
const _ = null;
const TUNES = [
  { ch: [0, 5, 3, 4, 0, 5, 3, 0], m: [4, _, 2, _, 4, 5, 4, _, 7, _, 5, _, 4, _, 2, _, 3, _, 5, _, 7, _, 5, _, 4, _, _, _, 1, 2, 3, _, 4, _, 2, _, 4, 5, 7, _, 9, _, 8, _, 7, _, 5, _, 3, _, 5, 4, 3, _, 1, _, 0, _, _, _, _, _, _, _] },
  { ch: [0, 5, 2, 6, 0, 5, 3, 4], tick: 1, m: [0, _, 2, _, 4, _, 2, _, 5, _, 4, _, 2, _, _, _, 2, _, 4, _, 6, _, 4, _, 1, _, 3, _, 6, _, _, _, 7, _, 6, _, 4, _, 2, _, 5, _, 7, _, 5, _, 4, _, 3, _, 5, _, 3, 2, 1, _, 4, _, 1, _, _, _, _, _] },
  { ch: [0, 4, 5, 3, 0, 4, 3, 0], m: [4, _, _, 6, _, _, 7, _, 8, _, _, 6, _, _, 4, _, 5, _, _, 7, _, _, 9, _, 7, _, 5, _, 4, _, _, _, 4, _, _, 6, _, _, 7, _, 11, _, _, 9, _, 8, 6, _, 5, _, 4, _, 3, _, 1, _, 0, _, _, _, _, _, _, _] },
];
export class Sound {
  constructor() { this.ctx = null; this.vol = 0.8; this.mus = 0.6; this.night = 0; this.layer = 0; this.combo = 0; this.comboT = 0; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const c = this.ctx = new A(); this.out = c.createDynamicsCompressor(); this.out.connect(c.destination); this.sfx = c.createGain(); this.sfx.gain.value = this.vol; this.sfx.connect(this.out); this.music = c.createGain(); this.music.gain.value = this.mus * 0.5; this.music.connect(this.out);
      const d = c.createDelay(1), fb = c.createGain(), wet = c.createGain(); d.delayTime.value = 0.31; fb.gain.value = 0.34; wet.gain.value = 0.32; this.echo = c.createGain(); this.echo.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.music);
      const n = c.sampleRate, b = this.noise = c.createBuffer(1, n, n), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = Math.random() * 2 - 1;
      this.next = c.currentTime + 0.1; this.i = 0; setInterval(() => this.tick(), 60);
    } catch { this.ctx = null; }
  }
  volume(v, m) { this.vol = v; this.mus = m; if (this.ctx) { this.sfx.gain.value = v; this.music.gain.value = m * 0.5; } }
  song(o) { this.o = o; this.i = 0; if (this.ctx) this.next = this.ctx.currentTime + 0.15; }
  deg(d, oct = 0) { const s = SCALES[this.o.mode]; return 440 * 2 ** ((this.o.root + s[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct) - 69) / 12); }
  tick() {
    if (!this.o || !this.ctx || document.hidden) return; const c = this.ctx, T = TUNES[this.o.mode], e = 30 / this.o.bpm; if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.25) {
      const i = this.i % 64, bar = i >> 3, q = i & 7, ch = T.ch[bar], t = this.next + (q & 1 ? e * 0.1 : 0), rep = (this.i >> 6) % 3;
      const n = T.m[i]; if (n != null && !(rep === 2 && q % 4)) { this.box(this.deg(n, 1), t, 0.2); if (this.layer) this.box(this.deg(n + 2, 1), t, 0.08); }
      if (q === 0) { this.pad([ch, ch + 2, ch + 4], t, e * 8); this.pluck(this.deg(ch, -1), t, 0.26); } if (q === 4) this.pluck(this.deg(ch + 4, -1), t, 0.17);
      if (this.layer || rep === 1) this.box(this.deg(ch + [0, 2, 4, 7, 4, 2, 4, 2][q], this.layer ? 1 : 0), t, this.layer ? 0.075 : 0.06);
      if (T.tick && q % 2 === 0) this.hit(t, q % 4 ? 3400 : 2300, 0.05, 0.03, this.music); if (this.layer && q % 4 === 2) this.hit(t, 6500, 0.05, 0.05, this.music);
      this.next += e; this.i++;
    }
  }
  box(f, t, v, out) { const c = this.ctx; for (const [m, a, d] of [[1, 1, 1.4], [2, 0.32, 0.7], [5.4, 0.07, 0.16]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(out || this.music); if (!out) g.connect(this.echo); o.start(t); o.stop(t + d + 0.02); } }
  pluck(f, t, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.75); }
  pad(ds, t, len) { const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 900 - this.night * 300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045 + this.layer * 0.02, t + len * 0.3); g.gain.linearRampToValueAtTime(0, t + len * 1.15); f.connect(g); g.connect(this.music); for (const d of ds) for (const k of [-5, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.deg(d, 0); o.detune.value = k; o.connect(f); o.start(t); o.stop(t + len * 1.2); } }
  hit(t, freq, len, v, out = this.sfx, type = 'bandpass', to) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = 1.2; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02); }
  sweep(a, b, len, v, type = 'sine') { const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len * 1.25); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + len * 1.3); }
  /** 耳边的风声，v 0~1 */
  air(v) { const c = this.ctx; if (!c) return; if (!this.airG) { const s = c.createBufferSource(), f = this.airF = c.createBiquadFilter(), g = this.airG = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = 400; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.sfx); s.start(); } this.airG.gain.setTargetAtTime(v * 0.16, c.currentTime, 0.25); this.airF.frequency.setTargetAtTime(320 + v * 520, c.currentTime, 0.3); }
  play(n, a = 1) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, S = this.sfx, box = (f, d, v = 0.25) => this.box(f, t + d, v, S);
    switch (n) {
      case 'jump': this.sweep(250, 520, 0.16, 0.26); this.hit(t, 700, 0.08, 0.08); break;
      case 'jump2': this.sweep(380, 880, 0.19, 0.24); this.hit(t, 1500, 0.14, 0.09); break;
      case 'grab': this.hit(t, 520, 0.07, 0.3, S, 'lowpass'); this.sweep(210, 160, 0.08, 0.14); break;
      case 'climb': this.hit(t, 900, 0.2, 0.13, S, 'bandpass', 1900); this.sweep(230, 400, 0.24, 0.13); break;
      case 'up': this.hit(t, 260, 0.09, 0.24, S, 'lowpass'); break;
      case 'dash': this.hit(t, 500, 0.3, 0.5, S, 'bandpass', 2600); this.sweep(420, 240, 0.2, 0.12, 'triangle'); break;
      case 'land': this.hit(t, 230, 0.13, Math.min(0.75, 0.18 + a * 0.03), S, 'lowpass'); this.sweep(140, 80, 0.09, Math.min(0.35, 0.07 + a * 0.015)); break;
      case 'crouch': this.hit(t, 620, 0.11, 0.2, S, 'lowpass', 260); this.sweep(250, 170, 0.1, 0.12); break;
      case 'stand': this.hit(t, 420, 0.09, 0.12, S, 'lowpass', 800); this.sweep(180, 270, 0.1, 0.1); break;
      case 'curl': this.sweep(300, 740, 0.17, 0.2, 'triangle'); this.hit(t, 900, 0.17, 0.16, S, 'bandpass', 2400); break;
      case 'drop': this.hit(t, 2200, 0.3, 0.26, S, 'bandpass', 500); this.sweep(760, 210, 0.3, 0.12); break;
      case 'plop': { const k = Math.min(1, a / 6); this.hit(t, 210, 0.26, 0.6 + k * 0.3, S, 'lowpass', 70); this.sweep(130, 46, 0.2, 0.4 + k * 0.2); this.hit(t + 0.02, 1500, 0.24, 0.12 + k * 0.08, S, 'bandpass', 500); /* 棉花被坐扁，又“啾”地鼓回来 */ setTimeout(() => this.ctx.state === 'running' && this.sweep(430, 820, 0.09, 0.11, 'triangle'), 170); break; }
      case 'step': this.hit(t, 420 + Math.random() * 180, 0.05, 0.085, S, 'lowpass'); break;
      case 'btn': { if (t - this.comboT > 1.1) this.combo = 0; this.comboT = t; const d = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, this.combo++)]; box(784 * 2 ** (d / 12), 0, 0.2); box(1568 * 2 ** (d / 12), 0.045, 0.08); break; }
      case 'star': [0, 4, 7, 12, 16, 19, 24].forEach((d, i) => box(523 * 2 ** (d / 12), i * 0.07, 0.24)); break;
      case 'check': [0, 7, 12].forEach((d, i) => box(587 * 2 ** (d / 12), i * 0.1, 0.24)); break;
      case 'gift': [0, 4, 7, 11, 14, 19].forEach((d, i) => box(440 * 2 ** (d / 12), i * 0.085, 0.24)); this.hit(t, 900, 0.3, 0.25, S, 'bandpass', 4000); break;
      case 'hook': this.hit(t, 1300, 0.16, 0.34, S, 'bandpass', 4200); box(1046, 0.09, 0.2); break;
      case 'unhook': this.sweep(420, 760, 0.15, 0.17); break;
      case 'flip': this.hit(t, 380, 0.42, 0.42, S, 'bandpass', 3200); (a ? [12, 7, 3] : [0, 7, 12]).forEach((d, i) => box(494 * 2 ** (d / 12), i * 0.055, 0.2)); break;
      case 'bounce': this.sweep(110, 330, 0.36, 0.5); this.hit(t, 180, 0.2, 0.6, S, 'lowpass'); break;
      case 'squash': this.sweep(520, 130, 0.16, 0.26, 'triangle'); this.hit(t, 900, 0.16, 0.3); break;
      case 'ouch': this.sweep(480, 180, 0.28, 0.26, 'triangle'); break;
      case 'fall': this.sweep(720, 120, 0.55, 0.2); break;
      case 'crack': for (let i = 0; i < 5; i++) this.hit(t + i * 0.13, 260 + i * 60, 0.08, 0.45); break;
      case 'vista': [0, 7, 12, 16, 19, 24, 28].forEach((d, i) => box(261.6 * 2 ** (d / 12), i * 0.12, 0.24)); this.hit(t, 1200, 1.5, 0.14, S, 'bandpass', 6000); break;
      case 'win': [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((d, i) => box(392 * 2 ** (d / 12), i * 0.13, 0.28)); break;
      case 'ui': box(880, 0, 0.12); break;
      case 'poof': this.hit(t, 700, 0.35, 0.5, S, 'bandpass', 220); this.sweep(300, 90, 0.2, 0.2, 'triangle'); [7, 12].forEach((d, i) => box(587 * 2 ** (d / 12), 0.06 + i * 0.07, 0.14)); break;
      case 'whoosh': this.hit(t, 300, 0.9, 0.4, S, 'bandpass', 2400); break;
      case 'crank': for (let i = 0; i < 5; i++) this.hit(t + i * 0.055, 1500 - i * 120, 0.03, 0.3); this.sweep(260, 200, 0.12, 0.2, 'triangle'); break;
      case 'knock': this.hit(t, 320, 0.09, 0.5, S, 'lowpass'); break;
      case 'creak': this.sweep(170, 230, 0.35, 0.09, 'triangle'); break;
      case 'wind': for (let i = 0; i < 7; i++) this.hit(t + i * 0.05, 900 + i * 160, 0.03, 0.22); break;
      case 'tick': this.hit(t, 2600, 0.03, 0.16); break;
      case 'zip': this.hit(t, 700, 0.6, 0.3, S, 'bandpass', 3600); for (let i = 0; i < 12; i++) this.hit(t + i * 0.045, 1800 + i * 130, 0.02, 0.14); break;
      case 'mill': this.sweep(70, 120, 1.4, 0.3, 'triangle'); this.hit(t + 0.5, 240, 1.8, 0.5, S, 'bandpass', 1900); [0, 7, 12, 16, 19, 24].forEach((d, i) => box(293.7 * 2 ** (d / 12), 0.8 + i * 0.13, 0.22)); break;
      case 'coo1': case 'coo2': { const f = n === 'coo1' ? 330 : 262; [1, 2.01].forEach((q, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.setValueAtTime(f * q * 1.03, t); o.frequency.exponentialRampToValueAtTime(f * q, t + 0.12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? 0.04 : 0.15, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62); o.connect(g); g.connect(S); o.start(t); o.stop(t + 0.65); }); break; }
      case 'coo': [[659, 0], [523, 0.19]].forEach(([f, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.03, t + d); o.frequency.exponentialRampToValueAtTime(f, t + d + 0.12); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.16, t + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.2); o.connect(g); g.connect(S); o.start(t + d); o.stop(t + d + 0.22); }); break;
      // —— 第二、三关 ——
      case 'mouse': this.hit(t, 2600, 0.03, 0.18); [[1480, 0.02], [1760, 0.1], [1318, 0.18]].forEach(([f, d]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t + d); o.frequency.exponentialRampToValueAtTime(f * 1.12, t + d + 0.05); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.09, t + d + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.09); o.connect(g); g.connect(S); o.start(t + d); o.stop(t + d + 0.1); }); break;
      case 'fish0': [[620, 940, 0], [780, 1180, 0.12]].forEach(([a, b, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(a, t + d); o.frequency.exponentialRampToValueAtTime(b, t + d + 0.09); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.17, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.13); o.connect(g); g.connect(S); o.start(t + d); o.stop(t + d + 0.14); }); break;
      case 'fish1': [[460, 330, 0], [390, 290, 0.2]].forEach(([a, b, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(a, t + d); o.frequency.exponentialRampToValueAtTime(b, t + d + 0.2); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.15, t + d + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.3); o.connect(g); g.connect(S); o.start(t + d); o.stop(t + d + 0.32); }); break;
      case 'tick2': this.hit(t, 2400, 0.03, 0.2); this.sweep(900, 760, 0.04, 0.05, 'triangle'); break;
      case 'tock': this.hit(t, 1500, 0.04, 0.22); this.sweep(620, 520, 0.05, 0.06, 'triangle'); break;
      case 'roll': this.hit(t, 1900, 0.05, 0.1, S, 'bandpass', 900); break;
      case 'clack': this.hit(t, 420, 0.09, 0.5, S, 'lowpass'); this.hit(t + 0.05, 2300, 0.04, 0.2); break;
      case 'sling': this.sweep(180, 620, 0.22, 0.34, 'triangle'); this.hit(t, 900, 0.12, 0.24); [0, 0.06, 0.12].forEach((d, i) => this.sweep(320 - i * 40, 260, 0.05, 0.08)); break;
      case 'bell': case 'bell1': case 'bell2': case 'bell3': { const f = { bell: 262, bell1: 196, bell2: 247, bell3: 330 }[n]; [[1, 0.3, 3.2], [2.02, 0.16, 2.2], [2.76, 0.12, 1.6], [4.1, 0.07, 0.9], [0.5, 0.18, 3.6]].forEach(([m, q, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(q, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(S); o.start(t); o.stop(t + d + 0.05); }); this.hit(t, 1800, 0.05, 0.2); break; }
      case 'tide': this.hit(t, 300, 1.5, 0.42, S, 'bandpass', a ? 160 : 1500); break;
      case 'splash': this.hit(t, 900, 0.4, 0.4, S, 'bandpass', 300); this.sweep(420, 140, 0.25, 0.18); break;
      case 'gloom': this.hit(t, 120, 1.6, 0.6, S, 'lowpass'); this.sweep(70, 52, 1.4, 0.3, 'triangle'); break;
      case 'page': this.hit(t, 1800, 0.15, 0.14, S, 'bandpass', 900); box(659, 0.02, 0.09); break;
    }
  }
}
