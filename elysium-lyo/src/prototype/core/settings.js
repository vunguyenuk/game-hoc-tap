// Quản lý cài đặt người chơi: chất lượng hình, kiểu điều khiển, camera, mùa.
// Giống bản gốc Elysium: lưu vào trình duyệt, báo cho các phần khác khi có thay đổi.

import { Emitter, load, save } from './store.js';

export const Quality = { Extreme: 0, Optimal: 1, Performance: 2 };
export const Controls = { Adventurer: 0, PointerNav: 1 };
export const CameraMode = { ThirdPerson: 1, FirstPerson: 2 };

export const isTouchDevice = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;

class SettingsManager extends Emitter {
  constructor() {
    super();
    const saved = load('settings');
    this.settings = saved || {
      graphicsQuality: Quality.Optimal,
      // Máy cảm ứng mặc định dùng "Trỏ và đi", máy tính dùng "Phiêu lưu"
      controls: isTouchDevice() ? Controls.PointerNav : Controls.Adventurer,
      camera: { mode: CameraMode.ThirdPerson, drag: 0.02, zoom: 0.5 },
    };
    // Mỗi lần vào game đều bắt đầu ở góc thứ ba (giống bản gốc)
    this.settings.camera.mode = CameraMode.ThirdPerson;
    if (!saved) this.persist();

    this.halloween = false;
  }

  persist() { save('settings', this.settings); }

  get quality() { return this.settings.graphicsQuality; }
  set quality(v) { this.settings.graphicsQuality = v; this.persist(); this.emit('quality'); }

  get controls() { return this.settings.controls; }
  set controls(v) { this.settings.controls = v; this.persist(); this.emit('controls'); }

  get cameraMode() { return this.settings.camera.mode; }
  set cameraMode(v) { this.settings.camera.mode = v; this.emit('camera'); this.emit('cameraMode'); }

  get cameraDrag() { return this.settings.camera.drag; }
  set cameraDrag(v) { this.settings.camera.drag = v; this.persist(); this.emit('camera'); }

  setHalloween(on) {
    if (this.halloween === on) return;
    this.halloween = on;
    this.emit('season');
  }

  isFirstVisit() { return !load('visited', false); }
  markVisited() { save('visited', true); }
}

export const settings = new SettingsManager();
