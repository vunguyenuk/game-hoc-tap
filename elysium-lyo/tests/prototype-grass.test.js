import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GrassField, GrassTrail } from '../src/prototype/world/grass.js';

const airborne = { grounded: false, swimming: false, position: new THREE.Vector3(), facing: 0 };
const peak = (trail) => Math.max(...[...trail.active].map(i => trail.data[i * 4]));

test('vệt rạp giữ 5 giây, hồi dần rồi biến mất sau 6.5 giây', () => {
  const trail = new GrassTrail(64, 128);
  trail.stamp(0, 0, 0, 0);
  const initial = peak(trail);
  assert.ok(initial > 0);
  trail.update(1 / 30, 4.9, airborne);
  assert.equal(peak(trail), initial);
  trail.update(1 / 30, 5.75, airborne);
  assert.ok(Math.abs(peak(trail) - initial * 0.5) <= 1);
  trail.update(1 / 30, 6.6, airborne);
  assert.equal(trail.active.size, 0);
  assert.ok(trail.data.every((v, i) => i % 4 !== 0 || v === 0));
});

test('không nối một đường rạp dài khi teleport, không dập cỏ khi đang trên không', () => {
  const trail = new GrassTrail(256, 256);
  const player = { ...airborne, grounded: true, position: new THREE.Vector3(0, 2, 0) };
  trail.update(1 / 30, 0, player);
  player.position.x = 80;
  trail.update(1 / 30, 0.1, player);
  const middle = Math.floor((40 + 128) / trail.cell) + 128 * trail.resolution;
  assert.equal(trail.data[middle * 4], 0);
  const cells = trail.active.size;
  player.grounded = false; player.position.x = 90;
  trail.update(1 / 30, 0.2, player);
  assert.equal(trail.active.size, cells);
});

test('ô cỏ tái dùng tọa độ thế giới, có culling và giữ mật độ đúng khi đổi chất lượng', () => {
  const terrain = { size: 520, colors: { grass: new THREE.Color('#629b3c') },
    isGrass: () => true, heightAt: () => 2 };
  const field = new GrassField(terrain, { base: new THREE.Color('#28752e'),
    tip1: new THREE.Color('#71bc38'), tip2: new THREE.Color('#c6de62'), noiseScale: 2 }, [], []);
  assert.equal(field.tiles.length, 49);
  assert.ok(field.tiles.every(t => t.mesh.frustumCulled && t.mesh.geometry.boundingSphere));
  assert.equal(field.material.depthWrite, true);
  const before = new Map(field.tiles.map(t => [`${t.x},${t.z}`, { tile: t, version: t.roots.version }]));
  field.updateTiles(new THREE.Vector3(42, 2, 26));
  const kept = field.tiles.filter(t => before.get(`${t.x},${t.z}`)?.tile === t);
  assert.equal(kept.length, 42); // Dịch một ô: chỉ thay một cột, không xây lại 49 ô.
  for (const t of kept) assert.equal(t.roots.version, before.get(`${t.x},${t.z}`).version);
  const tile = field.tiles[0], roots = tile.roots.array.slice();
  field.populate(tile, tile.x, tile.z);
  assert.deepEqual(tile.roots.array, roots);
  field.setDensity(0.4);
  assert.ok(field.tiles.every(t => t.mesh.geometry.instanceCount === Math.floor(t.count * 0.4)));
  field.updateTiles(new THREE.Vector3(130, 2, -40));
  assert.equal(new Set(field.tiles.map(t => `${t.x},${t.z}`)).size, 49);
  assert.ok(field.tiles.every(t => t.mesh.geometry.instanceCount === Math.floor(t.count * 0.4)));
});
