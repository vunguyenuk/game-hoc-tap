// Địa hình hòn đảo: tạo độ cao, tô màu theo vùng (cỏ / cát / đá) và cho phép hỏi "độ cao tại điểm (x, z)".

import * as THREE from 'three';
import { createNoise2D, fbm, smoothstep, lerp, clamp } from '../core/noise.js';
import { WORLD, RIVER, RIVER_HALF_WIDTH, PLACES } from './layout.js';
import { toonMaterial } from '../render/style.js';

const n1 = createNoise2D(7);
const n2 = createNoise2D(21);
const n3 = createNoise2D(99);

const gauss = (x, z, cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s));

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = clamp(((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz), 0, 1);
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}
export function distToRiver(x, z) {
  let d = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    d = Math.min(d, distToSegment(x, z, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
  }
  return d;
}

/** Công thức độ cao "lý tưởng" (trước khi chia lưới) */
export function rawHeight(x, z) {
  const R = WORLD.islandRadius;
  const r = Math.hypot(x, z);
  const edge = fbm(n1, x * 0.007, z * 0.007, 3) * 30;
  const land = smoothstep(R + 12, R - 34, r + edge);

  const rolling = (fbm(n2, x * 0.013, z * 0.013, 4) * 0.5 + 0.5) * 8.5;
  const bumps = fbm(n3, x * 0.05, z * 0.05, 2) * 0.9;
  let h = 1.6 + rolling + bumps;
  h += 13 * gauss(x, z, PLACES.centerHill.x, PLACES.centerHill.z, 34);
  h += 7 * gauss(x, z, PLACES.pineGrove.x, PLACES.pineGrove.z, 38);
  h += 9 * gauss(x, z, -40, -120, 30);
  h += 6 * gauss(x, z, 60, 120, 28);

  // Đồng cỏ: san phẳng nhẹ
  const meadow = smoothstep(PLACES.meadow.r + 18, PLACES.meadow.r - 10, Math.hypot(x - PLACES.meadow.x, z - PLACES.meadow.z));
  h = lerp(h, 4.2 + bumps * 0.4, meadow * 0.85);

  h = lerp(WORLD.seaFloor, h, land);

  // Sông: khoét một rãnh nông có thể lội qua
  const dr = distToRiver(x, z);
  const carve = smoothstep(RIVER_HALF_WIDTH + 6, RIVER_HALF_WIDTH - 1.5, dr) * smoothstep(0.15, 0.5, land);
  h = lerp(h, -1.25 + bumps * 0.15, carve);

  // Đảo nhỏ + dải cát nông dẫn ra đảo
  const isl = PLACES.islet;
  const di = Math.hypot(x - isl.x, z - isl.z) + fbm(n1, x * 0.05, z * 0.05, 2) * 4;
  const isletH = lerp(WORLD.seaFloor, 3.2 + bumps * 0.5 - (di / isl.r) * 2.2, smoothstep(isl.r + 8, isl.r - 6, di));
  h = Math.max(h, isletH);
  const [a, b] = PLACES.sandbar;
  const ds = distToSegment(x, z, a[0], a[1], b[0], b[1]);
  h = Math.max(h, lerp(WORLD.seaFloor, -0.45, smoothstep(9, 3, ds)));

  return h;
}

/** Bảng màu mặc định cho địa hình (bảng thiên nhiên có thể chỉnh) */
export class Terrain {
  constructor(colors, segments = 220) {
    this.colors = colors; // { grass, beach, rock } kiểu THREE.Color
    this.size = WORLD.size;
    this.seg = segments;
    this.step = this.size / segments;
    this.half = this.size / 2;

    // Lưới độ cao
    const N = segments + 1;
    this.heights = new Float32Array(N * N);
    for (let iz = 0; iz < N; iz++) {
      for (let ix = 0; ix < N; ix++) {
        const x = -this.half + ix * this.step;
        const z = -this.half + iz * this.step;
        this.heights[iz * N + ix] = rawHeight(x, z);
      }
    }
    this.buildMesh();
    this.buildHeightTexture();
  }

  h(ix, iz) {
    const N = this.seg + 1;
    ix = clamp(ix, 0, this.seg); iz = clamp(iz, 0, this.seg);
    return this.heights[iz * N + ix];
  }

  /** Độ cao chính xác trên mặt lưới tam giác (để nhân vật đứng khít mặt đất) */
  heightAt(x, z) {
    const fx = (x + this.half) / this.step;
    const fz = (z + this.half) / this.step;
    if (fx < 0 || fz < 0 || fx >= this.seg || fz >= this.seg) return WORLD.seaFloor;
    const ix = Math.floor(fx), iz = Math.floor(fz);
    const u = fx - ix, v = fz - iz;
    const h00 = this.h(ix, iz), h10 = this.h(ix + 1, iz), h01 = this.h(ix, iz + 1), h11 = this.h(ix + 1, iz + 1);
    // Cùng cách chia ô như khi dựng lưới: đường chéo từ (0,1) tới (1,0)
    if (u + v <= 1) return h00 + (h10 - h00) * u + (h01 - h00) * v;
    return h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  }

  normalAt(x, z) {
    const e = 0.6;
    const hx = this.heightAt(x + e, z) - this.heightAt(x - e, z);
    const hz = this.heightAt(x, z + e) - this.heightAt(x, z - e);
    return new THREE.Vector3(-hx, 2 * e, -hz).normalize();
  }

  buildMesh() {
    const S = this.seg;
    const tris = S * S * 2;
    const pos = new Float32Array(tris * 9);
    const col = new Float32Array(tris * 9);
    this.faceZone = new Uint8Array(tris);   // 0 cỏ, 1 cát, 2 đá
    this.faceVary = new Float32Array(tris); // độ biến thiên màu
    let t = 0;
    const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();

    const push = (p0, p1, p2) => {
      const o = t * 9;
      pos.set([...p0, ...p1, ...p2], o);
      a.fromArray(p0); b.fromArray(p1); c.fromArray(p2);
      v.subVectors(b, a).cross(c.clone().sub(a)).normalize();
      const hAvg = (p0[1] + p1[1] + p2[1]) / 3;
      const cx = (p0[0] + p1[0] + p2[0]) / 3, cz = (p0[2] + p1[2] + p2[2]) / 3;
      const slope = Math.abs(v.y);
      const noise = n3(cx * 0.08, cz * 0.08);
      let zone = 0;
      if (hAvg < 1.1 + noise * 0.5) zone = 1;
      if (slope < 0.8 || hAvg > 19 + noise * 2) zone = 2;
      this.faceZone[t] = zone;
      this.faceVary[t] = noise * 0.5 + 0.5;
      t++;
    };

    for (let iz = 0; iz < S; iz++) {
      for (let ix = 0; ix < S; ix++) {
        const x0 = -this.half + ix * this.step, x1 = x0 + this.step;
        const z0 = -this.half + iz * this.step, z1 = z0 + this.step;
        const p00 = [x0, this.h(ix, iz), z0];
        const p10 = [x1, this.h(ix + 1, iz), z0];
        const p01 = [x0, this.h(ix, iz + 1), z1];
        const p11 = [x1, this.h(ix + 1, iz + 1), z1];
        push(p00, p01, p10);
        push(p11, p10, p01);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals(); // lưới không dùng chỉ số → mỗi mặt phẳng riêng (kiểu low-poly)
    this.geometry = geo;
    this.recolor();

    this.material = toonMaterial({ vertexColors: true, cacheKey: '-terrain' });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.receiveShadow = true;
    this.mesh.name = 'terrain';
  }

  /** Tô lại màu khi người chơi đổi màu trong bảng thiên nhiên */
  recolor() {
    const col = this.geometry.attributes.color.array;
    const { grass, beach, rock } = this.colors;
    const dark = new THREE.Color(), tmp = new THREE.Color();
    const zones = [grass, beach, rock];
    for (let f = 0; f < this.faceZone.length; f++) {
      const base = zones[this.faceZone[f]];
      const k = this.faceVary[f];
      // Hai sắc độ xen kẽ cho đỡ đơn điệu (vẫn giữ kiểu màu phẳng)
      dark.copy(base).multiplyScalar(0.86);
      tmp.copy(dark).lerp(base, k > 0.5 ? 1 : 0.35 + k);
      for (let i = 0; i < 3; i++) {
        col[f * 9 + i * 3] = tmp.r; col[f * 9 + i * 3 + 1] = tmp.g; col[f * 9 + i * 3 + 2] = tmp.b;
      }
    }
    this.geometry.attributes.color.needsUpdate = true;
  }

  /** Ảnh độ cao (để mặt nước biết chỗ nào nông / sâu) */
  buildHeightTexture() {
    const N = this.seg + 1;
    // Dùng số thực nửa độ chính xác: mọi máy WebGL2 đều nội suy mượt được
    const data = new Uint16Array(N * N);
    for (let i = 0; i < data.length; i++) data[i] = THREE.DataUtils.toHalfFloat(this.heights[i]);
    const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    this.heightTexture = tex;
  }

  /** Lấy ngẫu nhiên các điểm thuộc một vùng (dùng để trồng cỏ, cây) */
  isGrass(x, z) {
    const h = this.heightAt(x, z);
    const n = this.normalAt(x, z);
    return h > 1.3 && n.y > 0.84 && h < 18;
  }
}
