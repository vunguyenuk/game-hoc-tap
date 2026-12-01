// Chỉ đổi mesh lá và phần hiển thị. Cụm cỏ, instanceMatrix, màu theo vị trí,
// LOD, khoảng cách, mật độ quality và vị trí người chơi vẫn do Elysium quản lý.
const geometries = new WeakMap();
const styledMeshes = new WeakSet();
const styledMaterials = new WeakSet();

export function foldedBladeData(count, seed = 712) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 72;
    const rootAngle = random() * Math.PI * 2;
    const x = Math.cos(rootAngle) * radius, z = Math.sin(rootAngle) * radius;
    const height = 40 + random() * 24, width = 10 + random() * 9, bend = 16 + random() * 18;
    const leaf = [
      [-width / 2, -6, 0], [0, -6, 1.8], [width / 2, -6, 0],
      [-width * 0.31, height * 0.55, bend * 0.27], [0, height * 0.55, bend * 0.27 + 4],
      [width * 0.31, height * 0.55, bend * 0.27], [width * 0.1, height, bend],
    ];
    const offset = positions.length / 3;
    for (const [lx, y, lz] of leaf) positions.push(x + lx * Math.cos(angle) - lz * Math.sin(angle), y,
      z + lx * Math.sin(angle) + lz * Math.cos(angle));
    uvs.push(0, 0, 0.5, 0, 1, 0, 0, 0.55, 0.5, 0.55, 1, 0.55, 0.6, 1);
    for (const n of [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 3, 4, 6, 4, 5, 6]) indices.push(offset + n);
  }
  return { positions, uvs, indices };
}

export function createFoldedGeometry(base, bladeCount) {
  const data = foldedBladeData(bladeCount);
  // Dùng constructor attribute của chính engine Elysium để không trộn hai Three.js.
  const Attribute = base.attributes.position.constructor;
  const geometry = base.clone();
  for (const name of Object.keys(geometry.attributes)) geometry.deleteAttribute(name);
  geometry.setAttribute('position', new Attribute(new Float32Array(data.positions), 3));
  geometry.setAttribute('uv', new Attribute(new Float32Array(data.uvs), 2));
  geometry.setIndex(data.indices);
  geometry.clearGroups();
  geometry.setDrawRange(0, Infinity);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.userData.lyoBladeCount = bladeCount;
  return geometry;
}

export function patchGrassShader(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('float uWindAmp = 5.5;', 'float uWindAmp = 3.8;')
    .replace('float uSpeed = 1.0;', 'float uSpeed = 0.85;')
    .replace('noise.g*uNoiseFactor + uTime * uSpeed', 'noise.g*uNoiseFactor + uTime * uSpeed + position.x * 0.015 + position.z * 0.011');
  shader.fragmentShader = shader.fragmentShader
    // Lá có hình học thật, không cắt bằng alpha của texture bụi cỏ cũ.
    .replace('vec4 grassAlpha = texture2D(uGrassAlphaTexture,vUv);', 'vec4 grassAlpha = vec4(1.0);')
    .replace('vec3 tipColor = mix(uTipColor2,uTipColor1,grassVariation.r);',
      'vec3 tipColor = mix(uTipColor1, uTipColor2, smoothstep(0.18, 0.9, grassVariation.r));')
    .replace('mix(uBaseColor,tipColor,vUv.y)',
      'pow(mix(uBaseColor, mix(uTipColor1, tipColor, smoothstep(0.7, 1.0, vUv.y)), smoothstep(0.03, 0.9, vUv.y)), vec3(1.45)) * mix(0.86, 1.04, step(0.5, vUv.x))');
  // Không thay bước lấy shadow map, ánh sáng theo giờ, sương mù hoặc tương tác người chơi.
}

export function applyGrassStyle(game) {
  const material = game.grass?.material;
  if (!material || !game.terrain?.grassLODObjects) return;
  if (!styledMaterials.has(material)) {
    styledMaterials.add(material);
    const originalCompile = material.onBeforeCompile;
    const originalKey = material.customProgramCacheKey();
    material.onBeforeCompile = function (shader, renderer) {
      originalCompile.call(this, shader, renderer);
      patchGrassShader(shader);
    };
    material.customProgramCacheKey = () => originalKey + ':lyo-folded-grass-v1';
    material.transparent = false;
    material.needsUpdate = true;
  }
  for (const lod of game.terrain.grassLODObjects) {
    lod.levels.forEach((level, index) => {
      const mesh = level.object;
      if (!mesh.isInstancedMesh || mesh.material !== material || styledMeshes.has(mesh)) return;
      const original = mesh.geometry;
      let variants = geometries.get(original);
      if (!variants) { variants = new Map(); geometries.set(original, variants); }
      const count = [40, 20, 10][Math.min(index, 2)];
      if (!variants.has(count)) variants.set(count, createFoldedGeometry(original, count));
      mesh.geometry = variants.get(count);
      if ('boundingSphere' in mesh) mesh.boundingSphere = null;
      mesh.computeBoundingSphere?.();
      styledMeshes.add(mesh);
    });
  }
}
