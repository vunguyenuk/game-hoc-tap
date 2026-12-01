import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferGeometry, Float32BufferAttribute, InstancedMesh, LOD, Matrix4, MeshLambertMaterial, Color } from 'three';
import { applyGrassStyle, foldedBladeData, createFoldedGeometry } from '../src/elysium/grass-style.js';
import { applyColorDefaults, GRASS_PALETTE } from '../src/elysium/palette.js';
import { bodyRegion } from '../src/elysium/character-style.js';
import { WaterHabitat, advanceFish, waterCurrent } from '../src/elysium/fish.js';
import { applyTerrainStyle } from '../src/elysium/terrain-style.js';

const baseGeometry = () => new BufferGeometry().setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));

test('lá cỏ có hình học hợp lệ, normals hữu hạn và các mức LOD giảm chi tiết', () => {
  assert.deepEqual(foldedBladeData(40), foldedBladeData(40));
  for (const count of [40, 20, 10]) {
    const geometry = createFoldedGeometry(baseGeometry(), count);
    assert.equal(geometry.attributes.position.count, count * 7);
    assert.equal(geometry.index.count, count * 18);
    for (const name of ['position', 'normal', 'uv']) assert.ok([...geometry.attributes[name].array].every(Number.isFinite));
    assert.ok([...geometry.index.array].every(i => i < geometry.attributes.position.count));
    assert.ok(geometry.boundingBox.max.y > 40 && geometry.boundingBox.max.y <= 64);
    assert.ok(geometry.boundingSphere.radius > 0);
    geometry.dispose();
  }
});

test('thay lá giữ instance, ma trận, phân bố và khoảng cách LOD gốc; áp dụng lặp không tạo lại mesh', () => {
  const material = new MeshLambertMaterial();
  let called = 0;
  material.onBeforeCompile = shader => { called++; shader.vertexShader = 'native player displacement'; shader.fragmentShader = 'native getShadow and fog'; };
  const lod = new LOD(), matrix = new Matrix4().makeTranslation(32, 5, -17);
  for (const distance of [400, 600, 800]) {
    const mesh = new InstancedMesh(baseGeometry(), material, 3);
    mesh.setMatrixAt(0, matrix);
    mesh.setColorAt(0, new Color('#abcdef'));
    lod.addLevel(mesh, distance);
  }
  const before = lod.levels.map(l => ({ mesh: l.object, matrix: l.object.instanceMatrix, color: l.object.instanceColor }));
  const game = { grass: { material }, terrain: { grassLODObjects: [lod] } };
  applyGrassStyle(game);
  const geometries = lod.levels.map(l => l.object.geometry);
  applyGrassStyle(game);
  lod.levels.forEach((level, i) => {
    assert.equal(level.object, before[i].mesh);
    assert.equal(level.object.count, 3);
    assert.equal(level.object.instanceMatrix, before[i].matrix);
    assert.equal(level.object.instanceColor, before[i].color);
    assert.deepEqual([...level.object.instanceMatrix.array.slice(0, 16)], matrix.toArray());
    assert.equal(level.distance, [400, 600, 800][i]);
    assert.equal(level.object.geometry, geometries[i]);
  });
  const shader = {};
  material.onBeforeCompile(shader);
  assert.equal(called, 1);
  assert.equal(shader.vertexShader, 'native player displacement');
  assert.equal(shader.fragmentShader, 'native getShadow and fog');
  // Quality do runtime đổi số instance; lớp style không khôi phục mật độ ngoài ý muốn.
  lod.levels[0].object.count = 1;
  applyGrassStyle(game);
  assert.equal(lod.levels[0].object.count, 1);
});

test('preset màu giữ màu tùy chỉnh, tham số Nature và object Color đang được shader tham chiếu', () => {
  const colors = { base: new Color('#1b3f1b'), tip1: new Color('#123456'), tip2: new Color('#285328'), noiseScale: 2 };
  const originalBase = colors.base;
  applyColorDefaults(colors, GRASS_PALETTE);
  assert.equal(colors.base, originalBase);
  assert.equal(colors.base.getHexString(), '1b6e1e');
  assert.equal(colors.tip1.getHexString(), '123456');
  assert.equal(colors.tip2.getHexString(), 'd1f542');
  assert.equal(colors.noiseScale, 2);
  applyColorDefaults(colors, GRASS_PALETTE);
  assert.equal(colors.tip1.getHexString(), '123456');
});

test('thân người không còn bị sơn áo/quần theo ranh giới xương', () => {
  assert.equal(bodyRegion('mixamorigHead', 210, 0), 'skin');
  assert.equal(bodyRegion('mixamorigHead', 250, 0), 'cap');
  assert.equal(bodyRegion('mixamorigNeck', 165, 0), 'skin');
  assert.equal(bodyRegion('mixamorigLeftHand', 95, 0), 'skin');
  assert.equal(bodyRegion('mixamorigSpine2', 150, 0), 'skin');
  assert.equal(bodyRegion('mixamorigLeftUpLeg', 70, 0), 'skin');
  assert.equal(bodyRegion('mixamorigLeftLeg', 35, 0), 'skin');
  assert.equal(bodyRegion('mixamorigRightFoot', 10, 0), 'shoe');
});

test('môi trường cá lấy mặt đất cao nhất, tránh đảo và đường bơi luôn dưới nước', () => {
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([
    -100, 90, -100, 100, 90, -100, 0, 90, 100,
    -100, 60, -100, 100, 60, -100, 0, 60, 100,
  ], 3));
  const habitat = new WaterHabitat(geometry);
  assert.equal(habitat.heightAt(0, 0), 90);
  assert.equal(habitat.heightAt(500, 500), 57);
  const centers = habitat.findSchools({ x: 0, z: 0 });
  assert.equal(centers.length, 4);
  const water = { waveSpeed: 0.9, waveFreq: 30 };
  for (const center of centers) for (let i = 0; i < 5; i++) {
    const state = { x: center.x, z: center.z, heading: -Math.PI * 0.75 };
    for (let t = 0; t < 60; t += 0.1) {
      const pose = advanceFish(state, 0.1, t, habitat, water, i);
      assert.ok(Object.values(pose).every(Number.isFinite));
      assert.ok(habitat.heightAt(pose.x, pose.z) <= 60.5);
      assert.ok(pose.y - 1.5 > habitat.heightAt(pose.x, pose.z));
      assert.ok(pose.y + 2.25 < 69 - 2.5);
    }
  }
  // Trong nước trống, cá trôi xa xuôi dòng; không bị buộc vào bán kính vòng tròn.
  const state = { x: 800, z: 800, heading: -Math.PI * 0.75 };
  for (let t = 0; t < 60; t += 0.1) advanceFish(state, 0.1, t, habitat, water, 0);
  assert.ok(state.x < 700 && state.z < 700);
  assert.ok(waterCurrent(800, 800, 1, water).x < 0);
  assert.ok(Math.hypot(...Object.values(waterCurrent(800, 800, 1, { ...water, waveSpeed: 1.8 }))) > Math.hypot(...Object.values(waterCurrent(800, 800, 1, water))));
});

test('đất dùng mask phân bố gốc, giữ geometry và phần lighting/shadow của shader', () => {
  const geometry = baseGeometry(), mask = { flipY: true };
  const material = new MeshLambertMaterial();
  material.onBeforeCompile = shader => {
    shader.fragmentShader = 'uniform vec3 grassColor;\ndiffuseColor.rgb *= mix(grassColor,beachColor,smoothstep(step1,step2,vColor.r));\n#include <lights_lambert_fragment>\n#include <shadowmap_pars_fragment>';
  };
  const mesh = { isMesh: true, geometry, material };
  applyTerrainStyle({ visuals: { grassDensityMap: mask }, scene: { traverse(fn) { fn(mesh); } } });
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>' };
  material.onBeforeCompile(shader);
  assert.equal(mesh.geometry, geometry);
  assert.equal(shader.uniforms.lyoGrassMask.value, mask);
  assert.ok(shader.fragmentShader.includes('lyoClearing'));
  assert.ok(shader.fragmentShader.endsWith('#include <lights_lambert_fragment>\n#include <shadowmap_pars_fragment>'));
});
