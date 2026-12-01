// "Bộ não" của thiên nhiên: giờ trong ngày, màu trời, sương mù, ánh sáng, màu đất, màu nước.
// Bảng Thiên Nhiên (ui/natureManager.js) chỉnh các giá trị ở đây.
// Mốc thời gian giống bản gốc: 0 = bình minh, 0.25 = giữa trưa, 0.5 = hoàng hôn, 0.75 = nửa đêm.

import * as THREE from 'three';
import { load, save } from '../core/store.js';
import { settings } from '../core/settings.js';
import { shared } from '../render/style.js';

export const PERIOD_TIME = { dawn: 0, noon: 0.25, dusk: 0.5, night: 0.75 };
const RANGE = 0.05; // độ dài lúc chuyển giao (bình minh / hoàng hôn)

const C = (h) => new THREE.Color(h);

function defaults() {
  return {
    properties: { timeOfDay: 0.4, daySpeed: 300, dynamicDay: false, fogHeight: 0.15 },
    skyColors: {
      dawn: { up: C('#a9c2ee'), mid: C('#f6c9d9'), down: C('#ffd9b8') },
      noon: { up: C('#6fbff0'), mid: C('#b9e2f2'), down: C('#f3eee4') },
      dusk: { up: C('#5a5f9e'), mid: C('#e58fb3'), down: C('#ffb37a') },
      night: { up: C('#11121a'), mid: C('#1b1d33'), down: C('#2a2d4a') },
    },
    fogColors: {
      dawn: { near: C('#f6d6c0'), mid: C('#f8dccb'), far: C('#ffd9b8') },
      noon: { near: C('#e9e4da'), mid: C('#e3edf0'), far: C('#f3eee4') },
      dusk: { near: C('#f2a77a'), mid: C('#f0b49a'), far: C('#ffb37a') },
      night: { near: C('#1b1d33'), mid: C('#20233d'), far: C('#2a2d4a') },
    },
    density: { dawn: 0.0075, noon: 0.0045, dusk: 0.0075, night: 0.0095 },
    lightIntensity: { dawn: 2.2, noon: 2.8, dusk: 2.1, night: 0.9 },
    skyProps: { step1: 0.12, step2: 0.45, sharpness1: 0.3, sharpness2: 0.5 },
    terrainProps: {
      grass: { base: C('#28752e'), tip1: C('#71bc38'), tip2: C('#c6de62'), noiseScale: 2 },
      terrain: { grass: C('#629b3c'), beach: C('#e6c98a'), rock: C('#a9a7b8') },
    },
    waterProps: {
      colors: { foam: C('#ffffff'), shallow: C('#9be7d8'), deep: C('#2f8fb3') },
      depthSoftness: 4, foamWidth: 0.8, foamScale: 4, foamSpeed: 0.5, waveFreq: 0.6, waveAmp: 0.25, waveSpeed: 1.2,
    },
  };
}

// Bảng màu Halloween (đè lên khi bật mùa Halloween)
const HALLOWEEN = {
  sky: { up: C('#160c26'), mid: C('#3d1f4f'), down: C('#ff7a2f') },
  fog: { near: C('#2a1638'), mid: C('#1d1029'), far: C('#5a2440') },
  density: 0.011,
  light: 1.25,
  lightColor: C('#ffb27a'),
  ambient: C('#6b3f8f'),
};

const LIGHT_COLOR = { dawn: C('#ffd2a8'), noon: C('#fff3e0'), dusk: C('#ffb07a'), night: C('#9fb0ff') };
const UNDERWATER = C('#1cafc9');

export class Nature {
  constructor() {
    Object.assign(this, defaults());
    this.loadSaved();

    // Giá trị hiện tại (đã nội suy theo giờ)
    this.current = {
      sky: { up: C('#000'), mid: C('#000'), down: C('#000') },
      fog: { near: C('#000'), mid: C('#000'), far: C('#000') },
      density: 0, light: 1, lightColor: C('#fff'), night: 0,
      sunDir: new THREE.Vector3(0, 1, 0), lightDir: new THREE.Vector3(0, 1, 0),
    };
    this.halloweenBlend = 0;
  }

  // ---------- Đọc / ghi ----------
  serialize() {
    const out = {};
    const walk = (src) => {
      if (src instanceof THREE.Color) return src.getHexString();
      if (typeof src === 'object' && src) { const o = {}; for (const k in src) o[k] = walk(src[k]); return o; }
      return src;
    };
    for (const k of ['skyColors', 'fogColors', 'density', 'lightIntensity', 'skyProps', 'terrainProps', 'waterProps']) out[k] = walk(this[k]);
    return out;
  }
  save() { save('nature', this.serialize()); }
  loadSaved() {
    const data = load('nature');
    if (!data) return;
    const apply = (target, src) => {
      for (const k in src) {
        if (!(k in target)) continue;
        if (target[k] instanceof THREE.Color && typeof src[k] === 'string') target[k].set('#' + src[k]);
        else if (typeof target[k] === 'object' && target[k]) apply(target[k], src[k]);
        else if (typeof src[k] === typeof target[k]) target[k] = src[k];
      }
    };
    try { apply(this, data); } catch (e) { console.warn('Không đọc được cấu hình đã lưu', e); }
  }
  /** Khôi phục mặc định nhưng giữ nguyên các đối tượng màu (để các shader đang dùng tự cập nhật) */
  reset() {
    const d = defaults();
    const copy = (target, src) => {
      for (const k in src) {
        if (target[k] instanceof THREE.Color) target[k].copy(src[k]);
        else if (typeof src[k] === 'object') copy(target[k], src[k]);
        else target[k] = src[k];
      }
    };
    for (const k of ['skyColors', 'fogColors', 'density', 'lightIntensity', 'skyProps', 'terrainProps', 'waterProps']) copy(this[k], d[k]);
    this.properties.daySpeed = 600;
    this.properties.fogHeight = d.properties.fogHeight;
  }

  // ---------- Thời gian ----------
  /** Trả về [mốc A, mốc B, tỉ lệ] cho giờ t */
  segment(t) {
    const k = [
      [0, 'dawn'], [RANGE, 'noon'], [0.5 - RANGE, 'noon'], [0.5, 'dusk'], [0.5 + RANGE, 'night'], [0.95, 'night'], [1, 'dawn'],
    ];
    for (let i = 0; i < k.length - 1; i++) {
      if (t >= k[i][0] && t <= k[i + 1][0]) {
        const f = (t - k[i][0]) / Math.max(k[i + 1][0] - k[i][0], 1e-5);
        return [k[i][1], k[i + 1][1], f * f * (3 - 2 * f)];
      }
    }
    return ['dawn', 'dawn', 0];
  }
  periodOf(t) {
    if (t < PERIOD_TIME.noon) return 'dawn';
    if (t < PERIOD_TIME.dusk) return 'noon';
    if (t < PERIOD_TIME.night) return 'dusk';
    return 'night';
  }

  update(dt, cameraY) {
    const p = this.properties;
    if (p.dynamicDay) p.timeOfDay = (p.timeOfDay + dt / p.daySpeed) % 1;
    const t = p.timeOfDay;
    const [a, b, f] = this.segment(t);
    const cur = this.current;

    for (const key of ['up', 'mid', 'down']) cur.sky[key].copy(this.skyColors[a][key]).lerp(this.skyColors[b][key], f);
    for (const key of ['near', 'mid', 'far']) cur.fog[key].copy(this.fogColors[a][key]).lerp(this.fogColors[b][key], f);
    cur.density = THREE.MathUtils.lerp(this.density[a], this.density[b], f);
    cur.light = THREE.MathUtils.lerp(this.lightIntensity[a], this.lightIntensity[b], f);
    cur.lightColor.copy(LIGHT_COLOR[a]).lerp(LIGHT_COLOR[b], f);
    cur.night = (a === 'night' ? 1 - f : 0) + (b === 'night' ? f : 0);

    // Mặt trời đi từ Đông (bình minh) qua đỉnh (trưa) sang Tây (hoàng hôn); ban đêm mặt trăng thay thế
    const dayAng = (t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5) * Math.PI;
    const dir = new THREE.Vector3(Math.cos(dayAng), Math.sin(dayAng) * 0.95 + 0.06, 0.38).normalize();
    cur.lightDir.copy(dir);
    cur.sunDir.copy(t < 0.5 ? dir : dir.clone().negate());

    // Halloween: chuyển dần sang bảng màu u ám
    const target = settings.halloween ? 1 : 0;
    this.halloweenBlend += (target - this.halloweenBlend) * Math.min(dt * 1.5, 1);
    const h = this.halloweenBlend;
    if (h > 0.001) {
      for (const key of ['up', 'mid', 'down']) cur.sky[key].lerp(HALLOWEEN.sky[key], h);
      for (const key of ['near', 'mid', 'far']) cur.fog[key].lerp(HALLOWEEN.fog[key], h);
      cur.density = THREE.MathUtils.lerp(cur.density, HALLOWEEN.density, h);
      cur.light = THREE.MathUtils.lerp(cur.light, HALLOWEEN.light, h);
      cur.lightColor.lerp(HALLOWEEN.lightColor, h);
    }

    // Camera chìm dưới nước → sương xanh đặc
    const under = cameraY < 0.05;
    if (under) {
      for (const key of ['near', 'mid', 'far']) cur.fog[key].copy(UNDERWATER);
      cur.density = 0.06;
    }

    // Đẩy giá trị vào các shader dùng chung
    shared.uFogNear.value.copy(cur.fog.near);
    shared.uFogMid.value.copy(cur.fog.mid);
    shared.uFogFar.value.copy(cur.fog.far);
    shared.uFogDensity.value = cur.density;
    shared.uFogHeight.value = p.fogHeight;
    shared.uSunIntensity.value = cur.light;
  }

  /** Mức sáng chung cho các vật liệu tự tính màu (cỏ, nước) */
  get ambientFactor() {
    return THREE.MathUtils.clamp(this.current.light / 2.8, 0.25, 1.05) * 0.75 + 0.25;
  }
  get halloweenAmbient() { return HALLOWEEN.ambient; }
}
