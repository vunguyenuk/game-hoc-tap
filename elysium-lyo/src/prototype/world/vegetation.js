// Cây cối, đá, bụi rậm và thảm cỏ đung đưa trong gió.
// Mỗi loại dùng InstancedMesh: vẽ hàng nghìn bản sao chỉ với một lệnh vẽ → nhẹ máy.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toonMaterial, addOutline } from '../render/style.js';
import { GrassField } from './grass.js';
import { mulberry32, createNoise2D } from '../core/noise.js';
import { PLACES, BRIDGES, POWER_SPOTS } from './layout.js';
import { distToRiver } from './terrain.js';

const rnd = mulberry32(2024);
const noise = createNoise2D(5);
const dummy = new THREE.Object3D();

function pineGeometry() {
  const parts = [
    [2.3, 3.4, 2.4], [1.8, 2.8, 4.1], [1.2, 2.2, 5.6],
  ].map(([r, h, y]) => new THREE.ConeGeometry(r, h, 7).translate(0, y, 0));
  return mergeGeometries(parts);
}
function roundTreeGeometry() {
  const a = new THREE.IcosahedronGeometry(2.6, 0).translate(0, 4.6, 0);
  const b = new THREE.IcosahedronGeometry(1.7, 0).translate(1.5, 3.8, 0.6);
  const c = new THREE.IcosahedronGeometry(1.5, 0).translate(-1.3, 4.1, -0.7);
  return mergeGeometries([a, b, c]);
}

export class Vegetation {
  constructor(terrain, grassProps) {
    this.terrain = terrain;
    this.group = new THREE.Group();
    this.colliders = []; // { x, z, r, top }
    this.blocked = [
      ...BRIDGES.map((b) => ({ x: b.x, z: b.z, r: 14 })),
      ...POWER_SPOTS.map((p) => ({ x: p.x, z: p.z, r: 6 })),
      { x: PLACES.start.x, z: PLACES.start.z, r: 9 },
      { x: PLACES.beachRock.x, z: PLACES.beachRock.z, r: 10 },
    ];
    this.placeTrees();
    this.placeRocks();
    this.placeBushes();
    this.buildGrass(grassProps);
  }

  isFree(x, z, extra = 0) {
    for (const b of this.blocked) if (Math.hypot(x - b.x, z - b.z) < b.r + extra) return false;
    if (distToRiver(x, z) < 10) return false;
    const m = PLACES.meadow; if (Math.hypot(x - m.x, z - m.z) < m.r) return false;
    const i = PLACES.islet; if (Math.hypot(x - i.x, z - i.z) < i.r + 14) return false; // "đảo không cây"
    return true;
  }

  scatter(count, test, tries = 20) {
    const out = [];
    const R = 175;
    for (let i = 0; i < count * tries && out.length < count; i++) {
      const x = (rnd() * 2 - 1) * R, z = (rnd() * 2 - 1) * R;
      if (test(x, z)) out.push([x, z]);
    }
    return out;
  }

  makeInstanced(geo, color, transforms, outline = 0.08, vary = 0.12) {
    const mat = toonMaterial({ color: 0xffffff });
    const mesh = new THREE.InstancedMesh(geo, mat, transforms.length);
    const base = new THREE.Color(color), c = new THREE.Color();
    transforms.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0);
      dummy.scale.setScalar(t.s);
      if (t.sy) dummy.scale.y *= t.sy;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      c.copy(t.color ? new THREE.Color(t.color) : base).offsetHSL((rnd() - 0.5) * 0.02, 0, (rnd() - 0.5) * vary);
      mesh.setColorAt(i, c);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    if (outline) addOutline(mesh, outline);
    this.group.add(mesh);
    return mesh;
  }

  placeTrees() {
    const T = this.terrain;
    const g = PLACES.pineGrove;
    // Rừng thông dày ở phía Tây
    const pines = [
      ...this.scatter(70, (x, z) => Math.hypot(x - g.x, z - g.z) < g.r && T.isGrass(x, z) && this.isFree(x, z)),
      ...this.scatter(55, (x, z) => T.heightAt(x, z) > 7 && T.isGrass(x, z) && this.isFree(x, z)),
    ];
    // Cây tán tròn rải rác
    const rounds = this.scatter(120, (x, z) => T.isGrass(x, z) && this.isFree(x, z) && Math.hypot(x - g.x, z - g.z) > g.r - 6 && noise(x * 0.02, z * 0.02) > -0.25);

    const pineT = [], pineTrunk = [];
    pines.forEach(([x, z]) => {
      const s = 0.85 + rnd() * 0.65, y = T.heightAt(x, z) - 0.2, ry = rnd() * 6.28;
      pineT.push({ x, y, z, s, ry });
      pineTrunk.push({ x, y, z, s, ry });
      this.colliders.push({ x, z, r: 0.55 * s + 0.25, top: y + 6 * s });
    });
    const roundT = [], roundTrunk = [];
    const autumn = ['#f2a33a', '#e7783a', '#f0c23b'];
    rounds.forEach(([x, z]) => {
      const s = 0.8 + rnd() * 0.6, y = T.heightAt(x, z) - 0.2, ry = rnd() * 6.28;
      const color = rnd() < 0.16 ? autumn[Math.floor(rnd() * 3)] : null;
      roundT.push({ x, y, z, s, ry, color });
      roundTrunk.push({ x, y, z, s, ry });
      this.colliders.push({ x, z, r: 0.6 * s + 0.25, top: y + 6 * s });
    });

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 6).translate(0, 1.5, 0);
    const trunkGeo2 = new THREE.CylinderGeometry(0.32, 0.5, 3.8, 6).translate(0, 1.8, 0);
    this.pineFoliage = this.makeInstanced(pineGeometry(), '#4f7a3a', pineT, 0.1);
    this.makeInstanced(trunkGeo, '#7b5236', pineTrunk, 0.07);
    this.roundFoliage = this.makeInstanced(roundTreeGeometry(), '#8fb84a', roundT, 0.1, 0.16);
    this.makeInstanced(trunkGeo2, '#86593a', roundTrunk, 0.07);
    this.treeSpots = [...pines, ...rounds];
  }

  placeRocks() {
    const T = this.terrain;
    const list = this.scatter(70, (x, z) => {
      const h = T.heightAt(x, z);
      return h > -0.5 && this.isFree(x, z, 2) && (T.normalAt(x, z).y < 0.9 || (h < 2 && rnd() < 0.5));
    });
    const tr = list.map(([x, z]) => {
      const s = 0.5 + rnd() * 1.3;
      const y = T.heightAt(x, z) - 0.2 * s;
      this.colliders.push({ x, z, r: 1.05 * s, top: y + 1.3 * s });
      return { x, y, z, s, ry: rnd() * 6.28, rx: rnd() * 0.4, sy: 0.7 + rnd() * 0.4 };
    });
    // Tảng đá lớn trên bãi cát (manh mối cho sức mạnh Đất)
    const br = PLACES.beachRock;
    const by = T.heightAt(br.x, br.z) - 0.8;
    tr.push({ x: br.x, y: by, z: br.z, s: 4.2, ry: 0.6, sy: 0.9 });
    this.colliders.push({ x: br.x, z: br.z, r: 4.3, top: by + 5.4 });

    const geo = new THREE.DodecahedronGeometry(1.2, 0);
    // làm méo nhẹ cho tự nhiên
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (p.getY(i) > 0 ? 1.05 : 0.6));
    geo.computeVertexNormals();
    this.makeInstanced(geo, '#a9a5b8', tr, 0.08, 0.1);
  }

  placeBushes() {
    const T = this.terrain;
    const list = this.scatter(160, (x, z) => T.isGrass(x, z) && this.isFree(x, z));
    const tr = list.map(([x, z]) => ({ x, y: T.heightAt(x, z) + 0.2, z, s: 0.5 + rnd() * 0.6, ry: rnd() * 6.28, sy: 0.75 }));
    const geo = new THREE.IcosahedronGeometry(1.1, 0);
    this.makeInstanced(geo, '#6f9a3c', tr, 0.07, 0.14);
  }

  // ---------------------------------------------------------------
  // Thảm cỏ
  // ---------------------------------------------------------------
  buildGrass(props) {
    this.grassField = new GrassField(this.terrain, props, this.treeSpots, this.colliders);
    this.grassUniforms = this.grassField.uniforms;
    this.grass = this.grassField.group;
    this.group.add(this.grass);
  }

  setGrassDensity(fraction) { this.grassField.setDensity(fraction); }

  update(dt, time, player, sunDir) { this.grassField.update(dt, time, player, sunDir); }
}
