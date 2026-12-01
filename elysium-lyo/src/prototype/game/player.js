// Nhân vật Boy màu cát và animation theo mẫu Elysium do người dùng cung cấp.
// Vật lý đơn giản: trọng lực, nhảy, đứng trên địa hình / mặt cầu, va chạm thân cây & đá, bơi khi nước sâu.

import * as THREE from 'three';
import { ElysiumCharacter } from './character.js';
import { WORLD, PLACES } from '../world/layout.js';
import { audio } from '../core/audio.js';

const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

export class Player {
  constructor(world) {
    this.world = world; // { terrain, bridges, water, colliders }
    this.root = new THREE.Group();
    this.root.name = 'player';
    this.character = new ElysiumCharacter();
    this.body = this.character.root;
    this.root.add(this.body);
    this.buildShadow();

    this.position = this.root.position;
    this.velocity = new THREE.Vector3();
    this.facing = PLACES.start.facing;
    this.grounded = false;
    this.swimming = false;
    this.walkPhase = 0;
    this.squash = 0;
    this.jumpHeld = false;
    this.reset();
  }

  async loadCharacter() { await this.character.load(); }

  buildShadow() {
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x202a21, transparent: true, opacity: 0.23, depthWrite: false }));
    shadow.renderOrder = 2;
    this.blob = shadow;
  }

  reset() {
    const s = PLACES.start;
    this.position.set(s.x, this.world.terrain.heightAt(s.x, s.z) + 0.5, s.z);
    this.velocity.set(0, 0, 0);
    this.facing = s.facing;
    this.root.rotation.y = this.facing;
  }

  /** Mặt đất dưới chân: địa hình hoặc mặt cầu (nếu đang ở trên cầu) */
  groundAt(x, z, y) {
    let g = this.world.terrain.heightAt(x, z);
    const deck = this.world.bridges.deckAt(x, z);
    if (deck && y >= deck.y - 0.7) g = Math.max(g, deck.y);
    return g;
  }

  update(dt, move, sprint, jump, camYaw, time) {
    const v = this.velocity;
    const p = this.position;

    // Hướng đi theo góc camera
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
    let wx = rightX * move.x + fwdX * move.y;
    let wz = rightZ * move.x + fwdZ * move.y;
    const amount = Math.min(Math.hypot(wx, wz), 1);

    const speed = this.swimming ? (sprint ? 5.2 : 3.4) : (sprint ? 11 : 5.6);
    const accel = this.grounded || this.swimming ? 12 : 3.5;
    v.x += (wx * speed - v.x) * Math.min(accel * dt, 1);
    v.z += (wz * speed - v.z) * Math.min(accel * dt, 1);
    if (amount > 0.05) this.facing = lerpAngle(this.facing, Math.atan2(wx, wz), Math.min(dt * 12, 1));

    // Trọng lực + nhảy
    v.y -= 28 * dt;
    if (jump && (this.grounded || this.swimming) && !this.jumpHeld) {
      v.y = this.swimming ? 7.5 : 10.5;
      this.grounded = false;
      this.jumpHeld = true;
      audio.jump();
    }
    if (!jump) this.jumpHeld = false;

    p.x += v.x * dt; p.z += v.z * dt; p.y += v.y * dt;

    // Va chạm với thân cây / đá (đẩy ra theo vòng tròn)
    for (const c of this.world.colliders) {
      if (p.y > c.top) continue;
      const dx = p.x - c.x, dz = p.z - c.z;
      const r = c.r + 0.35;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        p.x = c.x + (dx / d) * r; p.z = c.z + (dz / d) * r;
      }
    }

    // Giới hạn thế giới
    const lim = WORLD.size / 2 - 20;
    const rr = Math.hypot(p.x, p.z);
    if (rr > lim) { p.x *= lim / rr; p.z *= lim / rr; }

    // Mặt đất / mặt nước
    const ground = this.groundAt(p.x, p.z, p.y);
    const surface = this.world.water.surfaceAt(p.x, p.z, time);
    const wasGrounded = this.grounded;
    this.swimming = false;
    if (ground < surface - 1.05 && p.y < surface - 0.6) {
      // Nước sâu: nổi trên mặt nước
      this.swimming = true;
      const floatY = surface - 0.92;
      if (p.y < floatY) { p.y += (floatY - p.y) * Math.min(dt * 8, 1); v.y = Math.max(v.y, 0); }
      this.grounded = false;
    } else if (p.y <= ground) {
      if (!wasGrounded && v.y < -9) { this.squash = Math.min(-v.y / 30, 0.35); audio.land(); }
      p.y = ground; v.y = 0; this.grounded = true;
    } else if (wasGrounded && v.y <= 0 && p.y - ground < 0.45) {
      p.y = ground; v.y = 0; this.grounded = true; // bám đất khi đi xuống dốc
    } else {
      this.grounded = false;
    }

    if (p.y < -30) this.reset();

    this.animate(dt, Math.hypot(v.x, v.z), time);
    this.blob.position.set(p.x, Math.max(ground, this.swimming ? -10 : ground) + 0.04, p.z);
    const air = Math.min(Math.max(p.y - ground, 0) / 6, 1);
    this.blob.scale.setScalar(1 - air * 0.6);
    this.blob.visible = !this.swimming;
  }

  animate(dt, hSpeed, time, preview = false) {
    this.root.rotation.y = lerpAngle(this.root.rotation.y, this.facing, Math.min(dt * 14, 1));
    this.character.update(dt, this, hSpeed, preview);
    const targetLean = this.swimming ? 0.4 : this.grounded ? Math.min(hSpeed / 11, 1) * 0.06 : 0;
    this.body.rotation.x += (targetLean - this.body.rotation.x) * Math.min(dt * 6, 1);
    this.squash *= Math.pow(0.0005, dt);
    this.body.scale.set(1 + this.squash * 0.15, 1 - this.squash * 0.25, 1 + this.squash * 0.15);
  }

  setVisible(v) { this.root.visible = v; }
}
