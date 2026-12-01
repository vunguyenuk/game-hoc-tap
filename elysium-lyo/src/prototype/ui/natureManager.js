// Bảng Thiên Nhiên: mở khoá dần theo 5 sức mạnh.
//  Thời gian · Sương mù · Bầu trời · Đất đai · Mặt nước  (+ nút Lưu / Đặt lại)
// Kéo phần tiêu đề để di chuyển bảng, phím N để bật/tắt.

import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { PERIOD_TIME } from '../world/nature.js';

const PERIODS = [
  ['dawn', 'Bình minh'], ['noon', 'Giữa trưa'], ['dusk', 'Hoàng hôn'], ['night', 'Ban đêm'],
];

export class NatureManager {
  /**
   * @param {object} deps nature, terrain, water, vegetation, powers, sky
   */
  constructor(deps) {
    Object.assign(this, deps);
    this.el = document.getElementById('nature');
    this.body = document.getElementById('nature-body');
    this.sections = {};
    this.refreshers = [];

    this.build();
    this.setupDrag();
    document.getElementById('nature-close').addEventListener('click', () => { audio.click(); this.close(); });
    document.getElementById('nature-save').addEventListener('click', (e) => {
      audio.click(); this.nature.save(); this.flash(e.currentTarget, 'ĐÃ LƯU!');
    });
    document.getElementById('nature-reset').addEventListener('click', (e) => {
      audio.click(); this.nature.reset(); this.applyAll(); this.refreshAll(); this.nature.save(); this.flash(e.currentTarget, 'XONG!');
    });
    input.onKey('KeyN', () => { if (this.powers.anyUnlocked) this.toggle(); });

    this.syncVisibility();
  }

  flash(btn, text) {
    const old = btn.textContent;
    btn.textContent = text; btn.classList.add('flash');
    setTimeout(() => { btn.textContent = old; btn.classList.remove('flash'); }, 900);
  }

  // ---------- Dựng giao diện ----------
  section(key, title, icon, color, open = false) {
    const sec = document.createElement('section');
    sec.className = 'sec' + (open ? ' open' : '');
    sec.style.setProperty('--c', color);
    sec.innerHTML = `
      <button class="sec__head" type="button">
        <i><svg viewBox="0 0 24 24"><use href="#${icon}"/></svg>${title}</i>
        <svg class="sec__arrow" viewBox="0 0 24 24"><path fill="currentColor" d="M4 8h16l-8 9z"/></svg>
      </button>
      <div class="sec__body"></div>`;
    sec.querySelector('.sec__head').addEventListener('click', () => { audio.click(); sec.classList.toggle('open'); });
    this.body.appendChild(sec);
    this.sections[key] = sec;
    return sec.querySelector('.sec__body');
  }

  row(parent, label) {
    const r = document.createElement('div');
    r.className = 'ctl';
    r.innerHTML = `<span>${label}</span>`;
    parent.appendChild(r);
    return r;
  }

  slider(parent, label, min, max, step, get, set) {
    const r = this.row(parent, label);
    const inp = document.createElement('input');
    Object.assign(inp, { type: 'range', min, max, step, className: 'ui-range' });
    const fill = () => inp.style.setProperty('--p', `${((inp.value - min) / (max - min)) * 100}%`);
    const refresh = () => { inp.value = get(); fill(); };
    inp.addEventListener('input', () => { set(Number(inp.value)); fill(); });
    r.appendChild(inp);
    refresh();
    this.refreshers.push(refresh);
    return inp;
  }

  swatches(parent, label, colors, keys, onChange, onClickRow) {
    const r = this.row(parent, label);
    const wrap = document.createElement('div');
    wrap.className = 'swatches';
    keys.forEach((k) => {
      const sw = document.createElement('label');
      sw.className = 'swatch';
      sw.innerHTML = `<b></b><input type="color" aria-label="${label} ${k}">`;
      const inp = sw.querySelector('input');
      const refresh = () => { const hex = '#' + colors[k].getHexString(); inp.value = hex; sw.style.setProperty('--v', hex); };
      inp.addEventListener('input', () => {
        colors[k].set(inp.value); sw.style.setProperty('--v', inp.value); onChange?.();
      });
      refresh();
      this.refreshers.push(refresh);
      wrap.appendChild(sw);
    });
    if (onClickRow) wrap.addEventListener('click', onClickRow);
    r.appendChild(wrap);
  }

  toggleCtl(parent, label, get, set) {
    const r = this.row(parent, label);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toggle'; b.setAttribute('aria-label', label);
    const refresh = () => b.classList.toggle('active', !!get());
    b.addEventListener('click', () => { audio.click(); set(!get()); refresh(); });
    r.appendChild(b);
    refresh();
    this.refreshers.push(refresh);
  }

  build() {
    const N = this.nature;
    const P = N.properties;

    // --- Thời gian ---
    const t = this.section('time', 'THỜI GIAN', 'i-p-time', '#fec83e', true);
    this.timeSlider = this.slider(t, 'Giờ trong ngày', 0, 1, 0.001, () => P.timeOfDay, (v) => { P.timeOfDay = v; });
    this.slider(t, 'Độ dài 1 ngày', 30, 600, 1, () => P.daySpeed, (v) => { P.daySpeed = v; });
    this.toggleCtl(t, 'Ngày đêm tự chạy', () => P.dynamicDay, (v) => { P.dynamicDay = v; });

    const jumpTo = (period) => () => { P.timeOfDay = PERIOD_TIME[period]; this.refreshAll(); };

    // --- Sương mù ---
    const f = this.section('fog', 'SƯƠNG MÙ', 'i-p-fog', '#c9c3ff');
    PERIODS.forEach(([k, name]) => this.swatches(f, name, N.fogColors[k], ['near', 'mid', 'far'], null, jumpTo(k)));
    this.fogDensity = this.slider(f, 'Độ dày', 0, 0.03, 0.0001,
      () => N.density[N.periodOf(P.timeOfDay)],
      (v) => { N.density[N.periodOf(P.timeOfDay)] = v; });
    this.slider(f, 'Độ cao', 0.005, 2, 0.001, () => P.fogHeight, (v) => { P.fogHeight = v; });

    // --- Bầu trời ---
    const s = this.section('sky', 'BẦU TRỜI', 'i-p-sky', '#f6556d');
    PERIODS.forEach(([k, name]) => this.swatches(s, name, N.skyColors[k], ['up', 'mid', 'down'], null, jumpTo(k)));
    const sp = N.skyProps;
    this.slider(s, 'Ranh giới 1', 0, 1, 0.001, () => sp.step1, (v) => { sp.step1 = v; });
    this.slider(s, 'Ranh giới 2', 0.005, 1, 0.001, () => sp.step2, (v) => { sp.step2 = v; });
    this.slider(s, 'Độ mềm 1', 0, 1, 0.05, () => sp.sharpness1, (v) => { sp.sharpness1 = v; });
    this.slider(s, 'Độ mềm 2', 0, 1, 0.05, () => sp.sharpness2, (v) => { sp.sharpness2 = v; });

    // --- Đất đai ---
    const g = this.section('terrain', 'ĐẤT ĐAI', 'i-p-terrain', '#c7ff72');
    const tp = N.terrainProps;
    this.swatches(g, 'Ngọn cỏ', tp.grass, ['base', 'tip1', 'tip2']);
    this.swatches(g, 'Mặt đất', tp.terrain, ['grass', 'beach', 'rock'], () => this.queueRecolor());
    this.slider(g, 'Độ loang cỏ', 0, 10, 0.01, () => tp.grass.noiseScale, (v) => {
      tp.grass.noiseScale = v; this.vegetation.grassUniforms.uNoiseScale.value = v;
    });

    // --- Mặt nước ---
    const w = this.section('water', 'MẶT NƯỚC', 'i-p-water', '#7fd6ff');
    const wp = N.waterProps;
    const ws = () => this.water.syncProps();
    this.swatches(w, 'Màu nước', wp.colors, ['foam', 'shallow', 'deep']);
    this.slider(w, 'Độ trong', 0.5, 12, 0.1, () => wp.depthSoftness, (v) => { wp.depthSoftness = v; ws(); });
    this.slider(w, 'Độ rộng bọt', 0, 3, 0.01, () => wp.foamWidth, (v) => { wp.foamWidth = v; ws(); });
    this.slider(w, 'Cỡ bọt', 0, 10, 0.01, () => wp.foamScale, (v) => { wp.foamScale = v; ws(); });
    this.slider(w, 'Tốc độ bọt', 0, 2, 0.01, () => wp.foamSpeed, (v) => { wp.foamSpeed = v; ws(); });
    this.slider(w, 'Tần số sóng', 0, 2, 0.01, () => wp.waveFreq, (v) => { wp.waveFreq = v; ws(); });
    this.slider(w, 'Độ cao sóng', 0, 1, 0.01, () => wp.waveAmp, (v) => { wp.waveAmp = v; ws(); });
    this.slider(w, 'Tốc độ sóng', 0, 5, 0.01, () => wp.waveSpeed, (v) => { wp.waveSpeed = v; ws(); });
  }

  queueRecolor() {
    if (this.recolorQueued) return;
    this.recolorQueued = true;
    requestAnimationFrame(() => { this.recolorQueued = false; this.terrain.recolor(); });
  }

  applyAll() {
    this.terrain.recolor();
    this.water.syncProps();
    this.vegetation.grassUniforms.uNoiseScale.value = this.nature.terrainProps.grass.noiseScale;
  }
  refreshAll() { this.refreshers.forEach((fn) => fn()); }

  // ---------- Hiện / ẩn ----------
  syncVisibility() {
    const map = { time: 'timer', water: 'water', terrain: 'terrain', fog: 'fog', sky: 'sky' };
    for (const [sec, power] of Object.entries(map)) this.sections[sec].hidden = !this.powers.has(power);
    this.el.hidden = !this.powers.anyUnlocked;
  }

  open(sectionKey) {
    this.syncVisibility();
    if (sectionKey && this.sections[sectionKey]) {
      Object.values(this.sections).forEach((s) => s.classList.remove('open'));
      this.sections[sectionKey].classList.add('open');
      this.sections[sectionKey].scrollIntoView({ block: 'nearest' });
    }
    this.refreshAll();
    this.el.classList.add('open');
  }
  close() { this.el.classList.remove('open'); }
  toggle(sectionKey) {
    if (this.el.classList.contains('open') && !sectionKey) this.close();
    else if (this.el.classList.contains('open') && this.sections[sectionKey]?.classList.contains('open')) this.close();
    else this.open(sectionKey);
  }

  /** Cập nhật thanh "Giờ trong ngày" & "Độ dày" khi ngày đêm tự chạy */
  tick() {
    if (!this.el.classList.contains('open')) return;
    const now = performance.now();
    if (now - (this.lastTick || 0) < 200) return;
    this.lastTick = now;
    const P = this.nature.properties;
    if (document.activeElement !== this.timeSlider) {
      this.timeSlider.value = P.timeOfDay;
      this.timeSlider.style.setProperty('--p', `${P.timeOfDay * 100}%`);
    }
    if (document.activeElement !== this.fogDensity) {
      const d = this.nature.density[this.nature.periodOf(P.timeOfDay)];
      this.fogDensity.value = d;
      this.fogDensity.style.setProperty('--p', `${(d / 0.03) * 100}%`);
    }
  }

  // ---------- Kéo thả bảng ----------
  setupDrag() {
    const head = document.getElementById('nature-head');
    let start = null;
    const move = (x, y) => {
      if (!start) return;
      const left = Math.min(Math.max(x - start.dx, 8), window.innerWidth - 80);
      const top = Math.min(Math.max(y - start.dy, 8), window.innerHeight - 60);
      Object.assign(this.el.style, { left: `${left}px`, top: `${top}px`, right: 'auto' });
    };
    head.addEventListener('mousedown', (e) => {
      if (e.target.closest('.close-btn')) return;
      const r = this.el.getBoundingClientRect();
      start = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    });
    window.addEventListener('mousemove', (e) => move(e.clientX, e.clientY));
    window.addEventListener('mouseup', () => { start = null; });
    head.addEventListener('touchstart', (e) => {
      if (e.target.closest('.close-btn')) return;
      const t = e.touches[0], r = this.el.getBoundingClientRect();
      start = { dx: t.clientX - r.left, dy: t.clientY - r.top };
    }, { passive: true });
    head.addEventListener('touchmove', (e) => { const t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });
    head.addEventListener('touchend', () => { start = null; });
  }
}
