// Bảng Cài Đặt: chất lượng hình ảnh, kiểu điều khiển, góc nhìn, độ trễ camera.

import gsap from 'gsap';
import { settings, CameraMode } from '../core/settings.js';
import { audio } from '../core/audio.js';

export class SettingsPanel {
  constructor() {
    this.el = document.getElementById('settings');
    this.btn = document.getElementById('btn-settings');
    this.btn.addEventListener('click', () => { audio.click(); this.toggle(); });
    document.getElementById('settings-close').addEventListener('click', () => { audio.click(); this.close(); });

    this.bindGroup('graphics', () => settings.quality, (v) => { settings.quality = v; });
    this.bindGroup('controls', () => settings.controls, (v) => { settings.controls = v; });

    // Đổi góc nhìn
    const modeBtn = document.getElementById('camera-mode');
    const modeText = document.getElementById('camera-mode-text');
    let turns = 0;
    const syncMode = () => { modeText.textContent = settings.cameraMode === CameraMode.FirstPerson ? 'Góc thứ nhất' : 'Góc thứ ba'; };
    modeBtn.addEventListener('click', () => {
      audio.click();
      turns++;
      modeBtn.style.transform = `rotate(${180 * turns}deg)`;
      settings.cameraMode = settings.cameraMode === CameraMode.ThirdPerson ? CameraMode.FirstPerson : CameraMode.ThirdPerson;
      syncMode();
    });
    syncMode();

    // Độ trễ camera
    const drag = document.getElementById('camera-drag');
    const fill = () => drag.style.setProperty('--p', `${((drag.value - drag.min) / (drag.max - drag.min)) * 100}%`);
    drag.value = settings.cameraDrag;
    fill();
    drag.addEventListener('input', () => { settings.cameraDrag = Number(drag.value); fill(); });
  }

  bindGroup(name, get, set) {
    const btns = [...this.el.querySelectorAll(`[data-group="${name}"] .opt`)];
    const sync = () => btns.forEach((b) => b.classList.toggle('active', Number(b.dataset.option) === get()));
    btns.forEach((b) => b.addEventListener('click', () => { audio.click(); set(Number(b.dataset.option)); sync(); }));
    sync();
  }

  open() {
    this.el.classList.add('open');
    this.btn.classList.add('active');
    // Các dòng hiện lần lượt (giống hiệu ứng của bản gốc)
    gsap.fromTo(this.el.querySelectorAll('.group__title, .opt, .row'),
      { opacity: 0, x: 14 }, { opacity: 1, x: 0, duration: 0.25, stagger: 0.035, ease: 'power2.out', delay: 0.05 });
  }
  close() { this.el.classList.remove('open'); this.btn.classList.remove('active'); }
  toggle() { this.el.classList.contains('open') ? this.close() : this.open(); }
}
