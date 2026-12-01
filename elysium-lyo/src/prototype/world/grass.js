// Cỏ lá cong theo từng ô quanh người chơi. Hình học và shader được dựng bằng code.
// Vệt rạp dùng texture có bộ nhớ: giữ 5s, sau đó phục hồi trong 1.5s.
import * as THREE from 'three';
import { shared, fogPars } from '../render/style.js';
import { mulberry32 } from '../core/noise.js';
import { PLACES } from './layout.js';

const TILE = 8;
const RADIUS = 3;
const BLADES = 1600;

export class GrassTrail {
  constructor(worldSize, resolution = 512) {
    this.size = worldSize;
    this.resolution = resolution;
    this.cell = worldSize / resolution;
    this.data = new Uint8Array(resolution * resolution * 4);
    this.stamps = new Float32Array(resolution * resolution);
    this.strength = new Float32Array(resolution * resolution);
    this.active = new Set();
    this.texture = new THREE.DataTexture(this.data, resolution, resolution, THREE.RGBAFormat);
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;
    this.last = null;
    this.elapsed = 0;
  }

  stamp(x, z, time, direction) {
    const r = 1.15, N = this.resolution, cell = this.cell;
    const cx = (x + this.size / 2) / cell - 0.5;
    const cz = (z + this.size / 2) / cell - 0.5;
    const reach = Math.ceil(r / cell);
    for (let iz = Math.max(0, Math.floor(cz) - reach); iz <= Math.min(N - 1, Math.ceil(cz) + reach); iz++) {
      for (let ix = Math.max(0, Math.floor(cx) - reach); ix <= Math.min(N - 1, Math.ceil(cx) + reach); ix++) {
        const d = Math.hypot(ix - cx, iz - cz) * cell;
        if (d >= r) continue;
        const i = iz * N + ix, o = i * 4;
        const strength = Math.pow(1 - d / r, 0.55);
        this.strength[i] = Math.max(this.data[o] / 255, strength);
        this.stamps[i] = time;
        this.data[o] = Math.round(this.strength[i] * 255);
        this.data[o + 1] = Math.round((Math.sin(direction) * 0.5 + 0.5) * 255);
        this.data[o + 2] = Math.round((Math.cos(direction) * 0.5 + 0.5) * 255);
        this.data[o + 3] = 255;
        this.active.add(i);
      }
    }
  }

  update(dt, time, player) {
    // Không dập cỏ dưới chân khi nhân vật đang nhảy, bơi hoặc vừa dịch chuyển xa.
    if (player.grounded && !player.swimming) {
      const p = player.position, last = this.last;
      const distance = last ? Math.hypot(p.x - last.x, p.z - last.z) : Infinity;
      if (distance > 0.22) {
        if (last && distance < 4) {
          const steps = Math.ceil(distance / 0.3);
          for (let j = 1; j < steps; j++) this.stamp(
            THREE.MathUtils.lerp(last.x, p.x, j / steps),
            THREE.MathUtils.lerp(last.z, p.z, j / steps), time, player.facing);
        }
        this.stamp(p.x, p.z, time, player.facing);
        this.last = { x: p.x, z: p.z };
      }
    } else this.last = null;

    this.elapsed += dt;
    if (this.elapsed < 1 / 30) return;
    this.elapsed = 0;
    let dirty = this.active.size > 0;
    for (const i of this.active) {
      const age = time - this.stamps[i];
      const recovery = THREE.MathUtils.clamp(1 - (age - 5) / 1.5, 0, 1);
      this.data[i * 4] = Math.round(this.strength[i] * recovery * 255);
      if (recovery === 0) { this.active.delete(i); this.strength[i] = 0; }
    }
    if (dirty) this.texture.needsUpdate = true;
  }
}

export class GrassField {
  constructor(terrain, props, treeSpots, colliders) {
    this.terrain = terrain;
    this.group = new THREE.Group();
    this.group.name = 'grass-field';
    this.trail = new GrassTrail(terrain.size);
    this.fraction = 0.8;
    this.centerX = this.centerZ = null;
    this.tiles = [];

    // Chỉ tính mask tĩnh một lần: thân cây/đá không bị cỏ xuyên qua.
    const N = 512, cell = terrain.size / N;
    this.blocked = new Uint8Array(N * N);
    for (const c of colliders) {
      const r = c.r + 0.35;
      const x = (c.x + terrain.size / 2) / cell, z = (c.z + terrain.size / 2) / cell;
      const reach = Math.ceil(r / cell);
      for (let iz = Math.max(0, Math.floor(z) - reach); iz <= Math.min(N - 1, Math.ceil(z) + reach); iz++) {
        for (let ix = Math.max(0, Math.floor(x) - reach); ix <= Math.min(N - 1, Math.ceil(x) + reach); ix++) {
          if (Math.hypot((ix + 0.5 - x) * cell, (iz + 0.5 - z) * cell) < r) this.blocked[iz * N + ix] = 1;
        }
      }
    }
    // Tán cây tạo sắc xanh sâu theo vị trí; hướng nắng dịch mask trong shader.
    const shadeSize = 256, shade = new Uint8Array(shadeSize * shadeSize).fill(255);
    for (const [x, z] of treeSpots) {
      const cx = (x / terrain.size + 0.5) * shadeSize, cz = (z / terrain.size + 0.5) * shadeSize;
      for (let iz = Math.max(0, Math.floor(cz) - 3); iz <= Math.min(shadeSize - 1, Math.ceil(cz) + 3); iz++) {
        for (let ix = Math.max(0, Math.floor(cx) - 3); ix <= Math.min(shadeSize - 1, Math.ceil(cx) + 3); ix++) {
          const d = Math.hypot(ix + 0.5 - cx, iz + 0.5 - cz) * terrain.size / shadeSize;
          shade[iz * shadeSize + ix] = Math.min(shade[iz * shadeSize + ix], Math.round(255 * THREE.MathUtils.smoothstep(d, 1.5, 5)));
        }
      }
    }
    this.canopy = new THREE.DataTexture(shade, shadeSize, shadeSize, THREE.RedFormat);
    this.canopy.minFilter = this.canopy.magFilter = THREE.LinearFilter;
    this.canopy.needsUpdate = true;

    this.uniforms = {
      ...shared,
      uBase: { value: props.base }, uTip1: { value: props.tip1 }, uTip2: { value: props.tip2 },
      uNoiseScale: { value: props.noiseScale }, uGround: { value: terrain.colors.grass },
      uLight: { value: 1 }, uPlayer: { value: new THREE.Vector3() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uWorldSize: { value: terrain.size }, uTrail: { value: this.trail.texture }, uCanopy: { value: this.canopy },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.DoubleSide, depthWrite: true,
      vertexShader: /* glsl */ `
        uniform float uTime, uWorldSize, uNoiseScale;
        uniform vec3 uPlayer, uSunDir;
        uniform sampler2D uTrail, uCanopy;
        attribute vec3 aRoot;
        attribute vec4 aShape;
        varying vec2 vUv;
        varying vec3 vLyoWPos;
        varying float vShade, vPatch, vTrail;
        void main() {
          vUv = uv;
          vec2 texUV = aRoot.xz / uWorldSize + 0.5;
          vec4 trail = texture2D(uTrail, texUV);
          vTrail = trail.r;
          vShade = texture2D(uCanopy, texUV + uSunDir.xz * 3.5 / uWorldSize).r;
          vPatch = sin(aRoot.x * 0.09 * uNoiseScale + sin(aRoot.z * 0.07 * uNoiseScale)) * 0.5 + 0.5;
          float h = uv.y * uv.y;
          // Lá có thân gấp, thân giữa và chóp nhọn; năm đỉnh giữ được độ cong.
          vec3 blade = vec3(position.x * aShape.w, position.y * aShape.z, position.z * aShape.z);
          vec2 rotated = mat2(aShape.x, -aShape.y, aShape.y, aShape.x) * blade.xz;
          vec3 wp = aRoot + vec3(rotated.x, blade.y, rotated.y);
          float gust = sin(uTime * 1.15 + aRoot.x * 0.19 + aRoot.z * 0.14);
          float flutter = sin(uTime * 2.6 + aRoot.z * 0.41 + aRoot.x * 0.3);
          vec2 wind = vec2(0.85, 0.52) * (0.11 + gust * 0.09 + flutter * 0.025);
          vec2 away = aRoot.xz - uPlayer.xz;
          float contact = (1.0 - smoothstep(0.4, 1.0, length(away))) * (1.0 - step(1.8, abs(aRoot.y - uPlayer.y)));
          vec2 trailDir = trail.gb * 2.0 - 1.0;
          float bend = max(vTrail * 0.85, contact);
          wp.xz += (wind + trailDir * vTrail * 0.65 + normalize(away + 0.001) * contact * 0.3) * h;
          wp.y -= bend * aShape.z * 0.72 * h;
          // Hạ dần lá ở mép vùng vẽ; các ô luôn tái tạo cùng mẫu theo tọa độ thế giới.
          float fade = 1.0 - smoothstep(19.0, 26.0, length(aRoot.xz - uPlayer.xz));
          wp = mix(aRoot, wp, fade);
          vLyoWPos = wp;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uBase, uTip1, uTip2, uGround;
        uniform float uLight;
        varying vec2 vUv;
        varying vec3 vLyoWPos;
        varying float vShade, vPatch, vTrail;
        ${fogPars}
        void main() {
          vec3 tip = mix(uTip1, uTip2, smoothstep(0.18, 0.9, vPatch));
          vec3 col = mix(uBase, tip, smoothstep(0.08, 0.95, vUv.y));
          col = mix(uGround, col, smoothstep(0.0, 0.24, vUv.y));
          // Nếp gấp giữa lá và bảng màu nắng/bóng, không phủ chấm lên từng lá.
          col *= mix(0.83, 1.07, step(0.5, vUv.x));
          col *= mix(vec3(0.40, 0.64, 0.44), vec3(1.0), vShade);
          col *= (1.0 - vTrail * 0.18) * uLight;
          // Alpha của render target là mask nét mực. Cỏ vẫn opaque và ghi depth,
          // nhưng không bị hậu kỳ kẻ đen từng lá (Post luôn xuất alpha=1).
          gl_FragColor = vec4(lyoApplyFog(col, vLyoWPos), 0.0);
          #include <colorspace_fragment>
        }`,
    });
    const blade = new THREE.BufferGeometry();
    blade.setAttribute('position', new THREE.Float32BufferAttribute([
      -0.5, 0, 0, 0.5, 0, 0, -0.27, 0.52, 0.12, 0.27, 0.52, 0.12, 0.02, 1, 0.3,
    ], 3));
    blade.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 0.52, 1, 0.52, 0.5, 1], 2));
    blade.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]);
    for (let i = 0; i < (RADIUS * 2 + 1) ** 2; i++) {
      const geometry = new THREE.InstancedBufferGeometry();
      geometry.setAttribute('position', blade.attributes.position);
      geometry.setAttribute('uv', blade.attributes.uv);
      geometry.setIndex(blade.index);
      const roots = new THREE.InstancedBufferAttribute(new Float32Array(BLADES * 3), 3).setUsage(THREE.DynamicDrawUsage);
      const shapes = new THREE.InstancedBufferAttribute(new Float32Array(BLADES * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('aRoot', roots); geometry.setAttribute('aShape', shapes);
      geometry.instanceCount = 0;
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.name = 'grass-tile';
      // Không gắn vỏ viền riêng cho từng lá; vẫn ghi depth để các lá che nhau đúng.
      this.group.add(mesh);
      this.tiles.push({ mesh, roots, shapes, x: null, z: null, count: 0 });
    }
    this.updateTiles(PLACES.start);
  }

  populate(tile, x, z) {
    const random = mulberry32((Math.imul(x, 73856093) ^ Math.imul(z, 19349663) ^ 0x72af) >>> 0);
    let count = 0, low = Infinity, high = -Infinity;
    for (let i = 0; i < BLADES; i++) {
      const px = (x + random()) * TILE, pz = (z + random()) * TILE;
      const angle = random() * Math.PI * 2, height = 0.58 + random() * 0.48, width = 0.16 + random() * 0.075;
      const ix = Math.floor((px / this.terrain.size + 0.5) * 512), iz = Math.floor((pz / this.terrain.size + 0.5) * 512);
      if (ix < 0 || ix >= 512 || iz < 0 || iz >= 512 || this.blocked[iz * 512 + ix]) continue;
      if (!this.terrain.isGrass(px, pz)) continue;
      // Chừa khoảng trống nhỏ tại điểm bắt đầu để thấy chân và dáng nhân vật.
      if (Math.hypot(px - PLACES.start.x, pz - PLACES.start.z) < 1.35) continue;
      const y = this.terrain.heightAt(px, pz) - 0.025;
      tile.roots.setXYZ(count, px, y, pz);
      tile.shapes.setXYZW(count, Math.cos(angle), Math.sin(angle), height, width);
      low = Math.min(low, y); high = Math.max(high, y + height);
      count++;
    }
    tile.x = x; tile.z = z; tile.count = count;
    tile.roots.needsUpdate = tile.shapes.needsUpdate = true;
    tile.mesh.geometry.instanceCount = Math.floor(count * this.fraction);
    tile.mesh.visible = count > 0;
    if (count) {
      const box = new THREE.Box3(new THREE.Vector3(x * TILE - 2, low - 0.2, z * TILE - 2),
        new THREE.Vector3((x + 1) * TILE + 2, high + 0.3, (z + 1) * TILE + 2));
      tile.mesh.geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    }
  }

  updateTiles(position) {
    const cx = Math.floor(position.x / TILE), cz = Math.floor(position.z / TILE);
    if (cx === this.centerX && cz === this.centerZ) return;
    this.centerX = cx; this.centerZ = cz;
    const keep = new Set();
    for (let z = cz - RADIUS; z <= cz + RADIUS; z++) for (let x = cx - RADIUS; x <= cx + RADIUS; x++) keep.add(`${x},${z}`);
    const free = this.tiles.filter(t => !keep.has(`${t.x},${t.z}`));
    for (const t of this.tiles) if (keep.has(`${t.x},${t.z}`)) keep.delete(`${t.x},${t.z}`);
    for (const key of keep) { const [x, z] = key.split(',').map(Number); this.populate(free.pop(), x, z); }
  }

  setDensity(fraction) {
    this.fraction = THREE.MathUtils.clamp(fraction, 0, 1);
    for (const t of this.tiles) t.mesh.geometry.instanceCount = Math.floor(t.count * this.fraction);
  }

  update(dt, time, player, sunDir) {
    this.uniforms.uPlayer.value.copy(player.position);
    this.uniforms.uSunDir.value.copy(sunDir);
    this.updateTiles(player.position);
    this.trail.update(dt, time, player);
  }
}
