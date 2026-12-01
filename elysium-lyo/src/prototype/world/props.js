// Đồ vật trên đảo: cầu gỗ (đi được bên trên, chui được bên dưới) và đồ trang trí Halloween.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toonMaterial, addOutline, paint, flatMaterial } from '../render/style.js';
import { mulberry32 } from '../core/noise.js';
import { BRIDGES } from './layout.js';

const rnd = mulberry32(77);

export class Bridges {
  constructor(terrain) {
    this.group = new THREE.Group();
    this.decks = [];
    this.colliders = [];
    const mat = toonMaterial({ vertexColors: true, cacheKey: '-bridge' });

    for (const src of BRIDGES) {
      // Hướng dọc theo cây cầu (sau khi xoay quanh trục đứng một góc angle)
      const dirX = Math.cos(src.angle), dirZ = -Math.sin(src.angle);
      const deckY = src.deckY;
      // Dò từ giữa sông ra hai bên tới chỗ bờ cao bằng mặt cầu → hai đầu cầu chạm bờ vừa khít
      const findBank = (sign) => {
        for (let u = 0; u < 30; u += 0.25) {
          if (terrain.heightAt(src.x + dirX * u * sign, src.z + dirZ * u * sign) >= deckY - 0.15) return u * sign;
        }
        return 12 * sign;
      };
      const uA = findBank(-1) - 0.8, uB = findBank(1) + 0.8;
      const mid = (uA + uB) / 2;
      const b = { ...src, length: uB - uA, x: src.x + dirX * mid, z: src.z + dirZ * mid };

      const parts = [];
      // Ván sàn
      const planks = 14;
      for (let i = 0; i < planks; i++) {
        const u = -b.length / 2 + (i + 0.5) * (b.length / planks);
        const g = new THREE.BoxGeometry(b.length / planks - 0.12, 0.28, b.width).translate(u, -0.14 + (i % 2) * 0.03, 0);
        parts.push(paint(g, i % 3 === 0 ? '#b97a45' : '#c98b4f'));
      }
      // Dầm dưới
      [-1, 1].forEach((s) => parts.push(paint(new THREE.BoxGeometry(b.length, 0.4, 0.35).translate(0, -0.45, s * (b.width / 2 - 0.3)), '#7b5236')));
      // Cột + tay vịn
      [-1, 1].forEach((s) => {
        for (let i = 0; i <= 4; i++) {
          const u = -b.length / 2 + 0.4 + i * ((b.length - 0.8) / 4);
          parts.push(paint(new THREE.BoxGeometry(0.3, 1.3, 0.3).translate(u, 0.6, s * (b.width / 2 + 0.05)), '#86593a'));
        }
        parts.push(paint(new THREE.BoxGeometry(b.length - 0.4, 0.2, 0.24).translate(0, 1.2, s * (b.width / 2 + 0.05)), '#c98b4f'));
      });
      // Chân cầu cắm xuống lòng sông
      [-0.32, 0.32].forEach((k) => [-1, 1].forEach((s) => {
        parts.push(paint(new THREE.CylinderGeometry(0.22, 0.26, deckY + 2, 6).translate(k * b.length, -(deckY + 2) / 2 - 0.3, s * (b.width / 2 - 0.3)), '#6b4630'));
      }));

      const geo = mergeGeometries(parts);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(b.x, deckY, b.z);
      mesh.rotation.y = b.angle;
      mesh.castShadow = mesh.receiveShadow = true;
      addOutline(mesh, 0.06);
      this.group.add(mesh);

      this.decks.push({ ...b, deckY, cos: Math.cos(-b.angle), sin: Math.sin(-b.angle) });
    }
  }

  /** Nếu (x, z) nằm trên mặt cầu thì trả về độ cao mặt cầu, không thì null */
  deckAt(x, z) {
    for (const d of this.decks) {
      const dx = x - d.x, dz = z - d.z;
      // đổi sang hệ toạ độ của cây cầu
      const u = dx * Math.cos(d.angle) - dz * Math.sin(d.angle);
      const v = dx * Math.sin(d.angle) + dz * Math.cos(d.angle);
      if (Math.abs(u) <= d.length / 2 + 0.4 && Math.abs(v) <= d.width / 2 + 0.1) return { y: d.deckY, u, v, deck: d };
    }
    return null;
  }
}

/** Đồ trang trí Halloween: bí ngô dưới gốc cây + đèn lồng bay lơ lửng */
export class HalloweenProps {
  constructor(terrain, treeSpots) {
    this.group = new THREE.Group();
    this.group.visible = false;

    // --- Bí ngô ---
    const body = new THREE.SphereGeometry(0.55, 8, 6).scale(1, 0.75, 1);
    const stem = new THREE.CylinderGeometry(0.06, 0.09, 0.3, 5).translate(0, 0.5, 0);
    const geo = mergeGeometries([paint(body, '#ff8a1e'), paint(stem, '#4f6b2a')]);
    const spots = treeSpots.filter(() => rnd() < 0.45).slice(0, 70);
    const mesh = new THREE.InstancedMesh(geo, toonMaterial({ vertexColors: true, cacheKey: '-pumpkin' }), spots.length);
    const d = new THREE.Object3D();
    spots.forEach(([x, z], i) => {
      const a = rnd() * 6.28, r = 1.4 + rnd() * 1.2;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      d.position.set(px, terrain.heightAt(px, pz) + 0.3, pz);
      d.rotation.y = rnd() * 6.28;
      d.scale.setScalar(0.7 + rnd() * 0.8);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    });
    mesh.castShadow = true;
    addOutline(mesh, 0.05);
    this.group.add(mesh);

    // --- Đèn lồng bay ---
    const count = 110;
    const lantern = new THREE.CylinderGeometry(0.35, 0.28, 0.75, 6);
    this.lanterns = new THREE.InstancedMesh(lantern, flatMaterial({ color: '#ffb547' }), count);
    this.lanternData = [];
    const halo = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 220;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const y = Math.max(terrain.heightAt(x, z), 0) + 6 + rnd() * 34;
      this.lanternData.push({ x, y, z, phase: rnd() * 6.28, speed: 0.3 + rnd() * 0.5, rise: 0.4 + rnd() * 0.6 });
      halo.set([x, y, z], i * 3);
    }
    addOutline(this.lanterns, 0.06);
    this.group.add(this.lanterns);

    // quầng sáng quanh đèn
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,190,90,1)'); grd.addColorStop(0.35, 'rgba(255,140,40,.45)'); grd.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    const hgeo = new THREE.BufferGeometry();
    hgeo.setAttribute('position', new THREE.BufferAttribute(halo, 3));
    this.halos = new THREE.Points(hgeo, new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(c), size: 6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.halos.frustumCulled = false;
    this.group.add(this.halos);
  }

  update(t) {
    if (!this.group.visible) return;
    const d = new THREE.Object3D();
    const hp = this.halos.geometry.attributes.position;
    this.lanternData.forEach((l, i) => {
      const y = l.y + Math.sin(t * l.speed + l.phase) * 1.2 * l.rise;
      const x = l.x + Math.sin(t * 0.2 + l.phase) * 0.8;
      d.position.set(x, y, l.z);
      d.rotation.set(Math.sin(t + l.phase) * 0.12, t * 0.3 + l.phase, 0);
      d.updateMatrix();
      this.lanterns.setMatrixAt(i, d.matrix);
      hp.setXYZ(i, x, y, l.z);
    });
    this.lanterns.instanceMatrix.needsUpdate = true;
    hp.needsUpdate = true;
  }
}
