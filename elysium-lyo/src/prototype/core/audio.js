// Âm thanh tự tổng hợp bằng Web Audio (không dùng file nhạc nào của hai trang gốc).
// Gồm: nhạc nền, gió, sóng biển (to dần khi xuống gần mặt nước), tiếng chim/côn trùng ngẫu nhiên,
// phiên bản Halloween (quạ, cú, nhạc u ám) và tiếng bấm nút / nhặt sức mạnh.

import { settings } from './settings.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.ambientTimer = 0;
    this.ambientInterval = 5; // giây, giống bản gốc
    this.listeners = new Set();
  }

  /** Phải gọi sau một cú bấm của người chơi (trình duyệt bắt buộc vậy) */
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    // Nén nhẹ để âm lượng không bị gắt
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    this.master.connect(comp).connect(this.ctx.destination);

    this.musicBus = this.bus(0.32);
    this.ambBus = this.bus(0.5);
    this.sfxBus = this.bus(0.5);

    this.noiseBuf = this.makeNoise();
    this.startWind();
    this.startShore();
    this.startMusic();
    this.started = true;
  }

  bus(v) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(this.master); return g; }

  makeNoise() {
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // tiếng ồn "nâu" (êm hơn tiếng ồn trắng)
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
    return buf;
  }

  noiseSource() {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf; s.loop = true;
    return s;
  }

  // ---------- Bật / tắt tiếng ----------
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.08);
    this.listeners.forEach((fn) => fn(m));
  }
  toggle() { this.setMuted(!this.muted); }
  onMuteChange(fn) { this.listeners.add(fn); }

  // ---------- Gió ----------
  startWind() {
    const src = this.noiseSource();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.6;
    const g = this.ctx.createGain(); g.gain.value = 0.05;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoAmt = this.ctx.createGain(); lfoAmt.gain.value = 260;
    lfo.connect(lfoAmt).connect(bp.frequency);
    const lfo2 = this.ctx.createOscillator(); lfo2.frequency.value = 0.11;
    const lfo2Amt = this.ctx.createGain(); lfo2Amt.gain.value = 0.03;
    lfo2.connect(lfo2Amt).connect(g.gain);
    src.connect(bp).connect(g).connect(this.ambBus);
    src.start(); lfo.start(); lfo2.start();
  }

  // ---------- Sóng biển ----------
  startShore() {
    const src = this.noiseSource();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 650;
    const wave = this.ctx.createGain(); wave.gain.value = 0.5;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.12;
    const lfoAmt = this.ctx.createGain(); lfoAmt.gain.value = 0.45;
    lfo.connect(lfoAmt).connect(wave.gain);
    this.shoreGain = this.ctx.createGain(); this.shoreGain.gain.value = 0;
    src.connect(lp).connect(wave).connect(this.shoreGain).connect(this.ambBus);
    src.start(); lfo.start();
  }

  // ---------- Nhạc nền (tự sáng tác theo thời gian thực) ----------
  startMusic() {
    this.nextNote = this.ctx.currentTime + 0.3;
    this.step = 0;
    this.chordIdx = 0;
  }

  get theme() {
    return settings.halloween
      ? { bpm: 58, scale: [50, 53, 55, 56, 60, 62, 65, 68], chords: [[38, 45, 50, 53], [36, 43, 48, 51], [34, 41, 46, 50], [37, 44, 49, 52]], wave: 'sine', vibrato: 7 }
      : { bpm: 76, scale: [60, 62, 64, 67, 69, 72, 74, 76], chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]], wave: 'triangle', vibrato: 0 };
  }

  scheduleMusic() {
    const ctx = this.ctx;
    const th = this.theme;
    const beat = 60 / th.bpm / 2; // nốt móc đơn
    while (this.nextNote < ctx.currentTime + 0.25) {
      const t = this.nextNote;
      if (this.step % 16 === 0) {
        const chord = th.chords[this.chordIdx % th.chords.length];
        chord.forEach((n) => this.pad(midi(n), t, beat * 16, th));
        this.chordIdx++;
      }
      // Giai điệu thưa, ngẫu nhiên nhưng dễ nghe
      if (Math.random() < (settings.halloween ? 0.32 : 0.42) && this.step % 2 === 0) {
        this.pluck(midi(pick(th.scale) + (Math.random() < 0.2 ? 12 : 0)), t, th);
      }
      this.nextNote += beat;
      this.step++;
    }
  }

  pad(freq, t, dur, th) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 1.5);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = settings.halloween ? 700 : 1100;
    [-6, 6].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = th.wave; o.frequency.value = freq; o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + dur + 1.2);
    });
    lp.connect(g).connect(this.musicBus);
  }

  pluck(freq, t, th) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = settings.halloween ? 'sine' : 'triangle';
    o.frequency.value = freq;
    if (th.vibrato) {
      const v = ctx.createOscillator(); v.frequency.value = 5.5;
      const va = ctx.createGain(); va.gain.value = th.vibrato;
      v.connect(va).connect(o.frequency); v.start(t); v.stop(t + 2.5);
    }
    const g = ctx.createGain();
    const len = settings.halloween ? 2.2 : 1.1;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(settings.halloween ? 0.07 : 0.09, t + (settings.halloween ? 0.25 : 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(this.musicBus);
    o.start(t); o.stop(t + len + 0.1);
  }

  // ---------- Âm thanh môi trường ngẫu nhiên ----------
  playRandomAmbient() {
    if (settings.halloween) {
      pick([() => this.crow(), () => this.owl(), () => this.bat(), () => this.creak()])();
    } else if (Math.random() < 0.6) {
      this.bird();
    } else {
      pick([() => this.insect(), () => this.rustle()])();
    }
  }

  bird() {
    const ctx = this.ctx;
    const base = rand(2200, 3600);
    const n = 2 + Math.floor(Math.random() * 4);
    let t = ctx.currentTime + 0.05;
    const pan = ctx.createStereoPanner(); pan.pan.value = rand(-0.8, 0.8);
    pan.connect(this.ambBus);
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(); o.type = 'sine';
      const g = ctx.createGain();
      o.frequency.setValueAtTime(base * rand(0.85, 1), t);
      o.frequency.exponentialRampToValueAtTime(base * rand(1.2, 1.6), t + 0.07);
      o.frequency.exponentialRampToValueAtTime(base * rand(0.8, 1), t + 0.12);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(g).connect(pan); o.start(t); o.stop(t + 0.15);
      t += rand(0.12, 0.22);
    }
  }

  insect() {
    const ctx = this.ctx; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = rand(160, 230);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 3;
    const g = ctx.createGain(); g.gain.value = 0;
    const trem = ctx.createOscillator(); trem.frequency.value = rand(18, 30);
    const tremAmt = ctx.createGain(); tremAmt.gain.value = 0.012;
    trem.connect(tremAmt).connect(g.gain);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.014, t + 0.4); g.gain.linearRampToValueAtTime(0, t + 2.2);
    const pan = ctx.createStereoPanner(); pan.pan.setValueAtTime(-0.7, t); pan.pan.linearRampToValueAtTime(0.7, t + 2.2);
    o.connect(bp).connect(g).connect(pan).connect(this.ambBus);
    o.start(t); trem.start(t); o.stop(t + 2.3); trem.stop(t + 2.3);
  }

  rustle() {
    const ctx = this.ctx; const t = ctx.currentTime;
    const s = this.noiseSource();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 0.3); g.gain.linearRampToValueAtTime(0, t + 1.6);
    s.connect(hp).connect(g).connect(this.ambBus); s.start(t, rand(0, 2)); s.stop(t + 1.7);
  }

  crow() {
    const ctx = this.ctx; let t = ctx.currentTime;
    for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(330, t + 0.28);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(bp).connect(g).connect(this.ambBus); o.start(t); o.stop(t + 0.32);
      t += 0.42;
    }
  }

  owl() {
    const ctx = this.ctx; let t = ctx.currentTime;
    [[392, 0.35], [330, 0.7]].forEach(([f, d]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.ambBus); o.start(t); o.stop(t + d + 0.05); t += d + 0.12;
    });
  }

  bat() {
    const ctx = this.ctx; let t = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const o = ctx.createOscillator(); o.type = 'square';
      o.frequency.setValueAtTime(rand(5200, 7000), t); o.frequency.exponentialRampToValueAtTime(3800, t + 0.04);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.012, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g).connect(this.ambBus); o.start(t); o.stop(t + 0.06); t += rand(0.07, 0.14);
    }
  }

  creak() {
    const ctx = this.ctx; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(110, t + 1.2);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.2); g.gain.linearRampToValueAtTime(0, t + 1.3);
    o.connect(bp).connect(g).connect(this.ambBus); o.start(t); o.stop(t + 1.35);
  }

  // ---------- Hiệu ứng ----------
  blip(freq = 660, dur = 0.08, type = 'square', vol = 0.06) {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  click() { this.blip(880, 0.05, 'square', 0.035); }
  jump() { this.blip(330, 0.14, 'triangle', 0.08); }
  land() {
    if (!this.ctx) return;
    const ctx = this.ctx; const t = ctx.currentTime;
    const s = this.noiseSource();
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    s.connect(lp).connect(g).connect(this.sfxBus); s.start(t); s.stop(t + 0.14);
  }
  collect() {
    if (!this.ctx) return;
    [72, 76, 79, 84, 88].forEach((n, i) => {
      const ctx = this.ctx; const t = ctx.currentTime + i * 0.085;
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = midi(n);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(this.sfxBus); o.start(t); o.stop(t + 0.4);
    });
  }

  /** Gọi mỗi khung hình */
  update(dt, playerY, waterLevel) {
    if (!this.ctx || !this.started) return;
    this.scheduleMusic();
    // Sóng biển: to nhất khi đứng sát mặt nước, nhỏ dần khi lên cao (giống công thức bản gốc)
    const near = waterLevel + 1, far = waterLevel + 14;
    const s = Math.min(Math.max((playerY - near) / (far - near), 0), 1);
    this.shoreGain.gain.setTargetAtTime(0.5 * (1 - s) + 0.04, this.ctx.currentTime, 0.4);

    this.ambientTimer += dt;
    if (this.ambientTimer >= this.ambientInterval) {
      this.ambientTimer = 0;
      this.playRandomAmbient();
    }
  }
}

export const audio = new AudioEngine();
