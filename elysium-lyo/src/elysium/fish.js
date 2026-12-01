// Cá là mesh trang trí dùng cùng engine Elysium, không thêm collider/gameplay mới.
export class WaterHabitat {
  constructor(geometry) {
    this.cells = new Map();
    const p = geometry.attributes.position, index = geometry.index;
    const count = index ? index.count : p.count;
    for (let i = 0; i < count; i += 3) {
      const ids = [0, 1, 2].map(k => index ? index.getX(i + k) : i + k);
      const [a, b, c] = ids.map(n => [p.getX(n), p.getY(n), p.getZ(n)]);
      const denominator = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(denominator) < 1e-7) continue;
      const minX = Math.max(-2000, Math.min(a[0], b[0], c[0])), maxX = Math.min(2000, Math.max(a[0], b[0], c[0]));
      const minZ = Math.max(-2000, Math.min(a[2], b[2], c[2])), maxZ = Math.min(2000, Math.max(a[2], b[2], c[2]));
      for (let x = Math.floor(minX / 64); x <= Math.floor(maxX / 64); x++) {
        for (let z = Math.floor(minZ / 64); z <= Math.floor(maxZ / 64); z++) {
          const key = x + ',' + z;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key).push({ a, b, c, denominator });
        }
      }
    }
  }

  heightAt(x, z) {
    let height = 57; // Mặt đáy biển phẳng gốc Elysium.
    for (const { a, b, c, denominator } of this.cells.get(Math.floor(x / 64) + ',' + Math.floor(z / 64)) || []) {
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / denominator;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / denominator;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) height = Math.max(height, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
    }
    return height;
  }

  findSchools(origin) {
    const candidates = [];
    for (let x = -1700; x <= 1700; x += 48) for (let z = -1700; z <= 1700; z += 48) {
      if (this.heightAt(x, z) > 60.5) continue;
      let safe = true;
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8;
        if (this.heightAt(x + Math.cos(angle) * 25, z + Math.sin(angle) * 25) > 60.5) { safe = false; break; }
      }
      if (safe) candidates.push({ x, z, distance: (x - origin.x) ** 2 + (z - origin.z) ** 2 });
    }
    candidates.sort((a, b) => a.distance - b.distance);
    const schools = [];
    for (const candidate of candidates) {
      if (schools.every(s => Math.hypot(s.x - candidate.x, s.z - candidate.z) > 120)) schools.push(candidate);
      if (schools.length === 4) break;
    }
    return schools;
  }
}

export function waterCurrent(x, z, time, water) {
  // Sóng Elysium có phase x*freq+t*speed và z*freq+t*speed: xuôi về -X/-Z.
  const sign = water.waveSpeed < 0 ? -1 : 1;
  const angle = -Math.PI * 0.75 + Math.sin((x + z) * water.waveFreq / 1000 + time * 0.22) * 0.16;
  const speed = Math.min(7, 0.7 + 2.3 * Math.sqrt(Math.abs(water.waveSpeed) / 0.9));
  return { x: Math.cos(angle) * speed * sign, z: Math.sin(angle) * speed * sign };
}

export function advanceFish(state, dt, time, habitat, water, index) {
  const wet = (x, z) => Math.abs(x) < 1950 && Math.abs(z) < 1950 && habitat.heightAt(x, z) <= 60.5;
  const flow = waterCurrent(state.x, state.z, time, water);
  const preferred = Math.atan2(flow.z, flow.x) + Math.sin(time * 0.4 + index) * 0.035;
  let desired = state.heading;
  // Đi xuôi dòng, chỉ tách sang hướng tiếp tuyến khi có bờ/đá phía trước.
  for (const offset of [0, 0.35, -0.35, 0.7, -0.7, 1.15, -1.15, 1.57, -1.57, 2.2, -2.2, Math.PI]) {
    const direction = preferred + offset;
    if ([4, 8, 12].every(d => wet(state.x + Math.cos(direction) * d, state.z + Math.sin(direction) * d))) { desired = direction; break; }
  }
  const turn = Math.atan2(Math.sin(desired - state.heading), Math.cos(desired - state.heading));
  state.heading += Math.max(-dt * 1.4, Math.min(dt * 1.4, turn));
  const speed = Math.hypot(flow.x, flow.z) * (0.95 + index * 0.018);
  const x = state.x + Math.cos(state.heading) * speed * dt, z = state.z + Math.sin(state.heading) * speed * dt;
  if (wet(x, z)) { state.x = x; state.z = z; }
  state.y = 63.15 + Math.sin(time * 1.1 + index) * 0.25;
  state.tail = Math.sin(time * (6 + speed) + index * 1.7) * 0.45;
  return state;
}

export class FishSchools {
  constructor() { this.fish = []; this.ready = false; }

  apply(game) {
    const engine = game.visuals;
    if (!game.ready || !engine?.terrainGeometry) return;
    if (!this.ready) {
      this.ready = true;
      this.habitat = new WaterHabitat(engine.terrainGeometry);
      this.schools = this.habitat.findSchools(game.player.player.position);
      const { Mesh, SphereGeometry, Material, DoubleSide } = engine;
      const bodyGeometry = new SphereGeometry(1, 10, 6).scale(3, 1.05, 0.78);
      const eyeGeometry = new SphereGeometry(0.17, 6, 4);
      const base = engine.terrainGeometry;
      const triangleGeometry = positions => {
        const geometry = base.clone();
        for (const key of Object.keys(geometry.attributes)) geometry.deleteAttribute(key);
        geometry.setIndex(null);
        geometry.setAttribute('position', new base.attributes.position.constructor(new Float32Array(positions), 3));
        geometry.clearGroups(); geometry.setDrawRange(0, Infinity); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
        return geometry;
      };
      const tailGeometry = triangleGeometry([0, 0, 0, -2.1, 1.2, 0, -1.6, 0, 0, 0, 0, 0, -1.6, 0, 0, -2.1, -1.2, 0]);
      const finGeometry = triangleGeometry([-1.3, 0.7, 0, -0.7, 1.8, 0, 1.2, 0.7, 0]);
      const material = color => {
        const mat = new Material({ color, side: DoubleSide });
        mat.onBeforeCompile = shader => { Object.assign(shader.uniforms, { fogColor2: game.grass.uniforms.fogColor2, fogColor3: game.grass.uniforms.fogColor3 }); };
        return mat;
      };
      const bodies = [material('#df8737'), material('#429ea5')], fin = material('#e7bf69'), eye = material('#172b32');
      for (let school = 0; school < this.schools.length; school++) for (let i = 0; i < 5; i++) {
        const root = new Mesh(bodyGeometry, bodies[(school + i) % 2]);
        root.name = 'lyo-fish'; root.scale.setScalar(0.85 + i * 0.075); root.receiveShadow = true;
        const tail = new Mesh(tailGeometry, fin); tail.position.x = -2.3; root.add(tail);
        root.add(new Mesh(finGeometry, fin));
        for (const side of [-1, 1]) { const dot = new Mesh(eyeGeometry, eye); dot.position.set(1.9, 0.35, side * 0.63); root.add(dot); }
        const center = this.schools[school];
        const fish = { root, tail, index: i, center, lastTime: game.water.material.uniforms.uTime.value,
          state: { x: center.x + (i - 2) * 3, z: center.z + (i % 2 ? 3 : -3), heading: -Math.PI * 0.75 } };
        const update = () => {
          const time = game.water.material.uniforms.uTime.value;
          const pose = advanceFish(fish.state, Math.min(0.1, Math.max(0, time - fish.lastTime)), time, this.habitat, game.nature.waterProps, i);
          fish.lastTime = time;
          root.position.set(pose.x, pose.y, pose.z); root.rotation.y = -pose.heading; tail.rotation.y = pose.tail;
          root.userData.lyoFish = { school, floor: this.habitat.heightAt(pose.x, pose.z) };
          root.updateMatrixWorld(true);
        };
        update(); root.onBeforeRender = update;
        game.scene.add(root); this.fish.push(fish);
      }
    }
    for (const fish of this.fish) {
      const dx = game.camera.position.x - fish.root.position.x, dz = game.camera.position.z - fish.root.position.z;
      fish.root.visible = dx * dx + dz * dz < 750 * 750 && (game.settings.settings.graphicsQuality !== 2 || fish.index < 3);
    }
  }
}
