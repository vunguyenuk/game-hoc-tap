import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { applySurfaceStyle } from '../src/elysium/surface-style.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const digest = data => createHash('sha256').update(data).digest('hex');
const manifest = JSON.parse(read('docs/elysium-runtime-2026-11-08/source-manifest.json'));

test('runtime và tài nguyên gốc giữ nguyên byte; module chính chỉ thêm cầu đọc', () => {
  for (const [name, expected] of Object.entries(manifest.runtime)) {
    const file = read('public/assets/' + name);
    if (name === '471d4f76.css') {
      // Layout gốc vẫn đầy đủ; chỉ đổi nguồn font sang font local của lớp skin.
      assert.equal(digest(Buffer.concat([Buffer.from(manifest.originalFontImport), file])), expected.sha256);
      continue;
    }
    const original = name === '2bfa3222.js' ? file.subarray(0, expected.bytes) : file;
    assert.equal(digest(original), expected.sha256, name + ' đã thay đổi runtime/asset gốc');
    if (name === '2bfa3222.js') assert.equal(digest(file.subarray(expected.bytes)), manifest.bridgeSha256);
  }
});

test('tài nguyên khôi phục có đủ nội dung đã ghi trong manifest', () => {
  for (const [name, expected] of Object.entries(manifest.recovered)) {
    assert.equal(digest(read(expected.file || 'public/assets/' + name)), expected.sha256, name);
  }
});

test('DOM giữ ID binding của Elysium; entry chính không còn chạy prototype', () => {
  const html = read('index.html').toString();
  for (const id of new Set(manifest.requiredIds)) assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(html.includes('/src/elysium/main.js'));
  assert.ok(!html.includes('/src/prototype/'));
  const main = read('src/elysium/main.js').toString();
  assert.ok(!main.includes("from 'three'"));
  assert.ok(!main.includes('requestAnimationFrame'));
  assert.ok(!main.includes('prototype/'));
  const config = read('vite.config.js').toString();
  assert.ok(config.includes('elysium-original-module'));
  assert.ok(config.includes("src: '/assets/2bfa3222.js'"));
});

test('skin giữ cache key riêng của từng shader và không thay vật liệu bị loại trừ', () => {
  const make = compile => ({ isMeshLambertMaterial: true, onBeforeCompile: compile,
    customProgramCacheKey() { return this.onBeforeCompile.toString(); } });
  const a = make(function terrain(shader) { shader.uniforms.terrain = true; });
  const b = make(function character(shader) { shader.uniforms.character = true; });
  const water = make(function water() {});
  const oldA = a.customProgramCacheKey(), oldB = b.customProgramCacheKey(), oldWater = water.onBeforeCompile;
  applySurfaceStyle({ traverse(fn) { for (const material of [a, b, water]) fn({ isMesh: true, material }); } }, [water]);
  assert.equal(a.customProgramCacheKey(), oldA + ':lyo-presentation-v1');
  assert.equal(b.customProgramCacheKey(), oldB + ':lyo-presentation-v1');
  assert.notEqual(a.customProgramCacheKey(), b.customProgramCacheKey());
  assert.equal(water.onBeforeCompile, oldWater);
  const shader = { uniforms: {}, fragmentShader: '#include <output_fragment>' };
  a.onBeforeCompile(shader);
  assert.equal(shader.uniforms.terrain, true);
  assert.ok(shader.fragmentShader.includes('lyoLum'));
});
