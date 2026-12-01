// Camera đi theo nhân vật.
//  • Góc thứ ba: xoay quanh nhân vật bằng cách kéo chuột / vuốt, lăn chuột để phóng to thu nhỏ
//  • Góc thứ nhất: nhìn qua mắt nhân vật
//  • Chế độ "Trỏ và đi": camera tự xoay theo sau lưng nhân vật
// Mặc định nhìn chéo từ trên cao xuống — góc quen thuộc của Longhoang.

import * as THREE from 'three';
import { settings, Controls, CameraMode } from '../core/settings.js';

const FOLLOW_PITCH = 0.6;
const FOLLOW_DISTANCE = 11.5;

export class CameraRig {
  constructor(camera, dom, terrain) {
    this.camera = camera;
    this.terrain = terrain;
    this.target = new THREE.Vector3();
    this.smoothTarget = new THREE.Vector3();
    this.yaw = Math.PI * 0.15;
    this.pitch = FOLLOW_PITCH;   // Hạ góc để đọc được dáng người và độ cao của cỏ.
    this.distance = FOLLOW_DISTANCE;
    this.userDistance = FOLLOW_DISTANCE;
    this.yawVel = 0;
    this.pitchVel = 0;
    this.enabled = false;
    this.intro = null;

    // Kéo để xoay
    let drag = null;
    const down = (x, y, id) => { if (this.canRotate()) drag = { x, y, id }; };
    const move = (x, y, id) => {
      if (!drag || (id !== undefined && drag.id !== id)) return;
      const dx = x - drag.x, dy = y - drag.y;
      drag.x = x; drag.y = y;
      const k = 0.0045;
      this.yawVel -= dx * k;
      this.pitchVel += dy * k * 0.8;
    };
    const up = () => { drag = null; };
    dom.addEventListener('mousedown', (e) => down(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => move(e.clientX, e.clientY));
    window.addEventListener('mouseup', up);
    dom.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; down(t.clientX, t.clientY, t.identifier); }, { passive: true });
    dom.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) move(t.clientX, t.clientY, t.identifier); }, { passive: true });
    dom.addEventListener('touchend', up);

    // Đổi góc nhìn: đặt lại độ nghiêng cho hợp
    settings.on('cameraMode', () => {
      this.pitch = settings.cameraMode === CameraMode.FirstPerson ? 0.05 : FOLLOW_PITCH;
    });

    dom.addEventListener('wheel', (e) => {
      if (!this.enabled || settings.cameraMode === CameraMode.FirstPerson) return;
      e.preventDefault();
      this.userDistance = THREE.MathUtils.clamp(this.userDistance * (e.deltaY > 0 ? 1.1 : 0.9), 5, 42);
    }, { passive: false });
  }

  canRotate() { return this.enabled && settings.controls === Controls.Adventurer; }

  /** Đoạn mở màn: camera từ trên cao lao xuống nhân vật */
  playIntro(duration = 5) {
    this.intro = { t: 0, duration, fromDist: 170, fromPitch: 1.25 };
    this.distance = 170;
    this.pitch = 1.25;
  }

  update(dt, player) {
    const p = player.position;
    const firstPerson = settings.cameraMode === CameraMode.FirstPerson;

    // Mục tiêu được làm mượt (giống "bóng ma" theo sau nhân vật ở bản gốc)
    this.target.set(p.x, p.y + 1.55, p.z);
    this.smoothTarget.x += (this.target.x - this.smoothTarget.x) * Math.min(dt * 9, 1);
    this.smoothTarget.z += (this.target.z - this.smoothTarget.z) * Math.min(dt * 9, 1);
    const ky = this.target.y > this.smoothTarget.y ? 6 : 3;
    this.smoothTarget.y += (this.target.y - this.smoothTarget.y) * Math.min(dt * ky, 1);

    // Độ trễ xoay (thanh "Độ trễ camera" trong cài đặt): số lớn → dừng nhanh
    const damp = THREE.MathUtils.clamp(settings.cameraDrag * 9, 0.03, 0.6);
    this.yaw += this.yawVel;
    this.pitch += this.pitchVel;
    const f = Math.pow(1 - damp, dt * 60);
    this.yawVel *= f; this.pitchVel *= f;

    if (settings.controls === Controls.PointerNav && this.enabled) {
      // Tự xoay ra sau lưng nhân vật
      const behind = player.facing + Math.PI;
      let d = ((behind - this.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      const moving = Math.hypot(player.velocity.x, player.velocity.z) > 0.5 ? 1 : 0;
      this.yaw += d * Math.min(dt * 1.6, 1) * moving;
      this.pitch += (0.62 - this.pitch) * Math.min(dt * 2, 1);
      this.userDistance += (FOLLOW_DISTANCE - this.userDistance) * Math.min(dt * 2, 1);
    }

    if (this.cover && !firstPerson && !this.intro) {
      if (this.pitchBeforeCover == null) this.pitchBeforeCover = this.pitch;
      this.pitch += (0.22 - this.pitch) * Math.min(dt * 3, 1);
    } else if (this.pitchBeforeCover != null) {
      // ra khỏi gầm cầu → trả lại góc nhìn cũ
      this.pitch += (this.pitchBeforeCover - this.pitch) * Math.min(dt * 3, 1);
      if (Math.abs(this.pitch - this.pitchBeforeCover) < 0.01) this.pitchBeforeCover = null;
    }

    const minPitch = firstPerson ? -1.2 : 0.12;
    this.pitch = THREE.MathUtils.clamp(this.pitch, minPitch, 1.4);

    // Đoạn mở màn
    let dist = this.cover ? Math.min(this.userDistance, 9) : this.userDistance;
    if (this.intro) {
      this.intro.t += dt;
      const k = Math.min(this.intro.t / this.intro.duration, 1);
      const e = 1 - Math.pow(2, -10 * k); // giống "expo.out"
      dist = THREE.MathUtils.lerp(this.intro.fromDist, this.userDistance, e);
      this.pitch = THREE.MathUtils.lerp(this.intro.fromPitch, FOLLOW_PITCH, e);
      if (k >= 1) this.intro = null;
    }
    this.distance += (dist - this.distance) * Math.min(dt * (this.intro ? 30 : 8), 1);

    const cam = this.camera;
    if (firstPerson && !this.intro) {
      cam.position.copy(this.smoothTarget).add(new THREE.Vector3(0, 0.05, 0));
      const look = new THREE.Vector3(
        -Math.sin(this.yaw) * Math.cos(this.pitch),
        -Math.sin(this.pitch) * 0.9,
        -Math.cos(this.yaw) * Math.cos(this.pitch)
      );
      cam.lookAt(cam.position.clone().add(look));
      player.setVisible(false);
    } else {
      const d = this.distance;
      cam.position.set(
        this.smoothTarget.x + Math.sin(this.yaw) * Math.cos(this.pitch) * d,
        this.smoothTarget.y + Math.sin(this.pitch) * d,
        this.smoothTarget.z + Math.cos(this.yaw) * Math.cos(this.pitch) * d
      );
      // không cho camera chui xuống đất
      const g = this.terrain.heightAt(cam.position.x, cam.position.z) + 1.2;
      if (cam.position.y < g) cam.position.y = g;
      cam.lookAt(this.smoothTarget);
      player.setVisible(true);
    }
  }

  /** Hướng camera đang nhìn (để biết "đi tới" là hướng nào) */
  get heading() { return this.yaw; }
}
