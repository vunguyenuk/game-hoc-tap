// Nhận thao tác của người chơi: bàn phím, cần điều khiển cảm ứng, "trỏ và đi" và nút nhảy.
// Kết quả cuối cùng là một hướng di chuyển (x: trái/phải, y: tới/lui) + trạng thái chạy/nhảy.

import { settings, Controls, isTouchDevice } from './settings.js';

class Input {
  constructor() {
    this.keys = new Set();
    this.keyListeners = new Map(); // phím -> danh sách hàm, gọi một lần mỗi lần nhấn
    this.enabled = false;

    // Hướng từ cảm ứng / chuột (giá trị -1..1)
    this.pad = { x: 0, y: 0 };
    this.touchJump = false;
    this.pointerActive = false;

    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space') e.preventDefault();
      if (!this.keys.has(e.code)) this.fire(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    this.setupJoystick();
    this.setupPointerNav();
    this.applyControlMode();
    settings.on('controls', () => this.applyControlMode());
  }

  // ---------- Bàn phím ----------
  isDown(...codes) { return this.enabled && codes.some((c) => this.keys.has(c)); }

  onKey(code, fn) {
    if (!this.keyListeners.has(code)) this.keyListeners.set(code, new Set());
    this.keyListeners.get(code).add(fn);
  }
  offKey(code, fn) { this.keyListeners.get(code)?.delete(fn); }
  fire(code) { [...(this.keyListeners.get(code) || [])].forEach((fn) => fn()); }

  /** Hướng di chuyển tổng hợp: { x, y } với y > 0 là đi tới */
  getMove() {
    let x = 0, y = 0;
    if (this.enabled) {
      if (this.isDown('KeyW', 'ArrowUp')) y += 1;
      if (this.isDown('KeyS', 'ArrowDown')) y -= 1;
      if (this.isDown('KeyA', 'ArrowLeft')) x -= 1;
      if (this.isDown('KeyD', 'ArrowRight')) x += 1;
      x += this.pad.x;
      y += this.pad.y;
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }
  get sprint() { return this.isDown('ShiftLeft', 'ShiftRight') || Math.hypot(this.pad.x, this.pad.y) > 0.92; }
  get jump() { return this.isDown('Space') || (this.enabled && this.touchJump); }

  // ---------- Cần điều khiển + nút nhảy (điện thoại) ----------
  setupJoystick() {
    this.joystick = document.getElementById('joystick');
    this.thumb = document.getElementById('joystick-thumb');
    this.jumpBtn = document.getElementById('jump-btn');
    const maxOffset = 46;
    let id = null;

    const move = (t) => {
      const r = this.joystick.getBoundingClientRect();
      let dx = t.clientX - (r.left + r.width / 2);
      let dy = t.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > maxOffset) { dx = (dx / d) * maxOffset; dy = (dy / d) * maxOffset; }
      this.pad.x = dx / maxOffset;
      this.pad.y = -dy / maxOffset;
      this.thumb.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    };
    const end = () => {
      id = null;
      this.pad.x = this.pad.y = 0;
      this.thumb.style.transform = 'translate(-50%, -50%)';
      if (settings.controls === Controls.PointerNav) this.joystick.style.opacity = '0';
    };

    this.joystick.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0]; id = t.identifier; move(t);
    }, { passive: false });
    this.joystick.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === id) move(t);
    }, { passive: false });
    this.joystick.addEventListener('touchend', end);
    this.joystick.addEventListener('touchcancel', end);

    // Ở chế độ "Trỏ và đi" trên điện thoại: cần điều khiển hiện ngay chỗ ngón tay chạm
    this.floatingStart = (t) => {
      const size = 132;
      this.joystick.style.left = `${t.clientX - size / 2}px`;
      this.joystick.style.top = `${t.clientY - size / 2}px`;
      this.joystick.style.bottom = 'auto';
      this.joystick.style.opacity = '1';
      id = t.identifier;
      move(t);
    };
    this.floatingMove = (e) => { for (const t of e.changedTouches) if (t.identifier === id) move(t); };
    this.floatingEnd = end;

    const press = (on) => (e) => {
      e.preventDefault();
      this.touchJump = on;
      this.jumpBtn.classList.toggle('pressed', on);
    };
    this.jumpBtn.addEventListener('touchstart', press(true), { passive: false });
    this.jumpBtn.addEventListener('touchend', press(false));
    this.jumpBtn.addEventListener('touchcancel', press(false));
  }

  // ---------- "Trỏ và đi" bằng chuột ----------
  setupPointerNav() {
    this.layer = document.getElementById('pointer-layer');
    const fromMouse = (e) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight * 0.55;
      const aspect = Math.max(window.innerWidth / window.innerHeight, 1);
      let x = ((e.clientX - cx) / cx) * aspect;
      let y = -(e.clientY - cy) / cy;
      x = Math.max(-1, Math.min(1, x * 1.4));
      y = Math.max(-1, Math.min(1, y * 1.6));
      this.pad.x = x; this.pad.y = y;
    };
    this.layer.addEventListener('mousedown', (e) => { this.pointerActive = true; fromMouse(e); });
    window.addEventListener('mousemove', (e) => { if (this.pointerActive) fromMouse(e); });
    window.addEventListener('mouseup', () => {
      if (!this.pointerActive) return;
      this.pointerActive = false; this.pad.x = this.pad.y = 0;
    });

    this.layer.addEventListener('touchstart', (e) => { e.preventDefault(); this.floatingStart(e.changedTouches[0]); }, { passive: false });
    this.layer.addEventListener('touchmove', (e) => { e.preventDefault(); this.floatingMove(e); }, { passive: false });
    this.layer.addEventListener('touchend', () => this.floatingEnd());
  }

  applyControlMode() {
    const touch = isTouchDevice();
    const pointerNav = settings.controls === Controls.PointerNav;
    document.body.classList.toggle('touch', touch);
    this.layer.classList.toggle('on', pointerNav && this.enabled);
    this.joystick.classList.toggle('on', touch && this.enabled);
    this.jumpBtn.classList.toggle('on', touch && this.enabled);
    if (touch) {
      if (pointerNav) {
        this.joystick.style.opacity = '0';
      } else {
        Object.assign(this.joystick.style, { opacity: '1', left: '24px', top: 'auto', bottom: '24px' });
      }
    }
  }

  enable() { this.enabled = true; this.applyControlMode(); }
}

export const input = new Input();
